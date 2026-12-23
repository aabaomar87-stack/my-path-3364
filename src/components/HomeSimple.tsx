// الرئيسية المبسطة: «ماذا يناسبني الآن؟» (الساعة الكوكبية ومنافعها)، أذكار الساعة وأدعيتها، وخانة «طلباتي». بقية الأقسام خلف زر يُتذكّر اختياره.
import { useState } from 'react';
import { ChevronDown, ChevronUp, Send } from 'lucide-react';
import { useStore } from '../store/AppStore';
import HourAdhkar from './HourAdhkar';
import DailyPlan from './DailyPlan';
import TodayHeader from './TodayHeader';
import HourBenefits from './HourBenefits';
import HourWird from './HourWird';
import type { RouteId } from './Layout';

export const WISH_TEXT_KEY = 'mp-wish-text';

export function WishBox({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const active = data.wishes.filter((w) => w.status === 'active').length;
  const send = () => { if (!q.trim()) return; sessionStorage.setItem(WISH_TEXT_KEY, q.trim()); go('wishes'); };
  return (
    <form className="card space-y-2" data-testid="home-wish" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <label className="block font-bold text-gold" htmlFor="home-wish-input">اكتب حاجتك</label>
      <div className="flex gap-2">
        <input id="home-wish-input" aria-label="ماذا تريد اليوم" enterKeyHint="send" className="input min-w-0 flex-1" placeholder="اكتب طلبك: أبغى الرزق يزيد، الصلح مع أخي…" value={q} onChange={(e) => setQ(e.target.value)}
          onFocus={(e) => { const el = e.currentTarget; window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); }} />
        <button className="btn-gold min-h-[44px] shrink-0 px-4" type="submit" data-testid="home-wish-send"><Send className="ml-1 inline h-4 w-4" />اعرض</button>
      </div>
      {active > 0 && <button type="button" className="text-[12px] text-gold underline" onClick={() => go('wishes')} data-testid="home-wish-active">طلباتك النشطة: {active}</button>}
    </form>
  );
}

/** الطلبات والأهداف النشطة باختصار */
export function ActiveSummary({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const wishes = data.wishes.filter((w) => w.status === 'active');
  const goals = data.activeGoals.filter((g) => !g.done);
  return (
    <section className="card text-[13px]" data-testid="home-active">
      <h2 className="card-title">طلباتي وأهدافي النشطة</h2>
      {!wishes.length && !goals.length ? <p className="text-muted">لا طلبات ولا أهداف نشطة الآن.</p> : (
        <ul className="space-y-1">
          {wishes.slice(0, 4).map((w) => <li key={w.id}><button className="text-right underline-offset-2 hover:underline" onClick={() => go('wishes')}>• {w.text}</button></li>)}
          {goals.slice(0, 4).map((g) => <li key={g.id}>• {g.title} <span className="text-[11px] text-muted">(هدف)</span></li>)}
        </ul>
      )}
      <p className="mt-1 text-[11px] text-muted">أدعية الأهداف النشطة في «وردي» ← «أدعية المناسبات».</p>
    </section>
  );
}

export default function HomeSimple({ go }: { go: (r: RouteId) => void }) {
  const { data, setSettings } = useStore();
  const full = !!data.settings.homeFull;
  return (
    <>
      <TodayHeader go={go} />
      <DailyPlan go={go} />
      <WishBox go={go} />
      <details className="card" data-testid="home-hour-details" open={!!data.settings.homeHourOpen} onToggle={(e) => { const o = (e.currentTarget as HTMLDetailsElement).open; if (o !== !!data.settings.homeHourOpen) setSettings({ homeHourOpen: o }); }}>
        <summary className="cursor-pointer font-bold" data-testid="home-hour-toggle">ساعتي الآن: منافعها ووردها وأذكارها</summary>
        <div className="mt-3 space-y-4">
          <HourBenefits go={go} />
          <HourWird go={go} />
          <HourAdhkar compact onOpen={() => go('adhkar')} />
          <ActiveSummary go={go} />
        </div>
      </details>
      <button className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-line/40 text-sm text-muted" onClick={() => setSettings({ homeFull: !full })} data-testid="home-more" aria-expanded={full}>
        {full ? <><ChevronUp className="h-4 w-4" />إخفاء بقية أقسام الرئيسية</> : <><ChevronDown className="h-4 w-4" />أقسام إضافية (المرصد، الأهداف، الإنجاز…)</>}
      </button>
    </>
  );
}
