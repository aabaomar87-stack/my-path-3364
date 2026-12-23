// «اسمي ووردي الشخصي»: محرك التوافق بين اسم الشخص والأسماء الحسنى، على ما ورد في «شمس المعارف الكبرى» فقط.
// القاعدة المعرفية `WIRD_RULES` قابلة للتحديث: لكل قاعدة نصها وصفحتها والبيانات المطلوبة وخطواتها وحالها
// (منفّذة / جزئية / غير مكتملة لا تُستكمل بالتخمين / غير متاحة). الأسماء الشخصية تُقرأ من الملف الشخصي فقط.
// الحساب صحيح رياضياً، والتطابق ليس إثباتاً لتأثير ولا «اسماً أعظم» ثابتاً لأحد.
import { abjadValue, DEFAULT_ABJAD, LETTER_NAMES, letterSteps, smallJummal, type AbjadOptions, type LetterElement } from './abjad';
import { MATCH_POOL, purposeNames } from './nameMatch';
import { NAME_PURPOSE } from './hourKB';
import type { CategoryId } from './requests';

export const WIRD_EDITION = 'شمس المعارف الكبرى، مؤسسة النور للمطبوعات، بيروت، ط2، 1427هـ/2006م (المنسوب إلى البوني)';

// ———— القاعدة المعرفية ————
export type RuleState = 'implemented' | 'partial' | 'incomplete' | 'unavailable';
export const RULE_STATE_LABEL: Record<RuleState, string> = {
  implemented: 'منفّذة ومختبرة', partial: 'منفّذ ما وضح منها', incomplete: 'غير مكتملة في النص — لا تُستكمل بالتخمين', unavailable: 'لم يُعثر على نصها'
};
export interface WirdRule {
  id: string; title: string; page: string; text: string;
  needs: string; steps: string; example?: string; conditions?: string; verify: string; count?: string; timing?: string; state: RuleState;
}
export const WIRD_RULES: WirdRule[] = [
  {
    id: 'azam165', title: 'شروط «الاسم الأعظم في حق الشخص»', page: '165',
    text: 'ومهما وافق اسم من أسماء الله تعالى اسم ذات في العدد الحرفي والعددي وكسره واتفق وفقه كان اسماً أعظم في حقه يفعل به ما يفعل بالاسم الأعظم',
    needs: 'اسم الشخص فقط (لا الأم ولا الميلاد)', steps: 'المقارنة في أربعة: عدد الحروف، والعدد بالجُمَّل، والتكسير، والوفق',
    verify: 'العدد والحرف يُحسبان. «كسره» = التكسير (ص547) و«وفقه» = تنزيل العدد في وفق (ص189)؛ وكلاهما يتبع العدد وعدد الحروف رياضياً، فيُحسبان «متحققين تبعاً» لا دليلين مستقلين', state: 'partial'
  },
  {
    id: 'azam228', title: 'الصيغة الثانية للشروط', page: '228',
    text: 'ومهما كان العدد فرداً ففعله يقتضي الإفراد وإذا كان زوجاً ففعله يقتضي الائتلاف… ومهما وافق اسم ذات العددي والحرفي وكسره وصوره كان اسماً أعظم في حقه يفعل به ما يفعل بالاسم الأعظم',
    needs: 'اسم الشخص', steps: 'العدد، والحرف، والكسر، والصورة؛ وفردية العدد وزوجيته', verify: '«صوره» لم تُعرَّف في الموضع؛ الفردية والزوجية تُحسب', state: 'partial'
  },
  {
    id: 'time165', title: 'الاسم اللائق بالحاجة والوقت', page: '165',
    text: 'فيكون الاسم اللائق به في قصده إذا عرفه وسأل به في وقت يناسب الاسم، فيجتمع من معرفة الوقت ومعرفة السبب ومعرفة الاسم اللائق بالوقت والحاجة المطلوبة المطابقة للاسم في الوقت',
    needs: 'الحاجة والوقت', steps: 'اسم بمعنى الحاجة، في وقت «يناسب الاسم»', verify: 'لم يحدد النص أي وقت يناسب أي اسم؛ ربط الاسم بساعة كوكب اجتهاد رمزي من التطبيق', timing: 'لم يُحدَّد', state: 'partial'
  },
  {
    id: 'equal380', title: 'العدد الموافق لاسم من الأسماء الحسنى', page: '380',
    text: 'فمن ذلك إذا كان العدد الأصلي المستخرج من النطق على أي اسم من أسماء الله تعالى الحسنى، فيكون ذلك الاسم تزجر به صاحب ذلك النطق، ويسمى هذا الاسم الأعظم',
    needs: 'العدد', steps: 'مساواة العدد لعدد اسم مفرد', verify: 'حساب', state: 'implemented'
  },
  {
    id: 'sum380', title: 'الموافقة بمجموع اسمين', page: '380',
    text: 'كان المطلوب محمد وعدد حروفه ٩٢، فكان الموافق لهذا الاسم باسط وودود',
    needs: 'اسم «المطلوب»', steps: 'اسمان مجموعهما عدد الاسم', example: 'محمد 92 = باسط 72 + ودود 20 (مختبر)',
    conditions: 'سياقه «تجلب ذلك الشخص» و«تسخيره»: يُستعمل الحساب للدراسة، ولا يُعمل به في شخص آخر', verify: 'حساب', state: 'implemented'
  },
  {
    id: 'need439', title: 'الاسم بحسب الحاجة', page: '439',
    text: 'أن تنظر إلى تلك الحاجة وما يناسبها من أسماء الله… فاتل اسمه: ودود وما يناسبه بطريق الرياضة، والتلاوة عدد الاسم دبر كل صلاة',
    needs: 'الحاجة', steps: 'اختيار الاسم بمعناه', verify: 'المعنى', count: '«التلاوة عدد الاسم» في طريق مشروط بالرياضة (الخلوة)', state: 'implemented'
  },
  {
    id: 'yours440', title: 'اسم يوافق اسمك والحاجة', page: '440',
    text: 'والقسم الرابع: هو أن تحسب اسمك واسم مطلوبك، وانظر اسماً يوافق اسمك والحاجة واستعمله',
    needs: 'اسمك والحاجة', steps: 'حساب الاسم، ثم اسم يوافقه ويوافق الحاجة', verify: 'لا يشرح طريقة الجمع؛ يُحمل على: يوافق العدد + اسم من أسماء الحاجة', state: 'partial'
  },
  {
    id: 'mazj51', title: 'مزج الاسم الحسن باسم الشخص', page: '51–52',
    text: 'ومن ذكره لأي أمر مائتي مرة وثلاثة وثلاثين بعد أن يمزجه بأي اسم منه أراد وهو أن يأخذ مثلاً اسم ع م ر و حروفه، ثم يأخذ أول حرف من اسمه البر ويضعه في أول السطر، ثم يأخذ أول حرف من اسم عمرو يضعه بعده إلى آخر الاسمين هكذا ا ع ل م ب ر ر و، ثم يأخذه ويكسره ويبسطه حتى يعود الاسم الأول…',
    needs: 'اسم الشخص والاسم الحسن', steps: 'السطر الأول: حرف من الاسم الحسن ثم حرف من اسم الشخص بالتناوب', example: 'البر + عمرو = ا ع ل م ب ر ر و (مختبر)',
    verify: 'ما بعد السطر الأول («ثم اجعل الآخر أولاً وأسقطه… يبق أربعة أسطر») غير واضح في المطبوع، فلم يُنفَّذ', count: '«مائتي مرة وثلاثة وثلاثين» للبر = عدد «البر» (233)', state: 'partial'
  },
  {
    id: 'taksir547', title: 'التكسير والبسط في المربع', page: '547',
    text: 'فتبسطه وتكسره وتضعه في الأعداد التي تكمل التكسير، وهو أن يظهر أوله آخره… وصفة الكسر والبسط على ما أصفه لك مثاله في حي قيوم هكذا… وصفة التكسير: يكون البسط في المربع، وأسقط المكرر، يبقى ستة أسطر',
    needs: 'الاسم', steps: 'السطر الأول حروف الاسم، وكل سطر بعده يُنقل أول حرف منه إلى آخره، حتى يعود السطر الأول؛ وتحته مربع الأعداد',
    example: 'حي قيوم: ح ي ق ي و م ← ي ق ي و م ح ← … ستة أسطر (مطابق لجدول الصفحة)',
    verify: 'كل صف وكل عمود مجموعه عدد الاسم — وهذا لازم للطريقة، لا دليل مستقل', state: 'implemented'
  },
  {
    id: 'bast547', title: 'بسط أسماء الحروف', page: '547',
    text: 'لأنا إذا قلنا ألف لام حا ياء وهو اسم الحي مبسوطاً ال ف، ل ا م، ح ا، ي ا… وكذلك القيوم إذا بسطه خرج ١٧ حرفاً ال ف، ل ا م، ق ا ف، ي ا، و ا و، م ي م',
    needs: 'الاسم', steps: 'كتابة اسم كل حرف', example: 'الحي: 10 أحرف، القيوم: 17 حرفاً (مختبر)',
    verify: 'الهجاء في النص لسبعة أحرف فقط (ال ف، ل ا م، ح ا، ي ا، ق ا ف، و ا و، م ي م)؛ وما عداها على قياسها (الممدود بلا همزة) — موسوم', state: 'partial'
  },
  {
    id: 'nur253', title: 'الحروف النورانية والظلمانية', page: '253 (و72)',
    text: 'وحروف الظلمانية أربعة عشر حرفاً وهي هذه يجمعها قولك: غض شج ثيب خذ وزد فظ… وأما الحروف النورانية فيجمعها قولك طرق سمعك النصيحة',
    needs: 'الاسم', steps: 'عدّ حروف الاسم في كل قسم', verify: 'في المطبوع «ثيب» وفيها الياء وهي نورانية؛ فالظلمانية هنا = ما ليس نورانياً (14)', state: 'implemented'
  },
  {
    id: 'wafq', title: 'إنشاء وفق لعدد الاسم (المثلث، المربع، المخمس، المسبع، المتسع)', page: 'بغية المشتاق ص57، 61، 112؛ الأصول والضوابط المحكمة ص32–33 (منبع أصول الحكمة)',
    text: 'أما المثلث فعلى طريقة بطد زهج واح فانزل بالواحد في بيت الألف… (ص57)؛ فإن كان الوفق مثلثاً فمفتاحه (1)… وطرحه (12) ووفقه (15)… فيكون 357 فانزل به في مثلث (ص61)؛ بأن تطرح عدده 12… تنزل به في المفتاح… وتمشي بزيادة (ص112)', needs: 'عدد الاسم', steps: 'يُطرح 12 ويُقسم الباقي على 3 فيوضع في بيت الألف ثم بزيادة واحد على ترتيب بطد زهج واح', verify: 'مثال المثلث 357 يطابق المطبوع؛ والمثلث لا ينزل فيه إلا ما له ثلث صحيح (ص32). والمربع لأي عدد بالربع الصحيح وجبر الباقي في أول الدور الرابع (ص33)، ومثال 476 في ص61 يطابقه قبل الجبر', state: 'partial'
  }
];

