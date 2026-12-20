// الساعات الكوكبية وحساب الجُمَّل — كما يطبّقها ممارسو علم الحروف تاريخياً.
// إطار ثقافي ومعرفي فقط: ليست علماً مثبتاً، ولا يُبنى عليها نفع أو ضر.
import { addDays, weekday } from './dates';
import { dayTimes, type CalcOptions, type Place } from './solar';

export type Planet = 'saturn' | 'jupiter' | 'mars' | 'sun' | 'venus' | 'mercury' | 'moon';

/** الترتيب الكلداني (من الأبطأ إلى الأسرع) — أساس تتابع الساعات */
export const CHALDEAN: Planet[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
/** كوكب كل يوم (0 = الأحد) */
export const DAY_RULER: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

export interface PlanetMeta {
  name: string;
  glyph: string;
  day: string;
  color: string;
  metal: string;
  nature: string;
  rank: string; // التصنيف التقليدي
  traditional: string; // ما ينسبه الممارسون
  practical: string; // اقتراح عملي مرتبط بالتطبيق
  link: string; // قسم التطبيق المقترح
}

export const PLANETS: Record<Planet, PlanetMeta> = {
  sun: {
    name: 'الشمس', glyph: '☉', day: 'الأحد', color: '#E6B84A', metal: 'الذهب', nature: 'حار يابس', rank: 'ممتزج',
    traditional: 'الرئاسة والجاه ومقابلة الكبار وطلب الحوائج من أهل السلطة',
    practical: 'أهم قرار أو مهمة قيادية في يومك، مقابلة مسؤول، عرض مشروع', link: 'luck'
  },
  moon: {
    name: 'القمر', glyph: '☽', day: 'الاثنين', color: '#C9D3E0', metal: 'الفضة', nature: 'بارد رطب', rank: 'ممتزج',
    traditional: 'السفر والتنقل والمراسلات وما يتجدد ويتغير',
    practical: 'التواصل والرسائل، التخطيط للسفر، التأمل والمراجعة الهادئة', link: 'life'
  },
  mars: {
    name: 'المريخ', glyph: '♂', day: 'الثلاثاء', color: '#D0694F', metal: 'الحديد', nature: 'حار يابس', rank: 'النحس الأصغر (في الاصطلاح القديم)',
    traditional: 'القوة والمنافسة والحسم',
    practical: 'الرياضة، المهام الصعبة التي تؤجلها، إنهاء ما بدأته بحزم', link: 'challenge'
  },
  mercury: {
    name: 'عطارد', glyph: '☿', day: 'الأربعاء', color: '#7FB8D8', metal: 'الزئبق', nature: 'ممتزج يتبع غيره', rank: 'ممتزج',
    traditional: 'العلم والكتابة والحساب والتجارة',
    practical: 'جلسة الـ33 دقيقة: دراسة الطيران، القراءة، الكتابة والحساب', link: 'gift'
  },
  jupiter: {
    name: 'المشتري', glyph: '♃', day: 'الخميس', color: '#5FB7A0', metal: 'القصدير', nature: 'حار رطب معتدل', rank: 'السعد الأكبر (في الاصطلاح القديم)',
    traditional: 'الرزق والعلم والقضاء والدين وطلب الشفاء',
    practical: 'التخطيط المالي والمهني، طلب العلم، الدعاء بالرزق والشفاء', link: 'luck'
  },
  venus: {
    name: 'الزهرة', glyph: '♀', day: 'الجمعة', color: '#E7A6C0', metal: 'النحاس', nature: 'بارد رطب معتدل', rank: 'السعد الأصغر (في الاصطلاح القديم)',
    traditional: 'المحبة والأسرة والصلح والزينة والفنون',
    practical: 'وقت الأسرة، صلة الرحم، إصلاح علاقة، هدية أو كلمة طيبة', link: 'life'
  },
  saturn: {
    name: 'زحل', glyph: '♄', day: 'السبت', color: '#9C8E7A', metal: 'الرصاص', nature: 'بارد يابس', rank: 'النحس الأكبر (في الاصطلاح القديم)',
    traditional: 'الثبات والبناء الطويل والأرض والأعمال الشاقة',
    practical: 'الانضباط والتنظيم: مراجعة المصروفات، ترتيب الأسبوع، الأعمال الروتينية', link: 'records'
  }
};

export interface PlanetaryHour {
  index: number; // 1..24
  planet: Planet;
  isDay: boolean;
  start: number; // دقائق من منتصف ليل يوم البداية (قد تتجاوز 1440)
  end: number;
}

export interface PlanetaryDay {
  date: string; // اليوم الكوكبي يبدأ من شروق هذا التاريخ
  ruler: Planet;
  sunrise: number;
  sunset: number;
  nextSunrise: number; // دقائق + 1440
  dayHour: number; // طول الساعة النهارية بالدقائق
  nightHour: number;
  hours: PlanetaryHour[];
}

export function planetaryDay(date: string, place: Pick<Place, 'lat' | 'lon' | 'tz'>, o?: CalcOptions): PlanetaryDay {
  const t = dayTimes(date, place, o);
  const tn = dayTimes(addDays(date, 1), place, o);
  const ruler = DAY_RULER[weekday(date)];
  const start = CHALDEAN.indexOf(ruler);
  const dayHour = (t.sunset - t.sunrise) / 12;
  const nextSunrise = tn.sunrise + 1440;
  const nightHour = (nextSunrise - t.sunset) / 12;
  const hours: PlanetaryHour[] = [];
  for (let i = 0; i < 24; i++) {
    const isDay = i < 12;
    const s = isDay ? t.sunrise + i * dayHour : t.sunset + (i - 12) * nightHour;
    hours.push({ index: i + 1, planet: CHALDEAN[(start + i) % 7], isDay, start: s, end: s + (isDay ? dayHour : nightHour) });
  }
  return { date, ruler, sunrise: t.sunrise, sunset: t.sunset, nextSunrise, dayHour, nightHour, hours };
}

/** الساعة الكوكبية الحالية (قبل الشروق تتبع ليلة اليوم السابق) */
export function currentHour(nowISO: string, nowMin: number, place: Pick<Place, 'lat' | 'lon' | 'tz'>, o?: CalcOptions) {
  let pd = planetaryDay(nowISO, place, o);
  let m = nowMin;
  if (nowMin < pd.sunrise) { pd = planetaryDay(addDays(nowISO, -1), place, o); m = nowMin + 1440; }
  const idx = pd.hours.findIndex((h) => m >= h.start && m < h.end);
  const hour = pd.hours[Math.max(0, idx)];
  return { pd, hour, next: pd.hours[idx + 1], minutesLeft: hour.end - m, offset: m - nowMin };
}

// ———————————————— حساب الجُمَّل ————————————————

export type AbjadSystem = 'mashriqi' | 'maghribi';

const MASHRIQI: Record<string, number> = {
  'ا': 1, 'ب': 2, 'ج': 3, 'د': 4, 'ه': 5, 'و': 6, 'ز': 7, 'ح': 8, 'ط': 9, 'ي': 10,
  'ك': 20, 'ل': 30, 'م': 40, 'ن': 50, 'س': 60, 'ع': 70, 'ف': 80, 'ص': 90, 'ق': 100,
  'ر': 200, 'ش': 300, 'ت': 400, 'ث': 500, 'خ': 600, 'ذ': 700, 'ض': 800, 'ظ': 900, 'غ': 1000
};
// الترتيب المغربي: تختلف ستة حروف
const MAGHRIBI: Record<string, number> = { ...MASHRIQI, 'ص': 60, 'ض': 90, 'س': 300, 'ظ': 800, 'غ': 900, 'ش': 1000 };

const NORMALIZE: Record<string, string> = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ء': 'ا', 'ؤ': 'و', 'ئ': 'ي', 'ى': 'ي', 'ة': 'ه' };

export type Element = 'fire' | 'air' | 'water' | 'earth';
export const ELEMENT_META: Record<Element, { name: string; nature: string; color: string }> = {
  fire: { name: 'ناري', nature: 'حار يابس', color: '#D0694F' },
  air: { name: 'هوائي', nature: 'حار رطب', color: '#7FB8D8' },
  water: { name: 'مائي', nature: 'بارد رطب', color: '#5FA3C8' },
  earth: { name: 'ترابي', nature: 'بارد يابس', color: '#B49A6A' }
};
// جدول البوني المشهور (أهطمفشذ / بوينصتض / جزكسقثظ / دحلعرخغ)
const ELEMENT_OF: Record<string, Element> = {};
([['fire', 'اهطمفشذ'], ['air', 'بوينصتض'], ['water', 'جزكسقثظ'], ['earth', 'دحلعرخغ']] as [Element, string][]).forEach(([e, s]) => [...s].forEach((c) => (ELEMENT_OF[c] = e)));

export interface LetterValue { char: string; base: string; value: number; element: Element }

export function letters(text: string, system: AbjadSystem = 'mashriqi'): LetterValue[] {
  const table = system === 'mashriqi' ? MASHRIQI : MAGHRIBI;
  const out: LetterValue[] = [];
  for (const ch of text.replace(/[\u064B-\u065F\u0670\u0640]/g, '')) {
    const base = NORMALIZE[ch] ?? ch;
    if (table[base]) out.push({ char: ch, base, value: table[base], element: ELEMENT_OF[base] });
  }
  return out;
}

export function jummal(text: string, system: AbjadSystem = 'mashriqi'): number {
  return letters(text, system).reduce((a, l) => a + l.value, 0);
}

export const ZODIAC = ['الحمل', 'الثور', 'الجوزاء', 'السرطان', 'الأسد', 'العذراء', 'الميزان', 'العقرب', 'القوس', 'الجدي', 'الدلو', 'الحوت'];
/** الحكّام التقليديون للبروج */
export const SIGN_RULER: Planet[] = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];
const ELEMENT_BY_MOD4: Element[] = ['water', 'fire', 'earth', 'air']; // الباقي 0،1،2،3
const PLANET_BY_NUMBER: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']; // 1..7 بترتيب أيام الأسبوع

