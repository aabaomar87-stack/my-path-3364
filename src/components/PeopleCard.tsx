// «الأشخاص»: ذاكرة محلية للأسماء وبيانات الميلاد — تُستدعى تلقائياً عند ذكر الاسم في طلب. لا ترسل لأي جهة.
import { useState } from 'react';
import { Download, Pencil, Trash2, UserPlus, Users } from 'lucide-react';
import { PLACES } from '../lib/solar';
import { CATEGORY, type CategoryId } from '../lib/requests';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Field, confirmAction } from './ui';
import { abjadValue, DEFAULT_ABJAD } from '../lib/abjad';
import { uid } from '../lib/crypto';
import type { Person } from '../lib/types';

const blank = (): Person => ({ id: '', name: '', mother: '', father: '', relation: '', birthDate: '', birthTime: '', notes: '', createdAt: 0 });

export default function PeopleCard() {
  const { data, update } = useStore();
  const toast = useToast();
  const [f, setF] = useState<Person>(blank);
  const save = () => {
    if (!f.name.trim()) { toast({ kind: 'error', title: 'اكتب الاسم' }); return; }
    const p = { ...f, name: f.name.trim(), mother: f.mother.trim() };
    update('people', (l) => (f.id ? l.map((x) => (x.id === f.id ? p : x)) : [...l, { ...p, id: uid(), createdAt: Date.now() }]));
    toast({ kind: 'success', title: f.id ? 'عُدّل الشخص' : 'حُفظ الشخص على جهازك' });
    setF(blank());
  };
  const linked = (id: string) => Array.from(new Set([...data.activeGoals.filter((g) => g.personId === id).map((g) => g.category), ...data.analyses.filter((a) => a.personId === id).flatMap((a) => a.categories)])).map((c) => CATEGORY[c as CategoryId]?.title).filter(Boolean) as string[];
  const exportPeople = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), people: data.people }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-path-people.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const val = (p: Person) => abjadValue(p.name, DEFAULT_ABJAD) + (p.mother ? abjadValue(p.mother, DEFAULT_ABJAD) : 0);
  return (
    <Card title={`الأشخاص (${data.people.length})`} icon={<Users className="h-5 w-5" />}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="people-form">
        <Field label="الاسم"><input aria-label="اسم الشخص" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="اسم الأم"><input aria-label="اسم أم الشخص" className="input" value={f.mother} onChange={(e) => setF({ ...f, mother: e.target.value })} /></Field>
        <Field label="اسم الأب (اختياري)"><input aria-label="اسم أب الشخص" className="input" value={f.father} onChange={(e) => setF({ ...f, father: e.target.value })} /></Field>
        <Field label="الصلة"><input aria-label="صلة الشخص" className="input" placeholder="زوجة، صديق، زميل…" value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })} /></Field>
        <Field label="تاريخ الميلاد (إن عُرف)"><input type="date" aria-label="ميلاد الشخص" className="input" value={f.birthDate} onChange={(e) => setF({ ...f, birthDate: e.target.value })} /></Field>
        <Field label="ساعة الميلاد (إن عُرفت فقط)"><input type="time" aria-label="ساعة ميلاد الشخص" className="input" value={f.birthTime} onChange={(e) => setF({ ...f, birthTime: e.target.value })} /></Field>
        <Field label="مكان الميلاد"><select aria-label="مكان ميلاد الشخص" className="input" value={f.birthPlace ?? ''} onChange={(e) => setF({ ...f, birthPlace: e.target.value || undefined })}><option value="">غير معروف</option>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="ملاحظات"><input aria-label="ملاحظات الشخص" className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </div>
      <div className="mt-2 flex gap-2">
        <button className="btn-gold min-h-[44px]" onClick={save} data-testid="save-person"><UserPlus className="ml-1 inline h-4 w-4" />{f.id ? 'حفظ التعديل' : 'إضافة'}</button>
        {f.id && <button className="btn-ghost min-h-[44px]" onClick={() => setF(blank())}>إلغاء</button>}
        {data.people.length > 0 && <button className="btn-ghost min-h-[44px]" onClick={exportPeople} data-testid="people-export"><Download className="ml-1 inline h-4 w-4" />تصدير</button>}
      </div>
      <ul className="mt-3 space-y-2" data-testid="people-list">
        {data.people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/15 px-3 py-2 text-sm">
            <span><b>{p.name}</b>{p.mother && ` · أمه/أمها ${p.mother}`}{p.relation && ` · ${p.relation}`} <span className="text-[11px] text-muted">· الجُمَّل {val(p)}{p.birthDate ? ` · ${p.birthDate}` : ''}</span>
              {linked(p.id).length > 0 && <span className="block text-[11px] text-gold">الأغراض: {linked(p.id).join('، ')}</span>}</span>
            <span className="flex gap-1">
              <button className="icon-btn" aria-label={`تعديل ${p.name}`} onClick={() => setF(p)}><Pencil className="h-4 w-4" /></button>
              <button className="icon-btn text-danger" aria-label={`حذف ${p.name}`} onClick={() => confirmAction(`حذف ${p.name} من الذاكرة؟`) && update('people', (l) => l.filter((x) => x.id !== p.id))}><Trash2 className="h-4 w-4" /></button>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-muted">اكتب اسم الشخص في طلبك («أريد لقاء خديجة اليوم») فيُستدعى من هنا تلقائياً. لا تُفترض ساعة ميلاد لم تُدخل، والبيانات على جهازك فقط.</p>
    </Card>
  );
}
