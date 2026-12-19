import { useState } from 'react';
import { Briefcase, Brain, Check, ClipboardCheck, Coins, Pencil, Plus, Trash2, User, CalendarDays, ChevronDown, ChevronUp, ListTodo } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Bar, Card, Empty, Field, Modal, PageHeader, ProgressRing } from '../components/ui';
import { TaskList } from '../components/TaskList';
import { GOAL_META, PRIORITY_META } from '../lib/constants';
import { uid } from '../lib/crypto';
import { addDays, diffDays, formatGregorian } from '../lib/dates';
import { goalProgress } from '../lib/stats';
import type { DailyReview, Goal, GoalCategory, Priority, SubTask } from '../lib/types';

const CATS: GoalCategory[] = ['career', 'finance', 'personal', 'knowledge'];
const ICON: Record<GoalCategory, typeof Briefcase> = { career: Briefcase, finance: Coins, personal: User, knowledge: Brain };

export default function Luck4() {
  const { data, update } = useStore();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const saveGoal = (g: Goal) => {
    update('goals', (l) => (l.some((x) => x.id === g.id) ? l.map((x) => (x.id === g.id ? g : x)) : [...l, g]));
    setEditing(null);
  };
  const newGoal = (category: GoalCategory): Goal => ({ id: uid(), category, title: '', description: '', priority: 'high', subtasks: [], createdAt: Date.now(), manualProgress: 0 });

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="رقم الحظ · 4" title="التنظيم والانضباط والإنجاز" subtitle="أربعة أهداف رئيسية واضحة — مهني، مالي، شخصي، معرفي — مع مهام فرعية وأولويات ومواعيد ونسبة إنجاز، ومراجعة يومية."
        actions={<button className="btn-ghost" onClick={() => setShowArchived(!showArchived)}>{showArchived ? 'إخفاء المؤرشفة' : 'عرض المؤرشفة'}</button>} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CATS.map((c, i) => {
          const Icon = ICON[c];
          const goals = data.goals.filter((g) => g.category === c && (showArchived || !g.archived));
          return (
            <Card key={c} title={<><span className="num3d text-2xl" style={{ transform: 'none' }}>{i + 1}</span> {GOAL_META[c].label}</>} icon={<Icon className="h-5 w-5" />}
              action={<button className="btn-ghost px-3 py-1.5" onClick={() => setEditing(newGoal(c))} aria-label={`إضافة ${GOAL_META[c].label}`}><Plus className="h-4 w-4" />هدف</button>}>
              <p className="-mt-1 mb-3 text-xs text-muted">{GOAL_META[c].hint}</p>
              {goals.length === 0 ? (
                <Empty text="لم تحدد هدفاً بعد." action={<button className="btn-gold" onClick={() => setEditing(newGoal(c))}><Plus className="h-4 w-4" />حدّد هدفك</button>} />
              ) : (
                <div className="space-y-3">{goals.map((g) => <GoalCard key={g.id} goal={g} onEdit={() => setEditing(g)} />)}</div>
              )}
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="مهام اليوم" icon={<ListTodo className="h-5 w-5" />}><TaskList mode="today" /></Card>
        <DailyReviewCard />
      </div>

      <GoalModal goal={editing} onClose={() => setEditing(null)} onSave={saveGoal} />
    </div>
  );
}

function GoalCard({ goal, onEdit }: { goal: Goal; onEdit: () => void }) {
  const { update, today } = useStore();
  const [open, setOpen] = useState(true);
  const [sub, setSub] = useState('');
  const [subPriority, setSubPriority] = useState<Priority>('medium');
  const [subDue, setSubDue] = useState('');
  const p = goalProgress(goal);
  const set = (fn: (g: Goal) => Goal) => update('goals', (l) => l.map((x) => (x.id === goal.id ? fn(x) : x)));
  const addSub = () => {
    if (!sub.trim()) return;
    const s: SubTask = { id: uid(), title: sub.trim(), done: false, priority: subPriority, dueDate: subDue || undefined };
    set((g) => ({ ...g, subtasks: [...g.subtasks, s] }));
    setSub('');
    setSubDue('');
  };
  const days = goal.dueDate ? diffDays(today, goal.dueDate) : null;
  const order = { high: 0, medium: 1, low: 2 };
  const subs = [...goal.subtasks].sort((a, b) => Number(a.done) - Number(b.done) || order[a.priority] - order[b.priority]);

  return (
    <div className={`rounded-2xl border bg-surface/40 p-3 ${goal.archived ? 'border-line/10 opacity-60' : 'border-line/15'}`} data-testid="goal-card">
      <div className="flex items-start gap-3">
        <ProgressRing value={p} size={58} stroke={6} color={p >= 100 ? 'rgb(var(--emerald))' : 'rgb(var(--gold))'}><span className="text-xs font-bold">{p}%</span></ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold leading-snug">{goal.title}</h3>
            <div className="flex shrink-0">
              <button className="icon-btn h-8 w-8" onClick={onEdit} aria-label="تعديل الهدف"><Pencil className="h-4 w-4" /></button>
              <button className="icon-btn h-8 w-8" onClick={() => setOpen(!open)} aria-label="طي/فتح">{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
            </div>
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
            <span className={`chip ${PRIORITY_META[goal.priority].cls}`}>أولوية {PRIORITY_META[goal.priority].label}</span>
            {goal.dueDate && <span className={`chip border-line/20 ${days !== null && days < 0 && p < 100 ? 'text-danger' : 'text-muted'}`}><CalendarDays className="h-3 w-3" />{formatGregorian(goal.dueDate)}{days !== null && days >= 0 ? ` · ${days} يوم` : ''}</span>}
            {goal.archived && <span className="chip border-line/20 text-muted">مؤرشف</span>}
          </div>
        </div>
      </div>
      {open && (
        <div className="mt-3">
          {goal.description && <p className="mb-2 whitespace-pre-wrap text-xs text-muted">{goal.description}</p>}
          {goal.subtasks.length === 0 && (
            <div className="mb-2">
              <div className="label">نسبة الإنجاز اليدوية (أو أضف مهاماً فرعية لحسابها تلقائياً)</div>
              <input aria-label="نسبة الإنجاز" className="range" type="range" min={0} max={100} step={5} value={goal.manualProgress ?? 0} onChange={(e) => set((g) => ({ ...g, manualProgress: Number(e.target.value) }))} />
            </div>
          )}
          <ul className="space-y-1">
            {subs.map((s) => (
              <li key={s.id} className="group flex items-center gap-2 text-sm">
                <button onClick={() => set((g) => ({ ...g, subtasks: g.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) }))}
                  aria-label={s.done ? 'إلغاء الإنجاز' : 'إنجاز المهمة الفرعية'}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${s.done ? 'border-emerald bg-emerald text-white' : 'border-gold/50'}`}>{s.done && <Check className="h-3.5 w-3.5" />}</button>
                <span className={`flex-1 truncate ${s.done ? 'text-muted line-through' : ''}`}>{s.title}</span>
                {s.dueDate && <span className="text-[10px] text-muted">{formatGregorian(s.dueDate)}</span>}
                <span className={`chip ${PRIORITY_META[s.priority].cls}`}>{PRIORITY_META[s.priority].label}</span>
                <button className="icon-btn h-6 w-6 opacity-50 group-hover:opacity-100" onClick={() => set((g) => ({ ...g, subtasks: g.subtasks.filter((x) => x.id !== s.id) }))} aria-label="حذف المهمة الفرعية"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
          <form className="mt-2 flex flex-wrap gap-1.5" onSubmit={(e) => { e.preventDefault(); addSub(); }}>
            <input aria-label="مهمة فرعية جديدة" className="input min-w-[8rem] flex-1 py-2" placeholder="مهمة فرعية…" value={sub} onChange={(e) => setSub(e.target.value)} />
            <select aria-label="أولوية المهمة الفرعية" className="input w-auto py-2" value={subPriority} onChange={(e) => setSubPriority(e.target.value as Priority)}>
              {(Object.keys(PRIORITY_META) as Priority[]).map((x) => <option key={x} value={x}>{PRIORITY_META[x].label}</option>)}
            </select>
            <input aria-label="موعد المهمة الفرعية" type="date" className="input w-auto py-2" value={subDue} onChange={(e) => setSubDue(e.target.value)} />
            <button className="btn-ghost px-3 py-2" type="submit" aria-label="إضافة مهمة فرعية"><Plus className="h-4 w-4" /></button>
          </form>
          <div className="mt-2"><Bar value={p} color={p >= 100 ? 'bg-emerald' : 'bg-gold'} /></div>
        </div>
      )}
    </div>
  );
}

function GoalModal({ goal, onClose, onSave }: { goal: Goal | null; onClose: () => void; onSave: (g: Goal) => void }) {
  const { update } = useStore();
  const [f, setF] = useState<Goal | null>(goal);
  if (goal && (!f || f.id !== goal.id)) setF(goal);
  if (!goal || !f) return null;
  const isNew = !goal.title;
  return (
    <Modal open onClose={onClose} title={isNew ? `هدف جديد — ${GOAL_META[goal.category].label}` : 'تعديل الهدف'}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (f.title.trim()) onSave({ ...f, title: f.title.trim() }); }}>
        <Field label="عنوان الهدف"><input className="input" required autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="هدف محدد وقابل للقياس" /></Field>
        <Field label="الوصف / معيار النجاح"><textarea className="input min-h-[80px]" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="المجال">
            <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as GoalCategory })}>
              {CATS.map((c) => <option key={c} value={c}>{GOAL_META[c].label}</option>)}
            </select>
          </Field>
          <Field label="الأولوية">
            <select className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}>
              {(Object.keys(PRIORITY_META) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_META[p].label}</option>)}
            </select>
          </Field>
          <Field label="الموعد النهائي"><input type="date" className="input" value={f.dueDate ?? ''} onChange={(e) => setF({ ...f, dueDate: e.target.value || undefined })} /></Field>
          <Field label="الحالة">
            <select className="input" value={f.archived ? '1' : '0'} onChange={(e) => setF({ ...f, archived: e.target.value === '1' })}>
              <option value="0">نشط</option><option value="1">مؤرشف</option>
            </select>
          </Field>
        </div>
        <div className="flex flex-wrap justify-between gap-2 pt-2">
          {!isNew ? <button type="button" className="btn-danger" onClick={() => { if (confirm('حذف الهدف نهائياً؟')) { update('goals', (l) => l.filter((x) => x.id !== goal.id)); onClose(); } }}><Trash2 className="h-4 w-4" />حذف</button> : <span />}
          <div className="flex gap-2"><button type="button" className="btn-ghost" onClick={onClose}>إلغاء</button><button className="btn-gold" type="submit">حفظ</button></div>
        </div>
      </form>
    </Modal>
  );
}

function DailyReviewCard() {
  const { data, update, today } = useStore();
  const toast = useToast();
  const [date, setDate] = useState(today);
  const r = data.reviews.find((x) => x.date === date);
  const val: DailyReview = r ?? { date, achievements: '', challenges: '', expenses: '', decisions: '', score: 5, updatedAt: 0 };
  const set = (patch: Partial<DailyReview>) => update('reviews', (l) => {
    const next = { ...val, ...patch, date, updatedAt: Date.now() };
    return l.some((x) => x.date === date) ? l.map((x) => (x.date === date ? next : x)) : [...l, next];
  });
  const fields: { k: keyof DailyReview; label: string; ph: string }[] = [
    { k: 'achievements', label: 'الإنجازات', ph: 'ما الذي أنجزته اليوم؟' },
    { k: 'challenges', label: 'التحديات', ph: 'ما الذي واجهته وكيف تعاملت معه؟' },
    { k: 'expenses', label: 'المصروفات', ph: 'أهم المصروفات اليوم (للتفصيل استخدم السجل المالي)' },
    { k: 'decisions', label: 'القرارات', ph: 'قرارات اتخذتها أو تحتاج لاتخاذها' }
  ];
  return (
    <Card title="المراجعة اليومية" icon={<ClipboardCheck className="h-5 w-5" />}
      action={<input aria-label="تاريخ المراجعة" type="date" className="input w-auto py-1.5" value={date} max={addDays(today, 0)} onChange={(e) => e.target.value && setDate(e.target.value)} />}>
      <div className="space-y-2">
        {fields.map((f) => (
          <Field key={f.k} label={f.label}>
            <textarea className="input min-h-[58px]" placeholder={f.ph} value={String(val[f.k] ?? '')} onChange={(e) => set({ [f.k]: e.target.value } as Partial<DailyReview>)} />
          </Field>
        ))}
        <Field label={`تقييمك لليوم: ${val.score}/10`}><input className="range" type="range" min={0} max={10} value={val.score} onChange={(e) => set({ score: Number(e.target.value) })} /></Field>
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>{r ? 'محفوظة تلقائياً' : 'تُحفظ تلقائياً عند الكتابة'}</span>
          <button className="btn-gold" onClick={() => { set({}); toast({ kind: 'success', title: 'تم حفظ المراجعة اليومية' }); }}>حفظ المراجعة</button>
        </div>
      </div>
    </Card>
  );
}
