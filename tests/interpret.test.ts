import { describe, expect, it } from 'vitest';
import { detectAim, interpret, AIMS, type InterpretCtx } from '../src/lib/interpret';
import { understand } from '../src/lib/understand';
import { tripleAnalysis } from '../src/lib/triple';
import { upcomingWindows } from '../src/lib/requests';
import { defaultSettings } from '../src/lib/constants';
import { PLACES } from '../src/lib/solar';
import { figureOf } from '../src/lib/geomancy';
import type { Person } from '../src/lib/types';

// بيانات افتراضية فقط
const person = (id: string, name: string, mother = ''): Person => ({ id, name, mother, father: '', relation: '', birthDate: '', birthTime: '', notes: '', createdAt: 0 });
const people = [person('p1', 'علي', 'فاطمة'), person('p2', 'خديجة', 'زينب')];
const place = PLACES.find((p) => p.id === 'muscat') ?? PLACES[0];
const NOW = Date.parse('2026-12-20T08:00:00Z');
const mothers = ['2121', '1222', '2211', '1211'].map(figureOf);
const settings = () => { const s = defaultSettings(); s.myTimes.profileName = 'محمد'; s.myTimes.profileMother = 'فاطمة'; return s; };

function run(text: string, opts: { now?: number; aim?: InterpretCtx['aim']; sourced?: boolean; withCast?: boolean } = {}) {
  const now = opts.now ?? NOW;
  const s = settings();
  const u = understand(text, { people, now, place, settings: s });
  const sv = u.person?.saved;
  const cat = u.categories[0];
  const t = tripleAnalysis(cat, { place, settings: s, now, personalTotal: 227, personalPlanets: [], mothers: opts.withCast === false ? null : mothers, self: { name: 'محمد', mother: 'فاطمة' }, other: sv ? { name: sv.name, mother: sv.mother } : undefined, purposeWord: u.purposeWord });
  const ws = upcomingWindows([cat], place, s, now, [], 36, false).filter((w) => w.categories.includes(cat) && w.end > now);
  const chosen = ws[0] ?? null;
  const ip = interpret(t, { text, categories: u.categories, qtype: u.qtype, personName: u.person?.name ?? null, personSaved: !!sv, periodLabel: u.period.label, chosen, chosenOutside: false, tick: now, sourced: !!opts.sourced, aim: opts.aim ?? u.aim });
  return { u, t, ip };
}

const ALLOWED = ['الوقت الحالي مرتبط رمزيًا بالغرض', 'يوجد توافق رمزي جزئي', 'توجد دلالات تراثية متعارضة', 'التوقيت الحالي لا يطابق الشروط التراثية المحددة', 'يوجد توقيت رمزي بديل', 'لا توجد قاعدة موثقة', 'لا يمكن تحديد وقوع الحدث من الحسابات'];

describe('الغرض الدقيق', () => {
  it('يميّز المساعدة عن الموافقة عن المال من شخص، والمال بلا شخص رزق عام', () => {
    expect(run('أريد مساعدة من علي').u.aim).toBe('help');
    expect(run('أريد موافقة علي على طلبي').u.aim).toBe('approval');
    expect(run('أريد مبلغاً مالياً من علي').u.aim).toBe('money');
    expect(run('أريد مال الآن').u.aim).toBe('general');
    expect(run('أريد المصالحة مع علي').u.aim).toBe('reconcile');
    expect(run('أريد استرداد حقي من علي').u.aim).toBe('rights');
    expect(run('أريد مقابلة مسؤول غداً').u.aim).toBe('official');
    expect(detectAim('أريد الجماع مع خديجة اليوم', ['intimacy'], true)).toBe('intimacy');
    expect(detectAim('جمال الخط', ['poetry'], false)).toBe('general'); // «جمال» ليست «مال»
  });
  it('الأوامر بالعامية العمانية', () => {
    expect(run('ابغى بيزات من علي').u.aim).toBe('money');
  });
});

