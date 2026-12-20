// حساب مواقيت الشمس والصلاة محلياً (دون إنترنت) — خوارزمية فلكية تقريبية (دقة ±1–2 دقيقة)
// مبنية على معادلات موقع الشمس المعتمدة في PrayTimes / NOAA.

export interface Place {
  id: string;
  name: string;
  lat: number;
  lon: number;
  tz: number; // فرق التوقيت عن UTC بالساعات
}

export const PLACES: Place[] = [
  { id: 'salalah', name: 'صلالة', lat: 17.0151, lon: 54.0924, tz: 4 },
  { id: 'muscat', name: 'مسقط', lat: 23.588, lon: 58.3829, tz: 4 },
  { id: 'sohar', name: 'صحار', lat: 24.3474, lon: 56.7299, tz: 4 },
  { id: 'nizwa', name: 'نزوى', lat: 22.9333, lon: 57.5333, tz: 4 },
  { id: 'sur', name: 'صور', lat: 22.5667, lon: 59.5289, tz: 4 },
  { id: 'duqm', name: 'الدقم', lat: 19.6619, lon: 57.7049, tz: 4 },
  { id: 'ibri', name: 'عبري', lat: 23.2257, lon: 56.517, tz: 4 },
  { id: 'khasab', name: 'خصب', lat: 26.1799, lon: 56.2477, tz: 4 }
];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const sin = (d: number) => Math.sin(rad(d));
const cos = (d: number) => Math.cos(rad(d));
const tan = (d: number) => Math.tan(rad(d));
const arcsin = (x: number) => deg(Math.asin(x));
const arccos = (x: number) => deg(Math.acos(Math.max(-1, Math.min(1, x))));
const arctan2 = (y: number, x: number) => deg(Math.atan2(y, x));
const arccot = (x: number) => deg(Math.atan(1 / x));
const fix = (a: number, b: number) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

function julian(y: number, m: number, d: number) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd: number) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = arctan2(cos(e) * sin(L), cos(L)) / 15;
  const eqt = q / 15 - fix(RA, 24);
  const decl = arcsin(sin(e) * sin(L));
  return { decl, eqt };
}

export interface DayTimes {
  fajr: number; // دقائق منذ منتصف الليل (بالتوقيت المحلي)
  sunrise: number;
  zawal: number; // منتصف النهار الشمسي (الزوال)
  asr: number;
  sunset: number; // = المغرب
  isha: number;
}

export interface CalcOptions { fajrAngle?: number; ishaAngle?: number; asrFactor?: number }

/** مواقيت يوم كامل بالدقائق من منتصف الليل المحلي */
export function dayTimes(iso: string, p: Pick<Place, 'lat' | 'lon' | 'tz'>, o: CalcOptions = {}): DayTimes {
  const [y, m, d] = iso.split('-').map(Number);
  const jDate = julian(y, m, d) - p.lon / (15 * 24);
  const fajrA = o.fajrAngle ?? 18, ishaA = o.ishaAngle ?? 18, asrF = o.asrFactor ?? 1;

  const midDay = (t: number) => fix(12 - sunPosition(jDate + t).eqt, 24);
  const angleTime = (angle: number, t: number, ccw: boolean) => {
    const decl = sunPosition(jDate + t).decl;
    const noon = midDay(t);
    const T = (1 / 15) * arccos((-sin(angle) - sin(decl) * sin(p.lat)) / (cos(decl) * cos(p.lat)));
    return noon + (ccw ? -T : T);
  };
  const asrTime = (t: number) => {
    const decl = sunPosition(jDate + t).decl;
    return angleTime(-arccot(asrF + tan(Math.abs(p.lat - decl))), t, false);
  };

  let t = { fajr: 5, sunrise: 6, zawal: 12, asr: 13, sunset: 18, isha: 18 };
  for (let i = 0; i < 2; i++) {
    t = {
      fajr: angleTime(fajrA, t.fajr / 24, true),
      sunrise: angleTime(0.833, t.sunrise / 24, true),
      zawal: midDay(t.zawal / 24),
      asr: asrTime(t.asr / 24),
      sunset: angleTime(0.833, t.sunset / 24, false),
      isha: angleTime(ishaA, t.isha / 24, false)
    };
  }
  const adj = p.tz - p.lon / 15;
  const toMin = (h: number) => Math.round((h + adj) * 60);
  return { fajr: toMin(t.fajr), sunrise: toMin(t.sunrise), zawal: toMin(t.zawal), asr: toMin(t.asr), sunset: toMin(t.sunset), isha: toMin(t.isha) };
}

/** "HH:MM" من دقائق (تقبل قيماً أكبر من 1440 لليلة التالية) */
export function hm(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** التاريخ والدقائق الحالية بتوقيت المكان */
export function placeNow(p: Pick<Place, 'tz'>, now: Date = new Date()) {
  const shifted = new Date(now.getTime() + p.tz * 3600000);
  const iso = shifted.toISOString().slice(0, 10);
  const minutes = shifted.getUTCHours() * 60 + shifted.getUTCMinutes() + shifted.getUTCSeconds() / 60;
  return { iso, minutes };
}

/** طابع زمني مطلق لدقيقة محلية في تاريخ معين */
export function absTime(iso: string, minutes: number, tz: number): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) + minutes * 60000 - tz * 3600000;
}
