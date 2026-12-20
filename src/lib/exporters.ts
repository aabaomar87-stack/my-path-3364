// التصدير: CSV، النسخ الاحتياطي JSON (اختياري مشفّر)، وملف تقويم ICS للتذكيرات
import { normalizeData } from './db';
import { decryptText, encryptText, type EncryptedPayload } from './crypto';
import { EVENT_META, GOAL_META, GROWTH_META, LIFE_AREA_META, LOG_META } from './constants';
import { LIFE_AREAS, type AppData } from './types';
import { goalProgress } from './stats';
import { addDays } from './dates';

export function downloadBlob(content: BlobPart, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function csvCell(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(rows: Record<string, unknown>[], headers?: { key: string; label: string }[]): string {
  const hs = headers ?? Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k }));
  const lines = [hs.map((h) => csvCell(h.label)).join(',')];
  for (const r of rows) lines.push(hs.map((h) => csvCell(r[h.key])).join(','));
  return '\uFEFF' + lines.join('\r\n'); // BOM لدعم العربية في Excel
}

export type CsvDataset = 'finance' | 'ratings' | 'goals' | 'tasks' | 'sessions' | 'logs' | 'events' | 'reviews' | 'cycles' | 'experiments';

export const CSV_DATASETS: { id: CsvDataset; label: string }[] = [
  { id: 'finance', label: 'الدخل والمصروفات والادخار' },
  { id: 'ratings', label: 'تقييمات المجالات الستة' },
  { id: 'goals', label: 'الأهداف الأربعة والمهام الفرعية' },
  { id: 'tasks', label: 'المهام اليومية' },
  { id: 'sessions', label: 'جلسات المؤقت (33 / 6 دقائق)' },
  { id: 'reviews', label: 'المراجعات اليومية' },
  { id: 'logs', label: 'السجل الشخصي والقرارات' },
  { id: 'events', label: 'مواعيد التقويم' },
  { id: 'cycles', label: 'سجل دورات 33 يوماً' },
  { id: 'experiments', label: 'سجل تجارب «طلباتي»' }
];

