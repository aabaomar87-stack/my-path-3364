// «طلباتي»: قسم مستقل — طلب جديد، الطلبات النشطة، الأعمال المقترحة، التوقيتات القادمة، المكتملة، السجل.
// النتيجة تبدأ بالأجوبة المباشرة (ما العمل، ماذا أفعل، كيف، متى، كم، لماذا، المصدر، البديل)، ثم بطاقة التنفيذ،
// ثم البدائل والمقارنة، والحسابات التفصيلية مطوية. لا يُخترع عمل ولا نص ولا عدد، ولا يُعرض عمل يمس إرادة أحد.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Archive, Bell, BellOff, BookMarked, CalendarClock, Check, ClipboardList, Dices, Heart, History, ListChecks, Plus, RotateCcw, Search, ShieldAlert, Trash2, Wand2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Field, PageHeader, Tabs, confirmAction } from '../components/ui';
import { dayLabel, fmtLeft, fmtT, useNow } from '../components/AnalysisView';
import { CLASS_LABEL, type Work, type WorksResult } from '../lib/works';
import { OUTCOME_LABEL, PERIOD_LABEL, STATUS_LABEL, periodRange, wishPerson, worksForWish } from '../lib/wishes';
import { placeOf, calcOpts } from '../lib/mytimes';
import { placeNow } from '../lib/solar';
import { currentHour, PLANETS } from '../lib/jafr';
import { currentSky, MANSIONS } from '../lib/sky';
import { HeritageCard, natalLotInput } from '../components/HeritageCard';
import GhayaReport from '../components/GhayaReport';
import AttractionPlan from '../components/AttractionPlan';
import UsageCard from '../components/UsageCard';
import { WISH_TEXT_KEY } from '../components/HomeSimple';
import { WishSourceHours } from '../components/HourBenefits';
import ExecCard from '../components/ExecCard';
import { CATEGORY, classify } from '../lib/requests';
import { AIMS } from '../lib/interpret';
import { abjadValue, digitReduce, DEFAULT_ABJAD } from '../lib/abjad';
import { understand } from '../lib/understand';
import { ramlPart, SIGNAL_LABEL } from '../lib/triple';
import { figureOf, keyOf, metaOf, randomMothers, METHOD_LABEL } from '../lib/geomancy';
import { requestNotificationPermission } from '../lib/notifications';
import { uid } from '../lib/crypto';
import type { AppData, Wish, WishPeriod } from '../lib/types';
import type { RouteId } from '../components/Layout';

type Tab = 'new' | 'active' | 'done' | 'log' | 'duas';
const BEFORE = [5, 10, 15, 30] as const;
export const blankWish = (): Wish => ({ id: '', text: '', period: 'today', status: 'active', alert: false, alertBefore: 10, notes: '', createdAt: 0 });

/** الحساب الجفري المرتبط بالطلب: اسمك (+أمك)، اسم الآخر (+أمه)، المجموع والفرق، كلمة الغرض */
function jafrRows(w: Wish, data: AppData): { label: string; value: string }[] {
  const s = data.settings;
  const ab = { ...DEFAULT_ABJAD, school: s.myTimes.abjad };
  const red = (n: number) => `${n}${digitReduce(n).length > 1 ? ` ← ${digitReduce(n).slice(1).join(' ← ')}` : ''}`;
  const rows: { label: string; value: string }[] = [];
  let mine: number | null = null;
  if (s.myTimes.profileName) {
    const v = abjadValue(s.myTimes.profileName, ab);
    rows.push({ label: `اسمك «${s.myTimes.profileName}»`, value: red(v) });
    mine = v;
    if (s.myTimes.profileMother) { mine = v + abjadValue(s.myTimes.profileMother, ab); rows.push({ label: 'اسمك + اسم أمك', value: red(mine) }); }
  } else rows.push({ label: 'اسمك', value: 'غير محفوظ في ملفك — لم يُحسب' });
  const p = wishPerson(w, data.people);
  if (p) {
    let o = abjadValue(p.name, ab);
    rows.push({ label: `اسم «${p.name}»`, value: red(o) });
    if (p.saved?.mother) { o += abjadValue(p.saved.mother, ab); rows.push({ label: `«${p.name}» + اسم الأم`, value: red(o) }); }
    else rows.push({ label: 'اسم أم الطرف الآخر', value: 'غير متوفر — حُسب بالاسم فقط' });
    if (mine !== null) rows.push({ label: 'المجموع / الفرق', value: `${mine + o} / ${Math.abs(mine - o)}` });
  }
  const u = understand(w.text, { people: data.people });
  if (u.purposeWord) rows.push({ label: `كلمة الغرض «${u.purposeWord}»`, value: red(abjadValue(u.purposeWord, ab)) });
  return rows;
}

function Row({ n, label, children, id }: { n: number; label: string; children: ReactNode; id?: string }) {
  return (
    <div className="grid grid-cols-[1.6rem_1fr] gap-1 border-b border-line/10 py-1.5 last:border-0" data-testid={id}>
      <span className="font-display text-gold">{n}</span>
      <div><div className="text-[11px] text-muted">{label}</div><div className="text-[13px]">{children}</div></div>
    </div>
  );
}

