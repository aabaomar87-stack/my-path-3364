import { describe, expect, it } from 'vitest';
import { addDays, diffDays, formatHijri, isValidISO, startOfWeek, todayISO, minutesOfDay, weekday } from '../src/lib/dates';
import { digitSum, nextSymbolicDates, reduce, reduceDate, reduceDateBySection, symbolicKind, symbolicReasons } from '../src/lib/numerology';
import { activeCycle, cycleReport, cycleStreaks, dailyCompletion, goalProgress, financeTotals, monthShift, weakestAreas } from '../src/lib/stats';
import { emptyData } from '../src/lib/constants';
import { normalizeData } from '../src/lib/db';
import { datasetCSV, makeBackup, readBackup, remindersICS, toCSV } from '../src/lib/exporters';
import { dueReminders } from '../src/lib/notifications';
import { hashPin, verifyPin } from '../src/lib/crypto';
import type { Cycle, Goal } from '../src/lib/types';

describe('التواريخ والمنطقة الزمنية', () => {
  it('يحسب اليوم وفق توقيت مسقط (UTC+4)', () => {
    // 22:30 UTC يوم 14 ديسمبر = 02:30 يوم 15 ديسمبر في مسقط
    const d = new Date(Date.UTC(2026, 11, 14, 22, 30));
    expect(todayISO('Asia/Muscat', d)).toBe('2026-12-15');
    expect(todayISO('UTC', d)).toBe('2026-12-14');
    expect(minutesOfDay('Asia/Muscat', d)).toBe(150);
  });
  it('عمليات الأيام', () => {
    expect(addDays('2026-12-15', 32)).toBe('2027-01-16');
    expect(diffDays('2026-12-15', '2027-01-16')).toBe(32);
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(isValidISO('2026-02-30')).toBe(false);
    expect(weekday('2026-12-15')).toBe(2); // الثلاثاء
    expect(startOfWeek('2026-12-15')).toBe('2026-12-12'); // السبت
  });
  it('التاريخ الهجري', () => {
    expect(formatHijri('2026-12-15')).toMatch(/1448/);
  });
});

describe('حاسبة الأرقام', () => {
  it('تاريخ الميلاد 03/05/1969 مجموعه 33 ويختزل إلى 6', () => {
    const r = reduceDate('1969-05-03');
    expect(r.sum).toBe(33);
    expect(r.master).toBe(33);
    expect(r.final).toBe(33);
    expect(r.single).toBe(6);
    expect(r.steps).toEqual([33, 6]);
    expect(reduceDate('1969-05-03', false).final).toBe(6);
  });
  it('اختزال الأرقام', () => {
    expect(digitSum(1969)).toBe(25);
    expect(reduce(1969).steps).toEqual([25, 7]);
    expect(reduce('٢٠٢٦').sum).toBe(10);
    expect(reduce(29).final).toBe(11);
    expect(reduce(29, false).final).toBe(2);
    expect(reduce(0).final).toBe(0);
  });
  it('اختزال كل جزء على حدة', () => {
    expect(reduceDateBySection('2026-12-15')).toMatchObject({ day: 6, month: 3, year: 1, total: 10, final: 1 });
  });
  it('الأيام الرمزية', () => {
    [4, 13, 22, 31].forEach((d) => expect(symbolicKind(d)).toBe('four'));
    [6, 15, 24].forEach((d) => expect(symbolicKind(d)).toBe('six'));
    expect(symbolicKind(5)).toBeNull();
    expect(symbolicReasons('2026-12-05', '1969-05-03')).toContain('ذكرى يوم الميلاد');
    const next = nextSymbolicDates('2026-12-14', 2);
    expect(next[0].iso).toBe('2026-12-15');
  });
});

function makeCycle(): Cycle {
  return {
    id: 'c1', number: 1, startDate: '2026-12-15', length: 33, intention: '', status: 'active',
    habits: [{ id: 'h1', name: 'a' }, { id: 'h2', name: 'b' }],
    days: {
      '2026-12-15': { habits: ['h1', 'h2'], committed: false, success: 'x', challenge: '', mood: 8 },
      '2026-12-16': { habits: ['h1'], committed: true, success: '', challenge: 'y', mood: 6 },
      '2026-12-17': { habits: [], committed: false, success: '', challenge: '', mood: 0 },
      '2026-12-18': { habits: ['h1', 'h2'], committed: false, success: '', challenge: '', mood: 0 },
      '2026-12-19': { habits: ['h2', 'h1'], committed: false, success: '', challenge: '', mood: 0 }
    }
  };
}

describe('دورة 33 يوماً', () => {
  it('السلاسل والتقرير', () => {
    const c = makeCycle();
    const s = cycleStreaks(c, '2026-12-19');
    expect(s).toEqual({ current: 2, best: 2, committedDays: 4 });
    // اليوم الحالي لم يُسجل بعد: تُحسب السلسلة حتى الأمس
    expect(cycleStreaks(c, '2026-12-20').current).toBe(2);
    const r = cycleReport(c, '2026-12-19');
    expect(r.elapsedDays).toBe(5);
    expect(r.commitmentRate).toBe(80);
    expect(r.habitRates).toEqual([{ name: 'a', rate: 80 }, { name: 'b', rate: 60 }]);
    expect(r.successes).toBe(1);
    expect(r.challenges).toBe(1);
    expect(r.avgMood).toBe(7);
  });
});

