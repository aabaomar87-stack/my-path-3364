// «وردك الآن»: بطاقة الساعة الكوكبية الحالية بوردها ودعائها، تتحدث تلقائياً عند انتقال الساعة. ومكوّنات مشتركة لصفحة «الساعات».
import { useMemo } from 'react';
import { useStore } from '../store/AppStore';
import { fmtLeft, useNow } from './AnalysisView';
import { HourNameMatch } from './NameMatch';
import { calcOpts, placeOf } from '../lib/mytimes';
import { placeNow } from '../lib/solar';
import { currentHour, PLANETS } from '../lib/jafr';
import { weekday } from '../lib/dates';
import { classify, CATEGORY, type CategoryId } from '../lib/requests';
import { readSlot, slotAt, textUse } from '../lib/hourKB';
import { COMPOSED_NOTE, EVIDENCE, hourCard, PLANET_LIB, PLANET_LIB_NOTE, type Evidence, type HourCard } from '../lib/duaEngine';
import type { RouteId } from './Layout';
import { kashfAt, KASHF_NOTE } from '../lib/kashf';
import { birthPlaceOf } from '../lib/mytimes';
import { computeBasma } from '../lib/basma';
import type { Planet } from '../lib/jafr';

/** كوكبا يوم الميلاد وساعته من الملف الشخصي فقط (صلة حسابية؛ القاعدة 22) */
export function useBirthPlanets(): { day: Planet | null; hour: Planet | null; uncertain: boolean } {
  const { data } = useStore();
  const s = data.settings; const mt = s.myTimes;
  const bp = birthPlaceOf(s);
  return useMemo(() => {
    if (!s.birthDate) return { day: null, hour: null, uncertain: false };
    const b = computeBasma({ name: mt.profileName, mother: mt.profileMother, birthDate: s.birthDate, birthTime: mt.birthTime, place: bp, abjad: mt.abjad });
    return { day: b.dayRuler, hour: b.hasTime && b.hour ? b.hour.hour.planet : null, uncertain: b.hourUncertain };
  }, [s.birthDate, mt.birthTime, bp, mt.profileName, mt.profileMother, mt.abjad]); // eslint-disable-line react-hooks/exhaustive-deps
}

export const BIRTH_NOTE = 'صلة حسابية بيوم ميلادك وساعته؛ لم يجعلها البوني ولا الأدهمي سبباً لزيادة منفعة الساعة، ولا قاعدة موثقة تربط الورد بتاريخ الميلاد.';

export function BirthLink({ planet }: { planet: Planet }) {
  const b = useBirthPlanets();
  const tags = [b.day === planet ? 'كوكب يوم ميلادك' : '', b.hour === planet ? `كوكب ساعة ميلادك${b.uncertain ? ' (قرب حد ساعتين)' : ''}` : ''].filter(Boolean);
  if (!tags.length) return null;
  return <span className="rounded-full border border-sky-400/40 px-2 text-[11px] text-sky-300" title={BIRTH_NOTE} data-testid="birth-link">{tags.join(' · ')}</span>;
}

export const Badge = ({ e }: { e: Evidence }) => <span className={`inline-block rounded-full border px-1.5 text-[10px] ${EVIDENCE[e].cls}`} data-testid="evidence">{EVIDENCE[e].label}</span>;

/** أبواب الأهداف النشطة والطلبات النشطة */
export function useGoalCats(): CategoryId[] {
  const { data } = useStore();
  return useMemo(() => {
    const s = new Set<CategoryId>();
    for (const g of data.activeGoals) if (!g.done && CATEGORY[g.category as CategoryId]) s.add(g.category as CategoryId);
    for (const w of data.wishes) if (w.status === 'active') classify(w.text).categories.forEach((c) => s.add(c));
    return [...s];
  }, [data.activeGoals, data.wishes]);
}

const fmtMin = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

