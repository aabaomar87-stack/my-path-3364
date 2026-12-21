// عرض التحليل بترتيب الجوال: فهم الطلب ← الخلاصة ← التوقيت المختار ← الجفر ← الفلك ← الرمل ← المقارنة ← النصوص ← حفظ التجربة.
// كل الحساب محلي؛ لا تنبؤ بإرادة أحد، ولا نسب، ولا نص تراثي مختلق.
import AttractionPlan from './AttractionPlan';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Bell, BookOpenText, CalendarClock, Check, ChevronDown, Dice5, FlaskConical, GitCompareArrows, Layers, Minus, Plus, Repeat2, ShieldAlert, ShieldCheck, Sparkles, Target, UserPlus, X } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card } from './ui';
import { tripleAnalysis, SIGNAL_LABEL, VERDICT_LABEL, type Verdict } from '../lib/triple';
import { CATEGORY, hoursAhead, upcomingSacred, upcomingWindows, type Window } from '../lib/requests';
import { currentHour, personalPlanets, PLANETS, sunSign, ZODIAC, type Planet } from '../lib/jafr';
import { statedCount } from '../lib/guidance';
import { calcOpts, placeOf } from '../lib/mytimes';
import { placeNow, hm, PLACES } from '../lib/solar';
import { planetaryDay } from '../lib/jafr';
import { ascendant, currentSky, MANSIONS, signOf } from '../lib/sky';
import { HeritageCard } from './HeritageCard';
import { deriveShield, figureOf, houses, keyOf, metaOf, randomMothers, CLASS_LABEL, HOUSE_TOPICS } from '../lib/geomancy';
import { smallJummal, SMALL_JUMMAL_DEFS } from '../lib/abjad';
import { KIND_META, SOURCE } from '../lib/sources';
import { addDays } from '../lib/dates';
import { uid } from '../lib/crypto';
import { requestNotificationPermission } from '../lib/notifications';
import { ENGINE_LABEL, QTYPE_LABEL, understand, type Understanding, type UnderstandOverride } from '../lib/understand';
import { FigureDots } from '../pages/RamlTab';
import DirectAnswer from './DirectAnswer';
import WorksCard from './WorksCard';
import { COERCIVE } from '../lib/works';
import { normalizeAr } from '../lib/requests';
import { interpret } from '../lib/interpret';
import { searchLibrary } from '../pages/LibraryTab';
import { NowAction } from '../pages/Basma';
import type { AnalysisRecord, Experiment } from '../lib/types';

