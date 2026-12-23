import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, CalendarDays, Clock3, Hourglass, MapPin, Moon, Settings2, Sparkles, Star, Sun, Sunrise, Type, BellRing, Orbit } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Empty, Field, PageHeader, Tabs, Toggle } from '../components/ui';
import { NAV } from '../components/Layout';
import { addDays, formatGregorian, formatHijri, weekday, AR_WEEKDAYS } from '../lib/dates';
import { hm, PLACES, placeNow } from '../lib/solar';
import { CHALDEAN, DAY_RULER, ELEMENT_META, PLANETS, ZODIAC, currentHour, letters, personalPlanets, planetaryDay, readName, SIGN_RULER, type Planet } from '../lib/jafr';
import { calcOpts, dayMoments, placeOf } from '../lib/mytimes';
import { JafrGuide } from './JafrGuide';
import { SkyTab } from './SkyTab';

type Tab = 'now' | 'hours' | 'week' | 'sky' | 'names' | 'guide' | 'settings';

function useNow(ms = 15000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), ms); return () => window.clearInterval(id); }, [ms]);
  return now;
}

const dur = (min: number) => {
  const m = Math.max(0, Math.round(min));
  return m >= 60 ? `${Math.floor(m / 60)} س ${m % 60} د` : `${m} د`;
};

