// صفحة «النية والجذب»: سجل النية اليومي (WOOP)، التمارين الموجهة (التصور، التنفس، تسمية الشعور، تأكيد القيم)، التواصل، السجل، والعلم والمعتقد.
import { useEffect, useState } from 'react';
import { BookOpenCheck, Compass, HeartHandshake, ListChecks, Trash2, Wind } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Empty, Field, PageHeader, Tabs, confirmAction } from '../components/ui';
import AttractionPlan, { PENDING_KEY, type PendingIntention } from '../components/AttractionPlan';
import { attractionPlan, BELIEF, checkAffirmation, journalStats, KIND_LABEL, TECH, TECHNIQUES } from '../lib/attraction';
import { CATEGORIES, CATEGORY, type CategoryId } from '../lib/requests';
import { addDays, formatGregorian } from '../lib/dates';
import { uid } from '../lib/crypto';
import type { IntentionEntry, PracticeProgram } from '../lib/types';
import SessionTimer from '../components/SessionTimer';
import { PROGRAMS_TAB_KEY } from '../components/UsageCard';

type Tab = 'today' | 'programs' | 'exercises' | 'communication' | 'log' | 'science';

const blank = (date: string): IntentionEntry => ({ id: '', date, wish: '', outcome: '', obstacle: '', plan: '', step: '', done: false, visualized: false, affirmation: '', note: '', createdAt: 0 });