export const VERDICT_COLOR: Record<Verdict, string> = { 'agree-sourced': 'border-emerald/60 text-emerald', agree: 'border-emerald/40 text-emerald', partial: 'border-gold/40 text-gold', conflict: 'border-danger/40 text-danger', inconclusive: 'border-gold/30 text-muted', insufficient: 'border-line/30 text-muted', 'no-text': 'border-line/30 text-muted' };
const Tag = ({ k }: { k: keyof typeof KIND_META }) => <span className={`text-[10px] ${KIND_META[k].color}`}>[{KIND_META[k].label}]</span>;
export const fmtT = (ms: number, tz: number) => new Date(ms + tz * 3600000).toISOString().slice(11, 16);
const isoOf = (ms: number, tz: number) => new Date(ms + tz * 3600000).toISOString().slice(0, 10);
export const dayLabel = (ms: number, tz: number, nowMs: number) => {
  const a = isoOf(ms, tz);
  const b = isoOf(nowMs, tz);
  return a === b ? 'اليوم' : a === addDays(b, 1) ? 'غداً' : a;
};
export const fmtLeft = (sec: number) => `${Math.floor(sec / 3600)}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

export function useNow(ms: number) {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setN(Date.now()), ms); return () => window.clearInterval(id); }, [ms]);
  return n;
}

export function PlanetChip({ p }: { p: Planet }) {
  return <span className="chip" style={{ color: PLANETS[p].color, borderColor: `${PLANETS[p].color}55` }}>{PLANETS[p].glyph} {PLANETS[p].name}</span>;
}

/** قسم قابل للطي برقم ترتيبه */
function Section({ n, title, icon, children, open = false, testid }: { n: number; title: ReactNode; icon?: ReactNode; children: ReactNode; open?: boolean; testid?: string }) {
  return (
    <details className="card group p-0" open={open} data-testid={testid}>
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[12px] text-gold">{n}</span>
        {icon}<span className="flex-1">{title}</span>
        <ChevronDown className="h-4 w-4 text-muted transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-line/10 px-4 pb-4 pt-3 text-[13px]">{children}</div>
    </details>
  );
}

/** تنبيه محلي لتوقيت (يُطلقه App.tsx عند حلوله) + موعد في التقويم */
export function useAddAlert() {
  const { update } = useStore();
  const toast = useToast();
  return async (at: number, title: string, body: string, tz: number, analysisId?: string) => {
    const perm = await requestNotificationPermission().catch(() => 'unsupported');
    update('alerts', (l) => [...l.filter((a) => a.at > Date.now() - 86400000), { id: uid(), at, title, body, analysisId, createdAt: Date.now() }]);
    update('events', (l) => [...l, { id: uid(), title, date: isoOf(at, tz), time: fmtT(at, tz), kind: 'appointment', note: body, createdAt: Date.now() }]);
    toast({ kind: 'success', title: 'أُضيف التنبيه', body: `${dayLabel(at, tz, Date.now())} ${fmtT(at, tz)} — ${perm === 'granted' ? 'سيصلك إشعار' : 'سيظهر تنبيه داخل التطبيق وهو مفتوح'}، وأُضيف موعد إلى التقويم.` });
  };
}

export function CurrentHourCard() {
  const { data } = useStore();
  const s = data.settings;
  const now = useNow(1000);
  const place = placeOf(s);
  const pn = placeNow(place, new Date(now));
  const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
  const secLeft = Math.max(0, Math.round(cur.minutesLeft * 60 - new Date(now).getUTCSeconds()));
  const P = PLANETS[cur.hour.planet];
  const N = cur.next ? PLANETS[cur.next.planet] : null;
  return (
    <div className="card flex flex-wrap items-center gap-4" data-testid="ask-current-hour">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border font-display text-4xl" style={{ color: P.color, borderColor: `${P.color}55`, background: `${P.color}18` }}>{P.glyph}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-muted">الساعة الكوكبية الآن في {place.name} · يوم {PLANETS[cur.pd.ruler].name}</div>
        <div className="text-lg font-bold">ساعة {P.name} <span className="text-sm text-muted">({cur.hour.isDay ? 'نهارية' : 'ليلية'} رقم {cur.hour.index})</span></div>
        <div className="text-xs text-muted">{P.traditional}</div>
      </div>
      <div className="text-left">
        <div className="text-[11px] text-muted">التالية{N ? `: ${N.name}` : ''} بعد</div>
        <div className="font-display text-2xl text-gold" dir="ltr" data-testid="countdown">{fmtLeft(secLeft)}</div>
      </div>
    </div>
  );
}

// ———————————— ١ · فهم الطلب ————————————
function UnderstandingCard({ u, place }: { u: Understanding; place: string }) {
  const row = (k: string, v: ReactNode) => <div className="flex gap-2"><dt className="w-24 shrink-0 text-muted">{k}</dt><dd className="min-w-0 flex-1">{v}</dd></div>;
  return (
    <Section n={1} title="فهم الطلب" icon={<Sparkles className="h-4 w-4 text-gold" />} open testid="analysis-understanding">
      <dl className="space-y-1.5">
        {row('نوع السؤال', <b data-testid="u-qtype">{QTYPE_LABEL[u.qtype]}</b>)}
        {row('الغرض', u.categories.length ? u.categories.map((c) => `${CATEGORY[c].icon} ${CATEGORY[c].title}`).join('، ') : '—')}
        {row('الشخص', u.person ? <span data-testid="u-person">{u.person.name} {u.person.saved ? <span className="chip border-emerald/40 text-emerald">محفوظ في الذاكرة</span> : <span className="chip">غير محفوظ</span>}</span> : 'أنت')}
        {row('الفترة', <span data-testid="u-period">{u.period.label}{u.urgent ? ' · عاجل' : ''}</span>)}
        {row('المكان', place)}
        {u.planet && row('الكوكب', <PlanetChip p={u.planet} />)}
        {row('المحركات', u.engines.length ? u.engines.map((e) => ENGINE_LABEL[e]).join(' + ') : 'لا حساب جديد')}
        {u.available.length > 0 && row('متوفر', <span className="text-emerald">{u.available.join('، ')}</span>)}
        {u.missing.length > 0 && row('ينقص', <span className="text-gold" data-testid="u-missing">{u.missing.join('، ')}</span>)}
        {u.sourceIds.length > 0 && row('المصادر', u.sourceIds.map((id) => SOURCE[id]?.title.split(':')[0]).filter(Boolean).join('، '))}
      </dl>
      <p className="mt-2 text-[11px] text-muted">الفهم بقواعد محلية شفافة (الفصحى واللهجة العمانية)، بلا نموذج لغوي ولا إرسال.</p>
    </Section>
  );
}

// ———————————— التحليل الكامل (الأبواب) ————————————
function FullAnalysis({ u, question, analysisId, at, onLog, onPlan, onRaml }: { u: Understanding; question: string; analysisId: string; at: number; onLog: (p: Partial<Experiment>) => void; onPlan: () => void; onRaml: (q: string) => void }) {
  const { data, update, setSettings } = useStore();
  const toast = useToast();
  const addAlert = useAddAlert();
  const s = data.settings;
  const place = placeOf(s);
  const tick = useNow(1000);
  const now = Math.floor(tick / 60000) * 60000;
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const cats = u.categories.slice(0, 3);
  const cat = cats[0];
  const c = CATEGORY[cat];
  const qn = question.trim();
  const cast = useMemo(() => [...data.casts].sort((a, b) => b.at - a.at).find((x) => x.question === qn) ?? null, [data.casts, qn]);
  const mothers = cast ? cast.mothers.map(figureOf) : null;
  const saved = u.person?.saved ?? null;
  const self = s.myTimes.profileName ? { name: s.myTimes.profileName, mother: s.myTimes.profileMother } : undefined;
  const other = saved ? { name: saved.name, mother: saved.mother, label: saved.name.split(/\s+/)[0] } : undefined;
  const horizon = u.period.key === 'week' ? 24 * 7 : 36;
  const excerpts = useMemo(() => {
    const terms = [c.title.split(' ')[0], ...c.planets.map((p) => PLANETS[p].name), ...c.names.slice(0, 2)];
    const seen = new Set<string>();
    return terms.flatMap((q) => searchLibrary(q, data.excerpts).excerpts).filter((e) => !COERCIVE.test(normalizeAr(e.text)) && (seen.has(e.id) ? false : (seen.add(e.id), true))).slice(0, 5);
  }, [c, data.excerpts]);

  const t = useMemo(() => tripleAnalysis(cat, { place, settings: s, now, personalTotal: pp.reading?.total ?? null, personalPlanets: pp.list, mothers, self, other, horizonH: horizon, purposeWord: u.purposeWord, sourced: excerpts.length > 0 }),
    [cat, place, s, now, pp.reading?.total, pp.list.join(), cast?.id, saved?.id, saved?.mother, horizon, u.purposeWord, excerpts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const from = Math.max(now, u.period.from);
  const windows = useMemo(() => upcomingWindows(cats, place, s, from, pp.list, horizon, u.period.key === 'week'), [cats.join(), place, s, from, pp.list.join(), horizon]); // eslint-disable-line react-hooks/exhaustive-deps
  const sacred = useMemo(() => upcomingSacred(place, s, from, 30), [place, s, from]);
  const inPeriod = (w: Window) => w.end > tick && w.start < u.period.to;
  const mine = windows.filter((w) => w.categories.includes(cat) && w.end > tick);
  const chosen = mine.find((w) => inPeriod(w) && w.personal) ?? mine.find(inPeriod) ?? mine[0] ?? null;
  const chosenOutside = !!chosen && !inPeriod(chosen);
  const intimacyWithPerson = cats.includes('intimacy') && !!u.person;
  const view = s.requests.view ?? 'simple';
  const setView = (v: 'simple' | 'advanced') => setSettings({ requests: { ...s.requests, view: v } });
  const ip = useMemo(() => interpret(t, {
    text: qn, categories: cats, qtype: u.qtype, personName: u.person?.name ?? null, personSaved: !!saved, periodLabel: u.period.label,
    chosen, chosenOutside, tick: now, sourced: excerpts.length > 0, aim: u.aim,
    excerptCite: excerpts[0] ? `${excerpts[0].book}${excerpts[0].page ? `، ص${excerpts[0].page}` : ''}` : undefined
  }), [t, qn, cats.join(), u.qtype, u.person?.name, saved?.id, u.period.label, chosen?.start, chosenOutside, now, excerpts.length, u.aim]); // eslint-disable-line react-hooks/exhaustive-deps

  // حفظ تلقائي لسجل التحليل (يُحدَّث عند ضرب الرمل، ولا يُغيّر تجربة مسجلة)
  useEffect(() => {
    const rec: AnalysisRecord = {
      id: analysisId, at, question: qn, qtype: u.qtype, categories: cats, personId: saved?.id, personName: u.person?.name, castId: cast?.id,
      verdict: t.verdict, summary: t.explanation,
      jafr: t.jafr.self && t.jafr.other && t.jafr.joint ? `${t.jafr.self.steps} = ${t.jafr.self.total}؛ ${t.jafr.other.steps} = ${t.jafr.other.total}؛ المجموع ${t.jafr.joint.total} ← ${t.jafr.joint.reduce.join(' ← ')}؛ الفرق ${t.jafr.joint.diff}` : t.jafr.personal ? `العدد الشخصي ${t.jafr.personal}` : 'بلا بيانات اسم',
      astro: `ساعة ${PLANETS[t.astro.hourPlanet].name} · ${t.astro.moonMansion} · ${t.astro.checks.map((x) => `${x.ok ? '✓' : '✗'} ${x.label}`).join(' | ')}`,
      raml: t.raml ? `${cast!.method}: ${cast!.mothers.join(' ')} · الحاكم ${metaOf(t.raml.judge).ar} · ${t.raml.houseReadings.map((r) => `ب${r.house} ${metaOf(r.figure).ar}`).join('، ')}` : 'لم يُضرب',
      chosenStart: chosen?.start, chosenEnd: chosen?.end, place: place.name, sourceIds: u.sourceIds
    };
    const old = data.analyses.find((x) => x.id === analysisId);
    if (old && old.verdict === rec.verdict && old.castId === rec.castId && old.personId === rec.personId) return;
    update('analyses', (l) => [...l.filter((x) => x.id !== analysisId), old ? { ...rec, at: old.at } : rec].slice(-300));
  }, [analysisId, t.verdict, cast?.id, saved?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const digital = () => update('casts', (l) => [...l, (() => { const m = randomMothers(); return { id: uid(), at: Date.now(), question: qn, method: 'random', mothers: m.map(keyOf), judge: keyOf(deriveShield(m).judge) }; })()]);
  const addGoals = () => { const g = Array.from(new Set([...s.requests.goals, ...cats])); setSettings({ requests: { ...s.requests, goals: g } }); toast({ kind: 'success', title: 'أُضيف إلى جدولك اليومي' }); onPlan(); };
  const secTo = chosen ? Math.max(0, Math.round(((chosen.start > tick ? chosen.start : chosen.end) - tick) / 1000)) : 0;

  const addActiveGoal = () => {
    update('activeGoals', (l) => [...l, { id: uid(), title: qn, category: cat, personId: saved?.id, priority: 2, alert: false, alertBefore: 10, done: false, createdAt: Date.now() }]);
    toast({ kind: 'success', title: 'أُضيف إلى الأهداف النشطة', body: 'يظهر في الرئيسية بأقرب توقيت وتنبيه.' });
  };
  const saveExperiment = () => {
    const sky = currentSky(new Date(tick), place);
    onLog({
      request: qn, categories: cats, personId: saved?.id, analysisId,
      chosenTime: chosen ? fmtT(chosen.start, place.tz) : '', place: place.name,
      calc: [chosen && `ساعة ${PLANETS[chosen.planet].name} ${dayLabel(chosen.start, place.tz, tick)}`, t.jafr.joint ? `المجموع المشترك ${t.jafr.joint.total} ← ${t.jafr.joint.reduce.join(' ← ')} · الفرق ${t.jafr.joint.diff}` : pp.reading && `الاسم + الأم = ${pp.reading.total}`].filter(Boolean).join(' · '),
      astro: `الطالع ${ZODIAC[sky.ascSign]} · القمر في ${MANSIONS[sky.moonMansion]} · ${t.astro.checks.map((x) => `${x.ok ? '✓' : '✗'} ${x.id}`).join(' ')}`,
      raml: cast?.mothers, ramlMethod: cast?.method, sources: u.sourceIds.map((id) => SOURCE[id]?.title.split(':')[0]).filter(Boolean).join('، '),
      prediction: `قراءة مسجلة قبل النتيجة: ${VERDICT_LABEL[t.verdict]} — الفلك ${SIGNAL_LABEL[t.astro.signal]}${t.raml ? `، الرمل ${SIGNAL_LABEL[t.raml.signal]}` : ''}. (استنتاج رمزي لا احتمال)`
    });
  };

  const otherPerson = saved;
  const birthBits = otherPerson ? [
    otherPerson.birthDate ? `برج الشمس عند الميلاد: ${ZODIAC[sunSign(otherPerson.birthDate)]}` : null,
    otherPerson.birthDate && otherPerson.birthTime && otherPerson.birthPlace ? (() => { const bp = PLACES.find((p) => p.id === otherPerson.birthPlace); if (!bp) return null; const d = new Date(Date.parse(`${otherPerson.birthDate}T${otherPerson.birthTime}:00Z`) - bp.tz * 3600000); return `الطالع عند الميلاد (${bp.name}): ${ZODIAC[signOf(ascendant(d, bp.lat, bp.lon))]}`; })() : null
  ].filter(Boolean) as string[] : [];
  const impossible: string[] = [];
  if (!s.myTimes.profileName) impossible.push('عددك الشخصي (اسمك غير مدخل)');
  if (s.myTimes.profileName && !s.myTimes.profileMother) impossible.push('اسمك مع اسم أمك (اسم الأم غير مدخل)');
  if (u.person && !saved) impossible.push(`حساب ${u.person.name} (غير محفوظ — احفظه أدناه)`);
  if (saved && !saved.mother) impossible.push(`اسم أم ${saved.name}: حُسب الاسم وحده`);
  if (saved && !saved.birthDate) impossible.push(`برج ${saved.name} (تاريخ الميلاد غير معروف)`);
  if (saved && saved.birthDate && !(saved.birthTime && saved.birthPlace)) impossible.push(`طالع ${saved.name} (يلزم وقت ومكان الميلاد؛ لا تُفترض الدقائق)`);
  const sky = currentSky(new Date(now), place);
  const jm = t.jafr;
  const wrap = (n: ReactNode) => view === 'simple'
    ? <details className="rounded-2xl border border-line/20 p-3" data-testid="analysis-details"><summary className="flex min-h-[44px] cursor-pointer items-center font-bold text-gold">الحسابات والمصادر بالتفصيل</summary><div className="mt-3 space-y-3">{n}</div></details>
    : <div className="space-y-3" data-testid="analysis-details">{n}</div>;

  return (
    <div className="space-y-3">
      <WorksCard text={qn} categories={cats} person={u.person} chosen={chosen} aimLabel={ip.aimLabel + (u.person ? ` من ${u.person.name}` : '')} onLog={onLog} onDetails={() => setView('advanced')} />
      <DirectAnswer r={ip} tz={place.tz} tick={tick} view={view} setView={setView}
        onAlert={() => chosen && void addAlert(chosen.start > tick ? chosen.start : tick + 60000, `${c.title}: ساعة ${PLANETS[chosen.planet].name}`, qn, place.tz, analysisId)} />
      {/* الحكم المجمّع والتنبيهات */}
      <Card title={<span data-testid="triple-title">الحكم المجمّع · {c.icon} {c.title}</span>} icon={<Layers className="h-5 w-5" />}>
        <div className={`rounded-xl border p-3 ${VERDICT_COLOR[t.verdict]}`} data-testid="triple-verdict">
          <div className="text-lg font-bold">{VERDICT_LABEL[t.verdict]}</div>
          <div className="text-[12px] text-ink">{t.explanation}</div>
        </div>
        {!cast && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={digital} data-testid="triple-digital"><Dice5 className="ml-1 inline h-3.5 w-3.5" />ضربة رمل رقمية جديدة (محاكاة)</button>
            <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => onRaml(qn)}>ضرب يدوي</button>
          </div>
        )}
        <div className="mt-2 space-y-1.5 text-[12px]" data-testid="analysis-notes">
          {u.urgent && <div className="rounded-xl border border-gold/30 bg-gold/5 p-2" data-testid="answer-urgent">طلب عاجل: قُدّم ما يمكن فعله الآن — الساعة الجارية، وأقرب ساعة للباب، والخطوات العملية. لا يعد التطبيق بمبلغ ولا بموعد تحقق.</div>}
          {u.qtype === 'event' && <div className="rounded-xl border border-line/20 p-2">سؤال عن وقوع حدث: التطبيق لا يتنبأ بوقوعه ولا بموعده؛ يعرض الدلالات الرمزية وتوقيتاً تختاره أنت للمبادرة، وتحكم أنت بالنتيجة في سجل التجارب.</div>}
          {intimacyWithPerson && <div className="rounded-xl border border-danger/30 bg-danger/5 p-2" data-testid="consent-note"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />في علاقة مشروعة وبرضا الطرفين فقط. لا يحكم التطبيق على رغبة أحد أو موافقته، والتوافق العددي ليس دليلاً على رغبة الطرف الآخر، ولا يُستدل بالرمل على ذلك، ولا يقدّم وسيلة للتأثير في إرادته.</div>}
          {u.person && !intimacyWithPerson && <div className="rounded-xl border border-line/20 p-2" data-testid="person-note">الحساب لا يكشف قرار {u.person.name} ولا نيته، ولا يؤثر فيه؛ المعروض توقيت لمبادرتك أنت واستعدادك.</div>}
          {cats.includes('eye') && <div className="rounded-xl border border-emerald/30 bg-emerald/5 p-2" data-testid="eye-note"><ShieldCheck className="ml-1 inline h-4 w-4 text-emerald" />لا يشخّص التطبيق إصابة بالعين أو الحسد، ولا يتهم أحداً. المشروع: الأذكار والرقية الشرعية بنصوصها، ومراجعة الطبيب إن وُجدت أعراض.</div>}
        </div>
      </Card>

      {wrap(<>
      <UnderstandingCard u={u} place={place.name} />
      <div className="space-y-3" data-testid="triple-jafr">
        {/* ٢ · الحسابات الشخصية */}
        <Section n={2} title={<>حساباتك الشخصية <Tag k="math" /></>} testid="analysis-self">
          <div className="text-[11px] text-muted">المدرسة: الجُمَّل {jm.school} · التاء المربوطة هاء (5) · الهمزة بحسب الإعدادات — تُغيَّر في تبويب «الجفر».</div>
          {jm.self ? (
            <>
              <div className="mt-1">{jm.self.steps} = <b>{jm.self.total}</b></div>
              <div className="text-[11px] text-muted" dir="rtl">الحروف: {jm.self.letters}</div>
            </>
          ) : jm.personal ? <div>عددك (الاسم + الأم) = <b>{jm.personal}</b></div> : <div className="text-muted">أدخل اسمك واسم أمك في «حسابي».</div>}
          {jm.personalReduce && <div>الاختزال بجمع الأرقام: {jm.personalReduce.join(' ← ')}</div>}
          {jm.personal && <div className="text-[11px] text-muted">الجُمَّل الصغير: {(Object.keys(SMALL_JUMMAL_DEFS) as (keyof typeof SMALL_JUMMAL_DEFS)[]).map((k) => `${SMALL_JUMMAL_DEFS[k].label} = ${smallJummal(jm.personal!, k)}`).join('؛ ')}</div>}
          {jm.purpose && <div className="mt-1" data-testid="jafr-purpose">كلمة الغرض «{jm.purpose.word}» = <b>{jm.purpose.value}</b> <span className="text-[11px] text-muted">({jm.purpose.letters})</span></div>}
          {pp.list.length > 0 && <div className="mt-1 flex flex-wrap items-center gap-1">كواكبك: {pp.list.map((p) => <PlanetChip key={p} p={p} />)}</div>}
        </Section>

        {/* ٣ · الشخص الآخر */}
        <Section n={3} title={<>حسابات الشخص الآخر <Tag k="math" /></>} testid="analysis-other" open={!!u.person && !saved}>
          {!u.person && <div className="text-muted">لا يوجد شخص في الطلب.</div>}
          {u.person && !saved && <QuickPerson name={u.person.name} />}
          {jm.other && (
            <>
              <div data-testid="jafr-other">{jm.other.label}: {jm.other.steps} = <b>{jm.other.total}</b>{u.relation ? <span className="text-muted"> · {u.relation}</span> : null}</div>
              <div className="text-[11px] text-muted">الحروف: {jm.other.letters}</div>
              <div className="text-[11px] text-muted">كوكبه بطريقة الاختزال إلى 7 (عند من يستعملها، اجتهاد): {PLANETS[jm.other.planet].name} <Tag k="symbolic" /></div>
            </>
          )}
          {birthBits.map((b) => <div key={b}>{b} <Tag k="astro" /></div>)}
          {jm.joint && (
            <div className="mt-1 rounded-xl border border-line/15 p-2" data-testid="jafr-joint">
              <div>المجموع المشترك = <b>{jm.joint.total}</b> · الاختزال: {jm.joint.reduce.join(' ← ')} · الفرق = <b>{jm.joint.diff}</b></div>
              <div className="text-[11px] text-muted">الجُمَّل الصغير (منفصل عن الاختزال): {(Object.keys(SMALL_JUMMAL_DEFS) as (keyof typeof SMALL_JUMMAL_DEFS)[]).map((k) => `${SMALL_JUMMAL_DEFS[k].label} = ${smallJummal(jm.joint!.total, k)}`).join('؛ ')}</div>
              <div className="mt-1 text-[11px] text-gold">لا يوجد في مكتبتك نص موثق يعطي معنى للعدد {jm.joint.reduce.at(-1)} أو للفرق {jm.joint.diff} في هذا الباب؛ فلا يُبنى عليهما حكم. <Tag k="unverified" /></div>
            </div>
          )}
          {impossible.length > 0 && <div className="mt-1 text-[12px]" data-testid="analysis-impossible"><span className="text-muted">حسابات متعذرة:</span> {impossible.join('؛ ')}</div>}
        </Section>

        {/* ٤ · قواعد الغرض */}
        <Section n={4} title="القواعد المرتبطة بالغرض" icon={<BookOpenText className="h-4 w-4 text-gold" />} testid="analysis-rules">
          {ip.jafr.length > 0 && (
            <div className="mb-2 space-y-2" data-testid="jafr-explain">
              <div className="font-bold">تفسير الأعداد: ماذا تمثل ولماذا حُسبت؟</div>
              {ip.jafr.map((x) => (
                <dl key={x.what} className="rounded-xl border border-line/15 p-2 text-[12px]">
                  <dt className="font-bold">{x.what}: <span className="text-gold">{x.value}</span></dt>
                  <dd><span className="text-muted">ماذا يمثل: </span>{x.why}</dd>
                  <dd><span className="text-muted">علاقته بالغرض: </span>{x.relation}</dd>
                  <dd><span className="text-muted">القاعدة: </span>{x.rule}</dd>
                  <dd><span className="text-muted">المعنى: </span>{x.meaning}</dd>
                </dl>
              ))}
            </div>
          )}
          <div>الكواكب المنسوبة: {c.planets.map((p) => <PlanetChip key={p} p={p} />)}</div>
          <p className="text-[12px] text-muted">{c.planetWhy} <Tag k="heritage" /> — لم تُراجَع الصفحة.</p>
          <div className="mt-1">بيوت الرمل للغرض: {c.houses.map((h) => `البيت ${h} (${HOUSE_TOPICS[h - 1]})`).join('، ')}</div>
          <div className="mt-1">أسماء الباب: {jm.names.map((n) => <span key={n.name} className="ml-1 inline-block">{n.name} <b className="text-gold">{n.value}</b></span>)}</div>
          {jm.matches.length > 0 && <div className="mt-1">موافقات تامة لعددك: {jm.matches.map((m) => m.names.join(' + ')).join('، ')}</div>}
          <div className="mt-1 text-[11px] text-muted">{jm.note} {VERDICT_LABEL['no-text']} لقاعدة جفرية خاصة بهذا الغرض ما لم تضف نصها في المكتبة.</div>
          <div className="mt-2" data-testid="analysis-excerpts">
            <div className="font-bold">نصوص من مكتبتك</div>
            {excerpts.length ? excerpts.map((e) => <blockquote key={e.id} className="mt-1 border-r-2 border-gold/40 pr-2 text-[12px]">{e.text}<div className="text-[11px] text-muted">— {e.book}{e.part && `، ج${e.part}`}{e.page && `، ص${e.page}`}{e.school ? ` · ${e.school}` : ''}{e.limits ? ` · حدود: ${e.limits}` : ''}</div></blockquote>)
              : <p className="text-[12px] text-muted">لا نص في مكتبتك لهذا الباب. أضف النص من نسختك في «المكتبة»؛ لا يختلق التطبيق نصاً ولا صفحة.</p>}
          </div>
        </Section>
      </div>

      {/* ٥ · الفلك */}
      <Section n={5} title={<>الدلالات الفلكية <Tag k="astro" /></>} testid="triple-astro">
        <div>كوكب الباب: <b style={{ color: PLANETS[t.astro.planet].color }}>{PLANETS[t.astro.planet].name}</b> — {t.astro.planetState.retro ? 'راجع' : 'مستقيم'}، {t.astro.planetState.sun}</div>
        <div>الساعة الآن: {PLANETS[t.astro.hourPlanet].name}{t.astro.hourIsPlanet && <b className="text-emerald"> (ساعة الباب جارية)</b>} · متبقٍ {Math.round(t.astro.minutesLeft)} د</div>
        {t.astro.next && <div>أقرب ساعة {PLANETS[t.astro.planet].name}: <span dir="ltr">{fmtT(t.astro.next.start, place.tz)}–{fmtT(t.astro.next.end, place.tz)}</span> ({dayLabel(t.astro.next.start, place.tz, tick)})</div>}
        <div>المنزلة: {t.astro.moonMansion} · إضاءة القمر {t.astro.moonIllum.toFixed(0)}٪</div>
        <div data-testid="astro-asc">الطالع الآن في {place.name}: {ZODIAC[sky.ascSign]} (البيوت بالبرج الكامل تبدأ منه)</div>
        <div className="mt-1 flex flex-wrap gap-1">{t.astro.positions.map((p) => <span key={p.id} className="chip text-[11px]">{PLANETS[p.id].name} {p.text}{p.retro ? ' ℞' : ''}</span>)}</div>
        <div className="mt-2 font-bold">شروط الاختيار <Tag k="heritage" /></div>
        <ul className="mt-1 space-y-1" data-testid="astro-checks">
          {t.astro.checks.map((x) => (
            <li key={x.id} className="flex items-start gap-1.5">{x.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" />}<span>{x.label} <span className="text-[11px] text-muted">({x.detail})</span></span></li>
          ))}
        </ul>
        {t.astro.relevantAspects.length > 0 && <div className="mt-1 text-[12px]">الاتصالات: {t.astro.relevantAspects.map((a) => `${PLANETS[a.a].name} ${a.ar} ${PLANETS[a.b].name} (${a.orb.toFixed(1)}°)`).join('، ')}</div>}
        <div className="mt-1 text-[12px]">الدلالة: <b>{SIGNAL_LABEL[t.astro.signal]}</b></div>
        <div className="mt-2 space-y-1 rounded-xl border border-line/15 p-2 text-[12px]" data-testid="astro-explain">
          <div><span className="text-muted">لماذا هذا الكوكب؟ </span>{ip.astro.whyPlanet}</div>
          <div><span className="text-muted">الساعة الحالية: </span>{ip.astro.hour}</div>
          <div><span className="text-emerald">الشروط المتوفرة ({ip.astro.met.length}): </span>{ip.astro.met.join('؛ ') || 'لا شيء'}</div>
          <div><span className="text-danger">غير المتوفرة ({ip.astro.unmet.length}): </span>{ip.astro.unmet.join('؛ ') || 'لا شيء'}</div>
          <div><span className="text-muted">أقرب توقيت بديل: </span>{ip.astro.alternative}</div>
          <div><span className="text-muted">النشاط العملي: </span>{ip.astro.activity}</div>
        </div>
        <div className="text-[11px] text-muted">محسوبة الآن لموقعك الحالي ({place.name}) لا لمكان الميلاد، والساعات بعد الغروب تتبع ليل اليوم. الشروط من كتب الاختيارات — لم تُراجَع الصفحة.</div>
        <details className="mt-2 rounded-xl border border-line/20 p-2" data-testid="astro-heritage">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">على قاعدة القبيصي: المستولي على الحاجة وسهامها، والنقد</summary>
          <div className="mt-2"><HeritageCard cat={cat} at={Math.floor(tick / 60000) * 60000} place={place} settings={s} /></div>
        </details>
      </Section>

      {/* ٦ · الرمل */}
      <Section n={6} title={<>نتيجة الرمل <Tag k="math" /></>} testid="triple-raml">
        {t.raml && cast ? (
          <>
            <div className="text-[11px] text-muted">ضربة {new Date(cast.at).toLocaleString('ar')} · {cast.method === 'random' ? 'توليد رقمي (محاكاة حاسوبية)' : cast.method === 'mothers' ? 'أمهات مباشرة' : 'ضرب يدوي'} · الأمهات الأصلية: <span dir="ltr">{cast.mothers.join(' ')}</span></div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {t.raml.houseReadings.map((r) => (
                <div key={r.house} className="rounded-xl border border-line/15 p-2 text-center">
                  <div className="text-[11px] text-muted">البيت {r.house} · {r.topic}</div>
                  <div className="my-1 flex justify-center"><FigureDots f={r.figure} size="sm" /></div>
                  <div className="text-[12px] font-bold">{metaOf(r.figure).ar}</div>
                  <div className="text-[10px] text-muted">{CLASS_LABEL[r.cls]}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 text-[12px]">الحاكم: <b>{metaOf(t.raml.judge).ar}</b> · الشاهدان: {metaOf(t.raml.rightWitness).ar} / {metaOf(t.raml.leftWitness).ar}</div>
            <div className="text-[12px]">الدلالة: <b>{SIGNAL_LABEL[t.raml.signal]}</b> <Tag k="heritage" /></div>
            {ip.raml && (
              <div className="mt-2 space-y-2 text-[12px]" data-testid="raml-explain">
                <div className="font-bold">تفسير الهيئة لغرض «{ip.aimLabel}» <Tag k="symbolic" /></div>
                {ip.raml.houses.map((h) => (
                  <div key={h.house} className="rounded-xl border border-line/15 p-2">
                    <div className="font-bold">البيت {h.house} · {h.figure}</div>
                    <div><span className="text-muted">المعنى العام للشكل: </span>{h.meaning}</div>
                    <div><span className="text-muted">في هذا البيت: </span>{h.inHouse}</div>
                    <div className="text-muted">{h.relation}</div>
                  </div>
                ))}
                <div>{ip.raml.witnesses}</div>
                <div>{ip.raml.judge}</div>
                <div className="font-bold">الخلاصة الرمزية: {ip.raml.summary}</div>
              </div>
            )}
          </>
        ) : <div className="text-muted">لم تُجرَ ضربة لهذا الطلب. لا يُعاد الضرب تلقائياً؛ كل ضربة تجربة جديدة تُحفظ أمهاتها.</div>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={digital}><Dice5 className="ml-1 inline h-3.5 w-3.5" />ضربة رقمية جديدة</button>
          <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => onRaml(qn)}>ضرب يدوي في لوحة الرمل</button>
        </div>
        <p className="mt-2 text-[11px] text-muted">ترتيب اللوحة (أمهات، بنات، متولدات) منفصل عن ترتيب البيوت. لا يُستعمل الرمل لتشخيص مرض أو إثبات عين أو معرفة نية أحد{u.person ? '، ولا يُستدل بالرمل على رغبة الطرف الآخر' : ''}. حكم الفقهاء في الخط معروض في «لوحة الرمل» (حديث مسلم «كان نبي من الأنبياء يخط»).</p>
      </Section>

      <div className="space-y-3" data-testid="analysis-compare">
        {/* ٧ · التوافق */}
        <Section n={7} title={<span className="text-emerald">نقاط التوافق الرمزي ({t.agreements.length})</span>} testid="analysis-agree">
          <ul className="list-disc space-y-0.5 pr-4 text-[12px]">{t.agreements.map((x) => <li key={x}>{x}</li>)}{!t.agreements.length && <li className="text-muted">لا شيء</li>}</ul>
        </Section>
        {/* ٨ · التعارض */}
        <Section n={8} title={<span className="text-danger">نقاط التعارض ({t.conflicts.length})</span>} testid="analysis-conflict">
          <ul className="list-disc space-y-0.5 pr-4 text-[12px]">{t.conflicts.map((x) => <li key={x}>{x}</li>)}{!t.conflicts.length && <li className="text-muted">لا شيء</li>}</ul>
          <p className="mt-2 text-[11px] text-muted">قاعدة الدمج: اتفاق الفلك والرمل «توافق رمزي» (و«مباشر مع مصدر» إن وُجد نص للباب في مكتبتك)، وامتزاج أحدهما «جزئي»، وامتزاجهما «غير حاسمة»، وتعاكسهما «متعارضة»، وبلا ضربة «بيانات غير كافية». الجفر حساب فقط. لا نسب ولا ضمان.</p>
        </Section>
      </div>

      {/* ٩ · أقرب توقيت رمزي */}
      <Card title={<><span className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gold/15 text-[12px] text-gold">9</span>أقرب توقيت رمزي</>} icon={<CalendarClock className="h-5 w-5" />}>
        {chosen ? (
          <div data-testid="analysis-timing">
            <div className="flex flex-wrap items-center gap-3">
              <PlanetChip p={chosen.planet} />
              <b dir="ltr" className="text-lg">{fmtT(chosen.start, place.tz)}–{fmtT(chosen.end, place.tz)}</b>
              <span className="text-muted">{dayLabel(chosen.start, place.tz, tick)}</span>
              {chosen.personal && <span className="chip border-gold/40 text-gold">ساعتك</span>}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-muted">{chosen.start > tick ? 'تبدأ بعد' : 'جارية الآن، تنتهي بعد'}</div>
                <div className="font-display text-2xl text-gold" dir="ltr" data-testid="analysis-countdown">{fmtLeft(secTo)}</div>
              </div>
              <button className="btn-gold min-h-[44px]" data-testid="analysis-alert" onClick={() => void addAlert(chosen.start > tick ? chosen.start : tick + 60000, `${c.title}: ساعة ${PLANETS[chosen.planet].name}`, qn, place.tz, analysisId)}><Bell className="ml-1 inline h-4 w-4" />أضف تنبيهاً</button>
            </div>
            {chosenOutside && <p className="mt-1 text-[12px] text-gold">لا ساعة لكواكب الباب داخل «{u.period.label}»؛ هذه أقرب ساعة بعدها.</p>}
            <p className="mt-1 text-[11px] text-muted">القاعدة: أقرب ساعة لكواكب الباب داخل الفترة، مع تقديم ساعة كوكبك. <Tag k="heritage" /> الساعة نفسها حساب فلكي <Tag k="astro" />. ليس بديلاً عن القرار العملي أو الطبي أو المالي أو القانوني.</p>
          </div>
        ) : <p className="text-muted">لا ساعة مطابقة في المدة القريبة.</p>}
      </Card>

      {/* ١٠ · الإجراء العملي */}
      <Section n={10} title="الإجراء العملي المقترح" testid="analysis-action" open>
        {cats.map((id) => {
          const cc = CATEGORY[id];
          const ws = windows.filter((w) => w.categories.includes(id)).slice(0, u.period.key === 'week' ? 8 : 4);
          return (
            <div key={id} className="mt-2 rounded-xl border border-line/15 p-3">
              <div className="font-bold" data-testid="answer-category">{cc.icon} {cc.title}</div>
              <ul className="mt-1 list-disc space-y-0.5 pr-5">{cc.practice.map((p) => <li key={p}>{p}</li>)}</ul>
              <details className="mt-1"><summary className="cursor-pointer text-[12px] text-gold">ساعات الباب القادمة</summary>
                <ul className="mt-1 space-y-1" data-testid="answer-windows">
                  {ws.map((w) => (
                    <li key={w.start} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 ${w.personal ? 'border-gold/40 bg-gold/5' : 'border-line/15'}`}>
                      <PlanetChip p={w.planet} />
                      <span dir="ltr">{fmtT(w.start, place.tz)}–{fmtT(w.end, place.tz)}</span>
                      <span className="text-[11px] text-muted">{dayLabel(w.start, place.tz, tick)}{w.start <= tick ? ' · الآن' : ''}</span>
                    </li>
                  ))}
                </ul>
                {id === cat && sacred.length > 0 && <div className="mt-1 text-[12px]"><span className="font-bold text-emerald">الثابت في السنة: </span>{sacred.slice(0, 3).map((x) => <span key={x.id} className="ml-2">{x.title} ({dayLabel(x.start, place.tz, tick)})</span>)}</div>}
              </details>
              {cc.caution && <div className="mt-2 rounded-xl border border-danger/30 bg-danger/5 p-2 text-[12px]"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />{cc.caution}</div>}
            </div>
          );
        })}
        <details className="mt-2 rounded-xl border border-gold/30 p-2" data-testid="analysis-attraction">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-bold text-gold">تمارين النية والجذب لهذا الغرض</summary>
          <div className="mt-2"><AttractionPlan cat={cat} personName={u.person?.name} compact /></div>
        </details>
      </Section>

      {/* ١١ · الدعاء */}
      <Section n={11} title="الدعاء المناسب" testid="analysis-dua" open>
        {cats.map((id) => CATEGORY[id].duas.map((d) => { const n = statedCount(d.text, d.source); return <p key={id + d.text} className="mb-1 font-display leading-loose">{d.text} <span className="text-[11px] text-gold">— {d.source}</span><span className="text-[11px] text-muted"> · {n ? `العدد الوارد: ${n}` : 'لم يرد عدد'}</span></p>; }))}
        <p className="text-[12px]"><span className="text-muted">أسماء حسنى مناسبة للمعنى:</span> {c.names.join('، ')} <span className="text-muted">— بلا عدد مستخرج من الجُمَّل.</span></p>
      </Section>

      {/* ١٢ · المصادر وحدود التحليل */}
      <Section n={12} title="المصادر وحدود التحليل" testid="analysis-texts">
        <div className="flex flex-wrap gap-1 text-[11px]">{Array.from(new Set(cats.flatMap((id) => CATEGORY[id].sourceIds))).map((sid) => SOURCE[sid] && <span key={sid} className={`chip ${KIND_META[SOURCE[sid].kind].color}`} title={SOURCE[sid].verified}>{SOURCE[sid].title.split(':')[0]} · {SOURCE[sid].page}</span>)}</div>
        <ul className="mt-2 list-disc space-y-0.5 pr-4 text-[12px] text-muted">
          <li>الأعداد والأوقات قابلة لإعادة الحساب؛ صحة الحساب ليست صحة التنبؤ.</li>
          <li>لا نسب نجاح، ولا ادعاء بمعرفة الغيب، ولا ضمان لتحقق الغرض.</li>
          <li>لا يُعرف بالحساب قرار شخص آخر ولا رغبته ولا نيته.</li>
          <li>ما لم يُراجَع من الصفحات موسوم «لم تُراجَع الصفحة»، ولا يُبنى تفسير بلا نص.</li>
          {ip.limits.slice(1).map((x) => <li key={x}>{x}</li>)}
        </ul>
      </Section>
      </>)}

      {/* حفظ التجربة */}
      <div className="flex flex-wrap gap-2" data-testid="analysis-save">
        <button className="btn-gold min-h-[44px]" onClick={saveExperiment}><FlaskConical className="ml-1 inline h-4 w-4" />سجّل تجربة</button>
        <button className="btn-ghost min-h-[44px]" onClick={addGoals}><Plus className="ml-1 inline h-4 w-4" />أضف إلى جدولي اليومي</button>
        <button className="btn-ghost min-h-[44px]" onClick={addActiveGoal}><Target className="ml-1 inline h-4 w-4" />أضفه هدفاً نشطاً</button>
      </div>
    </div>
  );
}

