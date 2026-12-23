// الأذكار الثابتة في القرآن والسنة، مع مصادرها. الأعداد هي الواردة في النص فقط.
export type AdhkarGroup = 'protect' | 'relief' | 'daily';

export interface Dhikr {
  id: string;
  group: AdhkarGroup;
  text: string;
  target: number; // العدد الوارد (1 = مرة)
  when: string;
  source: string;
  virtue: string;
}

export const ADHKAR_GROUPS: { id: AdhkarGroup; label: string; hint: string }[] = [
  { id: 'protect', label: 'التحصين', hint: 'صباحاً ومساءً وقبل النوم' },
  { id: 'relief', label: 'رفع الهم والظلم', hint: 'عند الضيق، وفي الأوقات الفاضلة' },
  { id: 'daily', label: 'الورد اليومي', hint: 'في أي وقت من اليوم' }
];

export const ADHKAR: Dhikr[] = [
  {
    id: 'kursi', group: 'protect', target: 1, when: 'بعد كل صلاة وقبل النوم',
    text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    source: 'البقرة: 255 — والحديث في البخاري 2311', virtue: 'لا يزال عليك من الله حافظ، ولا يقربك شيطان حتى تصبح'
  },
  {
    id: 'muawwidhat', group: 'protect', target: 3, when: 'صباحاً ومساءً',
    text: 'قراءة سور: الإخلاص، والفلق، والناس', source: 'أبو داود 5082، الترمذي 3575', virtue: '«تكفيك من كل شيء»'
  },
  {
    id: 'bismillah', group: 'protect', target: 3, when: 'صباحاً ومساءً',
    text: 'بسم الله الذي لا يضرّ مع اسمه شيء في الأرض ولا في السماء، وهو السميع العليم', source: 'أبو داود 5088، الترمذي 3388', virtue: 'لم يضره شيء'
  },
  {
    id: 'kalimat', group: 'protect', target: 3, when: 'مساءً وعند نزول مكان',
    text: 'أعوذ بكلمات الله التامّات من شرّ ما خلق', source: 'مسلم 2708', virtue: 'لم يضره شيء حتى يرتحل من منزله ذلك'
  },
  {
    id: 'dhannun', group: 'relief', target: 1, when: 'عند الكرب',
    text: 'لا إله إلا أنت سبحانك إني كنت من الظالمين', source: 'الترمذي 3505', virtue: '«لم يدعُ بها رجل مسلم في شيء قط إلا استجاب الله له»'
  },
  {
    id: 'hasbuna', group: 'relief', target: 1, when: 'عند الخوف من الناس',
    text: 'حسبنا الله ونعم الوكيل', source: 'البخاري 4563', virtue: 'قالها إبراهيم حين أُلقي في النار، ومحمد ﷺ حين قيل له: إن الناس قد جمعوا لكم'
  },
  {
    id: 'nuhur', group: 'relief', target: 1, when: 'عند الخوف من قوم',
    text: 'اللهم إنا نجعلك في نحورهم، ونعوذ بك من شرورهم', source: 'أبو داود 1537', virtue: 'كان النبي ﷺ يقوله إذا خاف قوماً'
  },
  {
    id: 'ikfinihim', group: 'relief', target: 1, when: 'عند الظلم',
    text: 'اللهم اكفنيهم بما شئت', source: 'مسلم 3005', virtue: 'دعاء الغلام في قصة أصحاب الأخدود'
  },
  {
    id: 'hamm', group: 'relief', target: 1, when: 'صباحاً ومساءً',
    text: 'اللهم إني أعوذ بك من الهمّ والحزن، والعجز والكسل، والبخل والجبن، وضَلَع الدَّين وغلبة الرجال', source: 'البخاري 6369', virtue: 'كان النبي ﷺ يكثر منه'
  },
  {
    id: 'hawqala', group: 'relief', target: 10, when: 'في أي وقت',
    text: 'لا حول ولا قوة إلا بالله', source: 'البخاري 4205، مسلم 2704', virtue: '«كنز من كنوز الجنة»'
  },
  {
    id: 'sayyid', group: 'daily', target: 1, when: 'صباحاً ومساءً',
    text: 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شرّ ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت',
    source: 'البخاري 6306', virtue: 'سيد الاستغفار: من قاله موقناً به فمات من يومه دخل الجنة'
  },
  {
    id: 'subhan', group: 'daily', target: 100, when: 'في اليوم',
    text: 'سبحان الله وبحمده', source: 'البخاري 6405، مسلم 2691', virtue: 'حُطّت خطاياه وإن كانت مثل زبد البحر'
  },
  {
    id: 'tahlil', group: 'daily', target: 100, when: 'في اليوم',
    text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير', source: 'البخاري 3293، مسلم 2691', virtue: 'كانت له عدل عشر رقاب، وحرزاً من الشيطان يومه ذلك حتى يمسي'
  },
  {
    id: 'istighfar', group: 'daily', target: 100, when: 'في اليوم',
    text: 'أستغفر الله وأتوب إليه', source: 'مسلم 2702', virtue: '«إني لأستغفر الله في اليوم مائة مرة»'
  },
  {
    id: 'salah', group: 'daily', target: 10, when: 'في اليوم، ويُكثر منها يوم الجمعة',
    text: 'اللهم صلِّ وسلّم على نبينا محمد', source: 'مسلم 408', virtue: '«من صلى عليّ واحدة صلى الله عليه بها عشراً»'
  }
];

export function dayProgress(counts: Record<string, number>) {
  const done = ADHKAR.filter((d) => (counts[d.id] ?? 0) >= d.target).length;
  return { done, total: ADHKAR.length, pct: Math.round((done / ADHKAR.length) * 100) };
}

const active = (c: Record<string, number>) => Object.values(c).some((v) => v > 0);
/** عدد الأيام المتتالية التي ذُكر فيها شيء من الورد (حتى اليوم أو أمس) */
export function adhkarStreak(days: { date: string; counts: Record<string, number> }[], today: string, addDays: (iso: string, n: number) => string) {
  const map = new Map(days.map((d) => [d.date, d.counts]));
  let n = 0;
  let d = map.has(today) && active(map.get(today)!) ? today : addDays(today, -1);
  while (map.has(d) && active(map.get(d)!)) { n++; d = addDays(d, -1); }
  return n;
}
