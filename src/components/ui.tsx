import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-bold tracking-wide text-gold">{eyebrow}</div>}
        <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 no-print">{actions}</div>}
    </header>
  );
}

export function Card({ title, icon, action, children, className = '' }: { title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="card-title">{icon && <span className="text-gold">{icon}</span>}{title}</h2>}
          {action && <div className="no-print">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function ProgressRing({ value, size = 120, stroke = 10, color = 'rgb(var(--gold))', track = 'rgb(var(--line) / .15)', children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, color = 'bg-gold', className = '' }: { value: number; color?: string; className?: string }) {
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-line/15 ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4 no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={`glass max-h-[92dvh] w-full animate-rise overflow-y-auto rounded-t-3xl p-5 shadow-glass sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`} style={{ background: 'rgb(var(--surface) / .97)' }}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ icon, text, action }: { icon?: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line/25 px-4 py-8 text-center text-sm text-muted">
      {icon && <div className="text-gold/70">{icon}</div>}
      <p>{text}</p>
      {action}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; icon?: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="glass mb-4 flex gap-1 overflow-x-auto rounded-2xl p-1 no-print" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={`tab flex shrink-0 items-center gap-1.5 ${value === t.id ? 'tab-active' : ''}`}>
          {t.icon}{t.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, accent = 'text-gold' }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="rounded-2xl border border-line/15 bg-surface/40 p-3">
      <div className="text-[11px] text-muted">{label}</div>
      <div className={`mt-0.5 font-display text-2xl font-bold ${accent}`}>{value}</div>
      {sub && <div className="text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${checked ? 'bg-emerald' : 'bg-line/30'}`}>
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${checked ? '-translate-x-[22px]' : '-translate-x-0.5'}`} />
    </button>
  );
}

export function ScoreSlider({ value, onChange, label, hint, color }: { value: number; onChange: (v: number) => void; label: string; hint?: string; color?: string }) {
  return (
    <div className="rounded-2xl border border-line/15 bg-surface/40 p-3">
      <div className="mb-1 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold">{label}</div>
          {hint && <div className="text-[11px] text-muted">{hint}</div>}
        </div>
        <div className="font-display text-2xl font-bold" style={{ color }}>{value}<span className="text-xs text-muted">/10</span></div>
      </div>
      <input aria-label={label} className="range" type="range" min={0} max={10} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function confirmAction(msg: string) {
  return window.confirm(msg);
}
