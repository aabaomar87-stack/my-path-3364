// بطاقة «خطتي اليوم» أعلى الرئيسية المبسطة: خمسة بنود تُحسب من بيانات التطبيق، وأسبوعك.
import { useStore } from '../store/AppStore';
import { planFor, weekOf } from '../lib/dailyPlan';
import type { RouteId } from './Layout';

export default function DailyPlan({ go }: { go: (r: RouteId) => void }) {
  const { data, today } = useStore();
  const items = planFor(data, today);
  const done = items.filter((x) => x.done).length;
  const week = weekOf(data, today);
  return (
    <section className="card space-y-2 text-[13px]" data-testid="daily-plan">
      <div className="flex items-center justify-between">
        <h2 className="card-title">خطتي اليوم</h2>
        <span className="tabular-nums text-gold" data-testid="daily-plan-count">{done}/{items.length}</span>
      </div>
      <ul className="space-y-1">
        {items.map((x) => (
          <li key={x.id}>
            <button className="flex w-full items-start gap-2 text-right" onClick={() => go(x.route)} data-testid={`plan-${x.id}`}>
              <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${x.done ? 'border-emerald-500 bg-emerald-500/20 text-emerald-500' : 'border-line/50'}`}>{x.done ? '✓' : ''}</span>
              <span className="flex-1"><b>{x.title}</b> <span className="text-[11px] text-muted">({x.progress})</span><br /><span className="text-[11px] text-muted">{x.why}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-end gap-1 pt-1" aria-label="أسبوعك" data-testid="daily-plan-week">
        {week.map((d) => <div key={d.date} className="flex flex-1 flex-col items-center gap-0.5"><div className="w-full rounded bg-gold/70" style={{ height: `${4 + (d.done / d.total) * 28}px` }} title={`${d.date}: ${d.done}/${d.total}`} /><span className="text-[9px] text-muted tabular-nums">{d.date.slice(8)}</span></div>)}
      </div>
      <p className="text-[11px] text-muted">تكتمل البنود تلقائياً من العدّادات والنية والطلبات. والأسبوع وصفي لترى ما داومت عليه؛ لا وعد بنتيجة.</p>
    </section>
  );
}
