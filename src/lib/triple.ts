// التحليل الثلاثي: يجمع الجفر والفلك والرمل بقواعد صريحة معروضة للمستخدم — بلا نسب مئوية ولا وعود.
// الطبقات الثلاث منفصلة: (1) حساب قابل للتحقق، (2) دلالة تراثية منقولة، (3) استنتاج رمزي من التطبيق.
import * as A from 'astronomy-engine';
import { abjadValue, DEFAULT_ABJAD, digitReduce, letterSteps, muwafaqat, planetOfTotal, type AbjadOptions, type Muwafaqa } from './abjad';
import { CATEGORY, upcomingWindows, type CategoryId, type Window } from './requests';
import { aspects, currentSky, eclipticLon, MANSIONS, signOf, SUN_STATE_LABEL, ZODIAC, fmtDeg, type Aspect } from './sky';
import { CLASS_LABEL, deriveShield, houses, HOUSE_TOPICS, metaOf, type Figure, type FigureClass } from './geomancy';
import { currentHour, PLANETS, type Planet } from './jafr';
import { calcOpts } from './mytimes';
import type { Place } from './solar';
import type { Settings } from './types';

export type Signal = 'favorable' | 'unfavorable' | 'mixed' | 'none';
export const SIGNAL_LABEL: Record<Signal, string> = { favorable: 'مُيسِّر في الموروث', unfavorable: 'مُعسِّر في الموروث', mixed: 'ممتزج', none: 'لا دلالة موثقة' };
export type Verdict = 'agree-sourced' | 'agree' | 'partial' | 'conflict' | 'inconclusive' | 'insufficient' | 'no-text';
export const VERDICT_LABEL: Record<Verdict, string> = {
  'agree-sourced': 'توافق رمزي مباشر مع مصدر', agree: 'توافق رمزي عام', partial: 'توافق رمزي جزئي', conflict: 'دلالات متعارضة', inconclusive: 'نتيجة غير حاسمة', insufficient: 'بيانات غير كافية', 'no-text': 'عدم توفر قاعدة موثقة'
};

// ———————————— الجفر ————————————
export interface Party { label: string; name: string; mother: string; total: number; steps: string; nameVal: number; motherVal: number | null; letters: string; planet: Planet }
export interface JafrPart {
  personal: number | null; personalReduce: number[] | null; names: { name: string; value: number }[]; matches: Muwafaqa[]; signal: Signal; note: string;
  self?: Party | null; other?: Party | null; joint?: { total: number; reduce: number[]; diff: number } | null;
  /** كلمة الغرض بالجُمَّل (حساب فقط) */
  purpose?: { word: string; value: number; letters: string } | null;
  school: string;
}
const lettersOf = (t: string, o: AbjadOptions) => letterSteps(t, o).map((l) => `${l.char}${l.value}`).join(' ');
const party = (label: string, name: string, mother: string, o: AbjadOptions): Party | null => {
  if (!name.trim()) return null;
  const a = abjadValue(name, o);
  const b = mother.trim() ? abjadValue(mother, o) : null;
  const total = a + (b ?? 0);
  return {
    label, name: name.trim(), mother: mother.trim(), total, nameVal: a, motherVal: b, planet: planetOfTotal(total),
    steps: b !== null ? `${name.trim()} ${a} + ${mother.trim()} ${b}` : `${name.trim()} ${a}`,
    letters: [lettersOf(name, o), mother.trim() ? lettersOf(mother, o) : ''].filter(Boolean).join(' | ')
  };
};

export function jafrPart(cat: CategoryId, personal: number | null, two?: { self?: { name: string; mother: string }; other?: { name: string; mother: string; label?: string }; opts?: AbjadOptions; purposeWord?: string }): JafrPart {
  const o = two?.opts ?? DEFAULT_ABJAD;
  const c = CATEGORY[cat];
  const names = c.names.map((n) => ({ name: n, value: abjadValue(n, o) }));
  const self = two?.self ? party('أنت', two.self.name, two.self.mother, o) : null;
  const other = two?.other ? party(two.other.label ?? two.other.name, two.other.name, two.other.mother, o) : null;
  const mine = self?.total ?? personal;
  const joint = self && other ? { total: self.total + other.total, reduce: digitReduce(self.total + other.total), diff: Math.abs(self.total - other.total) } : null;
  const matches = mine ? muwafaqat(mine, c.names, o, 6) : [];
  return {
    personal: mine, personalReduce: mine ? digitReduce(mine) : null, names, matches, signal: 'none', self, other, joint,
    purpose: two?.purposeWord?.trim() ? { word: two.purposeWord.trim(), value: abjadValue(two.purposeWord, o), letters: lettersOf(two.purposeWord, o) } : null,
    school: o.school === 'maghribi' ? 'المغربي' : 'المشرقي',
    note: 'الأعداد حساب صحيح، لكن لا يوجد نص تراثي موثق يجعل العدد أو موافقته أو مجموع اسمين دليلاً على تحقق الطلب أو على رغبة شخص آخر؛ ولا تُتخذ قيمة الاسم عدداً للذكر.'
  };
}

