// أوقاتي: الأوقات الثابتة في السنة + الساعات الكوكبية الشخصية + التذكيرات
import { addDays, weekday } from './dates';
import { absTime, dayTimes, PLACES, type Place } from './solar';
import { DAY_RULER, PLANETS, personalPlanets, planetaryDay } from './jafr';
import type { Settings } from './types';
import { birthChart, mansionVisits, MANSIONS } from './sky';
import { CATEGORY, planForDate, type CategoryId } from './requests';

/** مكان الميلاد */
export function birthPlaceOf(s: Settings): Place {
  return PLACES.find((p) => p.id === s.myTimes.birthPlaceId) ?? PLACES[0];
}

/** منزلة القمر عند الميلاد (تحتاج التاريخ والساعة) */
export function birthMansion(s: Settings): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.birthDate) || !/^\d{2}:\d{2}$/.test(s.myTimes.birthTime)) return null;
  return birthChart(s.birthDate, s.myTimes.birthTime, birthPlaceOf(s)).moonMansion;
}

const visitCache = new Map<string, { start: Date; end: Date }[]>();
/** زيارات القمر لمنزلة الميلاد التي تبدأ في يوم معيّن (بالتوقيت المحلي) */
function mansionStartsOn(date: string, index: number, tz: number) {
  const key = `${date}|${index}|${tz}`;
  const hit = visitCache.get(key);
  if (hit) return hit;
  const from = new Date(absTime(date, 0, tz));
  const to = from.getTime() + 86400000;
  const res = mansionVisits(index, new Date(from.getTime() - 86400000), 2).filter((v) => v.start.getTime() >= from.getTime() && v.start.getTime() < to);
  if (visitCache.size > 20) visitCache.clear();
  visitCache.set(key, res);
  return res;
}

export function placeOf(s: Settings): Place {
  const mt = s.myTimes;
  if (mt.placeId === 'custom') return { id: 'custom', ...mt.custom };
  return PLACES.find((p) => p.id === mt.placeId) ?? PLACES[0];
}

export const calcOpts = (s: Settings) => ({ fajrAngle: s.myTimes.fajrAngle, ishaAngle: s.myTimes.ishaAngle });

export type MomentId = 'fajr' | 'sunrise' | 'duha' | 'zawal' | 'asr' | 'fridayLastHour' | 'maghrib' | 'isha' | 'lastThird';

export interface Moment {
  id: MomentId;
  title: string;
  start: number; // دقائق محلية من منتصف ليل التاريخ (قد تتجاوز 1440)
  end?: number;
  proof: string; // الدليل أو السبب
  suggestion: string;
  sunnah: boolean; // ثابت بالنص
}

export function dayMoments(date: string, place: Place, s: Settings): Moment[] {
  const o = calcOpts(s);
  const t = dayTimes(date, place, o);
  const tn = dayTimes(addDays(date, 1), place, o);
  const nightLen = tn.fajr + 1440 - t.sunset;
  const dayHour = (t.sunset - t.sunrise) / 12;
  const list: Moment[] = [
    { id: 'fajr', title: 'الفجر', start: t.fajr, end: t.sunrise, sunnah: true, proof: '«ركعتا الفجر خير من الدنيا وما فيها» (مسلم)', suggestion: 'أذكار الصباح ثم 6 دقائق تأمل وتخطيط لليوم' },
    { id: 'sunrise', title: 'الشروق', start: t.sunrise, end: t.sunrise + 15, sunnah: true, proof: 'وقت نهي عن الصلاة حتى ترتفع الشمس قيد رمح (مسلم)', suggestion: 'بداية اليوم الكوكبي — راجع أهم 3 أعمال' },
    { id: 'duha', title: 'الضحى', start: t.sunrise + 15, end: t.zawal - 10, sunnah: true, proof: '«صلاة الأوّابين حين ترمض الفصال» (مسلم)', suggestion: 'أفضل وقت للتركيز: جلسة الـ33 دقيقة أو أصعب مهمة' },
    { id: 'zawal', title: 'الزوال', start: t.zawal, sunnah: true, proof: '«إنها ساعة تُفتح فيها أبواب السماء، وأحب أن يصعد لي فيها عمل صالح» (الترمذي)', suggestion: 'دعاء قصير ومراجعة منتصف اليوم' },
    { id: 'asr', title: 'العصر', start: t.asr, sunnah: true, proof: '«من صلى البردين دخل الجنة» (متفق عليه)', suggestion: 'مراجعة الأهداف الأربعة' },
    { id: 'maghrib', title: 'المغرب', start: t.sunset, sunnah: true, proof: 'أذكار المساء — ودعوة الصائم عند فطره', suggestion: 'وقت الأسرة' },
    { id: 'isha', title: 'العشاء', start: t.isha, sunnah: true, proof: '«من صلى العشاء في جماعة فكأنما قام نصف الليل» (مسلم)', suggestion: 'المراجعة اليومية للإنجازات (21:33)' },
    { id: 'lastThird', title: 'الثلث الأخير من الليل', start: t.sunset + (nightLen * 2) / 3, end: tn.fajr + 1440, sunnah: true, proof: '«ينزل ربنا… حين يبقى ثلث الليل الآخر فيقول: من يدعوني فأستجيب له» (البخاري ومسلم)', suggestion: 'أعظم أوقات الدعاء والاستغفار' }
  ];
  if (weekday(date) === 5) {
    list.splice(5, 0, { id: 'fridayLastHour', title: 'آخر ساعة من يوم الجمعة', start: t.sunset - dayHour, end: t.sunset, sunnah: true, proof: '«فالتمسوها آخر ساعة بعد العصر» (أبو داود والنسائي)', suggestion: 'دعاء ورجاء الساعة المستجابة' });
  }
  return list.sort((a, b) => a.start - b.start);
}

