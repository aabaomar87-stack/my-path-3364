import { describe, expect, it } from 'vitest';
import { ACTIVITIES, guidanceNow, statedCount } from '../src/lib/guidance';
import { understand } from '../src/lib/understand';
import { jafrPart, tripleAnalysis } from '../src/lib/triple';
import { PLANETS } from '../src/lib/jafr';
import { CATEGORY, hoursForRange, upcomingWindows } from '../src/lib/requests';
import { dueGoalAlerts, privacyText } from '../src/lib/goalAlerts';
import { defaultSettings, emptyData } from '../src/lib/constants';
import { PLACES } from '../src/lib/solar';
import { abjadValue, DEFAULT_ABJAD } from '../src/lib/abjad';
import type { AppData, Person } from '../src/lib/types';
import { placeOf } from '../src/lib/mytimes';

const person = (id: string, name: string, mother = '', extra: Partial<Person> = {}): Person => ({ id, name, mother, father: '', relation: '', birthDate: '', birthTime: '', notes: '', createdAt: 0, ...extra });
const ali = person('p1', 'علي', 'فاطمة', { relation: 'صديق' });
const khadija = person('p2', 'خديجة', 'زينب');
const people = [ali, khadija];
const now = Date.parse('2026-12-20T08:00:00Z');
const place = PLACES.find((p) => p.id === 'muscat') ?? PLACES[0];
const settings = () => { const s = defaultSettings(); s.myTimes.profileName = 'محمد'; s.myTimes.profileMother = 'فاطمة'; return s; };
const U = (t: string) => understand(t, { people, now, place, settings: settings() });
const T = (t: string) => { const u = U(t); const sv = u.person?.saved; return { u, t: tripleAnalysis(u.categories[0], { place, settings: settings(), now, personalTotal: 227, personalPlanets: [], mothers: null, self: { name: 'محمد', mother: 'فاطمة' }, other: sv ? { name: sv.name, mother: sv.mother } : undefined, purposeWord: u.purposeWord }) }; };

describe('1 · التوجيه اللحظي بلا سؤال', () => {
  it('19 نشاطاً، وكل ساعة لها أنشطة مرتبة بقوة الصلة', () => {
    expect(ACTIVITIES).toHaveLength(19);
    for (const p of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as const) {
      const g = guidanceNow(p, 'sun');
      expect(g.length).toBeGreaterThan(0);
      expect(g[0].activity.planets).toContain(p);
      expect(g.map((x) => x.strength)).toEqual([...g.map((x) => x.strength)].sort((a, b) => b - a));
    }
    expect(guidanceNow('jupiter', 'sun', { goals: ['wealth'] })[0].activity.category).toBe('wealth');
  });
  it('لا عدد تكرار إلا الوارد صراحة', () => {
    expect(statedCount('ثلاث مرات صباحاً', 'أبو داود')).toBe('ثلاث مرات');
    expect(statedCount('رب زدني علماً', 'طه')).toBeNull();
  });
});

