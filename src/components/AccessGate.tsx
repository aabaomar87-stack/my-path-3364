import { useState, type ReactNode } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { hashPin } from '../lib/crypto';
import { Brand } from './Layout';

const STORE_KEY = 'mp-access';
const gate = typeof __ACCESS_GATE__ !== 'undefined' ? __ACCESS_GATE__ : null;

function granted() {
  if (!gate) return true;
  try { return localStorage.getItem(STORE_KEY) === gate.hash; } catch { return false; }
}

/** بوابة الوصول: لا يُعرض التطبيق إلا بعد إدخال مفتاح المالك مرة واحدة على كل جهاز */
export function AccessGate({ children }: { children: ReactNode }) {
  const [ok, setOk] = useState(granted);
  const [key, setKey] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(0);
  if (ok || !gate) return <>{children}</>;

  const submit = async () => {
    if (busy || !key.trim()) return;
    setBusy(true);
    const { hash } = await hashPin(key.trim().toUpperCase(), gate.salt);
    await new Promise((r) => setTimeout(r, 400 + fails * 600)); // إبطاء المحاولات المتكررة
    setBusy(false);
    if (hash === gate.hash) {
      try { localStorage.setItem(STORE_KEY, gate.hash); } catch { /* ignore */ }
      setOk(true);
    } else {
      setFails(fails + 1);
      setErr('مفتاح غير صحيح');
      setKey('');
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center p-6">
      <Brand />
      <div className="card mt-8 w-full max-w-sm text-center">
        <KeyRound className="mx-auto h-9 w-9 text-gold" />
        <h1 className="mt-3 font-display text-xl font-bold">تطبيق خاص</h1>
        <p className="mt-1 text-xs text-muted">هذا التطبيق لمالكه فقط. أدخل مفتاح الوصول.</p>
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <input aria-label="مفتاح الوصول" autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} dir="ltr"
            className="input text-center font-mono tracking-widest" value={key} onChange={(e) => { setKey(e.target.value); setErr(''); }} placeholder="XXXX-XXXX-XXXX-XXXX" />
          <div className="h-4 text-xs text-danger">{err}</div>
          <button className="btn-gold w-full" disabled={busy || !key.trim()} type="submit">{busy ? 'جارٍ التحقق…' : 'دخول'}</button>
        </form>
        <p className="mt-4 flex items-center justify-center gap-1 text-[11px] text-muted"><ShieldCheck className="h-3.5 w-3.5 text-emerald" />يُطلب مرة واحدة على هذا الجهاز</p>
      </div>
    </div>
  );
}
