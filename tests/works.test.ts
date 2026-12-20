import { describe, expect, it } from 'vitest';
import { detectTopics, extractConditions, findWorks, practiceSlots, COERCIVE } from '../src/lib/works';
import { understand } from '../src/lib/understand';
import { defaultSettings } from '../src/lib/constants';
import { PLACES, absTime, dayTimes } from '../src/lib/solar';
import { calcOpts } from '../src/lib/mytimes';
import type { Excerpt, Person } from '../src/lib/types';

// بيانات ونصوص افتراضية للاختبار فقط (ليست نصوصاً تراثية حقيقية)
const place = PLACES.find((p) => p.id === 'muscat') ?? PLACES[0];
const NOW = Date.parse('2026-12-20T08:00:00Z');
const settings = () => defaultSettings();
const ali: Person = { id: 'p1', name: 'علي', mother: 'فاطمة', father: '', relation: '', birthDate: '', birthTime: '', notes: '', createdAt: 0 };
const ex = (id: string, topic: string, text: string, extra: Partial<Excerpt> = {}): Excerpt => ({ id, book: 'كتاب تجريبي', author: 'مؤلف افتراضي', edition: '1', part: '1', page: '10', text, link: '', topic, confidence: 'secondary', addedAt: 0, ...extra });
const LIB: Excerpt[] = [
  ex('e1', 'باب المحبة', 'يُكتب في ساعة الزهرة يوم الجمعة والقمر زائد النور، ويُحسب اسم الطالب واسم امه، ويُقرأ سبع مرات'),
  ex('e2', 'باب الرزق', 'في ساعة المشتري يُذكر الاسم بعد الفجر'),
  ex('e3', 'باب المحبة', 'عمل لتسخير المطلوب رغما عنه'),
  ex('e4', 'باب الحفظ', 'نص عن الحفظ بلا شرط توقيت', { page: '' })
];
const run = (text: string, lib = LIB, person: { name: string; saved: Person | null } | null = null) => {
  const u = understand(text, { people: [ali], now: NOW, place, settings: settings() });
  return findWorks({ text, categories: u.categories, person: person ?? u.person, self: { name: 'محمد', mother: 'فاطمة' }, excerpts: lib, place, settings: settings(), now: NOW, chosen: null });
};

describe('فهم أي غرض ومصطلحاته التراثية', () => {
  const CASES: [string, string][] = [
    ['أريد تواصل واتصال من علي', 'contact'], ['أريد المودة المتبادلة', 'love'], ['أريد جلب الرزق والمال', 'wealth'], ['أريد جذب الفرص', 'opportunity'],
    ['أريد القبول والوجاهة', 'status'], ['أريد الهيبة والحضور', 'presence'], ['أريد تيسير طلبي', 'ease'], ['أريد المصالحة مع علي', 'reconcile'],
    ['أريد مساعدة من علي', 'help'], ['أريد استرداد حقي', 'rights'], ['أريد التوفيق في العمل', 'work'], ['أريد الذكاء والفصاحة', 'mind'],
    ['أريد الحفظ وسرعة البديهة', 'memory'], ['أريد النجاح في الامتحان', 'study']
  ];
  it.each(CASES)('«%s» ← %s', (t, id) => { expect(detectTopics(t).map((x) => x.id)).toContain(id); });
  it('الدراسة والفرص تُلحق بباب للتحليل الكامل', () => {
    expect(understand('أريد النجاح في الامتحان').categories).toEqual(['mind']);
    expect(understand('أريد جذب الفرص').categories).toEqual(['career']);
  });
  it('البحث يتغير بحسب الغرض', () => {
    expect(run('أريد جلب الرزق').terms).not.toEqual(run('أريد المصالحة مع علي').terms);
    expect(run('أريد جلب الرزق').works[0].id).not.toBe(run('أريد النجاح في الامتحان').works[0].id);
  });
});