// ———————————— الفلك: شروط الاختيار ————————————
export interface ElectionCheck { id: string; label: string; ok: boolean | null; detail: string }
const VIA_COMBUSTA = (lon: number) => lon >= 195 && lon <= 225; // من 15° الميزان إلى 15° العقرب

/** هل القمر خالي السير: لا يتم اتصالاً بطلمياً بكوكب قبل خروجه من برجه */
export function voidOfCourse(date: Date): { void: boolean; next: string | null; leavesAt: Date } {
  const moon0 = eclipticLon(A.Body.Moon, date);
  const sign = signOf(moon0);
  const bodies: [Planet, A.Body][] = [['sun', A.Body.Sun], ['mercury', A.Body.Mercury], ['venus', A.Body.Venus], ['mars', A.Body.Mars], ['jupiter', A.Body.Jupiter], ['saturn', A.Body.Saturn]];
  const lons = Object.fromEntries(bodies.map(([p, b]) => [p, eclipticLon(b, date)])) as Record<string, number>;
  const sep = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  const prev: Record<string, number> = {};
  for (let h = 0; h <= 72; h++) {
    const t = new Date(date.getTime() + h * 3600000);
    const m = eclipticLon(A.Body.Moon, t);
    if (signOf(m) !== sign) return { void: true, next: null, leavesAt: t };
    for (const [p] of bodies) {
      for (const ang of [0, 60, 90, 120, 180]) {
        const d = sep(m, lons[p]) - ang;
        const k = `${p}${ang}`;
        if (prev[k] !== undefined && Math.sign(prev[k]) !== Math.sign(d) && Math.abs(d) < 5) return { void: false, next: `${PLANETS[p].name} (${ang === 0 ? 'مقارنة' : ang === 60 ? 'تسديس' : ang === 90 ? 'تربيع' : ang === 120 ? 'تثليث' : 'مقابلة'})`, leavesAt: t };
        prev[k] = d;
      }
    }
  }
  return { void: false, next: null, leavesAt: date };
}

export interface AstroPart {
  planet: Planet; hourPlanet: Planet; hourIsPlanet: boolean; minutesLeft: number; next: Window | null;
  planetState: { retro: boolean; sun: string }; moonIllum: number; moonNearSun: boolean; signal: Signal; reasons: string[];
  checks: ElectionCheck[]; positions: { id: Planet; text: string; retro: boolean; sun: string }[]; moonMansion: string; relevantAspects: Aspect[];
}

