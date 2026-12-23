/**
 * «البطاقة التنفيذية» لطلب في «طلباتي»: النتيجة العملية أولاً، والتحليل خلفها.
 * تجمع ما هو محسوب أو منقول في المحركات القائمة ولا تضيف قاعدة جديدة:
 *  - فهم الطلب: `classify()` + موضوعات `TOPIC_KEYS` (الحقيقة، التيسير، السكينة، القرار)
 *  - الورد: الأسماء من `NAME_KB` (لفظ شمس المعارف وصفحته) — بلا عدد إلا المنصوص
 *  - المأثور: أدعية الأبواب بمخرّجها (requests.ts) + `TOPIC_MAATHUR`
 *  - الدعاء: صياغة التطبيق (`CAT_PETITION` + فقرات الموضوعات) موسوم «دعاء مصاغ»
 *  - التوقيت والطريقة: من محرك الأعمال (`Work`) والساعة الكوكبية المحسوبة
 *  - التخصيص: تركيبات الأسماء الموافقة لعدد اسمك (من ملفك فقط) التي فيها اسم من أسماء الغرض
 */
import { CATEGORY, classify, normalizeAr, type CategoryId } from './requests';
import { CAT_PETITION } from './duaEngine';
import { NAME_KB, type NameEntry, type TopicId } from './nameKB';
import { kashfForTopics, type KashfHourDua } from './kashf';
import { CONSENT_RULE } from './attraction';
import { abjadValue, type AbjadOptions } from './abjad';
import { nameMatches } from './nameMatch';
import { personAim, type PersonAim } from './personAim';
import { checkGrid, nameShapes } from './naqsh';

export type ExecStatus = 'maathur' | 'heritage' | 'calc' | 'composed';
export const EXEC_STATUS: Record<ExecStatus, string> = {
  maathur: 'مأثور', heritage: 'نص تراثي', calc: 'توافق حسابي', composed: 'دعاء مصاغ'
};

/** موضوعات لا باب لها في requests.ts، تُفهم من ألفاظ الطلب */
export const TOPIC_KEYS: Record<'truth' | 'ease' | 'calm' | 'decision', { title: string; keys: RegExp }> = {
  truth: { title: 'إظهار الحقيقة', keys: /الحقيقه|الحق يظهر|يظهر الحق|تظهر|انكشاف|كشف الحقيقه|براءتي|براءه|اثبات/ },
  ease: { title: 'تيسير الأمر وقضاء الحاجة', keys: /تيسير|تتيسر|ييسر|يسر|قضاء|تنقضي|حاجه|حاجتي|تسهيل|تسهل/ },
  calm: { title: 'السكينة والثبات والثقة', keys: /سكينه|طمانينه|ثبات|الثقه بالنفس|ثقه|قلق|خوف|خائف|توتر|هم |همي|حزن|ضيق/ },
  decision: { title: 'اتخاذ القرار', keys: /قرار|استخاره|اختار|اختيار|محتار|حيره|اقرر/ }
};

const TOPIC_PETITION: Record<'truth' | 'ease' | 'calm' | 'decision', string> = {
  truth: 'وأظهر الحق وأعنّي على إظهاره بالصدق والبيّنة، ولا تجعلني أظلم أحداً ولا أتهم بغير علم.',
  ease: 'ويسّر لي أمري، واقضِ حاجتي بما تعلم أنه خير لي في ديني ودنياي.',
  calm: 'وأنزل على قلبي السكينة، وثبّتني، واجعل ثقتي بك لا بنفسي.',
  decision: 'واهدني لأرشد أمري، واختر لي ولا تخيّرني، وارزقني الرضا بما تقضي.'
};

const TOPIC_MAATHUR: Record<'truth' | 'ease' | 'calm' | 'decision', { text: string; source: string }[]> = {
  truth: [{ text: 'اللهم ربَّ جبرائيل وميكائيل وإسرافيل… اهدني لما اختُلف فيه من الحق بإذنك', source: 'مسلم 770 (من دعاء النبي ﷺ في قيام الليل)' }],
  ease: [{ text: 'اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحزن إذا شئت سهلاً', source: 'ابن حبان 974 (صححه المحققون)' }],
  calm: [{ text: 'لا إله إلا أنت سبحانك إني كنت من الظالمين', source: 'الترمذي 3505 (دعوة ذي النون)' }],
  decision: [{ text: 'دعاء الاستخارة بعد ركعتين من غير الفريضة: «اللهم إني أستخيرك بعلمك…»', source: 'البخاري 1162' }]
};

