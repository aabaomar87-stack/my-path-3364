import { useEffect, useState, type ReactNode } from 'react';
import { BarChart3, BookOpen, CalendarDays, Flame, Gem, LayoutDashboard, Menu, Moon, Scale, Settings, Sun, Target, Wallet, X, Lock, Sunrise, HandHeart, Sparkles, Fingerprint, ListChecks, CloudCheck, CloudAlert, Loader2, FlaskConical, Compass, Clock } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { APP_NAME, SLOGAN } from '../lib/constants';

export type RouteId = 'amal' | 'need' | 'guide' | 'wishes' | 'myname' | 'hours' | 'ghaya' | 'attraction' | 'basma' | 'experiments' | 'times' | 'adhkar' | 'requests' | 'dashboard' | 'gift' | 'life' | 'luck' | 'calendar' | 'challenge' | 'records' | 'reports' | 'settings';

export type NavGroup = 'main' | 'worship' | 'goals' | 'self' | 'study' | 'app';
export const GROUP_LABEL: Record<NavGroup, string> = { main: 'الأساس', worship: 'عبادتي', goals: 'حاجاتي وأهدافي', self: 'نفسي وحياتي', study: 'دراسة التراث (للمعرفة)', app: 'التطبيق' };

export const NAV: { id: RouteId; label: string; short: string; icon: typeof Gem; group: NavGroup; desc: string }[] = [
  { id: 'dashboard', label: 'اليوم', short: 'اليوم', icon: LayoutDashboard, group: 'main', desc: 'الصلاة القادمة وخطتك اليوم' },
  { id: 'adhkar', label: 'أذكاري', short: 'أذكاري', icon: HandHeart, group: 'main', desc: 'الأذكار بأعدادها مع العدّاد' },
  { id: 'need', label: 'حاجتي', short: 'حاجتي', icon: Target, group: 'main', desc: 'اختر حاجتك: كيف تدعو ومتى وماذا تفعل' },
  { id: 'hours', label: 'الساعات الكوكبية', short: 'الساعات', icon: Clock, group: 'main', desc: 'ساعات اليوم وما قالته الكتب فيها' },
  { id: 'myname', label: 'وردي', short: 'وردي', icon: BookOpen, group: 'worship', desc: 'ورد الفجر والساعة والحاجة، وتحليل اسمك' },
  { id: 'times', label: 'أوقاتي', short: 'أوقاتي', icon: Sunrise, group: 'worship', desc: 'الأوقات الفاضلة والتنبيهات' },
  { id: 'calendar', label: 'التقويم', short: 'التقويم', icon: CalendarDays, group: 'worship', desc: 'الهجري والميلادي وما في كل يوم' },
  { id: 'wishes', label: 'طلباتي', short: 'طلباتي', icon: ListChecks, group: 'goals', desc: 'طلباتك المحفوظة ومتابعتها (التفصيلي)' },
  { id: 'amal', label: 'أعمالي', short: 'أعمالي', icon: ListChecks, group: 'goals', desc: 'أعمال الكتب: النقش والوفق والتوقيت والخطوات' },
  { id: 'attraction', label: 'النية والجذب', short: 'النية', icon: Compass, group: 'goals', desc: 'نية اليوم وخطتها وسجلها' },
  { id: 'luck', label: 'الحظ 4 · الأهداف', short: 'الأهداف', icon: Target, group: 'goals', desc: 'أهدافك الأربعة' },
  { id: 'challenge', label: 'برنامج 33 يوماً', short: 'تحدي 33', icon: Flame, group: 'goals', desc: 'برنامج يومي متدرج' },
  { id: 'experiments', label: 'الأشخاص والتجارب', short: 'الأشخاص', icon: FlaskConical, group: 'goals', desc: 'من يهمك، وسجل ما جربت' },
  { id: 'basma', label: 'بصمتي', short: 'بصمتي', icon: Fingerprint, group: 'self', desc: 'ملفك: اسمك وميلادك وأعدادك' },
  { id: 'gift', label: 'الهبة 33 · تطوير الذات', short: 'الهبة 33', icon: Gem, group: 'self', desc: 'تطوير الذات' },
  { id: 'life', label: 'الحياة 6 · التوازن', short: 'الحياة 6', icon: Scale, group: 'self', desc: 'توازن جوانب حياتك' },
  { id: 'records', label: 'السجل الشخصي والمالي', short: 'السجل', icon: Wallet, group: 'self', desc: 'مذكراتك وحساباتك' },
  { id: 'reports', label: 'التقارير', short: 'التقارير', icon: BarChart3, group: 'self', desc: 'إحصاءات إنجازك' },
  { id: 'requests', label: 'التحليل الشامل', short: 'التحليل', icon: Sparkles, group: 'study', desc: 'الجفر والفلك والرمل مفصلة' },
  { id: 'ghaya', label: 'غاية الحكيم', short: 'غاية الحكيم', icon: BookOpen, group: 'study', desc: 'الكتاب ومنافع المنازل' },
  { id: 'guide', label: 'افهم تطبيقك', short: 'افهم تطبيقك', icon: BookOpen, group: 'app', desc: 'شرح كل طريقة بمصدرها ومثالك' },
  { id: 'settings', label: 'الإعدادات والخصوصية', short: 'الإعدادات', icon: Settings, group: 'app', desc: 'الموقع والقفل والنسخ الاحتياطي' }
];
const GROUPS: NavGroup[] = ['main', 'worship', 'goals', 'self', 'study', 'app'];

