// الوفق المثلث لعدد معيّن — من «بغية المشتاق في معرفة وضع الأوفاق» للبوني، ضمن «منبع أصول الحكمة»
// (أرشيف الإنترنت 20220917_20220917_1454؛ رقم الصفحة رقم المطبوع، مطابق بصورة الصفحة):
//  ص57: المثلث «على طريقة بطد زهج واح»: الواحد في بيت الألف والاثنان في بيت الباء والثلاثة في بيت الجيم… إلى آخر الوفق.
//  ص61: أصول الأوفاق؛ المثلث مفتاحه 1 ومغلاقه 9 وعدله 10 وطرحه 12 ووفقه 15؛ ومثال: «فيكون 357 فانزل به في مثلث» وصورته 115…123.
//  ص112: «بأن تطرح [من] عدده 12 … تنزل به في المفتاح … وتمشي بزيادة» واحد.
// والجبر من «الأصول والضوابط المحكمة» للبوني في المجلد نفسه:
//  ص32: «الشكل المثلث لا ينزل فيه إلا ما له ثلث صحيح… وإن نزل مجبوراً كان إحدى جهتيه مخروماً بواحد… واغتفر بعض الحكماء
//        ذلك للضرورة… ولم يتبعه في ذلك إلا قليل» ← لا يُنشأ مثلث مجبور.
//  ص33: مربع هرمس الذي نقله أفلاطون، و«تنزل فيه ما شئت من الأعداد وإن لم يكن لها ربع صحيح فيؤخذ الربع الصحيح ويجبر
//        ما بقي في أول الدور الرابع… فيكون وفقاً كاملاً» ← المربع لأي عدد ≥ 34.
//  ومثال ص61 (476 «في مربع مجبور بالاثنين») هو هذا المربع قبل الجبر (مجموعه 474) مع خطأين مطبعيين.
// ما لا يُنفَّذ: المخمس وما فوقه (لم يُراجع وضعها لعدد معيّن).

/** ترتيب «بطد / زهج / واح» بقيمها: ب=2 ط=9 د=4 / ز=7 ه=5 ج=3 / و=6 ا=1 ح=8 (الصف الأول أعلى، والقراءة من اليمين) */
export const BUDUH_LETTERS = [['ب', 'ط', 'د'], ['ز', 'ه', 'ج'], ['و', 'ا', 'ح']] as const;
export const BUDUH = [[2, 9, 4], [7, 5, 3], [6, 1, 8]];
export const MUTHALLATH = { miftah: 1, mighlaq: 9, adl: 10, tarh: 12, wafq: 15 } as const;
/** طرح الأوفاق كما في ص61 */
export const TARH: Record<number, number> = { 3: 12, 4: 30, 5: 60, 6: 105, 7: 168, 8: 252, 9: 360, 10: 495 };

export type WafqResult =
  | { ok: true; n: number; remainder: number; key: number; grid: number[][]; sums: number[] }
  | { ok: false; n: number; reason: string };

/** جميع المجاميع الثمانية: الصفوف ثم الأعمدة ثم القطران */
export function lineSums(g: number[][]): number[] {
  const r = g.map((row) => row.reduce((a, b) => a + b, 0));
  const c = [0, 1, 2].map((j) => g[0][j] + g[1][j] + g[2][j]);
  return [...r, ...c, g[0][0] + g[1][1] + g[2][2], g[0][2] + g[1][1] + g[2][0]];
}

export function wafqMuthallath(n: number): WafqResult {
  if (!Number.isInteger(n) || n < 15) return { ok: false, n, reason: 'أقل عدد يُنزَّل في المثلث 15 (وفقه بنص ص61).' };
  const rem = n - MUTHALLATH.tarh;
  if (rem % 3 !== 0) {
    return { ok: false, n, reason: `ليس له ثلث صحيح (الباقي بعد طرح 12 هو ${rem}). وفي «الأصول والضوابط المحكمة» ص32: «الشكل المثلث لا ينزل فيه إلا ما له ثلث صحيح… وإن نزل مجبوراً كان إحدى جهتيه مخروماً بواحد… ولم يتبعه في ذلك إلا قليل»؛ فلا يُنشأ مثلث مجبور. وحسابياً: لا مثلث متساوي المجاميع الثمانية إلا لمضاعف 3. والمربع (أدناه) يقبل كل عدد.` };
  }
  const key = rem / 3;
  const grid = BUDUH.map((row) => row.map((v) => key + v - 1));
  return { ok: true, n, remainder: rem, key, grid, sums: lineSums(grid) };
}

/** مربع هرمس كما في «الأصول والضوابط المحكمة» ص33 (الصف الأول أعلى، والقراءة من اليمين) */
export const HERMES = [[1, 14, 11, 8], [12, 7, 2, 13], [6, 9, 16, 3], [15, 4, 5, 10]];
export const MURABBA_TARH = 30;

export function lineSumsN(g: number[][]): number[] {
  const n = g.length;
  const r = g.map((row) => row.reduce((a, b) => a + b, 0));
  const c = g[0].map((_, j) => g.reduce((a, row) => a + row[j], 0));
  return [...r, ...c, g.reduce((a, row, i) => a + row[i], 0), g.reduce((a, row, i) => a + row[n - 1 - i], 0)];
}

export type MurabbaResult =
  | { ok: true; n: number; key: number; jabr: number; grid: number[][]; sums: number[]; jabred: boolean[][] }
  | { ok: false; n: number; reason: string };

/** المربع لعدد: يُطرح 30، ويُؤخذ الربع الصحيح مفتاحاً، ويُجبر الباقي في أول الدور الرابع (بيوت 13–16) */
export function wafqMurabba(n: number): MurabbaResult {
  if (!Number.isInteger(n) || n < 34) return { ok: false, n, reason: 'أقل عدد يُنزَّل في المربع 34 (مجموع مربع هرمس من 1 إلى 16).' };
  const key = Math.floor((n - MURABBA_TARH) / 4);
  const jabr = (n - MURABBA_TARH) % 4;
  const grid = HERMES.map((row) => row.map((v) => key + v - 1 + (v >= 13 ? jabr : 0)));
  return { ok: true, n, key, jabr, grid, sums: lineSumsN(grid), jabred: HERMES.map((row) => row.map((v) => jabr > 0 && v >= 13)) };
}

export const WAFQ_SOURCE = 'البوني، «بغية المشتاق في معرفة وضع الأوفاق» (ص57، 61، 112) و«الأصول والضوابط المحكمة» (ص32–33)، كلاهما ضمن «منبع أصول الحكمة» (أرشيف الإنترنت 20220917_20220917_1454)';
export const WAFQ_NOTE = 'الوفق هنا حساب يُعرض كما وصفه النص: ترتيب أعداد تتساوى مجاميعها. لا يُقترح حمله ولا كتابته ولا تبخيره ولا ربطه بخادم أو قسم كما في سياق الكتاب، ولا يُدّعى له أثر؛ وتساوي المجاميع نتيجة رياضية حتمية لطريقة الترتيب، لا دليل على شيء.';
