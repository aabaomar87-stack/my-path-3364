// «الساعات»: جدول الساعات الكوكبية الأربع والعشرين ليوم مختار، من الشروق إلى شروق اليوم التالي، وبطاقة كل ساعة (المصدر والأسماء والدعاء).
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, PageHeader } from '../components/ui';
import { fmtLeft, useNow } from '../components/AnalysisView';
import { Badge, BIRTH_NOTE, BirthLink, HourCardView, useBirthPlanets, useGoalCats } from '../components/HourWird';
import { calcOpts, placeOf } from '../lib/mytimes';
import { absTime, placeNow } from '../lib/solar';
import { addDays, formatGregorian, formatHijri } from '../lib/dates';
import { CHALDEAN, PLANETS } from '../lib/jafr';
import { readSlot, slotAt, WEEKDAY_AR } from '../lib/hourKB';
import { CONJUNCTION_NOTE, dayTable, hourCard, PLANET_LIB } from '../lib/duaEngine';

const fmtMin = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

export default function Hours() {
  const { data, today } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const goals = useGoalCats();
  const birth = useBirthPlanets();
  const [date, setDate] = useState(today);
  const [open, setOpen] = useState<number | null>(null);
  const tick = useNow(1000);
  const t = useMemo(() => dayTable(date, place, calcOpts(s)), [date, place.lat, place.lon, place.tz, s.myTimes.fajrAngle, s.myTimes.ishaAngle]); // eslint-disable-line react-hooks/exhaustive-deps
  const abs = (m: number) => absTime(date, m, place.tz);
  const curIdx = t.hours.findIndex((h) => tick >= abs(h.start) && tick < abs(h.end));
  const pn = placeNow(place, new Date(tick));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="الساعات الكوكبية" title="جدول الساعات"
        subtitle="الساعة النهارية = (الغروب − الشروق) ÷ 12، والليلية = (شروق اليوم التالي − الغروب) ÷ 12، بالترتيب الكلداني: زحل، المشتري، المريخ، الشمس، الزهرة، عطارد، القمر. الأولى لحاكم اليوم، وما بعد منتصف الليل إلى الشروق من ليلة اليوم نفسه." />
      <Card>
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <button className="icon-btn" aria-label="اليوم السابق" onClick={() => setDate(addDays(date, -1))} data-testid="hours-prev"><ChevronRight className="h-5 w-5" /></button>
          <input type="date" className="input w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="التاريخ" data-testid="hours-date" />
          <button className="icon-btn" aria-label="اليوم التالي" onClick={() => setDate(addDays(date, 1))} data-testid="hours-next"><ChevronLeft className="h-5 w-5" /></button>
          {date !== today && <button className="btn-ghost min-h-[40px] px-3 text-xs" onClick={() => setDate(today)}>اليوم</button>}
        </div>
        <div className="mt-2 grid gap-1 text-[12px] sm:grid-cols-2" data-testid="hours-head">
          <div>{WEEKDAY_AR[t.wd]} {formatGregorian(date)} · {formatHijri(date)}</div>
          <div>الموقع: {place.name} ({place.lat.toFixed(2)}، {place.lon.toFixed(2)}) · الوقت الآن {fmtMin(pn.minutes)}</div>
          <div>حاكم اليوم: <b className="text-gold">{PLANETS[t.ruler].glyph} {PLANETS[t.ruler].name}</b></div>
          <div>الشروق {fmtMin(t.sunrise)} · الغروب {fmtMin(t.sunset)} · النهارية {t.dayHour.toFixed(1)} د · الليلية {t.nightHour.toFixed(1)} د</div>
        </div>
      </Card>

      <div className="space-y-2" data-testid="hours-table">
        {t.hours.map((h, i) => {
          const r = readSlot(slotAt(t.wd, h.index));
          const cur = i === curIdx;
          return (
            <div key={h.index} className={`card p-0 ${cur ? 'border-gold shadow-gold' : ''}`} data-testid="hours-row">
              <button className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-3 text-right text-[13px]" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span className="w-8 tabular-nums text-muted">{h.index}</span>
                <span className="tabular-nums" dir="ltr">{fmtMin(h.start)}–{fmtMin(h.end)}</span>
                <b className="text-gold" data-testid="hours-planet">{PLANETS[h.planet].glyph} {PLANETS[h.planet].name}</b>
                <span className="text-[11px] text-muted">{h.isDay ? 'نهار' : 'ليل'}</span>
                <BirthLink planet={h.planet} />
                <span className="min-w-0 flex-1 truncate text-[12px]">{r.specific.length ? `${r.specific.length} غرض بنص المصدر` : r.general ? 'عموم الخير' : PLANET_LIB[h.planet].purposes}</span>
                {cur && <span className="rounded-full bg-gold/20 px-2 text-[11px] text-gold" data-testid="hours-current">الآن · {fmtLeft(Math.max(0, Math.round((abs(h.end) - tick) / 1000)))}</span>}
              </button>
              {open === i && <div className="border-t border-line/30 p-3"><HourCardView c={hourCard(t.wd, h.index, goals)} /></div>}
            </div>
          );
        })}
      </div>
      <Card>
        <div className="space-y-1 text-[11px] text-muted" data-testid="hours-notes">
          <p><Badge e="calc" /> الأوقات محسوبة من موقعك بمعادلات الشمس (NOAA)، لا ساعات ثابتة.</p>
          <p><Badge e="heritage" /> الأغراض من نص البوني (ص20–22) والأدهمي (ص575–581) لهذه الساعة بعينها؛ وحيث لا نص يُقال ذلك.</p>
          <p>{CONJUNCTION_NOTE}</p>
          <p data-testid="hours-birth"><Badge e="calc" /> {birth.day ? `يوم ميلادك: ${PLANETS[birth.day].name}${birth.hour ? `، وساعته: ${PLANETS[birth.hour].name}` : '، وساعته تحتاج وقت الميلاد'}. تُعلَّم ساعاتهما في الجدول. ` : 'أدخل تاريخ ميلادك في الملف الشخصي لتُعلَّم ساعات كوكبي يوم ميلادك وساعته. '}{BIRTH_NOTE}</p>
          <p>الترتيب الكلداني المعتمد: {CHALDEAN.map((p) => PLANETS[p].name).join('، ')}.</p>
        </div>
      </Card>
    </div>
  );
}