describe('الإحصاءات', () => {
  it('نسبة إنجاز الهدف', () => {
    const g: Goal = { id: 'g', category: 'career', title: 't', description: '', priority: 'high', subtasks: [], createdAt: 0, manualProgress: 40 };
    expect(goalProgress(g)).toBe(40);
    g.subtasks = [{ id: '1', title: 'a', done: true, priority: 'low' }, { id: '2', title: 'b', done: false, priority: 'low' }, { id: '3', title: 'c', done: true, priority: 'low' }];
    expect(goalProgress(g)).toBe(67);
  });
  it('الإنجاز اليومي', () => {
    const d = emptyData();
    const day = '2026-12-15';
    expect(dailyCompletion(d, day).percent).toBe(0);
    d.tasks.push({ id: 't', title: 'x', date: day, done: true, priority: 'low', createdAt: 0 });
    d.sessions.push({ id: 's', type: 'growth', date: day, seconds: 33 * 60, completed: true, createdAt: 0 });
    d.ratings.push({ date: day, scores: { spiritual: 5, health: 5, family: 5, social: 5, career: 5, mental: 5 }, updatedAt: 0 });
    d.reviews.push({ date: day, achievements: '', challenges: '', expenses: '', decisions: '', score: 5, updatedAt: 0 });
    expect(dailyCompletion(d, day).percent).toBe(100);
    d.cycles.push(makeCycle());
    expect(activeCycle(d)?.id).toBe('c1');
    expect(dailyCompletion(d, day).items.find((i) => i.label === 'عادات الدورة')).toMatchObject({ done: 2, total: 2 });
  });
  it('المالية', () => {
    const d = emptyData();
    d.finance.push(
      { id: '1', type: 'income', amount: 1000, category: 'راتب', date: '2026-12-01', note: '', createdAt: 0 },
      { id: '2', type: 'expense', amount: 250.5, category: 'طعام', date: '2026-12-02', note: '', createdAt: 0 },
      { id: '3', type: 'saving', amount: 200, category: 'ادخار', date: '2026-12-03', note: '', createdAt: 0 }
    );
    expect(financeTotals(d)).toEqual({ income: 1000, expense: 250.5, saving: 200, balance: 549.5 });
    expect(monthShift(2026, 1, -1)).toBe('2025-12');
    expect(monthShift(2026, 12, 1)).toBe('2027-01');
  });
  it('أضعف المجالات', () => {
    const d = emptyData();
    d.ratings.push({ date: '2026-12-15', scores: { spiritual: 9, health: 3, family: 7, social: 5, career: 8, mental: 4 }, updatedAt: 0 });
    expect(weakestAreas(d, '2026-12-01', '2026-12-31').map((w) => w.area).slice(0, 2)).toEqual(['health', 'mental']);
  });
});

describe('البيانات والتصدير', () => {
  it('دمج الإعدادات القديمة مع الافتراضية', () => {
    const n = normalizeData({ settings: { theme: 'light' } as never, tasks: [{ id: 'x' } as never] });
    expect(n.settings.theme).toBe('light');
    expect(n.settings.timezone).toBe('Asia/Muscat');
    expect(n.settings.reminders.map((r) => r.time)).toEqual(['06:00', '16:00', '21:33', '19:00', '08:00', '20:00']);
    expect(n.tasks).toHaveLength(1);
    expect(n.goals).toEqual([]);
  });
  it('CSV مع BOM وتهريب الحقول', () => {
    const csv = toCSV([{ a: 'x,y', b: 'قال "مرحبا"' }]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('"x,y"');
    expect(csv).toContain('"قال ""مرحبا"""');
    expect(datasetCSV(emptyData(), 'ratings').split('\r\n')[0]).toContain('الجانب الروحي');
  });
  it('نسخة احتياطية عادية ومشفّرة', async () => {
    const d = emptyData();
    d.tasks.push({ id: 't', title: 'مهمة', date: '2026-12-15', done: false, priority: 'high', createdAt: 1 });
    const plain = await makeBackup(d);
    expect((await readBackup(plain)).tasks[0].title).toBe('مهمة');
    const enc = await makeBackup(d, 'secret');
    expect(enc).not.toContain('مهمة');
    expect((await readBackup(enc, 'secret')).tasks[0].title).toBe('مهمة');
    await expect(readBackup(enc, 'wrong')).rejects.toThrow('كلمة مرور');
    await expect(readBackup('{"x":1}')).rejects.toThrow();
  });
  it('تجزئة رمز القفل', async () => {
    const { hash, salt } = await hashPin('1234');
    expect(await verifyPin('1234', hash, salt)).toBe(true);
    expect(await verifyPin('1235', hash, salt)).toBe(false);
  });
  it('ملف ICS', () => {
    const d = emptyData();
    const ics = remindersICS(d, '2026-12-14');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;TZID=Asia/Muscat:20261215T213300');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=FR');
  });
});

describe('التذكيرات', () => {
  it('تُستحق في موعدها بتوقيت مسقط ولا تتكرر', () => {
    const d = emptyData();
    d.settings.notificationsEnabled = true;
    // 21:35 مسقط = 17:35 UTC
    const now = new Date(Date.UTC(2026, 11, 15, 17, 35));
    const due = dueReminders(d, '2026-12-15', now, () => false);
    expect(due.map((x) => x.r.id)).toContain('evening');
    expect(dueReminders(d, '2026-12-15', now, (k) => k.endsWith('evening')).map((x) => x.r.id)).not.toContain('evening');
    // 06:00 مسقط
    const morning = dueReminders(d, '2026-12-15', new Date(Date.UTC(2026, 11, 15, 2, 0)), () => false);
    expect(morning.map((x) => x.r.id)).toEqual(['morning']);
    // اليوم 15 رمزي — تذكير 08:00
    const sym = dueReminders(d, '2026-12-15', new Date(Date.UTC(2026, 11, 15, 4, 1)), () => false);
    expect(sym[0].r.id).toBe('symbolic');
    d.settings.notificationsEnabled = false;
    expect(dueReminders(d, '2026-12-15', now, () => false)).toHaveLength(0);
  });
});
