// «طلباتي»: دوال نقية لربط الطلب المحفوظ بمحرك الأعمال — الفترة، الشخص (محفوظ أو مُدخل في الطلب)،
// العمل المختار وتوقيته المحدَّث مع كل ساعة كوكبية، وتنبيهاته الخاصة. لا تُحفظ بيانات خارج الجهاز.
import { findWorks, type Work, type WorksResult } from './works';
import { understand } from './understand';
import { placeOf } from './mytimes';
import { DEFAULT_ABJAD } from './abjad';
import { privacyText, type DueAlert } from './goalAlerts';
import type { AppData, Person, Wish, WishPeriod } from './types';

export const PERIOD_LABEL: Record<WishPeriod, string> = { now: 'الآن', today: 'اليوم', tomorrow: 'غداً', week: 'خلال أسبوع', custom: 'فترة مخصصة' };
export const STATUS_LABEL: Record<Wish['status'], string> = { active: 'نشط', done: 'مكتمل', archived: 'مؤرشف' };
export const OUTCOME_LABEL: Record<NonNullable<Wish['outcome']>, string> = { yes: 'تحقق', partial: 'تحقق جزئياً', no: 'لم يتحقق', unclear: 'غير واضح' };

const DAY = 86400000;
/** بداية اليوم المحلي (ms) لمنطقة زمنية بالساعات */
const localMidnight = (ms: number, tz: number) => Math.floor((ms + tz * 3600000) / DAY) * DAY - tz * 3600000;
const isoMs = (iso: string, tz: number) => Date.parse(`${iso}T00:00:00Z`) - tz * 3600000;

/** حدود الفترة المطلوبة بالتوقيت المحلي للموقع */
export function periodRange(w: Pick<Wish, 'period' | 'from' | 'to'>, now: number, tz: number): { start: number; end: number } {
  const mid = localMidnight(now, tz);
  switch (w.period) {
    case 'now': return { start: now, end: now + 3 * 3600000 };
    case 'today': return { start: now, end: mid + DAY };
    case 'tomorrow': return { start: mid + DAY, end: mid + 2 * DAY };
    case 'custom': {
      const a = w.from ? isoMs(w.from, tz) : now;
      const b = w.to ? isoMs(w.to, tz) + DAY : a + 7 * DAY;
      return { start: Math.max(now, a), end: Math.max(b, now + 3600000) };
    }
    default: return { start: now, end: now + 7 * DAY };
  }
}

/** الشخص: المحفوظ في «الأشخاص» أولاً، وإلا البيانات المُدخلة في الطلب نفسه (لا تُخترع بيانات ناقصة) */
export function wishPerson(w: Wish, people: Person[]): { name: string; saved: Person | null } | null {
  const saved = (w.personId && people.find((p) => p.id === w.personId)) || (w.personName && people.find((p) => p.name.trim() === w.personName!.trim())) || null;
  if (saved) return { name: saved.name, saved: { ...saved, mother: saved.mother || w.mother || '', birthDate: saved.birthDate || w.birthDate || '' } };
  if (!w.personName?.trim()) return null;
  return { name: w.personName.trim(), saved: { id: '', name: w.personName.trim(), mother: w.mother?.trim() ?? '', father: '', relation: w.relation ?? '', birthDate: w.birthDate ?? '', birthTime: '', notes: '', createdAt: 0 } };
}

export function worksForWish(w: Wish, data: AppData, now: number): { r: WorksResult; work: Work | null } {
  const s = data.settings;
  const place = placeOf(s);
  const u = understand(w.text, { people: data.people, now, place, settings: s });
  const person = wishPerson(w, data.people) ?? (u.person ? { name: u.person.name, saved: u.person.saved ?? null } : null);
  const self = s.myTimes.profileName ? { name: s.myTimes.profileName, mother: s.myTimes.profileMother } : null;
  const r = findWorks({
    text: w.text, categories: u.categories, person, self, excerpts: data.excerpts, place, settings: s, now, chosen: null,
    abjad: { ...DEFAULT_ABJAD, school: s.myTimes.abjad }, period: periodRange(w, now, place.tz)
  });
  const work = (w.workId && r.works.find((x) => x.id === w.workId)) || r.works[0] || null;
  return { r, work };
}

const GRACE = 10 * 60000;
/** تنبيهات الطلبات النشطة: قبل توقيت العمل المختار بالمدة المحددة. الإشعار الخاص لا يُظهر الغرض ولا الاسم. */
export function dueWishAlerts(data: AppData, now: number, wasFired: (k: string) => boolean): DueAlert[] {
  const priv = data.settings.requests.privateNotify !== false;
  const out: DueAlert[] = [];
  for (const w of data.wishes ?? []) {
    if (w.status !== 'active' || !w.alert) continue;
    const { work } = worksForWish(w, data, now - GRACE);
    const t = work?.timing;
    if (!t) continue;
    const at = t.start - w.alertBefore * 60000;
    if (now < at || now > at + GRACE) continue;
    const key = `mpw-${w.id}-${t.start}`;
    if (wasFired(key)) continue;
    const title = `${work!.title}: ${t.label} بعد ${w.alertBefore} د`;
    const body = w.text;
    out.push({ key, title, body, ...privacyText(priv, title, body, `يقترب توقيت أحد طلباتك بعد ${w.alertBefore} دقيقة`) });
  }
  return out;
}