const digitSum = (n: number) => String(n).split('').reduce((a, c) => a + Number(c), 0);
export function reduceToDigit(n: number): number[] {
  const steps = [n];
  while (n > 9) { n = digitSum(n); steps.push(n); }
  return steps;
}

export interface NameReading {
  total: number;
  steps: number[];
  digit: number;
  planet: Planet; // بالاختزال (8←1، 9←2)
  signIndex: number; // باقي القسمة على 12
  elementByMod4: Element;
  dominantElement: Element | null;
  counts: Record<Element, number>;
}

export function readName(text: string, system: AbjadSystem = 'mashriqi'): NameReading | null {
  const ls = letters(text, system);
  if (!ls.length) return null;
  const total = ls.reduce((a, l) => a + l.value, 0);
  const steps = reduceToDigit(total);
  const digit = steps[steps.length - 1];
  const p = digit > 7 ? digit - 7 : digit;
  const counts: Record<Element, number> = { fire: 0, air: 0, water: 0, earth: 0 };
  ls.forEach((l) => counts[l.element]++);
  const max = Math.max(...Object.values(counts));
  const top = (Object.keys(counts) as Element[]).filter((e) => counts[e] === max);
  return {
    total, steps, digit, planet: PLANET_BY_NUMBER[(p || 7) - 1],
    signIndex: (total + 11) % 12,
    elementByMod4: ELEMENT_BY_MOD4[total % 4],
    dominantElement: top.length === 1 ? top[0] : null,
    counts
  };
}

