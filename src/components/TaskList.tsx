import { useState } from 'react';
import { Check, Plus, Trash2, Clock } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { uid } from '../lib/crypto';
import { formatGregorian, formatHM12 } from '../lib/dates';
import { PRIORITY_META } from '../lib/constants';
import type { Priority, Task } from '../lib/types';
import { Empty } from './ui';

export function TaskList({ mode = 'upcoming', limit, showAdd = true }: { mode?: 'today' | 'upcoming'; limit?: number; showAdd?: boolean }) {
  const { data, update, today } = useStore();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');

  let list = data.tasks.filter((t) => (mode === 'today' ? t.date === today : t.date >= today || (!t.done && t.date < today)));
  list = list.sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99'));
  const shown = limit ? list.slice(0, limit) : list;

  const add = () => {
    if (!title.trim()) return;
    const t: Task = { id: uid(), title: title.trim(), date: mode === 'today' ? today : date, time: time || undefined, done: false, priority, createdAt: Date.now() };
    update('tasks', (l) => [...l, t]);
    setTitle('');
    setTime('');
  };
  const toggle = (id: string) => update('tasks', (l) => l.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id: string) => update('tasks', (l) => l.filter((t) => t.id !== id));

  return (
    <div>
      {showAdd && (
        <form className="mb-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input aria-label="مهمة جديدة" className="input min-w-[10rem] flex-1" placeholder="أضف مهمة…" value={title} onChange={(e) => setTitle(e.target.value)} />
          {mode === 'upcoming' && <input aria-label="تاريخ المهمة" type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />}
          <input aria-label="وقت المهمة" type="time" className="input w-auto" value={time} onChange={(e) => setTime(e.target.value)} />
          <select aria-label="الأولوية" className="input w-auto" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {(Object.keys(PRIORITY_META) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_META[p].label}</option>)}
          </select>
          <button className="btn-gold" type="submit" aria-label="إضافة مهمة"><Plus className="h-4 w-4" /></button>
        </form>
      )}
      {shown.length === 0 ? (
        <Empty text={mode === 'today' ? 'لا مهام لليوم بعد. أضف أول مهمة.' : 'لا مهام قادمة.'} />
      ) : (
        <ul className="space-y-1.5">
          {shown.map((t) => (
            <li key={t.id} className="group flex items-center gap-3 rounded-2xl border border-line/10 bg-surface/30 px-3 py-2 transition hover:border-gold/30">
              <button onClick={() => toggle(t.id)} aria-label={t.done ? 'إلغاء الإنجاز' : 'تم الإنجاز'}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${t.done ? 'border-emerald bg-emerald text-white' : 'border-gold/50 hover:bg-gold/10'}`}>
                {t.done && <Check className="h-4 w-4" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className={`truncate text-sm font-medium ${t.done ? 'text-muted line-through' : ''}`}>{t.title}</div>
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  {t.date !== today && <span className={t.date < today && !t.done ? 'text-danger' : ''}>{formatGregorian(t.date)}</span>}
                  {t.time && <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />{formatHM12(t.time)}</span>}
                </div>
              </div>
              <span className={`chip ${PRIORITY_META[t.priority].cls}`}>{PRIORITY_META[t.priority].label}</span>
              <button className="icon-btn h-7 w-7 opacity-60 group-hover:opacity-100" onClick={() => remove(t.id)} aria-label="حذف المهمة"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