export const UNSTUDIED = [
  { title: '«لطائف الإشارات»، وبقية «منبع أصول الحكمة»', why: 'لم يُنقل من «منبع أصول الحكمة» إلا الوفق المثلث والمربع وجبرهما (بغية المشتاق ص57، 61، 112؛ الأصول والضوابط ص32–33)؛ و«لطائف الإشارات» لم تتوفر منه نسخة مقروءة.' },
  { title: '«كشف الأسرار المخفية في علم الأجرام السماوية والرقوم الحرفية»', why: 'دُرس منه المجلد الثالث: الباب 21 (أدعية الساعات ص109–133) والباب 29 (آداب الدعاء ص177–179) في `kashf.ts`؛ ولم يُنقل منه غيرهما (الأوفاق والحروف والتسخير والأرواح وإغاثة اللهفان).' },
  { title: 'مؤلفات الحروف المنسوبة إلى ابن عربي، ومخطوطات البوني', why: 'لم تُراجع؛ النسخة المتداولة من «شمس المعارف» متأخرة ومختلطة، ونسبة نصوصها إلى البوني محل نقاش عند الباحثين.' },
  { title: 'كتب الأوفاق المستقلة', why: 'رُوجعت رسالتا «منبع أصول الحكمة» في الأوفاق وحدهما. «الأوفاق» المنسوب للغزالي نصه الآلي غير مقروء وأكثره أعمال ضارة، و«عقد الفرائد» للدمنهوري بلا نص متاح، و«شرح منظومة السجاعي» نصه الآلي غير مقروء.' }
];

