// التقويم الهجري العُماني: بداية كل شهر تُقدَّر بإمكان رؤية الهلال من مسقط مساء يوم التحري
// (معيار عودة 2004)، ثم تُصحَّح يدوياً بإعلان وزارة الأوقاف والشؤون الدينية متى خالفها.
// الأسماء والأرقام (الشهر والسنة) تُؤخذ من أم القرى لمنتصف الشهر نفسه، لأن الفرق بين التقويمين يوم أو يومان.
import * as A from 'astronomy-engine';

export type HijriSystem = 'oman' | 'umalqura';
export type OdehZone = 'A' | 'B' | 'C' | 'D';
export interface HijriSettings {
  system: HijriSystem;
  /** أدنى منطقة رؤية تُعتمد: A بالعين المجردة، B بالمنظار وقد تُرى بالعين، C بالمنظار فقط */
  criterion: 'A' | 'B' | 'C';
  /** تصحيح يدوي لبداية شهر بعينه (مفتاح: سنة-شهر هجري) بالأيام، مطابقةً للإعلان الرسمي */
  adjust: Record<string, number>;
}
export const DEFAULT_HIJRI: HijriSettings = { system: 'oman', criterion: 'B', adjust: {} };

export const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
export const ZONE_LABEL: Record<OdehZone, string> = {
  A: 'يُرى بالعين المجردة', B: 'يُرى بالمنظار وقد يُرى بالعين', C: 'بالمنظار فقط', D: 'لا يُرى'
};
export const CRITERION_LABEL: Record<HijriSettings['criterion'], string> = {
  A: 'العين المجردة فقط (أشد)', B: 'العين أو المنظار (افتراضي)', C: 'المنظار والتلسكوب (أيسر)'
};

const MUSCAT = new A.Observer(23.588, 58.3829, 0);
const TZ = 4;
const DAY = 86400000;
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const utcOf = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const localIso = (ms: number) => isoOf(ms + TZ * 3600000);
const addIso = (iso: string, n: number) => isoOf(utcOf(iso) + n * DAY);
const rad = Math.PI / 180;

export interface CrescentCheck {
  evening: string; // التاريخ المحلي لمساء التحري
  conjunction: number; // ms
  sunset: number;
  moonset: number | null;
  ageH: number; // عمر القمر عند الغروب بالساعات
  lagMin: number; // المكث بالدقائق
  arcl: number; // الاستطالة الطوبوسنترية
  arcv: number; // قوس الرؤية
  width: number; // سُمك الهلال بالدقيقة القوسية
  alt: number; // ارتفاع القمر عند الغروب
  V: number | null;
  zone: OdehZone;
}

function sunsetOn(iso: string): number {
  const t = A.SearchRiseSet(A.Body.Sun, MUSCAT, -1, new Date(utcOf(iso) - TZ * 3600000 + 6 * 3600000), 1);
  return t ? t.date.getTime() : utcOf(iso) + 14.5 * 3600000;
}
function topo(body: A.Body, ms: number) {
  const eq = A.Equator(body, new Date(ms), MUSCAT, true, true);
  const hor = A.Horizon(new Date(ms), MUSCAT, eq.ra, eq.dec); // بلا انكسار (airless) كما يشترط المعيار
  return { ra: eq.ra * 15 * rad, dec: eq.dec * rad, dist: eq.dist, alt: hor.altitude };
}

/** فحص إمكان رؤية الهلال مساء تاريخ محلي، بمعيار عودة: V = ARCV − (−0.1018W³ + 0.7319W² − 6.3226W + 7.1651) */
export function checkCrescent(evening: string, conjunction: number): CrescentCheck {
  const sunset = sunsetOn(evening);
  const ms = A.SearchRiseSet(A.Body.Moon, MUSCAT, -1, new Date(sunset - 3 * 3600000), 1);
  const moonset = ms ? ms.date.getTime() : null;
  const lagMin = moonset ? (moonset - sunset) / 60000 : -1;
  const ageH = (sunset - conjunction) / 3600000;
  const best = sunset + (lagMin > 0 ? (4 / 9) * lagMin * 60000 : 0);
  const s = topo(A.Body.Sun, best);
  const m = topo(A.Body.Moon, best);
  const arcl = Math.acos(Math.min(1, Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra))) / rad;
  const arcv = m.alt - s.alt;
  const sdArcmin = (Math.asin(1737.4 / (m.dist * 149597870.7)) / rad) * 60;
  const width = sdArcmin * (1 - Math.cos(arcl * rad));
  const altAtSunset = topo(A.Body.Moon, sunset).alt;
  let V: number | null = null;
  let zone: OdehZone = 'D';
  if (ageH > 0 && lagMin > 0) {
    V = arcv - (-0.1018 * width ** 3 + 0.7319 * width ** 2 - 6.3226 * width + 7.1651);
    zone = V >= 5.65 ? 'A' : V >= 2 ? 'B' : V >= -0.96 ? 'C' : 'D';
  }
  return { evening, conjunction, sunset, moonset, ageH, lagMin, arcl, arcv, width, alt: altAtSunset, V, zone };
}

