// «قانون الجذب والنية» — وحدة مستقلة تفصل بين ثلاثة أشياء لا تُخلط:
// (أ) قانون الجذب بوصفه معتقداً شائعاً (لا دليل علمي على أن الفكر يجذب الأحداث أو الأشخاص)،
// (ب) أساليب نفسية مدروسة يمكن تقييمها (النية المحددة، التباين الذهني، نوايا التنفيذ، التصور العملي، تأكيد القيم، تنظيم المشاعر، المتابعة)،
// (ج) نصوص دينية في حسن الظن والأخذ بالأسباب، بمخرّجها.
// لا عبارة تأكيدية عن إرادة شخص آخر، ولا وعد بنتيجة. الخطوات قابلة للتنفيذ وتُتابع يومياً.
import type { CategoryId } from './requests';

export type TechKind = 'evidence' | 'belief' | 'religious';
export const KIND_LABEL: Record<TechKind, string> = { evidence: 'أسلوب نفسي مدروس', belief: 'معتقد شائع غير مثبت', religious: 'نص ديني' };

export interface Technique { id: string; title: string; kind: TechKind; what: string; how: string[]; evidence: string; caution?: string }

export const BELIEF: Technique = {
  id: 'loa', title: 'قانون الجذب (المعتقد)', kind: 'belief',
  what: 'فكرة شاعت من حركة «الفكر الجديد» في القرن التاسع عشر، ثم انتشرت بكتاب وفيلم «السر» (2006): أن الأفكار والمشاعر «تجذب» ما يشابهها من أحداث وأشخاص.',
  how: ['لا يُستعمل في التطبيق بوصفه سبباً للنتائج.'],
  evidence: 'لا توجد دراسة محكمة تثبت أن التفكير وحده يغيّر الأحداث الخارجية أو مشاعر شخص آخر. ما يثبت أثره هو ما يغيّره التفكير في سلوكك أنت (الانتباه، المثابرة، المبادرة، طريقة التواصل) — وهذه هي الأساليب المعروضة أدناه.',
  caution: 'التخيل الإيجابي وحده للنتيجة المرجوّة ارتبط في دراسات بانخفاض الجهد والإنجاز (Oettingen & Mayer, 2002؛ Kappes & Oettingen, 2011)، فلا يُكتفى به.'
};

