import type { AppData, EventKind, GoalCategory, GrowthKind, LifeArea, LogKind, Priority, Settings } from './types';

export const APP_NAME = 'MY PATH';
export const APP_NUMBERS = '33 | 6 | 4';
export const SLOGAN = 'خطوة بعد خطوة نحو مستقبل أكبر';

export const PERSONAL_NUMBERS = {
  gift: { value: 33, title: 'رقم الهبة', meaning: 'تطوير القدرات والمواهب والمعرفة' },
  life: { value: 6, title: 'رقم الحياة', meaning: 'التوازن الشخصي والأسري والاجتماعي' },
  luck: { value: 4, title: 'رقم الحظ', meaning: 'التنظيم والانضباط والإنجاز والاستقرار المالي' }
} as const;

export const DISCLAIMER =
  'الأرقام في هذا التطبيق إطار رمزي للتنظيم والتحفيز فقط، وليست وسيلة مثبتة للتنبؤ بالمستقبل أو ضمان الحظ. لا توجد أيام سيئة؛ كل يوم فرصة للعمل والتقدم.';

export const LIFE_AREA_META: Record<LifeArea, { label: string; hint: string; color: string }> = {
  spiritual: { label: 'الجانب الروحي', hint: 'الصلاة، الذكر، التأمل، القيم', color: '#C9A24A' },
  health: { label: 'الصحة', hint: 'النوم، الرياضة، الغذاء', color: '#1FB984' },
  family: { label: 'الأسرة', hint: 'الوقت النوعي، البر، المسؤولية', color: '#E6C77A' },
  social: { label: 'العلاقات الاجتماعية', hint: 'الأصدقاء، التواصل، العطاء', color: '#7FB8D8' },
  career: { label: 'الحياة المهنية', hint: 'الأداء، التطور، الإنتاجية', color: '#D08A5B' },
  mental: { label: 'الراحة النفسية', hint: 'الهدوء، الامتنان، إدارة الضغط', color: '#B49AD8' }
};

export const GOAL_META: Record<GoalCategory, { label: string; hint: string }> = {
  career: { label: 'الهدف المهني', hint: 'تطوير الأداء والمسار الوظيفي' },
  finance: { label: 'الهدف المالي', hint: 'الادخار والاستثمار والاستقرار' },
  personal: { label: 'الهدف الشخصي', hint: 'الصحة والعادات والعلاقات' },
  knowledge: { label: 'الهدف المعرفي', hint: 'التعلم والقراءة والدراسة' }
};

export const GROWTH_META: Record<GrowthKind, { label: string; hint: string }> = {
  reading: { label: 'القراءة والتعلم', hint: 'كتب، مقالات، ملخصات' },
  leadership: { label: 'المهارات القيادية', hint: 'التواصل، اتخاذ القرار، إدارة الفرق' },
  finance: { label: 'المعرفة المالية والاستثمارية', hint: 'الأسواق، التحليل، إدارة المال' },
  aviation: { label: 'دراسة الطيران', hint: 'النظريات، الأنظمة، الملاحة، الأرصاد' },
  academic: { label: 'التخطيط الأكاديمي', hint: 'برامج، جامعات، اختبارات، مواعيد' },
  idea: { label: 'الأفكار والمشاريع', hint: 'فكرة، مسودة، خطة تنفيذ' },
  course: { label: 'الدورات والمهارات', hint: 'دورات ومهارات مكتسبة' },
  achievement: { label: 'الإنجازات', hint: 'إنجازات شخصية ومهنية' }
};

export const PRIORITY_META: Record<Priority, { label: string; cls: string }> = {
  high: { label: 'عالية', cls: 'text-danger border-danger/40 bg-danger/10' },
  medium: { label: 'متوسطة', cls: 'text-gold border-gold/40 bg-gold/10' },
  low: { label: 'منخفضة', cls: 'text-muted border-line bg-ink/5' }
};

export const EVENT_META: Record<EventKind, { label: string; color: string }> = {
  appointment: { label: 'موعد', color: '#C9A24A' },
  occasion: { label: 'مناسبة', color: '#E6C77A' },
  meeting: { label: 'اجتماع', color: '#7FB8D8' },
  decision: { label: 'قرار مهم', color: '#D08A5B' },
  achievement: { label: 'إنجاز', color: '#1FB984' }
};

export const LOG_META: Record<LogKind, { label: string }> = {
  decision: { label: 'قرار مهم' },
  achievement: { label: 'إنجاز مهني' },
  academic: { label: 'إنجاز أكاديمي' },
  investment: { label: 'مشروع / فكرة استثمارية' },
  note: { label: 'ملاحظة يومية' },
  event: { label: 'حدث مهم' }
};

export const EXPENSE_CATEGORIES = ['سكن', 'طعام', 'مواصلات', 'فواتير', 'تعليم', 'صحة', 'أسرة', 'ترفيه', 'تسوق', 'صدقة', 'أخرى'];
export const INCOME_CATEGORIES = ['راتب', 'عمل إضافي', 'استثمار', 'هدية', 'أخرى'];

