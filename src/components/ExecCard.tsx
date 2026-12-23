// «البطاقة التنفيذية» أعلى نتيجة «طلباتي»: طلبي، ما أفعله الآن، الورد، الدعاء، عدد التلاوة، التوقيت،
// طريقة الممارسة، المصدر، حالة التوثيق. التوقيت يُعاد حسابه كل ثانية (عدّ تنازلي) وعند تغير الساعة الكوكبية؛
// الحسابات الثابتة محفوظة بـuseMemo، وضربة الرمل لا تُعاد.
import { useMemo, useState } from 'react';
import { Bell, BellOff, BookOpen, Copy, Heart, Play, Save, ShieldCheck, Zap } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { execCard, EXEC_STATUS, type ExecStatus } from '../lib/execCard';
import { NAME_KB_EDITION, NAME_KB_NOTE, NAME_KB_REFUSED } from '../lib/nameKB';
import { hoursAhead } from '../lib/requests';
import { nextMutualHour, readAbs, SRC_LABEL, wdOfRuler } from '../lib/hourKB';
import { NAME_KB } from '../lib/nameKB';
import { KASHF_EDITION, KASHF_ETIQUETTE, KASHF_NOTE, KASHF_REFUSED, nextKashf } from '../lib/kashf';
import { PLANETS } from '../lib/jafr';
import { amalForTopics } from '../lib/amal';
import { findPerson } from '../lib/understand';
import AmalCard from './AmalCard';
import { placeOf } from '../lib/mytimes';
import { dayLabel, fmtLeft, fmtT } from './AnalysisView';
import { uid } from '../lib/crypto';
import { DEFAULT_ABJAD } from '../lib/abjad';
import type { Work, WorksResult } from '../lib/works';
import type { Wish } from '../lib/types';

const ST_CLS: Record<ExecStatus, string> = {
  maathur: 'border-emerald/60 text-emerald', heritage: 'border-gold/60 text-gold', calc: 'border-sky-400/60 text-sky-400', composed: 'border-violet-400/60 text-violet-400'
};

