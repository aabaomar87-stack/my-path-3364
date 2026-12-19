import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, X, AlertTriangle, Bell } from 'lucide-react';

type Kind = 'success' | 'info' | 'error' | 'reminder';
interface Toast { id: number; title: string; body?: string; kind: Kind }

const Ctx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-3), { ...t, id }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.kind === 'reminder' ? 12000 : 3500);
  }, []);
  const icon = (k: Kind) =>
    k === 'success' ? <CheckCircle2 className="h-5 w-5 text-emerald" /> :
    k === 'error' ? <AlertTriangle className="h-5 w-5 text-danger" /> :
    k === 'reminder' ? <Bell className="h-5 w-5 text-gold" /> : <Info className="h-5 w-5 text-gold" />;
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[80] flex flex-col items-center gap-2 px-3 no-print" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} role="status" className="glass pointer-events-auto flex w-full max-w-sm animate-rise items-start gap-3 rounded-2xl p-3 shadow-glass" style={{ background: 'rgb(var(--surface) / .96)' }}>
            {icon(t.kind)}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">{t.title}</div>
              {t.body && <div className="mt-0.5 text-xs text-muted">{t.body}</div>}
            </div>
            <button aria-label="إغلاق" onClick={() => setList((l) => l.filter((x) => x.id !== t.id))} className="text-muted hover:text-ink"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
