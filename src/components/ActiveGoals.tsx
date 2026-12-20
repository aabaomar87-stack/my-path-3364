// الأهداف النشطة: بطاقة مستقلة لكل هدف، مرتبة بالأولوية ثم بقرب التوقيت الرمزي. لا تُعاد ضربة رمل عند تحديث الوقت.
import { useMemo, useState } from 'react';
import { Bell, BellOff, Calculator, Check, ClipboardCheck, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Field, confirmAction } from './ui';
import { dayLabel, fmtLeft, fmtT, PlanetChip, useNow } from './AnalysisView';
import { CATEGORIES, CATEGORY, upcomingWindows, type CategoryId } from '../lib/requests';
import { currentHour, personalPlanets, PLANETS } from '../lib/jafr';
import { calcOpts, placeOf } from '../lib/mytimes';
import { placeNow } from '../lib/solar';
import { abjadValue, DEFAULT_ABJAD } from '../lib/abjad';
import { understand } from '../lib/understand';
import { uid } from '../lib/crypto';
import { requestNotificationPermission } from '../lib/notifications';
import type { ActiveGoal } from '../lib/types';
import type { RouteId } from './Layout';

const BEFORE = [5, 10, 15, 30] as const;
const blank = (): ActiveGoal => ({ id: '', title: '', category: '', priority: 2, alert: false, alertBefore: 10, done: false, createdAt: 0 });

/** طلب تحليل يُفتح في «التحليل» بتحديد مباشر للغرض والشخص */
export function openAnalysis(go: ((r: RouteId) => void) | undefined, text: string, override?: { cats?: CategoryId[]; personId?: string; periodKey?: string; aim?: string }) {
  sessionStorage.setItem('mp-ask-pending', override ? JSON.stringify({ text, ...override }) : text);
  go?.('requests');
}