/** حفظ شخص ذُكر في الطلب ولم يُحفظ بعد (يبقى على الجهاز فقط) */
function QuickPerson({ name }: { name: string }) {
  const { update } = useStore();
  const toast = useToast();
  const [mother, setMother] = useState('');
  return (
    <form className="mt-1 flex flex-wrap items-center gap-2 rounded-xl border border-gold/30 p-2" onSubmit={(e) => { e.preventDefault(); update('people', (l) => [...l, { id: uid(), name, mother: mother.trim(), father: '', relation: '', birthDate: '', birthTime: '', notes: '', createdAt: Date.now() }]); toast({ kind: 'success', title: `حُفظ ${name} على جهازك` }); }}>
      <UserPlus className="h-4 w-4 text-gold" /><span className="text-[12px]">احفظ «{name}» ليُحسب:</span>
      <input aria-label={`اسم أم ${name}`} className="input w-36" placeholder="اسم الأم" value={mother} onChange={(e) => setMother(e.target.value)} />
      <button className="btn-ghost min-h-[40px] px-3 text-xs" type="submit">حفظ</button>
    </form>
  );
}

// ———————————— بطاقات الأوامر ————————————
function PlanetHourCard({ planet }: { planet: Planet }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const tick = useNow(1000);
  const addAlert = useAddAlert();
  const minute = Math.floor(tick / 60000);
  const list = useMemo(() => hoursAhead(place, s, minute * 60000, 24 * 8).filter((h) => h.planet === planet && h.end > minute * 60000).slice(0, 4), [place, s, minute, planet]);
  const first = list[0];
  const P = PLANETS[planet];
  return (
    <Card title={<span data-testid="planet-hour-title">أقرب ساعة {P.name}</span>} icon={<span style={{ color: P.color }}>{P.glyph}</span>}>
      {first ? (
        <div data-testid="planet-hour">
          <div className="text-lg font-bold" dir="ltr">{fmtT(first.start, place.tz)}–{fmtT(first.end, place.tz)}</div>
          <div className="text-muted">{dayLabel(first.start, place.tz, tick)} · ساعة {first.isDay ? 'نهارية' : 'ليلية'} رقم {first.index} · يوم {PLANETS[first.dayRuler].name}</div>
          <div className="mt-1 text-[11px] text-muted">{first.start > tick ? 'تبدأ بعد' : 'جارية الآن، تنتهي بعد'}</div>
          <div className="font-display text-2xl text-gold" dir="ltr" data-testid="planet-hour-countdown">{fmtLeft(Math.max(0, Math.round(((first.start > tick ? first.start : first.end) - tick) / 1000)))}</div>
          <ul className="mt-2 space-y-1 text-[13px]">{list.slice(1).map((h) => <li key={h.start} className="flex justify-between rounded-xl border border-line/15 px-3 py-1.5"><span dir="ltr">{fmtT(h.start, place.tz)}–{fmtT(h.end, place.tz)}</span><span className="text-muted">{dayLabel(h.start, place.tz, tick)}</span></li>)}</ul>
          <button className="btn-gold mt-2 min-h-[44px]" onClick={() => void addAlert(first.start > tick ? first.start : tick + 60000, `ساعة ${P.name}`, `ساعة ${P.name} في ${place.name}`, place.tz)}><Bell className="ml-1 inline h-4 w-4" />أضف تنبيهاً</button>
          <p className="mt-1 text-[11px] text-muted">حساب فلكي لموقعك ({place.name}) بالترتيب الكلداني؛ ساعات ما بعد الغروب لليل اليوم. <Tag k="astro" /></p>
        </div>
      ) : <p className="text-muted">لا ساعة له في الأيام القريبة.</p>}
    </Card>
  );
}

