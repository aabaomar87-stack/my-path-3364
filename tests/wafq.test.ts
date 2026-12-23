import { describe, expect, it } from 'vitest';
import { BORDERED, BUDUH, HERMES, lineSums, lineSumsN, tarhOf, wafqFard, wafqMuthallath, wafqMurabba, TARH } from '../src/lib/wafq';

describe('الوفق المثلث (بغية المشتاق)', () => {
  it('الوفق الطبيعي ص57: المجاميع 15', () => {
    expect(lineSums(BUDUH).every((s) => s === 15)).toBe(true);
    expect(BUDUH.flat().sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it('مثال الكتاب ص61: 357 يطابق الصورة المطبوعة', () => {
    const r = wafqMuthallath(357);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.key).toBe(115);
      expect(r.grid).toEqual([[116, 123, 118], [121, 119, 117], [120, 115, 122]]);
      expect(r.sums.every((s) => s === 357)).toBe(true);
    }
  });
  it('عدد لا ينقسم باقيه على 3 لا يُنشأ له وفق', () => {
    for (const n of [16, 17, 100, 358]) expect(wafqMuthallath(n).ok).toBe(false);
    expect(wafqMuthallath(14).ok).toBe(false);
  });
  it('كل عدد صالح: مجاميع متساوية وأعداد متتالية مختلفة', () => {
    for (let n = 15; n < 3000; n += 3) {
      const r = wafqMuthallath(n);
      expect(r.ok).toBe(true);
      if (r.ok) { expect(new Set(r.sums)).toEqual(new Set([n])); expect(new Set(r.grid.flat()).size).toBe(9); }
    }
  });
  it('طرح الأوفاق ص61 = ن(ن²−1)/2', () => {
    for (const [k, v] of Object.entries(TARH)) { const n = Number(k); expect(v).toBe((n * (n * n - 1)) / 2); }
  });
});

describe('المربع والجبر (الأصول والضوابط المحكمة ص33)', () => {
  it('مربع هرمس: كل المجاميع 34', () => {
    expect(new Set(lineSumsN(HERMES))).toEqual(new Set([34]));
  });
  it('مثال ص61: 476 قبل الجبر يطابق المطبوع (إلا خانتين)، وبعد الجبر باثنين وفق كامل', () => {
    const r = wafqMurabba(476);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.key).toBe(111); expect(r.jabr).toBe(2);
    const base = HERMES.map((row) => row.map((v) => 110 + v));
    const printed = [[111, 124, 121, 118], [122, 117, 112, 117], [116, 119, 126, 123], [125, 114, 115, 120]];
    const diff = base.flat().filter((v, i) => v !== printed.flat()[i]).length;
    expect(diff).toBe(2);
    expect(new Set(r.sums)).toEqual(new Set([476]));
  });
  it('كل عدد من 34 فصاعداً: وفق كامل بأعداد مختلفة', () => {
    for (let n = 34; n < 4000; n++) {
      const r = wafqMurabba(n);
      expect(r.ok).toBe(true);
      if (r.ok) { expect(new Set(r.sums)).toEqual(new Set([n])); expect(new Set(r.grid.flat()).size).toBe(16); }
    }
    expect(wafqMurabba(33).ok).toBe(false);
  });
});


describe('المطوَّقات الفردية (بغية المشتاق ص57–58) والقاعدة العامة (ص32)', () => {
  it('الطرح = (المساحة − 1) × نصف الضلع ويطابق جدول ص61', () => {
    for (const s of [3, 4, 5, 6, 7, 8, 9, 10]) expect(tarhOf(s)).toBe(TARH[s]);
  });
  it('المخمس والمسبع والمتسع (بعد تصحيح المطبوع) أوفاق كاملة من 1 إلى المساحة', () => {
    for (const s of [5, 7, 9] as const) {
      const g = BORDERED[s];
      expect(new Set(lineSumsN(g))).toEqual(new Set([(s * (s * s + 1)) / 2]));
      expect(g.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: s * s }, (_, i) => i + 1));
    }
  });
  it('التنزيل: مضاعف الضلع بعد الطرح وفق كامل، وغيره لا يُجبر', () => {
    for (const s of [5, 7, 9] as const) for (let n = tarhOf(s) + s; n < 3000; n++) {
      const r = wafqFard(n, s);
      expect(r.ok).toBe((n - tarhOf(s)) % s === 0);
      if (r.ok) expect(new Set(r.sums)).toEqual(new Set([n]));
    }
  });
  it('لا دور متتالٍ في المطوَّقات يقبل الجبر (بيت في كل صف وعمود وقطر)', () => {
    for (const s of [5, 7, 9] as const) {
      const g = BORDERED[s];
      for (let k = 1; k <= s * s - s + 1; k++) {
        const c: [number, number][] = [];
        g.forEach((row, i) => row.forEach((v, j) => { if (v >= k && v < k + s) c.push([i, j]); }));
        const ok = new Set(c.map((x) => x[0])).size === s && new Set(c.map((x) => x[1])).size === s && c.filter(([i, j]) => i === j).length === 1 && c.filter(([i, j]) => i + j === s - 1).length === 1;
        expect(ok).toBe(false);
      }
    }
  });
});