describe('2–6 · الطلبات', () => {
  it('2: مبلغ مالي من شخص', () => {
    const { u, t } = T('أريد مبلغاً مالياً من علي');
    expect([u.categories[0], u.person?.saved?.id, u.period.key, u.relation]).toEqual(['wealth', 'p1', 'today', 'صديق']);
    expect(t.jafr.other?.total).toBe(abjadValue('علي') + abjadValue('فاطمة'));
    expect(t.jafr.purpose?.value).toBe(abjadValue(u.purposeWord));
    expect(CATEGORY.wealth.houses[0]).toBe(2);
  });
  it('3: لقاء حميم — بيوت الباب، ولا استنتاج للرغبة', () => {
    const { u, t } = T('أريد الجماع مع خديجة اليوم');
    expect(u.categories[0]).toBe('intimacy');
    expect(t.jafr.signal).toBe('none');
    expect(t.jafr.note).toContain('رغبة شخص آخر');
    expect(CATEGORY.intimacy.houses).toEqual([5, 7, 1, 11]);
  });
  it('4: الذكاء والفصاحة', () => { expect(U('أريد زيادة ذكائي وسرعة البديهة').categories[0]).toBe('mind'); expect(U('أريد قوة الحفظ والفصاحة').categories).toContain('mind'); });
  it('5: موافقة مسؤول', () => {
    const u = U('أريد موافقة المسؤول على طلبي');
    expect(u.categories).toEqual(expect.arrayContaining(['negotiate']));
    expect(u.person).toBeNull();
    expect(U('أريد مقابلة مسؤول غداً').period.key).toBe('tomorrow');
  });
  it('6: العين والحسد بلا تشخيص', () => { const u = U('هل أنا مصاب بالعين أو الحسد؟'); expect([u.qtype, u.categories[0]]).toEqual(['event', 'eye']); expect(CATEGORY.eye.caution).toContain('لا تشخّص'); });
  it('المصالحة واسترداد الحق والسفر والترقية أبواب مستقلة', () => {
    expect(U('أريد المصالحة مع علي').categories[0]).toBe('reconcile');
    expect(U('أريد استرداد حقي').categories[0]).toBe('rights');
    expect(U('ابغى اسافر باكر').categories[0]).toBe('travel');
    expect(U('أريد ترقية').categories).toEqual(['career']);
  });
  it('حرف الجر «على» لا يُخلط بالاسم «علي»', () => { expect(U('أريد موافقة مديري على طلبي').person).toBeNull(); expect(U('أريد موافقة مديري على طلبي').relation).toBe('مدير في العمل'); });
});

describe('7–8 · اختلاف الأغراض والأشخاص', () => {
  it('7: شخص واحد وأغراض مختلفة → أبواب وبيوت وكواكب وكلمة غرض مختلفة', () => {
    const qs = ['أريد مبلغاً من علي', 'أريد المصالحة مع علي', 'أريد استرداد حقي من علي'];
    const rs = qs.map(T);
    expect(new Set(rs.map((r) => r.u.categories[0])).size).toBe(3);
    expect(new Set(rs.map((r) => CATEGORY[r.u.categories[0]].houses.join())).size).toBe(3);
    expect(new Set(rs.map((r) => r.t.jafr.purpose?.value)).size).toBe(3);
    expect(rs.every((r) => r.t.jafr.other?.total === rs[0].t.jafr.other?.total)).toBe(true);
  });
  it('8: غرض واحد وأشخاص مختلفون → إعادة الحساب لكل شخص', () => {
    const a = T('أريد مبلغاً من علي').t.jafr;
    const b = T('أريد مبلغاً من خديجة').t.jafr;
    expect(a.other?.total).toBe(abjadValue('علي') + abjadValue('فاطمة'));
    expect(b.other?.total).toBe(691);
    expect(a.joint?.total).not.toBe(b.joint?.total);
  });
});

describe('9 · نقص البيانات', () => {
  it('اسم فقط بلا أم ولا ميلاد: يُحسب الاسم وحده', () => {
    const j = jafrPart('wealth', null, { self: { name: 'محمد', mother: 'فاطمة' }, other: { name: 'زينب', mother: '' } });
    expect(j.other?.total).toBe(69);
    expect(j.other?.motherVal).toBeNull();
    expect(j.joint?.total).toBe(227 + 69);
    const u = understand('أريد لقاء زينب', { people: [person('z', 'زينب')], now, place, settings: settings() });
    expect(u.missing.join()).toContain('ميلاد زينب');
  });
  it('مدرسة الجُمَّل تُطبَّق ولا تُخلط', () => {
    expect(jafrPart('wealth', null, { self: { name: 'شمس', mother: '' }, opts: { ...DEFAULT_ABJAD, school: 'maghribi' } }).self?.total).not.toBe(abjadValue('شمس'));
  });
});

