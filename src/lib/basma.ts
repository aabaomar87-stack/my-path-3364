// البصمة الجفرية والفلكية الشخصية: تُحسب كلها من بيانات يدخلها المستخدم على جهازه (لا شيء مخزَّن في الكود).
// كل كوكب يُذكر مع «الطريقة» التي أنتجته، ليُعرف ما هو حساب وما هو اصطلاح رمزي.
import { currentHour, PLANETS, readName, SIGN_RULER, sunSign, ZODIAC, type AbjadSystem, type Planet } from './jafr';
import { birthChart, dignityOf, DIGNITY_META, type BirthChart, type Dignity } from './sky';
import { reduceDate } from './numerology';
import { CATEGORY, CATEGORIES, type CategoryId } from './requests';
import type { Place } from './solar';
import type { Experiment } from './types';

const PLANET_BY_NUMBER: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
export const planetOfDigit = (d: number): Planet => PLANET_BY_NUMBER[((d > 7 ? d - 7 : d) || 7) - 1];

/** أفعال عملية لكل كوكب — اقتراح من التطبيق مبني على الدلالة التراثية للكوكب، لا نص منقول */
export const PLANET_ACTIONS: Record<Planet, { label: string; actions: string[] }> = {
  sun: { label: 'القيادة والحضور والوجاهة', actions: ['اطلب مقابلة مسؤول أو أرسل طلباً رسمياً', 'قدّم عرضاً أو تحدّث أمام مجموعة', 'اتخذ القرار القيادي الأهم في يومك'] },
  moon: { label: 'مراجعة الأحوال والعلاقات', actions: ['راجع يومك ورتّب الأولويات', 'تواصل مع أهلك وأصدقائك', 'خطط لسفر أو تنقّل'] },
  mars: { label: 'القوة البدنية والحزم', actions: ['تمرين رياضي أو نشاط بدني', 'أنجز المهمة الصعبة التي تؤجلها', 'دافع عن حقك بالطرق المشروعة بحزم وهدوء'] },
  mercury: { label: 'الذكاء والقراءة والفصاحة', actions: ['جلسة قراءة أو دراسة مركّزة (33 دقيقة)', 'اكتب: بحثاً، مقالاً، أو أبيات شعر', 'التفاوض والمراسلات والعقود'] },
  jupiter: { label: 'العلم والرزق والتطوير المهني', actions: ['طلب العلم والدراسات العليا', 'راجع دخلك وفرص العمل والاستثمار المدروس', 'استشر أهل الخبرة، وادعُ بالرزق الحلال'] },
  venus: { label: 'المودة والعلاقات والفنون', actions: ['أصلح علاقة أو قل كلمة طيبة', 'الشعر والأدب والجمال', 'وقت الأسرة والضيافة والهدية'] },
  saturn: { label: 'التخطيط والانضباط والأهداف الكبرى', actions: ['خطط للأهداف طويلة المدى', 'العمل المتأني والمراجعة الدقيقة', 'الادخار وترتيب الالتزامات والمهام الرتيبة'] }
};

/** الفعل المناسب في ساعة كوكب ما، مرتّباً بحسب اهتمامات المستخدم */
export function hourAdvice(planet: Planet, goals: CategoryId[]) {
  const primary = goals.filter((g) => CATEGORY[g]?.planets[0] === planet);
  const secondary = goals.filter((g) => !primary.includes(g) && CATEGORY[g]?.planets.includes(planet));
  return { planet, ...PLANET_ACTIONS[planet], primary, secondary, fitsYou: primary.length + secondary.length > 0 };
}

