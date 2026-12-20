// محرك التفسير والإجابة المباشرة: يحوّل نتيجة التحليل الثلاثي إلى جواب عربي مخصص للغرض.
// القاعدة: النتيجة أولاً، والحسابات تفسير داعم لها. لا معنى بلا قاعدة، ولا عدد تكرار إلا الوارد، ولا حكم على رغبة أحد.
import { CATEGORY, normalizeAr, type CategoryId, type Window } from './requests';
import { PLANETS, type Planet } from './jafr';
import { metaOf, type FigureId } from './geomancy';
import { SIGNAL_LABEL, VERDICT_LABEL, type TripleResult } from './triple';
import { statedCount } from './guidance';

// ———————————— الأغراض ————————————
export type AimId = 'money' | 'help' | 'approval' | 'official' | 'promotion' | 'reconcile' | 'meet' | 'intimacy' | 'negotiate' | 'rights' | 'status' | 'general';
/** نوع الغرض يحدد قراءة أشكال الرمل: تحصيل / وصل / داخلي / حفظ / حركة */
export type AimKind = 'obtain' | 'connect' | 'inner' | 'protect' | 'move';

interface Dhikr { text: string; source: string }
interface AimDef { label: string; kind: AimKind; now: string[]; at: string[]; why: string; ref: string; dhikr?: Dhikr[] }
const SHARH: Dhikr = { text: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي', source: 'طه 25–28' };
const SAHL: Dhikr = { text: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا', source: 'ابن حبان في صحيحه' };
export const AIMS: Record<Exclude<AimId, 'general'>, AimDef> = {
  money: {
    label: 'طلب مبلغ مالي', kind: 'obtain',
    now: ['حدّد المبلغ بدقة وسببه، وموعد ردّه إن كان قرضاً، واكتبه في جملتين.', 'اختر وسيلة الطلب: لقاء أو اتصال، لا رسالة طويلة.'],
    at: ['اطلب صراحةً وبأدب، واذكر المبلغ والموعد، واترك للطرف الآخر حرية الاعتذار دون إلحاح.', 'إن كان قرضاً فاكتبه وأشهد عليه.'],
    why: 'الطلب المحدد الواضح أسهل قبولاً من الطلب العام، وكتابة الدين أمر قرآني.', ref: 'البقرة 282 (كتابة الدين)',
    dhikr: [SAHL]
  },
  help: {
    label: 'طلب مساعدة', kind: 'obtain',
    now: ['حدّد المساعدة المطلوبة بخطوة واحدة واضحة ووقت تقريبي.', 'فكّر بما تستطيع تقديمه في المقابل أو لاحقاً.'],
    at: ['اطلب المساعدة مباشرة، واقترح خطوة صغيرة محددة، واشكره أيّاً كان ردّه.'],
    why: 'الطلب الصغير المحدد يسهّل على الطرف الآخر القرار.', ref: 'حديث «والله في عون العبد ما كان العبد في عون أخيه» — مسلم',
    dhikr: [SAHL, SHARH]
  },
  approval: {
    label: 'الحصول على موافقة', kind: 'obtain',
    now: ['اكتب ما تطلب الموافقة عليه، وفائدته للطرف الآخر، والبديل المقبول لك إن رُفض.', 'جهّز ما يُطمئن (مستند، مثال، مدة تجربة).'],
    at: ['اعرض الطلب مختصراً مع الفائدة المشتركة، واستمع للاعتراض كاملاً قبل الرد، واقبل القرار.'],
    why: 'الموافقة قرار الطرف الآخر وحده؛ الممكن لك هو وضوح العرض وحسن التوقيت.', ref: 'دعاء موسى عليه السلام — طه 25–28',
    dhikr: [SHARH, SAHL]
  },
  official: {
    label: 'مقابلة مسؤول', kind: 'obtain',
    now: ['احجز موعداً عبر القناة الرسمية، وجهّز طلبك في ثلاث نقاط والمستندات.', 'اعرف اسم المسؤول ومنصبه وصلاحيته في طلبك.'],
    at: ['ابدأ بالتحية والسبب، واعرض الطلب ومستنداته، واختم بسؤال عن الخطوة التالية وموعدها.'],
    why: 'المسؤول يقرر بما يُعرض عليه؛ الإعداد والاختصار يزيدان فرصة الفهم.', ref: 'الإسراء 80 «وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا»',
    dhikr: [{ text: 'رَبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا', source: 'الإسراء 80' }]
  },
  promotion: {
    label: 'طلب ترقية', kind: 'obtain',
    now: ['اجمع إنجازاتك بالأرقام والتواريخ في صفحة واحدة.', 'حدّد المسؤولية التي تطلبها وما ستضيفه فيها.'],
    at: ['اطلب لقاءً مع مسؤولك، واعرض الإنجاز ثم الطلب، واسأل عمّا ينقصك إن لم يكن الآن.'],
    why: 'قرار الترقية يُبنى على ما يُعرض من أثر؛ والسؤال عن الناقص يحوّل الرفض إلى خطة.', ref: 'دعاء «رب زدني علماً» — طه 114',
    dhikr: [{ text: 'رَبِّ زِدْنِي عِلْمًا', source: 'طه 114' }, SAHL]
  },
  reconcile: {
    label: 'المصالحة', kind: 'connect',
    now: ['حدّد ما يخصّك من الخطأ واعتذر عنه دون شرط.', 'لا تفتح الحساب القديم ولا تطلب اعترافاً مقابلاً.'],
    at: ['ابدأ بالسلام وكلمة طيبة قصيرة، واقترح لقاءً هادئاً، واحترم إن طلب وقتاً.'],
    why: 'البدء بالسلام فضيلة ثابتة، والمصالحة لا تُفرض.', ref: 'حديث «وخيرهما الذي يبدأ بالسلام» — البخاري ومسلم؛ الحجرات 10',
    dhikr: [{ text: 'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا', source: 'الحشر 10' }]
  },
  meet: {
    label: 'التواصل واللقاء', kind: 'connect',
    now: ['أرسل رسالة قصيرة لطيفة تقترح فيها موعداً ومكاناً، واترك له حرية الاختيار.'],
    at: ['التزم بالموعد، وابدأ بما يهمّه هو، ولا تُطل.'],
    why: 'المبادرة منك، والقبول منه؛ لا يعرف الحساب رغبته.', ref: 'حديث «الكلمة الطيبة صدقة» — البخاري ومسلم',
    dhikr: [SAHL, SHARH]
  },
  intimacy: {
    label: 'المودة والعلاقة الحميمة', kind: 'connect',
    now: ['تواصل مع الشخص بلطف، واقترح اللقاء، واحترم رغبته وموافقته.', 'في علاقة مشروعة وبرضا الطرفين فقط.'],
    at: ['تهيئة المكان، والطيب، والكلام الطيب، والملاطفة قبل كل شيء.', 'الدعاء الوارد عند إتيان الأهل.'],
    why: 'الرضا المتبادل شرط، ولا يُستدل بأي حساب على رغبة الطرف الآخر.', ref: 'دعاء «بسم الله، اللهم جنّبنا الشيطان وجنّب الشيطان ما رزقتنا» — البخاري ومسلم',
    dhikr: [{ text: 'بِسْمِ اللَّهِ، اللَّهُمَّ جَنِّبْنَا الشَّيْطَانَ، وَجَنِّبِ الشَّيْطَانَ مَا رَزَقْتَنَا', source: 'البخاري ومسلم — عند إتيان الأهل' }, { text: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا', source: 'الفرقان 74' }]
  },
  negotiate: {
    label: 'التفاوض والإقناع', kind: 'obtain',
    now: ['حدّد حدّك الأدنى والأعلى، وما يمكنك التنازل عنه.', 'جهّز حجتين واضحتين ورقماً واحداً.'],
    at: ['ابدأ بما تتفقان عليه، ثم اعرض طلبك، واسأل عن حاجته هو، ولا تقبل تحت ضغط الوقت.'],
    why: 'التفاوض يُكسب بالإعداد ومعرفة البدائل.', ref: 'دعاء موسى عليه السلام — طه 25–28',
    dhikr: [SHARH]
  },
  rights: {
    label: 'استرداد الحق', kind: 'obtain',
    now: ['اجمع المستندات والتواريخ والشهود، واكتب مطالبتك بمبلغ أو أمر محدد.'],
    at: ['طالب بهدوء وكتابةً، وحدّد مهلة معقولة؛ وإن رُفض فالقنوات الرسمية (جهة العمل، الصلح، المحكمة).'],
    why: 'الحق يُسترد بالبيّنة والقنوات النظامية، لا بالقطيعة.', ref: 'حديث «البيّنة على المدعي» — البيهقي (أصله في الصحيحين)',
    dhikr: [{ text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', source: 'آل عمران 173' }]
  },
  status: {
    label: 'القبول والوجاهة', kind: 'obtain',
    now: ['اعتنِ بمظهرك وتحضيرك، وحدّد ما تريد أن يُعرف عنك في اللقاء.'],
    at: ['ادخل بهدوء وتحية، وتكلّم قليلاً وبوضوح، واستمع أكثر مما تتكلم.'],
    why: 'القبول عند الناس يتبع حسن الحضور والصدق.', ref: 'الإسراء 80'
  }
};

const KIND_OF_CAT: Record<CategoryId, AimKind> = {
  wealth: 'obtain', love: 'connect', intimacy: 'connect', status: 'obtain', presence: 'inner', mind: 'inner', poetry: 'inner', wellbeing: 'inner',
  protection: 'protect', eye: 'protect', negotiate: 'obtain', reconcile: 'connect', rights: 'obtain', career: 'obtain', travel: 'move'
};

const AIM_PATTERNS: [AimId, RegExp][] = [
  ['intimacy', /جماع|حميم|اجامع|نكاح/],
  ['reconcile', /صلح|مصالح|اصلاح|اتصالح/],
  ['rights', /حقي|استرداد|استرجاع|ارجاع حق|مستحقات/],
  ['promotion', /ترقي/],
  ['official', /مقابل\S* (ال)?(مسوول|مدير|وزير|مسوولين)|موعد مع (ال)?(مسوول|مدير)/],
  ['approval', /موافق|يوافق|توافق على|اذن|ياذن/],
  ['help', /مساعد|يساعد|(^|\s)عون|يعين/],
  ['negotiate', /تفاوض|اقناع|اقنع/],
  ['money', /(^|\s)(ال|ب|و|وال|بال)?(مال|مالا|مالي|مبلغ|مبلغا|ماليا|فلوس|بيزات|قرض|سلف|سلفه)(\s|$)/],
  ['meet', /لقاء|القاء|اقابل|التقي|اشوف|يتصل|تتصل|اتصال|تواصل|يكلمني|تكلمني|يرد علي|ترد علي/],
  ['status', /قبول|وجاه|هيبه/]
];

/** الغرض الدقيق من نص الطلب (يميّز مثلاً بين المساعدة والموافقة وكلاهما في باب التفاوض) */
export function detectAim(text: string, cats: CategoryId[], hasPerson: boolean): AimId {
  const t = normalizeAr(text);
  for (const [id, re] of AIM_PATTERNS) if (re.test(t)) {
    if (id === 'money' && !hasPerson) return 'general';
    if (id === 'meet' && !hasPerson) continue;
    return id;
  }
  const c = cats[0];
  if (hasPerson && c === 'wealth') return 'money';
  if (c === 'career') return 'promotion';
  if (c === 'reconcile') return 'reconcile';
  if (c === 'rights') return 'rights';
  return 'general';
}

/** كل الأغراض المذكورة في الطلب (مثل «الجماع أو اتصال من …»)، الأول هو الأساسي */
export function detectAims(text: string, cats: CategoryId[], hasPerson: boolean): AimId[] {
  const t = normalizeAr(text);
  const out = AIM_PATTERNS.filter(([id, re]) => re.test(t) && !((id === 'money' || id === 'meet') && !hasPerson)).map(([id]) => id);
  return out.length ? out : [detectAim(text, cats, hasPerson)];
}

// ———————————— قراءة أشكال الرمل بحسب نوع الغرض ————————————
/** قراءة رمزية حديثة مبنية على الدلالة العامة للشكل (geomancy.ts)، لا نص تراثي منقول */
const FIG_READ: Record<FigureId, Record<AimKind, string>> = {
  via: { obtain: 'حركة وتغيّر: الأمر يتحرك لكنه غير مستقر؛ يُقرأ أن الطلب يحتاج متابعة لا مرة واحدة', connect: 'تنقّل وتبدّل: التواصل ممكن لكنه متقلب', inner: 'تشتت وكثرة حركة؛ يحتاج الغرض إلى تثبيت وتكرار', protect: 'تغيّر الأحوال؛ يُقرأ مرور الأمر لا ثباته', move: 'موافق للسفر والتنقل في دلالته العامة' },
  populus: { obtain: 'جماعة: يتبع الأشكال المجاورة؛ الطلب يمر عبر أكثر من شخص', connect: 'اجتماع الناس: اللقاء في جماعة أيسر من الخلوة', inner: 'محايد؛ يتبع ما حوله', protect: 'محايد؛ يتبع ما حوله', move: 'سفر مع رفقة' },
  conjunctio: { obtain: 'التقاء ووساطة: يُقرأ أن الطلب يتيسر عبر وسيط أو اتفاق', connect: 'التقاء طرفين: دلالته العامة موافقة لباب الجمع والوصل', inner: 'جمع بين أمرين؛ مناسب للتعلم بالربط', protect: 'محايد', move: 'التقاء في الطريق' },
  carcer: { obtain: 'تقييد وتأخير: يُقرأ أن الطلب يتأخر أو يُحبس مؤقتاً', connect: 'انغلاق وتقييد: التواصل يحتاج صبراً ولا يُستعجل', inner: 'ثبات وحبس؛ يوافق الحفظ والتثبيت لا الانطلاق', protect: 'ثبات وتحصّن؛ يوافق الحفظ', move: 'تعطيل وتأخير للسفر' },
  fortunaMajor: { obtain: 'ظفر ثابت وعون: دلالته العامة مُيسِّرة للتحصيل', connect: 'عون ثابت: دلالة عامة مُيسِّرة', inner: 'قوة داخلية وثبات', protect: 'حفظ وعون', move: 'سفر بعون، أبطأ' },
  fortunaMinor: { obtain: 'ظفر سريع من الخارج وأقل ثباتاً: يُقرأ تيسيراً عاجلاً يحتاج حفظاً', connect: 'عون سريع عابر', inner: 'نشاط سريع لا يدوم', protect: 'عون من الخارج', move: 'موافق للسفر السريع' },
  acquisitio: { obtain: 'كسب ودخول: أوفق الأشكال لباب التحصيل في دلالتها العامة', connect: 'دخول وقبول: مُيسِّر', inner: 'تحصيل؛ موافق للتعلم', protect: 'محايد إلى مُيسِّر', move: 'كسب من السفر' },
  amissio: { obtain: 'خروج وفقد: يُقرأ أن المال أو الأمر يخرج لا يدخل', connect: 'ابتعاد: يوافق ترك الخصومة لا طلب الوصل', inner: 'تخفف؛ يوافق التخلص من عادة', protect: 'خروج الضرر في دلالته؛ يوافق ما يُراد التخلص منه', move: 'خروج وسفر' },
  laetitia: { obtain: 'فرح وارتفاع: دلالة مُيسِّرة', connect: 'سرور: مُيسِّر للمودة', inner: 'انشراح وصحة', protect: 'سلامة', move: 'سفر بسرور' },
  tristitia: { obtain: 'ثقل وهبوط: يُقرأ بطئاً وتعسّراً في الطلب', connect: 'ثقل في النفوس: لا يُستعجل الوصل', inner: 'ثقل؛ يوافق البناء البطيء والتأسيس', protect: 'ثبات الأساس', move: 'تأخر' },
  puella: { obtain: 'لين ووفاق: يتيسر الطلب باللطف', connect: 'لين وجمال ووفاق: موافق لباب المودة في دلالته العامة', inner: 'سكينة', protect: 'سلامة ولين', move: 'سفر لطيف' },
  puer: { obtain: 'اندفاع وحدّة: يُقرأ أن العجلة تضر الطلب', connect: 'حدّة وخصومة: تجنّب الجدال', inner: 'اندفاع؛ يحتاج تهدئة', protect: 'منافسة وخصومة', move: 'سفر بعجلة' },
  albus: { obtain: 'صفاء وتعقّل: الطلب يتيسر بالحجة الهادئة', connect: 'سلام وصفاء: مُيسِّر للصلح', inner: 'صفاء ذهن: موافق للفهم والحفظ', protect: 'سلامة', move: 'سفر آمن' },
  rubeus: { obtain: 'حدّة واضطراب: يُقرأ توتراً حول الطلب', connect: 'غضب واضطراب: لا يُفتح الموضوع في حدّة', inner: 'توتر', protect: 'اضطراب؛ يستحب التحصن بالأذكار', move: 'اضطراب في الطريق' },
  caput: { obtain: 'دخول وبداية: يُقرأ أن البدء مُيسَّر', connect: 'بداية جديدة', inner: 'بداية تعلّم', protect: 'دخول؛ محايد', move: 'بداية رحلة' },
  cauda: { obtain: 'خروج ونهاية: يُقرأ أن الأمر يقترب من نهايته لا بدايته', connect: 'نهاية؛ يوافق إغلاق خلاف قديم', inner: 'ترك عادة', protect: 'خروج الضرر في دلالته', move: 'عودة من سفر' }
};

export interface Line { label: string; text: string }
export interface RamlHouseRead { house: number; topic: string; figure: string; meaning: string; inHouse: string; relation: string; cls: string }
export interface Interpretation {
  aim: AimId; aimLabel: string; kind: AimKind;
  /** الغرض كما فهمه التطبيق */
  purpose: string;
  /** العبارة الحاكمة (من قائمة العبارات المفهومة) */
  headline: string;
  statuses: string[];
  /** معنى النتيجة بالنسبة إلى الغرض */
  meaning: string;
  now: { fit: 'yes' | 'partial' | 'no'; text: string };
  timing: { planet: Planet; start: number; end: number; running: boolean; outside: boolean } | null;
  whyTiming: string;
  doNow: string[];
  doAt: string[];
  whyAction: string;
  ref: string;
  dua: { text: string; source: string; count: string }[];
  /** أغراض أخرى في الطلب نفسه، لكل منها إجراءاته */
  also: { aim: AimId; label: string; now: string[]; at: string[]; ref: string }[];
  /** الحسبة المطلوبة للأمر خطوة خطوة (حساب لا حكم) */
  calc: { label: string; value: string }[];
  engines: { jafr: string; astro: string; raml: string };
  jafr: { what: string; value: string; why: string; relation: string; rule: string; meaning: string }[];
  astro: { whyPlanet: string; hour: string; met: string[]; unmet: string[]; alternative: string; activity: string };
  raml: { houses: RamlHouseRead[]; witnesses: string; judge: string; summary: string } | null;
  limits: string[];
}

export interface InterpretCtx {
  text: string; categories: CategoryId[]; qtype: string; personName: string | null; personSaved: boolean; periodLabel: string;
  chosen: Window | null; chosenOutside: boolean; tick: number; sourced: boolean; excerptCite?: string; aim?: AimId;
}

const P = (p: Planet) => PLANETS[p].name;

export function interpret(t: TripleResult, x: InterpretCtx): Interpretation {
  const cat = t.category;
  const c = CATEGORY[cat];
  const aim = x.aim ?? detectAim(x.text, x.categories, !!x.personName);
  const def = aim === 'general' ? null : AIMS[aim];
  const kind = def?.kind ?? KIND_OF_CAT[cat];
  const aimLabel = def?.label ?? c.title;
  const who = x.personName;
  const purpose = `${aimLabel}${who ? ` من ${who}` : ''} — ${x.periodLabel}`;

  // الفلك: هل الوقت الحالي مناسب رمزياً؟
  const a = t.astro;
  const hourInCat = c.planets.includes(a.hourPlanet);
  const core = a.checks.filter((k) => ['moon-sun', 'via', 'sig'].includes(k.id));
  const coreOk = core.every((k) => k.ok);
  const met = a.checks.filter((k) => k.ok).map((k) => k.label);
  const unmet = a.checks.filter((k) => !k.ok).map((k) => `${k.label} (${k.detail})`);
  const nowFit: Interpretation['now']['fit'] = hourInCat && coreOk ? 'yes' : hourInCat ? 'partial' : 'no';
  const nowText = nowFit === 'yes'
    ? `الساعة الجارية ساعة ${P(a.hourPlanet)}، وهو من كواكب «${c.title}»، وشروط الاختيار الأساسية متحققة. باقٍ ${Math.round(a.minutesLeft)} دقيقة.`
    : nowFit === 'partial'
      ? `الساعة الجارية ساعة ${P(a.hourPlanet)} (من كواكب الغرض)، لكن لم يتحقق: ${core.filter((k) => !k.ok).map((k) => k.label).join('؛ ')}.`
      : `الساعة الجارية ساعة ${P(a.hourPlanet)}، وليست من كواكب «${c.title}» (${c.planets.map(P).join('، ')}).`;

  const ch = x.chosen;
  const timing = ch ? { planet: ch.planet, start: ch.start, end: ch.end, running: ch.start <= x.tick, outside: x.chosenOutside } : null;
  const whyTiming = ch
    ? `اختيرت ساعة ${P(ch.planet)} لأن ${P(ch.planet)} من الكواكب المنسوبة إلى «${c.title}» في الموروث: ${c.planetWhy}${ch.personal ? ' وقُدّمت لأنها ساعة أحد كواكبك الشخصية.' : ''}${x.chosenOutside ? ` ولا توجد ساعة لكواكب الغرض داخل «${x.periodLabel}»، فهذه أقرب ساعة بعدها.` : ''}`
    : 'لا ساعة لكواكب الغرض في المدة القريبة.';

  // العبارات المفهومة
  const statuses: string[] = [];
  if (x.qtype === 'event') statuses.push('لا يمكن تحديد وقوع الحدث من الحسابات.');
  if (x.qtype === 'influence') statuses.push(`لا يمكن جعل ${who ?? 'أحد'} يتصل أو يرغب؛ المعروض توقيت لمبادرتك أنت.`);
  if (nowFit === 'yes') statuses.push(x.sourced ? 'الوقت الحالي مرتبط رمزيًا بالغرض وفق المصدر.' : 'الوقت الحالي مرتبط رمزيًا بالغرض في الموروث المنسوب (لم تُراجَع الصفحة).');
  if (nowFit === 'partial' || t.verdict === 'partial') statuses.push('يوجد توافق رمزي جزئي.');
  if (t.verdict === 'conflict') statuses.push('توجد دلالات تراثية متعارضة.');
  if (nowFit === 'no') statuses.push('التوقيت الحالي لا يطابق الشروط التراثية المحددة.');
  if (nowFit !== 'yes' && ch) statuses.push('يوجد توقيت رمزي بديل.');
  if (!x.sourced) statuses.push('لا توجد قاعدة موثقة تسمح بتفسير الأعداد لهذا الغرض.');
  const headline = statuses.find((s) => !s.startsWith('لا يمكن')) ?? statuses[0];

  // الرمل بحسب الغرض
  const r = t.raml;
  const raml = r ? (() => {
    const houses: RamlHouseRead[] = r.houseReadings.map((h, i) => {
      const m = metaOf(h.figure);
      return {
        house: h.house, topic: h.topic, figure: m.ar, cls: h.cls, meaning: m.meaning,
        inHouse: `${m.ar} في بيت ${h.topic}: ${FIG_READ[m.id][kind]}.`,
        relation: i === 0 ? `البيت ${h.house} هو البيت الأساسي لهذا الغرض لأن «${aimLabel}» يتعلق بـ${h.topic}.` : `بيت مساند للغرض (${h.topic}).`
      };
    });
    const jm = metaOf(r.judge);
    const rw = metaOf(r.rightWitness);
    const lw = metaOf(r.leftWitness);
    const witnesses = `الشاهد الأيمن ${rw.ar} (جانبك وبداية الأمر): ${FIG_READ[rw.id][kind]}. الشاهد الأيسر ${lw.ar} (الظروف الخارجية ومآل الطريق${who ? `، لا رغبة ${who}` : ''}): ${FIG_READ[lw.id][kind]}.`;
    const judge = `الحاكم ${jm.ar} (خلاصة الهيئة): ${FIG_READ[jm.id][kind]}.`;
    const summary = `بيت الغرض ${houses[0].figure} والحاكم ${jm.ar}: ${SIGNAL_LABEL[r.signal]} لغرض «${aimLabel}».`;
    return { houses, witnesses, judge, summary };
  })() : null;

  // الجفر: لماذا وماذا يعني
  const j = t.jafr;
  const noRule = x.sourced && x.excerptCite ? `في مكتبتك نص لهذا الباب (${x.excerptCite})؛ راجعه، ولا يستنتج التطبيق منه حكماً على العدد.` : 'لا توجد قاعدة موثقة في مكتبتك تعطي هذا العدد معنى لهذا الغرض؛ لذلك لا يُبنى عليه حكم.';
  const jafr: Interpretation['jafr'] = [];
  const mine = j.self?.total ?? j.personal;
  if (mine) jafr.push({
    what: 'عددك الشخصي', value: j.self ? `${j.self.steps} = ${j.self.total}` : String(mine),
    why: `مجموع حروف اسمك${j.self?.mother ? ' واسم أمك' : ''} بالجُمَّل ${j.school}، وهو العدد المتداول في كتب الجفر لتمثيل السائل.`,
    relation: `يُقارن بأعداد أسماء الباب (${j.names.slice(0, 3).map((n) => `${n.name} ${n.value}`).join('، ')}) بحثاً عن موافقة عددية.`,
    rule: 'حساب الجُمَّل الكبير (أبجد هوز) — حساب رياضي قابل للتحقق.',
    meaning: j.matches.length ? `عددك يساوي مجموع: ${j.matches.map((m) => m.names.join(' + ')).join('، ')}. الموافقة تُستعمل عند بعضهم لاختيار الاسم للذكر بمعناه، لا لعدد التكرار. ${noRule}` : noRule
  });
  if (j.other) jafr.push({
    what: `عدد ${j.other.label}`, value: `${j.other.steps} = ${j.other.total}`,
    why: 'يُحسب الطرف الآخر بالطريقة نفسها لأن الطلب متعلق به.',
    relation: 'يُجمع مع عددك ويُطرح منه في قراءة العلاقة عند من يستعملها.',
    rule: 'الجُمَّل الكبير — حساب.',
    meaning: `لا يدل هذا العدد على رغبة ${j.other.label} أو قراره. ${noRule}`
  });
  if (j.joint) jafr.push({
    what: 'المجموع المشترك والفرق', value: `${j.joint.reduce.join(' ← ')} · الفرق ${j.joint.diff}`,
    why: 'يجمع بعض المصنفين عددي الطرفين ويختزلونه لقراءة صلة بينهما.',
    relation: `صلة الطرفين في غرض «${aimLabel}».`,
    rule: 'جمع واختزال بجمع الأرقام — حساب.',
    meaning: noRule
  });
  if (j.purpose) jafr.push({
    what: 'كلمة الغرض', value: `«${j.purpose.word}» = ${j.purpose.value}`,
    why: 'قيمة الكلمة التي عبّرت بها عن غرضك، لمقارنتها بعددك.',
    relation: mine ? `الفرق بين عددك وكلمة الغرض = ${Math.abs(mine - j.purpose.value)}.` : 'لا عدد شخصي للمقارنة.',
    rule: 'الجُمَّل الكبير — حساب.', meaning: noRule
  });
  const jafrLine = mine
    ? `${j.self ? `عددك ${mine}` : `عددك ${mine}`}${j.other ? `، وعدد ${j.other.label} ${j.other.total}` : ''}${j.joint ? `، والمجموع ${j.joint.total}` : ''}. الحساب صحيح، و${x.sourced ? 'في مكتبتك نص للباب يُراجَع' : 'لا قاعدة موثقة تفسّره لهذا الغرض'}.`
    : 'لا عدد شخصي: أدخل اسمك واسم أمك في الملف الشخصي.';

  const astroLine = `${nowFit === 'yes' ? 'الساعة الحالية مناسبة رمزياً' : nowFit === 'partial' ? 'الساعة الحالية لكوكب الغرض مع شروط ناقصة' : 'الساعة الحالية ليست لكوكب الغرض'}؛ ${met.length} من ${a.checks.length} شروط اختيار متحققة${ch && nowFit !== 'yes' ? `، والبديل ساعة ${P(ch.planet)}` : ''}.`;
  const ramlLine = raml ? raml.summary : 'لم يُضرب الرمل لهذا الطلب؛ اضربه إن أردت القراءة الرملية (لا يُعاد الضرب تلقائياً).';

  // المعنى بالنسبة إلى الغرض
  const parts: string[] = [];
  parts.push(nowFit === 'yes' ? `التوقيت الآن مرتبط رمزياً بغرض «${aimLabel}».` : ch ? `التوقيت الأنسب رمزياً لـ«${aimLabel}» هو ساعة ${P(ch.planet)} المحددة أدناه، لا الساعة الحالية.` : `لا توقيت قريب لكواكب «${aimLabel}».`);
  if (raml) parts.push(`الرمل: ${raml.houses[0].inHouse} ${raml.judge}`);
  parts.push(`الحكم المجمّع: ${VERDICT_LABEL[t.verdict]}${t.verdict === 'insufficient' ? ' (لم يُضرب الرمل)' : ''}.`);
  if (who) parts.push(`لا تحدد الحسابات قرار ${who} ولا رغبته؛ المعروض توقيت لمبادرتك واستعدادك.`);
  if (x.qtype === 'event') parts.push('ولا تحدد وقوع الحدث أو موعده.');
  const meaning = parts.join(' ');

  // ماذا أفعل؟
  const doNow = def ? def.now : c.practice.slice(0, 2);
  const doAt = def ? def.at : [`ابدأ في الساعة المختارة بالخطوة العملية الأهم: ${c.practice[0] ?? 'ما يخدم الغرض مباشرة'}`];
  const others = detectAims(x.text, x.categories, !!who).filter((id) => id !== aim && id !== 'general') as Exclude<AimId, 'general'>[];
  const also = others.map((id) => ({ aim: id, label: AIMS[id].label, now: AIMS[id].now, at: AIMS[id].at, ref: AIMS[id].ref }));
  const seen = new Set<string>();
  const dua = [...(def?.dhikr ?? []), ...others.flatMap((id) => AIMS[id].dhikr ?? []), ...c.duas]
    .filter((d) => (seen.has(d.text) ? false : (seen.add(d.text), true)))
    .map((d) => { const n = statedCount(d.text, d.source); return { text: d.text, source: d.source, count: n ? `العدد الوارد: ${n}` : 'لم يرد عدد محدد في المصدر' }; });
  const calc: Interpretation['calc'] = [];
  calc.push({ label: `اسمك${j.self?.mother ? ' + اسم أمك' : ''} (الجُمَّل ${j.school})`, value: j.self ? `${j.self.steps} = ${(j.personalReduce ?? [j.self.total]).join(' ← ')}` : mine ? String(mine) : 'غير محسوب: أدخل اسمك واسم أمك في الملف الشخصي' });
  if (who) calc.push({ label: `اسم ${who}${j.other?.mother ? ' + اسم أمها/أمه' : ''}`, value: j.other ? `${j.other.steps} = ${j.other.total}${j.other.mother ? '' : ' (الاسم وحده؛ أضف اسم الأم لحساب أدق)'}` : `غير محسوب: احفظ ${who} في «الأشخاص» ليُحسب` });
  if (j.joint) calc.push({ label: 'المجموع المشترك ← الاختزال · الفرق', value: `${j.joint.reduce.join(' ← ')} · الفرق ${j.joint.diff}` });
  if (j.purpose) calc.push({ label: `كلمة الغرض «${j.purpose.word}»`, value: String(j.purpose.value) });
  calc.push({ label: 'كواكب الغرض', value: `${c.planets.map(P).join('، ')} — ساعاتها هي التوقيت المختار` });
  calc.push({ label: 'شروط القمر والاختيار', value: `${met.length} من ${a.checks.length} متحققة الآن${unmet.length ? ` (الناقص: ${a.checks.filter((k) => !k.ok).map((k) => k.label.split(' (')[0]).slice(0, 2).join('؛ ')})` : ''}` });
  calc.push({ label: `الرمل (بيوت ${c.houses.join('، ')})`, value: raml ? raml.summary : 'لم يُضرب بعد — اضربه من «الحكم المجمّع» أو «لوحة الرمل»' });

  return {
    aim, aimLabel, kind, purpose, headline, statuses, meaning,
    now: { fit: nowFit, text: nowText }, timing, whyTiming,
    doNow, doAt, whyAction: def?.why ?? `إرشادات «${c.title}» العملية؛ لا تعارض أي حكم رمزي.`, ref: def?.ref ?? (c.duas[0] ? c.duas[0].source : 'لم تُراجَع الصفحة'),
    dua, also, calc, engines: { jafr: jafrLine, astro: astroLine, raml: ramlLine }, jafr,
    astro: {
      whyPlanet: `${c.planets.map(P).join(' و')} ${c.planets.length > 1 ? 'منسوبان' : 'منسوب'} إلى «${c.title}»: ${c.planetWhy}`,
      hour: nowText, met, unmet,
      alternative: ch && nowFit !== 'yes' ? `ساعة ${P(ch.planet)}${ch.personal ? ' (ساعتك)' : ''}` : nowFit === 'yes' ? 'الساعة الحالية نفسها' : 'لا بديل قريب',
      activity: (def?.at ?? doAt)[0]
    },
    raml,
    limits: [
      'النتيجة رمزية وليست تنبؤاً ولا ضماناً، ولا نسبة نجاح.',
      who ? `لا يُعرف بالحساب قرار ${who} ولا نيته، ولا يُقدَّم ما يؤثر في إرادته.` : 'لا يُعرف بالحساب ما سيقع.',
      'قراءات أشكال الرمل بحسب الغرض اجتهاد رمزي مبني على الدلالة العامة للشكل، لا نص منقول.',
      'ما لم يُراجَع من الصفحات موسوم «لم تُراجَع الصفحة».'
    ]
  };
}

