import { useMemo, useState } from 'react';
import { Check, Flame, HandHeart, RotateCcw, Sparkles } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, PageHeader, ProgressRing, Tabs } from '../components/ui';
import { ADHKAR, ADHKAR_GROUPS, adhkarStreak, dayProgress, type AdhkarGroup } from '../lib/adhkar';
import { addDays } from '../lib/dates';
import { dayMoments, placeOf } from '../lib/mytimes';
import { placeNow } from '../lib/solar';
import HourAdhkar from '../components/HourAdhkar';
import FajrWird from '../components/FajrWird';
import AdhkarLibrary from '../components/AdhkarLibrary';

export default function Adhkar() {
  const { data, today, update } = useStore();
  const [group, setGroup] = useState<AdhkarGroup>('protect');
  const counts = data.adhkar.find((d) => d.date === today)?.counts ?? {};
  const prog = dayProgress(counts);
  const streak = adhkarStreak(data.adhkar, today, addDays);

  const place = placeOf(data.settings);
  const pn = placeNow(place, new Date());
  const moment = useMemo(() => {
    const ms = dayMoments(pn.iso, place, data.settings);
    return ms.find((m) => m.end !== undefined && pn.minutes >= m.start && pn.minutes < m.end) ?? ms.find((m) => m.start > pn.minutes);
  }, [pn.iso, pn.minutes, place, data.settings]);
  const active = moment && moment.end !== undefined && pn.minutes >= moment.start;

  const setCount = (id: string, v: number) =>
    update('adhkar', (list) => {
      const rest = list.filter((d) => d.date !== today);
      const cur = list.find((d) => d.date === today)?.counts ?? {};
      // الاحتفاظ بآخر 400 يوم فقط
      return [...rest, { date: today, counts: { ...cur, [id]: Math.max(0, v) } }].sort((a, b) => a.date.localeCompare(b.date)).slice(-400);
    });

  const tap = (id: string, target: number) => {
    const n = (counts[id] ?? 0) + 1;
    setCount(id, n);
    if (n === target && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="أذكاري" title="الأذكار الثابتة" subtitle="ما ثبت في القرآن والسنة للتحصين ورفع الهم والظلم، مع عدّاد يومي. الأعداد هنا هي الواردة في النص فقط." />
      <details className="card" data-testid="adhkar-fajr">
        <summary className="cursor-pointer font-display text-lg font-bold text-gold">ورد الفجر</summary>
        <div className="mt-3"><FajrWird /></div>
      </details>
      <HourAdhkar />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-4">
          <ProgressRing value={prog.pct} size={84} stroke={8} color="rgb(var(--emerald))"><span className="text-lg font-bold" data-testid="adhkar-pct">{prog.pct}%</span></ProgressRing>
          <div><div className="text-sm font-bold">ورد اليوم</div><div className="text-xs text-muted">{prog.done} من {prog.total} مكتمل</div></div>
        </div>
        <div className="card flex items-center gap-3"><Flame className="h-8 w-8 text-gold" /><div><div className="text-2xl font-bold" data-testid="adhkar-streak">{streak}</div><div className="text-xs text-muted">أيام متتالية</div></div></div>
        <div className="card text-sm">
          <Sparkles className="ml-1 inline h-4 w-4 text-gold" />
          {moment ? <>{active ? 'الآن' : 'القادم'}: <b>{moment.title}</b><div className="mt-1 text-[12px] text-muted">{moment.proof}</div></> : 'الثلث الأخير من الليل والزوال وآخر ساعة من الجمعة أوقات فاضلة للدعاء.'}
        </div>
      </div>

      <AdhkarLibrary />

      <h2 className="font-display text-lg font-bold">الورد الأساسي</h2>
      <Tabs value={group} onChange={setGroup} tabs={ADHKAR_GROUPS.map((g) => ({ id: g.id, label: g.label }))} />
      <p className="-mt-2 text-xs text-muted">{ADHKAR_GROUPS.find((g) => g.id === group)?.hint}</p>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {ADHKAR.filter((d) => d.group === group).map((d) => {
          const c = counts[d.id] ?? 0;
          const done = c >= d.target;
          return (
            <Card key={d.id} className={done ? 'border-emerald/40' : ''}>
              <p className="font-display text-lg leading-loose">{d.text}</p>
              <div className="mt-2 text-[12px] text-muted">{d.when} · <span className="text-gold">{d.source}</span></div>
              <div className="mt-1 text-[12px] text-muted">{d.virtue}</div>
              <div className="mt-3 flex items-center gap-2">
                <button data-testid={`dhikr-${d.id}`} className={`flex-1 rounded-2xl border px-4 py-3 text-center font-bold transition active:scale-[.98] ${done ? 'border-emerald/50 bg-emerald/10 text-emerald' : 'border-gold/40 bg-gold/10 text-gold'}`} onClick={() => tap(d.id, d.target)} aria-label={`عدّ: ${d.text.slice(0, 30)}`}>
                  {done ? <Check className="ml-1 inline h-5 w-5" /> : <HandHeart className="ml-1 inline h-5 w-5" />}
                  <span dir="ltr">{c} / {d.target}</span>
                </button>
                {c > 0 && <button className="icon-btn" aria-label="تصفير" title="تصفير" onClick={() => setCount(d.id, 0)}><RotateCcw className="h-4 w-4" /></button>}
              </div>
            </Card>
          );
        })}
      </div>

      <p className="text-center text-[11px] leading-relaxed text-muted">
        الذكر خير في كل وقت وبأي عدد. ما يضيفه بعض الممارسين من أعداد خاصة مستخرجة بحساب الجُمّل (مثل «يا لطيف» 129) اجتهاد لا دليل عليه، ولذلك لم يُجعل هنا هدفاً.
      </p>
    </div>
  );
}