describe('نصوص المكتبة: الشروط والحساب', () => {
  it('يستخرج ما ينص عليه النص فقط', () => {
    const c = extractConditions(LIB[0].text);
    expect(c.planets).toEqual(['venus']);
    expect(c.weekdays).toEqual([5]);
    expect(c.moon).toBe('waxing');
    expect(c.count).toBe('سبع مرات');
    expect(c.uses.mother && c.uses.name).toBe(true);
    const none = extractConditions('نص بلا شروط');
    expect(none.planets.length + none.weekdays.length + none.mansions.length).toBe(0);
    expect(none.count).toBeNull();
  });
  it('العمل التراثي: مخصص بحساباتك، وتوقيته ساعة الزهرة يوم الجمعة والقمر زائد', () => {
    const r = run('أريد المودة والمحبة');
    const w = r.works.find((x) => x.excerptId === 'e1')!;
    expect(w.personal).toBe(true);
    expect(w.personalCalc.map((c) => c.label).join()).toContain('اسمك + أمك');
    expect(w.count).toContain('سبع مرات');
    expect(w.timing).not.toBeNull();
    expect(w.timing!.label).toBe('ساعة الزهرة');
    expect(new Date(w.timing!.start + place.tz * 3600000).getUTCDay()).toBe(5);
    expect(w.source).toContain('ص10');
  });
  it('النص الذي يدّعي التحكم في إرادة الغير لا يُعرض عملاً', () => {
    const r = run('أريد المودة والمحبة');
    expect(r.works.some((w) => w.excerptId === 'e3')).toBe(false);
    expect(r.flagged.length).toBe(1);
    expect(COERCIVE.test('عمل لتسخير المطلوب')).toBe(true);
  });
  it('طلب الإجبار يُنبَّه عليه ويُعرض البديل الطوعي', () => {
    const r = run('اجعلها تحبني غصب يا علي', LIB, { name: 'علي', saved: ali });
    expect(r.coerciveRequest).toBe(true);
    expect(r.works.length).toBeGreaterThan(0);
  });
  it('الشرط الناقص يُذكر ويخفض الترتيب', () => {
    const r = findWorks({ text: 'أريد المودة', categories: ['love'], person: null, self: { name: 'محمد', mother: '' }, excerpts: [LIB[0]], place, settings: settings(), now: NOW, chosen: null });
    const w = r.works.find((x) => x.excerptId === 'e1')!;
    expect(w.missing.join()).toContain('اسم أمك');
  });
});

describe('الممارسات الموثقة والترتيب', () => {
  it('بلا مكتبة: يُصرَّح بعدم وجود عمل تراثي، وكل عمل بمصدره ودرجته، ولا عدد مخترع', () => {
    const r = run('أريد جلب الرزق', []);
    expect(r.noLibrary).toBe(true);
    expect(r.note).toContain('لا يوجد في مكتبتك نص تراثي');
    for (const w of r.works) {
      expect(w.source.length).toBeGreaterThan(3);
      expect(w.grade).toBeTruthy();
      expect(w.count === 'لم يرد عدد محدد في النص' || w.count.includes('وارد في النص')).toBe(true);
    }
    expect(r.works[0].grade).not.toContain('ضعيف');
    expect(r.works.map((w) => w.id)).toEqual(expect.arrayContaining(['istighfar', 'rahim', 'kifaya']));
  });
  it('غرض جديد خارج القائمة: يعطي الأعمال العامة الموثقة', () => {
    const r = run('أريد أن أتعلم السباحة', []);
    expect(r.works.map((w) => w.id)).toEqual(expect.arrayContaining(['yunus', 'lastThird']));
  });
  it('الترتيب لا يعتمد على ادعاءات القوة: الدرجة الضعيفة بعد الصحيحة', () => {
    const r = run('أريد تيسير طلبي', []);
    const i = r.works.findIndex((w) => w.id === 'hajah');
    const j = r.works.findIndex((w) => w.id === 'yunus');
    expect(i).toBeGreaterThan(j);
  });
  it('الثلث الأخير محسوب بين الغروب والفجر، وساعة الجمعة يوم الجمعة قبل المغرب', () => {
    const s = settings();
    const lt = practiceSlots('lastThird', place, s, NOW, null)[0];
    const iso = new Date(lt.start + place.tz * 3600000 - 12 * 3600000).toISOString().slice(0, 10);
    const d = dayTimes(iso, place, calcOpts(s));
    expect(lt.start).toBeGreaterThan(absTime(iso, d.sunset, place.tz));
    expect(lt.end - lt.start).toBeLessThan(5 * 3600000);
    const fr = practiceSlots('fridayAsr', place, s, NOW, null)[0];
    expect(new Date(fr.start + place.tz * 3600000).getUTCDay()).toBe(5);
    expect(fr.end - fr.start).toBe(3600000);
  });
  it('الحساب الشخصي ليس دليلاً على الفعالية', () => {
    const r = run('أريد المودة والمحبة');
    for (const w of r.works) expect(w.grade).toMatch(/لا تثبت فعاليته|لا تتوقف على حساب/);
  });
});
