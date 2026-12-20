// صفحة «غاية الحكيم»: المنافع ومساعدة الناس (بحث بالغرض)، الآن، المقالات، المنازل، الكواكب، النص الكامل، المفضلة والملاحظات، عن النسخة.
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Download, ExternalLink, Search, Trash2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, PageHeader, Tabs } from '../components/ui';
import GhayaReport, { GQuote, SaveNote } from '../components/GhayaReport';
import { ScanPage, TalismanCard } from '../components/GhayaTalismans';
import { findTalismans, TALISMAN_CAT, TALISMANS, TALISMANS_SCOPE, type TalismanCat } from '../lib/ghayaTalismans';
import { useGhayaNow } from '../components/GhayaToday';
import { dayLabel, fmtLeft, fmtT, useNow } from '../components/AnalysisView';
import { PLANETS, type Planet } from '../lib/jafr';
import { MANSIONS, mansionVisits } from '../lib/sky';
import { placeOf } from '../lib/mytimes';
import { confirmAction } from '../components/ui';
import {
  GHAYA_EDITION, GHAYA_MANSIONS, GHAYA_PLANETS, KEY_TEXTS, MANSIONS_NOTE, pageOf, pagesOfImage, scanUrl, searchOcr, STRUCTURE, type OcrPage
} from '../lib/ghaya';

type Tab = 'search' | 'talismans' | 'now' | 'book' | 'mansions' | 'planets' | 'text' | 'notes' | 'about';
const EXAMPLES = ['اعرض الصورة رقم 23 التي يذكر المؤلف أنها لاجتماع محب مع محبوبه ودوام ألفتهم', 'أريد مساعدة شخص مريض', 'أريد زيادة حسن القبول', 'أريد تقوية الذاكرة والفهم', 'أريد الإصلاح بين شخصين', 'أريد تحسين المودة بين الزوجين',
  'أريد معرفة ما ورد عن الرزق والتجارة', 'أريد معرفة دلالة الساعة الكوكبية الحالية', 'أريد معرفة ما ورد في الكتاب عن كوكب المشتري', 'أريد معرفة المنافع المنسوبة إلى الزهرة'];
const PLANET_IDS: Planet[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];

let ocrCache: OcrPage[] | null = null;

function SearchTab({ initial }: { initial: string }) {
  const { data } = useStore();
  const place = placeOf(data.settings);
  const [q, setQ] = useState(initial);
  const [asked, setAsked] = useState<{ text: string; at: number } | null>(initial ? { text: initial, at: Date.now() } : null);
  const run = (t: string) => { setQ(t); setAsked({ text: t, at: Date.now() }); };
  return (
    <div className="space-y-3">
      <Card title="المنافع ومساعدة الناس" icon={<Search className="h-5 w-5" />}>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim()) run(q); }}>
          <input className="input flex-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اكتب الغرض: مساعدة مريض، السفر، الزوجين، التجارة، كوكب الزهرة…" data-testid="ghaya-q" />
          <button className="btn-gold min-h-[44px] px-4" data-testid="ghaya-ask">ابحث</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">{EXAMPLES.map((x) => <button key={x} className="chip text-[11px]" onClick={() => run(x)} data-testid="ghaya-example">{x}</button>)}</div>
        <p className="mt-2 text-[11px] text-muted">يبحث في ما قُرئ من الكتاب (منازل القمر، صفات الكواكب، القواعد العامة) ويقول صراحة إن لم يجد. لا يعرض طلسماً ولا دخنة ولا وصفة، ولا شيئاً للإضرار بأحد.</p>
      </Card>
      {asked && <GhayaReport key={asked.at} text={asked.text} place={place} at={asked.at} />}
    </div>
  );
}