const TOPIC_STEPS: Record<'truth' | 'ease' | 'calm' | 'decision', string[]> = {
  truth: ['اكتب الوقائع بتواريخها كما حدثت دون تفسير', 'احفظ الأدلة (رسائل، مستندات، شهود) في مكان آمن', 'اعرضها على الجهة المختصة أو من يحكم بينكما'],
  ease: ['حدد الحاجة في جملة واحدة وما الخطوة التالية فيها', 'نفّذ أصغر خطوة اليوم واكتب موعد التي بعدها'],
  calm: ['تنفس ببطء (شهيق 4 ثوانٍ، زفير 6) خمس مرات', 'سمِّ ما تشعر به بكلمة واحدة', 'اكتب ما بيدك أن تفعله غداً وما ليس بيدك'],
  decision: ['اكتب الخيارين ومزايا كل منهما وعيوبه', 'استشر شخصاً تثق بعلمه', 'صلِّ الاستخارة ثم امضِ فيما تيسّر']
};

export type XTopic = keyof typeof TOPIC_KEYS;

export interface ExecInput {
  text: string;
  personName?: string;
  profileName?: string;
  abjad?: AbjadOptions;
  /** الباب الذي اختاره محرك الأعمال (إن وُجد) */
  category?: CategoryId | null;
}

export interface WirdItem { entry: NameEntry; ya: string; value: number }
export interface ExecCard {
  understood: string;
  cats: CategoryId[];
  topics: XTopic[];
  wird: WirdItem[];
  maathur: { text: string; source: string }[];
  dua: string;
  /** عدد التلاوة الموثق إن وجد، وإلا «غير محدد» */
  count: string;
  /** أدعية الساعات من «كشف الأسرار» المطابقة للغرض */
  hourDuas: KashfHourDua[];
  methods: { name: string; page: string; text: string; count: string | null; time: string | null; via?: string; note?: string }[];
  steps: string[];
  guard: string | null;
  personal: { names: string[]; total: number }[];
  sources: string[];
  status: ExecStatus[];
  excluded: string[];
  caution: string | null;
  aim: PersonAim | null;
  /** الحسابات العددية والحرفية الموافقة — حساب يُعرض، لا دليل على رغبة أحد */
  calc: { label: string; value: string; note?: string }[];
}

export function detectTopics(text: string): XTopic[] {
  const t = ` ${normalizeAr(text)} `;
  return (Object.keys(TOPIC_KEYS) as XTopic[]).filter((k) => TOPIC_KEYS[k].keys.test(t));
}

const LOVE: CategoryId[] = ['love', 'intimacy', 'reconcile'];

