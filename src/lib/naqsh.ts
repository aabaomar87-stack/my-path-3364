/**
 * محرك النقوش والأشكال: يرسم (SVG) ما تحدده الطريقة فقط —
 * (١) نقش الاسم في خاتم أو صحيفة كما يذكره النص (حروف الاسم نفسها، بلا رموز مضافة)،
 * (٢) الشكل المنقول من صورة الصفحة حين قُرئ كاملاً (`BOOK_GRIDS`)،
 * (٣) وفق العدد المحسوب بطريقة البوني (`wafq.ts`) مع التحقق من المجاميع، ومربع الحروف (`KASR189` ص189).
 * الشكل المركّب الذي لم يُعَد رسمه يُعرض بصورة صفحته من الأرشيف (`shamsScan`). لا يُدّعى للنقش أثر مثبت.
 */
import { letterSteps, DEFAULT_ABJAD, type AbjadOptions } from './abjad';
import { wafqMuthallath, wafqMurabba, wafqFard, lineSumsN } from './wafq';
import { kasr189 } from './applyNeed';

export type Cell = string | number;
export interface Grid { title: string; cells: Cell[][]; kind: 'numbers' | 'letters'; note?: string }

/** صورة صفحة شمس المعارف في أرشيف الإنترنت (الورقة n = الصفحة − 1، كما في نسخة الـPDF التي رقمها = المطبوع) */
export const shamsScan = (page: number) => `https://archive.org/details/shams_al_maarif/page/n${page - 1}/mode/1up`;
export const shamsScanImg = (page: number, w = 900) => `https://archive.org/download/shams_al_maarif/page/n${page - 1}_w${w}.jpg`;
export const kashfScan = (printed: number) => `https://archive.org/details/20220709_20220709_1241/page/n${printed + 648 - 1}/mode/1up`;

/** أشكال منقولة من صور الصفحات وقُرئت خانةً خانة (القراءة من اليمين) */
export const BOOK_GRIDS: Record<string, Grid> = {
  adl185: { title: 'مربع «عدل» — شمس المعارف ص185 («وهذا هو الخاتم»)', kind: 'letters', cells: [['ع', 'د', 'ل'], ['د', 'ل', 'ع'], ['ل', 'ع', 'د']],
    note: 'كل حرف مرة في كل صف وكل عمود.' }
};

export interface Check { ok: boolean; lines: string[] }

/** التحقق: الأعداد بتساوي المجاميع، والحروف بأن كل حرف مرة في كل صف وعمود */
export function checkGrid(g: Grid): Check {
  if (g.kind === 'numbers') {
    const nums = g.cells.map((r) => r.map(Number));
    const s = lineSumsN(nums);
    const ok = s.every((x) => x === s[0]);
    return { ok, lines: [`مجاميع الصفوف والأعمدة والقطرين: ${s.join('، ')}`, ok ? `كلها ${s[0]} — وفق صحيح` : 'المجاميع غير متساوية'] };
  }
  const n = g.cells.length;
  const rowsOk = g.cells.every((r) => new Set(r).size === r.length);
  const colsOk = Array.from({ length: n }, (_, j) => new Set(g.cells.map((r) => r[j])).size === n).every(Boolean);
  return { ok: rowsOk && colsOk, lines: [rowsOk ? 'كل صف بلا تكرار' : 'في صف تكرار', colsOk ? 'كل عمود بلا تكرار' : 'في عمود تكرار'] };
}

export interface NameShapes { name: string; letters: string[]; value: number; grids: Grid[]; notes: string[] }

