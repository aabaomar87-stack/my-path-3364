// لوحة الرمل: أربع طرق إدخال (تُسجَّل الطريقة)، لوحة الاشتقاق، وجدول البيوت منفصلاً.
import { useMemo, useState } from 'react';
import { Dice5, Grid3x3, Hand, ShieldAlert, Trash2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Empty, Field, Tabs, confirmAction } from '../components/ui';
import {
  CLASS_LABEL, deriveShield, FIGURES, figureOf, houses, HOUSE_TOPICS, keyOf, metaOf, METHOD_LABEL, mothersFromCounts, POSSIBLE_JUDGES, randomMothers,
  type CastMethod, type Figure
} from '../lib/geomancy';
import { SOURCE } from '../lib/sources';
import { uid } from '../lib/crypto';
import type { RamlCast } from '../lib/types';

const CLS_COLOR = { good: 'text-emerald border-emerald/30', bad: 'text-danger border-danger/30', mixed: 'text-gold border-gold/30' } as const;

export function FigureDots({ f, size = 'md' }: { f: Figure; size?: 'sm' | 'md' }) {
  const d = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5';
  return (
    <div className="flex flex-col items-center gap-1" aria-label={metaOf(f).ar}>
      {f.map((r, i) => (
        <div key={i} className="flex gap-1.5">{Array.from({ length: r }).map((_, j) => <span key={j} className={`${d} rounded-full bg-current`} />)}</div>
      ))}
    </div>
  );
}

function FigureCell({ f, label, testid }: { f: Figure; label: string; testid?: string }) {
  const m = metaOf(f);
  return (
    <div className={`flex flex-col items-center gap-1 rounded-xl border bg-surface/40 p-2 text-center ${CLS_COLOR[m.cls]}`} data-testid={testid} title={m.meaning}>
      <span className="text-[10px] text-muted">{label}</span>
      <FigureDots f={f} />
      <span className="text-[12px] font-bold text-ink">{m.ar}</span>
    </div>
  );
}

export function latestCast(casts: RamlCast[]): Figure[] | null {
  const c = [...casts].sort((a, b) => b.at - a.at)[0];
  return c ? c.mothers.map(figureOf) : null;
}

