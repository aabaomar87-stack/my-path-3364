import { useState } from 'react';
import { Delete, LockKeyhole } from 'lucide-react';
import { verifyPin } from '../lib/crypto';
import { useStore } from '../store/AppStore';
import { SLOGAN } from '../lib/constants';
import { Brand } from './Layout';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { data } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  const submit = async (value: string) => {
    if (busy || cooldown > Date.now()) return;
    setBusy(true);
    const ok = data.settings.lock.hash && data.settings.lock.salt ? await verifyPin(value, data.settings.lock.hash, data.settings.lock.salt) : true;
    setBusy(false);
    if (ok) { onUnlock(); return; }
    const n = attempts + 1;
    setAttempts(n);
    setPin('');
    if (n >= 5) {
      setCooldown(Date.now() + 30000);
      setError('محاولات كثيرة خاطئة. انتظر 30 ثانية.');
      setTimeout(() => { setError(''); setAttempts(0); }, 30000);
    } else setError('رمز غير صحيح');
  };

  const press = (d: string) => {
    if (pin.length >= 8) return;
    const v = pin + d;
    setPin(v);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-bg p-6">
      <Brand />
      <p className="mt-2 text-xs text-muted">{SLOGAN}</p>
      <div className="mt-10 flex flex-col items-center">
        <LockKeyhole className="h-8 w-8 text-gold" />
        <h1 className="mt-3 font-display text-xl font-bold">أدخل رمز القفل</h1>
        <form className="mt-5 flex flex-col items-center" onSubmit={(e) => { e.preventDefault(); if (pin.length >= 4) submit(pin); }}>
          <input aria-label="رمز القفل" autoFocus inputMode="numeric" type="password" value={pin} maxLength={8}
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 8)); setError(''); }}
            className="input w-56 text-center text-2xl tracking-[0.5em]" dir="ltr" />
          <div className="mt-2 h-5 text-sm text-danger">{error}</div>
          <div className="mt-2 grid grid-cols-3 gap-3" dir="ltr">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button type="button" key={d} onClick={() => press(d)} className="glass h-16 w-16 rounded-2xl font-display text-2xl font-bold transition hover:border-gold/50 active:scale-95">{d}</button>
            ))}
            <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="flex h-16 w-16 items-center justify-center rounded-2xl text-muted" aria-label="حذف"><Delete /></button>
            <button type="button" onClick={() => press('0')} className="glass h-16 w-16 rounded-2xl font-display text-2xl font-bold active:scale-95">0</button>
            <button type="submit" disabled={pin.length < 4 || busy} className="btn-gold h-16 w-16 rounded-2xl p-0">فتح</button>
          </div>
        </form>
        <p className="mt-6 max-w-xs text-center text-[11px] leading-relaxed text-muted">
          في حال نسيان الرمز: يمكنك استعادة البيانات من نسخة احتياطية بعد مسح بيانات الموقع من إعدادات المتصفح.
        </p>
      </div>
    </div>
  );
}