function TodayTab() {
  const { data, today, update } = useStore();
  const toast = useToast();
  const existing = data.intentions.filter((x) => x.date === today);
  const [f, setF] = useState<IntentionEntry>(() => blank(today));
  const [cat, setCat] = useState<CategoryId | ''>('');
  useEffect(() => {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_KEY);
    try {
      const p = JSON.parse(raw) as PendingIntention;
      setF((x) => ({ ...x, wish: p.wish, plan: p.plan, step: p.step, affirmation: p.affirmation, category: p.category, wishId: p.wishId }));
      if (p.category) setCat(p.category as CategoryId);
    } catch { /* تجاهل */ }
  }, []);
  const set = (p: Partial<IntentionEntry>) => setF((x) => ({ ...x, ...p }));
  const aff = f.affirmation.trim() ? checkAffirmation(f.affirmation) : { ok: true };
  const fill = (c: CategoryId) => {
    setCat(c);
    const a = attractionPlan(c);
    setF((x) => ({ ...x, category: c, wish: x.wish || a.intention, obstacle: x.obstacle || a.obstacleHint, plan: x.plan || a.ifThen, step: x.step || a.steps[0], affirmation: x.affirmation || a.affirmations[0] }));
  };
  const save = () => {
    if (!f.wish.trim() || !f.step.trim()) { toast({ kind: 'error', title: 'اكتب النية وخطوة اليوم' }); return; }
    if (!aff.ok) { toast({ kind: 'error', title: 'عدّل العبارة التأكيدية', body: aff.reason }); return; }
    const e: IntentionEntry = { ...f, id: f.id || uid(), date: today, createdAt: f.createdAt || Date.now() };
    update('intentions', (l) => (l.some((x) => x.id === e.id) ? l.map((x) => (x.id === e.id ? e : x)) : [...l, e]).slice(-1000));
    toast({ kind: 'success', title: 'حُفظت نية اليوم' });
    setF(blank(today));
  };
  const toggle = (e: IntentionEntry, p: Partial<IntentionEntry>) => update('intentions', (l) => l.map((x) => (x.id === e.id ? { ...x, ...p } : x)));
  return (
    <div className="space-y-4">
      {existing.length > 0 && (
        <Card title="نيات اليوم" icon={<ListChecks className="h-5 w-5" />}>
          <ul className="space-y-2" data-testid="intention-today">
            {existing.map((e) => (
              <li key={e.id} className="rounded-xl border border-line/30 p-2 text-[13px]" data-testid="intention-item">
                <div className="font-bold">{e.wish}</div>
                <div>خطوة اليوم: {e.step}</div>
                <div className="mt-1 flex flex-wrap gap-3 text-[12px]">
                  <label className="flex min-h-[44px] items-center gap-1"><input type="checkbox" checked={e.done} onChange={(ev) => toggle(e, { done: ev.target.checked })} data-testid="intention-done" />نفّذت الخطوة</label>
                  <label className="flex min-h-[44px] items-center gap-1"><input type="checkbox" checked={e.visualized} onChange={(ev) => toggle(e, { visualized: ev.target.checked })} />تمرّنت على التصور</label>
                  <label className="flex items-center gap-1">المزاج بعد (1–10)<input type="number" min={1} max={10} className="input w-16" value={e.moodAfter ?? ''} onChange={(ev) => toggle(e, { moodAfter: ev.target.value ? Number(ev.target.value) : undefined })} /></label>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card title="نية جديدة (WOOP)" icon={<Compass className="h-5 w-5" />}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="intention-form">
          <Field label="الغرض (يملأ اقتراحاً قابلاً للتعديل)" className="sm:col-span-2">
            <select className="input" value={cat} onChange={(e) => e.target.value && fill(e.target.value as CategoryId)} data-testid="intention-cat">
              <option value="">— اختر —</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </Field>
          <Field label="الرغبة / النية (تحت سيطرتك)" className="sm:col-span-2"><textarea aria-label="النية" className="input min-h-[60px]" value={f.wish} onChange={(e) => set({ wish: e.target.value })} data-testid="intention-wish" /></Field>
          <Field label="أفضل نتيجة (تخيّلها دقيقة)"><input className="input" value={f.outcome} onChange={(e) => set({ outcome: e.target.value })} /></Field>
          <Field label="العائق الداخلي"><input className="input" value={f.obstacle} onChange={(e) => set({ obstacle: e.target.value })} /></Field>
          <Field label="الخطة: إذا… فإن…" className="sm:col-span-2"><input className="input" value={f.plan} onChange={(e) => set({ plan: e.target.value })} /></Field>
          <Field label="خطوة اليوم (أقل من 15–25 دقيقة)" className="sm:col-span-2"><input aria-label="خطوة اليوم" className="input" value={f.step} onChange={(e) => set({ step: e.target.value })} data-testid="intention-step" /></Field>
          <Field label="عبارة تأكيدية واقعية (عن فعلك)" className="sm:col-span-2"><input className="input" value={f.affirmation} onChange={(e) => set({ affirmation: e.target.value })} data-testid="intention-aff" /></Field>
          {!aff.ok && <p className="text-[12px] text-danger sm:col-span-2" data-testid="intention-aff-warn">{aff.reason}</p>}
          <Field label="المزاج قبل (1–10)"><input type="number" min={1} max={10} className="input" value={f.moodBefore ?? ''} onChange={(e) => set({ moodBefore: e.target.value ? Number(e.target.value) : undefined })} /></Field>
          <Field label="ملاحظة"><input className="input" value={f.note} onChange={(e) => set({ note: e.target.value })} /></Field>
          <button className="btn-gold min-h-[48px] sm:col-span-2" onClick={save} data-testid="intention-save">احفظ نية اليوم</button>
        </div>
        <p className="mt-2 text-[11px] text-muted">{TECH.woop.evidence}</p>
      </Card>
      {cat && <Card title={`خطة «${CATEGORY[cat].title}»`}><AttractionPlan cat={cat} /></Card>}
    </div>
  );
}

function Breath() {
  const [t, setT] = useState(-1);
  useEffect(() => {
    if (t < 0 || t >= 120) return;
    const id = window.setTimeout(() => setT((x) => x + 1), 1000);
    return () => window.clearTimeout(id);
  }, [t]);
  const c = t % 10;
  const phase = t < 0 ? '' : t >= 120 ? 'انتهى — كيف تشعر الآن؟' : c < 4 ? `شهيق ${c + 1}` : `زفير ${c - 3}`;
  return (
    <div className="space-y-2 text-center" data-testid="breath">
      <div className={`mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-gold/60 font-display text-lg transition-transform duration-1000 ${t >= 0 && t < 120 && c < 4 ? 'scale-110' : 'scale-90'}`} data-testid="breath-phase">{phase || 'ابدأ'}</div>
      <div className="text-[12px] text-muted">شهيق 4 ثوانٍ، زفير 6 ثوانٍ، دقيقتان {t >= 0 && t < 120 ? `(${120 - t} ث)` : ''}</div>
      <button className="btn-ghost min-h-[44px] px-4 text-xs" onClick={() => setT(t >= 0 && t < 120 ? -1 : 0)} data-testid="breath-start">{t >= 0 && t < 120 ? 'إيقاف' : 'ابدأ التنفس'}</button>
    </div>
  );
}

function Guided() {
  const steps = TECH.process.how;
  const [i, setI] = useState(-1);
  return (
    <div className="space-y-2 text-[13px]" data-testid="guided">
      {i < 0 ? <button className="btn-ghost min-h-[44px] px-4 text-xs" onClick={() => setI(0)} data-testid="guided-start">ابدأ التصور الموجّه</button> : (
        <>
          <div className="rounded-xl border border-gold/40 p-3 font-display text-base" data-testid="guided-step">{i < steps.length ? `${i + 1}/${steps.length}: ${steps[i]}` : 'أحسنت. اكتب الخطوة التي ستفعلها اليوم في «اليوم».'}</div>
          {i < steps.length && <button className="btn-gold min-h-[44px] px-4 text-xs" onClick={() => setI(i + 1)} data-testid="guided-next">التالي</button>}
        </>
      )}
      <p className="text-[11px] text-muted">{TECH.process.caution}</p>
    </div>
  );
}

function Labeling() {
  const FEEL = ['قلق', 'توتر', 'خوف', 'خجل', 'حزن', 'غضب', 'إحباط', 'حماس', 'أمل', 'هدوء'];
  const [f, setF] = useState('');
  return (
    <div className="space-y-2 text-[13px]" data-testid="labeling">
      <div className="flex flex-wrap gap-1">{FEEL.map((x) => <button key={x} className={`chip min-h-[36px] ${f === x ? 'border-gold text-gold' : ''}`} onClick={() => setF(x)}>{x}</button>)}</div>
      {f && <p data-testid="labeling-out">«أنا أشعر بـ{f} الآن». الشعور معلومة لا أمر. إعادة تقييم: «هذا موقف أتعلم منه، والنتيجة لا تلغي قيمتي». ثم خطوة صغيرة واحدة.</p>}
      <p className="text-[11px] text-muted">{TECH.emotion.evidence}</p>
    </div>
  );
}

function ValuesWriter() {
  const VALUES = ['الإيمان', 'الأسرة', 'الصدق', 'الإتقان', 'الكرم', 'العلم', 'الصحة', 'الوفاء'];
  const [v, setV] = useState('');
  const [txt, setTxt] = useState('');
  const chk = txt ? checkAffirmation(txt) : { ok: true };
  return (
    <div className="space-y-2 text-[13px]" data-testid="values">
      <div className="flex flex-wrap gap-1">{VALUES.map((x) => <button key={x} className={`chip min-h-[36px] ${v === x ? 'border-gold text-gold' : ''}`} onClick={() => setV(x)}>{x}</button>)}</div>
      {v && <p>اكتب 3–5 جمل: متى عشت قيمة «{v}»؟ ولماذا تهمك؟</p>}
      <textarea className="input min-h-[70px] w-full" value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="أنا أتعلم… أنا أبادر… أنا أحترم…" data-testid="values-text" />
      {!chk.ok && <p className="text-[12px] text-danger" data-testid="values-warn">{chk.reason}</p>}
      <p className="text-[11px] text-muted">{TECH.values.evidence} — {TECH.values.caution}</p>
    </div>
  );
}

function ProgramsTab() {
  const { data, today, update } = useStore();
  const [run, setRun] = useState<string | null>(null);
  const list = [...data.programs].sort((a, b) => b.createdAt - a.createdAt);
  const patch = (id: string, f: (p: PracticeProgram) => PracticeProgram) => update('programs', (l) => l.map((p) => (p.id === id ? f(p) : p)));
  if (!list.length) return <Empty text="لا برامج محفوظة. أنشئ برنامجاً من «بطاقة الاستخدام» في نتيجة أي طلب أو تحليل." />;
  return (
    <div className="space-y-3" data-testid="programs">
      {list.map((p) => {
        const week = p.sessions.filter((x) => x.date > addDays(today, -7));
        const days = new Set(p.sessions.map((x) => x.date));
        let streak = 0;
        for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
        const total = p.segments.reduce((a, x) => a + x.minutes, 0);
        return (
          <Card key={p.id} title={<span data-testid="program-title">{p.title}</span>}>
            <div className="space-y-2 text-[13px]" data-testid="program-item">
              <div><b>النية: </b>{p.intention}</div>
              <ul className="list-disc pr-4">{p.segments.map((x, i) => <li key={i}>{x.title}: {x.minutes} د <span className="text-[11px] text-muted">({x.from})</span></li>)}</ul>
              <div className="text-[12px]">الأهداف ({p.goals.length}): {p.goals.join(' · ')}</div>
              <div className="text-[12px]">الخطوات ({p.steps.length}): {p.steps.join(' · ')}</div>
              <div className="text-[11px] text-muted">{total} دقيقة · {p.frequency}</div>
              <div className="grid grid-cols-3 gap-2 text-center text-[12px]" data-testid="program-stats">
                <div><div className="font-display text-xl text-gold">{p.sessions.length}</div>جلسات</div>
                <div><div className="font-display text-xl text-gold">{week.filter((x) => x.completed).length}/7</div>مكتملة هذا الأسبوع</div>
                <div><div className="font-display text-xl text-gold">{streak}</div>أيام متتالية</div>
              </div>
              {run === p.id ? (
                <SessionTimer segments={p.segments} speed={Number(sessionStorage.getItem('mp-timer-speed')) || 1} onClose={() => setRun(null)}
                  onDone={(minutes, completed) => patch(p.id, (x) => ({ ...x, sessions: [...x.sessions, { at: Date.now(), date: today, minutes, completed }] }))} />
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={() => setRun(p.id)} data-testid="program-start">ابدأ جلسة</button>
                  <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => patch(p.id, (x) => ({ ...x, active: !x.active }))}>{p.active ? 'إيقاف البرنامج' : 'تفعيل'}</button>
                  <button className="btn-ghost min-h-[44px] px-2" aria-label="حذف البرنامج" onClick={async () => { if (await confirmAction('حذف هذا البرنامج وجلساته؟')) update('programs', (l) => l.filter((x) => x.id !== p.id)); }}><Trash2 className="h-4 w-4" /></button>
                </div>
              )}
              {p.sessions.length > 0 && <details><summary className="cursor-pointer text-[12px] text-gold">سجل الجلسات</summary>
                <ul className="text-[12px]">{[...p.sessions].reverse().slice(0, 30).map((x) => <li key={x.at}>{formatGregorian(x.date)} · {x.minutes} د · {x.completed ? 'مكتملة' : 'أُنهيت مبكراً'}</li>)}</ul></details>}
              <p className="text-[11px] text-muted">مدد المقاطع رمزية مأخوذة من أرقام أعدادك، لا قاعدة جفرية مأثورة.</p>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function LogTab() {
  const { data, today, update } = useStore();
  const st = journalStats(data.intentions, today, addDays);
  const list = [...data.intentions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  return (
    <div className="space-y-4">
      <Card title="المتابعة" icon={<ListChecks className="h-5 w-5" />}>
        <div className="grid grid-cols-2 gap-2 text-center text-[13px] sm:grid-cols-4" data-testid="intention-stats">
          <div><div className="font-display text-2xl text-gold">{st.streak}</div>أيام متتالية</div>
          <div><div className="font-display text-2xl text-gold">{st.done7}/{st.entries7}</div>خطوات منفّذة (7 أيام)</div>
          <div><div className="font-display text-2xl text-gold">{st.visualized7}</div>تمارين تصور (7 أيام)</div>
          <div><div className="font-display text-2xl text-gold">{st.moodDelta ?? '—'}</div>متوسط تغيّر المزاج{st.moodN ? ` (ن=${st.moodN})` : ''}</div>
        </div>
        <p className="mt-2 text-[11px] text-muted">إحصاء وصفي لسجلك فقط، لا دليل على سبب.</p>
      </Card>
      {list.length ? (
        <ul className="space-y-2" data-testid="intention-log">
          {list.map((e) => (
            <li key={e.id} className="card text-[13px]">
              <div className="flex items-start justify-between gap-2">
                <div><div className="text-[11px] text-muted">{formatGregorian(e.date)}{e.category && CATEGORY[e.category as CategoryId] ? ` · ${CATEGORY[e.category as CategoryId].title}` : ''}</div>
                  <div className="font-bold">{e.wish}</div><div>الخطوة: {e.step} {e.done ? '✓' : '—'}</div>
                  {e.plan && <div className="text-[12px] text-muted">{e.plan}</div>}</div>
                <button className="btn-ghost min-h-[44px] px-2" aria-label="حذف" onClick={async () => { if (await confirmAction('حذف هذه النية؟')) update('intentions', (l) => l.filter((x) => x.id !== e.id)); }}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty text="لا توجد نيات مسجلة بعد." />}
    </div>
  );
}

function ScienceTab() {
  return (
    <div className="space-y-3" data-testid="attraction-science">
      <Card title={BELIEF.title}>
        <p className="text-[13px]">{BELIEF.what}</p>
        <p className="mt-1 text-[13px]"><b>الحكم: </b>{BELIEF.evidence}</p>
        <p className="mt-1 text-[12px] text-muted">{BELIEF.caution}</p>
      </Card>
      {TECHNIQUES.map((t) => (
        <Card key={t.id} title={<span>{t.title} <span className="chip text-[11px]">{KIND_LABEL[t.kind]}</span></span>}>
          <p className="text-[13px]">{t.what}</p>
          <ol className="mt-1 list-decimal pr-5 text-[13px]">{t.how.map((x) => <li key={x}>{x}</li>)}</ol>
          <p className="mt-1 text-[11px] text-muted">{t.evidence}</p>
          {t.caution && <p className="text-[11px] text-muted">تنبيه: {t.caution}</p>}
        </Card>
      ))}
    </div>
  );
}

export default function Attraction() {
  const [tab, setTab] = useState<Tab>(() => { const t = sessionStorage.getItem(PROGRAMS_TAB_KEY) as Tab | null; sessionStorage.removeItem(PROGRAMS_TAB_KEY); return t ?? 'today'; });
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="وحدة مستقلة" title="النية والجذب" subtitle="النية والتصور والثقة والتواصل وخطوات يومية قابلة للتنفيذ — مع الفصل بين «قانون الجذب» معتقداً شائعاً والأساليب النفسية المدروسة." />
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'today', label: 'نية اليوم', icon: <Compass className="h-4 w-4" /> },
        { id: 'programs', label: 'برامجي', icon: <ListChecks className="h-4 w-4" /> },
        { id: 'exercises', label: 'التمارين', icon: <Wind className="h-4 w-4" /> },
        { id: 'communication', label: 'التواصل والحضور', icon: <HeartHandshake className="h-4 w-4" /> },
        { id: 'log', label: 'السجل', icon: <ListChecks className="h-4 w-4" /> },
        { id: 'science', label: 'العلم والمعتقد', icon: <BookOpenCheck className="h-4 w-4" /> }
      ]} />
      {tab === 'today' && <TodayTab />}
      {tab === 'exercises' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="التصور الذهني العملي"><Guided /></Card>
          <Card title="تنفّس هادئ (4–6)"><Breath /></Card>
          <Card title="تسمية الشعور وإعادة التقييم"><Labeling /></Card>
          <Card title="تأكيد القيم"><ValuesWriter /></Card>
        </div>
      )}
      {tab === 'communication' && (
        <Card title={TECH.communication.title}>
          <ol className="list-decimal pr-5 text-[13px]" data-testid="communication">{TECH.communication.how.map((x) => <li key={x}>{x}</li>)}</ol>
          <p className="mt-2 text-[11px] text-muted">{TECH.communication.evidence}</p>
          <div className="mt-3"><AttractionPlan cat="love" compact /></div>
        </Card>
      )}
      {tab === 'programs' && <ProgramsTab />}
      {tab === 'log' && <LogTab />}
      {tab === 'science' && <ScienceTab />}
    </div>
  );
}
