// الجواب المباشر: النتيجة أولاً (الغرض، الخلاصة، معناها، الوقت الآن، أقرب توقيت، ماذا أفعل؟)، ثم ملخص المحركات الثلاثة.
import { Bell, Calculator, CheckCircle2, CircleAlert, CircleSlash, Compass, ListChecks, Sparkles } from 'lucide-react';
import type { Interpretation } from '../lib/interpret';
import { PLANETS } from '../lib/jafr';
import { dayLabel, fmtLeft, fmtT, PlanetChip } from './AnalysisView';

const FIT = {
  yes: { icon: CheckCircle2, cls: 'border-emerald/40 bg-emerald/5 text-emerald', label: 'الوقت الحالي مناسب رمزياً' },
  partial: { icon: CircleAlert, cls: 'border-gold/40 bg-gold/5 text-gold', label: 'مناسب جزئياً' },
  no: { icon: CircleSlash, cls: 'border-line/30 bg-surface text-muted', label: 'ليس الوقت المرتبط بالغرض' }
} as const;

export default function DirectAnswer({ r, tz, tick, view, setView, onAlert }: {
  r: Interpretation; tz: number; tick: number; view: 'simple' | 'advanced'; setView: (v: 'simple' | 'advanced') => void; onAlert: () => void;
}) {
  const f = FIT[r.now.fit];
  const FitIcon = f.icon;
  const tm = r.timing;
  const secTo = tm ? Math.max(0, Math.round(((tm.start > tick ? tm.start : tm.end) - tick) / 1000)) : 0;
  return (
    <section className="card space-y-3 border-gold/40" data-testid="direct-answer" aria-label="نتيجة التحليل">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-gold"><Sparkles className="ml-1 inline h-5 w-5" />نتيجة التحليل</h2>
        <div className="flex rounded-xl border border-line/20 p-0.5" role="tablist" aria-label="طريقة العرض">
          {(['simple', 'advanced'] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} className={`min-h-[36px] rounded-lg px-3 text-xs font-bold ${view === v ? 'bg-gold/15 text-gold' : 'text-muted'}`} onClick={() => setView(v)}>{v === 'simple' ? 'مبسط' : 'متقدم'}</button>
          ))}
        </div>
      </div>

      <div data-testid="da-purpose"><div className="text-[11px] text-muted">الغرض المطلوب</div><div className="font-bold">{r.purpose}</div></div>

      <div className="rounded-xl border border-gold/30 bg-gold/5 p-3" data-testid="da-headline">
        <div className="text-[11px] text-muted">الخلاصة</div>
        <div className="text-base font-bold">{r.headline}</div>
        {r.statuses.length > 1 && <ul className="mt-1 list-disc space-y-0.5 pr-4 text-[12px]">{r.statuses.filter((s) => s !== r.headline).map((s) => <li key={s}>{s}</li>)}</ul>}
      </div>

      <div data-testid="da-meaning"><div className="text-[11px] text-muted">ماذا تعني النتيجة لطلبك؟</div><p className="text-[13px] leading-relaxed">{r.meaning}</p></div>

      <div className={`flex items-start gap-2 rounded-xl border p-2 text-[13px] ${f.cls}`} data-testid="da-now">
        <FitIcon className="mt-0.5 h-4 w-4 shrink-0" /><div><b>{f.label}.</b> <span className="text-ink">{r.now.text}</span></div>
      </div>

      {tm && (
        <div className="rounded-xl border border-line/20 p-3" data-testid="da-timing">
          <div className="text-[11px] text-muted">{tm.running ? 'التوقيت الرمزي جارٍ الآن' : 'أقرب توقيت رمزي مرتبط بالغرض'}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <PlanetChip p={tm.planet} />
            <b dir="ltr" className="text-lg">{fmtT(tm.start, tz)}–{fmtT(tm.end, tz)}</b>
            <span className="text-[12px] text-muted">{dayLabel(tm.start, tz, tick)}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[12px]">{tm.start > tick ? 'يبدأ بعد' : 'ينتهي بعد'} <b className="font-display text-xl text-gold" dir="ltr" data-testid="da-countdown">{fmtLeft(secTo)}</b></div>
            <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={onAlert} data-testid="da-alert"><Bell className="ml-1 inline h-3.5 w-3.5" />نبّهني</button>
          </div>
          <p className="mt-2 text-[12px] text-muted" data-testid="da-why"><b className="text-ink">لماذا هذا التوقيت؟</b> {r.whyTiming}</p>
        </div>
      )}

      <div className="rounded-xl border border-emerald/30 bg-emerald/5 p-3" data-testid="da-do">
        <h3 className="font-bold text-emerald"><ListChecks className="ml-1 inline h-4 w-4" />ماذا أفعل؟</h3>
        <div className="mt-1 text-[12px] font-bold">الآن</div>
        <ul className="list-disc space-y-0.5 pr-5 text-[13px]" data-testid="da-do-now">{r.doNow.map((x) => <li key={x}>{x}</li>)}</ul>
        <div className="mt-2 text-[12px] font-bold">عند حلول التوقيت{tm ? ` (ساعة ${PLANETS[tm.planet].name})` : ''}</div>
        <ul className="list-disc space-y-0.5 pr-5 text-[13px]" data-testid="da-do-at">{r.doAt.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-1 text-[12px] text-muted"><b className="text-ink">لماذا؟</b> {r.whyAction} <span data-testid="da-ref">المرجع: {r.ref}.</span></p>
        {r.also.map((a) => (
          <div key={a.aim} className="mt-3 border-t border-emerald/20 pt-2" data-testid="da-also">
            <div className="text-[12px] font-bold">وإن كان غرضك {a.label}:</div>
            <ul className="list-disc space-y-0.5 pr-5 text-[13px]">{[...a.now, ...a.at].map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="text-[11px] text-muted">المرجع: {a.ref}.</div>
          </div>
        ))}
        {r.dua.length > 0 && (
          <div className="mt-3 border-t border-emerald/20 pt-2" data-testid="da-dua">
            <div className="text-[12px] font-bold">الأذكار والأدعية</div>
            {r.dua.map((d) => <p key={d.text} className="mt-1 font-display leading-loose" data-testid="da-dua-item">{d.text} <span className="text-[11px] text-gold">— {d.source}</span> <span className="text-[11px] text-muted">· {d.count}</span></p>)}
            <p className="text-[11px] text-muted">لا عدد تكرار إلا ما ورد في النص؛ قيمة الاسم بالجُمَّل ليست عدد ذكر.</p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-line/20 p-3" data-testid="da-calc">
        <h3 className="text-[13px] font-bold"><Calculator className="ml-1 inline h-4 w-4 text-gold" />الحسبة المطلوبة للأمر</h3>
        <ol className="mt-1 space-y-1 text-[12px]">
          {r.calc.map((x, i) => <li key={x.label} className="flex gap-2"><span className="text-gold">{i + 1}.</span><span><span className="text-muted">{x.label}: </span><b dir="auto">{x.value}</b></span></li>)}
          {tm && <li className="flex gap-2"><span className="text-gold">{r.calc.length + 1}.</span><span><span className="text-muted">التوقيت المختار: </span><b>ساعة {PLANETS[tm.planet].name} <span dir="ltr">{fmtT(tm.start, tz)}–{fmtT(tm.end, tz)}</span> {dayLabel(tm.start, tz, tick)}</b></span></li>}
        </ol>
        <p className="mt-1 text-[11px] text-muted">الحسبة حساب قابل للتحقق يحدد توقيت مبادرتك؛ لا تحدد رغبة أحد ولا قراره، ولا يُبنى على الأعداد حكم بلا نص في مكتبتك.</p>
      </div>

      <div data-testid="da-engines">
        <h3 className="text-[12px] font-bold"><Compass className="ml-1 inline h-4 w-4 text-gold" />ماذا قالت المحركات الثلاثة؟</h3>
        <dl className="mt-1 space-y-1 text-[12px]">
          <div><dt className="inline font-bold">الجفر: </dt><dd className="inline">{r.engines.jafr}</dd></div>
          <div><dt className="inline font-bold">الفلك: </dt><dd className="inline">{r.engines.astro}</dd></div>
          <div><dt className="inline font-bold">الرمل: </dt><dd className="inline">{r.engines.raml}</dd></div>
        </dl>
      </div>

      {view === 'simple' && <button className="btn-ghost min-h-[44px] w-full text-xs" onClick={() => setView('advanced')} data-testid="da-show-details">عرض الحسابات والمصادر بالتفصيل</button>}
      <p className="text-[10px] text-muted">{r.limits[0]}</p>
    </section>
  );
}
