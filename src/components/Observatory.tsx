// المرصد الشخصي اللحظي (أعلى الرئيسية) وبطاقة «ماذا يناسبني الآن؟».
// الساعة تتحدّث كل ثانية؛ الحسابات الأثقل تُعاد عند تغيّر الساعة الكوكبية أو الموقع أو التاريخ أو البيانات الشخصية.
import { useMemo } from 'react';
import { ChevronDown, Compass, MapPin, Sparkles, Sunrise, Sunset } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { useNow, fmtLeft, PlanetChip } from './AnalysisView';
import { calcOpts, placeOf } from '../lib/mytimes';
import { currentHour, personalPlanets, PLANETS } from '../lib/jafr';
import { hm, placeNow } from '../lib/solar';
import { MANSIONS, moonMansionNow } from '../lib/sky';
import { formatGregorian, formatHijri, formatTime } from '../lib/dates';
import { reduceDate } from '../lib/numerology';
import { digitReduce } from '../lib/abjad';
import { astroPart } from '../lib/triple';
import { CATEGORY, type CategoryId } from '../lib/requests';
import { guidanceNow, PLANET_DOMAIN, statedCount } from '../lib/guidance';
import { KIND_META, SOURCE } from '../lib/sources';
import type { RouteId } from './Layout';

const Tag = ({ k }: { k: keyof typeof KIND_META }) => <span className={`text-[10px] ${KIND_META[k].color}`}>[{KIND_META[k].label}]</span>;

/** الساعة الكوكبية الجارية (مشتركة بين المرصد والتوجيه) */
function useHourNow() {
  const { data } = useStore();
  const s = data.settings;
  const tick = useNow(1000);
  const place = placeOf(s);
  const pn = placeNow(place, new Date(tick));
  const cur = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
  return { tick, place, pn, cur, s };
}

