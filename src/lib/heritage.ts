// «الأصول»: ما نُقل من كتب الأحكام والنقد نصاً، وما يُحسب على قواعدها.
// كل نص هنا منقول بلفظه من نسخة رقمية محققة (مشروع OpenITI) مع الطبعة والصفحة؛ الحذف يُعلَّم بـ«…».
// علامة الصفحة في تلك النسخ تقع في آخر الصفحة، فالصفحة المذكورة هي التي يقع فيها أول النص المنقول.
// الحساب هنا تطبيق آلي لقاعدة الكتاب، وليس تصحيحاً لها ولا دليلاً على صحتها؛ وقسم «النقد» يُعرض معه دائماً.
import { SIGN_RULER, type Planet } from './jafr';
import { signOf, degInSign } from './sky';
import type { CategoryId } from './requests';

// ———— المصادر ————
export type HeritageSourceId = 'qabisi' | 'abumashar' | 'abumashar_kabir' | 'biruni' | 'khaldun' | 'qayyim' | 'khatib';
export const HERITAGE_SOURCES: Record<HeritageSourceId, { author: string; title: string; edition: string; kind: 'أحكام' | 'نقد'; via?: string; para?: boolean }> = {
  qabisi: {
    author: 'أبو الصقر القبيصي (ق4هـ)', title: 'المدخل إلى صناعة أحكام النجوم', kind: 'أحكام',
    edition: 'تحقيق وترجمة تشارلز برنيت وكيجي ياماموتو وميتشيو يانو، لندن وتورينو 2004'
  },
  abumashar: {
    author: 'أبو معشر البلخي (ت272هـ)', title: 'مختصر المدخل', kind: 'أحكام',
    edition: 'تحقيق تشارلز برنيت وكيجي ياماموتو وميتشيو يانو، ليدن 1994'
  },
  abumashar_kabir: {
    author: 'أبو معشر البلخي (ت272هـ)', title: 'المدخل الكبير إلى علم أحكام النجوم', kind: 'أحكام',
    edition: 'تحقيق وترجمة كيجي ياماموتو وتشارلز برنيت، بريل، ليدن وبوسطن 2019، ج1',
    via: 'عن النسخة الرقمية في مدونة فورتسبورغ العربية اللاتينية (مشروع OpenITI)؛ النص العربي في الصفحات الزوجية، والصفحة المذكورة صفحة أول النص بحسب علامات النسخة'
  },
  biruni: {
    author: 'أبو الريحان البيروني (ت440هـ)', title: 'التفهيم لأوائل صناعة التنجيم', kind: 'أحكام', para: true,
    edition: 'صورة مخطوط المتحف البريطاني في طبعة ر. رامزي رايت مع ترجمته، لندن 1934',
    via: 'قراءة يدوية من صور صفحات المخطوط في تلك الطبعة (أرشيف الإنترنت)، لا من نسخة نصية محققة؛ ما بعده [؟] قراءة غير مؤكدة. الإحالة برقم الفقرة وصفحة الترجمة الإنجليزية المقابلة'
  },
  khaldun: {
    author: 'ابن خلدون (ت808هـ)', title: 'المقدمة (ديوان المبتدأ والخبر، ج1)', kind: 'نقد',
    edition: 'تحقيق خليل شحادة، دار الفكر، بيروت، ط2 1408هـ/1988م'
  },
  qayyim: {
    author: 'ابن قيم الجوزية (ت751هـ)', title: 'مفتاح دار السعادة', kind: 'نقد',
    edition: 'دار الكتب العلمية، بيروت (ج2)'
  },
  khatib: {
    author: 'الخطيب البغدادي (ت463هـ)', title: 'القول في علم النجوم', kind: 'نقد',
    edition: 'دار أطلس، الرياض، ط1 1420هـ/1999م'
  }
};
export interface Quote { source: HeritageSourceId; page: string; text: string }
export const cite = (q: Pick<Quote, 'source' | 'page'>) => `${HERITAGE_SOURCES[q.source].author}، «${HERITAGE_SOURCES[q.source].title}»، ${HERITAGE_SOURCES[q.source].edition}، ${HERITAGE_SOURCES[q.source].para ? 'الفقرة ' : 'ص'}${q.page}`;

/** كتب طُلبت ولم يُعثر على نصها في المصادر المفتوحة المتاحة للتطبيق — تُذكر كما هي ولا يُنقل عنها شيء */
export const UNAVAILABLE = [
  { title: 'البيروني، «التفهيم لأوائل صناعة التنجيم» (بقية الكتاب)', why: 'لا نسخة نصية مفتوحة متاحة؛ نُقلت الفقرات 390 و391 و393 فقط قراءةً من صور المخطوط، ولم يُنقل غيرها.' },
  { title: 'الفارابي، «النكت فيما يصح وما لا يصح من أحكام النجوم»', why: 'لا نسخة نصية مفتوحة متاحة؛ لم يُنقل منه شيء.' },
  { title: '«غاية الحكيم» المنسوب إلى المجريطي', why: 'كتاب سحر نجومي وطلاسم؛ له قسم مستقل «غاية الحكيم» (من طبعة ريتر المصورة) للدراسة والأغراض النافعة فقط، ولا يُحوَّل شيء منه إلى أعمال ولا يدخل في أحكام هذا التبويب.' },
  { title: 'توفيق فهد، آنا ماري شيمل', why: 'دراسات حديثة محفوظة الحقوق؛ لم يُنقل منها شيء.' }
] as const;

