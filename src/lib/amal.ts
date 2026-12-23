/**
 * «أعمالي»: تحويل الطرق التراثية المكتملة غير المؤذية إلى بطاقات عمل (بطلب المستخدم: لا يُستبعد نص لمجرد نقش أو خاتم أو حمل أو وفق).
 * كل بطاقة من نص مقروء من **صورة صفحته**: اسم العمل، الغرض، النص، المدخلات، الحساب، الشكل، التوقيت المحسوب، الشروط، الذكر، العدد
 * المنصوص («عدده» = قيمة الاسم حين يقولها النص صراحة)، الخطوات، الأثر كما ادّعاه المؤلف، والمرجع.
 * يبقى للدراسة التاريخية (`AMAL_STUDY`) ما يقصد إيذاء أحد أو إخضاع إرادته أو مخاطبة الكواكب، وما فيه مادة سامة أو خطر على طفل،
 * وما لم يشرح النص طريقته (سر التداخل، الجمع في وفق) فلا يُستكمل بالتخمين. لا يُدّعى أن النقش أو حمله يحقق أثراً مثبتاً.
 */
import type { TopicId } from './nameKB';
import type { TimeCond } from './amalTime';
import { TALISMANS } from './ghayaTalismans';
import { kashfPdfPage } from './kashf';

export type AmalSource = 'shams' | 'kashf' | 'ghaya';
export type AmalLevel = 'complete' | 'partial';

export type AmalShape =
  | { kind: 'ring'; text: string; around?: string; material: string }
  | { kind: 'write'; text: string; material: string }
  | { kind: 'wafq'; of: string; size?: 3 | 4 | 5; around?: string; note?: string }
  | { kind: 'book'; grid: string }
  | { kind: 'page'; note: string };

export interface Amal {
  id: string;
  title: string;
  purpose: string;
  topics: TopicId[];
  source: AmalSource;
  page: string;
  /** للرابط إلى صورة الصفحة */
  scanPage?: number;
  text: string;
  inputs: string[];
  shapes: AmalShape[];
  /** بدائل التوقيت («أو» في النص)، وكل بديل شروطه مجتمعة */
  timing: { label: string; cond: TimeCond; inferred?: string }[];
  manual: string[];
  dhikr?: string;
  count?: { n: number | null; how: string; daily?: boolean };
  /** اسم يُحسب عدده إن كان العدد «عدده» */
  countOf?: string;
  /** عدد الاسم كما طُبع في الفصل نفسه (يُقارن بالحساب ولا يُصحَّح) */
  bookValue?: number;
  days?: number;
  steps: string[];
  claim: string;
  suits?: string[];
  level: AmalLevel;
  missing?: string;
  caution?: string;
  /** محبة أو قبول: عامة لا تخص شخصاً بعينه */
  general?: boolean;
}

export const SOURCE_LABEL: Record<AmalSource, string> = {
  shams: 'البوني، شمس المعارف الكبرى، مؤسسة النور، بيروت، ط2، 2006',
  kashf: 'المنذري، كشف الأسرار المخفية، الأعلمي، بيروت، ج3',
  ghaya: 'المجريطي (المنسوب)، غاية الحكيم، طبعة ريتر 1933'
};

export const GENERAL_LOVE_NOTE = 'المحبة والقبول هنا عامة كما في النص («كل من رآه»)، لا تخص شخصاً بعينه ولا تُلزم أحداً؛ والمحبة بين شخصين بالرضا المتبادل وحده.';
const PRAY = 'ابدأ بحمد الله والصلاة على النبي ﷺ، على طهارة وحضور قلب (آداب الدعاء: كشف الأسرار ج3 ص132).';

