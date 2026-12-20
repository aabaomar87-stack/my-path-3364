// «سمائي»: خريطة السماء لحظة الميلاد وأدوات «كتب الأحكام» التراثية (الفردارات، الانتهاء، منازل القمر).
// كل الحساب يتم على الجهاز بمكتبة astronomy-engine (لا إرسال لأي بيانات).
// هذه أدوات تراثية للمعرفة والتأمل، وليست علماً مثبتاً للتنبؤ.
import * as A from 'astronomy-engine';
import { SIGN_RULER, ZODIAC, CHALDEAN, type Planet } from './jafr';
import type { Place } from './solar';

export const SKY_BODIES: { id: Planet; body: A.Body }[] = [
  { id: 'sun', body: A.Body.Sun }, { id: 'moon', body: A.Body.Moon }, { id: 'mercury', body: A.Body.Mercury },
  { id: 'venus', body: A.Body.Venus }, { id: 'mars', body: A.Body.Mars }, { id: 'jupiter', body: A.Body.Jupiter },
  { id: 'saturn', body: A.Body.Saturn }
];

/** شرف الكواكب (الحمل=0) */
export const EXALTATION: Record<Planet, number> = { sun: 0, moon: 1, mercury: 5, venus: 11, mars: 9, jupiter: 3, saturn: 6 };
/** أرباب المثلثات: [نهاراً، ليلاً] — النار، التراب، الهواء، الماء (على طريقة دوروثيوس) */
const TRIPLICITY: [Planet, Planet][] = [['sun', 'jupiter'], ['venus', 'moon'], ['saturn', 'mercury'], ['venus', 'mars']];
export const SIGN_ELEMENT = ['fire', 'earth', 'air', 'water'] as const;
export type Element = (typeof SIGN_ELEMENT)[number];
export const elementOfSign = (sign: number): Element => SIGN_ELEMENT[sign % 4];

/** 28 منزلة قمرية متساوية تبدأ من أول الحمل */
export const MANSIONS = ['الشرطان', 'البطين', 'الثريا', 'الدبران', 'الهقعة', 'الهنعة', 'الذراع', 'النثرة', 'الطرف', 'الجبهة', 'الزبرة', 'الصرفة', 'العواء', 'السماك',
  'الغفر', 'الزبانا', 'الإكليل', 'القلب', 'الشولة', 'النعائم', 'البلدة', 'سعد الذابح', 'سعد بلع', 'سعد السعود', 'سعد الأخبية', 'الفرغ المقدم', 'الفرغ المؤخر', 'الرشا'];
export const MANSION_SIZE = 360 / 28;
export const mansionOf = (lon: number) => Math.floor(norm(lon) / MANSION_SIZE);

const norm = (x: number) => ((x % 360) + 360) % 360;
export const signOf = (lon: number) => Math.floor(norm(lon) / 30);
export const degInSign = (lon: number) => norm(lon) % 30;
export function fmtDeg(lon: number) {
  const d = degInSign(lon);
  const deg = Math.floor(d);
  const min = Math.floor((d - deg) * 60);
  return `${deg}°${String(min).padStart(2, '0')}′`;
}

/** خط الطول البروجي (الاستوائي الحقيقي لتاريخه) لجرم من مركز الأرض */
export function eclipticLon(body: A.Body, date: Date): number {
  if (body === A.Body.Moon) return A.EclipticGeoMoon(date).lon;
  if (body === A.Body.Sun) return A.SunPosition(date).elon;
  return A.Ecliptic(A.GeoVector(body, date, true)).elon;
}

/** تحويل تاريخ ووقت محليين (بفارق ثابت عن UTC بالساعات) إلى Date */
export function localToDate(iso: string, time: string, tz: number): Date {
  const [y, m, d] = iso.split('-').map(Number);
  const [hh, mm] = (time || '12:00').split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh - tz, mm));
}

