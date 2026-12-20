import { useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CalendarPlus, Database, Download, HardDriveDownload, Info, Lock, Palette, ShieldCheck, Smartphone, Trash2, Upload, User } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card, Field, PageHeader, Toggle } from '../components/ui';
import { APP_NAME, APP_NUMBERS, DISCLAIMER, SLOGAN, emptyData } from '../lib/constants';
import { AR_WEEKDAYS, formatHM12 } from '../lib/dates';
import { hashPin } from '../lib/crypto';
import { BackupError, downloadBlob, makeBackup, readBackup, remindersICS } from '../lib/exporters';
import { notificationSupport, platformInfo, requestNotificationPermission, showSystemNotification, type PermissionState } from '../lib/notifications';
import { clearAll } from '../lib/db';

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferredPrompt: BIPEvent | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e as BIPEvent; });
}

export default function SettingsPage() {
  const { data, setSettings, update, today, replaceAll } = useStore();
  const toast = useToast();
  const s = data.settings;
  const [perm, setPerm] = useState<PermissionState>(notificationSupport());
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState('');
  const plat = platformInfo();

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
    navigator.storage?.estimate?.().then((e) => setUsage(e.usage ? `${(e.usage / 1024).toFixed(0)} KB` : '')).catch(() => {});
  }, []);

  const setReminder = (id: string, patch: Partial<(typeof s.reminders)[number]>) =>
    update('settings', (st) => ({ ...st, reminders: st.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  const enableNotifications = async (on: boolean) => {
    if (on) {
      const p = await requestNotificationPermission();
      setPerm(p);
      if (p === 'denied') toast({ kind: 'error', title: 'الإذن مرفوض', body: 'فعّل الإشعارات للموقع من إعدادات المتصفح/النظام. ستظهر التذكيرات داخل التطبيق فقط.' });
    }
    setSettings({ notificationsEnabled: on });
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="الإعدادات" title="التخصيص والخصوصية والإشعارات" subtitle="كل بياناتك تُحفظ على هذا الجهاز فقط (IndexedDB). لا خوادم، لا اشتراكات، ولا إرسال لأي جهة خارجية." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="البيانات الشخصية" icon={<User className="h-5 w-5" />}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="الاسم (اختياري)" className="col-span-2"><input className="input" value={s.userName} onChange={(e) => setSettings({ userName: e.target.value })} placeholder="يظهر في التحية والتقارير" /></Field>
            <Field label="تاريخ الميلاد"><input type="date" className="input" value={s.birthDate} onChange={(e) => e.target.value && setSettings({ birthDate: e.target.value })} /></Field>
            <Field label="تاريخ بداية البرنامج"><input type="date" className="input" value={s.programStart} onChange={(e) => e.target.value && setSettings({ programStart: e.target.value })} /></Field>
            <Field label="المنطقة الزمنية">
              <select className="input" value={s.timezone} onChange={(e) => setSettings({ timezone: e.target.value })}>
                {['Asia/Muscat', 'Asia/Dubai', 'Asia/Riyadh', 'Asia/Qatar', 'Asia/Kuwait', 'Asia/Bahrain', 'Africa/Cairo', 'Europe/London', 'UTC'].map((z) => <option key={z}>{z}</option>)}
              </select>
            </Field>
            <Field label="العملة"><input className="input" value={s.currency} onChange={(e) => setSettings({ currency: e.target.value })} /></Field>
            <Field label="هدف تطوير الذات (دقيقة)"><input type="number" min={1} max={240} className="input" value={s.growthTargetMinutes} onChange={(e) => setSettings({ growthTargetMinutes: Math.max(1, Number(e.target.value) || 33) })} /></Field>
            <Field label="مدة التأمل (دقيقة)"><input type="number" min={1} max={60} className="input" value={s.meditationMinutes} onChange={(e) => setSettings({ meditationMinutes: Math.max(1, Number(e.target.value) || 6) })} /></Field>
          </div>
          <p className="mt-2 text-[11px] text-muted">الأرقام الشخصية: الهبة 33 · الحياة 6 · الحظ 4 (طريقة المقطع). تغيير مدة المؤقت يسري على الجلسة التالية بعد إعادة الضبط.</p>
        </Card>

        <Card title="المظهر والعرض" icon={<Palette className="h-5 w-5" />}>
          <div className="space-y-2">
            {[
              { label: 'الوضع الليلي', v: s.theme === 'dark', on: (v: boolean) => setSettings({ theme: v ? 'dark' : 'light' }) },
              { label: 'إبراز التواريخ الرمزية في التقويم', v: s.highlightSymbolic, on: (v: boolean) => setSettings({ highlightSymbolic: v }) },
              { label: 'الاحتفاظ بالأرقام الرئيسية (11، 22، 33) في الاختزال', v: s.keepMasterNumbers, on: (v: boolean) => setSettings({ keepMasterNumbers: v }) }
            ].map((x) => (
              <label key={x.label} className="flex items-center justify-between rounded-xl border border-line/15 px-3 py-2.5 text-sm">{x.label}<Toggle checked={x.v} onChange={x.on} label={x.label} /></label>
            ))}
          </div>
          <div className="divider" />
          <InstallCard plat={plat} />
        </Card>
      </div>

      <Card title="الإشعارات والتذكيرات" icon={<Bell className="h-5 w-5" />}
        action={<label className="flex items-center gap-2 text-sm">تفعيل<Toggle checked={s.notificationsEnabled} onChange={enableNotifications} label="تفعيل الإشعارات" /></label>}>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className={`chip ${perm === 'granted' ? 'border-emerald/40 text-emerald' : perm === 'denied' ? 'border-danger/40 text-danger' : 'border-line/20 text-muted'}`}>
            إذن النظام: {perm === 'granted' ? 'مسموح' : perm === 'denied' ? 'مرفوض' : perm === 'unsupported' ? 'غير مدعوم في هذا المتصفح' : 'لم يُطلب بعد'}
          </span>
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={async () => {
            const p = perm === 'granted' ? perm : await requestNotificationPermission();
            setPerm(p);
            const ok = await showSystemNotification('MY PATH · إشعار تجريبي', SLOGAN, 'test');
            toast({ kind: 'reminder', title: 'إشعار تجريبي', body: ok ? 'تم إرسال إشعار النظام أيضاً.' : 'يظهر داخل التطبيق فقط (إشعارات النظام غير متاحة).' });
          }}><BellRing className="h-3.5 w-3.5" />اختبار</button>
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => downloadBlob(remindersICS(data, today), 'my-path-reminders.ics', 'text/calendar;charset=utf-8')}>
            <CalendarPlus className="h-3.5 w-3.5" />إضافة التذكيرات إلى تقويم الجهاز (ICS)
          </button>
        </div>
        <div className={`grid gap-2 md:grid-cols-2 ${s.notificationsEnabled ? '' : 'opacity-60'}`}>
          {s.reminders.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-line/15 bg-surface/40 p-3">
              <Toggle checked={r.enabled} onChange={(v) => setReminder(r.id, { enabled: v })} label={r.label} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">{r.label}</div>
                <div className="text-[11px] text-muted">{r.description}</div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <input aria-label={`وقت ${r.label}`} type="time" className="input w-[7.5rem] py-1.5" value={r.time} onChange={(e) => e.target.value && setReminder(r.id, { time: e.target.value })} />
                {r.kind === 'weekly' && (
                  <select aria-label="يوم التقييم الأسبوعي" className="input w-[7.5rem] py-1" value={r.weekday ?? 5} onChange={(e) => setReminder(r.id, { weekday: Number(e.target.value) })}>
                    {AR_WEEKDAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                )}
                <span className="text-[10px] text-muted">{formatHM12(r.time)}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2" data-testid="notify-privacy">
          <label className="flex items-center justify-between gap-2 rounded-2xl border border-line/15 p-3 text-sm"><span>إخفاء الأسماء والأغراض من إشعارات شاشة القفل<span className="block text-[11px] text-muted">يظهر «حان موعد أحد أهدافك» فقط؛ التفاصيل داخل التطبيق.</span></span><Toggle checked={s.requests.privateNotify !== false} onChange={(v) => setSettings({ requests: { ...s.requests, privateNotify: v } })} label="إشعارات خاصة" /></label>
          <label className="flex items-center justify-between gap-2 rounded-2xl border border-line/15 p-3 text-sm"><span>تنبيه قبل نهاية الساعة الكوكبية
            <select aria-label="قبل نهاية الساعة" className="input mt-1 w-28 py-1" value={s.requests.hourEndBefore ?? 5} onChange={(e) => setSettings({ requests: { ...s.requests, hourEndBefore: +e.target.value } })}>{[5, 10, 15, 30].map((m) => <option key={m} value={m}>{m} دقيقة</option>)}</select></span>
            <Toggle checked={!!s.requests.hourEndAlert} onChange={(v) => setSettings({ requests: { ...s.requests, hourEndAlert: v } })} label="تنبيه نهاية الساعة" /></label>
          <label className="flex items-center justify-between gap-2 rounded-2xl border border-line/15 p-3 text-sm md:col-span-2"><span>إشعار عند بداية كل ساعة كوكبية<span className="block text-[11px] text-muted">يعرض كوكب الساعة والوقت الباقي وما يناسبها، بلا أسماء ولا أغراض. يعمل والتطبيق مفتوح أو في الخلفية القريبة.</span></span><Toggle checked={!!s.requests.hourStartAlert} onChange={(v) => { if (v) void requestNotificationPermission().catch(() => 'unsupported'); setSettings({ requests: { ...s.requests, hourStartAlert: v } }); }} label="إشعار بداية الساعة" /></label>
        </div>
        <details className="mt-3 rounded-2xl border border-gold/20 bg-gold/5 p-3 text-xs leading-relaxed">
          <summary className="cursor-pointer font-bold text-gold">قيود الإشعارات على الأنظمة المختلفة (مهم)</summary>
          <ul className="mt-2 list-disc space-y-1 pr-5 text-muted">
            <li><b className="text-ink">كيف تعمل:</b> التطبيق يعمل دون خادم حفاظاً على خصوصيتك، لذلك تُطلق التذكيرات عندما يكون التطبيق مفتوحاً أو في الخلفية القريبة. إن فاتك موعد أثناء إغلاق التطبيق، يظهر التذكير عند فتحه خلال 10 دقائق من الموعد.</li>
            <li><b className="text-ink">iPhone / iPad:</b> الإشعارات تتطلب iOS 16.4 أو أحدث، وتثبيت التطبيق على الشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية) ثم فتحه من الأيقونة. iOS يوقف التطبيقات في الخلفية بسرعة.</li>
            <li><b className="text-ink">Android:</b> تعمل في Chrome بعد السماح بالإذن؛ قد يؤخرها وضع توفير البطارية عند إغلاق التطبيق.</li>
            <li><b className="text-ink">الحاسوب:</b> تعمل في Chrome وEdge وFirefox وSafari ما دام المتصفح يعمل.</li>
            <li><b className="text-ink">الحل الموثوق 100%:</b> زر «إضافة التذكيرات إلى تقويم الجهاز (ICS)» ينشئ ملفاً تفتحه في تقويم iPhone أو Google Calendar أو Outlook، فتصلك التذكيرات اليومية حتى والتطبيق مغلق — دون أي خادم.</li>
          </ul>
        </details>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LockCard />
        <BackupCard onRestore={async (d) => { await replaceAll(d); toast({ kind: 'success', title: 'تمت استعادة البيانات بنجاح' }); }} />
      </div>

      <Card title="الخصوصية والتخزين" icon={<ShieldCheck className="h-5 w-5" />}>
        <ul className="list-disc space-y-1 pr-5 text-xs leading-relaxed text-muted">
          <li>تُحفظ جميع البيانات تلقائياً على هذا الجهاز في قاعدة IndexedDB داخل المتصفح، ولا تُرسل إلى أي خدمة خارجية.</li>
          <li>يعمل التطبيق دون اتصال بالإنترنت بعد أول تحميل (PWA)، والخطوط مضمّنة محلياً.</li>
          <li>التخزين الدائم: <b className={persisted ? 'text-emerald' : 'text-ink'}>{persisted === null ? 'غير معروف' : persisted ? 'مفعّل (لن يحذف المتصفح البيانات تلقائياً)' : 'غير مفعّل — ثبّت التطبيق لتحسين الحماية'}</b>{usage && ` · المساحة المستخدمة ${usage}`}.</li>
          <li>مسح بيانات الموقع من إعدادات المتصفح يحذف السجلات؛ لذا خذ نسخة احتياطية دورية (يُفضّل مشفّرة) واحفظها في مكان آمن.</li>
        </ul>
        <div className="mt-3 flex justify-end">
          <button className="btn-danger" onClick={async () => {
            if (!confirm('سيتم حذف جميع البيانات نهائياً من هذا الجهاز. هل أخذت نسخة احتياطية؟')) return;
            if (prompt('للتأكيد اكتب: حذف') !== 'حذف') return;
            await clearAll();
            Object.keys(localStorage).filter((k) => k.startsWith('mp-') && k !== 'mp-access').forEach((k) => localStorage.removeItem(k));
            await replaceAll(emptyData());
            toast({ kind: 'info', title: 'تم حذف جميع البيانات' });
          }}><Trash2 className="h-4 w-4" />حذف جميع البيانات</button>
        </div>
      </Card>

      <Card title="حول التطبيق" icon={<Info className="h-5 w-5" />}>
        <div className="font-display text-xl font-bold gold-text" dir="ltr">{APP_NAME} · {APP_NUMBERS}</div>
        <div className="text-sm">{SLOGAN}</div>
        <p className="mt-2 text-xs leading-relaxed text-muted">{DISCLAIMER}</p>
        <p className="mt-1 text-[11px] text-muted">الإصدار 1.0.0 · React + TypeScript + Tailwind + IndexedDB + PWA</p>
      </Card>
    </div>
  );
}

function InstallCard({ plat }: { plat: ReturnType<typeof platformInfo> }) {
  const [can, setCan] = useState(!!deferredPrompt);
  useEffect(() => {
    const h = () => setCan(true);
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm font-bold"><Smartphone className="h-4 w-4 text-gold" />تثبيت التطبيق</div>
      {plat.standalone ? <div className="text-xs text-emerald">التطبيق مثبّت ويعمل كتطبيق مستقل ✓</div> : (
        <>
          {can && <button className="btn-gold mb-2" onClick={async () => { await deferredPrompt?.prompt(); deferredPrompt = null; setCan(false); }}><Download className="h-4 w-4" />تثبيت الآن</button>}
          <ul className="list-disc space-y-0.5 pr-5 text-[11px] text-muted">
            <li>iPhone/iPad (Safari): زر المشاركة ← «إضافة إلى الشاشة الرئيسية».</li>
            <li>Android (Chrome): القائمة ⋮ ← «تثبيت التطبيق».</li>
            <li>الحاسوب (Chrome/Edge): أيقونة التثبيت في شريط العنوان.</li>
          </ul>
        </>
      )}
    </div>
  );
}

function LockCard() {
  const { data, setSettings } = useStore();
  const toast = useToast();
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const lock = data.settings.lock;
  const save = async () => {
    if (!/^\d{4,8}$/.test(pin)) return toast({ kind: 'error', title: 'الرمز يجب أن يكون من 4 إلى 8 أرقام' });
    if (pin !== pin2) return toast({ kind: 'error', title: 'الرمزان غير متطابقين' });
    const { hash, salt } = await hashPin(pin);
    setSettings({ lock: { ...lock, enabled: true, hash, salt } });
    setPin(''); setPin2('');
    toast({ kind: 'success', title: 'تم تفعيل قفل التطبيق' });
  };
  return (
    <Card title="قفل التطبيق" icon={<Lock className="h-5 w-5" />}>
      <p className="mb-3 text-xs leading-relaxed text-muted">رمز PIN يُخزَّن مُجزّأً (PBKDF2-SHA256 مع ملح عشوائي) ولا يُحفظ كنص. يطلب التطبيق الرمز عند الفتح وبعد فترة الخمول.</p>
      {lock.enabled && <div className="mb-3 rounded-xl border border-emerald/30 bg-emerald/5 p-2 text-xs text-emerald">القفل مفعّل ✓</div>}
      <div className="grid grid-cols-2 gap-2">
        <Field label={lock.enabled ? 'رمز جديد' : 'الرمز (4-8 أرقام)'}><input aria-label="رمز القفل" className="input" type="password" inputMode="numeric" dir="ltr" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} /></Field>
        <Field label="تأكيد الرمز"><input aria-label="تأكيد رمز القفل" className="input" type="password" inputMode="numeric" dir="ltr" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 8))} /></Field>
        <Field label="القفل التلقائي بعد الخمول">
          <select className="input" value={lock.autoLockMinutes} onChange={(e) => setSettings({ lock: { ...lock, autoLockMinutes: Number(e.target.value) } })}>
            <option value={1}>دقيقة</option><option value={5}>5 دقائق</option><option value={15}>15 دقيقة</option><option value={60}>ساعة</option><option value={0}>عند الفتح فقط</option>
          </select>
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {lock.enabled && <button className="btn-danger" onClick={() => { if (confirm('إيقاف قفل التطبيق؟')) setSettings({ lock: { ...lock, enabled: false, hash: undefined, salt: undefined } }); }}>إيقاف القفل</button>}
        <button className="btn-gold" onClick={save} data-testid="save-pin">{lock.enabled ? 'تغيير الرمز' : 'تفعيل القفل'}</button>
      </div>
    </Card>
  );
}