const ZONE_RANK: Record<OdehZone, number> = { A: 3, B: 2, C: 1, D: 0 };
const accepted = (z: OdehZone, c: HijriSettings['criterion']) => ZONE_RANK[z] >= ZONE_RANK[c];

/** رقم الشهر والسنة بحسب أم القرى لتاريخ ما */
export function umalquraParts(iso: string): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(utcOf(iso)));
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: g('year'), m: g('month'), d: g('day') };
}

export interface MonthStart { start: string; computed: string; y: number; m: number; key: string; check: CrescentCheck; second: CrescentCheck | null; offset: number }

const cache = new Map<string, MonthStart[]>();

/** بدايات الأشهر الهجرية (عُمان) بين تاريخين */
export function omanMonthStarts(fromIso: string, toIso: string, cfg: HijriSettings = DEFAULT_HIJRI): MonthStart[] {
  const ck = `${cfg.criterion}|${JSON.stringify(cfg.adjust)}|${fromIso.slice(0, 7)}|${toIso.slice(0, 7)}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const out: MonthStart[] = [];
  let t = A.SearchMoonPhase(0, new Date(utcOf(fromIso) - 40 * DAY), 40);
  while (t && localIso(t.date.getTime()) <= addIso(toIso, 2)) {
    const conj = t.date.getTime();
    const cIso = localIso(conj);
    const evening = conj < sunsetOn(cIso) ? cIso : addIso(cIso, 1);
    const check = checkCrescent(evening, conj);
    let computed: string;
    let second: CrescentCheck | null = null;
    if (accepted(check.zone, cfg.criterion)) computed = addIso(evening, 1);
    else { second = checkCrescent(addIso(evening, 1), conj); computed = addIso(evening, 2); }
    const { y, m } = umalquraParts(addIso(computed, 14));
    const key = `${y}-${m}`;
    const offset = cfg.adjust[key] ?? 0;
    out.push({ start: addIso(computed, offset), computed, y, m, key, check, second, offset });
    t = A.SearchMoonPhase(0, new Date(conj + 20 * DAY), 20);
  }
  if (cache.size > 60) cache.clear();
  cache.set(ck, out);
  return out;
}

export interface HijriDate { y: number; m: number; d: number; monthName: string; system: HijriSystem }

export function toHijri(iso: string, cfg: HijriSettings = DEFAULT_HIJRI): HijriDate {
  if (cfg.system === 'umalqura') { const p = umalquraParts(iso); return { ...p, monthName: HIJRI_MONTHS[p.m - 1], system: 'umalqura' }; }
  const starts = omanMonthStarts(addIso(iso, -40), addIso(iso, 5), cfg);
  const cur = [...starts].reverse().find((s) => s.start <= iso);
  if (!cur) { const p = umalquraParts(iso); return { ...p, monthName: HIJRI_MONTHS[p.m - 1], system: 'umalqura' }; }
  const d = Math.round((utcOf(iso) - utcOf(cur.start)) / DAY) + 1;
  return { y: cur.y, m: cur.m, d, monthName: HIJRI_MONTHS[cur.m - 1], system: 'oman' };
}

// إعداد عام يُضبط من الإعدادات المحفوظة (تستعمله دوال التنسيق في dates.ts)
let CURRENT: HijriSettings = DEFAULT_HIJRI;
export const setHijriConfig = (c: HijriSettings | undefined) => { CURRENT = c ?? DEFAULT_HIJRI; };
export const hijriConfig = () => CURRENT;