const MOBILE_MAIN: RouteId[] = ['dashboard', 'adhkar', 'need', 'hours'];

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
          {GROUPS.map((g) => <div key={g} className="mb-2">
            {g !== 'main' && <div className="px-3 pb-1 pt-2 text-[11px] font-bold text-muted/70">{GROUP_LABEL[g]}</div>}
            {NAV.filter((n) => n.group === g).map((n) => {
              const Icon = n.icon;
              const active = route === n.id;
              return (
                <button key={n.id} onClick={() => go(n.id)} aria-current={active ? 'page' : undefined}
                  className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-right text-sm font-bold transition ${active ? 'bg-gold/15 text-gold shadow-gold' : 'text-muted hover:bg-gold/5 hover:text-ink'}`}>
                  <Icon className={`h-5 w-5 transition ${active ? '' : 'group-hover:text-gold'}`} />
                  {n.label}
                </button>
              );
            })}
          </div>)}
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
      <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-x-0 border-b-0 lg:hidden no-print" aria-label="التنقل السفلي">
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
        <button onClick={() => setMore(true)} className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-center text-[10px] font-bold leading-tight text-muted" data-testid="nav-more"><Menu className="h-5 w-5" />المزيد</button>
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden no-print" onClick={() => setMore(false)}>
          <div className="glass safe-bottom absolute inset-x-0 bottom-0 animate-rise rounded-t-3xl p-4" style={{ background: 'rgb(var(--surface) / .97)' }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-lg font-bold">المزيد</span>
              <button className="icon-btn" onClick={() => setMore(false)} aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>
            <div className="max-h-[70dvh] space-y-3 overflow-y-auto" data-testid="more-list">
              {GROUPS.filter((g) => g !== 'main').map((g) => <div key={g}>
                <div className="mb-1 text-[12px] font-bold text-gold">{GROUP_LABEL[g]}</div>
                <div className="space-y-1">
                  {NAV.filter((n) => n.group === g).map((n) => {
                    const Icon = n.icon;
                    return (
                      <button key={n.id} onClick={() => { go(n.id); setMore(false); }} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-1.5 text-right transition ${route === n.id ? 'border-gold/50 bg-gold/10' : 'border-line/15'}`}>
                        <Icon className="h-5 w-5 shrink-0 text-gold" />
                        <span><b className="text-[13px]">{n.short}</b><br /><span className="text-[11px] text-muted">{n.desc}</span></span>
                      </button>
                    );
                  })}
                </div>
              </div>)}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-muted"><BookOpen className="h-3.5 w-3.5" />{SLOGAN}</div>
          </div>
        </div>
      )}
    </div>
  );
}