// ———— الحظوظ الخمسة (القبيصي، الفصل الأول) ————
/** درجات الأشراف: البرج (الحمل=0) والدرجة — القبيصي ص22 («فإن الشمس تشرف في الحمل في تسع عشرة درجة…») */
export const EXALT_DEGREE: Record<Planet, [number, number]> = {
  sun: [0, 19], moon: [1, 3], saturn: [6, 21], jupiter: [3, 15], mars: [9, 28], venus: [11, 27], mercury: [5, 15]
};
/** أرباب المثلثات الثلاثة [نهاراً، ليلاً، الشريك] — النار، التراب، الهواء، الماء (القبيصي ص22–24) */
export const TRIPLICITY3: [Planet, Planet, Planet][] = [
  ['sun', 'jupiter', 'saturn'], ['venus', 'moon', 'mars'], ['saturn', 'mercury', 'jupiter'], ['venus', 'mars', 'moon']
];
/** حدود المصريين كما في جدول القبيصي ص26: لكل برج [الكوكب، عدد الدرج] بالترتيب */
export const TERMS: [Planet, number][][] = [
  [['jupiter', 6], ['venus', 6], ['mercury', 8], ['mars', 5], ['saturn', 5]],
  [['venus', 8], ['mercury', 6], ['jupiter', 8], ['saturn', 5], ['mars', 3]],
  [['mercury', 6], ['jupiter', 6], ['venus', 5], ['mars', 7], ['saturn', 6]],
  [['mars', 7], ['venus', 6], ['mercury', 6], ['jupiter', 7], ['saturn', 4]],
  [['jupiter', 6], ['venus', 5], ['saturn', 7], ['mercury', 6], ['mars', 6]],
  [['mercury', 7], ['venus', 10], ['jupiter', 4], ['mars', 7], ['saturn', 2]],
  [['saturn', 6], ['mercury', 8], ['jupiter', 7], ['venus', 7], ['mars', 2]],
  [['mars', 7], ['venus', 4], ['mercury', 8], ['jupiter', 5], ['saturn', 6]],
  [['jupiter', 12], ['venus', 5], ['mercury', 4], ['saturn', 5], ['mars', 4]],
  [['mercury', 7], ['jupiter', 7], ['venus', 8], ['saturn', 4], ['mars', 4]],
  [['mercury', 7], ['venus', 6], ['jupiter', 7], ['mars', 5], ['saturn', 5]],
  [['venus', 12], ['jupiter', 4], ['mercury', 3], ['mars', 9], ['saturn', 2]]
];
/** الترتيب الذي تتوالى به الوجوه، ابتداءً بالمريخ في أول الحمل (القبيصي ص28) */
const FACE_ORDER: Planet[] = ['mars', 'sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter'];

export function termLord(lon: number): Planet {
  const d = degInSign(lon);
  let acc = 0;
  for (const [p, n] of TERMS[signOf(lon)]) { acc += n; if (d < acc) return p; }
  return TERMS[signOf(lon)][4][0];
}
export const faceLord = (lon: number): Planet => FACE_ORDER[(signOf(lon) * 3 + Math.floor(degInSign(lon) / 10)) % 7];

/** «صاحب البيت له خمس قوى وصاحب الشرف له أربع قوى وصاحب المثلثة له ثلث قوى وصاحب الحد له قوتان وصاحب الوجه له قوة واحدة» — القبيصي ص32 */
export const POWERS = { house: 5, exaltation: 4, triplicity: 3, term: 2, face: 1 } as const;
export type PowerKind = keyof typeof POWERS;
export const POWER_LABEL: Record<PowerKind, string> = { house: 'البيت', exaltation: 'الشرف', triplicity: 'المثلثة', term: 'الحد', face: 'الوجه' };

export interface PlanetPowers { planet: Planet; total: number; parts: { kind: PowerKind; points: number }[] }
/** قوى كل كوكب في موضع من الفلك. المثلثة لربّها بحسب النهار أو الليل، كما في مثال القبيصي (الشمس في الحمل نهاراً). الشرف للبرج كله كما في المثال. */
export function powersAt(lon: number, isDay: boolean): PlanetPowers[] {
  const sign = signOf(lon);
  const add = new Map<Planet, PlanetPowers>();
  const give = (p: Planet, kind: PowerKind) => {
    const e = add.get(p) ?? { planet: p, total: 0, parts: [] };
    e.parts.push({ kind, points: POWERS[kind] }); e.total += POWERS[kind]; add.set(p, e);
  };
  give(SIGN_RULER[sign], 'house');
  const ex = (Object.keys(EXALT_DEGREE) as Planet[]).find((p) => EXALT_DEGREE[p][0] === sign);
  if (ex) give(ex, 'exaltation');
  give(TRIPLICITY3[sign % 4][isDay ? 0 : 1], 'triplicity');
  give(termLord(lon), 'term');
  give(faceLord(lon), 'face');
  return [...add.values()].sort((a, b) => b.total - a.total);
}

/** المستولي على موضع: أكثر الكواكب قوى فيه. إن تساوى اثنان فأكثر في الأعلى يُذكرون جميعاً ولا يُرجَّح بينهم آلياً. */
export function almutenOf(lon: number, isDay: boolean) {
  const all = powersAt(lon, isDay);
  const top = all.filter((x) => x.total === all[0].total);
  return { winners: top.map((x) => x.planet), tie: top.length > 1, all };
}

