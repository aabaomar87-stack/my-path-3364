// التحليل الثلاثي: يجمع الجفر والفلك والرمل بقواعد صريحة معروضة للمستخدم — بلا نسب مئوية ولا وعود.
// الطبقات الثلاث منفصلة: (1) حساب قابل للتحقق، (2) دلالة تراثية منقولة، (3) استنتاج رمزي من التطبيق.
import { abjadValue, digitReduce, muwafaqat, type Muwafaqa } from './abjad';
import { CATEGORY, upcomingWindows, type CategoryId, type Window } from './requests';
import { currentSky, SUN_STATE_LABEL } from './sky';
import { CLASS_LABEL, deriveShield, houses, HOUSE_TOPICS, metaOf, type Figure, type FigureClass } from './geomancy';
import { currentHour, PLANETS, type Planet } from './jafr';
import { calcOpts } from './mytimes';
import type { Place } from './solar';
import type { Settings } from './types';

export type Signal = 'favorable' | 'unfavorable' | 'mixed' | 'none';
export const SIGNAL_LABEL: Record<Signal, string> = { favorable: 'مُيسِّر في الموروث', unfavorable: 'مُعسِّر في الموروث', mixed: 'ممتزج', none: 'لا دلالة موثقة' };
export type Verdict = 'agree' | 'partial' | 'conflict' | 'insufficient' | 'no-text';
export const VERDICT_LABEL: Record<Verdict, string> = {
  agree: 'توافق رمزي', partial: 'توافق رمزي جزئي', conflict: 'تعارض في الدلالات', insufficient: 'بيانات غير كافية', 'no-text': 'لا يوجد نص تراثي موثق'
};

export interface JafrPart { personal: number | null; personalReduce: number[] | null; names: { name: string; value: number }[]; matches: Muwafaqa[]; signal: Signal; note: string }
export interface AstroPart {
  planet: Planet; hourPlanet: Planet; hourIsPlanet: boolean; minutesLeft: number; next: Window | null;
  planetState: { retro: boolean; sun: string }; moonIllum: number; moonNearSun: boolean; signal: Signal; reasons: string[];
}
export interface RamlPart { house: number; topic: string; figure: Figure; judge: Figure; rightWitness: Figure; leftWitness: Figure; signal: Signal; reasons: string[] }
export interface TripleResult { category: CategoryId; jafr: JafrPart; astro: AstroPart; raml: RamlPart | null; verdict: Verdict; direction: Signal; explanation: string }

const clsToSignal = (c: FigureClass): Signal => (c === 'good' ? 'favorable' : c === 'bad' ? 'unfavorable' : 'mixed');

export function jafrPart(cat: CategoryId, personal: number | null): JafrPart {
  const c = CATEGORY[cat];
  const names = c.names.map((n) => ({ name: n, value: abjadValue(n) }));
  const matches = personal ? muwafaqat(personal, c.names, undefined, 6) : [];
  return {
    personal, personalReduce: personal ? digitReduce(personal) : null, names, matches, signal: 'none',
    note: 'الأعداد حساب صحيح، لكن لا يوجد نص تراثي موثق يجعل العدد الشخصي أو موافقته دليلاً على تحقق الطلب؛ ولا تُتخذ قيمة الاسم عدداً للذكر.'
  };
}