function TalismansTab() {
  const [cat, setCat] = useState<TalismanCat | 'all'>('all');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const base = q.trim() ? findTalismans(q) : TALISMANS;
    return cat === 'all' ? base : base.filter((t) => t.cat === cat);
  }, [cat, q]);
  return (
    <Card title="الطلسمات والأشكال (المقالة الأولى، الفصل الخامس)">
      <p className="mb-2 text-[11px] text-muted">نصوص المؤلف منقولة من صور الصفحات مع الصورة الأصلية والشرح والشروط والمصدر. {TALISMANS_SCOPE}</p>
      <div className="mb-2 flex flex-wrap gap-2">
        <input className="input min-w-0 flex-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالعبارة أو الرقم: اجتماع محب، صورة 23، طلسم 21…" data-testid="talisman-q" />
        <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value as TalismanCat | 'all')} data-testid="talisman-cat">
          <option value="all">كل الأبواب</option>
          {(Object.keys(TALISMAN_CAT) as TalismanCat[]).map((c) => <option key={c} value={c}>{TALISMAN_CAT[c]}</option>)}
        </select>
      </div>
      {!list.length && <p className="text-[12px] text-muted">لم يُعثر عليه في الطلسمات المنقولة. جرّب «النص الكامل» للبحث في بقية الكتاب.</p>}
      <ul className="space-y-2" data-testid="talisman-list">{list.map((t) => <TalismanCard key={t.n} t={t} />)}</ul>
    </Card>
  );
}

function NowTab() {
  const tick = useNow(1000);
  const g = useGhayaNow(Math.floor(tick / 60000) * 60000);
  const m = GHAYA_MANSIONS[g.idx];
  return (
    <div className="space-y-3" data-testid="ghaya-now">
      <Card title="الآن في ميزان الكتاب">
        <div className="space-y-1.5 text-[13px]">
          <div>الساعة لـ<b>{PLANETS[g.ch.hour.planet].name}</b> <span dir="ltr">{fmtT(g.hStart, g.place.tz)}–{fmtT(g.hEnd, g.place.tz)}</span> · بقي <b dir="ltr" className="text-gold">{fmtLeft(Math.max(0, Math.round((g.hEnd - tick) / 1000)))}</b></div>
          <div className="text-[12px]">«{GHAYA_PLANETS[g.ch.hour.planet].power}. {GHAYA_PLANETS[g.ch.hour.planet].domain}»
            <div className="text-[10px] text-muted">المقالة الثالثة، الفصل الأول — صورة {GHAYA_PLANETS[g.ch.hour.planet].image}. والكتاب في الفصول المقروءة لا يربط هذه الصفات بـ«الساعات» الكوكبية؛ الربط من محرك الساعات في التطبيق.</div></div>
          <div>المنزلة: <b>{MANSIONS[g.idx]}</b>{m.nature ? ` («${m.nature}»)` : ''} — المنافع المذكورة: {m.good.length ? m.good.join('، ') : 'لا شيء نافع مذكور'}{m.harmful.length ? ` · (${m.harmful.length} أغراض ضارة لا تُعرض)` : ''}</div>
          {m.note && <div className="text-[11px] text-muted">{m.note}</div>}
          <ul className="text-[12px]">{g.checks.map((c) => <li key={c.id} className={c.ok ? 'text-emerald' : 'text-muted'}>{c.ok ? '✓' : '✗'} {c.label} — {c.detail}</li>)}</ul>
          <a className="text-[11px] underline" href={scanUrl(m.image)} target="_blank" rel="noreferrer">صورة صفحة المنزلة في النسخة <ExternalLink className="inline h-3 w-3" /></a>
        </div>
      </Card>
      <GQuote q={KEY_TEXTS.moonGood} /><GQuote q={KEY_TEXTS.combust12} /><GQuote q={KEY_TEXTS.ascRule} />
    </div>
  );
}

