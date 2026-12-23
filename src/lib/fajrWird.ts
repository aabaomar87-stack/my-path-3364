// «ورد الفجر»: (١) أذكار مأثورة بأعدادها ومخرّجها، (٢) الأسماء التي يوافق مجموعها عدد اسم المستخدم (من الملف الشخصي فقط)،
// (٣) الأسماء بحسب الحاجة، (٤) دعاء مصوغ — ليس مأثوراً ولا ورداً جفرياً، بلا عدد ولا ساعة كوكبية، (٥) دعاء مأثور بعد صلاة الفجر.
import { abjadValue, DEFAULT_ABJAD, type AbjadOptions } from './abjad';
import { nameMatches, type Combo } from './nameMatch';
import { NAME_PURPOSE } from './hourKB';

export interface FajrDhikr { id: string; text: string; target: number; countLabel: string; source: string; url?: string; note?: string }

/** المعرّفات تبدأ بـ fajr- وتُحفظ في عدّاد الأذكار اليومي نفسه (data.adhkar) */
export const FAJR_ADHKAR: FajrDhikr[] = [
  { id: 'fajr-kursi', text: 'آية الكرسي', target: 1, countLabel: 'مرة واحدة', source: 'البقرة: 255؛ قراءتها دبر الصلاة المكتوبة: النسائي في «عمل اليوم والليلة» عن أبي أمامة (صححه الألباني)؛ وفي الصباح: حديث أُبي بن كعب عند الحاكم' },
  { id: 'fajr-quls', text: 'سورة الإخلاص والفلق والناس', target: 3, countLabel: '3 مرات لكل سورة', source: 'سنن أبي داود 5082: «قل هو الله أحد والمعوذتين حين تمسي وحين تصبح ثلاث مرات تكفيك من كل شيء»', url: 'https://sunnah.com/abudawud:5082' },
  { id: 'fajr-tasbih', text: 'سبحان الله', target: 33, countLabel: '33 مرة', source: 'صحيح مسلم 597 (دبر كل صلاة)', url: 'https://sunnah.com/muslim:597a' },
  { id: 'fajr-tahmid', text: 'الحمد لله', target: 33, countLabel: '33 مرة', source: 'صحيح مسلم 597', url: 'https://sunnah.com/muslim:597a' },
  { id: 'fajr-takbir', text: 'الله أكبر', target: 33, countLabel: '33 مرة', source: 'صحيح مسلم 597', url: 'https://sunnah.com/muslim:597a' },
  { id: 'fajr-tamam', text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', target: 1, countLabel: 'تمام المائة بعد التسبيح', source: 'صحيح مسلم 597: «وقال تمام المائة…»', url: 'https://sunnah.com/muslim:597a' },
  { id: 'fajr-subhan', text: 'سبحان الله وبحمده', target: 100, countLabel: '100 مرة', source: 'صحيح مسلم 2692: «من قال حين يصبح وحين يمسي: سبحان الله وبحمده مائة مرة…»', url: 'https://sunnah.com/muslim:2692' }
];
export const FAJR_IDS = FAJR_ADHKAR.map((d) => d.id);
export const fajrProgress = (counts: Record<string, number>) => ({ done: FAJR_ADHKAR.filter((d) => (counts[d.id] ?? 0) >= d.target).length, total: FAJR_ADHKAR.length });

/** معنى مختصر لكل اسم يظهر في التركيبات (من NAME_PURPOSE أولاً) */
const GIST: Record<string, string> = { 'أحد': 'التوحيد', 'ماجد': 'المجد', 'حميد': 'الحمد', 'باطن': 'العلم بالخفايا', 'مبدئ': 'البدء والإنشاء', 'معيد': 'الإعادة', 'صمد': 'الصمدية', 'واحد': 'التوحيد' };
export const gist = (n: string) => NAME_PURPOSE[n] ?? GIST[n] ?? '';

export interface FajrPair { names: string[]; values: number[]; total: number; gist: string }
/** اسمان (بلا «يا») مجموعهما عدد الاسم؛ النتيجة حساب فقط */
export function fajrPairs(name: string, opts: AbjadOptions = DEFAULT_ABJAD): { value: number; pairs: FajrPair[] } {
  const value = name.trim() ? abjadValue(name, opts) : 0;
  if (!value) return { value: 0, pairs: [] };
  const m = nameMatches(value, opts);
  return { value, pairs: m.pairs.map((c: Combo) => ({ names: c.names, values: c.values, total: c.total, gist: c.names.map(gist).filter(Boolean).join('، ') })) };
}

export const FAJR_NEEDS: { need: string; names: string[] }[] = [
  { need: 'الرزق والمال', names: ['رزاق', 'فتاح', 'كريم'] },
  { need: 'الذكاء وقوة الذاكرة', names: ['عليم', 'حكيم'] },
  { need: 'الفصاحة وحسن البيان', names: ['فتاح', 'عليم'] },
  { need: 'العزة والمكانة', names: ['عزيز', 'ماجد'] },
  { need: 'المحبة وحسن القبول', names: ['ودود', 'لطيف'] },
  { need: 'الحفظ من العين والحسد', names: ['حفيظ', 'سلام'] },
  { need: 'قضاء الحاجات', names: ['مجيب', 'لطيف'] },
  { need: 'التوفيق والنجاح', names: ['فتاح', 'هادي'] }
];

const PETITION: Record<string, string> = {
  'لطيف': 'الطف بي في جميع أموري، ويسّر لي ما تعسّر، وافتح لي أبواب الخير من حيث أحتسب ومن حيث لا أحتسب.',
  'عزيز': 'ارزقني عزّة النفس، ورفعة المكانة، وحسن القبول، والهيبة المصحوبة بالحكمة والتواضع.'
};
const ya = (ns: string[]) => ns.map((n) => `يا ${n}`).join(' ');

/** الدعاء المصوغ: فقرة لكل تركيب من أول تركيبين يوافقان اسمك، ثم فقرات الحاجات */
export function fajrDua(pairs: FajrPair[]): string[] {
  const out = ['اللهم يا أحد يا صمد، يا حي يا قيوم، يا ذا الجلال والإكرام، أسألك في فجر هذا اليوم فتحًا من عندك، ونورًا في قلبي، وبركة في عمري ووقتي ورزقي.'];
  for (const p of pairs.slice(0, 2)) {
    const pet = p.names.map((n) => PETITION[n]).find(Boolean) ?? 'اكتب لي من الخير ما يليق بهذين الاسمين، ويسّر لي أمري كله.';
    out.push(`اللهم ${ya(p.names)}، ${pet}`);
  }
  out.push(
    'اللهم يا عليم يا حكيم، زدني علمًا وفهمًا وذكاءً، وقوِّ ذاكرتي، وأطلق لساني بالحكمة والفصاحة، وارزقني حسن التدبير وصواب القرار.',
    'اللهم يا رزاق يا فتاح يا كريم، افتح لي أبواب رزقك الحلال، وبارك لي في مالي وعملي، وأغنني بفضلك عمّن سواك.',
    'اللهم يا ودود يا لطيف، ارزقني المحبة الصادقة والألفة والمودة والقبول، ويسّر لي من العلاقات ما فيه الخير والرضا المتبادل.',
    'اللهم يا حفيظ يا سلام، احفظني وأهلي من كل سوء، ومن شر العين والحسد، ومن شر ما أعلم وما لا أعلم.',
    'اللهم اجعل هذا اليوم يوم فتح وبشارة وتوفيق، وحقق لي ما فيه خير لي، واصرف عني ما فيه شر لي، واكتب لي من الأقدار أجملها.',
    'وصلِّ اللهم وسلم على سيدنا محمد وعلى آله وصحبه أجمعين.'
  );
  return out;
}

export const FAJR_AFTER = {
  text: 'اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبلًا',
  intro: 'عن أم سلمة رضي الله عنها، أن النبي ﷺ كان يقول حين يصلي الصبح حين يسلم:',
  source: 'سنن ابن ماجه 925', url: 'https://sunnah.com/ibnmajah:925'
};
export const FAJR_ASMA = { text: '﴿وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَىٰ فَادْعُوهُ بِهَا﴾', source: 'الأعراف: 180', url: 'https://quran.com/7/180' };
export const FAJR_NOTE = 'الدعاء الخاص مصوغ بحسب الأغراض وما يوافق اسمك عدديًا، وليس نصًا مأثورًا ولا وردًا جفريًا ثابتًا؛ ولا أعداد له ولا ساعات كوكبية لعدم ثبوت ذلك. التوافق عددي، ولا دليل ثابت على تخصيص عدد للتلاوة بناءً على اسمك.';