export function ascendant(date: Date, lat: number, lon: number): number {
  const gast = A.SiderealTime(date); // بالساعات
  const ramc = ((gast * 15 + lon) * Math.PI) / 180;
  const T = (date.getTime() / 86400000 - 10957.5) / 36525; // قرون من J2000
  const eps = ((23.4392911 - 0.0130042 * T) * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  return norm((asc * 180) / Math.PI);
}

export type Dignity = 'domicile' | 'exaltation' | 'triplicity' | 'detriment' | 'fall' | 'peregrine';
export const DIGNITY_META: Record<Dignity, { label: string; tone: 'good' | 'bad' | 'neutral'; note: string }> = {
  domicile: { label: 'في بيته', tone: 'good', note: 'أقوى أحواله عندهم' },
  exaltation: { label: 'في شرفه', tone: 'good', note: 'قوة ورفعة' },
  triplicity: { label: 'في مثلثته', tone: 'good', note: 'قوة متوسطة بحسب النهار والليل' },
  detriment: { label: 'في وباله', tone: 'bad', note: 'ضعف: في البرج المقابل لبيته' },
  fall: { label: 'في هبوطه', tone: 'bad', note: 'ضعف: في البرج المقابل لشرفه' },
  peregrine: { label: 'غريب', tone: 'neutral', note: 'لا حظ له في البرج' }
};

export function dignityOf(p: Planet, sign: number, isDay: boolean): Dignity {
  if (SIGN_RULER[sign] === p) return 'domicile';
  if (EXALTATION[p] === sign) return 'exaltation';
  if (SIGN_RULER[(sign + 6) % 12] === p) return 'detriment';
  if ((EXALTATION[p] + 6) % 12 === sign) return 'fall';
  if (TRIPLICITY[sign % 4][isDay ? 0 : 1] === p) return 'triplicity';
  return 'peregrine';
}

export interface ChartPlanet { id: Planet; lon: number; sign: number; house: number; retro: boolean; dignity: Dignity }
export interface BirthChart {
  date: Date;
  isDay: boolean;
  asc: number; ascSign: number; ascLord: Planet;
  planets: ChartPlanet[];
  moonMansion: number;
  moonIllum: number; // 0..100
  moonWaxing: boolean;
  fortune: number; fortuneSign: number;
  elements: Record<Element, number>;
  finalDispositor: Planet | null;
  dispositorChains: Planet[][];
}

/** هل الشمس فوق الأفق (نهار) — للمثلثة والسهام */
export function isDayAt(date: Date, place: Pick<Place, 'lat' | 'lon'>): boolean {
  const obs = new A.Observer(place.lat, place.lon, 0);
  const eq = A.Equator(A.Body.Sun, date, obs, true, true);
  return A.Horizon(date, obs, eq.ra, eq.dec).altitude > -0.833;
}

/** خريطة الميلاد. البيوت بطريقة «البرج الكامل» المستعملة في الكتب العربية القديمة */
export function birthChart(iso: string, time: string, place: Pick<Place, 'lat' | 'lon' | 'tz'>): BirthChart {
  const date = localToDate(iso, time, place.tz);
  const later = new Date(date.getTime() + 6 * 3600000);
  const obs = new A.Observer(place.lat, place.lon, 0);
  const sunEq = A.Equator(A.Body.Sun, date, obs, true, true);
  const isDay = A.Horizon(date, obs, sunEq.ra, sunEq.dec).altitude > -0.833;
  const asc = ascendant(date, place.lat, place.lon);
  const ascSign = signOf(asc);
  const planets: ChartPlanet[] = SKY_BODIES.map(({ id, body }) => {
    const lon = eclipticLon(body, date);
    const d = norm(eclipticLon(body, later) - lon);
    const sign = signOf(lon);
    return { id, lon, sign, house: ((sign - ascSign + 12) % 12) + 1, retro: d > 180, dignity: dignityOf(id, sign, isDay) };
  });
  const P = Object.fromEntries(planets.map((p) => [p.id, p])) as Record<Planet, ChartPlanet>;
  const fortune = norm(isDay ? asc + P.moon.lon - P.sun.lon : asc + P.sun.lon - P.moon.lon);
  const elements: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  for (const p of planets) elements[elementOfSign(p.sign)] += 1;
  const illum = A.Illumination(A.Body.Moon, date).phase_fraction * 100;
  const phase = A.MoonPhase(date);
  const { final, chains } = dispositors(planets);
  return {
    date, isDay, asc, ascSign, ascLord: SIGN_RULER[ascSign], planets,
    moonMansion: mansionOf(P.moon.lon), moonIllum: illum, moonWaxing: phase < 180,
    fortune, fortuneSign: signOf(fortune), elements, finalDispositor: final, dispositorChains: chains
  };
}

/** سلسلة أرباب البيوت: كل كوكب يُسلَّم إلى صاحب البرج الذي هو فيه، حتى نصل إلى كوكب في بيته */
export function dispositors(planets: Pick<ChartPlanet, 'id' | 'sign'>[]) {
  const signOfP = Object.fromEntries(planets.map((p) => [p.id, p.sign])) as Record<Planet, number>;
  const chains: Planet[][] = [];
  const ends = new Set<Planet>();
  for (const p of planets) {
    const chain: Planet[] = [p.id];
    let cur = p.id;
    for (let i = 0; i < 8; i++) {
      const next = SIGN_RULER[signOfP[cur]];
      if (next === cur || chain.includes(next)) { if (next === cur) ends.add(cur); else ends.add('__loop' as Planet); break; }
      chain.push(next);
      cur = next;
    }
    chains.push(chain);
  }
  const real = [...ends].filter((e) => (e as string) !== '__loop');
  return { final: ends.size === 1 && real.length === 1 ? real[0] : null, chains };
}

// ———— الفردارات (أبو معشر) ————
type FirdarLord = Planet | 'nnode' | 'snode';
const FIRDAR_YEARS: Record<FirdarLord, number> = { sun: 10, venus: 8, mercury: 13, moon: 9, saturn: 11, jupiter: 12, mars: 7, nnode: 3, snode: 2 };
const DAY_ORDER: FirdarLord[] = ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars', 'nnode', 'snode'];
const NIGHT_ORDER: FirdarLord[] = ['moon', 'saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'nnode', 'snode'];
export const FIRDAR_NAME: Record<FirdarLord, string> = {
  sun: 'الشمس', moon: 'القمر', mercury: 'عطارد', venus: 'الزهرة', mars: 'المريخ', jupiter: 'المشتري', saturn: 'زحل', nnode: 'الرأس', snode: 'الذنب'
};
export interface FirdarPeriod { lord: FirdarLord; startAge: number; endAge: number; subs: { lord: Planet; startAge: number; endAge: number }[] }

export function firdaria(isDay: boolean): FirdarPeriod[] {
  const order = isDay ? DAY_ORDER : NIGHT_ORDER;
  let age = 0;
  return order.map((lord) => {
    const len = FIRDAR_YEARS[lord];
    const startAge = age;
    age += len;
    const subs: FirdarPeriod['subs'] = [];
    if (lord !== 'nnode' && lord !== 'snode') {
      const i0 = CHALDEAN.indexOf(lord);
      for (let k = 0; k < 7; k++) subs.push({ lord: CHALDEAN[(i0 + k) % 7], startAge: startAge + (k * len) / 7, endAge: startAge + ((k + 1) * len) / 7 });
    }
    return { lord, startAge, endAge: age, subs };
  });
}

/** العمر بالسنوات (عشري) */
export function ageAt(birth: Date, at: Date) {
  return (at.getTime() - birth.getTime()) / (365.2425 * 86400000);
}
export function dateAtAge(birth: Date, age: number) {
  return new Date(birth.getTime() + age * 365.2425 * 86400000);
}

export function currentFirdar(isDay: boolean, age: number) {
  const list = firdaria(isDay);
  const i = list.findIndex((p) => age >= p.startAge && age < p.endAge);
  const period = i >= 0 ? list[i] : null;
  const sub = period?.subs.find((s) => age >= s.startAge && age < s.endAge) ?? null;
  const next = i >= 0 && i + 1 < list.length ? list[i + 1] : null;
  return { period, sub, next, list };
}

/** الانتهاء السنوي: كل سنة من العمر ينتقل الطالع برجاً واحداً */
export function profection(ascSign: number, completedYears: number) {
  const sign = (ascSign + completedYears) % 12;
  return { sign, lord: SIGN_RULER[sign], house: (completedYears % 12) + 1 };
}

// ———— منازل القمر ————
export function moonMansionNow(date: Date) {
  const lon = A.EclipticGeoMoon(date).lon;
  return { index: mansionOf(lon), lon };
}

/** البحث عن الأوقات التي يدخل فيها القمر منزلة معيّنة ويخرج منها */
export function mansionVisits(index: number, from: Date, count = 6): { start: Date; end: Date }[] {
  const out: { start: Date; end: Date }[] = [];
  const step = 2 * 3600000;
  const inside = (t: number) => mansionOf(A.EclipticGeoMoon(new Date(t)).lon) === index;
  const refine = (a: number, b: number, wantInside: boolean) => {
    // a ليست بالحالة المطلوبة، b بالحالة المطلوبة
    for (let k = 0; k < 20; k++) { const m = (a + b) / 2; if (inside(m) === wantInside) b = m; else a = m; }
    return b;
  };
  let t = from.getTime();
  let was = inside(t);
  let start: number | null = was ? t : null;
  const limit = t + (count + 1) * 28 * 86400000;
  while (t < limit && out.length < count) {
    const n = t + step;
    const now = inside(n);
    if (!was && now) start = refine(t, n, true);
    if (was && !now && start !== null) { out.push({ start: new Date(start), end: new Date(refine(t, n, false)) }); start = null; }
    was = now;
    t = n;
  }
  return out;
}

export { ZODIAC };

// ———— الهيئة الآن: المواضع، الرجوع، الاحتراق، والاتصالات ————
/** القرب من الشمس: الصميم ≤ 16′ بنص القبيصي («ست عشرة دقيقة فما دونها»، المدخل ص92)؛ محترق ≤ 8.5° وتحت الشعاع ≤ 17° على الشائع (لا يحدّهما القبيصي بالدرج) */
export type SunState = 'cazimi' | 'combust' | 'beams' | 'free';
export const SUN_STATE_LABEL: Record<SunState, string> = { cazimi: 'في الصميم', combust: 'محترق', beams: 'تحت الشعاع', free: 'خارج الشعاع' };
export function sunState(planetLon: number, sunLon: number): SunState {
  const d = Math.abs(((planetLon - sunLon + 540) % 360) - 180);
  if (d <= 16 / 60) return 'cazimi';
  if (d <= 8.5) return 'combust';
  if (d <= 17) return 'beams';
  return 'free';
}

export type AspectId = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';
export const ASPECTS: { id: AspectId; angle: number; ar: string }[] = [
  { id: 'conjunction', angle: 0, ar: 'مقارنة' }, { id: 'sextile', angle: 60, ar: 'تسديس' }, { id: 'square', angle: 90, ar: 'تربيع' },
  { id: 'trine', angle: 120, ar: 'تثليث' }, { id: 'opposition', angle: 180, ar: 'مقابلة' }
];
/** فلك التأثير (الأورب): 8° إن كان أحد الطرفين نيّراً (الشمس/القمر)، وإلا 6° — اختيار مبسّط موثّق في الواجهة */
export const orbFor = (a: Planet, b: Planet) => (a === 'sun' || a === 'moon' || b === 'sun' || b === 'moon' ? 8 : 6);
export interface Aspect { a: Planet; b: Planet; id: AspectId; ar: string; orb: number }
export function aspects(ps: { id: Planet; lon: number }[]): Aspect[] {
  const out: Aspect[] = [];
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const d = Math.abs(((ps[i].lon - ps[j].lon + 540) % 360) - 180);
    for (const asp of ASPECTS) {
      const orb = Math.abs(d - asp.angle);
      if (orb <= orbFor(ps[i].id, ps[j].id)) out.push({ a: ps[i].id, b: ps[j].id, id: asp.id, ar: asp.ar, orb: Math.round(orb * 10) / 10 });
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

export interface SkyPlanet { id: Planet; lon: number; sign: number; retro: boolean; sun: SunState }
export function currentSky(date: Date, place: Pick<Place, 'lat' | 'lon'>) {
  const later = new Date(date.getTime() + 6 * 3600000);
  const raw = SKY_BODIES.map(({ id, body }) => ({ id, lon: eclipticLon(body, date), next: eclipticLon(body, later) }));
  const sunLon = raw.find((p) => p.id === 'sun')!.lon;
  const planets: SkyPlanet[] = raw.map((p) => ({ id: p.id, lon: p.lon, sign: signOf(p.lon), retro: norm(p.next - p.lon) > 180, sun: p.id === 'sun' ? 'free' : sunState(p.lon, sunLon) }));
  const moon = planets.find((p) => p.id === 'moon')!;
  const asc = ascendant(date, place.lat, place.lon);
  return {
    date, planets, asc, ascSign: signOf(asc),
    moonMansion: mansionOf(moon.lon), moonIllum: A.Illumination(A.Body.Moon, date).phase_fraction * 100, moonWaxing: A.MoonPhase(date) < 180,
    aspects: aspects(planets)
  };
}
