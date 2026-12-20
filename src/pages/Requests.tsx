import { useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, CalendarCheck, Calculator, Clock3, FlaskConical, Grid3x3, Hourglass, Lock, LocateFixed, MapPin, Orbit, Plus, Send, ShieldAlert, Sparkles, Trash2, UserRound } from 'lucide-react';
import { Bar as RBar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Empty, Field, PageHeader, ScoreSlider, Tabs, Toggle, confirmAction } from '../components/ui';
import { tooltipStyle } from './Life6';
import { PLACES, placeNow } from '../lib/solar';
import { currentHour, personalPlanets, PLANETS, ZODIAC, type Planet } from '../lib/jafr';
import { calcOpts, placeOf } from '../lib/mytimes';
import { CATEGORIES, CATEGORY, classify, dailyPlan, upcomingSacred, upcomingWindows, type CategoryId, type Intent } from '../lib/requests';
import {
  analyzeText, bast, DEFAULT_ABJAD, elementRelation, muwafaqat, nameCombos, OPTION_LABELS, RELATION_LABEL, SMALL_JUMMAL_DEFS, type AbjadOptions, type LetterElement
} from '../lib/abjad';
import TripleCard from '../components/TripleCard';
import RamlTab from './RamlTab';
import LibraryTab from './LibraryTab';
import { HoursTab, SkyNowTab } from './SkyNowTab';
import { currentSky, MANSIONS } from '../lib/sky';
import { isLocked, revisePrediction } from '../lib/experiments';
import { KIND_META, SOURCE, SOURCES, type InfoKind } from '../lib/sources';
import { addDays, startOfWeek } from '../lib/dates';
import { uid } from '../lib/crypto';
import type { Experiment } from '../lib/types';

type Tab = 'ask' | 'names' | 'sky' | 'hours' | 'raml' | 'plan' | 'log' | 'sources';
const EL_NAME: Record<LetterElement, string> = { fire: 'ناري', air: 'هوائي', water: 'مائي', earth: 'ترابي' };
const OUTCOME = { pending: 'قيد الملاحظة', yes: 'تحقق', partial: 'تحقق جزئياً', no: 'لم يتحقق', unknown: 'لا يمكن التحقق' } as const;

const fmtT = (ms: number, tz: number) => {
  const d = new Date(ms + tz * 3600000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const dayLabel = (ms: number, tz: number, nowMs: number) => {
  const a = new Date(ms + tz * 3600000).toISOString().slice(0, 10);
  const b = new Date(nowMs + tz * 3600000).toISOString().slice(0, 10);
  return a === b ? 'اليوم' : a === addDays(b, 1) ? 'غداً' : a;
};

function useNow(ms: number) {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setN(Date.now()), ms); return () => window.clearInterval(id); }, [ms]);
  return n;
}

function PlanetChip({ p }: { p: Planet }) {
  return <span className="chip" style={{ color: PLANETS[p].color, borderColor: `${PLANETS[p].color}55` }}>{PLANETS[p].glyph} {PLANETS[p].name}</span>;
}

function usePersonal() {
  const { data } = useStore();
  const s = data.settings;
  return personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
}

export default function Requests() {
  const { data, setSettings } = useStore();
  const toast = useToast();
  const s = data.settings;
  const mt = s.myTimes;
  const [tab, setTab] = useState<Tab>('ask');
  const [prefill, setPrefill] = useState<Partial<Experiment> | null>(null);
  const [compatNames, setCompatNames] = useState<string[]>([]);
  const [ramlQ, setRamlQ] = useState('');
  const place = placeOf(s);

  const locate = () => {
    if (!navigator.geolocation) { toast({ kind: 'error', title: 'المتصفح لا يدعم تحديد الموقع' }); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tz = -new Date().getTimezoneOffset() / 60;
        setSettings({ myTimes: { ...mt, placeId: 'custom', custom: { name: 'موقعي الحالي', lat: +pos.coords.latitude.toFixed(4), lon: +pos.coords.longitude.toFixed(4), tz } } });
        toast({ kind: 'success', title: 'تم تحديث الموقع (يُحفظ على جهازك فقط)' });
      },
      () => toast({ kind: 'error', title: 'تعذّر تحديد الموقع — اختر المدينة من القائمة' }),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="طلباتي" title="الجفر الشخصي" subtitle="اكتب هدفك، فيجمع لك البرنامج: الكواكب المنسوبة إليه في الموروث، وأقرب ساعاتها في موقعك، والأوقات الثابتة في السنة، والدعاء، وإرشادات عملية مثبتة، والمصادر — مع التمييز الدائم بين التراث والعلم."
        actions={
          <div className="flex flex-wrap gap-2">
            <label className="glass flex items-center gap-1.5 rounded-xl px-2 py-1"><MapPin className="h-4 w-4 text-gold" />
              <select aria-label="الموقع الحالي" className="bg-transparent py-1 text-sm outline-none" value={mt.placeId} onChange={(e) => setSettings({ myTimes: { ...mt, placeId: e.target.value } })}>
                {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                <option value="custom">{mt.custom.name}</option>
              </select>
            </label>
            <button className="btn-ghost px-3 py-1.5" onClick={locate}><LocateFixed className="ml-1 inline h-4 w-4" />موقعي الآن</button>
          </div>
        } />

      <ProfileBar />

      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'ask', label: 'التحليل الشامل', icon: <Sparkles className="h-4 w-4" /> },
        { id: 'names', label: 'الجفر', icon: <Calculator className="h-4 w-4" /> },
        { id: 'sky', label: 'الهيئة الفلكية', icon: <Orbit className="h-4 w-4" /> },
        { id: 'hours', label: 'الساعات', icon: <Hourglass className="h-4 w-4" /> },
        { id: 'raml', label: 'لوحة الرمل', icon: <Grid3x3 className="h-4 w-4" /> },
        { id: 'plan', label: 'جدولي اليومي', icon: <CalendarCheck className="h-4 w-4" /> },
        { id: 'log', label: 'سجل التجارب', icon: <FlaskConical className="h-4 w-4" /> },
        { id: 'sources', label: 'المكتبة', icon: <BookMarked className="h-4 w-4" /> }
      ]} />

      {tab === 'ask' && <Assistant onLog={(p) => { setPrefill(p); setTab('log'); }} onCompat={(n) => { setCompatNames(n); setTab('names'); }} onPlan={() => setTab('plan')} onRaml={(q) => { setRamlQ(q); setTab('raml'); }} />}
      {tab === 'sky' && <SkyNowTab />}
      {tab === 'hours' && <HoursTab />}
      {tab === 'raml' && <RamlTab question={ramlQ} />}
      {tab === 'plan' && <PlanTab />}
      {tab === 'names' && <NamesTab initialOthers={compatNames} />}
      {tab === 'log' && <LogTab prefill={prefill} onUsed={() => setPrefill(null)} />}
      {tab === 'sources' && <><LibraryTab /><SourcesTab /></>}

      <p className="text-center text-[11px] leading-relaxed text-muted">
        الحسابات هنا ({place.name}) رياضية وفلكية قابلة للتحقق؛ أما ربطها بالأهداف فموروث رمزي لا يضمن نتيجة، ولا يكشف أفكار أحد، ولا يغني عن الطبيب أو الأخذ بالأسباب. لا توجد ساعة سيئة لعمل الخير.
      </p>
    </div>
  );
}

