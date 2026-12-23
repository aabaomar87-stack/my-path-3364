// لوحة اليوم في «التقويم»: المواقيت والشروق والغروب ومنزلة القمر وأوقات الأذكار والأهداف، وأقرب ساعة لغرض مختار (بنص المصدر، بلا ضمان).
import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { fmtT, useNow } from './AnalysisView';
import { calcOpts, dayMoments, placeOf } from '../lib/mytimes';
import { absTime, dayTimes } from '../lib/solar';
import { MANSIONS, moonMansionNow } from '../lib/sky';
import { CATEGORIES, CATEGORY, hoursAhead, type CategoryId } from '../lib/requests';
import { nextSourceHour } from '../lib/hourKB';
import { PLANETS } from '../lib/jafr';
import { formatGregorian } from '../lib/dates';

const fmtMin = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

export default function DayPanel({ date }: { date: string }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const [cat, setCat] = useState<CategoryId | ''>('');
  const tick = useNow(60000);
  const v = useMemo(() => {
    const t = dayTimes(date, place, calcOpts(s));
    const noon = absTime(date, t.zawal, place.tz);
    const m = moonMansionNow(new Date(noon));
    return { t, mansion: MANSIONS[m.index], moments: dayMoments(date, place, s) };
  }, [date, place.lat, place.lon, place.tz, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = useMemo(() => (cat ? nextSourceHour(cat, hoursAhead(place, s, tick, 24 * 8), tick) : null), [cat, tick, place.lat, place.lon, place.tz, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const goals = data.activeGoals.filter((g) => !g.done);
  const wishes = data.wishes.filter((w) => w.status === 'active');
  const r = s.requests;
  return (
    <Card title={`يوم ${formatGregorian(date)}`} icon={<CalendarClock className="h-5 w-5" />}>
      <div className="grid gap-3 text-[13px] md:grid-cols-2" data-testid="day-panel">
        <div>
          <div className="font-bold">المواقيت ({place.name})</div>
          <ul className="mt-1 grid grid-cols-2 gap-x-3 tabular-nums" data-testid="day-prayers">
            <li>الفجر {fmtMin(v.t.fajr)}</li><li>الشروق {fmtMin(v.t.sunrise)}</li><li>الظهر {fmtMin(v.t.zawal)}</li>
            <li>العصر {fmtMin(v.t.asr)}</li><li>المغرب (الغروب) {fmtMin(v.t.sunset)}</li><li>العشاء {fmtMin(v.t.isha)}</li>
          </ul>
          <div className="mt-1" data-testid="day-mansion">منزلة القمر عند الظهر: <b>{v.mansion}</b> <span className="text-[11px] text-muted">(محسوبة بـ astronomy-engine، تقسيم 28 منزلة متساوية)</span></div>
        </div>
        <div>
          <div className="font-bold">مواعيد الأذكار والأوقات الفاضلة</div>
          <ul className="mt-1 space-y-0.5 text-[12px]" data-testid="day-moments">
            {v.moments.map((m) => <li key={m.id}><span className="tabular-nums">{fmtMin(m.start)}</span> {m.title}{m.id === 'fajr' ? ' — أذكار الصباح' : m.id === 'asr' ? ' — أذكار المساء' : ''}</li>)}
          </ul>
          <div className="mt-1 text-[11px] text-muted">التنبيهات: بداية الساعة الكوكبية {r.hourStartAlert ? 'مفعّلة' : 'معطّلة'} (من الإعدادات)، والإشعار خاص {r.privateNotify ? 'نعم' : 'لا'}.</div>
        </div>
        <div>
          <div className="font-bold">الأوراد والأهداف المحفوظة</div>
          {!goals.length && !wishes.length && !(s.adhkarFav ?? []).length ? <p className="text-[12px] text-muted">لا شيء محفوظ بعد.</p> : (
            <ul className="mt-1 text-[12px]" data-testid="day-saved">
              {wishes.map((w) => <li key={w.id}>• طلب: {w.text}</li>)}
              {goals.map((g) => <li key={g.id}>• هدف: {g.title}</li>)}
              {(s.adhkarFav ?? []).length > 0 && <li>• أذكار مفضلة: {(s.adhkarFav ?? []).length}</li>}
            </ul>
          )}
        </div>
        <div>
          <label className="font-bold" htmlFor="day-goal">أقرب ساعة لهدف</label>
          <select id="day-goal" className="input mt-1" value={cat} onChange={(e) => setCat(e.target.value as CategoryId | '')} data-testid="day-goal">
            <option value="">اختر الهدف…</option>
            {CATEGORIES.filter((c) => c.id !== 'eye').map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          {cat && <p className="mt-1 text-[12px]" data-testid="day-goal-next">{next
            ? <>ساعة {PLANETS[next.planet].name} — {fmtT(next.start, place.tz)}، {new Date(next.start + place.tz * 3600000).toISOString().slice(0, 10)}: نصُّها يذكر «{CATEGORY[cat].title}».</>
            : 'لا ساعة في الأيام الثمانية القادمة ينسب نصُّها إليها هذا الغرض.'}</p>}
          <p className="mt-1 text-[11px] text-muted">الربط من نصوص الساعات (البوني والأدهمي)، دلالة تراثية لا ضمان لنتيجة.</p>
        </div>
      </div>
    </Card>
  );
}