export const TECHNIQUES: Technique[] = [
  {
    id: 'woop', title: 'النية المحددة: التباين الذهني (WOOP)', kind: 'evidence',
    what: 'تحديد الرغبة، ثم تخيل أفضل نتيجة، ثم تخيل العائق الداخلي الحقيقي، ثم خطة «إذا… فإن…».',
    how: ['الرغبة (Wish): جملة واحدة ممكنة وتحت سيطرتك خلال مدة محددة.', 'النتيجة (Outcome): أفضل ما سيحدث لو تحققت — تخيّلها دقيقة.', 'العائق (Obstacle): ما الذي فيك أنت يمنعك؟ (خوف، تسويف، عادة).', 'الخطة (Plan): «إذا ظهر [العائق] فسأفعل [فعل محدد]».'],
    evidence: 'Oettingen, Pak & Schnetter (2001), Journal of Personality and Social Psychology 80(5):736–753؛ والتخيل الإيجابي المجرد: Oettingen & Mayer (2002), JPSP 83(5):1198–1212.'
  },
  {
    id: 'ifthen', title: 'نوايا التنفيذ «إذا… فإن…»', kind: 'evidence',
    what: 'ربط الفعل بوقت أو موقف محدد بدل النية العامة.',
    how: ['اكتب: «إذا كانت الساعة [وقت] و[مكان] فسأفعل [خطوة صغيرة]».', 'اجعل الخطوة تستغرق أقل من 15 دقيقة.'],
    evidence: 'Gollwitzer (1999), American Psychologist 54(7):493–503؛ تحليل تجميعي: Gollwitzer & Sheeran (2006), Advances in Experimental Social Psychology 38:69–119.'
  },
  {
    id: 'process', title: 'التصور الذهني العملي (تصوّر الطريق لا النتيجة فقط)', kind: 'evidence',
    what: 'تتخيل نفسك تنفّذ الخطوات: أين، متى، ماذا تقول، كيف تتصرف إن جاء ردّ غير متوقع.',
    how: ['اجلس مرتاحاً وتنفّس ببطء دقيقة.', 'تخيّل الموقف خطوة خطوة بصيغة المتكلم، بالمكان والوقت والكلمات.', 'تخيّل عقبة محتملة وكيف تتعامل معها بهدوء.', 'اختم بخطوة واحدة ستفعلها اليوم.'],
    evidence: 'Taylor, Pham, Rivkin & Armor (1998), American Psychologist 53(4):429–439 — تصوّر العملية أفاد أكثر من تصوّر النتيجة وحدها.',
    caution: 'تخيّل سلوكك أنت، لا سلوك الشخص الآخر ولا ردّه.'
  },
  {
    id: 'values', title: 'العبارات التأكيدية: تأكيد القيم', kind: 'evidence',
    what: 'تكتب عن قيمة تهمك (الصدق، الأسرة، الإيمان، الإتقان) ولماذا تهمك، بدل ترديد جمل مبالغ فيها.',
    how: ['اختر قيمة واحدة من قيمك.', 'اكتب 3–5 جمل عن موقف عشت فيه هذه القيمة.', 'صُغ عبارة واقعية بصيغة الفعل: «أنا أتعلم…»، «أنا أبادر…».'],
    evidence: 'Cohen & Sherman (2014), Annual Review of Psychology 65:333–371.',
    caution: 'العبارات المبالغة («أنا الأفضل») قد تُسوء شعور من ثقته منخفضة: Wood, Perunovic & Lee (2009), Psychological Science 20(7):860–866.'
  },
  {
    id: 'mastery', title: 'تنمية الثقة بالنفس بالإنجاز المتدرج', kind: 'evidence',
    what: 'الثقة تُبنى من تجارب نجاح صغيرة متكررة أكثر مما تُبنى من الكلام.',
    how: ['قسّم الهدف إلى درجات صغيرة.', 'نفّذ درجة يومياً وسجّلها.', 'لاحظ ما تعلمته، لا النتيجة فقط.'],
    evidence: 'Bandura (1977), Psychological Review 84(2):191–215 (الكفاءة الذاتية: خبرات الإتقان أقوى مصادرها).'
  },
  {
    id: 'emotion', title: 'تنظيم المشاعر', kind: 'evidence',
    what: 'تسمية الشعور، وإعادة التقييم، والتنفس البطيء قبل المواقف المهمة.',
    how: ['سمِّ الشعور بكلمة واحدة: «أنا قلق»، «أنا متحمس».', 'أعد التقييم: «هذا موقف أتعلم منه، والرفض ممكن ولا يلغي قيمتي».', 'تنفّس: شهيق 4 ثوانٍ، زفير 6 ثوانٍ، لمدة دقيقتين.'],
    evidence: 'تسمية الشعور: Lieberman وآخرون (2007), Psychological Science 18(5):421–428؛ إعادة التقييم: Gross (2002), Psychophysiology 39(3):281–291؛ التنفس البطيء: مراجعة Zaccaro وآخرين (2018), Frontiers in Human Neuroscience 12:353.'
  },
  {
    id: 'communication', title: 'التواصل والحضور الشخصي', kind: 'evidence',
    what: 'الإصغاء، وبداية هادئة للحديث، والطلب الواضح، واحترام الرفض.',
    how: ['أصغِ أكثر مما تتكلم، وأعد صياغة ما فهمته: «تقصد أن…؟».', 'ابدأ بلطف وبصيغة «أنا أشعر/أحتاج» لا «أنت دائماً».', 'اطلب ما تريد بوضوح وبجملة واحدة.', 'اقبل «لا» دون إلحاح ولا ضغط.', 'الحضور: هندام مرتب، نظرة هادئة، كلام أبطأ قليلاً.'],
    evidence: 'بداية الحديث بلطف تنبأت بنتائج أفضل في العلاقات: Gottman, Coan, Carrere & Swanson (1998), Journal of Marriage and the Family 60(1):5–22.'
  },
  {
    id: 'tracking', title: 'المتابعة اليومية', kind: 'evidence',
    what: 'تسجيل الخطوة المنفذة يومياً.',
    how: ['سجّل في «سجل النية» كل يوم: الخطوة، هل نُفّذت، والمزاج قبل وبعد.', 'راجع الأسبوع: ما الذي نجح؟ ما الذي أغيّره؟'],
    evidence: 'تحليل تجميعي: Harkin وآخرون (2016), Psychological Bulletin 142(2):198–229 — متابعة التقدم تزيد احتمال بلوغ الهدف، خاصة حين تُسجَّل.'
  },
  {
    id: 'husn', title: 'حسن الظن بالله مع الأخذ بالأسباب', kind: 'religious',
    what: 'الرجاء والتفاؤل مع العمل والتوكل، لا التمني المجرد.',
    how: ['«أنا عند ظن عبدي بي» — البخاري (7405) ومسلم (2675).', '«اعقلها وتوكل» — الترمذي (2517)، وحسّنه الألباني.'],
    evidence: 'نص ديني بمخرّجه؛ لا يُستدل به على أن التفكير يجذب حدثاً معيناً.'
  }
];
export const TECH = Object.fromEntries([BELIEF, ...TECHNIQUES].map((t) => [t.id, t])) as Record<string, Technique>;