// ———— تحليل الاسم ————
export const NURANI = new Set([...'طرقسمعكالنصيحه']);
export const SUN_LETTERS = new Set([...'تثدذرزسشصضطظلن']);
const HAMZA_FREE: Record<string, string> = { 'ا': 'الف', 'ل': 'لام', 'ح': 'حا', 'ي': 'يا', 'ق': 'قاف', 'و': 'واو', 'م': 'ميم' };
/** هجاء ص547: السبعة المذكورة، وما عداها على قياسها (حذف الهمزة الأخيرة من الممدود) */
export const spell547 = (b: string): { spelled: string; attested: boolean } =>
  HAMZA_FREE[b] ? { spelled: HAMZA_FREE[b], attested: true } : { spelled: (LETTER_NAMES[b] ?? b).replace(/ء$/, ''), attested: false };

export interface NameAnalysis {
  text: string; letters: { char: string; base: string; value: number; valueMaghribi: number; element: LetterElement; elementMaghribi: LetterElement; nurani: boolean; sun: boolean }[];
  mashriqi: number; maghribi: number; small: { mod12: number; mod9: number; mod7: number };
  written: number; spoken: number; repeated: string[]; parity: 'فرد' | 'زوج';
  elements: Record<LetterElement, number>; elementsMaghribi: Record<LetterElement, number>;
  nurani: number; zulmani: number;
  bastCommon: { spelled: string[]; total: number; letters: number };
  bast547: { spelled: string[]; total: number; letters: number; analog: string[] };
}
const emptyEl = (): Record<LetterElement, number> => ({ fire: 0, air: 0, water: 0, earth: 0 });

