import { useEffect, useState } from 'react';
import { CalendarClock, Flame, Gem, ListTodo, Quote, Sparkles, Target, TrendingUp, CalendarDays } from 'lucide-react';
import { useStore } from '../store/AppStore';
import type { RouteId } from '../components/Layout';
import { NumberTiles } from '../components/NumberTiles';
import { Bar, Card, ProgressRing, Stat } from '../components/ui';
import { TaskList } from '../components/TaskList';
import { DISCLAIMER, EVENT_META, GOAL_META, QUOTES, SLOGAN } from '../lib/constants';
import { diffDays, formatGregorian, formatHijri, formatHM12, formatTime, nowParts } from '../lib/dates';
import { nextSymbolicDates } from '../lib/numerology';
import { activeCycle, cycleDayIndex, cycleEndDate, dailyCompletion, goalProgress, growthSeconds, monthlyCommitment, programStatus, weeklyCommitment } from '../lib/stats';
import type { GoalCategory } from '../lib/types';
import { calcOpts, dayMoments, placeOf } from '../lib/mytimes';
import { currentHour, personalPlanets, PLANETS } from '../lib/jafr';
import { hm, placeNow } from '../lib/solar';
import { CATEGORY, dailyPlan, type CategoryId } from '../lib/requests';
import { MANSIONS, moonMansionNow } from '../lib/sky';
import { History, Layers } from 'lucide-react';
import { VERDICT_LABEL, type Verdict } from '../lib/triple';
import { NowAction } from './Basma';

function ProfileCard() {
  const { data, setSettings } = useStore();
  const [d, setD] = useState('');
  if (data.settings.birthDate) return null;
  return (
    <form className="card flex flex-wrap items-end gap-3 border-gold/40" data-testid="profile-card" onSubmit={(e) => { e.preventDefault(); if (d) setSettings({ birthDate: d }); }}>
      <div className="min-w-[12rem] flex-1">
        <div className="font-bold">أكمل ملفك الشخصي</div>
        <div className="text-xs text-muted">تاريخ ميلادك يُحفظ على هذا الجهاز فقط، ويُستخدم لذكرى الميلاد وبرجك في «أوقاتي».</div>
      </div>
      <input aria-label="تاريخ الميلاد" type="date" className="input w-auto" value={d} onChange={(e) => setD(e.target.value)} />
      <button className="btn-gold" type="submit" disabled={!d}>حفظ</button>
    </form>
  );
}

function NowStrip({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((x) => x + 1), 30000); return () => window.clearInterval(id); }, []);
  const place = placeOf(s);
  const pn = placeNow(place);
  const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
  const mine = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad).list.includes(cur.hour.planet);
  const next = dayMoments(pn.iso, place, s).find((m) => m.start > pn.minutes);
  const P = PLANETS[cur.hour.planet];
  return (
    <button onClick={() => go('times')} data-testid="now-strip" className="card flex w-full flex-wrap items-center gap-3 text-right transition hover:border-gold/40">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border font-display text-3xl" style={{ color: P.color, borderColor: `${P.color}55`, background: `${P.color}18` }}>{P.glyph}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-muted" data-testid="now-place">{place.name} · يوم {PLANETS[cur.pd.ruler].name} · حتى {hm(cur.hour.end - cur.offset)}</div>
        <div className="font-bold">ساعة {P.name}{mine && <span className="chip mr-2 border-gold/40 text-gold">ساعتك</span>}</div>
        <div className="truncate text-xs text-emerald">{P.practical}</div>
        <div className="text-[11px] text-muted" data-testid="hour-left">تتبقى {Math.max(1, Math.round(cur.minutesLeft))} دقيقة{cur.next ? ` ثم ساعة ${PLANETS[cur.next.planet].name}` : ''}</div>
      </div>
      {next && <div className="text-left"><div className="text-[11px] text-muted">القادم</div><div className="font-bold">{next.title}</div><div className="font-display text-gold" dir="ltr">{hm(next.start)}</div></div>}
    </button>
  );
}

