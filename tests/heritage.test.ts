import { describe, expect, it } from 'vitest';
import {
  almutenOf, computeLots, CRITIQUE, faceLord, HOUSE_TEXT, ittisalat, LOTS, powersAt, purposeReading, PURPOSE_RULES, TERMS, termLord
} from '../src/lib/heritage';
import { CATEGORIES } from '../src/lib/requests';
import { sunState } from '../src/lib/sky';
import { analyzeText, DEFAULT_ABJAD } from '../src/lib/abjad';

describe('الحظوظ على جدول القبيصي', () => {
  it('كل برج حدوده ثلاثون درجة لخمسة كواكب مختلفة', () => {
    for (const row of TERMS) {
      expect(row.reduce((a, [, n]) => a + n, 0)).toBe(30);
      expect(new Set(row.map(([p]) => p)).size).toBe(5);
    }
  });
  it('حدود الحمل كما في نص ص26', () => {
    expect(termLord(3)).toBe('jupiter');
    expect(termLord(8)).toBe('venus');
    expect(termLord(15)).toBe('mercury');
    expect(termLord(22)).toBe('mars');
    expect(termLord(27)).toBe('saturn');
  });
  it('الوجوه: الحمل للمريخ ثم الشمس ثم الزهرة، والثور يبدأ بعطارد (ص28)', () => {
    expect([faceLord(5), faceLord(15), faceLord(25), faceLord(35)]).toEqual(['mars', 'sun', 'venus', 'mercury']);
    expect([faceLord(335), faceLord(345), faceLord(355)]).toEqual(['saturn', 'jupiter', 'mars']); // الحوت في جدول ص28
  });
  it('مثال الكتاب: البيت الثاني في 5° من الحمل → الشمس 7، المريخ 6، المشتري 2', () => {
    const p = powersAt(5, true);
    const of = (id: string) => p.find((x) => x.planet === id)?.total;
    expect(of('sun')).toBe(7);
    expect(of('mars')).toBe(6);
    expect(of('jupiter')).toBe(2);
    expect(almutenOf(5, true).winners).toEqual(['sun']);
  });
  it('ليلاً تنتقل المثلثة إلى ربها الليلي', () => {
    const p = powersAt(5, false);
    expect(p.find((x) => x.planet === 'jupiter')?.total).toBe(5); // حد 2 + مثلثة 3
    expect(p.find((x) => x.planet === 'sun')?.total).toBe(4);
  });
  it('التساوي يُذكر ولا يُرجَّح', () => {
    const r = almutenOf(5, false); // المريخ 6 والمشتري 5 والشمس 4
    expect(r.winners).toEqual(['mars']);
    expect(r.tie).toBe(false);
  });
});

describe('السهام', () => {
  const base = { asc: 100, isDay: true, planets: [
    { id: 'sun' as const, lon: 10 }, { id: 'moon' as const, lon: 40 }, { id: 'mercury' as const, lon: 20 }, { id: 'venus' as const, lon: 50 },
    { id: 'mars' as const, lon: 200 }, { id: 'jupiter' as const, lon: 250 }, { id: 'saturn' as const, lon: 300 }
  ] };
  it('سهم السعادة نهاراً = الطالع + (القمر − الشمس)، وليلاً بالعكس', () => {
    expect(computeLots(base, ['fortune'])[0].lon).toBeCloseTo(130);
    expect(computeLots({ ...base, isDay: false }, ['fortune'])[0].lon).toBeCloseTo(70);
  });
  it('سهم الغيب عكس السعادة، وسهم الحب من السعادة إلى الغيب', () => {
    const [f, u, l] = computeLots(base, ['fortune', 'unseen', 'love']);
    expect(u.lon).toBeCloseTo(70);
    expect(l.lon).toBeCloseTo((100 + 70 - 130 + 360) % 360);
    expect(f.def.id).toBe('fortune');
  });
  it('سهم المال: من رب البيت الثاني إلى درجته (بيوت متساوية من الطالع)', () => {
    // الطالع 100° (السرطان 10°) → البيت الثاني 130° (الأسد) وربه الشمس 10°
    expect(computeLots(base, ['wealth'])[0].lon).toBeCloseTo((100 + 130 - 10) % 360);
  });
  it('لا يحسب التطبيق سهام الموت والمرض', () => {
    expect(LOTS.some((l) => /الموت|المرض|القتل|السجن/.test(l.name))).toBe(false);
  });
});

