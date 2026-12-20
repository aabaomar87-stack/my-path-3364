// تقرير «غاية الحكيم» لطلب مكتوب: الغرض، الخلاصة، النص، الشرح، المنهج، الحسابات، التوقيت، الاستخدام الآمن، درجة التوثيق، المصدر.
// كل محرك بقواعده: منازل القمر من الكتاب؛ شروط القمر محسوبة على الهيئة الفعلية؛ الساعات والجفر والرمل خارج الكتاب ويُقال ذلك.
import { useMemo } from 'react';
import { ExternalLink, ShieldAlert, Star } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { PLANETS } from '../lib/jafr';
import { currentSky, isDayAt, MANSIONS, mansionVisits } from '../lib/sky';
import type { Place } from '../lib/solar';
import { uid } from '../lib/crypto';
import {
  detectGhaya, GHAYA_MANSIONS, GHAYA_PLANETS, isHarmfulRequest, KEY_TEXTS, mansionsFor, MANSIONS_NOTE, moonChecks, NOT_IN_MANSIONS, PURPOSE_LABEL, PURPOSE_PLANETS,
  pageOf, pagesOfImage, refLabel, SAFE_HEALING, scanUrl, type GhayaPurpose, type GhayaQuote
} from '../lib/ghaya';
import { dayLabel, fmtLeft, fmtT } from './AnalysisView';
import { findTalismans, TALISMAN_CAT, TALISMANS, TALISMANS_SCOPE, talismanCats } from '../lib/ghayaTalismans';
import { TalismanCard } from './GhayaTalismans';

export function GQuote({ q }: { q: GhayaQuote }) {
  return (
    <blockquote className="rounded-lg border-r-4 border-gold/60 bg-gold/5 p-2 text-[12px] leading-6">
      «{q.text}»
      <div className="mt-1 text-[10px] text-muted">{refLabel(q.ref)} · {q.grade} · [{q.layer}] · <a className="underline" href={scanUrl(q.ref.image)} target="_blank" rel="noreferrer">صورة الصفحة <ExternalLink className="inline h-3 w-3" /></a></div>
    </blockquote>
  );
}

export function SaveNote({ refText, image, text }: { refText: string; image?: number; text: string }) {
  const { data, update } = useStore();
  const toast = useToast();
  const saved = (data.ghayaNotes ?? []).some((n) => n.ref === refText && n.text === text);
  return (
    <button className="btn-ghost min-h-[36px] text-[11px]" data-testid="ghaya-fav" disabled={saved}
      onClick={() => { update('ghayaNotes', (l) => [...(l ?? []), { id: uid(), ref: refText, image, text, note: '', at: Date.now() }]); toast({ kind: 'success', title: 'حُفظ في المفضلة' }); }}>
      <Star className="ml-1 inline h-3.5 w-3.5" />{saved ? 'في المفضلة' : 'احفظ'}
    </button>
  );
}

interface Window { index: number; start: number; end: number; items: string[]; checks: ReturnType<typeof moonChecks> }

