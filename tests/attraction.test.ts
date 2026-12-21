import { describe, expect, it } from 'vitest';
import { attractionPlan, checkAffirmation, CONSENT_RULE, GROUP_OF, journalStats, TECHNIQUES, BELIEF } from '../src/lib/attraction';
import { CATEGORIES } from '../src/lib/requests';
import { understand } from '../src/lib/understand';
import { addDays } from '../src/lib/dates';
import { planetaryDay } from '../src/lib/jafr';

describe('وحدة النية والجذب', () => {
  it('لكل باب خطة كاملة', () => {
    for (const c of CATEGORIES) {
      expect(GROUP_OF[c.id]).toBeTruthy();
      const p = attractionPlan(c.id, 'فاطمة');
      expect(p.intention.length).toBeGreaterThan(10);
      expect(p.steps.length).toBeGreaterThan(1);
      expect(p.affirmations.every((a) => checkAffirmation(a).ok)).toBe(true);
      expect(p.techniques.length).toBeGreaterThan(2);
    }
  });
  it('الجماع والمحبة: شرط البلوغ والرضا الحر المتبادل، ولا إجبار', () => {
    for (const c of ['intimacy', 'love'] as const) {
      const p = attractionPlan(c, 'فاطمة');
      expect(p.consent).toBe(CONSENT_RULE);
      expect(p.consent).toContain('بالغين');
      expect(p.consent).toContain('لا حساب ولا طلسم');
      expect(p.steps.join(' ') + p.ifThen).toMatch(/رغبته|قراره/);
    }
    expect(attractionPlan('wealth').consent).toBeUndefined();
  });
  it('العبارة عن إرادة الغير أو بضمان النتيجة تُرفض', () => {
    expect(checkAffirmation('فاطمة سيحبني').ok).toBe(false);
    expect(checkAffirmation('سيوافق المدير حتما').ok).toBe(false);
    expect(checkAffirmation('أنا أبادر بلطف').ok).toBe(true);
  });
  it('المعتقد مفصول عن الأساليب المدروسة، ولكل أسلوب مرجع', () => {
    expect(BELIEF.kind).toBe('belief');
    expect(BELIEF.evidence).toContain('لا توجد دراسة');
    for (const t of TECHNIQUES) expect(t.evidence.length).toBeGreaterThan(10);
    expect(TECHNIQUES.filter((t) => t.kind === 'evidence').length).toBeGreaterThanOrEqual(7);
  });
  it('إحصاء السجل', () => {
    const today = '2026-12-21';
    const st = journalStats([
      { date: today, done: true, visualized: true, moodBefore: 4, moodAfter: 6 },
      { date: addDays(today, -1), done: false },
      { date: addDays(today, -2), done: true },
      { date: addDays(today, -5), done: true }
    ], today, addDays);
    expect(st.streak).toBe(3);
    expect(st.done7).toBe(3);
    expect(st.entries7).toBe(4);
    expect(st.moodDelta).toBe(2);
  });
});

describe('فهم المقاصد بصيغ مختلفة', () => {
  const cases: [string, string][] = [
    ['أريد التقرب من شخص معين', 'love'], ['أريد زيادة المحبة والألفة', 'love'], ['أريد الجماع مع شخص معين', 'intimacy'],
    ['أريد تحسين جاذبيتي الشخصية', 'presence'], ['أريد الصلح مع شخص', 'reconcile'], ['أريد الحصول على فرصة عمل', 'career'],
    ['أريد زيادة الرزق', 'wealth'], ['ابغى احد يحبني', 'love'], ['كيف اخليها تميل لي', 'love'], ['ابي اتقرب منها', 'love'],
    ['ابي اكون جذاب', 'presence'], ['اريد ان اتزوج', 'love'], ['ودي اكون واثق من نفسي', 'presence'], ['أبغى أشتغل', 'career'], ['ابغى وظيفة', 'career']
  ];
  for (const [q, c] of cases) it(q, () => expect(understand(q).categories[0]).toBe(c));
  it('طلب الجماع يُصنف غرضاً حميمياً', () => expect(understand('أريد الجماع مع فاطمة').aim).toBe('intimacy'));
});

describe('الساعات الكوكبية في مواقع وتواريخ مختلفة', () => {
  const places = [{ lat: 23.588, lon: 58.3829, tz: 4 }, { lat: 17.0151, lon: 54.0924, tz: 4 }, { lat: 51.5074, lon: -0.1278, tz: 0 }, { lat: 21.4225, lon: 39.8262, tz: 3 }];
  for (const p of places) for (const d of ['2026-03-20', '2026-06-21', '2026-12-21']) {
    it(`${p.lat},${p.lon} ${d}`, () => {
      const pd = planetaryDay(d, p);
      expect(pd.hours.length).toBe(24);
      expect(pd.hours[0].start).toBeCloseTo(pd.sunrise, 5);
      expect(pd.hours[12].start).toBeCloseTo(pd.sunset, 5);
      expect(pd.hours[23].end).toBeCloseTo(pd.nextSunrise, 5);
      expect(pd.hours[0].planet).toBe(pd.ruler);
      expect(pd.dayHour * 12 + pd.nightHour * 12).toBeCloseTo(pd.nextSunrise - pd.sunrise, 5);
    });
  }
  it('لندن: ساعة النهار صيفاً أطول منها شتاءً، ومسقط أقل تفاوتاً', () => {
    const L = { lat: 51.5074, lon: -0.1278, tz: 0 }, M = { lat: 23.588, lon: 58.3829, tz: 4 };
    const dl = planetaryDay('2026-06-21', L).dayHour - planetaryDay('2026-12-21', L).dayHour;
    const dm = planetaryDay('2026-06-21', M).dayHour - planetaryDay('2026-12-21', M).dayHour;
    expect(dl).toBeGreaterThan(30);
    expect(dm).toBeGreaterThan(0);
    expect(dm).toBeLessThan(dl);
  });
});
