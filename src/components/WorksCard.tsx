// بطاقة «العمل المقترح»: أول ما يظهر في نتيجة أي طلب — الغرض، العمل، طريقته، العدد الموثق، التوقيت والعد التنازلي،
// السبب، المصدر، ثم البدائل مرتبة، والنصوص التي لا تُعرض أعمالاً. لا يُخترع عمل ولا عدد.
import { useMemo } from 'react';
import { Bell, BookMarked, ClipboardCheck, Layers, ShieldAlert, Target, Wand2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { findWorks, type Work } from '../lib/works';
import type { CategoryId, Window } from '../lib/requests';
import { placeOf } from '../lib/mytimes';
import type { Experiment, Person } from '../lib/types';
import { DEFAULT_ABJAD } from '../lib/abjad';
import { uid } from '../lib/crypto';
import { dayLabel, fmtLeft, fmtT, useAddAlert, useNow } from './AnalysisView';

function WorkBody({ w, tz, tick, onAlert, compact = false }: { w: Work; tz: number; tick: number; onAlert: (w: Work) => void; compact?: boolean }) {
  const t = w.timing;
  const sec = t ? Math.max(0, Math.round(((t.start > tick ? t.start : t.end) - tick) / 1000)) : 0;
  return (
    <div className="space-y-1.5 text-[13px]">
      <div><span className="text-[11px] text-muted">طريقة التطبيق: </span>{w.kind === 'library' ? <blockquote className="mt-1 border-r-2 border-gold/40 pr-2" data-testid="work-how">{w.how}</blockquote> : <span data-testid="work-how">{w.how}</span>}</div>
      <div data-testid="work-count"><span className="text-[11px] text-muted">العدد: </span>{w.count}</div>
      <div><span className="text-[11px] text-muted">النوع: </span><span className={`chip text-[11px] ${w.personal ? 'border-gold/40 text-gold' : ''}`} data-testid="work-personal">{w.personal ? 'مخصص وفق حساباتك' : 'عام'}</span></div>
      {w.personalCalc.length > 0 && <ul className="rounded-xl border border-line/15 p-2 text-[12px]" data-testid="work-calc">{w.personalCalc.map((c) => <li key={c.label}>{c.label} = <b>{c.value}</b></li>)}</ul>}
      {w.conditions.length > 0 && <div className="text-[12px]"><span className="text-[11px] text-muted">الشروط: </span>{w.conditions.join('؛ ')}</div>}
      {w.missing.length > 0 && <div className="text-[12px] text-danger">ناقص: {w.missing.join('؛ ')}</div>}
      {t ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/15 p-2" data-testid="work-timing">
          <div>
            <div className="text-[11px] text-muted">{w.running ? 'التوقيت جارٍ الآن' : 'التوقيت'} · {t.label}</div>
            <b dir="ltr">{fmtT(t.start, tz)}–{fmtT(t.end, tz)}</b> <span className="text-[12px] text-muted">{dayLabel(t.start, tz, tick)}</span>
            {!compact && <div className="text-[12px]">{t.start > tick ? 'يبدأ بعد' : 'ينتهي بعد'} <b className="font-display text-lg text-gold" dir="ltr" data-testid="work-countdown">{fmtLeft(sec)}</b></div>}
            {w.alt && <div className="text-[11px] text-muted">البديل: {w.alt.label} <span dir="ltr">{fmtT(w.alt.start, tz)}</span> {dayLabel(w.alt.start, tz, tick)}</div>}
          </div>
          <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={() => onAlert(w)} data-testid="work-alert"><Bell className="ml-1 inline h-3.5 w-3.5" />نبّهني</button>
        </div>
      ) : <div className="text-[12px] text-muted">التوقيت: {w.conditions[0] === 'عند الأمر نفسه' ? 'عند الأمر نفسه (قبل الكلام أو اللقاء)' : 'لم يحدد النص وقتاً'}</div>}
      <div className="text-[12px]"><span className="text-[11px] text-muted">سبب الاختيار: </span>{w.why}</div>
      <div className="text-[12px]" data-testid="work-source"><span className="text-[11px] text-muted">المصدر: </span>{w.source} <span className="text-[11px] text-muted">· {w.grade}</span></div>
    </div>
  );
}

