// «أريد شيئاً من شخص»: الاسم والغرض يكفيان لبدء الحساب؛ بيانات الشخص المحفوظ تُستدعى تلقائياً ولا تُطلب مرة أخرى.
import { useMemo, useState } from 'react';
import { HandHelping, Sparkles } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Field } from './ui';
import { openAnalysis } from './ActiveGoals';
import { normalizeAr, type CategoryId } from '../lib/requests';
import { understand, type PeriodKey } from '../lib/understand';
import { PLACES } from '../lib/solar';
import { uid } from '../lib/crypto';
import type { Person } from '../lib/types';
import type { RouteId } from './Layout';

export const PURPOSES: { id: string; label: string; cats: CategoryId[] }[] = [
  { id: 'money', label: 'طلب مبلغ مالي', cats: ['wealth', 'negotiate'] },
  { id: 'help', label: 'طلب مساعدة', cats: ['negotiate'] },
  { id: 'approval', label: 'الحصول على موافقة', cats: ['negotiate'] },
  { id: 'official', label: 'مقابلة مسؤول', cats: ['status'] },
  { id: 'promotion', label: 'طلب ترقية', cats: ['career', 'status'] },
  { id: 'reconcile', label: 'المصالحة', cats: ['reconcile'] },
  { id: 'meet', label: 'التواصل واللقاء', cats: ['love'] },
  { id: 'intimacy', label: 'المودة والعلاقات الحميمة', cats: ['intimacy', 'love'] },
  { id: 'negotiate', label: 'التفاوض والإقناع', cats: ['negotiate'] },
  { id: 'rights', label: 'استرداد الحقوق', cats: ['rights'] },
  { id: 'status', label: 'القبول والوجاهة', cats: ['status', 'presence'] },
  { id: 'other', label: 'غرض آخر أكتبه', cats: [] }
];

/** يطابق الاسم المكتوب مع شخص محفوظ (الاسم الأول أو الكامل) */
export function matchPerson(name: string, people: Person[]): Person | null {
  const n = normalizeAr(name.trim());
  if (!n) return null;
  return people.find((p) => normalizeAr(p.name.trim()) === n) ?? people.find((p) => normalizeAr(p.name.trim().split(/\s+/)[0]) === n.split(/\s+/)[0]) ?? null;
}