export function analyzeName(text: string, opts: AbjadOptions = DEFAULT_ABJAD): NameAnalysis {
  const m = letterSteps(text, { ...opts, school: 'mashriqi', shadda: 'once' });
  const g = letterSteps(text, { ...opts, school: 'maghribi', shadda: 'once' });
  const spoken = letterSteps(text, { ...opts, shadda: 'twice' }).length;
  const letters = m.map((l, i) => ({ char: l.char, base: l.base, value: l.value, valueMaghribi: g[i].value, element: l.element, elementMaghribi: g[i].element, nurani: NURANI.has(l.base), sun: SUN_LETTERS.has(l.base) }));
  const counts = new Map<string, number>();
  for (const l of letters) counts.set(l.base, (counts.get(l.base) ?? 0) + 1);
  const elements = emptyEl(); const elementsMaghribi = emptyEl();
  for (const l of letters) { elements[l.element]++; elementsMaghribi[l.elementMaghribi]++; }
  const mashriqi = m.reduce((a, l) => a + l.value, 0);
  const vo: AbjadOptions = { ...opts, hamza: 'alef' };
  const common = letters.map((l) => LETTER_NAMES[l.base] ?? l.base);
  const s547 = letters.map((l) => spell547(l.base));
  return {
    text, letters, mashriqi, maghribi: g.reduce((a, l) => a + l.value, 0),
    small: { mod12: smallJummal(mashriqi, 'mod12'), mod9: smallJummal(mashriqi, 'mod9'), mod7: smallJummal(mashriqi, 'mod7') },
    written: letters.length, spoken, repeated: [...counts].filter(([, n]) => n > 1).map(([b]) => b), parity: mashriqi % 2 ? 'فرد' : 'زوج',
    elements, elementsMaghribi, nurani: letters.filter((l) => l.nurani).length, zulmani: letters.filter((l) => !l.nurani).length,
    bastCommon: { spelled: common, total: common.reduce((a, s) => a + abjadValue(s, vo), 0), letters: common.reduce((a, s) => a + letterSteps(s, vo).length, 0) },
    bast547: { spelled: s547.map((x) => x.spelled), total: s547.reduce((a, x) => a + abjadValue(x.spelled, vo), 0), letters: s547.reduce((a, x) => a + letterSteps(x.spelled, vo).length, 0), analog: letters.filter((_, i) => !s547[i].attested).map((l) => l.base) }
  };
}

