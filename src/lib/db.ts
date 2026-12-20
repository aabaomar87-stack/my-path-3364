// طبقة التخزين المحلي عبر IndexedDB — لا تُرسل أي بيانات إلى خوادم خارجية
import { openDB, type IDBPDatabase } from 'idb';
import { emptyData, defaultSettings } from './constants';
import type { AppData } from './types';

const DB_NAME = 'my-path-3364';
const DB_VERSION = 1;
const STORE = 'data';

let dbPromise: Promise<IDBPDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
      }
    });
  }
  return dbPromise;
}

export const DATA_KEYS = Object.keys(emptyData()) as (keyof AppData)[];

/** دمج الإعدادات المحفوظة مع الافتراضية (لإضافة حقول جديدة بعد التحديثات) */
export function normalizeData(raw: Partial<AppData>): AppData {
  const base = emptyData();
  const out = { ...base } as AppData;
  for (const k of DATA_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (k === 'settings') continue;
    if (Array.isArray(v)) (out as unknown as Record<string, unknown>)[k] = v;
  }
  const s = (raw.settings ?? {}) as Partial<AppData['settings']>;
  const def = defaultSettings();
  const reminders = def.reminders.map((r) => {
    const saved = s.reminders?.find((x) => x.id === r.id);
    return saved ? { ...r, ...saved, label: r.label, description: r.description, kind: r.kind } : r;
  });
  const mt = (s.myTimes ?? {}) as Partial<AppData['settings']['myTimes']>;
  const myTimes = { ...def.myTimes, ...mt, custom: { ...def.myTimes.custom, ...(mt.custom ?? {}) }, notify: { ...def.myTimes.notify, ...(mt.notify ?? {}) } };
  out.settings = { ...def, ...s, reminders, lock: { ...def.lock, ...(s.lock ?? {}) }, myTimes, requests: { ...def.requests, ...(s.requests ?? {}) }, hijri: { ...def.hijri, ...(s.hijri ?? {}), adjust: { ...(s.hijri?.adjust ?? {}) } } };
  return out;
}

export async function loadAll(): Promise<AppData> {
  const d = await db();
  const tx = d.transaction(STORE, 'readonly');
  const raw: Partial<AppData> = {};
  for (const k of DATA_KEYS) {
    const v = await tx.store.get(k);
    if (v !== undefined) (raw as Record<string, unknown>)[k] = v;
  }
  await tx.done;
  return normalizeData(raw);
}

export async function saveKeys(data: AppData, keys: (keyof AppData)[]): Promise<void> {
  if (!keys.length) return;
  const d = await db();
  const tx = d.transaction(STORE, 'readwrite');
  for (const k of keys) await tx.store.put(structuredClone(data[k]), k);
  await tx.done;
}

export async function saveAll(data: AppData): Promise<void> {
  await saveKeys(data, DATA_KEYS);
}

export async function clearAll(): Promise<void> {
  const d = await db();
  await d.clear(STORE);
}

/** طلب تخزين دائم كي لا يحذف المتصفح البيانات تلقائياً عند امتلاء المساحة */
export async function requestPersistence(): Promise<boolean | null> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch { /* ignore */ }
  return null;
}
