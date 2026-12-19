// أدوات التاريخ — كل التواريخ تُخزَّن بصيغة YYYY-MM-DD وتُحسب وفق المنطقة الزمنية المختارة (افتراضياً Asia/Muscat)

export const DEFAULT_TZ = 'Asia/Muscat';
export const LOCALE = 'ar-u-nu-latn';

export const AR_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

const pad = (n: number) => String(n).padStart(2, '0');

/** الأجزاء الحالية للتاريخ والوقت في منطقة زمنية محددة */
export function nowParts(tz = DEFAULT_TZ, d: Date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const p: Record<string, string> = {};
  for (const part of fmt.formatToParts(d)) p[part.type] = part.value;
  return {
    year: +p.year, month: +p.month, day: +p.day,
    hour: +p.hour, minute: +p.minute, second: +p.second
  };
}

export function todayISO(tz = DEFAULT_TZ, d: Date = new Date()): string {
  const p = nowParts(tz, d);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** دقائق منذ منتصف الليل في المنطقة الزمنية */
export function minutesOfDay(tz = DEFAULT_TZ, d: Date = new Date()): number {
  const p = nowParts(tz, d);
  return p.hour * 60 + p.minute;
}

export function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function toISO(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** تحويل إلى Date بتوقيت UTC ظهراً لتفادي مشاكل التوقيت الصيفي */
export function isoToUTC(iso: string): Date {
  const { y, m, d } = parseISO(iso);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function addDays(iso: string, n: number): string {
  const dt = isoToUTC(iso);
  dt.setUTCDate(dt.getUTCDate() + n);
  return toISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(a: string, b: string): number {
  return Math.round((isoToUTC(b).getTime() - isoToUTC(a).getTime()) / 86400000);
}

export function weekday(iso: string): number {
  return isoToUTC(iso).getUTCDay();
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function isValidISO(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const { y, m, d } = parseISO(iso);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}

export function formatGregorian(iso: string, opts: { weekday?: boolean } = {}): string {
  const { y, m, d } = parseISO(iso);
  const wd = opts.weekday ? `${AR_WEEKDAYS[weekday(iso)]}، ` : '';
  return `${wd}${d} ${AR_MONTHS[m - 1]} ${y}`;
}

export function formatShort(iso: string): string {
  const { y, m, d } = parseISO(iso);
  return `${pad(d)}/${pad(m)}/${y}`;
}

export function formatHijri(iso: string, style: 'long' | 'short' = 'long'): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      timeZone: 'UTC', day: 'numeric', month: style === 'long' ? 'long' : 'numeric', year: 'numeric'
    }).format(isoToUTC(iso));
  } catch {
    return '';
  }
}

/** اليوم الهجري فقط (رقم) لعرضه في خلايا التقويم */
export function hijriDay(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', day: 'numeric' }).format(isoToUTC(iso));
  } catch {
    return '';
  }
}

export function hijriMonthLabel(y: number, m: number): string {
  const first = toISO(y, m, 1);
  const last = toISO(y, m, daysInMonth(y, m));
  const f = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(isoToUTC(iso));
    } catch { return ''; }
  };
  const a = f(first), b = f(last);
  return a === b ? a : `${a} – ${b}`;
}

export function formatTime(tz = DEFAULT_TZ, d: Date = new Date()): string {
  const p = nowParts(tz, d);
  return `${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
}

/** تحويل "HH:MM" إلى دقائق */
export function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatHM12(hm: string): string {
  const [h, m] = hm.split(':').map(Number);
  const period = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${pad(h12)}:${pad(m)} ${period}`;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${pad(m)}:${pad(sec)}`;
}

export function minutesLabel(seconds: number): string {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} د`;
  return `${Math.floor(m / 60)} س ${m % 60} د`;
}

/** بداية الأسبوع (السبت) — شائع في عُمان والخليج */
export function startOfWeek(iso: string): string {
  const wd = weekday(iso); // 0 = الأحد … 6 = السبت
  const offset = (wd + 1) % 7; // السبت = 0
  return addDays(iso, -offset);
}

export function rangeDays(from: string, to: string): string[] {
  const out: string[] = [];
  const n = diffDays(from, to);
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}