export default function WorksCard({ text, categories, person, chosen, aimLabel, onLog, onDetails }: {
  text: string; categories: CategoryId[]; person: { name: string; saved: Person | null } | null; chosen?: Window | null; aimLabel?: string;
  onLog: (p: Partial<Experiment>) => void; onDetails?: () => void;
}) {
  const { data, update } = useStore();
  const toast = useToast();
  const addAlert = useAddAlert();
  const s = data.settings;
  const place = placeOf(s);
  const tick = useNow(1000);
  const now = Math.floor(tick / 60000) * 60000;
  const self = s.myTimes.profileName ? { name: s.myTimes.profileName, mother: s.myTimes.profileMother } : null;
  const r = useMemo(() => findWorks({ text, categories, person, self, excerpts: data.excerpts, place, settings: s, now, chosen: chosen ?? null, abjad: { ...DEFAULT_ABJAD, school: s.myTimes.abjad }, aimLabel }),
    [text, categories.join(), person?.saved?.id, person?.name, data.excerpts, place, s, now, chosen?.start, aimLabel]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = r.works[0];
  const alert = (w: Work) => { if (w.timing) void addAlert(w.timing.start > tick ? w.timing.start : tick + 60000, `${w.title}`, `${r.purpose} · ${w.timing.label}`, place.tz); };
  const saveGoal = (w: Work) => {
    update('activeGoals', (l) => [...l, { id: uid(), title: `${w.title} — ${r.purpose}`, category: r.category ?? 'negotiate', personId: person?.saved?.id, priority: 2, alert: false, alertBefore: 10, done: false, createdAt: Date.now() }]);
    toast({ kind: 'success', title: 'حُفظ العمل هدفاً نشطاً', body: 'يظهر في الرئيسية بتوقيته وتنبيهه.' });
  };
  const log = (w: Work) => onLog({
    request: text, categories: r.category ? [r.category] : [], personId: person?.saved?.id,
    chosenTime: w.timing ? fmtT(w.timing.start, place.tz) : '', place: place.name, sources: w.source,
    prediction: `العمل المختار: ${w.title} (${w.grade}). المصدر: ${w.source}. التوقيت: ${w.timing ? `${w.timing.label} ${fmtT(w.timing.start, place.tz)}` : 'عند الأمر'}. لا ضمان للتحقق.`
  });
  return (
    <section className="card space-y-3 border-gold/50" data-testid="works" aria-label="العمل المقترح">
      <h2 className="font-display text-lg text-gold"><Wand2 className="ml-1 inline h-5 w-5" />العمل المقترح لغرضك</h2>
      <div data-testid="works-purpose"><div className="text-[11px] text-muted">الغرض المطلوب</div><div className="font-bold">{r.purpose}</div></div>
      {r.coerciveRequest && (
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-2 text-[12px]" data-testid="works-coercive"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />
          لا يقدّم التطبيق عملاً لإجبار شخص أو التحكم في إرادته أو تجاوز موافقته، ولا يدّعي أن الحساب يفعل ذلك. المعروض: أعمال وأدعية لك أنت، ومبادرة طوعية تحترم قراره.</div>
      )}
      {top ? (
        <div className="rounded-xl border border-gold/30 bg-gold/5 p-3" data-testid="work-top">
          <div className="text-[11px] text-muted">العمل المقترح</div>
          <div className="mb-1 text-base font-bold" data-testid="work-title">{top.title}</div>
          <WorkBody w={top} tz={place.tz} tick={tick} onAlert={alert} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {onDetails && <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onDetails} data-testid="works-details"><Layers className="ml-1 inline h-3.5 w-3.5" />عرض الحسابات التفصيلية</button>}
            <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => saveGoal(top)} data-testid="works-save"><Target className="ml-1 inline h-3.5 w-3.5" />احفظ العمل</button>
            <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => log(top)} data-testid="works-log"><ClipboardCheck className="ml-1 inline h-3.5 w-3.5" />سجّل النتيجة</button>
          </div>
        </div>
      ) : <p className="text-[13px]" data-testid="works-none">لم أجد عملاً موثقاً لهذا الغرض.</p>}
      <p className="text-[12px] text-muted" data-testid="works-note"><BookMarked className="ml-1 inline h-3.5 w-3.5" />{r.note}</p>
      {r.works.length > 1 && (
        <details className="rounded-xl border border-line/20 p-2" data-testid="works-alts">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">أعمال بديلة ({r.works.length - 1}) — مرتبة بوضوح المصدر واكتمال الشروط وقرب التوقيت</summary>
          <ol className="mt-2 space-y-2">
            {r.works.slice(1).map((w, i) => (
              <li key={w.id} className="rounded-xl border border-line/15 p-2" data-testid="work-alt">
                <div className="mb-1 font-bold">{i + 2}. {w.title}</div>
                <WorkBody w={w} tz={place.tz} tick={tick} onAlert={alert} compact />
                <div className="mt-1 flex gap-1.5">
                  <button className="btn-ghost min-h-[40px] px-2 text-[11px]" onClick={() => saveGoal(w)}>احفظ</button>
                  <button className="btn-ghost min-h-[40px] px-2 text-[11px]" onClick={() => log(w)}>سجّل النتيجة</button>
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}
      {r.flagged.length > 0 && (
        <div className="rounded-xl border border-danger/30 p-2 text-[12px]" data-testid="works-flagged">
          <div className="font-bold text-danger">نصوص في مكتبتك لا تُعرض أعمالاً ({r.flagged.length})</div>
          <ul className="list-disc pr-4">{r.flagged.map((f, i) => <li key={i}>{f.book}{f.page ? `، ص${f.page}` : ''} — {f.reason}</li>)}</ul>
        </div>
      )}
      <p className="text-[10px] text-muted">بحثت في مكتبتك عن: {r.terms.slice(0, 8).join('، ')}. صحة الحساب لا تعني ثبوت فعالية العمل، ولا يضمن التطبيق تحقق الغرض.</p>
    </section>
  );
}