// ———— البيوت ودلالاتها (القبيصي ص48–54) ————
export const HOUSE_TEXT: Quote[] = [
  { source: 'qabisi', page: '48', text: 'يقال له الطالع وهو يدل على النفس والأبدان والحياة وعلى ابتداءات الأعمال وأمر المسائل والبلاغة والمنطق والكلام والأخبار وما يضمره السائل في نفسه' },
  { source: 'qabisi', page: '50', text: 'الثاني بيت المال والمعاش والأعوان' },
  { source: 'qabisi', page: '50', text: 'الثالث بيت الإخوة والأخوات والأقرباء والمودة والأصهار والفقه والدين والأخبار والرسل والنقلة والسفر القريب' },
  { source: 'qabisi', page: '50', text: 'الرابع بيت الآباء والعقارات والعواقب والكنوز وكل أمر مستور خفي' },
  { source: 'qabisi', page: '50', text: 'الخامس بيت الولد واللذة والأكل والشرب والرسل والهدايا' },
  { source: 'qabisi', page: '52', text: 'السادس بيت المرض والعبيد والإماء' },
  { source: 'qabisi', page: '52', text: 'السابع بيت النساء والتزويج والخصومات والمنازعين والشركاء والأضداد' },
  { source: 'qabisi', page: '52', text: 'الثامن بيت الخوف والموت والمواريث وأسبابه وأموال النساء…' },
  { source: 'qabisi', page: '52', text: 'التاسع بيت السفر والغربة والطرق والدين والعبادة والعلوم والفلسفة والكتب والرسل والأخبار والرؤيا' },
  { source: 'qabisi', page: '52', text: 'العاشر بيت السلطان والأعمال والرفعة والملك والذكر والصوت والصنائع والأمهات' },
  { source: 'qabisi', page: '54', text: 'الحادي عشر بيت الرجاء والسعادة والحمد والأصدقاء والثناء والأعوان واللباس والكسوة والطيب والرتبة والألفة والعشق والسرور' },
  { source: 'qabisi', page: '54', text: 'الثاني عشر بيت الأعداء والشقاء والحزن والغموم والحسد والنميمة والمكر والحيل والدواب' }
];
/** «فعطارد يفرح في الطالع والقمر في الثالث والزهرة في الخامس والمريخ في السادس والشمس في التاسع والمشتري في الحادي عشر وزحل في الثاني عشر» — ص54 */
export const JOY: Record<Planet, number> = { mercury: 1, moon: 3, venus: 5, mars: 6, sun: 9, jupiter: 11, saturn: 12 };

// ———— الكواكب (القبيصي، الفصل الثاني) ————
export interface PlanetLore { nature: 'سعد' | 'نحس' | 'ممتزج' | 'سعد بالنظر نحس بالمقارنة'; orb: number; firdar: number; day: string; quote: Quote }
export const PLANET_LORE: Record<Planet, PlanetLore> = {
  saturn: { nature: 'نحس', orb: 9, firdar: 11, day: 'السبت', quote: { source: 'qabisi', page: '62', text: 'زحل نحس ذكر نهاري وهو دليل الآباء إذا كان المولد ليليا…' } },
  jupiter: { nature: 'سعد', orb: 9, firdar: 12, day: 'الخميس', quote: { source: 'qabisi', page: '64', text: 'المشتري سعد ذكر نهاري وهو دليل المال… ومن الصناعات الديانة كالقضاء والحكومات والصلح بين الناس والسعي في الخير' } },
  mars: { nature: 'نحس', orb: 8, firdar: 7, day: 'الثلاثاء', quote: { source: 'qabisi', page: '68', text: 'المريخ نحس ذكر ليلي يؤثر الحرارة واليبس وهو دليل الإخوة والأسفار' } },
  sun: { nature: 'سعد بالنظر نحس بالمقارنة', orb: 15, firdar: 10, day: 'الأحد', quote: { source: 'qabisi', page: '70', text: 'الشمس سعد بالنظر نحس بالمقارنة… وتدل على السلطان الأعظم… ولها من الصناعات الملك والرياسة' } },
  venus: { nature: 'سعد', orb: 7, firdar: 8, day: 'الجمعة', quote: { source: 'qabisi', page: '74–76', text: 'الزهرة سعد أنثى ليلية وهي دليل النساء والأزواج… وتدل على الصداقة والهوى واللهو والمودة' } },
  mercury: { nature: 'ممتزج', orb: 7, firdar: 13, day: 'الأربعاء', quote: { source: 'qabisi', page: '78', text: 'عطارد ممتزج ذكر نهاري يميل طبعه إلى ما مازجه من الكواكب والبروج… ومن الأعمال التمييز والخطب والبلاغة والأعمال التي تنتج بالرياضات كالتجارة' } },
  moon: { nature: 'سعد', orb: 12, firdar: 9, day: 'الاثنين', quote: { source: 'qabisi', page: '80', text: 'القمر سعد أنثى ليلي يؤثر البرد والرطوبة وهو دليل الأمهات إذا كان المولد ليليا… ومن الأعمال البرد والإخبار' } }
};

