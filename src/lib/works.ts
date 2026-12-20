// محرك الأعمال: يفهم أي غرض، ويستخرج مصطلحاته التراثية، ويبحث في مكتبة المستخدم عن نصوص الغرض،
// ويستخرج من النص شروطه (ساعة كوكب، يوم، حال القمر، منزلة، عدد، حساب اسم/أم/حروف) ويحسبها،
// ويضيف الممارسات الدينية الموثقة بمصادرها وتوقيتها المحسوب. يرتّب بوضوح المصدر واكتمال الشروط والأمان
// وتوفر البيانات وقرب التوقيت والسهولة — لا بادعاءات القوة.
// لا يُخترع عمل ولا عدد ولا نص؛ والنصوص التي تدّعي التحكم في إرادة الغير لا تُعرض أعمالاً.
import { CATEGORY, normalizeAr, type CategoryId, type Window } from './requests';
import { PLANETS, type Planet } from './jafr';
import { abjadValue, digitReduce, DEFAULT_ABJAD, type AbjadOptions } from './abjad';
import { absTime, dayTimes, type Place } from './solar';
import { currentSky, MANSIONS } from './sky';
import { hoursAhead } from './requests';
import { calcOpts } from './mytimes';
import { statedCount } from './guidance';
import type { Excerpt, Person, Settings } from './types';

// ———————————— الأغراض ومصطلحاتها التراثية ————————————
export interface Topic { id: string; label: string; re: RegExp; terms: string[]; cat: CategoryId }
/** الترتيب مهم: الأخص قبل الأعم (جلب الرزق قبل الجلب) */
export const TOPICS: Topic[] = [
  { id: 'wealth', label: 'جلب الرزق والمال', re: /رزق|(^|\s)(ال)?(مال|مالا|مالي)(\s|$)|فلوس|بيزات|غني|غنى|(^|\s)دين|ديون|مبلغ|تجار|ربح/, terms: ['الرزق', 'جلب الرزق', 'سعة الرزق', 'الغنى', 'البركة', 'قضاء الدين'], cat: 'wealth' },
  { id: 'opportunity', label: 'جذب الفرص', re: /فرص|فرصه/, terms: ['الفتح', 'التيسير', 'قضاء الحوائج', 'الرزق'], cat: 'career' },
  { id: 'intimacy', label: 'المودة بين الزوجين', re: /جماع|حميم|الباه|(^|\s)(ا|ن|ي|ت)جامع|معاشر|اعاشر|وطء|الوطي|(^|\s)(انام|ننام) مع/, terms: ['الباه', 'المودة بين الزوجين', 'الألفة'], cat: 'intimacy' },
  { id: 'contact', label: 'التواصل والاتصال', re: /اتصال|تواصل|يتصل|تتصل|(^|\s)(ا|ن)تصل|مكالم|رساله|يكلمني|تكلمني|(^|\s)(ا|ن)كلم|(^|\s)(ا|ن)راسل/, terms: ['المودة', 'الألفة', 'القبول', 'التأليف'], cat: 'love' },
  { id: 'love', label: 'اللقاء والمودة المتبادلة', re: /مود|محب|(^|\s)(ال)?حب|يحب|تحب|الفه|لقاء|جذب|جلب|(^|\s)(ا|ن)?تقرب|التقرب/, terms: ['المحبة', 'المودة', 'الألفة', 'التأليف بين القلوب', 'القبول'], cat: 'love' },
  { id: 'reconcile', label: 'المصالحة', re: /صلح|مصالح|اصلاح|خصام|زعل/, terms: ['الصلح', 'الإصلاح', 'التأليف بين القلوب', 'الألفة'], cat: 'reconcile' },
  { id: 'status', label: 'القبول والوجاهة', re: /قبول|وجاه|مكانه|محبه الناس/, terms: ['القبول', 'الوجاهة', 'المحبة عند الناس'], cat: 'status' },
  { id: 'presence', label: 'الهيبة والحضور', re: /هيبه|حضور|شخصيه|وقار/, terms: ['الهيبة', 'الوقار', 'العز'], cat: 'presence' },
  { id: 'help', label: 'الحصول على المساعدة', re: /مساعد|يساعد|(^|\s)عون|يعين/, terms: ['قضاء الحوائج', 'العون', 'التيسير'], cat: 'negotiate' },
  { id: 'ease', label: 'تيسير الطلبات', re: /تيسير|ييسر|تسهيل|حاجه|حاجتي|موافق|طلبي/, terms: ['قضاء الحوائج', 'التيسير', 'الطلب'], cat: 'negotiate' },
  { id: 'rights', label: 'استرداد الحقوق', re: /حقي|حقوق|استرداد|مظلم/, terms: ['رد المظالم', 'النصرة', 'الظفر', 'قضاء الحق'], cat: 'rights' },
  { id: 'work', label: 'التوفيق في العمل', re: /عمل|وظيف|توفيق|ترقي|شغل|دوام/, terms: ['التوفيق', 'الرفعة', 'قضاء الحوائج', 'الولاية'], cat: 'career' },
  { id: 'study', label: 'النجاح في الدراسة', re: /دراس|امتحان|اختبار|نجاح|شهاده|جامعه|مذاكر/, terms: ['النجاح', 'العلم', 'الفهم', 'الحفظ'], cat: 'mind' },
  { id: 'mind', label: 'الذكاء والفصاحة', re: /ذكاء|ذكائي|فصاح|بديه|فهم|لسان/, terms: ['الفهم', 'الذكاء', 'فتح الذهن', 'الفصاحة', 'حل عقدة اللسان'], cat: 'mind' },
  { id: 'memory', label: 'الحفظ وسرعة البديهة', re: /حفظ|ذاكره|نسيان|انسي/, terms: ['الحفظ', 'قوة الذاكرة', 'دفع النسيان'], cat: 'mind' }
];
const STOP = new Set(['اريد', 'ابغى', 'ابي', 'ودي', 'من', 'الى', 'على', 'في', 'مع', 'عن', 'اليوم', 'الان', 'غدا', 'باكر', 'لي', 'ان', 'او', 'ولا', 'شخص', 'معين']);