describe('هيكل النتيجة الإلزامي', () => {
  const { ip } = run('أريد مبلغاً مالياً من علي');
  it('كل الحقول موجودة ومفهومة', () => {
    expect(ip.purpose).toContain('طلب مبلغ مالي من علي');
    expect(ALLOWED.some((a) => ip.headline.startsWith(a))).toBe(true);
    expect(ip.meaning.length).toBeGreaterThan(40);
    expect(['yes', 'partial', 'no']).toContain(ip.now.fit);
    expect(ip.timing).not.toBeNull();
    expect(ip.timing!.end).toBeGreaterThan(ip.timing!.start);
    expect(ip.whyTiming).toContain('لأن');
    expect(ip.doNow.length).toBeGreaterThan(0);
    expect(ip.doAt.length).toBeGreaterThan(0);
    expect(ip.ref).toBeTruthy();
    expect(ip.engines.jafr && ip.engines.astro && ip.engines.raml).toBeTruthy();
    expect(ip.limits.length).toBeGreaterThan(2);
  });
  it('لا نسب مئوية ولا وعود في أي نص', () => {
    const all = JSON.stringify(ip);
    expect(all).not.toMatch(/\d\s?%|٪\s*نجاح|مضمون|سيتحقق/);
  });
  it('الجفر: كل عدد مشروح (ماذا يمثل، لماذا، علاقته، القاعدة، المعنى) وبلا قاعدة موثقة يُصرَّح بذلك', () => {
    expect(ip.jafr.length).toBeGreaterThanOrEqual(3);
    for (const j of ip.jafr) for (const k of ['why', 'relation', 'rule', 'meaning'] as const) expect(j[k].length).toBeGreaterThan(5);
    expect(ip.jafr[0].meaning).toContain('لا توجد قاعدة موثقة');
    expect(ip.jafr.find((j) => j.what.startsWith('عدد علي'))!.meaning).toContain('لا يدل هذا العدد على رغبة علي');
  });
  it('الفلك: سبب الكوكب، والشروط المتوفرة وغير المتوفرة، والبديل', () => {
    expect(ip.astro.whyPlanet).toContain('منسوب');
    expect(ip.astro.met.length + ip.astro.unmet.length).toBe(6);
    expect(ip.astro.alternative).toBeTruthy();
  });
  it('الرمل: معنى الشكل، ومعناه في البيت، وعلاقته بالسؤال، والشاهدان والحاكم', () => {
    expect(ip.raml).not.toBeNull();
    const h = ip.raml!.houses[0];
    expect(h.inHouse).toContain('في بيت');
    expect(h.relation).toContain('البيت الأساسي');
    expect(ip.raml!.witnesses).toContain('الشاهد الأيمن');
    expect(ip.raml!.witnesses).toContain('لا رغبة علي');
    expect(ip.raml!.judge).toContain('الحاكم');
  });
});

describe('تغيير الغرض يغيّر التفسير لا العنوان فقط', () => {
  it('المال والمساعدة والموافقة من الشخص نفسه: إجراءات ومعنى مختلفة', () => {
    const a = run('أريد مبلغاً مالياً من علي').ip;
    const b = run('أريد مساعدة من علي').ip;
    const c = run('أريد موافقة علي على طلبي').ip;
    expect(a.doNow).not.toEqual(b.doNow);
    expect(b.doNow).not.toEqual(c.doNow);
    expect(a.whyAction).not.toBe(c.whyAction);
    expect(b.meaning).not.toBe(c.meaning);
  });
  it('قراءة الشكل الرملي نفسه تختلف بين غرض تحصيل وغرض وصل', () => {
    const money = run('أريد مبلغاً مالياً من علي').ip;
    const rec = run('أريد المصالحة مع علي').ip;
    expect(money.kind).toBe('obtain');
    expect(rec.kind).toBe('connect');
    expect(money.raml!.judge).not.toBe(rec.raml!.judge);
  });
  it('كل غرض من الأغراض المحددة له إجراء خاص', () => {
    const nows = Object.values(AIMS).map((a) => a.now.join());
    expect(new Set(nows).size).toBe(nows.length);
  });
});

describe('تغيير الشخص والوقت', () => {
  it('تغيير الشخص يعيد حسابات بياناته', () => {
    const a = run('أريد مساعدة من علي').ip;
    const b = run('أريد مساعدة من خديجة').ip;
    const va = a.jafr.find((j) => j.what === 'عدد علي')!.value;
    const vb = b.jafr.find((j) => j.what === 'عدد خديجة')!.value;
    expect(va).not.toBe(vb);
  });
  it('تغيير الوقت يحدّث الاختيار الفلكي دون تغيير ضربة الرمل المحفوظة', () => {
    const a = run('أريد مبلغاً مالياً من علي', { now: NOW });
    const b = run('أريد مبلغاً مالياً من علي', { now: NOW + 5 * 3600000 });
    expect(a.ip.raml).toEqual(b.ip.raml);
    expect(a.ip.timing!.start === b.ip.timing!.start && a.ip.now.text === b.ip.now.text).toBe(false);
  });
});