export function execCard(inp: ExecInput): ExecCard {
  // الغرض الدقيق في طلبات الأشخاص يقدَّم على الكلمات الظاهرة (personAim.ts)
  const aim = personAim(inp.text, inp.personName);
  const cls = classify(inp.text).categories;
  const cats = aim ? aim.cats : Array.from(new Set([...(inp.category ? [inp.category] : []), ...cls])).slice(0, 3);
  const topics = aim ? detectTopics(inp.text).filter((x) => x === 'ease' || x === 'truth') : detectTopics(inp.text);
  const want: TopicId[] = Array.from(new Set([...(aim?.topics ?? []), ...cats, ...topics]));
  // الأسماء: ما يذكر النص غرضه، مرتبة بأول موضوع يطابقها
  const ranked = NAME_KB
    .map((e) => ({ e, r: Math.min(...e.topics.map((t) => { const i = want.indexOf(t); return i < 0 ? 99 : i; })) }))
    .filter((x) => x.r < 99)
    .sort((a, b) => a.r - b.r || (b.e.method ? 1 : 0) - (a.e.method ? 1 : 0));
  const wird = ranked.slice(0, 4).map(({ e }) => ({ entry: e, ya: `يا ${e.name}`, value: abjadValue(e.name, inp.abjad) }));
  const methods = ranked.filter((x) => x.e.method).slice(0, 2).map(({ e }) => ({ name: e.name, page: e.page, ...e.method! }));

  const maathur = [
    ...(aim?.maathur ?? []),
    ...cats.flatMap((c) => CATEGORY[c].duas.slice(0, aim ? 1 : 2)),
    ...topics.flatMap((t) => TOPIC_MAATHUR[t])
  ].filter((d, i, l) => l.findIndex((x) => x.text === d.text || x.source === d.source) === i).slice(0, 4);

  const isLove = cats.some((c) => LOVE.includes(c));
  const isRights = cats.includes('rights') || topics.includes('truth');
  const names = wird.map((w) => w.ya).join(' ');
  const parts = aim ? [aim.petition, ...topics.map((t) => TOPIC_PETITION[t])] : [
    ...cats.map((c) => CAT_PETITION[c]),
    ...topics.map((t) => TOPIC_PETITION[t])
  ];
  if (!aim && isLove && inp.personName) parts.push(`واكتب بيني وبين ${inp.personName} ما فيه الخير لنا، برضانا معاً وفيما يرضيك، واصرف عنّا ما لا خير فيه.`);
  if (!aim && isRights) parts.push('وردّ المظالم إلى أهلها بعدلك، واهدِ من ظلمني إلى ردّ الحق، ولا تجعلني ظالماً لأحد.');
  const dua = `اللهم ${names ? names + '، ' : ''}${Array.from(new Set(parts)).join(' ').replace(/^اللهم /, '') || 'اقضِ حاجتي بما تعلم أنه خير لي.'} وصلِّ اللهم وسلم على سيدنا محمد وعلى آله وصحبه.`;

  // دعاء الساعة من كشف الأسرار: ما يذكر عدداً أولاً، ثم الأقرب لأول موضوع
  const hourDuas = kashfForTopics(want)
    .map((d) => ({ d, r: Math.min(...d.topics.map((t) => { const i = want.indexOf(t); return i < 0 ? 99 : i; })) }))
    .sort((a, b) => a.r - b.r || (b.d.count ? 1 : 0) - (a.d.count ? 1 : 0)).slice(0, 2).map((x) => x.d);
  const counted = methods.find((m) => m.count);
  const count = counted
    ? `${counted.count} — ${counted.time ?? ''} (شمس المعارف ص${counted.page}${counted.via ? `، عن ${counted.via}` : ''})`
    : 'غير محدد للأسماء: النص يقول «من أكثر من ذكره» بلا عدد؛ والأذكار المأثورة بأعدادها الواردة فقط.';
  const hc = hourDuas.filter((d) => d.count).map((d) => `${d.count} مرة لدعاء ${d.stated} (${d.prep ?? ''}؛ كشف الأسرار ج3 ص${d.page})`);
  const countAll = hc.length ? `${count} · ${hc.join(' · ')}` : count;

  // الجماع بلا ذكر مشكلة صحية: لا تُعرض نصائح الضعف الجنسي ولا تنبيهه الطبي
  const healthAsk = /ضعف|انتصاب|قذف|سرع|مد[ةه]|عجز|برود|قو[ةه]|تكرار|حيوي|فحول|باه|منشط/.test(inp.text);
  const intimacyOnly = cats.includes('intimacy') && !healthAsk;
  const steps = aim ? [...aim.steps] : [
    ...(intimacyOnly ? ['قل عند البدء: «بسم الله، اللهم جنّبنا الشيطان، وجنّب الشيطان ما رزقتنا»', 'اسأل زوجتك برفق عن رغبتها ووقتها، واقبل جوابها', 'تقليل القلق بالتنفس البطيء والحديث الصريح مع الزوجة'] : []),
    ...cats.filter((c) => !(intimacyOnly && c === 'intimacy')).flatMap((c) => CATEGORY[c].practice.slice(0, 2)),
    ...topics.flatMap((t) => TOPIC_STEPS[t].slice(0, 2))
  ];
  if (!aim && isLove && !intimacyOnly) steps.unshift('بادر أنت بتواصل محترم وواضح، واقبل ردّ الطرف الآخر أياً كان');
  if (!aim && isRights) steps.unshift('وثّق حقك كتابةً (التواريخ، المبالغ، الرسائل) واطلبه بالطرق النظامية');

  let personal: ExecCard['personal'] = [];
  if (inp.profileName) {
    const target = abjadValue(inp.profileName, inp.abjad);
    if (target > 0) {
      const own = new Set(ranked.map((x) => x.e.name));
      const m = nameMatches(target, inp.abjad, 400);
      personal = [...m.singles, ...m.pairs, ...m.triples].filter((c) => c.names.some((n) => own.has(n))).slice(0, 3).map((c) => ({ names: c.names, total: c.total }));
    }
  }

  const status: ExecStatus[] = ['composed'];
  if (maathur.length) status.unshift('maathur');
  if (wird.length || hourDuas.length) status.splice(status.length - 1, 0, 'heritage');
  if (personal.length) status.splice(status.length - 1, 0, 'calc');

  const sources = Array.from(new Set([
    ...wird.map((w) => `شمس المعارف الكبرى ص${w.entry.page} («${w.entry.name}»)`),
    ...maathur.map((d) => d.source),
    ...hourDuas.map((d) => `المنذري، كشف الأسرار المخفية ج3 ص${d.page}`)
  ]));
  const understood = aim ? aim.title : [...cats.map((c) => CATEGORY[c].title), ...topics.map((t) => TOPIC_KEYS[t].title)].join(' · ') || 'غرض عام (لم يتحدد باب)';
  const guard = isLove ? CONSENT_RULE
    : isRights ? 'لا تُستعمل الحسابات لإثبات أن شخصاً ظالم أو مذنب، ولا يُحوَّل الطلب إلى إيذاء أو انتقام؛ المطلوب العدل وردّ الحق بالطرق المشروعة.'
    : null;
  return {
    understood, cats, topics, wird, maathur, dua, count: countAll, methods, hourDuas, steps: Array.from(new Set(steps)).slice(0, aim ? 5 : 4), guard, aim, calc: calcRows(inp, wird), personal, sources, status,
    excluded: ranked.slice(0, 4).filter((x) => x.e.excluded).map((x) => `«${x.e.name}» ص${x.e.page}: ${x.e.excluded}`),
    caution: cats[0] && !(intimacyOnly && cats[0] === 'intimacy') ? CATEGORY[cats[0]].caution ?? null : null
  };
}

