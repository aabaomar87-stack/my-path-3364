// «محرك الاستخدام»: من الأعداد إلى بطاقة استخدام وبرنامج يومي.
// أربعة أنواع لا تُخلط (Reliability): حساب رياضي / تفسير تراثي موثق / ممارسة رمزية مقترحة / ممارسة نفسية-سلوكية مدعومة بالأدلة.
// قاعدة ثابتة: لا تُخترع قاعدة جفرية. ما لم يوجد نص يُقال «لم يُعثر على نص»، والبرنامج المشتق من الأرقام يُوسم «رمزي مقترح».
import { abjadValue, bast, DEFAULT_ABJAD, digitReduce, smallJummal, type AbjadSchool } from './abjad';
import { attractionPlan } from './attraction';
import { properDivisorSum } from './ghayaTalismans';
import { greatestPart, watar } from './zairja';
import type { CategoryId } from './requests';
import type { Excerpt } from './types';

export type Reliability = 'math' | 'heritage' | 'symbolic' | 'evidence';
export const REL_LABEL: Record<Reliability, string> = {
  math: 'حساب رياضي قابل للتحقق',
  heritage: 'تفسير تراثي موثق',
  symbolic: 'ممارسة رمزية مقترحة',
  evidence: 'ممارسة نفسية/سلوكية مدعومة بالأدلة'
};
export const REL_CLASS: Record<Reliability, string> = {
  math: 'border-sky-400/60 text-sky-300',
  heritage: 'border-gold/60 text-gold',
  symbolic: 'border-violet-400/60 text-violet-300',
  evidence: 'border-emerald/60 text-emerald'
};

export interface UsageInput {
  selfName?: string; selfMother?: string;
  otherName?: string; otherMother?: string;
  purposeWord?: string;
  school?: AbjadSchool;
}

export interface NumberRow { id: string; label: string; value: number; how: string; use: string }

