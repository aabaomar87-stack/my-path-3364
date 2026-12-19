// مؤقت دقيق يعتمد على الطوابع الزمنية — يستمر بشكل صحيح عند تبديل التبويب أو إعادة تحميل الصفحة
import { useCallback, useEffect, useRef, useState } from 'react';

interface PersistedTimer {
  duration: number; // ثوانٍ
  startedAt: number | null; // ms عند التشغيل
  elapsedBefore: number; // ثوانٍ مكتسبة قبل الإيقاف المؤقت
  meta?: Record<string, string>;
}

export function useTimer(storageKey: string, defaultDuration: number, onComplete: (elapsed: number, meta?: Record<string, string>) => void) {
  const load = (): PersistedTimer => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return { duration: defaultDuration, startedAt: null, elapsedBefore: 0 };
  };
  const [state, setState] = useState<PersistedTimer>(load);
  const [, force] = useState(0);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const doneRef = useRef(false);

  const persist = useCallback((s: PersistedTimer) => {
    setState(s);
    try {
      if (s.startedAt === null && s.elapsedBefore === 0) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(s));
    } catch { /* ignore */ }
  }, [storageKey]);

  const elapsed = Math.min(state.duration, state.elapsedBefore + (state.startedAt ? (Date.now() - state.startedAt) / 1000 : 0));
  const running = state.startedAt !== null;
  const remaining = Math.max(0, state.duration - elapsed);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => force((x) => x + 1), 250);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && remaining <= 0 && !doneRef.current) {
      doneRef.current = true;
      const meta = state.meta;
      persist({ duration: state.duration, startedAt: null, elapsedBefore: 0 });
      completeRef.current(state.duration, meta);
    }
    if (remaining > 0) doneRef.current = false;
  });

  const start = (meta?: Record<string, string>) => persist({ ...state, startedAt: Date.now(), meta: meta ?? state.meta });
  const pause = () => persist({ ...state, startedAt: null, elapsedBefore: elapsed });
  const reset = () => persist({ duration: state.duration, startedAt: null, elapsedBefore: 0 });
  const setDuration = (sec: number) => { if (!running && elapsed === 0) persist({ ...state, duration: sec }); };
  /** إنهاء مبكر مع حفظ الوقت المنقضي */
  const stopAndSave = () => {
    const e = elapsed;
    const meta = state.meta;
    persist({ duration: state.duration, startedAt: null, elapsedBefore: 0 });
    if (e >= 1) completeRef.current(Math.round(e), meta);
  };

  return { elapsed, remaining, running, duration: state.duration, progress: state.duration ? elapsed / state.duration : 0, start, pause, reset, setDuration, stopAndSave, meta: state.meta };
}

/** نغمة هادئة عند انتهاء المؤقت (Web Audio — لا تتطلب ملفات) */
export function chime() {
  // المتصفحات تمنع الصوت والاهتزاز قبل أي تفاعل من المستخدم مع الصفحة
  const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
  if (!activated) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.22;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.3);
    });
    if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
  } catch { /* ignore */ }
}
