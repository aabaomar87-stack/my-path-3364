// المكتبة: مقتطفات يضيفها المستخدم من كتبه (كتاب، مؤلف، طبعة، جزء، صفحة، نص، رابط، ثقة) مع بحث.
// البحث يبدأ بالنصوص المنقولة، ثم بملخصات المصادر — ولا يُختلق نص ولا صفحة.
import { useState } from 'react';
import { BookMarked, Plus, Search, Trash2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Empty, Field, confirmAction } from '../components/ui';
import { KIND_META, SOURCES } from '../lib/sources';
import { normalizeAr } from '../lib/requests';
import { uid } from '../lib/crypto';
import type { Excerpt } from '../lib/types';

const CONF = { verified: 'منقول من الكتاب مباشرة', secondary: 'منقول بواسطة مرجع ثانوي', unverified: 'لم يُتحقق منه' } as const;
const blank = (): Excerpt => ({ id: '', book: '', author: '', edition: '', part: '', page: '', text: '', link: '', topic: '', confidence: 'verified', addedAt: 0 });

export const TEXT_KIND = { original: 'نص أصلي', modern: 'تفسير حديث', rule: 'قاعدة حسابية' } as const;

export function searchLibrary(q: string, excerpts: Excerpt[]) {
  const words = normalizeAr(q).split(/\s+/).filter((w) => w.length > 1);
  const hit = (t: string) => { const n = normalizeAr(t); return words.length > 0 && words.every((w) => n.includes(w)); };
  return {
    excerpts: excerpts.filter((e) => hit([e.book, e.author, e.topic, e.text, e.school ?? ''].join(' '))),
    sources: SOURCES.filter((s) => hit([s.title, s.author, s.summary, s.usedFor].join(' ')))
  };
}

export default function LibraryTab() {
  const { data, update } = useStore();
  const toast = useToast();
  const [f, setF] = useState<Excerpt>(blank);
  const [q, setQ] = useState('');
  const res = q.trim() ? searchLibrary(q, data.excerpts) : null;
  const list = res ? res.excerpts : [...data.excerpts].sort((a, b) => b.addedAt - a.addedAt);
  const save = () => {
    if (!f.book.trim() || !f.text.trim()) { toast({ kind: 'error', title: 'اسم الكتاب والنص مطلوبان' }); return; }
    update('excerpts', (l) => (f.id ? l.map((x) => (x.id === f.id ? f : x)) : [...l, { ...f, id: uid(), addedAt: Date.now() }]));
    toast({ kind: 'success', title: 'حُفظ المقتطف' });
    setF(blank());
  };
  const inp = (k: keyof Excerpt, label: string, cls = '') => (
    <Field label={label} className={cls}><input aria-label={label} className="input" value={String(f[k] ?? '')} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
  );
  return (
    <div className="space-y-4">
      <div className="card flex items-center gap-2">
        <Search className="h-5 w-5 text-gold" />
        <input aria-label="ابحث في المكتبة" className="input flex-1" placeholder="ابحث: المشتري، الرزق، الحاكم، البيت الثاني…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {res && (
        <div className="text-[12px] text-muted" data-testid="lib-result">النتائج: {res.excerpts.length} نصاً منقولاً · {res.sources.length} ملخص مصدر. {res.excerpts.length === 0 && 'لا يوجد نص منقول في مكتبتك لهذا البحث؛ فلا يُبنى عليه تفسير تراثي حتى تضيف النص.'}</div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={f.id ? 'تعديل مقتطف' : 'إضافة نص من كتاب'} icon={<Plus className="h-5 w-5" />}>
          <div className="grid grid-cols-2 gap-2">
            {inp('book', 'الكتاب', 'col-span-2')}{inp('author', 'المؤلف')}{inp('edition', 'الطبعة/التحقيق')}{inp('part', 'الجزء')}{inp('page', 'الصفحة')}{inp('topic', 'الموضوع')}{inp('link', 'الرابط')}{inp('school', 'المدرسة التراثية')}
            <Field label="نوع النص"><select aria-label="نوع النص" className="input" value={f.textKind ?? 'original'} onChange={(e) => setF({ ...f, textKind: e.target.value as Excerpt['textKind'] })}>{Object.entries(TEXT_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            {inp('limits', 'حدود الاستدلال', 'col-span-2')}
            <Field label="النص كما هو" className="col-span-2"><textarea aria-label="النص كما هو" className="input min-h-[90px] font-display" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
            <Field label="شرح مبسط (اختياري، بكلماتك)" className="col-span-2"><textarea aria-label="شرح مبسط" className="input min-h-[60px]" value={f.explain ?? ''} onChange={(e) => setF({ ...f, explain: e.target.value })} /></Field>
            <Field label="درجة الثقة" className="col-span-2">
              <select aria-label="درجة الثقة" className="input" value={f.confidence} onChange={(e) => setF({ ...f, confidence: e.target.value as Excerpt['confidence'] })}>
                {Object.entries(CONF).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-3 flex gap-2"><button className="btn-gold" onClick={save} data-testid="save-excerpt">حفظ</button>{f.id && <button className="btn-ghost" onClick={() => setF(blank())}>إلغاء</button>}</div>
          <p className="mt-2 text-[11px] text-muted">انقل النص بحروفه من نسختك مع الجزء والصفحة. التطبيق لا يضيف نصوصاً من عنده، ولا يُكمل صفحة ناقصة.</p>
        </Card>
        <Card title={`النصوص المنقولة (${list.length})`} icon={<BookMarked className="h-5 w-5" />}>
          {!list.length ? <Empty text={res ? 'لا نتائج في نصوصك.' : 'لم تُضف نصوصاً بعد.'} /> : (
            <ul className="space-y-2" data-testid="excerpts">
              {list.map((e) => (
                <li key={e.id} className="rounded-xl border border-line/15 p-2 text-sm">
                  <p className="font-display leading-loose">«{e.text}»</p>
                  <div className="text-[11px] text-muted">{e.book}{e.author && ` — ${e.author}`}{e.edition && ` · ${e.edition}`}{e.part && ` · ج${e.part}`}{e.page && ` · ص${e.page}`} · {CONF[e.confidence]}{e.topic && ` · ${e.topic}`} · {TEXT_KIND[e.textKind ?? 'original']}{e.school && ` · ${e.school}`}</div>
                  {e.limits && <div className="text-[11px] text-gold">حدود الاستدلال: {e.limits}</div>}
                  <div className="mt-1 flex gap-2">
                    <button className="btn-ghost px-2 py-0.5 text-xs" onClick={() => setF(e)}>تعديل</button>
                    <button aria-label="حذف المقتطف" className="btn-ghost px-2 py-0.5 text-xs text-danger" onClick={() => confirmAction('حذف هذا المقتطف؟') && update('excerpts', (l) => l.filter((x) => x.id !== e.id))}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {res && res.sources.length > 0 && (
        <Card title="ملخصات المصادر المطابقة (ليست نقلاً حرفياً)">
          <ul className="space-y-2">{res.sources.map((s) => <li key={s.id} className="text-[13px]"><b>{s.title}</b> <span className={`text-[11px] ${KIND_META[s.kind].color}`}>[{KIND_META[s.kind].label}]</span><div className="text-muted">{s.summary} · الصفحة: {s.page}</div></li>)}</ul>
        </Card>
      )}
    </div>
  );
}