/** الأعداد المستخرجة، ولكل عدد مصدره وطريقة حسابه وما يُستعمل فيه داخل التطبيق */
export function extractNumbers(inp: UsageInput): NumberRow[] {
  const opts = { ...DEFAULT_ABJAD, school: inp.school ?? 'mashriqi' };
  const sch = opts.school === 'maghribi' ? 'المغربي' : 'المشرقي';
  const rows: NumberRow[] = [];
  const v = (t?: string) => (t?.trim() ? abjadValue(t, opts) : null);
  const self = v(inp.selfName), selfM = v(inp.selfMother), other = v(inp.otherName), otherM = v(inp.otherMother), pw = v(inp.purposeWord);
  if (self != null) rows.push({ id: 'self', label: `اسمك «${inp.selfName}»`, value: self, how: `مجموع قيم الحروف بالجمل الكبير ${sch}`, use: 'أساس المجموع والفرق' });
  const A = self != null ? self + (selfM ?? 0) : null;
  if (self != null && selfM != null) rows.push({ id: 'selfM', label: 'اسمك + اسم أمك', value: A!, how: `${self} + ${selfM}`, use: 'طرفك في المجموع والفرق' });
  if (other != null) rows.push({ id: 'other', label: `اسم «${inp.otherName}»`, value: other, how: `الجمل الكبير ${sch}`, use: 'الطرف الآخر' });
  const B = other != null ? other + (otherM ?? 0) : null;
  if (other != null && otherM != null) rows.push({ id: 'otherM', label: `«${inp.otherName}» + اسم أمه`, value: B!, how: `${other} + ${otherM}`, use: 'الطرف الآخر' });
  if (A != null && B != null) {
    rows.push({ id: 'sum', label: 'المجموع', value: A + B, how: `${A} + ${B}`, use: 'مدة مقاطع البرنامج الرمزي (بأرقامه)' });
    rows.push({ id: 'diff', label: 'الفرق', value: Math.abs(A - B), how: `|${A} − ${B}|`, use: 'مدة مقاطع البرنامج الرمزي (بأرقامه)' });
  }
  if (pw != null) rows.push({ id: 'purpose', label: `كلمة الغرض «${inp.purposeWord}»`, value: pw, how: `الجمل الكبير ${sch}`, use: 'يُعرض حساباً فقط' });
  const base = rows.find((r) => r.id === 'sum') ?? rows.find((r) => r.id === 'selfM') ?? rows.find((r) => r.id === 'self');
  const second = rows.find((r) => r.id === 'diff') ?? rows.find((r) => r.id === 'purpose');
  for (const [r, id, lab] of [[base, 'red1', 'الاختزال الأول'], [second, 'red2', 'الاختزال الثاني']] as const) {
    if (!r) continue;
    const ch = digitReduce(r.value);
    rows.push({ id, label: `${lab} (${r.label})`, value: ch[ch.length - 1], how: ch.join(' ← ') + ' (جمع الأرقام؛ أسلوب حديث لا من صلب كتب الجفر)', use: id === 'red1' ? 'عدد الأهداف المكتوبة في البرنامج' : 'عدد الخطوات العملية في البرنامج' });
  }
  if (base) {
    rows.push({ id: 'mod9', label: `باقي ${base.label} على 9`, value: smallJummal(base.value, 'mod9'), how: `${base.value} mod 9 (الصفر = 9)`, use: 'يُعرض حساباً؛ «طرح التسعات» عند بعضهم ولا نص في مكتبتك يحدد دلالته' });
    rows.push({ id: 'mod7', label: `باقي ${base.label} على 7`, value: smallJummal(base.value, 'mod7'), how: `${base.value} mod 7 (الصفر = 7)`, use: 'يستعمله بعضهم لاستخراج الكوكب؛ بلا نص في مكتبتك يبقى حساباً' });
    rows.push({ id: 'mod12', label: `باقي ${base.label} على 12`, value: smallJummal(base.value, 'mod12'), how: `${base.value} mod 12 (الصفر = 12)`, use: 'يستعمله بعضهم لاستخراج البرج؛ بلا نص في مكتبتك يبقى حساباً' });
  }
  if (inp.selfName?.trim()) {
    const b = bast(inp.selfName, opts);
    rows.push({ id: 'bast', label: `البسط الحرفي لاسمك`, value: b.total, how: b.steps.map((s) => `${s.char}=${s.spelled}(${s.value})`).join(' + '), use: 'يُعرض حساباً فقط' });
  }
  return rows;
}

export interface HeritageUse { title: string; source: string; text: string; method: string; result: string; conditions: string; limits: string; matched: boolean }