export function astroPart(cat: CategoryId, place: Place, s: Settings, now: number, personal: Planet[], horizonH = 24): AstroPart {
  const c = CATEGORY[cat];
  const planet = c.planets[0];
  const local = new Date(now + place.tz * 3600000);
  const cur = currentHour(local.toISOString().slice(0, 10), local.getUTCHours() * 60 + local.getUTCMinutes(), place, calcOpts(s));
  const sky = currentSky(new Date(now), place);
  const P = sky.planets.find((p) => p.id === planet)!;
  const moon = sky.planets.find((p) => p.id === 'moon')!;
  const windows = upcomingWindows([cat], place, s, now, personal, Math.max(24, horizonH), true);
  const next = windows.find((w) => w.planet === planet) ?? null;
  const combust = P.sun === 'combust' || P.sun === 'beams';
  const moonNearSun = moon.sun === 'combust' || moon.sun === 'cazimi';
  const voc = voidOfCourse(new Date(now));
  const later = currentSky(new Date(now + 3600000), place).planets;
  const sepOf = (ps: typeof later, a: Planet, b: Planet) => { const x = ps.find((p) => p.id === a)!.lon; const y = ps.find((p) => p.id === b)!.lon; return Math.abs(((x - y + 540) % 360) - 180); };
  const applyingBenefic = sky.aspects.filter((a) => (a.a === 'moon' || a.b === 'moon') && ['venus', 'jupiter'].includes(a.a === 'moon' ? a.b : a.a)).filter((a) => {
    const other = a.a === 'moon' ? a.b : a.a;
    const ang = { conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180 }[a.id];
    return Math.abs(sepOf(later, 'moon', other) - ang) < Math.abs(sepOf(sky.planets, 'moon', other) - ang);
  });
  const checks: ElectionCheck[] = [
    { id: 'moon-sun', label: 'القمر بعيد عن الشمس (ليس محترقاً ولا تحت الشعاع)', ok: moon.sun === 'free', detail: SUN_STATE_LABEL[moon.sun] },
    { id: 'via', label: 'القمر خارج «الطريق المحترقة» (15° الميزان – 15° العقرب)', ok: !VIA_COMBUSTA(moon.lon), detail: fmtDeg(moon.lon) },
    { id: 'waxing', label: 'القمر زائد النور', ok: sky.moonWaxing, detail: `إضاءة ${sky.moonIllum.toFixed(0)}٪` },
    { id: 'voc', label: 'القمر ليس خالي السير قبل خروجه من برجه', ok: !voc.void, detail: voc.void ? 'لا يتصل بكوكب قبل خروجه' : voc.next ? `يتصل بـ${voc.next}` : '—' },
    { id: 'sig', label: `${PLANETS[planet].name} (دليل الباب) مستقيم وخارج الاحتراق`, ok: !P.retro && !combust, detail: `${P.retro ? 'راجع' : 'مستقيم'}، ${SUN_STATE_LABEL[P.sun]}` },
    { id: 'benefic', label: 'القمر مقبل على اتصال بسعد (الزهرة أو المشتري)', ok: applyingBenefic.length > 0, detail: applyingBenefic.length ? applyingBenefic.map((a) => `${a.ar} ${PLANETS[a.a === 'moon' ? a.b : a.a].name}`).join('، ') : 'لا اتصال مقبل الآن' }
  ];
  const core = checks.filter((x) => ['moon-sun', 'via', 'sig'].includes(x.id));
  const fails = core.filter((x) => !x.ok).length;
  const extras = checks.filter((x) => !['moon-sun', 'via', 'sig'].includes(x.id) && x.ok).length;
  const signal: Signal = fails >= 2 ? 'unfavorable' : fails === 1 ? 'mixed' : extras >= 2 ? 'favorable' : 'mixed';
  const reasons = checks.filter((x) => !x.ok).map((x) => `لم يتحقق: ${x.label}`);
  if (!reasons.length) reasons.push('تحققت شروط الاختيار المعروضة كلها');
  const ids = new Set<Planet>([...c.planets, 'moon', 'mercury']);
  const positions = sky.planets.filter((p) => ids.has(p.id)).map((p) => ({ id: p.id, text: `${fmtDeg(p.lon)}`, retro: p.retro, sun: p.id === 'sun' ? '—' : SUN_STATE_LABEL[p.sun] }));
  const relevantAspects = aspects(sky.planets.filter((p) => ids.has(p.id)));
  return {
    planet, hourPlanet: cur.hour.planet, hourIsPlanet: cur.hour.planet === planet, minutesLeft: cur.minutesLeft, next,
    planetState: { retro: P.retro, sun: SUN_STATE_LABEL[P.sun] }, moonIllum: sky.moonIllum, moonNearSun, signal, reasons, checks, positions,
    moonMansion: `${MANSIONS[sky.moonMansion]} (القمر في ${ZODIAC[signOf(moon.lon)]})`, relevantAspects
  };
}

// ———————————— الرمل ————————————
const clsToSignal = (c: FigureClass): Signal => (c === 'good' ? 'favorable' : c === 'bad' ? 'unfavorable' : 'mixed');
export interface RamlPart { house: number; topic: string; figure: Figure; judge: Figure; rightWitness: Figure; leftWitness: Figure; signal: Signal; reasons: string[]; houseReadings: { house: number; topic: string; figure: Figure; cls: FigureClass }[] }

