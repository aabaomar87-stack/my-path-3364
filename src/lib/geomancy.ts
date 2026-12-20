// علم الرمل: الأشكال الستة عشر واشتقاقها. كل شكل يُشتق برمجياً من الأمهات — لا شيء يُخترع.
// القاعدة: لكل صف، المجموع الفردي = نقطة واحدة، والزوجي = نقطتان.
// الأسماء والدلالات من المتداول في الدراسات الحديثة عن الرمل العربي؛ تختلف بعض الأسماء والدلالات بين المدارس.

export type Row = 1 | 2;
export type Figure = [Row, Row, Row, Row]; // الرأس، العنق، البطن، القدم (من الأعلى)
export type FigureId =
  | 'via' | 'populus' | 'conjunctio' | 'carcer' | 'fortunaMajor' | 'fortunaMinor' | 'acquisitio' | 'amissio'
  | 'laetitia' | 'tristitia' | 'puella' | 'puer' | 'albus' | 'rubeus' | 'caput' | 'cauda';

export type FigureClass = 'good' | 'bad' | 'mixed';
export interface FigureMeta { id: FigureId; key: string; ar: string; latin: string; cls: FigureClass; meaning: string }

/** المفتاح: أرقام الصفوف من الأعلى (1 = نقطة، 2 = نقطتان) */
export const FIGURES: FigureMeta[] = [
  { id: 'via', key: '1111', ar: 'الطريق', latin: 'Via', cls: 'mixed', meaning: 'الحركة والتنقل والتغيّر؛ يوافق السفر ويضعف الثبات' },
  { id: 'populus', key: '2222', ar: 'الجماعة', latin: 'Populus', cls: 'mixed', meaning: 'الناس والاجتماع؛ يتبع ما يجاوره من الأشكال' },
  { id: 'conjunctio', key: '2112', ar: 'الاجتماع', latin: 'Conjunctio', cls: 'mixed', meaning: 'الالتقاء والوساطة والجمع بين أمرين' },
  { id: 'carcer', key: '1221', ar: 'العقلة', latin: 'Carcer', cls: 'bad', meaning: 'الحبس والتقييد والتأخير؛ يوافق ما يُراد له الثبات' },
  { id: 'fortunaMajor', key: '2211', ar: 'النصرة الداخلة', latin: 'Fortuna Major', cls: 'good', meaning: 'الظفر الكبير والعون الثابت' },
  { id: 'fortunaMinor', key: '1122', ar: 'النصرة الخارجة', latin: 'Fortuna Minor', cls: 'good', meaning: 'الظفر السريع والعون من الخارج، وهو أقل ثباتاً' },
  { id: 'acquisitio', key: '2121', ar: 'القبض الداخل', latin: 'Acquisitio', cls: 'good', meaning: 'الكسب والتحصيل والدخول' },
  { id: 'amissio', key: '1212', ar: 'القبض الخارج', latin: 'Amissio', cls: 'bad', meaning: 'الفقد والخروج؛ يوافق ما يُراد التخلص منه' },
  { id: 'laetitia', key: '1222', ar: 'اللحيان', latin: 'Laetitia', cls: 'good', meaning: 'الفرح والصحة والارتفاع' },
  { id: 'tristitia', key: '2221', ar: 'الإنكيس', latin: 'Tristitia', cls: 'bad', meaning: 'الثقل والهبوط؛ يوافق البناء والأساسات' },
  { id: 'puella', key: '1211', ar: 'نقي الخد', latin: 'Puella', cls: 'good', meaning: 'اللين والجمال والوفاق' },
  { id: 'puer', key: '1121', ar: 'الكوسج', latin: 'Puer', cls: 'bad', meaning: 'الاندفاع والحدّة والخصومة؛ يوافق المنافسة' },
  { id: 'albus', key: '2212', ar: 'البياض', latin: 'Albus', cls: 'good', meaning: 'الصفاء والسلام والتعقّل' },
  { id: 'rubeus', key: '2122', ar: 'الحمرة', latin: 'Rubeus', cls: 'bad', meaning: 'الحدّة والغضب والاضطراب' },
  { id: 'caput', key: '2111', ar: 'العتبة الداخلة', latin: 'Caput Draconis', cls: 'good', meaning: 'الدخول والبدايات' },
  { id: 'cauda', key: '1112', ar: 'العتبة الخارجة', latin: 'Cauda Draconis', cls: 'bad', meaning: 'الخروج والنهايات' }
];
export const FIGURE_BY_KEY = Object.fromEntries(FIGURES.map((f) => [f.key, f])) as Record<string, FigureMeta>;
export const CLASS_LABEL: Record<FigureClass, string> = { good: 'مُيسِّر في الموروث', bad: 'مُعسِّر في الموروث', mixed: 'ممتزج' };

