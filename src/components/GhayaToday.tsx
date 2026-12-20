// بطاقة «غاية الحكيم — المنافع اليوم»: اليوم والساعة الكوكبية والمنزلة، وما يذكره الكتاب للمنزلة الحالية من الأغراض النافعة، والتوقيت التالي مع العدّ.
// لا يُعرض فيها طلسم ولا دخنة ولا غرض ضار. الحساب يُعاد كل دقيقة، والعدّ كل ثانية.
import { useMemo } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { dayLabel, fmtLeft, fmtT, useNow } from './AnalysisView';
import { calcOpts, placeOf } from '../lib/mytimes';
import { currentHour, PLANETS } from '../lib/jafr';
import { placeNow } from '../lib/solar';
import { currentSky, isDayAt, MANSIONS, mansionVisits } from '../lib/sky';
import { formatGregorian, formatHijri } from '../lib/dates';
import { GHAYA_MANSIONS, GHAYA_PLANETS, moonChecks, scanUrl } from '../lib/ghaya';

export function useGhayaNow(minute: number) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  return useMemo(() => {
    const now = new Date(minute);
    const pn = placeNow(place, now);
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const hStart = minute - (pn.minutes + ch.offset - ch.hour.start) * 60000;
    const hEnd = hStart + (ch.hour.end - ch.hour.start) * 60000;
    const sky = currentSky(now, place);
    const idx = sky.moonMansion;
    const cur = mansionVisits(idx, now, 1)[0];
    const nextIdx = (idx + 1) % 28;
    // أقرب منزلة قادمة فيها غرض نافع مذكور
    let next = nextIdx;
    for (let k = 1; k <= 28; k++) { const j = (idx + k) % 28; if (GHAYA_MANSIONS[j].good.length) { next = j; break; } }
    const nv = mansionVisits(next, now, 1)[0];
    return { place, pn, ch, hStart, hEnd, sky, idx, cur, next, nv, checks: moonChecks(sky.planets, sky.asc, isDayAt(now, place)) };
  }, [minute, place.lat, place.lon, place.tz, s.myTimes.fajrAngle, s.myTimes.ishaAngle]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function GhayaToday({ onOpen, onSearch }: { onOpen: () => void; onSearch: () => void }) {
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const g = useGhayaNow(minute);
  const m = GHAYA_MANSIONS[g.idx];
  const hp = g.ch.hour.planet;
  const okCount = g.checks.filter((c) => c.ok).length;
  return (
    <Card title={<span data-testid="ghaya-today-title">غاية الحكيم — المنافع اليوم</span>} icon={<BookOpen className="h-5 w-5" />}>
      <div className="space-y-1.5 text-[13px]" data-testid="ghaya-today">
        <div className="text-[11px] text-muted">{formatGregorian(g.pn.iso, { weekday: true })} · {formatHijri(g.pn.iso)} · <span dir="ltr">{fmtT(tick, g.place.tz)}</span> · {g.place.name}</div>
        <div>اليوم لـ<b>{PLANETS[g.ch.pd.ruler].name}</b> · الساعة لـ<b data-testid="ghaya-today-hour">{PLANETS[hp].name}</b> <span dir="ltr" className="text-[11px]">{fmtT(g.hStart, g.place.tz)}–{fmtT(g.hEnd, g.place.tz)}</span> · تنتهي بعد <b className="font-display text-gold" dir="ltr">{fmtLeft(Math.max(0, Math.round((g.hEnd - tick) / 1000)))}</b></div>
        <div>القمر في منزلة <b data-testid="ghaya-today-mansion">{MANSIONS[g.idx]}</b>{m.nature ? ` («${m.nature}» عنده)` : ''}{g.cur && <> حتى <span dir="ltr">{fmtT(g.cur.end.getTime(), g.place.tz)}</span> {dayLabel(g.cur.end.getTime(), g.place.tz, tick)}</>}</div>
        <div data-testid="ghaya-today-benefits"><span className="text-[11px] text-muted">ما يذكره الكتاب لهذه المنزلة من المنافع: </span>
          {m.good.length ? m.good.join('، ') : 'لا يذكر لها غرضاً نافعاً (وأغراضها الضارة لا تُعرض).'}</div>
        <div className="text-[12px]"><span className="text-[11px] text-muted">ساعة {PLANETS[hp].name} في صفة الكتاب: </span>«{GHAYA_PLANETS[hp].power}»</div>
        <div className="text-[12px]">شروط القمر عنده الآن: {okCount} من {g.checks.length} متحققة {g.checks.map((c) => <span key={c.id} className={c.ok ? 'text-emerald' : 'text-muted'} title={c.detail}> {c.ok ? '✓' : '✗'}</span>)}</div>
        {g.nv && g.next !== g.idx && (
          <div className="text-[12px]" data-testid="ghaya-today-next">التوقيت التالي: منزلة <b>{MANSIONS[g.next]}</b> ({GHAYA_MANSIONS[g.next].good.slice(0, 2).join('، ')}) من <span dir="ltr">{fmtT(g.nv.start.getTime(), g.place.tz)}</span> {dayLabel(g.nv.start.getTime(), g.place.tz, tick)} · بعد <b className="font-display text-gold" dir="ltr">{fmtLeft(Math.max(0, Math.round((g.nv.start.getTime() - tick) / 1000)))}</b></div>
        )}
        <p className="text-[10px] text-muted">معتقد تراثي منقول عن «أهل الهند» في الكتاب، لا تنبؤ ولا وعد.</p>
        <div className="flex flex-wrap gap-1.5">
          <a className="btn-ghost min-h-[44px] px-3 text-xs" href={scanUrl(m.image)} target="_blank" rel="noreferrer" data-testid="ghaya-today-scan"><ExternalLink className="ml-1 inline h-4 w-4" />النص الأصلي</a>
          <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={onOpen} data-testid="ghaya-today-open">التفاصيل</button>
          <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onSearch} data-testid="ghaya-today-search"><Search className="ml-1 inline h-4 w-4" />ابحث عن غرض آخر</button>
        </div>
      </div>
    </Card>
  );
}
