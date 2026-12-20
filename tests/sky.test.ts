import { describe, expect, test } from 'vitest';
import { ageAt, birthChart, currentFirdar, dignityOf, dispositors, firdaria, mansionVisits, MANSIONS, profection, signOf } from '../src/lib/sky';
import { ADHKAR, adhkarStreak, dayProgress } from '../src/lib/adhkar';
import { addDays } from '../src/lib/dates';
import { defaultSettings } from '../src/lib/constants';
import { birthMansion, notifyEvents } from '../src/lib/mytimes';
import { normalizeData } from '../src/lib/db';

const MUSCAT = { lat: 23.588, lon: 58.3829, tz: 4 };
// قيم مرجعية مستقلة (PyEphem) لمثال محايد: 2000-01-01 الساعة 12:00 بتوقيت مسقط
describe('خريطة الميلاد', () => {
  const c = birthChart('2000-01-01', '12:00', MUSCAT);
  const at = (id: string) => c.planets.find((p) => p.id === id)!;

  test('مواضع الكواكب ضمن دقة 0.2°', () => {
    const ref: Record<string, number> = { sun: 280.21, moon: 221.32, mercury: 271.64, venus: 241.37, mars: 327.84, jupiter: 25.25, saturn: 40.4 };
    for (const [id, lon] of Object.entries(ref)) expect(Math.abs(at(id).lon - lon)).toBeLessThan(0.2);
  });

  test('الطالع والمنزلة والقمر وسهم السعادة', () => {
    expect(c.isDay).toBe(true);
    expect(signOf(c.asc)).toBe(0); // الحمل
    expect(Math.abs(c.asc - 11.62)).toBeLessThan(0.3);
    expect(c.ascLord).toBe('mars');
    expect(MANSIONS[c.moonMansion]).toBe('القلب');
    expect(Math.abs(c.moonIllum - 24.36)).toBeLessThan(0.5);
    expect(c.fortuneSign).toBe(10); // الدلو
  });

  test('الأحوال والعناصر وسلسلة التسليم', () => {
    expect(at('moon').dignity).toBe('fall');
    expect(at('sun').dignity).toBe('peregrine');
    expect(c.elements).toEqual({ fire: 2, earth: 3, air: 1, water: 1 });
    expect(c.finalDispositor).toBeNull(); // زحل ← الزهرة ← المشتري ← المريخ ← زحل (حلقة)
    expect(dignityOf('sun', 0, true)).toBe('exaltation');
    expect(dignityOf('saturn', 0, true)).toBe('fall');
    expect(dignityOf('mars', 7, false)).toBe('domicile');
    expect(dignityOf('mercury', 8, true)).toBe('detriment');
    expect(dispositors([{ id: 'mars', sign: 7 }, { id: 'moon', sign: 2 }, { id: 'mercury', sign: 8 }, { id: 'jupiter', sign: 0 }]).final).toBe('mars');
  });

  test('الطالع يتغيّر خلال اليوم', () => {
    const signs = new Set(['06:00', '10:00', '14:00', '18:00', '22:00'].map((t) => birthChart('2000-01-01', t, MUSCAT).ascSign));
    expect(signs.size).toBeGreaterThanOrEqual(4);
  });
});

describe('مراحل العمر', () => {
  test('الفردارات النهارية مجموعها 75 سنة وتبدأ بالشمس', () => {
    const f = firdaria(true);
    expect(f[0].lord).toBe('sun');
    expect(f.at(-1)!.endAge).toBe(75);
    expect(firdaria(false)[0].lord).toBe('moon');
  });
  test('ديسمبر 2026 (العمر 26): فردار عطارد، قسم المريخ، والتالي القمر', () => {
    const c = birthChart('2000-01-01', '12:00', MUSCAT);
    const f = currentFirdar(true, ageAt(c.date, new Date('2026-12-20T12:00:00Z')));
    expect(f.period?.lord).toBe('mercury');
    expect(f.sub?.lord).toBe('mars');
    expect(f.next?.lord).toBe('moon');
  });
  test('الانتهاء: سنة 26 من طالع الحمل = الجوزاء وصاحبها عطارد', () => {
    expect(profection(0, 26)).toEqual({ sign: 2, lord: 'mercury', house: 3 });
  });
});

describe('منازل القمر', () => {
  test('عودة القمر إلى الهنعة في ديسمبر 2026 (توقيت عُمان)', () => {
    const v = mansionVisits(5, new Date('2026-12-20T00:00:00Z'), 2);
    expect(v).toHaveLength(2);
    const local = (d: Date) => new Date(d.getTime() + 4 * 3600000).toISOString().slice(0, 16);
    expect(local(v[0].start)).toMatch(/^2026-12-22T09:(1|2)/);
    expect(local(v[0].end)).toMatch(/^2026-12-23T05:4/);
    expect(local(v[1].start)).toMatch(/^2027-01-18T19:/);
  });

  test('تنبيه عودة القمر يظهر في يومه فقط، ويحتاج ساعة الميلاد', () => {
    const s = defaultSettings();
    s.birthDate = '2000-01-01';
    s.myTimes = { ...s.myTimes, placeId: 'muscat', birthPlaceId: 'muscat' };
    expect(birthMansion(s)).toBeNull();
    s.myTimes = { ...s.myTimes, birthTime: '12:00' };
    expect(birthMansion(s)).toBe(17); // القلب
    const first = mansionVisits(17, new Date('2026-12-20T00:00:00Z'), 1)[0];
    const day = new Date(first.start.getTime() + 4 * 3600000).toISOString().slice(0, 10);
    const ev = notifyEvents(day, s).find((e) => e.key.endsWith('-mansion'));
    expect(ev?.title).toContain('القلب');
    expect(ev?.at).toBe(first.start.getTime());
    expect(notifyEvents(addDays(day, -2), s).some((e) => e.key.endsWith('-mansion'))).toBe(false);
  });
});

describe('الأذكار', () => {
  test('التقدم والسلسلة', () => {
    expect(dayProgress({}).done).toBe(0);
    const all = Object.fromEntries(ADHKAR.map((d) => [d.id, d.target]));
    expect(dayProgress(all).pct).toBe(100);
    const days = [{ date: '2026-12-18', counts: { kursi: 1 } }, { date: '2026-12-19', counts: { kursi: 1 } }];
    expect(adhkarStreak(days, '2026-12-20', addDays)).toBe(2);
    expect(adhkarStreak([...days, { date: '2026-12-20', counts: { subhan: 3 } }], '2026-12-20', addDays)).toBe(3);
  });
  test('البيانات القديمة بلا أذكار تُكمَّل تلقائياً', () => {
    const d = normalizeData({ settings: { ...defaultSettings(), myTimes: undefined } as never });
    expect(d.adhkar).toEqual([]);
    expect(d.settings.myTimes.birthTime).toBe('');
    expect(d.settings.myTimes.notify.mansion).toBe(true);
  });
  test('لا تحتوي الافتراضيات أي وقت ميلاد', () => {
    expect(defaultSettings().myTimes.birthTime).toBe('');
  });
});