export const keyOf = (f: Figure) => f.join('');
export const figureOf = (key: string): Figure => key.split('').map(Number) as Figure;
export const metaOf = (f: Figure) => FIGURE_BY_KEY[keyOf(f)];
export const points = (f: Figure) => f.reduce<number>((a, r) => a + r, 0);

/** جمع شكلين صفاً بصف: الفردي نقطة، والزوجي نقطتان */
export function add(a: Figure, b: Figure): Figure {
  return a.map((r, i) => ((r + b[i]) % 2 === 1 ? 1 : 2)) as Figure;
}

export interface Shield {
  mothers: Figure[]; // 4
  daughters: Figure[]; // 4
  nieces: Figure[]; // 4 (المتولدات)
  rightWitness: Figure;
  leftWitness: Figure;
  judge: Figure;
  reconciler: Figure; // الشكل السادس عشر = الحاكم + الأم الأولى
}

export function deriveShield(mothers: Figure[]): Shield {
  if (mothers.length !== 4) throw new Error('يلزم أربع أمهات');
  const daughters = [0, 1, 2, 3].map((i) => mothers.map((m) => m[i]) as Figure);
  const nieces = [add(mothers[0], mothers[1]), add(mothers[2], mothers[3]), add(daughters[0], daughters[1]), add(daughters[2], daughters[3])];
  const rightWitness = add(nieces[0], nieces[1]);
  const leftWitness = add(nieces[2], nieces[3]);
  const judge = add(rightWitness, leftWitness);
  const reconciler = add(judge, mothers[0]);
  return { mothers, daughters, nieces, rightWitness, leftWitness, judge, reconciler };
}

/** البيوت الاثنا عشر بالترتيب المشهور: الأمهات 1–4، البنات 5–8، المتولدات 9–12 */
export function houses(s: Shield): Figure[] {
  return [...s.mothers, ...s.daughters, ...s.nieces];
}

export const HOUSE_TOPICS = ['السائل ونفسه', 'المال والممتلكات', 'الأخبار والتواصل والإخوة', 'المنزل والأصول والوالدان', 'الأبناء والمتعة', 'العمل اليومي والصحة',
  'الشراكات والزواج والخصوم الظاهرون', 'المواريث والالتزامات', 'العلم والسفر البعيد', 'المنصب والسمعة', 'الآمال والأصدقاء', 'العوائق والأمور الخفية'];

/** ستة عشر صفاً من النقاط (عدد النقر أو الخطوط) ← الأمهات الأربع */
export function mothersFromCounts(counts: number[]): Figure[] {
  if (counts.length !== 16 || counts.some((c) => !Number.isInteger(c) || c < 1)) throw new Error('يلزم 16 عدداً صحيحاً موجباً');
  const rows = counts.map((c) => (c % 2 === 1 ? 1 : 2) as Row);
  return [0, 1, 2, 3].map((m) => rows.slice(m * 4, m * 4 + 4) as Figure);
}

/** توليد رقمي (محاكاة حاسوبية، ليس ضرباً مادياً للرمل) */
export function randomMothers(rand: () => number = secureRandom): Figure[] {
  return [0, 1, 2, 3].map(() => [0, 1, 2, 3].map(() => (rand() < 0.5 ? 1 : 2)) as Figure);
}
function secureRandom() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}

export type CastMethod = 'dots' | 'taps' | 'random' | 'mothers';
export const METHOD_LABEL: Record<CastMethod, string> = {
  dots: 'ضرب يدوي: إدخال عدد النقاط لكل سطر',
  taps: 'نقر يدوي من المستخدم لكل سطر',
  random: 'توليد رقمي عشوائي (محاكاة حاسوبية)',
  mothers: 'إدخال الأمهات الأربع مباشرة'
};

/** كل الأحكام الممكنة حسابياً: الحاكم دائماً زوجي مجموع النقاط (ثمانية أشكال فقط) */
export const POSSIBLE_JUDGES = FIGURES.filter((f) => points(figureOf(f.key)) % 2 === 0).map((f) => f.id);