/** عرض بطاقة موضع من المواضع الـ168 */
export function HourCardView({ c, compact }: { c: HourCard; compact?: boolean }) {
  return (
    <div className="space-y-2 text-[13px]" data-testid="hour-card">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span>اليوم: <b>{c.day}</b> ({c.label})</span>
        <span>حاكم اليوم: <b>{PLANETS[c.dayRuler].glyph} {PLANETS[c.dayRuler].name}</b></span>
        <span>حاكم الساعة: <b className="text-gold">{PLANETS[c.planet].glyph} {PLANETS[c.planet].name}</b> ({c.isDay ? 'نهارية' : 'ليلية'} {c.ordinal})</span>
      </div>
      <div><Badge e="heritage" /> الغرض التراثي: <b>{c.purposes}</b> <span className="text-[11px] text-muted">— {c.status}</span></div>
      {!compact && c.sourceTexts.map((t, i) => (
        <blockquote key={i} className="border-r-2 border-gold/50 pr-2 text-[12px]" data-testid="hour-card-source">«{t.text}» <span className="text-muted">— {t.src}، ص{t.page}</span>{textUse(t.text).kind && <span className="block text-[11px] text-amber-400" data-testid="hour-card-use">{textUse(t.text).note}</span>}</blockquote>
      ))}
      <div><Badge e="symbolic" /> الأسماء المناسبة بالمعنى: {c.names.map((n) => <span key={n.name} className="ml-2"><b className="text-gold">يا {n.name}</b> <span className="text-[11px] text-muted">({n.purpose || n.meaning}، {n.bare})</span></span>)}</div>
      <div className="rounded-xl border border-amber-400/30 p-2" data-testid="hour-card-dua">
        <div className="mb-1"><Badge e="composed" /> الدعاء الشخصي</div>
        {c.dua.map((p, i) => <p key={i} className="leading-7">{p.text}{p.why && <span className="block text-[10px] text-muted">{p.why}</span>}</p>)}
      </div>
      {kashfAt(c.wd, c.index).map((d) => (
        <div key={d.id} className="rounded-xl border border-gold/40 p-2" data-testid="hour-card-kashf">
          <div className="mb-1"><Badge e="heritage" /> دعاء هذه الساعة عند المنذري («كشف الأسرار» ج3 ص{d.page}): {d.stated}</div>
          <p className="font-display leading-loose">«{d.opening}»</p>
          <div className="text-[12px]">{d.count ? <b>{d.count} مرة</b> : 'بلا عدد في النص'}{d.prep ? ` · ${d.prep}` : ''} · الأثر عند المؤلف: {d.claim}</div>
          {!compact && d.verse && <div className="text-[11px]">ويناسبه: {d.verse}</div>}
          {d.mismatch && <div className="text-[11px] text-amber-400">{d.mismatch}</div>}
          {!compact && <div className="text-[10px] text-muted">{KASHF_NOTE}</div>}
        </div>
      ))}
      <div className="text-[11px] text-muted">العدد: {kashfAt(c.wd, c.index).some((d) => d.count) ? 'العدد المنصوص هو لدعاء المنذري أعلاه وحده؛ لا عدد للأسماء' : c.count}. {!compact && c.conjunction}</div>
    </div>
  );
}

/** بطاقة الرئيسية */
export default function HourWird({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const goals = useGoalCats();
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000);
  const place = placeOf(s);
  const v = useMemo(() => {
    const pn = placeNow(place, new Date(minute * 60000));
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const wd = weekday(ch.pd.date);
    const endMs = minute * 60000 + (ch.hour.end - (pn.minutes + ch.offset)) * 60000;
    return { ch, wd, card: hourCard(wd, ch.hour.index, goals), r: readSlot(slotAt(wd, ch.hour.index)), endMs };
  }, [minute, place.lat, place.lon, place.tz, s.myTimes.fajrAngle, s.myTimes.ishaAngle, goals.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(0, Math.round((v.endMs - tick) / 1000));
  const lib = PLANET_LIB[v.card.planet];
  return (
    <section className="card space-y-2" data-testid="home-hour-wird">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="card-title"><span className="text-gold">{PLANETS[v.card.planet].glyph}</span> وردك الآن — ساعة {PLANETS[v.card.planet].name}</h2>
        <span className="text-[12px] text-muted">{fmtMin(v.ch.hour.start)}–{fmtMin(v.ch.hour.end)} · تنتهي بعد <b className="tabular-nums text-gold" data-testid="home-hour-wird-left">{fmtLeft(left)}</b></span>
      </div>
      <p className="text-[12px]"><Badge e="symbolic" /> مكتبة الكوكب: {lib.purposes} — {lib.names.map((n) => `يا ${n}`).join(' ')}. <span className="text-muted">{PLANET_LIB_NOTE}</span></p>
      <BirthLink planet={v.card.planet} />
      <HourCardView c={v.card} compact />
      <div className="rounded-xl border border-sky-400/30 p-2 text-[12px]"><Badge e="calc" /> <HourNameMatch cats={v.r.specific.length ? v.r.specific : v.r.planetGeneral} planet={v.card.planet} /></div>
      <p className="text-[10px] text-muted">{COMPOSED_NOTE}</p>
      <button className="btn-ghost min-h-[44px] px-4 text-xs" onClick={() => go('hours')} data-testid="home-hour-wird-open">جدول الساعات كاملاً</button>
    </section>
  );
}
