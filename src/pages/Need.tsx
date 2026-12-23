// «حاجتي»: أبسط طريق: اختر حاجتك ← كيف تدعو ← متى ← ماذا تفعل اليوم. والحسابات (العدد والكسر والوفق) مطوية للدارس.
import { useState } from 'react';
import { useStore } from '../store/AppStore';
import { Badge } from '../components/HourWird';
import ApplyNeed from '../components/ApplyNeed';
import { CATEGORIES, CATEGORY, type CategoryId } from '../lib/requests';
import { NAME_PURPOSE } from '../lib/hourKB';
import { CAT_PETITION } from '../lib/duaEngine';
import { namesForTopic } from '../lib/nameKB';
import { attractionPlan } from '../lib/attraction';
import { dayMoments, placeOf } from '../lib/mytimes';
import { placeNow } from '../lib/solar';
import { WISH_TEXT_KEY } from '../components/HomeSimple';
import type { RouteId } from '../components/Layout';

const hm = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const DUA_TIMES = new Set(['lastThird', 'fridayLastHour', 'zawal', 'fajr', 'maghrib']);

export default function Need({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const [cat, setCat] = useState<CategoryId | null>(null);
  const place = placeOf(s);
  const pn = placeNow(place);
  const moments = dayMoments(pn.iso, place, s).filter((m) => DUA_TIMES.has(m.id) && (m.end ?? m.start + 30) > pn.minutes).slice(0, 3);
  const c = cat ? CATEGORY[cat] : null;
  const plan = cat ? attractionPlan(cat) : null;
  return (
    <div className="space-y-3" data-testid="need-page">
      <section className="card text-[13px]">
        <h1 className="text-lg font-bold">حاجتي</h1>
        <p className="text-muted">اختر ما تريده، وسأعرض لك: كيف تدعو، ومتى، وماذا تفعل اليوم.</p>
        {cat ? <div className="mt-2 flex items-center justify-between rounded-2xl border border-gold bg-gold/10 px-3 py-2"><b className="text-gold" data-testid="need-chosen">{CATEGORY[cat].title}</b><button className="text-[12px] underline" onClick={() => setCat(null)} data-testid="need-change">غيّر الحاجة</button></div> :
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="need-grid">
          {CATEGORIES.map((x) => <button key={x.id} className={`min-h-[44px] rounded-2xl border px-2 py-2 text-[13px] font-bold ${cat === x.id ? 'border-gold bg-gold/10 text-gold' : 'border-line/30'}`} onClick={() => setCat(x.id)} data-testid="need-pick">{x.title}</button>)}
        </div>}
      </section>

      {c && plan && cat && <>
        <section className="card space-y-2 text-[14px] leading-8" data-testid="need-how">
          <h2 className="card-title">١. كيف تدعو</h2>
          <p><Badge e="composed" /> اللهم {c.names.slice(0, 2).map((n) => `يا ${n}`).join('، ')}، {CAT_PETITION[cat]}</p>
          <p className="text-[12px] text-muted">{c.names.slice(0, 3).map((n) => `${n}: ${NAME_PURPOSE[n] ?? ''}`).join(' · ')}</p>
          {c.duas.slice(0, 2).map((d, i) => <p key={i}><Badge e="mathur" /> {d.text} <span className="text-[11px] text-gold">({d.source})</span></p>)}
          {namesForTopic(cat).slice(0, 2).map((e) => <p key={e.name} className="text-[12px]" data-testid="need-shams"><Badge e="heritage" /> <b>يا {e.name}</b>: «{e.use}» <span className="text-gold">(شمس المعارف ص{e.page})</span>{e.method?.count ? <> — ومنصوص: {e.method.count} {e.method.time}</> : ' — بلا عدد في النص'}</p>)}
        </section>
        <section className="card space-y-1 text-[13px]" data-testid="need-when">
          <h2 className="card-title">٢. متى</h2>
          {moments.length ? moments.map((m) => <p key={m.id}><b>{m.title}</b> {hm(m.start)}{m.end ? `–${hm(m.end)}` : ''} <span className="text-[11px] text-muted">{m.proof}</span></p>) : <p>دبر الصلوات المكتوبة، وبين الأذان والإقامة.</p>}
          <p className="text-[12px] text-muted">وفي أي وقت: دبر الصلوات، وبين الأذان والإقامة، وفي السجود.</p>
        </section>
        <section className="card space-y-1 text-[13px]" data-testid="need-do">
          <h2 className="card-title">٣. ماذا تفعل اليوم</h2>
          <ol className="mr-5 list-decimal">{plan.steps.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ol>
          <p className="text-[12px]"><b>خطة «إذا… فسأفعل»:</b> {plan.ifThen}</p>
          {plan.consent && <p className="text-[12px] text-amber-400">{plan.consent}</p>}
          <button className="btn-gold mt-2 min-h-[44px] w-full" onClick={() => { sessionStorage.setItem(WISH_TEXT_KEY, c.title); go('wishes'); }} data-testid="need-save">احفظها طلباً وتابعها</button>
        </section>
        <details className="card" data-testid="need-study">
          <summary className="cursor-pointer font-bold">للدارس: عدد الاسم وكسره ووفقه (طريقة الكتاب)</summary>
          <div className="mt-2"><ApplyNeed fixed={cat} /></div>
        </details>
      </>}
    </div>
  );
}
