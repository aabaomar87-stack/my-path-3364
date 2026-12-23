// فهم الطلب العربي (الفصحى واللهجة العمانية) بقواعد محلية شفافة — لا نموذج لغوي ولا إرسال خارجي.
// يستخرج: الغرض، نوع السؤال، الشخص المعني (من الذاكرة)، الفترة، الاستعجال، الكوكب المسؤول عنه، المحركات، والمصادر.
import { CATEGORY, classify, normalizeAr, type CategoryId, type Intent } from './requests';
import { PLANETS, type Planet } from './jafr';
import type { Person, Settings } from './types';
import { detectAim, type AimId } from './interpret';
import { detectTopics } from './works';
import type { Place } from './solar';

export type QType = 'experiment' | 'event' | 'timing' | 'interpret' | 'suitability' | 'influence' | 'planetHour' | 'recast' | 'verify' | 'compareDays' | 'compat' | 'unknown';
export const QTYPE_LABEL: Record<QType, string> = {
  experiment: 'طلب تحليل وتجربة جديدة', event: 'سؤال عن احتمال وقوع حدث', timing: 'طلب اختيار توقيت رمزي', interpret: 'طلب تفسير هيئة سابقة',
  suitability: 'ما يناسبك في هذه الساعة', influence: 'طلب يتعلق بإرادة شخص آخر', planetHour: 'سؤال عن ساعة كوكب', recast: 'إعادة حساب ضربة الرمل السابقة',
  verify: 'التحقق من مصدر النتيجة', compareDays: 'المقارنة بين يومين', compat: 'دراسة توافق اسمين', unknown: 'طلب غير مفهوم بعد'
};
export type Engine = 'jafr' | 'astro' | 'raml';
export const ENGINE_LABEL: Record<Engine, string> = { jafr: 'الجفر', astro: 'الفلك', raml: 'الرمل' };
export type PeriodKey = 'now' | 'today' | 'tomorrow' | 'week';

export interface Understanding {
  text: string;
  categories: CategoryId[];
  qtype: QType;
  person: { name: string; saved: Person | null } | null;
  period: { key: PeriodKey; label: string; from: number; to: number };
  urgent: boolean;
  planet: Planet | null;
  engines: Engine[];
  sourceIds: string[];
  available: string[];
  missing: string[];
  intent: Intent;
  /** طبيعة العلاقة: من ملف الشخص المحفوظ أو من نص الطلب */
  relation: string | null;
  /** كلمة الغرض كما كُتبت (تُحسب بالجُمَّل منفصلة) */
  purposeWord: string;
  /** الغرض الدقيق (يميّز المساعدة عن الموافقة، والمال من شخص عن الرزق العام) */
  aim: AimId;
}

/** تحديد مباشر من نموذج «أريد شيئاً من شخص» بدل الاستنتاج من النص */
export interface UnderstandOverride { categories?: CategoryId[]; personId?: string; periodKey?: PeriodKey; relation?: string; aim?: AimId }

const RELATIONS: [RegExp, string][] = [[/زوجتي|زوجي/, 'زوج/زوجة'], [/مديري|رئيسي|المدير/, 'مدير في العمل'], [/صديقي|صديقتي|ربيعي/, 'صديق'], [/زميلي|زميلتي/, 'زميل'],
  [/اخي|اختي/, 'أخ/أخت'], [/ابي|والدي|امي|والدتي/, 'أحد الوالدين'], [/عميل|زبون/, 'عميل'], [/مسوول|وزير/, 'مسؤول']];

