import { describe, expect, it } from 'vitest';
import { dueWishAlerts, periodRange, wishPerson, worksForWish } from '../src/lib/wishes';
import { emptyData } from '../src/lib/constants';
import type { Person, Wish } from '../src/lib/types';

// بيانات افتراضية فقط
const NOW = Date.parse('2026-12-20T08:00:00Z'); // 12:00 مسقط
const TZ = 4;
const ali: Person = { id: 'p1', name: 'علي', mother: '', father: '', relation: 'صديق', birthDate: '', birthTime: '', notes: '', createdAt: 0 };
const wish = (p: Partial<Wish> = {}): Wish => ({ id: 'w1', text: 'أريد جلب الرزق', period: 'today', status: 'active', alert: false, alertBefore: 10, notes: '', createdAt: 0, ...p });

describe('الفترة المطلوبة', () => {
  it('اليوم ينتهي منتصف الليل المحلي، وغداً يوم كامل', () => {
    const t = periodRange({ period: 'today' }, NOW, TZ);
    expect(new Date(t.end + TZ * 3600000).toISOString()).toBe('2026-12-21T00:00:00.000Z');
    const g = periodRange({ period: 'tomorrow' }, NOW, TZ);
    expect(g.end - g.start).toBe(86400000);
    expect(g.start).toBe(t.end);
  });
  it('فترة مخصصة بالتاريخين', () => {
    const c = periodRange({ period: 'custom', from: '2026-12-22', to: '2026-12-23' }, NOW, TZ);
    expect(c.end - c.start).toBe(2 * 86400000);
  });
});

describe('الشخص: المحفوظ أولاً، وإلا ما أُدخل في الطلب — بلا اختراع', () => {
  it('يستدعي المحفوظ ويكمل الأم من الطلب إن كانت ناقصة', () => {
    const p = wishPerson(wish({ personName: 'علي', mother: 'زينب' }), [ali])!;
    expect(p.saved?.id).toBe('p1');
    expect(p.saved?.mother).toBe('زينب');
  });
  it('غير محفوظ: يُستعمل ما أُدخل، واسم الأم يبقى فارغاً إن لم يُدخل', () => {
    const p = wishPerson(wish({ personName: 'خديجة' }), [ali])!;
    expect(p.saved?.id).toBe('');
    expect(p.saved?.mother).toBe('');
  });
  it('بلا شخص', () => { expect(wishPerson(wish(), [ali])).toBeNull(); });
});

describe('العمل والتنبيه', () => {
  const data = () => { const d = emptyData(); d.settings.myTimes.placeId = 'muscat'; return d; };
  it('يجد عملاً موثقاً ويبقي العمل المختار', () => {
    const d = data();
    const { r, work } = worksForWish(wish(), d, NOW);
    expect(work).toBeTruthy();
    const other = r.works[2];
    expect(worksForWish(wish({ workId: other.id }), d, NOW).work?.id).toBe(other.id);
  });
  it('التنبيه قبل التوقيت، والإشعار الخاص لا يُظهر الغرض', () => {
    const d = data();
    const w = wish({ alert: true });
    const { r } = worksForWish(w, d, NOW);
    const work = r.works.find((x) => x.timing && x.timing.start - 10 * 60000 > NOW + 60000);
    expect(work).toBeTruthy();
    const at = work!.timing!.start - 10 * 60000;
    d.wishes = [{ ...w, workId: work!.id }];
    const due = dueWishAlerts(d, at + 60000, () => false);
    expect(due).toHaveLength(1);
    expect(due[0].sysBody).not.toContain('الرزق');
    expect(dueWishAlerts(d, at + 60000, () => true)).toHaveLength(0);
    d.wishes[0].status = 'archived';
    expect(dueWishAlerts(d, at + 60000, () => false)).toHaveLength(0);
  });
});
