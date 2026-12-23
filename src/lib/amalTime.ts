/**
 * محرك توقيت الأعمال: يبحث عن أقرب وقت تتحقق فيه **شروط النص وحدها** (ساعة كوكب من يوم معين، شرف كوكب، القمر زائد النور،
 * الطالع في برج معين، كوكب في برج، كوكب راجع، ليلة هجرية). ما لا يُحسب (الإسعاد، الطالع السعيد…) يُعرض شرطاً يدوياً.
 * «الشرف» هنا: الكوكب في برج شرفه (الحمل للشمس، الثور للقمر، العذراء لعطارد، الحوت للزهرة، الجدي للمريخ، السرطان للمشتري،
 * الميزان لزحل — `EXALTATION` في sky.ts)، ودرجة الشرف عند أبي معشر تُذكر للعلم (`EXALT_DEGREE`)؛ والنصوص لم تحدد أيهما.
 */
import * as A from 'astronomy-engine';
import { planetaryDay, DAY_RULER, ZODIAC, PLANETS, type Planet } from './jafr';
import { ascendant, eclipticLon, signOf, EXALTATION, SKY_BODIES } from './sky';
import { absTime, type Place } from './solar';
import { addDays } from './dates';
import { toHijri, HIJRI_MONTHS } from './hijri';

export interface TimeCond {
  /** ساعة من يوم معين (wd: 0 الأحد؛ index 1–24) */
  hour?: { wd: number; index: number };
  /** أي ساعة لهذا الكوكب */
  hourPlanet?: Planet;
  sharaf?: Planet;
  waxing?: boolean;
  /** الطالع في أحد هذه البروج (0 الحمل) */
  asc?: number[];
  inSign?: { planet: Planet; signs: number[] }[];
  retro?: Planet;
  /** ليلة هجرية: ليلة اليوم d من الشهر m (من غروب اليوم السابق إلى الفجر) */
  hijriNight?: { m: number; d: number | 'last' };
}

export const SIGN_NAMES = ZODIAC;
const bodyOf = (p: Planet) => SKY_BODIES.find((b) => b.id === p)!.body;
export const inSharaf = (p: Planet, t: Date) => signOf(eclipticLon(bodyOf(p), t)) === EXALTATION[p];
export const isWaxing = (t: Date) => A.MoonPhase(t) < 180;
export const isRetro = (p: Planet, t: Date) => {
  if (p === 'sun' || p === 'moon') return false;
  const a = eclipticLon(bodyOf(p), t), b = eclipticLon(bodyOf(p), new Date(t.getTime() + 86400000));
  return ((b - a + 540) % 360) - 180 < 0;
};

export function condLabel(c: TimeCond): string[] {
  const out: string[] = [];
  if (c.hour) out.push(`الساعة ${c.hour.index > 12 ? `${c.hour.index - 12} من الليل` : c.hour.index} من يوم ${['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][c.hour.wd]}`);
  if (c.hourPlanet) out.push(`ساعة ${PLANETS[c.hourPlanet].name}`);
  if (c.sharaf) out.push(`${PLANETS[c.sharaf].name} في برج شرفه (${ZODIAC[EXALTATION[c.sharaf]]})`);
  if (c.waxing) out.push('القمر زائد النور (بين الاجتماع والامتلاء)');
  if (c.asc) out.push(`الطالع ${c.asc.map((s) => ZODIAC[s]).join(' أو ')}`);
  for (const s of c.inSign ?? []) out.push(`${PLANETS[s.planet].name} في ${s.signs.map((x) => ZODIAC[x]).join(' أو ')}`);
  if (c.retro) out.push(`${PLANETS[c.retro].name} راجع`);
  if (c.hijriNight) out.push(`ليلة ${c.hijriNight.d === 'last' ? 'آخر يوم' : c.hijriNight.d} من ${c.hijriNight.m ? HIJRI_MONTHS[c.hijriNight.m - 1] : 'كل شهر'}`);
  return out;
}

export interface Found { start: number; end: number; note?: string }

const okAt = (c: TimeCond, t: Date, place: Pick<Place, 'lat' | 'lon'>) =>
  (!c.sharaf || inSharaf(c.sharaf, t)) && (!c.waxing || isWaxing(t)) && (!c.retro || isRetro(c.retro, t)) &&
  (!c.inSign || c.inSign.every((s) => s.signs.includes(signOf(eclipticLon(bodyOf(s.planet), t))))) &&
  (!c.asc || c.asc.includes(signOf(ascendant(t, place.lat, place.lon))));