export function Observatory({ go }: { go: (r: RouteId) => void }) {
  const { data, today } = useStore();
  const { tick, place, pn, cur, s } = useHourNow();
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const hourKey = `${pn.iso}-${cur.hour.index}`;
  const mansion = useMemo(() => moonMansionNow(new Date(tick)).index, [hourKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const dayNum = reduceDate(today);
  const P = PLANETS[cur.hour.planet];
  const N = cur.next ? PLANETS[cur.next.planet] : null;
  const secLeft = Math.max(0, Math.round(cur.minutesLeft * 60));
  const activeGoals = data.activeGoals.filter((g) => !g.done).length;
  return (
    <section className="card relative overflow-hidden" data-testid="observatory">
      <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-gold">المرصد الشخصي الآن</div>
          <div className="font-bold">{formatGregorian(today, { weekday: true })}</div>
          <div className="text-[12px] text-muted">{formatHijri(today)}</div>
          <div className="mt-1 flex items-center gap-1 text-[12px] text-muted" data-testid="obs-place"><MapPin className="h-3.5 w-3.5 text-gold" />{place.name}</div>
        </div>
        <div className="text-left" dir="ltr">
          <div className="font-display text-3xl font-bold tabular-nums gold-text" data-testid="obs-clock">{formatTime(s.timezone, new Date(tick))}</div>
          <div className="mt-1 flex justify-end gap-3 text-[12px] text-muted" data-testid="obs-sun">
            <span className="flex items-center gap-1"><Sunrise className="h-3.5 w-3.5 text-gold" />{hm(cur.pd.sunrise)}</span>
            <span className="flex items-center gap-1"><Sunset className="h-3.5 w-3.5 text-gold" />{hm(cur.pd.sunset)}</span>
          </div>
        </div>
      </div>

      <button onClick={() => go('times')} data-testid="now-strip" className="relative mt-3 flex w-full items-center gap-3 rounded-2xl border border-gold/25 bg-gold/5 p-3 text-right">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border font-display text-3xl" style={{ color: P.color, borderColor: `${P.color}55`, background: `${P.color}18` }}>{P.glyph}</span>
        <div className="min-w-0 flex-1" data-testid="obs-hour">
          <div className="text-[11px] text-muted">يوم {PLANETS[cur.pd.ruler].name} · الساعة {cur.hour.isDay ? 'النهارية' : 'الليلية'} {cur.hour.index}</div>
          <div className="font-bold">ساعة {P.name}{pp.list.includes(cur.hour.planet) && <span className="chip mr-2 border-gold/40 text-gold">ساعتك</span>}</div>
          <div className="text-[11px] text-muted" dir="ltr" style={{ textAlign: 'right' }}>{hm(cur.hour.start - cur.offset)} – {hm(cur.hour.end - cur.offset)}</div>
          <div className="text-[11px] text-muted" data-testid="hour-left">تتبقى {Math.max(1, Math.round(cur.minutesLeft))} دقيقة{N ? ` ثم ساعة ${N.name}` : ''}</div>
        </div>
        <div className="text-left">
          <div className="text-[10px] text-muted">التالية{N ? `: ${N.name}` : ''}</div>
          <div className="font-display text-xl text-gold" dir="ltr" data-testid="obs-countdown">{fmtLeft(secLeft)}</div>
        </div>
      </button>

      <div className="relative mt-3 grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-4">
        <div className="rounded-xl border border-line/15 p-2" data-testid="obs-mansion"><div className="text-muted">منزلة القمر</div><b>{MANSIONS[mansion]}</b></div>
        <div className="rounded-xl border border-line/15 p-2" data-testid="obs-personal"><div className="text-muted">عددك (الاسم + الأم)</div>{pp.reading ? <b>{pp.reading.total} ← {digitReduce(pp.reading.total).slice(1).join(' ← ')}</b> : <button className="text-gold underline" onClick={() => go('basma')}>أدخل اسمك</button>}</div>
        <div className="rounded-xl border border-line/15 p-2" data-testid="obs-daynum"><div className="text-muted">أرقام اليوم</div><b>{dayNum.steps.join(' ← ')}</b><span className="text-muted"> · يوم {Number(today.slice(8))}</span></div>
        <button className="rounded-xl border border-line/15 p-2 text-right" onClick={() => go('experiments')}><div className="text-muted">أهداف نشطة</div><b>{activeGoals}</b></button>
      </div>
      <p className="relative mt-2 text-[10px] text-muted">الأوقات والمواقع حساب فلكي لموقعك <Tag k="astro" />، والأعداد حساب <Tag k="math" />؛ ربطها بالأعمال موروث رمزي لا يضمن نتيجة.</p>
    </section>
  );
}

export function NowGuidance({ go, limit = 6 }: { go?: (r: RouteId) => void; limit?: number }) {
  const { data } = useStore();
  const { pn, cur, s, place, tick } = useHourNow();
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const goalCats = Array.from(new Set([...s.requests.goals, ...data.activeGoals.filter((g) => !g.done).map((g) => g.category)])) as CategoryId[];
  const items = guidanceNow(cur.hour.planet, cur.pd.ruler, { personal: pp.list, goals: goalCats });
  const hourKey = `${pn.iso}-${cur.hour.index}-${place.lat}-${place.lon}`;
  const first = items[0]?.activity.category ?? 'wealth';
  // شروط القمر العامة للاختيار تُحسب مرة لكل ساعة
  const moonChecks = useMemo(() => astroPart(first, place, s, tick, pp.list).checks.filter((c) => ['moon-sun', 'via', 'waxing', 'voc'].includes(c.id)), [hourKey, first]); // eslint-disable-line react-hooks/exhaustive-deps
  const secLeft = Math.max(0, Math.round(cur.minutesLeft * 60));
  const analyze = (text: string) => { sessionStorage.setItem('mp-ask-pending', text); go?.('requests'); };
  const P = PLANETS[cur.hour.planet];
  return (
    <Card title={<span data-testid="now-guidance-title">ماذا يناسبني الآن؟ · ساعة {P.name}</span>} icon={<Compass className="h-5 w-5" />}>
      <div data-testid="now-guidance">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
          <PlanetChip p={cur.hour.planet} /><span className="text-muted">{PLANET_DOMAIN[cur.hour.planet]}</span>
          <span className="mr-auto font-display text-gold" dir="ltr">{fmtLeft(secLeft)}</span>
        </div>
        <ul className="space-y-2">
          {items.slice(0, limit).map((it) => {
            const c = CATEGORY[it.activity.category];
            const dua = c.duas[0];
            const count = dua ? statedCount(dua.text, dua.source) : null;
            return (
              <li key={it.activity.id} className={`rounded-xl border p-2 ${it.strength === 3 ? 'border-gold/40 bg-gold/5' : 'border-line/15'}`} data-testid="guidance-item">
                <details>
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <b>{it.activity.title}</b>{it.goal && <span className="chip mr-1 border-gold/40 text-[10px] text-gold">هدفك</span>}
                      <span className="block text-[12px] text-emerald">{it.activity.action}</span>
                    </span>
                    <span className="text-[10px] text-muted">{it.strength === 3 ? 'دليل أول' : it.strength === 2 ? 'دليل ثانٍ' : 'حاكم اليوم'}</span>
                    <ChevronDown className="h-4 w-4 text-muted" />
                  </summary>
                  <div className="mt-2 space-y-1 text-[12px]" data-testid="guidance-details">
                    <div><span className="text-muted">السبب:</span> {it.reasons.join('؛ ')} <Tag k="heritage" /></div>
                    <div><span className="text-muted">الكواكب:</span> {it.activity.planets.map((p) => PLANETS[p].name).join('، ')}</div>
                    <div><span className="text-muted">الحساب الجفري:</span> {pp.reading ? `عددك ${pp.reading.total}` : 'لم يُدخل اسمك'} — لا توجد قاعدة موثقة تربط العدد الشخصي بهذا النشاط، فيُعرض حساباً فقط.</div>
                    <div><span className="text-muted">شروط الاختيار العامة (القمر):</span> {moonChecks.map((x) => `${x.ok ? '✓' : '✗'} ${x.label}`).join('؛ ')}</div>
                    <div><span className="text-muted">الوقت المتبقي:</span> <span dir="ltr">{fmtLeft(secLeft)}</span></div>
                    {dua && <div className="font-display leading-loose">{dua.text} <span className="text-[11px] text-gold">— {dua.source}</span> <span className="text-[11px] text-muted">· {count ? `العدد الوارد: ${count}` : 'لم يرد عدد محدد في المصدر'}</span></div>}
                    <div className="text-[11px] text-muted">المراجع: {c.sourceIds.map((id) => SOURCE[id]?.title.split(':')[0]).filter(Boolean).join('، ')} — لم تُراجَع الصفحة.</div>
                    {go && <button className="btn-ghost mt-1 min-h-[40px] px-3 text-xs" onClick={() => analyze(`أريد ${it.activity.title}`)}><Sparkles className="ml-1 inline h-3.5 w-3.5" />تحليل كامل</button>}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[10px] text-muted">النسبة بين الكوكب والنشاط من كتب الأحكام (البيروني، أبو معشر) اجتهاداً موروثاً؛ لا توجد ساعة سيئة لعمل الخير، ولا تغني عن القرار العملي.</p>
      </div>
    </Card>
  );
}
