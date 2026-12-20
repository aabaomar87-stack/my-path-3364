// محرك الجُمَّل المتقدم: قواعد صريحة قابلة للاختيار، وخطوات حرفاً بحرف، ومقارنة الأسماء.
// الحساب نفسه رياضي قابل للتحقق؛ أما ما يُبنى عليه من دلالات فاجتهاد رمزي تختلف فيه المدارس.
import type { Planet } from './jafr';

export type AbjadSchool = 'mashriqi' | 'maghribi';
export interface AbjadOptions {
  school: AbjadSchool;
  hamza: 'alef' | 'zero'; // الهمزة المفردة «ء»: تُحسب ألفاً (1) أو لا تُحسب
  taMarbuta: 'ha' | 'ta'; // «ة»: هاء (5) أو تاء (400)
  alefMaqsura: 'ya' | 'alef'; // «ى»: ياء (10) أو ألف (1)
  shadda: 'once' | 'twice'; // الحرف المشدد يُحسب مرة أو مرتين
}

export const DEFAULT_ABJAD: AbjadOptions = { school: 'mashriqi', hamza: 'alef', taMarbuta: 'ha', alefMaqsura: 'ya', shadda: 'once' };

export const OPTION_LABELS = {
  school: { mashriqi: 'المشرقي (أبجد هوز…)', maghribi: 'المغربي (ستة حروف مختلفة)' },
  hamza: { alef: 'الهمزة ألف = 1', zero: 'الهمزة المفردة لا تُحسب' },
  taMarbuta: { ha: 'التاء المربوطة هاء = 5', ta: 'التاء المربوطة تاء = 400' },
  alefMaqsura: { ya: 'الألف المقصورة ياء = 10', alef: 'الألف المقصورة ألف = 1' },
  shadda: { once: 'المشدد مرة واحدة (المكتوب)', twice: 'المشدد مرتين (الملفوظ)' }
} as const;

const MASHRIQI: Record<string, number> = {
  'ا': 1, 'ب': 2, 'ج': 3, 'د': 4, 'ه': 5, 'و': 6, 'ز': 7, 'ح': 8, 'ط': 9, 'ي': 10,
  'ك': 20, 'ل': 30, 'م': 40, 'ن': 50, 'س': 60, 'ع': 70, 'ف': 80, 'ص': 90, 'ق': 100,
  'ر': 200, 'ش': 300, 'ت': 400, 'ث': 500, 'خ': 600, 'ذ': 700, 'ض': 800, 'ظ': 900, 'غ': 1000
};
const MAGHRIBI: Record<string, number> = { ...MASHRIQI, 'ص': 60, 'ض': 90, 'س': 300, 'ظ': 800, 'غ': 900, 'ش': 1000 };

export type LetterElement = 'fire' | 'air' | 'water' | 'earth';
const ELEMENT_OF: Record<string, LetterElement> = {};
([['fire', 'اهطمفشذ'], ['air', 'بوينصتض'], ['water', 'جزكسقثظ'], ['earth', 'دحلعرخغ']] as [LetterElement, string][]).forEach(([e, s]) => [...s].forEach((c) => (ELEMENT_OF[c] = e)));
/** توزيع المغاربة كما نقله ابن خلدون في «المقدمة»، فصل علم أسرار الحروف (دار الفكر 1988، 1/665):
 *  النار: ا ه ط م ف س ذ — الهواء: ب و ي ن ض ت ظ — الماء: ج ز ك ص ق ث غ — التراب: د ح ل ع ر خ ش.
 *  وهو التوالي نفسه (نار، هواء، ماء، تراب) على ترتيب الحروف المغربي، فيختلف عن المشرقي في ثمانية أحرف. */
export const ELEMENT_OF_MAGHRIBI: Record<string, LetterElement> = {};
([['fire', 'اهطمفسذ'], ['air', 'بوينضتظ'], ['water', 'جزكصقثغ'], ['earth', 'دحلعرخش']] as [LetterElement, string][]).forEach(([e, s]) => [...s].forEach((c) => (ELEMENT_OF_MAGHRIBI[c] = e)));
export const letterElement = (base: string, school: AbjadSchool = 'mashriqi'): LetterElement => (school === 'maghribi' ? ELEMENT_OF_MAGHRIBI : ELEMENT_OF)[base];

