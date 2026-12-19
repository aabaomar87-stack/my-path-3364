// حاسبة الأرقام — إطار رمزي للتنظيم والتحفيز فقط، وليست أداة للتنبؤ بالمستقبل.
import { addDays, parseISO } from './dates';

export const MASTER_NUMBERS = [11, 22, 33];

/** الأيام الرمزية المرتبطة بالرقم 4 (1+3=4، 2+2=4، 3+1=4) */
export const DAYS_OF_4 = [4, 13, 22, 31];
/** الأيام الرمزية المرتبطة بالرقم 6 (1+5=6، 2+4=6) */
export const DAYS_OF_6 = [6, 15, 24];

export function digitsOf(input: string | number): number[] {
  return String(input).replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/\D/g, '').split('').map(Number);
}

export function digitSum(input: string | number): number {
  return digitsOf(input).reduce((a, b) => a + b, 0);
}

export interface Reduction {
  digits: number[];
  sum: number;
  steps: number[]; // تسلسل الاختزال بدءاً من المجموع
  final: number; // الرقم النهائي (مع الإبقاء على الأرقام الرئيسية إن طُلب)
  single: number; // الرقم المفرد النهائي دائماً
  master: number | null; // رقم رئيسي ظهر أثناء الاختزال
}

export function reduce(input: string | number, keepMaster = true): Reduction {
  const digits = digitsOf(input);
  const sum = digits.reduce((a, b) => a + b, 0);
  const steps: number[] = [sum];
  let n = sum;
  let master: number | null = MASTER_NUMBERS.includes(n) ? n : null;
  let final: number | null = keepMaster && master !== null ? n : null;
  while (n > 9) {
    n = digitSum(n);
    steps.push(n);
    if (master === null && MASTER_NUMBERS.includes(n)) master = n;
    if (final === null && keepMaster && MASTER_NUMBERS.includes(n)) final = n;
  }
  return { digits, sum, steps, final: final ?? n, single: n, master };
}

/** اختزال تاريخ كامل بجمع كل أرقامه */
export function reduceDate(iso: string, keepMaster = true): Reduction {
  return reduce(iso, keepMaster);
}

/** اختزال اليوم والشهر والسنة كلٌّ على حدة ثم جمعها */
export function reduceDateBySection(iso: string) {
  const { y, m, d } = parseISO(iso);
  const rd = reduce(d, false).single;
  const rm = reduce(m, false).single;
  const ry = reduce(y, false).single;
  const total = rd + rm + ry;
  return { day: rd, month: rm, year: ry, total, final: reduce(total, false).single };
}

export type SymbolicKind = 'four' | 'six';

export function symbolicKind(dayOfMonth: number): SymbolicKind | null {
  if (DAYS_OF_4.includes(dayOfMonth)) return 'four';
  if (DAYS_OF_6.includes(dayOfMonth)) return 'six';
  return null;
}

export interface SymbolicDate {
  iso: string;
  reasons: string[];
}

/**
 * إيجاد أقرب تاريخ رمزي بدءاً من تاريخ محدد (يشمل اليوم نفسه).
 * يُعتبر التاريخ رمزياً إذا كان يومه من أيام 4 أو 6، أو اختُزل التاريخ كاملاً إلى 33 أو 6 أو 4، أو وافق ذكرى الميلاد.
 */
export function symbolicReasons(iso: string, birthISO?: string): string[] {
  const { m, d } = parseISO(iso);
  const reasons: string[] = [];
  const kind = symbolicKind(d);
  if (kind === 'four') reasons.push(`يوم ${d} يُختزل إلى 4`);
  if (kind === 'six') reasons.push(`يوم ${d} يُختزل إلى 6`);
  const r = reduceDate(iso);
  if (r.master === 33) reasons.push('التاريخ كاملاً مجموعه 33');
  else if (r.single === 6) reasons.push('التاريخ كاملاً يُختزل إلى 6');
  else if (r.single === 4) reasons.push('التاريخ كاملاً يُختزل إلى 4');
  if (birthISO) {
    const b = parseISO(birthISO);
    if (b.m === m && b.d === d) reasons.push('ذكرى يوم الميلاد');
  }
  return reasons;
}

export function nextSymbolicDates(fromISO: string, count = 3, birthISO?: string, includeToday = true): SymbolicDate[] {
  const out: SymbolicDate[] = [];
  let iso = includeToday ? fromISO : addDays(fromISO, 1);
  for (let i = 0; i < 400 && out.length < count; i++) {
    const reasons = symbolicReasons(iso, birthISO);
    if (reasons.length) out.push({ iso, reasons });
    iso = addDays(iso, 1);
  }
  return out;
}
