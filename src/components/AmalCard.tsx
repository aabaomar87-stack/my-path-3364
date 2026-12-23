// بطاقة العمل: اسم العمل، الغرض، الورد والدعاء، الحساب الشخصي، الشكل أو الوفق، طريقة التطبيق، التوقيت، العدد، المصدر، حالة التوثيق.
// «ابدأ العمل» يفتح قائمة الخطوات مع العدّاد (العدد المنصوص فقط)، و«عرض النص الأصلي» النص بصفحته ورابط صورتها.
import { useMemo, useState } from 'react';
import { BookOpen, Play, Printer, Save } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { AMAL_NOTE, GENERAL_LOVE_NOTE, SOURCE_LABEL, type Amal, type AmalShape } from '../lib/amal';
import { findTime, condLabel, nowCheck } from '../lib/amalTime';
import { BOOK_GRIDS, checkGrid, gridSvg, kashfScan, nameShapes, printHtml, ringSvg, shamsScan, type Grid } from '../lib/naqsh';
import { abjadValue, DEFAULT_ABJAD } from '../lib/abjad';
import { normalizeAr } from '../lib/requests';
import { placeOf } from '../lib/mytimes';
import { dayLabel, fmtLeft, fmtT, useNow } from './AnalysisView';
import { uid } from '../lib/crypto';

const LEVEL = { complete: { t: 'نص تراثي — طريقة مكتملة', c: 'border-gold/60 text-gold' }, partial: { t: 'نص تراثي — طريقة ناقصة', c: 'border-amber-400/60 text-amber-400' } };

