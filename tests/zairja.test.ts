import { describe, expect, it } from 'vitest';
import { distinct, greatestPart, LIST_LETTERS, qutbMethod, sameMultiset, VERSE_LETTERS, watar, WORKED_EXAMPLE, zLetters } from '../src/lib/zairja';

describe('الزايرجة: طريقة القطب', () => {
  it('البيت 43 حرفاً بالمشدد حرفين، فيه الحروف الثمانية والعشرون، وقائمة ابن خلدون حروفه نفسها', () => {
    expect(VERSE_LETTERS.length).toBe(43);
    expect(distinct(VERSE_LETTERS)).toBe(28);
    expect(sameMultiset(VERSE_LETTERS, LIST_LETTERS)).toBe(true);
  });
  it('المشدد حرفان وتوحيد الهمزة', () => {
    expect(zLetters('شكّ')).toEqual(['ش', 'ك', 'ك']);
    expect(zLetters('سؤال')).toEqual(['س', 'و', 'ا', 'ل']);
  });
  it('الوتر: الدال 16 ÷ 2 = 8 (ص692)، والحاء 64 ÷ 4 = 16، والواحد لا جزء له', () => {
    expect(watar(4)).toBe(8);
    expect(watar(8)).toBe(16);
    expect(watar(7)).toBe(49);
    expect(greatestPart(1)).toBeNull();
    expect(watar(1)).toBeNull();
  });
  it('«فالعمل صحيح» لأي سؤال لأن البيت جامع للحروف', () => {
    for (const q of ['الزايرجة علم محدث أم قديم', 'هل أنجح في عملي', 'ما حال السفر غدا', 'أ']) {
      const r = qutbMethod(q);
      expect(r.mixed.length).toBe(43);
      expect(r.valid).toBe(true);
      expect(r.with48.length).toBe(48);
      expect(r.rows.length).toBe(48);
    }
  });
  it('المزج يبدأ بأول فضل القطب ثم أول فضل المسألة، والجدول دوران', () => {
    const r = qutbMethod('الزايرجة علم محدث أم قديم');
    expect(r.questionRest).toEqual(['ا', 'ل', 'ز', 'ي', 'ر', 'ج', 'ه', 'ع', 'م', 'ح', 'د', 'ث', 'ق']);
    expect(r.mixed[0]).toBe(r.qutbRest[0]);
    expect(r.mixed[1]).toBe(r.questionRest[0]);
    expect(r.rows[1][0]).toBe(r.rows[0][47]);
    expect(r.rows[1].slice(1)).toEqual(r.rows[0].slice(0, 47));
  });
  it('المثال المحلول: حروف السؤال 21 كما في النص', () => {
    expect(zLetters(WORKED_EXAMPLE.questionLetters).length).toBe(21);
    expect(zLetters(WORKED_EXAMPLE.question).length).toBe(21);
  });
});