describe('الاتصال بتعريف القبيصي', () => {
  it('الخفيف أقل درجاً من الثقيل في برج ناظر، والفرق ≤ 6°', () => {
    const r = ittisalat([{ id: 'moon', lon: 12 }, { id: 'jupiter', lon: 135 }]); // الحمل 12° ← الأسد 15°: تثليث
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ light: 'moon', heavy: 'jupiter', aspect: 'تثليث', gap: 3 });
  });
  it('إذا جاوزه فهو منصرف لا متصل', () => {
    expect(ittisalat([{ id: 'moon', lon: 18 }, { id: 'jupiter', lon: 135 }])).toHaveLength(0);
  });
  it('برجان غير متناظرين لا اتصال بينهما', () => {
    expect(ittisalat([{ id: 'moon', lon: 12 }, { id: 'saturn', lon: 45 }])).toHaveLength(0); // الحمل والثور
  });
});

describe('الأغراض والنقد', () => {
  it('لكل باب في التطبيق بيت ونص دلالته', () => {
    for (const c of CATEGORIES) {
      const rule = PURPOSE_RULES[c.id];
      expect(rule.house).toBeGreaterThanOrEqual(1);
      expect(HOUSE_TEXT[rule.house - 1].text.length).toBeGreaterThan(5);
    }
  });
  it('قراءة الغرض تجمع المستولي على البيت والسهام والدليل بالطبع', () => {
    const r = purposeReading('wealth', { asc: 335, isDay: true, planets: [
      { id: 'sun', lon: 10 }, { id: 'moon', lon: 40 }, { id: 'mercury', lon: 20 }, { id: 'venus', lon: 50 },
      { id: 'mars', lon: 200 }, { id: 'jupiter', lon: 250 }, { id: 'saturn', lon: 300 }
    ] });
    expect(r.rule.house).toBe(2);
    expect(r.cusp).toBeCloseTo(5); // البيت الثاني في 5° من الحمل كمثال الكتاب
    expect(r.almuten.winners).toEqual(['sun']);
    expect(r.natural?.planet).toBe('jupiter');
    expect(r.lots.map((l) => l.def.id)).toEqual(['fortune', 'wealth', 'success']);
    expect(r.testimonies[0].planet).toBeDefined();
  });
  it('نصوص النقد كلها بمصدر وصفحة', () => {
    expect(CRITIQUE.length).toBeGreaterThanOrEqual(6);
    for (const q of CRITIQUE) { expect(q.page).toMatch(/\d/); expect(q.text.length).toBeGreaterThan(20); }
  });
});

describe('تعديلات من الكتب', () => {
  it('الصميم ≤ 16 دقيقة بنص القبيصي', () => {
    expect(sunState(100 + 15 / 60, 100)).toBe('cazimi');
    expect(sunState(100 + 17 / 60, 100)).toBe('combust');
  });
  it('الطبائع في المدرسة المغربية على توزيع ابن خلدون', () => {
    // «س» نارية عند المغاربة ومائية عند المشارقة، و«ش» ترابية عند المغاربة ونارية عند المشارقة
    expect(analyzeText('س', { ...DEFAULT_ABJAD, school: 'maghribi' }).dominant).toBe('fire');
    expect(analyzeText('س', DEFAULT_ABJAD).dominant).toBe('water');
    expect(analyzeText('ش', { ...DEFAULT_ABJAD, school: 'maghribi' }).dominant).toBe('earth');
    expect(analyzeText('ش', DEFAULT_ABJAD).dominant).toBe('fire');
  });
});