export default function RamlTab({ question = '' }: { question?: string }) {
  const { data, update } = useStore();
  const toast = useToast();
  const [method, setMethod] = useState<CastMethod>('taps');
  const [q, setQ] = useState(question);
  const [counts, setCounts] = useState<number[]>(() => Array(16).fill(0));
  const [manual, setManual] = useState<string[]>(['1111', '1111', '1111', '1111']);
  const [view, setView] = useState<string | null>(null);
  const casts = [...data.casts].sort((a, b) => b.at - a.at);
  const current = casts.find((c) => c.id === view) ?? casts[0] ?? null;
  const shield = useMemo(() => (current ? deriveShield(current.mothers.map(figureOf)) : null), [current]);

  const save = (mothers: Figure[], extra?: Partial<RamlCast>) => {
    const c: RamlCast = { id: uid(), at: Date.now(), question: q.trim(), method, mothers: mothers.map(keyOf), judge: keyOf(deriveShield(mothers).judge), ...extra };
    update('casts', (l) => [...l, c]);
    setView(c.id);
    toast({ kind: 'success', title: 'حُفظت الضربة', body: METHOD_LABEL[method] });
  };
  const cast = () => {
    try {
      if (method === 'random') save(randomMothers());
      else if (method === 'mothers') save(manual.map(figureOf));
      else { save(mothersFromCounts(counts), { counts }); setCounts(Array(16).fill(0)); }
    } catch (e) { toast({ kind: 'error', title: (e as Error).message }); }
  };
  const filled = counts.filter((c) => c > 0).length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gold/25 bg-gold/5 p-3 text-[12px] leading-relaxed">
        <ShieldAlert className="ml-1 inline h-4 w-4 text-gold" />
        {SOURCE['raml-sharia'].summary}
      </div>
      <Card title="ضربة جديدة" icon={<Hand className="h-5 w-5" />}>
        <Field label="السؤال أو الطلب"><input aria-label="سؤال الرمل" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثال: أريد مالاً الآن" /></Field>
        <div className="mt-3"><Tabs value={method} onChange={setMethod} tabs={[
          { id: 'taps', label: 'نقر يدوي' }, { id: 'dots', label: 'عدد النقاط' }, { id: 'random', label: 'توليد رقمي' }, { id: 'mothers', label: 'الأمهات مباشرة' }
        ]} /></div>
        <p className="mb-2 text-[12px] text-muted">{METHOD_LABEL[method]}{method === 'random' && ' — ليس ضرباً مادياً للرمل، ويُسجَّل كذلك.'}</p>
        {(method === 'taps' || method === 'dots') && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="raml-rows">
            {[0, 1, 2, 3].map((m) => (
              <div key={m} className="rounded-xl border border-line/15 p-2">
                <div className="mb-1 text-center text-[11px] text-muted">الأم {m + 1}</div>
                {[0, 1, 2, 3].map((r) => {
                  const i = m * 4 + r;
                  return method === 'taps' ? (
                    <button key={r} aria-label={`سطر ${i + 1}`} className="mb-1 flex w-full items-center justify-between rounded-lg border border-line/15 px-2 py-1.5 text-sm hover:border-gold/40" onClick={() => setCounts((c) => c.map((x, k) => (k === i ? x + 1 : x)))}>
                      <span className="text-[11px] text-muted">سطر {i + 1}</span><span className="font-bold">{counts[i] || '—'}</span>
                    </button>
                  ) : (
                    <input key={r} aria-label={`نقاط السطر ${i + 1}`} type="number" min={1} className="input mb-1 py-1 text-center" value={counts[i] || ''} onChange={(e) => setCounts((c) => c.map((x, k) => (k === i ? Math.max(0, Math.floor(+e.target.value || 0)) : x)))} />
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {method === 'mothers' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {manual.map((k, m) => (
              <Field key={m} label={`الأم ${m + 1}`}>
                <select aria-label={`الأم ${m + 1}`} className="input" value={k} onChange={(e) => setManual((x) => x.map((y, j) => (j === m ? e.target.value : y)))}>
                  {FIGURES.map((f) => <option key={f.key} value={f.key}>{f.ar} ({f.key.split('').map((r) => (r === '1' ? '•' : '••')).join(' | ')})</option>)}
                </select>
              </Field>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn-gold" onClick={cast} data-testid="raml-cast" disabled={(method === 'taps' || method === 'dots') && filled < 16}>
            <Dice5 className="ml-1 inline h-4 w-4" />{method === 'random' ? 'ولّد واحفظ' : 'استخرج واحفظ'}
          </button>
          {(method === 'taps' || method === 'dots') && <span className="text-[12px] text-muted">{filled}/16 سطراً · الفردي نقطة والزوجي نقطتان</span>}
          {(method === 'taps' || method === 'dots') && filled > 0 && <button className="btn-ghost text-xs" onClick={() => setCounts(Array(16).fill(0))}>تصفير</button>}
        </div>
      </Card>

      {current && shield ? (
        <>
          <Card title={<span>لوحة الاشتقاق {current.question && <span className="text-sm text-muted">· {current.question}</span>}</span>} icon={<Grid3x3 className="h-5 w-5" />}>
            <div className="mb-2 text-[11px] text-muted">{new Date(current.at).toLocaleString('ar')} · {METHOD_LABEL[current.method as CastMethod] ?? current.method}</div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" data-testid="raml-board">
              {shield.mothers.map((f, i) => <FigureCell key={`m${i}`} f={f} label={`الأم ${i + 1}`} />)}
              {shield.daughters.map((f, i) => <FigureCell key={`d${i}`} f={f} label={`البنت ${i + 1}`} />)}
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {shield.nieces.map((f, i) => <FigureCell key={`n${i}`} f={f} label={`المتولدة ${i + 1}`} />)}
            </div>
            <div className="mx-auto mt-2 grid max-w-md grid-cols-2 gap-2">
              <FigureCell f={shield.rightWitness} label="الشاهد الأيمن" testid="raml-right" />
              <FigureCell f={shield.leftWitness} label="الشاهد الأيسر" testid="raml-left" />
            </div>
            <div className="mx-auto mt-2 grid max-w-md grid-cols-2 gap-2">
              <FigureCell f={shield.judge} label="الحاكم" testid="raml-judge" />
              <FigureCell f={shield.reconciler} label="الشكل 16 (الحاكم + الأم الأولى)" />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              القاعدة: البنات بقلب الأمهات (السطر الأول من كل أم = البنت الأولى…)، والمتولدات بجمع كل شكلين (فردي = نقطة، زوجي = نقطتان)، والشاهدان من المتولدات، والحاكم من الشاهدين.
              الحاكم زوجي النقاط دائماً، فلا يخرج إلا أحد ثمانية أشكال: {POSSIBLE_JUDGES.map((id) => FIGURES.find((f) => f.id === id)!.ar).join('، ')}.
              [{SOURCE['raml-ss'].author}، {SOURCE['raml-ss'].page}]
            </p>
          </Card>
          <Card title="جدول البيوت الاثني عشر (منفصل عن لوحة الاشتقاق)">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="raml-houses">
              {houses(shield).map((f, i) => {
                const m = metaOf(f);
                return (
                  <div key={i} className={`flex items-center gap-3 rounded-xl border p-2 ${CLS_COLOR[m.cls]}`}>
                    <FigureDots f={f} size="sm" />
                    <div className="text-[12px]">
                      <div className="font-bold text-ink">البيت {i + 1}: {m.ar}</div>
                      <div className="text-muted">{HOUSE_TOPICS[i]}</div>
                      <div>{CLASS_LABEL[m.cls]}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-muted">الترتيب المعتمد هو المشهور: الأمهات للبيوت 1–4، والبنات 5–8، والمتولدات 9–12. بعض المدارس تبدأ التوزيع بغير ذلك أو تجعل الشهود والحاكم خارج البيوت؛ والتصنيف «مُيسِّر/مُعسِّر» دلالة موروثة لا حكم على الواقع. [{SOURCE['raml-skinner'].author}، {SOURCE['raml-skinner'].page}]</p>
          </Card>
        </>
      ) : <Empty text="لم تُضرب أي ضربة بعد." />}

      <Card title="دلالات الأشكال الستة عشر">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="raml-figures">
          {FIGURES.map((f) => (
            <div key={f.key} className={`flex items-center gap-3 rounded-xl border p-2 ${CLS_COLOR[f.cls]}`}>
              <FigureDots f={figureOf(f.key)} size="sm" />
              <div className="text-[12px]"><b className="text-ink">{f.ar}</b> <span className="text-muted" dir="ltr">{f.latin}</span> · {CLASS_LABEL[f.cls]}<div className="text-muted">{f.meaning}</div></div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">المصدر: {SOURCE['raml-ss'].title} — {SOURCE['raml-ss'].page}. أسماء بعض الأشكال تختلف بين النسخ العربية.</p>
      </Card>

      {casts.length > 0 && (
        <Card title={`الضربات المحفوظة (${casts.length})`}>
          <ul className="space-y-1" data-testid="raml-history">
            {casts.map((c) => (
              <li key={c.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[13px] ${current?.id === c.id ? 'border-gold/40' : 'border-line/15'}`}>
                <button className="text-right" onClick={() => setView(c.id)}>{c.question || 'بلا سؤال'} <span className="text-[11px] text-muted">· {new Date(c.at).toLocaleString('ar')} · {METHOD_LABEL[c.method as CastMethod]?.split(':')[0] ?? c.method} · الحاكم {metaOf(deriveShield(c.mothers.map(figureOf)).judge).ar}</span></button>
                <button aria-label="حذف الضربة" className="text-danger" onClick={() => confirmAction('حذف هذه الضربة؟') && update('casts', (l) => l.filter((x) => x.id !== c.id))}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
