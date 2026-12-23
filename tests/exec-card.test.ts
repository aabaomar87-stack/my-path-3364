import { describe, expect, test } from 'vitest';
import { execCard, detectTopics } from '../src/lib/execCard';
import { NAME_KB, NAME_KB_REFUSED } from '../src/lib/nameKB';

describe('البطاقة التنفيذية', () => {
  test('المحبة مع شخص: شرط الرضا والاسم في الدعاء بلا إجبار', () => {
    const c = execCard({ text: 'أريد التواصل واللقاء بالتراضي مع فاطمة', personName: 'فاطمة' });
    expect(c.cats).toContain('love');
    expect(c.guard).toMatch(/الرضا/);
    expect(c.dua).toContain('فاطمة');
    expect(c.dua).toMatch(/برضانا/);
    expect(c.dua).not.toMatch(/اجعله|سخّر|اجلب|اقهر/);
    expect(c.wird.map((w) => w.entry.name)).toContain('ودود');
    expect(c.excluded.join(' ')).toMatch(/ودود/); // الحمل مذكور مستبعداً
  });
  test('رفع الظلم: أسماء العدل والحق، وبلا دعاء على أحد', () => {
    const c = execCard({ text: 'ظلمني علي وأريد استرداد حقي وأن تظهر الحقيقة' });
    expect(c.cats).toContain('rights');
    expect(c.topics).toContain('truth');
    const ns = c.wird.map((w) => w.entry.name);
    expect(ns.some((n) => ['عدل', 'حق', 'لطيف', 'حسيب', 'وكيل'].includes(n))).toBe(true);
    expect(c.guard).toMatch(/انتقام/);
    expect(c.dua).not.toMatch(/أهلك|اقطع|خذه/);
    expect(c.steps[0]).toMatch(/وثّق/);
  });
  test('الرزق: العدد الوحيد المنصوص 70 بعد الجمعة (ص211–212)', () => {
    const c = execCard({ text: 'أريد زيادة رزقي ومالي' });
    expect(c.count).toMatch(/70 مرة/);
    expect(c.count).toMatch(/الجمعة/);
    expect(c.methods.find((m) => m.name === 'مغني')?.via).toMatch(/الإحياء/);
  });
  test('بلا عدد منصوص يُكتب «غير محدد»', () => {
    const c = execCard({ text: 'أريد قوة الذاكرة والذكاء' });
    expect(c.count).toMatch(/غير محدد/);
    expect(c.wird.length).toBeGreaterThan(0);
  });
  test('الموضوعات الجديدة', () => {
    expect(detectTopics('أريد تيسير حاجة معينة')).toContain('ease');
    expect(detectTopics('أشعر بالقلق وأريد السكينة')).toContain('calm');
    expect(detectTopics('محتار في اتخاذ قرار')).toContain('decision');
    const c = execCard({ text: 'محتار في اتخاذ قرار' });
    expect(c.maathur.some((m) => m.source.includes('البخاري 1162'))).toBe(true);
  });
  test('التخصيص من اسم الملف فقط', () => {
    const c = execCard({ text: 'أريد زيادة رزقي', profileName: 'محمد' });
    for (const p of c.personal) expect(p.total).toBe(92);
    expect(execCard({ text: 'أريد زيادة رزقي' }).personal).toEqual([]);
  });
  test('القاعدة: لا عدد إلا المنصوص، ولكل اسم صفحة ضمن فصول الأسماء', () => {
    for (const e of NAME_KB) {
      expect(Number(e.page.split('–')[0])).toBeGreaterThanOrEqual(173);
      expect(Number(e.page.split('–')[0])).toBeLessThanOrEqual(215);
      if (e.method?.count) expect(e.name).toBe('مغني');
    }
    expect(NAME_KB_REFUSED.length).toBe(3);
  });
});
