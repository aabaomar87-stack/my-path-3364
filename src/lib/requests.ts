// محرك «طلباتي»: يفهم الطلب المكتوب بالعربية، ويصنّفه، ويجمع له:
// الكواكب المنسوبة إليه تراثياً ← الساعات الكوكبية القادمة في موقعك ← الأوقات الثابتة في السنة ← الدعاء ← إرشادات عملية مثبتة ← المصادر.
// لا يَعِد بنتيجة، ولا يقرأ نوايا أحد، ولا يحاول التأثير في إرادة شخص آخر.
import { addDays } from './dates';
import { CHALDEAN, currentHour, planetaryDay, PLANETS, type Planet } from './jafr';
import { absTime, type Place } from './solar';
import { calcOpts, dayMoments } from './mytimes';
import type { Settings } from './types';

export type CategoryId = 'wealth' | 'love' | 'intimacy' | 'status' | 'presence' | 'mind' | 'poetry' | 'wellbeing' | 'protection' | 'eye' | 'negotiate' | 'reconcile' | 'rights' | 'career' | 'travel';

export interface Dua { text: string; source: string }
export interface Category {
  id: CategoryId;
  title: string;
  icon: string;
  planets: Planet[]; // الأول هو الأساسي
  planetWhy: string; // سبب النسبة التراثية
  goals: string[];
  keywords: string[];
  duas: Dua[];
  practice: string[]; // إرشادات عملية مثبتة أو معقولة
  caution?: string;
  sourceIds: string[];
  houses: number[]; // بيوت الرمل المرتبطة (الأول هو الأساسي)
  names: string[]; // أسماء حسنى مناسبة بالمعنى اللغوي (لا بعدد)
}

