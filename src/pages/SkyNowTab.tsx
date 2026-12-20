// الهيئة الفلكية الآن + لوحة الساعات (الحالية، التالية، أقرب ساعة للغرض، 24 ساعة، 7 أيام).
import { useEffect, useMemo, useState } from 'react';
import { Bell, Clock3, Orbit } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, Toggle } from '../components/ui';
import { currentSky, degInSign, fmtDeg, MANSIONS, SUN_STATE_LABEL } from '../lib/sky';
import { PLANETS, ZODIAC, type Planet } from '../lib/jafr';
import { placeOf } from '../lib/mytimes';
import { CATEGORIES, CATEGORY, hoursAhead, type CategoryId } from '../lib/requests';
import { SOURCE } from '../lib/sources';

export function useTick(ms: number) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return n;
}
const fmt = (ms: number, tz: number) => new Date(ms + tz * 3600000).toISOString().slice(11, 16);
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const dayName = (ms: number, tz: number) => WD[new Date(ms + tz * 3600000).getUTCDay()];
const hms = (sec: number) => `${Math.floor(sec / 3600)}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

function Chip({ p }: { p: Planet }) {
  return <span className="chip" style={{ color: PLANETS[p].color, borderColor: `${PLANETS[p].color}55` }}>{PLANETS[p].glyph} {PLANETS[p].name}</span>;
}

export function SkyNowTab() {
  const { data } = useStore();
  const place = placeOf(data.settings);
  const now = useTick(60000);
  const sky = useMemo(() => currentSky(new Date(now), place), [now, place]);
  return (
    <div className="space-y-4">
      <Card title={`الهيئة الفلكية الآن · ${place.name}`} icon={<Orbit className="h-5 w-5" />}>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          <span className="chip">الطالع: {ZODIAC[sky.ascSign]} {degInSign(sky.asc).toFixed(1)}°</span>
          <span className="chip" data-testid="sky-now-mansion">القمر في منزلة {MANSIONS[sky.moonMansion]}</span>
          <span className="chip">إضاءة القمر {sky.moonIllum.toFixed(0)}٪ · {sky.moonWaxing ? 'متزايد' : 'متناقص'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="sky-now-table">
            <thead><tr className="text-[11px] text-muted"><th className="p-1 text-right">الكوكب</th><th className="p-1 text-right">الموضع</th><th className="p-1 text-right">الحركة</th><th className="p-1 text-right">من الشمس</th></tr></thead>
            <tbody>
              {sky.planets.map((p) => (
                <tr key={p.id} className="border-t border-line/10">
                  <td className="p-1"><Chip p={p.id} /></td>
                  <td className="p-1">{fmtDeg(p.lon)}</td>
                  <td className={`p-1 ${p.retro ? 'text-danger' : ''}`}>{p.retro ? 'راجع' : 'مستقيم'}</td>
                  <td className={`p-1 ${p.sun === 'combust' || p.sun === 'beams' ? 'text-gold' : ''}`}>{p.id === 'sun' ? '—' : SUN_STATE_LABEL[p.sun]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={`الاتصالات القائمة (${sky.aspects.length})`}>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2" data-testid="sky-aspects">
          {sky.aspects.map((a) => (
            <li key={`${a.a}-${a.b}-${a.id}`} className="flex items-center justify-between rounded-xl border border-line/15 px-3 py-1 text-[13px]">
              <span>{PLANETS[a.a].name} <b className="text-gold">{a.ar}</b> {PLANETS[a.b].name}</span><span className="text-[11px] text-muted">فرق {a.orb}°</span>
            </li>
          ))}
          {!sky.aspects.length && <li className="text-[12px] text-muted">لا اتصالات ضمن الأورب الآن.</li>}
        </ul>
        <p className="mt-2 text-[11px] text-muted">المواضع محسوبة بـ astronomy-engine (بروج استوائية). الأورب 8° مع النيّرين و6° لغيرهما؛ الاحتراق ≤ 8.5°، وتحت الشعاع ≤ 17°، والصميم ≤ 16′ بنص القبيصي (المدخل ص92) — وحدّا الاحتراق والشعاع يختلفان بين الكتب. [بيانات فلكية قابلة للتحقق · {SOURCE['astro-ephem'].edition}]</p>
      </Card>
    </div>
  );
}

export function HoursTab() {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const now = useTick(1000);
  const minute = Math.floor(now / 60000);
  const [cat, setCat] = useState<CategoryId>((s.requests.goals[0] as CategoryId) ?? 'wealth');
  const day = useMemo(() => hoursAhead(place, s, minute * 60000, 24), [place, s, minute]);
  const week = useMemo(() => hoursAhead(place, s, minute * 60000, 24 * 7), [place, s, minute]);
  const cur = day[0];
  const next = day[1];
  const target = CATEGORY[cat].planets[0];
  const nearest = day.find((h) => h.planet === target) ?? week.find((h) => h.planet === target);
  const weekTarget = week.filter((h) => h.planet === target);
  const secLeft = cur ? Math.max(0, Math.round((cur.end - now) / 1000)) : 0;
  const notify = s.requests.remind;

  return (
    <div className="space-y-4">
      {cur && (
        <div className="card grid grid-cols-1 gap-3 sm:grid-cols-3" data-testid="hours-now">
          <div>
            <div className="text-[11px] text-muted">الساعة الحالية · يوم {PLANETS[cur.dayRuler].name}</div>
            <div className="text-xl font-bold" style={{ color: PLANETS[cur.planet].color }}>{PLANETS[cur.planet].glyph} ساعة {PLANETS[cur.planet].name}</div>
            <div className="text-[12px] text-muted" dir="ltr">{fmt(cur.start, place.tz)} – {fmt(cur.end, place.tz)} · {cur.isDay ? 'نهارية' : 'ليلية'} {cur.index > 12 ? cur.index - 12 : cur.index}</div>
          </div>
          <div className="text-center">
            <div className="text-[11px] text-muted">المتبقي</div>
            <div className="font-display text-3xl text-gold" dir="ltr" data-testid="hours-countdown">{hms(secLeft)}</div>
          </div>
          <div className="text-left">
            <div className="text-[11px] text-muted">التالية</div>
            {next && <div className="font-bold">{PLANETS[next.planet].name} <span className="text-[12px] text-muted" dir="ltr">{fmt(next.start, place.tz)}</span></div>}
          </div>
        </div>
      )}
      <Card title="أقرب ساعة للغرض" icon={<Clock3 className="h-5 w-5" />}>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'border-gold/50 text-gold' : ''}`} onClick={() => setCat(c.id)}>{c.icon} {c.title}</button>)}
        </div>
        {nearest && (
          <div className="mt-3 rounded-xl border border-gold/30 bg-gold/5 p-3 text-sm" data-testid="hours-nearest">
            <Chip p={target} /> <b className="mr-1">{dayName(nearest.start, place.tz)}</b> <span dir="ltr">{fmt(nearest.start, place.tz)}–{fmt(nearest.end, place.tz)}</span>
            {nearest.start <= now ? <span className="mr-2 text-emerald">جارية الآن</span> : <span className="mr-2 text-muted">بعد {hms(Math.round((nearest.start - now) / 1000))}</span>}
          </div>
        )}
        <div className="mt-3 text-sm font-bold">ساعات {PLANETS[target].name} في الأيام السبعة القادمة ({weekTarget.length})</div>
        <ul className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2" data-testid="hours-week">
          {weekTarget.map((h) => <li key={h.start} className="flex justify-between rounded-lg border border-line/15 px-3 py-1 text-[13px]"><span>{dayName(h.start, place.tz)} · {h.isDay ? 'نهار' : 'ليل'}</span><span dir="ltr">{fmt(h.start, place.tz)}–{fmt(h.end, place.tz)}</span></li>)}
        </ul>
        <label className="mt-3 flex items-center justify-between rounded-xl border border-line/15 p-2 text-sm">
          <span><Bell className="ml-1 inline h-4 w-4 text-gold" />تنبيه قبل ساعات أهداف جدولي ({s.requests.before} د)</span>
          <Toggle checked={notify} onChange={(v) => setSettings({ requests: { ...s.requests, remind: v } })} label="تنبيه الساعات" />
        </label>
      </Card>
      <Card title="الساعات الأربع والعشرون القادمة">
        <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4" data-testid="hours-24">
          {day.map((h, i) => (
            <li key={h.start} className={`flex items-center justify-between rounded-lg border px-2 py-1 text-[12px] ${i === 0 ? 'border-gold/50 bg-gold/5' : 'border-line/15'}`}>
              <span style={{ color: PLANETS[h.planet].color }}>{PLANETS[h.planet].glyph} {PLANETS[h.planet].name}</span>
              <span dir="ltr" className="text-muted">{fmt(h.start, place.tz)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-muted">الساعات زمانية: النهار من الشروق إلى الغروب اثنتا عشرة ساعة، والليل كذلك؛ أول ساعة نهار لكوكب اليوم ثم الترتيب الكلداني، وأول ساعة من الليلة تتبع الترتيب (ليلة الاثنين بعد غروب الأحد تبدأ بالمشتري).</p>
      </Card>
    </div>
  );
}