/** الجُمَّل والوفق والكسر وحروف الاسم بشرح المؤلف — كلها تتبع العدد (القاعدة 23) ولا تُعدّ أدلة مستقلة */
function calcRows(inp: ExecInput, wird: WirdItem[]): ExecCard['calc'] {
  const rows: ExecCard['calc'] = [];
  const mine = inp.profileName ? abjadValue(inp.profileName, inp.abjad) : 0;
  const other = inp.personName ? abjadValue(inp.personName, inp.abjad) : 0;
  if (mine) rows.push({ label: 'قيمة اسمك', value: String(mine) });
  if (other) rows.push({ label: `قيمة «${inp.personName}»`, value: String(other), note: 'حساب للاسم فقط؛ لا يدل على رغبة صاحب الاسم ولا على ما في قلبه.' });
  if (mine && other) rows.push({ label: 'مجموع الاسمين والفرق', value: `${mine + other} · ${Math.abs(mine - other)}`, note: 'حساب فقط: لا نص يجعل المجموع أو الفرق دليلاً على رغبة أحد أو موافقته (القاعدة 11).' });
  const w = wird[0];
  if (w) {
    const sh = nameShapes(w.entry.name, inp.abjad, 4);
    const g = sh.grids.find((x) => x.kind === 'numbers');
    rows.push({ label: `«${w.ya}»`, value: `${w.value}${g ? ` · وفقه المربع: كل صف وعمود وقطر = ${w.value}${checkGrid(g).ok ? ' (متحقق)' : ''}` : ''}${sh.grids.some((x) => x.kind === 'letters') ? ' · ومربع حروفه على نمط ص189' : ''}`, note: 'الوفق والكسر يتبعان العدد وعدد الحروف رياضياً؛ تراهما مرسومَين في «أعمالي» و«وردي ← الأوفاق».' });
    for (const x of wird) if (x.entry.letters) rows.push({ label: `حروف «${x.entry.name}»`, value: x.entry.letters, note: 'شرح المؤلف لحروف هذا الاسم وحده؛ لا يُقاس عليه غيره.' });
  }
  return rows;
}
