import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DATA_KEYS, loadAll, requestPersistence, saveAll, saveKeys } from '../lib/db';
import { emptyData } from '../lib/constants';
import { todayISO } from '../lib/dates';
import type { AppData, Settings } from '../lib/types';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface Store {
  data: AppData;
  ready: boolean;
  today: string;
  saveState: SaveState;
  update: <K extends keyof AppData>(key: K, fn: (prev: AppData[K]) => AppData[K]) => void;
  setSettings: (patch: Partial<Settings>) => void;
  replaceAll: (data: AppData) => Promise<void>;
  flush: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [today, setToday] = useState(() => todayISO());
  const dataRef = useRef(data);
  const dirty = useRef(new Set<keyof AppData>());
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    loadAll()
      .then((d) => { dataRef.current = d; setData(d); setToday(todayISO(d.settings.timezone)); })
      .catch((e) => { console.error('فشل تحميل البيانات', (e as Error)?.name ?? 'Error'); setSaveState('error'); })
      .finally(() => setReady(true));
    requestPersistence();
  }, []);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const keys = [...dirty.current];
    dirty.current.clear();
    if (!keys.length) return;
    try {
      setSaveState('saving');
      await saveKeys(dataRef.current, keys);
      setSaveState('saved');
    } catch (e) {
      console.error('فشل الحفظ', (e as Error)?.name ?? 'Error'); // لا تُطبع البيانات في السجل
      keys.forEach((k) => dirty.current.add(k));
      setSaveState('error');
    }
  }, []);

  const schedule = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 250);
  }, [flush]);

  // حفظ فوري عند إخفاء الصفحة أو إغلاقها
  useEffect(() => {
    const h = () => { if (document.visibilityState === 'hidden') void flush(); };
    document.addEventListener('visibilitychange', h);
    window.addEventListener('pagehide', flush);
    return () => { document.removeEventListener('visibilitychange', h); window.removeEventListener('pagehide', flush); };
  }, [flush]);

  // تحديث "اليوم" وفق المنطقة الزمنية
  useEffect(() => {
    const id = window.setInterval(() => setToday(todayISO(dataRef.current.settings.timezone)), 20000);
    return () => window.clearInterval(id);
  }, []);

  const update = useCallback<Store['update']>((key, fn) => {
    const next = { ...dataRef.current, [key]: fn(dataRef.current[key]) };
    dataRef.current = next;
    dirty.current.add(key);
    setData(next);
    schedule();
  }, [schedule]);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    update('settings', (s) => ({ ...s, ...patch }));
    if (patch.theme) {
      try { localStorage.setItem('mp-theme', patch.theme); } catch { /* ignore */ }
    }
    if (patch.timezone) setToday(todayISO(patch.timezone));
  }, [update]);

  const replaceAll = useCallback(async (d: AppData) => {
    dataRef.current = d;
    setData(d);
    dirty.current.clear();
    await saveAll(d);
    try { localStorage.setItem('mp-theme', d.settings.theme); } catch { /* ignore */ }
    setToday(todayISO(d.settings.timezone));
    setSaveState('saved');
  }, []);

  // تطبيق السمة
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', data.settings.theme === 'dark' ? '#080F21' : '#F6F3EB');
  }, [data.settings.theme]);

  const value = useMemo(() => ({ data, ready, today, saveState, update, setSettings, replaceAll, flush }), [data, ready, today, saveState, update, setSettings, replaceAll, flush]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}

export { DATA_KEYS };
