import { describe, expect, it } from 'vitest';
import { personAim } from '../src/lib/personAim';
import { execCard } from '../src/lib/execCard';
import { findPerson } from '../src/lib/understand';
import { nextMutualHour, textUse } from '../src/lib/hourKB';
import { NAME_KB } from '../src/lib/nameKB';

const run = (text: string) => { const n = findPerson(text, '', [])?.name; return { n, a: personAim(text, n), c: execCard({ text, personName: n }) }; };

describe('الغرض الدقيق في طلبات الأشخاص', () => {
  it('مبادرة الأخرى بالتواصل ليست طلب جماع', () => {
    const { n, a, c } = run('أريد أن تبادر فاطمة بالتواصل معي عن رغبة منها');
    expect(n).toBe('فاطمة');
    expect(a!.kind).toBe('contact');
    expect(a!.other).toBe(true);
    expect(c.cats).not.toContain('intimacy');
    expect(c.dua).toContain('عن رضا منها');
    expect(c.aim!.silence).toContain('ليس موافقة');
  });
  it('اللقاء والوصال برضا متبادل', () => {
    const { a, c } = run('أريد اللقاء والوصال والجماع مع فاطمة برغبة ورضا متبادلين');
    expect(a!.kind).toBe('union');
    expect(c.cats).toEqual(['love', 'intimacy']);
    expect(c.maathur[0].source).toContain('البخاري 141');
    expect(c.aim!.silence).toContain('صريحة');
    expect(c.dua).toContain('برضانا معاً');
  });
  it('مبادرة بالاتصال، والصلح، وردّ الحق', () => {
    expect(run('أريد أن يبادر علي بالاتصال بي').a!.kind).toBe('contact');
    expect(run('أريد أن يبادر علي بالاتصال بي').n).toBe('علي');
    expect(run('أريد أن يبادر شخص بالصلح معي').a!.kind).toBe('reconcile');
    const r = run('أريد أن يبادر من ظلمني برد حقي');
    expect(r.a!.kind).toBe('rights');
    expect(r.c.cats).toEqual(['rights']);
    expect(r.c.dua).toContain('من ظلمني');
    expect(r.c.dua).not.toMatch(/اهلك|انتقم|اقصم/);
  });
  it('المحبة العامة بلا شخص', () => {
    const { a, c } = run('أريد المحبة والقبول والألفة');
    expect(a!.kind).toBe('love');
    expect(a!.person).toBeNull();
    expect(c.steps.join()).toContain('مسلم 54');
  });
  it('يعمّ الطلبات الجديدة باللهجة', () => {
    expect(run('ودي محمد يكلمني').a!.kind).toBe('contact');
    expect(run('أبغى خديجة ترجع لي').a!.kind).toBe('return');
    expect(run('أبغى خديجة ترجع لي').c.dua).toContain('فأخلفني خيراً منه');
  });
  it('الكلمات كاملة لا مقاطع، والمذكر المنتهي بالهاء مذكر', () => {
    expect(personAim('أريد الفهم والحفظ في دراستي')).toBeNull();
    expect(personAim('أريد إظهار الحقيقة')).toBeNull();
    expect(personAim('أريد زيادة رزقي ومالي')).toBeNull();
    expect(personAim('أريد مالي عند علي', 'علي')!.kind).toBe('rights');
    expect(personAim('أريد أن يتصل بي عبدالرحمن', 'طه')!.petition).toContain('منه');
  });
  it('لا ضمان', () => {
    for (const t of ['أريد أن تبادر فاطمة بالتواصل معي', 'أريد أن يبادر علي بالصلح']) {
      const { c } = run(t);
      expect(c.aim!.notYours).toContain('لا يضمنه');
    }
  });
  it('حروف «جامع» بشرح المؤلف ص211، والحسابات تبعاً', () => {
    expect(NAME_KB.find((e) => e.name === 'جامع')!.letters).toContain('ألف الألفة');
    const c = execCard({ text: 'أريد المحبة والقبول والألفة', profileName: 'محمد', personName: undefined });
    expect(c.calc.some((x) => x.label === 'قيمة اسمك' && x.value === '92')).toBe(true);
    expect(c.calc.some((x) => x.value.includes('ألف الألفة'))).toBe(true);
  });
  it('ساعة المصدر لا تكون نص جلب أو عقد لسان', () => {
    expect(textUse('تصلح لقضاء الحوائج وعقد اللسان وجذب القلوب').kind).toBe('coerce');
    const hrs = Array.from({ length: 168 }, (_, i) => ({ dayRuler: (['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as const)[Math.floor(i / 24)], index: (i % 24) + 1, start: i * 3600000 }));
    const h = nextMutualHour(['love'], hrs, -1)!;
    expect(textUse(h.text.text).kind).not.toBe('coerce');
  });
});