function Svg({ svg, id }: { svg: string; id?: string }) {
  // SVG مولّد داخلياً بنصوص مهرَّبة (naqsh.ts)
  return <div className="mx-auto max-w-full overflow-x-auto text-ink [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" data-testid={id} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export default function AmalCard({ a, compact }: { a: Amal; compact?: boolean }) {
  const { data, update } = useStore();
  const toast = useToast();
  const s = data.settings;
  const place = placeOf(s);
  const now = useNow(1000);
  const [open, setOpen] = useState(!compact);
  const [orig, setOrig] = useState(false);
  const [run, setRun] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  const [count, setCount] = useState(0);
  const opts = { ...DEFAULT_ABJAD, school: s.myTimes.abjad };
  const prof = s.myTimes.profileName?.trim() ?? '';

  const calcV = a.countOf ? abjadValue(a.countOf.replace(/\s+/g, ''), opts) : null;
  const countN = a.count?.n ?? a.bookValue ?? calcV;
  const hourKey = Math.floor(now / 600000);
  const times = useMemo(() => (open ? a.timing.map((t) => ({ t, f: findTime(t.cond, place, now) })) : []), [open, hourKey, place.lat, place.lon, place.tz]); // eslint-disable-line react-hooks/exhaustive-deps

  const shapes = useMemo(() => a.shapes.flatMap((sh) => render(sh, opts)), [a.id, s.myTimes.abjad]); // eslint-disable-line react-hooks/exhaustive-deps
  const scan = a.scanPage ? (a.source === 'kashf' ? kashfScan(a.scanPage - 648) : a.source === 'shams' ? shamsScan(a.scanPage) : null) : null;

  const nameNums = useMemo(() => {
    const names = Array.from(new Set(a.shapes.flatMap((x) => ('text' in x ? [x.text] : 'of' in x ? [x.of] : []))));
    return names.map((n) => ({ n, v: abjadValue(n.replace(/\s+/g, ''), opts) }));
  }, [a.id, s.myTimes.abjad]); // eslint-disable-line react-hooks/exhaustive-deps
  const myV = prof ? abjadValue(prof, opts) : null;
  const suitsMe = prof && a.suits ? a.suits.some((x) => normalizeAr(x) === normalizeAr(prof)) : null;

  const saveShape = (svg: string, title: string) => {
    update('savedShapes', (l) => [{ id: uid(), title, svg, source: `${SOURCE_LABEL[a.source]} ص${a.page}`, at: Date.now(), amalId: a.id }, ...(l ?? [])]);
    toast({ kind: 'success', title: 'حُفظ الشكل في «أعمالي ← أشكالي»' });
  };
  const print = (svg: string, title: string) => {
    const w = window.open('', '_blank');
    if (!w) { toast({ kind: 'error', title: 'المتصفح منع نافذة الطباعة' }); return; }
    w.document.write(printHtml(title, svg, [`${SOURCE_LABEL[a.source]} ص${a.page}`, 'رسم من التطبيق بحسب نص الطريقة؛ لا يُدّعى له أثر مثبت.']));
    w.document.close(); w.focus(); w.print();
  };
  const finish = () => {
    update('amalLog', (l) => [{ id: uid(), amalId: a.id, at: Date.now(), done, count }, ...(l ?? [])]);
    toast({ kind: 'success', title: 'سُجّل تنفيذ العمل في «أعمالي ← السجل»' }); setRun(false); setDone([]); setCount(0);
  };

  return (
    <article className="rounded-2xl border border-gold/30 bg-card p-3 text-[13px]" data-testid="amal-card" data-amal={a.id}>
      <button className="flex w-full items-start justify-between gap-2 text-right" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div>
          <div className="font-bold text-gold" data-testid="amal-title">{a.title}</div>
          <div className="text-[12px] text-muted">{a.purpose} · {a.source === 'shams' ? 'شمس المعارف' : a.source === 'kashf' ? 'كشف الأسرار' : 'غاية الحكيم'} ص{a.page}</div>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${LEVEL[a.level].c}`} data-testid="amal-level">{LEVEL[a.level].t}</span>
      </button>
      {open && <div className="mt-2 space-y-2">
        <Row q="الغرض">{a.purpose}. الأثر عند المؤلف: {a.claim}{a.general && <div className="text-[11px] text-muted">{GENERAL_LOVE_NOTE}</div>}</Row>
        {a.dhikr && <Row q="الورد والدعاء" id="amal-dhikr"><span className="font-display">{a.dhikr}</span></Row>}
        <Row q="الحساب الشخصي" id="amal-calc">
          <ul className="space-y-0.5">
            {nameNums.map((x) => <li key={x.n}>قيمة «{x.n}» بالجُمَّل: <b dir="ltr">{x.v}</b></li>)}
            {myV !== null ? <li>قيمة اسمك: <b dir="ltr">{myV}</b>{nameNums.some((x) => x.v === myV) ? ' — تساوي قيمة اسم العمل (موافقة عددية، ص380)' : ' — لا تساويها، والطريقة لا تشترط ذلك'}</li> : <li className="text-muted">أدخل اسمك في «بصمتي» ليُحسب.</li>}
            {a.suits && <li>يقول النص: «يصلح ذكراً لمن كان اسمه {a.suits.join(' أو ')}»{suitsMe === true ? ' — اسمك منها' : suitsMe === false ? ' — اسمك ليس منها، والعمل لا يشترطه' : ''}.</li>}
            {a.countOf && <li data-testid="amal-countof">«عدده» في النص = قيمة «{a.countOf}»: في الكتاب <b dir="ltr">{a.bookValue ?? '—'}</b>، وبالحساب <b dir="ltr">{calcV}</b>{a.bookValue && calcV !== a.bookValue ? ' — يختلفان؛ يُعتمد عدد الكتاب لأنه المقصود بـ«عدده» في النص، ويُعرض الفرق ولا يُصحَّح.' : ' — متطابقان.'}</li>}
          </ul>
        </Row>
        {shapes.length > 0 && <Row q="الشكل أو الوفق" id="amal-shape">
          <div className="space-y-3">{shapes.map((x, i) => (
            <div key={i} className="rounded-xl border border-line p-2">
              <div className="mb-1 text-[12px] font-bold">{x.title}</div>
              {x.svg && <Svg svg={x.svg} id="amal-svg" />}
              {x.check && <div className={`text-[11px] ${x.check.ok ? 'text-emerald' : 'text-amber-400'}`} data-testid="amal-check">{x.check.lines.join(' · ')}</div>}
              {x.notes.map((n) => <div key={n} className="text-[11px] text-muted">{n}</div>)}
              {x.page && scan && <a className="text-[12px] text-gold underline" href={scan} target="_blank" rel="noreferrer">صورة الصفحة الأصلية (ص{a.page}) للمقارنة</a>}
              {x.svg && <div className="mt-1 flex gap-2">
                <button className="btn-ghost text-[12px]" onClick={() => saveShape(x.svg!, `${a.title} — ${x.title}`)} data-testid="amal-save-shape"><Save size={13} /> احفظ الشكل</button>
                <button className="btn-ghost text-[12px]" onClick={() => print(x.svg!, `${a.title} — ${x.title}`)} data-testid="amal-print"><Printer size={13} /> اطبع</button>
              </div>}
            </div>))}
          </div>
        </Row>}
        <Row q="طريقة التطبيق" id="amal-steps"><ol className="mr-4 list-decimal space-y-0.5">{a.steps.map((x) => <li key={x}>{x}</li>)}</ol></Row>
        <Row q="التوقيت" id="amal-timing">
          {a.timing.length === 0 && <div>لم يحدد النص وقتاً.</div>}
          <ul className="space-y-1">{times.map(({ t, f }) => (
            <li key={t.label}>
              <b>{t.label}</b>{a.timing.length > 1 ? ' (أحد الوقتين)' : ''}: {f ? <>
                <b dir="ltr">{fmtT(f.start, place.tz)}–{fmtT(f.end, place.tz)}</b> {dayLabel(f.start, place.tz, now)} {new Date(f.start + place.tz * 3600000).toISOString().slice(0, 10)}
                {f.start <= now ? ' · متحقق الآن' : <> · بعد <b dir="ltr">{fmtLeft(Math.round((f.start - now) / 1000))}</b></>}
              </> : 'لا يقع في مدة البحث'}
              <div className="text-[11px] text-muted">الشروط المحسوبة: {condLabel(t.cond).join('، ')}.{nowCheck(t.cond, place, now).map((c) => ` ${c.label}: ${c.ok ? 'متحقق الآن' : 'غير متحقق الآن'}.`).join('')}</div>
              {t.inferred && <div className="text-[11px] text-amber-400">{t.inferred}</div>}
            </li>))}
          </ul>
          {a.manual.length > 0 && <div className="mt-1 text-[11px]">شروط تُقدَّر يدوياً: {a.manual.join('؛ ')}</div>}
        </Row>
        <Row q="العدد" id="amal-count">{countN ? <><b>{countN} مرة</b>{a.count?.daily ? ' كل يوم' : ''}{a.days ? ` مدة ${a.days} يوماً` : ''} — {a.count?.how}</> : <>غير محدد: {a.count?.how ?? 'لم يُذكر عدد'}</>}</Row>
        <Row q="المصدر" id="amal-source">{SOURCE_LABEL[a.source]}، ص{a.page}{scan && <> — <a className="text-gold underline" href={scan} target="_blank" rel="noreferrer">صورة الصفحة</a></>}</Row>
        <Row q="حالة التوثيق" id="amal-status">{LEVEL[a.level].t}{a.missing ? `: ${a.missing}` : ''}</Row>
        {a.caution && <div className="rounded-xl border border-danger/40 p-2 text-[12px] text-danger" data-testid="amal-caution">{a.caution}</div>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setRun(!run)} data-testid="amal-start"><Play size={14} /> ابدأ العمل</button>
          <button className="btn-ghost" onClick={() => setOrig(!orig)} data-testid="amal-orig-btn"><BookOpen size={14} /> عرض النص الأصلي</button>
        </div>
        {orig && <blockquote className="rounded-xl border-r-2 border-gold/60 bg-black/10 p-2 font-display leading-loose" data-testid="amal-orig">«{a.text}» <span className="text-[11px] text-muted">— {SOURCE_LABEL[a.source]}، ص{a.page}</span></blockquote>}
        {run && <div className="rounded-xl border border-emerald/40 p-2" data-testid="amal-run">
          <ol className="space-y-1">{a.steps.map((x, i) => (
            <li key={x}><label className="flex items-start gap-2"><input type="checkbox" checked={done.includes(i)} onChange={() => setDone(done.includes(i) ? done.filter((k) => k !== i) : [...done, i])} data-testid="amal-step" /> <span>{x}</span></label></li>))}
          </ol>
          {a.dhikr && <div className="mt-2 flex items-center gap-3">
            <button className="h-16 w-16 rounded-full border-2 border-gold text-xl font-bold" onClick={() => setCount(count + 1)} data-testid="amal-counter">{count}</button>
            <span className="text-[12px]">{countN ? `الهدف المنصوص: ${countN}${count >= countN ? ' — اكتمل' : ''}` : 'عدّاد بلا هدف (لم يُذكر عدد)'}</span>
          </div>}
          <button className="btn-ghost mt-2" onClick={finish} data-testid="amal-finish">أنهيت — سجّل التنفيذ</button>
        </div>}
        <p className="text-[11px] text-muted">{AMAL_NOTE}</p>
      </div>}
    </article>
  );
}

function Row({ q, id, children }: { q: string; id?: string; children: React.ReactNode }) {
  return <div className="grid grid-cols-[6.5rem_1fr] gap-2" data-testid={id}><div className="text-[12px] font-bold text-muted">{q}</div><div>{children}</div></div>;
}

interface Rendered { title: string; svg?: string; check?: ReturnType<typeof checkGrid>; notes: string[]; page?: boolean }
function render(sh: AmalShape, opts: typeof DEFAULT_ABJAD): Rendered[] {
  if (sh.kind === 'ring') return [{ title: `نقش ${sh.material}: «${sh.text}»`, svg: ringSvg(sh.text, sh.around), notes: ['النقش حروف الاسم كما ذكرها النص، بلا رموز مضافة.'] }];
  if (sh.kind === 'write') return [{ title: `يُكتب في ${sh.material}: «${sh.text}»`, svg: ringSvg(sh.text).replace(/<circle[^>]*\/>/g, '').replace('<svg ', '<svg data-plain="1" '), notes: [] }];
  if (sh.kind === 'book') { const g: Grid = BOOK_GRIDS[sh.grid]; return [{ title: g.title, svg: gridSvg(g), check: checkGrid(g), notes: [g.note ?? '', 'منقول خانةً خانة من صورة الصفحة.'].filter(Boolean), page: true }]; }
  if (sh.kind === 'page') return [{ title: 'الشكل في صورة الصفحة', notes: [sh.note], page: true }];
  const ns = nameShapes(sh.of, opts, sh.size);
  if (!ns.grids.length) return [{ title: `وفق «${sh.of}»`, notes: [...ns.notes, 'لا يُنشأ لهذا العدد بالطريقة المعتمدة.'], page: true }];
  return ns.grids.map((g, i) => ({ title: g.title, svg: gridSvg(g, i === 0 ? sh.around : undefined), check: checkGrid(g), page: i === ns.grids.length - 1,
    notes: [i === 0 ? sh.note ?? '' : '', g.kind === 'numbers' ? 'محسوب بطريقة البوني (wafq.ts)، وليس نسخة من شكل الصفحة.' : 'مربع الحروف على نمط ص189 (كل حرف مرة في كل صف وعمود وقطر).', ...(i === 0 ? ns.notes : [])].filter(Boolean) }));
}