export interface LetterStep { char: string; base: string; value: number; element: LetterElement; note?: string }

const SHADDA = '\u0651';
const HARAKAT = /[\u064B-\u0650\u0652-\u065F\u0670\u0640]/g; // التشكيل عدا الشدة، والتطويل

/** تحويل الحرف إلى أصله بحسب القواعد المختارة. يعيد null إن لم يكن حرفاً محسوباً */
function baseOf(ch: string, o: AbjadOptions): { base: string; note?: string } | null {
  switch (ch) {
    case 'أ': case 'إ': case 'آ': case 'ٱ': return { base: 'ا', note: 'همزة على ألف ← ألف' };
    case 'ء': return o.hamza === 'alef' ? { base: 'ا', note: 'همزة مفردة ← ألف' } : null;
    case 'ؤ': return { base: 'و', note: 'همزة على واو ← واو' };
    case 'ئ': return { base: 'ي', note: 'همزة على ياء ← ياء' };
    case 'ة': return o.taMarbuta === 'ha' ? { base: 'ه', note: 'تاء مربوطة ← هاء' } : { base: 'ت', note: 'تاء مربوطة ← تاء' };
    case 'ى': return o.alefMaqsura === 'ya' ? { base: 'ي', note: 'ألف مقصورة ← ياء' } : { base: 'ا', note: 'ألف مقصورة ← ألف' };
    default: return MASHRIQI[ch] ? { base: ch } : null;
  }
}

export function letterSteps(text: string, opts: AbjadOptions = DEFAULT_ABJAD): LetterStep[] {
  const table = opts.school === 'mashriqi' ? MASHRIQI : MAGHRIBI;
  const clean = text.normalize('NFC').replace(HARAKAT, '');
  const out: LetterStep[] = [];
  const chars = [...clean];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === SHADDA) continue;
    const b = baseOf(ch, opts);
    if (!b) continue;
    const step: LetterStep = { char: ch, base: b.base, value: table[b.base], element: letterElement(b.base, opts.school), note: b.note };
    out.push(step);
    if (chars[i + 1] === SHADDA && opts.shadda === 'twice') out.push({ ...step, note: 'تكرار الحرف المشدد' });
  }
  return out;
}

export const sumLetters = (ls: LetterStep[]) => ls.reduce((a, l) => a + l.value, 0);
export const abjadValue = (text: string, opts: AbjadOptions = DEFAULT_ABJAD) => sumLetters(letterSteps(text, opts));

/** الاختزال الحديث بجمع الأرقام حتى رقم واحد (ليس من صلب كتب الجفر القديمة) */
export function digitReduce(n: number): number[] {
  const steps = [n];
  while (n > 9) { n = String(n).split('').reduce((a, c) => a + Number(c), 0); steps.push(n); }
  return steps;
}

/** تعريفات «الجُمَّل الصغير» كما تختلف فيها المدارس */
export const SMALL_JUMMAL_DEFS = {
  mod12: { label: 'باقي القسمة على 12', note: 'يستعمله بعضهم لاستخراج البرج من الاسم' },
  mod9: { label: 'باقي القسمة على 9 (المطروح تسعات)', note: 'ويُسمّى عند بعضهم «طرح التسعات»' },
  mod7: { label: 'باقي القسمة على 7', note: 'يستعمله بعضهم لاستخراج الكوكب' }
} as const;
export type SmallDef = keyof typeof SMALL_JUMMAL_DEFS;
export function smallJummal(total: number, def: SmallDef): number {
  const m = def === 'mod12' ? 12 : def === 'mod9' ? 9 : 7;
  const r = total % m;
  return r === 0 ? m : r;
}

export interface TextAnalysis {
  text: string;
  letters: LetterStep[];
  words: { word: string; total: number }[];
  total: number;
  reduce: number[];
  small: Record<SmallDef, number>;
  elements: Record<LetterElement, number>;
  dominant: LetterElement | null;
}

