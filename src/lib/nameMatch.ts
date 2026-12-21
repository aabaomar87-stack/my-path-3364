// «الموافقة العددية بين اسمك والأسماء الحسنى» — حساب رياضي + نصوص «شمس المعارف» بصفحاتها.
// الأسماء الشخصية لا تُكتب هنا: تُقرأ من الملف الشخصي المحفوظ على الجهاز.
// الحساب صحيح رياضياً؛ أما معنى الموافقة فقول أهل الحروف، وربطها بساعة كوكب اجتهاد رمزي من التطبيق.
import { abjadValue, DEFAULT_ABJAD, DIVINE_NAMES, type AbjadOptions } from './abjad';
import { CATEGORY, CATEGORIES, type CategoryId } from './requests';
import type { Planet } from './jafr';
import { NAME_PURPOSE } from './hourKB';

/** القائمة المفحوصة (100): الأسماء التسعة والتسعون المتداولة (رواية الترمذي) — `DIVINE_NAMES` (96) مع «أحد» و«مالك الملك» و«ذو الجلال والإكرام» — ولفظ الجلالة «الله» */
export const MATCH_POOL: string[] = [...DIVINE_NAMES, 'أحد', 'الله', 'مالك الملك', 'ذو الجلال والإكرام'];
/** «الله» و«مالك الملك» و«ذو الجلال والإكرام» تُنادى كما هي؛ وغيرها بلا «ال» */
export const callForm = (n: string) => `يا ${n}`;

export interface Combo { names: string[]; values: number[]; total: number }
export interface MatchResult { target: number; singles: Combo[]; pairs: Combo[]; triples: Combo[]; triplesTotal: number; checked: number }

/** كل اسم مفرد يساوي العدد، وكل زوج، والثلاثيات (حتى maxTriples) — بلا تكرار اسم داخل التركيب */
export function nameMatches(target: number, opts: AbjadOptions = DEFAULT_ABJAD, maxTriples = 400, pool = MATCH_POOL): MatchResult {
  const vals = pool.map((n) => ({ n, v: abjadValue(n, opts) })).filter((x) => x.v > 0);
  const k = vals.length;
  const mk = (xs: typeof vals): Combo => ({ names: xs.map((x) => x.n), values: xs.map((x) => x.v), total: target });
  const singles = vals.filter((x) => x.v === target).map((x) => mk([x]));
  const pairs: Combo[] = [];
  const triples: Combo[] = [];
  let triplesTotal = 0;
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
    const s2 = vals[i].v + vals[j].v;
    if (s2 === target) pairs.push(mk([vals[i], vals[j]]));
    if (s2 >= target) continue;
    for (let l = j + 1; l < k; l++) {
      if (s2 + vals[l].v === target) { triplesTotal++; if (triples.length < maxTriples) triples.push(mk([vals[i], vals[j], vals[l]])); }
    }
  }
  const checked = k + (k * (k - 1)) / 2 + (k * (k - 1) * (k - 2)) / 6;
  return { target, singles, pairs, triples, triplesTotal, checked };
}

/** أسماء الغرض: أسماء أبواب «طلباتي» (بالمعنى) */
export const purposeNames = (cats: CategoryId[]) => new Set(cats.flatMap((c) => CATEGORY[c]?.names ?? []));
/** أبواب الكوكب: ما يكون دليلَها الأول، وإلا ما يرد فيه */
export function planetCats(p: Planet): CategoryId[] {
  const first = CATEGORIES.filter((c) => c.planets[0] === p).map((c) => c.id);
  return first.length ? first : CATEGORIES.filter((c) => c.planets.includes(p)).map((c) => c.id);
}

export interface RankedCombo extends Combo { hits: string[]; purposes: string[] }
/** تراكيب الموافقة التي فيها اسم من أسماء أغراض الساعة، مرتبة بعدد أسماء الغرض فيها ثم بقلة الأسماء */
export function combosForPurposes(m: MatchResult, cats: CategoryId[], max = 3): RankedCombo[] {
  const want = purposeNames(cats);
  return [...m.singles, ...m.pairs, ...m.triples]
    .map((c) => {
      const hits = c.names.filter((n) => want.has(n));
      return { ...c, hits, purposes: hits.map((n) => NAME_PURPOSE[n] ?? '') };
    })
    .filter((c) => c.hits.length > 0)
    .sort((a, b) => b.hits.length - a.hits.length || a.names.length - b.names.length)
    .slice(0, max);
}

/** كلمات الأغراض (تفسير محتمل لنص ص440: «اسمك والحاجة») */
export const PURPOSE_WORDS = ['رزق', 'مال', 'علم', 'ذكاء', 'حكمة', 'قبول', 'محبة', 'هيبة'];