export function detectTopics(text: string): Topic[] {
  const t = ` ${normalizeAr(text)} `;
  return TOPICS.filter((x) => x.re.test(t));
}

// ———————————— ما لا يُعرض عملاً ————————————
/** نصوص تدّعي التحكم في إرادة الغير أو الإضرار — تُذكر بمرجعها فقط، ولا تُقدَّم تعليمات */
export const COERCIVE = /تسخير|سخر|يسخر|قهر|اجبار|يجبر|رغما|رغم انف|بغير رضا|دون علم|تهييج|هيج|صاغرا|ذليلا|لا يقدر علي|لا يصبر عن|تفريق|ربط|عقد الرجل|يمرض|هلاك|اهلاك/;
export const COERCIVE_REQUEST = /اجعل(ه|ها)|اجبر|اسخر|تسخير|غصب|رغما|بدون ما (يدري|تدري)|يجي صاغر|تجي صاغره|جلب(ه|ها)? (\S+ )?(لي|الي)/;

// ———————————— الممارسات الدينية الموثقة ————————————
export type Grade = 'quran' | 'sahih' | 'hasan' | 'daif';
export const GRADE_LABEL: Record<Grade, string> = { quran: 'نص قرآني', sahih: 'حديث صحيح', hasan: 'حديث حسن', daif: 'إسناده ضعيف عند أهل الحديث' };
type TimingRule = 'lastThird' | 'adhanIqama' | 'fridayAsr' | 'bukur' | 'anytime' | 'prayer' | 'planet' | 'atMatter';
interface Practice { id: string; title: string; how: string; count: string | null; source: string; grade: Grade; topics: string[] | '*'; timing: TimingRule; conditions: string[]; easy: boolean }

