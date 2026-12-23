// «ماذا يناسبني الآن؟» — توجيه لحظي من كوكب الساعة وحاكم اليوم وكواكبك الشخصية وأهدافك.
// النسبة بين الكوكب والنشاط موروث رمزي (كتب الأحكام)، لا قاعدة جفرية موثقة؛ فلا يُبنى على عددك الشخصي دلالة هنا.
import { CATEGORY, type CategoryId } from './requests';
import { PLANETS, type Planet } from './jafr';

export interface Activity {
  id: string;
  title: string;
  planets: Planet[]; // الأول هو الدليل الأساسي
  category: CategoryId; // لربط الدعاء والمصادر والتحليل
  action: string; // الإجراء العملي المقترح
}

/** التصنيف التراثي الأولي للكواكب (نقطة بداية للبحث) */
export const PLANET_DOMAIN: Record<Planet, string> = {
  sun: 'القيادة والوجاهة والرياسة', moon: 'التواصل والتنقل والأمور السريعة', mars: 'النشاط والحزم والإقدام', mercury: 'الذكاء والدراسة والفصاحة والمعاملات',
  jupiter: 'الرزق والعلم والحكمة والقضاة', venus: 'المودة والعلاقات والفنون والزينة', saturn: 'التخطيط والانضباط والصبر والأعمال الطويلة'
};

export const ACTIVITIES: Activity[] = [
  { id: 'wealth', title: 'المال والرزق', planets: ['jupiter', 'sun'], category: 'wealth', action: 'تابع مستحقاً مالياً أو اكتب خطة دخل لهذا الشهر' },
  { id: 'trade', title: 'التجارة والاستثمار', planets: ['jupiter', 'mercury'], category: 'wealth', action: 'راجع صفقة أو عرض سعر بالأرقام قبل أي التزام' },
  { id: 'intelligence', title: 'الذكاء وسرعة البديهة', planets: ['mercury'], category: 'mind', action: 'حلّ مسألة صعبة أو تدرّب على أسئلة سريعة 20 دقيقة' },
  { id: 'memory', title: 'الحفظ والتركيز', planets: ['mercury', 'saturn'], category: 'mind', action: 'جلسة حفظ بالاسترجاع النشط بلا هاتف' },
  { id: 'study', title: 'الدراسة والبحث العلمي', planets: ['mercury', 'jupiter'], category: 'mind', action: 'اقرأ فصلاً ودوّن خلاصته في خمس نقاط' },
  { id: 'eloquence', title: 'الفصاحة والبلاغة', planets: ['mercury'], category: 'presence', action: 'اكتب أو سجّل كلمة قصيرة ثم راجع وضوحها' },
  { id: 'poetry', title: 'الشعر والإبداع', planets: ['venus', 'mercury'], category: 'poetry', action: 'اكتب أبياتاً أو فكرة إبداعية دون تصحيح أولاً' },
  { id: 'social', title: 'القبول الاجتماعي', planets: ['venus', 'moon'], category: 'love', action: 'تواصل بكلمة طيبة مع شخص لم تكلمه منذ مدة' },
  { id: 'intimacy', title: 'المودة والعلاقات الحميمة', planets: ['venus'], category: 'intimacy', action: 'وقت هادئ مع زوجك/زوجتك برضا الطرفين' },
  { id: 'prestige', title: 'الوجاهة والهيبة', planets: ['sun'], category: 'presence', action: 'اعتنِ بمظهرك وحضّر حضوراً واثقاً لاجتماعك' },
  { id: 'leadership', title: 'القيادة', planets: ['sun', 'mars'], category: 'career', action: 'اتخذ قراراً مؤجلاً أو وزّع مهمة بوضوح' },
  { id: 'officials', title: 'مقابلة المسؤولين', planets: ['sun', 'jupiter'], category: 'status', action: 'جهّز طلبك المكتوب في ثلاث نقاط واطلب الموعد' },
  { id: 'career', title: 'الترقي والتطور المهني', planets: ['jupiter', 'sun'], category: 'career', action: 'دوّن إنجازاتك بالأرقام وحدّد خطوة الترقية التالية' },
  { id: 'negotiate', title: 'التفاوض والإقناع', planets: ['mercury', 'jupiter'], category: 'negotiate', action: 'حضّر عرضك وبديلك قبل التفاوض' },
  { id: 'rights', title: 'المطالبة بالحقوق', planets: ['mars', 'jupiter'], category: 'rights', action: 'إن كان لك دين أو حق عند أحد: ذكّره به برسالة مهذبة، واتفق معه على موعد لردّه' },
  { id: 'travel', title: 'السفر والتنقل', planets: ['moon', 'mercury'], category: 'travel', action: 'رتّب مشواراً أو حجزاً، وراجع الطريق' },
  { id: 'planning', title: 'التخطيط', planets: ['saturn'], category: 'career', action: 'خطط أسبوعك أو رتّب مصروفاتك' },
  { id: 'physical', title: 'النشاط البدني', planets: ['mars'], category: 'wellbeing', action: 'تمرين 20–30 دقيقة أو مشي سريع' },
  { id: 'rest', title: 'الراحة والتأمل', planets: ['moon', 'saturn'], category: 'wellbeing', action: 'تنفّس بطيء 6 دقائق أو ذكر هادئ' }
];

