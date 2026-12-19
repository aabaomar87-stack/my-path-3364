import { useState } from 'react';
import { Award, Check, Flame, History, ListChecks, Plus, Trash2, Trophy, X, PlayCircle, FileText } from 'lucide-react';
import { Bar as RBar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Bar, Card, Empty, Field, Modal, PageHeader, ProgressRing, Stat, Toggle } from '../components/ui';
import { DEFAULT_HABITS } from '../lib/constants';
import { uid } from '../lib/crypto';
import { diffDays, formatGregorian, formatShort } from '../lib/dates';
import { activeCycle, cycleDates, cycleDayIndex, cycleDayScore, cycleEndDate, cycleReport, cycleStreaks, isCommittedDay } from '../lib/stats';
import type { Cycle, CycleDay } from '../lib/types';
import { tooltipStyle } from './Life6';

const emptyDay = (): CycleDay => ({ habits: [], committed: false, success: '', challenge: '', mood: 0 });

export default function Challenge() {
  const { data } = useStore();
  const cycle = activeCycle(data);
  const past = data.cycles.filter((c) => c.status === 'completed').sort((a, b) => b.number - a.number);
  const [report, setReport] = useState<Cycle | null>(null);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="برنامج 33 يوماً" title="تحدٍّ متجدد لبناء العادات" subtitle="التزام يومي، تسجيل العادات والنجاحات والتحديات، سلاسل الالتزام، ومقارنة بين بداية الدورة ونهايتها مع تقرير نهائي." />
      {cycle ? <ActiveCycle cycle={cycle} onReport={setReport} /> : <StartCycle />}

      <Card title="سجل الدورات السابقة" icon={<History className="h-5 w-5" />}>
        {past.length === 0 ? <Empty text="لا توجد دورات مكتملة بعد. تُحفظ كل دورة هنا بعد انتهائها." /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((c) => {
              const r = cycleReport(c, c.completedAt ?? cycleEndDate(c));
              return (
                <button key={c.id} onClick={() => setReport(c)} className="rounded-2xl border border-line/15 bg-surface/40 p-3 text-right transition hover:border-gold/40">
                  <div className="flex items-center justify-between"><span className="font-display text-lg font-bold">الدورة {c.number}</span><Trophy className="h-5 w-5 text-gold" /></div>
                  <div className="text-[11px] text-muted">{formatShort(c.startDate)} ← {formatShort(cycleEndDate(c))}</div>
                  <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px]">
                    <div><div className="font-display text-lg font-bold text-emerald">{r.commitmentRate}%</div>التزام</div>
                    <div><div className="font-display text-lg font-bold text-gold">{r.bestStreak}</div>أفضل سلسلة</div>
                    <div><div className="font-display text-lg font-bold">{r.avgScore}%</div>متوسط</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <ReportModal cycle={report} onClose={() => setReport(null)} />
    </div>
  );
}

function StartCycle() {
  const { data, update, today } = useStore();
  const toast = useToast();
  const last = [...data.cycles].sort((a, b) => b.number - a.number)[0];
  const defaultStart = data.cycles.length === 0 && data.settings.programStart > today ? data.settings.programStart : today;
  const [start, setStart] = useState(defaultStart);
  const [intention, setIntention] = useState('');
  const [habits, setHabits] = useState<string[]>(last ? last.habits.map((h) => h.name) : DEFAULT_HABITS);
  const [newHabit, setNewHabit] = useState('');

  const begin = () => {
    const list = habits.map((h) => h.trim()).filter(Boolean);
    if (!list.length) return;
    const c: Cycle = {
      id: uid(), number: (last?.number ?? 0) + 1, startDate: start, length: 33,
      habits: list.map((name) => ({ id: uid(), name })), days: {}, intention, status: 'active'
    };
    update('cycles', (l) => [...l, c]);
    toast({ kind: 'success', title: `بدأت الدورة رقم ${c.number}`, body: `من ${formatGregorian(start)} لمدة 33 يوماً` });
  };

  return (
    <Card title={last ? 'ابدأ دورة جديدة' : 'ابدأ أول دورة 33 يوماً'} icon={<PlayCircle className="h-5 w-5" />}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Field label="تاريخ البداية"><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <div className="text-xs text-muted">تنتهي الدورة في {formatGregorian(cycleEndDate({ startDate: start, length: 33 } as Cycle))}</div>
          <Field label="نيّتي وهدفي من هذه الدورة"><textarea className="input min-h-[90px]" value={intention} onChange={(e) => setIntention(e.target.value)} placeholder="مثال: بناء عادة التعلم اليومي والانضباط المالي" /></Field>
        </div>
        <div>
          <div className="label">العادات اليومية للدورة</div>
          <ul className="space-y-1.5">
            {habits.map((h, i) => (
              <li key={i} className="flex gap-2">
                <input aria-label={`العادة ${i + 1}`} className="input py-2" value={h} onChange={(e) => setHabits(habits.map((x, j) => (j === i ? e.target.value : x)))} />
                <button className="icon-btn" onClick={() => setHabits(habits.filter((_, j) => j !== i))} aria-label="حذف العادة"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newHabit.trim()) { setHabits([...habits, newHabit.trim()]); setNewHabit(''); } }}>
            <input aria-label="عادة جديدة" className="input py-2" placeholder="عادة جديدة…" value={newHabit} onChange={(e) => setNewHabit(e.target.value)} />
            <button className="btn-ghost" type="submit" aria-label="إضافة عادة"><Plus className="h-4 w-4" /></button>
          </form>
        </div>
      </div>
      <div className="mt-4 flex justify-end"><button className="btn-gold" onClick={begin} data-testid="start-cycle"><Flame className="h-4 w-4" />ابدأ الدورة</button></div>
    </Card>
  );
}

function ActiveCycle({ cycle, onReport }: { cycle: Cycle; onReport: (c: Cycle) => void }) {
  const { update, today } = useStore();
  const toast = useToast();
  const dates = cycleDates(cycle);
  const end = cycleEndDate(cycle);
  const idx = cycleDayIndex(cycle, today);
  const notStarted = idx < 1;
  const finished = today > end;
  const [sel, setSel] = useState(() => (notStarted ? cycle.startDate : finished ? end : today));
  const [newHabit, setNewHabit] = useState('');
  const [closing, setClosing] = useState(false);
  const [reflection, setReflection] = useState('');
  const streak = cycleStreaks(cycle, today);
  const rep = cycleReport(cycle, today);
  const day = cycle.days[sel] ?? emptyDay();
  const canEdit = sel <= today;

  const setCycle = (fn: (c: Cycle) => Cycle) => update('cycles', (l) => l.map((c) => (c.id === cycle.id ? fn(c) : c)));
  const setDay = (patch: Partial<CycleDay>) => setCycle((c) => ({ ...c, days: { ...c.days, [sel]: { ...(c.days[sel] ?? emptyDay()), ...patch } } }));
  const toggleHabit = (hid: string) => setDay({ habits: day.habits.includes(hid) ? day.habits.filter((h) => h !== hid) : [...day.habits, hid] });

  const complete = () => {
    setCycle((c) => ({ ...c, status: 'completed', completedAt: today < end ? today : end, finalReflection: reflection }));
    toast({ kind: 'success', title: `اكتملت الدورة رقم ${cycle.number}`, body: 'تم حفظ التقرير النهائي في السجل.' });
    onReport({ ...cycle, status: 'completed', completedAt: today < end ? today : end, finalReflection: reflection });
    setClosing(false);
  };

  return (
    <>
      {finished && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-emerald/40">
          <div className="flex items-center gap-3"><Award className="h-8 w-8 text-emerald" /><div><div className="font-bold">انتهت أيام الدورة رقم {cycle.number}!</div><div className="text-xs text-muted">اعرض التقرير النهائي وأغلق الدورة لتبدأ دورة جديدة مع الاحتفاظ بالسجلات.</div></div></div>
          <button className="btn-emerald" onClick={() => setClosing(true)}>التقرير النهائي وإغلاق الدورة</button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title={`الدورة رقم ${cycle.number}`} icon={<Flame className="h-5 w-5" />}>
          <div className="flex flex-col items-center gap-2">
            <ProgressRing value={notStarted ? 0 : (Math.min(idx, 33) / cycle.length) * 100} size={150} stroke={12} color="rgb(var(--emerald))">
              <div className="font-display text-4xl font-bold" data-testid="cycle-day">{notStarted ? 0 : Math.min(idx, cycle.length)}</div>
              <div className="text-[11px] text-muted">من {cycle.length} يوماً</div>
            </ProgressRing>
            <div className="text-center text-xs text-muted">
              {notStarted ? `تبدأ بعد ${-idx + 1} يوم (${formatGregorian(cycle.startDate)})` : finished ? 'اكتملت الأيام' : `متبقٍ ${diffDays(today, end)} يوماً · تنتهي ${formatGregorian(end)}`}
            </div>
            {cycle.intention && <div className="w-full rounded-xl border border-gold/20 bg-gold/5 p-2 text-center text-xs">{cycle.intention}</div>}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="السلسلة الحالية" value={streak.current} accent="text-emerald" />
            <Stat label="أفضل سلسلة" value={streak.best} />
            <Stat label="الالتزام" value={`${rep.commitmentRate}%`} />
          </div>
          <div className="mt-3 flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => onReport(cycle)}><FileText className="h-4 w-4" />تقرير مرحلي</button>
            {!finished && <button className="btn-ghost" onClick={() => setClosing(true)}>إنهاء مبكر</button>}
          </div>
        </Card>

        <Card className="lg:col-span-2" title="خريطة الأيام الـ 33" icon={<ListChecks className="h-5 w-5" />}>
          <div className="grid grid-cols-11 gap-1.5" data-testid="cycle-grid">
            {dates.map((d, i) => {
              const score = cycleDayScore(cycle, d);
              const committed = isCommittedDay(cycle, d);
              const future = d > today;
              return (
                <button key={d} onClick={() => setSel(d)} disabled={future} title={formatGregorian(d)}
                  className={`relative flex aspect-square items-center justify-center rounded-lg border text-[11px] font-bold transition
                    ${d === sel ? 'ring-2 ring-gold' : ''} ${future ? 'border-line/10 text-muted/50' : committed ? 'border-emerald/50 text-white' : 'border-line/20'}
                    ${d === today ? 'outline outline-1 outline-offset-2 outline-gold' : ''}`}
                  style={!future && score > 0 ? { background: `rgb(var(--emerald) / ${0.18 + (score / 100) * 0.75})` } : undefined}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="divider" />
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold">تسجيل يوم {dates.indexOf(sel) + 1} · <span className="text-sm font-normal text-muted">{formatGregorian(sel, { weekday: true })}</span></div>
            <span className="chip border-emerald/40 text-emerald">{cycleDayScore(cycle, sel)}%</span>
          </div>
          {!canEdit ? <div className="text-sm text-muted">لا يمكن تسجيل يوم مستقبلي.</div> : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <ul className="space-y-1.5">
                  {cycle.habits.map((h) => {
                    const on = day.habits.includes(h.id);
                    return (
                      <li key={h.id} className="group flex items-center gap-2">
                        <button onClick={() => toggleHabit(h.id)} className={`flex flex-1 items-center gap-2 rounded-xl border px-3 py-2 text-right text-sm transition ${on ? 'border-emerald/50 bg-emerald/10' : 'border-line/15 hover:border-gold/40'}`}>
                          <span className={`flex h-5 w-5 items-center justify-center rounded-md border-2 ${on ? 'border-emerald bg-emerald text-white' : 'border-gold/50'}`}>{on && <Check className="h-3.5 w-3.5" />}</span>{h.name}
                        </button>
                        <button className="icon-btn h-7 w-7 opacity-40 group-hover:opacity-100" onClick={() => { if (confirm(`حذف عادة "${h.name}" من الدورة؟`)) setCycle((c) => ({ ...c, habits: c.habits.filter((x) => x.id !== h.id) })); }} aria-label="حذف العادة"><Trash2 className="h-3.5 w-3.5" /></button>
                      </li>
                    );
                  })}
                </ul>
                <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newHabit.trim()) { setCycle((c) => ({ ...c, habits: [...c.habits, { id: uid(), name: newHabit.trim() }] })); setNewHabit(''); } }}>
                  <input aria-label="إضافة عادة للدورة" className="input py-2" placeholder="إضافة عادة…" value={newHabit} onChange={(e) => setNewHabit(e.target.value)} />
                  <button className="btn-ghost" type="submit" aria-label="إضافة"><Plus className="h-4 w-4" /></button>
                </form>
                <label className="mt-3 flex items-center justify-between rounded-xl border border-line/15 px-3 py-2 text-sm">
                  التزمت اليوم بالبرنامج
                  <Toggle checked={day.committed} onChange={(v) => setDay({ committed: v })} label="التزمت اليوم" />
                </label>
              </div>
              <div className="space-y-2">
                <Field label="نجاح اليوم"><textarea className="input min-h-[60px]" value={day.success} onChange={(e) => setDay({ success: e.target.value })} placeholder="ما الذي نجحت فيه؟" /></Field>
                <Field label="تحدٍّ أو إخفاق"><textarea className="input min-h-[60px]" value={day.challenge} onChange={(e) => setDay({ challenge: e.target.value })} placeholder="ما الذي لم يسر كما خططت؟ وماذا تتعلم؟" /></Field>
                <Field label={`المزاج والطاقة: ${day.mood || '—'}/10`}><input className="range" type="range" min={0} max={10} value={day.mood} onChange={(e) => setDay({ mood: Number(e.target.value) })} /></Field>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal open={closing} onClose={() => setClosing(false)} title={`إغلاق الدورة رقم ${cycle.number}`}>
        <ReportBody cycle={cycle} asOf={today} />
        <Field label="تأملك الختامي للدورة" className="mt-3"><textarea className="input min-h-[90px]" value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="ما أهم ما تعلمته؟ ماذا ستغيّر في الدورة القادمة؟" /></Field>
        <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setClosing(false)}>إلغاء</button><button className="btn-emerald" onClick={complete} data-testid="complete-cycle">حفظ التقرير وإغلاق الدورة</button></div>
      </Modal>
    </>
  );
}

function ReportBody({ cycle, asOf }: { cycle: Cycle; asOf: string }) {
  const r = cycleReport(cycle, asOf);
  const cmp = [{ name: 'الأسبوع الأول', value: r.firstWeekAvg }, { name: 'الأسبوع الأخير', value: r.lastWeekAvg }];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="أيام مسجّلة" value={`${r.elapsedDays}/${cycle.length}`} />
        <Stat label="أيام الالتزام" value={r.committedDays} accent="text-emerald" />
        <Stat label="نسبة الالتزام" value={`${r.commitmentRate}%`} accent="text-emerald" />
        <Stat label="أفضل سلسلة" value={r.bestStreak} />
        <Stat label="متوسط الإنجاز" value={`${r.avgScore}%`} />
        <Stat label="التحسّن" value={`${r.improvement > 0 ? '+' : ''}${r.improvement}%`} accent={r.improvement >= 0 ? 'text-emerald' : 'text-danger'} />
        <Stat label="نجاحات / تحديات" value={`${r.successes} / ${r.challenges}`} />
        <Stat label="متوسط المزاج" value={r.avgMood || '—'} />
      </div>
      <div>
        <div className="mb-1 text-sm font-bold">مقارنة البداية بالنهاية</div>
        <div className="h-40" dir="ltr">
          <ResponsiveContainer>
            <BarChart data={cmp} layout="vertical" margin={{ left: 10, right: 10 }}>
              <CartesianGrid stroke="rgb(var(--line) / .12)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={90} orientation="right" tick={{ fill: 'rgb(var(--ink))', fontSize: 12, fontFamily: 'Tajawal' }} />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'متوسط الإنجاز']} />
              <RBar dataKey="value" fill="rgb(var(--gold))" radius={[6, 6, 6, 6]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div>
        <div className="mb-1 text-sm font-bold">الالتزام بكل عادة</div>
        <ul className="space-y-1.5">
          {r.habitRates.map((h) => (
            <li key={h.name} className="text-xs"><div className="mb-0.5 flex justify-between"><span>{h.name}</span><span className="text-muted">{h.rate}%</span></div><Bar value={h.rate} color="bg-emerald" /></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ReportModal({ cycle, onClose }: { cycle: Cycle | null; onClose: () => void }) {
  const { today } = useStore();
  if (!cycle) return null;
  const asOf = cycle.completedAt ?? today;
  const successes = Object.entries(cycle.days).filter(([, d]) => d.success.trim()).sort();
  const challenges = Object.entries(cycle.days).filter(([, d]) => d.challenge.trim()).sort();
  return (
    <Modal open onClose={onClose} wide title={`${cycle.status === 'completed' ? 'التقرير النهائي' : 'تقرير مرحلي'} — الدورة ${cycle.number}`}>
      <div className="mb-3 text-xs text-muted">{formatGregorian(cycle.startDate)} ← {formatGregorian(cycleEndDate(cycle))}{cycle.intention ? ` · ${cycle.intention}` : ''}</div>
      <ReportBody cycle={cycle} asOf={asOf} />
      {cycle.finalReflection && <div className="mt-3 rounded-xl border border-gold/25 bg-gold/5 p-3 text-sm"><b>التأمل الختامي: </b>{cycle.finalReflection}</div>}
      {(successes.length > 0 || challenges.length > 0) && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 text-xs">
          <div><div className="mb-1 font-bold text-emerald">النجاحات</div><ul className="space-y-1">{successes.map(([d, x]) => <li key={d}><span className="text-muted">{formatShort(d)}: </span>{x.success}</li>)}</ul></div>
          <div><div className="mb-1 font-bold text-danger">التحديات</div><ul className="space-y-1">{challenges.map(([d, x]) => <li key={d}><span className="text-muted">{formatShort(d)}: </span>{x.challenge}</li>)}</ul></div>
        </div>
      )}
    </Modal>
  );
}
