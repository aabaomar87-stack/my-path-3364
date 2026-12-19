import { useState } from 'react';
import { BookOpen, Crown, Gem, GraduationCap, Lightbulb, Pencil, Plane, Plus, Trash2, Trophy, TrendingUp, Award, Timer } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { TimerCard } from '../components/TimerCard';
import { Bar, Card, Empty, Field, Modal, PageHeader, Stat, Tabs } from '../components/ui';
import { GROWTH_META } from '../lib/constants';
import { uid } from '../lib/crypto';
import { addDays, formatGregorian, minutesLabel, startOfWeek } from '../lib/dates';
import { growthSeconds } from '../lib/stats';
import type { GrowthItem, GrowthKind } from '../lib/types';

const ICONS: Record<GrowthKind, typeof Gem> = {
  reading: BookOpen, leadership: Crown, finance: TrendingUp, aviation: Plane,
  academic: GraduationCap, idea: Lightbulb, course: Award, achievement: Trophy
};
const KINDS = Object.keys(GROWTH_META) as GrowthKind[];
const STATUS = { planned: 'مخطط', active: 'قيد التنفيذ', done: 'مكتمل' } as const;

export default function Gift33() {
  const { data, update, today } = useStore();
  const toast = useToast();
  const [kind, setKind] = useState<GrowthKind>('reading');
  const [editing, setEditing] = useState<GrowthItem | null>(null);
  const target = data.settings.growthTargetMinutes;

  const weekStart = startOfWeek(today);
  const weekSec = data.sessions.filter((s) => s.type === 'growth' && s.date >= weekStart && s.date <= today).reduce((a, s) => a + s.seconds, 0);
  const allSec = data.sessions.filter((s) => s.type === 'growth').reduce((a, s) => a + s.seconds, 0);
  let streak = 0;
  for (let d = growthSeconds(data, today) >= target * 60 ? today : addDays(today, -1); growthSeconds(data, d) >= target * 60; d = addDays(d, -1)) streak++;

  const items = data.growth.filter((g) => g.kind === kind).sort((a, b) => b.createdAt - a.createdAt);
  const todaySessions = data.sessions.filter((s) => s.type === 'growth' && s.date === today);

  const save = (item: GrowthItem) => {
    update('growth', (l) => (l.some((x) => x.id === item.id) ? l.map((x) => (x.id === item.id ? item : x)) : [...l, item]));
    setEditing(null);
    toast({ kind: 'success', title: 'تم الحفظ' });
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="رقم الهبة · 33" title="تطوير القدرات والمواهب والمعرفة" subtitle="33 دقيقة يومياً للاستثمار في نفسك: قراءة، قيادة، معرفة مالية، طيران، تخطيط أكاديمي، أفكار ومشاريع." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <TimerCard
            id="growth" title="مؤقت 33 دقيقة" icon={<Timer className="h-5 w-5" />} minutes={target}
            doneSeconds={growthSeconds(data, today)} targetSeconds={target * 60} color="rgb(var(--gold))"
            optionLabel="مجال الجلسة" options={[{ value: 'general', label: 'عام' }, ...KINDS.map((k) => ({ value: k, label: GROWTH_META[k].label }))]}
            onSession={(seconds, completed, meta) => {
              update('sessions', (l) => [...l, { id: uid(), type: 'growth', date: today, seconds, completed, focus: (meta?.focus as GrowthKind) ?? 'general', createdAt: Date.now() }]);
              toast({ kind: 'success', title: completed ? 'أحسنت! أكملت جلسة 33 دقيقة' : 'تم حفظ الجلسة', body: minutesLabel(seconds) });
            }}
            note="يعمل المؤقت حتى عند تبديل التبويب أو إعادة فتح التطبيق، ويُحفظ الوقت تلقائياً عند الانتهاء."
          />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:col-span-2 lg:grid-cols-2">
          <Stat label="اليوم" value={minutesLabel(growthSeconds(data, today))} sub={`الهدف ${target} د`} />
          <Stat label="هذا الأسبوع" value={minutesLabel(weekSec)} sub={`الهدف ${target * 7} د`} />
          <Stat label="سلسلة الأيام المكتملة" value={streak} sub="يوم متتالٍ" accent="text-emerald" />
          <Stat label="إجمالي التعلّم" value={minutesLabel(allSec)} />
          <div className="col-span-2 rounded-2xl border border-line/15 bg-surface/40 p-3">
            <div className="mb-2 text-xs font-bold">جلسات اليوم</div>
            {todaySessions.length === 0 ? <div className="text-xs text-muted">لا جلسات بعد.</div> : (
              <ul className="space-y-1 text-xs">
                {todaySessions.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span>{s.focus && s.focus !== 'general' ? GROWTH_META[s.focus].label : 'عام'}</span>
                    <span className={s.completed ? 'text-emerald' : 'text-muted'}>{minutesLabel(s.seconds)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <Tabs value={kind} onChange={setKind} tabs={KINDS.map((k) => {
        const Icon = ICONS[k];
        return { id: k, label: GROWTH_META[k].label, icon: <Icon className="h-4 w-4" /> };
      })} />

      <Card title={GROWTH_META[kind].label} icon={(() => { const I = ICONS[kind]; return <I className="h-5 w-5" />; })()}
        action={<button className="btn-gold" onClick={() => setEditing({ id: uid(), kind, title: '', notes: '', status: kind === 'achievement' ? 'done' : 'planned', progress: kind === 'achievement' ? 100 : 0, date: today, createdAt: Date.now() })}><Plus className="h-4 w-4" />إضافة</button>}>
        <p className="mb-3 text-xs text-muted">{GROWTH_META[kind].hint}</p>
        {items.length === 0 ? <Empty text="لا عناصر بعد في هذا القسم." /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {items.map((it) => (
              <article key={it.id} className="rounded-2xl border border-line/15 bg-surface/40 p-3 transition hover:border-gold/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold">{it.title}</h3>
                    <div className="text-[11px] text-muted">{formatGregorian(it.date)}</div>
                  </div>
                  <span className={`chip ${it.status === 'done' ? 'border-emerald/40 bg-emerald/10 text-emerald' : it.status === 'active' ? 'border-gold/40 bg-gold/10 text-gold' : 'border-line/20 text-muted'}`}>{STATUS[it.status]}</span>
                </div>
                {it.notes && <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">{it.notes}</p>}
                <div className="mt-2 flex items-center gap-2"><Bar value={it.progress} color={it.progress >= 100 ? 'bg-emerald' : 'bg-gold'} /><span className="text-[11px] text-muted">{it.progress}%</span></div>
                <div className="mt-2 flex justify-end gap-1">
                  <button className="icon-btn h-8 w-8" onClick={() => setEditing(it)} aria-label="تعديل"><Pencil className="h-4 w-4" /></button>
                  <button className="icon-btn h-8 w-8" onClick={() => { if (confirm('حذف هذا العنصر؟')) update('growth', (l) => l.filter((x) => x.id !== it.id)); }} aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <GrowthModal item={editing} onClose={() => setEditing(null)} onSave={save} />
    </div>
  );
}

function GrowthModal({ item, onClose, onSave }: { item: GrowthItem | null; onClose: () => void; onSave: (i: GrowthItem) => void }) {
  const [f, setF] = useState<GrowthItem | null>(item);
  if (item && (!f || f.id !== item.id)) setF(item);
  if (!item || !f) return null;
  return (
    <Modal open onClose={onClose} title={item.title ? 'تعديل' : `إضافة — ${GROWTH_META[item.kind].label}`}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (f.title.trim()) onSave({ ...f, title: f.title.trim() }); }}>
        <Field label="العنوان"><input className="input" required autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="مثال: كتاب العادات الذرية" /></Field>
        <Field label="ملاحظات / تفاصيل"><textarea className="input min-h-[96px]" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="الحالة">
            <select className="input" value={f.status} onChange={(e) => { const status = e.target.value as GrowthItem['status']; setF({ ...f, status, progress: status === 'done' ? 100 : f.progress }); }}>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="التاريخ"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        </div>
        <Field label={`نسبة التقدم: ${f.progress}%`}><input className="range" type="range" min={0} max={100} step={5} value={f.progress} onChange={(e) => setF({ ...f, progress: Number(e.target.value) })} /></Field>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-ghost" onClick={onClose}>إلغاء</button><button className="btn-gold" type="submit">حفظ</button></div>
      </form>
    </Modal>
  );
}