export function astroPart(cat: CategoryId, place: Place, s: Settings, now: number, personal: Planet[]): AstroPart {
  const planet = CATEGORY[cat].planets[0];
  const local = new Date(now + place.tz * 3600000);
  const cur = currentHour(local.toISOString().slice(0, 10), local.getUTCHours() * 60 + local.getUTCMinutes(), place, calcOpts(s));
  const sky = currentSky(new Date(now), place);
  const P = sky.planets.find((p) => p.id === planet)!;
  const moon = sky.planets.find((p) => p.id === 'moon')!;
  const windows = upcomingWindows([cat], place, s, now, personal, 24, true);
  const next = windows.find((w) => w.planet === planet) ?? null;
  const reasons: string[] = [];
  const combust = P.sun === 'combust' || P.sun === 'beams';
  if (P.retro) reasons.push(`${PLANETS[planet].name} راجع الآن، والرجوع عند أهل الأحكام ضعف`);
  if (combust) reasons.push(`${PLANETS[planet].name} ${SUN_STATE_LABEL[P.sun]}، وهو عندهم ضعف`);
  const moonNearSun = moon.sun === 'combust' || moon.sun === 'cazimi';
  if (moonNearSun) reasons.push('القمر قريب من الشمس (المحاق)، وكانوا يكرهون الابتداء فيه');
  if (!reasons.length) reasons.push(`${PLANETS[planet].name} مستقيم وخارج الاحتراق${next ? '، وساعته قريبة' : ''}`);
  const bad = P.retro || combust || moonNearSun;
  return {
    planet, hourPlanet: cur.hour.planet, hourIsPlanet: cur.hour.planet === planet, minutesLeft: cur.minutesLeft, next,
    planetState: { retro: P.retro, sun: SUN_STATE_LABEL[P.sun] }, moonIllum: sky.moonIllum, moonNearSun,
    signal: bad ? (next ? 'mixed' : 'unfavorable') : next ? 'favorable' : 'mixed', reasons
  };
}

export function ramlPart(cat: CategoryId, mothers: Figure[]): RamlPart {
  const sh = deriveShield(mothers);
  const house = CATEGORY[cat].houses[0];
  const fig = houses(sh)[house - 1];
  const fm = metaOf(fig);
  const jm = metaOf(sh.judge);
  const a = clsToSignal(fm.cls);
  const b = clsToSignal(jm.cls);
  const signal: Signal = a === b ? a : a === 'mixed' ? b : b === 'mixed' ? a : 'mixed';
  return {
    house, topic: HOUSE_TOPICS[house - 1], figure: fig, judge: sh.judge, rightWitness: sh.rightWitness, leftWitness: sh.leftWitness, signal,
    reasons: [`البيت ${house} (${HOUSE_TOPICS[house - 1]}): ${fm.ar} — ${CLASS_LABEL[fm.cls]}`, `الحاكم: ${jm.ar} — ${CLASS_LABEL[jm.cls]}`]
  };
}

/** القاعدة المعروضة: يُقارَن اتجاه الفلك باتجاه الرمل فقط (الجفر لا نص موثق يجعله دليلاً) */
export function combine(astro: Signal, raml: Signal | null): { verdict: Verdict; direction: Signal } {
  if (raml === null) return { verdict: 'insufficient', direction: astro };
  if (astro === raml && astro !== 'mixed') return { verdict: 'agree', direction: astro };
  if (astro === 'mixed' && raml === 'mixed') return { verdict: 'partial', direction: 'mixed' };
  if (astro === 'mixed' || raml === 'mixed') return { verdict: 'partial', direction: astro === 'mixed' ? raml : astro };
  return { verdict: 'conflict', direction: 'mixed' };
}

export function tripleAnalysis(cat: CategoryId, opts: { place: Place; settings: Settings; now: number; personalTotal: number | null; personalPlanets: Planet[]; mothers: Figure[] | null }): TripleResult {
  const jafr = jafrPart(cat, opts.personalTotal);
  const astro = astroPart(cat, opts.place, opts.settings, opts.now, opts.personalPlanets);
  const raml = opts.mothers ? ramlPart(cat, opts.mothers) : null;
  const { verdict, direction } = combine(astro.signal, raml?.signal ?? null);
  const explanation = verdict === 'insufficient'
    ? 'لم يُضرب الرمل بعد، فلا تتم المقارنة. اضرب الرمل أو ولّد الأمهات ثم أعد التحليل.'
    : `الفلك: ${SIGNAL_LABEL[astro.signal]}؛ الرمل: ${SIGNAL_LABEL[raml!.signal]}. ${VERDICT_LABEL[verdict]}${verdict === 'agree' ? ` في اتجاه «${SIGNAL_LABEL[direction]}»` : ''}. هذا استنتاج رمزي من التطبيق، لا احتمال تحقق.`;
  return { category: cat, jafr, astro, raml, verdict, direction, explanation };
}
