// عرض الوفق المثلث لعدد (src/lib/wafq.ts): حساب فقط، بلا حمل ولا كتابة ولا خادم.
import { useState } from 'react';
import { BUDUH_LETTERS, MUTHALLATH, WAFQ_NOTE, WAFQ_SOURCE, wafqMuthallath } from '../lib/wafq';

export function WafqGrid({ n, label }: { n: number; label: string }) {
  const r = wafqMuthallath(n);
  return (
    <div className="rounded-xl border border-line/30 p-2" data-testid="wafq-item">
      <div className="mb-1 text-[12px]"><b>{label}</b>: <span className="tabular-nums text-gold">{n}</span></div>
      {r.ok ? (
        <div className="flex flex-wrap items-start gap-3">
          <table className="border-collapse text-center tabular-nums" data-testid="wafq-grid">
            <tbody>{r.grid.map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j} className="h-10 w-14 border border-gold/50 text-[14px]" title={`بيت ${BUDUH_LETTERS[i][j]}`}>{v}</td>)}</tr>)}</tbody>
          </table>
          <div className="text-[11px] text-muted">
            <div>{n} − {MUTHALLATH.tarh} (الطرح) = {r.remainder}؛ ÷ 3 = {r.key} يوضع في بيت الألف، ثم بزيادة واحد على ترتيب «بطد زهج واح».</div>
            <div data-testid="wafq-sums">المجاميع الثمانية (3 صفوف، 3 أعمدة، قطران): {r.sums.join('، ')}</div>
          </div>
        </div>
      ) : <p className="text-[12px] text-muted" data-testid="wafq-none">{r.reason}</p>}
    </div>
  );
}

export default function WafqCard({ targets }: { targets: { label: string; n: number }[] }) {
  const [custom, setCustom] = useState('');
  const cn = Number(custom);
  return (
    <div className="space-y-2 text-[13px]" data-testid="wird-wafq">
      <p><b>المصدر:</b> {WAFQ_SOURCE}. المثلث مفتاحه 1 ومغلاقه 9 وطرحه 12 ووفقه 15 (ص61)؛ ومثال الكتاب: 357 ← 115…123 (ص61)، والطريقة: يُطرح 12 ويُقسم الباقي على 3 فيوضع في بيت الألف ثم بزيادة واحد (ص112) على ترتيب ص57.</p>
      {targets.map((t) => <WafqGrid key={t.label} n={t.n} label={t.label} />)}
      <label className="flex flex-wrap items-center gap-2 text-[12px]">عدد آخر:
        <input className="input w-32" inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ''))} aria-label="عدد للوفق" data-testid="wafq-input" />
      </label>
      {cn > 0 && <WafqGrid n={cn} label="العدد المدخل" />}
      <p className="text-[11px] text-muted">لا يُنشأ المربع وما فوقه: مثال المربع في ص61 لا تتساوى صفوفه في المطبوع، وطريقة «المجبور» لم تُشرح. ولا يُكمَل المثلث لعدد لا ينقسم باقيه على 3. ومربع التكسير (ص547 من شمس المعارف) في تبويب «البسط والتكسير».</p>
      <p className="text-[11px] text-muted">{WAFQ_NOTE}</p>
    </div>
  );
}
