// مؤقت جلسة تفاعلي: مقاطع متتالية بعدّ تنازلي، إيقاف مؤقت، تخطٍّ، وإنهاء يسجّل الجلسة.
import { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward, Square } from 'lucide-react';

export interface TimerSegment { title: string; minutes: number; text: string }

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** speed: ثوانٍ حقيقية لكل ثانية في الجلسة (للاختبار يُمرَّر أكبر من 1) */
export default function SessionTimer({ segments, onDone, onClose, speed = 1 }: { segments: TimerSegment[]; onDone: (minutes: number, completed: boolean) => void; onClose: () => void; speed?: number }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(() => Math.round(segments[0].minutes * 60));
  const [running, setRunning] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const doneRef = useRef(false);
  const finish = (completed: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone(Math.max(0, Math.round(elapsed / 60)), completed);
  };
  useEffect(() => {
    if (!running || doneRef.current) return;
    const id = window.setInterval(() => {
      setElapsed((e) => e + speed);
      setLeft((l) => l - speed);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, speed]);
  useEffect(() => {
    if (left > 0 || doneRef.current) return;
    if (i + 1 < segments.length) {
      navigator.vibrate?.(30);
      setI(i + 1);
      setLeft(Math.round(segments[i + 1].minutes * 60));
    } else finish(true);
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => {
    if (i + 1 < segments.length) { setI(i + 1); setLeft(Math.round(segments[i + 1].minutes * 60)); } else finish(true);
  };
  const seg = segments[i];
  const total = segments.reduce((a, s) => a + s.minutes * 60, 0);
  const finished = doneRef.current;
  return (
    <div className="space-y-3 rounded-2xl border border-gold/50 bg-gold/5 p-3 text-center" data-testid="session-timer">
      {finished ? (
        <>
          <div className="font-display text-lg text-gold" data-testid="session-done">انتهت الجلسة وسُجّلت</div>
          <p className="text-[12px]">دوّن خطوة اليوم ونفّذها، وسجّل مزاجك في «النية والجذب».</p>
          <button className="btn-ghost min-h-[44px] px-4 text-xs" onClick={onClose}>إغلاق</button>
        </>
      ) : (
        <>
          <div className="text-[11px] text-muted">المقطع {i + 1} من {segments.length}</div>
          <div className="font-bold" data-testid="session-seg">{seg.title}</div>
          <div className="font-display text-4xl tabular-nums text-gold" dir="ltr" data-testid="session-left">{mmss(Math.max(0, left))}</div>
          <p className="text-[13px] leading-relaxed">{seg.text}</p>
          <div className="h-1.5 w-full overflow-hidden rounded bg-line/30"><div className="h-full bg-gold transition-all" style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }} /></div>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => setRunning(!running)} data-testid="session-pause">{running ? <><Pause className="ml-1 inline h-4 w-4" />إيقاف مؤقت</> : <><Play className="ml-1 inline h-4 w-4" />متابعة</>}</button>
            <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={next} data-testid="session-next"><SkipForward className="ml-1 inline h-4 w-4" />التالي</button>
            <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => finish(false)} data-testid="session-stop"><Square className="ml-1 inline h-4 w-4" />إنهاء</button>
          </div>
        </>
      )}
    </div>
  );
}
