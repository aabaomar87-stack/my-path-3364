import { describe, expect, it } from 'vitest';
import { HOUR_LORDS_KABIR, HOUR_LORDS_TAFHIM, PLANET_SIGNIF, PLANET_SIGNIF_CAVEAT, UNAVAILABLE, cite, HERITAGE_SOURCES } from '../src/lib/heritage';
import { planetAt } from '../src/lib/hourKB';

const CHALDEAN = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'] as const;

describe('«المدخل الكبير» و«التفهيم»', () => {
  it('النصوص منقولة بصفحاتها', () => {
    const kabir = [...HOUR_LORDS_KABIR, PLANET_SIGNIF_CAVEAT, ...Object.values(PLANET_SIGNIF)];
    expect(kabir).toHaveLength(12);
    for (const q of kabir) {
      expect(q.source).toBe('abumashar_kabir');
      expect(Number(q.page) % 2).toBe(0); // النص العربي في الصفحات الزوجية
      expect(q.text.length).toBeGreaterThan(80);
    }
    expect(PLANET_SIGNIF.jupiter.page).toBe('804');
    expect(PLANET_SIGNIF.jupiter.text).toContain('والفهم والحكمة');
    expect(HOUR_LORDS_KABIR[1].text).toContain('مائة وثمانيا وستين ساعة');
    for (const q of HOUR_LORDS_TAFHIM) { expect(q.source).toBe('biruni'); expect(q.page).toMatch(/^39\d \(ترجمة رايت ص\d+/); }
    expect(cite(HOUR_LORDS_TAFHIM[1])).toContain('الفقرة 391');
    expect(cite(PLANET_SIGNIF.sun)).toContain('ص808');
    expect(HERITAGE_SOURCES.biruni.via).toContain('[؟]');
  });
  it('لا تُذكر الفقرات المنقولة على أنها غير متوفرة', () => {
    expect(UNAVAILABLE.some((u) => u.title.includes('المدخل الكبير'))).toBe(false);
    expect(UNAVAILABLE.find((u) => u.title.includes('التفهيم'))!.why).toContain('390');
  });
  it('حساب التطبيق يطابق نص أبي معشر: الأحد للشمس ثم الزهرة… والرابعة والعشرون لعطارد، والاثنين للقمر، وآخر ساعات السبت للمريخ', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 13, 14, 15].map((i) => planetAt(0, i))).toEqual(['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars', 'sun', 'jupiter', 'mars', 'sun']);
    expect(planetAt(0, 24)).toBe('mercury');
    expect(planetAt(1, 1)).toBe('moon');
    expect(planetAt(1, 2)).toBe('saturn');
    expect(planetAt(1, 24)).toBe('jupiter');
    expect(planetAt(2, 1)).toBe('mars');
    expect(planetAt(6, 24)).toBe('mars');
  });
  it('قول البيروني: صاحب الليل هو الثالث عشر من صاحب اليوم في التعديد المتحدر', () => {
    for (let wd = 0; wd < 7; wd++) {
      const day = planetAt(wd, 1);
      expect(planetAt(wd, 13)).toBe(CHALDEAN[(CHALDEAN.indexOf(day as typeof CHALDEAN[number]) + 12) % 7]);
    }
  });
});
