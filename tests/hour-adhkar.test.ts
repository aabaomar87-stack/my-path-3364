import { describe, expect, it } from 'vitest';
import { hourAdhkar, HOUR_ADHKAR_NOTE, planetPurposes, timeSlot } from '../src/lib/hourAdhkar';
import type { Moment } from '../src/lib/mytimes';

const m = (id: Moment['id'], start: number, end?: number): Moment => ({ id, start, end, title: '', proof: '', suggestion: '', sunnah: true });
const day = [m('fajr', 300, 350), m('sunrise', 350, 365), m('duha', 365, 710), m('zawal', 720), m('asr', 930), m('maghrib', 1080), m('isha', 1160), m('lastThird', 1520, 1740)];
const fri = [...day, m('fridayLastHour', 1025, 1080)];

describe('أذكار الساعة', () => {
  it('الوقت الشرعي', () => {
    expect(timeSlot(day, 400)).toBe('morning');
    expect(timeSlot(day, 800)).toBe('day');
    expect(timeSlot(day, 1000)).toBe('evening');
    expect(timeSlot(day, 1300)).toBe('night');
    expect(timeSlot(day, 100, day)).toBe('lastThird');
    expect(timeSlot(day, 10, day)).toBe('night');
    expect(timeSlot(fri, 1050)).toBe('fridayLastHour');
  });
  it('أذكار الصباح والمساء بأعدادها الواردة', () => {
    const a = hourAdhkar('sun', 'morning');
    expect(a.timeAdhkar.length).toBeGreaterThan(0);
    expect(a.timeAdhkar.every((d) => /صباح/.test(d.when))).toBe(true);
    expect(hourAdhkar('sun', 'evening').timeAdhkar.some((d) => d.id === 'kalimat')).toBe(true);
    expect(hourAdhkar('sun', 'night').timeAdhkar.map((d) => d.id)).toContain('kursi');
  });
  it('أدعية أغراض الكوكب: الدليل الأول أولاً وكل دعاء بمصدره', () => {
    const p = planetPurposes('venus');
    expect(p[0].primary).toBe(true);
    expect(p.some((x) => x.cat.id === 'love')).toBe(true);
    const a = hourAdhkar('venus', 'day');
    expect(a.duas.length).toBeGreaterThan(0);
    expect(a.duas.every((d) => d.source.length > 0)).toBe(true);
    expect(new Set(a.duas.map((d) => d.text)).size).toBe(a.duas.length);
  });
  it('التصريح بأنه لا نص يخص الكوكب', () => {
    expect(HOUR_ADHKAR_NOTE).toContain('لا يوجد في القرآن ولا في السنة');
  });
});
