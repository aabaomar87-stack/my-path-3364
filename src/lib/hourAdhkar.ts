// «أذكار الساعة»: ما يناسب الساعة الكوكبية الحالية، بثلاث طبقات منفصلة لا تُخلط:
// (١) أذكار الوقت نفسه (الصباح، المساء، الثلث الأخير، آخر ساعة الجمعة…) — ثابتة بالنص لأجل الوقت؛
// (٢) أدعية الأغراض التي ينسبها أهل الأحكام إلى كوكب الساعة — الدعاء ثابت بمخرّجه للغرض، والربط بالكوكب اصطلاح فلكي لا نص شرعي؛
// (٣) تصريح: لا نص ثابت يخص كوكباً أو ساعة كوكبية بذكر أو عدد، ولا تُعرض «مناجاة الكواكب» (خطاب لغير الله في غاية الحكيم وغيره).
// الأعداد هي الواردة في النص فقط.
import { ADHKAR, type Dhikr } from './adhkar';
import { CATEGORIES, type Category, type Dua } from './requests';
import type { Moment, MomentId } from './mytimes';
import type { Planet } from './jafr';

export type TimeSlot = 'morning' | 'evening' | 'night' | 'lastThird' | 'fridayLastHour' | 'day';
export const SLOT_LABEL: Record<TimeSlot, string> = {
  morning: 'وقت أذكار الصباح (من الفجر إلى الضحى)', evening: 'وقت أذكار المساء (من العصر إلى العشاء)', night: 'الليل: أذكار ما قبل النوم',
  lastThird: 'الثلث الأخير من الليل: الدعاء والاستغفار', fridayLastHour: 'آخر ساعة من يوم الجمعة: الدعاء', day: 'النهار: الورد اليومي'
};

/** الوقت الشرعي الآن من مواقيت اليوم (دقائق محلية) */
export function timeSlot(moments: Moment[], nowMin: number, prevMoments?: Moment[]): TimeSlot {
  const at = (id: MomentId, list = moments) => list.find((m) => m.id === id);
  // قبل الفجر: الليل السابق (ثلثه الأخير من مواقيت أمس)
  const fajr = at('fajr')!.start;
  if (nowMin < fajr) {
    const lt = prevMoments && at('lastThird', prevMoments);
    return lt && nowMin + 1440 >= lt.start ? 'lastThird' : 'night';
  }
  const fl = at('fridayLastHour');
  if (fl && nowMin >= fl.start && nowMin < (fl.end ?? fl.start)) return 'fridayLastHour';
  if (nowMin < (at('zawal')?.start ?? 720)) return 'morning';
  if (nowMin < at('asr')!.start) return 'day';
  if (nowMin < at('isha')!.start) return 'evening';
  const lt = at('lastThird');
  if (lt && nowMin >= lt.start) return 'lastThird';
  return 'night';
}

const SLOT_DHIKR: Record<TimeSlot, (d: Dhikr) => boolean> = {
  morning: (d) => /صباح/.test(d.when),
  evening: (d) => /مساء/.test(d.when),
  night: (d) => /النوم/.test(d.when),
  lastThird: (d) => ['sayyid', 'istighfar', 'dhannun'].includes(d.id),
  fridayLastHour: (d) => ['salah', 'dhannun'].includes(d.id),
  day: (d) => d.group === 'daily'
};
export const SLOT_PROOF: Record<TimeSlot, string> = {
  morning: '﴿وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ غُرُوبِهَا﴾ (طه: 130)',
  evening: '﴿وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ غُرُوبِهَا﴾ (طه: 130)',
  night: 'آية الكرسي قبل النوم: «لن يزال عليك من الله حافظ» (البخاري)',
  lastThird: '«ينزل ربنا… حين يبقى ثلث الليل الآخر فيقول: من يدعوني فأستجيب له، من يسألني فأعطيه، من يستغفرني فأغفر له» (البخاري ومسلم)',
  fridayLastHour: '«فالتمسوها آخر ساعة بعد العصر» (أبو داود والنسائي)، والإكثار من الصلاة على النبي ﷺ يوم الجمعة (أبو داود)',
  day: 'الورد اليومي: يُقال في أي وقت'
};

export interface HourDua extends Dua { cat: Category; primary: boolean }
export interface HourAdhkar {
  slot: TimeSlot;
  timeAdhkar: Dhikr[];
  duas: HourDua[];
  names: string[];
  purposes: { cat: Category; primary: boolean }[];
}

/** أدعية الأغراض المنسوبة إلى الكوكب: ما هو دليله الأول أولاً */
export function planetPurposes(p: Planet) {
  return CATEGORIES.filter((c) => c.planets.includes(p)).map((cat) => ({ cat, primary: cat.planets[0] === p })).sort((a, b) => Number(b.primary) - Number(a.primary));
}

export function hourAdhkar(planet: Planet, slot: TimeSlot): HourAdhkar {
  const purposes = planetPurposes(planet);
  const seen = new Set<string>();
  const duas: HourDua[] = [];
  for (const { cat, primary } of purposes) for (const d of cat.duas) { if (seen.has(d.text)) continue; seen.add(d.text); duas.push({ ...d, cat, primary }); }
  const names = [...new Set(purposes.filter((x) => x.primary).flatMap((x) => x.cat.names))];
  return { slot, timeAdhkar: ADHKAR.filter(SLOT_DHIKR[slot]), duas, names, purposes };
}

export const HOUR_ADHKAR_NOTE = 'لا يوجد في القرآن ولا في السنة الثابتة ذكرٌ أو دعاء أو عدد مخصوص لكوكب أو لساعة كوكبية. المعروض: أذكار الوقت الشرعي نفسه، ثم أدعية ثابتة للأغراض التي ينسبها أهل الأحكام إلى كوكب الساعة — والنسبة إلى الكوكب اصطلاح فلكي، والدعاء لله وحده. ولا تُعرض «مناجاة الكواكب» ودعواتها الواردة في غاية الحكيم وأمثاله، لأنها خطاب لغير الله.';