// ———— أرباب الساعات ودلالات الكواكب: «المدخل الكبير» لأبي معشر و«التفهيم» للبيروني ————
/** أبو معشر، القول السادس الفصل 33 «في أرباب الأيام والساعات»، والفصل 32 في أرباع اليوم */
export const HOUR_LORDS_KABIR: Quote[] = [
  { source: 'abumashar_kabir', page: '710', text: 'أما أرباب الأيام والساعات فإنه بدئ بها من يوم الأحد فجعلوه للكوكب النهاري الذي هو الشمس وذلك لأن الشمس هي الكوكب الذي بطلوعه يكون النهار وبغيبته يكون الليل فبدؤوا به فجعلوه رب اليوم الذي يسمى باسم الواحد وهو الأحد وجعلوه رب الساعة الأولى منه ثم جعلوا الساعة الثانية منه للزهرة لأن فلكها يتلو فلك الشمس وكذلك جعلوا أرباب الساعات على هذا النحو من توالي الكواكب في أفلاكها حتى عادوا إلى الشمس…ثم نظروا إلى الكوكب الذي انتهى إليه العدد عند المرة الخامسة والعشرين فجعلوه رب اليوم الذي يتلوه وجعلوه رب الساعة الأولى من ذلك اليوم أيضا' },
  { source: 'abumashar_kabir', page: '712', text: 'فأما عدد ساعات الأيام السبعة فإنها تكون مائة وثمانيا وستين ساعة ويكون لكل كوكب من الكواكب السبعة في كل أسبوع أربع وعشرون ساعة مقدار عدد ساعات يوم وليلة' },
  { source: 'abumashar_kabir', page: '712', text: 'واعلم أن ابتداء ساعات النهار إنما هو من ابتداء طلوع الشمس من الأفق المشرقي وابتداء ساعات الليل إنما هو من عند غيبوبة جرم الشمس من أفق المغرب' },
  { source: 'abumashar_kabir', page: '708', text: 'فالربع الأول من النهار والليل وهو ثلاث ساعات موافق لطبيعة الهواء والربيع وهو حار رطب والربع الثاني من النهار والليل موافق لطبيعة النار والصيف وهو حار يابس والربع الثالث من النهار والليل موافق لطبيعة الأرض والخريف وهو بارد يابس والربع الرابع من النهار والليل موافق لطبيعة الماء والشتاء وهو بارد رطب' }
];
/** البيروني، «التفهيم»: الفقرة 390 «كيف قسمة الأيام بينها» و391 «فهل في هذا الخلاف» و393 (قراءة من صور المخطوط) */
export const HOUR_LORDS_TAFHIM: Quote[] = [
  { source: 'biruni', page: '390 (ترجمة رايت ص237–238)', text: 'ابتُدئ بأول ساعة من أول الأيام وهو يوم الأحد للكوكب الذي هو السبب الأدنى في النهار والليل وسائسهما [؟] وهو الشمس، ثم الساعة الثانية للكوكب الذي يتلوه في ترتيب الأفلاك من العلو إلى السفل وهو الزهرة، والساعة الثالثة لعطارد، والرابعة للقمر، والخامسة لزحل، على النضد إلى اليوم الثاني وهو الاثنين، وقد صارت نوبة الساعة الأولى منه للقمر والثانية لزحل، على هذا المثال إلى يوم الأحد الآتي، وقد عادت نوبة الساعة الأولى منه إلى الشمس؛ فعُرف أرباب الساعات بذلك، ونُسب كل يوم إلى الكوكب الذي له الساعة الأولى منه. وقوم نسبوا أفراد الساعات إلى الذكورة وأزواجها إلى الأنوثة، فجعلوا الساعة الأولى من كل يوم مذكرة والثانية مؤنثة والثالثة مذكرة، واستمروا على ذلك إلى تمام ساعات اليوم' },
  { source: 'biruni', page: '391 (ترجمة رايت ص238)', text: 'الهند في هذا الباب أحكم [؟] استعمالاً، لأنهم يجعلون ساعات اليوم الأربع وعشرين من طلوع الشمس منها إلى طلوعها كلها لصاحب اليوم، والليل تابع النهار، لا يجعلون له صاحباً على حدة، ولا يستعملون غير الساعات المستوية، وهذا هو الأقرب إلى القياس. فأما المنجمون عندنا فإنهم يُفردون الليل بقسمة [؟] عن صاحب النهار، ويعيّنون [؟] صاحب الليل، ويستعملون فيه الساعات المعوجة، فيكون صاحب الليل لكل يوم هو الثالث عشر من صاحب اليوم في التعديد المتحدر، والتسهيل [؟] هو السادس من هذا التعديد أو الثالث منه في التعديد المتصاعد، ولهذا الخطوط من هذا النوع من الساعات في الأسطرلاب، وذلك أن البعيد من الطبع مبني على الوضع' },
  { source: 'biruni', page: '393 (ترجمة رايت ص239)', text: 'فأما الطالع وصاحب الساعة فلا يكون للبلد محفوظاً… فساد ذلك ظاهر جداً' }
];
export const TAFHIM_NOTE = 'البيروني ينقل طريقة أرباب الساعات ويقدّم عليها طريقة الهند (صاحب اليوم لساعاته الأربع والعشرين بالساعات المستوية) ويقول إنها «الأقرب إلى القياس»، ويصف تقسيم الليل بالساعات المعوجة بأنه «مبني على الوضع» (أي اصطلاح). التطبيق يحسب بالطريقة الشائعة (الساعات المعوجة والترتيب الكلداني) لأنها التي عليها نصوص المنافع، وهذا النقد يُعرض معها.';
/** أبو معشر، القول السابع الفصل 9 «في طبائع الكواكب السبعة وخاصة دلالتها»: منقول ما يتصل بالمنافع، والحذف معلَّم بـ«…» */
export const PLANET_SIGNIF_CAVEAT: Quote = { source: 'abumashar_kabir', page: '802', text: 'وكل شيء نذكره في هذا الفصل من دلالة كل كوكب فإنه لا يجتمع في إنسان واحد ولكنه ربما اجتمع فيه منها أشياء كثيرة على قدر حال الكوكب في نفسه وحاله من بيوت الفلك' };
export const PLANET_SIGNIF: Record<Planet, Quote> = {
  saturn: { source: 'abumashar_kabir', page: '802', text: 'فأما زحل فإن طبيعته باردة يابسة…ويدل على أعمال الرطوبة والحراثة والفلاحة وأصحاب الضياع وعمارة الأرضين والبناء والمياه والأنهار وتقدير الأشياء وقسام الأرضين وعلى الثروة وكثرة المال والصناع بأيديهم' },
  jupiter: { source: 'abumashar_kabir', page: '804', text: 'وأما المشتري فإن طبيعته حارة رطبة هوائية معتدلة ويدل على النفس التي تغذو وعلى الحياة والأجسام الحيوانية والأولاد وأولاد الأولاد والحمال وعلى العلماء والفقهاء والقضاة بين الناس والإنصاف والتثبت والفهم والحكمة وعبارة الرؤيا والصدق والحق والدين والعبادة والعفة والورع والبر والتقوى' },
  mars: { source: 'abumashar_kabir', page: '806', text: 'وأما المريخ فإن طبيعته حارة يابسة نارية مرة صفراء ومذاقتها مرة ويدل على الشباب والقوة والذكاء والحرارات والنيران والحريق وكل أمر يحدث فجأة…والشجاعة والجلد وطلب الفخر والذكر والرفعة' },
  sun: { source: 'abumashar_kabir', page: '808', text: 'وأما الشمس فإن طبيعتها حارة يابسة وهي تدل على النفس الحيوانية والنور والضياء والعقل والمعرفة والفهم ووسط العمر وتدل على الملوك والرؤساء والقواد والسؤدد والشرف والجماعات من الناس والقوة والمغالبة والشهرة والبهاء والعظمة' },
  venus: { source: 'abumashar_kabir', page: '810', text: 'وأما الزهرة فإن طبيعتها باردة رطبة بلغمية معتدلة سعدة وهي تدل على النساء والأم والأخوات الأصاغر والنظافة والكسوة والحلى والذهب والفضة والرقة على الإخوان…والزينة والفرح والسرور…والأعراس والعطر والطيب' },
  mercury: { source: 'abumashar_kabir', page: '812', text: 'وأما عطارد فإنه يميل طبيعته إلى ما مازجه من طبائع الكواكب والبروج…ويدل على الربوبية والوحي إلى الأنبياء والعقل والمنطق والكلام والأحاديث والأخبار وحفظها والعلم والتصديق وحسن التعليم والذكاء والفطنة والمناظرة والآداب والفلسفة' },
  moon: { source: 'abumashar_kabir', page: '814', text: 'وأما القمر فإنه نير الليل وطبيعته باردة رطبة بلغمية…وهو خفيف يصلح في كل أمر ويشتهي الفرح والجمال وأن يمدح ويدل على ابتداء كل الأعمال وعلى الملوك والأشراف والسعادة في المعاش والظفر بما يريد من الأشياء' }
};

