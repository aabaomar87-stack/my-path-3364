import { describe, expect, it } from 'vitest';
import { checkCrescent, DEFAULT_HIJRI, omanMonthStarts, setHijriConfig, toHijri, umalquraParts } from '../src/lib/hijri';
import { formatHijri } from '../src/lib/dates';
import { normalizeData } from '../src/lib/db';
import { defaultSettings } from '../src/lib/constants';

const start = (y: number, m: number, cfg = DEFAULT_HIJRI) =>
  omanMonthStarts('2024-01-01', '2025-12-31', cfg).find((s) => s.y === y && s.m === m)?.start;

describe('التقويم الهجري العُماني (رؤية الهلال من مسقط)', () => {
  it('بدايات رمضان وشوال 1445 و1446', () => {
    expect(start(1445, 9)).toBe('2024-03-12');
    expect(start(1445, 10)).toBe('2024-04-10');
    expect(start(1446, 9)).toBe('2025-03-02'); // بعد السعودية بيوم (أم القرى: 1 مارس)
    expect(start(1446, 10)).toBe('2025-03-31');
    expect(umalquraParts('2025-03-01')).toMatchObject({ y: 1446, m: 9, d: 1 });
  });
  it('كل شهر 29 أو 30 يوماً، ويبدأ بعد الاقتران', () => {
    const s = omanMonthStarts('2024-01-01', '2026-12-31');
    for (let i = 1; i < s.length; i++) {
      const days = (Date.parse(s[i].start) - Date.parse(s[i - 1].start)) / 86400000;
      expect([29, 30]).toContain(days);
      expect(Date.parse(`${s[i].start}T00:00:00+04:00`)).toBeGreaterThan(s[i].check.conjunction);
    }
  });
  it('الهلال لا يُرى إذا غرب قبل الشمس', () => {
    const s = omanMonthStarts('2025-03-01', '2025-04-10').find((x) => x.m === 10)!;
    expect(s.check.zone).toBe('D');
    expect(checkCrescent('2025-03-30', s.check.conjunction).zone).not.toBe('D');
  });
  it('التصحيح اليدوي بإعلان الوزارة يحرّك بداية الشهر والتاريخ الهجري', () => {
    const cfg = { ...DEFAULT_HIJRI, adjust: { '1446-9': -1 } };
    expect(start(1446, 9, cfg)).toBe('2025-03-01');
    expect(toHijri('2025-03-02', cfg)).toMatchObject({ m: 9, d: 2 });
    expect(toHijri('2025-03-02', DEFAULT_HIJRI)).toMatchObject({ m: 9, d: 1, y: 1446 });
  });
  it('الأيام الأخيرة من الشهر تبقى صحيحة', () => {
    expect(toHijri('2025-03-30')).toMatchObject({ m: 9, d: 29 });
    expect(toHijri('2025-03-31')).toMatchObject({ m: 10, d: 1, monthName: 'شوال' });
  });
  it('اختيار أم القرى يعيد تقويم السعودية، والتنسيق العام يتبع الإعداد', () => {
    setHijriConfig({ ...DEFAULT_HIJRI, system: 'umalqura' });
    expect(formatHijri('2025-03-01')).toBe('1 رمضان 1446 هـ');
    setHijriConfig(DEFAULT_HIJRI);
    expect(formatHijri('2025-03-01')).toBe('30 شعبان 1446 هـ');
    expect(formatHijri('2025-03-02')).toBe('1 رمضان 1446 هـ');
  });
  it('الإعدادات القديمة بلا hijri تأخذ الافتراضي (عُمان)', () => {
    const d = normalizeData({ settings: { ...defaultSettings(), hijri: undefined } as never });
    expect(d.settings.hijri).toEqual({ system: 'oman', criterion: 'B', adjust: {} });
  });
});