/** أشكال الاسم المحسوبة: وفق عدده (المثلث إن كان له ثلث صحيح، ثم المربع، ثم المخمس) ومربع حروفه لأربعة أحرف */
export function nameShapes(name: string, opts: AbjadOptions = DEFAULT_ABJAD, size?: 3 | 4 | 5): NameShapes {
  const ls = letterSteps(name.replace(/\s+/g, ''), { ...opts, shadda: 'once' });
  const letters = ls.map((l) => l.base); const value = ls.reduce((a, l) => a + l.value, 0);
  const grids: Grid[] = []; const notes: string[] = [];
  const w3 = wafqMuthallath(value), w4 = wafqMurabba(value), w5 = wafqFard(value, 5);
  if ((!size || size === 3) && w3.ok) grids.push({ title: `الوفق المثلث لعدد «${name}» ${value}`, kind: 'numbers', cells: w3.grid });
  else if (!size || size === 3) notes.push(`لا مثلث للعدد ${value}: ليس له ثلث صحيح بعد طرح 12 (البوني ص32: المجبور مخروم).`);
  if ((!size || size === 4) && w4.ok) grids.push({ title: `الوفق المربع لعدد «${name}» ${value}${w4.jabr ? ` (مجبور بـ${w4.jabr} في الدور الرابع)` : ''}`, kind: 'numbers', cells: w4.grid });
  if ((!size || size === 5) && w5.ok) grids.push({ title: `الوفق المخمس لعدد «${name}» ${value}`, kind: 'numbers', cells: w5.grid });
  const k = kasr189(letters);
  if (k) grids.push({ title: `مربع حروف «${name}» على نمط ص189`, kind: 'letters', cells: k });
  return { name, letters, value, grids, notes };
}

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]!));

/** خاتم: دائرة فيها الاسم، وما حوله (آية يذكرها النص) على المحيط */
export function ringSvg(text: string, around?: string, size = 260): string {
  const c = size / 2, r = c - 8;
  const fs = Math.max(18, Math.min(44, (size * 0.9) / Math.max(3, text.length * 0.75)));
  const ar = around ? `<defs><path id="rp" d="M ${c} ${c} m -${r - 22} 0 a ${r - 22} ${r - 22} 0 1 1 ${2 * (r - 22)} 0 a ${r - 22} ${r - 22} 0 1 1 -${2 * (r - 22)} 0"/></defs><text font-size="13" fill="currentColor"><textPath href="#rp" startOffset="50%" text-anchor="middle">${esc(around)}</textPath></text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" direction="rtl" font-family="Amiri, 'Noto Naskh Arabic', serif"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="${c}" cy="${c}" r="${r - 8}" fill="none" stroke="currentColor" stroke-width="1"/>${ar}<text x="${c}" y="${c}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="currentColor">${esc(text)}</text></svg>`;
}

/** جدول (وفق أو مربع حروف)، الصف الأول أعلى، والقراءة من اليمين */
export function gridSvg(g: Grid, around?: string, cell = 54): string {
  const n = g.cells.length, m = g.cells[0].length, pad = around ? 30 : 4;
  const W = m * cell + pad * 2, H = n * cell + pad * 2;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Amiri, 'Noto Naskh Arabic', serif">`;
  s += `<rect x="${pad}" y="${pad}" width="${m * cell}" height="${n * cell}" fill="none" stroke="currentColor" stroke-width="2"/>`;
  g.cells.forEach((row, i) => row.forEach((v, j) => {
    const x = pad + (m - 1 - j) * cell, y = pad + i * cell; // j=0 أقصى اليمين
    s += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="none" stroke="currentColor" stroke-width="1"/>`;
    s += `<text x="${x + cell / 2}" y="${y + cell / 2}" font-size="${String(v).length > 3 ? 15 : 20}" text-anchor="middle" dominant-baseline="central" fill="currentColor">${esc(String(v))}</text>`;
  }));
  if (around) s += `<text x="${W / 2}" y="${pad - 10}" font-size="13" text-anchor="middle" fill="currentColor">${esc(around)}</text>`;
  return s + '</svg>';
}

/** صفحة طباعة مستقلة للشكل (بلا بيانات شخصية إلا ما يختاره المستخدم) */
export function printHtml(title: string, svg: string, lines: string[]): string {
  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:serif;text-align:center;color:#000;padding:24px}svg{max-width:90vw;height:auto}p{font-size:13px;color:#333}</style></head><body><h3>${esc(title)}</h3>${svg}${lines.map((l) => `<p>${esc(l)}</p>`).join('')}</body></html>`;
}
