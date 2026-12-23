import { describe, expect, it } from 'vitest';
import { ALL_HOUR_CARDS, CAT_PETITION, dayTable, goalsDua, hourCard, OCCASIONS, PLANET_LIB, CONJUNCTION_NOTE } from '../src/lib/duaEngine';
import { ALL_ENTRIES, LIB_CATS, LIBRARY } from '../src/lib/adhkarLibrary';
import { ADHKAR } from '../src/lib/adhkar';
import { CHALDEAN, DAY_RULER, currentHour } from '../src/lib/jafr';
import { DIVINE_NAMES } from '../src/lib/abjad';
import { PLACES } from '../src/lib/solar';

const muscat = PLACES[0];

describe('جدول الساعات', () => {
  it('24 ساعة متصلة من الشروق إلى الشروق التالي، والنهار والليل كل منهما ÷12', () => {
    const t = dayTable('2026-12-21', muscat);
    expect(t.hours).toHaveLength(24);
    for (let i = 1; i < 24; i++) expect(t.hours[i].start).toBeCloseTo(t.hours[i - 1].end, 6);
    expect(t.hours[0].start).toBe(t.sunrise);
    expect(t.hours[11].end).toBeCloseTo(t.sunset, 6);
    expect(t.hours[23].end).toBeCloseTo(t.nextSunrise, 6);
    expect(t.hours[0].end - t.hours[0].start).toBeCloseTo((t.sunset - t.sunrise) / 12, 6);
    expect(t.hours[12].end - t.hours[12].start).toBeCloseTo((t.nextSunrise - t.sunset) / 12, 6);
  });
  it('الساعة الأولى لحاكم اليوم والترتيب كلداني، لكل أيام الأسبوع', () => {
    for (let d = 20; d < 27; d++) {
      const t = dayTable(`2026-12-${d}`, muscat);
      expect(t.hours[0].planet).toBe(DAY_RULER[t.wd]);
      for (let i = 1; i < 24; i++) expect(CHALDEAN.indexOf(t.hours[i].planet)).toBe((CHALDEAN.indexOf(t.hours[i - 1].planet) + 1) % 7);
    }
  });
  it('بعد منتصف الليل وقبل الشروق تتبع الساعة ليلة اليوم السابق', () => {
    const ch = currentHour('2026-12-22', 120, muscat);
    expect(ch.pd.date).toBe('2026-12-21');
    expect(ch.hour.isDay).toBe(false);
  });
  it('تغيّر الموقع يغيّر الأوقات', () => {
    const a = dayTable('2026-06-21', muscat); const b = dayTable('2026-06-21', { lat: 60, lon: 10, tz: 2 });
    expect(Math.abs((a.sunset - a.sunrise) - (b.sunset - b.sunrise))).toBeGreaterThan(60);
  });
});

describe('بطاقات الساعات الـ168', () => {
  const all = ALL_HOUR_CARDS();
  it('168 بطاقة، 84 نهارية و84 ليلية، ولكل منها حاكم يوم وحاكم ساعة', () => {
    expect(all).toHaveLength(168);
    expect(all.filter((c) => c.isDay)).toHaveLength(84);
    for (const c of all) { expect(c.dayRuler).toBeTruthy(); expect(c.planet).toBeTruthy(); expect(c.count).toContain('لا يوجد'); expect(c.conjunction).toBe(CONJUNCTION_NOTE); }
  });
  it('الدعاء لا يتكرر نفسه لكل كوكب (يتغير بنص الساعة)', () => {
    const texts = new Set(all.map((c) => c.dua.map((p) => p.text).join('|')));
    expect(texts.size).toBeGreaterThan(7);
  });
  it('الأدعية مصاغة: بلا أرقام، ولا ألفاظ إجبار', () => {
    for (const c of all) for (const p of c.dua) { expect(p.basis).toBe('composed'); expect(p.text).not.toMatch(/\d|اجلب|سخّر|قهر|أجبر/); }
    for (const t of Object.values(CAT_PETITION)) expect(t).not.toMatch(/\d|سخّر|اجلب/);
  });
  it('نص المصدر يُنقل بصفحته', () => {
    const withText = all.filter((c) => c.sourceTexts.length);
    expect(withText.length).toBeGreaterThan(80);
    for (const c of withText) for (const s of c.sourceTexts) expect(s.page).toBeGreaterThan(0);
  });
  it('هدف نشط يضيف فقرة معلَنة أنها غير منصوصة', () => {
    const c = hourCard(0, 1, ['travel']);
    expect(c.dua.some((p) => p.why.includes('غير منصوص') || p.why.includes('ورد في نص'))).toBe(true);
  });
});

describe('المكتبات والأدعية', () => {
  it('أسماء مكتبات الكواكب من الأسماء الحسنى', () => {
    for (const l of Object.values(PLANET_LIB)) for (const n of l.names) expect(DIVINE_NAMES).toContain(n);
  });
  it('المناسبات الست وأدعية الأهداف', () => {
    expect(Object.keys(OCCASIONS)).toHaveLength(6);
    expect(goalsDua([])).toEqual([]);
    expect(goalsDua(['wealth', 'mind', 'wealth']).length).toBe(4);
  });
  it('مكتبة الأذكار: 12 باباً غير فارغة، والمأثور بمخرّجه، والمصاغ موسوم', () => {
    expect(LIB_CATS).toHaveLength(12);
    for (const c of LIB_CATS) {
      expect(LIBRARY[c.id].length).toBeGreaterThan(1);
      expect(LIBRARY[c.id].some((e) => e.kind === 'mathur')).toBe(true);
    }
    for (const e of ALL_ENTRIES()) {
      expect(e.source.length).toBeGreaterThan(3);
      if (e.kind === 'composed') expect(e.source).toBe('صياغة التطبيق');
      if (e.kind === 'mathur') expect(e.source).toMatch(/\d|:|«/);
      expect(e.target).toBeGreaterThan(0);
    }
  });
  it('المداخل المشتركة مع الورد الأساسي بالمعرّف نفسه والعدد نفسه', () => {
    for (const e of ALL_ENTRIES()) { const d = ADHKAR.find((x) => x.id === e.id); if (d) expect(e.target).toBe(d.target); }
  });
});