/** اللهجة العمانية والخليجية ← صيغة موحدة قبل التصنيف */
const DIALECT: [RegExp, string][] = [
  [/(^|\s)(ابغى|ابغي|ابغا|ابا|ابى|ودي|بغيت|نبغى|نبغي|ابغاه|بدي)(?=\s|$)/g, '$1اريد'],
  [/(^|\s)(بيجيني|بيجي|بيجيبني|راح يجيني|بيوصلني)(?=\s|$)/g, '$1سياتيني'],
  [/(^|\s)(الحين|ذحين|دحين|هالحين|الحينه)(?=\s|$)/g, '$1الان'],
  [/(^|\s)(باكر|باچر|بكره|بكرا|بكرة)(?=\s|$)/g, '$1غدا'],
  [/(^|\s)(ايش|شو|وش|ويش)(?=\s|$)/g, '$1ماذا'],
  [/(^|\s)(يصلحلي|يصلح لي|ينفعني)(?=\s|$)/g, '$1يناسبني'],
  [/(^|\s)(مب|موب|مو)(?=\s|$)/g, '$1ليس'],
  [/(^|\s)(بيزات|روبيات)(?=\s|$)/g, '$1فلوس'],
  [/(^|\s)(اشوف|انشوف)(?=\s|$)/g, '$1التقي'],
  // «ابي/نبي» في أول الطلب بمعنى «أريد» (وفي وسطه قد تعني «والدي» فلا تُمس)
  [/^(\s)(ابي|نبي|ابيه|ابيها)(?=\s)/, '$1اريد'],
  // ألفاظ العلاقة الحميمة في الكلام اليومي ← «الجماع» (في علاقة مشروعة وبرضا الطرفين)
  [/(^|\s)(ا|ن|ي|ت)جامع(ها|ه|ك)?(?=\s|$)/g, '$1الجماع'],
  [/(^|\s)(ال)?(معاشره|وطء|الوطي|وطي)(?=\s|$)/g, '$1الجماع'],
  [/(^|\s)(اعاشر|نعاشر)(ها|ه)?(?=\s|$)/g, '$1الجماع'],
  [/(^|\s)(انام|ننام|نوم) مع(?=\s|$)/g, '$1الجماع مع'],
  // الاتصال بشخص: «اتصل بفلان»، «اكلم فلان»
  [/(^|\s)(اتصل|نتصل|اكلم|نكلم|اراسل|نراسل)(?=\s|$)/g, '$1اتصال']
];
export function normalizeDialect(text: string) {
  let t = ` ${normalizeAr(text).replace(/[،,.؟?!]/g, ' ')} `.replace(/\s+/g, ' ');
  for (const [re, to] of DIALECT) t = t.replace(re, to);
  return t.trim();
}

const STOP = new Set(['الناس', 'الجميع', 'المسؤولين', 'المسوولين', 'المسؤول', 'مسوول', 'مسوولا', 'المسوول', 'وزير', 'مدير', 'مديري', 'شخصا', 'احدهم', 'المدير', 'شخص', 'احد', 'اليوم', 'الان', 'غدا', 'الله', 'نفسي', 'زوجتي', 'زوجي', 'اهلي', 'الاسبوع', 'الحسد', 'العين', 'المال', 'الرزق',
  'سرعه', 'قوه', 'زياده', 'ذكائي', 'الذكاء', 'القبول', 'الوجاهه', 'الجماع', 'اللقاء', 'هذه', 'هذا', 'الساعه', 'مبلغ', 'فلوس', 'معين', 'معينه', 'شخصين', 'اسم', 'اسمين', 'حبيبتي', 'حبيبي', 'حسابي', 'حسابك', 'امس', 'البارحه', 'اليومين']);
const PLANET_WORDS: [RegExp, Planet][] = [[/مشتري/, 'jupiter'], [/زهره/, 'venus'], [/مريخ/, 'mars'], [/عطارد/, 'mercury'], [/زحل/, 'saturn'], [/شمس/, 'sun'], [/قمر/, 'moon']];