function AskBox({ go }: { go: (r: RouteId) => void }) {
  const [q, setQ] = useState('');
  const m = moonMansionNow(new Date());
  const send = (text: string) => { if (!text.trim()) return; sessionStorage.setItem('mp-ask-pending', text.trim()); go('requests'); };
  return (
    <form className="card flex flex-wrap items-center gap-2" data-testid="home-ask" onSubmit={(e) => { e.preventDefault(); send(q); }}>
      <input aria-label="طلبك اليوم" enterKeyHint="send" onFocus={(e) => { const el = e.currentTarget; window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); }} className="input min-w-0 flex-1" placeholder="اكتب طلبك: أريد مالاً الآن، أريد القبول…" value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn-gold" type="submit"><Layers className="ml-1 inline h-4 w-4" />تحليل ثلاثي</button>
      <span className="w-full text-[11px] text-muted">جفر + فلك + رمل بقواعد معروضة · القمر الآن في منزلة {MANSIONS[m.index]}</span>
    </form>
  );
}

function RecentAnalyses({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const list = [...data.analyses].sort((a, b) => b.at - a.at).slice(0, 3);
  if (!list.length) return null;
  return (
    <button onClick={() => go('experiments')} data-testid="recent-analyses" className="card w-full text-right transition hover:border-gold/40">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold"><History className="h-4 w-4 text-gold" />آخر التحليلات</div>
      <ul className="space-y-1">
        {list.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-line/15 px-3 py-1.5 text-[13px]">
            <span className="min-w-0 truncate">{a.question}</span>
            <span className="shrink-0 text-[11px] text-muted">{VERDICT_LABEL[a.verdict as Verdict] ?? a.verdict}</span>
          </li>
        ))}
      </ul>
    </button>
  );
}

function TodayRequests({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const goals = s.requests.goals as CategoryId[];
  if (!goals.length) return null;
  const place = placeOf(s);
  const mine = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad).list;
  const plan = dailyPlan(goals, place, s, Date.now(), mine).slice(0, 4);
  const t = (ms: number) => { const d = new Date(ms + place.tz * 3600000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  return (
    <button onClick={() => go('requests')} data-testid="today-requests" className="card w-full text-right transition hover:border-gold/40">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold"><Sparkles className="h-4 w-4 text-gold" />طلباتي اليوم</div>
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {plan.map((w) => (
          <li key={w.start} className="flex items-center justify-between gap-2 rounded-xl border border-line/15 px-3 py-1.5 text-[13px]">
            <span><span style={{ color: PLANETS[w.planet].color }}>{PLANETS[w.planet].glyph} {PLANETS[w.planet].name}</span> <span className="text-[11px] text-muted">{w.categories.map((c) => CATEGORY[c].title.split(' ')[0]).join('، ')}</span></span>
            <span dir="ltr" className="font-display text-gold">{t(w.start)}</span>
          </li>
        ))}
      </ul>
    </button>
  );
}

function useClock(tz: string) {
  const [t, setT] = useState(() => formatTime(tz));
  useEffect(() => {
    const id = window.setInterval(() => setT(formatTime(tz)), 1000);
    return () => window.clearInterval(id);
  }, [tz]);
  return t;
}

export function quoteOfDay(iso: string) {
  const start = Date.UTC(Number(iso.slice(0, 4)), 0, 0);
  const now = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8)));
  const doy = Math.floor((now - start) / 86400000);
  return QUOTES[doy % QUOTES.length];
}

