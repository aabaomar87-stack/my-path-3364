// «بصمتي»: البصمة الجفرية والفلكية الشخصية + الساعة الآن والفعل المناسب.
import { useMemo, useState } from 'react';
import { Compass, Fingerprint, Hourglass, Orbit, Target, CalendarRange, FlaskConical, Layers } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, PageHeader } from '../components/ui';
import { PLANETS, SIGN_RULER, ZODIAC, type Planet } from '../lib/jafr';
import { MANSIONS } from '../lib/sky';
import { birthPlaceOf, placeOf } from '../lib/mytimes';
import { CATEGORIES, CATEGORY, hoursAhead, type CategoryId } from '../lib/requests';
import { computeBasma, GOAL_SCIENCE, hourAdvice, outcomesByCategory, PLANET_ACTIONS, SCIENCE_ROLES, weeklyProgram } from '../lib/basma';
import { KIND_META } from '../lib/sources';
import { useTick } from './SkyNowTab';
import type { RouteId } from '../components/Layout';
import PeopleCard from '../components/PeopleCard';
import { NameMatchCard } from '../components/NameMatch';
import BasmaSummary from '../components/BasmaSummary';

const fmt = (ms: number, tz: number) => new Date(ms + tz * 3600000).toISOString().slice(11, 16);
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const hms = (sec: number) => `${Math.floor(sec / 3600)}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const P = ({ p }: { p: Planet }) => <b style={{ color: PLANETS[p].color }}>{PLANETS[p].glyph} {PLANETS[p].name}</b>;
const Tag = ({ k }: { k: keyof typeof KIND_META }) => <span className={`text-[10px] ${KIND_META[k].color}`}>[{KIND_META[k].label}]</span>;

/** الساعة الآن والفعل المناسب لك — تُستعمل في «بصمتي» ولوحة التحكم */
export function NowAction({ compact = false, go }: { compact?: boolean; go?: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const goals = s.requests.goals as CategoryId[];
  const now = useTick(1000);
  const minute = Math.floor(now / 60000);
  const hours = useMemo(() => hoursAhead(place, s, minute * 60000, 36), [place, s, minute]);
  const cur = hours[0];
  if (!cur) return null;
  const adv = hourAdvice(cur.planet, goals);
  const secLeft = Math.max(0, Math.round((cur.end - now) / 1000));
  const nextFor = goals.filter((g) => !adv.primary.includes(g)).map((g) => {
    const p = CATEGORY[g].planets[0];
    const h = hours.find((x) => x.planet === p && x.start > now);
    return h ? { g, p, h } : null;
  }).filter(Boolean) as { g: CategoryId; p: Planet; h: (typeof hours)[number] }[];
  nextFor.sort((a, b) => a.h.start - b.h.start);

  return (
    <div className="card space-y-3" data-testid="now-action">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border font-display text-3xl" style={{ color: PLANETS[cur.planet].color, borderColor: `${PLANETS[cur.planet].color}55`, background: `${PLANETS[cur.planet].color}18` }}>{PLANETS[cur.planet].glyph}</span>
        <div className="flex-1">
          <div className="text-[11px] text-muted">الساعة الآن · {place.name}</div>
          <div className="text-lg font-bold">ساعة {PLANETS[cur.planet].name}: {adv.label}</div>
          <div className="text-[12px] text-muted" dir="ltr">{fmt(cur.start, place.tz)} – {fmt(cur.end, place.tz)}</div>
        </div>
        <div className="text-left"><div className="text-[11px] text-muted">المتبقي</div><div className="font-display text-2xl text-gold" dir="ltr" data-testid="now-action-left">{hms(secLeft)}</div></div>
      </div>
      <div className={`rounded-xl border p-2 text-sm ${adv.fitsYou ? 'border-emerald/40 bg-emerald/5' : 'border-line/15'}`} data-testid="now-action-fit">
        {adv.primary.length > 0 ? <>✅ <b>ساعتك الآن مناسبة لـ:</b> {adv.primary.map((g) => CATEGORY[g].title).join('، ')}{adv.secondary.length > 0 && <span className="text-muted"> (وبدرجة ثانية: {adv.secondary.map((g) => CATEGORY[g].title).join('، ')})</span>}</>
          : adv.secondary.length > 0 ? <>☑️ <b>مناسبة بدرجة ثانية لـ:</b> {adv.secondary.map((g) => CATEGORY[g].title).join('، ')}</>
          : goals.length ? <>هذه الساعة ليست لأحد أهدافك المسجلة؛ استعملها لما يناسبها أدناه.</> : <>اختر اهتماماتك في «بصمتي» ليُخصَّص لك الفعل المناسب.</>}
      </div>
      <div>
        <div className="mb-1 text-sm font-bold">الفعل المناسب الآن</div>
        <ul className="list-disc space-y-0.5 pr-5 text-[13px]">{adv.actions.map((a) => <li key={a}>{a}</li>)}</ul>
      </div>
      {!compact && nextFor.length > 0 && (
        <div>
          <div className="mb-1 text-sm font-bold">أقرب ساعة لكل هدف من أهدافك</div>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2" data-testid="now-action-next">
            {nextFor.map(({ g, p, h }) => (
              <li key={g} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line/15 px-3 py-1 text-[13px]">
                <span>{CATEGORY[g].icon} {CATEGORY[g].title.split(' ')[0]} · <P p={p} /></span>
                <span dir="ltr">{WD[new Date(h.start + place.tz * 3600000).getUTCDay()]} {fmt(h.start, place.tz)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-[11px] text-muted">
        {go && <button className="ml-2 text-gold underline" onClick={() => go('basma')}>بصمتي الكاملة</button>}
        الربط بين الكوكب والفعل اقتراح رمزي من التطبيق مبني على الدلالة التراثية <Tag k="symbolic" />؛ والساعة نفسها حساب فلكي <Tag k="astro" />. لا توجد ساعة سيئة لعمل الخير.
      </p>
    </div>
  );
}

export default function Basma({ go }: { go: (r: RouteId) => void }) {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const mt = s.myTimes;
  const goals = s.requests.goals as CategoryId[];
  const [margin, setMargin] = useState(30);
  const bp = birthPlaceOf(s);
  const b = useMemo(() => computeBasma({ name: mt.profileName, mother: mt.profileMother, birthDate: s.birthDate, birthTime: mt.birthTime, place: bp, abjad: mt.abjad }, margin),
    [mt.profileName, mt.profileMother, s.birthDate, mt.birthTime, bp, mt.abjad, margin]);
  const week = weeklyProgram(goals);
  const todayWd = new Date(Date.now() + placeOf(s).tz * 3600000).getUTCDay();
  const outcomes = outcomesByCategory(data.experiments);
  const toggleGoal = (g: CategoryId) => setSettings({ requests: { ...s.requests, goals: goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g] } });
  const missing = [!mt.profileName && 'الاسم', !mt.profileMother && 'اسم الأم', !s.birthDate && 'تاريخ الميلاد', !mt.birthTime && 'ساعة الميلاد'].filter(Boolean) as string[];

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="حسابي · بصمتي" title="البصمة الجفرية والفلكية الشخصية" subtitle="الجفر أساس للحساب، والفلك للتوقيت، والرمل للاستكشاف الرمزي — مع ذكر الطريقة وراء كل نتيجة، ودرجة اليقين فيها." />

      {missing.length > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-2 text-sm" data-testid="basma-missing">
          <span>ينقص: {missing.join('، ')}. تُدخل في «أوقاتي» (حاسبة الأسماء و«سمائي») وتبقى على جهازك فقط.</span>
          <button className="btn-gold" onClick={() => go('times')}>إدخال البيانات</button>
        </div>
      )}

      <NowAction />

      <Card title="اهتماماتي" icon={<Target className="h-5 w-5" />}>
        <div className="flex flex-wrap gap-1.5" data-testid="basma-goals">
          {CATEGORIES.map((c) => <button key={c.id} aria-pressed={goals.includes(c.id)} className={`chip ${goals.includes(c.id) ? 'border-gold/50 text-gold' : ''}`} onClick={() => toggleGoal(c.id)}>{c.icon} {c.title}</button>)}
        </div>
        <p className="mt-2 text-[11px] text-muted">الاهتمامات تحدد «الفعل المناسب» وأقرب الساعات والجدول اليومي والتنبيهات.</p>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="الخريطة العددية" icon={<Fingerprint className="h-5 w-5" />}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm" data-testid="basma-numbers">
            <dt className="text-muted">عدد الاسم</dt><dd>{b.name ? <><b>{b.name.total}</b> ← {b.name.steps.slice(1).join(' ← ')} · <P p={b.name.planet} /></> : '—'}</dd>
            <dt className="text-muted">الاسم + الأم</dt><dd>{b.nameMother ? <><b>{b.nameMother.total}</b> ← {b.nameMother.steps.slice(1).join(' ← ')} · <P p={b.nameMother.planet} /></> : '—'}</dd>
            <dt className="text-muted">تاريخ الميلاد</dt><dd>{b.dateRed ? <><b>{b.dateRed.steps.join(' ← ')}</b>{b.dateRed.master && <span className="text-gold"> (عدد رئيسي {b.dateRed.master})</span>}</> : '—'}</dd>
          </dl>
          <p className="mt-2 text-[11px] text-muted">الجمع حساب صحيح <Tag k="math" />؛ ونسبة الرقم المختزل إلى كوكب (1 الشمس… 7 زحل بترتيب أيام الأسبوع) اجتهاد متأخر <Tag k="symbolic" />.</p>
        </Card>

        <Card title="الهيئة الفلكية للميلاد" icon={<Orbit className="h-5 w-5" />}>
          {!b.hasDate ? <p className="text-sm text-muted">أدخل تاريخ الميلاد.</p> : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm" data-testid="basma-sky">
              <dt className="text-muted">البرج الشمسي</dt><dd>{ZODIAC[b.sign!]} · ربه <P p={SIGN_RULER[b.sign!]} /></dd>
              <dt className="text-muted">يوم الميلاد الكوكبي</dt><dd>{b.dayRuler && <><P p={b.dayRuler} /> ({PLANETS[b.dayRuler].day})</>}</dd>
              {b.hasTime && b.hour && <><dt className="text-muted">ساعة الميلاد</dt><dd><P p={b.hour.hour.planet} /> {b.hourUncertain && <span className="text-gold">— غير مؤكدة: تتغير خلال ±{margin} د</span>}</dd></>}
              {b.chart && <><dt className="text-muted">الطالع</dt><dd data-testid="basma-asc">{b.ascSigns.map((x) => ZODIAC[x]).join(' أو ')} {b.ascCertain ? <span className="text-emerald">(ثابت ضمن ±{margin} د)</span> : <span className="text-gold">(يتغير ضمن ±{margin} د)</span>}</dd>
                <dt className="text-muted">قمر الميلاد</dt><dd>منزلة {MANSIONS[b.chart.moonMansion]}</dd></>}
            </dl>
          )}
          {b.hasTime && (
            <label className="mt-2 flex items-center gap-2 text-[12px]">هامش ساعة الميلاد:
              <select aria-label="هامش ساعة الميلاد" className="input w-auto py-1" value={margin} onChange={(e) => setMargin(+e.target.value)}>
                {[10, 15, 30, 60].map((m) => <option key={m} value={m}>±{m} دقيقة</option>)}
              </select>
            </label>
          )}
          <p className="mt-2 text-[11px] text-muted">المواضع محسوبة <Tag k="astro" />؛ لا يُعتمد الطالع ولا ساعة الميلاد إذا تغيّرا داخل هامش عدم اليقين.</p>
        </Card>
      </div>

      <Card title="ملخصي العددي وأورادي" icon={<Layers className="h-5 w-5" />}><BasmaSummary go={go} /></Card>
      <Card title="موافقة اسمك للأسماء الحسنى" icon={<Fingerprint className="h-5 w-5" />}>
        <NameMatchCard />
      </Card>

      <Card title="الكواكب المتكررة في بصمتك" icon={<Compass className="h-5 w-5" />}>
        {!b.tally.length ? <p className="text-sm text-muted">أدخل بياناتك لتظهر.</p> : (
          <ul className="space-y-2" data-testid="basma-tally">
            {b.tally.map((t) => (
              <li key={t.planet} className="rounded-xl border border-line/15 p-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2"><span><P p={t.planet} /> — {PLANET_ACTIONS[t.planet].label}</span><span className="chip">{t.certainCount} مؤكد{t.count > t.certainCount ? ` + ${t.count - t.certainCount} غير مؤكد` : ''}</span></div>
                <ul className="mt-1 list-disc pr-5 text-[12px]">{t.reasons.map((r) => <li key={r.label} className={r.certain ? '' : 'text-muted'}>{r.label} <span className="text-muted">— {r.method}</span></li>)}</ul>
              </li>
            ))}
          </ul>
        )}
        {b.strength.length > 0 && (
          <div className="mt-3">
            <div className="mb-1 text-sm font-bold">قوة الكواكب ببروجها في خريطة الميلاد</div>
            <div className="flex flex-wrap gap-1.5" data-testid="basma-strength">
              {b.strength.map((x) => <span key={x.planet} className={`chip ${x.score > 0 ? 'text-emerald' : x.score < 0 ? 'text-danger' : ''}`}>{PLANETS[x.planet].glyph} {PLANETS[x.planet].name}: {x.label}{x.retro ? ' · راجع' : ''}</span>)}
            </div>
          </div>
        )}
        <p className="mt-2 text-[11px] text-muted">هذه ارتباطات تراثية رمزية، وليست إثباتاً لتأثير الكواكب في شخصيتك. التكرار يتوقف على الطرق المختارة، ولذلك ذُكرت طريقة كل سطر.</p>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="ترتيب العلوم ودور كل منها" icon={<Layers className="h-5 w-5" />}>
          <ol className="list-decimal space-y-1 pr-5 text-sm">{SCIENCE_ROLES.map((x) => <li key={x.id}><b>{x.name}:</b> {x.role}</li>)}</ol>
          <table className="mt-3 w-full text-[13px]" data-testid="basma-goal-table">
            <thead><tr className="text-[11px] text-muted"><th className="p-1 text-right">الهدف</th><th className="p-1 text-right">العلم الأساسي</th><th className="p-1 text-right">الكوكب تراثياً</th></tr></thead>
            <tbody>
              {(goals.length ? goals : CATEGORIES.map((c) => c.id)).map((g) => (
                <tr key={g} className="border-t border-line/10"><td className="p-1">{CATEGORY[g].title}</td><td className="p-1">{GOAL_SCIENCE[g]}</td><td className="p-1">{CATEGORY[g].planets.slice(0, 2).map((p) => PLANETS[p].name).join(' و')}</td></tr>
              ))}
              <tr className="border-t border-line/10"><td className="p-1">دراسة سؤال محدد</td><td className="p-1">الرمل</td><td className="p-1">بحسب الهيئة الرملية</td></tr>
            </tbody>
          </table>
        </Card>

        <Card title="البرنامج الأسبوعي" icon={<CalendarRange className="h-5 w-5" />}>
          <ul className="space-y-1" data-testid="basma-week">
            {week.map((d) => (
              <li key={d.wd} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[13px] ${d.wd === todayWd ? 'border-gold/50 bg-gold/5' : 'border-line/15'}`}>
                <span><b>{d.day}</b> · <P p={d.planet} /> · {d.activity}</span>
                {d.goals.length > 0 && <span className="text-[11px] text-gold">{d.goals.map((g) => CATEGORY[g].title.split(' ')[0]).join('، ')}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-muted">برنامج رمزي لتنظيم الأنشطة الواقعية بحسب كوكب اليوم في الاصطلاح القديم <Tag k="symbolic" />.</p>
        </Card>
      </div>

      <Card title="مقارنة النتائج الفعلية بما سُجّل مسبقاً" icon={<FlaskConical className="h-5 w-5" />}>
        {!outcomes.length ? <p className="text-sm text-muted">لا تجارب بعد. سجّل تجربة من «طلباتي» واكتب توقعك قبل النتيجة.</p> : (
          <table className="w-full text-[13px]" data-testid="basma-outcomes">
            <thead><tr className="text-[11px] text-muted"><th className="p-1 text-right">الباب</th><th className="p-1">تجارب</th><th className="p-1">بتوقع مسبق</th><th className="p-1">تحقق</th><th className="p-1">جزئياً</th><th className="p-1">لم يتحقق</th><th className="p-1">تعذر التحقق</th><th className="p-1">قيد الانتظار</th></tr></thead>
            <tbody>{outcomes.map((r) => <tr key={r.id} className="border-t border-line/10 text-center"><td className="p-1 text-right">{r.title}</td><td>{r.total}</td><td>{r.withPrediction}</td><td className="text-emerald">{r.yes}</td><td className="text-gold">{r.partial}</td><td className="text-danger">{r.no}</td><td>{r.unknown}</td><td>{r.pending}</td></tr>)}</tbody>
          </table>
        )}
        <div className="mt-2 flex gap-2"><button className="btn-ghost text-xs" onClick={() => go('requests')}><Hourglass className="ml-1 inline h-3.5 w-3.5" />طلباتي وسجل التجارب</button></div>
        <p className="mt-2 text-[11px] text-muted">الأعداد هنا لا تُثبت سبباً: قارن دائماً بأيام لم تجرّب فيها شيئاً، واحفظ ما لم يتحقق كما تحفظ ما تحقق.</p>
      </Card>
      <PeopleCard />
    </div>
  );
}
