// محرك الأدعية الشخصية والساعات: (١) مكتبات الكواكب السبع — تصنيف تصميمي بالمعنى، لا ارتباط منصوص؛
// (٢) بطاقة لكل موضع من المواضع الـ168 (حاكم اليوم + حاكم الساعة + نص المصدر لهذه الساعة بعينها إن وُجد)؛
// (٣) أدعية مصوغة للمناسبات والأهداف — كلها «دعاء شخصي مصاغ»، لا تُنسب إلى قرآن أو سنة أو كتاب؛ (٤) جدول الساعات الأربع والعشرين ليوم.
import { CHALDEAN, DAY_RULER, PLANETS, planetaryDay, type Planet, type PlanetaryHour } from './jafr';
import type { CalcOptions, Place } from './solar';
import { CATEGORY, type CategoryId } from './requests';
import { AGREEMENT_LABEL, hourNames, readSlot, slotAt, SRC_LABEL, WEEKDAY_AR, type NameRow, type SlotReading } from './hourKB';

// ———— تصنيف الأدلة (يُعرض مع كل توصية) ————
export type Evidence = 'mathur' | 'heritage' | 'calc' | 'symbolic' | 'composed' | 'unverified';
export const EVIDENCE: Record<Evidence, { label: string; cls: string }> = {
  mathur: { label: 'ذكر مأثور', cls: 'border-emerald-500/50 text-emerald-500' },
  heritage: { label: 'نص تراثي صريح', cls: 'border-gold/60 text-gold' },
  calc: { label: 'تطابق حسابي', cls: 'border-sky-400/60 text-sky-400' },
  symbolic: { label: 'تفسير رمزي', cls: 'border-violet-400/60 text-violet-400' },
  composed: { label: 'دعاء شخصي مصاغ', cls: 'border-amber-400/60 text-amber-400' },
  unverified: { label: 'نتيجة غير موثقة', cls: 'border-line/60 text-muted' }
};

// ———— مكتبات الكواكب (نقطة بداية تصميمية) ————
export interface PlanetLib { purposes: string; names: string[]; petition: string }
export const PLANET_LIB: Record<Planet, PlanetLib> = {
  sun: { purposes: 'القيادة والعزة والمكانة والوقار', names: ['عزيز', 'ماجد', 'كريم'], petition: 'ارزقني عزّة في طاعتك، ومكانة نافعة بين الناس، ووقارًا تزيّنه الرحمة والتواضع، وأعنّي على حمل الأمانة فيما وُلّيت.' },
  moon: { purposes: 'السكينة والطمأنينة وصفاء النفس', names: ['سلام', 'لطيف', 'مؤمن'], petition: 'أنزل السكينة على قلبي، وطمئن نفسي، وصفِّ خاطري من القلق والاضطراب، واجعلني آمنًا في نفسي وأهلي.' },
  mercury: { purposes: 'العلم والذكاء والذاكرة والفصاحة والكتابة', names: ['عليم', 'حكيم', 'فتاح'], petition: 'افتح عليّ من علمك، وارزقني فهمًا سريعًا وذاكرة حافظة، وأطلق لساني بالبيان الصادق، وسدّد قلمي فيما أكتب.' },
  venus: { purposes: 'المحبة والألفة وحسن القبول والعلاقات الطيبة', names: ['ودود', 'لطيف', 'جامع'], petition: 'اجعل لي ودًّا في قلوب الصالحين، وألّف بيني وبين من أحب على الخير والرضا المتبادل، وارزقني حسن الخلق والقبول.' },
  mars: { purposes: 'الشجاعة والقوة والعزيمة والمبادرة', names: ['قوي', 'متين', 'عزيز'], petition: 'قوِّ عزيمتي على الحق، وارزقني شجاعة في المبادرة بالخير، وثباتًا عند الصعاب، وأعذني من العجز والكسل.' },
  jupiter: { purposes: 'الرزق والبركة والعلم والتوفيق', names: ['رزاق', 'فتاح', 'كريم', 'واسع'], petition: 'وسّع عليّ رزقك الحلال الطيب، وبارك لي فيه، ووفّقني لما تحب وترضى، وزدني علمًا نافعًا.' },
  saturn: { purposes: 'الصبر والثبات والتخطيط وحسن التدبير', names: ['صبور', 'حفيظ', 'حسيب'], petition: 'ارزقني صبرًا جميلًا وثباتًا على ما ينفعني، وحسن تدبير لوقتي ومالي، واحفظني فيما استودعتك، واكفني ما أهمّني.' }
};
export const PLANET_LIB_NOTE = 'مكتبات الكواكب تصنيف تصميمي بحسب معاني الأسماء، وليست ارتباطات دينية ثابتة؛ لا يوجد في القرآن ولا السنة تخصيص اسم أو دعاء بكوكب.';

