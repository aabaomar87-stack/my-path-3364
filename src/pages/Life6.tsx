import { useState } from 'react';
import { Leaf, Radar as RadarIcon, Scale, ChevronRight, ChevronLeft } from 'lucide-react';
import { Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { TimerCard } from '../components/TimerCard';
import { Card, PageHeader, ScoreSlider } from '../components/ui';
import { LIFE_AREA_META } from '../lib/constants';
import { uid } from '../lib/crypto';
import { addDays, formatGregorian, formatHijri, minutesLabel } from '../lib/dates';
import { averageRatings, meditationSeconds, ratingFor, ratingsInRange } from '../lib/stats';
import { LIFE_AREAS, type DailyRating, type LifeArea } from '../lib/types';

const EMPTY: Record<LifeArea, number> = { spiritual: 5, health: 5, family: 5, social: 5, career: 5, mental: 5 };

export const tooltipStyle = {
  contentStyle: { background: 'rgb(var(--surface))', border: '1px solid rgb(var(--gold) / .3)', borderRadius: 12, direction: 'rtl' as const, fontFamily: 'Tajawal', fontSize: 12 },
  labelStyle: { color: 'rgb(var(--ink))', fontWeight: 700 },
  itemStyle: { color: 'rgb(var(--ink))' }
};

export default function Life6() {
  const { data, update, today } = useStore();
  const toast = useToast();
  const [date, setDate] = useState(today);
  const existing = ratingFor(data, date);
  const scores = existing?.scores ?? EMPTY;

  const setScore = (area: LifeArea, v: number) => {
    update('ratings', (l) => {
      const cur = l.find((r) => r.date === date);
      const next: DailyRating = { date, scores: { ...(cur?.scores ?? EMPTY), [area]: v }, note: cur?.note, updatedAt: Date.now() };
      return cur ? l.map((r) => (r.date === date ? next : r)) : [...l, next];
    });
  };
  const saveAll = () => {
    if (!existing) update('ratings', (l) => [...l, { date, scores: { ...EMPTY }, updatedAt: Date.now() }]);
    toast({ kind: 'success', title: 'تم حفظ تقييم اليوم' });
  };
  const setNote = (note: string) => update('ratings', (l) => {
    const cur = l.find((r) => r.date === date);
    const next: DailyRating = { date, scores: cur?.scores ?? { ...EMPTY }, note, updatedAt: Date.now() };
    return cur ? l.map((r) => (r.date === date ? next : r)) : [...l, next];
  });

  const week = averageRatings(ratingsInRange(data, addDays(today, -6), today));
  const month = averageRatings(ratingsInRange(data, addDays(today, -29), today));
  const hasWeek = ratingsInRange(data, addDays(today, -6), today).length > 0;
  const radarData = LIFE_AREAS.map((a) => ({ area: LIFE_AREA_META[a].label, selected: existing ? scores[a] : 0, week: week[a], month: month[a] }));
  const total = LIFE_AREAS.reduce((s, a) => s + scores[a], 0);
  const lowest = LIFE_AREAS.reduce((m, a) => (scores[a] < scores[m] ? a : m), LIFE_AREAS[0]);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="رقم الحياة · 6" title="التوازن الشخصي والأسري والاجتماعي" subtitle="قيّم مجالات حياتك الستة يومياً من 10، وخصص 6 دقائق للتأمل ومراجعة الذات والتخطيط الصباحي." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TimerCard id="meditation" title="6 دقائق تأمل وتخطيط" icon={<Leaf className="h-5 w-5" />} minutes={data.settings.meditationMinutes}
          doneSeconds={meditationSeconds(data, today)} targetSeconds={data.settings.meditationMinutes * 60} color="rgb(var(--emerald))"
          onSession={(seconds, completed) => {
            update('sessions', (l) => [...l, { id: uid(), type: 'meditation', date: today, seconds, completed, createdAt: Date.now() }]);
            toast({ kind: 'success', title: completed ? 'جلسة تأمل مكتملة' : 'تم حفظ الجلسة', body: minutesLabel(seconds) });
          }}
          note={<>اقتراح: دقيقتان تنفّس هادئ، دقيقتان امتنان ومراجعة للأمس، دقيقتان لتحديد أهم 3 أعمال اليوم.</>}
        />
        <Card title="خريطة التوازن" icon={<RadarIcon className="h-5 w-5" />}>
          <div className="h-[300px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="rgb(var(--line) / .25)" />
                <PolarAngleAxis dataKey="area" tick={{ fill: 'rgb(var(--ink))', fontSize: 11, fontFamily: 'Tajawal' }} />
                <PolarRadiusAxis domain={[0, 10]} tickCount={6} tick={{ fill: 'rgb(var(--muted))', fontSize: 9 }} axisLine={false} />
                {hasWeek && <Radar name="متوسط 30 يوماً" dataKey="month" stroke="rgb(var(--muted))" fill="rgb(var(--muted))" fillOpacity={0.08} strokeDasharray="4 4" />}
                {hasWeek && <Radar name="متوسط 7 أيام" dataKey="week" stroke="rgb(var(--emerald))" fill="rgb(var(--emerald))" fillOpacity={0.15} />}
                <Radar name={date === today ? 'اليوم' : 'اليوم المحدد'} dataKey="selected" stroke="rgb(var(--gold))" fill="rgb(var(--gold))" fillOpacity={0.35} strokeWidth={2} />
                <Legend wrapperStyle={{ fontFamily: 'Tajawal', fontSize: 12, direction: 'rtl' }} />
                <Tooltip {...tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card title="التقييم اليومي للمجالات الستة" icon={<Scale className="h-5 w-5" />}
        action={
          <div className="flex items-center gap-1">
            <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="اليوم السابق"><ChevronRight className="h-5 w-5" /></button>
            <input aria-label="تاريخ التقييم" type="date" className="input w-auto py-1.5" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            <button className="icon-btn" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label="اليوم التالي"><ChevronLeft className="h-5 w-5" /></button>
          </div>
        }>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>{formatGregorian(date, { weekday: true })} · {formatHijri(date)}</span>
          <span>{existing ? <>المجموع <b className="text-gold">{total}</b>/60 · الأحوج للاهتمام: <b className="text-ink">{LIFE_AREA_META[lowest].label}</b></> : 'لم يُسجَّل تقييم لهذا اليوم بعد — يُحفظ تلقائياً عند التحريك'}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIFE_AREAS.map((a) => (
            <ScoreSlider key={a} label={`${LIFE_AREAS.indexOf(a) + 1}. ${LIFE_AREA_META[a].label}`} hint={LIFE_AREA_META[a].hint} value={scores[a]} color={LIFE_AREA_META[a].color} onChange={(v) => setScore(a, v)} />
          ))}
        </div>
        <textarea aria-label="ملاحظة التوازن" className="input mt-3 min-h-[70px]" placeholder="ملاحظة اليوم (اختياري)…" value={existing?.note ?? ''} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-3 flex justify-end"><button className="btn-gold" onClick={saveAll}>حفظ التقييم</button></div>
      </Card>
    </div>
  );
}
