import { describe, expect, it } from 'vitest';
import { KASHF_HOUR_DUAS, KASHF_REFUSED, kashfAt, kashfForTopics, kashfPdfPage } from '../src/lib/kashf';
import { planetAt } from '../src/lib/hourKB';
import { execCard } from '../src/lib/execCard';

// الأعداد المنصوصة في الباب 21 (مقروءة من صور الصفحات) — لا غيرها
const STATED: Record<string, number | null> = {
  'ju-1-6': 25, 'ma-1-7': 16, 'su-1-1': 48, 'su-1-8': 49, 've-1-2': 49, 've-1-9': 40,
  'me-1-10': 100, 'mo-1-4': 16, 'mo-1-11': 16, 'sa-1-12': 27
};

describe('كشف الأسرار: أدعية الساعات', () => {
  it('الأعداد هي المنصوصة وحدها', () => {
    for (const d of KASHF_HOUR_DUAS) expect(d.count, d.id).toBe(STATED[d.id] ?? null);
  });
  it('ساعات النهار والليل غير المخالفة توافق الترتيب الكلداني', () => {
    for (const d of KASHF_HOUR_DUAS.filter((x) => !x.mismatch)) expect(planetAt(d.wd, d.index), d.id).toBe(d.planet);
  });
  it('«التاسعة» ليلاً تُوسم مخالفة لأنها لا توافق الترتيب', () => {
    const m = KASHF_HOUR_DUAS.filter((x) => x.mismatch);
    expect(m.length).toBe(5);
    for (const d of m) { expect(d.index).toBe(21); expect(planetAt(d.wd, d.index)).not.toBe(d.planet); expect(planetAt(d.wd, 19)).toBe(d.planet); }
  });
  it('لا دعاء على أحد ولا تأثير في الغير في النصوص المعروضة', () => {
    const bad = /فلان|طوع يدي|اقصم|اقطع أثره|قلب لي|دعا على|خاتم|احمل/;
    for (const d of KASHF_HOUR_DUAS) expect(bad.test(d.opening + d.claim + (d.prep ?? '')), d.id).toBe(false);
    expect(KASHF_REFUSED.length).toBeGreaterThan(3);
  });
  it('الصفحة المطبوعة والـPDF', () => {
    expect(kashfPdfPage(122)).toBe(770);
    expect(kashfAt(0, 10)[0].count).toBe(100);
    expect(kashfForTopics(['mind']).some((d) => d.id === 'me-1-10')).toBe(true);
  });
  it('البطاقة التنفيذية تعرض دعاء الساعة بعدده المنصوص', () => {
    const c = execCard({ text: 'أريد الفهم والحفظ في دراستي', personName: '', profileName: '', abjad: 'mashriqi' as never });
    expect(c.hourDuas.length).toBeGreaterThan(0);
    for (const d of c.hourDuas) if (d.count) expect(c.count).toContain(`${d.count} مرة`);
    expect(c.sources.some((s) => s.includes('كشف الأسرار'))).toBe(true);
  });
});
