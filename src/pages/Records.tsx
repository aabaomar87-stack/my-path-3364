import { useMemo, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, BookMarked, GitCompare, PiggyBank, Plus, Trash2, Wallet, Search } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Bar, Card, Empty, Field, Modal, PageHeader, Stat, Tabs } from '../components/ui';
import { EVENT_META, EXPENSE_CATEGORIES, INCOME_CATEGORIES, LOG_META } from '../lib/constants';
import { uid } from '../lib/crypto';
import { formatGregorian, formatHijri, monthKey, AR_MONTHS } from '../lib/dates';
import { reduceDate, symbolicKind } from '../lib/numerology';
import { financeTotals, savedForGoal } from '../lib/stats';
import type { FinanceEntry, LogEntry, LogKind } from '../lib/types';

type Tab = 'finance' | 'log' | 'compare';

export function money(n: number, cur: string) {
  return `${n.toLocaleString('en-US', { maximumFractionDigits: 3 })} ${cur}`;
}

export default function Records() {
  const [tab, setTab] = useState<Tab>('finance');
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="السجل الشخصي والمالي" title="توثيق الحياة والمال" subtitle="الدخل والمصروفات والادخار، المشاريع والأفكار الاستثمارية، القرارات المهمة، الإنجازات، الملاحظات اليومية والأحداث." />
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'finance', label: 'المالية', icon: <Wallet className="h-4 w-4" /> },
        { id: 'log', label: 'السجل الشخصي', icon: <BookMarked className="h-4 w-4" /> },
        { id: 'compare', label: 'المقارنة بالتواريخ', icon: <GitCompare className="h-4 w-4" /> }
      ]} />
      {tab === 'finance' && <Finance />}
      {tab === 'log' && <PersonalLog />}
      {tab === 'compare' && <Compare />}
    </div>
  );
}