// ———— التكسير (ص547) والمزج (ص51) ————
export interface Taksir { rows: string[][]; values: number[][]; rowSums: number[]; colSums: number[]; total: number }
export function taksir(text: string, opts: AbjadOptions = DEFAULT_ABJAD): Taksir {
  const ls = letterSteps(text, { ...opts, shadda: 'once' });
  const base = ls.map((l) => l.base); const vals = ls.map((l) => l.value);
  const n = base.length;
  const rot = <T,>(a: T[], k: number) => [...a.slice(k), ...a.slice(0, k)];
  const rows = Array.from({ length: n }, (_, k) => rot(base, k));
  const values = Array.from({ length: n }, (_, k) => rot(vals, k));
  const rowSums = values.map((r) => r.reduce((a, b) => a + b, 0));
  const colSums = Array.from({ length: n }, (_, c) => values.reduce((a, r) => a + r[c], 0));
  return { rows, values, rowSums, colSums, total: vals.reduce((a, b) => a + b, 0) };
}
/** السطر الأول من المزج: حرف من الاسم الحسن ثم حرف من اسم الشخص بالتناوب */
export function mazjFirstLine(divine: string, person: string, opts: AbjadOptions = DEFAULT_ABJAD): string[] {
  const a = letterSteps(divine, { ...opts, shadda: 'once' }).map((l) => l.base);
  const b = letterSteps(person, { ...opts, shadda: 'once' }).map((l) => l.base);
  const out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
}

// ———— البحث الشامل ————
export type Form = 'bare' | 'al' | 'ya';
export const FORM_LABEL: Record<Form, string> = { bare: 'مجرداً', al: 'مع «ال»', ya: 'مع «يا»' };
const HAS_AL = (n: string) => n.startsWith('ال') || n.includes(' ');
export const formText = (n: string, f: Form) => (f === 'bare' ? n : f === 'al' ? (HAS_AL(n) ? n : `ال${n}`) : `يا ${n}`);

export type CritStatus = 'met' | 'derived' | 'unmet' | 'unverifiable' | 'not-required';
export const CRIT_LABEL: Record<CritStatus, string> = { met: 'متحقق', derived: 'متحقق تبعاً (ليس دليلاً مستقلاً)', unmet: 'غير متحقق', unverifiable: 'غير قابل للتحقق لعدم اكتمال القاعدة', 'not-required': 'غير مطلوب وفق المنهج المعتمد' };
export interface Criterion { id: string; label: string; status: CritStatus; detail: string; src: string }

export interface Target { key: string; label: string; text: string }
export interface Candidate {
  target: string; form: Form; names: string[]; values: number[]; total: number; letters: number;
  purposes: string[]; needHit: boolean; lettersMatch: boolean; rank: number; criteria: Criterion[]
}
export interface SearchReport { target: Target; analysis: NameAnalysis; checked: number; counts: Record<Form, { singles: number; pairs: number; triples: number; quads: number }>; candidates: Candidate[] }

interface V { n: string; v: number; l: number }
function pool(form: Form, opts: AbjadOptions): V[] {
  return MATCH_POOL.map((n) => { const t = formText(n, form); const ls = letterSteps(t, { ...opts, shadda: 'once' }); return { n, v: ls.reduce((a, x) => a + x.value, 0), l: ls.length }; });
}
const C = (k: number, r: number) => { let x = 1; for (let i = 0; i < r; i++) x = (x * (k - i)) / (i + 1); return Math.round(x); };

