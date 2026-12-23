import { describe, expect, it } from 'vitest';
import { AMAL, AMAL_STUDY, amalById, amalForTopics } from '../src/lib/amal';
import { findTime, inSharaf, isWaxing } from '../src/lib/amalTime';
import { BOOK_GRIDS, checkGrid, gridSvg, nameShapes, ringSvg } from '../src/lib/naqsh';
import { abjadValue } from '../src/lib/abjad';
import { textUse } from '../src/lib/hourKB';
import { PLACES } from '../src/lib/solar';

const place = PLACES[0];
const NOW = Date.UTC(2026, 11, 23, 12);

describe('أعمالي: البطاقات', () => {
  it('الأعداد المنصوصة وحدها', () => {
    const stated: Record<string, number> = { 'mughni-write': 4, 'hafiz-ring': 3, 'kashf-venus-write': 49 };
    for (const a of AMAL) expect(a.count?.n ?? null, a.id).toBe(stated[a.id] ?? null);
  });
  it('«عدده» = قيمة الاسم كما في الكتاب، ويُكشف الفرق', () => {
    expect(abjadValue('حسيب')).toBe(amalById('hasib-agate')!.bookValue);
    expect(abjadValue('مهيمن')).toBe(amalById('muhaymin-square')!.bookValue);
    expect(abjadValue('ذوالجلالوالإكرام')).toBe(amalById('dhuljalal-box')!.bookValue);
    expect(abjadValue('غفار')).not.toBe(amalById('ghaffar-lead')!.bookValue); // 1281 مقابل 1361 في المطبوع
  });
  it('لا عمل يؤذي أو يُخضع أو يدعو على أحد', () => {
    const bad = /اقبض قلب|هلاك|دعا على|ذلّ وخضع|طوع يدي|قلّب لي|تسليط الأمراض|يا زحل/;
    for (const a of AMAL) expect(bad.test(a.text + a.steps.join('')), a.id).toBe(false);
    for (const a of AMAL.filter((x) => x.source === 'ghaya')) expect(a.id).not.toMatch(/ghaya-(2|3|5|11|13|15|16|18|19|1|8|9|10|14|17|20|21|25|22|24)$/);
  });
  it('النصوص الثلاثة مُراجعة بسياقها: الإيذاء للدراسة وبديلها عمل', () => {
    for (const r of ['خافض', 'عدل', 'ضار']) {
      const x = AMAL_STUDY.find((s) => s.ref === r)!;
      expect(x.why.length).toBeGreaterThan(5);
      expect(x.instead?.length).toBeGreaterThan(0);
      for (const id of x.instead!) expect(amalById(id), id).not.toBeNull();
    }
    expect(AMAL_STUDY.find((s) => s.ref === 'ضار')!.meaning).toContain('لا ضار ولا نافع');
  });
  it('المحبة عامة لا تخص شخصاً', () => {
    for (const a of AMAL.filter((x) => x.topics.includes('love'))) expect(a.general, a.id).toBe(true);
  });
  it('الأغراض', () => {
    expect(amalForTopics(['protection'])[0].topics).toContain('protection');
    expect(amalForTopics(['rights']).map((a) => a.id)).toContain('adl-seal');
  });
});

describe('النقوش والأوفاق', () => {
  it('مربع «عدل» ص185 منقول وصحيح', () => expect(checkGrid(BOOK_GRIDS.adl185).ok).toBe(true));
  it('وفق «حفيظ» 998 ومربع حروفه (مثال الكتاب ص189)', () => {
    const s = nameShapes('حفيظ', undefined, 4);
    expect(s.value).toBe(998);
    expect(s.grids.every((g) => checkGrid(g).ok)).toBe(true);
    expect(s.grids.some((g) => g.kind === 'letters')).toBe(true);
  });
  it('المخمس لـ«مهيمن» 145', () => { const s = nameShapes('مهيمن', undefined, 5); expect(checkGrid(s.grids[0]).ok).toBe(true); expect(s.grids[0].cells.length).toBe(5); });
  it('SVG بلا حقن', () => { expect(ringSvg('<x>')).not.toContain('<x>'); expect(gridSvg(BOOK_GRIDS.adl185)).toContain('ع'); });
});

describe('توقيت الأعمال', () => {
  it('الساعة الأولى من الجمعة', () => {
    const f = findTime({ hour: { wd: 5, index: 1 } }, place, NOW)!;
    expect(new Date(f.start + place.tz * 3600000).getUTCDay()).toBe(5);
  });
  it('شرف القمر يتحقق في الوقت الموجود', () => { const f = findTime({ sharaf: 'moon' }, place, NOW)!; expect(inSharaf('moon', new Date(f.start + 60000))).toBe(true); });
  it('زحل في الميزان يُوجد (بحث طويل)', () => { const f = findTime({ sharaf: 'saturn' }, place, NOW)!; expect(new Date(f.start).getUTCFullYear()).toBeGreaterThan(2030); });
  it('القمر زائد النور', () => { const f = findTime({ waxing: true }, place, NOW)!; expect(isWaxing(new Date(f.start))).toBe(true); });
  it('ليلة النصف من شعبان تبدأ بالغروب', () => { const f = findTime({ hijriNight: { m: 8, d: 15 } }, place, NOW)!; expect(f.end - f.start).toBeGreaterThan(8 * 3600000); });
});

describe('نصوص الساعات بعد المراجعة', () => {
  it('المحبة العامة تُطبق، والجلب للدراسة، والخواتم وقت نقش', () => {
    expect(textUse('توافق للقبول وللعطف وللمحبة').kind).toBe('mutual');
    expect(textUse('اكتب فيها لجلب الناس وعطف القلوب').kind).toBe('coerce');
    expect(textUse('اعمل فيها الطلسمات والخواتم وما أشبه ذلك فإنها جيدة.').kind).toBe('naqsh');
    expect(textUse('اعمل فيها للفرقة والبغضاء').kind).toBe('harm');
  });
});

import { execCard } from '../src/lib/execCard';
import { findPerson } from '../src/lib/understand';
describe('طلب الجماع مع الزوجة', () => {
  it('الاسم من الجملة، ودعاء إتيان الأهل، وبلا نصائح الضعف ما لم يُذكر', () => {
    const text = 'أريد الجماع الآن مع فاطمة';
    const name = findPerson(text, '', [])?.name;
    expect(name).toBe('فاطمة');
    const c = execCard({ text, personName: name });
    expect(c.dua).toContain('فاطمة');
    expect(c.dua).toContain('برضانا');
    expect(c.maathur[0].source).toContain('البخاري 141');
    expect(c.caution ?? '').not.toContain('الانتصاب');
    expect(c.steps.join()).not.toContain('الانتصاب');
    const h = execCard({ text: 'أعاني من ضعف الانتصاب' });
    expect(h.caution).toContain('طبيب');
  });
});
