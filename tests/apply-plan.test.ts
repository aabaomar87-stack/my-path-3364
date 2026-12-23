import { describe, expect, it } from 'vitest';
import { KASR189, applyName, kasr189 } from '../src/lib/applyNeed';
import { planFor, weekOf } from '../src/lib/dailyPlan';
import { emptyData } from '../src/lib/constants';
import { FAJR_ADHKAR } from '../src/lib/fajrWird';

describe('التطبيق على الحاجة (شمس المعارف ص189)', () => {
  it('مثال الكتاب: الحفيظ عدده 998، ومربع حروفه يطابق المطبوع', () => {
    const a = applyName('حفيظ');
    expect(a.value).toBe(998);
    expect(a.kasr).toEqual([['ح', 'ف', 'ي', 'ظ'], ['ي', 'ظ', 'ح', 'ف'], ['ظ', 'ي', 'ف', 'ح'], ['ف', 'ح', 'ظ', 'ي']]);
    expect(a.w4.ok && new Set(a.w4.sums)).toEqual(new Set([998]));
  });
  it('نمط ص189: كل حرف مرة في كل صف وعمود وقطر', () => {
    for (const r of KASR189) expect(new Set(r).size).toBe(4);
    for (let j = 0; j < 4; j++) expect(new Set(KASR189.map((r) => r[j])).size).toBe(4);
    expect(new Set(KASR189.map((r, i) => r[i])).size).toBe(4);
    expect(new Set(KASR189.map((r, i) => r[3 - i])).size).toBe(4);
    expect(kasr189(['ا', 'ب', 'ج'])).toBeNull();
  });
});

describe('خطتي اليوم', () => {
  it('بلا بيانات لا شيء مكتمل، وبعدّادات الفجر يكتمل ورد الفجر', () => {
    const d = emptyData();
    expect(planFor(d, '2026-01-01').every((x) => !x.done)).toBe(true);
    d.adhkar = [{ date: '2026-01-01', counts: Object.fromEntries(FAJR_ADHKAR.map((x) => [x.id, x.target])) }];
    expect(planFor(d, '2026-01-01').find((x) => x.id === 'fajr')!.done).toBe(true);
    expect(planFor(d, '2026-01-02').find((x) => x.id === 'fajr')!.done).toBe(false);
    const w = weekOf(d, '2026-01-03');
    expect(w).toHaveLength(7);
    expect(w.find((x) => x.date === '2026-01-01')!.done).toBe(1);
  });
});
