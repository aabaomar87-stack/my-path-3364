import { describe, expect, it } from 'vitest';
import {
  detectGhaya, GHAYA_MANSIONS, GHAYA_PLANETS, isHarmfulRequest, KEY_TEXTS, mansionsFor, moonChecks, NOT_IN_MANSIONS, scanUrl, searchOcr, STRUCTURE
} from '../src/lib/ghaya';
import { currentSky, isDayAt } from '../src/lib/sky';

const main = (t: string) => detectGhaya(t).purposes.find((p) => p !== 'planet' && p !== 'hour') ?? detectGhaya(t).purposes[0];

describe('فهم الطلب بالمرادفات (أمثلة المواصفة التسعة)', () => {
  const cases: [string, string][] = [
    ['أريد مساعدة شخص مريض', 'healing'],
    ['أريد زيادة حسن القبول', 'acceptance'],
    ['أريد تقوية الذاكرة والفهم', 'memory'],
    ['أريد الإصلاح بين شخصين', 'friendship'],
    ['أريد تحسين المودة بين الزوجين', 'spouses'],
    ['أريد معرفة ما ورد عن الرزق والتجارة', 'trade'],
    ['أريد معرفة دلالة الساعة الكوكبية الحالية', 'hour'],
    ['أريد معرفة ما ورد في الكتاب عن كوكب المشتري', 'planet'],
    ['أريد معرفة المنافع المنسوبة إلى الزهرة', 'planet']
  ];
  for (const [t, p] of cases) it(t, () => expect(main(t)).toBe(p));
  it('يستخرج الكوكب المذكور', () => {
    expect(detectGhaya('ما ورد عن كوكب المشتري').planets).toEqual(['jupiter']);
    expect(detectGhaya('المنافع المنسوبة إلى الزهرة').planets).toEqual(['venus']);
  });
  it('«الكتاب» لا يُفهم غرض علم، و«طريقة» لا تُفهم سفراً', () => {
    expect(detectGhaya('ما ورد في الكتاب').purposes).not.toContain('learning');
    expect(detectGhaya('ما طريقة العمل').purposes).not.toContain('travel');
  });
});

describe('منازل القمر عند الكتاب', () => {
  it('ثمانٍ وعشرون منزلة بصور 17–21', () => {
    expect(GHAYA_MANSIONS).toHaveLength(28);
    for (const m of GHAYA_MANSIONS) expect(m.image).toBeGreaterThanOrEqual(17), expect(m.image).toBeLessThanOrEqual(21);
  });
  it('الشفاء في منازل يذكر فيها البرء أو المداواة', () => {
    const h = mansionsFor('healing');
    expect(h.length).toBeGreaterThanOrEqual(4);
    for (const x of h) expect(x.items.join()).toMatch(/برء|مداوا|تداوي|الدواء/);
  });
  it('الزوجان والتجارة والسفر لها منازل', () => {
    expect(mansionsFor('spouses').length).toBeGreaterThan(3);
    expect(mansionsFor('trade').length).toBeGreaterThan(3);
    expect(mansionsFor('travel').length).toBeGreaterThan(3);
  });
  it('القبول والذاكرة والطمأنينة لا منزلة لها، ويُصرَّح بذلك', () => {
    for (const p of NOT_IN_MANSIONS) expect(mansionsFor(p)).toEqual([]);
  });
  it('لا تظهر الأغراض الضارة في نتائج المنافع', () => {
    for (const p of ['healing', 'spouses', 'friendship', 'trade', 'travel'] as const)
      for (const h of mansionsFor(p)) for (const it of h.items) expect(GHAYA_MANSIONS[h.index].harmful).not.toContain(it);
  });
});

describe('شروط القمر محسوبة على الهيئة', () => {
  it('خمسة شروط لكل لحظة، وشرط الشعاع يوافق البعد الفعلي', () => {
    const place = { lat: 23.6, lon: 58.4 };
    const d = new Date('2026-03-01T08:00:00Z');
    const sky = currentSky(d, place);
    const c = moonChecks(sky.planets, sky.asc, isDayAt(d, place));
    expect(c.map((x) => x.id)).toEqual(['beams', 'malefic', 'benefic', 'asc', 'straight']);
    const moon = sky.planets.find((p) => p.id === 'moon')!, sun = sky.planets.find((p) => p.id === 'sun')!;
    const dist = Math.abs(((moon.lon - sun.lon + 540) % 360) - 180);
    expect(c[0].ok).toBe(dist >= 12);
    for (const x of c) expect(KEY_TEXTS[x.quote]).toBeTruthy();
  });
  it('القمر مقارن للشمس يفشل شرط الشعاع', () => {
    const pl = [{ id: 'sun', lon: 100, sign: 3 }, { id: 'moon', lon: 105, sign: 3 }] as never;
    expect(moonChecks(pl, 100, true)[0].ok).toBe(false);
  });
});

describe('الحماية من الإضرار', () => {
  it('طلبات الإضرار والإرغام تُكشف', () => {
    for (const t of ['أريد التفريق بين زوجين', 'أريد الانتقام من فلان', 'جلب الحبيب غصب', 'تسخير شخص']) expect(isHarmfulRequest(t)).toBe(true);
  });
  it('الطلبات النافعة لا تُكشف خطأً', () => {
    for (const t of ['أريد مساعدة شخص مريض', 'أريد الإصلاح بين شخصين', 'أريد تحسين المودة بين الزوجين', 'أريد معرفة ما ورد عن الرزق والتجارة']) expect(isHarmfulRequest(t)).toBe(false);
  });
});

describe('البحث في النص والمصادر', () => {
  const pages = [{ i: 85, s: 'R' as const, t: 'والمشتري ينبوع القوة النامية' }, { i: 86, s: 'L' as const, t: 'والزهرة ينبوع القوة الشهوانية' }];
  it('يجد الكلمة بالتطبيع ويعيد رقم الصورة', () => {
    expect(searchOcr(pages, 'المشترى')).toEqual([expect.objectContaining({ image: 85, side: 'R' })]);
    expect(searchOcr(pages, 'القوة')).toHaveLength(2);
    expect(searchOcr(pages, 'غير موجود')).toEqual([]);
  });
  it('رابط الصورة يبدأ من n0', () => expect(scanUrl(17)).toContain('/page/n16/'));
  it('سبعة كواكب، وأربع مقالات فصولها 7/12/12/9', () => {
    expect(Object.keys(GHAYA_PLANETS)).toHaveLength(7);
    expect(STRUCTURE.map((t) => t.chapters.length)).toEqual([7, 12, 12, 9]);
  });
});