/** بطاقة التنفيذ: البنود الخمسة عشر لعمل واحد */
export function WorkSheet({ w, purpose, jafr, tz, tick, onChoose, chosen }: { w: Work; purpose: string; jafr: { label: string; value: string }[]; tz: number; tick: number; onChoose?: () => void; chosen?: boolean }) {
  const t = w.timing;
  const sec = t ? Math.max(0, Math.round(((t.start > tick ? t.start : t.end) - tick) / 1000)) : 0;
  return (
    <div className={`rounded-2xl border p-3 ${chosen ? 'border-gold/50 bg-gold/5' : 'border-line/20'}`} data-testid="ws">
      <div className="mb-1 flex flex-wrap gap-1" data-testid="ws-classes">{w.classes.map((c) => <span key={c} className="chip text-[10px]">{CLASS_LABEL[c]}</span>)}<span className={`chip text-[10px] ${w.kind === 'library' ? 'border-gold/40 text-gold' : ''}`}>{w.kind === 'library' ? 'نص تراثي من مكتبتك' : 'ممارسة شخصية آمنة'}</span></div>
      <Row n={1} label="اسم العمل" id="ws-title"><b>{w.title}</b></Row>
      <Row n={2} label="الغرض المرتبط به">{purpose}</Row>
      <Row n={3} label={w.kind === 'library' ? 'النص الأصلي من المصدر' : 'النص الوارد'} id="ws-original">{w.original ? <blockquote className="border-r-2 border-gold/40 pr-2">{w.original}</blockquote> : w.how}</Row>
      <Row n={4} label={w.explainBy === 'user' ? 'الشرح المبسط (كتبتَه في المكتبة)' : 'الشرح المبسط'} id="ws-explain">{w.explain}</Row>
      <Row n={5} label="طريقة التطبيق الآمنة خطوة بخطوة" id="ws-steps"><ol className="list-decimal space-y-0.5 pr-4">{w.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></Row>
      <Row n={6} label="الحروف والأعداد المستخدمة وفق المصدر" id="ws-calc">{w.personalCalc.length ? <ul>{w.personalCalc.map((c) => <li key={c.label}>{c.label} = <b>{c.value}</b></li>)}</ul> : 'لا يستعمل النص حروفاً ولا أعداداً شخصية'}</Row>
      <Row n={7} label="الذكر أو الدعاء" id="ws-dhikr">{w.dhikr ?? 'لم يرد ذكر مقتبس في النص'}</Row>
      <Row n={8} label="عدد التكرار" id="ws-count">{w.count}</Row>
      <Row n={9} label="الشروط اللازمة" id="ws-conds">{w.conditions.join('؛ ') || 'لا شروط'}{w.missing.length > 0 && <div className="text-danger">ناقص: {w.missing.join('؛ ')}</div>}</Row>
      <Row n={10} label="اليوم والساعة في المرجع" id="ws-dayhour">{w.dayHour}</Row>
      <Row n={11} label="بداية التوقيت ونهايته لموقعك" id="ws-timing">
        {t ? (<>
          <b dir="ltr">{fmtT(t.start, tz)}–{fmtT(t.end, tz)}</b> {dayLabel(t.start, tz, tick)} · {t.label}
          <div>{t.start > tick ? 'يبدأ بعد' : 'جارٍ — ينتهي بعد'} <b className="font-display text-lg text-gold" dir="ltr" data-testid="ws-countdown">{fmtLeft(sec)}</b></div>
          {!w.inPeriod && <div className="text-[12px] text-danger">لا يقع توقيت في الفترة المطلوبة؛ هذا أقرب توقيت بعدها.</div>}
          {w.alt && <div className="text-[11px] text-muted">التوقيت البديل: {w.alt.label} <span dir="ltr">{fmtT(w.alt.start, tz)}</span> {dayLabel(w.alt.start, tz, tick)}</div>}
        </>) : 'عند الأمر نفسه (قبل الكلام أو اللقاء أو البدء)'}
      </Row>
      <Row n={12} label="مدة العمل" id="ws-duration">{w.duration ?? 'لم يحدد المصدر مدة'}</Row>
      <Row n={13} label="سبب اختيار العمل" id="ws-why">{w.why}</Row>
      <Row n={14} label="الحساب الجفري المرتبط" id="ws-jafr">{w.kind === 'practice' ? 'عبادة لا تتوقف على حساب؛ حساباتك للاطلاع فقط في «الحسابات التفصيلية».' : <ul>{jafr.map((r) => <li key={r.label}>{r.label} = <b>{r.value}</b></li>)}</ul>}</Row>
      <Row n={15} label="المرجع والجزء والصفحة والرابط" id="ws-source">{w.source} <span className="text-[11px] text-muted">· {w.grade}</span>{w.link && <> · <a className="text-gold underline" href={w.link} target="_blank" rel="noopener noreferrer">الرابط</a></>}</Row>
      {onChoose && <button className={`${chosen ? 'btn-gold' : 'btn-ghost'} mt-2 min-h-[44px] px-3 text-xs`} onClick={onChoose} data-testid="ws-choose">{chosen ? <><Check className="ml-1 inline h-3.5 w-3.5" />العمل المختار</> : 'اختر هذا العمل'}</button>}
    </div>
  );
}

/** الأجوبة المباشرة أولاً */
function Answers({ r, w, tz, tick }: { r: WorksResult; w: Work; tz: number; tick: number }) {
  const t = w.timing;
  const rows: [string, ReactNode][] = [
    ['ما العمل المرتبط بطلبي؟', <b key="t">{w.title}</b>],
    ['ماذا أفعل؟', w.kind === 'practice' ? w.how : `العمل الوارد في نص مكتبتك كما هو، لغرض «${r.purpose}»`],
    ['كيف أفعله؟', <ol key="s" className="list-decimal pr-4">{w.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>],
    ['متى أفعله؟', t ? <span key="m"><b dir="ltr">{fmtT(t.start, tz)}–{fmtT(t.end, tz)}</b> {dayLabel(t.start, tz, tick)} · {t.label}{t.start > tick ? <> · بعد <b dir="ltr">{fmtLeft(Math.round((t.start - tick) / 1000))}</b></> : ' · جارٍ الآن'}</span> : 'عند الأمر نفسه'],
    ['كم مرة؟', w.count],
    ['لماذا اختير هذا العمل؟', w.why],
    ['ما المصدر؟', `${w.source} — ${w.grade}`],
    ['هل توجد طريقة بديلة؟', r.groups.alternatives.length ? `نعم، ${r.groups.alternatives.length}: ${r.groups.alternatives.slice(0, 3).map((x) => x.title).join('، ')}${r.groups.alternatives.length > 3 ? '…' : ''}` : 'لا توجد بديلة موثقة']
  ];
  return (
    <dl className="space-y-1.5 rounded-2xl border border-gold/40 bg-gold/5 p-3" data-testid="wish-answers">
      {rows.map(([q, a]) => <div key={q} className="grid gap-0.5 sm:grid-cols-[10rem_1fr]"><dt className="text-[12px] font-bold text-gold">{q}</dt><dd className="text-[13px]">{a}</dd></div>)}
    </dl>
  );
}

function RamlBox({ w, cat, onCast }: { w: Wish; cat: WorksResult['category']; onCast: (c: NonNullable<Wish['cast']>) => void }) {
  const rp = useMemo(() => (w.cast && cat ? ramlPart(cat, w.cast.mothers.map(figureOf)) : null), [w.cast, cat]);
  return (
    <div className="space-y-2 text-[13px]" data-testid="wish-raml">
      {!w.cast ? (
        <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => onCast({ at: Date.now(), mothers: randomMothers().map(keyOf), method: 'random' })} data-testid="wish-raml-cast"><Dices className="ml-1 inline h-4 w-4" />ضربة رمل لهذا الطلب</button>
      ) : rp ? (<>
        <div className="text-[11px] text-muted">{METHOD_LABEL[w.cast.method as 'random'] ?? w.cast.method} · محفوظة مع الطلب ولا تُعاد تلقائياً</div>
        <ul className="list-disc pr-4">{rp.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
        <div>الشاهدان: {metaOf(rp.rightWitness).ar} و{metaOf(rp.leftWitness).ar} · القراءة للغرض: <b>{SIGNAL_LABEL[rp.signal]}</b></div>
      </>) : <div className="text-muted">لم يتحدد باب للغرض لقراءة البيوت.</div>}
      <p className="text-[11px] text-muted">الرمل هنا محاكاة حاسوبية ودلالة رمزية تراثية للدراسة، لا دليل على تحقق الطلب ولا على نية أحد. حكم الفقهاء في الخط (حديث مسلم «كان نبي من الأنبياء يخط») في «لوحة الرمل».</p>
    </div>
  );
}

/** المقصد الذي فهمه التطبيق والبيانات المتوفرة والناقصة */
function IntentBox({ w, cat }: { w: Wish; cat: WorksResult['category'] }) {
  const { data } = useStore();
  const u = useMemo(() => understand(w.text, { people: data.people }), [w.text, data.people]);
  const aim = u.aim !== 'general' ? AIMS[u.aim].label : null;
  const have = [w.personName && `اسم الشخص (${w.personName})`, w.mother && 'اسم أمه', w.birthDate && 'ميلاده', data.settings.myTimes.profileName && 'اسمك', data.settings.myTimes.profileMother && 'اسم أمك'].filter(Boolean) as string[];
  const need = cat && ['love', 'intimacy', 'reconcile'].includes(cat) && !w.personName ? ['اسم الشخص (اختياري لحساب الطرفين)'] : [];
  return (
    <div className="rounded-xl border border-line/30 p-2 text-[12px]" data-testid="wish-intent">
      <div><b className="text-gold">المقصد الذي فهمه التطبيق: </b><span data-testid="wish-intent-cat">{cat ? CATEGORY[cat].title : 'لم يتحدد باب'}</span>{aim ? ` · ${aim}` : ''}{u.relation ? ` · العلاقة: ${u.relation}` : ''}</div>
      <div className="text-muted">المتوفر: {have.join('، ') || '—'}{need.length ? ` · يفيد إضافة: ${need.join('، ')}` : ''}</div>
    </div>
  );
}

/** النتيجة الكاملة لطلب (محفوظ أو مسودة) */
export function WishResult({ w, onPatch, onSave, saved, onAlert }: { w: Wish; onPatch: (p: Partial<Wish>) => void; onSave?: () => void; saved?: boolean; onAlert?: () => void }) {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const { r, work } = useMemo(() => worksForWish(w, data, minute), [w.text, w.personId, w.personName, w.mother, w.period, w.from, w.to, w.workId, data.excerpts, data.people, s, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const jafr = useMemo(() => jafrRows(w, data), [w.text, w.personName, w.personId, w.mother, data.people, s.myTimes]); // eslint-disable-line react-hooks/exhaustive-deps
  const pn = placeNow(place, new Date(minute));
  const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
  const sky = useMemo(() => currentSky(new Date(minute), place), [minute, place.lat, place.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  const natal = useMemo(() => natalLotInput(s), [s.birthDate, s.myTimes.birthTime, s.myTimes.birthPlaceId]); // eslint-disable-line react-hooks/exhaustive-deps
  const purposeWord = useMemo(() => understand(w.text, { people: data.people }).purposeWord, [w.text, data.people]);
  const choose = (x: Work) => onPatch({ workId: x.id, workTitle: x.title, workSource: x.source });
  const range = periodRange(w, minute, place.tz);
  const list = (title: string, items: Work[], id: string) => items.length ? (
    <details className="rounded-xl border border-line/20 p-2" data-testid={id}>
      <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">{title} ({items.length})</summary>
      <div className="mt-2 space-y-2">{items.map((x) => <WorkSheet key={x.id} w={x} purpose={r.purpose} jafr={jafr} tz={place.tz} tick={tick} onChoose={() => choose(x)} chosen={x.id === work?.id} />)}</div>
    </details>
  ) : null;
  return (
    <section className="card scroll-mt-20 space-y-3 border-gold/50" data-testid="wish-result" aria-label="نتيجة الطلب">
      <h2 className="font-display text-lg text-gold"><Wand2 className="ml-1 inline h-5 w-5" />{r.purpose}</h2>
      <ExecCard w={w} r={r} work={work} tick={tick} onSave={onSave} saved={saved} onAlert={onAlert} fullOpen={!!s.wishFullOpen} onFull={() => setSettings({ wishFullOpen: !s.wishFullOpen })} />
      {r.coerciveRequest && (
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-2 text-[12px]" data-testid="wish-coercive"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />
          لا يقدّم التطبيق طريقة لإجبار شخص أو إخضاع إرادته أو تجاوز موافقته. المعروض: أعمال وأدعية لك أنت، ودعوة إلى تواصل طوعي يحترم قراره.</div>
      )}
      {s.wishFullOpen && (<div className="space-y-3" data-testid="wish-full">
      <h3 className="pt-1 font-bold text-gold">التحليل الكامل</h3>
      <IntentBox w={w} cat={r.category} />
      <div className="text-[11px] text-muted">الفترة: {PERIOD_LABEL[w.period]} ({dayLabel(range.start, place.tz, tick)} <span dir="ltr">{fmtT(range.start, place.tz)}</span> ← {dayLabel(range.end - 60000, place.tz, tick)} <span dir="ltr">{fmtT(range.end - 60000, place.tz)}</span>)</div>
      {work ? (<>
        <Answers r={r} w={work} tz={place.tz} tick={tick} />
        <WorkSheet w={work} purpose={r.purpose} jafr={jafr} tz={place.tz} tick={tick} chosen />
      </>) : <p data-testid="wish-none">لم أجد عملاً موثقاً لهذا الغرض.</p>}
      <WishSourceHours cats={Array.from(new Set([...(r.category ? [r.category] : []), ...classify(w.text).categories]))} />
      <UsageCard cat={r.category ?? undefined} purposeWord={purposeWord} otherName={w.personName || undefined} otherMother={w.mother || undefined} wishId={w.id || undefined} title={w.text} />
      <p className="text-[12px] text-muted" data-testid="wish-note"><BookMarked className="ml-1 inline h-3.5 w-3.5" />{r.note}</p>

      <h3 className="pt-1 font-bold">طرق أخرى</h3>
      {list("الطرق البديلة", r.groups.alternatives, "wish-alts")}
      {list("طرق لا تشترط اسم الأم", r.groups.noMother, "wish-nomother")}
      {list("طرق مرتبطة بالتوقيت", r.groups.timed, "wish-timed")}
      {list("ممارسات عامة", r.groups.general, "wish-general")}
      {r.excluded.length > 0 && (
        <div className="rounded-xl border border-line/20 p-2 text-[12px]" data-testid="wish-excluded">
          <div className="font-bold">طرق مستبعدة لنقص البيانات ({r.excluded.length})</div>
          <ul className="list-disc pr-4">{r.excluded.map((x, i) => <li key={i}>{x.title} — {x.source}: {x.reason}. أضف البيان في «الأشخاص» أو ملفك لتظهر.</li>)}</ul>
        </div>
      )}
      {r.flagged.length > 0 && (
        <div className="rounded-xl border border-danger/30 p-2 text-[12px]" data-testid="wish-flagged">
          <div className="font-bold text-danger">نصوص تاريخية في مكتبتك لا تُعرض أعمالاً ({r.flagged.length})</div>
          <ul className="list-disc pr-4">{r.flagged.map((f, i) => <li key={i}>{f.book}{f.page ? `، ص${f.page}` : ''} — {f.reason}</li>)}</ul>
        </div>
      )}
      <details className="rounded-xl border border-line/20 p-2" data-testid="wish-compare">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">مقارنة الطرق (بلا قوة مزعومة ولا نسب نجاح)</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[640px] text-[12px]">
            <thead><tr className="text-muted">{['العمل', 'توثيق المصدر', 'اكتمال الشروط', 'البيانات المطلوبة', 'السهولة', 'قرب التوقيت', 'السلامة'].map((h) => <th key={h} className="p-1 text-right">{h}</th>)}</tr></thead>
            <tbody>{r.works.map((x) => <tr key={x.id} className="border-t border-line/10"><td className="p-1 font-bold">{x.title}</td><td className="p-1">{x.compare.source}</td><td className="p-1">{x.compare.conditions}</td><td className="p-1">{x.compare.data}</td><td className="p-1">{x.compare.ease}</td><td className="p-1">{x.compare.nearness}</td><td className="p-1">{x.compare.safety}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
      <details className="rounded-xl border border-line/20 p-2" data-testid="wish-details">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">الحسابات التفصيلية (الجفر · الفلك · الرمل)</summary>
        <div className="mt-2 space-y-3 text-[13px]">
          <div><div className="font-bold">الجفر ({s.myTimes.abjad === 'maghribi' ? 'المغربي' : 'المشرقي'})</div><ul>{jafr.map((x) => <li key={x.label}>{x.label} = <b>{x.value}</b></li>)}</ul>
            <p className="text-[11px] text-muted">صحة الحساب العددي لا تعني نسبة النص إلى كتابه ولا ثبوت فعالية العمل؛ ولا معنى لعدد بلا نص في مكتبتك.</p></div>
          <div><div className="font-bold">الفلك (لموقعك: {place.name})</div>
            <div>الساعة الآن: ساعة {PLANETS[cur.hour.planet].name} حتى <span dir="ltr">{fmtT(minute + cur.minutesLeft * 60000, place.tz)}</span>{cur.next ? ` ثم ساعة ${PLANETS[cur.next.planet].name}` : ''}</div>
            <div>القمر: منزلة {MANSIONS[sky.moonMansion]}، {sky.moonWaxing ? 'زائد النور' : 'ناقص النور'}</div>
            <p className="text-[11px] text-muted">حين يحدد النص ساعة أو يوماً أو حال قمر يُتبع شرطه هو، لا الارتباط العام للكوكب بالغرض.</p></div>
          <div><div className="font-bold">الرمل</div><RamlBox w={w} cat={r.category} onCast={(c) => onPatch({ cast: c })} /></div>
          <p className="text-[11px] text-muted">بُحث في مكتبتك عن: {r.terms.slice(0, 10).join('، ')}.</p>
        </div>
      </details>
      <details className="rounded-xl border border-line/20 p-2" data-testid="wish-heritage">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">على قاعدة كتب الأحكام: المستولي على الحاجة (القبيصي) والنقد</summary>
        <div className="mt-2"><HeritageCard cat={r.category} at={minute} place={place} natal={natal} /></div>
      </details>
      <details className="rounded-xl border border-line/20 p-2" data-testid="wish-ghaya">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">النصوص التراثية المرتبطة بالمقصد: غاية الحكيم (النص والصورة والصفحة والحدود)</summary>
        <div className="mt-2"><GhayaReport text={w.text} place={place} at={minute} /></div>
      </details>
      <details open className="rounded-xl border border-gold/30 p-2" data-testid="wish-attraction">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">تمارين النية والجذب والخطوات العملية</summary>
        <div className="mt-2"><AttractionPlan cat={r.category ?? undefined} personName={w.personName} wishId={w.id || undefined} /></div>
      </details>
      <div className="rounded-xl border border-line/20 p-2 text-[12px]" data-testid="wish-limits">
        <div className="font-bold text-gold">المصادر وحدود التحقق</div>
        <ul className="list-disc pr-4">
          <li>الجفر: حساب عددي صحيح بالمدرسة المختارة؛ لا يدل على نتيجة ولا على رغبة أحد ما لم يرد نص بقاعدة في مكتبتك.</li>
          <li>الفلك: حساب فلكي لموقعك ووقتك (يُعاد عند كل طلب)؛ نسبة الكوكب إلى الغرض اصطلاح تراثي، وقواعده منقولة بصفحاتها في «الأصول».</li>
          <li>الرمل: محاكاة حاسوبية ودلالة رمزية، لا معرفة بالمستقبل ولا بمشاعر الآخرين.</li>
          <li>غاية الحكيم: نص تاريخي بصورة صفحته؛ دعاويه في التأثير غير مثبتة ولا تُحوَّل إلى عمل.</li>
          <li>تمارين النية: أساليب نفسية مدروسة بمراجعها؛ «قانون الجذب» نفسه معتقد غير مثبت.</li>
          <li>لا شيء هنا يضمن نتيجة أو يؤثر في إرادة شخص آخر.</li>
        </ul>
      </div>
      </div>)}
    </section>
  );
}

function NewWish({ onSaved, initial }: { onSaved: (id: string) => void; initial?: Wish }) {
  const { data, update } = useStore();
  const toast = useToast();
  const s = data.settings;
  const [f, setF] = useState<Wish>(initial ?? blankWish());
  // من خانة «طلباتي» في الرئيسية: يُملأ الطلب ويُعرض مباشرة
  useEffect(() => {
    const t = sessionStorage.getItem(WISH_TEXT_KEY);
    if (!t || initial) return;
    sessionStorage.removeItem(WISH_TEXT_KEY);
    setF((x) => ({ ...x, text: t }));
    setShown({ ...blankWish(), text: t });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [shown, setShown] = useState<Wish | null>(null);
  const [savePerson, setSavePerson] = useState(false);
  // على الهاتف تظهر النتيجة تحت النموذج: يُنتقل إليها مباشرة حتى لا يبدو أن شيئاً لم يُفتح
  useEffect(() => {
    if (shown) requestAnimationFrame(() => document.querySelector('[data-testid="wish-result"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [shown?.text, shown?.personName, shown?.period]); // eslint-disable-line react-hooks/exhaustive-deps
  const match = f.personName ? data.people.find((p) => p.name.trim() === f.personName!.trim()) : undefined;
  const set = (p: Partial<Wish>) => setF((x) => ({ ...x, ...p }));
  const pickName = (name: string) => {
    const p = data.people.find((x) => x.name.trim() === name.trim());
    // يُستدعى الشخص المحفوظ، ولا يُكتب فوق ما أدخلته إلا الفارغ
    setF((x) => ({ ...x, personName: name, personId: p?.id, mother: x.mother || p?.mother || '', birthDate: x.birthDate || p?.birthDate || '', relation: x.relation || p?.relation || '' }));
  };
  const run = () => {
    if (!f.text.trim()) { toast({ kind: 'error', title: 'اكتب ماذا تريد' }); return; }
    setShown({ ...f, text: f.text.trim(), workId: undefined });
  };
  const save = () => {
    if (!shown) return;
    const w: Wish = { ...shown, id: shown.id || uid(), createdAt: shown.createdAt || Date.now(), status: 'active' };
    if (savePerson && w.personName && !match) {
      const pid = uid();
      update('people', (l) => [...l, { id: pid, name: w.personName!.trim(), mother: w.mother ?? '', father: '', relation: w.relation ?? '', birthDate: w.birthDate ?? '', birthTime: '', notes: '', createdAt: Date.now() }]);
      w.personId = pid;
    }
    if (!w.workId) {
      const { work } = worksForWish(w, data, Date.now());
      if (work) Object.assign(w, { workId: work.id, workTitle: work.title, workSource: work.source });
    }
    update('wishes', (l) => (l.some((x) => x.id === w.id) ? l.map((x) => (x.id === w.id ? w : x)) : [...l, w]));
    toast({ kind: 'success', title: 'حُفظ الطلب', body: 'تجده في «طلباتي النشطة» وفي الرئيسية بتوقيته.' });
    setShown(null); setF(blankWish()); onSaved(w.id);
  };
  return (
    <div className="space-y-4">
      <Card title="طلب جديد" icon={<Plus className="h-5 w-5" />}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="wish-form">
          <Field label="ماذا تريد؟" className="sm:col-span-2"><textarea aria-label="ماذا تريد" className="input min-h-[80px]" placeholder="اكتب غرضك بأسلوبك، مثال: أبغى الرزق يزيد، الصلح مع أخي، النجاح في الامتحان" value={f.text} onChange={(e) => set({ text: e.target.value })} /></Field>
          <Field label="اسم الشخص (إذا كان الغرض متعلقاً بشخص)"><input aria-label="اسم الشخص" className="input" list="wish-people" value={f.personName ?? ''} onChange={(e) => pickName(e.target.value)} /><datalist id="wish-people">{data.people.map((p) => <option key={p.id} value={p.name} />)}</datalist></Field>
          <Field label="اسم الأم (اختياري)"><input aria-label="اسم أم الشخص" className="input" value={f.mother ?? ''} onChange={(e) => set({ mother: e.target.value })} /></Field>
          <Field label="تاريخ الميلاد (اختياري)"><input aria-label="تاريخ ميلاد الشخص" type="date" className="input" value={f.birthDate ?? ''} onChange={(e) => set({ birthDate: e.target.value })} /></Field>
          <Field label="طبيعة العلاقة (اختياري)"><input aria-label="طبيعة العلاقة" className="input" placeholder="زوج/زوجة، مدير، صديق…" value={f.relation ?? ''} onChange={(e) => set({ relation: e.target.value })} /></Field>
          <Field label="الفترة المطلوبة"><select aria-label="الفترة المطلوبة" className="input" value={f.period} onChange={(e) => set({ period: e.target.value as WishPeriod })}>{(Object.keys(PERIOD_LABEL) as WishPeriod[]).map((k) => <option key={k} value={k}>{PERIOD_LABEL[k]}</option>)}</select></Field>
          {f.period === 'custom' && <div className="grid grid-cols-2 gap-2"><Field label="من"><input aria-label="من تاريخ" type="date" className="input" value={f.from ?? ''} onChange={(e) => set({ from: e.target.value })} /></Field><Field label="إلى"><input aria-label="إلى تاريخ" type="date" className="input" value={f.to ?? ''} onChange={(e) => set({ to: e.target.value })} /></Field></div>}
          {f.personName && !match && <label className="flex min-h-[44px] items-center gap-2 text-[12px] sm:col-span-2"><input type="checkbox" checked={savePerson} onChange={(e) => setSavePerson(e.target.checked)} />احفظ الشخص في «الأشخاص» عند حفظ الطلب</label>}
          {match && <div className="text-[12px] text-emerald sm:col-span-2" data-testid="wish-person-recalled">استُدعيت بيانات «{match.name}» المحفوظة.</div>}
          <div className="text-[11px] text-muted sm:col-span-2" data-testid="wish-self">بياناتك من ملفك: {s.myTimes.profileName ? `الاسم ✓${s.myTimes.profileMother ? '، اسم الأم ✓' : '، اسم الأم غير محفوظ (تُستبعد الطرق التي تشترطه)'}${s.birthDate ? '، الميلاد ✓' : ''}` : 'لم تحفظ اسمك في «الملف الشخصي» — تُعرض الطرق التي لا تحتاجه'}. اسم الأم وكل البيانات الإضافية اختيارية.</div>
          <button className="btn-gold min-h-[48px] sm:col-span-2" onClick={run} data-testid="wish-run"><Search className="ml-1 inline h-4 w-4" />نفّذ التحليل</button>
        </div>
      </Card>
      {shown && <WishResult w={shown} onPatch={(p) => setShown((x) => (x ? { ...x, ...p } : x))} onSave={save} onAlert={() => { if (!shown.alert) void requestNotificationPermission().catch(() => 'unsupported'); setShown((x) => (x ? { ...x, alert: !x.alert } : x)); }} />}
      <SourcesMap />
    </div>
  );
}

/** أين يبحث المحرك — بلا ادعاء بمحتوى كتب لم تُدخل نصوصها */
function SourcesMap() {
  const { data } = useStore();
  return (
    <details className="card" data-testid="wish-sources">
      <summary className="flex min-h-[44px] cursor-pointer items-center font-bold text-gold"><BookMarked className="ml-2 h-5 w-5" />أين يبحث المحرك؟</summary>
      <div className="mt-2 space-y-2 text-[13px]">
        <p>١. <b>مكتبتك</b> ({data.excerpts.length} نصاً): يبحث فيها بالمصطلحات الحديثة ومرادفاتها التراثية (الجلب، القبول، المودة، الألفة، التيسير، الرزق، قضاء الحوائج، الهيبة، الصلح…)، ويستخرج شروط كل نص ويحسبها.</p>
        <p>٢. <b>ممارسات دينية موثقة</b> مدمجة بمصدرها ودرجتها (قرآن، صحيح، حسن، ضعيف معلَن).</p>
        <p>٣. <b>كتب الموروث</b> التي تُذكر في هذا الباب — لا يحمل التطبيق نصوصها، ولم تُراجَع صفحاتها، فلا يُعرض منها عمل حتى تُدخل نصه من نسختك مع الطبعة والصفحة:</p>
        <ul className="list-disc pr-5 text-[12px]">
          <li>شمس المعارف الكبرى (منسوب للبوني، ونسبته محل خلاف عند الباحثين)</li>
          <li>كتب أسرار الحروف والجفر والأوفاق</li>
          <li>غاية الحكيم (منسوب للمجريطي)</li>
          <li>المدخل الكبير لأبي معشر البلخي · المدخل إلى صناعة أحكام النجوم للقبيصي · التفهيم لأوائل صناعة التنجيم للبيروني (في الاختيارات والساعات)</li>
          <li>مخطوطات علم الرمل · الدراسات الأكاديمية المحققة</li>
        </ul>
        <p className="text-[11px] text-muted">يُفصل دائماً بين: صحة الحساب العددي، وصحة الحساب الفلكي، وصحة نسبة النص إلى كتابه، والتفسير التراثي، وثبوت الفعالية في الواقع (غير مثبتة). النصوص التي تدّعي إخضاع إرادة الغير تُذكر بمرجعها ولا تُعرض أعمالاً.</p>
      </div>
    </details>
  );
}

function WishCard({ w, open, onToggle, go }: { w: Wish; open: boolean; onToggle: () => void; go: (r: RouteId) => void }) {
  const { data, update } = useStore();
  const toast = useToast();
  const place = placeOf(data.settings);
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const { work } = useMemo(() => worksForWish(w, data, minute), [w, data.excerpts, data.people, data.settings, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const [outcome, setOutcome] = useState<NonNullable<Wish['outcome']>>('unclear');
  const [result, setResult] = useState('');
  const patch = (p: Partial<Wish>) => update('wishes', (l) => l.map((x) => (x.id === w.id ? { ...x, ...p } : x)));
  const t = work?.timing;
  const person = wishPerson(w, data.people);
  const toggleAlert = async () => {
    if (!w.alert) await requestNotificationPermission().catch(() => 'unsupported');
    patch({ alert: !w.alert });
    toast({ kind: 'success', title: w.alert ? 'أُوقف التنبيه' : 'فُعّل التنبيه', body: w.alert ? '' : `قبل التوقيت بـ${w.alertBefore} دقيقة؛ الإشعار الخاص لا يُظهر الغرض على شاشة القفل.` });
  };
  const finish = () => {
    patch({ status: 'done', outcome, result: result.trim(), doneAt: Date.now() });
    toast({ kind: 'success', title: 'سُجلت النتيجة', body: OUTCOME_LABEL[outcome] });
  };
  return (
    <li className="rounded-2xl border border-line/20 p-3" data-testid="wish-item">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-bold" data-testid="wish-item-text">{w.text}{person ? ` — ${person.name}` : ''}</div>
          <div className="text-[12px] text-muted">{STATUS_LABEL[w.status]} · {PERIOD_LABEL[w.period]} · العمل: <b className="text-ink" data-testid="wish-item-work">{work?.title ?? w.workTitle ?? '—'}</b></div>
          {w.status === 'active' && (t ? <div className="text-[12px]" data-testid="wish-item-timing">{t.label} <b dir="ltr">{fmtT(t.start, place.tz)}</b> {dayLabel(t.start, place.tz, tick)} · {t.start > tick ? 'بعد' : 'ينتهي بعد'} <b className="text-gold" dir="ltr">{fmtLeft(Math.max(0, Math.round(((t.start > tick ? t.start : t.end) - tick) / 1000)))}</b></div> : <div className="text-[12px] text-muted">التوقيت: عند الأمر نفسه</div>)}
          {w.outcome && <div className="text-[12px]" data-testid="wish-item-outcome">النتيجة: <b>{OUTCOME_LABEL[w.outcome]}</b>{w.result ? ` — ${w.result}` : ''}</div>}
        </div>
        <div className="flex flex-wrap gap-1">
          <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onToggle} data-testid="wish-item-open">{open ? 'إخفاء' : 'طريقة العمل'}</button>
          {w.status === 'active' && <button className={`icon-btn ${w.alert ? 'text-gold' : ''}`} onClick={toggleAlert} aria-label={w.alert ? 'إيقاف التنبيه' : 'تفعيل التنبيه'} data-testid="wish-item-alert">{w.alert ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}</button>}
          {w.status !== 'archived' ? <button className="icon-btn" onClick={() => patch({ status: 'archived' })} aria-label="أرشفة الطلب" data-testid="wish-item-archive"><Archive className="h-5 w-5" /></button>
            : <button className="icon-btn" onClick={() => patch({ status: 'active' })} aria-label="إعادة تنشيط الطلب"><RotateCcw className="h-5 w-5" /></button>}
          <button className="icon-btn text-danger" onClick={() => { if (confirmAction('حذف هذا الطلب نهائياً؟')) update('wishes', (l) => l.filter((x) => x.id !== w.id)); }} aria-label="حذف الطلب" data-testid="wish-item-delete"><Trash2 className="h-5 w-5" /></button>
        </div>
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          {w.status === 'active' && (
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-line/15 p-2 sm:grid-cols-2">
              <Field label="التنبيه قبل"><select aria-label="التنبيه قبل التوقيت" className="input" value={w.alertBefore} onChange={(e) => patch({ alertBefore: +e.target.value as Wish['alertBefore'] })}>{BEFORE.map((b) => <option key={b} value={b}>{b} دقيقة</option>)}</select></Field>
              <Field label="ملاحظات"><textarea aria-label="ملاحظات الطلب" className="input min-h-[44px]" value={w.notes} onChange={(e) => patch({ notes: e.target.value })} /></Field>
              <Field label="النتيجة الفعلية"><select aria-label="النتيجة الفعلية" className="input" value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)}>{(Object.keys(OUTCOME_LABEL) as (keyof typeof OUTCOME_LABEL)[]).map((k) => <option key={k} value={k}>{OUTCOME_LABEL[k]}</option>)}</select></Field>
              <Field label="ماذا حدث؟"><input aria-label="ماذا حدث" className="input" value={result} onChange={(e) => setResult(e.target.value)} /></Field>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={finish} data-testid="wish-item-finish"><Check className="ml-1 inline h-4 w-4" />سجّل النتيجة وأكمل الطلب</button>
                <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => { sessionStorage.setItem('mp-exp-prefill', JSON.stringify({ request: w.text, personId: w.personId })); go('experiments'); }}><ClipboardList className="ml-1 inline h-4 w-4" />تجربة مقفلة التوقع</button>
              </div>
            </div>
          )}
          <WishResult w={w} onPatch={patch} onAlert={toggleAlert} />
        </div>
      )}
    </li>
  );
}

function UpcomingTimings({ wishes }: { wishes: Wish[] }) {
  const { data } = useStore();
  const place = placeOf(data.settings);
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const rows = useMemo(() => wishes.flatMap((w) => {
    const { r, work } = worksForWish(w, data, minute);
    return r.works.filter((x) => x.timing).slice(0, 4).map((x) => ({ w, x, chosen: x.id === work?.id }));
  }).sort((a, b) => a.x.timing!.start - b.x.timing!.start), [wishes, data.excerpts, data.settings, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows.length) return <p className="text-[13px] text-muted">لا توقيتات قادمة — أضف طلباً.</p>;
  return (
    <ul className="space-y-2" data-testid="wish-timings">
      {rows.map(({ w, x, chosen }) => (
        <li key={`${w.id}-${x.id}`} className={`rounded-xl border p-2 text-[13px] ${chosen ? 'border-gold/40' : 'border-line/15'}`}>
          <b dir="ltr">{fmtT(x.timing!.start, place.tz)}–{fmtT(x.timing!.end, place.tz)}</b> {dayLabel(x.timing!.start, place.tz, tick)} · {x.timing!.label}
          <div>{x.title}{chosen ? ' (المختار)' : ''} — <span className="text-muted">{w.text}</span></div>
          <div className="text-[12px]">{x.timing!.start > tick ? 'بعد' : 'ينتهي بعد'} <b className="text-gold" dir="ltr">{fmtLeft(Math.max(0, Math.round(((x.timing!.start > tick ? x.timing!.start : x.timing!.end) - tick) / 1000)))}</b></div>
        </li>
      ))}
    </ul>
  );
}

function SuggestedWorks({ wishes }: { wishes: Wish[] }) {
  const { data } = useStore();
  const minute = Math.floor(useNow(60000) / 60000) * 60000;
  if (!wishes.length) return <p className="text-[13px] text-muted">لا طلبات نشطة.</p>;
  return (
    <div className="space-y-3" data-testid="wish-suggested">
      {wishes.map((w) => {
        const { r, work } = worksForWish(w, data, minute);
        return (
          <div key={w.id} className="rounded-xl border border-line/15 p-2 text-[13px]">
            <div className="font-bold">{r.purpose}</div>
            <ol className="list-decimal pr-5">{r.works.slice(0, 6).map((x) => <li key={x.id} className={x.id === work?.id ? 'text-gold' : ''}>{x.title} <span className="text-[11px] text-muted">— {x.kind === 'library' ? 'نص من مكتبتك' : 'ممارسة موثقة'} · {x.compare.source}</span></li>)}</ol>
            {r.noLibrary && <div className="text-[11px] text-muted">لا نص تراثي في مكتبتك لهذا الغرض.</div>}
          </div>
        );
      })}
    </div>
  );
}

function SavedDuas() {
  const { data, update } = useStore();
  const list = data.savedDuas ?? [];
  if (!list.length) return <p className="text-[13px] text-muted" data-testid="saved-duas-empty">لم تحفظ دعاءً بعد. اضغط «احفظ الدعاء» في بطاقة أي طلب.</p>;
  return (
    <ul className="space-y-2" data-testid="saved-duas">{list.map((d) => (
      <li key={d.id} className="rounded-2xl border border-line/20 p-3" data-testid="saved-dua">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[12px] font-bold text-gold">{d.title}</div>
          <button className="icon-btn text-danger" onClick={() => { if (confirmAction('حذف هذا الدعاء؟')) update('savedDuas', (l) => (l ?? []).filter((x) => x.id !== d.id)); }} aria-label="حذف الدعاء" data-testid="saved-dua-delete"><Trash2 className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 font-display text-[15px] leading-loose">{d.text}</p>
        {d.names.length > 0 && <div className="mt-1 text-[12px]">الورد: {d.names.join(' · ')}</div>}
        <div className="mt-1 text-[11px] text-muted">دعاء مصاغ من التطبيق · المصادر: {d.source || '—'} · {new Date(d.at).toLocaleDateString('ar')}</div>
      </li>
    ))}</ul>
  );
}

export default function Wishes({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const [tab, setTab] = useState<Tab>('new');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const id = sessionStorage.getItem('mp-wish-open');
    if (id) { sessionStorage.removeItem('mp-wish-open'); setTab('active'); setOpen(id); setTimeout(() => document.querySelector(`[data-wish="${id}"]`)?.scrollIntoView({ block: 'start' }), 300); }
    if (sessionStorage.getItem('mp-wish-new')) { sessionStorage.removeItem('mp-wish-new'); setTab('new'); }
    if (sessionStorage.getItem(WISH_TEXT_KEY)) setTab('new');
  }, []);
  const wishes = data.wishes ?? [];
  const active = wishes.filter((w) => w.status === 'active').sort((a, b) => b.createdAt - a.createdAt);
  const done = wishes.filter((w) => w.status !== 'active').sort((a, b) => (b.doneAt ?? b.createdAt) - (a.doneAt ?? a.createdAt));
  const withOutcome = wishes.filter((w) => w.outcome);
  const list = (ws: Wish[], empty: string) => ws.length ? <ul className="space-y-2">{ws.map((w) => <div key={w.id} data-wish={w.id}><WishCard w={w} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} go={go} /></div>)}</ul> : <p className="text-[13px] text-muted">{empty}</p>;
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="طلباتي" title="طلباتي" subtitle="اكتب طلبك بكلامك؛ يحسب التطبيق ويبحث في الخلفية ويعطيك ماذا تفعل الآن، والورد، والدعاء، والتوقيت. التفاصيل خلف «عرض التحليل الكامل»." />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { id: 'new', label: 'طلب جديد', icon: <Plus className="h-4 w-4" /> },
        { id: 'active', label: `النشطة (${active.length})`, icon: <ListChecks className="h-4 w-4" /> },
        { id: 'done', label: `المكتملة (${done.length})`, icon: <Check className="h-4 w-4" /> },
        { id: 'log', label: 'السجل', icon: <History className="h-4 w-4" /> },
        { id: 'duas', label: `الأدعية المحفوظة (${(data.savedDuas ?? []).length})`, icon: <Heart className="h-4 w-4" /> }
      ]} />
      {tab === 'new' && <NewWish onSaved={(id) => { setTab('active'); setOpen(id); }} />}
      {tab === 'active' && (<>
        <Card title="طلباتي النشطة" icon={<ListChecks className="h-5 w-5" />}>{list(active, 'لا طلبات نشطة. ابدأ من «طلب جديد».')}</Card>
        {active.length > 0 && <Card title="أقرب التوقيتات" icon={<CalendarClock className="h-5 w-5" />}><UpcomingTimings wishes={active} /></Card>}
        {active.length > 0 && <details className="card" data-testid="wish-works-more"><summary className="flex min-h-[44px] cursor-pointer items-center font-bold text-gold"><Wand2 className="ml-1 h-4 w-4" />الأعمال المقترحة لطلباتك</summary><div className="mt-2"><SuggestedWorks wishes={active} /></div></details>}
      </>)}
      {tab === 'duas' && <Card title="الأدعية والأوراد المحفوظة" icon={<Heart className="h-5 w-5" />}><SavedDuas /></Card>}
      {tab === 'done' && <Card title="الطلبات المكتملة والمؤرشفة" icon={<Check className="h-5 w-5" />}>{list(done, 'لا طلبات مكتملة بعد.')}</Card>}
      {tab === 'log' && (
        <Card title="سجل التجارب والنتائج" icon={<History className="h-5 w-5" />}>
          <div className="mb-2 flex flex-wrap gap-1.5 text-[12px]" data-testid="wish-log-stats">
            {(Object.keys(OUTCOME_LABEL) as (keyof typeof OUTCOME_LABEL)[]).map((k) => <span key={k} className="chip">{OUTCOME_LABEL[k]}: {withOutcome.filter((w) => w.outcome === k).length}</span>)}
            <span className="chip">العينة: {withOutcome.length}</span>
          </div>
          <p className="mb-2 text-[11px] text-muted">إحصاء وصفي لطلباتك فقط؛ عينة صغيرة لا تثبت فعالية عمل ولا تنفيها.</p>
          {list(withOutcome, 'لم تُسجَّل نتائج بعد.')}
          <button className="btn-ghost mt-2 min-h-[44px] px-3 text-xs" onClick={() => go('experiments')}>سجل التجارب المفصل (التوقع المقفل)</button>
        </Card>
      )}
    </div>
  );
}
