import { describe, expect, it } from 'vitest';
import { analyzeName, deepSearch, mazjFirstLine, spell547, taksir, WIRD_RULES, STATED_COUNTS, formText } from '../src/lib/personalWird';
import { abjadValue, DEFAULT_ABJAD } from '../src/lib/abjad';
import { MATCH_POOL } from '../src/lib/nameMatch';

const T = (text: string) => ({ key: 'n', label: 'الاسم', text });

describe('اسمي ووردي الشخصي — أمثلة الكتاب', () => {
  it('تكسير «حي قيوم» ص547: ستة أسطر بالدوران، كل صف وعمود = 174', () => {
    const t = taksir('حي قيوم');
    expect(t.rows[0].join('')).toBe('حيقيوم');
    expect(t.rows[1].join('')).toBe('يقيومح');
    expect(t.rows[5].join('')).toBe('محيقيو');
    expect(t.rows).toHaveLength(6);
    expect(t.values[0]).toEqual([8, 10, 100, 10, 6, 40]);
    expect(t.total).toBe(174);
    expect(new Set([...t.rowSums, ...t.colSums])).toEqual(new Set([174]));
  });
  it('مزج البر بعمرو ص51: ا ع ل م ب ر ر و', () => {
    expect(mazjFirstLine('البر', 'عمرو').join(' ')).toBe('ا ع ل م ب ر ر و');
  });
  it('عدد «البر» 233 = العدد المذكور ص51', () => {
    expect(abjadValue('البر', DEFAULT_ABJAD)).toBe(233);
    expect(STATED_COUNTS[0]).toMatchObject({ name: 'البر', count: 233 });
  });
  it('بسط ص547: الحي 10 أحرف، القيوم 17 حرفاً', () => {
    expect(analyzeName('الحي').bast547.letters).toBe(10);
    expect(analyzeName('القيوم').bast547.letters).toBe(17);
    expect(analyzeName('القيوم').bast547.analog).toEqual([]);
    expect(spell547('ب')).toEqual({ spelled: 'با', attested: false });
  });
  it('محمد 92 = باسط + ودود ضمن البحث', () => {
    const r = deepSearch(T('محمد'), []);
    expect(r.analysis.mashriqi).toBe(92);
    expect(r.candidates.some((c) => c.form === 'bare' && c.names.join('+') === 'باسط+ودود')).toBe(true);
  });
});

describe('تحليل الاسم', () => {
  it('المكتوب والملفوظ والمكرر والفردية', () => {
    const a = analyzeName('محمّد');
    expect(a.written).toBe(4);
    expect(a.spoken).toBe(5);
    expect(a.repeated).toEqual(['م']);
    expect(a.parity).toBe('زوج');
    expect(a.maghribi).toBe(92);
  });
  it('النورانية 14 والظلمانية بقيتها', () => {
    const a = analyzeName('فاطمة');
    expect(a.nurani + a.zulmani).toBe(a.written);
    expect(a.letters.find((l) => l.base === 'ط')?.nurani).toBe(true);
    expect(a.letters.find((l) => l.base === 'ف')?.nurani).toBe(false);
  });
});

describe('البحث الشامل', () => {
  const r = deepSearch(T('زينب'), ['love']);
  it('عدد التركيبات المفحوصة = Σ(k + C(k,2) + C(k,3) + C(k,4)) لكل صيغة', () => {
    const k = MATCH_POOL.length;
    const one = k + (k * (k - 1)) / 2 + (k * (k - 1) * (k - 2)) / 6 + (k * (k - 1) * (k - 2) * (k - 3)) / 24;
    expect(r.checked).toBe(3 * one);
  });
  it('لا تكرار في النتائج، وكل مجموع صحيح', () => {
    const keys = r.candidates.map((c) => c.form + c.names.join('|'));
    expect(new Set(keys).size).toBe(keys.length);
    for (const c of r.candidates) {
      expect(c.values.reduce((a, b) => a + b, 0)).toBe(r.analysis.mashriqi);
      expect(new Set(c.names).size).toBe(c.names.length);
      expect(c.values).toEqual(c.names.map((n) => abjadValue(formText(n, c.form), DEFAULT_ABJAD)));
    }
  });
  it('عدّ الرباعيات يطابق العدّ المباشر', () => {
    const small = deepSearch(T('علي'), []);
    const vs = MATCH_POOL.map((n) => abjadValue(n, DEFAULT_ABJAD));
    let q = 0; const g = small.analysis.mashriqi;
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) for (let l = j + 1; l < vs.length; l++) for (let m = l + 1; m < vs.length; m++) if (vs[i] + vs[j] + vs[l] + vs[m] === g) q++;
    expect(small.counts.bare.quads).toBe(q);
  });
  it('مصفوفة الشروط: الكسر والوفق تابعان (لا دليل مستقل)، والصورة غير قابلة للتحقق', () => {
    const c = r.candidates[0];
    const st = Object.fromEntries(c.criteria.map((x) => [x.id, x.status]));
    expect(st.num).toBe('met');
    expect(['derived', 'unmet']).toContain(st.taksir);
    expect(st.taksir === 'derived').toBe(c.lettersMatch);
    expect(st.wafq).toBe('derived');
    expect(st.sura).toBe('unverifiable');
    expect(st.tabai).toBe('not-required');
  });
});

describe('القاعدة المعرفية', () => {
  it('كل قاعدة لها صفحة ونص إلا غير المتاحة', () => {
    for (const r of WIRD_RULES) if (r.state !== 'unavailable') { expect(r.text.length).toBeGreaterThan(20); expect(r.page).toMatch(/\d/); }
  });
  it('الصفحات المراجعة فقط', () => {
    const pages = new Set(WIRD_RULES.filter((r) => !r.page.includes('بغية المشتاق')).flatMap((r) => r.page.match(/\d+/g) ?? []));
    for (const p of pages) expect(['165', '228', '380', '439', '440', '51', '52', '547', '253', '72']).toContain(p);
  });
});