// ———— فقرات مصوغة لكل باب ————
export const CAT_PETITION: Record<CategoryId, string> = {
  wealth: 'افتح لي أبواب رزقك الحلال، وبارك لي في مالي وعملي، وأغنني بفضلك عمّن سواك.',
  love: 'ارزقني المحبة الصادقة والألفة والمودة، ويسّر لي من العلاقات ما فيه الخير والرضا المتبادل.',
  intimacy: 'بارك لي في زوجي وبيتي، واجعل بيننا مودة ورحمة، وأعفّنا بالحلال وأغننا به عن الحرام.',
  status: 'ارفع مكانتي بطاعتك، وارزقني حسن القبول عند من ألقى، والهيبة المصحوبة بالحكمة والتواضع.',
  presence: 'ارزقني حضورًا طيبًا وثقة بك، واجعل كلامي مقبولًا نافعًا، ونفسي مطمئنة غير متكلفة.',
  mind: 'زدني علمًا وفهمًا وذكاءً، وقوِّ ذاكرتي، وارزقني حسن التدبير وصواب القرار.',
  poetry: 'أطلق لساني بالحكمة والفصاحة، وافتح عليّ أبواب الإبداع النافع، واحفظ قولي من الزلل.',
  wellbeing: 'عافني في بدني وسمعي وبصري، وارزقني راحة النفس وانشراح الصدر، وأعني على الأخذ بأسباب الصحة.',
  protection: 'احفظني وأهلي من كل سوء، ومن شر ما أعلم وما لا أعلم، وكن لنا حافظًا ونصيرًا.',
  eye: 'أعذني وأهلي من شر العين والحسد، ومن شر حاسد إذا حسد، ولا تجعل في قلبي غلًّا لأحد.',
  negotiate: 'يسّر لي الحوار والاتفاق، واجعل كلامي صادقًا عادلًا، واكتب لي ما فيه الخير لي ولمن أتعامل معه.',
  reconcile: 'أصلح ذات بيني وبين من خاصمت، وألّف بين قلوبنا على الحق، وأذهب عنّا الغلّ والشحناء.',
  rights: 'ردّ إليّ حقي بالحق، وأعنّي على طلبه بالطرق المشروعة، واكفني ظلم من ظلمني بما شئت.',
  career: 'وفّقني في عملي، وارزقني الإتقان والأمانة، وافتح لي أبواب الترقي فيما يرضيك.',
  travel: 'يسّر لي سفري وتنقلي، واطوِ عني بعده، واحفظني في نفسي وأهلي ومالي حتى أعود سالمًا.'
};

const OPEN = 'اللهم';
const CLOSE = 'وصلِّ اللهم وسلم على سيدنا محمد وعلى آله وصحبه أجمعين.';
const ya = (ns: string[]) => ns.map((n) => `يا ${n}`).join(' ');

export interface DuaPart { text: string; basis: Evidence; why: string }

/** دعاء الساعة: فقرة الكوكب (تصميمية) + فقرة لكل غرض ورد في نص هذه الساعة بعينها (حتى اثنين) */
export function hourDua(r: SlotReading, goals: CategoryId[] = []): DuaPart[] {
  const p = r.slot.planet;
  const lib = PLANET_LIB[p];
  const parts: DuaPart[] = [{ text: `${OPEN} ${ya(lib.names)}، ${lib.petition}`, basis: 'composed', why: `ساعة ${PLANETS[p].name}: ${lib.purposes} (تصنيف تصميمي)` }];
  for (const c of r.specific.filter((c) => CAT_PETITION[c]).slice(0, 2)) {
    parts.push({ text: `${OPEN} ${ya(CATEGORY[c].names.slice(0, 2))}، ${CAT_PETITION[c]}`, basis: 'composed', why: `غرض «${CATEGORY[c].title}» ورد في نص هذه الساعة` });
  }
  for (const c of goals.filter((c) => !r.specific.includes(c)).slice(0, 1)) {
    parts.push({ text: `${OPEN} ${ya(CATEGORY[c].names.slice(0, 2))}، ${CAT_PETITION[c]}`, basis: 'composed', why: `هدفك النشط «${CATEGORY[c].title}» — ربطه بهذه الساعة غير منصوص` });
  }
  parts.push({ text: CLOSE, basis: 'composed', why: '' });
  return parts;
}

export interface HourCard {
  wd: number; index: number; day: string; label: string; dayRuler: Planet; planet: Planet; isDay: boolean; ordinal: number;
  sourceTexts: { src: string; page: number; text: string }[];
  purposes: string; names: NameRow[]; dua: DuaPart[];
  count: string; status: string; conjunction: string;
}
export const CONJUNCTION_NOTE = 'لم أجد في المصادر المراجعة نصًا يفسّر «اجتماع» حاكم اليوم وحاكم الساعة بمعنى مستقل؛ نصوص البوني والأدهمي تخص الساعة من اليوم بعينها، فهي المعروضة، ولا يُخترع تفسير للاجتماع.';