export const QUOTES = [
  'خطوة بعد خطوة نحو مستقبل أكبر.',
  'الانضباط هو الجسر بين الأهداف والإنجاز.',
  'ما تكرره كل يوم يصنع من تكون.',
  'ثلاث وثلاثون دقيقة اليوم، مهارة تدوم غداً.',
  'التوازن ليس أن تفعل كل شيء، بل أن تعطي كل شيء حقه.',
  'أربعة أهداف واضحة أقوى من مئة أمنية.',
  'القليل الدائم خير من الكثير المنقطع.',
  'لا تنتظر الحافز؛ ابدأ والحافز يتبعك.',
  'كل يوم صفحة جديدة، فاكتبها بإتقان.',
  'الاستقرار المالي يبدأ بقرار صغير متكرر.',
  'العلم يرفع صاحبه، والاستمرار يوصله.',
  'احرص على ما ينفعك، واستعن بالله ولا تعجز.',
  'ركّز على التقدّم، لا على الكمال.',
  'القائد يبدأ بقيادة نفسه.',
  'الطيار الماهر يُصنع بالساعات الهادئة من التدريب.',
  'نظّم وقتك، تنتظم حياتك.',
  'الامتنان يحوّل ما لديك إلى ما يكفيك.',
  'اكتب أهدافك، فما يُكتب يُتابَع.',
  'الصبر مع العمل ينتج الثمار.',
  'استثمر في نفسك؛ فهو أعلى عائد ممكن.',
  'الالتزام الصغير اليوم إنجاز كبير بعد 33 يوماً.',
  'أسرتك ليست محطة على الطريق، بل جزء من الطريق.',
  'عقل هادئ يتخذ قرارات أوضح.',
  'لا توجد أيام سيئة؛ هناك أيام تعلمنا أكثر.',
  'ابدأ صباحك بخطة، واختمه بمراجعة.',
  'كل إنجاز كبير كان يوماً خطوة صغيرة.',
  'التعلم المستمر هو جواز السفر إلى المستقبل.',
  'من راقب وقته ملك يومه.',
  'اجعل المال خادماً لأهدافك، لا سيداً عليها.',
  'الثبات على الطريق أهم من سرعة السير فيه.',
  'صحتك رأس مالك الأول.',
  'العطاء يوسّع القلب ويقوّي العلاقات.',
  'اليوم أفضل وقت للبدء من جديد.'
];

export const DEFAULT_HABITS = [
  '33 دقيقة تطوير ذات',
  '6 دقائق تأمل وتخطيط',
  'مراجعة الأهداف الأربعة',
  'رياضة أو مشي 20 دقيقة',
  'تسجيل المصروفات'
];

export function defaultSettings(): Settings {
  return {
    userName: '',
    birthDate: '', // يُدخله المستخدم بنفسه ويُحفظ على جهازه فقط
    programStart: '2026-12-15',
    timezone: 'Asia/Muscat',
    theme: 'dark',
    highlightSymbolic: true,
    keepMasterNumbers: true,
    notificationsEnabled: false,
    reminders: [
      { id: 'morning', label: 'التخطيط وبداية اليوم', description: 'ابدأ يومك بـ 6 دقائق تأمل وتخطيط', time: '06:00', enabled: true, kind: 'daily' },
      { id: 'goals', label: 'مراجعة الأهداف الأربعة', description: 'راجع تقدم أهدافك المهنية والمالية والشخصية والمعرفية', time: '16:00', enabled: true, kind: 'daily' },
      { id: 'evening', label: 'مراجعة الإنجازات اليومية', description: 'سجّل إنجازاتك وتحدياتك وقراراتك اليوم', time: '21:33', enabled: true, kind: 'daily' },
      { id: 'growth', label: 'تذكير 33 دقيقة تطوير ذات', description: 'لم تكمل 33 دقيقة من تطوير الذات اليوم بعد', time: '19:00', enabled: true, kind: 'growth' },
      { id: 'symbolic', label: 'الموعد الرمزي القادم', description: 'تذكير صباحي عندما يكون اليوم أو الغد موعداً رمزياً', time: '08:00', enabled: true, kind: 'symbolic' },
      { id: 'weekly', label: 'التقييم الأسبوعي', description: 'راجع أداء الأسبوع ومجالات الحياة الستة', time: '20:00', enabled: true, kind: 'weekly', weekday: 5 }
    ],
    lock: { enabled: false, autoLockMinutes: 5 },
    currency: 'ر.ع',
    growthTargetMinutes: 33,
    meditationMinutes: 6,
    onboarded: false,
    myTimes: {
      placeId: 'salalah',
      custom: { name: 'موقع مخصص', lat: 17.0151, lon: 54.0924, tz: 4 },
      fajrAngle: 18,
      ishaAngle: 18,
      abjad: 'mashriqi',
      profileName: '',
      profileMother: '',
      profileFather: '',
      birthTime: '',
      birthPlaceId: 'salalah',
      notify: { fajr: false, zawal: true, lastThird: true, fridayLastHour: true, personalHours: true, mansion: true, adhkarMorning: false, adhkarEvening: false }
    },
    requests: { goals: [], remind: false, before: 10, privateNotify: true, hourEndAlert: false, hourEndBefore: 5, hourStartAlert: false, view: 'simple' },
    hijri: { system: 'oman', criterion: 'B', adjust: {} }
  };
}

export function emptyData(): AppData {
  return {
    settings: defaultSettings(),
    growth: [], sessions: [], ratings: [], goals: [], tasks: [], reviews: [],
    finance: [], savingGoals: [], logs: [], events: [], cycles: [], adhkar: [], experiments: [], excerpts: [], casts: [], people: [], analyses: [], alerts: [], activeGoals: [], wishes: [], ghayaNotes: [], intentions: [], programs: [], savedDuas: [], savedShapes: [], amalLog: []
  };
}