export default function Dashboard({ go }: { go: (r: RouteId) => void }) {
  const { data, today } = useStore();
  const s = data.settings;
  const clock = useClock(s.timezone);
  const hour = nowParts(s.timezone).hour;
  const greeting = hour < 12 ? 'صباح الخير' : hour < 18 ? 'مساء النور' : 'مساء الخير';
  const daily = dailyCompletion(data, today);
  const week = weeklyCommitment(data, today);
  const month = monthlyCommitment(data, today);
  const cycle = activeCycle(data);
  const prog = programStatus(s.programStart, today);
  const symbolic = nextSymbolicDates(today, 3, s.birthDate);
  const growthMin = Math.floor(growthSeconds(data, today) / 60);
  const upcomingEvents = data.events.filter((e) => e.date >= today).sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? ''))).slice(0, 4);
  const cats: GoalCategory[] = ['career', 'finance', 'personal', 'knowledge'];

  let cycleBox;
  if (cycle) {
    const idx = Math.min(cycle.length, Math.max(0, cycleDayIndex(cycle, today)));
    const remaining = Math.max(0, diffDays(today, cycleEndDate(cycle)));
    cycleBox = (
      <>
        <ProgressRing value={(idx / cycle.length) * 100} size={128} color="rgb(var(--emerald))">
          <div className="font-display text-3xl font-bold" data-testid="cycle-remaining">{idx < 1 ? cycle.length : remaining}</div>
          <div className="text-[11px] text-muted">{idx < 1 ? 'تبدأ قريباً' : 'يوماً متبقياً'}</div>
        </ProgressRing>
        <div className="text-center text-xs text-muted">الدورة رقم {cycle.number} · {idx < 1 ? `تبدأ ${formatGregorian(cycle.startDate)}` : `اليوم ${idx} من ${cycle.length}`}</div>
      </>
    );
  } else {
    cycleBox = (
      <div className="flex flex-col items-center gap-2 py-3 text-center">
        <Flame className="h-10 w-10 text-gold" />
        <div className="text-sm text-muted">{prog.started ? 'لا توجد دورة نشطة حالياً' : `يبدأ البرنامج بعد ${prog.daysUntil} يوم`}</div>
        <button className="btn-gold" onClick={() => go('challenge')}>ابدأ دورة 33 يوماً</button>
      </div>
    );
  }

  return (
    <div className="stagger space-y-4">
      {/* البطاقة الترحيبية */}
      <section className="card relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-gold">{greeting}{s.userName ? `، ${s.userName}` : ''}</div>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{formatGregorian(today, { weekday: true })}</h1>
            <div className="mt-1 text-sm text-muted">{formatHijri(today)}</div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted">
              <span className="chip border-gold/30 text-gold">{prog.started ? `اليوم ${prog.dayNumber} في البرنامج` : `البرنامج يبدأ ${formatGregorian(s.programStart)}`}</span>
            </div>
          </div>
          <div className="text-left" dir="ltr">
            <div className="font-display text-4xl font-bold tabular-nums gold-text sm:text-5xl" data-testid="clock">{clock}</div>
            <div className="text-right text-[11px] text-muted">{s.timezone}</div>
          </div>
        </div>
        <div className="relative mt-4 flex items-start gap-3 rounded-2xl border border-gold/20 bg-gold/5 p-3">
          <Quote className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <p className="font-display text-base leading-relaxed" data-testid="quote">{quoteOfDay(today)}</p>
        </div>
      </section>

      <NowStrip go={go} />
      <AskBox go={go} />
      <RecentAnalyses go={go} />
      <TodayRequests go={go} />
      <NowAction compact go={go} />

      <ProfileCard />

      <NumberTiles onSelect={(k) => go(k)} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="إنجاز اليوم" icon={<TrendingUp className="h-5 w-5" />}>
          <div className="flex items-center gap-4">
            <ProgressRing value={daily.percent} size={128} color="rgb(var(--emerald))">
              <div className="font-display text-3xl font-bold" data-testid="daily-percent">{daily.percent}%</div>
              <div className="text-[11px] text-muted">اليوم</div>
            </ProgressRing>
            <ul className="flex-1 space-y-2 text-xs">
              {daily.items.map((i) => (
                <li key={i.label}>
                  <div className="mb-0.5 flex justify-between"><span>{i.label}</span><span className="text-muted">{Math.round((i.done / i.total) * 100)}%</span></div>
                  <Bar value={(i.done / i.total) * 100} color="bg-emerald" />
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="دورة 33 يوماً" icon={<Flame className="h-5 w-5" />} action={<button className="text-xs text-gold" onClick={() => go('challenge')}>فتح</button>}>
          <div className="flex flex-col items-center gap-2">{cycleBox}</div>
        </Card>

        <Card title="مستوى الالتزام" icon={<Sparkles className="h-5 w-5" />}>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="هذا الأسبوع" value={`${week}%`} accent="text-emerald" />
            <Stat label="هذا الشهر" value={`${month}%`} />
          </div>
          <button onClick={() => go('gift')} className="mt-3 flex w-full items-center justify-between rounded-2xl border border-line/15 bg-surface/40 p-3 text-right transition hover:border-gold/40">
            <span className="flex items-center gap-2 text-sm"><Gem className="h-4 w-4 text-gold" />تطوير الذات اليوم</span>
            <span className="font-display text-lg font-bold text-gold">{growthMin}/{s.growthTargetMinutes} د</span>
          </button>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="المهام القادمة" icon={<ListTodo className="h-5 w-5" />}>
          <TaskList mode="upcoming" limit={6} />
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <Card title="أقرب موعد رمزي" icon={<CalendarClock className="h-5 w-5" />} action={<button className="text-xs text-gold" onClick={() => go('calendar')}>التقويم</button>}>
            {symbolic[0] && (
              <div className="rounded-2xl border border-gold/25 bg-gold/5 p-3" data-testid="next-symbolic">
                <div className="flex items-center justify-between">
                  <div className="font-display text-lg font-bold">{symbolic[0].iso === today ? 'اليوم' : formatGregorian(symbolic[0].iso, { weekday: true })}</div>
                  <span className="chip border-gold/40 text-gold">{diffDays(today, symbolic[0].iso) === 0 ? 'الآن' : `بعد ${diffDays(today, symbolic[0].iso)} يوم`}</span>
                </div>
                <div className="mt-1 text-xs text-muted">{symbolic[0].reasons.join(' · ')}</div>
              </div>
            )}
            <ul className="mt-2 space-y-1 text-xs text-muted">
              {symbolic.slice(1).map((x) => <li key={x.iso} className="flex justify-between"><span>{formatGregorian(x.iso)}</span><span>{x.reasons[0]}</span></li>)}
            </ul>
            {upcomingEvents.length > 0 && (
              <>
                <div className="divider" />
                <div className="mb-1 flex items-center gap-1 text-xs font-bold"><CalendarDays className="h-3.5 w-3.5 text-gold" />المواعيد القادمة</div>
                <ul className="space-y-1 text-xs">
                  {upcomingEvents.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate"><span className="h-2 w-2 rounded-full" style={{ background: EVENT_META[e.kind].color }} />{e.title}</span>
                      <span className="shrink-0 text-muted">{formatGregorian(e.date)}{e.time ? ` · ${formatHM12(e.time)}` : ''}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card title="الأهداف الرئيسية" icon={<Target className="h-5 w-5" />} action={<button className="text-xs text-gold" onClick={() => go('luck')}>إدارة</button>}>
            <ul className="space-y-3">
              {cats.map((c) => {
                const goals = data.goals.filter((g) => g.category === c && !g.archived);
                const avg = goals.length ? Math.round(goals.reduce((a, g) => a + goalProgress(g), 0) / goals.length) : 0;
                return (
                  <li key={c}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-bold">{GOAL_META[c].label}</span>
                      <span className="text-muted">{goals.length ? `${goals[0].title.slice(0, 26)} · ${avg}%` : 'لم يُحدَّد بعد'}</span>
                    </div>
                    <Bar value={avg} color={avg >= 100 ? 'bg-emerald' : 'bg-gold'} />
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      <p className="px-2 text-center text-[11px] leading-relaxed text-muted">{SLOGAN} — {DISCLAIMER}</p>
    </div>
  );
}