/** بطاقة موضع من المواضع الـ168 */
export function hourCard(wd: number, index: number, goals: CategoryId[] = []): HourCard {
  const s = slotAt(wd, index); const r = readSlot(s);
  const sourceTexts = r.visible.map((t) => ({ src: SRC_LABEL[t.src], page: t.page, text: t.text }));
  return {
    wd, index, day: WEEKDAY_AR[wd], label: s.label, dayRuler: s.dayRuler, planet: s.planet, isDay: s.isDay, ordinal: s.ordinal,
    sourceTexts,
    purposes: r.specific.length ? r.specific.map((c) => CATEGORY[c].title).join('، ') : r.general ? 'عموم الخير (بنص المصدر)' : 'لم يذكر المصدر لها غرضًا خاصًا',
    names: hourNames(r, 4), dua: hourDua(r, goals),
    count: 'لا يوجد عدد تكرار موثق لهذه الساعة',
    status: AGREEMENT_LABEL[r.agreement],
    conjunction: CONJUNCTION_NOTE
  };
}
export const ALL_HOUR_CARDS = () => Array.from({ length: 168 }, (_, i) => hourCard(Math.floor(i / 24), (i % 24) + 1));

// ———— المناسبات ————
export type Occasion = 'morning' | 'evening' | 'work' | 'study' | 'meeting' | 'sleep';
export const OCCASIONS: Record<Occasion, { title: string; text: string[] }> = {
  morning: { title: 'دعاء الصباح', text: ['اللهم إني أستقبل هذا الصباح بذكرك وشكرك، فاجعله صباح خير وبركة وتوفيق.', 'اللهم بارك لي في وقتي وعملي، واكتب لي في يومي هذا خيرًا أعمله وخيرًا أُعطاه، واصرف عني شر ما فيه.'] },
  evening: { title: 'دعاء المساء', text: ['اللهم لك الحمد على ما أنعمت به عليّ في يومي هذا، ظاهرًا وباطنًا.', 'اللهم اغفر لي ما قصّرت فيه يومي، وتقبّل ما عملت من خير، واحفظني في ليلتي وأهلي ومالي.'] },
  work: { title: 'دعاء قبل العمل', text: ['اللهم إني أبدأ عملي متوكلًا عليك، فارزقني فيه الإتقان والأمانة والبركة، واجعله سببًا لرزق حلال ونفع للناس.', 'اللهم يسّر لي ما أمامي، وأعنّي على التركيز، واصرف عني التسويف والكسل.'] },
  study: { title: 'دعاء قبل الدراسة والاختبار', text: ['اللهم افتح عليّ في درسي هذا، وارزقني فهمًا لما أقرأ وحفظًا لما أتعلم وتذكّرًا عند الحاجة إليه.', 'اللهم اربط على قلبي عند الاختبار، واجعل ذهني حاضرًا ونفسي مطمئنة، ووفّقني لما بذلت فيه جهدي.'] },
  meeting: { title: 'دعاء قبل الاجتماعات', text: ['اللهم سدّد لساني، واهدِ قلبي، واجعل كلامي صادقًا نافعًا، وارزقني حسن الإصغاء وحسن القبول.', 'اللهم اكتب لهذا اللقاء الخير والاتفاق على ما يرضيك، واكفني الخصومة والجدال.'] },
  sleep: { title: 'دعاء قبل النوم', text: ['اللهم احفظني في نومي، واغفر لي ذنوبي، وأيقظني على طاعتك ونشاط في الخير.', 'اللهم اجعل نومي راحة لبدني وسكينة لقلبي، وارزقني رؤيا صالحة.'] }
};

/** دعاء الأهداف النشطة: فقرة لكل باب */
export function goalsDua(cats: CategoryId[]): string[] {
  const uniq = Array.from(new Set(cats)).filter((c) => CAT_PETITION[c]);
  if (!uniq.length) return [];
  return [...uniq.map((c) => `${OPEN} ${ya(CATEGORY[c].names.slice(0, 2))}، ${CAT_PETITION[c]}`), 'اللهم إني أخذت بالأسباب وتوكلت عليك، فاكتب لي ما فيه الخير، واصرف عني ما فيه الشر، ورضّني بقضائك.', CLOSE];
}
export const COMPOSED_NOTE = 'هذه أدعية شخصية مصاغة بلغة سليمة، وليست نصًا من القرآن أو السنة أو كتاب تراثي، ولا أعداد لها. ولا يُدّعى أن التوقيت الكوكبي يزيد استجابة الدعاء، ولا يؤثر الدعاء في إرادة أحد.';

// ———— جدول الساعات الأربع والعشرين ————
export interface TableHour extends PlanetaryHour { dayRuler: Planet; wd: number }
/** الساعات من شروق التاريخ إلى شروق اليوم التالي؛ النهار (الغروب−الشروق)/12 والليل (الشروق التالي−الغروب)/12 */
export function dayTable(iso: string, place: Pick<Place, 'lat' | 'lon' | 'tz'>, o?: CalcOptions) {
  const pd = planetaryDay(iso, place, o);
  const wd = DAY_RULER.indexOf(pd.ruler);
  return { ...pd, wd, hours: pd.hours.map((h) => ({ ...h, dayRuler: pd.ruler, wd })) as TableHour[] };
}
export const chaldeanNext = (p: Planet) => CHALDEAN[(CHALDEAN.indexOf(p) + 1) % 7];