// ———— الاتصال (القبيصي ص94) والصميم (ص92) ————
export const CAZIMI_TEXT: Quote = { source: 'qabisi', page: '92', text: 'وإذا كان مع جزء الشمس أو بينه وبينها ست عشرة دقيقة فما دونها وعرضه كذلك يسمى صميما' };
export const ITTISAL_TEXT: Quote = {
  source: 'qabisi', page: '94',
  text: 'الاتصال وهو إذا كان الكوكبان في برجين متناظرين وتكون درج الخفيف في برجه أقل من درج الثقيل في برجه وبينهما ست درج فما دونها فعند ذلك يقال إن الخفيف ذاهب إلى الاتصال بالثقيل فإذا تساوت درجاتهما تم اتصاله به فإذا جاوزه كان منصرفا عنه'
};
/** من الأثقل إلى الأخف («فأعلاها وأبعدها عنا زحل ثم المشتري ثم المريخ ثم الشمس ثم الزهرة ثم عطارد ثم القمر» — أبو معشر، مختصر المدخل ص2) */
export const HEAVY_TO_LIGHT: Planet[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
const SIGN_ASPECT: Record<number, string> = { 0: 'مقارنة', 2: 'تسديس', 3: 'تربيع', 4: 'تثليث', 6: 'مقابلة' };

export interface Ittisal { light: Planet; heavy: Planet; aspect: string; gap: number; state: 'ذاهب إلى الاتصال' | 'تم الاتصال' }
/** اتصال الطول على تعريف القبيصي: برجان متناظران، ودرج الخفيف أقل من درج الثقيل، والفرق ست درج فما دونها.
 *  لا يُعتبر هنا الرجوع ولا اتصال العرض (يذكره القبيصي شرطاً آخر). */
export function ittisalat(ps: { id: Planet; lon: number }[]): Ittisal[] {
  const out: Ittisal[] = [];
  for (const a of ps) for (const b of ps) {
    if (HEAVY_TO_LIGHT.indexOf(a.id) <= HEAVY_TO_LIGHT.indexOf(b.id)) continue; // a أخف من b
    const sd = (signOf(b.lon) - signOf(a.lon) + 12) % 12;
    const aspect = SIGN_ASPECT[Math.min(sd, 12 - sd)];
    if (!aspect) continue;
    const gap = degInSign(b.lon) - degInSign(a.lon);
    if (gap < 0 || gap > 6) continue;
    out.push({ light: a.id, heavy: b.id, aspect, gap: Math.round(gap * 10) / 10, state: gap < 1 / 60 ? 'تم الاتصال' : 'ذاهب إلى الاتصال' });
  }
  return out.sort((x, y) => x.gap - y.gap);
}

// ———— السهام (القبيصي، الفصل الخامس) ————
// القاعدة (ص140): «تأخذ ما بين الشمس والقمر وتلقيه من الطالع وذلك بأن تزيد عليه درجات الطالع» = الطالع + (الثاني − الأول).
// «وبالليل مخالفا» = يُعكس الطرفان ليلاً (ونص أبي معشر في سهم السعادة: «يؤخذ بالنهار من الشمس إلى القمر… وبالليل مخالفا»، مختصر المدخل ص44).
export type LotPoint = Planet | 'asc' | 'fortune' | 'unseen' | { cusp: number } | { lordOf: number };
export interface LotDef { id: string; name: string; house: number; from: LotPoint; to: LotPoint; reverseAtNight: boolean; page: string; note?: string }
export const LOTS: LotDef[] = [
  { id: 'fortune', name: 'سهم السعادة', house: 1, from: 'sun', to: 'moon', reverseAtNight: true, page: '140' },
  { id: 'unseen', name: 'سهم الغيب', house: 1, from: 'moon', to: 'sun', reverseAtNight: true, page: '140' },
  { id: 'love', name: 'سهم الحب والألفة', house: 1, from: 'fortune', to: 'unseen', reverseAtNight: true, page: '140' },
  { id: 'courage', name: 'سهم الشجاعة والجرأة', house: 1, from: 'mars', to: 'fortune', reverseAtNight: true, page: '140' },
  { id: 'wealth', name: 'سهم المال', house: 2, from: { lordOf: 2 }, to: { cusp: 2 }, reverseAtNight: false, page: '140' },
  { id: 'poverty', name: 'سهم الفقر وقلة الحيلة', house: 2, from: 'unseen', to: 'fortune', reverseAtNight: true, page: '140' },
  { id: 'success', name: 'سهم الفلح والنصر والظفر', house: 2, from: 'unseen', to: 'jupiter', reverseAtNight: true, page: '140–142' },
  { id: 'brothers', name: 'سهم الإخوة', house: 3, from: 'saturn', to: 'jupiter', reverseAtNight: false, page: '142' },
  { id: 'fathers', name: 'سهم الآباء', house: 4, from: 'sun', to: 'saturn', reverseAtNight: true, page: '142' },
  { id: 'estate', name: 'سهم العقارات والضياع', house: 4, from: 'saturn', to: 'moon', reverseAtNight: false, page: '142' },
  { id: 'children', name: 'سهم الولد', house: 5, from: 'jupiter', to: 'saturn', reverseAtNight: true, page: '144' },
  { id: 'marriageMen', name: 'سهم تزويج الرجال', house: 7, from: 'sun', to: 'venus', reverseAtNight: false, page: '144' },
  { id: 'marriageWomen', name: 'سهم تزويج النساء (لهرمس)', house: 7, from: 'venus', to: 'saturn', reverseAtNight: false, page: '144' },
  { id: 'desire', name: 'سهم اللذة والشهوة', house: 7, from: 'venus', to: { cusp: 7 }, reverseAtNight: false, page: '144' },
  { id: 'wedding', name: 'سهم العرس', house: 7, from: 'saturn', to: 'venus', reverseAtNight: false, page: '146' },
  { id: 'travel', name: 'سهم السفر', house: 9, from: { lordOf: 9 }, to: { cusp: 9 }, reverseAtNight: false, page: '146' },
  { id: 'piety', name: 'سهم الورع', house: 9, from: 'moon', to: 'mercury', reverseAtNight: true, page: '146' },
  { id: 'authority', name: 'سهم السلطان وأي عمل يعمل المولود', house: 10, from: 'saturn', to: 'moon', reverseAtNight: false, page: '146' },
  { id: 'mother', name: 'سهم الأم', house: 10, from: 'venus', to: 'moon', reverseAtNight: true, page: '148' },
  { id: 'friends', name: 'سهم الأصدقاء', house: 11, from: 'moon', to: 'mercury', reverseAtNight: false, page: '148', note: 'وقال الأندرزغر: يُعكس ليلاً.' },
  { id: 'friendEnmity', name: 'سهم كون الصداقة والعداوة', house: 11, from: 'fortune', to: 'unseen', reverseAtNight: true, page: '148' },
  { id: 'enemies', name: 'سهم الأعداء (لهرمس)', house: 12, from: { lordOf: 12 }, to: { cusp: 12 }, reverseAtNight: false, page: '148' },
  { id: 'news', name: 'سهم صدق الخبر وكذبه', house: 0, from: 'mercury', to: 'moon', reverseAtNight: true, page: '148' },
  { id: 'intellect', name: 'سهم العقل وبعد الغور', house: 0, from: 'saturn', to: 'moon', reverseAtNight: true, page: '148' },
  { id: 'wisdom', name: 'سهم الحكمة', house: 0, from: 'saturn', to: 'jupiter', reverseAtNight: false, page: '148' },
  { id: 'knowledge', name: 'سهم العلم', house: 0, from: 'moon', to: 'jupiter', reverseAtNight: true, page: '148' }
];
/** ما لا يحسبه التطبيق من الفصل نفسه، ولماذا */
export const LOTS_SKIPPED = 'لم تُحسب سهام الموت والقتل والسجن والمرض وجنس الجنين ومدة الملك وأسعار السلع: لا يُبنى عليها في التطبيق حكم على حياة أحد أو صحته، وبعضها يحتاج الاجتماع أو الاستقبال السابق أو وسط السماء.';

const norm = (x: number) => ((x % 360) + 360) % 360;
export interface LotInput { asc: number; isDay: boolean; planets: { id: Planet; lon: number }[] }
export interface LotResult { def: LotDef; lon: number; sign: number; lord: Planet; houseFromAsc: number; formula: string }

const POINT_NAME: Record<string, string> = { sun: 'الشمس', moon: 'القمر', mercury: 'عطارد', venus: 'الزهرة', mars: 'المريخ', jupiter: 'المشتري', saturn: 'زحل', asc: 'الطالع', fortune: 'سهم السعادة', unseen: 'سهم الغيب' };
const pointLabel = (p: LotPoint) => (typeof p === 'string' ? POINT_NAME[p] : 'cusp' in p ? `درجة البيت ${p.cusp}` : `رب البيت ${p.lordOf}`);

/** البيوت هنا متساوية من درجة الطالع (اختيار التطبيق للتبسيط؛ القبيصي يحسب البيوت بطريقة أخرى)، والبرج كله للبيت في العدّ. */
export const cuspLon = (asc: number, house: number) => norm(asc + (house - 1) * 30);

export function computeLots(inp: LotInput, ids?: string[]): LotResult[] {
  const P = Object.fromEntries(inp.planets.map((p) => [p.id, p.lon])) as Record<Planet, number>;
  const base = (from: number, to: number) => norm(inp.asc + to - from);
  const fortune = inp.isDay ? base(P.sun, P.moon) : base(P.moon, P.sun);
  const unseen = inp.isDay ? base(P.moon, P.sun) : base(P.sun, P.moon);
  const val = (p: LotPoint): number => {
    if (typeof p === 'string') return p === 'asc' ? inp.asc : p === 'fortune' ? fortune : p === 'unseen' ? unseen : P[p];
    if ('cusp' in p) return cuspLon(inp.asc, p.cusp);
    return P[SIGN_RULER[signOf(cuspLon(inp.asc, p.lordOf))]];
  };
  return LOTS.filter((d) => !ids || ids.includes(d.id)).map((def) => {
    const rev = def.reverseAtNight && !inp.isDay;
    const [a, b] = rev ? [def.to, def.from] : [def.from, def.to];
    const lon = base(val(a), val(b));
    const sign = signOf(lon);
    return {
      def, lon, sign, lord: SIGN_RULER[sign], houseFromAsc: ((sign - signOf(inp.asc) + 12) % 12) + 1,
      formula: `من ${pointLabel(a)} إلى ${pointLabel(b)}، ويُلقى من الطالع${rev ? ' (عُكس لأن الوقت ليل)' : ''}`
    };
  });
}

// ———— ربط أغراض التطبيق بالبيت والدليل بالطبع والسهام ————
export interface PurposeRule { house: number; natural: Planet | null; naturalWhy?: Quote; lots: string[]; extraHouse?: number }
export const PURPOSE_RULES: Record<CategoryId, PurposeRule> = {
  wealth: { house: 2, natural: 'jupiter', naturalWhy: PLANET_LORE.jupiter.quote, lots: ['fortune', 'wealth', 'success'] },
  love: { house: 7, natural: 'venus', naturalWhy: PLANET_LORE.venus.quote, lots: ['love', 'marriageMen', 'marriageWomen'], extraHouse: 11 },
  intimacy: { house: 7, natural: 'venus', naturalWhy: PLANET_LORE.venus.quote, lots: ['desire', 'wedding'] },
  status: { house: 10, natural: 'sun', naturalWhy: PLANET_LORE.sun.quote, lots: ['authority'] },
  presence: { house: 1, natural: 'sun', naturalWhy: PLANET_LORE.sun.quote, lots: ['fortune', 'courage'] },
  mind: { house: 9, natural: 'mercury', naturalWhy: PLANET_LORE.mercury.quote, lots: ['knowledge', 'intellect', 'wisdom'] },
  poetry: { house: 1, natural: 'mercury', naturalWhy: PLANET_LORE.mercury.quote, lots: ['intellect'] },
  wellbeing: { house: 1, natural: null, lots: ['fortune'] },
  protection: { house: 12, natural: null, lots: ['enemies'] },
  eye: { house: 12, natural: null, lots: [] },
  negotiate: { house: 7, natural: 'mercury', naturalWhy: PLANET_LORE.mercury.quote, lots: ['news', 'success'] },
  reconcile: { house: 7, natural: 'jupiter', naturalWhy: PLANET_LORE.jupiter.quote, lots: ['friendEnmity'], extraHouse: 11 },
  rights: { house: 7, natural: 'jupiter', naturalWhy: PLANET_LORE.jupiter.quote, lots: ['success'] },
  career: { house: 10, natural: 'sun', naturalWhy: PLANET_LORE.sun.quote, lots: ['authority', 'wealth'] },
  travel: { house: 9, natural: 'mars', naturalWhy: PLANET_LORE.mars.quote, lots: ['travel'] }
};

export const ALMUTEN_TEXT: Quote = {
  source: 'qabisi', page: '58–60',
  text: 'فإذا أردت أن تعرف المستولي على الحاجة نظرت أكثر الكواكب حظوظا في بيت الحاجة والكوكب الدال على طباع الحاجة… وسهم الحاجة من جهة قواها… فأيها كان أقوى وأكثر قوى في موضع الحاجة فهو المستولي عليها'
};
export const ALMUTEN_EXAMPLE: Quote = {
  source: 'qabisi', page: '60',
  text: 'فكان البيت الثاني الدال على المال خمس درج من الحمل والبيت للمريخ فله في الموضع خمس قوى والشرف للشمس فلها فيه أربع قوى والمثلثة للشمس فلها فيه ثلث قوى فيكون فيه للشمس سبع قوى والحد للمشتري وله قوتان والوجه للمريخ وله قوة واحدة فيصير للمريخ ست قوى وللشمس سبع قوى فتكون الشمس المستولية على بيت المال'
};

export interface PurposeReading {
  rule: PurposeRule;
  houseText: Quote;
  cusp: number;
  almuten: ReturnType<typeof almutenOf>;
  lots: (LotResult & { almuten: ReturnType<typeof almutenOf> })[];
  /** الدليل بالطبع: أين هو، وهل هو المستولي نفسه */
  natural: { planet: Planet; lon: number; isAlmuten: boolean } | null;
  /** شهادات مجمّعة: كم مرة كان كل كوكب مستولياً (على البيت أو على سهم)، والدليل بالطبع يُذكر معها — «وتمزج بين الشهادات» */
  testimonies: { planet: Planet; count: number; where: string[] }[];
}

/** «المستولي على الحاجة» لغرض: على درجة بيت الغرض، وعلى سهامه، مع الدليل بالطبع. */
export function purposeReading(cat: CategoryId, inp: LotInput): PurposeReading {
  const rule = PURPOSE_RULES[cat];
  const cusp = cuspLon(inp.asc, rule.house);
  const almuten = almutenOf(cusp, inp.isDay);
  const lots = computeLots(inp, rule.lots).map((l) => ({ ...l, almuten: almutenOf(l.lon, inp.isDay) }));
  const tally = new Map<Planet, string[]>();
  const note = (p: Planet, w: string) => tally.set(p, [...(tally.get(p) ?? []), w]);
  almuten.winners.forEach((p) => note(p, `بيت الغرض (${rule.house})`));
  lots.forEach((l) => l.almuten.winners.forEach((p) => note(p, l.def.name)));
  const nat = rule.natural ? inp.planets.find((p) => p.id === rule.natural) : undefined;
  if (nat) note(nat.id, 'الدليل بالطبع');
  const testimonies = [...tally.entries()].map(([planet, where]) => ({ planet, count: where.length, where })).sort((a, b) => b.count - a.count);
  return {
    rule, houseText: HOUSE_TEXT[rule.house - 1], cusp, almuten, lots,
    natural: nat ? { planet: nat.id, lon: nat.lon, isAlmuten: almuten.winners.includes(nat.id) } : null,
    testimonies
  };
}

// ———— النقد: يُعرض مع كل ما سبق ————
export const CRITIQUE: (Quote & { point: string })[] = [
  {
    source: 'khaldun', page: '715', point: 'حتى عند أصحابها: ظن لا يقين',
    text: 'قال: وهو مع ذلك ظني وليس من اليقين في شيء وليس هو أيضا من القضاء الإلهي يعني القدر إنما هو من جملة الأسباب الطبيعية للكائن والقضاء الإلهي سابق على كل شيء'
  },
  {
    source: 'khaldun', page: '715', point: 'القوى النجومية فاعل واحد من أسباب كثيرة',
    text: 'فالقوى النجومية إذا حصل كمالها وحصل العلم فيها إنما هي فاعل واحد من جملة الأسباب الفاعلة للكائن. ثم إنه يشترط مع العلم بقوى النجوم وتأثيراتها مزيد حدس وتخمين'
  },
  {
    source: 'khaldun', page: '716', point: 'الحكم الشرعي والعقلي عنده',
    text: 'فقد بان لك بطلان هذه الصناعة من طريق الشرع وضعف مداركها مع ذلك من طريق العقل'
  },
  {
    source: 'khaldun', page: '716', point: 'لماذا يبدو أنها تصدق أحياناً',
    text: 'إذا اتفق الصدق من أحكامها في بعض الأحايين اتفاقا لا يرجع إلى تعليل ولا تحقيق فيلهج بذلك من لا معرفة له ويظن اطراد الصدق في سائر أحكامها وليس كذلك'
  },
  {
    source: 'khaldun', page: '666', point: 'أسرار الحروف ليست قياساً',
    text: 'فأما سر التناسب الذي بين هذه الحروف وأمزجة الطبائع، أو بين الحروف والأعداد، فأمر عسير على الفهم، إذ ليس من قبيل العلوم والقياسات، وإنما مستندهم فيه الذوق والكشف'
  },
  {
    source: 'khatib', page: '126', point: 'المباح من علم النجوم',
    text: 'إن علم النجوم يشتمل على ضربين: أحدهما مباح، وتعلمه فضيلة. والآخر محظور… فأما الضرب الأول: فهو العلم بأسماء الكواكب، ومناظرها، ومطالعها، ومساقطها، وسيرها، والاهتداء بها'
  },
  {
    source: 'khatib', page: '168', point: 'المحظور: الأحكام',
    text: 'وأما الضرب الثاني، وهو المحظور، فهو ما يدعيه المنجمون من الأحكام'
  },
  {
    source: 'qayyim', page: '200', point: 'إسناد الخير والشر إلى النجوم',
    text: 'فإن هذا من اقوى الأدلة وأبينها على بطلان قول المنجمين والدهرية الذين يسندون جميع ما في العالم من الخير والشر إلى النجوم وحركاتها واتصالاتها'
  }
];
/** صلة بين الطرفين: ابن القيم ينقل رسالة علي بن عيسى في إبطال الأحكام (ج2 ص148 وما بعدها)، والقبيصي يذكر في مقدمته أنه ردّ على الرسالة نفسها. */
export const DEBATE_NOTE = {
  qabisi: { source: 'qabisi' as const, page: '18', text: 'وفي كتابي في إثبات صناعة أحكام النجوم ونقض رسالة علي بن عيسى في إبطالها من الاحتجاج ما فيه غني عن ذلك' },
  qayyim: { source: 'qayyim' as const, page: '148', text: 'ورأيت لبعض فضلائهم وهو أبو القاسم عيسى بن علي بن عيسى رسالة بليغة في الرد عليهم وإبداء تناقضهم' }
};
/** ما نقله ابن خلدون من توزيع الحروف على الطبائع (ص665) — مستعمل في محرك الجمل للمدرسة المغربية */
export const KHALDUN_LETTERS: Quote = {
  source: 'khaldun', page: '665',
  text: 'فتعين لعنصر النار حروف سبعة: الألف والهاء والطاء والميم والفاء والسين والذال، وتعين لعنصر الهواء سبعة أيضا: الباء والواو والياء والنون والضاد والتاء والظاء، وتعين لعنصر الماء أيضا سبعة: الجيم والزاي والكاف والصاد والقاف والثاء والغين، وتعين لعنصر التراب أيضا سبعة: الدال والحاء واللام والعين والراء والخاء والشين'
};