export type PurposeGroup = 'relational' | 'intimate' | 'obtain' | 'inner' | 'protect' | 'move';
export const GROUP_OF: Record<CategoryId, PurposeGroup> = {
  love: 'relational', reconcile: 'relational', intimacy: 'intimate',
  wealth: 'obtain', career: 'obtain', negotiate: 'obtain', rights: 'obtain', status: 'obtain',
  presence: 'inner', mind: 'inner', poetry: 'inner', wellbeing: 'inner',
  protection: 'protect', eye: 'protect', travel: 'move'
};

export const CONSENT_RULE = 'شرط لا يسقط: أن يكون الطرفان بالغين، وأن يكون الرضا حراً ومتبادلاً ويمكن سحبه في أي وقت، وفي علاقة مشروعة. لا حساب ولا طلسم ولا تصور يُجبر أحداً على محبة أو جماع، ولا تُستنتج موافقة أحد من اسمه أو تاريخ ميلاده أو ضربة رمل.';

export interface AttractionPlan {
  group: PurposeGroup;
  intention: string; // صياغة النية المقترحة (تحت سيطرتك)
  obstacleHint: string;
  ifThen: string;
  visualization: string[];
  affirmations: string[];
  steps: string[];
  techniques: string[]; // معرّفات TECHNIQUES المرتبة لهذا الغرض
  consent?: string;
  avoid: string; // ما لا يُقال ولماذا
}

const who = (n?: string) => (n?.trim() ? n.trim() : 'الشخص');