function RecastCard() {
  const { data } = useStore();
  const last = [...data.casts].sort((a, b) => b.at - a.at)[0];
  if (!last) return <div className="card text-sm" data-testid="recast">لا توجد ضربة رمل محفوظة لإعادة حسابها.</div>;
  const ms = last.mothers.map(figureOf);
  const sh = deriveShield(ms);
  const hs = houses(sh);
  const judge = keyOf(sh.judge);
  const same = last.judge ? last.judge === judge : null;
  return (
    <Card title="إعادة حساب ضربة الرمل السابقة" icon={<Repeat2 className="h-5 w-5" />}>
      <div data-testid="recast" className="text-[13px]">
        <div className="text-[11px] text-muted">«{last.question || 'بلا سؤال'}» · {new Date(last.at).toLocaleString('ar')} · {last.method === 'random' ? 'توليد رقمي (محاكاة)' : last.method}</div>
        <div className="mt-1">الأمهات الأصلية المحفوظة: <span dir="ltr">{last.mothers.join(' ')}</span> — لم يُضرب رمل جديد.</div>
        <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {hs.map((f, i) => <div key={i} className="rounded-lg border border-line/15 p-1 text-center"><div className="text-[10px] text-muted">{i + 1}</div><div className="flex justify-center"><FigureDots f={f} size="sm" /></div><div className="text-[10px]">{metaOf(f).ar}</div></div>)}
        </div>
        <div className="mt-2">الحاكم بإعادة الاشتقاق: <b data-testid="recast-judge">{metaOf(sh.judge).ar}</b> · الشاهدان {metaOf(sh.rightWitness).ar} / {metaOf(sh.leftWitness).ar}</div>
        <div className={`mt-1 font-bold ${same === false ? 'text-danger' : 'text-emerald'}`} data-testid="recast-match">
          {same === null ? 'لم يُحفظ الحاكم وقت الضربة (ضربة قديمة)؛ عُرضت إعادة الاشتقاق فقط.' : same ? 'مطابق للحاكم المحفوظ وقت الضربة ✓' : `يختلف عن الحاكم المحفوظ (${metaOf(figureOf(last.judge!)).ar}) — راجع البيانات`}
        </div>
        <p className="mt-1 text-[11px] text-muted">البيوت: {HOUSE_TOPICS.slice(0, 4).join('، ')}… بالترتيب المشهور، وترتيب اللوحة منفصل عنه.</p>
      </div>
    </Card>
  );
}

