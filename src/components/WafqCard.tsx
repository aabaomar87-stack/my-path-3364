// عرض الوفق المثلث لعدد (src/lib/wafq.ts): حساب فقط، بلا حمل ولا كتابة ولا خادم.
import { useState } from 'react';
import { BORDERED_FIXES, BUDUH_LETTERS, MURABBA_TARH, MUTHALLATH, tarhOf, WAFQ_NOTE, WAFQ_SOURCE, wafqFard, wafqMurabba, wafqMuthallath } from '../lib/wafq';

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
      ) : <p className="text-[12px] text-muted" data-testid="wafq-none">المثلث: {r.reason}</p>}
      <MurabbaGrid n={n} />
      <FardGrids n={n} />
    </div>
  );
}

function MurabbaGrid({ n }: { n: number }) {
  const r = wafqMurabba(n);
  if (!r.ok) return <p className="mt-1 text-[12px] text-muted">المربع: {r.reason}</p>;
  return (
    <div className="mt-2 flex flex-wrap items-start gap-3">
      <table className="border-collapse text-center tabular-nums" data-testid="wafq-murabba">
        <tbody>{r.grid.map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j} className={`h-9 w-14 border border-gold/50 text-[13px] ${r.jabred[i][j] ? 'bg-gold/15' : ''}`}>{v}</td>)}</tr>)}</tbody>
      </table>
      <div className="text-[11px] text-muted">
        <div>المربع (مربع هرمس، ص33): {n} − {MURABBA_TARH} = {n - MURABBA_TARH}؛ الربع الصحيح {r.key} مفتاحاً{r.jabr ? `، والباقي ${r.jabr} يُجبر به أول الدور الرابع (البيوت المظللة)` : '، بلا جبر'}.</div>
        <div data-testid="wafq-murabba-sums">المجاميع العشرة: {r.sums.join('، ')}</div>
      </div>
    </div>
  );
}

function FardGrids({ n }: { n: number }) {
  const rs = ([5, 7, 9] as const).map((s) => wafqFard(n, s));
  return (
    <details className="mt-2" data-testid="wafq-fard">
      <summary className="cursor-pointer text-[12px]">المخمس والمسبع والمتسع: {rs.map((r) => `${r.size}×${r.size} ${r.ok ? '✓' : '—'}`).join('، ')}</summary>
      {rs.map((r) => r.ok ? (
        <div key={r.size} className="mt-2 overflow-x-auto" data-testid={`wafq-fard-${r.size}`}>
          <div className="text-[11px] text-muted">{r.size}×{r.size}: {n} − {tarhOf(r.size)} = {n - tarhOf(r.size)}؛ ÷ {r.size} = {r.key} في البيت الأول ثم بزيادة واحد على ترتيب ص57–58 ({BORDERED_FIXES[r.size]}). المجاميع كلها {[...new Set(r.sums)].join('، ')}.</div>
          <table className="mt-1 border-collapse text-center tabular-nums"><tbody>{r.grid.map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j} className="h-7 min-w-[2.4rem] border border-gold/40 px-0.5 text-[11px]">{v}</td>)}</tr>)}</tbody></table>
        </div>
      ) : <p key={r.size} className="mt-1 text-[11px] text-muted">{r.size}×{r.size}: {r.reason}</p>)}
    </details>
  );
}

export default function WafqCard({ targets }: { targets: { label: string; n: number }[] }) {
  const [custom, setCustom] = useState('');
  const cn = Number(custom);
  return (
    <div className="space-y-2 text-[13px]" data-testid="wird-wafq">
      <p><b>المصدر:</b> {WAFQ_SOURCE}.</p>
      <p><b>المثلث:</b> طرحه 12 ووفقه 15 (ص61)؛ يُطرح 12 ويُقسم الباقي على 3 فيوضع في بيت الألف ثم بزيادة واحد (ص112) على ترتيب «بطد زهج واح» (ص57)؛ مثال الكتاب 357 ← 115…123. ولا ينزل فيه إلا ما له ثلث صحيح، والمجبور «إحدى جهتيه مخروم بواحد» فلا يُنشأ (الأصول والضوابط ص32).</p>
      <p><b>المربع:</b> مربع هرمس (ص33)، طرحه 30 (ص61)؛ «يُؤخذ الربع الصحيح ويُجبر ما بقي في أول الدور الرابع… فيكون وفقاً كاملاً» (ص33). ومثال ص61 (476 «مجبور بالاثنين») هو هذا المربع قبل الجبر، مجموعه في المطبوع 474 مع خطأين مطبعيين، وبالجبر باثنين يتم 476.</p>
      {targets.map((t) => <WafqGrid key={t.label} n={t.n} label={t.label} />)}
      <label className="flex flex-wrap items-center gap-2 text-[12px]">عدد آخر:
        <input className="input w-32" inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ''))} aria-label="عدد للوفق" data-testid="wafq-input" />
      </label>
      {cn > 0 && <WafqGrid n={cn} label="العدد المدخل" />}
      <p><b>المخمس والمسبع والمتسع:</b> «مطوَّقة» من بغية المشتاق ص57–58 (ثلاثة في الوسط ثم طوق حوله…)؛ وتنزيل العدد بالقاعدة العامة (الأصول والضوابط ص32): «تأخذ مساحة الوفق إلا واحداً فيضرب في نصف الضلع… يسقط من تلك الكمية ويؤخذ… خامسها في المخمس»، و«الكسر ليس له مدخل». فالطرح 60 و168 و360.</p>
      <p className="text-[11px] text-muted">لا يُنشأ لعدد: المثمن والأزواج فوقه، والعشرة فما فوق (لم يُنقل ترتيبها). ومربع التكسير (ص547 من شمس المعارف) في تبويب «البسط والتكسير».</p>
      <p className="text-[11px] text-muted">{WAFQ_NOTE}</p>
    </div>
  );
}
