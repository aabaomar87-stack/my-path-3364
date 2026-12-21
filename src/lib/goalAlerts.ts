// تنبيهات الأهداف النشطة ونهاية الساعة — دوال نقية قابلة للاختبار، يستدعيها App.tsx كل 20 ثانية.
// الخصوصية: إشعار النظام (شاشة القفل) لا يحمل اسم الشخص ولا تفاصيل الغرض ما دام privateNotify مفعّلاً.
import { CATEGORY, upcomingWindows, type CategoryId } from './requests';
import { currentHour, personalPlanets, PLANETS } from './jafr';
import { calcOpts, placeOf } from './mytimes';
import { placeNow } from './solar';
import type { AppData } from './types';
import { ACTIVITIES } from './guidance';
import { hoursAhead } from './requests';
import { readAbs } from './hourKB';

export interface DueAlert { key: string; title: string; body: string; sysTitle: string; sysBody: string }
const GRACE = 10 * 60000;

/** إشعار النظام: النص الكامل فقط بإذن المستخدم */
export function privacyText(priv: boolean, title: string, body: string, generic = 'حان موعد أحد أهدافك'): { sysTitle: string; sysBody: string } {
  return priv ? { sysTitle: 'MY PATH', sysBody: generic } : { sysTitle: title, sysBody: body };
}

export function dueGoalAlerts(data: AppData, now: number, wasFired: (k: string) => boolean): DueAlert[] {
  const s = data.settings;
  const place = placeOf(s);
  const priv = s.requests.privateNotify !== false;
  const out: DueAlert[] = [];
  const goals = data.activeGoals.filter((g) => g.alert && !g.done && CATEGORY[g.category as CategoryId]);
  if (goals.length) {
    const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
    const cats = Array.from(new Set(goals.map((g) => g.category as CategoryId)));
    const ws = upcomingWindows(cats, place, s, now - GRACE, pp.list, 36, false);
    for (const g of goals) {
      const lead = g.alertBefore * 60000;
      const w = ws.find((x) => x.categories.includes(g.category as CategoryId) && now >= x.start - lead && now <= x.start - lead + GRACE);
      if (!w) continue;
      const key = `mpg-${g.id}-${w.start}`;
      if (wasFired(key)) continue;
      const person = g.personId ? data.people.find((p) => p.id === g.personId)?.name : '';
      const title = `${g.title}: ساعة ${PLANETS[w.planet].name} بعد ${g.alertBefore} د`;
      const body = `${CATEGORY[g.category as CategoryId].title}${person ? ` · ${person}` : ''}`;
      out.push({ key, title, body, ...privacyText(priv, title, body, `يقترب توقيت أحد أهدافك بعد ${g.alertBefore} دقيقة`) });
    }
  }
  if (s.requests.hourStartAlert) {
    // بديل البطاقة على أندرويد: إشعار عند بداية كل ساعة كوكبية بكوكبها وما يناسبها (لا أسماء ولا أغراض)
    const pn = placeNow(place, new Date(now));
    const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const elapsed = cur.hour.end - cur.hour.start - cur.minutesLeft;
    if (elapsed >= 0 && elapsed <= GRACE / 60000) {
      const key = `mps-${pn.iso}-${cur.hour.index}-${Math.round(cur.hour.start)}`;
      if (!wasFired(key)) {
        const acts = ACTIVITIES.filter((a) => a.planets[0] === cur.hour.planet).slice(0, 2).map((a) => a.title);
        const title = `بدأت ساعة ${PLANETS[cur.hour.planet].name} · باقٍ ${Math.round(cur.minutesLeft)} د`;
        const body = [acts.length ? `يناسبها: ${acts.join('، ')}` : '', cur.next ? `ثم ساعة ${PLANETS[cur.next.planet].name}` : ''].filter(Boolean).join(' · ');
        out.push({ key, title, body, sysTitle: title, sysBody: body });
      }
    }
  }
  const bcats = (s.requests.benefitCats ?? []).filter((c) => CATEGORY[c as CategoryId]) as CategoryId[];
  if (bcats.length) {
    // ساعات الغرض بنص المصدر: قبلها بدقائق، وعند بدايتها
    const lead = (s.requests.benefitBefore ?? 10) * 60000;
    for (const h of hoursAhead(place, s, now - GRACE, 2)) {
      const cats = readAbs(h).specific.filter((c) => bcats.includes(c));
      if (!cats.length) continue;
      const title = cats.map((c) => CATEGORY[c].title).join('، ');
      const marks: [string, number, string][] = [];
      if (lead > 0) marks.push(['pre', h.start - lead, `بعد ${Math.round(lead / 60000)} د: ساعة ${PLANETS[h.planet].name} — ${title}`]);
      if (s.requests.benefitDuring !== false) marks.push(['in', h.start, `بدأت ساعة ${PLANETS[h.planet].name} — ${title}`]);
      for (const [kind, at, t] of marks) {
        if (now < at || now > at + GRACE) continue;
        const key = `mpb-${kind}-${h.start}`;
        if (wasFired(key)) continue;
        const body = 'بنص المصدر في دليل الساعات · دلالة تراثية لا ضمان';
        out.push({ key, title: t, body, ...privacyText(priv, t, body, 'تنبيه من دليل الساعات') });
      }
    }
  }
  if (s.requests.hourEndAlert) {
    const pn = placeNow(place, new Date(now));
    const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const left = cur.minutesLeft;
    const before = s.requests.hourEndBefore || 5;
    if (left <= before && left > before - GRACE / 60000) {
      const key = `mph-${pn.iso}-${cur.hour.index}-${Math.round(cur.hour.start)}`;
      if (!wasFired(key)) {
        const title = `تنتهي ساعة ${PLANETS[cur.hour.planet].name} بعد ${Math.max(1, Math.round(left))} د`;
        const body = cur.next ? `ثم ساعة ${PLANETS[cur.next.planet].name}` : '';
        out.push({ key, title, body, sysTitle: title, sysBody: body });
      }
    }
  }
  return out;
}