export default function ExecCard({ w, r, work, tick, onSave, saved, onAlert, onFull, fullOpen }: {
  w: Wish; r: WorksResult; work: Work | null; tick: number;
  onSave?: () => void; saved?: boolean; onAlert?: () => void; onFull: () => void; fullOpen: boolean;
}) {
  const { data, update } = useStore();
  const toast = useToast();
  const s = data.settings;
  const place = placeOf(s);
  const [orig, setOrig] = useState(false);
  const [wird, setWird] = useState<number | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  // الاسم من الحقل، وإلا من جملة الطلب («مع فلانة»، «أجامع فلانة»…)
  const pName = w.personName || findPerson(w.text, '', data.people)?.name || undefined;
  const c = useMemo(() => execCard({ text: w.text, personName: pName, profileName: s.myTimes.profileName || undefined, abjad: { ...DEFAULT_ABJAD, school: s.myTimes.abjad }, category: r.category }),
    [w.text, pName, s.myTimes.profileName, s.myTimes.abjad, r.category]); // eslint-disable-line react-hooks/exhaustive-deps
  // الساعة الكوكبية: تتغير القراءة عند بداية كل ساعة فقط
  const amals = useMemo(() => amalForTopics([...c.cats, ...c.topics]).slice(0, 2), [c]);
  const hourKey = Math.floor(tick / 60000);
  const hrs = useMemo(() => hoursAhead(place, s, tick, 24 * 8), [hourKey, place.lat, place.lon, place.tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = hrs.find((h) => h.start <= tick && tick < h.end) ?? hrs[0];
  const curReading = cur ? readAbs(cur) : null;
  const curFits = !!curReading && c.cats.some((x) => curReading.specific.includes(x));
  const src = useMemo(() => nextMutualHour(c.cats, hrs, cur?.end ? cur.end - 30000 : tick), [c.cats, hrs, cur?.end]); // eslint-disable-line react-hooks/exhaustive-deps
  // نسبة الاسم إلى كوكب في نصه (مثل «جامع… من قسم عطارد») — نسبة لا توقيت منصوص
  const attrib = useMemo(() => c.wird.map((x) => NAME_KB.find((e) => e.name === x.entry.name)).filter((e) => e?.planet).map((e) => ({ e: e!, h: hrs.find((h) => h.planet === e!.planet && h.end > tick) })), [c.wird, hrs, hourKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = work?.timing ?? null;
  const tRunning = !!t && t.start <= tick && tick < t.end;
  const tl = t && t.label !== 'الآن' ? `وقت «${t.label}»` : 'الوقت الآن مناسب';
  const left = (ms: number) => fmtLeft(Math.max(0, Math.round((ms - tick) / 1000)));

  const now = tRunning
    ? <>{tl}: اقرأ الدعاء أدناه واذكر الأسماء، ثم نفّذ أول خطوة عملية. باقٍ <b dir="ltr">{left(t!.end)}</b></>
    : curFits
      ? <>الساعة الحالية (ساعة {PLANETS[cur!.planet].name}) يذكر نصها غرضك: اقرأ الدعاء الآن. باقٍ <b dir="ltr">{left(cur!.end)}</b></>
      : <>ابدأ بالخطوة العملية: <b>{c.steps[0] ?? 'حدد حاجتك في جملة واحدة'}</b>. {t ? <>والدعاء في «{t.label}» بعد <b dir="ltr">{left(t.start)}</b>.</> : 'والدعاء في أي وقت.'}</>;

  const saveDua = () => {
    update('savedDuas', (l) => [{ id: uid(), title: c.understood, text: c.dua, names: c.wird.map((x) => x.ya), source: c.sources.join('؛ '), at: Date.now(), wishId: w.id || undefined }, ...(l ?? [])]);
    toast({ kind: 'success', title: 'حُفظ الدعاء في «الأدعية المحفوظة»' });
  };
  const copy = () => { navigator.clipboard?.writeText(c.dua).then(() => toast({ kind: 'success', title: 'نُسخ الدعاء' }), () => undefined); };

  const Row = ({ q, id, children }: { q: string; id: string; children: React.ReactNode }) => (
    <div className="grid gap-0.5 sm:grid-cols-[8.5rem_1fr]" data-testid={id}><dt className="text-[12px] font-bold text-gold">{q}</dt><dd className="text-[13px] leading-relaxed">{children}</dd></div>
  );
  const active = wird !== null ? c.wird[wird] : null;

  return (
    <section className="space-y-3 rounded-2xl border border-gold/50 bg-gold/5 p-3" data-testid="exec-card" aria-label="البطاقة التنفيذية">
      <dl className="space-y-2">
        <Row q="طلبي" id="exec-understood"><b>{c.understood}</b>{!c.aim && pName ? ` · مع ${pName}` : ''}</Row>
        {c.aim && <Row q="ما بيدك وما ليس بيدك" id="exec-aim">
          <ul className="space-y-0.5 text-[12px]">
            <li><b className="text-emerald">بيدك:</b> {c.aim.yours}</li>
            <li><b className="text-amber-400">ليس بيدك:</b> {c.aim.notYours}</li>
            <li data-testid="exec-silence"><b className="text-muted">الصمت:</b> {c.aim.silence}</li>
          </ul>
        </Row>}
        <Row q="ما أفعله الآن" id="exec-now">{now}</Row>
        <Row q="الورد" id="exec-wird">
          {c.wird.length ? (
            <ul className="space-y-1">{c.wird.map((x, i) => (
              <li key={x.entry.name}><b className="text-ink">{x.ya}</b> <span className="text-[11px] text-muted">— «{x.entry.use.length > 90 ? x.entry.use.slice(0, 90) + '…' : x.entry.use}» (ص{x.entry.page})</span>
                <button type="button" className="mr-1 text-[11px] text-gold underline" onClick={() => setWird(i)} data-testid="exec-wird-start">ابدأ</button></li>
            ))}</ul>
          ) : 'لم أجد اسماً نص الكتاب على غرضك؛ اقرأ المأثور أدناه.'}
          {c.maathur.length > 0 && <ul className="mt-1 space-y-0.5 text-[12px]" data-testid="exec-maathur">{c.maathur.map((d) => <li key={d.text}>«{d.text}» <span className="text-muted">— {d.source}</span></li>)}</ul>}
        </Row>
        <Row q="الدعاء" id="exec-dua">
          <p className="rounded-xl border border-line/30 bg-surface/40 p-2 font-display text-[15px] leading-loose" data-testid="exec-dua-text">{c.dua}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <button type="button" className="btn-ghost min-h-[40px] px-3 text-xs" onClick={copy}><Copy className="ml-1 inline h-3.5 w-3.5" />نسخ</button>
            <button type="button" className="btn-ghost min-h-[40px] px-3 text-xs" onClick={saveDua} data-testid="exec-save-dua"><Heart className="ml-1 inline h-3.5 w-3.5" />احفظ الدعاء</button>
          </div>
        </Row>
        {c.hourDuas.length > 0 && <Row q="دعاء الساعة" id="exec-hour-dua">
          <ul className="space-y-2">{c.hourDuas.map((d) => {
            const nx = nextKashf(d, hrs, tick, wdOfRuler);
            return (
              <li key={d.id} className="rounded-xl border border-gold/30 p-2" data-testid="exec-kashf">
                <div className="text-[12px] text-gold">المنذري، كشف الأسرار ج3 ص{d.page} · {d.stated}</div>
                <p className="font-display text-[14px] leading-loose">«{d.opening}»</p>
                <div className="text-[12px]">{d.count ? <b>{d.count} مرة</b> : 'بلا عدد في النص'}{d.prep ? ` · ${d.prep}` : ''}{d.verse ? ` · ويناسبه: ${d.verse}` : ''}</div>
                <div className="text-[12px]">الأثر عند المؤلف: {d.claim}</div>
                {nx ? <div className="text-[12px]">موعدها القادم: <b dir="ltr">{fmtT(nx.start, place.tz)}–{fmtT(nx.end, place.tz)}</b> {dayLabel(nx.start, place.tz, tick)}{nx.start <= tick ? ' · جارية الآن' : <> · بعد <b dir="ltr">{left(nx.start)}</b></>}</div> : <div className="text-[12px] text-muted">لا تقع خلال ثمانية أيام.</div>}
                {d.condition && <div className="text-[11px] text-muted">{d.condition}</div>}
                {d.mismatch && <div className="text-[11px] text-amber-400">{d.mismatch}</div>}
              </li>
            );
          })}</ul>
          <p className="mt-1 text-[11px] text-muted">{KASHF_NOTE}</p>
        </Row>}
        {amals.length > 0 && <Row q="أعمال من الكتب" id="exec-amal">
          <div className="space-y-2">{amals.map((a) => <AmalCard key={a.id} a={a} compact />)}</div>
          <a href="#/amal" className="text-[12px] text-gold underline">كل الأعمال وما بقي للدراسة ← «أعمالي»</a>
        </Row>}
        {c.calc.length > 0 && <Row q="الحسابات الموافقة" id="exec-calc">
          <ul className="space-y-0.5 text-[12px]">{c.calc.map((x) => <li key={x.label}><b>{x.label}:</b> {x.value}{x.note && <div className="text-[11px] text-muted">{x.note}</div>}</li>)}</ul>
        </Row>}
        <Row q="عدد التلاوة" id="exec-count">{c.count}</Row>
        <Row q="التوقيت" id="exec-timing">
          <ul className="space-y-0.5">
            {cur && <li>الساعة الآن: ساعة {PLANETS[cur.planet].name} <b dir="ltr">{fmtT(cur.start, place.tz)}–{fmtT(cur.end, place.tz)}</b> · تنتهي بعد <b className="text-gold" dir="ltr">{left(cur.end)}</b>{curFits ? ' · نصها يذكر غرضك' : ''}</li>}
            {t && <li>أقرب وقت للدعاء: {t.label} <b dir="ltr">{fmtT(t.start, place.tz)}–{fmtT(t.end, place.tz)}</b> {dayLabel(t.start, place.tz, tick)}{tRunning ? ' · جارٍ الآن' : <> · بعد <b dir="ltr">{left(t.start)}</b></>}</li>}
            {src ? <li data-testid="exec-source-hour">أقرب ساعة يذكر نصها غرضك: ساعة {PLANETS[src.planet].name} <b dir="ltr">{fmtT(src.start, place.tz)}–{fmtT(src.end, place.tz)}</b> {dayLabel(src.start, place.tz, tick)} · بعد <b dir="ltr">{left(src.start)}</b>
              <div className="text-[11px] text-muted">«{src.text.text}» — {SRC_LABEL[src.text.src]}، ص{src.text.page}</div></li>
              : <li className="text-muted">لا نص في جدول الساعات يربط ساعةً بغرضك خلال أسبوع.</li>}
            {attrib.map(({ e, h }) => <li key={e.name} className="text-[12px]" data-testid="exec-attrib">«{e.name}» {e.planetText}: نسبة لا توقيت منصوص{h ? <> · ساعة {PLANETS[h.planet].name} القادمة <b dir="ltr">{fmtT(h.start, place.tz)}</b> {dayLabel(h.start, place.tz, tick)}</> : ''}</li>)}
            {c.methods.filter((m) => m.time).map((m) => <li key={m.name}>توقيت منصوص: {m.time} (طريقة «{m.name}» ص{m.page})</li>)}
          </ul>
        </Row>
        <Row q="طريقة الممارسة" id="exec-steps">
          <ol className="list-decimal space-y-0.5 pr-4">
            <li>{t && t.label !== 'الآن' ? `في «${t.label}»` : 'الآن أو في وقت تفرغ فيه'}: توضأ واستقبل القبلة، واقرأ المأثور ثم الدعاء.</li>
            {c.wird.length > 0 && <li>اذكر {c.wird.slice(0, 2).map((x) => `«${x.ya}»`).join(' و')} ما تيسّر ({c.count.startsWith('غير') ? 'بلا عدد محدد في النص' : c.count}).</li>}
            {c.steps.map((x) => <li key={x}>{x}</li>)}
          </ol>
          {c.methods.length > 0 && (
            <div className="mt-1 rounded-xl border border-gold/30 p-2 text-[12px]" data-testid="exec-method">
              {c.methods.map((m) => <div key={m.name}><b className="text-gold">طريقة منصوصة («{m.name}» ص{m.page}{m.via ? `، عن ${m.via}` : ''}):</b> {m.text}{m.note && <div className="text-muted">{m.note}</div>}</div>)}
            </div>
          )}
        </Row>
        <Row q="المصدر" id="exec-sources"><ul className="list-disc pr-4 text-[12px]">{c.sources.map((x) => <li key={x}>{x}</li>)}</ul></Row>
        <Row q="حالة التوثيق" id="exec-status"><div className="flex flex-wrap gap-1">{c.status.map((x) => <span key={x} className={`chip border ${ST_CLS[x]}`}>{EXEC_STATUS[x]}</span>)}</div></Row>
        {c.personal.length > 0 && <Row q="يوافق اسمك" id="exec-personal">{c.personal.map((p) => p.names.map((n) => `${n}`).join(' + ') + ` = ${p.total}`).join(' · ')} <span className="text-[11px] text-muted">(توافق حسابي مع عدد اسمك من ملفك؛ ليس دليلاً على أثر)</span></Row>}
      </dl>
      {c.guard && <p className="rounded-xl border border-emerald/40 p-2 text-[12px]" data-testid="exec-guard"><ShieldCheck className="ml-1 inline h-4 w-4 text-emerald" />{c.guard}</p>}

      {active && (
        <div className="rounded-xl border border-gold/40 p-2 text-center" data-testid="exec-counter">
          <div className="font-display text-lg text-gold">{active.ya}</div>
          <button type="button" className="btn-gold mt-1 min-h-[64px] w-full text-2xl" onClick={() => setCounts((m) => ({ ...m, [active.entry.name]: (m[active.entry.name] ?? 0) + 1 }))} data-testid="exec-counter-tap">{counts[active.entry.name] ?? 0}</button>
          <div className="mt-1 text-[11px] text-muted">عدّاد للمتابعة فقط؛ لم يحدد النص عدداً لهذا الاسم.</div>
          <button type="button" className="mt-1 text-[12px] underline" onClick={() => setWird(null)}>إغلاق</button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {c.wird.length > 0 && <button type="button" className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => setWird(0)} data-testid="exec-start"><Play className="ml-1 inline h-3.5 w-3.5" />ابدأ الورد</button>}
        <button type="button" className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => setOrig((v) => !v)} data-testid="exec-orig-btn"><BookOpen className="ml-1 inline h-3.5 w-3.5" />{orig ? 'إخفاء النص الأصلي' : 'عرض النص الأصلي'}</button>
        <button type="button" className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onFull} data-testid="wish-full-toggle"><Zap className="ml-1 inline h-3.5 w-3.5" />{fullOpen ? 'إخفاء التحليل الكامل' : 'عرض التحليل الكامل'}</button>
        {onAlert && <button type="button" className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onAlert} data-testid="exec-alert">{w.alert ? <><BellOff className="ml-1 inline h-3.5 w-3.5" />إيقاف التنبيه</> : <><Bell className="ml-1 inline h-3.5 w-3.5" />تفعيل التنبيه</>}</button>}
        {onSave && <button type="button" className="btn-gold min-h-[44px] px-4 text-xs" onClick={onSave} data-testid="wish-save"><Save className="ml-1 inline h-3.5 w-3.5" />{saved ? 'حفظ التعديلات' : 'احفظ الطلب وتابعه'}</button>}
      </div>

      {orig && (
        <div className="space-y-2 rounded-xl border border-line/30 p-2 text-[12px]" data-testid="exec-orig">
          <div className="font-bold text-gold">النص الأصلي — {NAME_KB_EDITION}</div>
          {c.wird.map((x) => <p key={x.entry.name}><b>فصل «{x.entry.name}» ص{x.entry.page}:</b> «{x.entry.use}»</p>)}
          {c.excluded.length > 0 && <div><div className="font-bold">في الفصول نفسها ولا يُعرض عملاً (نقش أو حمل أو تأثير في الغير):</div><ul className="list-disc pr-4">{c.excluded.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          {(c.cats.includes('rights') || c.topics.includes('truth')) && <div><div className="font-bold text-danger">نصوص لا تُعرض إلا مرجعاً:</div><ul className="list-disc pr-4">{NAME_KB_REFUSED.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          <p className="text-muted">{NAME_KB_NOTE}</p>
          {c.hourDuas.length > 0 && <div data-testid="exec-orig-kashf"><div className="font-bold text-gold">{KASHF_EDITION}</div>
            <div className="font-bold">آداب الدعاء عند المؤلف:</div><ul className="list-disc pr-4">{KASHF_ETIQUETTE.map((e) => <li key={e.text}>{e.text} (ص{e.page})</li>)}</ul>
            <div className="font-bold text-danger">في الباب نفسه ولا يُعرض إلا مرجعاً:</div><ul className="list-disc pr-4">{KASHF_REFUSED.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        </div>
      )}
      {c.caution && <p className="text-[11px] text-muted">{c.caution}</p>}
    </section>
  );
}