export function analyzeText(text: string, opts: AbjadOptions = DEFAULT_ABJAD): TextAnalysis {
  const words = text.trim().split(/\s+/).filter(Boolean).map((w) => ({ word: w, total: abjadValue(w, opts) })).filter((w) => w.total > 0);
  const ls = letterSteps(text, opts);
  const total = sumLetters(ls);
  const elements: Record<LetterElement, number> = { fire: 0, air: 0, water: 0, earth: 0 };
  ls.forEach((l) => elements[l.element]++);
  const max = Math.max(0, ...Object.values(elements));
  const top = (Object.keys(elements) as LetterElement[]).filter((e) => elements[e] === max && max > 0);
  return {
    text, letters: ls, words, total, reduce: digitReduce(total),
    small: { mod12: smallJummal(total, 'mod12'), mod9: smallJummal(total, 'mod9'), mod7: smallJummal(total, 'mod7') },
    elements, dominant: top.length === 1 ? top[0] : null
  };
}

const PLANET_BY_DIGIT: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
/** الكوكب بالاختزال (1 الشمس … 7 زحل، و8←1، 9←2) — طريقة متأخرة شائعة */
export function planetOfTotal(total: number): Planet {
  const d = digitReduce(total).at(-1)!;
  const p = d > 7 ? d - 7 : d;
  return PLANET_BY_DIGIT[(p || 7) - 1];
}

export interface NameSet { first: string; father?: string; mother?: string; others?: string[] }
export interface Combo { id: string; label: string; parts: string[]; values: number[]; total: number; reduce: number[]; planet: Planet; signIndex: number }

/** التركيبات المعتادة: الاسم وحده، مع الأم، مع الأب، مع الاثنين، ومع كل اسم آخر */
export function nameCombos(n: NameSet, opts: AbjadOptions = DEFAULT_ABJAD): Combo[] {
  const v = (s: string) => abjadValue(s, opts);
  const make = (id: string, label: string, parts: string[]): Combo => {
    const values = parts.map(v);
    const total = values.reduce((a, b) => a + b, 0);
    return { id, label, parts, values, total, reduce: digitReduce(total), planet: planetOfTotal(total), signIndex: (total + 11) % 12 };
  };
  const first = n.first.trim();
  if (!first || v(first) === 0) return [];
  const out: Combo[] = [make('first', 'الاسم وحده', [first])];
  const mother = n.mother?.trim();
  const father = n.father?.trim();
  if (mother) out.push(make('mother', 'الاسم + الأم', [first, mother]));
  if (father) out.push(make('father', 'الاسم + الأب', [first, father]));
  if (mother && father) out.push(make('both', 'الاسم + الأب + الأم', [first, father, mother]));
  for (const [i, o] of (n.others ?? []).map((x) => x.trim()).filter(Boolean).entries()) {
    out.push(make(`other${i}`, `الاسم + ${o}`, [first, o]));
    if (mother) out.push(make(`other${i}m`, `الاسم + الأم + ${o}`, [first, mother, o]));
  }
  if (father && (n.others ?? []).some((x) => x.trim())) {
    const others = (n.others ?? []).map((x) => x.trim()).filter(Boolean);
    out.push(make('fatherOthers', `الاسم + الأب + ${others.join(' + ')}`, [first, father, ...others]));
  }
  return out;
}

/** مقارنة الطبائع بين اسمين (اجتهاد رمزي: النار والهواء متآلفان، والماء والتراب متآلفان) */
export function elementRelation(a: LetterElement | null, b: LetterElement | null): 'same' | 'friendly' | 'opposed' | 'mixed' | 'unknown' {
  if (!a || !b) return 'unknown';
  if (a === b) return 'same';
  const hot = (e: LetterElement) => e === 'fire' || e === 'air';
  if (hot(a) === hot(b)) return 'friendly';
  if ((a === 'fire' && b === 'water') || (a === 'water' && b === 'fire') || (a === 'air' && b === 'earth') || (a === 'earth' && b === 'air')) return 'opposed';
  return 'mixed';
}
export const RELATION_LABEL = { same: 'طبع واحد', friendly: 'طبعان متآلفان', opposed: 'طبعان متضادان', mixed: 'طبعان مختلفان', unknown: 'لا يتحدد طبع غالب' } as const;