function PlanetBadge({ p, size = 'md', mine }: { p: Planet; size?: 'sm' | 'md' | 'lg'; mine?: boolean }) {
  const s = size === 'lg' ? 'h-16 w-16 text-4xl' : size === 'sm' ? 'h-7 w-7 text-base' : 'h-10 w-10 text-2xl';
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl border font-display ${s}`} style={{ color: PLANETS[p].color, borderColor: `${PLANETS[p].color}55`, background: `${PLANETS[p].color}18` }} aria-label={PLANETS[p].name}>
      {PLANETS[p].glyph}
      {mine && <Star className="absolute -left-1 -top-1 h-3.5 w-3.5 fill-gold text-gold" />}
    </span>
  );
}

export default function MyTimes() {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const mt = s.myTimes;
  const place = placeOf(s);
  const now = useNow();
  const pn = placeNow(place, new Date(now));
  const [date, setDate] = useState(pn.iso);
  const [tab, setTab] = useState<Tab>('now');
  const pp = personalPlanets(mt.profileName, mt.profileMother, s.birthDate, mt.abjad);
  const setMT = (patch: Partial<typeof mt>) => setSettings({ myTimes: { ...mt, ...patch } });

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="أوقاتي" title="الوقت المناسب لكل عمل" subtitle="الأوقات الثابتة في السنة، والساعات الكوكبية كما يحسبها أهل هذا الفن، مع اقتراح عملي لكل وقت يربطه بأهدافك — للمعرفة والتنظيم، لا للتنبؤ."
        actions={
          <div className="flex flex-wrap gap-2">
            <label className="glass flex items-center gap-1.5 rounded-xl px-2 py-1"><MapPin className="h-4 w-4 text-gold" />
              <select aria-label="المدينة" className="bg-transparent py-1 text-sm outline-none" value={mt.placeId} onChange={(e) => setMT({ placeId: e.target.value })}>
                {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                <option value="custom">{mt.custom.name}</option>
              </select>
            </label>
            <input aria-label="التاريخ" type="date" className="input w-auto py-1.5" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            {date !== pn.iso && <button className="btn-ghost px-3 py-1.5" onClick={() => setDate(pn.iso)}>اليوم</button>}
          </div>
        } />

      {!mt.profileName && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-gold/30">
          <div className="text-sm"><Sparkles className="ml-1 inline h-4 w-4 text-gold" />أدخل اسمك واسم والدتك في «حاسبة الأسماء» ليُحدَّد كوكبك الشخصي وتُبرز ساعاتك.{pp.birthPlanet ? <> الكوكب من برجك الآن: <b style={{ color: PLANETS[pp.birthPlanet].color }}>{PLANETS[pp.birthPlanet].name}</b>.</> : <> وأدخل تاريخ ميلادك من <a href="#/settings" className="text-gold underline">الإعدادات</a> لمعرفة كوكب برجك.</>}</div>
          <button className="btn-gold" onClick={() => setTab('names')}>إدخال الاسم</button>
        </div>
      )}

      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'now', label: 'الآن واليوم', icon: <Clock3 className="h-4 w-4" /> },
        { id: 'hours', label: 'الساعات الكوكبية', icon: <Hourglass className="h-4 w-4" /> },
        { id: 'week', label: 'أسبوعي', icon: <CalendarDays className="h-4 w-4" /> },
        { id: 'sky', label: 'سمائي', icon: <Orbit className="h-4 w-4" /> },
        { id: 'names', label: 'حاسبة الأسماء', icon: <Type className="h-4 w-4" /> },
        { id: 'guide', label: 'خلاصة علم الجفر', icon: <BookOpenText className="h-4 w-4" /> },
        { id: 'settings', label: 'التنبيهات والإعدادات', icon: <Settings2 className="h-4 w-4" /> }
      ]} />

      {tab === 'now' && <NowTab date={date} isToday={date === pn.iso} nowMin={pn.minutes} mine={pp.list} />}
      {tab === 'hours' && <HoursTab date={date} isToday={date === pn.iso} nowMin={pn.minutes} mine={pp.list} />}
      {tab === 'week' && <WeekTab from={date} mine={pp.list} />}
      {tab === 'sky' && <SkyTab />}
      {tab === 'names' && <NamesTab />}
      {tab === 'guide' && <JafrGuide />}
      {tab === 'settings' && <SettingsTab />}

      <p className="text-center text-[11px] leading-relaxed text-muted">
        المواقيت محسوبة فلكياً على الجهاز ({place.name}: {place.lat.toFixed(2)}°، {place.lon.toFixed(2)}°) بدقة تقارب دقيقة إلى دقيقتين؛ اعتمد التقويم الرسمي للصلاة.
        الساعات الكوكبية موروث ثقافي لا يثبت به نفع أو ضر، ولا توجد ساعة سيئة لعمل الخير.
      </p>
    </div>
  );
}

function NowTab({ date, isToday, nowMin, mine }: { date: string; isToday: boolean; nowMin: number; mine: Planet[] }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const moments = useMemo(() => dayMoments(date, place, s), [date, place, s]);
  const cur = isToday ? currentHour(date, nowMin, place, calcOpts(s)) : null;
  const pd = planetaryDay(date, place, calcOpts(s));
  const ruler = DAY_RULER[weekday(date)];
  const nextMoment = isToday ? moments.find((m) => m.start > nowMin) : undefined;
  const activeMoment = isToday ? moments.find((m) => m.end !== undefined && nowMin >= m.start && nowMin < m.end) : undefined;
  // أقرب ساعة شخصية قادمة
  const nextMine = isToday && cur ? (() => {
    const pool = [...cur.pd.hours, ...planetaryDay(addDays(cur.pd.date, 1), place, calcOpts(s)).hours.map((h) => ({ ...h, start: h.start + 1440, end: h.end + 1440 }))];
    const m = nowMin + cur.offset;
    return pool.find((h) => h.start > m && mine.includes(h.planet));
  })() : undefined;
  const linkLabel = (id: string) => NAV.find((n) => n.id === id)?.short ?? '';

  return (
    <div className="space-y-4">
      {cur && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="card relative overflow-hidden lg:col-span-2" data-testid="current-hour">
            <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl" style={{ background: PLANETS[cur.hour.planet].color }} />
            <div className="relative flex items-start gap-4">
              <PlanetBadge p={cur.hour.planet} size="lg" mine={mine.includes(cur.hour.planet)} />
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted">الساعة الكوكبية الآن · {cur.hour.isDay ? 'نهارية' : 'ليلية'} رقم {cur.hour.isDay ? cur.hour.index : cur.hour.index - 12}</div>
                <h2 className="font-display text-2xl font-bold">ساعة {PLANETS[cur.hour.planet].name} {mine.includes(cur.hour.planet) && <span className="chip border-gold/40 bg-gold/10 text-gold">ساعتك</span>}</h2>
                <div className="mt-1 text-xs text-muted"><span dir="ltr">{hm(cur.hour.start - cur.offset)} – {hm(cur.hour.end - cur.offset)}</span> · متبقٍ <b className="text-ink">{dur(cur.minutesLeft)}</b>{cur.next ? ` · التالية: ${PLANETS[cur.next.planet].name}` : ''}</div>
              </div>
            </div>
            <div className="relative mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald/30 bg-emerald/5 p-3">
                <div className="text-[11px] font-bold text-emerald">اقتراح عملي الآن</div>
                <div className="mt-1 text-sm">{PLANETS[cur.hour.planet].practical}</div>
                <a href={`#/${PLANETS[cur.hour.planet].link}`} className="mt-2 inline-block text-xs text-gold">افتح قسم {linkLabel(PLANETS[cur.hour.planet].link)} ←</a>
              </div>
              <div className="rounded-2xl border border-line/15 bg-surface/40 p-3">
                <div className="text-[11px] font-bold text-muted">ما ينسبه أهل الفن لهذه الساعة</div>
                <div className="mt-1 text-sm">{PLANETS[cur.hour.planet].traditional}</div>
              </div>
            </div>
          </section>
          <div className="space-y-4">
            <Card title="الوقت الشرعي" icon={<Moon className="h-5 w-5" />}>
              {activeMoment && <div className="mb-2 rounded-xl border border-gold/30 bg-gold/10 p-2 text-sm"><b>الآن: {activeMoment.title}</b><div className="text-[11px] text-muted">حتى {hm(activeMoment.end!)}</div></div>}
              {nextMoment ? (
                <div data-testid="next-moment">
                  <div className="text-xs text-muted">القادم</div>
                  <div className="font-display text-xl font-bold">{nextMoment.title}</div>
                  <div className="text-xs text-muted">{hm(nextMoment.start)} · بعد {dur(nextMoment.start - nowMin)}</div>
                </div>
              ) : <div className="text-sm text-muted">انتهت أوقات اليوم.</div>}
            </Card>
            {nextMine && (
              <Card title="ساعتك القادمة" icon={<Star className="h-5 w-5" />}>
                <div className="flex items-center gap-3">
                  <PlanetBadge p={nextMine.planet} mine />
                  <div><div className="font-bold">{PLANETS[nextMine.planet].name}</div><div className="text-xs text-muted">{hm(nextMine.start - cur!.offset)} · بعد {dur(nextMine.start - (nowMin + cur!.offset))}</div></div>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3" title={`مواقيت ${formatGregorian(date, { weekday: true })}`} icon={<Sun className="h-5 w-5" />}>
          <div className="-mt-2 mb-3 text-xs text-muted">{formatHijri(date)} · الشروق {hm(pd.sunrise)} · الغروب {hm(pd.sunset)} · الساعة النهارية {Math.round(pd.dayHour)} د والليلية {Math.round(pd.nightHour)} د</div>
          <ol className="relative space-y-2 border-r border-gold/20 pr-4" data-testid="moments">
            {moments.map((m) => {
              const past = isToday && (m.end ?? m.start + 1) <= nowMin;
              const active = isToday && nowMin >= m.start && nowMin < (m.end ?? m.start + 5);
              return (
                <li key={m.id} className={`relative rounded-2xl border p-3 transition ${active ? 'border-gold/60 bg-gold/10' : 'border-line/10 bg-surface/30'} ${past ? 'opacity-55' : ''}`}>
                  <span className={`absolute -right-[23px] top-4 h-3 w-3 rounded-full border-2 border-bg ${m.id === 'lastThird' || m.id === 'fridayLastHour' || m.id === 'zawal' ? 'bg-gold' : 'bg-emerald'}`} />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-bold">{m.title}{(m.id === 'lastThird' || m.id === 'fridayLastHour' || m.id === 'zawal') && <span className="chip mr-2 border-gold/40 text-gold">وقت دعاء</span>}</span>
                    <span className="font-display text-lg font-bold tabular-nums" dir="ltr">{hm(m.start)}{m.end !== undefined ? ` – ${hm(m.end)}` : ''}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-muted">{m.proof}</div>
                  <div className="mt-1 text-xs text-emerald">{m.suggestion}</div>
                </li>
              );
            })}
          </ol>
        </Card>
        <Card className="lg:col-span-2" title={`يوم ${PLANETS[ruler].name}`} icon={<Sunrise className="h-5 w-5" />}>
          <div className="flex items-center gap-3"><PlanetBadge p={ruler} size="lg" mine={mine.includes(ruler)} /><div><div className="font-display text-xl font-bold">{AR_WEEKDAYS[weekday(date)]}</div><div className="text-xs text-muted">كوكب اليوم عندهم: {PLANETS[ruler].name} · {PLANETS[ruler].nature}</div></div></div>
          <div className="divider" />
          <div className="space-y-2 text-sm">
            <div><span className="text-xs text-muted">ما ينسبونه لليوم: </span>{PLANETS[ruler].traditional}</div>
            <div className="rounded-xl border border-emerald/30 bg-emerald/5 p-2"><span className="text-xs font-bold text-emerald">خطة اليوم المقترحة: </span>{PLANETS[ruler].practical}</div>
            {weekday(date) === 5 && <div className="rounded-xl border border-gold/30 bg-gold/5 p-2 text-xs">الجمعة: سورة الكهف، الإكثار من الصلاة على النبي ﷺ، وتحرّي آخر ساعة بعد العصر — كلها ثابتة بالسنة.</div>}
            {weekday(date) === 4 && <div className="rounded-xl border border-gold/30 bg-gold/5 p-2 text-xs">الخميس: صيام الاثنين والخميس سنة («تُعرض الأعمال يوم الاثنين والخميس» — الترمذي).</div>}
          </div>
          <div className="divider" />
          <div className="text-xs font-bold">ساعاتك في هذا اليوم</div>
          <ul className="mt-2 space-y-1 text-xs">
            {pd.hours.filter((h) => mine.includes(h.planet)).map((h) => (
              <li key={h.index} className="flex items-center justify-between rounded-lg border border-line/10 px-2 py-1">
                <span className="flex items-center gap-2"><PlanetBadge p={h.planet} size="sm" />{PLANETS[h.planet].name} · {h.isDay ? 'نهار' : 'ليل'}</span>
                <span className="tabular-nums" dir="ltr">{hm(h.start)} – {hm(h.end)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function HoursTab({ date, isToday, nowMin, mine }: { date: string; isToday: boolean; nowMin: number; mine: Planet[] }) {
  const { data } = useStore();
  const place = placeOf(data.settings);
  const [onlyMine, setOnlyMine] = useState(false);
  const pd = planetaryDay(date, place, calcOpts(data.settings));
  const curIdx = isToday ? (() => { const c = currentHour(date, nowMin, place, calcOpts(data.settings)); return c.pd.date === date ? c.hour.index : -1; })() : -1;
  const hours = pd.hours.filter((h) => !onlyMine || mine.includes(h.planet));
  return (
    <Card title={`الساعات الكوكبية — ${formatGregorian(date, { weekday: true })}`} icon={<Hourglass className="h-5 w-5" />}
      action={<label className="flex items-center gap-2 text-xs">ساعاتي فقط<Toggle checked={onlyMine} onChange={setOnlyMine} label="ساعاتي فقط" /></label>}>
      <p className="-mt-1 mb-3 text-xs leading-relaxed text-muted">
        طريقة الحساب: النهار من الشروق ({hm(pd.sunrise)}) إلى الغروب ({hm(pd.sunset)}) يُقسم 12 ساعة (كلٌّ {Math.round(pd.dayHour)} د)، والليل إلى شروق الغد 12 ساعة (كلٌّ {Math.round(pd.nightHour)} د).
        أول ساعة لكوكب اليوم ({PLANETS[pd.ruler].name})، ثم تتوالى بالترتيب الكلداني: {CHALDEAN.map((p) => PLANETS[p].name).join(' ← ')}.
      </p>
      {hours.length === 0 ? <Empty text="لا ساعات لكواكبك في هذا اليوم." /> : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2" data-testid="hours-grid">
          {hours.map((h) => {
            const isMine = mine.includes(h.planet);
            return (
              <div key={h.index} className={`flex items-start gap-3 rounded-2xl border p-3 ${h.index === curIdx ? 'border-gold/70 bg-gold/10 ring-1 ring-gold/40' : isMine ? 'border-gold/30 bg-gold/5' : 'border-line/10 bg-surface/30'}`}>
                <PlanetBadge p={h.planet} mine={isMine} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <span className="font-bold">{PLANETS[h.planet].name} <span className="text-[11px] font-normal text-muted">· {h.isDay ? <Sun className="inline h-3 w-3" /> : <Moon className="inline h-3 w-3" />} {h.isDay ? h.index : h.index - 12}</span>{h.index === curIdx && <span className="chip mr-1 border-gold/50 text-gold">الآن</span>}</span>
                    <span className="font-display font-bold tabular-nums" dir="ltr">{hm(h.start)} – {hm(h.end)}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-emerald">{PLANETS[h.planet].practical}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function WeekTab({ from, mine }: { from: string; mine: Planet[] }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return (
    <div className="space-y-4">
      <Card title="خطتي الأسبوعية" icon={<CalendarDays className="h-5 w-5" />}>
        <p className="-mt-1 mb-3 text-xs text-muted">كل يوم مع كوكبه، وساعات كواكبك الشخصية ({mine.map((p) => PLANETS[p].name).join(' و')}) في النهار، والأوقات الثابتة المهمة.</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" data-testid="week-grid">
          {days.map((d) => {
            const pd = planetaryDay(d, place, calcOpts(s));
            const moments = dayMoments(d, place, s);
            const third = moments.find((m) => m.id === 'lastThird')!;
            const friday = moments.find((m) => m.id === 'fridayLastHour');
            const zawal = moments.find((m) => m.id === 'zawal')!;
            const myDay = mine.includes(pd.ruler);
            return (
              <div key={d} className={`rounded-2xl border p-3 ${myDay ? 'border-gold/50 bg-gold/5' : 'border-line/15 bg-surface/30'}`}>
                <div className="flex items-center gap-3">
                  <PlanetBadge p={pd.ruler} mine={myDay} />
                  <div className="min-w-0 flex-1"><div className="font-bold">{AR_WEEKDAYS[weekday(d)]} <span className="text-xs font-normal text-muted">{formatGregorian(d)}</span></div><div className="text-[11px] text-muted">يوم {PLANETS[pd.ruler].name}{myDay ? ' — يومك' : ''}</div></div>
                </div>
                <div className="mt-2 text-xs text-emerald">{PLANETS[pd.ruler].practical}</div>
                <ul className="mt-2 space-y-1 text-[11px]">
                  {pd.hours.filter((h) => h.isDay && mine.includes(h.planet)).map((h) => (
                    <li key={h.index} className="flex justify-between"><span><Star className="ml-1 inline h-3 w-3 text-gold" />ساعة {PLANETS[h.planet].name}</span><span dir="ltr" className="tabular-nums">{hm(h.start)} – {hm(h.end)}</span></li>
                  ))}
                  <li className="flex justify-between text-muted"><span>الزوال</span><span dir="ltr">{hm(zawal.start)}</span></li>
                  {friday && <li className="flex justify-between font-bold text-gold"><span>آخر ساعة الجمعة</span><span dir="ltr">{hm(friday.start)} – {hm(friday.end!)}</span></li>}
                  <li className="flex justify-between text-muted"><span>الثلث الأخير</span><span dir="ltr">{hm(third.start)}</span></li>
                </ul>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function NamesTab() {
  const { data, setSettings } = useStore();
  const toast = useToast();
  const s = data.settings;
  const mt = s.myTimes;
  const [name, setName] = useState(mt.profileName);
  const [mother, setMother] = useState(mt.profileMother);
  const sys = mt.abjad;
  const full = `${name} ${mother}`.trim();
  const r = full ? readName(full, sys) : null;
  const rn = name.trim() ? readName(name, sys) : null;
  const rm = mother.trim() ? readName(mother, sys) : null;
  const ls = full ? letters(full, sys) : [];
  const sign = personalPlanets('', '', s.birthDate).sign;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-2" title="حاسبة الجُمَّل" icon={<Type className="h-5 w-5" />}>
        <div className="space-y-3">
          <Field label="الاسم"><input aria-label="الاسم" className="input text-lg" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: محمد" /></Field>
          <Field label="اسم الأم"><input aria-label="اسم الأم" className="input text-lg" value={mother} onChange={(e) => setMother(e.target.value)} /></Field>
          <div className="glass flex w-fit rounded-xl p-0.5">
            <button className={`tab py-1.5 ${sys === 'mashriqi' ? 'tab-active' : ''}`} onClick={() => setSettings({ myTimes: { ...mt, abjad: 'mashriqi' } })}>المشرقي</button>
            <button className={`tab py-1.5 ${sys === 'maghribi' ? 'tab-active' : ''}`} onClick={() => setSettings({ myTimes: { ...mt, abjad: 'maghribi' } })}>المغربي</button>
          </div>
          <button className="btn-gold w-full" data-testid="save-profile" disabled={!name.trim()} onClick={() => { setSettings({ myTimes: { ...mt, profileName: name.trim(), profileMother: mother.trim() } }); toast({ kind: 'success', title: 'تم حفظ ملفك', body: 'ستُبرز ساعات كواكبك في «أوقاتي».' }); }}>
            اعتماده ملفي الشخصي
          </button>
          <p className="text-[11px] leading-relaxed text-muted">يُحفظ الاسم على جهازك فقط. الهمزة تُحسب ألفاً، والتاء المربوطة هاءً (5)، والألف المقصورة ياءً — وهو المشهور عندهم، وبعضهم يخالف.</p>
        </div>
      </Card>

      <div className="space-y-4 lg:col-span-3">
        {!r ? <Card><Empty text="اكتب اسماً لترى حسابه." /></Card> : (
          <>
            <Card title="التفكيك حرفاً حرفاً" icon={<Sparkles className="h-5 w-5" />}>
              <div className="flex flex-wrap gap-1.5" data-testid="letters">
                {ls.map((l, i) => (
                  <div key={i} className="min-w-[3rem] rounded-xl border px-2 py-1 text-center" style={{ borderColor: `${ELEMENT_META[l.element].color}66` }}>
                    <div className="font-display text-xl font-bold">{l.char}</div>
                    <div className="text-xs font-bold text-gold">{l.value}</div>
                    <div className="text-[9px]" style={{ color: ELEMENT_META[l.element].color }}>{ELEMENT_META[l.element].name}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {rn && <div className="rounded-xl border border-line/15 p-2"><div className="text-[11px] text-muted">{name}</div><div className="font-display text-2xl font-bold">{rn.total}</div></div>}
                {rm && <div className="rounded-xl border border-line/15 p-2"><div className="text-[11px] text-muted">{mother}</div><div className="font-display text-2xl font-bold">{rm.total}</div></div>}
                <div className="num-tile rounded-xl p-2"><div className="text-[11px] text-muted">المجموع</div><div className="num3d text-3xl" style={{ transform: 'none' }} data-testid="jummal-total">{r.total}</div></div>
              </div>
            </Card>
            <Card title="القراءة كما يطبّقها الممارسون" icon={<BookOpenText className="h-5 w-5" />}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <tbody className="[&_td]:border-b [&_td]:border-line/10 [&_td]:py-2">
                    <tr><td className="text-muted">الاختزال</td><td dir="ltr" className="text-right font-display">{r.steps.join(' → ')}</td><td className="text-xs text-muted">جمع الأرقام حتى رقم مفرد</td></tr>
                    <tr><td className="text-muted">كوكب الاسم</td><td className="font-bold" style={{ color: PLANETS[r.planet].color }} data-testid="name-planet">{PLANETS[r.planet].glyph} {PLANETS[r.planet].name}</td><td className="text-xs text-muted">الرقم بترتيب أيام الأسبوع (1 الشمس … 7 زحل؛ 8←1، 9←2)</td></tr>
                    <tr><td className="text-muted">البرج بالاسم</td><td className="font-bold" data-testid="name-sign">{ZODIAC[r.signIndex]}</td><td className="text-xs text-muted">باقي قسمة {r.total} على 12 = {r.total % 12 || 12}</td></tr>
                    <tr><td className="text-muted">الطبع بالقسمة</td><td className="font-bold" style={{ color: ELEMENT_META[r.elementByMod4].color }}>{ELEMENT_META[r.elementByMod4].name}</td><td className="text-xs text-muted">باقي قسمة على 4 = {r.total % 4} (1 ناري، 2 ترابي، 3 هوائي، 0 مائي)</td></tr>
                    <tr><td className="text-muted">الطبع الغالب</td><td className="font-bold">{r.dominantElement ? ELEMENT_META[r.dominantElement].name : 'متعادل'}</td><td className="text-xs text-muted">{Object.entries(r.counts).map(([e, c]) => `${ELEMENT_META[e as keyof typeof ELEMENT_META].name} ${c}`).join('، ')}</td></tr>
                    {sign !== null ? <tr><td className="text-muted">برج الميلاد</td><td className="font-bold">{ZODIAC[sign]}</td><td className="text-xs text-muted">حاكمه {PLANETS[SIGN_RULER[sign]].name} — يوم {PLANETS[SIGN_RULER[sign]].day}</td></tr>
                      : <tr><td className="text-muted">برج الميلاد</td><td colSpan={2} className="text-xs text-muted">أدخل تاريخ ميلادك من الإعدادات</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 rounded-xl border border-danger/25 bg-danger/5 p-3 text-xs leading-relaxed">
                <b>لاحظ بنفسك:</b> الطبع بالقسمة ({ELEMENT_META[r.elementByMod4].name}) قد يخالف الطبع الغالب، والمغربي يعطي مجموعاً مختلفاً عن المشرقي ({jummal2(full, sys === 'mashriqi' ? 'maghribi' : 'mashriqi')}). اختلاف الطرق يعطي نتائج متعارضة للاسم نفسه — وهذا من أقوى أسباب عدم اعتباره علماً مثبتاً.
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

function jummal2(text: string, sys: 'mashriqi' | 'maghribi') {
  return readName(text, sys)?.total ?? 0;
}

function SettingsTab() {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const mt = s.myTimes;
  const setMT = (patch: Partial<typeof mt>) => setSettings({ myTimes: { ...mt, ...patch } });
  const items: { k: keyof typeof mt.notify; label: string; hint: string }[] = [
    { k: 'lastThird', label: 'الثلث الأخير من الليل', hint: 'تنبيه عند بدايته (يتغير يومياً)' },
    { k: 'zawal', label: 'الزوال', hint: 'ساعة تُفتح فيها أبواب السماء' },
    { k: 'fridayLastHour', label: 'آخر ساعة من يوم الجمعة', hint: 'قبل المغرب بساعة كوكبية' },
    { k: 'personalHours', label: 'يوم كوكبك', hint: 'عند شروق يوم كوكبك الشخصي (مثل الخميس للمشتري والجمعة للزهرة)' },
    { k: 'mansion', label: 'عودة القمر إلى منزلة ميلادك', hint: 'مرة كل 27 يوماً تقريباً — تحتاج ساعة الميلاد في تبويب «سمائي»' },
    { k: 'fajr', label: 'الفجر', hint: 'تنبيه وقت الفجر' },
    { k: 'adhkarMorning', label: 'أذكار الصباح', hint: 'عند دخول الفجر' },
    { k: 'adhkarEvening', label: 'أذكار المساء', hint: 'عند دخول العصر' }
  ];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card title="تنبيهات أوقاتي" icon={<BellRing className="h-5 w-5" />}>
        {!s.notificationsEnabled && <div className="mb-3 rounded-xl border border-gold/30 bg-gold/5 p-2 text-xs">الإشعارات العامة متوقفة. فعّلها من <a className="text-gold underline" href="#/settings">الإعدادات</a> لتصلك هذه التنبيهات.</div>}
        <div className="space-y-2">
          {items.map((it) => (
            <label key={it.k} className="flex items-center justify-between gap-3 rounded-xl border border-line/15 px-3 py-2.5">
              <span><span className="block text-sm font-bold">{it.label}</span><span className="text-[11px] text-muted">{it.hint}</span></span>
              <Toggle checked={!!mt.notify[it.k]} onChange={(v) => setMT({ notify: { ...mt.notify, [it.k]: v } })} label={it.label} />
            </label>
          ))}
        </div>
      </Card>
      <Card title="إعدادات الحساب" icon={<Settings2 className="h-5 w-5" />}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="زاوية الفجر"><input type="number" step={0.5} min={12} max={20} className="input" value={mt.fajrAngle} onChange={(e) => setMT({ fajrAngle: Number(e.target.value) || 18 })} /></Field>
          <Field label="زاوية العشاء"><input type="number" step={0.5} min={12} max={20} className="input" value={mt.ishaAngle} onChange={(e) => setMT({ ishaAngle: Number(e.target.value) || 18 })} /></Field>
        </div>
        <div className="divider" />
        <div className="mb-2 text-sm font-bold">موقع مخصص</div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="الاسم" className="col-span-2"><input className="input" value={mt.custom.name} onChange={(e) => setMT({ custom: { ...mt.custom, name: e.target.value } })} /></Field>
          <Field label="خط العرض"><input type="number" step={0.0001} className="input" dir="ltr" value={mt.custom.lat} onChange={(e) => setMT({ custom: { ...mt.custom, lat: Number(e.target.value) } })} /></Field>
          <Field label="خط الطول"><input type="number" step={0.0001} className="input" dir="ltr" value={mt.custom.lon} onChange={(e) => setMT({ custom: { ...mt.custom, lon: Number(e.target.value) } })} /></Field>
          <Field label="فرق التوقيت (UTC)"><input type="number" step={0.5} className="input" dir="ltr" value={mt.custom.tz} onChange={(e) => setMT({ custom: { ...mt.custom, tz: Number(e.target.value) } })} /></Field>
          <div className="flex items-end"><button className="btn-ghost w-full" onClick={() => setMT({ placeId: 'custom' })}>استخدامه</button></div>
        </div>
        <p className="mt-2 text-[11px] text-muted">زاوية 18° للفجر والعشاء هي المعتمدة في سلطنة عُمان.</p>
      </Card>
    </div>
  );
}