export interface GuidanceItem {
  activity: Activity;
  /** 3: كوكب الساعة دليله الأول، 2: دليل ثانٍ، 1: يوافق حاكم اليوم فقط */
  strength: 1 | 2 | 3;
  reasons: string[];
  goal: boolean;
  personal: boolean;
}

/** الأنشطة المناسبة رمزياً للساعة الجارية، مرتبة بقوة الصلة ثم بأهدافك */
export function guidanceNow(hourPlanet: Planet, dayRuler: Planet, opts: { personal?: Planet[]; goals?: CategoryId[] } = {}): GuidanceItem[] {
  const goals = new Set(opts.goals ?? []);
  const personal = new Set(opts.personal ?? []);
  const out: GuidanceItem[] = [];
  for (const a of ACTIVITIES) {
    const idx = a.planets.indexOf(hourPlanet);
    const dayHit = a.planets.includes(dayRuler);
    if (idx < 0 && !dayHit) continue;
    const strength: 1 | 2 | 3 = idx === 0 ? 3 : idx > 0 ? 2 : 1;
    const reasons: string[] = [];
    if (idx === 0) reasons.push(`ساعة ${PLANETS[hourPlanet].name}، وهو الدليل الأول لهذا النشاط (${PLANET_DOMAIN[hourPlanet]})`);
    else if (idx > 0) reasons.push(`ساعة ${PLANETS[hourPlanet].name}، دليل ثانٍ لهذا النشاط`);
    if (dayHit) reasons.push(`يوم ${PLANETS[dayRuler].name} يوافق النشاط`);
    const isPersonal = idx >= 0 && personal.has(hourPlanet);
    if (isPersonal) reasons.push('كوكب الساعة من كواكبك الشخصية');
    const goal = goals.has(a.category);
    if (goal) reasons.push(`من أهدافك النشطة: ${CATEGORY[a.category].title}`);
    out.push({ activity: a, strength, reasons, goal, personal: isPersonal });
  }
  return out.sort((x, y) => y.strength - x.strength || Number(y.goal) - Number(x.goal) || Number(y.personal) - Number(x.personal));
}

/** عدد مرات الذكر إن ورد صراحة في نص الدعاء أو مصدره، وإلا null (لا يُستخرج عدد بالجُمَّل) */
export function statedCount(text: string, source: string): string | null {
  const m = `${text} ${source}`.match(/(ثلاث|سبع|عشر|مائة|مئة|\d+)\s*مرات|(ثلاثاً|سبعاً|مائة مرة|مئة مرة)/);
  return m ? m[0] : null;
}