function MansionsTab() {
  const { data } = useStore();
  const place = placeOf(data.settings);
  const [at] = useState(() => Date.now());
  const visits = useMemo(() => GHAYA_MANSIONS.map((_, i) => mansionVisits(i, new Date(at), 1)[0]), [at]);
  return (
    <Card title="منازل القمر الثماني والعشرون (المقالة الأولى، الفصل الرابع)">
      <p className="mb-2 text-[11px] text-muted">{MANSIONS_NOTE}</p>
      <ul className="space-y-2" data-testid="ghaya-mansions">
        {GHAYA_MANSIONS.map((m, i) => (
          <li key={i} className="rounded-lg border border-line/15 p-2 text-[12px]">
            <b>{i + 1}. {MANSIONS[i]}</b>{m.nature ? ` — «${m.nature}»` : ''}
            {visits[i] && <span className="text-[11px] text-muted"> · {visits[i].start.getTime() <= at ? 'القمر فيها الآن' : <>القادمة <span dir="ltr">{fmtT(visits[i].start.getTime(), place.tz)}</span> {dayLabel(visits[i].start.getTime(), place.tz, at)}</>}</span>}
            <div>المنافع المذكورة: {m.good.length ? m.good.join('، ') : '—'}</div>
            {m.harmful.length > 0 && <details><summary className="cursor-pointer text-[11px] text-muted">أغراض ضارة يذكرها (عناوين للبحث العلمي فقط، بلا توقيت ولا طريقة)</summary><div className="text-[11px] text-muted">{m.harmful.join('، ')}</div></details>}
            {m.note && <div className="text-[11px] text-muted">{m.note}</div>}
            <div className="text-[10px] text-muted">{pagesOfImage(m.image)} (صورة {m.image}) · <a className="underline" href={scanUrl(m.image)} target="_blank" rel="noreferrer">النص الأصلي</a></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function PlanetsTab() {
  return (
    <Card title="الكواكب السبعة (المقالة الثالثة، الفصل الأول)">
      <ul className="space-y-2" data-testid="ghaya-planets-list">
        {PLANET_IDS.map((p) => (
          <li key={p} className="rounded-lg border border-line/15 p-2 text-[12px]">
            <b>{PLANETS[p].name}</b>: «{GHAYA_PLANETS[p].power}. {GHAYA_PLANETS[p].domain}»
            {GHAYA_PLANETS[p].things && <div className="text-[11px] text-muted">{GHAYA_PLANETS[p].things}</div>}
            <div className="text-[10px] text-muted">ص{pageOf(GHAYA_PLANETS[p].image, GHAYA_PLANETS[p].side)} (صورة {GHAYA_PLANETS[p].image}) · نص صريح بقراءة مصححة · <a className="underline" href={scanUrl(GHAYA_PLANETS[p].image)} target="_blank" rel="noreferrer">النص الأصلي</a></div>
            <details><summary className="cursor-pointer text-[11px] text-muted">الصفحة الأصلية</summary><ScanPage image={GHAYA_PLANETS[p].image} side={GHAYA_PLANETS[p].side} /></details>
            <SaveNote refText={`${PLANETS[p].name} — طبعة ريتر ص${pageOf(GHAYA_PLANETS[p].image, GHAYA_PLANETS[p].side)}`} image={GHAYA_PLANETS[p].image} text={`${GHAYA_PLANETS[p].power}. ${GHAYA_PLANETS[p].domain}`} />
          </li>
        ))}
      </ul>
      <div className="mt-2"><GQuote q={KEY_TEXTS.everything} /></div>
    </Card>
  );
}

function BookTab() {
  return (
    <div className="space-y-3">
      {STRUCTURE.map((t) => (
        <Card key={t.treatise} title={`المقالة ${['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة'][t.treatise]}: ${t.title}`}>
          <ol className="space-y-1 text-[12px]">
            {t.chapters.map((c) => (
              <li key={c.n} className={c.readable ? '' : 'text-muted'}>{c.n}. {c.title}{c.image && <> · <a className="underline" href={scanUrl(c.image)} target="_blank" rel="noreferrer">{pagesOfImage(c.image)}</a></>}</li>
            ))}
          </ol>
        </Card>
      ))}
      <Card title="نصوص مفتاحية">{Object.values(KEY_TEXTS).map((q) => <div key={q.text} className="mb-2"><GQuote q={q} /></div>)}</Card>
    </div>
  );
}

function TextTab() {
  const [pages, setPages] = useState<OcrPage[] | null>(ocrCache);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [hitsQ, setHitsQ] = useState('');
  useEffect(() => {
    if (pages) return;
    fetch(`${import.meta.env.BASE_URL}ghaya-ocr.json`).then((r) => r.json()).then((j: OcrPage[]) => { ocrCache = j; setPages(j); }).catch(() => setErr('تعذر تحميل النص. افتح التطبيق مرة مع الاتصال ليُحفظ للعمل دون إنترنت.'));
  }, [pages]);
  const hits = useMemo(() => (pages && hitsQ ? searchOcr(pages, hitsQ, 40) : []), [pages, hitsQ]);
  return (
    <Card title="البحث في النص الكامل">
      <p className="mb-2 text-[11px] text-muted">نص آلي (OCR) لطبعة ريتر، فيه أخطاء قراءة كثيرة وحواشي اختلاف النسخ؛ قد يفوته موضع. طابِق كل نتيجة بصورة صفحتها قبل الاعتماد عليها.</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setHitsQ(q); }}>
        <input className="input flex-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="كلمة أو كلمتان: المشتري، الشفاء، السفر…" data-testid="ghaya-ocr-q" />
        <button className="btn-gold min-h-[44px] px-4" data-testid="ghaya-ocr-go" disabled={!pages}>ابحث</button>
      </form>
      {err && <p className="mt-2 text-[12px] text-danger">{err}</p>}
      {!pages && !err && <p className="mt-2 text-[12px] text-muted">جارٍ تحميل النص…</p>}
      {hitsQ && pages && <p className="mt-2 text-[12px]" data-testid="ghaya-ocr-count">{hits.length ? `${hits.length}${hits.length >= 40 ? '+' : ''} موضعاً` : 'لم يُعثر على الكلمة في النص الآلي (قد تكون موجودة بقراءة مختلفة).'}</p>}
      <ul className="mt-2 space-y-2" data-testid="ghaya-ocr-hits">
        {hits.map((h) => (
          <li key={`${h.image}${h.side}`} className="rounded-lg border border-line/15 p-2 text-[12px]">
            <div className="leading-6">…{h.snippet}…</div>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-muted">ص{pageOf(h.image, h.side)} (صورة {h.image}) · <a className="underline" href={scanUrl(h.image)} target="_blank" rel="noreferrer">صورة الصفحة</a>
              <SaveNote refText={`نص آلي — طبعة ريتر ص${pageOf(h.image, h.side)} (صورة ${h.image})`} image={h.image} text={h.snippet} /></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function NotesTab() {
  const { data, update } = useStore();
  const toast = useToast();
  const notes = data.ghayaNotes ?? [];
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ source: GHAYA_EDITION, notes }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ghaya-notes.json'; a.click(); URL.revokeObjectURL(a.href);
    toast({ kind: 'success', title: 'صُدّرت الملاحظات' });
  };
  return (
    <Card title={`المفضلة وملاحظات البحث (${notes.length})`} action={<button className="btn-ghost min-h-[40px] px-3 text-xs" onClick={exportJson} disabled={!notes.length} data-testid="ghaya-notes-export"><Download className="ml-1 inline h-4 w-4" />تصدير</button>}>
      {!notes.length && <p className="text-[13px] text-muted">لا شيء محفوظ. اضغط «احفظ» بجانب أي نص.</p>}
      <ul className="space-y-2" data-testid="ghaya-notes">
        {notes.map((n) => (
          <li key={n.id} className="rounded-lg border border-line/15 p-2 text-[12px]">
            <div className="text-[11px] text-muted">{n.ref}{n.image && <> · <a className="underline" href={scanUrl(n.image)} target="_blank" rel="noreferrer">صورة الصفحة</a></>}</div>
            <div>«{n.text}»</div>
            <textarea className="input mt-1 min-h-[60px] w-full text-[12px]" placeholder="ملاحظتك البحثية" defaultValue={n.note}
              onBlur={(e) => update('ghayaNotes', (l) => l.map((x) => (x.id === n.id ? { ...x, note: e.target.value } : x)))} />
            <button className="btn-ghost min-h-[36px] text-[11px]" onClick={() => { if (confirmAction('حذف هذا المحفوظ؟')) update('ghayaNotes', (l) => l.filter((x) => x.id !== n.id)); }}><Trash2 className="ml-1 inline h-3.5 w-3.5" />حذف</button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function AboutTab() {
  return (
    <Card title="عن النسخة وحدود هذا القسم">
      <div className="space-y-2 text-[12px] leading-6" data-testid="ghaya-about">
        <p><b>النسخة:</b> {GHAYA_EDITION}. مصوّرة في أرشيف الإنترنت (<a className="underline" href={scanUrl(1)} target="_blank" rel="noreferrer">النسخة المصورة</a>). الإحالة برقم صفحة الطبعة المطبوع أسفل كل صفحة، ومعه رقم الصورة في النسخة المصورة (الصورة ن: اليمنى ص2ن−20، واليسرى ص2ن−19).</p>
        <p><b>تاريخ التأليف عند المؤلف:</b> «{KEY_TEXTS.date.text}» (صورة 10).</p>
        <p><b>ما قُرئ وصُحّح يدوياً من صور الصفحات:</b> الفهرس، تعريف السحر والطلسم، قواعد القمر العامة، منازل القمر الثماني والعشرون، الطلسمات (1)–(29) من الفصل الخامس، صفات الكواكب السبعة. بقية الكتاب متاحة بصور صفحاتها وبالبحث في نصها الآلي.</p>
        <p><b>غير متاح هنا:</b> ترجمة عطرل وبوريكا الإنجليزية (2019) والتحقيق اللاتيني لبنغري (1986)، فلا مقارنة ترجمات؛ النص العربي وحده.</p>
        <p><b>خمس طبقات منفصلة:</b> فلسفة (الإنسان عالم صغير، لكل شيء صورة في الفلك) · فلك وحساب (منازل متساوية، شروط القمر — محسوبة في التطبيق) · معتقد تراثي (تأثير المنازل والكواكب، منقول عن «أهل الهند») · ادعاء منفعة (ما يقول إنه يُعمل في المنزلة) · ممارسات ضارة (تُذكر عناوينها فقط).</p>
        <p><b>مستويان:</b> الدراسة التراثية (النص والصورة الأصلية والشرح والشروط والمصدر) لكل طلسم غير ضار، ثم الاستفادة الآمنة (بلا طلسم ولا دفن ولا تأثير في إرادة أحد). الطلسمات التي غرضها الإهلاك أو الخراب أو التفريق أو النفي أو الحبس: عنوانها ومرجعها ورابط صورتها فقط.</p>
        <p><b>ما لا يفعله التطبيق:</b> لا يحوّل طلسماً إلى خطوات للتطبيق ولا يحسب له توقيتاً؛ لا يعرض دخنة فيها مواد سامة ولا وصفة؛ لا يوصي بتناول مادة أو استنشاقها أو إيقاف دواء؛ لا يعطي توقيتاً لغرض ضار؛ لا ينسب إلى الكتاب جفراً أو رملاً أو أعداد تكرار لم ترد فيه؛ لا يدّعي غيباً ولا يضمن شفاءً.</p>
        <p className="text-muted">تعريف المؤلف للطلسم نفسه أنه «فعل غلبة وقهر»، وهذا سبب الاقتصار على الدراسة والتوقيت النافع.</p>
      </div>
    </Card>
  );
}

export default function Ghaya() {
  const [tab, setTab] = useState<Tab>(() => {
    const t = sessionStorage.getItem('mp-ghaya-tab') as Tab | null;
    sessionStorage.removeItem('mp-ghaya-tab');
    return t ?? 'search';
  });
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="غاية الحكيم" title="غاية الحكيم — المنافع ومساعدة الناس" subtitle="قاعدة معرفة للدراسة من طبعة ريتر: ما يذكره الكتاب من الأغراض النافعة وتوقيتها بالقمر والكواكب، بنصه وصورة صفحته، مع حدوده." />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { id: 'search', label: 'المنافع', icon: <Search className="h-4 w-4" /> },
        { id: 'talismans', label: 'الطلسمات' },
        { id: 'now', label: 'الآن' },
        { id: 'book', label: 'المقالات', icon: <BookOpen className="h-4 w-4" /> },
        { id: 'mansions', label: 'المنازل' },
        { id: 'planets', label: 'الكواكب' },
        { id: 'text', label: 'النص الكامل' },
        { id: 'notes', label: 'المفضلة' },
        { id: 'about', label: 'عن النسخة' }
      ]} />
      {tab === 'search' && <SearchTab initial="" />}
      {tab === 'talismans' && <TalismansTab />}
      {tab === 'now' && <NowTab />}
      {tab === 'book' && <BookTab />}
      {tab === 'mansions' && <MansionsTab />}
      {tab === 'planets' && <PlanetsTab />}
      {tab === 'text' && <TextTab />}
      {tab === 'notes' && <NotesTab />}
      {tab === 'about' && <AboutTab />}
    </div>
  );
}