function ProfileBar() {
  const { data } = useStore();
  const s = data.settings;
  const pp = usePersonal();
  const missing = [!s.myTimes.profileName && 'الاسم', !s.myTimes.profileMother && 'اسم الأم', !s.birthDate && 'تاريخ الميلاد', !s.myTimes.birthTime && 'ساعة الميلاد'].filter(Boolean) as string[];
  return (
    <div className="card flex flex-wrap items-center gap-3 text-sm" data-testid="profile-bar">
      <UserRound className="h-5 w-5 text-gold" />
      <span className="font-bold">{s.myTimes.profileName || 'ملفك الشخصي'}</span>
      {pp.reading && <span className="chip">الاسم + الأم = {pp.reading.total}</span>}
      {pp.list.map((p) => <PlanetChip key={p} p={p} />)}
      {missing.length > 0 && <span className="text-[12px] text-muted">ينقص: {missing.join('، ')} — من «أوقاتي» (حاسبة الأسماء و«سمائي»). البيانات المؤكدة وحدها تُستعمل، ولا تُفترض دقائق الميلاد.</span>}
    </div>
  );
}

const EXAMPLES = ['أريد مالاً الآن', 'متى الوقت المناسب هذا الأسبوع للتجارة', 'أريد زيادة قوة حضوري اليوم', 'أريد القبول عند المسؤولين', 'أريد سرعة البديهة قبل الاجتماع', 'أريد أن أرتجل الشعر', 'أريد التخلص من الضيق وكثرة التفكير', 'أريد تفادي المشكلات اليوم', 'أريد تحسين صحتي الجنسية', 'ما الساعة الكوكبية الحالية؟', 'أريد دراسة التوافق مع شخص معين'];

interface Msg { id: string; text: string; intent: Intent }

function Assistant({ onLog, onCompat, onPlan, onRaml }: { onLog: (p: Partial<Experiment>) => void; onCompat: (names: string[]) => void; onPlan: () => void; onRaml: (q: string) => void }) {
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    const pending = sessionStorage.getItem('mp-ask-pending');
    let m: Msg[] = [];
    try { m = JSON.parse(sessionStorage.getItem('mp-ask') ?? '[]'); } catch { /* */ }
    if (pending) { sessionStorage.removeItem('mp-ask-pending'); m = [...m, { id: uid(), text: pending, intent: classify(pending) }]; }
    return m;
  });
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { sessionStorage.setItem('mp-ask', JSON.stringify(msgs.slice(-10))); endRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [msgs]);
  const ask = (q: string) => {
    if (!q.trim()) return;
    setMsgs((m) => [...m, { id: uid(), text: q.trim(), intent: classify(q) }]);
    setText('');
  };
  return (
    <div className="space-y-3">
      <Card title="ما الذي ترغب في دراسته اليوم؟" icon={<Sparkles className="h-5 w-5" />}>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <input aria-label="اكتب طلبك" className="input flex-1" placeholder="مثال: أريد زيادة قوة حضوري وسرعة بديهتي أمام المسؤولين" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn-gold" type="submit" aria-label="إرسال"><Send className="h-4 w-4" /></button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {EXAMPLES.map((e) => <button key={e} className="chip hover:border-gold/50" onClick={() => ask(e)}>{e}</button>)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((c) => <button key={c.id} className="rounded-xl border border-line/15 px-3 py-2 text-right text-[13px] hover:border-gold/40" onClick={() => ask(c.title)}><span className="ml-1">{c.icon}</span>{c.title}</button>)}
        </div>
        <p className="mt-2 text-[11px] text-muted">المساعد يعمل داخل هاتفك بلا إنترنت: يفهم الطلب بالكلمات المفتاحية ويستدعي أدوات الحساب، ولا يرسل ما تكتبه لأي جهة.</p>
      </Card>
      {msgs.map((m) => (
        <div key={m.id} className="space-y-2" data-testid="answer">
          <div className="mr-auto w-fit max-w-[90%] rounded-2xl rounded-tl-sm bg-gold/15 px-4 py-2 text-sm">{m.text}</div>
          <Answer intent={m.intent} question={m.text} onLog={onLog} onCompat={onCompat} onPlan={onPlan} onRaml={onRaml} />
        </div>
      ))}
      {msgs.length > 0 && <button className="btn-ghost text-xs" onClick={() => setMsgs([])}>مسح المحادثة</button>}
      <div ref={endRef} />
    </div>
  );
}