export function attractionPlan(cat: CategoryId | undefined, personName?: string): AttractionPlan {
  const g: PurposeGroup = cat ? GROUP_OF[cat] : 'inner';
  const p = who(personName);
  const avoidOther = `لا تُكتب عبارة عن إرادة غيرك مثل «${p} سيحبني» أو «سيوافق»: لا تملكها، وتعلّقك بها يزيد القلق. اكتب عن سلوكك أنت.`;
  switch (g) {
    case 'intimate':
      return {
        group: g, consent: CONSENT_RULE, avoid: avoidOther,
        intention: `أن أكون قريباً ولطيفاً ومبادراً مع ${p} في علاقتنا المشروعة، وأن أعرف رغبته ورضاه بالسؤال لا بالتخمين.`,
        obstacleHint: 'الاستعجال، أو الخجل من الحديث الصريح، أو التوتر، أو التعب.',
        ifThen: `إذا جلسنا وحدنا في المساء فسأبدأ بكلمة طيبة وسؤال عن يومه، وأسأله بوضوح ولطف عن رغبته، وأحترم جوابه.`,
        visualization: ['تخيّل مكاناً مرتباً هادئاً، وأنت مسترخٍ ومتعطّر.', 'تخيّل نفسك تبدأ بالكلام الطيب والملاطفة دون استعجال.', `تخيّل أنك تسأل ${p} عن رغبته وتصغي، وتقبل «ليس الآن» بهدوء ومودة.`],
        affirmations: ['أنا أعبّر عن مودتي بلطف ووضوح.', 'أنا أحترم رغبة شريكي كما أحترم رغبتي.', 'أنا أعتني بصحتي ونشاطي.'],
        steps: ['اهتم بالنوم والرياضة والتغذية؛ ولأي مشكلة صحية جنسية فالمرجع الطبيب.', 'خصص وقتاً للحديث والمودة غير مرتبط بالجماع.', `اسأل ${p} صراحة ولطفاً عن رغبته، واقبل الرفض أو التأجيل دون ضغط ولا عتاب.`, 'قل الدعاء الوارد عند إتيان الأهل (البخاري ومسلم).'],
        techniques: ['communication', 'emotion', 'process', 'woop', 'tracking', 'husn']
      };
    case 'relational':
      return {
        group: g, consent: cat === 'love' ? CONSENT_RULE : undefined, avoid: avoidOther,
        intention: cat === 'reconcile' ? `أن أبادر بالصلح مع ${p} بكلمة طيبة واعتذار عن نصيبي من الخطأ، خلال هذا الأسبوع.` : `أن أكون حاضراً وصادقاً ولطيفاً مع ${p}، وأن أبادر بالتواصل باحترام لقراره.`,
        obstacleHint: 'الخوف من الرفض، أو الكبرياء، أو تفسير صمته تفسيراً سلبياً.',
        ifThen: cat === 'reconcile' ? 'إذا شعرت بالتردد قبل الاتصال فسأتنفس دقيقة ثم أرسل الرسالة التي كتبتها مسبقاً.' : 'إذا لقيته فسأبدأ بالسلام وسؤال صادق عنه، وأصغي أكثر مما أتكلم.',
        visualization: ['تخيّل أين ستلقاه أو كيف ستتصل.', 'تخيّل جملتك الأولى بصوت هادئ.', 'تخيّل ردّاً بارداً، وأنت تبقى لطيفاً وتختم بأدب.'],
        affirmations: ['أنا أبادر بالخير ولا أنتظر.', 'أنا أعبّر عن مشاعري بصدق واحترام.', 'قيمتي لا تتعلق بجواب شخص واحد.'],
        steps: ['اكتب ما تريد قوله في ثلاث جمل.', 'اختر وقتاً مناسباً له لا لك فقط.', 'ابدأ بالسلام والسؤال عنه، ثم قل ما تريد بوضوح.', 'إن لم يتجاوب فاحترم قراره، ولا تكرر الإلحاح.'],
        techniques: ['communication', 'woop', 'emotion', 'process', 'values', 'tracking', 'husn']
      };
    case 'obtain':
      return {
        group: g, avoid: 'لا تُكتب «سيأتيني المال» أو «سأُقبل حتماً»: النتيجة ليست بيدك، والخطوة بيدك.',
        intention: cat === 'career' ? 'أن أقدّم على فرصتين مناسبتين هذا الأسبوع وأجهّز سيرتي الذاتية ومقابلتي.' : cat === 'wealth' ? 'أن أحدد مصدر دخل واحداً أعمل عليه هذا الأسبوع، وأراجع مصروفي.' : 'أن أجهّز طلبي بوضوح وأقدّمه في وقت مناسب.',
        obstacleHint: 'التسويف، أو الخوف من الرفض، أو عدم وضوح الطلب.',
        ifThen: 'إذا كانت الساعة التاسعة صباحاً فسأعمل 25 دقيقة على الخطوة الأولى قبل أي شيء آخر.',
        visualization: ['تخيّل المكان الذي ستعمل فيه على الخطوة.', 'تخيّل نفسك تنجز الجزء الأول بتركيز.', 'تخيّل ردّاً سلبياً، وأنت تسجّل ما تتعلمه وتنتقل للفرصة التالية.'],
        affirmations: ['أنا أتقن عملي وأتعلم كل يوم.', 'أنا أطلب ما أحتاجه بوضوح وأدب.', 'الرفض معلومة لا حكم عليّ.'],
        steps: ['حدّد الهدف برقم أو تاريخ.', 'قسّمه إلى خطوة يومية لا تتجاوز 25 دقيقة.', 'نفّذ الخطوة الأولى اليوم.', 'سجّل التقدم وراجعه أسبوعياً.'],
        techniques: ['woop', 'ifthen', 'process', 'mastery', 'tracking', 'husn']
      };
    case 'protect':
      return {
        group: g, avoid: 'لا تُكتب عبارات عن أذى الآخرين أو عن «إبطال» شيء فيهم؛ ولا تشخيص ولا اتهام.',
        intention: 'أن أحافظ على أذكار الصباح والمساء وأهدأ قبل المواقف الصعبة.',
        obstacleHint: 'القلق والتفكير المتكرر في الآخرين.',
        ifThen: 'إذا بدأ القلق فسأسمّي شعوري وأتنفّس دقيقتين ثم أقرأ المعوذات.',
        visualization: ['تخيّل نفسك هادئاً في الموقف الذي يقلقك.', 'تخيّل كيف ترد بثبات واحترام.'],
        affirmations: ['أنا أتوكل على الله وأعمل بالأسباب.', 'أنا أستطيع تهدئة نفسي.'],
        steps: ['أذكار الصباح والمساء (صفحة أذكاري).', 'دوّن مصدر القلق بجملة واحدة وخطوة واحدة حياله.', 'عند استمرار القلق أو الأعراض: مختص نفسي أو طبيب.'],
        techniques: ['emotion', 'ifthen', 'tracking', 'husn']
      };
    case 'move':
      return {
        group: g, avoid: 'لا تُعلَّق سلامة السفر بحساب؛ خذ بالأسباب.',
        intention: 'أن أجهّز سفري بقائمة وموعد وبديل.',
        obstacleHint: 'التأجيل ونسيان التفاصيل.',
        ifThen: 'إذا انتهيت من عملي اليوم فسأكتب قائمة السفر وأحجز.',
        visualization: ['تخيّل يوم السفر من الاستيقاظ إلى الوصول خطوة خطوة.'],
        affirmations: ['أنا أخطط بهدوء وأستعد جيداً.'],
        steps: ['قائمة الأوراق والأغراض.', 'الحجز والموعد والبديل.', 'دعاء السفر (مسلم).'],
        techniques: ['ifthen', 'process', 'tracking', 'husn']
      };
    default:
      return {
        group: 'inner', avoid: 'لا تُكتب عبارات مبالغة غير واقعية؛ اكتب ما تفعله.',
        intention: cat === 'presence' ? 'أن أتدرب على الحضور والثقة في موقف اجتماعي واحد يومياً هذا الأسبوع.' : 'أن أعمل على هدفي 25 دقيقة يومياً هذا الأسبوع.',
        obstacleHint: 'الخجل، أو المقارنة بالآخرين، أو التسويف.',
        ifThen: 'إذا دخلت مجلساً فسأسلّم وأبدأ بسؤال واحد لشخص، وأصغي لجوابه.',
        visualization: ['تخيّل الموقف بالمكان والناس.', 'تخيّل وقفتك ونبرة صوتك الهادئة.', 'تخيّل لحظة ارتباك وأنت تتجاوزها بابتسامة.'],
        affirmations: ['أنا أتدرّب وأتحسّن.', 'أنا أهتم بالناس فيهتمون بالحديث معي.', 'أنا أقبل نفسي وأعمل على نفسي.'],
        steps: ['اختر موقفاً واحداً للتدريب يومياً.', 'هندام مرتب، ونوم كافٍ، ورياضة.', 'سجّل الموقف وما تعلمته.'],
        techniques: ['values', 'mastery', 'emotion', 'communication', 'process', 'tracking', 'husn']
      };
  }
}