/** أقرب وقت يحقق الشروط المحسوبة خلال `days` يوماً (الافتراضي 5 سنوات للكواكب البطيئة) */
export function findTime(c: TimeCond, place: Place, from: number, days?: number): Found | null {
  // المشتري يعود إلى برج شرفه كل 12 سنة تقريباً، وزحل كل 29 سنة
  days ??= c.sharaf === 'saturn' ? 11000 : c.sharaf === 'jupiter' ? 4600 : 1900;
  const startIso = new Date(from + place.tz * 3600000).toISOString().slice(0, 10);
  const slow = c.sharaf && ['saturn', 'jupiter', 'mars'].includes(c.sharaf);
  for (let k = -1; k <= days; k++) {
    const d = addDays(startIso, k);
    const noon = new Date(absTime(d, 720, place.tz));
    // تصفية سريعة باليوم (وبالأسبوع للكوكب البطيء البعيد عن شرفه)
    if (slow && k % 7 === 0 && !inSharaf(c.sharaf!, noon) && !inSharaf(c.sharaf!, new Date(noon.getTime() + 8 * 86400000))) { k += 6; continue; }
    if (slow && !inSharaf(c.sharaf!, noon) && !inSharaf(c.sharaf!, new Date(noon.getTime() + 86400000))) continue;
    if (c.hijriNight) {
      // ليلة اليوم d: تبدأ بغروب اليوم الذي يسبقه
      const next = addDays(d, 1);
      const h = toHijri(next);
      const lastDay = toHijri(addDays(next, 1)).d === 1;
      const want = c.hijriNight.d === 'last' ? lastDay : h.d === c.hijriNight.d;
      if (!want || (c.hijriNight.m && h.m !== c.hijriNight.m)) continue;
      const pd = planetaryDay(d, place);
      const s = absTime(d, pd.sunset, place.tz), e = absTime(d, pd.nextSunrise, place.tz);
      if (e > from && okAt(c, new Date(Math.max(s, from)), place)) return { start: s, end: e };
      continue;
    }
    const pd = planetaryDay(d, place);
    const wd = DAY_RULER.indexOf(pd.ruler);
    if (c.hour && c.hour.wd !== wd) continue;
    for (const h of pd.hours) {
      if (c.hour && h.index !== c.hour.index) continue;
      if (c.hourPlanet && h.planet !== c.hourPlanet) continue;
      const s = absTime(d, h.start, place.tz), e = absTime(d, h.end, place.tz);
      if (e <= from) continue;
      if (!c.hour && !c.hourPlanet && !c.asc) {
        // بلا ساعة: يكفي أن يتحقق الشرط في اليوم؛ يُعرض من بداية تحققه
        const t = new Date(Math.max(s, from));
        if (okAt(c, t, place)) return { start: Math.max(s, from), end: e };
        continue;
      }
      // داخل الساعة: نفحص كل 10 دقائق (الطالع يتغير)
      for (let t = Math.max(s, from); t < e; t += 600000) {
        if (okAt(c, new Date(t), place)) {
          let u = t; while (u + 600000 < e && okAt(c, new Date(u + 600000), place)) u += 600000;
          return { start: t, end: Math.min(e, u + 600000) };
        }
      }
    }
  }
  return null;
}

/** الشروط المحسوبة متحققة الآن؟ (مع ساعة اليوم إن وُجدت) */
export function nowCheck(c: TimeCond, place: Place, now: number): { label: string; ok: boolean }[] {
  const t = new Date(now);
  const out: { label: string; ok: boolean }[] = [];
  if (c.sharaf) out.push({ label: condLabel({ sharaf: c.sharaf })[0], ok: inSharaf(c.sharaf, t) });
  if (c.waxing) out.push({ label: condLabel({ waxing: true })[0], ok: isWaxing(t) });
  if (c.asc) out.push({ label: condLabel({ asc: c.asc })[0], ok: c.asc.includes(signOf(ascendant(t, place.lat, place.lon))) });
  for (const s of c.inSign ?? []) out.push({ label: condLabel({ inSign: [s] })[0], ok: s.signs.includes(signOf(eclipticLon(bodyOf(s.planet), t))) });
  if (c.retro) out.push({ label: condLabel({ retro: c.retro })[0], ok: isRetro(c.retro, t) });
  return out;
}
