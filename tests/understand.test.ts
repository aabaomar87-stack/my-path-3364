import { describe, expect, it } from 'vitest';
import { normalizeDialect, understand } from '../src/lib/understand';
import { jafrPart, tripleAnalysis, combine, voidOfCourse } from '../src/lib/triple';
import { defaultSettings } from '../src/lib/constants';
import { PLACES } from '../src/lib/solar';
import { figureOf } from '../src/lib/geomancy';
import type { Person } from '../src/lib/types';

const person = (name: string, mother: string): Person => ({ id: name, name, mother, father: '', relation: '', birthDate: '', birthTime: '', notes: '', createdAt: 0 });
const people = [person('خديجة', 'زينب')];
const now = Date.parse('2026-12-20T08:00:00Z');
const place = PLACES.find((p) => p.id === 'muscat') ?? PLACES[0];
const U = (t: string) => understand(t, { people, now, place, settings: defaultSettings() });

describe('فهم الطلب', () => {
  it('اللهجة العمانية', () => {
    expect(normalizeDialect('ابغى فلوس الحين')).toBe('اريد فلوس الان');
    const u = U('ابغى فلوس الحين');
    expect(u.categories).toContain('wealth');
    expect(u.period.key).toBe('now');
    expect(u.urgent).toBe(true);
  });
  it('الطلبات الإلزامية العشرة', () => {
    const a = U('أريد الجماع مع خديجة اليوم');
    expect(a.qtype).toBe('experiment');
    expect(a.categories[0]).toBe('intimacy');
    expect(a.person?.saved?.name).toBe('خديجة');
    expect(a.period.key).toBe('today');
    expect(a.engines).toEqual(['jafr', 'astro', 'raml']);
    const b = U('أريد مال الآن');
    expect([b.categories[0], b.period.key, b.urgent]).toEqual(['wealth', 'now', true]);
    expect(U('أريد زيادة ذكائي').categories).toContain('mind');
    expect(U('أريد القبول والوجاهة').categories).toEqual(expect.arrayContaining(['status']));
    const e = U('هل أنا مصاب بالعين أو الحسد؟');
    expect([e.qtype, e.categories[0]]).toEqual(['event', 'eye']);
    expect(U('ماذا يناسبني في هذه الساعة؟').qtype).toBe('suitability');
    expect(U('أعد حساب ضربة الرمل السابقة').qtype).toBe('recast');
    expect(U('تحقق من مصدر هذه النتيجة').qtype).toBe('verify');
    const j = U('متى أقرب ساعة للمشتري؟');
    expect([j.qtype, j.planet]).toEqual(['planetHour', 'jupiter']);
    const d = U('ما الفرق بين حسابي اليوم وحسابي أمس؟');
    expect([d.qtype, d.person]).toEqual(['compareDays', null]);
  });
  it('يميز الحدث والتوقيت والتأثير في إرادة الغير', () => {
    expect(U('هل بيجيني مبلغ').qtype).toBe('event');
    expect(U('متى أفضل توقيت للرزق').qtype).toBe('timing');
    expect(U('خديجة تتصل بي').qtype).toBe('influence');
  });
  it('شخص غير محفوظ يُذكر في الناقص', () => {
    const u = understand('أريد لقاء فاطمة اليوم', { people: [], now, place, settings: defaultSettings() });
    expect(u.person?.saved).toBeNull();
    expect(u.missing.join()).toContain('فاطمة');
  });
  it('فترة اليوم تنتهي منتصف الليل المحلي', () => {
    const u = U('أريد مال اليوم');
    expect(new Date(u.period.to + 4 * 3600000).toISOString().slice(11, 16)).toBe('00:00');
  });
});

describe('الجفر لطرفين', () => {
  it('محمد+فاطمة و علي+خديجة (التاء المربوطة هاء)', () => {
    const j = jafrPart('love', null, { self: { name: 'محمد', mother: 'فاطمة' }, other: { name: 'علي', mother: 'خديجة' } });
    expect(j.self?.total).toBe(227);
    expect(j.other?.total).toBe(732);
    expect(j.joint).toEqual({ total: 959, reduce: [959, 23, 5], diff: 505 });
    expect(j.signal).toBe('none');
  });
});

describe('الدمج وشروط الاختيار', () => {
  it('النتائج بلا نسب', () => {
    expect(combine('mixed', 'mixed').verdict).toBe('inconclusive');
    expect(combine('favorable', 'favorable').verdict).toBe('agree');
    expect(combine('favorable', 'unfavorable').verdict).toBe('conflict');
    expect(combine('favorable', null).verdict).toBe('insufficient');
  });
  it('التحليل الكامل: ست شروط، وبيوت الباب كلها، ولا نسب', () => {
    const t = tripleAnalysis('intimacy', { place, settings: defaultSettings(), now, personalTotal: null, personalPlanets: [], mothers: ['1122', '2121', '1212', '2211'].map(figureOf) });
    expect(t.astro.checks.map((c) => c.id)).toEqual(['moon-sun', 'via', 'waxing', 'voc', 'sig', 'benefic']);
    expect(t.raml?.houseReadings.map((h) => h.house)).toEqual([5, 7, 1, 11]);
    expect(JSON.stringify(t)).not.toMatch(/\d%/);
  });
  it('خلو سير القمر يعيد قيمة متسقة', () => {
    const v = voidOfCourse(new Date(now));
    expect(typeof v.void).toBe('boolean');
    if (!v.void) expect(v.next).toBeTruthy();
  });
});
