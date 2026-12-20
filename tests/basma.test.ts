import { describe, expect, it } from 'vitest';
import { computeBasma, hourAdvice, outcomesByCategory, planetOfDigit, weeklyProgram } from '../src/lib/basma';
import { PLACES } from '../src/lib/solar';
import type { Experiment } from '../src/lib/types';

const MCT = PLACES.find((p) => p.id === 'muscat')!;
const base = { name: 'محمد', mother: 'فاطمة', birthDate: '2000-01-01', birthTime: '12:00', place: MCT, abjad: 'mashriqi' as const };

describe('البصمة الشخصية', () => {
  it('الخريطة العددية: الاسم 92، مع الأم 227، التاريخ 4', () => {
    const b = computeBasma(base);
    expect(b.name?.total).toBe(92);
    expect(b.nameMother?.total).toBe(227);
    expect(b.dateRed?.steps.at(-1)).toBe(4);
    expect(planetOfDigit(4)).toBe('mercury');
    expect(planetOfDigit(9)).toBe('moon');
  });
  it('السبت 2000-01-01 لزحل، والجدي لزحل: زحل في الصدارة بسببين مؤكدين على الأقل', () => {
    const b = computeBasma(base);
    expect(b.dayRuler).toBe('saturn');
    const sat = b.tally.find((t) => t.planet === 'saturn')!;
    expect(sat.certainCount).toBeGreaterThanOrEqual(2);
    expect(b.tally[0].planet).toBe('saturn');
    expect(b.tally.find((t) => t.planet === 'moon')!.count).toBe(2); // الاسم والاسم+الأم كلاهما 2
    expect(b.ascSigns).toContain(0); // الحمل
    expect(b.strength).toHaveLength(7);
  });
  it('بلا ساعة ميلاد: لا طالع ولا ساعة ميلاد، وتبقى الطرق المؤكدة', () => {
    const b = computeBasma({ ...base, birthTime: '' });
    expect(b.chart).toBeNull();
    expect(b.tally.some((t) => t.reasons.some((r) => r.label.includes('ساعة الميلاد')))).toBe(false);
    expect(b.dayRuler).toBe('saturn');
  });
  it('الهامش الأوسع لا يقلّل عدم اليقين', () => {
    const a = computeBasma(base, 10).ascSigns.length;
    const c = computeBasma(base, 60).ascSigns.length;
    expect(c).toBeGreaterThanOrEqual(a);
  });
  it('بلا بيانات: لا شيء يُختلق', () => {
    const b = computeBasma({ ...base, name: '', mother: '', birthDate: '', birthTime: '' });
    expect(b.tally).toHaveLength(0);
  });
});

describe('الساعة والفعل المناسب', () => {
  it('ساعة المشتري تناسب الرزق أولياً والذكاء ثانوياً', () => {
    const a = hourAdvice('jupiter', ['wealth', 'mind', 'love']);
    expect(a.primary).toEqual(['wealth']);
    expect(a.secondary).toEqual(['mind']);
    expect(a.fitsYou).toBe(true);
    expect(a.actions.length).toBeGreaterThan(0);
    expect(hourAdvice('saturn', ['love']).fitsYou).toBe(false);
  });
  it('البرنامج الأسبوعي: الخميس للمشتري مع أهدافه', () => {
    const w = weeklyProgram(['wealth', 'mind']);
    expect(w).toHaveLength(7);
    expect(w[4].planet).toBe('jupiter');
    expect(w[4].goals).toEqual(['wealth', 'mind']);
    expect(w[3].goals).toEqual(['mind']);
  });
  it('مقارنة النتائج لكل باب', () => {
    const e = (o: Experiment['outcome'], p = ''): Experiment => ({ id: o + p, date: '2026-12-20', request: 'x', categories: ['wealth'], calc: '', chosenTime: '', moodBefore: 5, moodAfter: null, outcome: o, events: '', notes: '', createdAt: 0, prediction: p });
    const r = outcomesByCategory([e('yes', 'أ'), e('no'), e('unknown')]);
    expect(r).toEqual([expect.objectContaining({ id: 'wealth', total: 3, yes: 1, no: 1, unknown: 1, withPrediction: 1 })]);
  });
});