function VerifyCard() {
  const { data } = useStore();
  const rec = [...data.analyses].sort((a, b) => b.at - a.at)[0];
  if (!rec) return <div className="card text-sm" data-testid="verify">لا يوجد تحليل سابق للتحقق منه. اكتب طلباً أولاً.</div>;
  return (
    <Card title="التحقق من مصدر آخر نتيجة" icon={<ShieldCheck className="h-5 w-5" />}>
      <div data-testid="verify" className="space-y-1.5 text-[13px]">
        <div>الطلب: «{rec.question}» · {new Date(rec.at).toLocaleString('ar')} · {rec.place}</div>
        <div>النتيجة: <b>{VERDICT_LABEL[rec.verdict as Verdict] ?? rec.verdict}</b> — استنتاج رمزي من التطبيق <Tag k="symbolic" /></div>
        <div>الجفر: {rec.jafr} <Tag k="math" /> — المصدر: جدول أبجد المشرقي، حساب قابل للإعادة؛ لا نص يجعله دليلاً.</div>
        <div>الفلك: {rec.astro} <Tag k="astro" /> — المصدر: astronomy-engine (حساب محلي)، والشروط من كتب الاختيارات — لم تُراجَع الصفحة.</div>
        <div>الرمل: {rec.raml} <Tag k="math" /> — الاشتقاق بقاعدة الجمع (فردي/زوجي)، والتصنيف موروث.</div>
        <div>مصادر الباب: {rec.sourceIds.length ? rec.sourceIds.map((id) => SOURCE[id] && <span key={id} className={`chip ml-1 ${KIND_META[SOURCE[id].kind].color}`}>{SOURCE[id].title.split(':')[0]} · {SOURCE[id].verified}</span>) : 'لا شيء'}</div>
        <div className="text-[11px] text-muted">قاعدة الدمج معروضة في التحليل نفسه؛ ولا توجد نسبة نجاح. ما لم يُراجَع يُوسم «لم تُراجَع الصفحة».</div>
      </div>
    </Card>
  );
}