function Finance() {
  const { data, update, today } = useStore();
  const toast = useToast();
  const cur = data.settings.currency;
  const [month, setMonth] = useState(monthKey(today));
  const [type, setType] = useState<FinanceEntry['type']>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [goalId, setGoalId] = useState('');
  const [goalModal, setGoalModal] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gDeadline, setGDeadline] = useState('');

  const from = `${month}-01`, to = `${month}-31`;
  const totals = financeTotals(data, from, to);
  const all = financeTotals(data);
  const list = data.finance.filter((f) => f.date >= from && f.date <= to).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const cats = type === 'income' ? INCOME_CATEGORIES : type === 'expense' ? EXPENSE_CATEGORIES : ['ادخار'];

  const add = () => {
    const n = Number(amount.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))));
    if (!n || n <= 0) { toast({ kind: 'error', title: 'أدخل مبلغاً صحيحاً' }); return; }
    update('finance', (l) => [...l, { id: uid(), type, amount: n, category: type === 'saving' ? 'ادخار' : category, date, note, savingGoalId: type === 'saving' && goalId ? goalId : undefined, createdAt: Date.now() }]);
    setAmount(''); setNote('');
    toast({ kind: 'success', title: 'تمت الإضافة' });
  };

  const months = useMemo(() => {
    const set = new Set(data.finance.map((f) => monthKey(f.date)));
    set.add(monthKey(today));
    return [...set].sort().reverse();
  }, [data.finance, today]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="الشهر" className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((m) => <option key={m} value={m}>{AR_MONTHS[Number(m.slice(5)) - 1]} {m.slice(0, 4)}</option>)}
        </select>
        <span className="text-xs text-muted">الرصيد الكلي المتبقي (دخل − مصروف − ادخار): <b className={all.balance >= 0 ? 'text-emerald' : 'text-danger'}>{money(all.balance, cur)}</b></span>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="الدخل" value={money(totals.income, cur)} accent="text-emerald" />
        <Stat label="المصروفات" value={money(totals.expense, cur)} accent="text-danger" />
        <Stat label="الادخار" value={money(totals.saving, cur)} />
        <Stat label="صافي الشهر" value={money(totals.balance, cur)} accent={totals.balance >= 0 ? 'text-emerald' : 'text-danger'} sub={totals.income ? `نسبة الادخار ${Math.round((totals.saving / totals.income) * 100)}%` : undefined} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="إضافة حركة مالية" icon={<Plus className="h-5 w-5" />}>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-line/15 p-1">
              {([['income', 'دخل'], ['expense', 'مصروف'], ['saving', 'ادخار']] as const).map(([k, l]) => (
                <button type="button" key={k} onClick={() => { setType(k); setCategory(k === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]); }} className={`tab py-1.5 ${type === k ? 'tab-active' : ''}`}>{l}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label={`المبلغ (${cur})`}><input aria-label="المبلغ" className="input" inputMode="decimal" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.000" /></Field>
              <Field label="التاريخ"><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            </div>
            {type === 'saving' ? (
              <Field label="هدف الادخار">
                <select className="input" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                  <option value="">ادخار عام</option>
                  {data.savingGoals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                </select>
              </Field>
            ) : (
              <Field label="الفئة"><select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select></Field>
            )}
            <Field label="ملاحظة"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <button className="btn-gold w-full" type="submit">إضافة</button>
          </form>
        </Card>

        <Card className="lg:col-span-3" title="حركات الشهر" icon={<Wallet className="h-5 w-5" />}>
          {list.length === 0 ? <Empty text="لا حركات مالية في هذا الشهر." /> : (
            <ul className="max-h-[440px] space-y-1.5 overflow-y-auto">
              {list.map((f) => (
                <li key={f.id} className="group flex items-center gap-3 rounded-xl border border-line/10 bg-surface/30 px-3 py-2">
                  {f.type === 'income' ? <ArrowDownCircle className="h-5 w-5 text-emerald" /> : f.type === 'expense' ? <ArrowUpCircle className="h-5 w-5 text-danger" /> : <PiggyBank className="h-5 w-5 text-gold" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{f.category}{f.savingGoalId ? ` · ${data.savingGoals.find((g) => g.id === f.savingGoalId)?.title ?? ''}` : ''}</div>
                    <div className="truncate text-[11px] text-muted">{formatGregorian(f.date)}{f.note ? ` · ${f.note}` : ''}</div>
                  </div>
                  <div className={`font-display font-bold ${f.type === 'income' ? 'text-emerald' : f.type === 'expense' ? 'text-danger' : 'text-gold'}`}>{f.type === 'expense' ? '−' : '+'}{money(f.amount, cur)}</div>
                  <button className="icon-btn h-7 w-7 opacity-50 group-hover:opacity-100" onClick={() => { if (confirm('حذف هذه الحركة؟')) update('finance', (l) => l.filter((x) => x.id !== f.id)); }} aria-label="حذف"><Trash2 className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="الأهداف المالية والادخار" icon={<PiggyBank className="h-5 w-5" />} action={<button className="btn-ghost px-3 py-1.5" onClick={() => setGoalModal(true)}><Plus className="h-4 w-4" />هدف ادخار</button>}>
        {data.savingGoals.length === 0 ? <Empty text="أضف هدف ادخار (مثل: صندوق الطوارئ، رسوم الدراسة، الاستثمار)." /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.savingGoals.map((g) => {
              const saved = savedForGoal(data, g.id);
              const pct = g.target ? Math.min(100, (saved / g.target) * 100) : 0;
              return (
                <div key={g.id} className="group rounded-2xl border border-line/15 bg-surface/40 p-3">
                  <div className="flex items-start justify-between"><div className="font-bold">{g.title}</div>
                    <button className="icon-btn h-7 w-7 opacity-50 group-hover:opacity-100" onClick={() => { if (confirm('حذف هدف الادخار؟ (تبقى الحركات محفوظة)')) update('savingGoals', (l) => l.filter((x) => x.id !== g.id)); }} aria-label="حذف"><Trash2 className="h-3.5 w-3.5" /></button></div>
                  <div className="mt-1 text-xs text-muted">{money(saved, cur)} من {money(g.target, cur)}{g.deadline ? ` · حتى ${formatGregorian(g.deadline)}` : ''}</div>
                  <div className="mt-2 flex items-center gap-2"><Bar value={pct} color={pct >= 100 ? 'bg-emerald' : 'bg-gold'} /><span className="text-xs">{Math.round(pct)}%</span></div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal open={goalModal} onClose={() => setGoalModal(false)} title="هدف ادخار جديد">
        <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          const t = Number(gTarget);
          if (!gTitle.trim() || !t) return;
          update('savingGoals', (l) => [...l, { id: uid(), title: gTitle.trim(), target: t, deadline: gDeadline || undefined, createdAt: Date.now() }]);
          setGTitle(''); setGTarget(''); setGDeadline(''); setGoalModal(false);
        }}>
          <Field label="اسم الهدف"><input className="input" autoFocus required value={gTitle} onChange={(e) => setGTitle(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={`المبلغ المستهدف (${cur})`}><input className="input" inputMode="decimal" dir="ltr" required value={gTarget} onChange={(e) => setGTarget(e.target.value)} /></Field>
            <Field label="الموعد"><input type="date" className="input" value={gDeadline} onChange={(e) => setGDeadline(e.target.value)} /></Field>
          </div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setGoalModal(false)}>إلغاء</button><button className="btn-gold">حفظ</button></div>
        </form>
      </Modal>
    </div>
  );
}

function PersonalLog() {
  const { data, update, today } = useStore();
  const [filter, setFilter] = useState<LogKind | 'all'>('all');
  const [q, setQ] = useState('');
  const [f, setF] = useState<Omit<LogEntry, 'id' | 'createdAt'>>({ kind: 'decision', title: '', body: '', date: today, tags: [] });
  const [tags, setTags] = useState('');
  const list = data.logs
    .filter((l) => (filter === 'all' || l.kind === filter) && (!q || (l.title + l.body + l.tags.join(' ')).includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-2" title="تسجيل جديد" icon={<Plus className="h-5 w-5" />}>
        <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim()) return;
          update('logs', (l) => [...l, { ...f, title: f.title.trim(), tags: tags.split(/[,،\s]+/).filter(Boolean), id: uid(), createdAt: Date.now() }]);
          setF({ ...f, title: '', body: '' }); setTags('');
        }}>
          <Field label="النوع"><select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as LogKind })}>{Object.entries(LOG_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
          <Field label="العنوان"><input aria-label="عنوان السجل" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="التفاصيل"><textarea className="input min-h-[100px]" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder={f.kind === 'decision' ? 'القرار، البدائل، الأسباب، النتيجة المتوقعة…' : ''} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="التاريخ"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="وسوم"><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="عمل، دراسة" /></Field>
          </div>
          <button className="btn-gold w-full" type="submit">حفظ في السجل</button>
        </form>
      </Card>
      <Card className="lg:col-span-3" title="السجل" icon={<BookMarked className="h-5 w-5" />}>
        <div className="mb-3 flex flex-wrap gap-2">
          <div className="relative flex-1"><Search className="absolute right-3 top-3 h-4 w-4 text-muted" /><input aria-label="بحث" className="input pr-9" placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select aria-label="تصفية" className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as LogKind | 'all')}>
            <option value="all">الكل</option>
            {Object.entries(LOG_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        {list.length === 0 ? <Empty text="لا سجلات بعد." /> : (
          <ul className="max-h-[520px] space-y-2 overflow-y-auto">
            {list.map((l) => (
              <li key={l.id} className="group rounded-2xl border border-line/10 bg-surface/30 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="chip border-gold/30 text-gold">{LOG_META[l.kind].label}</span>
                    <h3 className="mt-1 font-bold">{l.title}</h3>
                  </div>
                  <button className="icon-btn h-7 w-7 opacity-50 group-hover:opacity-100" onClick={() => { if (confirm('حذف السجل؟')) update('logs', (x) => x.filter((y) => y.id !== l.id)); }} aria-label="حذف"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                {l.body && <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-muted">{l.body}</p>}
                <div className="mt-1 flex flex-wrap gap-1 text-[11px] text-muted"><span>{formatGregorian(l.date)} · {formatHijri(l.date)}</span>{l.tags.map((t) => <span key={t} className="chip border-line/20">#{t}</span>)}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Compare() {
  const { data } = useStore();
  type Row = { date: string; title: string; type: string };
  const rows: Row[] = [
    ...data.logs.filter((l) => l.kind !== 'note').map((l) => ({ date: l.date, title: l.title, type: LOG_META[l.kind].label })),
    ...data.events.filter((e) => e.kind === 'decision' || e.kind === 'achievement' || e.kind === 'occasion').map((e) => ({ date: e.date, title: e.title, type: EVENT_META[e.kind].label })),
    ...data.growth.filter((g) => g.kind === 'achievement' || g.status === 'done').map((g) => ({ date: g.date, title: g.title, type: 'إنجاز تطوير ذات' }))
  ].sort((a, b) => b.date.localeCompare(a.date));

  const dist = new Map<number, number>();
  rows.forEach((r) => { const n = reduceDate(r.date, false).single; dist.set(n, (dist.get(n) ?? 0) + 1); });
  const symbolicCount = rows.filter((r) => symbolicKind(Number(r.date.slice(8)))).length;

  return (
    <div className="space-y-4">
      <div className="card border-gold/30 text-xs leading-relaxed text-muted">
        هذا القسم لأغراض <b className="text-ink">التوثيق الشخصي فقط</b>: يعرض أحداثك وإنجازاتك وقراراتك مع اختزال تواريخها. لا يدّعي وجود أي علاقة سببية بين الأرقام والنتائج؛ فالنتائج تصنعها الجهود والقرارات والظروف.
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="أحداث موثّقة" value={rows.length} />
        <Stat label="في أيام رمزية" value={symbolicCount} sub={rows.length ? `${Math.round((symbolicCount / rows.length) * 100)}% (الأيام الرمزية ≈ 23% من الشهر)` : undefined} />
        <Stat label="أكثر اختزال تكراراً" value={[...dist.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'} />
        <Stat label="أنواع مختلفة" value={new Set(rows.map((r) => r.type)).size} />
      </div>
      <Card title="الخط الزمني" icon={<GitCompare className="h-5 w-5" />}>
        {rows.length === 0 ? <Empty text="سجّل قرارات وإنجازات وأحداثاً لتظهر هنا." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-sm">
              <thead><tr className="border-b border-line/15 text-right text-xs text-muted"><th className="py-2">التاريخ</th><th>الحدث</th><th>النوع</th><th>اختزال التاريخ</th><th>يوم رمزي</th></tr></thead>
              <tbody>
                {rows.map((r, i) => {
                  const red = reduceDate(r.date, data.settings.keepMasterNumbers);
                  const k = symbolicKind(Number(r.date.slice(8)));
                  return (
                    <tr key={i} className="border-b border-line/5">
                      <td className="py-2 text-xs">{formatGregorian(r.date)}</td>
                      <td className="font-medium">{r.title}</td>
                      <td className="text-xs text-muted">{r.type}</td>
                      <td className="font-display font-bold text-gold">{red.final}</td>
                      <td className="text-xs">{k === 'four' ? <span className="text-gold">4</span> : k === 'six' ? <span className="text-emerald">6</span> : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
