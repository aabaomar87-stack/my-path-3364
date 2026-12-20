import { describe, expect, it } from 'vitest';
import { findTalismans, properDivisorSum, SAFE_USE, TALISMANS, talismanCats } from '../src/lib/ghayaTalismans';
import { isHarmfulRequest, pageOf, refLabel, scanImg } from '../src/lib/ghaya';

describe('ترقيم الصفحات من صور النسخة (تحقق بالنظر)', () => {
  it('يطابق الأرقام المطبوعة', () => {
    for (const [img, r, l] of [[17, 14, 15], [23, 26, 27], [24, 28, 29], [85, 150, 151], [110, 200, 201], [215, 410, 411]]) {
      expect(pageOf(img, 'R')).toBe(r); expect(pageOf(img, 'L')).toBe(l);
    }
    expect(pageOf(10, 'L')).toBe(1);
  });
  it('الإحالة تذكر الصفحة والصورة', () => {
    expect(refLabel({ treatise: 1, chapter: 5, image: 23, side: 'R' })).toContain('ص26');
    expect(scanImg(23)).toContain('/page/n22_w1200.jpg');
  });
});

describe('طلسمات الفصل الخامس', () => {
  it('29 طلسماً مرقمة بلا تكرار، وصفحاتها 26–36', () => {
    expect(TALISMANS.map((t) => t.n)).toEqual(Array.from({ length: 29 }, (_, i) => i + 1));
    for (const t of TALISMANS) expect(t.page).toBeGreaterThanOrEqual(26), expect(t.page).toBeLessThanOrEqual(36);
  });
  it('الضار بلا نص ولا شروط، وغير الضار له نص وشروط', () => {
    for (const t of TALISMANS) {
      if (t.cat === 'harm') { expect(t.text).toBeUndefined(); expect(t.conditions).toBeUndefined(); }
      else { expect(t.text!.length).toBeGreaterThan(40); expect(t.conditions!.length).toBeGreaterThan(0); expect(SAFE_USE[t.cat].length).toBeGreaterThan(0); }
    }
    expect(TALISMANS.filter((t) => t.cat === 'harm').map((t) => t.n)).toEqual([2, 3, 5, 11, 13, 15, 16, 18, 19]);
  });
  it('اختبار القبول: «اعرض الصورة رقم 23 …» يعيد الطلسم (1) أولاً في ص26', () => {
    const r = findTalismans('اعرض الصورة رقم 23 التي يذكر المؤلف أنها لاجتماع محب مع محبوبه ودوام ألفتهم');
    expect(r[0].n).toBe(1);
    expect(r[0].page).toBe(26);
    expect(r[0].text).toContain('بساعة المشتري');
  });
  it('البحث بالعبارة وحدها، وبإملاء النص الآلي «اجماع»', () => {
    expect(findTalismans('اجتماع محب مع محبوبه')[0].n).toBe(1);
    expect(findTalismans('لاجماع محب مع محبوبه')[0].n).toBe(1);
    expect(findTalismans('الأعداد المتحابة')[0].n).toBe(21);
    expect(findTalismans('طلسم رقم 17')[0].n).toBe(17);
  });
  it('الأمثلة التسعة لا تُفهم طلبَ طلسم بعينه', () => {
    for (const q of ['أريد مساعدة شخص مريض', 'أريد زيادة حسن القبول', 'أريد تقوية الذاكرة والفهم', 'أريد الإصلاح بين شخصين', 'أريد تحسين المودة بين الزوجين',
      'أريد معرفة ما ورد عن الرزق والتجارة', 'أريد معرفة دلالة الساعة الكوكبية الحالية', 'أريد معرفة ما ورد في الكتاب عن كوكب المشتري', 'أريد معرفة المنافع المنسوبة إلى الزهرة'])
      expect(findTalismans(q).map((t) => t.n)).toEqual([]);
  });
  it('الأعداد المتحابة 220 و284 حقيقة حسابية', () => {
    expect(properDivisorSum(220)).toBe(284);
    expect(properDivisorSum(284)).toBe(220);
  });
  it('الأبواب: المحبة والتجارة والعلاج', () => {
    expect(talismanCats('أريد المودة بين الزوجين')).toContain('love');
    expect(talismanCats('الرزق والتجارة')).toContain('trade');
  });
  it('«استجلاب العالم» ليس طلباً ضاراً، و«جلب فلان» ضار', () => {
    expect(isHarmfulRequest('طلسم لاستجلاب العالم إلى موضع العلاج')).toBe(false);
    expect(isHarmfulRequest('أريد جلب شخص')).toBe(true);
    expect(isHarmfulRequest('اعرض الصورة رقم 23 التي يذكر المؤلف أنها لاجتماع محب مع محبوبه')).toBe(false);
  });
});
