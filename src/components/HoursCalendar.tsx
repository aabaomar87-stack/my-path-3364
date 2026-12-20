// تقويم الساعات الكوكبية: يوم / أسبوع / شهر، مع التصفية بالغرض والشخص والكوكب، ومعاد حسابه بشروق وغروب كل يوم.
import { useMemo, useState } from 'react';
import { Bell, ChevronDown, Hourglass } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { fmtT, PlanetChip, useNow } from './AnalysisView';
import { CATEGORIES, CATEGORY, hoursForRange, type CategoryId } from '../lib/requests';
import { personalPlanets, PLANETS, type Planet } from '../lib/jafr';
import { placeOf } from '../lib/mytimes';
import { ACTIVITIES } from '../lib/guidance';
import { formatGregorian } from '../lib/dates';

const RANGES = { day: 1, week: 7, month: 30 } as const;
const PLANET_IDS: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

export default function HoursCalendar() {
  const { data, today } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const tick = useNow(60000);
  const [range, setRange] = useState<keyof typeof RANGES>('day');
  const [cat, setCat] = useState<CategoryId | ''>('');
  const [personId, setPersonId] = useState('');
  const [planet, setPlanet] = useState<Planet | ''>('');
  const [open, setOpen] = useState<string>(today);
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const all = useMemo(() => hoursForRange(place, s, today, RANGES[range]), [place, s, today, range]);
  const goals = data.activeGoals.filter((g) => !g.done && CATEGORY[g.category as CategoryId]);
  const want = useMemo(() => {
    const ps = new Set<Planet>();
    if (cat) CATEGORY[cat].planets.forEach((p) => ps.add(p));
    if (personId) goals.filter((g) => g.personId === personId).forEach((g) => CATEGORY[g.category as CategoryId].planets.forEach((p) => ps.add(p)));
    return ps;
  }, [cat, personId, goals.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = all.filter((h) => h.end > tick - 3600000 * 24 && (!planet || h.planet === planet) && (!(cat || personId) || want.has(h.planet)));
  const byDay = new Map<string, typeof list>();
  for (const h of list) byDay.set(h.date, [...(byDay.get(h.date) ?? []), h]);

  return (
    <Card title="الساعات الكوكبية" icon={<Hourglass className="h-5 w-5" />}>
      <div className="grid gap-2" data-testid="hours-cal-filters">
        <div className="flex rounded-xl border border-line/20 p-0.5" role="tablist" aria-label="مدى التقويم">
          {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((r) => <button key={r} role="tab" aria-selected={range === r} className={`min-h-[40px] flex-1 rounded-lg px-3 text-xs font-bold ${range === r ? 'bg-gold/15 text-gold' : 'text-muted'}`} onClick={() => setRange(r)}>{r === 'day' ? 'يوم' : r === 'week' ? 'أسبوع' : 'شهر'}</button>)}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
        <select aria-label="تصفية بالغرض" className="input w-full min-w-0 py-1.5" value={cat} onChange={(e) => setCat(e.target.value as CategoryId | '')}><option value="">كل الأغراض</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        <select aria-label="تصفية بالشخص" className="input w-full min-w-0 py-1.5" value={personId} onChange={(e) => setPersonId(e.target.value)}><option value="">كل الأشخاص</option>{data.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select aria-label="تصفية بالكوكب" className="input w-full min-w-0 py-1.5" value={planet} onChange={(e) => setPlanet(e.target.value as Planet | '')}><option value="">كل الكواكب</option>{PLANET_IDS.map((p) => <option key={p} value={p}>{PLANETS[p].name}</option>)}</select>
        </div>
      </div>
      {personId && !want.size && <p className="mt-2 text-[12px] text-muted">لا أهداف نشطة مرتبطة بهذا الشخص بعد.</p>}
      <div className="mt-3 space-y-2" data-testid="hours-cal">
        {[...byDay.entries()].map(([d, hs]) => (
          <div key={d} className="rounded-xl border border-line/15" data-testid="hours-cal-group">
            <button className="flex min-h-[44px] w-full items-center justify-between px-3 text-right text-sm font-bold" onClick={() => setOpen(open === d ? '' : d)} aria-expanded={open === d}>
              <span>{formatGregorian(d, { weekday: true })} <span className="text-[11px] text-muted">· يوم {PLANETS[hs[0].dayRuler].name} · {hs.length} ساعة</span></span>
              <ChevronDown className={`h-4 w-4 text-muted transition ${open === d ? 'rotate-180' : ''}`} />
            </button>
            {open === d && (
              <ul className="space-y-1 border-t border-line/10 p-2" data-testid="hours-cal-day">
                {hs.map((h) => {
                  const gl = goals.filter((g) => CATEGORY[g.category as CategoryId].planets.includes(h.planet));
                  const acts = ACTIVITIES.filter((a) => a.planets[0] === h.planet).slice(0, 3).map((a) => a.title);
                  const nowH = tick >= h.start && tick < h.end;
                  return (
                    <li key={h.start} className={`rounded-lg border px-2 py-1.5 text-[12px] ${nowH ? 'border-gold/50 bg-gold/10' : 'border-line/10'}`} data-testid="hours-cal-row">
                      <div className="flex flex-wrap items-center gap-2">
                        <span dir="ltr" className="font-bold">{fmtT(h.start, place.tz)}–{fmtT(h.end, place.tz)}</span>
                        <PlanetChip p={h.planet} />
                        <span className="text-[10px] text-muted">{h.isDay ? 'نهارية' : 'ليلية'} {h.index}</span>
                        {pp.list.includes(h.planet) && <span className="chip border-gold/40 text-[10px] text-gold">ساعتك</span>}
                        {nowH && <span className="chip border-emerald/40 text-[10px] text-emerald">الآن</span>}
                        {gl.some((g) => g.alert) && <Bell className="h-3.5 w-3.5 text-gold" aria-label="تنبيه مفعّل" />}
                      </div>
                      <div className="text-muted">{PLANETS[h.planet].traditional}</div>
                      {acts.length > 0 && <div>أعمال مقترحة: {acts.join('، ')}</div>}
                      {gl.length > 0 && <div className="text-gold">أهدافك: {gl.map((g) => g.title).join('، ')}</div>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
        {!byDay.size && <p className="text-[12px] text-muted">لا ساعات مطابقة للتصفية.</p>}
      </div>
      <p className="mt-2 text-[10px] text-muted">الساعات حساب فلكي لموقعك ({place.name}) بالشروق والغروب الفعليين لكل يوم؛ دلالاتها موروث رمزي.</p>
    </Card>
  );
}
