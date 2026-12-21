import { describe, expect, it } from 'vitest';
import { dailyProgram, digitsOf, extractNumbers, heritageUses, programText, type NumberRow } from '../src/lib/usage';
import { understand } from '../src/lib/understand';
import type { CategoryId } from '../src/lib/requests';
import type { Excerpt } from '../src/lib/types';

const row = (id: string, value: number): NumberRow => ({ id, label: id, value, how: '', use: '' });

describe('استخراج الأعداد', () => {
  const rows = extractNumbers({ selfName: 'محمد', selfMother: 'خديجة', otherName: 'فاطمة', otherMother: 'زينب', purposeWord: 'المحبة' });
  const v = (id: string) => rows.find((r) => r.id === id)!.value;
  it('القيم والمجموع والفرق والاختزال والبواقي', () => {
    expect(v('self')).toBe(92);
    expect(v('selfM')).toBe(92 + 622);
    expect(v('other')).toBe(135);
    expect(v('otherM')).toBe(135 + 69);
    expect(v('sum')).toBe(918);
    expect(v('diff')).toBe(510);
    expect(v('red1')).toBe(9);
    expect(v('red2')).toBe(6);
    expect(v('mod9')).toBe(9);
    expect(v('mod7')).toBe(918 % 7 || 7);
    expect(v('mod12')).toBe(918 % 12 || 12);
    for (const r of rows) { expect(r.how.length).toBeGreaterThan(2); expect(r.use.length).toBeGreaterThan(2); }
  });
  it('بلا أسماء: لا أعداد ويُعطى برنامج افتراضي', () => {
    expect(extractNumbers({})).toEqual([]);
    const p = dailyProgram([], 'wealth');
    expect(p.blocks[0].segments.length).toBe(3);
  });
});

describe('البرنامج الرمزي — مثال المواصفة حرفياً', () => {
  const p = dailyProgram([row('sum', 255), row('diff', 29), row('red1', 3), row('red2', 2)], 'love', 'فاطمة');
  it('255 ← 2، 5، 5 دقائق؛ 29 ← 2، 9؛ 3 أهداف وخطوتان', () => {
    expect(p.blocks[0].segments.map((s) => s.minutes)).toEqual([2, 5, 5]);
    expect(p.blocks[0].segments.map((s) => s.title)).toEqual(['استرخاء وتنفس 4–6', 'تصور ذهني عملي للغرض', 'التركيز على الخطوات العملية']);
    expect(p.blocks[1].segments.map((s) => s.minutes)).toEqual([2, 9]);
    expect(p.blocks[1].segments[0].title).toBe('تحديد النية');
    expect(p.goalsCount).toBe(3);
    expect(p.stepsCount).toBe(2);
    expect(p.goals.length).toBe(3);
    expect(p.steps.length).toBe(2);
    expect(p.totalMinutes).toBe(23);
  });
  it('موسوم بأنه رمزي مقترح لا قاعدة مأثورة', () => {
    expect(p.note).toContain('تطبيق رمزي مقترح');
    expect(p.note).toContain('ليس قاعدة جفرية مأثورة');
    expect(p.frequency).toContain('لا عدد مأثور');
    expect(programText(p)).toContain('برنامج 255');
  });
  it('الصفر يُتخطى', () => expect(digitsOf(510)).toEqual([5, 1]));
});

describe('عشرة مقاصد: لكل مقصد برنامج مخصص', () => {
  const asks = ['أريد زيادة المحبة والألفة', 'أريد أن يتصل بي محمد', 'أريد الجماع مع زوجتي', 'أريد الصلح مع أخي', 'أريد زيادة الرزق',
    'أريد النجاح في الامتحان', 'أريد الحصول على وظيفة', 'أريد تحسين علاقاتي الاجتماعية والقبول بين الناس', 'أريد الثقة بنفسي', 'أريد تحقيق أهدافي الشخصية بانضباط'];
  const rows = extractNumbers({ selfName: 'علي', selfMother: 'فاطمة', otherName: 'خديجة' });
  const plans = asks.map((q) => { const c = understand(q).categories[0] as CategoryId | undefined; return { q, c, p: dailyProgram(rows, c, 'خديجة') }; });
  it('كل طلب فُهم بباب', () => { for (const x of plans) expect(x.c, x.q).toBeTruthy(); });
  it('النيات والخطوات تختلف بحسب طبيعة المقصد', () => {
    const groups = new Set(plans.map((x) => x.p.intention));
    expect(groups.size).toBeGreaterThanOrEqual(7);
    for (const x of plans) { expect(x.p.steps.length).toBeGreaterThan(0); expect(x.p.blocks.length).toBeGreaterThan(0); }
  });
  it('المقاصد المتعلقة بأشخاص لا تدعي التحكم في إرادتهم', () => {
    for (const x of plans) expect(x.p.intention + x.p.steps.join(' ')).not.toMatch(/سيحب|سيوافق|يجعله|إجبار/);
  });
});

describe('الاستخدام التراثي', () => {
  it('الأعداد المتحابة 220/284 من غاية الحكيم', () => {
    const h = heritageUses([row('selfM', 220), row('otherM', 284)]);
    const am = h.find((x) => x.title.includes('المتحابة'))!;
    expect(am.matched).toBe(true);
    expect(am.source).toContain('ص32–33');
    expect(heritageUses([row('selfM', 220), row('otherM', 285)]).find((x) => x.title.includes('المتحابة'))!.matched).toBe(false);
  });
  it('الوتر بنص ابن خلدون', () => {
    const w = heritageUses([row('sum', 4)]).find((x) => x.title.includes('الوتر'))!;
    expect(w.result).toBe('الوتر = 8');
    expect(w.source).toContain('ص692');
  });
  it('نص من مكتبة المستخدم يذكر العدد يُعرض بمرجعه، وبدونه لا يُخترع شيء', () => {
    const ex = { id: '1', book: 'كتاب', author: 'مؤلف', edition: 'ط1', part: '', page: '12', text: 'وعدده ٩١٨ في الحساب', link: '', topic: '', confidence: 'verified', addedAt: 0 } as Excerpt;
    expect(heritageUses([row('sum', 918)], [ex]).some((x) => x.title.includes('من مكتبتك') && x.matched && x.source.includes('ص12'))).toBe(true);
    expect(heritageUses([row('sum', 918)], [{ ...ex, text: 'نص آخر' }]).some((x) => x.title.includes('من مكتبتك'))).toBe(false);
  });
});

describe('عدد كبير من الخطوات لا يملأ القائمة بعناصر فارغة', () => {
  it('9 خطوات: الحقيقية فقط والباقي عدد', () => {
    const p = dailyProgram([row('sum', 337), row('diff', 117), row('red1', 4), row('red2', 9)], 'reconcile', 'علي');
    expect(p.stepsCount).toBe(9);
    expect(p.steps.every((x) => !x.includes('اكتبها بنفسك'))).toBe(true);
    expect(p.steps.length + p.extraSteps).toBe(9);
  });
});
