export type ID = string;

export type Priority = 'high' | 'medium' | 'low';

export interface ReminderSetting {
  id: string;
  label: string;
  description: string;
  time: string; // HH:MM
  enabled: boolean;
  /** weekly: يوم الأسبوع 0-6 (0 = الأحد) */
  weekday?: number;
  kind: 'daily' | 'weekly' | 'symbolic' | 'growth';
}

export interface Settings {
  userName: string;
  birthDate: string;
  programStart: string;
  timezone: string;
  theme: 'dark' | 'light';
  highlightSymbolic: boolean;
  keepMasterNumbers: boolean;
  notificationsEnabled: boolean;
  reminders: ReminderSetting[];
  lock: { enabled: boolean; hash?: string; salt?: string; autoLockMinutes: number };
  currency: string;
  growthTargetMinutes: number;
  meditationMinutes: number;
  onboarded: boolean;
  myTimes: MyTimesSettings;
  requests: RequestSettings;
  /** الرئيسية: عرض كل الأقسام (الافتراضي المبسط) */
  homeFull?: boolean;
  homeHourOpen?: boolean; // «ساعتي الآن» مفتوحة في الرئيسية
  wishFullOpen?: boolean; // «عرض التحليل الكامل» في «طلباتي» مفتوح
  /** أذكاري: المفضلة (معرّفات المداخل) وحجم الخط (1–4) */
  adhkarFav?: string[];
  adhkarFont?: number;
  hijri: import('./hijri').HijriSettings;
}

export interface RequestSettings {
  goals: string[]; // أبواب الجدول اليومي (CategoryId)
  remind: boolean;
  before: number; // دقائق قبل الموعد
  /** إخفاء الأسماء والأغراض من إشعارات النظام (شاشة القفل) — مفعّل افتراضياً */
  privateNotify: boolean;
  /** تنبيه قبل نهاية الساعة الكوكبية الجارية */
  hourEndAlert: boolean;
  hourEndBefore: number;
  /** إشعار عند بداية كل ساعة كوكبية (بديل البطاقة على أندرويد) */
  hourStartAlert?: boolean;
  /** تنبيهات ساعات الغرض بنص المصدر (hourKB): الأبواب، والدقائق قبلها (0 = بلا تنبيه مسبق)، والتنبيه عند بدايتها */
  benefitCats?: string[];
  benefitBefore?: number;
  benefitDuring?: boolean;
  /** عرض النتيجة: مبسط (افتراضي) أو متقدم */
  view?: 'simple' | 'advanced';
}

/** هدف نشط يُتابَع في الرئيسية ويُنبَّه لأقرب ساعاته */
export interface ActiveGoal {
  id: ID;
  title: string; // الغرض كما كتبه المستخدم
  category: string; // CategoryId
  personId?: string;
  priority: 1 | 2 | 3; // 1 الأعلى
  alert: boolean;
  alertBefore: 5 | 10 | 15 | 30;
  done: boolean;
  createdAt: number;
}

export interface MyTimesSettings {
  placeId: string; // معرف المدينة أو 'custom'
  custom: { name: string; lat: number; lon: number; tz: number };
  fajrAngle: number;
  ishaAngle: number;
  abjad: 'mashriqi' | 'maghribi';
  profileName: string;
  profileMother: string;
  profileFather: string;
  birthTime: string; // HH:MM بالتوقيت المحلي لمكان الميلاد ('' = غير معروف)
  birthPlaceId: string; // مدينة الميلاد من قائمة المدن
  notify: { fajr: boolean; zawal: boolean; lastThird: boolean; fridayLastHour: boolean; personalHours: boolean; mansion: boolean; adhkarMorning?: boolean; adhkarEvening?: boolean };
}

export type GrowthKind = 'reading' | 'leadership' | 'finance' | 'aviation' | 'academic' | 'idea' | 'course' | 'achievement';

export interface GrowthItem {
  id: ID;
  kind: GrowthKind;
  title: string;
  notes: string;
  status: 'planned' | 'active' | 'done';
  progress: number; // 0-100
  date: string;
  createdAt: number;
}

export interface TimerSession {
  id: ID;
  type: 'growth' | 'meditation';
  date: string;
  seconds: number;
  focus?: GrowthKind | 'general';
  note?: string;
  completed: boolean;
  createdAt: number;
}

export const LIFE_AREAS = ['spiritual', 'health', 'family', 'social', 'career', 'mental'] as const;
export type LifeArea = (typeof LIFE_AREAS)[number];

export interface DailyRating {
  date: string; // المفتاح
  scores: Record<LifeArea, number>; // 0-10
  note?: string;
  updatedAt: number;
}

export type GoalCategory = 'career' | 'finance' | 'personal' | 'knowledge';

export interface SubTask {
  id: ID;
  title: string;
  done: boolean;
  priority: Priority;
  dueDate?: string;
}