export function findPerson(original: string, norm: string, people: Person[]): { name: string; saved: Person | null } | null {
  // مقارنة بلا تحويل الألف المقصورة إلى ياء حتى لا يُخلط حرف الجر «على» باسم «علي»
  const soft = (x: string) => x.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[،,.؟?!]/g, ' ');
  const tokens = soft(original).split(/\s+/).filter(Boolean);
  void norm;
  for (const p of people) {
    const pn = soft(p.name.trim().split(/\s+/)[0] ?? '');
    if (pn.length < 2) continue;
    if (tokens.some((w) => w === pn || w === `ب${pn}` || w === `و${pn}` || w === `ل${pn}` || w === `مع${pn}`)) return { name: p.name.trim(), saved: p };
  }
  const raw = original.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
  const pats = [
    /(?:مع|بين)\s+([\u0621-\u064A]{3,})/,
    /(?:مبلغ|مبلغا|مبلغاً|مال|مالا|مالاً|فلوس|مساعدة|مساعده|موافقة|موافقه|قرض|قرضا|سلفة|سلفه|حقي|اتصال|اتصالا|اتصالاً|مكالمة|مكالمه|رسالة|رساله|رد)\s+(?:[\u0621-\u064A]+\s+)?(?:من|عند)\s+([\u0621-\u064A]{3,})/,
    /(?:لقاء|لقائي|مقابلة|مقابله|زيارة|زياره|الزواج من|خطبة|خطبه|جلب|جذب)\s+([\u0621-\u064A]{3,})/,
    /(?:التقي|ألتقي|اقابل|أقابل|القى|ألقى|اشوف|أشوف|نلتقي)\s+(?:ب)?([\u0621-\u064A]{3,})/,
    /(?:اجامع|أجامع|نجامع|اعاشر|أعاشر|نعاشر|معاشرة|معاشره|وطء|اكلم|أكلم|نكلم|اراسل|أراسل|اتقرب من|أتقرب من|التقرب من|انام مع|أنام مع)\s+([\u0621-\u064A]{3,})/,
    /(?:اتصل|أتصل|نتصل|اتصال)\s+ب([\u0621-\u064A]{3,})/,
    /(?:يبادر|تبادر|يبدأ|تبدأ|يبدا|تبدا)\s+([\u0621-\u064A]{3,})/,
    /(?:أريد|اريد|ابغى|أبغى|ودي|ابي|أبي|ابا|نبي)\s+([\u0621-\u064A]{3,})\s+(?:تتصل|يتصل|تكلمني|يكلمني|ترجع|يرجع|تحبني|يحبني|تفكر|يفكر|ترد|يرد)/
  ];
  for (const re of pats) {
    const m = raw.match(re);
    if (!m) continue;
    let w = m[1];
    if (/^ب/.test(w) && !/(التقي|ألتقي|اقابل|أقابل|القى|ألقى|اشوف|أشوف|نلتقي)\s+ب/.test(raw) && w.length > 3 && re === pats[3]) w = w.slice(1);
    if (STOP.has(normalizeAr(w)) || STOP.has(normalizeAr(w).replace(/^ال/, ''))) continue;
    return { name: w, saved: null };
  }
  return null;
}

function periodOf(key: PeriodKey, now: number, tz: number) {
  const local = new Date(now + tz * 3600000);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1) - tz * 3600000;
  if (key === 'now') return { key, label: 'الآن (الساعات الثلاث القادمة)', from: now, to: now + 3 * 3600000 };
  if (key === 'tomorrow') return { key, label: 'غداً (من منتصف الليل إلى منتصف الليل)', from: midnight, to: midnight + 86400000 };
  if (key === 'week') return { key, label: 'الأيام السبعة القادمة', from: now, to: now + 7 * 86400000 };
  return { key, label: 'اليوم حتى منتصف الليل', from: now, to: midnight };
}