const PRACTICES: Practice[] = [
  { id: 'yunus', title: 'دعوة ذي النون', how: 'قل: «لا إله إلا أنت سبحانك إني كنت من الظالمين»، ثم سمِّ حاجتك بلسانك.', count: null, source: 'الترمذي: «لم يدعُ بها رجل مسلم في شيء قط إلا استجاب الله له»؛ الأنبياء 87', grade: 'sahih', topics: '*', timing: 'anytime', conditions: ['حضور القلب'], easy: true },
  { id: 'lastThird', title: 'الدعاء في الثلث الأخير من الليل', how: 'قم في الثلث الأخير، صلِّ ما تيسر، ثم ادعُ بحاجتك صريحة باسمها.', count: null, source: 'البخاري ومسلم — حديث النزول «من يدعوني فأستجيب له»', grade: 'sahih', topics: '*', timing: 'lastThird', conditions: ['الوقت محسوب من الغروب إلى الفجر لموقعك'], easy: false },
  { id: 'adhan', title: 'الدعاء بين الأذان والإقامة', how: 'بعد الأذان القادم ادعُ بحاجتك قبل الإقامة.', count: null, source: 'أبو داود والترمذي: «الدعاء لا يُرد بين الأذان والإقامة»', grade: 'sahih', topics: '*', timing: 'adhanIqama', conditions: ['مدة ما بين الأذان والإقامة تقريبية (نحو 20 دقيقة)'], easy: true },
  { id: 'friday', title: 'الدعاء آخر ساعة بعد عصر الجمعة', how: 'في آخر ساعة قبل مغرب الجمعة، ادعُ بحاجتك.', count: null, source: 'أبو داود والنسائي عن جابر: «فالتمسوها آخر ساعة بعد العصر»', grade: 'sahih', topics: '*', timing: 'fridayAsr', conditions: ['يوم الجمعة'], easy: true },
  { id: 'sujood', title: 'الدعاء في السجود', how: 'في سجود صلاتك القادمة أكثِر من الدعاء بحاجتك.', count: null, source: 'مسلم: «أقرب ما يكون العبد من ربه وهو ساجد فأكثروا الدعاء»', grade: 'sahih', topics: '*', timing: 'prayer', conditions: [], easy: true },
  { id: 'istikhara', title: 'صلاة الاستخارة', how: 'ركعتان من غير الفريضة، ثم دعاء الاستخارة «اللهم إني أستخيرك بعلمك…» وتسمّي حاجتك.', count: 'ركعتان (وارد في النص)', source: 'البخاري عن جابر', grade: 'sahih', topics: '*', timing: 'anytime', conditions: ['خارج أوقات النهي عن الصلاة'], easy: false },
  { id: 'hajah', title: 'صلاة الحاجة', how: 'وضوء وركعتان ثم الثناء على الله والصلاة على النبي ﷺ ثم سؤال الحاجة.', count: 'ركعتان (وارد في النص)', source: 'الترمذي وابن ماجه', grade: 'daif', topics: ['ease', 'help', 'rights', 'work', 'opportunity'], timing: 'anytime', conditions: ['خارج أوقات النهي عن الصلاة'], easy: false },
  { id: 'kurb', title: 'دعاء الكرب', how: '«لا إله إلا الله العظيم الحليم، لا إله إلا الله رب العرش العظيم، لا إله إلا الله رب السماوات ورب الأرض ورب العرش الكريم».', count: null, source: 'البخاري ومسلم', grade: 'sahih', topics: ['rights', 'help', 'ease'], timing: 'anytime', conditions: [], easy: true },
  { id: 'sahl', title: 'دعاء التيسير', how: '«اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحزن إذا شئت سهلاً».', count: null, source: 'ابن حبان في صحيحه', grade: 'sahih', topics: ['ease', 'help', 'contact', 'love', 'opportunity', 'study', 'work', 'rights'], timing: 'atMatter', conditions: [], easy: true },
  { id: 'sharh', title: 'دعاء موسى عليه السلام', how: '«رب اشرح لي صدري ويسر لي أمري واحلل عقدة من لساني يفقهوا قولي».', count: null, source: 'طه 25–28', grade: 'quran', topics: ['mind', 'study', 'ease', 'status', 'presence', 'contact', 'reconcile'], timing: 'atMatter', conditions: ['قبل الكلام أو اللقاء'], easy: true },
  { id: 'zidni', title: 'سؤال الزيادة في العلم', how: '«اللهم انفعني بما علمتني، وعلمني ما ينفعني، وزدني علماً».', count: null, source: 'الترمذي وابن ماجه؛ وأصله «رب زدني علماً» طه 114', grade: 'hasan', topics: ['study', 'mind', 'memory'], timing: 'bukur', conditions: [], easy: true },
  { id: 'istighfar', title: 'الاستغفار', how: 'أكثِر من «أستغفر الله» في يومك.', count: null, source: 'نوح 10–12 «استغفروا ربكم… يمددكم بأموال وبنين»', grade: 'quran', topics: ['wealth', 'opportunity', 'work'], timing: 'anytime', conditions: [], easy: true },
  { id: 'rahim', title: 'صلة الرحم', how: 'صِل رحمك اليوم: زيارة أو اتصال أو هدية.', count: null, source: 'البخاري ومسلم: «من سرّه أن يُبسط له في رزقه… فليصل رحمه»', grade: 'sahih', topics: ['wealth', 'opportunity'], timing: 'anytime', conditions: [], easy: true },
  { id: 'sadaqa', title: 'الصدقة', how: 'تصدّق بما تيسر ولو قليلاً.', count: null, source: 'مسلم: «ما نقصت صدقة من مال»', grade: 'sahih', topics: ['wealth', 'opportunity', 'ease'], timing: 'anytime', conditions: [], easy: true },
  { id: 'bukur', title: 'البكور', how: 'ابدأ أهم عمل للغرض بعد الفجر.', count: null, source: 'أبو داود والترمذي: «اللهم بارك لأمتي في بكورها»', grade: 'hasan', topics: ['wealth', 'work', 'study', 'opportunity'], timing: 'bukur', conditions: [], easy: false },
  { id: 'kifaya', title: 'دعاء الكفاية', how: '«اللهم اكفني بحلالك عن حرامك، وأغنني بفضلك عمّن سواك».', count: null, source: 'الترمذي', grade: 'hasan', topics: ['wealth'], timing: 'anytime', conditions: [], easy: true },
  { id: 'salam', title: 'إفشاء السلام', how: 'ابدأ بالسلام والكلمة الطيبة عند التواصل.', count: null, source: 'مسلم: «أولا أدلكم على شيء إذا فعلتموه تحاببتم؟ أفشوا السلام بينكم»', grade: 'sahih', topics: ['love', 'contact', 'reconcile', 'status'], timing: 'atMatter', conditions: ['تواصل طوعي يحترم رغبة الطرف الآخر'], easy: true },
  { id: 'hadiya', title: 'الهدية', how: 'أهدِ هدية مناسبة ولو بسيطة.', count: null, source: 'البخاري في الأدب المفرد: «تهادوا تحابوا»', grade: 'hasan', topics: ['love', 'contact', 'reconcile', 'intimacy'], timing: 'atMatter', conditions: ['دون إلحاح ولا إحراج'], easy: true },
  { id: 'ahl', title: 'الذكر عند إتيان الأهل', how: '«بسم الله، اللهم جنّبنا الشيطان، وجنّب الشيطان ما رزقتنا».', count: null, source: 'البخاري ومسلم', grade: 'sahih', topics: ['intimacy'], timing: 'atMatter', conditions: ['في علاقة مشروعة وبرضا الطرفين'], easy: true },
  { id: 'qurra', title: 'دعاء قرة العين', how: '«ربنا هب لنا من أزواجنا وذرياتنا قرة أعين واجعلنا للمتقين إماماً».', count: null, source: 'الفرقان 74', grade: 'quran', topics: ['intimacy', 'love'], timing: 'anytime', conditions: [], easy: true },
  { id: 'sidq', title: 'دعاء المدخل والمخرج', how: '«رب أدخلني مدخل صدق وأخرجني مخرج صدق واجعل لي من لدنك سلطاناً نصيراً».', count: null, source: 'الإسراء 80', grade: 'quran', topics: ['status', 'presence', 'work', 'rights'], timing: 'atMatter', conditions: ['قبل الدخول على المسؤول'], easy: true },
  { id: 'hasbuna', title: 'التفويض', how: '«حسبنا الله ونعم الوكيل».', count: null, source: 'آل عمران 173', grade: 'quran', topics: ['rights'], timing: 'anytime', conditions: [], easy: true },
  { id: 'ghill', title: 'دعاء سلامة الصدر', how: '«ربنا اغفر لنا ولإخواننا الذين سبقونا بالإيمان ولا تجعل في قلوبنا غلاً للذين آمنوا».', count: null, source: 'الحشر 10', grade: 'quran', topics: ['reconcile'], timing: 'anytime', conditions: [], easy: true }
];