/** ترتيب العلوم الثلاثة ودور كل منها */
export const SCIENCE_ROLES = [
  { id: 'jafr', name: 'علم الجفر والحروف', role: 'الحساب: الأعداد والأسماء والموافقات المرتبطة بكل غرض' },
  { id: 'astro', name: 'علم الاختيارات الفلكية', role: 'التوقيت: اختيار الساعة والهيئة وفق القواعد التراثية، مع حساب المواضع بدقة' },
  { id: 'raml', name: 'علم الرمل', role: 'الاستكشاف الرمزي للأسئلة المحددة وتسجيلها ومقارنتها، لا الكشف المؤكد عن المستقبل' }
] as const;

export const GOAL_SCIENCE: Record<CategoryId, string> = {
  wealth: 'الاختيارات الفلكية + الجفر', mind: 'الجفر + الفلك', status: 'الاختيارات الفلكية', presence: 'الاختيارات الفلكية',
  poetry: 'الجفر + الفلك', love: 'الجفر', wellbeing: 'الفلك (مع الطب)', protection: 'الفلك', intimacy: 'الطب أولاً، والفلك للتوقيت', eye: 'الأذكار والطب؛ الحساب للدراسة فقط',
  negotiate: 'الفلك للتوقيت والجفر للاسمين حساباً', reconcile: 'الفلك للتوقيت؛ والمبادرة عملك أنت', rights: 'الإجراء القانوني أولاً؛ الفلك للتوقيت فقط', career: 'الفلك للتوقيت والتخطيط بزحل', travel: 'القمر للتوقيت والأذكار للحفظ'
};

export interface PlanetReason { label: string; method: string; certain: boolean }
export interface BasmaInput { name: string; mother: string; birthDate: string; birthTime: string; place: Place; abjad: AbjadSystem }