describe('حدود وأمان', () => {
  it('الجماع: الرضا وعدم استنتاج رغبة الطرف الآخر', () => {
    const { ip } = run('أريد الجماع مع خديجة اليوم');
    expect(ip.aim).toBe('intimacy');
    expect(ip.doNow.join()).toContain('احترم رغبته وموافقته');
    expect(ip.meaning).toContain('لا تحدد الحسابات قرار خديجة ولا رغبته');
    expect(ip.limits.join()).toContain('ولا يُقدَّم ما يؤثر في إرادته');
  });
  it('سؤال عن وقوع حدث: لا يمكن تحديد وقوعه', () => {
    const { ip } = run('هل سأحصل على مال هذا الأسبوع؟');
    expect(ip.statuses).toContain('لا يمكن تحديد وقوع الحدث من الحسابات.');
  });
  it('بلا ضربة رمل: يُقال ذلك ولا يُخترع', () => {
    const { ip } = run('أريد مساعدة من علي', { withCast: false });
    expect(ip.raml).toBeNull();
    expect(ip.engines.raml).toContain('لم يُضرب');
  });
  it('مع نص في المكتبة: «وفق المصدر» بدل نفي القاعدة', () => {
    const { ip } = run('أريد مساعدة من علي', { sourced: true });
    expect(ip.statuses.join()).not.toContain('لا توجد قاعدة موثقة');
  });
  it('الدعاء: لا عدد إلا الوارد', () => {
    const { ip } = run('أريد مال الآن');
    for (const d of ip.dua) expect(d.count === 'لم يرد عدد محدد في المصدر' || d.count.startsWith('العدد الوارد')).toBe(true);
  });
});

describe('الجماع أو الاتصال من شخص: التعليمات والأذكار والحسبة', () => {
  it('«الجماع ولا اتصال من …»: غرضان، لكل منهما إجراءاته', () => {
    const { u, ip } = run('اريد الجماع ولا اتصال من خديجة');
    expect(u.aim).toBe('intimacy');
    expect(ip.also.map((a) => a.aim)).toContain('meet');
    expect(ip.also[0].now.join()).toContain('رسالة قصيرة');
  });
  it('«اتصال من …» يُفهم تواصلاً، و«تتصل فيني» تأثير في الغير مع توجيه لمبادرتك', () => {
    expect(run('أريد اتصال من خديجة').u.aim).toBe('meet');
    const { u, ip } = run('ابغى خديجة تتصل فيني');
    expect(u.qtype).toBe('influence');
    expect(ip.statuses.join()).toContain('لا يمكن جعل خديجة يتصل');
    expect(ip.doNow.join()).toContain('رسالة');
  });
  it('الأذكار: ذكر الجماع الوارد وذكر التيسير، بمخرّجها وبلا عدد مخترع', () => {
    const { ip } = run('اريد الجماع ولا اتصال من خديجة');
    const all = ip.dua.map((d) => d.text).join(' ');
    expect(all).toContain('جَنِّبْنَا الشَّيْطَانَ');
    expect(all).toContain('لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا');
    for (const d of ip.dua) expect(d.source.length).toBeGreaterThan(2);
    expect(ip.dua.every((d) => d.count === 'لم يرد عدد محدد في المصدر')).toBe(true);
    expect(new Set(ip.dua.map((d) => d.text)).size).toBe(ip.dua.length);
  });
  it('الحسبة خطوة خطوة: اسمك، اسمها، المشترك، كلمة الغرض، الكواكب، الشروط، الرمل', () => {
    const { ip } = run('اريد الجماع مع خديجة اليوم');
    const labels = ip.calc.map((c) => c.label).join('|');
    expect(labels).toContain('اسمك + اسم أمك');
    expect(labels).toContain('اسم خديجة');
    expect(labels).toContain('المجموع المشترك');
    expect(labels).toContain('كلمة الغرض');
    expect(labels).toContain('كواكب الغرض');
    expect(labels).toContain('شروط القمر');
    expect(labels).toContain('الرمل');
    expect(ip.calc[0].value).toContain('227');
  });
  it('الشخص غير المحفوظ: لا تُخترع أعداده', () => {
    const { ip } = run('أريد اتصال من زينب');
    expect(ip.calc.find((c) => c.label.startsWith('اسم زينب'))!.value).toContain('غير محسوب');
  });
});