export function ramlPart(cat: CategoryId, mothers: Figure[]): RamlPart {
  const sh = deriveShield(mothers);
  const hs = houses(sh);
  const list = CATEGORY[cat].houses;
  const house = list[0];
  const fig = hs[house - 1];
  const fm = metaOf(fig);
  const jm = metaOf(sh.judge);
  const a = clsToSignal(fm.cls);
  const b = clsToSignal(jm.cls);
  const signal: Signal = a === b ? a : a === 'mixed' ? b : b === 'mixed' ? a : 'mixed';
  const houseReadings = list.map((h) => ({ house: h, topic: HOUSE_TOPICS[h - 1], figure: hs[h - 1], cls: metaOf(hs[h - 1]).cls }));
  return {
    house, topic: HOUSE_TOPICS[house - 1], figure: fig, judge: sh.judge, rightWitness: sh.rightWitness, leftWitness: sh.leftWitness, signal, houseReadings,
    reasons: [...houseReadings.map((r) => `البيت ${r.house} (${r.topic}): ${metaOf(r.figure).ar} — ${CLASS_LABEL[r.cls]}`), `الحاكم: ${jm.ar} — ${CLASS_LABEL[jm.cls]}`]
  };
}

// ———————————— الدمج ————————————
/** القاعدة المعروضة: يُقارَن اتجاه الفلك باتجاه الرمل فقط (الجفر لا نص موثق يجعله دليلاً) */
export function combine(astro: Signal, raml: Signal | null): { verdict: Verdict; direction: Signal } {
  if (raml === null) return { verdict: 'insufficient', direction: astro };
  if (astro === raml && astro !== 'mixed') return { verdict: 'agree', direction: astro };
  if (astro === 'mixed' && raml === 'mixed') return { verdict: 'inconclusive', direction: 'mixed' };
  if (astro === 'mixed' || raml === 'mixed') return { verdict: 'partial', direction: astro === 'mixed' ? raml : astro };
  return { verdict: 'conflict', direction: 'mixed' };
}

export interface TripleResult {
  category: CategoryId; jafr: JafrPart; astro: AstroPart; raml: RamlPart | null; verdict: Verdict; direction: Signal; explanation: string;
  agreements: string[]; conflicts: string[];
}

export function tripleAnalysis(cat: CategoryId, opts: {
  place: Place; settings: Settings; now: number; personalTotal: number | null; personalPlanets: Planet[]; mothers: Figure[] | null;
  self?: { name: string; mother: string }; other?: { name: string; mother: string; label?: string }; horizonH?: number; purposeWord?: string; sourced?: boolean;
}): TripleResult {
  const jafr = jafrPart(cat, opts.personalTotal, { self: opts.self, other: opts.other, purposeWord: opts.purposeWord, opts: { ...DEFAULT_ABJAD, school: opts.settings.myTimes.abjad } });
  const astro = astroPart(cat, opts.place, opts.settings, opts.now, opts.personalPlanets, opts.horizonH);
  const raml = opts.mothers ? ramlPart(cat, opts.mothers) : null;
  const c0 = combine(astro.signal, raml?.signal ?? null);
  const direction = c0.direction;
  const verdict: Verdict = c0.verdict === 'agree' && opts.sourced ? 'agree-sourced' : c0.verdict;
  const agreements: string[] = [];
  const conflicts: string[] = [];
  const pos = (x: Signal) => x === 'favorable';
  const neg = (x: Signal) => x === 'unfavorable';
  astro.checks.forEach((c) => (c.ok ? agreements : conflicts).push(`الفلك: ${c.label}`));
  if (raml) raml.houseReadings.forEach((r) => (r.cls === 'good' ? agreements : r.cls === 'bad' ? conflicts : agreements).push(`الرمل: البيت ${r.house} ${metaOf(r.figure).ar} (${CLASS_LABEL[r.cls]})`));
  if (raml && ((pos(astro.signal) && neg(raml.signal)) || (neg(astro.signal) && pos(raml.signal)))) conflicts.push('اتجاه الفلك يعاكس اتجاه الرمل');
  const explanation = verdict === 'insufficient'
    ? 'لم يُضرب الرمل لهذا الطلب بعد، فلا تتم المقارنة. اضرب الرمل أو ولّد الأمهات ثم أعد التحليل.'
    : `الفلك: ${SIGNAL_LABEL[astro.signal]}؛ الرمل: ${SIGNAL_LABEL[raml!.signal]}. ${VERDICT_LABEL[verdict]}${verdict === 'agree' || verdict === 'agree-sourced' ? ` في اتجاه «${SIGNAL_LABEL[direction]}»` : ''}. هذا استنتاج رمزي من التطبيق، لا احتمال تحقق.`;
  return { category: cat, jafr, astro, raml, verdict, direction, explanation, agreements, conflicts };
}

export { CATEGORY };