export const CATEGORIES: Category[] = [
  {
    id: 'wealth', title: 'الرزق والمال', icon: '♃', planets: ['jupiter', 'sun'], houses: [2, 10, 11], names: ['رزاق', 'وهاب', 'فتاح', 'غني', 'مغني', 'باسط', 'كريم'],
    planetWhy: 'المشتري عند أهل الأحكام «السعد الأكبر» ودليل الرزق والغنى، والشمس دليل أهل السلطان والعطايا.',
    goals: ['رزق عاجل', 'تيسير معاملة مالية', 'سداد دين', 'زيادة الدخل', 'البركة في المال'],
    keywords: ['مال', 'مالا', 'مبلغ', 'بيزات', 'فلوس', 'رزق', 'رزقي', 'دخل', 'راتب', 'غني', 'غنى', 'دين', 'ديون', 'تجاره', 'ربح', 'بيع', 'معامله', 'فقر'],
    duas: [
      { text: 'اللهم اكفني بحلالك عن حرامك، وأغنني بفضلك عمّن سواك', source: 'الترمذي 3563' },
      { text: 'اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً', source: 'ابن ماجه 925 — بعد صلاة الصبح' }
    ],
    practice: ['اكتب دخلك ومصروفك هذا الشهر في «السجل المالي» وحدّد بنداً واحداً تخفّضه', 'اطلب حقوقك المتأخرة عند الناس بلطف ووضوح', 'بِع ما لا تحتاجه من أغراض', 'خصّص ساعة أسبوعياً لمصدر دخل إضافي أو مهارة تُطلب', '«من سرّه أن يُبسط له في رزقه… فليصل رحمه» (البخاري ومسلم)'],
    caution: 'لا تحدد هذه الحسابات مبلغاً ولا مصدراً ولا موعداً للمال. احذر من يعدك بـ«كنز» أو «فتح رزق» مقابل مال.',
    sourceIds: ['abumashar', 'biruni', 'qabisi']
  },
  {
    id: 'love', houses: [7, 1], names: ['ودود', 'لطيف', 'رؤوف', 'جامع'], title: 'القبول والمحبة والعلاقات', icon: '♀', planets: ['venus', 'moon'],
    planetWhy: 'تنسب كتب الأحكام المحبة والزينة والألفة إلى الزهرة، والأنس والتقارب إلى القمر.',
    goals: ['القبول العام بين الناس', 'المودة الزوجية', 'تحسين تواصلي مع الآخرين', 'تيسير الصلح', 'دراسة التوافق الرمزي بين اسمين', 'الجاذبية بحسن المظهر والخلق'],
    keywords: ['محبه', 'حب', 'قبول', 'جاذبيه', 'جذب', 'مودة', 'موده', 'زوج', 'زوجتي', 'زواج', 'زوجيه', 'توافق', 'علاقه', 'علاقات', 'تواصل', 'نساء', 'امراه', 'الفه', 'لقاء', 'التقي', 'نلتقي', 'اقابل', 'يتصل', 'تتصل', 'اتصال', 'تقرب', 'يحبني', 'تحبني', 'تميل', 'يميل', 'تزوج', 'خطوبه'],
    duas: [
      { text: 'اللهم ألِّف بين قلوبنا، وأصلح ذات بيننا، واهدنا سُبُل السلام', source: 'أبو داود 969' },
      { text: '﴿رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا﴾', source: 'الفرقان: 74' }
    ],
    practice: ['الإنصات الكامل دون مقاطعة، ثم إعادة صياغة ما سمعته', 'الهدية والكلمة الطيبة («تهادوا تحابوا» — البخاري في الأدب المفرد)', 'العناية بالمظهر والرائحة والنظافة', 'المبادرة بالسلام والاعتذار السريع عند الخطأ'],
    caution: 'لا يقدّم التطبيق أي وسيلة لجعل شخص معيّن يحبك أو يتواصل معك رغماً عنه؛ إرادة الآخرين ليست محلاً للحساب. المتاح: تحسين نفسك وتواصلك، والدعاء.',
    sourceIds: ['abumashar', 'biruni', 'ghaya']
  },
  {
    id: 'intimacy', houses: [5, 7, 1, 11], names: ['قوي', 'حي', 'لطيف'], title: 'الصحة الجنسية والحيوية', icon: '♂', planets: ['venus', 'mars'],
    planetWhy: 'ينسب الموروث الشهوة والمتعة إلى الزهرة، والقوة والحرارة إلى المريخ.',
    goals: ['الرغبة والحيوية', 'قوة الانتصاب', 'إطالة المدة', 'النشاط والقدرة على التكرار', 'المودة المتبادلة بين الزوجين', 'تقليل التوتر أثناء العلاقة'],
    keywords: ['جنس', 'جنسيه', 'جماع', 'انتصاب', 'رغبه', 'شهوه', 'قدره جنسيه', 'سرعه القذف', 'قذف', 'مده', 'حيويه', 'فحوله', 'باه', 'الباه'],
    duas: [
      { text: 'بسم الله، اللهم جنّبنا الشيطان، وجنّب الشيطان ما رزقتنا', source: 'البخاري 141، مسلم 1434 (عند إتيان الأهل)' },
      { text: 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري', source: 'أبو داود 5090' },
      { text: 'اللهم إني أعوذ بك من العجز والكسل', source: 'البخاري 6367 (أول دعاء أطول)' }
    ],
    practice: [
      'النوم 7–8 ساعات: قلة النوم تخفض هرمون التستوستيرون',
      'رياضة هوائية 150 دقيقة أسبوعياً، وتقليل الوزن الزائد: يحسّنان الانتصاب بدرجة ملحوظة في الدراسات',
      'تمارين قاع الحوض (كيجل) و«التوقف ثم الاستئناف»: لها أدلة في علاج سرعة القذف',
      'ترك التدخين وتقليل السكريات، وفحص السكر والضغط والدهون',
      'تقليل القلق بالتنفس البطيء والحديث الصريح مع الزوجة'
    ],
    caution: 'ضعف الانتصاب قد يكون علامة مبكرة على مرض في القلب أو السكري: راجع طبيباً. لا تشترِ «منشطات» مجهولة المصدر، ولا تستعمل أدوية الانتصاب إلا بوصفة. الحساب والساعات ليست علاجاً.',
    sourceIds: ['abumashar', 'med-ed', 'med-pe']
  },
  {
    id: 'status', houses: [10, 11], names: ['عزيز', 'رافع', 'معز', 'جليل', 'مجيد'], title: 'أصحاب المقام والمسؤولون', icon: '☉', planets: ['sun', 'jupiter'],
    planetWhy: 'الشمس عندهم دليل الملوك والرؤساء، والمشتري دليل القضاة والأشراف والتكريم.',
    goals: ['القبول عند كبار المسؤولين', 'قوة الحضور أمام أصحاب المقام', 'تيسير المقابلات واللقاءات', 'الهيبة والسمعة الطيبة', 'تيسير الحوائج والترقيات', 'صلة معارف الوالد وأصدقائه'],
    keywords: ['ملك', 'ملوك', 'سلطان', 'مسؤول', 'مسؤولين', 'المسؤولين', 'مدير', 'وزير', 'مقابله', 'لقاء', 'حاجه', 'جاه', 'مقام', 'واسطه', 'هيبه', 'سمعه', 'الوالد', 'ابي', 'والدي', 'وجاهه', 'معامله', 'تيسير'],
    duas: [
      { text: '﴿رَبِّ اشْرَحْ لِي صَدْرِي﴾ ﴿وَيَسِّرْ لِي أَمْرِي﴾ ﴿وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي﴾ ﴿يَفْقَهُوا قَوْلِي﴾', source: 'طه: 25–28' },
      { text: 'اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحَزْن إذا شئت سهلاً', source: 'ابن حبان 974' }
    ],
    practice: ['حضّر ثلاث نقاط فقط وابدأ بالأهم', 'طلب مكتوب مختصر وواضح يُسلَّم في اللقاء', 'الالتزام بالموعد والمظهر الرسمي', '«من صنع إليكم معروفاً فكافئوه» (أبو داود): صلة أصدقاء الوالد من البر، و«إن من أبرّ البر صلة الرجل أهل وُدّ أبيه» (مسلم)'],
    caution: 'الحساب لا يكشف ما يفكر فيه شخص آخر ولا نواياه ولا احتمال تواصله معك.',
    sourceIds: ['abumashar', 'biruni']
  },
  {
    id: 'presence', houses: [1, 10], names: ['عزيز', 'قوي', 'متين', 'جليل'], title: 'قوة الشخصية والحضور', icon: '☉', planets: ['sun', 'mars', 'mercury'],
    planetWhy: 'الشمس للرياسة والهيبة، والمريخ للإقدام، وعطارد للبيان والحجة.',
    goals: ['الثقة بالنفس', 'الهيبة والوقار', 'الفصاحة والإقناع', 'سرعة الرد في الاجتماعات', 'حسن التصرف في المواقف المفاجئة'],
    keywords: ['شخصيه', 'حضور', 'حضوري', 'ثقه', 'ثقتي', 'واثق', 'جذاب', 'جذابه', 'جاذبيتي', 'كاريزما', 'هيبه', 'وقار', 'اقناع', 'فصاحه', 'اجتماع', 'الاجتماع', 'رد', 'موقف'],
    duas: [{ text: '﴿رَبِّ اشْرَحْ لِي صَدْرِي﴾ ﴿وَيَسِّرْ لِي أَمْرِي﴾ ﴿وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي﴾ ﴿يَفْقَهُوا قَوْلِي﴾', source: 'طه: 25–28' }],
    practice: ['قِف منتصباً وتنفّس ببطء دقيقتين قبل الدخول', 'تكلّم أبطأ قليلاً واصمت ثانيتين قبل الجواب', 'حضّر جواباً لأصعب ثلاثة أسئلة متوقعة', 'التواصل البصري وذكر الأسماء'],
    sourceIds: ['abumashar']
  },
  {
    id: 'mind', houses: [9, 3], names: ['عليم', 'حكيم', 'خبير', 'رشيد', 'فتاح'], title: 'الذكاء وسرعة البديهة', icon: '☿', planets: ['mercury', 'jupiter'],
    planetWhy: 'عطارد عندهم دليل العقل والكتابة والحساب، والمشتري دليل الحكمة والعلم.',
    goals: ['سرعة البديهة', 'قوة الذاكرة', 'التركيز', 'سرعة الاستيعاب', 'التفكير التحليلي واتخاذ القرار', 'صفاء الذهن'],
    keywords: ['ذكا', 'ذكي', 'ذكاء', 'بديهه', 'بديهتي', 'ذاكره', 'حفظ', 'تركيز', 'استيعاب', 'فهم', 'تعلم', 'دراسه', 'قرار', 'ذهن', 'تفكير', 'امتحان', 'نجاح', 'الدراسه', 'بلاغه', 'فصاحه'],
    duas: [
      { text: '﴿رَّبِّ زِدْنِي عِلْمًا﴾', source: 'طه: 114' },
      { text: 'اللهم انفعني بما علّمتني، وعلّمني ما ينفعني، وزدني علماً', source: 'الترمذي 3599 وابن ماجه 251' }
    ],
    practice: ['جلسة تركيز 33 دقيقة بلا هاتف', 'الاسترجاع النشط والتكرار المتباعد أقوى طرق الحفظ المثبتة', 'النوم بعد التعلّم يثبّت الذاكرة', 'المشي 10 دقائق قبل مهمة ذهنية'],
    sourceIds: ['abumashar', 'biruni']
  },
  {
    id: 'poetry', houses: [3, 5], names: ['بديع', 'نور', 'لطيف'], title: 'الشعر والإبداع', icon: '♀', planets: ['venus', 'mercury'],
    planetWhy: 'تنسب الكتب الشعر والغناء والطرب إلى الزهرة، والكلام والبيان إلى عطارد.',
    goals: ['الشعر الفصيح', 'الشعر النبطي', 'الشعر الشعبي الظفاري', 'الارتجال وسرعة الرد الشعري', 'المدح والفخر والغزل', 'الخيال والإبداع'],
    keywords: ['شعر', 'شاعر', 'قصيده', 'قصيد', 'نبطي', 'ارتجال', 'ارتجل', 'مطارحه', 'غزل', 'مدح', 'فخر', 'ابداع', 'خيال', 'كتابه'],
    duas: [
      { text: 'اللهم أيّده بروح القدس', source: 'البخاري 453 — دعا به النبي ﷺ لحسان بن ثابت' },
      { text: '﴿وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي﴾ ﴿يَفْقَهُوا قَوْلِي﴾', source: 'طه: 27–28' }
    ],
    practice: ['احفظ كل يوم بيتين من شاعر تحبه: المخزون أساس الارتجال', 'تمرّن على بحر واحد حتى يستقيم في أذنك', 'دوّن الصور والقوافي فور خطورها', 'مطارحة أسبوعية مع صديق تكسر رهبة الرد'],
    sourceIds: ['abumashar', 'biruni']
  },
  {
    id: 'wellbeing', houses: [1, 6], names: ['سلام', 'لطيف', 'رؤوف', 'حي', 'قيوم'], title: 'الراحة النفسية والصحة', icon: '♃', planets: ['jupiter', 'venus', 'sun'],
    planetWhy: 'المشتري عندهم دليل السرور والفرج، والزهرة للانشراح، والشمس للحياة والقوة.',
    goals: ['الراحة النفسية', 'التخلص من الضيق', 'تقليل كثرة التفكير', 'التفاؤل والإقبال على الحياة', 'الطاقة والنشاط', 'الصحة العامة'],
    keywords: ['ضيق', 'هم', 'غم', 'حزن', 'قلق', 'توتر', 'تفكير', 'التفكير', 'نفسيه', 'راحه', 'سعاده', 'تفاؤل', 'طاقه', 'نشاط', 'صحه', 'اكتئاب', 'نوم'],
    duas: [
      { text: 'اللهم إني أعوذ بك من الهمّ والحزن، والعجز والكسل، والبخل والجبن، وضلع الدين وغلبة الرجال', source: 'البخاري 6369' },
      { text: 'يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين', source: 'النسائي في عمل اليوم والليلة والحاكم' }
    ],
    practice: ['اكتب ما يشغلك في ورقة ثم حدّد خطوة واحدة لكل بند', 'المشي في الشمس صباحاً 20 دقيقة', 'تأمل 6 دقائق بالتنفس البطيء', 'إن استمر الضيق أسبوعين أو أثّر في النوم والعمل فاستشر مختصاً نفسياً'],
    sourceIds: ['abumashar', 'med-mood']
  },
  {
    id: 'protection', houses: [7, 12], names: ['حفيظ', 'مهيمن', 'وكيل', 'حسيب', 'مانع'], title: 'الحفظ وتفادي المشكلات', icon: '♄', planets: ['saturn', 'jupiter'],
    planetWhy: 'زحل عندهم دليل الصبر والتأني والثبات، والمشتري دليل الصلاح والسلامة.',
    goals: ['تفادي الخلافات', 'تقليل سوء التفاهم', 'مشكلات العمل', 'المشكلات العائلية', 'حسن التصرف في المواقف الصعبة', 'الاستقرار والطمأنينة'],
    keywords: ['مشكله', 'مشكلات', 'المشكلات', 'خلاف', 'خلافات', 'سوء فهم', 'تفادي', 'حمايه', 'تحصين', 'سلامه', 'ظلم', 'عداوه', 'حسد', 'استقرار', 'نزاع', 'نزاعات'],
    duas: [
      { text: 'بسم الله الذي لا يضرّ مع اسمه شيء في الأرض ولا في السماء، وهو السميع العليم', source: 'أبو داود 5088 والترمذي 3388' },
      { text: 'اللهم إني أعوذ بك أن أَضِلّ أو أُضَلّ، أو أَزِلّ أو أُزَلّ، أو أَظلِم أو أُظلَم، أو أَجهَل أو يُجهَل عليّ', source: 'أبو داود 5094 والترمذي 3427' }
    ],
    practice: ['أجّل الرد على الرسائل المستفزة ساعة', 'اكتب الاتفاقات المهمة ولا تعتمد على الذاكرة', 'احفظ الأدلة والتواريخ عند أي ظلم، وراجع الجهة المختصة', '«لا تغضب» (البخاري)'],
    caution: 'لا يوجد في هذا التطبيق «رد» أو «قهر» يستهدف إيذاء أحد.',
    sourceIds: ['abumashar']
  },
  {
    id: 'eye', houses: [12, 6, 1], names: ['حفيظ', 'سلام', 'مهيمن', 'وكيل'], title: 'العين والحسد', icon: '🧿', planets: ['jupiter', 'moon'],
    planetWhy: 'لا يوجد في كتب الأحكام المعروفة باب صريح لـ«العين»؛ يُعرض المشتري دليلاً للحفظ والسلامة في الموروث، والقمر دليلاً للأحوال المتقلبة، اجتهاداً رمزياً.',
    goals: ['التحصين اليومي', 'الطمأنينة', 'التعامل مع القلق من الحسد'],
    keywords: ['عين', 'العين', 'حسد', 'حاسد', 'محسود', 'معيون', 'نظره', 'سحر', 'الرقيه', 'تحصين'],
    duas: [
      { text: 'أعوذ بكلمات الله التامة من كل شيطان وهامّة، ومن كل عين لامّة', source: 'البخاري 3371 — كان النبي ﷺ يعوّذ بها الحسن والحسين' },
      { text: 'بسم الله أرقيك، من كل شيء يؤذيك، من شر كل نفس أو عين حاسد، الله يشفيك', source: 'مسلم 2186 — رقية جبريل عليه السلام' },
      { text: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ والمعوذتان ثلاث مرات صباحاً ومساءً «تكفيك من كل شيء»', source: 'أبو داود 5082 والترمذي 3575' }
    ],
    practice: ['المحافظة على أذكار الصباح والمساء (في «أذكاري»)', 'إذا رأيت ما يعجبك فقل: ما شاء الله، بارك الله', 'الأعراض الجسدية أو النفسية المستمرة تُعرض على طبيب أولاً', 'لا تتهم أحداً بالحسد بلا بيّنة'],
    caution: 'العين حق كما في الحديث، لكن الحساب والرمل والفلك لا تشخّص الإصابة ولا تكشف الحاسد. لا يُتهم أحد، ولا يُترك العلاج الطبي، واحذر من يطلب مالاً مقابل «فك العين».',
    sourceIds: ['hadith', 'ibnkhaldun']
  },
  {
    id: 'negotiate', houses: [7, 3, 11], names: ['فتاح', 'وهاب', 'كريم', 'لطيف'], title: 'التفاوض والإقناع والموافقة', icon: '☿', planets: ['mercury', 'jupiter'],
    planetWhy: 'عطارد عندهم دليل الكلام والحجة والكتابة والمعاملات، والمشتري دليل الإنصاف والعطاء.',
    goals: ['الحصول على موافقة', 'طلب مساعدة', 'طلب قرض أو مبلغ من شخص', 'إقناع طرف بفكرة', 'التفاوض على عقد أو سعر'],
    keywords: ['موافقه', 'يوافق', 'توافق علي', 'مساعده', 'يساعدني', 'تساعدني', 'قرض', 'سلفه', 'تفاوض', 'مفاوضه', 'اقناع', 'اقنع', 'عقد', 'صفقه', 'طلبي', 'يقبل طلبي'],
    duas: [
      { text: 'اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحَزْن إذا شئت سهلاً', source: 'ابن حبان 974' },
      { text: '﴿رَبِّ اشْرَحْ لِي صَدْرِي﴾ ﴿وَيَسِّرْ لِي أَمْرِي﴾ ﴿وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي﴾ ﴿يَفْقَهُوا قَوْلِي﴾', source: 'طه: 25–28' }
    ],
    practice: ['اكتب طلبك في جملتين: ماذا تريد بالضبط ولماذا ينفع الطرف الآخر', 'حدّد بديلك إن رُفض الطلب قبل أن تفاوض', 'اعرض الطلب مكتوباً مع مبلغ ومدة واضحين إن كان مالياً', 'اقبل «لا» بأدب واسأل: ما الذي يجعل الجواب نعم لاحقاً؟'],
    caution: 'الموافقة قرار الطرف الآخر وحده؛ الحساب لا يكشفها ولا يؤثر فيها. القرض يُكتب ويُشهد عليه (البقرة: 282).',
    sourceIds: ['abumashar', 'biruni']
  },
  {
    id: 'reconcile', houses: [7, 11, 3], names: ['سلام', 'ودود', 'جامع', 'لطيف'], title: 'المصالحة وإصلاح العلاقات', icon: '♀', planets: ['venus', 'moon', 'jupiter'],
    planetWhy: 'الزهرة عندهم دليل الألفة، والقمر دليل التقارب والتنقل بين الناس، والمشتري دليل الصلاح.',
    goals: ['الصلح مع قريب أو صديق', 'إنهاء خصام', 'إصلاح ذات البين'],
    keywords: ['صلح', 'مصالحه', 'اصالح', 'اتصالح', 'اصلح', 'خصام', 'زعل', 'زعلان', 'قطيعه', 'خلاف بيني'],
    duas: [
      { text: 'اللهم ألِّف بين قلوبنا، وأصلح ذات بيننا، واهدنا سُبُل السلام', source: 'أبو داود 969' },
      { text: '﴿إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ فَأَصْلِحُوا بَيْنَ أَخَوَيْكُمْ﴾', source: 'الحجرات: 10' }
    ],
    practice: ['ابدأ بالسلام: «وخيرهما الذي يبدأ بالسلام» (البخاري ومسلم)', 'اعتذر عن خطئك وحده دون «لكن»', 'اختر وسيطاً يحترمه الطرفان إن تعذّر الكلام المباشر', 'لا تفتح الحساب القديم في اللقاء الأول'],
    caution: 'لا يجعل الحساب أحداً يقبل الصلح؛ المتاح مبادرتك أنت.',
    sourceIds: ['hadith', 'abumashar']
  },
  {
    id: 'rights', houses: [7, 10, 2], names: ['عدل', 'حق', 'وكيل', 'حسيب', 'فتاح'], title: 'استرداد الحقوق والمطالبة', icon: '♂', planets: ['jupiter', 'mars', 'sun'],
    planetWhy: 'المشتري عندهم دليل القضاة والإنصاف، والمريخ دليل الخصومة والإقدام، والشمس دليل السلطان.',
    goals: ['استرداد مبلغ', 'المطالبة بحق وظيفي', 'قضية أو شكوى رسمية'],
    keywords: ['حقي', 'حقوقي', 'استرداد', 'استرجاع', 'ارجاع', 'مطالبه', 'اطالب', 'شكوي', 'قضيه', 'محكمه', 'ظلمني', 'مظلوم', 'مستحقات'],
    duas: [
      { text: 'حسبنا الله ونعم الوكيل', source: 'البخاري 4563 — قالها إبراهيم عليه السلام ومحمد ﷺ' },
      { text: 'اللهم اكفنيهم بما شئت', source: 'مسلم 3005 — دعاء الغلام' }
    ],
    practice: ['اجمع المستندات والتواريخ والرسائل في ملف واحد', 'اطلب حقك كتابةً مع مهلة واضحة', 'استشر محامياً أو الجهة المختصة قبل التصعيد', 'لا تقبل تسوية شفهية دون توثيق'],
    caution: 'التوقيت الرمزي ليس بديلاً عن الإجراء القانوني والمهل النظامية؛ لا يُؤخَّر حق رسمي انتظاراً لساعة.',
    sourceIds: ['abumashar', 'hadith']
  },
  {
    id: 'career', houses: [10, 1, 11], names: ['رافع', 'عزيز', 'فتاح', 'حكيم'], title: 'الترقي والقيادة والتطور المهني', icon: '☉', planets: ['sun', 'jupiter', 'saturn'],
    planetWhy: 'الشمس عندهم دليل الرياسة، والمشتري دليل التكريم والمراتب، وزحل دليل الصبر والمثابرة والأعمال الطويلة.',
    goals: ['ترقية', 'وظيفة جديدة', 'قيادة فريق', 'التخطيط المهني'],
    keywords: ['ترقيه', 'ترقيتي', 'ترقي', 'وظيفه', 'وظيفتي', 'قياده', 'قائد', 'منصب', 'مهني', 'مسار', 'تخطيط', 'خطه', 'انضباط', 'مقابله عمل', 'فرصه عمل', 'توظيف', 'اتوظف', 'اشتغل', 'شغل'],
    duas: [
      { text: 'اللهم إني أعوذ بك من العجز والكسل', source: 'البخاري 6367 (أول دعاء أطول)' },
      { text: '﴿وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا﴾', source: 'الإسراء: 80' }
    ],
    practice: ['اكتب ثلاث إنجازات بأرقام قبل طلب الترقية', 'اطلب من مديرك معايير الترقية صراحة وخطة زمنية', 'تعلّم مهارة واحدة مطلوبة في المستوى التالي', 'خطة أسبوعية: ساعة تخطيط ثابتة'],
    sourceIds: ['abumashar', 'biruni']
  },
  {
    id: 'travel', houses: [3, 9], names: ['حفيظ', 'لطيف', 'هادي'], title: 'السفر والتنقل', icon: '☽', planets: ['moon', 'mercury'],
    planetWhy: 'القمر عندهم دليل الأسفار القريبة والحركة، وعطارد دليل الطرق والرسائل.',
    goals: ['سفر قريب', 'سفر بعيد', 'تنقل يومي آمن'],
    keywords: ['سفر', 'سافر', 'اسافر', 'رحله', 'تنقل', 'طريق', 'طياره'],
    duas: [
      { text: 'اللهم إنا نسألك في سفرنا هذا البر والتقوى، ومن العمل ما ترضى، اللهم هوّن علينا سفرنا هذا واطوِ عنا بُعده', source: 'مسلم 1342' },
      { text: '﴿سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ﴾', source: 'الزخرف: 13–14 (مسلم: دعاء الركوب)' }
    ],
    practice: ['راجع حالة الطريق والطقس قبل الخروج', 'نَم جيداً قبل القيادة الطويلة واسترح كل ساعتين', 'أبلغ أهلك بموعد الوصول'],
    sourceIds: ['abumashar', 'hadith']
  }
];

export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;

/** تطبيع النص العربي للمطابقة */
export function normalizeAr(s: string) {
  return s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').toLowerCase();
}

export type IntentKind = 'category' | 'currentHour' | 'compat' | 'timing';
export interface Intent { kinds: IntentKind[]; categories: CategoryId[]; when: 'today' | 'tomorrow' | 'week'; urgent: boolean; names: string[] }

/** فهم الطلب المكتوب: يحدّد الأبواب (قد تكون أكثر من باب) ونوع الطلب والوقت */
export function classify(text: string): Intent {
  const t = ` ${normalizeAr(text)} `;
  const tokens = t.split(/[\s،,.؟?!]+/).filter(Boolean);
  const has = (k: string) => {
    const nk = normalizeAr(k);
    if (nk.includes(' ')) return t.includes(` ${nk} `) || t.includes(nk);
    return tokens.some((w0) => {
      const vs = [w0, w0.replace(/^(وال|بال|فال|كال|لل|ال|و|ف|ب|ل)(?=..)/, '')];
      return vs.some((w) => w === nk || w === `ال${nk}` || w.startsWith(nk) || (nk.length >= 4 && w.includes(nk)));
    });
  };
  const scored = CATEGORIES.map((c) => ({ id: c.id, score: c.keywords.filter(has).length })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  const kinds: IntentKind[] = [];
  if (/الساعه (الكوكبيه )?(الحاليه|الان)|ساعه الان|كوكب الساعه|الساعه الكوكبيه/.test(t)) kinds.push('currentHour');
  const names: string[] = [];
  if (/توافق|التوافق/.test(t)) {
    kinds.push('compat');
    const raw = text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    const m = raw.match(/(?:مع|بين)\s+([\u0621-\u064A]+)(?:\s+و\s*([\u0621-\u064A]+))?/);
    if (m) names.push(...m.slice(1).filter(Boolean).filter((w) => !['شخص', 'شخصين', 'اسم', 'اسمين'].includes(w)));
  }
  const categories = scored.map((x) => x.id);
  // ذكر الجماع صراحةً يجعل بابه هو الأساسي ولو كثرت كلمات العلاقة
  if (categories.includes('intimacy') && /جماع|الجماع/.test(t)) categories.sort((a, b) => (a === 'intimacy' ? -1 : b === 'intimacy' ? 1 : 0));
  if (categories.length) kinds.unshift('category');
  if (/توقيت|موعد|متى|الوقت المناسب|اختيار وقت|خطوه/.test(t)) kinds.push('timing');
  const when = /بكره|بكرا|غدا|الغد/.test(t) ? 'tomorrow' : /اسبوع|الاسبوع|الايام القادمه/.test(t) || kinds.includes('timing') ? 'week' : 'today';
  const urgent = /الان|حالا|فورا|عاجل|بسرعه|ضروري/.test(t);
  return { kinds, categories, when, urgent, names };
}

export interface Window { planet: Planet; start: number; end: number; isDay: boolean; categories: CategoryId[]; personal: boolean }

/** الساعات الكوكبية المطابقة خلال الـ36 ساعة القادمة (بطوابع زمنية مطلقة) */
export function upcomingWindows(cats: CategoryId[], place: Place, s: Settings, now: number, personal: Planet[] = [], horizonH = 36, primaryOnly = false): Window[] {
  const local = new Date(now + place.tz * 3600000);
  const iso = local.toISOString().slice(0, 10);
  const nowMin = local.getUTCHours() * 60 + local.getUTCMinutes();
  const cur = currentHour(iso, nowMin, place, calcOpts(s));
  const days = [cur.pd.date, addDays(cur.pd.date, 1), addDays(cur.pd.date, 2)];
  const out: Window[] = [];
  const want = new Map<Planet, CategoryId[]>();
  for (const id of cats) for (const p of primaryOnly ? CATEGORY[id].planets.slice(0, 1) : CATEGORY[id].planets) want.set(p, [...(want.get(p) ?? []), id]);
  for (const d of days) {
    const pd = planetaryDay(d, place, calcOpts(s));
    for (const h of pd.hours) {
      const c = want.get(h.planet);
      if (!c) continue;
      const start = absTime(d, h.start, place.tz);
      const end = absTime(d, h.end, place.tz);
      if (end <= now || start > now + horizonH * 3600000) continue;
      out.push({ planet: h.planet, start, end, isDay: h.isDay, categories: c, personal: personal.includes(h.planet) });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** الأوقات الثابتة في السنة القادمة (زوال، ثلث أخير، آخر ساعة جمعة) خلال المدة */
export function upcomingSacred(place: Place, s: Settings, now: number, horizonH = 36) {
  const local = new Date(now + place.tz * 3600000);
  const iso = local.toISOString().slice(0, 10);
  const res: { id: string; title: string; start: number; end?: number; proof: string }[] = [];
  for (const d of [addDays(iso, -1), iso, addDays(iso, 1)]) {
    for (const m of dayMoments(d, place, s)) {
      if (!['zawal', 'lastThird', 'fridayLastHour'].includes(m.id)) continue;
      const start = absTime(d, m.start, place.tz);
      const end = m.end !== undefined ? absTime(d, m.end, place.tz) : undefined;
      if ((end ?? start + 30 * 60000) <= now || start > now + horizonH * 3600000) continue;
      res.push({ id: `${d}-${m.id}`, title: m.title, start, end, proof: m.proof });
    }
  }
  return res.sort((a, b) => a.start - b.start);
}

/** الجدول اليومي الموحد لعدة أهداف: يجمع الأهداف التي تشترك في كوكب، ويأخذ أقرب ساعة نهارية لكل كوكب */
export function dailyPlan(cats: CategoryId[], place: Place, s: Settings, now: number, personal: Planet[] = []) {
  const all = upcomingWindows(cats, place, s, now, personal, 24, true);
  const seen = new Set<Planet>();
  const plan: Window[] = [];
  for (const w of [...all.filter((x) => x.isDay), ...all.filter((x) => !x.isDay)]) {
    if (seen.has(w.planet)) continue;
    seen.add(w.planet);
    plan.push(w);
  }
  return plan.sort((a, b) => a.start - b.start);
}

/** مواعيد الجدول ليوم معيّن (لأجل التنبيهات): أول ساعة نهارية لكل كوكب أساسي في الأهداف المختارة */
export function planForDate(date: string, cats: CategoryId[], place: Place, s: Settings) {
  const pd = planetaryDay(date, place, calcOpts(s));
  const primary = new Map<Planet, CategoryId[]>();
  for (const id of cats) { const c = CATEGORY[id]; if (!c) continue; const p = c.planets[0]; primary.set(p, [...(primary.get(p) ?? []), id]); }
  const out: { planet: Planet; at: number; categories: CategoryId[] }[] = [];
  for (const [p, c] of primary) {
    const h = pd.hours.find((x) => x.isDay && x.planet === p);
    if (h) out.push({ planet: p, at: absTime(date, h.start, place.tz), categories: c });
  }
  return out.sort((a, b) => a.at - b.at);
}

export const planetName = (p: Planet) => PLANETS[p].name;
export { CHALDEAN };

export interface AbsHour { planet: Planet; start: number; end: number; isDay: boolean; dayRuler: Planet; index: number }
/** كل الساعات الكوكبية بطوابع مطلقة من الساعة الجارية حتى `hours` ساعة قادمة */
export function hoursAhead(place: Place, s: Settings, now: number, hours = 24): AbsHour[] {
  const local = new Date(now + place.tz * 3600000);
  const cur = currentHour(local.toISOString().slice(0, 10), local.getUTCHours() * 60 + local.getUTCMinutes(), place, calcOpts(s));
  const out: AbsHour[] = [];
  const days = Math.ceil(hours / 24) + 1;
  for (let k = 0; k <= days; k++) {
    const d = addDays(cur.pd.date, k);
    const pd = planetaryDay(d, place, calcOpts(s));
    for (const h of pd.hours) {
      const start = absTime(d, h.start, place.tz);
      const end = absTime(d, h.end, place.tz);
      if (end <= now || start > now + hours * 3600000) continue;
      out.push({ planet: h.planet, start, end, isDay: h.isDay, dayRuler: pd.ruler, index: h.index });
    }
  }
  return out;
}

export interface RangeHour { date: string; planet: Planet; start: number; end: number; isDay: boolean; index: number; dayRuler: Planet }
/** كل الساعات الكوكبية لعدة أيام (من شروق كل يوم إلى شروق التالي) بالشروق والغروب الفعليين لكل يوم */
export function hoursForRange(place: Place, s: Settings, fromIso: string, days: number): RangeHour[] {
  const out: RangeHour[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(fromIso, i);
    const pd = planetaryDay(d, place, calcOpts(s));
    for (const h of pd.hours) out.push({ date: d, planet: h.planet, start: absTime(d, h.start, place.tz), end: absTime(d, h.end, place.tz), isDay: h.isDay, index: h.index, dayRuler: pd.ruler });
  }
  return out;
}