/** عبارة تأكيدية تخص إرادة غيرك تُرفض وتُقترح بديلتها */
export function checkAffirmation(text: string): { ok: boolean; reason?: string } {
  const t = text.replace(/[\u064B-\u065F]/g, '');
  if (/(سيحب|ستحب|يحبني|تحبني|سيوافق|ستوافق|سيتصل|ستتصل|يرجع لي|ترجع لي|سيعود|ستعود|يتزوجني|تتزوجني|يخضع|تخضع|سيأتي إلي|ستأتي إلي)/.test(t))
    return { ok: false, reason: 'العبارة عن إرادة شخص آخر؛ اكتبها عن سلوكك أنت (مثل: «أنا أبادر بلطف وأحترم قراره»).' };
  if (/(حتما|بالتأكيد|مضمون|لا محالة|١٠٠|100)/.test(t)) return { ok: false, reason: 'العبارة تعد بنتيجة مضمونة؛ اجعلها عن الفعل لا عن النتيجة.' };
  return { ok: true };
}

/** إحصاء وصفي للسجل */
export interface IntentionLike { date: string; done: boolean; visualized?: boolean; moodBefore?: number; moodAfter?: number }
export function journalStats(list: IntentionLike[], today: string, addDays: (d: string, n: number) => string) {
  const days = new Set(list.map((x) => x.date));
  let streak = 0;
  for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
  const last7 = list.filter((x) => x.date > addDays(today, -7));
  const moods = list.filter((x) => x.moodBefore != null && x.moodAfter != null);
  return {
    total: list.length, streak,
    done7: last7.filter((x) => x.done).length, entries7: last7.length,
    visualized7: last7.filter((x) => x.visualized).length,
    moodDelta: moods.length ? Math.round((moods.reduce((a, x) => a + (x.moodAfter! - x.moodBefore!), 0) / moods.length) * 10) / 10 : null,
    moodN: moods.length
  };
}