export default function GhayaReport({ text, place, at }: { text: string; place: Pick<Place, 'lat' | 'lon' | 'tz'>; at: number }) {
  const { purposes, planets } = useMemo(() => detectGhaya(text), [text]);
  const harmful = isHarmfulRequest(text);
  const main: GhayaPurpose | undefined = purposes.find((p) => p !== 'planet' && p !== 'hour') ?? purposes[0];
  const hits = useMemo(() => (main ? mansionsFor(main) : []), [main]);
  const windows = useMemo<Window[]>(() => {
    if (harmful) return [];
    const now = new Date(at);
    return hits.map((h) => {
      const v = mansionVisits(h.index, now, 1)[0];
      if (!v) return null;
      const s = new Date(Math.max(v.start.getTime(), at));
      const sky = currentSky(s, place);
      return { index: h.index, start: v.start.getTime(), end: v.end.getTime(), items: h.items, checks: moonChecks(sky.planets, sky.asc, isDayAt(s, place)) };
    }).filter(Boolean).sort((a, b) => a!.start - b!.start).slice(0, 4) as Window[];
  }, [hits, harmful, at, place.lat, place.lon]); // eslint-disable-line react-hooks/exhaustive-deps

  const direct = useMemo(() => findTalismans(text), [text]);
  const tals = useMemo(() => {
    if (harmful) return [];
    if (direct.length) return direct;
    const cats = talismanCats(text);
    return TALISMANS.filter((t) => cats.includes(t.cat));
  }, [direct, harmful, text]);

  if (!text.trim()) return null;
  return (
    <section className="card space-y-3" data-testid="ghaya-report" aria-label="تقرير غاية الحكيم">
      <div><span className="text-[11px] text-muted">الغرض</span>
        <div className="font-display text-lg text-gold" data-testid="ghaya-purpose">{harmful ? 'طلب فيه إضرار أو إرغام' : direct.length ? `طلسم (${direct[0].n}): «${direct[0].title}» — ${TALISMAN_CAT[direct[0].cat]}` : main ? PURPOSE_LABEL[main] : 'لم يتحدد غرض'}{planets.length > 0 && ` · ${planets.map((p) => PLANETS[p].name).join('، ')}`}</div></div>

      {harmful ? (
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-2 text-[13px]" data-testid="ghaya-harm"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />
          لا يعرض التطبيق من الكتاب شيئاً للإضرار بأحد أو التفريق أو الانتقام أو التحكم في إرادة شخص، ولا توقيتاً لذلك. إن كان بينك وبين أحد خلاف فابحث عن «الإصلاح بين شخصين».</div>
      ) : (<>
        <div data-testid="ghaya-summary"><span className="text-[11px] text-muted">خلاصة النتيجة</span>
          <p className="text-[13px]">
            {main && hits.length > 0 && <>وجدتُ {hits.length} من منازل القمر الثماني والعشرين يذكر المؤلف فيها هذا الغرض (المقالة الأولى، الفصل الرابع). </>}
            {main && hits.length === 0 && main !== 'planet' && main !== 'hour' && <>لم أجد هذا الغرض في فصل منازل القمر المقروء{NOT_IN_MANSIONS.includes(main) ? '، ولا ذكر له بلفظه في الفصول التي قُرئت' : ''}. </>}
            {main && PURPOSE_PLANETS[main] && <>وفي صفات الكواكب (المقالة الثالثة، الفصل الأول) ما يتصل به: {PURPOSE_PLANETS[main]!.map((x) => `${PLANETS[x.planet].name} ${x.why}`).join('؛ ')}. </>}
            {!main && 'اكتب الغرض بكلمة واضحة: الشفاء، السفر، الزوجين، الصداقة، التجارة، الزراعة، العلم…'}
          </p></div>

        {tals.length > 0 && (
          <div data-testid="ghaya-talismans"><span className="text-[11px] text-muted">{direct.length ? 'ما طلبته من الكتاب' : 'الطلسمات الواردة في الكتاب لهذا الغرض'} (المقالة الأولى، الفصل الخامس)</span>
            <ul className="mt-1 space-y-2">{tals.map((t, i) => <TalismanCard key={t.n} t={t} open={i === 0 && direct.length > 0} />)}</ul>
            <p className="mt-1 text-[10px] text-muted">{TALISMANS_SCOPE} أرقام الطلسمات من وضع المحقق، وترتيبها في اللاتينية مختلف؛ فالبحث بالعبارة أيضاً.</p>
          </div>
        )}

        {main === 'healing' && (
          <div className="rounded-xl border border-emerald/30 p-2 text-[13px]" data-testid="ghaya-safe-healing">
            <div className="font-bold text-emerald">الاستخدام الآمن ومساعدة المريض</div>
            <ul className="list-disc pr-4">{SAFE_HEALING.steps.map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="mt-1">الدعاء للمريض: «{SAFE_HEALING.dua.text}» <span className="text-[11px] text-muted">({SAFE_HEALING.dua.source})</span></div>
            <p className="mt-1 text-[11px] text-danger">{SAFE_HEALING.warning}</p>
          </div>
        )}

        {hits.length > 0 && (
          <div data-testid="ghaya-texts"><span className="text-[11px] text-muted">النص الأصلي وشرحه</span>
            <ul className="space-y-2 text-[12px]">
              {hits.map((h) => (
                <li key={h.index} className="rounded-lg border border-line/15 p-2">
                  <b>منزلة {MANSIONS[h.index]}</b>{GHAYA_MANSIONS[h.index].nature ? ` («${GHAYA_MANSIONS[h.index].nature}» عنده)` : ''}: يذكر أنه يُعمل فيها لـ{h.items.map((x) => `«${x}»`).join('، ')}.
                  <div className="text-[10px] text-muted">المقالة الأولى، الفصل الرابع — {pagesOfImage(GHAYA_MANSIONS[h.index].image)} (صورة {GHAYA_MANSIONS[h.index].image}) · تلخيص لنص صريح · <a className="underline" href={scanUrl(GHAYA_MANSIONS[h.index].image)} target="_blank" rel="noreferrer">صورة الصفحة</a>
                    {GHAYA_MANSIONS[h.index].harmful.length > 0 && ` · ويذكر فيها أيضاً ${GHAYA_MANSIONS[h.index].harmful.length} أغراض ضارة لا تُعرض هنا`}</div>
                  <SaveNote refText={`منزلة ${MANSIONS[h.index]} — صورة ${GHAYA_MANSIONS[h.index].image}`} image={GHAYA_MANSIONS[h.index].image} text={h.items.join('، ')} />
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-muted">الشرح: المؤلف يرى أن لكل منزلة يحلّ فيها القمر «فعلاً» في عالمنا، فتُختار للعمل الموافق لها. {MANSIONS_NOTE}</p>
          </div>
        )}

        {(planets.length > 0 || main === 'planet') && (
          <div className="space-y-2" data-testid="ghaya-planets">
            {planets.map((p) => (
              <div key={p}><b>{PLANETS[p].name}</b> — «{GHAYA_PLANETS[p].power}. {GHAYA_PLANETS[p].domain}»
                <div className="text-[10px] text-muted">المقالة الثالثة، الفصل الأول — ص{pageOf(GHAYA_PLANETS[p].image, GHAYA_PLANETS[p].side)} (صورة {GHAYA_PLANETS[p].image}) · نص صريح (قراءة مصححة من الصورة) · <a className="underline" href={scanUrl(GHAYA_PLANETS[p].image)} target="_blank" rel="noreferrer">صورة الصفحة</a></div></div>
            ))}
          </div>
        )}

        <div><span className="text-[11px] text-muted">المنهج التراثي</span>
          <GQuote q={KEY_TEXTS.moonRule} />
          <p className="text-[11px] text-muted">وتعريف المؤلف نفسه للطلسم أنه «فعل غلبة وقهر» بنسب عددية وأسرار فلكية وبخورات؛ لذلك لا يحوّل التطبيق شيئاً منه إلى عمل، فالطلسمات تُعرض للدراسة بنصها وصورة صفحتها، والاستفادة العملية مقصورة على التوقيت الذي يذكره للأغراض النافعة وعلى ما لا يضر أحداً.</p></div>

        {windows.length > 0 && (
          <div data-testid="ghaya-windows"><span className="text-[11px] text-muted">الحسابات والتوقيت (القمر في المنزلة، محسوباً بالبيانات الفلكية لموقعك)</span>
            <ul className="space-y-2 text-[12px]">
              {windows.map((w) => (
                <li key={w.index} className="rounded-lg border border-line/15 p-2">
                  <b>{MANSIONS[w.index]}</b>: <span dir="ltr">{fmtT(w.start, place.tz)}</span> {dayLabel(w.start, place.tz, at)} ← <span dir="ltr">{fmtT(w.end, place.tz)}</span> {dayLabel(w.end, place.tz, at)}
                  {' '}<span className="chip">{w.start <= at ? `جارية، تنتهي بعد ${fmtLeft(Math.round((w.end - at) / 1000))}` : `بعد ${fmtLeft(Math.round((w.start - at) / 1000))}`}</span>
                  <ul className="mt-1">{w.checks.map((c) => <li key={c.id} className={c.ok ? 'text-emerald' : 'text-muted'}>{c.ok ? '✓' : '✗'} {c.label} — {c.detail}</li>)}</ul>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-muted">حدود المنازل في الكتاب متساوية من أول الحمل (12°51′26″)، وهي حدود التطبيق. الشروط محسوبة عند بداية الفترة؛ والمستقيمة والمعوجة والنهارية والليلية بتعريف القبيصي (المدخل ص20، ص24) لأن الكتاب لا يعرّفها هنا. هذه معتقدات تراثية، لا تنبؤ.</p>
          </div>
        )}

        <div className="text-[12px]" data-testid="ghaya-engines"><span className="text-[11px] text-muted">المقارنة بالمحركات الأخرى (كلٌّ بقواعده)</span>
          <ul className="list-disc pr-4">
            <li>منازل القمر: من غاية الحكيم (أعلاه).</li>
            <li>شروط القمر والطالع: من غاية الحكيم، محسوبة على الهيئة الفعلية.</li>
            <li>الساعات الكوكبية: لم أجد في الفصول المقروءة ربطاً لهذه الأغراض بساعات الكواكب؛ ساعات التطبيق من محرك «الساعات» بقواعده.</li>
            <li>الجفر والجُمَّل: لا قاعدة جفرية في الكتاب لهذا الغرض فيما قُرئ؛ لا يُنسب إليه حساب اسم.</li>
            <li>الرمل: غير مذكور في الكتاب؛ يُضرب في «طلباتي» بمحركه المستقل.</li>
            <li>أحكام النجوم (القبيصي): في «التحليل ← الأصول».</li>
          </ul></div>
      </>)}

      <div className="text-[11px] text-muted" data-testid="ghaya-grade">درجة التوثيق: أغراض المنازل «تلخيص لنص صريح»، وصفات الكواكب «نص صريح» بقراءة مصححة من صورة النسخة، وشروط التوقيت حساب فلكي على قاعدة النص، والدعاء من الحديث بمخرّجه. المصدر: طبعة ريتر 1933 مصوّرةً في أرشيف الإنترنت؛ رقم الصفحة رقم الطبعة المطبوع أسفلها، ومعه رقم الصورة في النسخة المصورة.</div>
    </section>
  );
}