/** طرق الاستعمال الواردة في نصوص منقولة داخل التطبيق ومكتبة المستخدم — لا يُخترع غيرها */
export function heritageUses(rows: NumberRow[], excerpts: Excerpt[] = []): HeritageUse[] {
  const out: HeritageUse[] = [];
  const A = rows.find((r) => r.id === 'selfM') ?? rows.find((r) => r.id === 'self');
  const B = rows.find((r) => r.id === 'otherM') ?? rows.find((r) => r.id === 'other');
  // ١) الأعداد المتحابة — غاية الحكيم، الطلسم 21 (ص33)
  if (A && B) {
    const am = properDivisorSum(A.value) === B.value && properDivisorSum(B.value) === A.value && A.value !== B.value;
    out.push({
      title: 'الأعداد المتحابة (غاية الحكيم)', source: 'غاية الحكيم، طبعة ريتر 1933، المقالة 1 الفصل 5، الطلسم (21)، ص32–33 (الصورة 26)',
      text: '«وترسم في الصورة الأولى مائتين وعشرين عدداً… وفي الثانية مائتين وأربعة وثمانين»',
      method: `مجموع القواسم الحقيقية: ${A.value} ← ${properDivisorSum(A.value)}، ${B.value} ← ${properDivisorSum(B.value)}`,
      result: am ? 'العددان متحابّان حسابياً.' : 'العددان ليسا متحابّين حسابياً.',
      conditions: 'النص يجعلها في طلسمين بشروط فلكية ودفن؛ لا يعرض التطبيق ذلك عملاً.',
      limits: 'تحابّ العددين حقيقة حسابية؛ نقله إلى محبة شخصين ادعاء تراثي لا دليل عليه، ولا يدل على رغبة أحد.', matched: am
    });
  }
  // ٢) الوتر — ابن خلدون، المقدمة (ص692)
  const base = rows.find((r) => r.id === 'sum') ?? A;
  if (base) {
    const w = watar(base.value);
    out.push({
      title: 'الوتر (طريقة القطب في الزايرجة)', source: 'ابن خلدون، المقدمة، شحادة، ج1 ص692 (ونقده ص147–149)',
      text: '«وأما استخراج الأوتار فهو أن تقسم مربع كل حرف على أعظم جزء يوجد له»',
      method: `${base.value}² = ${base.value * base.value} ÷ ${greatestPart(base.value) ?? '—'}`,
      result: w == null ? 'لا جزء للواحد.' : `الوتر = ${w}`,
      conditions: 'النص يطبقه على قيمة كل حرف لا على مجموع اسم؛ تطبيقه على المجموع هنا للتوضيح الحسابي فقط.',
      limits: 'ابن خلدون نفسه قرر أن هذه الأعمال استخراج من ألفاظ السؤال وأن الغيب لا يُدرك بها.', matched: false
    });
  }
  // ٣) مكتبة المستخدم: نص يذكر أحد الأعداد أو مصطلحات الاستعمال
  const nums = rows.map((r) => r.value).filter((n) => n > 9);
  const AR = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  const TERMS = /وفق|اوفاق|أوفاق|تكسير|بسط|البواقي|باقي|اطرح|اسقط|أسقط/;
  for (const e of excerpts) {
    const hit = nums.find((n) => e.text.includes(String(n)) || e.text.includes(AR(n)));
    if (!hit && !TERMS.test(e.text)) continue;
    out.push({
      title: `من مكتبتك: ${e.book}`, source: `${e.book}${e.author ? ` — ${e.author}` : ''}${e.edition ? `، ${e.edition}` : ''}${e.part ? `، ج${e.part}` : ''}${e.page ? `، ص${e.page}` : ' (لم تُذكر الصفحة)'}`,
      text: e.text.length > 400 ? e.text.slice(0, 400) + '…' : e.text,
      method: hit ? `النص يذكر العدد ${hit} الموجود في أعدادك` : 'النص يذكر مصطلح استعمال (وفق/تكسير/بسط/بواقي)',
      result: 'اقرأ النص: التطبيق لا يستنتج منه حكماً لم يذكره.',
      conditions: e.limits ?? 'كما في النص',
      limits: e.confidence === 'verified' ? 'نص موثق الصفحة عندك.' : 'نص لم تُراجَع صفحته.', matched: !!hit
    });
  }
  return out;
}

export interface Segment { title: string; minutes: number; text: string; kind: Reliability }
export interface DailyProgram {
  cat?: CategoryId; intention: string; affirmation: string;
  blocks: { from: string; value: number; segments: Segment[] }[];
  goalsCount: number; stepsCount: number; goals: string[]; steps: string[]; extraGoals: number; extraSteps: number;
  totalMinutes: number; frequency: string; follow: string; note: string;
}

const SEG_ORDER = ['breath', 'visual', 'steps'] as const;

/** أرقام العدد بالترتيب، والصفر يُتخطى؛ كل رقم دقائق مقطع (حد أعلى 9) */
export const digitsOf = (n: number) => String(n).split('').map(Number).filter((d) => d > 0);

