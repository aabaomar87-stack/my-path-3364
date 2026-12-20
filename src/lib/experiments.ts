// قفل التوقع في سجل التجارب: يُكتب التوقع قبل النتيجة، ولا يُعدَّل بعدها إلا بسبب مكتوب يُحفظ في سجل المراجعات.
import type { Experiment, PredictionRevision } from './types';

type P = Pick<Experiment, 'outcome'> & { prediction?: string; predictionLockedAt?: number | null; predictionHistory?: PredictionRevision[] };

export function lockPrediction<T extends P>(e: T, at = Date.now()): T {
  if (!e.prediction?.trim()) throw new Error('اكتب التوقع أولاً');
  return { ...e, predictionLockedAt: e.predictionLockedAt ?? at };
}

export const isLocked = (e: P) => !!e.predictionLockedAt || (e.outcome !== 'pending' && !!e.prediction);

export function revisePrediction<T extends P>(e: T, text: string, reason: string, at = Date.now()): T {
  if (!isLocked(e)) return { ...e, prediction: text };
  if (!reason.trim()) throw new Error('تعديل توقع مقفل يحتاج سبباً مكتوباً');
  return { ...e, prediction: text, predictionHistory: [...(e.predictionHistory ?? []), { text: e.prediction ?? '', at, reason }] };
}

export const OUTCOME_LABEL: Record<Experiment['outcome'], string> = {
  pending: 'قيد الانتظار', yes: 'تحقق الغرض', partial: 'تحقق جزئياً', no: 'لم يتحقق', unknown: 'تعذر التحقق'
};