// ———————————— شروط النص ————————————
export interface TextConditions { planets: Planet[]; weekdays: number[]; night: boolean; moon: 'waxing' | 'waning' | null; mansions: number[]; count: string | null; uses: { name: boolean; mother: boolean; other: boolean; letters: boolean } }
const WEEKDAYS = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس', 'الجمعه', 'السبت'];
const PLANET_IDS: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

/** يستخرج من نص المكتبة ما ينص عليه من شروط — لا يضيف شرطاً غير مكتوب */
export function extractConditions(text: string, source = ''): TextConditions {
  const t = normalizeAr(text);
  const planets = PLANET_IDS.filter((p) => new RegExp(`(ساعه|ساعات|يوم)\\s+${normalizeAr(PLANETS[p].name)}`).test(t));
  const weekdays = WEEKDAYS.map((d, i) => (new RegExp(`(يوم|ليله)\\s+${d}`).test(t) ? i : -1)).filter((i) => i >= 0);
  const mansions = MANSIONS.map((m, i) => (t.includes(normalizeAr(m)) ? i : -1)).filter((i) => i >= 0);
  return {
    planets, weekdays, mansions, night: /ليلا|بالليل|ليله/.test(t),
    moon: /القمر زايد|زياده القمر|زياده النور|اول الشهر|الهلال/.test(t) ? 'waxing' : /القمر ناقص|نقصان القمر|اخر الشهر|المحاق/.test(t) ? 'waning' : null,
    count: statedCount(text, source),
    uses: { name: /اسم(ك|ه|ها)?|اسم الطالب|الاسم/.test(t), mother: /اسم ام|اسم الام|(^|\s)(امه|امها|امك)(\s|$)/.test(t), other: /المطلوب|اسم(ه|ها) واسم|الطالب والمطلوب/.test(t), letters: /عدد حروف|حروف الاسم/.test(t) }
  };
}

// ———————————— التوقيت ————————————
export interface Slot { start: number; end: number; label: string }
const isoOf = (ms: number, tz: number) => new Date(ms + tz * 3600000).toISOString().slice(0, 10);
const addIso = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * 86400000).toISOString().slice(0, 10);
const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

/** نوافذ الممارسة خلال الأيام القادمة، محسوبة لموقعك */
export function practiceSlots(rule: TimingRule, place: Place, s: Settings, now: number, chosen: Window | null, days = 8): Slot[] {
  const o = calcOpts(s);
  const today = isoOf(now, place.tz);
  const out: Slot[] = [];
  const T = (iso: string, m: number) => absTime(iso, m, place.tz);
  for (let k = -1; k <= days; k++) {
    const iso = addIso(today, k);
    const d = dayTimes(iso, place, o);
    const next = dayTimes(addIso(iso, 1), place, o);
    if (rule === 'lastThird') { const night = next.fajr + 1440 - d.sunset; out.push({ start: T(iso, d.sunset + (night * 2) / 3), end: T(iso, next.fajr + 1440), label: 'الثلث الأخير من الليل' }); }
    if (rule === 'adhanIqama' || rule === 'prayer') for (const [n, m] of [['الفجر', d.fajr], ['الظهر', d.zawal + 5], ['العصر', d.asr], ['المغرب', d.sunset], ['العشاء', d.isha]] as const) out.push({ start: T(iso, m), end: T(iso, m + 20), label: rule === 'prayer' ? `صلاة ${n}` : `بين أذان ${n} وإقامتها` });
    if (rule === 'fridayAsr' && weekdayOf(iso) === 5) out.push({ start: T(iso, d.sunset - 60), end: T(iso, d.sunset), label: 'آخر ساعة قبل مغرب الجمعة' });
    if (rule === 'bukur') out.push({ start: T(iso, d.fajr), end: T(iso, d.sunrise), label: 'من الفجر إلى الشروق' });
    if (rule === 'anytime' && k === 0) {
      // خارج أوقات النهي: بعد الفجر حتى ارتفاع الشمس، وقبيل الزوال، وبعد العصر حتى الغروب
      const banned: [number, number][] = [[T(iso, d.fajr), T(iso, d.sunrise + 15)], [T(iso, d.zawal - 10), T(iso, d.zawal)], [T(iso, d.asr), T(iso, d.sunset)]];
      const inBan = banned.find(([a, b]) => now >= a && now < b);
      out.push(inBan ? { start: inBan[1], end: inBan[1] + 3600000, label: 'بعد خروج وقت النهي' } : { start: now, end: now + 3600000, label: 'الآن' });
    }
  }
  if (rule === 'planet' && chosen) out.push({ start: chosen.start, end: chosen.end, label: `ساعة ${PLANETS[chosen.planet].name}` });
  return out.filter((x) => x.end > now).sort((a, b) => a.start - b.start);
}