export const AMAL: Amal[] = [
  // ———— شمس المعارف: فصول الأسماء (ص175–215) ————
  { id: 'razzaq-ring', title: 'خاتم «رزاق» في ليلة النصف من شعبان', purpose: 'الرزق', topics: ['wealth'], source: 'shams', page: '180', scanPage: 180,
    text: 'ومن نقشه على خاتم ولبسه وأكثر من ذكره في ليلة النصف من شهر شعبان رزقه الله رزق عامه.',
    inputs: [], shapes: [{ kind: 'ring', text: 'رزاق', material: 'خاتم (لم يُحدد معدنه)' }],
    timing: [{ label: 'ليلة النصف من شعبان', cond: { hijriNight: { m: 8, d: 15 } } }], manual: [],
    dhikr: 'يا رزاق', count: { n: null, how: '«أكثر من ذكره» بلا عدد' },
    steps: ['انقش «رزاق» على فص خاتم.', 'البس الخاتم.', 'في ليلة النصف من شعبان أكثر من ذكر «يا رزاق».', PRAY],
    claim: '«رزقه الله رزق عامه»', suits: ['عبد الرزاق', 'يوسف'], level: 'complete' },
  { id: 'kafi-wafq', title: 'مربع «كافي» والقمر زائد النور', purpose: 'الكفاية والعون', topics: ['protection', 'ease'], source: 'shams', page: '180', scanPage: 180,
    text: 'ومن وضع اسمه تعالى «كافي» في طالع سعيد في مربع، وأكثر من النظر إليه وهو ذاكر للاسم، ونقشه في جسم لائق به بعد كتب المربع على آلة النقش، ولا يزال ذاكراً له، فإنه يكون عوناً له على كل ما يريد من كفاية الأعداء وكفاية كل منهم. وينبغي أن يكون القمر زائد النور في برج مسعود، وإن كان الطالع أقوى فأوفِ الأعمال حقها.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'كافي', size: 4 }],
    timing: [{ label: 'القمر زائد النور', cond: { waxing: true } }], manual: ['«طالع سعيد» و«برج مسعود» لم يعرّفهما النص؛ يُختاران يدوياً.'],
    dhikr: 'يا كافي', count: { n: null, how: 'المداومة بلا عدد' },
    steps: ['اكتب مربع «كافي» (المحسوب أدناه) والقمر زائد النور.', 'انظر إليه كثيراً وأنت تذكر «يا كافي».', 'انقشه في جسم لائق (لوح أو صفيحة) بعد كتابته على آلة النقش.', 'داوم على الذكر.'],
    claim: '«يكون عوناً له على كل ما يريد من كفاية الأعداء»', level: 'partial', missing: 'الطالع السعيد والبرج المسعود غير معرّفين في النص.' },
  { id: 'wahhab-paper', title: '«وهاب» في كاغد في شرف زحل', purpose: 'ضبط النفس عن الشهوات', topics: ['calm', 'wellbeing'], source: 'shams', page: '179', scanPage: 179,
    text: 'ومن نقشه في كاغد في شرف زحل وحمله قهر نفسه ومنعها من الشهوات.',
    inputs: [], shapes: [{ kind: 'write', text: 'وهاب', material: 'كاغد (ورق)' }],
    timing: [{ label: 'زحل في شرفه', cond: { sharaf: 'saturn' } }], manual: [],
    dhikr: 'يا وهاب', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['اكتب «وهاب» في ورقة وزحل في برج شرفه.', 'احملها معك.', 'اذكر الاسم بمعناه: العطاء بلا عوض.'],
    claim: '«قهر نفسه ومنعها من الشهوات»', suits: ['عبد الوهاب', 'سليمان'], level: 'complete' },
  { id: 'basit-ring', title: 'خاتم «باسط» في الساعة الأولى من الجمعة', purpose: 'الفرح والقبول العام', topics: ['calm', 'love', 'wealth'], source: 'shams', page: '182', scanPage: 182,
    text: 'ومن نقشه على خاتم في الساعة الأولى من يوم الجمعة وحمله كثر فرحه وسروره وأحبه كل من رآه، وإذا تلاه صاحب حالة بسط الله رزقه وأحيا قلبه بالمعارف.',
    inputs: [], shapes: [{ kind: 'ring', text: 'باسط', material: 'خاتم' }],
    timing: [{ label: 'الساعة الأولى من يوم الجمعة', cond: { hour: { wd: 5, index: 1 } } }], manual: [],
    dhikr: 'يا باسط', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش «باسط» على خاتم في الساعة الأولى من يوم الجمعة (تبدأ بالشروق).', 'احمله.', 'اتلُ الاسم.'],
    claim: '«كثر فرحه وسروره وأحبه كل من رآه»', suits: ['محمود'], general: true, level: 'complete' },
  { id: 'mughni-write', title: 'كتابة «مغني» وحمله أربعين يوماً', purpose: 'الغنى وتيسير المراد', topics: ['wealth', 'ease'], source: 'shams', page: '211–212', scanPage: 211,
    text: 'ومن كتبه وحمله وذكر معه الاسم عدد حروفه وقرأ سورة الضحى بعد ذلك وقال: اللهم يسّر عليّ اليسر الذي يسّرته على كثير من عبادك، وأغنني بفضلك عمّن سواك، وواظب عليه 40 يوماً أرسل الله له من يعلّمه ما يريد في منامه أو يقظته بحسب اجتهاده… ومن كتبه وحمله ربحت تجارته.',
    inputs: [], shapes: [{ kind: 'write', text: 'مغني', material: 'ورقة' }],
    timing: [], manual: [], dhikr: 'يا مغني، ثم سورة الضحى، ثم: «اللهم يسّر عليّ اليسر الذي يسّرته على كثير من عبادك، وأغنني بفضلك عمّن سواك»',
    count: { n: 4, how: '«عدد حروفه»: م غ ن ي = 4', daily: true }, days: 40,
    steps: ['اكتب «مغني» واحمله.', 'اذكر «يا مغني» 4 مرات (عدد حروفه).', 'اقرأ سورة الضحى.', 'قل الدعاء المنصوص.', 'واظب أربعين يوماً.'],
    claim: '«أرسل الله له من يعلّمه ما يريد… ومن كتبه وحمله ربحت تجارته»', level: 'complete' },
  { id: 'wadud-silk', title: '«ودود» في حريرة بيضاء', purpose: 'محبة القلوب (عامة)', topics: ['love', 'reconcile'], source: 'shams', page: '194', scanPage: 194,
    text: 'واعلم أن من كتب هذا الاسم الشريف في حريرة بيضاء وحملها رزق محبة القلوب، وينبغي أن يكون على طهارة.',
    inputs: [], shapes: [{ kind: 'write', text: 'ودود', material: 'حريرة بيضاء' }],
    timing: [], manual: [], dhikr: 'يا ودود', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['توضأ.', 'اكتب «ودود» في قطعة حرير أبيض.', 'احملها.', 'ادعُ بالمودة والألفة لك وللناس، بلا تعيين شخص يُراد ميله.'],
    claim: '«رزق محبة القلوب»', general: true, level: 'complete' },
  { id: 'wadud-muthallath', title: 'مثلث «ودود» في شرف القمر والساعة الأولى من الجمعة', purpose: 'القبول والمحبة (عامة)', topics: ['love'], source: 'shams', page: '194', scanPage: 194,
    text: 'وله مثلث جليل القدر يوضع في شرف القمر في الساعة الأولى من يوم الجمعة، ويحمله ثم يذكره إلى الغروب من ذلك اليوم، فإنه لا يقع عليه بصر أحد إلا أحبه.',
    inputs: [], shapes: [{ kind: 'page', note: 'المثلث كما في صورة الصفحة ص194؛ أرقامه لا تتساوى مجاميعها في قراءتي، ولا مثلث محسوب لعدد «ودود» 20 (لا ثلث صحيح بعد الطرح)، فلا يُعاد رسمه.' }],
    timing: [{ label: 'القمر في شرفه + الساعة الأولى من الجمعة', cond: { sharaf: 'moon', hour: { wd: 5, index: 1 } } }], manual: [],
    dhikr: 'يا ودود', count: { n: null, how: 'من وقت الوضع إلى الغروب، بلا عدد' },
    steps: ['انسخ المثلث من صورة الصفحة.', 'ضعه في الوقت المحسوب أدناه.', 'احمله واذكر «يا ودود» إلى غروب ذلك اليوم.'],
    claim: '«لا يقع عليه بصر أحد إلا أحبه»', general: true, level: 'complete' },
  { id: 'hasib-agate', title: '«حسيب» في خاتم عقيق', purpose: 'القبول والعطاء والكفاية', topics: ['love', 'wealth', 'protection'], source: 'shams', page: '190', scanPage: 190,
    text: 'ومن وضع هذا الاسم بسر التداخل في شرف الزهرة أو ساعتها الأولى من يوم الجمعة في خاتم عقيق ولبسه وهو ذاكر للاسم عدده كل يوم، فإنه لا يقع عليه بصر أحد إلا أحبه وأعطاه ومال إليه بقلبه.',
    inputs: [], shapes: [{ kind: 'ring', text: 'حسيب', material: 'خاتم عقيق' }, { kind: 'page', note: 'الوضع «بسر التداخل» غير مشروح؛ المربعان في صورة الصفحة ص190.' }],
    timing: [{ label: 'الزهرة في شرفها', cond: { sharaf: 'venus' } }, { label: 'الساعة الأولى من يوم الجمعة', cond: { hour: { wd: 5, index: 1 } } }], manual: [],
    dhikr: 'يا حسيب', count: { n: null, how: '«عدده كل يوم»', daily: true }, countOf: 'حسيب', bookValue: 80,
    steps: ['انقش «حسيب» في خاتم عقيق في أحد الوقتين.', 'البسه.', 'اذكر «يا حسيب» كل يوم بعدد الاسم (محسوب أدناه).'],
    claim: '«لا يقع عليه بصر أحد إلا أحبه وأعطاه ومال إليه بقلبه»', general: true, level: 'partial', missing: '«سر التداخل» غير مشروح؛ النقش هنا الاسم نفسه، والترتيب الخاص في صورة الصفحة.' },
  { id: 'hafiz-plate', title: 'رسم «حفيظ» في صحيفة في شرف المشتري', purpose: 'حفظ الأشياء', topics: ['protection'], source: 'shams', page: '188–189', scanPage: 189,
    text: 'ومن رسمه في صحيفة في شرف المشتري فلا يوضع في شيء إلا حفظه الله.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'حفيظ', size: 4 }],
    timing: [{ label: 'المشتري في شرفه', cond: { sharaf: 'jupiter' } }], manual: [], dhikr: 'يا حفيظ', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['ارسم «حفيظ» (ووفقه المحسوب) في صحيفة والمشتري في برج شرفه.', 'ضعها مع ما تريد حفظه.'],
    claim: '«فلا يوضع في شيء إلا حفظه الله»', level: 'complete' },
  { id: 'hafiz-ring', title: 'خاتم «حفيظ»: وفقه وكسره', purpose: 'الحفظ من الضرر', topics: ['protection', 'travel'], source: 'shams', page: '189', scanPage: 189,
    text: 'ومن نقشه على فص خاتم من فضة وجعل عدده وفقاً وكسره حروفاً في باطن الخاتم وحمله… فلا يناله ضرر، ويقول بعده: يا حفيظ احفظني 3 مرات يحصل المطلوب، وهذه صورته حرفياً وعددياً.',
    inputs: [], shapes: [{ kind: 'ring', text: 'حفيظ', material: 'فص خاتم فضة' }, { kind: 'wafq', of: 'حفيظ', size: 4, note: 'الوجه العددي («عدده وفقاً») في باطن الخاتم' }],
    timing: [], manual: [], dhikr: 'يا حفيظ احفظني', count: { n: 3, how: 'نص: «3 مرات»' },
    steps: ['انقش «حفيظ» على فص خاتم فضة.', 'انقش في باطنه وفق عدده (998) ومربع حروفه (كلاهما أدناه).', 'احمله.', 'قل بعد ذلك: «يا حفيظ احفظني» 3 مرات.'],
    claim: '«فلا يناله ضرر»', caution: 'في النص «ونام في وسط السباع»: لا تعرّض نفسك لخطر اختباراً لأي عمل.', level: 'complete' },
  { id: 'salam-carry', title: 'حمل «سلام»', purpose: 'السلامة من المكروه', topics: ['protection', 'calm', 'eye'], source: 'shams', page: '175', scanPage: 175,
    text: 'هذا الاسم العظيم ما حمله أحد معه ورأى مكروهاً أبداً، ومن أكثر من ذكره سلم من جميع الآفات.',
    inputs: [], shapes: [{ kind: 'write', text: 'سلام', material: 'ورقة' }, { kind: 'page', note: 'مربع «سلام» في صورة الصفحة ص175.' }],
    timing: [], manual: [], dhikr: 'يا سلام', count: { n: null, how: '«أكثر من ذكره»' },
    steps: ['اكتب «سلام» واحمله.', 'أكثر من ذكر «يا سلام».'], claim: '«ما حمله أحد معه ورأى مكروهاً أبداً»', suits: ['محمد'], level: 'complete' },
  { id: 'mumin-waswas', title: 'مربع «مؤمن» على لوح ذهب أو فضة للوسواس', purpose: 'دفع الوسواس', topics: ['calm', 'protection'], source: 'shams', page: '175', scanPage: 175,
    text: 'ومن كتب مربعه على لوح من ذهب أو فضة وحمله من عرض له وسواس أبرأه الله منه… وله مربع يوضع في شرف المشتري، فصاحبه ينال القبول والحظ الوافر.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'مؤمن', size: 4 }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص175.' }],
    timing: [{ label: 'للقبول: المشتري في شرفه', cond: { sharaf: 'jupiter' } }], manual: [], dhikr: 'يا مؤمن', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['اكتب مربع «مؤمن» على لوح ذهب أو فضة.', 'احمله.', 'للقبول: يوضع والمشتري في برج شرفه.'],
    claim: '«أبرأه الله منه… ينال القبول والحظ الوافر»', suits: ['عبد المؤمن'], caution: 'الوسواس الشديد المتكرر قد يكون حالة صحية (الوسواس القهري) تُعالج عند المختص؛ هذا العمل لا يغني عنه.', level: 'complete' },
  { id: 'muhaymin-square', title: 'مربع «مهيمن» في شرف القمر أو زحل', purpose: 'الأمان من شر السلطان', topics: ['protection', 'rights'], source: 'shams', page: '176', scanPage: 176,
    text: 'ومن نقشه في مربع في شرف القمر أو زحل بعد ذكر الاسم عدده آمنه الله تعالى من شر السلطان.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'مهيمن', size: 5, note: 'مربع الكتاب 5×5 «من الخمسة بسر التداخل» (غير مشروح)؛ المحسوب هنا المخمس بطريقة بغية المشتاق.' }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص176.' }],
    timing: [{ label: 'القمر في شرفه', cond: { sharaf: 'moon' } }, { label: 'زحل في شرفه', cond: { sharaf: 'saturn' } }], manual: [],
    dhikr: 'يا مهيمن', count: { n: null, how: '«بعد ذكر الاسم عدده»' }, countOf: 'مهيمن', bookValue: 145,
    steps: ['اذكر «يا مهيمن» بعدد الاسم (محسوب أدناه).', 'ثم انقش مربعه في أحد الوقتين.'], claim: '«آمنه الله تعالى من شر السلطان»', level: 'complete' },
  { id: 'aziz-ring', title: 'خاتم «عزيز» في شرف المريخ', purpose: 'العزة والمهابة', topics: ['status', 'presence', 'protection'], source: 'shams', page: '176', scanPage: 176,
    text: 'ومن نقشه في خاتم فضة في شرف المريخ وحمله كانت له عزة على أعدائه.',
    inputs: [], shapes: [{ kind: 'ring', text: 'عزيز', material: 'خاتم فضة' }],
    timing: [{ label: 'المريخ في شرفه', cond: { sharaf: 'mars' } }], manual: [], dhikr: 'يا عزيز', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش «عزيز» في خاتم فضة والمريخ في برج شرفه.', 'احمله.'], claim: '«كانت له عزة على أعدائه»', suits: ['عبد العزيز'], level: 'complete' },
  { id: 'muizz-square', title: 'مربع «معز»', purpose: 'المهابة والحماية من الجبابرة', topics: ['status', 'presence', 'protection'], source: 'shams', page: '183', scanPage: 183,
    text: 'ومن نقشه في مربع وحمله كان مهاباً عند الناس ويرتاع منه كل جبار عنيد.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'معز', size: 4 }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص183.' }],
    timing: [], manual: [], dhikr: 'يا معز', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش مربع «معز».', 'احمله.'], claim: '«كان مهاباً عند الناس ويرتاع منه كل جبار عنيد»', level: 'complete' },
  { id: 'qahhar-square', title: 'مربع «قهار» في شرف المريخ: الغلبة بالحجة', purpose: 'قوة الحجة في الخصومة وقهر النفس', topics: ['rights', 'negotiate'], source: 'shams', page: '179', scanPage: 179,
    text: 'ومن نقشه في مربع في شرف المريخ وحمله فإنه لا يخاصم أحداً إلا غلبه وقهره بالحجة، ويصلح للمريدين ما داموا في قهر نفوسهم ومنعها من الشهوات.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'قهار', size: 4 }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص179.' }],
    timing: [{ label: 'المريخ في شرفه', cond: { sharaf: 'mars' } }], manual: [], dhikr: 'يا قهار', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش مربع «قهار» والمريخ في برج شرفه.', 'احمله.', 'حضّر حجتك ووثائقك: الغلبة هنا بالحجة لا بالأذى.'],
    claim: '«لا يخاصم أحداً إلا غلبه وقهره بالحجة»', suits: ['عبد القهار'], level: 'complete' },
  { id: 'ghaffar-lead', title: 'مربع «غفار» في آخر ليلة من الشهر', purpose: 'الستر من الظالم', topics: ['protection', 'rights'], source: 'shams', page: '179', scanPage: 179,
    text: 'هذا الاسم من وضعه في مربع في آخر ليلة من الشهر في صحيفة من رصاص، وحمله بعد تلاوة الاسم عدده، أعمى الله عنه بصر كل ظالم.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'غفار', size: 4 }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص179.' }],
    timing: [{ label: 'آخر ليلة من الشهر الهجري', cond: { hijriNight: { m: 0, d: 'last' } } }], manual: [],
    dhikr: 'يا غفار', count: { n: null, how: '«بعد تلاوة الاسم عدده»' }, countOf: 'غفار', bookValue: 1361,
    steps: ['اتلُ «يا غفار» بعدد الاسم (محسوب أدناه) في آخر ليلة من الشهر.', 'ضع مربعه في صحيفة.', 'احملها.'],
    claim: '«أعمى الله عنه بصر كل ظالم» (ستر، لا إيذاء)', caution: 'النص يذكر الرصاص، وهو سام: لا تمسّه طويلاً ولا يقربه الأطفال، واغسل يديك بعده.', level: 'complete' },
  { id: 'adl-seal', title: 'خاتم العدل: مربع «عدل»', purpose: 'العدل في الحكم وترك الهوى', topics: ['rights', 'decision'], source: 'shams', page: '185', scanPage: 185,
    text: 'وإذا أكثر من ذكره حاكم ألهمه الله تعالى العدل في رعيته… نكتة: لما طُرح لعمر رضي الله عنه وسادة قال: هذا هو أول الجور؛ أراد عمر أن من كان حكماً لا ينبغي له تفضيل أحد على أحد بما يلائم هواه وغرضه، وقال: إن الناس إذا لم يكونوا سواء يكون جوراً، وهذا هو الخاتم.',
    inputs: [], shapes: [{ kind: 'book', grid: 'adl185' }],
    timing: [], manual: [], dhikr: 'يا عدل، و﴿يا داود إنا جعلناك خليفة في الأرض فاحكم بين الناس بالحق ولا تتبع الهوى فيضلك عن سبيل الله﴾', count: { n: null, how: '«أكثر من ذكره»' },
    steps: ['أكثر من «يا عدل».', 'تأمل الآية التي ذكرها النص.', 'انسخ المربع (منقول من الصفحة) واجعله أمامك عند الحكم أو القرار.', 'قبل كل قرار: هل فضّلت أحداً لهواي؟'],
    claim: '«ألهمه الله تعالى العدل في رعيته»', suits: ['عبد المؤمن'], level: 'complete' },
  { id: 'haqq-square', title: 'مربع «حق» والطالع برج ثابت', purpose: 'ثبات الأمر', topics: ['truth', 'decision', 'rights'], source: 'shams', page: '195–196', scanPage: 196,
    text: 'ومن نقش مربعه والطالع أحد البروج الثابتة على آلة يريد ثبات شيء فيها ثبّت الله ذلك الشيء، ويكون بعد ذكر الاسم إلى أن يغلب عليه منه حال، ويكتب حول المربع ﴿وأما ما ينفع الناس فيمكث في الأرض﴾.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'حق', size: 4, around: 'وأما ما ينفع الناس فيمكث في الأرض' }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص196.' }],
    timing: [{ label: 'الطالع برج ثابت (الثور، الأسد، العقرب، الدلو)', cond: { asc: [1, 4, 7, 10] } }], manual: [],
    dhikr: 'يا حق', count: { n: null, how: '«إلى أن يغلب عليه منه حال»' },
    steps: ['اذكر «يا حق» حتى يحضر قلبك.', 'انقش المربع والطالع برج ثابت على الشيء الذي تريد ثباته.', 'اكتب حوله الآية.'],
    claim: '«ثبّت الله ذلك الشيء»', level: 'complete' },
  { id: 'hakim-body', title: '«حكيم» في الساعة الأولى من الأربعاء وعطارد في شرفه', purpose: 'الحكمة', topics: ['mind', 'decision'], source: 'shams', page: '193', scanPage: 193,
    text: 'ومن وضعه في الساعة الأولى من يوم الأربعاء في شرف عطارد في جسم لائق به وحمله معه ذاكراً للاسم متخلقاً بأخلاق الحكماء ومتأدباً بآدابهم تضاعف عليه الفيض الإلهي وتفجرت ينابيع الحكمة من قلبه على لسانه، والعمل مشروط بتزكية النفس.',
    inputs: [], shapes: [{ kind: 'write', text: 'حكيم', material: 'جسم لائق (لوح أو صفيحة)' }],
    timing: [{ label: 'عطارد في شرفه + الساعة الأولى من الأربعاء', cond: { sharaf: 'mercury', hour: { wd: 3, index: 1 } } }], manual: [],
    dhikr: 'يا حكيم', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['ضع «حكيم» في لوح في الوقت المحسوب.', 'احمله ذاكراً للاسم.', 'الشرط في النص: التخلق بأخلاق الحكماء وتزكية النفس.'],
    claim: '«تفجرت ينابيع الحكمة من قلبه على لسانه»', level: 'complete' },
  { id: 'alim-silver', title: '«عليم» في صحيفة فضة في شرف المشتري', purpose: 'الفهم في العلوم', topics: ['mind'], source: 'shams', page: '181', scanPage: 181,
    text: 'ومن وضعه في صحيفة من فضة في شرف المشتري وحملها رزقه الله الفهم في العلوم الشرعية.',
    inputs: [], shapes: [{ kind: 'write', text: 'عليم', material: 'صحيفة فضة' }, { kind: 'wafq', of: 'عليم', size: 4 }],
    timing: [{ label: 'المشتري في شرفه', cond: { sharaf: 'jupiter' } }], manual: [], dhikr: 'يا عليم', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['اكتب «عليم» في صحيفة فضة والمشتري في برج شرفه.', 'احملها.'], claim: '«رزقه الله الفهم في العلوم الشرعية»', suits: ['عيسى', 'سلطان'], level: 'complete' },
  { id: 'rashid-square', title: 'مربع «رشيد»', purpose: 'صلاح الحال وحسن العاقبة', topics: ['decision', 'career'], source: 'shams', page: '215', scanPage: 215,
    text: 'ومن وضعه في مربع وحمله معه أصلح الله تعالى حاله ظاهراً وباطناً ولا يندم على فعل فعله.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'رشيد', size: 4 }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص215.' }],
    timing: [], manual: [], dhikr: 'يا رشيد', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['ضع «رشيد» في مربع (المحسوب أدناه).', 'احمله.'], claim: '«أصلح الله تعالى حاله… ولا يندم على فعل فعله»', level: 'complete' },
  { id: 'baqi-fixed', title: 'نقش «باقي» والطالع برج ثابت', purpose: 'حفظ الأشياء من الفساد', topics: ['protection', 'wealth'], source: 'shams', page: '215', scanPage: 215,
    text: 'هذا الاسم العظيم الرباني والذكر الحكيم النوراني ينقش في طالع ثابت لحفظ الأشياء التي يخاف عليها الفساد والبلاء فإنها لا تبلى أبداً.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'باقي', size: 4 }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص215.' }],
    timing: [{ label: 'الطالع برج ثابت (الثور، الأسد، العقرب، الدلو)', cond: { asc: [1, 4, 7, 10] } }], manual: [], dhikr: 'يا باقي', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش «باقي» (أو مربعه) والطالع برج ثابت.', 'ضعه مع الشيء الذي تخاف عليه.', 'خذ بأسباب الحفظ المعتادة.'], claim: '«فإنها لا تبلى أبداً»', level: 'complete' },
  { id: 'hadi-ring', title: 'خاتم «هادي» في شرف القمر', purpose: 'التوفيق للعمل الصالح والهداية', topics: ['decision', 'travel'], source: 'shams', page: '214', scanPage: 214,
    text: 'ومن وضعه في خاتم فضة في شرف القمر وحمله معه وُفّق للأعمال الصالحة… ومن دخل في ظلمة وقال: يا هادي اهدني، فإنه يُرشد إلى مطلوبه.',
    inputs: [], shapes: [{ kind: 'ring', text: 'هادي', material: 'خاتم فضة' }],
    timing: [{ label: 'القمر في شرفه', cond: { sharaf: 'moon' } }], manual: [], dhikr: 'يا هادي اهدني', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش «هادي» في خاتم فضة والقمر في برج شرفه.', 'احمله.', 'عند الحيرة قل: «يا هادي اهدني».'], claim: '«وُفّق للأعمال الصالحة»', level: 'complete' },
  { id: 'dhuljalal-box', title: '«ذو الجلال والإكرام» على صندوق المال', purpose: 'حفظ المال وتيسير أمور الدنيا', topics: ['wealth', 'protection', 'ease'], source: 'shams', page: '210', scanPage: 210,
    text: 'ومن كتبه على صندوق ماله في الأولى من يوم الخميس فإنه يحفظ من اللصوص، ومن نظر لشكله المرسوم كل يوم عدده وهو يتلو الاسم يسّر الله عليه أمور الدنيا.',
    inputs: [], shapes: [{ kind: 'write', text: 'ذو الجلال والإكرام', material: 'صندوق المال' }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص210.' }],
    timing: [{ label: 'الساعة الأولى من يوم الخميس', cond: { hour: { wd: 4, index: 1 } } }], manual: [],
    dhikr: 'يا ذا الجلال والإكرام', count: { n: null, how: '«كل يوم عدده»', daily: true }, countOf: 'ذو الجلال والإكرام', bookValue: 1100,
    steps: ['اكتب الاسم على صندوق المال في الساعة الأولى من الخميس.', 'انظر إلى شكله كل يوم وأنت تتلو الاسم بعدده (محسوب أدناه).', 'خذ بأسباب الحفظ: قفل وموضع آمن.'],
    claim: '«يحفظ من اللصوص… يسّر الله عليه أمور الدنيا»', level: 'complete' },
  { id: 'nafi-ring', title: 'مربع «نافع» في خاتم فضة في شرف القمر', purpose: 'العافية', topics: ['wellbeing'], source: 'shams', page: '213', scanPage: 213,
    text: 'ومن وضع مربعه في خاتم فضة في شرف القمر فكل مريض تختّم به عافاه الله تعالى… ويكتب حول مربعه ﴿وننزل من القرآن ما هو شفاء ورحمة للمؤمنين﴾ الآية.',
    inputs: [], shapes: [{ kind: 'wafq', of: 'نافع', size: 4, around: 'وننزل من القرآن ما هو شفاء ورحمة للمؤمنين' }, { kind: 'page', note: 'مربع الكتاب في صورة الصفحة ص213.' }],
    timing: [{ label: 'القمر في شرفه', cond: { sharaf: 'moon' } }], manual: [], dhikr: 'يا نافع', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش مربع «نافع» في خاتم فضة والقمر في برج شرفه.', 'اكتب حوله الآية.', 'تختّم به مع الاستمرار في العلاج.'],
    claim: '«فكل مريض تختّم به عافاه الله»', caution: 'لا يغني عن الطبيب ولا يُوقف دواء؛ الحالة الطارئة إلى الإسعاف.', level: 'complete' },
  { id: 'fattah-square', title: 'مربع «فتاح» 5×5', purpose: 'فتح الأبواب', topics: ['ease', 'career', 'wealth'], source: 'shams', page: '180', scanPage: 180,
    text: 'وله مربع 5×5 يوضع بسر التداخل فحامله لا يهمّ بأمر إلا فتح الله له باباً.',
    inputs: [], shapes: [{ kind: 'page', note: 'المربع في صورة الصفحة ص180؛ «سر التداخل» غير مشروح، ولا مخمس محسوب لعدد «فتاح» 489.' }],
    timing: [], manual: [], dhikr: 'يا فتاح', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انسخ المربع من صورة الصفحة كما هو.', 'احمله.'], claim: '«لا يهمّ بأمر إلا فتح الله له باباً»', level: 'partial', missing: 'طريقة «سر التداخل» غير مشروحة؛ يُنسخ الشكل من الصفحة.' },
  { id: 'shahid-paper', title: '«شهيد» في كاغد في الساعة الأولى من الجمعة', purpose: 'الهيبة والوقار', topics: ['status', 'presence'], source: 'shams', page: '195', scanPage: 195,
    text: 'ومن رسمه في الأولى من يوم الجمعة في كاغد عدد قواه الظاهرة ووضعه على قلبه من غير حائل شهدت الأشباح بجوده وفضله ونطقت الأفواه برشده ورزقه الله الهيبة والبهجة والوقار.',
    inputs: [], shapes: [{ kind: 'write', text: 'شهيد', material: 'كاغد' }],
    timing: [{ label: 'الساعة الأولى من يوم الجمعة', cond: { hour: { wd: 5, index: 1 } } }], manual: [],
    dhikr: 'يا شهيد', count: { n: null, how: '«عدد قواه الظاهرة» غير معرّف' },
    steps: ['ارسم «شهيد» في ورقة في الساعة الأولى من الجمعة.', 'ضعها على صدرك من غير حائل.'], claim: '«رزقه الله الهيبة والبهجة والوقار»', level: 'partial', missing: '«عدد قواه الظاهرة» لم يُبيَّن.' },
  // ———— كشف الأسرار ————
  { id: 'kashf-hayy-qayyum', title: 'خاتم «الحي القيوم» يوم الجمعة عند الشروق', purpose: 'إحياء الذكر', topics: ['status', 'career'], source: 'kashf', page: '132', scanPage: kashfPdfPage(132),
    text: 'ومن نقش اسمه تعالى الحي القيوم في خاتم فضة يوم الجمعة عند طلوع الشمس وهو على طهارة وتختّم به أحيا الله ذكره في الأنام.',
    inputs: [], shapes: [{ kind: 'ring', text: 'الحي القيوم', material: 'خاتم فضة' }],
    timing: [{ label: 'يوم الجمعة عند طلوع الشمس (أول الساعة الأولى)', cond: { hour: { wd: 5, index: 1 } } }], manual: [],
    dhikr: 'يا حي يا قيوم', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['توضأ.', 'انقش «الحي القيوم» في خاتم فضة عند شروق الجمعة.', 'تختّم به.'], claim: '«أحيا الله ذكره في الأنام»', level: 'complete' },
  { id: 'kashf-hafiz-muhit', title: 'خاتم «الحفيظ المحيط» في ساعة زحل من يوم الأحد', purpose: 'الحفظ من المخاوف', topics: ['protection'], source: 'kashf', page: '132', scanPage: kashfPdfPage(132),
    text: 'ومن نقش اسمه تعالى الحفيظ والمحيط في خاتم فضة في هذه الساعة وحمله معه لم ينله مكروه من جميع ما يخافه.',
    inputs: [], shapes: [{ kind: 'ring', text: 'الحفيظ المحيط', material: 'خاتم فضة' }],
    timing: [{ label: 'الساعة الثانية عشرة من يوم الأحد (ساعة زحل)', cond: { hour: { wd: 0, index: 12 } }, inferred: '«هذه الساعة» في فصل دعاء الساعة الثانية عشرة من الأحد (ص131–132)؛ التعيين من السياق.' }], manual: [],
    dhikr: 'يا حفيظ يا محيط', count: { n: null, how: 'لم يُذكر عدد' },
    steps: ['انقش «الحفيظ المحيط» في خاتم فضة في الساعة المحسوبة.', 'احمله.'], claim: '«لم ينله مكروه من جميع ما يخافه»', level: 'complete' },
  { id: 'kashf-venus-write', title: 'كتابة «الباسط الجواد الفتاح» في ساعة الزهرة من الأحد', purpose: 'القبول والانبساط (عام)', topics: ['love', 'status', 'calm'], source: 'kashf', page: '123', scanPage: kashfPdfPage(123),
    text: 'ومن كتب اسمه سبحانه الباسط والجواد والفتاح العدد المذكور في هذه الساعة وحمله معه لا يقع عليه بصر أحد إلا أحبه وعظّمه وانبسط له.',
    inputs: [], shapes: [{ kind: 'write', text: 'الباسط الجواد الفتاح', material: 'ورقة' }],
    timing: [{ label: 'الساعة الثانية من يوم الأحد (ساعة الزهرة)', cond: { hour: { wd: 0, index: 2 } } }], manual: [],
    dhikr: 'الأسماء الثلاثة', count: { n: 49, how: '«العدد المذكور» = تسعاً وأربعين (في السطر قبله)' },
    steps: ['اكتب الأسماء الثلاثة 49 مرة في الساعة الثانية من الأحد.', 'احمل الورقة.'], claim: '«لا يقع عليه بصر أحد إلا أحبه وعظّمه وانبسط له»', general: true, level: 'complete' }
];

// ———— غاية الحكيم: الطلسمات غير الضارة ولا المدّعية للتأثير في شخص ————
const GHAYA_COND: Record<number, { cond?: TimeCond; topics: TopicId[]; caution?: string }> = {
  4: { topics: ['protection'] },
  6: { topics: ['wealth', 'career'] },
  7: { topics: ['status', 'career'] },
  12: { cond: { hourPlanet: 'moon', waxing: true }, topics: ['rights', 'ease'], caution: 'لا يغني عن المحامي والإجراءات القانونية.' },
  23: { cond: { hourPlanet: 'sun', inSign: [{ planet: 'sun', signs: [4] }], retro: 'saturn' }, topics: ['protection'] },
  26: { cond: { hourPlanet: 'moon', asc: [11], inSign: [{ planet: 'moon', signs: [11] }, { planet: 'mercury', signs: [11] }] }, topics: ['wealth'] },
  27: { cond: { asc: [1, 6] }, topics: ['career', 'wealth'] },
  28: { cond: { asc: [1], inSign: [{ planet: 'moon', signs: [1] }] }, topics: ['wealth'] },
  29: { cond: { asc: [0, 7], inSign: [{ planet: 'moon', signs: [0, 7] }] }, topics: ['wealth', 'career'] }
};
for (const t of TALISMANS) {
  const g = GHAYA_COND[t.n];
  if (!g || !t.text) continue;
  const computed = g.cond ? Object.keys(g.cond) : [];
  AMAL.push({
    id: `ghaya-${t.n}`, title: t.title, purpose: t.claim ?? t.title, topics: g.topics, source: 'ghaya', page: `${t.page}${t.pageEnd ? `–${t.pageEnd}` : ''}`,
    text: t.text, inputs: [], shapes: [{ kind: 'page', note: `الصورة الموصوفة في النص (صورة الطبعة رقم ${t.image}، ${t.side === 'R' ? 'اليمنى' : 'اليسرى'}). لا يرسم التطبيق صوراً لم ترد في الصفحة.` }],
    timing: g.cond ? [{ label: 'الشروط المحسوبة من النص', cond: g.cond }] : [],
    manual: (t.conditions ?? []).filter((c) => /أسعِد|إسعاد|سعد|النحوس|اتصال|متصل|سهم|ينظر|ناظر|الوجه|صاعد|رأس|الجوزهر|منصرف|خالي/.test(c) || computed.length === 0),
    steps: [`اصنع الصورة كما وصفها النص: ${t.text.split(/[،.]/)[0]}…`, 'تحقق من الشروط المحسوبة أدناه، ثم من الشروط اليدوية في «الأصول»/«الهيئة الفلكية».', 'أتمّ العمل بالمواد المذكورة في النص وحده.'],
    claim: t.claim ?? '', caution: [t.safety, g.caution].filter(Boolean).join(' ') || undefined,
    level: computed.length && (t.conditions ?? []).length <= computed.length ? 'complete' : 'partial',
    missing: 'شروط «الإسعاد» والاتصالات تُقدَّر يدوياً؛ يحسب التطبيق الساعة والبروج والقمر والرجوع فقط.'
  });
}

/** ما بقي للدراسة التاريخية، بسببه (بعد مراجعة النص نفسه لا عنوانه) */
export interface StudyItem { ref: string; source: AmalSource; page: string; what: string; why: string; kind: 'harm' | 'will' | 'planet' | 'toxic' | 'child' | 'incomplete'; meaning?: string; instead?: string[] }
export const AMAL_STUDY: StudyItem[] = [
  { ref: 'خافض', source: 'shams', page: '183', kind: 'harm', what: '«يصلح للدعاء على الفاجر وقطع دابر الظالم، يُقرأ مضروباً في اسم الظالم في جوف الليل يحصل هلاكه».',
    why: 'غرضه إهلاك شخص معيّن باسمه؛ ليس فيه جزء للحماية ينفصل عنه.', instead: ['adl-seal', 'muhaymin-square', 'qahhar-square', 'ghaffar-lead'] },
  { ref: 'عدل', source: 'shams', page: '185', kind: 'harm', what: '«من دعا به على ظالم أخذ لوقته».',
    why: 'دعاء بالأخذ على شخص. أما بقية الفصل (العدل في الحكم، الآية، المربع «هو الخاتم») فحُوّل إلى عمل «خاتم العدل».', instead: ['adl-seal'] },
  { ref: 'ضار', source: 'shams', page: '212', kind: 'harm', what: '«يصلح لتسليط الأمراض والأسقام إذا رُسم وتُلي في الأوقات اللائقة… من وضع هذا الاسم في صفيحة من رصاص في الأولى من يوم السبت في احتراق الشهر… وطلب ضرر أي شخص أراد».',
    why: 'إمراض وإضرار بشخص.', meaning: 'وفي الفصل معنى نافع منقول: «فلا ضار ولا نافع في الحقيقة إلا الله»، و«من أراد الانفراد بهذا الاسم جعل ضرر كل ضار نفعاً للمضرور». فيُذكر الاسم مقروناً بـ«النافع» تسليماً لله لا طلباً للضرر.', instead: ['nafi-ring', 'kashf-hafiz-muhit'] },
  { ref: 'قهار', source: 'shams', page: '179', kind: 'harm', what: '«من دعا به على ظالم في خلوة أخذ لوقته».', why: 'دعاء بالأخذ على شخص؛ وحُوّل باقي الفصل (الغلبة بالحجة) إلى عمل.', instead: ['qahhar-square'] },
  { ref: 'قابض', source: 'shams', page: '182', kind: 'harm', what: 'رسمه في صحيفة رصاص في شرف زحل مع «اللهم اقبض قلب فلان…»، و«من أراد قبض روح أحد…».', why: 'إيذاء شخص والتحكم في قلبه.' },
  { ref: 'علي (العلي والعليم في خاتم ذهب)', source: 'shams', page: '188', kind: 'will', what: '«ومن وفّقهما في خاتم من ذهب وبخّره بعود وعنبر وحمله معه فكل من رآه ذلّ وخضع له».', why: 'ادعاء إخضاع الناس وإذلالهم، لا محبة متبادلة.', instead: ['aziz-ring', 'muizz-square'] },
  { ref: 'باعث', source: 'shams', page: '195', kind: 'planet', what: 'نقشه في صحيفة رصاص في الأولى من يوم السبت ثم «يا زحل سلّطتك على كذا وكذا».', why: 'مخاطبة كوكب وتسليطه على شيء.' },
  { ref: 'نافع: «اسم الشمس» في مربع', source: 'shams', page: '213', kind: 'planet', what: '«ومن وضع اسم الشمس في مربع عددي ووضع في باطنه اسمه تعالى حي…».', why: '«اسم الشمس» اسم روحاني للكوكب غير معرّف في الفصل؛ ولا يُنقل ما يقوم على مخاطبة الكواكب.' },
  { ref: 'عليم وحكيم: صحيفة من زئبق معقود', source: 'shams', page: '181، 193', kind: 'toxic', what: '«ومن نقشه في صحيفة من زئبق معقود في شرف عطارد وحملها…».', why: 'الزئبق سام؛ والبديل في النص نفسه (صحيفة فضة لـ«عليم»، والجسم اللائق لـ«حكيم») حُوّل إلى عمل.', instead: ['alim-silver', 'hakim-body'] },
  { ref: 'هادي: تعليقه في عنق صبي', source: 'shams', page: '214', kind: 'child', what: '«وإذا عُلّق في عنق صبي لا يهتدي إلى الرضاعة فإنه يهتدي لها».', why: 'ما يُعلّق في عنق رضيع خطر اختناق، وصعوبة الرضاعة تُعرض على الطبيب.' },
  { ref: 'هادي: كتابته على أترجة', source: 'shams', page: '214', kind: 'incomplete', what: '«ومن كتبه على أترجة أربع مرات في الأولى من يوم الأربعاء والقمر زائد في النور، ويبخّرها بورق شجرتها، وتلا عليها الاسم كل يوم خمسين مرة، فإنها لا تزيد ولا تنقص ولا تزول أبداً، وفيه سر جليل للملوك والأكابر».', why: 'الغرض غير مبيَّن («سر للملوك والأكابر»)، فلا يُبنى عليه عمل.' },
  { ref: 'مانع', source: 'shams', page: '212', kind: 'incomplete', what: '«وله مربع يوضع في شرف عطارد بسر التداخل».', why: 'لم يذكر للمربع غرضاً، و«سر التداخل» غير مشروح.' },
  { ref: 'نور والنافع في وفق', source: 'shams', page: '213', kind: 'incomplete', what: '«ومن جمع اسمه النور والنافع في وفق وحمله شاهد أموراً غريبة».', why: 'طريقة الجمع في وفق غير مشروحة، والأثر غير محدد.' },
  { ref: 'جامع: مثلثه العددي ومربعه الحرفي', source: 'shams', page: '211', kind: 'incomplete', what: '«وقد يجمع بين مثلثه العددي ومربعه الحرفي في وفق هكذا».', why: 'شكل بلا غرض ولا طريقة استعمال.' },
  { ref: 'ودود: المثلث الذي مركزه «جواد» داخل مربع', source: 'shams', page: '193–194', kind: 'incomplete', what: '«ومن وضع اسمه ودود والحسيب في مثلث مركزه جواد ووضع المثلث في باطن مربع وحمله…».', why: 'الشكل مركّب يُرى في صورة الصفحة ص194 وطريقة بنائه غير مشروحة؛ وبقية الفصل حُوّل إلى عملين.', instead: ['wadud-silk', 'wadud-muthallath'] },
  { ref: 'كشف الأسرار: «يا هادي… اهد لي فلان بن فلانة واجعله طوع يدي»', source: 'kashf', page: '111', kind: 'will', what: 'تحكّم في إرادة شخص.', why: 'إخضاع إرادة شخص.' },
  { ref: 'كشف الأسرار: «يا شديد خذ حقي ممن ظلمني… فاقصم ظهره»', source: 'kashf', page: '115', kind: 'harm', what: 'دعاء بالإهلاك.', why: 'إيذاء.', instead: ['adl-seal'] },
  { ref: 'كشف الأسرار: دعاء الساعة الثالثة «وقلّب لي قلب فلان»', source: 'kashf', page: '125–126', kind: 'will', what: 'تقليب قلب شخص.', why: 'تحكّم في قلب شخص؛ ولا يُحذف من الدعاء ما فيه لأن ذلك تغيير للنص.' },
  { ref: 'كشف الأسرار: الساعة الخامسة «ثم دعا على ظالم أخذه»، و«إن دعا على من قصد هلاكه»', source: 'kashf', page: '131–132', kind: 'harm', what: 'دعاء على أحد.', why: 'إيذاء.' },
  ...TALISMANS.filter((t) => t.cat === 'harm').map((t) => ({ ref: `غاية الحكيم (${t.n}) ${t.title}`, source: 'ghaya' as const, page: String(t.page), kind: 'harm' as const, what: 'عنوان فقط.', why: 'إهلاك أو خراب أو تفريق أو تعطيل.' })),
  ...TALISMANS.filter((t) => t.will).map((t) => ({ ref: `غاية الحكيم (${t.n}) ${t.title}`, source: 'ghaya' as const, page: String(t.page), kind: 'will' as const, what: t.claim ?? '', why: 'يدّعي التأثير في مشاعر شخص آخر أو إرادته؛ يُدرس، وبديله الدعاء بالمحبة المتبادلة وبالرضا.', instead: ['wadud-silk'] })),
  ...TALISMANS.filter((t) => t.n === 22 || t.n === 24).map((t) => ({ ref: `غاية الحكيم (${t.n}) ${t.title}`, source: 'ghaya' as const, page: String(t.page), kind: 'toxic' as const, what: t.claim ?? '', why: t.safety ?? 'خطر على الصحة أو البيئة.' }))
];

export const AMAL_NOTE = 'هذه طرق منقولة بنصها وصفحتها، وأثرها دعوى المؤلف لا وعد ولا أمر مثبت. النقش والحمل لا يضمنان نتيجة، والعدد هو المنصوص وحده («عدده» = قيمة الاسم حين يقولها النص). الشرف = الكوكب في برج شرفه. لا يُختار عمل يمس إرادة أحد أو يؤذيه.';

export const amalById = (id: string) => AMAL.find((a) => a.id === id) ?? null;
export const amalForTopics = (ts: TopicId[]) => AMAL.filter((a) => a.topics.some((t) => ts.includes(t)))
  .sort((a, b) => Math.min(...a.topics.map((t) => (ts.indexOf(t) + 99) % 99)) - Math.min(...b.topics.map((t) => (ts.indexOf(t) + 99) % 99)) || (a.level === 'complete' ? -1 : 1));
