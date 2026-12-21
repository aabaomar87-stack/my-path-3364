import { describe, expect, test } from 'vitest';
import { abjadValue, analyzeText, DEFAULT_ABJAD, digitReduce, elementRelation, letterSteps, nameCombos, planetOfTotal, smallJummal } from '../src/lib/abjad';
import { CATEGORIES, CATEGORY, classify, dailyPlan, planForDate, upcomingSacred, upcomingWindows } from '../src/lib/requests';
import { SOURCE, SOURCES } from '../src/lib/sources';
import { defaultSettings } from '../src/lib/constants';
import { normalizeData } from '../src/lib/db';
import { notifyEvents } from '../src/lib/mytimes';
import { PLACES } from '../src/lib/solar';
import { jummal } from '../src/lib/jafr';

const O = DEFAULT_ABJAD;

describe('محرك الجُمَّل', () => {
  test('القيم الأساسية تطابق المحرك القديم', () => {
    for (const w of ['محمد', 'فاطمة', 'أحمد', 'خديجة', 'عمر', 'يحيى', 'مؤمن', 'سماء']) expect(abjadValue(w)).toBe(jummal(w));
    expect(abjadValue('محمد')).toBe(92);
    expect(abjadValue('علي')).toBe(110);
  });
  test('قواعد الحروف الخاصة قابلة للاختيار', () => {
    expect(abjadValue('فاطمة')).toBe(135);
    expect(abjadValue('فاطمة', { ...O, taMarbuta: 'ta' })).toBe(530);
    expect(abjadValue('يحيى')).toBe(38);
    expect(abjadValue('يحيى', { ...O, alefMaqsura: 'alef' })).toBe(29);
    expect(abjadValue('سماء')).toBe(102);
    expect(abjadValue('سماء', { ...O, hamza: 'zero' })).toBe(101);
    expect(abjadValue('محمّد')).toBe(92);
    expect(abjadValue('محمّد', { ...O, shadda: 'twice' })).toBe(132);
    expect(abjadValue('مُحَمَّدٌ')).toBe(92); // التشكيل لا يُحسب
  });
  test('المدرسة المغربية تختلف في ستة حروف', () => {
    expect(abjadValue('شمس', { ...O, school: 'maghribi' })).toBe(1000 + 40 + 300);
    expect(abjadValue('شمس')).toBe(300 + 40 + 60);
  });
  test('الخطوات حرفاً بحرف مع الملاحظات', () => {
    const ls = letterSteps('فاطمة');
    expect(ls.map((l) => l.value)).toEqual([80, 1, 9, 40, 5]);
    expect(ls.at(-1)!.note).toContain('تاء مربوطة');
    expect(ls[0].element).toBe('fire');
  });
  test('الاختزال والجمل الصغير والكوكب', () => {
    expect(digitReduce(227)).toEqual([227, 11, 2]);
    expect(smallJummal(227, 'mod12')).toBe(11);
    expect(smallJummal(24, 'mod12')).toBe(12);
    expect(smallJummal(227, 'mod9')).toBe(2);
    expect(planetOfTotal(227)).toBe('moon');
    expect(planetOfTotal(99)).toBe('moon'); // 9 ← 2
  });
  test('التركيبات: الاسم وحده، ومع الأم والأب وأسماء أخرى', () => {
    const c = nameCombos({ first: 'محمد', father: 'علي', mother: 'فاطمة', others: ['خديجة'] });
    const by = Object.fromEntries(c.map((x) => [x.id, x.total]));
    expect(by.first).toBe(92);
    expect(by.mother).toBe(227);
    expect(by.father).toBe(202);
    expect(by.both).toBe(337);
    expect(by.other0).toBe(92 + abjadValue('خديجة'));
    expect(by.fatherOthers).toBe(92 + 110 + abjadValue('خديجة'));
    expect(nameCombos({ first: '' })).toEqual([]);
    expect(nameCombos({ first: 'محمد' })).toHaveLength(1); // بدون اسم الأم
  });
  test('تحليل نص وطبائعه ومقارنتها', () => {
    const a = analyzeText('محمد علي');
    expect(a.words.map((w) => w.total)).toEqual([92, 110]);
    expect(a.total).toBe(202);
    expect(elementRelation('fire', 'air')).toBe('friendly');
    expect(elementRelation('fire', 'water')).toBe('opposed');
    expect(elementRelation(null, 'air')).toBe('unknown');
  });
});