export function datasetCSV(data: AppData, id: CsvDataset): string {
  switch (id) {
    case 'experiments': {
      const O = { pending: 'لم يُقيَّم', yes: 'تحقق', partial: 'تحقق جزئياً', no: 'لم يتحقق', unknown: 'لا يمكن التحقق' } as const;
      return toCSV(data.experiments.map((x) => ({ ...x, outcome: O[x.outcome], categories: x.categories.join(' / '), moodAfter: x.moodAfter ?? '', seq: x.seq ?? '', prediction: x.prediction ?? '', revisions: (x.predictionHistory ?? []).map((h) => `${h.text} (${h.reason})`).join(' / '), raml: (x.raml ?? []).join(' '), astro: x.astro ?? '', place: x.place ?? '', actions: x.actions ?? '', observeDays: x.observeDays ?? '' })), [
        { key: 'seq', label: 'الرقم' }, { key: 'date', label: 'التاريخ' }, { key: 'chosenTime', label: 'الموعد' }, { key: 'request', label: 'الطلب' }, { key: 'categories', label: 'الأبواب' },
        { key: 'calc', label: 'الحسابات' }, { key: 'moodBefore', label: 'الحالة قبل' }, { key: 'moodAfter', label: 'الحالة بعد' },
        { key: 'place', label: 'المكان' }, { key: 'astro', label: 'الهيئة' }, { key: 'raml', label: 'أمهات الرمل' }, { key: 'prediction', label: 'التوقع' }, { key: 'revisions', label: 'مراجعات التوقع' }, { key: 'observeDays', label: 'مدة الملاحظة' }, { key: 'actions', label: 'الأفعال' },
        { key: 'outcome', label: 'النتيجة' }, { key: 'events', label: 'ما حدث' }, { key: 'notes', label: 'ملاحظات' }
      ]);
    }
    case 'finance':
      return toCSV(data.finance.map((f) => ({ ...f, type: f.type === 'income' ? 'دخل' : f.type === 'expense' ? 'مصروف' : 'ادخار', goal: data.savingGoals.find((g) => g.id === f.savingGoalId)?.title ?? '' })), [
        { key: 'date', label: 'التاريخ' }, { key: 'type', label: 'النوع' }, { key: 'category', label: 'الفئة' },
        { key: 'amount', label: 'المبلغ' }, { key: 'goal', label: 'هدف الادخار' }, { key: 'note', label: 'ملاحظة' }
      ]);
    case 'ratings':
      return toCSV(data.ratings.map((r) => ({ date: r.date, ...r.scores, note: r.note ?? '' })), [
        { key: 'date', label: 'التاريخ' },
        ...LIFE_AREAS.map((a) => ({ key: a, label: LIFE_AREA_META[a].label })),
        { key: 'note', label: 'ملاحظة' }
      ]);
    case 'goals': {
      const rows: Record<string, unknown>[] = [];
      for (const g of data.goals) {
        rows.push({ cat: GOAL_META[g.category].label, title: g.title, sub: '', done: '', progress: goalProgress(g), due: g.dueDate ?? '', priority: g.priority });
        for (const s of g.subtasks) rows.push({ cat: GOAL_META[g.category].label, title: g.title, sub: s.title, done: s.done ? 'نعم' : 'لا', progress: '', due: s.dueDate ?? '', priority: s.priority });
      }
      return toCSV(rows, [
        { key: 'cat', label: 'المجال' }, { key: 'title', label: 'الهدف' }, { key: 'sub', label: 'مهمة فرعية' },
        { key: 'done', label: 'منجزة' }, { key: 'progress', label: 'نسبة الإنجاز %' }, { key: 'due', label: 'الموعد' }, { key: 'priority', label: 'الأولوية' }
      ]);
    }
    case 'tasks':
      return toCSV(data.tasks.map((t) => ({ ...t, done: t.done ? 'نعم' : 'لا' })), [
        { key: 'date', label: 'التاريخ' }, { key: 'time', label: 'الوقت' }, { key: 'title', label: 'المهمة' }, { key: 'priority', label: 'الأولوية' }, { key: 'done', label: 'منجزة' }
      ]);
    case 'sessions':
      return toCSV(data.sessions.map((s) => ({ ...s, type: s.type === 'growth' ? 'تطوير ذات' : 'تأمل', minutes: Math.round(s.seconds / 6) / 10, focus: s.focus && s.focus !== 'general' ? GROWTH_META[s.focus].label : 'عام' })), [
        { key: 'date', label: 'التاريخ' }, { key: 'type', label: 'النوع' }, { key: 'focus', label: 'المجال' }, { key: 'minutes', label: 'الدقائق' }, { key: 'note', label: 'ملاحظة' }
      ]);
    case 'reviews':
      return toCSV(data.reviews.map((r) => ({ ...r })), [
        { key: 'date', label: 'التاريخ' }, { key: 'score', label: 'تقييم اليوم' }, { key: 'achievements', label: 'الإنجازات' },
        { key: 'challenges', label: 'التحديات' }, { key: 'expenses', label: 'المصروفات' }, { key: 'decisions', label: 'القرارات' }
      ]);
    case 'logs':
      return toCSV(data.logs.map((l) => ({ ...l, kind: LOG_META[l.kind].label, tags: l.tags.join(' ') })), [
        { key: 'date', label: 'التاريخ' }, { key: 'kind', label: 'النوع' }, { key: 'title', label: 'العنوان' }, { key: 'body', label: 'التفاصيل' }, { key: 'tags', label: 'وسوم' }
      ]);
    case 'events':
      return toCSV(data.events.map((e) => ({ ...e, kind: EVENT_META[e.kind].label })), [
        { key: 'date', label: 'التاريخ' }, { key: 'time', label: 'الوقت' }, { key: 'kind', label: 'النوع' }, { key: 'title', label: 'العنوان' }, { key: 'note', label: 'ملاحظة' }
      ]);
    case 'cycles': {
      const rows: Record<string, unknown>[] = [];
      for (const c of data.cycles) {
        for (const [date, d] of Object.entries(c.days).sort()) {
          rows.push({
            cycle: c.number, date, habits: d.habits.map((h) => c.habits.find((x) => x.id === h)?.name).filter(Boolean).join(' / '),
            committed: d.committed ? 'نعم' : 'لا', success: d.success, challenge: d.challenge, mood: d.mood
          });
        }
      }
      return toCSV(rows, [
        { key: 'cycle', label: 'الدورة' }, { key: 'date', label: 'التاريخ' }, { key: 'habits', label: 'العادات المنجزة' }, { key: 'committed', label: 'ملتزم' },
        { key: 'success', label: 'النجاح' }, { key: 'challenge', label: 'التحدي' }, { key: 'mood', label: 'المزاج' }
      ]);
    }
  }
}

// ———————————————— النسخ الاحتياطي ————————————————

