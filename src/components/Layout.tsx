import { useEffect, useState, type ReactNode } from 'react';
import { BarChart3, BookOpen, CalendarDays, Flame, Gem, LayoutDashboard, Menu, Moon, Scale, Settings, Sun, Target, Wallet, X, Lock, Sunrise, HandHeart, Sparkles, Fingerprint, ListChecks, CloudCheck, CloudAlert, Loader2, FlaskConical, Compass, Clock } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { APP_NAME, SLOGAN } from '../lib/constants';

export type RouteId = 'guide' | 'wishes' | 'myname' | 'hours' | 'ghaya' | 'attraction' | 'basma' | 'experiments' | 'times' | 'adhkar' | 'requests' | 'dashboard' | 'gift' | 'life' | 'luck' | 'calendar' | 'challenge' | 'records' | 'reports' | 'settings';

export const NAV: { id: RouteId; label: string; short: string; icon: typeof Gem }[] = [
  { id: 'dashboard', label: 'لوحة التحكم', short: 'الرئيسية', icon: LayoutDashboard },
  { id: 'gift', label: 'الهبة 33 · تطوير الذات', short: 'الهبة 33', icon: Gem },
  { id: 'life', label: 'الحياة 6 · التوازن', short: 'الحياة 6', icon: Scale },
  { id: 'luck', label: 'الحظ 4 · الأهداف', short: 'الحظ 4', icon: Target },
  { id: 'wishes', label: 'طلباتي', short: 'طلباتي', icon: ListChecks },
  { id: 'ghaya', label: 'غاية الحكيم · المنافع', short: 'غاية الحكيم', icon: BookOpen },
  { id: 'attraction', label: 'النية والجذب', short: 'النية والجذب', icon: Compass },
  { id: 'myname', label: 'وردي · اسمي ووردي الشخصي', short: 'وردي', icon: BookOpen },
  { id: 'requests', label: 'التحليل الشامل', short: 'التحليل', icon: Sparkles },
  { id: 'experiments', label: 'الأشخاص والتجارب', short: 'الأشخاص والتجارب', icon: FlaskConical },
  { id: 'basma', label: 'بصمتي · الملف الشخصي', short: 'بصمتي', icon: Fingerprint },
  { id: 'times', label: 'أوقاتي', short: 'أوقاتي', icon: Sunrise },
  { id: 'adhkar', label: 'أذكاري', short: 'أذكاري', icon: HandHeart },
  { id: 'calendar', label: 'التقويم', short: 'التقويم', icon: CalendarDays },
  { id: 'hours', label: 'الساعات الكوكبية', short: 'الساعات', icon: Clock },
  { id: 'challenge', label: 'برنامج 33 يوماً', short: 'تحدي 33', icon: Flame },
  { id: 'records', label: 'السجل الشخصي والمالي', short: 'السجل', icon: Wallet },
  { id: 'reports', label: 'التقارير والتحليلات', short: 'التقارير', icon: BarChart3 },
  { id: 'guide', label: 'افهم تطبيقك · الشرح والمصادر', short: 'افهم تطبيقك', icon: BookOpen },
  { id: 'settings', label: 'الإعدادات والخصوصية', short: 'الإعدادات', icon: Settings }
];

const MOBILE_MAIN: RouteId[] = ['dashboard', 'myname', 'adhkar', 'calendar', 'hours', 'basma'];

export function Brand({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-10 w-10 rounded-xl shadow-gold" />
      <div className="leading-tight" dir="ltr">
        <div className="font-display text-lg font-bold tracking-[0.2em] gold-text">{APP_NAME}</div>
        <div className="text-[10px] font-bold tracking-[0.35em] text-muted">33 | 6 | 4</div>
        {!compact && <div className="sr-only">{SLOGAN}</div>}
      </div>
    </div>
  );
}

function SaveBadge() {
  const { saveState } = useStore();
  if (saveState === 'saving') return <span className="flex items-center gap-1 text-[11px] text-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" />جارٍ الحفظ</span>;
  if (saveState === 'error') return <span className="flex items-center gap-1 text-[11px] text-danger"><CloudAlert className="h-3.5 w-3.5" />تعذّر الحفظ</span>;
  return <span className="flex items-center gap-1 text-[11px] text-emerald"><CloudCheck className="h-3.5 w-3.5" />محفوظ محلياً</span>;
}