describe('فهم الطلبات', () => {
  test('طلب مركّب يُصنَّف إلى عدة أبواب', () => {
    const i = classify('أريد زيادة قوة حضوري وسرعة بديهتي أمام المسؤولين');
    expect(i.categories).toEqual(expect.arrayContaining(['presence', 'mind', 'status']));
    expect(i.when).toBe('today');
  });
  test.each([
    ['أريد القبول عند المسؤولين', 'status'],
    ['أريد تحسين قدرتي الجنسية', 'intimacy'],
    ['أريد أن أرتجل الشعر', 'poetry'],
    ['أريد التخلص من الضيق وكثرة التفكير', 'wellbeing'],
    ['أريد تفادي المشكلات اليوم', 'protection'],
    ['أريد المودة مع زوجتي', 'love'],
    ['أريد سرعة البديهة قبل الاجتماع', 'mind']
  ])('%s', (q, cat) => {
    expect(classify(q).categories).toContain(cat);
  });
  test('الساعة الحالية والتوافق والغد', () => {
    expect(classify('ما الساعة الكوكبية الحالية؟').kinds).toContain('currentHour');
    const c = classify('أريد دراسة التوافق مع سلمى');
    expect(c.kinds).toContain('compat');
    expect(c.names).toEqual(['سلمى']);
    expect(classify('أريد القبول غداً').when).toBe('tomorrow');
    expect(classify('كلام لا معنى له').kinds).toEqual([]);
  });
});

describe('المواعيد', () => {
  const s = defaultSettings();
  const place = PLACES[0];
  const now = Date.parse('2026-12-21T05:00:00Z'); // 09:00 بتوقيت عُمان، الاثنين

  test('الساعات القادمة تطابق كواكب الباب ومرتبة وضمن المدة', () => {
    const ws = upcomingWindows(['status'], place, s, now, ['sun'], 36);
    expect(ws.length).toBeGreaterThan(3);
    for (const w of ws) { expect(['sun', 'jupiter']).toContain(w.planet); expect(w.end).toBeGreaterThan(now); expect(w.start).toBeLessThan(now + 36 * 3600000); }
    for (let i = 1; i < ws.length; i++) expect(ws[i].start).toBeGreaterThanOrEqual(ws[i - 1].start);
    expect(ws.filter((w) => w.planet === 'sun').every((w) => w.personal)).toBe(true);
  });
  test('الجدول الموحد: موعد واحد لكل كوكب ويجمع الأهداف المشتركة', () => {
    const plan = dailyPlan(['love', 'poetry', 'status', 'mind'], place, s, now);
    const planets = plan.map((p) => p.planet);
    expect(new Set(planets).size).toBe(planets.length);
    const venus = plan.find((p) => p.planet === 'venus')!;
    expect(venus.categories).toEqual(expect.arrayContaining(['love', 'poetry']));
  });
  test('الأوقات الثابتة القريبة', () => {
    const x = upcomingSacred(place, s, now, 36);
    expect(x.some((m) => m.title === 'الزوال')).toBe(true);
    expect(x.some((m) => m.title.includes('الثلث الأخير'))).toBe(true);
  });
  test('تنبيهات الجدول قبل الموعد بالدقائق المحددة', () => {
    const st = defaultSettings();
    st.requests = { ...st.requests, goals: ['status', 'love'], remind: true, before: 15 };
    const plan = planForDate('2026-12-21', ['status', 'love'], place, st);
    expect(plan.map((p) => p.planet).sort()).toEqual(['sun', 'venus']);
    const ev = notifyEvents('2026-12-21', st).filter((e) => e.key.includes('-req-'));
    expect(ev).toHaveLength(2);
    expect(ev.find((e) => e.key.endsWith('sun'))!.at).toBe(plan.find((p) => p.planet === 'sun')!.at - 15 * 60000);
    st.requests.remind = false;
    expect(notifyEvents('2026-12-21', st).some((e) => e.key.includes('-req-'))).toBe(false);
  });
});

describe('السلامة والمصادر والبيانات', () => {
  test('كل باب له كوكب ودعاء مخرّج وإرشاد ومصدر موجود', () => {
    expect(CATEGORIES).toHaveLength(15);
    for (const c of CATEGORIES) {
      expect(c.planets.length).toBeGreaterThan(0);
      expect(c.duas.every((d) => d.source.length > 2)).toBe(true);
      expect(c.practice.length).toBeGreaterThan(0);
      for (const id of c.sourceIds) expect(SOURCE[id]).toBeTruthy();
    }
    expect(CATEGORY.intimacy.caution).toContain('طبيب');
    expect(CATEGORY.love.caution).toContain('رغماً عنه');
  });
  test('لا صفحات مختلقة: كل مرجع تراثي إما بلا صفحة أو مكتوب «لم تُراجَع» أو منقول نصه في «الأصول» بصفحاته', () => {
    const quoted = new Set(['biruni', 'abumashar']); // نصوصها في heritage.ts بصفحاتها (tests/heritage-kabir.test.ts)
    for (const s of SOURCES) expect(s.page === '—' || s.page.includes('لم تُ') || (quoted.has(s.id) && /\d/.test(s.page))).toBe(true);
  });
  test('ترقية البيانات القديمة', () => {
    const d = normalizeData({ settings: { ...defaultSettings(), requests: undefined } as never });
    expect(d.experiments).toEqual([]);
    expect(d.settings.requests).toEqual({ goals: [], remind: false, before: 10, privateNotify: true, hourEndAlert: false, hourEndBefore: 5, hourStartAlert: false, view: 'simple' });
    expect(d.activeGoals).toEqual([]);
    expect(d.people).toEqual([]);
    expect(d.settings.myTimes.profileFather).toBe('');
  });
});