export interface TimeEvent { key: string; at: number; title: string; body: string }

/** الأحداث القابلة للتنبيه لليوم المحدد (بطوابع زمنية مطلقة) */
export function notifyEvents(date: string, s: Settings): TimeEvent[] {
  const place = placeOf(s);
  const n = s.myTimes.notify;
  const out: TimeEvent[] = [];
  for (const m of dayMoments(date, place, s)) {
    const on = (m.id === 'fajr' && n.fajr) || (m.id === 'zawal' && n.zawal) || (m.id === 'lastThird' && n.lastThird) || (m.id === 'fridayLastHour' && n.fridayLastHour);
    if (on) out.push({ key: `mt-${date}-${m.id}`, at: absTime(date, m.start, place.tz), title: `أوقاتي · ${m.title}`, body: m.suggestion });
    // تنبيه دخول وقت أذكار الصباح (من الفجر) والمساء (من العصر)، بلا أسماء ولا أغراض
    if (m.id === 'fajr' && n.adhkarMorning) out.push({ key: `mt-${date}-adhkarM`, at: absTime(date, m.start, place.tz), title: 'أذكاري · دخل وقت أذكار الصباح', body: 'من الفجر إلى الضحى — افتح «أذكاري»' });
    if (m.id === 'asr' && n.adhkarEvening) out.push({ key: `mt-${date}-adhkarE`, at: absTime(date, m.start, place.tz), title: 'أذكاري · دخل وقت أذكار المساء', body: 'من العصر إلى الليل — افتح «أذكاري»' });
  }
  if (n.personalHours) {
    const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad).list;
    const ruler = DAY_RULER[weekday(date)];
    if (pp.includes(ruler)) {
      const pd = planetaryDay(date, place, calcOpts(s));
      out.push({ key: `mt-${date}-planet`, at: absTime(date, pd.sunrise, place.tz), title: `أوقاتي · يوم ${PLANETS[ruler].name}`, body: `تبدأ الآن ساعة ${PLANETS[ruler].name} الأولى — ${PLANETS[ruler].practical}` });
    }
  }
  if (n.mansion) {
    const idx = birthMansion(s);
    if (idx !== null) {
      for (const v of mansionStartsOn(date, idx, place.tz)) {
        out.push({ key: `mt-${date}-mansion`, at: v.start.getTime(), title: `أوقاتي · القمر في ${MANSIONS[idx]}`, body: 'عاد القمر إلى منزلة ميلادك (تقريباً يوماً كاملاً) — وقت مناسب لمراجعة شهرية لأهدافك.' });
      }
    }
  }
  const rq = s.requests;
  if (rq?.remind && rq.goals.length) {
    for (const w of planForDate(date, rq.goals as CategoryId[], place, s)) {
      out.push({ key: `mt-${date}-req-${w.planet}`, at: w.at - rq.before * 60000, title: `طلباتي · ساعة ${PLANETS[w.planet].name} بعد ${rq.before} د`, body: w.categories.map((c) => CATEGORY[c].title).join('، ') });
    }
  }
  return out;
}

/** التنبيهات المستحقة الآن (نافذة 10 دقائق بعد الموعد) */
export function dueTimeEvents(s: Settings, now: number, wasFired: (k: string) => boolean): TimeEvent[] {
  if (!s.notificationsEnabled) return [];
  const place = placeOf(s);
  const today = new Date(now + place.tz * 3600000).toISOString().slice(0, 10);
  return [...notifyEvents(addDays(today, -1), s), ...notifyEvents(today, s)].filter((e) => now >= e.at && now <= e.at + 10 * 60000 && !wasFired(e.key));
}
