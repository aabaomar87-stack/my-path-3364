// صفحة «التجارب» المستقلة (شريط التنقل السفلي): سجل التجارب بقفل التوقع، والتحليلات السابقة.
import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import PersonRequest from '../components/PersonRequest';
import PeopleCard from '../components/PeopleCard';
import { CATEGORY, type CategoryId } from '../lib/requests';
import { History, Trash2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, Empty, PageHeader, confirmAction } from '../components/ui';
import { LogTab } from './Requests';
import { VERDICT_COLOR } from '../components/AnalysisView';
import { VERDICT_LABEL, type Verdict } from '../lib/triple';
import { QTYPE_LABEL, type QType } from '../lib/understand';
import type { RouteId } from '../components/Layout';
import type { Experiment } from '../lib/types';

export default function Experiments({ go }: { go: (r: RouteId) => void }) {
  const { data, update } = useStore();
  const [prefill, setPrefill] = useState<Partial<Experiment> | null>(() => {
    const raw = sessionStorage.getItem('mp-exp-prefill');
    if (!raw) return null;
    sessionStorage.removeItem('mp-exp-prefill');
    try { return JSON.parse(raw) as Partial<Experiment>; } catch { return null; }
  });
  const stats = (() => {
    const by = new Map<string, Record<string, number>>();
    for (const e of data.experiments) for (const c of e.categories.length ? e.categories : ['—']) {
      const r = by.get(c) ?? { n: 0, yes: 0, partial: 0, no: 0, unknown: 0, pending: 0 };
      r.n++; r[e.outcome]++; by.set(c, r);
    }
    return [...by.entries()].sort((a, b) => b[1].n - a[1].n);
  })();
  const analyses = [...data.analyses].sort((a, b) => b.at - a.at).slice(0, 30);
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="الأشخاص والتجارب" title="سجل التجارب والتحليلات" subtitle="التوقع يُكتب قبل النتيجة ويُقفل، والنتائج السلبية تُحفظ كالإيجابية. كل شيء على جهازك فقط." />
      <PersonRequest go={go} />
      <PeopleCard />
      <LogTab prefill={prefill} onUsed={() => setPrefill(null)} />
      <Card title="إحصاء وصفي للتجارب" icon={<BarChart3 className="h-5 w-5" />}>
        <div className="overflow-x-auto" data-testid="exp-stats">
          <table className="w-full text-[12px]">
            <thead><tr className="text-muted"><th className="text-right">الباب</th><th>العينة</th><th>تحقق</th><th>جزئياً</th><th>لم يتحقق</th><th>تعذر</th><th>انتظار</th></tr></thead>
            <tbody>{stats.map(([c, r]) => <tr key={c} className="text-center"><td className="text-right">{CATEGORY[c as CategoryId]?.title ?? c}</td><td><b>{r.n}</b></td><td>{r.yes}</td><td>{r.partial}</td><td>{r.no}</td><td>{r.unknown}</td><td>{r.pending}</td></tr>)}</tbody>
          </table>
          {!stats.length && <p className="text-muted">لا تجارب بعد.</p>}
        </div>
        <p className="mt-2 text-[11px] text-muted">أعداد وصفية فقط مع حجم العينة (إجمالي {data.experiments.length}). العينة الصغيرة لا تسمح بأي استنتاج، والمصادفة ليست دليلاً على صحة التنبؤ؛ للمقارنة سجّل أياماً لم تجرّب فيها شيئاً.</p>
      </Card>
      <Card title={`التحليلات السابقة (${data.analyses.length})`} icon={<History className="h-5 w-5" />}>
        {!analyses.length ? <Empty text="لا تحليلات بعد." action={<button className="btn-gold" onClick={() => go('requests')}>اكتب طلباً</button>} /> : (
          <ul className="space-y-2" data-testid="analyses-list">
            {analyses.map((a) => (
              <li key={a.id} className="rounded-xl border border-line/15 px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{a.question}</span>
                  <span className={`chip ${VERDICT_COLOR[a.verdict as Verdict] ?? ''}`}>{VERDICT_LABEL[a.verdict as Verdict] ?? a.verdict}</span>
                </div>
                <div className="text-[11px] text-muted">{new Date(a.at).toLocaleString('ar')} · {QTYPE_LABEL[a.qtype as QType] ?? a.qtype} · {a.place}{a.personName ? ` · ${a.personName}` : ''}</div>
                <details className="mt-1 text-[12px]"><summary className="cursor-pointer text-gold">الحسابات المحفوظة</summary>
                  <div>الجفر: {a.jafr}</div><div>الفلك: {a.astro}</div><div>الرمل: {a.raml}</div>
                </details>
                <div className="mt-1 flex gap-2">
                  <button className="btn-ghost min-h-[40px] px-2 text-xs" onClick={() => setPrefill({ request: a.question, categories: a.categories, analysisId: a.id, personId: a.personId, place: a.place, calc: a.jafr, astro: a.astro, prediction: `قراءة مسجلة قبل النتيجة: ${VERDICT_LABEL[a.verdict as Verdict] ?? a.verdict}` })}>سجّلها تجربة</button>
                  <button className="btn-ghost min-h-[40px] px-2 text-xs text-danger" aria-label="حذف التحليل" onClick={() => confirmAction('حذف هذا التحليل من السجل؟') && update('analyses', (l) => l.filter((x) => x.id !== a.id))}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