export interface Goal {
  id: ID;
  category: GoalCategory;
  title: string;
  description: string;
  priority: Priority;
  dueDate?: string;
  manualProgress?: number; // يُستخدم عند عدم وجود مهام فرعية
  subtasks: SubTask[];
  createdAt: number;
  archived?: boolean;
}

export interface Task {
  id: ID;
  title: string;
  date: string;
  time?: string;
  done: boolean;
  priority: Priority;
  goalId?: ID;
  createdAt: number;
}

export interface DailyReview {
  date: string;
  achievements: string;
  challenges: string;
  expenses: string;
  decisions: string;
  score: number; // 0-10 تقييم ذاتي لليوم
  updatedAt: number;
}

export interface FinanceEntry {
  id: ID;
  type: 'income' | 'expense' | 'saving';
  amount: number;
  category: string;
  date: string;
  note: string;
  savingGoalId?: ID;
  createdAt: number;
}

export interface SavingGoal {
  id: ID;
  title: string;
  target: number;
  deadline?: string;
  createdAt: number;
}

export type LogKind = 'decision' | 'achievement' | 'academic' | 'investment' | 'note' | 'event';

export interface LogEntry {
  id: ID;
  kind: LogKind;
  title: string;
  body: string;
  date: string;
  tags: string[];
  createdAt: number;
}

export type EventKind = 'appointment' | 'occasion' | 'meeting' | 'decision' | 'achievement';

export interface CalendarEvent {
  id: ID;
  title: string;
  date: string;
  time?: string;
  kind: EventKind;
  note: string;
  createdAt: number;
}

export interface Habit {
  id: ID;
  name: string;
}

export interface CycleDay {
  habits: ID[]; // العادات المنجزة
  committed: boolean;
  success: string;
  challenge: string;
  mood: number; // 0-10
}

export interface Cycle {
  id: ID;
  number: number;
  startDate: string;
  length: number;
  habits: Habit[];
  days: Record<string, CycleDay>;
  intention: string;
  status: 'active' | 'completed';
  completedAt?: string;
  finalReflection?: string;
}

export interface SavedShape { id: string; title: string; svg: string; source: string; at: number; amalId?: string }
export interface AmalLog { id: string; amalId: string; at: number; done: number[]; count: number; note?: string }
export interface SavedDua { id: string; title: string; text: string; names: string[]; source: string; at: number; wishId?: string }

export interface AppData {
  settings: Settings;
  growth: GrowthItem[];
  sessions: TimerSession[];
  ratings: DailyRating[];
  goals: Goal[];
  tasks: Task[];
  reviews: DailyReview[];
  finance: FinanceEntry[];
  savingGoals: SavingGoal[];
  logs: LogEntry[];
  events: CalendarEvent[];
  cycles: Cycle[];
  adhkar: AdhkarDay[];
  experiments: Experiment[];
  excerpts: Excerpt[];
  casts: RamlCast[];
  people: Person[];
  analyses: AnalysisRecord[];
  alerts: TimingAlert[];
  activeGoals: ActiveGoal[];
  wishes: Wish[];
  ghayaNotes: GhayaNote[];
  intentions: IntentionEntry[];
  programs: PracticeProgram[];
  /** الأدعية والأوراد المحفوظة من «طلباتي» */
  savedDuas?: SavedDua[];
  /** أشكال «أعمالي» المحفوظة (SVG) */
  savedShapes?: SavedShape[];
  /** سجل تنفيذ الأعمال */
  amalLog?: AmalLog[];
}

/** طلب من «طلباتي»: الغرض والشخص (اختياري) والفترة، والعمل المختار ومتابعته */
export type WishPeriod = 'now' | 'today' | 'tomorrow' | 'week' | 'custom';
export interface Wish {
  id: ID;
  text: string;
  /** شخص محفوظ في «الأشخاص»، أو بيانات مُدخلة في الطلب فقط */
  personId?: string;
  personName?: string;
  mother?: string;
  birthDate?: string;
  relation?: string;
  period: WishPeriod;
  from?: string; // YYYY-MM-DD للفترة المخصصة
  to?: string;
  status: 'active' | 'done' | 'archived';
  workId?: string;
  workTitle?: string;
  workSource?: string;
  alert: boolean;
  alertBefore: 5 | 10 | 15 | 30;
  notes: string;
  outcome?: 'yes' | 'partial' | 'no' | 'unclear';
  result?: string;
  /** ضربة رمل مستقلة لهذا الطلب — محفوظة معه، لا تُعاد تلقائياً ولا تمس ضربات «لوحة الرمل» */
  cast?: { at: number; mothers: string[]; method: string };
  createdAt: number;
  doneAt?: number;
}

/** شخص يضيفه المستخدم (يُحفظ على جهازه فقط) */
export interface Person {
  id: ID;
  name: string;
  mother: string;
  father: string;
  relation: string;
  birthDate: string;
  birthTime: string;
  /** معرّف مدينة الميلاد من قائمة المدن (لا يُخلط بالموقع الحالي) */
  birthPlace?: string;
  notes: string;
  createdAt: number;
}