// ———— النصوص (مقروءة من صور صفحات «شمس المعارف الكبرى»، مؤسسة النور، بيروت، ط2، 1427هـ/2006م) ————
export interface MatchText { page: string; text: string; note: string; will?: boolean }
export const MATCH_TEXTS: MatchText[] = [
  {
    page: '380',
    text: 'وإن معنى أخذ الأسماء الحسنى على طرق شتى، فمن ذلك إذا كان العدد الأصلي المستخرج من النطق على أي اسم من أسماء الله تعالى الحسنى، فيكون ذلك الاسم تزجر به صاحب ذلك النطق، ويسمى هذا الاسم الأعظم',
    note: 'السياق استنطاق أسماء الملائكة من الأعداد؛ أي إذا ساوى العدد عدد اسم من الأسماء الحسنى. لا يذكر النص اسم الأم ولا تاريخ الميلاد.'
  },
  {
    page: '380',
    text: 'فائدة: وهو أن تأخذ اسم المطلوب فقط، وتأخذ عدد حروفه، وتنظر الأسماء الموافقة لذلك الاسم… مثال ذلك: كان المطلوب محمد وعدد حروفه ٩٢، فكان الموافق لهذا الاسم باسط وودود',
    note: 'هذا أصل «الموافقة بالجمع» (باسط 72 + ودود 20 = 92). لكن النص يوردها لـ«تجلب ذلك الشخص» و«تسخيره» بالقسم على مَلَك؛ فتُعرض الطريقة الحسابية للدراسة فقط، ولا يُعمل بها في شخص آخر: لا تأثير في إرادة أحد، والرضا شرط.',
    will: true
  },
  {
    page: '439',
    text: 'فأول ما يجب على التالي لقضاء الحاجة ٤ أقسام الأول: أن تنظر إلى تلك الحاجة وما يناسبها من أسماء الله',
    note: 'اختيار الاسم بالمعنى المناسب للحاجة — وهو ما يفعله التطبيق في أسماء كل ساعة.'
  },
  {
    page: '440',
    text: 'والقسم الرابع: هو أن تحسب اسمك واسم مطلوبك، وانظر اسماً يوافق اسمك والحاجة واستعمله. وجه آخر: وهو أن تنظر إلى الشخص، فإن كان من أرباب الحرف، فأعطه من الأسماء المناسبة له مثل: الرزاق والفتاح، وإن كان من أهل الصناعة مثل: الغني',
    note: 'أقرب نص إلى «الذكر الموافق لاسمك وحاجتك». لا يشرح كيف يُجمع الاسم والحاجة حسابياً، ولا يذكر اسم الأم.'
  },
  {
    page: '494',
    text: 'وإن وافق اسمه اسم شخص كان اسماً أعظم في حقه',
    note: 'في «فصل في اسمه تعالى الواسع» (ص493–494): إذا وافق عدد «الواسع» عدد اسم شخص.'
  }
];
/** ما يقوله النص عن عدد التلاوة — يُنقل قولاً له، ولا يقترحه التطبيق */
export const RECITE_NOTE = 'يذكر النص في طرقه «التلاوة عدد الاسم» (ص439–440) مشروطةً بالخلوة والرياضة؛ وهذا قوله في الاسم المفرد. لم يرد عدد لتركيب يوافق اسمك، ولا أن تكرر الذكر بعدد اسمك؛ والقيمة ليست عدد ذكر في التطبيق.';
export const MATCH_VERDICT: [string, string][] = [
  ['موافقة عدد اسم الشخص لاسم من الأسماء الحسنى', 'ورد (ص380، ص494)'],
  ['الموافقة بمجموع اسمين (مثال: محمد 92 = باسط + ودود)', 'ورد (ص380)، في سياق يتعلق بشخص آخر — للدراسة فقط'],
  ['اختيار الاسم بحسب الحاجة', 'ورد (ص439)'],
  ['الجمع بين اسمك والحاجة', 'ورد إجمالاً (ص440) بلا معادلة'],
  ['اشتراط اسم الأم', 'لم يرد في هذه النصوص'],
  ['اشتراط تاريخ الميلاد', 'لم يرد'],
  ['ربط التركيب الموافق لاسمك بساعة كوكب', 'لا نص؛ اجتهاد رمزي من التطبيق'],
  ['تكرار الذكر بعدد اسمك', 'لم يرد'],
  ['تأثير هذه الحسابات', 'غير مثبت علمياً']
];
export const MATCH_NOTE = 'الحساب رياضي قابل للتحقق. القائمة المفحوصة هي الأسماء التسعة والتسعون المتداولة (رواية الترمذي) ولفظ الجلالة «الله» — 100 اسم، فالنتيجة تابعة لها ولطريقة كتابة الأسماء. اختيار تركيب بعينه لمعناه اجتهاد لا «اسم أعظم» ثابت لك.';
