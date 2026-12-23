import { describe, expect, it } from 'vitest';
import { FAJR_ADHKAR, FAJR_NEEDS, fajrDua, fajrPairs, fajrProgress, FAJR_NOTE } from '../src/lib/fajrWird';
import { abjadValue, DEFAULT_ABJAD, DIVINE_NAMES } from '../src/lib/abjad';

describe('ورد الفجر', () => {
  it('سبعة أذكار بأعدادها الواردة ومخرّجها', () => {
    expect(FAJR_ADHKAR.map((d) => d.target)).toEqual([1, 3, 33, 33, 33, 1, 100]);
    for (const d of FAJR_ADHKAR) expect(d.source.length).toBeGreaterThan(5);
    expect(FAJR_ADHKAR.filter((d) => d.url).every((d) => !d.url!.includes('utm_'))).toBe(true);
  });
  it('التقدم يعدّ المكتمل فقط', () => {
    expect(fajrProgress({})).toEqual({ done: 0, total: 7 });
    expect(fajrProgress({ 'fajr-kursi': 1, 'fajr-tasbih': 32 }).done).toBe(1);
  });
  it('الأزواج من الملف: محمد 92 فيها باسط + ودود، وكل مجموع صحيح', () => {
    const r = fajrPairs('محمد');
    expect(r.value).toBe(92);
    expect(r.pairs.some((p) => p.names.join('+') === 'باسط+ودود')).toBe(true);
    for (const p of r.pairs) expect(p.names.reduce((a, n) => a + abjadValue(n, DEFAULT_ABJAD), 0)).toBe(92);
    expect(fajrPairs('').pairs).toEqual([]);
  });
  it('الدعاء: فقرة لكل من أول تركيبين ثم فقرات الحاجات، وبلا أعداد', () => {
    const d = fajrDua(fajrPairs('محمد').pairs);
    expect(d[0]).toContain('يا أحد يا صمد');
    expect(d[1]).toMatch(/^اللهم يا /);
    expect(d.at(-1)).toContain('وصلِّ اللهم');
    expect(d.join(' ')).not.toMatch(/\d/);
    expect(fajrDua([]).length).toBe(7);
    expect(FAJR_NOTE).toContain('ليس نصًا مأثورًا');
  });
  it('أسماء جدول الحاجات من الأسماء الحسنى', () => {
    for (const r of FAJR_NEEDS) for (const n of r.names) expect(DIVINE_NAMES).toContain(n);
  });
});
