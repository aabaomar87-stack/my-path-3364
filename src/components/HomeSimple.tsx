// الرئيسية المبسطة: «ماذا يناسبني الآن؟» (الساعة الكوكبية ومنافعها)، أذكار الساعة وأدعيتها، وخانة «طلباتي». بقية الأقسام خلف زر يُتذكّر اختياره.
import { useState } from 'react';
import { ChevronDown, ChevronUp, PenLine, Send } from 'lucide-react';
import { useStore } from '../store/AppStore';
import HourAdhkar from './HourAdhkar';
import DailyPlan from './DailyPlan';
import TodayHeader from './TodayHeader';
import HourBenefits from './HourBenefits';
import HourWird from './HourWird';
import type { RouteId } from './Layout';

export const WISH_TEXT_KEY = 'mp-wish-text';

const WISH_EXAMPLES = ['أريد أن يبادر فلان بالتواصل معي', 'أبغى الرزق يزيد', 'الصلح مع أخي', 'أريد ردّ حقي', 'أريد المحبة والقبول'];

/** خانة الطلب: أول ما في الرئيسية بعد التاريخ والصلاة، بإطار ذهبي وأمثلة تملأ الخانة (بطلب المستخدم) */
export function WishBox({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const active = data.wishes.filter((w) => w.status === 'active').length;
  const send = () => { if (!q.trim()) return; sessionStorage.setItem(WISH_TEXT_KEY, q.trim()); go('wishes'); };
  return (
    <form className="space-y-2 rounded-2xl border-2 border-gold bg-gold/10 p-3 shadow-lg" data-testid="home-wish" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <label className="flex items-center gap-2 text-lg font-bold text-gold" htmlFor="home-wish-input"><PenLine className="h-5 w-5" />اكتب طلبك هنا</label>
      <p className="text-[12px] text-muted">اكتب ما تريد بكلامك (فصحى أو عامية)، والتطبيق يعرض لك الورد والدعاء والتوقيت والخطوات.</p>
      <textarea id="home-wish-input" aria-label="ماذا تريد اليوم" enterKeyHint="send" rows={3} className="input min-h-[88px] w-full resize-none text-[16px] leading-relaxed"
        placeholder="مثال: أريد أن يبادر فلان بالتواصل معي" value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
        onFocus={(e) => { const el = e.currentTarget; window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); }} />
      <div className="flex flex-wrap gap-1.5" aria-label="أمثلة">
        {WISH_EXAMPLES.map((x) => <button key={x} type="button" className="rounded-full border border-gold/40 px-2.5 py-1 text-[12px]" onClick={() => setQ(x)} data-testid="home-wish-example">{x}</button>)}
      </div>
      <button className="btn-gold min-h-[52px] w-full text-[16px] font-bold" type="submit" disabled={!q.trim()} data-testid="home-wish-send"><Send className="ml-1 inline h-5 w-5" />اعرض الورد والدعاء والخطوات</button>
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
      <WishBox go={go} />
      <DailyPlan go={go} />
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
