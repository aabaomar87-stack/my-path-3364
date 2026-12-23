// بطاقة «ورد الفجر»: الأذكار المأثورة بعدّاد (في data.adhkar)، والأسماء الموافقة لعدد اسمك، والأسماء بحسب الحاجة، والدعاء المصوغ، والدعاء المأثور.
import { useMemo } from 'react';
import { Check, RotateCcw, Sunrise } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { DEFAULT_ABJAD } from '../lib/abjad';
import { FAJR_ADHKAR, FAJR_AFTER, FAJR_ASMA, FAJR_IDS, FAJR_NEEDS, FAJR_NOTE, fajrDua, fajrPairs, fajrProgress } from '../lib/fajrWird';

const Src = ({ s, url }: { s: string; url?: string }) => url
  ? <a className="text-[11px] text-gold underline" href={url} target="_blank" rel="noopener noreferrer">{s}</a>
  : <span className="text-[11px] text-muted">{s}</span>;

export default function FajrWird() {
  const { data, today, update } = useStore();
  const mt = data.settings.myTimes;
  const counts = data.adhkar.find((d) => d.date === today)?.counts ?? {};
  const prog = fajrProgress(counts);
  const { value, pairs } = useMemo(() => fajrPairs(mt.profileName, { ...DEFAULT_ABJAD, school: mt.abjad }), [mt.profileName, mt.abjad]);
  const dua = useMemo(() => fajrDua(pairs), [pairs]);

  const write = (fn: (c: Record<string, number>) => Record<string, number>) =>
    update('adhkar', (list) => {
      const cur = list.find((d) => d.date === today)?.counts ?? {};
      return [...list.filter((d) => d.date !== today), { date: today, counts: fn(cur) }].sort((a, b) => a.date.localeCompare(b.date)).slice(-400);
    });
  const tap = (id: string, target: number) => write((c) => ({ ...c, [id]: Math.min(target, (c[id] ?? 0) + 1) }));
  const reset = () => write((c) => { const n = { ...c }; for (const id of FAJR_IDS) delete n[id]; return n; });

  return (
    <div className="space-y-4" data-testid="fajr-wird">
      <Card title="أولاً: ورد الفجر والصباح" icon={<Sunrise className="h-5 w-5" />}
        action={<button className="btn-ghost inline-flex min-h-[40px] items-center gap-1 px-3 text-xs" onClick={reset} data-testid="fajr-reset"><RotateCcw className="h-4 w-4" />إعادة الورد</button>}>
        <div className="mb-2 text-sm font-bold" data-testid="fajr-progress">{prog.done} من {prog.total}</div>
        <ul className="space-y-2">
          {FAJR_ADHKAR.map((d) => {
            const n = counts[d.id] ?? 0; const done = n >= d.target;
            return (
              <li key={d.id} className={`flex items-center gap-3 rounded-xl border p-2 ${done ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-line/30'}`} data-testid="fajr-item">
                <button className="flex h-12 min-w-[56px] items-center justify-center rounded-xl border border-gold/50 text-sm font-bold tabular-nums" onClick={() => tap(d.id, d.target)} aria-label={`عدّ ${d.text}`} data-testid="fajr-tap">
                  {done ? <Check className="h-5 w-5 text-emerald-500" /> : `${n}/${d.target}`}
                </button>
                <div className="min-w-0 text-[13px]">
                  <div className="font-bold">{d.text} <span className="font-normal text-gold">{d.countLabel}</span></div>
                  <Src s={d.source} url={d.url} />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] text-muted">التسبيح والتحميد والتكبير وتمام المائة واردة «دبر كل صلاة»، والمعوذات و«سبحان الله وبحمده» في الصباح والمساء. الأعداد هي الواردة في النص فقط.</p>
      </Card>

      <Card title="ثانياً: الأسماء الموافقة لحساب اسمك">
        {!value ? <p className="text-sm text-muted" data-testid="fajr-no-name">أدخل اسمك في الملف الشخصي (يبقى على جهازك) لتظهر الأسماء الموافقة.</p> : (
          <div className="text-[13px]" data-testid="fajr-pairs">
            <p>وفق حساب الجُمَّل الكبير، قيمة اسمك <b className="tabular-nums text-gold">{value}</b>. تركيبات توافقه عدديًا دون احتساب «يا»:</p>
            {!pairs.length && <p className="mt-1 text-muted">لا يوجد اسمان مجموعهما هذا العدد.</p>}
            <ul className="mt-2 grid gap-2 sm:grid-cols-3">
              {pairs.map((p) => (
                <li key={p.names.join()} className="rounded-xl border border-line/30 p-2" data-testid="fajr-pair">
                  <div className="font-bold text-gold">{p.names.map((n) => `يا ${n}`).join(' ')}</div>
                  <div className="tabular-nums text-muted" dir="ltr">{p.values.join(' + ')} = {p.total}</div>
                  {p.gist && <div className="text-[12px]">{p.gist}</div>}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-muted">التوافق هنا عددي، ولا يوجد دليل ثابت على تخصيص عدد معين للتلاوة بناءً على اسمك.</p>
          </div>
        )}
      </Card>

      <Card title="ثالثاً: الأسماء بحسب حاجاتك">
        <table className="w-full text-[13px]" data-testid="fajr-needs">
          <thead><tr className="text-muted"><th className="text-right">الحاجة</th><th className="text-right">الدعاء بالأسماء</th></tr></thead>
          <tbody>{FAJR_NEEDS.map((r) => <tr key={r.need} className="border-t border-line/20"><td className="py-1">{r.need}</td><td className="py-1 text-gold">{r.names.map((n) => `يا ${n}`).join(' ')}</td></tr>)}</tbody>
        </table>
        <p className="mt-1 text-[11px]">{FAJR_ASMA.text} <Src s={FAJR_ASMA.source} url={FAJR_ASMA.url} /></p>
      </Card>

      <Card title="رابعاً: دعاؤك الخاص للفجر">
        <div className="space-y-2 text-[14px] leading-8" data-testid="fajr-dua">
          <p className="text-center font-bold">بسم الله الرحمن الرحيم</p>
          {dua.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <p className="mt-2 rounded-xl border border-amber-400/40 p-2 text-[11px]" data-testid="fajr-note">تنبيه: {FAJR_NOTE}</p>
      </Card>

      <Card title="خامساً: دعاء مأثور بعد صلاة الفجر">
        <div className="text-[14px]" data-testid="fajr-after">
          <p className="text-muted">{FAJR_AFTER.intro}</p>
          <p className="my-1 font-bold">«{FAJR_AFTER.text}»</p>
          <Src s={FAJR_AFTER.source} url={FAJR_AFTER.url} />
        </div>
      </Card>
    </div>
  );
}