function BackupCard({ onRestore }: { onRestore: (d: import('../lib/types').AppData) => Promise<void> }) {
  const { data, today } = useStore();
  const toast = useToast();
  const [pw, setPw] = useState('');
  const [rpw, setRpw] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <Card title="النسخ الاحتياطي والاستعادة" icon={<Database className="h-5 w-5" />}>
      <p className="mb-3 text-xs leading-relaxed text-muted">ملف JSON يحتوي كل بياناتك. أضف كلمة مرور لتشفيره (AES-256-GCM) — مستحسن لحماية البيانات المالية.</p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="كلمة مرور النسخة (اختياري)" className="flex-1"><input aria-label="كلمة مرور النسخة" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <button className="btn-gold" data-testid="backup" onClick={async () => {
          const txt = await makeBackup(data, pw || undefined);
          downloadBlob(txt, `my-path-backup-${today}${pw ? '-encrypted' : ''}.json`, 'application/json');
          toast({ kind: 'success', title: 'تم إنشاء النسخة الاحتياطية' });
        }}><HardDriveDownload className="h-4 w-4" />نسخ احتياطي</button>
      </div>
      <div className="divider" />
      <div className="flex flex-wrap items-end gap-2">
        <Field label="كلمة مرور الاستعادة (للنسخ المشفّرة)" className="flex-1"><input aria-label="كلمة مرور الاستعادة" className="input" type="password" value={rpw} onChange={(e) => setRpw(e.target.value)} /></Field>
        <button className="btn-ghost" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />استعادة من ملف</button>
        <input ref={fileRef} data-testid="restore-input" type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const restored = await readBackup(await f.text(), rpw || undefined);
            if (!confirm('ستستبدل الاستعادة جميع البيانات الحالية. متابعة؟')) return;
            await onRestore(restored);
          } catch (err) {
            toast({ kind: 'error', title: 'فشلت الاستعادة', body: err instanceof BackupError ? err.message : 'خطأ غير متوقع' });
          }
        }} />
      </div>
    </Card>
  );
}