export function dailyProgram(rows: NumberRow[], cat: CategoryId | undefined, personName?: string): DailyProgram {
  const a = attractionPlan(cat, personName);
  const seg = (kind: typeof SEG_ORDER[number] | 'intent' | 'focus', minutes: number): Segment => {
    switch (kind) {
      case 'breath': return { title: 'استرخاء وتنفس 4–6', minutes, text: 'شهيق 4 ثوانٍ وزفير 6.', kind: 'evidence' };
      case 'visual': return { title: 'تصور ذهني عملي للغرض', minutes, text: a.visualization.join(' '), kind: 'evidence' };
      case 'steps': return { title: 'التركيز على الخطوات العملية', minutes, text: a.steps.join(' '), kind: 'evidence' };
      case 'intent': return { title: 'تحديد النية', minutes, text: a.intention, kind: 'evidence' };
      default: return { title: 'تأمل وتركيز هادئ', minutes, text: `ركّز على: ${a.ifThen}`, kind: 'evidence' };
    }
  };
  const blocks: DailyProgram['blocks'] = [];
  const sum = rows.find((r) => r.id === 'sum') ?? rows.find((r) => r.id === 'selfM') ?? rows.find((r) => r.id === 'self');
  const diff = rows.find((r) => r.id === 'diff') ?? rows.find((r) => r.id === 'purpose');
  if (sum && digitsOf(sum.value).length) blocks.push({ from: sum.label, value: sum.value, segments: digitsOf(sum.value).slice(0, 3).map((d, i) => seg(SEG_ORDER[i], d)) });
  if (diff && digitsOf(diff.value).length) blocks.push({ from: diff.label, value: diff.value, segments: digitsOf(diff.value).slice(0, 2).map((d, i) => seg(i === 0 ? 'intent' : 'focus', d)) });
  if (!blocks.length) blocks.push({ from: 'بلا أسماء محفوظة: برنامج افتراضي', value: 0, segments: [seg('breath', 2), seg('visual', 5), seg('steps', 5)] });
  const goalsCount = Math.max(1, rows.find((r) => r.id === 'red1')?.value ?? 3);
  const stepsCount = Math.max(1, rows.find((r) => r.id === 'red2')?.value ?? 2);
  const goalsPool = [a.intention, ...a.steps];
  const goals = goalsPool.slice(0, goalsCount);
  const steps = a.steps.slice(0, stepsCount);
  const extraGoals = goalsCount - goals.length, extraSteps = stepsCount - steps.length;
  const totalMinutes = blocks.reduce((t, b) => t + b.segments.reduce((x, s) => x + s.minutes, 0), 0);
  return {
    cat, intention: a.intention, affirmation: a.affirmations[0], blocks, goalsCount, stepsCount, goals, steps, extraGoals, extraSteps, totalMinutes,
    frequency: 'جلسة واحدة يومياً لمدة 7 أيام، ثم مراجعة أسبوعية (اقتراح سلوكي لتكوين العادة والمتابعة، لا عدد مأثور).',
    follow: 'سجّل كل جلسة وكل خطوة منفذة ومزاجك قبل وبعد في «النية والجذب»، وراجع الأسبوع: ما الذي تغيّر في سلوكك؟',
    note: 'مدد المقاطع مأخوذة من أرقام الأعداد (كل رقم دقائق مقطع، والصفر يُتخطى)، وعدد الأهداف والخطوات من الاختزالين. هذا تطبيق رمزي مقترح اختاره التطبيق، وليس قاعدة جفرية مأثورة؛ لا يوجد في مكتبتك نص يجعل هذه الأعداد مدداً أو أعداداً لممارسة. أما محتوى المقاطع (التنفس، التصور العملي، الخطوات) فأساليب مدروسة.'
  };
}

/** نص البرنامج للحفظ أو المشاركة */
export function programText(p: DailyProgram) {
  return [
    `النية: ${p.intention}`,
    ...p.blocks.map((b) => `برنامج ${b.value || ''} (${b.from}): ` + b.segments.map((s) => `${s.title} ${s.minutes} د`).join('، ')),
    `اكتب ${p.goalsCount} أهداف ونفّذ ${p.stepsCount} خطوات.`,
    `المدة: ${p.totalMinutes} دقيقة · ${p.frequency}`
  ].join('\n');
}
