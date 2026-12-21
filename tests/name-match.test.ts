import { describe, expect, it } from 'vitest';
import { abjadValue } from '../src/lib/abjad';
import { nameMatches, combosForPurposes, planetCats, MATCH_POOL, MATCH_TEXTS, MATCH_VERDICT, RECITE_NOTE } from '../src/lib/nameMatch';

describe('موافقة الاسم للأسماء الحسنى', () => {
  it('مثال الكتاب ص380: محمد 92 = باسط 72 + ودود 20', () => {
    expect(abjadValue('محمد')).toBe(92);
    const m = nameMatches(92);
    expect(m.pairs.map((c) => c.names.join('+'))).toContain('باسط+ودود');
    for (const c of [...m.pairs, ...m.triples]) {
      expect(c.values.reduce((a, b) => a + b, 0)).toBe(92);
      expect(new Set(c.names).size).toBe(c.names.length);
    }
  });
  it('عدد التركيبات المفحوصة: مفرد + اثنان + ثلاثة من القائمة', () => {
    const k = MATCH_POOL.length;
    expect(k).toBe(100);
    expect(nameMatches(92).checked).toBe(k + (k * (k - 1)) / 2 + (k * (k - 1) * (k - 2)) / 6);
    expect(nameMatches(92).checked).toBe(166750);
  });
  it('اسم مفرد يساوي العدد', () => {
    expect(nameMatches(abjadValue('علي')).singles.map((c) => c.names[0])).toContain('علي');
    expect(abjadValue('الله')).toBe(66);
    expect(abjadValue('أحد')).toBe(13);
  });
  it('تراكيب أغراض الساعة: فيها اسم من أسماء الباب', () => {
    const m = nameMatches(92);
    const cs = combosForPurposes(m, ['wealth'], 3);
    expect(cs.length).toBeGreaterThan(0);
    for (const c of cs) expect(c.hits.length).toBeGreaterThan(0);
    expect(cs[0].purposes.join()).toMatch(/الرزق|العطاء|سعة|تيسير/);
  });
  it('لكل كوكب أبواب (والمريخ أيضاً)', () => {
    for (const p of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as const) expect(planetCats(p).length).toBeGreaterThan(0);
  });
  it('النصوص بصفحاتها، والتأثير في الغير موسوم، ولا عدد تكرار', () => {
    expect(MATCH_TEXTS.map((q) => q.page)).toEqual(['380', '380', '439', '440', '494']);
    expect(MATCH_TEXTS.find((q) => q.will)!.note).toContain('الرضا');
    expect(MATCH_VERDICT.find(([a]) => a.includes('اسم الأم'))![1]).toContain('لم يرد');
    expect(RECITE_NOTE).toContain('ليست عدد ذكر');
  });
});