// ———— البسط الحرفي: كتابة كل حرف باسمه ثم حسابه ————
// أسماء الحروف كما تُكتب في الأغلب؛ ولبعضها صيغ أخرى (زاي/زاء، هاء/ها) تختلف بها النتيجة.
export const LETTER_NAMES: Record<string, string> = {
  'ا': 'ألف', 'ب': 'باء', 'ج': 'جيم', 'د': 'دال', 'ه': 'هاء', 'و': 'واو', 'ز': 'زاي', 'ح': 'حاء', 'ط': 'طاء', 'ي': 'ياء',
  'ك': 'كاف', 'ل': 'لام', 'م': 'ميم', 'ن': 'نون', 'س': 'سين', 'ع': 'عين', 'ف': 'فاء', 'ص': 'صاد', 'ق': 'قاف',
  'ر': 'راء', 'ش': 'شين', 'ت': 'تاء', 'ث': 'ثاء', 'خ': 'خاء', 'ذ': 'ذال', 'ض': 'ضاد', 'ظ': 'ظاء', 'غ': 'غين'
};

export interface BastStep { char: string; spelled: string; value: number }
/** البسط الحرفي: يُستبدل كل حرف باسمه المكتوب، ويُحسب الاسم المكتوب بالجُمَّل */
export function bast(text: string, opts: AbjadOptions = DEFAULT_ABJAD) {
  const steps: BastStep[] = letterSteps(text, opts).map((l) => {
    const spelled = LETTER_NAMES[l.base];
    return { char: l.char, spelled, value: abjadValue(spelled, { ...opts, hamza: 'alef' }) };
  });
  return { steps, total: steps.reduce((a, s) => a + s.value, 0) };
}

// ———— الأسماء الحسنى (رواية الترمذي، دون «ال» وبلا الأسماء المركبة) ————
export const DIVINE_NAMES = [
  'رحمن', 'رحيم', 'ملك', 'قدوس', 'سلام', 'مؤمن', 'مهيمن', 'عزيز', 'جبار', 'متكبر', 'خالق', 'بارئ', 'مصور', 'غفار', 'قهار', 'وهاب', 'رزاق', 'فتاح', 'عليم',
  'قابض', 'باسط', 'خافض', 'رافع', 'معز', 'مذل', 'سميع', 'بصير', 'حكم', 'عدل', 'لطيف', 'خبير', 'حليم', 'عظيم', 'غفور', 'شكور', 'علي', 'كبير', 'حفيظ',
  'مقيت', 'حسيب', 'جليل', 'كريم', 'رقيب', 'مجيب', 'واسع', 'حكيم', 'ودود', 'مجيد', 'باعث', 'شهيد', 'حق', 'وكيل', 'قوي', 'متين', 'ولي', 'حميد', 'محصي',
  'مبدئ', 'معيد', 'محيي', 'مميت', 'حي', 'قيوم', 'واجد', 'ماجد', 'واحد', 'صمد', 'قادر', 'مقتدر', 'مقدم', 'مؤخر', 'أول', 'آخر', 'ظاهر', 'باطن', 'والي',
  'متعالي', 'بر', 'تواب', 'منتقم', 'عفو', 'رؤوف', 'مقسط', 'جامع', 'غني', 'مغني', 'مانع', 'ضار', 'نافع', 'نور', 'هادي', 'بديع', 'باقي', 'وارث', 'رشيد', 'صبور'
];

export interface Muwafaqa { kind: 'equal' | 'pair'; names: string[]; values: number[]; total: number }
/**
 * الموافقات العددية التامة: الأسماء التي تساوي قيمتها العدد المطلوب تماماً، أو اسمان مجموعهما يساويه.
 * حساب رياضي بحت؛ أما معنى الموافقة فاجتهاد عند أهل الحروف.
 */
export function muwafaqat(target: number, pool: string[] = DIVINE_NAMES, opts: AbjadOptions = DEFAULT_ABJAD, maxPairs = 12): Muwafaqa[] {
  const vals = pool.map((n) => ({ n, v: abjadValue(n, opts) }));
  const out: Muwafaqa[] = vals.filter((x) => x.v === target).map((x) => ({ kind: 'equal', names: [x.n], values: [x.v], total: x.v }));
  let pairs = 0;
  for (let i = 0; i < vals.length && pairs < maxPairs; i++) {
    for (let j = i + 1; j < vals.length && pairs < maxPairs; j++) {
      if (vals[i].v + vals[j].v === target) { out.push({ kind: 'pair', names: [vals[i].n, vals[j].n], values: [vals[i].v, vals[j].v], total: target }); pairs++; }
    }
  }
  return out;
}
