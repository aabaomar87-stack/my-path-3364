// «أعمالي»: الأعمال المحوّلة من الكتب (قابلة للتطبيق)، والمراجعة (ما بقي للدراسة التاريخية وسببه)، والأشكال المحفوظة، وسجل التنفيذ.
import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import AmalCard from '../components/AmalCard';
import { AMAL, AMAL_NOTE, AMAL_STUDY, amalById, type AmalSource } from '../lib/amal';
import { CATEGORY } from '../lib/requests';
import type { TopicId } from '../lib/nameKB';

const TABS = [['apply', 'الأعمال'], ['study', 'للدراسة التاريخية'], ['shapes', 'أشكالي'], ['log', 'السجل']] as const;
const TOPIC_LABEL: Partial<Record<TopicId, string>> = { truth: 'إظهار الحق', ease: 'التيسير', calm: 'السكينة', decision: 'القرار' };
const KIND_LABEL = { harm: 'إيذاء أو انتقام', will: 'إخضاع إرادة أو قلب شخص', planet: 'مخاطبة الكواكب', toxic: 'مادة سامة أو خطر صحي', child: 'خطر على طفل', incomplete: 'طريقة غير مشروحة أو غرض غير مبيَّن' } as const;
const SRC = { shams: 'شمس المعارف', kashf: 'كشف الأسرار', ghaya: 'غاية الحكيم' } as const;

export default function Amal() {
  const { data, update } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('apply');
  const [topic, setTopic] = useState<TopicId | ''>('');
  const [src, setSrc] = useState<AmalSource | ''>('');
  const topics = useMemo(() => Array.from(new Set(AMAL.flatMap((a) => a.topics))), []);
  const list = AMAL.filter((a) => (!topic || a.topics.includes(topic)) && (!src || a.source === src));
  const label = (t: TopicId) => TOPIC_LABEL[t] ?? (CATEGORY as Record<string, { title: string } | undefined>)[t]?.title ?? t;

  return (
    <div className="space-y-3" data-testid="amal-page">
      <section className="card space-y-2 text-[13px]">
        <h1 className="text-lg font-bold">أعمالي</h1>
        <p>طرق الكتب المكتملة غير المؤذية، محوّلة إلى خطوات: النقش أو الوفق مرسوماً، والوقت محسوباً لموقعك، والعدد المنصوص، والمصدر بصفحته. {AMAL.length} عملاً، و{AMAL_STUDY.length} نصاً بقي للدراسة مع سببه.</p>
        <div className="flex flex-wrap gap-1" role="tablist">{TABS.map(([id, t]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`rounded-full border px-3 py-1 text-[12px] ${tab === id ? 'border-gold bg-gold/15 text-gold' : 'border-line'}`} onClick={() => setTab(id)}>{t}</button>))}
        </div>
      </section>

      {tab === 'apply' && <>
        <div className="flex flex-wrap gap-2 text-[12px]">
          <select className="input w-auto" value={topic} onChange={(e) => setTopic(e.target.value as TopicId)} aria-label="الغرض" data-testid="amal-topic">
            <option value="">كل الأغراض</option>{topics.map((t) => <option key={t} value={t}>{label(t)}</option>)}
          </select>
          <select className="input w-auto" value={src} onChange={(e) => setSrc(e.target.value as AmalSource)} aria-label="الكتاب">
            <option value="">كل الكتب</option>{(Object.keys(SRC) as AmalSource[]).map((k) => <option key={k} value={k}>{SRC[k]}</option>)}
          </select>
        </div>
        <div className="space-y-2">{list.map((a) => <AmalCard key={a.id} a={a} compact />)}</div>
      </>}

      {tab === 'study' && <section className="card space-y-2 text-[13px]" data-testid="amal-study">
        <p className="text-[12px] text-muted">رُوجع كل نص بمضمونه لا بعنوانه. ما يلي لا يُحوَّل إلى عمل، ويبقى للدراسة، وأمام كل نص البديل المحوَّل إن وُجد.</p>
        {AMAL_STUDY.map((x) => (
          <div key={x.ref} className="rounded-xl border border-line p-2" data-testid="amal-study-item">
            <div className="font-bold">{x.ref} <span className="text-[11px] text-muted">— {SRC[x.source]} ص{x.page}</span></div>
            <div className="text-[11px] text-amber-400">{KIND_LABEL[x.kind]}</div>
            {x.what && <div className="font-display">{x.what}</div>}
            <div className="text-[12px]">السبب: {x.why}</div>
            {x.meaning && <div className="text-[12px] text-emerald">{x.meaning}</div>}
            {x.instead && <div className="text-[12px]">المحوَّل بدلاً منه: {x.instead.map((id) => amalById(id)?.title).filter(Boolean).join('، ')}</div>}
          </div>))}
      </section>}

      {tab === 'shapes' && <section className="card space-y-2 text-[13px]" data-testid="amal-shapes">
        {(data.savedShapes ?? []).length === 0 && <p className="text-muted">لا أشكال محفوظة. احفظ شكلاً من بطاقة أي عمل.</p>}
        {(data.savedShapes ?? []).map((x) => (
          <div key={x.id} className="rounded-xl border border-line p-2" data-testid="saved-shape">
            <div className="flex items-center justify-between"><b>{x.title}</b>
              <button className="btn-ghost" aria-label="حذف" onClick={() => update('savedShapes', (l) => (l ?? []).filter((y) => y.id !== x.id))}><Trash2 size={14} /></button></div>
            <div className="mx-auto max-w-xs text-ink [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: x.svg }} />
            <div className="text-[11px] text-muted">{x.source} · {new Date(x.at).toLocaleDateString('ar')}</div>
          </div>))}
      </section>}

      {tab === 'log' && <section className="card space-y-1 text-[13px]" data-testid="amal-log">
        {(data.amalLog ?? []).length === 0 && <p className="text-muted">لم يُسجَّل تنفيذ بعد.</p>}
        {(data.amalLog ?? []).map((x) => <div key={x.id}>{new Date(x.at).toLocaleString('ar')} — {amalById(x.amalId)?.title ?? x.amalId}: خطوات {x.done.length}، عدّ {x.count}</div>)}
      </section>}
      <p className="text-center text-[11px] text-muted">{AMAL_NOTE}</p>
    </div>
  );
}