function criteria(an: NameAnalysis, names: string[], letters: number, needHit: boolean, needAsked: boolean, form: Form): Criterion[] {
  const t = an.written;
  return [
    { id: 'num', label: 'التوافق العددي', status: 'met', detail: `المجموع = ${an.mashriqi}`, src: 'ص165، 228، 380' },
    { id: 'letters', label: 'عدد الحروف (الحرفي)', status: letters === t ? 'met' : 'unmet', detail: `${letters} مقابل ${t}${form === 'ya' ? ' (مع حروف «يا»)' : ''}`, src: 'ص165، 228' },
    { id: 'harfi', label: 'التوافق في الحروف نفسها', status: 'not-required', detail: 'النص يقول «العدد الحرفي»؛ ولم يشترط اتحاد الحروف', src: 'ص165' },
    { id: 'taksir', label: 'التكسير (الكسر)', status: letters === t ? 'derived' : 'unmet', detail: `«الكسر» مربع حروف الاسم («وصفة الكسر والبسط» ص547؛ وفي ص189 مربع حروف «الحفيظ» بجانب وفقه). مربع التكسير ضلعه عدد الحروف وكل صف فيه بعدد الاسم، فيتطابق المربعان إذا تساوى العدد وعدد الحروف: ${letters === t ? 'متساويان هنا' : 'عدد الحروف مختلف فلا يتطابقان'}. نتيجة تابعة للشرطين الأولين`, src: 'ص165، 228، 547' },
    { id: 'zimam', label: 'الزمام', status: 'unverifiable', detail: 'يرد في أبواب استنطاق الملائكة (ص377–392) بلا قاعدة مقارنة للأسماء', src: '—' },
    { id: 'sura', label: 'الصورة', status: 'unverifiable', detail: '«وصوره» بلا تعريف في الموضع. مقابلة الصيغتين (ص165 «وكسره واتفق وفقه» / ص228 «وكسره وصوره») مع ص189 «وجعل عدده وفقاً وكسره حروفاً… وهذه صورته حرفياً وعددياً» (وفيها مربع حروف ومربع أعداد) ترجّح أنها صورة الوفق، فتتبع العدد كالوفق؛ لكنه ترجيح بالمقابلة لا تعريف صريح', src: 'ص165، 189، 228' },
    { id: 'wafq', label: 'الوفق', status: 'derived', detail: '«وفقه» تنزيل عدده في وفق («وجعل عدده وفقاً وكسره حروفاً» ص189). والوفق يُبنى من العدد وحده (منبع أصول الحكمة: المثلث بطرح 12، والمربع بطرح 30)، فتساوي العددين يعني تطابق وفقيهما حتماً', src: 'ص165، 189؛ منبع أصول الحكمة ص32–33، 57، 61' },
    { id: 'bastL', label: 'البسط اللفظي', status: 'not-required', detail: 'لم يشترطه نص المقارنة', src: '—' },
    { id: 'bastN', label: 'البسط العددي', status: 'not-required', detail: 'لم يشترطه نص المقارنة', src: '—' },
    { id: 'tabai', label: 'الطبائع', status: 'not-required', detail: 'لم يشترطها نص المقارنة', src: '—' },
    { id: 'need', label: 'الحال والحاجة', status: !needAsked ? 'not-required' : needHit ? 'met' : 'unmet', detail: needAsked ? (needHit ? `فيه: ${names.filter((n) => NAME_PURPOSE[n]).map((n) => NAME_PURPOSE[n]).join('، ')}` : 'لا اسم فيه من أسماء الحاجة المختارة') : 'لم تُختر حاجة', src: 'ص165، 439، 440' },
    { id: 'time', label: 'التوقيت', status: 'unverifiable', detail: 'النص يذكر «وقت يناسب الاسم» ولا يحدده؛ ساعة الكوكب في التطبيق اجتهاد رمزي', src: 'ص165' }
  ];
}