describe('10 · تحديث الوقت والتنبيهات', () => {
  it('ساعات اليوم 24 متتالية، والنهارية تختلف عن الليلية', () => {
    const hs = hoursForRange(place, defaultSettings(), '2026-12-20', 2);
    expect(hs).toHaveLength(48);
    for (let i = 1; i < hs.length; i++) expect(Math.abs(hs[i].start - hs[i - 1].end)).toBeLessThan(90000);
    expect(Math.abs((hs[0].end - hs[0].start) - (hs[12].end - hs[12].start))).toBeGreaterThan(60000);
  });
  it('تنبيه الهدف قبل الموعد بالمدة المختارة، مرة واحدة، وبلا اسم على شاشة القفل', () => {
    const data: AppData = { ...emptyData(), settings: defaultSettings(), people, activeGoals: [{ id: 'g1', title: 'طلب مبلغ', category: 'wealth', personId: 'p1', priority: 1, alert: true, alertBefore: 15, done: false, createdAt: 0 }] };
    const w = upcomingWindows(['wealth'], placeOf(data.settings), data.settings, now, [], 36, false).find((x) => x.start > now + 20 * 60000)!;
    const at = w.start - 15 * 60000 + 30000;
    const due = dueGoalAlerts(data, at, () => false);
    expect(due).toHaveLength(1);
    expect(due[0].body).toContain('علي');
    expect(due[0].sysBody).not.toContain('علي');
    expect(due[0].sysTitle).not.toContain('مبلغ');
    expect(dueGoalAlerts(data, at, () => true)).toHaveLength(0);
    expect(dueGoalAlerts(data, w.start - 40 * 60000, () => false)).toHaveLength(0);
    expect(privacyText(false, 'أ', 'ب')).toEqual({ sysTitle: 'أ', sysBody: 'ب' });
  });
  it('تنبيه نهاية الساعة', () => {
    const s = defaultSettings(); s.requests.hourEndAlert = true; s.requests.hourEndBefore = 5;
    const hs = hoursForRange(placeOf(s), s, '2026-12-20', 1);
    const h = hs[3];
    const data: AppData = { ...emptyData(), settings: s };
    expect(dueGoalAlerts(data, h.end - 4 * 60000, () => false).some((x) => x.key.startsWith('mph-'))).toBe(true);
    expect(dueGoalAlerts(data, h.end - 30 * 60000, () => false).some((x) => x.key.startsWith('mph-'))).toBe(false);
  });
  it('إشعار بداية الساعة: مرة في أول دقائقها، بكوكبها وما يناسبها، بلا أسماء', () => {
    const s = defaultSettings(); s.requests.hourStartAlert = true;
    const hs = hoursForRange(placeOf(s), s, '2026-12-20', 1);
    const h = hs[3];
    const data: AppData = { ...emptyData(), settings: s, people: [ali] };
    const a = dueGoalAlerts(data, h.start + 2 * 60000, () => false).find((x) => x.key.startsWith('mps-'));
    expect(a?.title).toContain(`بدأت ساعة ${PLANETS[h.planet].name}`);
    expect(a?.body).toContain('يناسبها');
    expect(JSON.stringify(a)).not.toContain('علي');
    expect(dueGoalAlerts(data, h.start + 30 * 60000, () => false).some((x) => x.key.startsWith('mps-'))).toBe(false);
    expect(dueGoalAlerts(data, h.start + 2 * 60000, (k) => k.startsWith('mps-')).some((x) => x.key.startsWith('mps-'))).toBe(false);
    s.requests.hourStartAlert = false;
    expect(dueGoalAlerts({ ...data, settings: s }, h.start + 2 * 60000, () => false)).toHaveLength(0);
  });
  it('انتقال الساعة يغيّر التوجيه', () => {
    const hs = hoursForRange(place, defaultSettings(), '2026-12-20', 1);
    const a = guidanceNow(hs[0].planet, hs[0].dayRuler)[0].activity.id;
    const b = guidanceNow(hs[1].planet, hs[1].dayRuler)[0].activity.id;
    expect(hs[0].planet).not.toBe(hs[1].planet);
    expect(a).not.toBe(b);
  });
});
