import { describe, expect, it } from 'vitest';
import { add, deriveShield, FIGURES, figureOf, houses, keyOf, metaOf, mothersFromCounts, points, POSSIBLE_JUDGES, randomMothers, type Figure } from '../src/lib/geomancy';
import { abjadValue, bast, digitReduce, DIVINE_NAMES, muwafaqat } from '../src/lib/abjad';
import { aspects, currentSky, sunState } from '../src/lib/sky';
import { planetaryDay } from '../src/lib/jafr';
import { PLACES } from '../src/lib/solar';
import { classify, CATEGORY } from '../src/lib/requests';
import { combine, jafrPart, ramlPart, tripleAnalysis } from '../src/lib/triple';
import { defaultSettings } from '../src/lib/constants';
import { lockPrediction, revisePrediction } from '../src/lib/experiments';

const SAL = PLACES[0];
const F = (k: string) => figureOf(k);

describe('الرمل: الأشكال والاشتقاق', () => {
  it('ستة عشر شكلاً فريدة الأسماء والمفاتيح', () => {
    expect(FIGURES).toHaveLength(16);
    expect(new Set(FIGURES.map((f) => f.key)).size).toBe(16);
    expect(new Set(FIGURES.map((f) => f.ar)).size).toBe(16);
    expect(metaOf(F('1111')).ar).toBe('الطريق');
    expect(metaOf(F('2222')).ar).toBe('الجماعة');
  });
  it('الجمع: فردي = نقطة، زوجي = نقطتان', () => {
    expect(add(F('1111'), F('1111'))).toEqual(F('2222'));
    expect(add(F('1111'), F('2222'))).toEqual(F('1111'));
    expect(add(F('1212'), F('1122'))).toEqual(F('2112'));
  });
  it('مثال معروف: البنات بالتحويل والمتولدات والشهود والحاكم', () => {
    const m: Figure[] = [F('1122'), F('2121'), F('1212'), F('2211')];
    const s = deriveShield(m);
    expect(s.daughters.map(keyOf)).toEqual(['1212', '1122', '2211', '2121']);
    expect(s.nieces.map(keyOf)).toEqual(['1221', '1221', '2112', '2112']);
    expect(keyOf(s.rightWitness)).toBe('2222');
    expect(keyOf(s.leftWitness)).toBe('2222');
    expect(keyOf(s.judge)).toBe('2222');
    const s2 = deriveShield([F('1111'), F('2222'), F('1211'), F('2121')]);
    expect(s2.daughters.map(keyOf)).toEqual(['1212', '1221', '1212', '1211']);
    expect(s2.nieces.map(keyOf)).toEqual(['1111', '1112', '2211', '2221']);
    expect(keyOf(s2.rightWitness)).toBe('2221');
    expect(keyOf(s2.leftWitness)).toBe('2212');
    expect(keyOf(s2.judge)).toBe('2211');
    expect(keyOf(s.reconciler)).toBe(keyOf(add(s.judge, m[0])));
    expect(houses(s)).toHaveLength(12);
  });
  it('الحاكم ممكن حسابياً دائماً: زوجي النقاط في كل التركيبات الـ65536', () => {
    const all = FIGURES.map((f) => F(f.key));
    const seen = new Set<string>();
    for (const a of all) for (const b of all) for (const c of all) for (const d of all) {
      const j = deriveShield([a, b, c, d]).judge;
      expect(points(j) % 2).toBe(0);
      seen.add(keyOf(j));
    }
    expect(seen.size).toBe(8);
    expect([...seen].map((k) => metaOf(F(k)).id).sort()).toEqual([...POSSIBLE_JUDGES].sort());
  });
  it('من عدد النقاط إلى الأمهات، والتوليد الرقمي صالح', () => {
    const ms = mothersFromCounts([3, 4, 5, 6, 1, 1, 2, 2, 7, 8, 9, 10, 2, 3, 2, 3]);
    expect(ms.map(keyOf)).toEqual(['1212', '1122', '1212', '2121']);
    expect(() => mothersFromCounts([1, 2])).toThrow();
    const r = randomMothers(() => 0.1);
    expect(r.map(keyOf)).toEqual(['1111', '1111', '1111', '1111']);
  });
});

describe('الجفر: أسماء حسنى وموافقات وبسط', () => {
  it('قيم الأسماء الحسنى بالمشرقي', () => {
    const exp: Record<string, number> = { رزاق: 308, وهاب: 14, فتاح: 489, غني: 1060, مغني: 1100, عليم: 150, حكيم: 78, ودود: 20, لطيف: 129, جامع: 114 };
    for (const [n, v] of Object.entries(exp)) expect(abjadValue(n), n).toBe(v);
    expect(digitReduce(267)).toEqual([267, 15, 6]);
  });
  it('الموافقات: التساوي التام وأزواج المجموع', () => {
    const m = muwafaqat(308);
    expect(m.some((x) => x.kind === 'equal' && x.names[0] === 'رزاق')).toBe(true);
    for (const x of muwafaqat(400)) expect(x.values.reduce((a, b) => a + b, 0)).toBe(400);
    expect(DIVINE_NAMES.length).toBeGreaterThan(90);
  });
  it('البسط الحرفي: علي = عين+لام+ياء', () => {
    const b = bast('علي');
    expect(b.steps.map((s) => s.spelled)).toEqual(['عين', 'لام', 'ياء']);
    expect(b.total).toBe(130 + 71 + 12);
  });
});