/** البحث: مفرد واثنان وثلاثة (كلها)، وأربعة (عدّ كامل، وإدراج ما وافق عدد الحروف أو الحاجة حتى quadCap) — لكل صيغة على حدة */
export function deepSearch(target: Target, cats: CategoryId[], opts: AbjadOptions = DEFAULT_ABJAD, quadCap = 150): SearchReport {
  const an = analyzeName(target.text, opts);
  const goal = an.mashriqi;
  const want = purposeNames(cats);
  const candidates: Candidate[] = [];
  const counts = {} as SearchReport['counts'];
  let checked = 0;
  const push = (form: Form, xs: V[]) => {
    const names = xs.map((x) => x.n);
    const letters = xs.reduce((a, x) => a + x.l, 0);
    const needHit = names.some((n) => want.has(n));
    const lettersMatch = letters === an.written;
    const rank = (lettersMatch ? 4 : 0) + (needHit ? 2 : 0) + (xs.length === 1 ? 1 : 0) - xs.length * 0.1 + (form === 'bare' ? 0.05 : 0);
    candidates.push({ target: target.key, form, names, values: xs.map((x) => x.v), total: goal, letters, purposes: names.map((n) => NAME_PURPOSE[n] ?? ''), needHit, lettersMatch, rank, criteria: criteria(an, names, letters, needHit, cats.length > 0, form) });
  };
  for (const form of ['bare', 'al', 'ya'] as Form[]) {
    const vs = pool(form, opts).filter((x) => x.v > 0);
    const k = vs.length;
    checked += k + C(k, 2) + C(k, 3) + C(k, 4);
    const c = { singles: 0, pairs: 0, triples: 0, quads: 0 };
    for (let i = 0; i < k; i++) if (vs[i].v === goal) { c.singles++; push(form, [vs[i]]); }
    const pairSum = new Map<number, [number, number][]>();
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
      const s = vs[i].v + vs[j].v;
      if (s === goal) { c.pairs++; push(form, [vs[i], vs[j]]); }
      if (s < goal) { const a = pairSum.get(s); if (a) a.push([i, j]); else pairSum.set(s, [[i, j]]); }
      if (s >= goal) continue;
      for (let l = j + 1; l < k; l++) if (s + vs[l].v === goal) { c.triples++; push(form, [vs[i], vs[j], vs[l]]); }
    }
    // الرباعيات: زوجان متباعدان مجموعهما العدد؛ كل رباعية تُعدّ مرة (i<j<l<m بترتيب الفهارس)
    let listed = 0;
    for (const [s, ps] of pairSum) {
      const qs = pairSum.get(goal - s); if (!qs) continue;
      for (const [i, j] of ps) for (const [l, m] of qs) {
        if (!(j < l)) continue; // يضمن i<j<l<m مرة واحدة
        c.quads++;
        const xs = [vs[i], vs[j], vs[l], vs[m]];
        if (listed < quadCap && (xs.reduce((a, x) => a + x.l, 0) === an.written || xs.some((x) => want.has(x.n)))) { listed++; push(form, xs); }
      }
    }
    counts[form] = c;
  }
  candidates.sort((a, b) => b.rank - a.rank);
  return { target, analysis: an, checked, counts, candidates };
}

/** الأسماء الحسنى التي فيها عدد ورد صريحاً في الصفحات المراجعة */
export const STATED_COUNTS: { name: string; count: number; page: string; text: string }[] = [
  { name: 'البر', count: 233, page: '51', text: 'ومن ذكره لأي أمر مائتي مرة وثلاثة وثلاثين' }
];
export const WIRD_NOTE = 'هذه نتائج حساب على قواعد منقولة بصفحاتها، مرتبة بقوة التوثيق واكتمال الشروط القابلة للحساب. لا يوصف شيء منها بأنه «الاسم الأعظم» الخاص بك ولا ورداً ثابتاً شرعاً؛ فالكسر والوفق يتبعان العدد وعدد الحروف رياضياً فلا يزيدان دليلاً، والصورة لم تُعرَّف صراحة، فلا يُحكم بـ«التوافق الشامل» لأي اسم. القيمة العددية ليست عدد التلاوة. والتطابق الرياضي لا يثبت تأثيراً ولا تحكماً في أحد.';
