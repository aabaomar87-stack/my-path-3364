import { useState, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Square } from 'lucide-react';
import { chime, useTimer } from '../lib/useTimer';
import { formatDuration } from '../lib/dates';
import { ProgressRing } from './ui';
import { showSystemNotification } from '../lib/notifications';

interface Props {
  id: string;
  title: string;
  icon?: ReactNode;
  minutes: number;
  doneSeconds: number;
  targetSeconds: number;
  color: string;
  options?: { value: string; label: string }[];
  optionLabel?: string;
  onSession: (seconds: number, completed: boolean, meta?: Record<string, string>) => void;
  note?: ReactNode;
}

export function TimerCard({ id, title, icon, minutes, doneSeconds, targetSeconds, color, options, optionLabel, onSession, note }: Props) {
  const [opt, setOpt] = useState(options?.[0]?.value ?? 'general');
  const timer = useTimer(`mp-timer-${id}`, minutes * 60, (elapsed, meta) => {
    const completed = elapsed >= minutes * 60 - 1;
    onSession(elapsed, completed, meta);
    if (completed) {
      chime();
      void showSystemNotification(`MY PATH · ${title}`, `أحسنت! أكملت ${minutes} دقيقة.`, `timer-${id}`);
    }
  });
  const selected = timer.meta?.focus ?? opt;
  const pct = Math.min(100, (doneSeconds / targetSeconds) * 100);

  return (
    <div className="card relative overflow-hidden">
      <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl" style={{ background: color }} />
      <div className="mb-3 flex items-center justify-between">
        <h2 className="card-title"><span style={{ color }}>{icon}</span>{title}</h2>
        <span className="chip border-line/20 text-muted">اليوم: {Math.floor(doneSeconds / 60)} / {Math.round(targetSeconds / 60)} د</span>
      </div>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <ProgressRing value={timer.progress * 100} size={168} stroke={12} color={color}>
          <div className="font-display text-4xl font-bold tabular-nums" dir="ltr" data-testid={`timer-${id}`}>{formatDuration(timer.remaining)}</div>
          <div className="text-[11px] text-muted">{timer.running ? 'جارٍ…' : timer.elapsed > 0 ? 'متوقف مؤقتاً' : `${minutes} دقيقة`}</div>
        </ProgressRing>
        <div className="w-full flex-1 space-y-3">
          {options && (
            <label className="block">
              <span className="label">{optionLabel}</span>
              <select className="input" value={selected} disabled={timer.running || timer.elapsed > 0} onChange={(e) => setOpt(e.target.value)}>
                {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            {!timer.running ? (
              <button className="btn-gold flex-1" onClick={() => timer.start({ focus: selected })}><Play className="h-4 w-4" />{timer.elapsed > 0 ? 'متابعة' : 'ابدأ'}</button>
            ) : (
              <button className="btn-ghost flex-1" onClick={timer.pause}><Pause className="h-4 w-4" />إيقاف مؤقت</button>
            )}
            <button className="btn-ghost" onClick={timer.stopAndSave} disabled={timer.elapsed < 1} title="إنهاء وحفظ الوقت المنقضي"><Square className="h-4 w-4" />إنهاء وحفظ</button>
            <button className="icon-btn h-auto w-auto px-3" onClick={timer.reset} disabled={timer.elapsed === 0 && !timer.running} aria-label="إعادة ضبط" title="إعادة ضبط دون حفظ"><RotateCcw className="h-4 w-4" /></button>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-muted"><span>هدف اليوم</span><span>{Math.round(pct)}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-line/15"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} /></div>
          </div>
          {note && <div className="text-[11px] leading-relaxed text-muted">{note}</div>}
        </div>
      </div>
    </div>
  );
}