/** أقرب ساعات تحقق شروط النص (الكوكب، اليوم، الليل، حال القمر، المنزلة) */
export function conditionSlots(c: TextConditions, place: Place, s: Settings, now: number, max = 2): Slot[] {
  if (!c.planets.length && !c.weekdays.length && !c.moon && !c.mansions.length) return [];
  const out: Slot[] = [];
  for (const h of hoursAhead(place, s, now, 24 * 30)) {
    if (h.end <= now) continue;
    if (c.planets.length && !c.planets.includes(h.planet)) continue;
    if (c.weekdays.length && !c.weekdays.includes(weekdayOf(isoOf(h.start, place.tz)))) continue;
    if (c.night && h.isDay) continue;
    if (c.moon || c.mansions.length) {
      const sky = currentSky(new Date(h.start), place);
      if (c.moon === 'waxing' && !sky.moonWaxing) continue;
      if (c.moon === 'waning' && sky.moonWaxing) continue;
      if (c.mansions.length && !c.mansions.includes(sky.moonMansion)) continue;
    }
    out.push({ start: h.start, end: h.end, label: `ساعة ${PLANETS[h.planet].name}` });
    if (out.length >= max) break;
  }
  return out;
}

// ———————————— النتيجة ————————————
/** تصنيف الطرق بحسب البيانات التي تحتاجها */
export type MethodClass = 'name' | 'pair' | 'mother' | 'letters' | 'hours' | 'mansions' | 'general';
export const CLASS_LABEL: Record<MethodClass, string> = {
  name: 'تعتمد على الاسم فقط', pair: 'تعتمد على اسم الطالب والمطلوب', mother: 'تشترط اسم الأم', letters: 'تعتمد على الحروف والأعداد',
  hours: 'تعتمد على الساعات الكوكبية', mansions: 'تعتمد على منازل القمر', general: 'ممارسة عامة بلا بيانات شخصية'
};
/** مقارنة الطرق — بلا قوة مزعومة ولا نسب نجاح */
export interface Compare { source: string; conditions: string; data: string; ease: string; nearness: string; safety: string }
export interface Work {
  id: string; kind: 'practice' | 'library';
  title: string; how: string; count: string; personal: boolean; personalCalc: { label: string; value: string }[];
  conditions: string[]; missing: string[]; why: string; source: string; grade: string;
  timing: Slot | null; alt: Slot | null; running: boolean; score: number; excerptId?: string;
  /** النص الأصلي كما أدخله المستخدم (للمكتبة) */
  original: string | null;
  /** شرح مبسط: شرح المستخدم إن وُجد، وإلا ملخص آلي لما يذكره النص فقط */
  explain: string; explainBy: 'user' | 'auto';
  steps: string[]; dhikr: string | null; duration: string | null; dayHour: string; link: string;
  classes: MethodClass[]; inPeriod: boolean; compare: Compare;
}
export interface Excluded { title: string; source: string; reason: string }
export interface WorksResult {
  purpose: string; topics: Topic[]; terms: string[]; works: Work[]; flagged: { book: string; page: string; reason: string }[];
  noLibrary: boolean; coerciveRequest: boolean; note: string; category: CategoryId | null;
  /** طرق استُبعدت لنقص بيانات يشترطها نصها (مثل اسم الأم) — لا تُخترع البيانات الناقصة */
  excluded: Excluded[];
  groups: { primary: Work | null; alternatives: Work[]; noMother: Work[]; timed: Work[]; general: Work[] };
}

const NUM_WORD = '(\\d+|واحد|اثنين|ثلاث|ثلاثه|اربع|اربعه|خمس|خمسه|ست|سته|سبع|سبعه|ثمان|ثمانيه|تسع|تسعه|عشر|عشره|احد عشر|اثني عشر|اربعين|اربعون|واحد وعشرين|احد وعشرين|ثلاثين|مايه)';
/** مدة العمل إن نص عليها: «سبعة أيام»، «أربعين يوماً»، «ثلاث ليال»… */
export function statedDuration(text: string): string | null {
  const m = normalizeAr(text).match(new RegExp(`(مده\\s+)?${NUM_WORD}\\s+(يوما|يوم|ايام|ليال|ليالي|ليله|اسابيع|اسبوع|جمع|جمعات)`));
  return m ? m[0].replace(/^مده\s+/, '') : null;
}
/** الذكر أو الدعاء المقتبس في النص بين «» أو "" */
export function quotedDhikr(text: string): string | null {
  const m = text.match(/«([^»]{3,})»|"([^"]{3,})"/g);
  return m ? m.join(' ') : null;
}