export default function PersonRequest({ go }: { go: (r: RouteId) => void }) {
  const { data, update } = useStore();
  const toast = useToast();
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('money');
  const [other, setOther] = useState('');
  const [extra, setExtra] = useState({ mother: '', birthDate: '', birthTime: '', birthPlace: '', relation: '', details: '' });
  const [period, setPeriod] = useState<PeriodKey>('today');
  const [keep, setKeep] = useState(true);
  const saved = useMemo(() => matchPerson(name, data.people), [name, data.people]);
  const P = PURPOSES.find((x) => x.id === purpose)!;

  const run = () => {
    if (!name.trim()) { toast({ kind: 'error', title: 'اكتب اسم الشخص' }); return; }
    const label = purpose === 'other' ? other.trim() : P.label;
    if (!label) { toast({ kind: 'error', title: 'اكتب الغرض' }); return; }
    const cats = purpose === 'other' ? understand(label, { people: data.people }).categories : P.cats;
    if (!cats.length) { toast({ kind: 'error', title: 'لم يتحدد باب الغرض', body: 'اختر غرضاً من القائمة أو اكتبه بكلمة أوضح' }); return; }
    let personId = saved?.id;
    if (saved) {
      // تُكمَّل الحقول الفارغة فقط؛ لا يُكتب فوق بيانات محفوظة
      const patch: Partial<Person> = {};
      (['mother', 'birthDate', 'birthTime', 'birthPlace', 'relation'] as const).forEach((k) => { if (extra[k] && !saved[k]) patch[k] = extra[k]; });
      if (Object.keys(patch).length) update('people', (l) => l.map((p) => (p.id === saved.id ? { ...p, ...patch } : p)));
    } else if (keep) {
      personId = uid();
      const p: Person = { id: personId, name: name.trim(), mother: extra.mother.trim(), father: '', relation: extra.relation.trim(), birthDate: extra.birthDate, birthTime: extra.birthTime, birthPlace: extra.birthPlace || undefined, notes: extra.details.trim(), createdAt: Date.now() };
      update('people', (l) => [...l, p]);
    }
    openAnalysis(go, `أريد ${label} من ${name.trim()}${extra.details ? ` — ${extra.details.trim()}` : ''}`, { cats, personId, periodKey: period, aim: purpose === 'other' ? undefined : purpose });
  };

  return (
    <Card title="أريد شيئاً من شخص" icon={<HandHelping className="h-5 w-5" />}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="person-request">
        <Field label="اسم الشخص"><input aria-label="اسم الشخص المطلوب" className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="الغرض"><select aria-label="الغرض المطلوب" className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>{PURPOSES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field>
        {purpose === 'other' && <Field label="اكتب الغرض" className="sm:col-span-2"><input aria-label="غرض آخر" className="input" value={other} onChange={(e) => setOther(e.target.value)} /></Field>}
        <Field label="الفترة"><select aria-label="فترة الطلب" className="input" value={period} onChange={(e) => setPeriod(e.target.value as PeriodKey)}><option value="now">الآن</option><option value="today">اليوم</option><option value="tomorrow">غداً</option><option value="week">هذا الأسبوع</option></select></Field>
        {saved ? (
          <div className="rounded-xl border border-emerald/30 bg-emerald/5 p-2 text-[12px] sm:col-span-2" data-testid="person-recalled">
            محفوظ في الذاكرة: <b>{saved.name}</b>{saved.mother ? ` · الأم ${saved.mother}` : ' · اسم الأم غير مدخل'}{saved.relation ? ` · ${saved.relation}` : ''}{saved.birthDate ? ` · ${saved.birthDate}` : ''} — لن تُطلب بياناته مرة أخرى.
          </div>
        ) : null}
        <details className="sm:col-span-2" open={!saved && !!name.trim()}>
          <summary className="cursor-pointer text-[12px] text-gold">بيانات اختيارية{saved ? ' (تكمّل الفارغ فقط)' : ''}</summary>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Field label="اسم الأم"><input aria-label="اسم أم المطلوب" className="input" value={extra.mother} onChange={(e) => setExtra({ ...extra, mother: e.target.value })} /></Field>
            <Field label="طبيعة العلاقة"><input aria-label="طبيعة العلاقة" className="input" value={extra.relation} onChange={(e) => setExtra({ ...extra, relation: e.target.value })} /></Field>
            <Field label="تاريخ الميلاد"><input type="date" aria-label="ميلاد المطلوب" className="input" value={extra.birthDate} onChange={(e) => setExtra({ ...extra, birthDate: e.target.value })} /></Field>
            <Field label="وقت الميلاد (إن عُرف)"><input type="time" aria-label="وقت ميلاد المطلوب" className="input" value={extra.birthTime} onChange={(e) => setExtra({ ...extra, birthTime: e.target.value })} /></Field>
            <Field label="مكان الميلاد"><select aria-label="مكان ميلاد المطلوب" className="input" value={extra.birthPlace} onChange={(e) => setExtra({ ...extra, birthPlace: e.target.value })}><option value="">غير معروف</option>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="تفاصيل"><input aria-label="تفاصيل الطلب" className="input" value={extra.details} onChange={(e) => setExtra({ ...extra, details: e.target.value })} /></Field>
            {!saved && <label className="flex items-center gap-2 text-[12px] sm:col-span-2"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="accent-[rgb(var(--gold))]" />احفظ الشخص في ذاكرة الجهاز</label>}
          </div>
        </details>
        <button className="btn-gold min-h-[48px] sm:col-span-2" onClick={run} data-testid="person-request-go"><Sparkles className="ml-1 inline h-4 w-4" />حلّل الآن</button>
      </div>
      <p className="mt-2 text-[11px] text-muted">التحليل يتغير بك وبالشخص وبالغرض وبالتوقيت. لا يكشف قرار الشخص ولا يؤثر في إرادته؛ يعرض حساباً وتوقيتاً لمبادرتك أنت. البيانات على جهازك فقط.</p>
    </Card>
  );
}
