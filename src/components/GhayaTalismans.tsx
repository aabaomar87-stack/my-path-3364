// طلسمات «غاية الحكيم»: صورة الصفحة الأصلية، والنص، والشرح، والشروط، والمصدر (المستوى الأول: الدراسة)،
// ثم الاستفادة الآمنة (المستوى الثاني). الضار: العنوان والمرجع ورابط الصورة فقط.
import { useState } from 'react';
import { ExternalLink, ImageOff, ShieldAlert } from 'lucide-react';
import { scanImg, scanUrl } from '../lib/ghaya';
import { GLOSSARY, properDivisors, properDivisorSum, SAFE_USE, STUDY_NOTE, TALISMAN_CAT, type Talisman } from '../lib/ghayaTalismans';
import { SaveNote } from './GhayaReport';

/** نصف الصورة المزدوجة (الصفحة اليمنى أو اليسرى) كما هي في النسخة المصورة */
export function ScanPage({ image, side }: { image: number; side: 'R' | 'L' }) {
  const [err, setErr] = useState(false);
  const [full, setFull] = useState(false);
  if (err) return (
    <div className="flex items-center gap-2 rounded-lg border border-line/20 p-3 text-[12px] text-muted" data-testid="scan-offline">
      <ImageOff className="h-4 w-4" />تعذر تحميل صورة الصفحة (تحتاج اتصالاً أول مرة، ثم تُحفظ). <a className="underline" href={scanUrl(image)} target="_blank" rel="noreferrer">افتحها في الأرشيف</a>
    </div>
  );
  return (
    <figure className="space-y-1" data-testid="scan-page">
      <div className="relative mx-auto w-full max-w-[520px] overflow-hidden rounded-lg border border-line/20 bg-white" style={{ aspectRatio: full ? '1650 / 1273' : '825 / 1273' }}>
        <img src={scanImg(image)} alt={`صورة الصفحة ${side === 'R' ? 'اليمنى' : 'اليسرى'} من الصورة ${image} في النسخة المصورة لطبعة ريتر`} loading="lazy" onError={() => setErr(true)}
          style={full ? { width: '100%', height: '100%' } : { position: 'absolute', top: 0, height: '100%', maxWidth: 'none', ...(side === 'R' ? { right: 0 } : { left: 0 }) }} />
      </div>
      <figcaption className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-muted">
        الصورة الأصلية من النسخة المصورة (أرشيف الإنترنت)، بلا تعديل
        <button className="underline" onClick={() => setFull((f) => !f)}>{full ? 'الصفحة وحدها' : 'الصفحتان معاً'}</button>
        <a className="underline" href={scanUrl(image)} target="_blank" rel="noreferrer">تكبير <ExternalLink className="inline h-3 w-3" /></a>
      </figcaption>
    </figure>
  );
}

const refOf = (t: Talisman) => `غاية الحكيم، طبعة ريتر 1933، ص${t.page}${t.pageEnd ? `–${t.pageEnd}` : ''} — المقالة الأولى، الفصل الخامس، الطلسم (${t.n}) — صورة ${t.image} (${t.side === 'R' ? 'الصفحة اليمنى' : 'الصفحة اليسرى'})`;

function Amicable() {
  return (
    <div className="rounded-lg border border-emerald/30 p-2 text-[11px]" data-testid="amicable">
      <b>تحقق حسابي (رياضيات، لا معتقد):</b>
      <div dir="ltr" className="text-left">220: {properDivisors(220).join(' + ')} = {properDivisorSum(220)}</div>
      <div dir="ltr" className="text-left">284: {properDivisors(284).join(' + ')} = {properDivisorSum(284)}</div>
      <div>فكلٌّ منهما مجموع قواسم الآخر: عددان متحابّان حقاً. أما أثرهما في المحبة فادعاء المؤلف.</div>
    </div>
  );
}

export function TalismanCard({ t, open = false }: { t: Talisman; open?: boolean }) {
  if (t.cat === 'harm') return (
    <li className="rounded-lg border border-danger/25 p-2 text-[12px]" data-testid="talisman-harm">
      <ShieldAlert className="ml-1 inline h-4 w-4 text-danger" /><b>({t.n}) {t.title}</b>
      <div className="text-[10px] text-muted">{refOf(t)} · <a className="underline" href={scanUrl(t.image)} target="_blank" rel="noreferrer">صورة الصفحة</a></div>
      <div className="text-[11px] text-muted">غرضه الإضرار بالناس؛ يُذكر عنوانه ومرجعه للبحث العلمي، ولا تُنقل طريقته ولا تُشرح شروطه.</div>
    </li>
  );
  const terms = GLOSSARY.filter(([k]) => k.split(/[،/]/).some((w) => (t.text ?? '').includes(w.trim().split(' ')[0])));
  return (
    <li className="rounded-xl border border-gold/25 p-2.5 text-[12px]" data-testid="talisman">
      <div className="font-bold text-gold" data-testid="talisman-title">({t.n}) «{t.title}»</div>
      <div className="text-[10px] text-muted" data-testid="talisman-ref">{refOf(t)} · {TALISMAN_CAT[t.cat]}</div>
      <details open={open} className="mt-1.5">
        <summary className="cursor-pointer text-[12px] font-bold">المستوى الأول: الدراسة التراثية</summary>
        <div className="mt-1.5 space-y-2">
          <ScanPage image={t.image} side={t.side} />
          <div><span className="text-[11px] text-muted">النص (منقول من صورة الصفحة):</span>
            <blockquote className="rounded-lg border-r-4 border-gold/60 bg-gold/5 p-2 leading-7" data-testid="talisman-text">«{t.title}: {t.text}»</blockquote></div>
          {t.claim && <div><span className="text-[11px] text-muted">الغرض الذي ينسبه المؤلف إليه: </span>{t.claim}</div>}
          {t.conditions && <div><span className="text-[11px] text-muted">الشروط الفلكية في النص (ترتيب من التطبيق):</span>
            <ul className="list-disc pr-4">{t.conditions.map((c) => <li key={c}>{c}</li>)}</ul></div>}
          {t.note && <div><span className="text-[11px] text-muted">الشرح والخلفية: </span>{t.note}</div>}
          {t.n === 21 && <Amicable />}
          {terms.length > 0 && <details><summary className="cursor-pointer text-[11px] text-muted">المصطلحات</summary>
            <dl className="text-[11px]">{terms.map(([k, v]) => <div key={k}><dt className="inline font-bold">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl></details>}
          {t.variant && <div className="text-[11px] text-muted">اختلاف النسخ: {t.variant}</div>}
          <div className="rounded-lg bg-line/5 p-2 text-[11px]"><b>ادعاء المؤلف والثابت علمياً:</b> {STUDY_NOTE}{t.will ? ' وهذا الطلسم يدّعي تغيير مشاعر شخص آخر أو قراره؛ رضا الإنسان ورفضه له وحده.' : ''}</div>
          {t.safety && <div className="text-[11px] text-danger"><ShieldAlert className="ml-1 inline h-3.5 w-3.5" />{t.safety}</div>}
          <SaveNote refText={refOf(t)} image={t.image} text={`${t.title}: ${t.text}`} />
        </div>
      </details>
      <details className="mt-1">
        <summary className="cursor-pointer text-[12px] font-bold">المستوى الثاني: الاستفادة الآمنة</summary>
        <ul className="mt-1 list-disc pr-4">{SAFE_USE[t.cat].map((x) => <li key={x}>{x}</li>)}</ul>
      </details>
    </li>
  );
}
