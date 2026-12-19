// الإشعارات المحلية — تعمل أثناء فتح التطبيق أو بقائه في الخلفية القريبة.
// لا يوجد خادم دفع (Push) حفاظاً على الخصوصية؛ لذلك نوفّر أيضاً تصدير التذكيرات إلى تقويم الجهاز (ICS).
import { addDays, minutesOfDay, nowParts, hmToMinutes } from './dates';
import { symbolicReasons } from './numerology';
import type { AppData, ReminderSetting } from './types';
import { growthSeconds } from './stats';

export type PermissionState = NotificationPermission | 'unsupported';

export function notificationSupport(): PermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!('Notification' in window)) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

export async function showSystemNotification(title: string, body: string, tag?: string): Promise<boolean> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const opts: NotificationOptions = { body, tag, icon: `${import.meta.env.BASE_URL}icon-192.png`, badge: `${import.meta.env.BASE_URL}icon-192.png`, lang: 'ar', dir: 'rtl' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) { await reg.showNotification(title, opts); return true; }
  } catch { /* fallback */ }
  try { new Notification(title, opts); return true; } catch { return false; }
}

export function platformInfo() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  return { ios, android, standalone };
}

const firedKey = (date: string, id: string) => `mp-fired-${date}-${id}`;

/** يحدد التذكيرات المستحقة الآن (ضمن نافذة 10 دقائق بعد الموعد ولم تُرسل اليوم) */
export function dueReminders(data: AppData, today: string, now = new Date(), wasFired: (k: string) => boolean): { r: ReminderSetting; title: string; body: string }[] {
  const s = data.settings;
  if (!s.notificationsEnabled) return [];
  const mins = minutesOfDay(s.timezone, now);
  const out: { r: ReminderSetting; title: string; body: string }[] = [];
  const p = nowParts(s.timezone, now);
  const wd = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
  for (const r of s.reminders) {
    if (!r.enabled) continue;
    const t = hmToMinutes(r.time);
    if (mins < t || mins > t + 10) continue;
    if (wasFired(firedKey(today, r.id))) continue;
    if (r.kind === 'weekly' && wd !== (r.weekday ?? 5)) continue;
    let body = r.description;
    if (r.kind === 'growth') {
      const done = growthSeconds(data, today);
      if (done >= s.growthTargetMinutes * 60) continue;
      body = `أنجزت ${Math.round(done / 60)} من ${s.growthTargetMinutes} دقيقة اليوم. أكمل ما تبقّى.`;
    }
    if (r.kind === 'symbolic') {
      const todayR = symbolicReasons(today, s.birthDate);
      const tomorrowR = symbolicReasons(addDays(today, 1), s.birthDate);
      if (!todayR.length && !tomorrowR.length) continue;
      body = todayR.length ? `اليوم موعد رمزي: ${todayR.join('، ')}. وقت مناسب لمراجعة الأهداف وتوثيق الإنجازات.` : `غداً موعد رمزي: ${tomorrowR.join('، ')}.`;
    }
    out.push({ r, title: `MY PATH · ${r.label}`, body });
  }
  return out;
}

export function markFired(today: string, id: string) {
  try { localStorage.setItem(firedKey(today, id), '1'); } catch { /* ignore */ }
}

export function isFired(key: string) {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

export function cleanupFired(today: string) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith('mp-fired-') && !k.startsWith(`mp-fired-${today}`)) localStorage.removeItem(k);
    }
  } catch { /* ignore */ }
}
