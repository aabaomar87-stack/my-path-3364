// «التطبيق على حاجتي»: تطبيق طريقة الكتاب خطوة بخطوة على اسم من أسماء الحاجة: عدده، وصورته الحرفية (الكسر)، والعددية (الوفق).
// مثال الكتاب: شمس المعارف ص189 في «الحفيظ»: «وجعل عدده وفقاً وكسره حروفاً… وهذه صورته حرفياً وعددياً».
import { letterSteps, DEFAULT_ABJAD, type AbjadOptions } from './abjad';
import { taksir, type Taksir } from './personalWird';
import { wafqMuthallath, wafqMurabba, type WafqResult, type MurabbaResult } from './wafq';

/** نمط مربع الحروف في ص189 (منقول من صورة الصفحة، القراءة من اليمين): كل حرف مرة في كل صف وعمود وقطر */
export const KASR189 = [[0, 1, 2, 3], [2, 3, 0, 1], [3, 2, 1, 0], [1, 0, 3, 2]];

export function kasr189(letters: string[]): string[][] | null {
  return letters.length === 4 ? KASR189.map((r) => r.map((i) => letters[i])) : null;
}

export interface Applied { name: string; letters: string[]; value: number; taksir: Taksir; kasr: string[][] | null; w3: WafqResult; w4: MurabbaResult }

export function applyName(name: string, opts: AbjadOptions = DEFAULT_ABJAD): Applied {
  const ls = letterSteps(name, { ...opts, shadda: 'once' });
  const letters = ls.map((l) => l.base);
  const value = ls.reduce((a, l) => a + l.value, 0);
  return { name, letters, value, taksir: taksir(name, opts), kasr: kasr189(letters), w3: wafqMuthallath(value), w4: wafqMurabba(value) };
}

export const APPLY_USE = [
  'ادعُ الله بهذا الاسم في حاجتك، بمعناه: «يا حفيظ احفظني…»، «يا رزاق ارزقني…» — وهذا هو الثابت: ﴿ولله الأسماء الحسنى فادعوه بها﴾ (الأعراف 180).',
  'اختر وقتاً فاضلاً: الثلث الأخير، أو بين الأذان والإقامة، أو آخر ساعة يوم الجمعة، أو دبر الصلوات.',
  'أتبع الدعاء بالعمل: خطوة واحدة اليوم في حاجتك (في «طلباتي»).',
  'الكسر والوفق أدناه «صورة» الاسم كما يصفها الكتاب: للفهم والتأمل في ترتيبها، لا للحمل ولا الكتابة ولا التعليق.'
];

export const APPLY_NOTE = 'هذا تطبيق لطريقة الكتاب حساباً كما وصفها، لا وصفة أثر. قيمة الاسم ليست عدد تلاوته؛ والكتاب ينسب إلى نقش الوفق وحمله منافع لا دليل عليها، فلا يقترحها التطبيق.';