function CompareDaysCard() {
  const { data, today } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const rows = useMemo(() => [addDays(today, -1), today].map((iso) => {
    const pd = planetaryDay(iso, place, calcOpts(s));
    const noon = Date.parse(`${iso}T12:00:00Z`) - place.tz * 3600000;
    const sky = currentSky(new Date(noon), place);
    const moon = sky.planets.find((p) => p.id === 'moon')!;
    const digits = iso.replace(/-/g, '').split('').reduce((a, b) => a + +b, 0);
    const an = data.analyses.filter((a) => isoOf(a.at, place.tz) === iso);
    return { iso, ruler: pd.ruler, sunrise: hm(pd.sunrise), sunset: hm(pd.sunset), moon: `${ZODIAC[moon.sign]} · ${MANSIONS[sky.moonMansion]} · ${sky.moonIllum.toFixed(0)}٪`, digits, analyses: an };
  }), [today, place, s, data.analyses]);
  const [y, t] = rows;
  return (
    <Card title="الفرق بين حسابك اليوم وأمس" icon={<GitCompareArrows className="h-5 w-5" />}>
      <div className="overflow-x-auto" data-testid="compare-days">
        <table className="w-full text-[13px]">
          <thead><tr className="text-muted"><th className="text-right">البند</th><th className="text-right">أمس {y.iso.slice(5)}</th><th className="text-right">اليوم {t.iso.slice(5)}</th></tr></thead>
          <tbody>
            <tr><td>حاكم اليوم</td><td>{PLANETS[y.ruler].name}</td><td>{PLANETS[t.ruler].name}</td></tr>
            <tr><td>الشروق / الغروب</td><td dir="ltr" className="text-right">{y.sunrise} / {y.sunset}</td><td dir="ltr" className="text-right">{t.sunrise} / {t.sunset}</td></tr>
            <tr><td>القمر ظهراً</td><td>{y.moon}</td><td>{t.moon}</td></tr>
            <tr><td>مجموع أرقام التاريخ</td><td>{y.digits}</td><td>{t.digits}</td></tr>
            <tr><td>تحليلاتك</td><td>{y.analyses.length ? y.analyses.map((a) => VERDICT_LABEL[a.verdict as Verdict]).join('، ') : '—'}</td><td>{t.analyses.length ? t.analyses.map((a) => VERDICT_LABEL[a.verdict as Verdict]).join('، ') : '—'}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[12px]">عددك الشخصي {pp.reading ? <b>{pp.reading.total}</b> : '—'} ثابت لا يتغير بين يومين؛ الذي يتغير هو حاكم اليوم والهيئة الفلكية والساعات. <Tag k="math" /></p>
    </Card>
  );
}