const shiftTime = (t: string, m: number) => {
  const [h, mm] = t.split(':').map(Number);
  const x = Math.min(23 * 60 + 59, Math.max(0, h * 60 + mm + m));
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function computeBasma(i: BasmaInput, marginMin = 30) {
  const hasDate = /^\d{4}-\d{2}-\d{2}$/.test(i.birthDate);
  const hasTime = /^\d{2}:\d{2}$/.test(i.birthTime);
  const name = i.name.trim() ? readName(i.name, i.abjad) : null;
  const nameMother = i.name.trim() && i.mother.trim() ? readName(`${i.name} ${i.mother}`, i.abjad) : null;
  const dateRed = hasDate ? reduceDate(i.birthDate, true) : null;
  const dateDigit = hasDate ? reduceDate(i.birthDate, false).final : null;
  const sign = hasDate ? sunSign(i.birthDate) : null;

  let chart: BirthChart | null = null;
  let hour: ReturnType<typeof currentHour> | null = null;
  let hourUncertain = false;
  let ascSigns: number[] = [];
  let dayRuler: Planet | null = null;
  if (hasDate) {
    const t = hasTime ? i.birthTime : '12:00';
    hour = currentHour(i.birthDate, toMin(t), i.place);
    dayRuler = hour.pd.ruler;
    if (hasTime) {
      chart = birthChart(i.birthDate, t, i.place);
      const lo = currentHour(i.birthDate, toMin(shiftTime(t, -marginMin)), i.place).hour.planet;
      const hi = currentHour(i.birthDate, toMin(shiftTime(t, marginMin)), i.place).hour.planet;
      hourUncertain = lo !== hour.hour.planet || hi !== hour.hour.planet;
      ascSigns = Array.from(new Set([-marginMin, 0, marginMin].map((m) => birthChart(i.birthDate, shiftTime(t, m), i.place).ascSign)));
    }
  }
  const ascCertain = ascSigns.length === 1;

  const reasons = new Map<Planet, PlanetReason[]>();
  const add = (p: Planet, r: PlanetReason) => reasons.set(p, [...(reasons.get(p) ?? []), r]);
  if (dayRuler) add(dayRuler, { label: `حاكم يوم الميلاد (${PLANETS[dayRuler].day})`, method: 'اصطلاح الأيام السبعة؛ اليوم الكوكبي يبدأ من الشروق', certain: true });
  if (sign !== null) add(SIGN_RULER[sign], { label: `حاكم البرج الشمسي (${ZODIAC[sign]})`, method: 'رب البيت في التنجيم التراثي (بروج استوائية)', certain: true });
  if (hour && hasTime) add(hour.hour.planet, { label: `ساعة الميلاد الكوكبية (${hour.hour.isDay ? 'نهارية' : 'ليلية'} ${hour.hour.isDay ? hour.hour.index : hour.hour.index - 12})`, method: `الساعات الزمانية والترتيب الكلداني${hourUncertain ? ` — تتغير خلال ±${marginMin} د` : ''}`, certain: !hourUncertain });
  if (nameMother) add(nameMother.planet, { label: `عدد الاسم + الأم (${nameMother.total} ← ${nameMother.digit})`, method: 'اختزال الجُمَّل ثم ترتيب أيام الأسبوع (اجتهاد متأخر)', certain: true });
  if (name) add(name.planet, { label: `عدد الاسم وحده (${name.total} ← ${name.digit})`, method: 'اختزال الجُمَّل ثم ترتيب أيام الأسبوع (اجتهاد متأخر)', certain: true });
  if (dateDigit) add(planetOfDigit(dateDigit), { label: `اختزال تاريخ الميلاد (${dateRed!.steps.join(' ← ')})`, method: 'الاختزال العددي ثم ترتيب أيام الأسبوع (اجتهاد متأخر)', certain: true });
  if (chart && ascCertain) add(chart.ascLord, { label: `رب الطالع (${ZODIAC[chart.ascSign]})`, method: 'رب برج الطالع', certain: true });
  if (chart?.finalDispositor) add(chart.finalDispositor, { label: 'المدبّر الأخير في الخريطة', method: 'سلسلة أرباب البيوت', certain: true });

  const tally = [...reasons.entries()].map(([planet, rs]) => ({ planet, reasons: rs, count: rs.length, certainCount: rs.filter((r) => r.certain).length }))
    .sort((a, b) => b.certainCount - a.certainCount || b.count - a.count);

  const SCORE: Record<Dignity, number> = { domicile: 5, exaltation: 4, triplicity: 3, peregrine: 0, detriment: -5, fall: -4 };
  const strength = chart ? chart.planets.map((p) => {
    const d = dignityOf(p.id, p.sign, chart!.isDay);
    return { planet: p.id, sign: p.sign, dignity: d, label: DIGNITY_META[d].label, score: SCORE[d] + (p.retro ? -1 : 0), retro: p.retro };
  }).sort((a, b) => b.score - a.score) : [];

  return { hasDate, hasTime, name, nameMother, dateRed, dateDigit, sign, chart, hour, hourUncertain, ascSigns, ascCertain, dayRuler, tally, strength, marginMin };
}

/** البرنامج الأسبوعي: كوكب اليوم ونشاطه، مع أهداف المستخدم المرتبطة به */
export function weeklyProgram(goals: CategoryId[]) {
  const order: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  return order.map((p, wd) => ({ wd, planet: p, day: PLANETS[p].day, activity: PLANET_ACTIONS[p].label, goals: goals.filter((g) => CATEGORY[g]?.planets.includes(p)) }));
}

/** مقارنة النتائج الفعلية بما سُجّل مسبقاً، لكل باب */
export function outcomesByCategory(exps: Experiment[]) {
  return CATEGORIES.map((c) => {
    const xs = exps.filter((e) => e.categories.includes(c.id));
    const n = (o: Experiment['outcome']) => xs.filter((x) => x.outcome === o).length;
    return { id: c.id, title: c.title, total: xs.length, yes: n('yes'), partial: n('partial'), no: n('no'), unknown: n('unknown'), pending: n('pending'), withPrediction: xs.filter((x) => x.prediction?.trim()).length };
  }).filter((r) => r.total > 0);
}
