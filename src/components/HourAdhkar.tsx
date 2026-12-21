// «أذكار الساعة وأدعيتها»: أذكار الوقت الشرعي الآن + أدعية الأغراض المنسوبة إلى كوكب الساعة (بمخرّجها) + التصريح بأنه لا نص يخص الكوكب.
// يُحسب كل دقيقة؛ العدّ التنازلي كل ثانية.
import { useMemo } from 'react';
import { HandHeart } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { fmtLeft, fmtT, useNow } from './AnalysisView';
import { calcOpts, dayMoments, placeOf } from '../lib/mytimes';
import { currentHour, PLANETS } from '../lib/jafr';
import { placeNow } from '../lib/solar';
import { addDays } from '../lib/dates';
import { HOUR_ADHKAR_NOTE, hourAdhkar, SLOT_LABEL, SLOT_PROOF, timeSlot } from '../lib/hourAdhkar';

export default function HourAdhkar({ compact = false, onOpen }: { compact?: boolean; onOpen?: () => void }) {
  const { data } = useStore();
  const s = data.settings;
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const place = placeOf(s);
  const v = useMemo(() => {
    const pn = placeNow(place, new Date(minute));
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const hEnd = minute + (ch.hour.end - pn.minutes - ch.offset) * 60000;
    const slot = timeSlot(dayMoments(pn.iso, place, s), pn.minutes, dayMoments(addDays(pn.iso, -1), place, s));
    return { ch, hEnd, ...hourAdhkar(ch.hour.planet, slot) };
  }, [minute, place.lat, place.lon, place.tz, s.myTimes.fajrAngle, s.myTimes.ishaAngle]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = v.ch.hour.planet;
  const duas = compact ? [...v.duas.filter((d) => d.primary), ...v.duas.filter((d) => !d.primary)].slice(0, 2) : v.duas;
  const tAdhkar = compact ? v.timeAdhkar.slice(0, 2) : v.timeAdhkar;
  return (
    <Card title={<span data-testid="hour-adhkar-title">أذكار الساعة وأدعيتها</span>} icon={<HandHeart className="h-5 w-5" />}>
      <div className="space-y-3 text-[13px]" data-testid="hour-adhkar">
        <div>الساعة الآن لـ<b data-testid="hour-adhkar-planet">{PLANETS[p].name}</b> · تنتهي <span dir="ltr">{fmtT(v.hEnd, place.tz)}</span> بعد <b className="font-display text-gold" dir="ltr">{fmtLeft(Math.max(0, Math.round((v.hEnd - tick) / 1000)))}</b></div>

        <section data-testid="hour-adhkar-time">
          <h3 className="text-sm font-bold text-gold">١) ذكر الوقت: <span data-testid="hour-adhkar-slot">{SLOT_LABEL[v.slot]}</span></h3>
          <p className="text-[11px] text-muted">{SLOT_PROOF[v.slot]}</p>
          <ul className="mt-1 space-y-1.5">
            {tAdhkar.map((d) => (
              <li key={d.id} className="rounded-xl border border-line/60 p-2" data-testid="hour-dhikr">
                <div className="font-display leading-relaxed">{d.text}</div>
                <div className="text-[11px] text-muted">{d.target > 1 ? `${d.target} مرات (العدد الوارد)` : 'مرة'} · {d.when} · {d.source}</div>
              </li>
            ))}
          </ul>
        </section>

        <section data-testid="hour-adhkar-duas">
          <h3 className="text-sm font-bold text-gold">٢) أدعية لأغراض {PLANETS[p].name}</h3>
          <p className="text-[11px] text-muted">الأغراض المنسوبة إلى {PLANETS[p].name} في اصطلاح أهل الأحكام: {v.purposes.map((x) => x.cat.title + (x.primary ? ' (دليله الأول)' : '')).join('، ') || '—'}. الدعاء ثابت بمخرّجه لمعناه، لا لأجل الكوكب.</p>
          <ul className="mt-1 space-y-1.5">
            {duas.map((d) => (
              <li key={d.text} className="rounded-xl border border-line/60 p-2" data-testid="hour-dua">
                <div className="font-display leading-relaxed">{d.text}</div>
                <div className="text-[11px] text-muted">{d.source} · لـ{d.cat.title}</div>
              </li>
            ))}
          </ul>
          {!compact && v.names.length > 0 && <p className="mt-1 text-[12px]" data-testid="hour-names">أسماء حسنى مناسبة بالمعنى (يُدعى بها بلا عدد مخصوص): {v.names.map((n) => `يا ${n}`).join('، ')}</p>}
        </section>

        <p className="rounded-xl border border-gold/30 bg-gold/5 p-2 text-[11px]" data-testid="hour-adhkar-note">٣) {HOUR_ADHKAR_NOTE}</p>
        {compact && onOpen && <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onOpen} data-testid="hour-adhkar-open">كل أذكار الساعة</button>}
      </div>
    </Card>
  );
}
