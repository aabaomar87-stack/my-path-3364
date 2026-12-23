// رأس «اليوم»: التاريخان، والصلاة القادمة بعدّها، والساعة الكوكبية الآن في سطر واحد.
import { useStore } from '../store/AppStore';
import { useNow, fmtLeft } from './AnalysisView';
import { calcOpts, placeOf } from '../lib/mytimes';
import { dayTimes, placeNow } from '../lib/solar';
import { currentHour, PLANETS } from '../lib/jafr';
import { formatGregorian, formatHijri } from '../lib/dates';
import type { RouteId } from './Layout';

export default function TodayHeader({ go }: { go: (r: RouteId) => void }) {
  const { data, today } = useStore();
  const s = data.settings;
  const tick = useNow(1000);
  const place = placeOf(s);
  const pn = placeNow(place, new Date(tick));
  const t = dayTimes(pn.iso, place, calcOpts(s));
  const list = [['الفجر', t.fajr], ['الظهر', t.zawal], ['العصر', t.asr], ['المغرب', t.sunset], ['العشاء', t.isha]] as const;
  const nx = list.find(([, m]) => m > pn.minutes);
  const tn = dayTimes(new Date(Date.parse(`${pn.iso}T12:00:00Z`) + 86400000).toISOString().slice(0, 10), place, calcOpts(s));
  const [pName, pMin] = nx ?? ['الفجر', tn.fajr + 1440];
  const left = Math.max(0, Math.round((pMin - pn.minutes) * 60));
  const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
  return (
    <section className="card space-y-2" data-testid="today-header">
      <div>
        <div className="font-display text-xl font-bold">{formatGregorian(today, { weekday: true })}</div>
        <div className="text-[13px] text-muted">{formatHijri(today)}</div>
      </div>
      <div className="flex items-center justify-between rounded-2xl border border-gold/30 bg-gold/5 p-3">
        <div><div className="text-[12px] text-muted">الصلاة القادمة</div><div className="text-lg font-bold text-gold" data-testid="today-next-prayer">{pName}</div></div>
        <div className="font-display text-2xl tabular-nums" dir="ltr" data-testid="today-left">{fmtLeft(left)}</div>
      </div>
      <button className="w-full text-right text-[13px]" onClick={() => go('hours')} data-testid="today-hour">
        الساعة الآن: <b>{PLANETS[ch.hour.planet].name}</b> <span className="text-muted">(الساعة {((ch.hour.index - 1) % 12) + 1} من {ch.hour.isDay ? 'النهار' : 'الليل'})</span> <span className="text-gold">← الساعات</span>
      </button>
    </section>
  );
}
