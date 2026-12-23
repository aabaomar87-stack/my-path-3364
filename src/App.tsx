import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { setHijriConfig } from './lib/hijri';
import { Layout, NAV, type RouteId } from './components/Layout';
import { dueGoalAlerts, privacyText } from './lib/goalAlerts';
import { LockScreen } from './components/LockScreen';
import { useStore } from './store/AppStore';
import { useToast } from './store/Toast';
import { cleanupFired, dueReminders, isFired, markFired, showSystemNotification } from './lib/notifications';
import Dashboard from './pages/Dashboard';
import { dueTimeEvents } from './lib/mytimes';
import { dueWishAlerts } from './lib/wishes';
import { addDays } from './lib/dates';

const Gift33 = lazy(() => import('./pages/Gift33'));
const Life6 = lazy(() => import('./pages/Life6'));
const Luck4 = lazy(() => import('./pages/Luck4'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const Challenge = lazy(() => import('./pages/Challenge'));
const Records = lazy(() => import('./pages/Records'));
const Reports = lazy(() => import('./pages/Reports'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const MyTimes = lazy(() => import('./pages/MyTimes'));
const Adhkar = lazy(() => import('./pages/Adhkar'));
const Requests = lazy(() => import('./pages/Requests'));
const Basma = lazy(() => import('./pages/Basma'));
const Experiments = lazy(() => import('./pages/Experiments'));
const Wishes = lazy(() => import('./pages/Wishes'));
const Ghaya = lazy(() => import('./pages/Ghaya'));
const Attraction = lazy(() => import('./pages/Attraction'));
const Guide = lazy(() => import('./pages/Guide'));
const Need = lazy(() => import('./pages/Need'));
const Amal = lazy(() => import('./pages/Amal'));
const MyName = lazy(() => import('./pages/MyName'));
const Hours = lazy(() => import('./pages/Hours'));

function readRoute(): RouteId {
  const h = window.location.hash.replace(/^#\/?/, '') as RouteId;
  return NAV.some((n) => n.id === h) ? h : 'dashboard';
}

export default function App() {
  const { data, ready, today } = useStore();
  setHijriConfig(data.settings.hijri);
  const toast = useToast();
  const [route, setRoute] = useState<RouteId>(readRoute);
  const [locked, setLocked] = useState(true);
  const lastActive = useRef(Date.now());

  useEffect(() => {
    const h = () => { setRoute(readRoute()); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const go = useCallback((r: RouteId) => { window.location.hash = `/${r}`; }, []);

  // القفل: يبدأ مقفلاً إن كان مفعلاً، ويُقفل تلقائياً بعد الخمول أو عند العودة من الخلفية بعد المدة المحددة
  const lockOn = data.settings.lock.enabled && !!data.settings.lock.hash;
  useEffect(() => { if (ready && !lockOn) setLocked(false); }, [ready, lockOn]);
  useEffect(() => {
    if (!lockOn) return;
    const mark = () => { lastActive.current = Date.now(); };
    const check = () => {
      const limit = data.settings.lock.autoLockMinutes * 60000;
      if (limit > 0 && Date.now() - lastActive.current > limit) setLocked(true);
    };
    const vis = () => { if (document.visibilityState === 'visible') check(); else mark(); };
    const id = window.setInterval(check, 15000);
    ['pointerdown', 'keydown', 'scroll'].forEach((e) => window.addEventListener(e, mark, { passive: true }));
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.clearInterval(id);
      ['pointerdown', 'keydown', 'scroll'].forEach((e) => window.removeEventListener(e, mark));
      document.removeEventListener('visibilitychange', vis);
    };
  }, [lockOn, data.settings.lock.autoLockMinutes]);

  // محرك التذكيرات
  const dataRef = useRef(data);
  dataRef.current = data;
  useEffect(() => {
    if (!ready) return;
    cleanupFired(today);
    try {
      const keep = addDays(today, -1);
      Object.keys(localStorage).filter((k) => k.startsWith('mpt-mt-') && k.slice(7, 17) < keep).forEach((k) => localStorage.removeItem(k));
    } catch { /* ignore */ }
    const tick = () => {
      const due = dueReminders(dataRef.current, today, new Date(), isFired);
      for (const d of due) {
        markFired(today, d.r.id);
        toast({ kind: 'reminder', title: d.r.label, body: d.body });
        void showSystemNotification(d.title, d.body, d.r.id);
      }
      // تنبيهات «أوقاتي» المتغيرة يومياً (الزوال، الثلث الأخير، آخر ساعة الجمعة، يوم الكوكب الشخصي)
      for (const e of dueTimeEvents(dataRef.current.settings, Date.now(), (k) => isFired(`mpt-${k}`))) {
        try { localStorage.setItem(`mpt-${e.key}`, '1'); } catch { /* ignore */ }
        toast({ kind: 'reminder', title: e.title, body: e.body });
        void showSystemNotification(e.title, e.body, e.key);
      }
      // تنبيهات التوقيت المختار من «التحليل» (تُطلق محلياً خلال 10 دقائق من حلولها)
      const nowMs = Date.now();
      for (const a of dataRef.current.alerts ?? []) {
        if (nowMs >= a.at && nowMs <= a.at + 10 * 60000 && !isFired(`mpa-${a.id}`)) {
          try { localStorage.setItem(`mpa-${a.id}`, '1'); } catch { /* ignore */ }
          toast({ kind: 'reminder', title: a.title, body: a.body });
          const pv = privacyText(dataRef.current.settings.requests.privateNotify !== false, a.title, a.body, 'حان التوقيت الذي اخترته');
          void showSystemNotification(pv.sysTitle, pv.sysBody, a.id);
        }
      }
      // الأهداف النشطة (قبل الموعد بـ5/10/15/30 د) ونهاية الساعة الكوكبية
      for (const g of [...dueGoalAlerts(dataRef.current, nowMs, isFired), ...dueWishAlerts(dataRef.current, nowMs, isFired)]) {
        try { localStorage.setItem(g.key, '1'); } catch { /* ignore */ }
        toast({ kind: 'reminder', title: g.title, body: g.body });
        void showSystemNotification(g.sysTitle, g.sysBody, g.key);
      }
    };
    tick();
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, [ready, today, toast]);

  if (!ready) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="MY PATH" className="h-16 w-16 animate-pulse rounded-2xl" />
      </div>
    );
  }

  if (lockOn && locked) return <LockScreen onUnlock={() => { lastActive.current = Date.now(); setLocked(false); }} />;

  const page = (() => {
    switch (route) {
      case 'gift': return <Gift33 />;
      case 'life': return <Life6 />;
      case 'luck': return <Luck4 />;
      case 'calendar': return <CalendarPage />;
      case 'challenge': return <Challenge />;
      case 'records': return <Records />;
      case 'reports': return <Reports />;
      case 'settings': return <SettingsPage />;
      case 'times': return <MyTimes />;
      case 'adhkar': return <Adhkar />;
      case 'requests': return <Requests />;
      case 'basma': return <Basma go={go} />;
      case 'experiments': return <Experiments go={go} />;
      case 'wishes': return <Wishes go={go} />;
      case 'ghaya': return <Ghaya />;
      case 'attraction': return <Attraction />;
      case 'guide': return <Guide go={go} />;
      case 'need': return <Need go={go} />;
      case 'amal': return <Amal />;
      case 'myname': return <MyName go={go} />;
      case 'hours': return <Hours />;
      default: return <Dashboard go={go} />;
    }
  })();

  return (
    <Layout route={route} go={go} onLock={() => setLocked(true)}>
      <Suspense fallback={<div className="py-20 text-center text-muted">جارٍ التحميل…</div>}>{page}</Suspense>
    </Layout>
  );
}
