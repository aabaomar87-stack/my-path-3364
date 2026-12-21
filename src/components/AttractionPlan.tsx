// بطاقة «تمارين الجذب والخطوات العملية» لغرض محدد: تظهر في نتيجة «طلباتي» وفي التحليل، وتفتح سجل النية مُعبّأً.
import { Compass } from 'lucide-react';
import type { CategoryId } from '../lib/requests';
import { attractionPlan, BELIEF, KIND_LABEL, TECH } from '../lib/attraction';

export const PENDING_KEY = 'mp-intention-pending';
export interface PendingIntention { wish: string; plan: string; step: string; affirmation: string; category?: string; wishId?: string }

export function startIntention(p: PendingIntention) {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(p));
  location.hash = '#/attraction';
}

export default function AttractionPlan({ cat, personName, wishId, compact = false }: { cat?: CategoryId; personName?: string; wishId?: string; compact?: boolean }) {
  const a = attractionPlan(cat, personName);
  return (
    <div className="space-y-2 text-[13px]" data-testid="attraction-plan">
      {a.consent && <p className="rounded-xl border border-danger/30 bg-danger/5 p-2 text-[12px] font-bold" data-testid="attraction-consent">{a.consent}</p>}
      <div><span className="text-[11px] font-bold text-gold">النية (تحت سيطرتك): </span><span data-testid="attraction-intention">{a.intention}</span></div>
      <div><span className="text-[11px] font-bold text-gold">العائق المحتمل فيك: </span>{a.obstacleHint}</div>
      <div><span className="text-[11px] font-bold text-gold">خطة «إذا… فإن…»: </span>{a.ifThen}</div>
      <div><div className="text-[11px] font-bold text-gold">التصور الذهني العملي:</div><ol className="list-decimal pr-5">{a.visualization.map((x) => <li key={x}>{x}</li>)}</ol></div>
      <div><div className="text-[11px] font-bold text-gold">عبارات تأكيدية واقعية (عن فعلك أنت):</div><ul className="list-disc pr-5" data-testid="attraction-affirmations">{a.affirmations.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="text-[11px] text-muted">{a.avoid}</p></div>
      <div><div className="text-[11px] font-bold text-gold">الخطوات العملية:</div><ol className="list-decimal pr-5" data-testid="attraction-steps">{a.steps.map((x) => <li key={x}>{x}</li>)}</ol></div>
      {!compact && (
        <details className="rounded-xl border border-line/20 p-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-[12px] font-bold text-gold">الأساليب ومراجعها</summary>
          <ul className="mt-1 space-y-1 text-[12px]">{a.techniques.map((id) => <li key={id}><b>{TECH[id].title}</b> <span className="chip">{KIND_LABEL[TECH[id].kind]}</span> — <span className="text-muted">{TECH[id].evidence}</span></li>)}</ul>
        </details>
      )}
      <p className="text-[11px] text-muted" data-testid="attraction-belief">قانون الجذب بوصفه «جذباً بالفكر» معتقد شائع غير مثبت؛ المعروض أساليب نفسية تغيّر سلوكك أنت. {BELIEF.caution}</p>
      <button className="btn-gold min-h-[44px] px-3 text-xs" data-testid="attraction-start"
        onClick={() => startIntention({ wish: a.intention, plan: a.ifThen, step: a.steps[0], affirmation: a.affirmations[0], category: cat, wishId })}>
        <Compass className="ml-1 inline h-4 w-4" />ابدأ سجل النية لهذا الغرض
      </button>
    </div>
  );
}