function CurrentHourCard() {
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
      <div className="flex-1">
        <div className="text-[11px] text-muted">الساعة الكوكبية الآن في {place.name} · يوم {PLANETS[cur.pd.ruler].name}</div>
        <div className="text-lg font-bold">ساعة {P.name} <span className="text-sm text-muted">({cur.hour.isDay ? 'نهارية' : 'ليلية'} رقم {cur.hour.index})</span></div>
        <div className="text-xs text-muted">{P.traditional}</div>
      </div>
      <div className="text-left">
        <div className="text-[11px] text-muted">التالية{N ? `: ${N.name}` : ''} بعد</div>
        <div className="font-display text-2xl text-gold" dir="ltr" data-testid="countdown">{Math.floor(secLeft / 3600)}:{String(Math.floor((secLeft % 3600) / 60)).padStart(2, '0')}:{String(secLeft % 60).padStart(2, '0')}</div>
      </div>
    </div>
  );
}

function Answer({ intent, question, onLog, onCompat, onPlan, onRaml }: { intent: Intent; question: string; onLog: (p: Partial<Experiment>) => void; onCompat: (n: string[]) => void; onPlan: () => void; onRaml: (q: string) => void }) {
  const { data, setSettings } = useStore();
  const toast = useToast();
  const s = data.settings;
  const place = placeOf(s);
  const pp = usePersonal();
  const now = useNow(30000);
  const base = intent.when === 'tomorrow' ? (() => { const pn = placeNow(place, new Date(now)); return Date.parse(`${addDays(pn.iso, 1)}T00:00:00Z`) - place.tz * 3600000; })() : now;
  const cats = intent.categories.slice(0, 3);
  const horizon = intent.when === 'week' ? 24 * 7 : 30;
  const perCat = intent.when === 'week' ? 8 : 4;
  const windows = useMemo(() => upcomingWindows(cats, place, s, Math.max(now, base), pp.list, horizon, intent.when === 'week'), [cats.join(), place, s, now, base, pp.list.join(), horizon]); // eslint-disable-line react-hooks/exhaustive-deps
  const sacred = useMemo(() => upcomingSacred(place, s, Math.max(now, base), 30), [place, s, now, base]);

  if (!intent.kinds.length) {
    return <div className="card text-sm" data-testid="answer-unknown">لم أتعرّف على الباب المقصود. اختر من الأبواب أعلاه، أو اكتب الهدف بكلمة أوضح (مثل: القبول، الحضور، البديهة، الشعر، الضيق، المشكلات).</div>;
  }
  const addGoals = () => { const g = Array.from(new Set([...s.requests.goals, ...cats])); setSettings({ requests: { ...s.requests, goals: g } }); toast({ kind: 'success', title: 'أُضيف إلى جدولك اليومي' }); onPlan(); };

  return (
    <div className="space-y-3">
      {intent.urgent && cats.length > 0 && <div className="rounded-xl border border-gold/30 bg-gold/5 p-2 text-[12px]" data-testid="answer-urgent">طلب عاجل: قُدّم ما يمكن فعله الآن — الساعة الجارية، وأقرب ساعة للباب، والخطوات العملية. لا يعد التطبيق بمبلغ ولا بموعد تحقق.</div>}
      {(intent.kinds.includes('currentHour') || intent.urgent) && <CurrentHourCard />}
      {cats[0] && <TripleCard cat={cats[0]} question={question} now={now} onRaml={() => onRaml(question)} />}
      {intent.kinds.includes('compat') && (
        <div className="card flex flex-wrap items-center justify-between gap-2 text-sm" data-testid="answer-compat">
          <span>دراسة التوافق الرمزي تتم في «الأسماء والتوافق»: أدخل الاسمين واختر قواعد الحساب، وسترى الخطوات حرفاً بحرف. {intent.names.length > 0 && <>الاسم المذكور: <b>{intent.names.join('، ')}</b>.</>}</span>
          <button className="btn-gold" onClick={() => onCompat(intent.names)}>افتح الحاسبة</button>
        </div>
      )}
      {cats.map((id) => {
        const c = CATEGORY[id];
        const ws = windows.filter((w) => w.categories.includes(id)).slice(0, perCat);
        return (
          <Card key={id} title={<span data-testid="answer-category">{c.icon} {c.title}</span>}>
            <div className="mb-2 flex flex-wrap items-center gap-1.5 text-sm"><span className="text-muted">الكواكب المنسوبة:</span>{c.planets.map((p) => <PlanetChip key={p} p={p} />)}</div>
            <p className="text-[12px] text-muted">{c.planetWhy} <span className={KIND_META.heritage.color}>[{KIND_META.heritage.label}]</span></p>
            <p className="mt-1 text-[12px]"><span className="text-muted">أسماء حسنى مناسبة للمعنى:</span> {c.names.join('، ')} <span className="text-muted">— تُذكر بلا عدد مستخرج من الجُمَّل؛ العدد يُلتزم فيه بما ورد في النص فقط.</span></p>
            <p className="text-[12px]"><span className="text-muted">بيوت الرمل المتعلقة:</span> {c.houses.map((h) => `البيت ${h}`).join('، ')}</p>
            <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div>
                <div className="mb-1 text-sm font-bold"><Clock3 className="ml-1 inline h-4 w-4 text-gold" />{intent.when === 'week' ? 'ساعات الكوكب الأول في الأيام السبعة القادمة' : `أقرب الساعات ${intent.when === 'tomorrow' ? 'غداً' : ''}`}</div>
                <ul className="space-y-1" data-testid="answer-windows">
                  {ws.map((w) => (
                    <li key={w.start} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[13px] ${w.personal ? 'border-gold/40 bg-gold/5' : 'border-line/15'}`}>
                      <span><PlanetChip p={w.planet} /> {w.personal && <span className="chip mr-1 border-gold/40 text-gold">ساعتك</span>}</span>
                      <span dir="ltr">{fmtT(w.start, place.tz)}–{fmtT(w.end, place.tz)}</span>
                      <span className="text-[11px] text-muted">{dayLabel(w.start, place.tz, now)}{w.start <= now ? ' · الآن' : ''}</span>
                    </li>
                  ))}
                  {!ws.length && <li className="text-[12px] text-muted">لا توجد ساعة مطابقة في المدة القريبة.</li>}
                </ul>
                {sacred.length > 0 && (
                  <div className="mt-2 text-[12px]"><span className="font-bold text-emerald">الثابت في السنة: </span>
                    {sacred.slice(0, 3).map((x) => <span key={x.id} className="ml-2">{x.title} <span dir="ltr">{fmtT(x.start, place.tz)}</span> ({dayLabel(x.start, place.tz, now)})</span>)}
                  </div>
                )}
              </div>
              <div>
                <div className="mb-1 text-sm font-bold">الدعاء</div>
                {c.duas.map((d) => <p key={d.text} className="mb-1 font-display leading-loose">{d.text} <span className="text-[11px] text-gold">— {d.source}</span></p>)}
              </div>
            </div>
            <div className="mt-3">
              <div className="mb-1 text-sm font-bold">إرشادات عملية</div>
              <ul className="list-disc space-y-0.5 pr-5 text-[13px]">{c.practice.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
            {c.caution && <div className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-2 text-[12px]"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />{c.caution}</div>}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-muted">المصادر:</span>
              {c.sourceIds.map((sid) => SOURCE[sid] && <span key={sid} className={`chip ${KIND_META[SOURCE[sid].kind].color}`} title={SOURCE[sid].verified}>{SOURCE[sid].title.split(':')[0]}</span>)}
            </div>
          </Card>
        );
      })}
      {cats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-gold" onClick={addGoals}><Plus className="ml-1 inline h-4 w-4" />أضف إلى جدولي اليومي</button>
          <button className="btn-ghost" onClick={() => {
            const sky = currentSky(new Date(now), place);
            const castQ = [...data.casts].sort((a, b) => b.at - a.at).find((c) => c.question === question.trim());
            onLog({
              request: question, categories: cats, chosenTime: windows[0] ? fmtT(windows[0].start, place.tz) : '', place: place.name,
              calc: windows[0] ? `ساعة ${PLANETS[windows[0].planet].name}${pp.reading ? ` · الاسم + الأم = ${pp.reading.total}` : ''}` : '',
              astro: `الطالع ${ZODIAC[sky.ascSign]} · القمر في ${MANSIONS[sky.moonMansion]} · راجع: ${sky.planets.filter((p) => p.retro).map((p) => PLANETS[p.id].name).join('، ') || 'لا شيء'}`,
              raml: castQ?.mothers, ramlMethod: castQ?.method
            });
          }}>
            <FlaskConical className="ml-1 inline h-4 w-4" />سجّل تجربة
          </button>
        </div>
      )}
    </div>
  );
}

function PlanTab() {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const rq = s.requests;
  const place = placeOf(s);
  const pp = usePersonal();
  const now = useNow(30000);
  const goals = rq.goals as CategoryId[];
  const plan = useMemo(() => dailyPlan(goals, place, s, now, pp.list), [goals.join(), place, s, now, pp.list.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (id: CategoryId) => setSettings({ requests: { ...rq, goals: goals.includes(id) ? goals.filter((g) => g !== id) : [...goals, id] } });
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card title="أهدافي اليوم" icon={<CalendarCheck className="h-5 w-5" />}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CATEGORIES.map((c) => (
            <label key={c.id} className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${goals.includes(c.id) ? 'border-gold/50 bg-gold/10' : 'border-line/15'}`}>
              <span>{c.icon} {c.title}</span>
              <input type="checkbox" aria-label={c.title} checked={goals.includes(c.id)} onChange={() => toggle(c.id)} className="accent-[rgb(var(--gold))]" />
            </label>
          ))}
        </div>
        <div className="divider" />
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>تذكير قبل كل موعد</span>
          <Toggle checked={rq.remind} onChange={(v) => setSettings({ requests: { ...rq, remind: v } })} label="تذكير الجدول" />
        </label>
        <Field label="عدد الدقائق قبل الموعد" className="mt-2"><input type="number" min={0} max={120} className="input" value={rq.before} onChange={(e) => setSettings({ requests: { ...rq, before: Math.max(0, Number(e.target.value) || 0) } })} /></Field>
        {rq.remind && !s.notificationsEnabled && <p className="mt-2 text-[11px] text-danger">فعّل الإشعارات العامة من الإعدادات لتصلك التذكيرات.</p>}
      </Card>
      <Card title="الجدول الموحّد (24 ساعة)" icon={<Clock3 className="h-5 w-5" />}>
        {!goals.length ? <Empty text="اختر هدفاً أو أكثر ليظهر جدولك." /> : (
          <ul className="space-y-2" data-testid="plan-list">
            {plan.map((w) => (
              <li key={w.start} className={`rounded-xl border px-3 py-2 ${w.personal ? 'border-gold/40 bg-gold/5' : 'border-line/15'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span><PlanetChip p={w.planet} /> {w.personal && <span className="chip mr-1 border-gold/40 text-gold">ساعتك</span>}</span>
                  <span dir="ltr" className="font-display text-gold">{fmtT(w.start, place.tz)}–{fmtT(w.end, place.tz)}</span>
                  <span className="text-[11px] text-muted">{dayLabel(w.start, place.tz, now)}</span>
                </div>
                <div className="mt-1 text-[12px] text-muted">{w.categories.map((c) => CATEGORY[c].title).join(' · ')}</div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-muted">جُمعت الأهداف التي تشترك في كوكب واحد في موعد واحد، وفُضّلت ساعات النهار، ولكل كوكب موعد واحد لتجنّب التكرار.</p>
      </Card>
    </div>
  );
}

function NamesTab({ initialOthers }: { initialOthers: string[] }) {
  const { data, setSettings } = useStore();
  const toast = useToast();
  const mt = data.settings.myTimes;
  const [first, setFirst] = useState(mt.profileName);
  const [father, setFather] = useState(mt.profileFather);
  const [mother, setMother] = useState(mt.profileMother);
  const [others, setOthers] = useState<string[]>(initialOthers.length ? initialOthers : ['']);
  const [o, setO] = useState<AbjadOptions>({ ...DEFAULT_ABJAD, school: mt.abjad });
  const combos = useMemo(() => nameCombos({ first, father, mother, others }, o), [first, father, mother, others, o]);
  const names = [first, father, mother, ...others].map((x) => x.trim()).filter(Boolean);
  const analyses = names.map((n) => ({ n, a: analyzeText(n, o) }));
  const fa = analyzeText(first, o);
  const opt = <K extends keyof AbjadOptions>(k: K) => (
    <Field label={k === 'school' ? 'المدرسة' : k === 'hamza' ? 'الهمزة' : k === 'taMarbuta' ? 'التاء المربوطة' : k === 'alefMaqsura' ? 'الألف المقصورة' : 'الشدة'}>
      <select aria-label={`قاعدة ${k}`} className="input" value={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.value })}>
        {Object.entries(OPTION_LABELS[k]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
  );
  return (
    <div className="space-y-4">
      <Card title="الأسماء" icon={<Calculator className="h-5 w-5" />}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="اسمك"><input aria-label="اسمك" className="input" value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
          <Field label="اسم الأب (اختياري)"><input aria-label="اسم الأب" className="input" value={father} onChange={(e) => setFather(e.target.value)} /></Field>
          <Field label="اسم الأم (اختياري)"><input aria-label="اسم الأم" className="input" value={mother} onChange={(e) => setMother(e.target.value)} /></Field>
        </div>
        <div className="mt-3 space-y-2">
          {others.map((x, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label={`اسم آخر ${i + 1}`} className="input flex-1" placeholder="اسم شخص آخر للمقارنة" value={x} onChange={(e) => setOthers(others.map((y, j) => (j === i ? e.target.value : y)))} />
              {others.length > 1 && <button className="icon-btn" aria-label="حذف الاسم" onClick={() => setOthers(others.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
          {others.length < 5 && <button className="btn-ghost text-sm" onClick={() => setOthers([...others, ''])}><Plus className="ml-1 inline h-4 w-4" />اسم آخر</button>}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">{opt('school')}{opt('hamza')}{opt('taMarbuta')}{opt('alefMaqsura')}{opt('shadda')}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-ghost text-sm" onClick={() => { setFirst(mt.profileName); setFather(mt.profileFather); setMother(mt.profileMother); }}>استخدام ملفي</button>
          <button className="btn-gold text-sm" data-testid="save-names" onClick={() => { setSettings({ myTimes: { ...mt, profileName: first.trim(), profileFather: father.trim(), profileMother: mother.trim(), abjad: o.school } }); toast({ kind: 'success', title: 'حُفظت الأسماء في ملفك (على جهازك فقط)' }); }}>حفظ في ملفي</button>
        </div>
      </Card>

      {combos.length > 0 && (
        <Card title="التركيبات">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm" data-testid="combos">
              <thead><tr className="text-right text-[11px] text-muted"><th className="py-2">التركيب</th><th>القيم</th><th>المجموع</th><th>الاختزال</th><th>الكوكب (اختزال)</th><th>البرج (÷12)</th></tr></thead>
              <tbody>
                {combos.map((c) => (
                  <tr key={c.id} className="border-t border-line/10" data-testid={`combo-${c.id}`}>
                    <td className="py-2">{c.label}</td>
                    <td dir="ltr" className="text-right text-muted">{c.values.join(' + ')}</td>
                    <td className="font-bold text-gold" data-testid="combo-total">{c.total}</td>
                    <td dir="ltr" className="text-right">{c.reduce.join(' → ')}</td>
                    <td><PlanetChip p={c.planet} /></td>
                    <td>{ZODIAC[c.signIndex]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-muted">
            المجموع حساب رياضي <span className="text-emerald">[{KIND_META.math.label}]</span>. الاختزال وربطه بالكواكب طريقة متأخرة، والبرج بباقي القسمة على 12 اجتهاد <span className="text-gold">[{KIND_META.symbolic.label}]</span>.
            لاحظ كيف تتغيّر النتيجة بإضافة اسم الأم أو الأب: الطريقة هي التي تصنع الرقم.
          </p>
        </Card>
      )}

      {analyses.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {analyses.map(({ n, a }) => (
            <Card key={n} title={<span>{n} = <span className="text-gold" data-testid="name-value">{a.total}</span></span>}>
              <div className="flex flex-wrap gap-1.5" data-testid="letter-steps">
                {a.letters.map((l, i) => (
                  <span key={i} className="rounded-lg border border-line/15 px-2 py-1 text-center text-[12px]" title={l.note}>
                    <span className="block font-display text-lg">{l.char}</span>{l.value}<span className="block text-[10px] text-muted">{EL_NAME[l.element]}</span>
                  </span>
                ))}
              </div>
              <div className="mt-2 text-[12px] text-muted">
                الاختزال: <span dir="ltr">{a.reduce.join(' → ')}</span> · الجُمَّل الصغير: {(Object.keys(SMALL_JUMMAL_DEFS) as (keyof typeof SMALL_JUMMAL_DEFS)[]).map((k) => `${SMALL_JUMMAL_DEFS[k].label} = ${a.small[k]}`).join('، ')}
              </div>
              <div className="text-[12px] text-muted">الطبع الغالب: {a.dominant ? EL_NAME[a.dominant] : 'متعادل'} ({(Object.keys(a.elements) as LetterElement[]).map((e) => `${EL_NAME[e]} ${a.elements[e]}`).join('، ')})</div>
              {a.letters.some((l) => l.note) && <div className="mt-1 text-[11px] text-gold">قواعد طُبّقت: {Array.from(new Set(a.letters.map((l) => l.note).filter(Boolean))).join('، ')}</div>}
            </Card>
          ))}
        </div>
      )}

      {first.trim() && others.some((x) => x.trim()) && (
        <Card title="المقارنة بين الأسماء">
          <ul className="space-y-2 text-sm" data-testid="compare">
            {others.map((x) => x.trim()).filter(Boolean).map((x) => {
              const b = analyzeText(x, o);
              return (
                <li key={x} className="rounded-xl border border-line/15 px-3 py-2">
                  <b>{first}</b> ({fa.total}) و<b>{x}</b> ({b.total}): المجموع <b className="text-gold">{fa.total + b.total}</b> ← <span dir="ltr">{analyzeText(`${first} ${x}`, o).reduce.join(' → ')}</span>، والفرق {Math.abs(fa.total - b.total)}.
                  <span className="block text-[12px] text-muted">الطبع: {RELATION_LABEL[elementRelation(fa.dominant, b.dominant)]} — اجتهاد رمزي (النار والهواء متآلفان، والماء والتراب متآلفان).</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 rounded-xl border border-danger/30 bg-danger/5 p-2 text-[12px]"><ShieldAlert className="ml-1 inline h-4 w-4 text-danger" />هذه أرقام وحروف فقط: لا تدل على مشاعر الشخص الآخر ولا أفكاره ولا نواياه ولا احتمال تواصله معك.</p>
        </Card>
      )}
      {first.trim() && <JafrExtras first={first} combos={combos} o={o} />}
    </div>
  );
}

function JafrExtras({ first, combos, o }: { first: string; combos: ReturnType<typeof nameCombos>; o: AbjadOptions }) {
  const b = bast(first, o);
  const targets = combos.filter((c) => ['first', 'mother', 'both'].includes(c.id));
  const [extra, setExtra] = useState('');
  const n = Number(extra);
  return (
    <Card title="البسط والموافقات" icon={<Calculator className="h-5 w-5" />}>
      <div className="text-sm font-bold">البسط الحرفي لـ«{first}»</div>
      <div className="mt-1 flex flex-wrap gap-1.5" data-testid="bast">
        {b.steps.map((x, i) => <span key={i} className="rounded-lg border border-line/15 px-2 py-1 text-center text-[12px]"><span className="block font-display text-lg">{x.char}</span>{x.spelled} = {x.value}</span>)}
        <span className="self-center font-bold text-gold">المجموع {b.total}</span>
      </div>
      <p className="mt-1 text-[11px] text-muted">البسط: يُكتب اسم كل حرف (عين، لام، ياء…) ويُحسب بالجُمَّل. البسط العددي (تهجئة الأعداد) لا طريقة موحدة موثقة له، فلم يُضمَّن.</p>
      <div className="mt-3 text-sm font-bold">موافقات تامة مع الأسماء الحسنى</div>
      <ul className="mt-1 space-y-1 text-[13px]" data-testid="muwafaqat">
        {targets.map((c) => {
          const m = muwafaqat(c.total, undefined, o, 6);
          return <li key={c.id}><b>{c.label}</b> ({c.total}): {m.length ? m.map((x) => `${x.names.join(' + ')}${x.kind === 'pair' ? ` (${x.values.join('+')})` : ''}`).join('، ') : 'لا موافقة تامة'}</li>;
        })}
        <li className="flex flex-wrap items-center gap-2">
          <input aria-label="عدد للموافقة" inputMode="numeric" className="input w-28 py-1" placeholder="أي عدد" value={extra} onChange={(e) => setExtra(e.target.value.replace(/\D/g, ''))} />
          {n > 0 && <span>{muwafaqat(n, undefined, o, 8).map((x) => x.names.join(' + ')).join('، ') || 'لا موافقة تامة'}</span>}
        </li>
      </ul>
      <p className="mt-2 rounded-xl border border-gold/30 bg-gold/5 p-2 text-[12px]">قيمة الاسم العددية <b>ليست</b> عدد ذكره. الموافقة حساب رياضي صحيح، أما معناها فاجتهاد عند أهل الحروف لا نص فيه؛ وأعداد الأذكار تؤخذ من النص الوارد فقط.</p>
    </Card>
  );
}

function LogTab({ prefill, onUsed }: { prefill: Partial<Experiment> | null; onUsed: () => void }) {
  const { data, today, update } = useStore();
  const toast = useToast();
  const empty = (): Experiment => ({ id: '', date: today, request: '', categories: [], calc: '', chosenTime: '', moodBefore: 5, moodAfter: null, outcome: 'pending', events: '', notes: '', createdAt: 0 });
  const [f, setF] = useState<Experiment>(() => ({ ...empty(), ...(prefill ?? {}) }));
  useEffect(() => { if (prefill) { setF({ ...empty(), ...prefill }); onUsed(); } }, [prefill]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = [...data.experiments].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const [reason, setReason] = useState('');
  const stored = f.id ? data.experiments.find((x) => x.id === f.id) : undefined;
  const locked = !!stored && isLocked(stored);
  const save = () => {
    if (!f.request.trim()) { toast({ kind: 'error', title: 'اكتب الطلب أولاً' }); return; }
    let next: Experiment = { ...f, time: f.time || new Date().toTimeString().slice(0, 5) };
    if (stored && locked && (stored.prediction ?? '') !== (f.prediction ?? '')) {
      try { next = revisePrediction({ ...next, prediction: stored.prediction }, f.prediction ?? '', reason); } catch (e) { toast({ kind: 'error', title: (e as Error).message }); return; }
    }
    if (next.prediction?.trim() && !next.predictionLockedAt) next = { ...next, predictionLockedAt: Date.now() };
    const seq = Math.max(0, ...data.experiments.map((x) => x.seq ?? 0)) + 1;
    update('experiments', (l) => (f.id ? l.map((x) => (x.id === f.id ? next : x)) : [...l, { ...next, id: uid(), createdAt: Date.now(), seq }]));
    toast({ kind: 'success', title: 'حُفظت التجربة', body: next.prediction ? 'التوقع مقفل: أي تعديل لاحق يُحفظ مع سببه.' : undefined });
    setF(empty()); setReason('');
  };
  const counts = (Object.keys(OUTCOME) as (keyof typeof OUTCOME)[]).map((k) => ({ k, n: data.experiments.filter((e) => e.outcome === k).length }));

  const weekly = useMemo(() => {
    const out: { week: string; yes: number; partial: number; no: number; pending: number }[] = [];
    const start = startOfWeek(today);
    for (let i = 7; i >= 0; i--) {
      const w = addDays(start, -7 * i);
      const e = addDays(w, 6);
      const xs = data.experiments.filter((x) => x.date >= w && x.date <= e);
      out.push({ week: w.slice(5), yes: xs.filter((x) => x.outcome === 'yes').length, partial: xs.filter((x) => x.outcome === 'partial').length, no: xs.filter((x) => x.outcome === 'no').length, pending: xs.filter((x) => x.outcome === 'pending').length });
    }
    return out;
  }, [data.experiments, today]);
  const monthly = useMemo(() => {
    const m = new Map<string, { sum: number; n: number }>();
    for (const x of data.experiments) if (x.moodAfter !== null) { const k = x.date.slice(0, 7); const v = m.get(k) ?? { sum: 0, n: 0 }; v.sum += x.moodAfter - x.moodBefore; v.n++; m.set(k, v); }
    return [...m.entries()].sort().slice(-6).map(([k, v]) => ({ month: k, delta: Math.round((v.sum / v.n) * 10) / 10 }));
  }, [data.experiments]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={f.id ? 'تعديل تجربة' : 'تجربة جديدة'} icon={<FlaskConical className="h-5 w-5" />}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="التاريخ"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="الموعد المختار"><input type="time" aria-label="الموعد المختار" className="input" value={f.chosenTime} onChange={(e) => setF({ ...f, chosenTime: e.target.value })} /></Field>
            <Field label="الطلب" className="col-span-2"><input aria-label="الطلب" className="input" value={f.request} onChange={(e) => setF({ ...f, request: e.target.value })} /></Field>
            <Field label="الحسابات المستخدمة" className="col-span-2"><input aria-label="الحسابات المستخدمة" className="input" value={f.calc} onChange={(e) => setF({ ...f, calc: e.target.value })} /></Field>
            <Field label="المكان"><input aria-label="المكان" className="input" value={f.place ?? ''} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field>
            <Field label="مدة الملاحظة (أيام)"><input aria-label="مدة الملاحظة" type="number" min={1} className="input" value={f.observeDays ?? ''} onChange={(e) => setF({ ...f, observeDays: e.target.value ? +e.target.value : undefined })} /></Field>
            {f.astro && <div className="col-span-2 text-[12px] text-muted">الهيئة عند التسجيل: {f.astro}</div>}
            {f.raml?.length ? <div className="col-span-2 text-[12px] text-muted">أمهات الرمل: {f.raml.join(' · ')} ({f.ramlMethod === 'random' ? 'توليد رقمي' : f.ramlMethod})</div> : null}
            <Field label={locked ? 'التوقع (مقفل)' : 'التوقع قبل النتيجة'} className="col-span-2">
              <textarea aria-label="التوقع" className="input min-h-[50px]" value={f.prediction ?? ''} onChange={(e) => setF({ ...f, prediction: e.target.value })} placeholder="ماذا تتوقع أن يحدث؟ ومتى؟ اكتبه الآن قبل أن تعرف النتيجة" />
            </Field>
            {locked && (stored?.prediction ?? '') !== (f.prediction ?? '') && (
              <Field label="سبب تعديل التوقع (يُحفظ في السجل)" className="col-span-2"><input aria-label="سبب التعديل" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
            )}
            <Field label="الأفعال العملية المتخذة" className="col-span-2"><input aria-label="الأفعال العملية" className="input" value={f.actions ?? ''} onChange={(e) => setF({ ...f, actions: e.target.value })} /></Field>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => <button key={c.id} className={`chip ${f.categories.includes(c.id) ? 'border-gold/50 text-gold' : ''}`} onClick={() => setF({ ...f, categories: f.categories.includes(c.id) ? f.categories.filter((x) => x !== c.id) : [...f.categories, c.id] })}>{c.title}</button>)}
          </div>
          <div className="mt-3 space-y-3">
            <ScoreSlider label="حالتي قبل التجربة" value={f.moodBefore} onChange={(v) => setF({ ...f, moodBefore: v })} />
            <label className="flex items-center justify-between text-sm"><span>قيّمت حالتي بعدها</span><Toggle checked={f.moodAfter !== null} onChange={(v) => setF({ ...f, moodAfter: v ? 5 : null })} label="حالتي بعدها" /></label>
            {f.moodAfter !== null && <ScoreSlider label="حالتي بعد التجربة" value={f.moodAfter} onChange={(v) => setF({ ...f, moodAfter: v })} />}
            <Field label="النتيجة">
              <select aria-label="النتيجة" className="input" value={f.outcome} onChange={(e) => setF({ ...f, outcome: e.target.value as Experiment['outcome'] })}>
                {Object.entries(OUTCOME).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
            <Field label="ما الذي حدث"><textarea aria-label="ما الذي حدث" className="input min-h-[60px]" value={f.events} onChange={(e) => setF({ ...f, events: e.target.value })} /></Field>
            <Field label="ملاحظات"><textarea className="input min-h-[50px]" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          </div>
          <div className="mt-3 flex gap-2">
            <button className="btn-gold" onClick={save} data-testid="save-experiment">حفظ التجربة</button>
            {f.id && <button className="btn-ghost" onClick={() => setF(empty())}>إلغاء</button>}
          </div>
        </Card>
        <Card title="الحصيلة">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="exp-counts">
            {counts.map(({ k, n }) => <div key={k} className="rounded-xl border border-line/15 p-2 text-center"><div className="text-xl font-bold">{n}</div><div className="text-[11px] text-muted">{OUTCOME[k]}</div></div>)}
          </div>
          <div className="mt-3 h-48">
            <ResponsiveContainer>
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / .1)" />
                <XAxis dataKey="week" tick={{ fontSize: 10 }} reversed />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} orientation="right" />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <RBar dataKey="yes" name="تحقق" stackId="a" fill="rgb(var(--emerald))" />
                <RBar dataKey="partial" name="جزئياً" stackId="a" fill="rgb(var(--gold))" />
                <RBar dataKey="no" name="لم يتحقق" stackId="a" fill="rgb(var(--danger))" />
                <RBar dataKey="pending" name="لم يُقيَّم" stackId="a" fill="rgb(var(--line) / .35)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {monthly.length > 0 && (
            <div className="mt-3 h-40">
              <ResponsiveContainer>
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / .1)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} reversed />
                  <YAxis tick={{ fontSize: 10 }} orientation="right" />
                  <Tooltip {...tooltipStyle} />
                  <Line dataKey="delta" name="متوسط تغيّر الحالة" stroke="rgb(var(--gold))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-2 text-[11px] text-muted">وقوع حدث بعد تجربة لا يعني أن التجربة سببته. سجّل ما لم يتحقق بنفس عناية ما تحقق، وقارن مع أيام لم تجرّب فيها شيئاً: هذا هو الامتحان الحقيقي.</p>
        </Card>
      </div>
      <Card title={`التجارب (${list.length})`}>
        {!list.length ? <Empty text="لا توجد تجارب بعد." /> : (
          <ul className="space-y-2" data-testid="exp-list">
            {list.map((x) => (
              <li key={x.id} className="rounded-xl border border-line/15 px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{x.seq ? `#${x.seq} · ` : ''}{x.request}</span>
                  <span className={`chip ${x.outcome === 'yes' ? 'text-emerald' : x.outcome === 'no' ? 'text-danger' : x.outcome === 'partial' ? 'text-gold' : ''}`}>{OUTCOME[x.outcome]}</span>
                </div>
                <div className="text-[12px] text-muted">{x.date}{x.chosenTime && ` · ${x.chosenTime}`}{x.calc && ` · ${x.calc}`} · الحالة {x.moodBefore}{x.moodAfter !== null && ` ← ${x.moodAfter}`}</div>
                {x.prediction && <div className="text-[12px]"><Lock className="ml-1 inline h-3 w-3 text-gold" />التوقع: {x.prediction}{x.predictionLockedAt && <span className="text-muted"> (قُفل {new Date(x.predictionLockedAt).toLocaleDateString('ar')})</span>}</div>}
                {x.predictionHistory?.length ? <div className="text-[11px] text-muted">مراجعات التوقع: {x.predictionHistory.map((h) => `«${h.text}» ← (${h.reason})`).join('؛ ')}</div> : null}
                {(x.place || x.observeDays || x.actions) && <div className="text-[11px] text-muted">{[x.place, x.observeDays && `ملاحظة ${x.observeDays} يوم`, x.actions && `الأفعال: ${x.actions}`].filter(Boolean).join(' · ')}</div>}
                {x.astro && <div className="text-[11px] text-muted">{x.astro}</div>}
                {x.events && <div className="text-[12px]">{x.events}</div>}
                <div className="mt-1 flex gap-2">
                  <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setF(x)}>تعديل</button>
                  <button className="btn-ghost px-2 py-1 text-xs text-danger" onClick={() => confirmAction('حذف هذه التجربة؟') && update('experiments', (l) => l.filter((y) => y.id !== x.id))}>حذف</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function SourcesTab() {
  const [kind, setKind] = useState<InfoKind | 'all'>('all');
  const list = SOURCES.filter((s) => kind === 'all' || s.kind === kind);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        <button className={`chip ${kind === 'all' ? 'border-gold/50 text-gold' : ''}`} onClick={() => setKind('all')}>الكل ({SOURCES.length})</button>
        {(Object.keys(KIND_META) as InfoKind[]).map((k) => <button key={k} className={`chip ${kind === k ? 'border-gold/50 text-gold' : ''}`} onClick={() => setKind(k)}>{KIND_META[k].label}</button>)}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2" data-testid="sources">
        {list.map((s) => (
          <Card key={s.id} title={s.title}>
            <div className="text-[12px] text-muted">{s.author} · {s.edition}</div>
            <p className="mt-2 text-sm">{s.summary}</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12px]">
              <dt className="text-muted">النوع</dt><dd className={KIND_META[s.kind].color}>{KIND_META[s.kind].label}</dd>
              <dt className="text-muted">يُستعمل في</dt><dd>{s.usedFor}</dd>
              <dt className="text-muted">الصفحة</dt><dd>{s.page}</dd>
              <dt className="text-muted">التحقق</dt><dd>{s.verified}</dd>
              <dt className="text-muted">الثقة</dt><dd>{s.confidence}</dd>
              {s.link && <><dt className="text-muted">الرابط</dt><dd dir="ltr" className="truncate text-right">{s.link}</dd></>}
            </dl>
          </Card>
        ))}
      </div>
      <p className="text-[11px] text-muted">قاعدة المكتبة: لا أرقام صفحات ولا روابط إلا ما رُوجع فعلاً. ما كُتب عنده «لم تُراجَع الصفحة» ملخّص من المعروف عن الكتاب، لا نقل حرفي.</p>
    </div>
  );
}