// ———————————— المدخل ————————————
export default function AnalysisView({ id, question, at, override, onLog, onPlan, onRaml, onCompat }: { id: string; question: string; at: number; override?: UnderstandOverride; onLog: (p: Partial<Experiment>) => void; onPlan: () => void; onRaml: (q: string) => void; onCompat: (n: string[]) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const u = useMemo(() => understand(question, { people: data.people, now: at, place, settings: s, override }), [question, data.people, at, place, s, override?.personId, override?.categories?.join(), override?.periodKey, override?.aim]); // eslint-disable-line react-hooks/exhaustive-deps
  const body = (() => {
    switch (u.qtype) {
      case 'suitability': return <>{u.intent.kinds.includes('currentHour') && <CurrentHourCard />}<NowAction /></>;
      case 'planetHour': return u.planet ? <PlanetHourCard planet={u.planet} /> : null;
      case 'recast': return <RecastCard />;
      case 'verify': return <VerifyCard />;
      case 'compareDays': return <CompareDaysCard />;
      case 'compat': return (
        <div className="card flex flex-wrap items-center justify-between gap-2 text-sm" data-testid="answer-compat">
          <span>دراسة التوافق الرمزي تتم في «الجفر»: أدخل الاسمين واختر قواعد الحساب، وسترى الخطوات حرفاً بحرف. {u.intent.names.length > 0 && <>الاسم المذكور: <b>{u.intent.names.join('، ')}</b>.</>}</span>
          <button className="btn-gold min-h-[44px]" onClick={() => onCompat(u.intent.names)}>افتح الحاسبة</button>
        </div>
      );
      default: return null;
    }
  })();
  const influence = u.qtype === 'influence';
  const full = !body && u.categories.length > 0;
  return (
    <div className="space-y-3">
      {!full && <UnderstandingCard u={u} place={place.name} />}
      {influence && (
        <div className="card border-gold/40 text-[13px]" data-testid="influence-note">
          <Minus className="ml-1 inline h-4 w-4 text-gold" />لا يستطيع التطبيق ولا أي حساب أن يجعل شخصاً يتصل أو يحب أو يرجع، ولا أن يعرف نيته. الممكن: أن تبادر أنت بالتواصل في وقت تختاره لنفسك، بأدب، وتحترم ردّه. التحليل أدناه عن مبادرتك أنت.
        </div>
      )}
      {body}
      {full && <FullAnalysis u={u} question={question} analysisId={id} at={at} onLog={onLog} onPlan={onPlan} onRaml={onRaml} />}
      {!body && !u.categories.length && (u.intent.kinds.includes('currentHour') ? <CurrentHourCard /> : <>
        <WorksCard text={question} categories={[]} person={u.person} onLog={onLog} />
        <div className="card text-[12px] text-muted" data-testid="answer-unknown">لم يُطابق الطلب باباً من أبواب التحليل الفلكي والرملي الخمسة عشر؛ لذلك عُرضت الأعمال الموثقة العامة ونصوص مكتبتك المطابقة لكلماتك. للتحليل الكامل اكتب الغرض بكلمة من الأبواب (مثل: الرزق، القبول، الحفظ، المصالحة).</div>
      </>)}
    </div>
  );
}
