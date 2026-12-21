// بطاقة الرئيسية «نية اليوم»: خطوة اليوم من سجل النية، أو دعوة لكتابتها.
import { Compass } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { journalStats } from '../lib/attraction';
import { addDays } from '../lib/dates';

export default function IntentionToday({ onOpen }: { onOpen: () => void }) {
  const { data, today, update } = useStore();
  const list = data.intentions.filter((x) => x.date === today);
  const st = journalStats(data.intentions, today, addDays);
  return (
    <Card title="نية اليوم" icon={<Compass className="h-5 w-5" />}>
      <div className="space-y-1.5 text-[13px]" data-testid="intention-home">
        {list.length ? list.map((e) => (
          <label key={e.id} className="flex min-h-[44px] items-center gap-2">
            <input type="checkbox" checked={e.done} onChange={(ev) => update('intentions', (l) => l.map((x) => (x.id === e.id ? { ...x, done: ev.target.checked } : x)))} />
            <span><b>{e.step}</b> <span className="text-[11px] text-muted">— {e.wish}</span></span>
          </label>
        )) : <p className="text-muted">لم تكتب نية اليوم بعد: رغبة واحدة، عائق، خطة «إذا… فإن…»، وخطوة صغيرة.</p>}
        <div className="text-[11px] text-muted">أيام متتالية: {st.streak} · خطوات منفّذة في 7 أيام: {st.done7}/{st.entries7}</div>
        <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={onOpen} data-testid="intention-home-open">{list.length ? 'السجل والتمارين' : 'اكتب نية اليوم'}</button>
      </div>
    </Card>
  );
}