const SCORE: Record<Grade, number> = { quran: 5, sahih: 5, hasan: 4, daif: 1.5 };

export function findWorks(o: {
  text: string; categories: CategoryId[]; person: { name: string; saved: Person | null } | null; self: { name: string; mother: string } | null;
  excerpts: Excerpt[]; place: Place; settings: Settings; now: number; chosen: Window | null; abjad?: AbjadOptions; aimLabel?: string;
  /** الفترة المطلوبة (ms): يُبحث عن التوقيت ابتداءً من بدايتها ويُعلَّم ما يقع داخلها */
  period?: { start: number; end: number };
}): WorksResult {
  const from = Math.max(o.now, o.period?.start ?? o.now);
  const inP = (sl: Slot | null) => !o.period || (!!sl && sl.start < o.period.end && sl.end > o.period.start);
  const topics = detectTopics(o.text);
  const cat = o.categories[0] ?? topics[0]?.cat ?? null;
  const topicIds = new Set(topics.map((t) => t.id));
  const words = normalizeAr(o.text).split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w) && (!o.person || normalizeAr(o.person.name) !== w));
  const terms = Array.from(new Set([...topics.flatMap((t) => t.terms), ...(cat ? [CATEGORY[cat].title.split(' ')[0]] : []), ...(topics.length ? [] : words)]));
  const who = o.person?.name ?? null;
  const purpose = `${o.aimLabel ?? topics[0]?.label ?? (cat ? CATEGORY[cat].title : o.text.trim())}${who ? ` — ${who}` : ''}`;
  const coerciveRequest = !!who && COERCIVE_REQUEST.test(normalizeAr(o.text));
  const ab = o.abjad ?? DEFAULT_ABJAD;
  const near = (sl: Slot | null) => (!sl ? 0 : !inP(sl) ? -0.5 : sl.start <= o.now ? 1.5 : sl.start - o.now < 3 * 3600000 ? 1 : sl.start - o.now < 24 * 3600000 ? 0.5 : 0);

  // ١ · نصوص المكتبة للغرض
  const flagged: WorksResult['flagged'] = [];
  const excluded: Excluded[] = [];
  const lib: Work[] = [];
  const hoursLeft = (sl: Slot | null) => (!sl ? 'عند الأمر نفسه' : sl.start <= o.now ? 'جارٍ الآن' : `بعد ${Math.max(1, Math.round((sl.start - o.now) / 3600000))} ساعة${inP(sl) ? '' : ' (خارج الفترة المطلوبة)'}`);
  const nt = terms.map(normalizeAr);
  for (const e of o.excerpts) {
    const hay = normalizeAr([e.topic, e.text, e.book].join(' '));
    const hit = nt.filter((t) => hay.includes(t));
    if (!hit.length) continue;
    if (COERCIVE.test(normalizeAr(e.text))) { flagged.push({ book: e.book, page: e.page, reason: 'نص تاريخي يدّعي التحكم في إرادة الغير أو الإضرار؛ يُذكر بمرجعه ولا يُعرض عملاً' }); continue; }
    const c = extractConditions(e.text, e.book);
    const calc: Work['personalCalc'] = [];
    const missing: string[] = [];
    if (c.uses.name || c.uses.mother || c.uses.letters) {
      if (o.self?.name) {
        const nv = abjadValue(o.self.name, ab);
        calc.push({ label: `اسمك «${o.self.name}»`, value: `${nv} ← ${digitReduce(nv).slice(1).join(' ← ') || nv}` });
        if (c.uses.letters) calc.push({ label: 'عدد حروف اسمك', value: String(normalizeAr(o.self.name).replace(/\s/g, '').length) });
        if (c.uses.mother) { if (o.self.mother) { const mv = abjadValue(o.self.mother, ab); calc.push({ label: `اسمك + أمك «${o.self.mother}»`, value: String(nv + mv) }); } else missing.push('اسم أمك'); }
      } else missing.push('اسمك (يشترطه النص)');
    }
    if (c.uses.other && who) {
      const sv = o.person?.saved;
      if (sv) { const v = abjadValue(sv.name, ab) + (c.uses.mother && sv.mother ? abjadValue(sv.mother, ab) : 0); calc.push({ label: `${sv.name}${c.uses.mother && sv.mother ? ' + أمه/أمها' : ''}`, value: String(v) }); if (c.uses.mother && !sv.mother) missing.push(`اسم أم ${who}`); }
      else { const v = abjadValue(who, ab); calc.push({ label: `اسم المطلوب «${who}»`, value: String(v) }); if (c.uses.mother) missing.push(`اسم أم ${who}`); }
    } else if (c.uses.other && !who) missing.push('اسم المطلوب (يشترطه النص)');
    const src = `${e.book}${e.author ? ` — ${e.author}` : ''}${e.edition ? `، ط ${e.edition}` : ''}${e.part ? `، ج${e.part}` : ''}${e.page ? `، ص${e.page}` : '، لم تُذكر الصفحة'}`;
    // نص يشترط اسم الأم ولا يتوفر: يُستبعد ويُبحث عن بديل — لا تُخترع البيانات الناقصة
    const motherMissing = missing.filter((m) => m.startsWith('اسم أم'));
    if (motherMissing.length) { excluded.push({ title: e.topic || `نص من ${e.book}`, source: src, reason: `يشترط ${motherMissing.join(' و')} وهو غير متوفر` }); continue; }
    const slots = conditionSlots(c, o.place, o.settings, from);
    const conds = [
      ...c.planets.map((p) => `ساعة ${PLANETS[p].name}`), ...c.weekdays.map((d) => `يوم ${WEEKDAYS[d]}`), ...(c.night ? ['ليلاً'] : []),
      ...(c.moon ? [c.moon === 'waxing' ? 'القمر زائد النور' : 'القمر ناقص النور'] : []), ...c.mansions.map((m) => `القمر في ${MANSIONS[m]}`)
    ];
    const hasPage = !!e.page;
    const base = e.confidence === 'verified' ? 4 : e.confidence === 'secondary' ? 3 : 2;
    const kindBonus = e.textKind === 'modern' ? -1 : 0;
    const timing = slots[0] ?? null;
    const duration = statedDuration(e.text);
    const dhikr = quotedDhikr(e.text);
    const classes: MethodClass[] = [
      ...(c.uses.other ? ['pair' as const] : c.uses.name ? ['name' as const] : []), ...(c.uses.mother ? ['mother' as const] : []),
      ...(c.uses.letters || /عدد|حروف|وفق|جدول/.test(normalizeAr(e.text)) ? ['letters' as const] : []),
      ...(c.planets.length || c.weekdays.length ? ['hours' as const] : []), ...(c.mansions.length || c.moon ? ['mansions' as const] : [])
    ];
    if (!classes.length) classes.push('general');
    const usesTxt = [c.uses.name && 'اسم الطالب', c.uses.other && 'اسم المطلوب', c.uses.mother && 'اسم الأم', c.uses.letters && 'عدد الحروف'].filter(Boolean) as string[];
    const auto = [`يذكر النص عملاً في باب «${hit[0]}»`, conds.length ? `ويشترط: ${conds.join('، ')}` : 'ولا يذكر شرط توقيت', usesTxt.length ? `ويعتمد على: ${usesTxt.join('، ')}` : '',
      c.count ? `والعدد الوارد: ${c.count}` : 'ولا يذكر عدداً', duration ? `والمدة: ${duration}` : ''].filter(Boolean).join('، ') + '. (ملخص آلي لما في النص، لا زيادة عليه.)';
    const steps = [
      `راجع النص في نسختك قبل العمل: ${src}.`,
      ...(calc.length ? [`جهّز الحساب الذي يذكره النص: ${calc.map((x) => `${x.label} = ${x.value}`).join('؛ ')}.`] : []),
      timing ? `انتظر التوقيت الذي يشترطه النص: ${timing.label}${conds.length ? ` (${conds.join('، ')})` : ''}.` : 'النص لا يحدد وقتاً؛ اختر وقتاً هادئاً خارج أوقات النهي.',
      `نفّذ ما نصّه المصدر كما في المقتبس دون زيادة${c.count ? `، بالعدد الوارد: ${c.count}` : ''}${duration ? `، مدة ${duration}` : ''}.`,
      'اقرنه بالدعاء والنية الحسنة، ولا تجعله وسيلة لإجبار أحد أو تجاوز موافقته.',
      'سجّل ما حدث فعلاً في «سجل التجارب» — النتائج السلبية تُسجَّل كالإيجابية.'
    ];
    lib.push({
      original: e.text, explain: e.explain?.trim() || auto, explainBy: e.explain?.trim() ? 'user' : 'auto', steps, dhikr, duration,
      dayHour: conds.length ? conds.join('، ') : 'لم يذكر النص يوماً ولا ساعة', link: e.link ?? '', classes, inPeriod: inP(timing),
      compare: {
        source: `${e.confidence === 'verified' ? 'موثّق' : e.confidence === 'secondary' ? 'مصدر ثانوي' : 'غير متحقق'}${hasPage ? ` · ص${e.page}` : ' · بلا صفحة'}`,
        conditions: conds.length ? `${slots.length ? conds.length : 0}/${conds.length} شروط تتحقق خلال 30 يوماً` : 'لا شروط توقيت',
        data: usesTxt.length ? usesTxt.join('، ') : 'لا بيانات شخصية', ease: c.count || duration ? 'يحتاج التزاماً بالعدد أو المدة' : 'بحسب النص',
        nearness: hoursLeft(timing), safety: 'عمل لنفسك؛ النصوص التي تمس إرادة الغير مستبعدة'
      },
      id: `lib-${e.id}`, kind: 'library', excerptId: e.id, title: e.topic || `نص من ${e.book}`, how: e.text,
      count: c.count ? `العدد الوارد في النص: ${c.count}` : 'لم يرد عدد في النص', personal: calc.length > 0, personalCalc: calc,
      conditions: conds.length ? conds : ['لم يذكر النص شرط توقيت'], missing,
      why: `نص في مكتبتك يطابق مصطلح «${hit[0]}» من مصطلحات الغرض${e.limits ? `؛ حدود الاستدلال: ${e.limits}` : ''}.`,
      source: src,
      grade: `${e.textKind === 'rule' ? 'قاعدة حسابية' : e.textKind === 'modern' ? 'تفسير حديث' : 'نص تراثي'} · ${e.confidence === 'verified' ? 'موثّق' : e.confidence === 'secondary' ? 'مصدر ثانوي' : 'غير متحقق'} — موروث تاريخي، لا تثبت فعاليته بالحساب`,
      timing, alt: slots[1] ?? null, running: !!timing && timing.start <= o.now,
      score: base + (hasPage ? 0.5 : 0) + kindBonus + (conds.length ? (slots.length ? 1 : -0.5) : 0) - missing.length + near(timing)
    });
  }

  // ٢ · الممارسات الدينية الموثقة للغرض
  const fit = PRACTICES.filter((p) => p.topics === '*' || p.topics.some((t) => topicIds.has(t)) || (!topics.length && cat && p.topics.some((t) => TOPICS.find((x) => x.id === t)?.cat === cat)));
  const prac: Work[] = fit.map((p) => {
    const slots = p.timing === 'atMatter' ? [] : practiceSlots(p.timing, o.place, o.settings, from, o.chosen);
    const timing = slots[0] ?? null;
    const specific = p.topics !== '*';
    const conds = p.timing === 'atMatter' ? ['عند الأمر نفسه', ...p.conditions] : p.conditions;
    const quote = p.how.match(/«[^»]+»/g);
    return {
      original: null, explain: `${p.title}: ${specific ? 'ممارسة واردة لهذا الباب' : 'ممارسة عامة لكل حاجة'}، ${GRADE_LABEL[p.grade]}. لا تحتاج حساباً ولا بيانات شخصية.`, explainBy: 'auto',
      steps: [
        timing ? `الوقت: ${timing.label}.` : 'الوقت: عند الأمر نفسه، قبل الكلام أو اللقاء أو البدء.',
        p.how, ...(p.count ? [`العدد: ${p.count}.`] : []), ...p.conditions.map((x) => `شرط: ${x}.`),
        'سمِّ حاجتك بلسانك، ثم خذ بالأسباب العملية.', 'سجّل ما حدث فعلاً في «سجل التجارب».'
      ],
      dhikr: quote ? quote.join(' ') : null, duration: null, dayHour: timing ? timing.label : 'عند الأمر نفسه', link: '', classes: ['general'], inPeriod: p.timing === 'atMatter' || inP(timing),
      compare: { source: `${GRADE_LABEL[p.grade]} · ${p.source.split(':')[0]}`, conditions: conds.length ? `${conds.length} شروط يسيرة` : 'لا شروط', data: 'لا بيانات شخصية', ease: p.easy ? 'سهل' : 'يحتاج وقتاً أو قياماً', nearness: hoursLeft(timing), safety: 'عبادة مشروعة لا تمس أحداً' },
      id: p.id, kind: 'practice', title: p.title, how: p.how, count: p.count ?? 'لم يرد عدد محدد في النص', personal: false, personalCalc: [],
      conditions: conds, missing: [],
      why: specific ? `ممارسة واردة في باب «${topics[0]?.label ?? (cat ? CATEGORY[cat].title : 'الغرض')}» بنصها.` : 'ممارسة عامة لكل حاجة، ثابتة بنصها.',
      source: p.source, grade: `${GRADE_LABEL[p.grade]} — عبادة لا تتوقف على حساب`,
      timing, alt: slots[1] ?? null, running: !!timing && timing.start <= o.now,
      score: SCORE[p.grade] + (specific ? 2.5 : 0) + (p.easy ? 0.5 : 0) + near(timing) + (p.timing === 'atMatter' ? 0.5 : 0)
    };
  });

  const works = [...lib, ...prac].sort((a, b) => b.score - a.score);
  const noLibrary = lib.length === 0;
  const note = noLibrary
    ? `لا يوجد في مكتبتك نص تراثي (جفري أو فلكي) لهذا الغرض، فلا يُعرض عمل جفري مخترع. المعروض ممارسات دينية موثقة بمصادرها. لإضافة عمل تراثي: أدخل نصه من نسختك في «المكتبة» بأحد المصطلحات: ${terms.slice(0, 5).join('، ')}.`
    : `وُجد في مكتبتك ${lib.length} نص للغرض، رُتّبت مع الممارسات الموثقة بوضوح المصدر واكتمال الشروط وتوفر البيانات وقرب التوقيت.`;
  const groups = {
    primary: works[0] ?? null, alternatives: works.slice(1),
    noMother: works.filter((w) => !w.classes.includes('mother')),
    timed: works.filter((w) => w.timing && (w.classes.includes('hours') || w.classes.includes('mansions') || w.kind === 'practice')),
    general: works.filter((w) => w.kind === 'practice')
  };
  const exNote = excluded.length ? ` استُبعد ${excluded.length} نص يشترط اسم الأم لعدم توفره، وعُرضت البدائل التي لا تشترطه.` : '';
  return { purpose, topics, terms, works, flagged, noLibrary, coerciveRequest, note: note + exNote, category: cat, excluded, groups };
}