export default function ActiveGoals({ go }: { go?: (r: RouteId) => void }) {
  const { data, update } = useStore();
  const toast = useToast();
  const s = data.settings;
  const place = placeOf(s);
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const pn = placeNow(place, new Date(tick));
  const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
  const [f, setF] = useState<ActiveGoal | null>(null);
  const goals = data.activeGoals.filter((g) => !g.done && CATEGORY[g.category as CategoryId]);
  const windows = useMemo(() => {
    const cats = Array.from(new Set(goals.map((g) => g.category as CategoryId)));
    return cats.length ? upcomingWindows(cats, place, s, minute, pp.list, 72, false) : [];
  }, [goals.map((g) => g.category).join(), place, s, minute, pp.list.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const nextOf = (cat: CategoryId) => windows.find((w) => w.categories.includes(cat) && w.end > tick) ?? null;
  const sorted = [...goals].sort((a, b) => a.priority - b.priority || (nextOf(a.category as CategoryId)?.start ?? Infinity) - (nextOf(b.category as CategoryId)?.start ?? Infinity));
  const myTotal = s.myTimes.profileName ? abjadValue(s.myTimes.profileName, { ...DEFAULT_ABJAD, school: s.myTimes.abjad }) + (s.myTimes.profileMother ? abjadValue(s.myTimes.profileMother, { ...DEFAULT_ABJAD, school: s.myTimes.abjad }) : 0) : null;

  const save = () => {
    if (!f || !f.title.trim()) { toast({ kind: 'error', title: 'اكتب الغرض' }); return; }
    const cat = (f.category || understand(f.title, { people: data.people }).categories[0] || '') as CategoryId | '';
    if (!cat) { toast({ kind: 'error', title: 'لم يتحدد باب الغرض', body: 'اختر الباب من القائمة' }); return; }
    const g: ActiveGoal = { ...f, title: f.title.trim(), category: cat };
    update('activeGoals', (l) => (f.id ? l.map((x) => (x.id === f.id ? g : x)) : [...l, { ...g, id: uid(), createdAt: Date.now() }]));
    toast({ kind: 'success', title: f.id ? 'عُدّل الهدف' : 'أُضيف الهدف' });
    setF(null);
  };
  const toggleAlert = async (g: ActiveGoal) => {
    if (!g.alert) await requestNotificationPermission().catch(() => 'unsupported');
    update('activeGoals', (l) => l.map((x) => (x.id === g.id ? { ...x, alert: !x.alert } : x)));
  };
  const record = (g: ActiveGoal) => {
    sessionStorage.setItem('mp-exp-prefill', JSON.stringify({ request: g.title, categories: [g.category], personId: g.personId }));
    go?.('experiments');
  };

  return (
    <Card title={<span data-testid="active-goals-title">الأهداف النشطة ({goals.length})</span>} icon={<Target className="h-5 w-5" />}
      action={<button className="btn-ghost min-h-[40px] px-3 text-xs" onClick={() => setF(f ? null : blank())} data-testid="goal-add"><Plus className="ml-1 inline h-4 w-4" />هدف</button>}>
      {f && (
        <div className="mb-3 grid grid-cols-1 gap-2 rounded-xl border border-gold/30 p-3 sm:grid-cols-2" data-testid="goal-form">
          <Field label="الغرض" className="sm:col-span-2"><input aria-label="غرض الهدف" className="input" placeholder="مثال: طلب ترقية من المدير" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="الباب"><select aria-label="باب الهدف" className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">تلقائي من النص</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></Field>
          <Field label="الشخص (اختياري)"><select aria-label="شخص الهدف" className="input" value={f.personId ?? ''} onChange={(e) => setF({ ...f, personId: e.target.value || undefined })}><option value="">—</option>{data.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="الأولوية"><select aria-label="أولوية الهدف" className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: +e.target.value as 1 | 2 | 3 })}><option value={1}>عالية</option><option value={2}>متوسطة</option><option value={3}>منخفضة</option></select></Field>
          <Field label="التنبيه قبل"><select aria-label="التنبيه قبل" className="input" value={f.alertBefore} onChange={(e) => setF({ ...f, alertBefore: +e.target.value as ActiveGoal['alertBefore'] })}>{BEFORE.map((b) => <option key={b} value={b}>{b} دقيقة</option>)}</select></Field>
          <div className="flex gap-2 sm:col-span-2"><button className="btn-gold min-h-[44px]" onClick={save} data-testid="goal-save">حفظ الهدف</button><button className="btn-ghost min-h-[44px]" onClick={() => setF(null)}>إلغاء</button></div>
        </div>
      )}
      {!sorted.length && !f && <p className="text-[13px] text-muted">أضف هدفاً (مثل: الرزق، مقابلة مسؤول، الصلح مع شخص) لتظهر له بطاقة بأقرب توقيت رمزي وتنبيه.</p>}
      <ul className="space-y-2" data-testid="goal-list">
        {sorted.map((g) => {
          const cat = g.category as CategoryId;
          const c = CATEGORY[cat];
          const w = nextOf(cat);
          const person = g.personId ? data.people.find((p) => p.id === g.personId) : undefined;
          const linked = c.planets.includes(cur.hour.planet);
          const pTotal = person ? abjadValue(person.name, { ...DEFAULT_ABJAD, school: s.myTimes.abjad }) + (person.mother ? abjadValue(person.mother, { ...DEFAULT_ABJAD, school: s.myTimes.abjad }) : 0) : null;
          const sec = w ? Math.max(0, Math.round(((w.start > tick ? w.start : w.end) - tick) / 1000)) : 0;
          return (
            <li key={g.id} className={`rounded-xl border p-3 text-[13px] ${linked ? 'border-gold/40 bg-gold/5' : 'border-line/15'}`} data-testid="goal-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>{c.icon} {g.title}</b>
                <span className="chip text-[10px]">{g.priority === 1 ? 'أولوية عالية' : g.priority === 2 ? 'متوسطة' : 'منخفضة'}</span>
              </div>
              <div className="text-[11px] text-muted">{c.title}{person ? ` · ${person.name}` : ''}</div>
              <div className="mt-1" data-testid="goal-now">الساعة الآن: {PLANETS[cur.hour.planet].name} — {linked ? <b className="text-emerald">مرتبطة رمزياً بالغرض</b> : <span className="text-muted">غير مرتبطة بالغرض</span>}</div>
              <div className="text-[12px]">الجفر: {myTotal !== null ? `عددك ${myTotal}` : 'اسمك غير مدخل'}{pTotal !== null ? ` · ${person!.name} ${pTotal} · المجموع ${(myTotal ?? 0) + pTotal}` : ''} <span className="text-muted">(حساب فقط)</span></div>
              {w && (
                <div className="mt-1 flex flex-wrap items-center gap-2" data-testid="goal-next">
                  <PlanetChip p={w.planet} /><span dir="ltr">{fmtT(w.start, place.tz)}–{fmtT(w.end, place.tz)}</span><span className="text-muted">{dayLabel(w.start, place.tz, tick)}</span>
                  <span className="mr-auto font-display text-gold" dir="ltr">{w.start > tick ? fmtLeft(sec) : `جارية · ${fmtLeft(sec)}`}</span>
                </div>
              )}
              <div className="mt-1 text-[12px] text-emerald">الإجراء: {c.practice[0]}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button role="switch" aria-checked={g.alert} aria-label={`تنبيه ${g.title}`} className={`btn-ghost min-h-[40px] px-2 text-xs ${g.alert ? 'text-gold' : ''}`} onClick={() => void toggleAlert(g)}>{g.alert ? <Bell className="ml-1 inline h-3.5 w-3.5" /> : <BellOff className="ml-1 inline h-3.5 w-3.5" />}{g.alert ? `تنبيه قبل ${g.alertBefore} د` : 'تفعيل التنبيه'}</button>
                <button className="btn-ghost min-h-[40px] px-2 text-xs" onClick={() => openAnalysis(go, g.title, { cats: [cat], personId: g.personId })}><Calculator className="ml-1 inline h-3.5 w-3.5" />الحسابات</button>
                <button className="btn-ghost min-h-[40px] px-2 text-xs" aria-label={`تعديل ${g.title}`} onClick={() => setF(g)}><Pencil className="h-3.5 w-3.5" /></button>
                <button className="btn-ghost min-h-[40px] px-2 text-xs" onClick={() => record(g)}><ClipboardCheck className="ml-1 inline h-3.5 w-3.5" />سجّل النتيجة</button>
                <button className="btn-ghost min-h-[40px] px-2 text-xs" aria-label={`إنجاز ${g.title}`} onClick={() => update('activeGoals', (l) => l.map((x) => (x.id === g.id ? { ...x, done: true } : x)))}><Check className="h-3.5 w-3.5" /></button>
                <button className="btn-ghost min-h-[40px] px-2 text-xs text-danger" aria-label={`حذف ${g.title}`} onClick={() => confirmAction('حذف هذا الهدف؟') && update('activeGoals', (l) => l.filter((x) => x.id !== g.id))}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