export interface BackupFile {
  app: 'MY-PATH-3364';
  version: 1;
  exportedAt: string;
  encrypted: boolean;
  payload: AppData | EncryptedPayload;
}

export async function makeBackup(data: AppData, password?: string): Promise<string> {
  const clean: AppData = { ...data, settings: { ...data.settings } };
  const file: BackupFile = {
    app: 'MY-PATH-3364', version: 1, exportedAt: new Date().toISOString(), encrypted: !!password,
    payload: password ? await encryptText(JSON.stringify(clean), password) : clean
  };
  return JSON.stringify(file, null, password ? 0 : 2);
}

export class BackupError extends Error {}

export async function readBackup(text: string, password?: string): Promise<AppData> {
  let file: BackupFile;
  try { file = JSON.parse(text); } catch { throw new BackupError('الملف ليس نسخة احتياطية صالحة (JSON غير صحيح).'); }
  if (!file || file.app !== 'MY-PATH-3364' || !file.payload) throw new BackupError('هذا الملف ليس نسخة احتياطية من تطبيق MY PATH.');
  let payload: unknown = file.payload;
  if (file.encrypted) {
    if (!password) throw new BackupError('النسخة مشفّرة؛ أدخل كلمة مرور النسخة.');
    try { payload = JSON.parse(await decryptText(file.payload as EncryptedPayload, password)); } catch { throw new BackupError('كلمة مرور النسخة غير صحيحة.'); }
  }
  return normalizeData(payload as Partial<AppData>);
}

// ———————————————— ملف التقويم ICS ————————————————

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function icsEscape(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/** ملف ICS بتذكيرات متكررة — بديل موثوق للإشعارات على iOS/Android يعمل عبر تطبيق التقويم في الجهاز */
export function remindersICS(data: AppData, today: string): string {
  const s = data.settings;
  const tz = s.timezone;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const start = (s.programStart > today ? s.programStart : today).replace(/-/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MY PATH 3364//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:MY PATH 33 | 6 | 4', `X-WR-TIMEZONE:${tz}`];
  for (const r of s.reminders) {
    if (!r.enabled || r.kind === 'symbolic') continue;
    const [h, m] = r.time.split(':');
    lines.push(
      'BEGIN:VEVENT', `UID:mypath-${r.id}@local`, `DTSTAMP:${stamp}`, `DTSTART;TZID=${tz}:${start}T${h}${m}00`, 'DURATION:PT10M',
      r.kind === 'weekly' ? `RRULE:FREQ=WEEKLY;BYDAY=${DAY_CODES[r.weekday ?? 5]}` : 'RRULE:FREQ=DAILY',
      `SUMMARY:${icsEscape('MY PATH — ' + r.label)}`, `DESCRIPTION:${icsEscape(r.description)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(r.label)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'
    );
  }
  // المواعيد الرمزية خلال الأشهر الثلاثة القادمة
  const sym = data.settings.reminders.find((r) => r.id === 'symbolic');
  if (sym?.enabled) {
    for (let i = 0; i < 92; i++) {
      const iso = addDays(today, i);
      const d = Number(iso.slice(8));
      if ([4, 13, 22, 31, 6, 15, 24].includes(d)) {
        const day = iso.replace(/-/g, '');
        const [h, m] = sym.time.split(':');
        lines.push('BEGIN:VEVENT', `UID:mypath-sym-${day}@local`, `DTSTAMP:${stamp}`, `DTSTART;TZID=${tz}:${day}T${h}${m}00`, 'DURATION:PT10M',
          `SUMMARY:${icsEscape(`MY PATH — موعد رمزي (${[4, 13, 22, 31].includes(d) ? '4' : '6'})`)}`,
          `DESCRIPTION:${icsEscape('يوم رمزي للتحفيز والتنظيم — مناسب لمراجعة الأهداف وتوثيق الإنجازات.')}`, 'END:VEVENT');
      }
    }
  }
  for (const e of data.events) {
    if (e.date < today) continue;
    const day = e.date.replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:mypath-ev-${e.id}@local`, `DTSTAMP:${stamp}`,
      e.time ? `DTSTART;TZID=${tz}:${day}T${e.time.replace(':', '')}00` : `DTSTART;VALUE=DATE:${day}`,
      e.time ? 'DURATION:PT1H' : `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, '')}`,
      `SUMMARY:${icsEscape(e.title)}`, `DESCRIPTION:${icsEscape(EVENT_META[e.kind].label + (e.note ? ' — ' + e.note : ''))}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