export function Layout({ route, go, children, onLock }: { route: RouteId; go: (r: RouteId) => void; children: ReactNode; onLock?: () => void }) {
  const { data, setSettings } = useStore();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [route]); // يُغلق القائمة عند أي تنقل (ومنه زر الرجوع)
  const dark = data.settings.theme === 'dark';
  const themeBtn = (
    <button className="icon-btn" onClick={() => setSettings({ theme: dark ? 'light' : 'dark' })} aria-label={dark ? 'الوضع النهاري' : 'الوضع الليلي'} title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}>
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
  const lockBtn = data.settings.lock.enabled && onLock ? (
    <button className="icon-btn" onClick={onLock} aria-label="قفل التطبيق" title="قفل التطبيق"><Lock className="h-5 w-5" /></button>
  ) : null;

  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[272px_1fr]">
      {/* الشريط الجانبي — الحاسوب */}
      <aside className="sticky top-0 hidden h-[100dvh] flex-col border-l border-line/10 p-5 lg:flex no-print">
        <Brand />
        <p className="mt-3 text-xs leading-relaxed text-muted">{SLOGAN}</p>
        <nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto" aria-label="التنقل الرئيسي">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = route === n.id;
            return (
              <button key={n.id} onClick={() => go(n.id)} aria-current={active ? 'page' : undefined}
                className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-right text-sm font-bold transition ${active ? 'bg-gold/15 text-gold shadow-gold' : 'text-muted hover:bg-gold/5 hover:text-ink'}`}>
                <Icon className={`h-5 w-5 transition ${active ? '' : 'group-hover:text-gold'}`} />
                {n.label}
              </button>
            );
          })}
        </nav>
        <div className="mt-4 flex items-center justify-between border-t border-line/10 pt-4">
          <SaveBadge />
          <div className="flex">{lockBtn}{themeBtn}</div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* الشريط العلوي — الهاتف */}
        <header className="glass sticky top-0 z-40 flex items-center justify-between border-x-0 border-t-0 px-4 py-2.5 lg:hidden no-print" style={{ paddingTop: 'max(.625rem, env(safe-area-inset-top))' }}>
          <Brand compact />
          <div className="flex items-center gap-1"><SaveBadge />{lockBtn}{themeBtn}
            <button className="icon-btn" onClick={() => setMore(true)} aria-label="المزيد" title="كل الأقسام"><Menu className="h-5 w-5" /></button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-10 lg:pt-8">
          <div key={route} className="page-enter">{children}</div>
        </main>
      </div>

      {/* شريط التنقل السفلي — الهاتف */}
      <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-x-0 border-b-0 lg:hidden no-print" aria-label="التنقل السفلي">
        {MOBILE_MAIN.map((id) => {
          const n = NAV.find((x) => x.id === id)!;
          const Icon = n.icon;
          const active = route === id;
          return (
            <button key={id} onClick={() => go(id)} aria-current={active ? 'page' : undefined} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-center text-[10px] font-bold leading-tight transition ${active ? 'text-gold' : 'text-muted'}`}>
              <Icon className="h-5 w-5" />{n.short}
            </button>
          );
        })}
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden no-print" onClick={() => setMore(false)}>
          <div className="glass safe-bottom absolute inset-x-0 bottom-0 animate-rise rounded-t-3xl p-4" style={{ background: 'rgb(var(--surface) / .97)' }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-lg font-bold">كل الأقسام</span>
              <button className="icon-btn" onClick={() => setMore(false)} aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NAV.map((n) => {
                const Icon = n.icon;
                return (
                  <button key={n.id} onClick={() => { go(n.id); setMore(false); }} className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs font-bold transition ${route === n.id ? 'border-gold/50 bg-gold/10 text-gold' : 'border-line/15 text-ink'}`}>
                    <Icon className="h-6 w-6 text-gold" />{n.short}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-muted"><BookOpen className="h-3.5 w-3.5" />{SLOGAN}</div>
          </div>
        </div>
      )}
    </div>
  );
}