export function understand(text: string, opts: { people?: Person[]; now?: number; place?: Pick<Place, 'tz' | 'name'>; settings?: Settings; override?: UnderstandOverride } = {}): Understanding {
  const now = opts.now ?? Date.now();
  const tz = opts.place?.tz ?? 4;
  const norm = normalizeDialect(text);
  const intent = classify(norm);
  const t = ` ${norm} `;
  const ov = opts.override ?? {};
  const forced = ov.personId ? (opts.people ?? []).find((p) => p.id === ov.personId) ?? null : null;
  const person = forced ? { name: forced.name, saved: forced } : findPerson(text, norm, opts.people ?? []);
  let categories = ov.categories?.length ? ov.categories : intent.categories;
  // أغراض خارج الأبواب بكلماتها (الدراسة، الفرص، الهيبة…) تُلحق بأقرب باب عبر مصطلحاتها
  {
    const tp = detectTopics(norm);
    if (!categories.length && tp.length) categories = [tp[0].cat];
    // الأخص يتقدم: «جذب الفرص» فرص لا محبة، و«النجاح في الامتحان» دراسة
    else if (!ov.categories?.length && tp[0] && ['opportunity', 'study'].includes(tp[0].id)) categories = [tp[0].cat, ...categories.filter((c) => c !== tp[0].cat && c !== 'love')];
  }
  let planet: Planet | null = null;
  for (const [re, p] of PLANET_WORDS) if (new RegExp(`ساعه (لل|ل|ال)?${re.source}`).test(t)) { planet = p; break; }

  let qtype: QType = 'unknown';
  if (/(اعد|اعاده)( حساب)?.*(ضرب|رمل)/.test(t)) qtype = 'recast';
  else if (/(تحقق|تاكد|ما مصدر|مصدر هذه|من اين).*(مصدر|نتيجه|النتيجه|الحساب)|مصدر هذه النتيجه/.test(t)) qtype = 'verify';
  else if (/(الفرق|قارن|مقارنه).*(امس|البارحه)|(امس|البارحه).*(الفرق|قارن)/.test(t)) qtype = 'compareDays';
  else if (planet && /(متي|متى|اقرب|موعد|وقت)/.test(t)) qtype = 'planetHour';
  else if (/(ماذا|ما الذي) (يناسبني|افعل|اعمل)|يناسبني (في|ب)?(هذه|هالساعه|الساعه)/.test(t)) qtype = 'suitability';
  else if (person && /(تتصل|يتصل|تكلمني|يكلمني|ترجع|يرجع|تحبني|يحبني|تفكر|يفكر|ترد علي|يرد علي)/.test(t)) qtype = 'influence';
  else if (/(فسر|تفسير|ماذا تعني|ما معني|معني).*(هيئه|ضربه|الضربه|شكل|الحاكم|الرمل)/.test(t)) qtype = 'interpret';
  else if (/^ ?هل |سياتيني|احتمال|ساحصل|راح يصير|هل ممكن|ممكن ا/.test(t)) qtype = 'event';
  else if (/متي|متى|توقيت|افضل وقت|انسب وقت|اقرب ساعه|موعد/.test(t)) qtype = 'timing';
  else if (intent.kinds.includes('compat')) qtype = 'compat';
  else if (intent.kinds.includes('currentHour')) qtype = 'suitability';
  else if (categories.length) qtype = 'experiment';
  if (ov.categories?.length && ['unknown', 'compat', 'suitability', 'planetHour'].includes(qtype)) qtype = 'experiment';

  if (qtype === 'influence' && !categories.length) categories = ['love'];
  if ((qtype === 'event' || qtype === 'experiment') && person && !categories.length) categories = ['love'];
  if (qtype === 'planetHour') categories = [];
  const personOut = ['recast', 'verify', 'compareDays', 'planetHour', 'suitability'].includes(qtype) ? null : person;

  const key: PeriodKey = ov.periodKey ?? (/غدا|الغد/.test(t) ? 'tomorrow' : /اسبوع|الايام القادمه/.test(t) ? 'week' : intent.urgent ? 'now' : qtype === 'timing' ? 'week' : 'today');
  const engines: Engine[] =
    qtype === 'suitability' || qtype === 'planetHour' ? ['astro']
      : qtype === 'recast' || qtype === 'interpret' ? ['raml']
        : qtype === 'compat' ? ['jafr']
          : qtype === 'compareDays' ? ['astro', 'jafr']
            : qtype === 'verify' ? []
              : categories.length ? ['jafr', 'astro', 'raml'] : [];
  const sourceIds = Array.from(new Set(categories.flatMap((c) => CATEGORY[c].sourceIds)));

  const s = opts.settings;
  const available: string[] = [];
  const missing: string[] = [];
  if (s) {
    (s.myTimes.profileName ? available : missing).push('اسمك');
    (s.myTimes.profileMother ? available : missing).push('اسم أمك');
    (s.birthDate ? available : missing).push('تاريخ ميلادك');
    (s.myTimes.birthTime ? available : missing).push('ساعة ميلادك');
    available.push(`الموقع الحالي: ${opts.place?.name ?? ''}`);
  }
  if (personOut) {
    const person = personOut;
    if (person.saved) {
      available.push(`${person.name} (من الذاكرة)`);
      if (person.saved.mother) available.push(`اسم أم ${person.name}`); else missing.push(`اسم أم ${person.name}`);
      if (!person.saved.birthDate) missing.push(`ميلاد ${person.name} (لن يُفترض)`);
    } else missing.push(`بيانات ${person.name} — أضفه في «حسابي ← الأشخاص»`);
  }
  const relation = ov.relation || personOut?.saved?.relation || RELATIONS.find(([re]) => new RegExp(` (?:${re.source}) `).test(t))?.[1] || null;
  let purposeWord = '';
  if (categories[0]) {
    const keys = CATEGORY[categories[0]].keywords.map(normalizeAr).filter((k) => !k.includes(' '));
    const words = text.replace(/[\u064B-\u065F\u0670\u0640،,.؟?!]/g, ' ').split(/\s+/).filter(Boolean);
    purposeWord = words.find((w) => { const n = normalizeAr(w).replace(/^(وال|بال|لل|ال|و|ب|ل)(?=..)/, ''); return keys.some((k) => n === k || n.startsWith(k)); }) ?? CATEGORY[categories[0]].title.split(' ')[0];
  }
  const aim: AimId = ov.aim ?? (categories.length ? detectAim(norm, categories, !!personOut) : 'general');
  return { aim, relation, purposeWord, text, categories, qtype, person: personOut, period: periodOf(key, now, tz), urgent: intent.urgent, planet, engines, sourceIds, available, missing, intent: { ...intent, categories } };
}

export const planetLabel = (p: Planet) => `${PLANETS[p].glyph} ${PLANETS[p].name}`;
