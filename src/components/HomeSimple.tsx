// الرئيسية المبسطة: الساعة الكوكبية الآن، أذكار الساعة وأدعيتها، وخانة «طلباتي». بقية الأقسام خلف زر يُتذكّر اختياره.
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Send } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { fmtLeft, fmtT, useNow } from './AnalysisView';
import HourAdhkar from './HourAdhkar';
import { calcOpts, placeOf } from '../lib/mytimes';
import { currentHour, PLANETS } from '../lib/jafr';
import { placeNow } from '../lib/solar';
import { formatGregorian, formatHijri } from '../lib/dates';
import type { RouteId } from './Layout';

export const WISH_TEXT_KEY = 'mp-wish-text';

export function HourNow() {
  const { data } = useStore();
  const s = data.settings;
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const place = placeOf(s);
  const v = useMemo(() => {
    const pn = placeNow(place, new Date(minute));
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const start = minute - (pn.minutes + ch.offset - ch.hour.start) * 60000;
    const end = start + (ch.hour.end - ch.hour.start) * 60000;
    return { pn, ch, start, end };
  }, [minute, place.lat, place.lon, place.tz, s.myTimes.fajrAngle, s.myTimes.ishaAngle]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = PLANETS[v.ch.hour.planet];
  const idx = v.ch.pd.hours.indexOf(v.ch.hour);
  const left = Math.max(0, Math.round((v.end - tick) / 1000));
  return (
    <section className="card relative overflow-hidden border-gold/50" data-testid="hour-now">
      <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 font-display text-4xl" style={{ borderColor: p.color, color: p.color }} aria-hidden>{p.glyph}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] text-muted">الساعة الكوكبية الآن · {v.ch.hour.isDay ? 'نهارية' : 'ليلية'} {idx >= 0 ? `(${(idx % 12) + 1} من 12)` : ''}</div>
          <h1 className="font-display text-3xl font-bold" data-testid="hour-now-planet">ساعة {p.name}</h1>
          <div className="text-sm"><span dir="ltr">{fmtT(v.start, place.tz)}–{fmtT(v.end, place.tz)}</span> · تنتهي بعد <b className="font-display text-gold tabular-nums" dir="ltr" data-testid="hour-now-left">{fmtLeft(left)}</b></div>
        </div>
      </div>
      <div className="relative mt-3 space-y-1 text-[13px]">
        <div>{p.traditional} <span className="text-[11px] text-muted">(ما ينسبه أهل الأحكام)</span></div>
        <div className="text-muted">اقتراح عملي: {p.practical}</div>
        <div className="text-[12px] text-muted" data-testid="hour-now-meta">اليوم لـ{PLANETS[v.ch.pd.ruler].name}{v.ch.next ? ` · التالية: ساعة ${PLANETS[v.ch.next.planet].name}` : ''} · {formatGregorian(v.pn.iso, { weekday: true })} · {formatHijri(v.pn.iso)} · {place.name}</div>
      </div>
    </section>
  );
}

export function WishBox({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const active = data.wishes.filter((w) => w.status === 'active').length;
  const send = () => { if (!q.trim()) return; sessionStorage.setItem(WISH_TEXT_KEY, q.trim()); go('wishes'); };
  return (
    <form className="card space-y-2" data-testid="home-wish" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <label className="block font-bold text-gold" htmlFor="home-wish-input">طلباتي</label>
      <div className="flex gap-2">
        <input id="home-wish-input" aria-label="ماذا تريد اليوم" enterKeyHint="send" className="input min-w-0 flex-1" placeholder="اكتب طلبك: أبغى الرزق يزيد، الصلح مع أخي…" value={q} onChange={(e) => setQ(e.target.value)}
          onFocus={(e) => { const el = e.currentTarget; window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); }} />
        <button className="btn-gold min-h-[44px] shrink-0 px-4" type="submit" data-testid="home-wish-send"><Send className="ml-1 inline h-4 w-4" />اعرض</button>
      </div>
      {active > 0 && <button type="button" className="text-[12px] text-gold underline" onClick={() => go('wishes')} data-testid="home-wish-active">طلباتك النشطة: {active}</button>}
    </form>
  );
}

export default function HomeSimple({ go }: { go: (r: RouteId) => void }) {
  const { data, setSettings } = useStore();
  const full = !!data.settings.homeFull;
  return (
    <>
      <HourNow />
      <HourAdhkar compact onOpen={() => go('adhkar')} />
      <WishBox go={go} />
      <button className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-line/40 text-sm text-muted" onClick={() => setSettings({ homeFull: !full })} data-testid="home-more" aria-expanded={full}>
        {full ? <><ChevronUp className="h-4 w-4" />إخفاء بقية أقسام الرئيسية</> : <><ChevronDown className="h-4 w-4" />بقية أقسام الرئيسية (المرصد، الأهداف، غاية الحكيم، الإنجاز…)</>}
      </button>
    </>
  );
}