/** تحليل محفوظ (ذاكرة التحليلات) */
/** تنبيه لتوقيت مختار من التحليل (يُطلق محلياً عند حلوله) */
export interface TimingAlert { id: ID; at: number; title: string; body: string; analysisId?: string; createdAt: number }

export interface AnalysisRecord {
  id: ID;
  at: number;
  question: string;
  qtype: string;
  categories: string[];
  personId?: string;
  personName?: string;
  castId?: string;
  verdict: string;
  summary: string;
  jafr: string;
  astro: string;
  raml: string;
  chosenStart?: number;
  chosenEnd?: number;
  place: string;
  sourceIds: string[];
}

/** سجل التجارب: يُسجَّل ما تحقق وما لم يتحقق بالتساوي */
export interface Experiment {
  id: ID;
  date: string;
  request: string;
  categories: string[];
  calc: string; // الحسابات المستخدمة (نص)
  chosenTime: string; // الموعد المختار HH:MM
  moodBefore: number; // 0-10
  moodAfter: number | null;
  outcome: 'pending' | 'yes' | 'partial' | 'no' | 'unknown';
  events: string;
  notes: string;
  createdAt: number;
  // ——— حقول منظومة الجفر والفلك والرمل (اختيارية للتوافق مع السجلات القديمة) ———
  seq?: number; // رقم التجربة
  time?: string; // HH:MM وقت التسجيل
  place?: string;
  astro?: string; // لقطة الهيئة الفلكية عند التسجيل
  raml?: string[]; // مفاتيح الأمهات الأربع
  ramlMethod?: string;
  prediction?: string; // التوقع قبل النتيجة
  predictionLockedAt?: number | null;
  predictionHistory?: PredictionRevision[];
  observeDays?: number; // مدة الملاحظة
  actions?: string; // الأفعال العملية المتخذة
  personId?: string;
  analysisId?: string;
  sources?: string; // المصادر المذكورة وقت التسجيل
  outcomeDetail?: string; // نتيجة تفصيلية خاصة بالباب
  resultAt?: string; // وقت تحقق النتيجة
}
export interface PredictionRevision { text: string; at: number; reason: string }

/** مقتطف من كتاب يضيفه المستخدم بنفسه — لا نصوص مختلقة */
export interface Excerpt {
  id: ID;
  book: string;
  author: string;
  edition: string;
  part: string;
  page: string;
  text: string;
  link: string;
  topic: string;
  confidence: 'verified' | 'secondary' | 'unverified';
  addedAt: number;
  /** المدرسة التراثية (مشرقي، مغربي، أحكام النجوم…) */
  school?: string;
  /** نص أصلي / تفسير حديث / قاعدة حسابية */
  textKind?: 'original' | 'modern' | 'rule';
  /** حدود الاستدلال بهذا النص */
  limits?: string;
  /** شرح مبسط للنص يكتبه المستخدم (اختياري) */
  explain?: string;
}

/** ضربة رمل محفوظة */
export interface RamlCast {
  id: ID;
  at: number;
  question: string;
  method: string;
  mothers: string[];
  counts?: number[];
  judge?: string; // مفتاح الحاكم وقت الحفظ للتحقق عند إعادة الحساب
}

/** عدّاد الأذكار ليوم واحد */
export interface AdhkarDay {
  date: string;
  counts: Record<string, number>;
}

export type CollectionKey = Exclude<keyof AppData, 'settings'>;

/** مفضلة وملاحظات بحثية على «غاية الحكيم» */
export interface GhayaNote { id: string; ref: string; image?: number; text: string; note: string; at: number }

/** سجل النية اليومي (وحدة «النية والجذب»): العزم بصيغة WOOP وخطوة اليوم والمتابعة */
export interface IntentionEntry {
  id: string;
  date: string; // YYYY-MM-DD
  wish: string; // الرغبة/النية
  outcome: string;
  obstacle: string;
  plan: string; // إذا… فإن…
  step: string; // خطوة اليوم
  done: boolean;
  visualized: boolean;
  affirmation: string;
  moodBefore?: number; // 1–10
  moodAfter?: number;
  note: string;
  category?: string;
  wishId?: string;
  createdAt: number;
}

/** برنامج يومي محفوظ من «بطاقة الاستخدام» وجلساته */
export interface PracticeProgram {
  id: string;
  createdAt: number;
  title: string;
  category?: string;
  wishId?: string;
  numbers: { label: string; value: number; how: string }[];
  intention: string;
  segments: { title: string; minutes: number; text: string; from: string }[];
  goals: string[];
  steps: string[];
  frequency: string;
  active: boolean;
  sessions: { at: number; date: string; minutes: number; completed: boolean }[];
}