/** البرج الشمسي من تاريخ الميلاد (المداري) */
export function sunSign(iso: string): number {
  const [, m, d] = iso.split('-').map(Number);
  const md = m * 100 + d;
  // بدايات البروج: الحمل 21/3 … الحوت 19/2
  const starts: [number, number][] = [[1222, 9], [1122, 8], [1023, 7], [923, 6], [823, 5], [723, 4], [621, 3], [521, 2], [420, 1], [321, 0], [219, 11], [120, 10]];
  for (const [s0, i] of starts) if (md >= s0) return i;
  return 9; // 1 – 19 يناير: الجدي
}

/** كواكب المستخدم الشخصية: كوكب الاسم (الاسم + اسم الأم) وكوكب البرج */
export function personalPlanets(name: string, mother: string, birthISO: string, system: AbjadSystem = 'mashriqi') {
  const reading = name.trim() ? readName(`${name} ${mother}`, system) : null;
  const hasBirth = /^\d{4}-\d{2}-\d{2}$/.test(birthISO);
  const sign = hasBirth ? sunSign(birthISO) : null;
  const birthPlanet: Planet | null = sign === null ? null : SIGN_RULER[sign];
  const list: Planet[] = [];
  if (reading) list.push(reading.planet);
  if (birthPlanet && !list.includes(birthPlanet)) list.push(birthPlanet);
  return { reading, sign, birthPlanet, namePlanet: reading?.planet ?? null, list };
}