describe('الفلك: ليلة الاثنين، الاحتراق، الاتصالات', () => {
  it('الساعة الأولى من ليلة الاثنين (بعد غروب الأحد) ساعة المشتري', () => {
    const sun = planetaryDay('2026-12-20', SAL); // الأحد
    expect(sun.ruler).toBe('sun');
    expect(sun.hours[12].isDay).toBe(false);
    expect(sun.hours[12].planet).toBe('jupiter');
    expect(sun.hours[12].start).toBe(sun.hours[11].end);
  });
  it('حالات القرب من الشمس', () => {
    expect(sunState(100.1, 100)).toBe('cazimi');
    expect(sunState(105, 100)).toBe('combust');
    expect(sunState(355, 8)).toBe('beams');
    expect(sunState(130, 100)).toBe('free');
  });
  it('الاتصالات بأورب محدد', () => {
    const a = aspects([{ id: 'sun', lon: 10 }, { id: 'moon', lon: 127 }, { id: 'mars', lon: 280 }, { id: 'venus', lon: 186 }]);
    expect(a.find((x) => x.a === 'sun' && x.b === 'moon')?.id).toBe('trine');
    expect(a.find((x) => x.a === 'sun' && x.b === 'mars')?.id).toBe('square');
    expect(a.find((x) => x.a === 'mars' && x.b === 'venus')?.id).toBe('square');
  });
  it('الهيئة الآن: سبعة كواكب والشمس غير راجعة', () => {
    const s = currentSky(new Date('2026-12-20T08:00:00Z'), SAL);
    expect(s.planets).toHaveLength(7);
    expect(s.planets.find((p) => p.id === 'sun')!.retro).toBe(false);
    expect(s.planets.find((p) => p.id === 'sun')!.sign).toBe(8); // القوس
    expect(s.moonMansion).toBeGreaterThanOrEqual(0);
  });
});

describe('التحليل الثلاثي', () => {
  it('«أريد مالاً الآن» → باب الرزق وعاجل', () => {
    const i = classify('أريد مالاً الآن');
    expect(i.categories[0]).toBe('wealth');
    expect(i.urgent).toBe(true);
    expect(CATEGORY.wealth.houses).toEqual([2, 10, 11]);
    expect(classify('متى الوقت المناسب للسفر هذا الأسبوع').when).toBe('week');
  });
  it('قواعد الدمج بلا نسب', () => {
    expect(combine('favorable', null).verdict).toBe('insufficient');
    expect(combine('favorable', 'favorable')).toEqual({ verdict: 'agree', direction: 'favorable' });
    expect(combine('unfavorable', 'unfavorable').verdict).toBe('agree');
    expect(combine('favorable', 'mixed').verdict).toBe('partial');
    expect(combine('favorable', 'unfavorable').verdict).toBe('conflict');
  });
  it('الجفر لا يُعدّ دليلاً، ويعرض الموافقات مع العدد الشخصي', () => {
    const j = jafrPart('wealth', 308);
    expect(j.signal).toBe('none');
    expect(j.matches.some((m) => m.names.includes('رزاق'))).toBe(true);
    expect(j.names.find((n) => n.name === 'رزاق')?.value).toBe(308);
  });
  it('الرمل: البيت الثاني للمال مع الحاكم', () => {
    const r = ramlPart('wealth', [F('2211'), F('2211'), F('2211'), F('2211')]);
    expect(r.house).toBe(2);
    expect(metaOf(r.figure).ar).toBe('النصرة الداخلة');
    const t = tripleAnalysis('wealth', { place: SAL, settings: defaultSettings(), now: Date.UTC(2026, 11, 20, 6), personalTotal: 267, personalPlanets: [], mothers: null });
    expect(t.verdict).toBe('insufficient');
    expect(t.astro.planet).toBe('jupiter');
    expect(JSON.stringify(t)).not.toMatch(/%/);
  });
});

describe('سجل التجارب: قفل التوقع', () => {
  it('لا يتغير التوقع بعد النتيجة إلا بسجل مراجعة', () => {
    const base = { prediction: 'أ', predictionLockedAt: null as number | null, predictionHistory: [] as { text: string; at: number; reason: string }[], outcome: 'pending' as const };
    const l = lockPrediction(base, 1000);
    expect(l.predictionLockedAt).toBe(1000);
    const r = revisePrediction({ ...l, outcome: 'yes' }, 'ب', 'تصحيح', 2000);
    expect(r.prediction).toBe('ب');
    expect(r.predictionHistory).toEqual([{ text: 'أ', at: 2000, reason: 'تصحيح' }]);
    expect(() => revisePrediction({ ...l, outcome: 'yes' }, 'ج', '', 3000)).toThrow();
  });
});
