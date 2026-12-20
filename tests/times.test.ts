import { describe, expect, it } from 'vitest';
import { dayTimes, hm, PLACES, placeNow, absTime } from '../src/lib/solar';
import { currentHour, jummal, letters, personalPlanets, planetaryDay, readName, sunSign, ZODIAC, PLANETS } from '../src/lib/jafr';
import { dayMoments, dueTimeEvents, notifyEvents } from '../src/lib/mytimes';
import { emptyData } from '../src/lib/constants';

const SAL = PLACES[0];

describe('مواقيت الشمس', () => {
  it('صلالة 24/12/2026 مطابقة للمرجع ±1 د', () => {
    const t = dayTimes('2026-12-24', SAL);
    const near = (m: number, ref: string) => { const [h, mm] = ref.split(':').map(Number); expect(Math.abs(m - (h * 60 + mm))).toBeLessThanOrEqual(1); };
    near(t.fajr, '05:32'); near(t.sunrise, '06:49'); near(t.zawal, '12:23'); near(t.sunset, '17:56');
  });
  it('الوقت المحلي بتوقيت +4', () => {
    expect(placeNow(SAL, new Date(Date.UTC(2026, 11, 19, 21, 30)))).toMatchObject({ iso: '2026-12-20' });
    expect(absTime('2026-12-20', 0, 4)).toBe(Date.UTC(2026, 11, 19, 20, 0));
    expect(hm(1500)).toBe('01:00');
  });
});

describe('الساعات الكوكبية', () => {
  it('الخميس يبدأ بالمشتري والجمعة بالزهرة، وتتوالى كلدانياً', () => {
    const thu = planetaryDay('2026-12-24', SAL);
    expect(thu.ruler).toBe('jupiter');
    expect(thu.hours[0].planet).toBe('jupiter');
    expect(thu.hours[1].planet).toBe('mars');
    expect(thu.hours[2].planet).toBe('sun');
    expect(thu.hours).toHaveLength(24);
    expect(Math.round(thu.dayHour)).toBe(56);
    // الساعة الأولى من ليلة الخميس = الساعة 13 → الترتيب يكمل
    const fri = planetaryDay('2026-12-25', SAL);
    expect(fri.hours[0].planet).toBe('venus');
    // استمرارية: الساعة التي تلي الأخيرة من الخميس هي الأولى من الجمعة
    const order = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
    expect(order[(order.indexOf(thu.hours[23].planet) + 1) % 7]).toBe('venus');
  });
  it('قبل الشروق تتبع ليلة اليوم السابق', () => {
    const c = currentHour('2026-12-25', 3 * 60, SAL); // 3 فجراً الجمعة
    expect(c.pd.date).toBe('2026-12-24');
    expect(c.hour.isDay).toBe(false);
  });
});

describe('حساب الجمّل', () => {
  it('محمد وفاطمة', () => {
    expect(jummal('محمد')).toBe(92);
    expect(jummal('فاطمة')).toBe(135);
    const r = readName('محمد فاطمة')!;
    expect(r.total).toBe(227);
    expect(r.steps).toEqual([227, 11, 2]);
    expect(r.planet).toBe('moon');
    expect(ZODIAC[r.signIndex]).toBe('الدلو');
    expect(letters('محمد')[0].element).toBe('fire');
  });
  it('التطبيع والمغربي', () => {
    expect(jummal('فاطمة')).toBe(80 + 1 + 9 + 40 + 5);
    expect(jummal('أحمد')).toBe(53);
    expect(jummal('شمس', 'maghribi')).toBe(1000 + 40 + 300);
    expect(readName('محمد محمد أحمد')).toBeTruthy();
  });
  it('البرج والكواكب الشخصية', () => {
    expect(ZODIAC[sunSign('2000-04-15')]).toBe('الحمل');
    expect(ZODIAC[sunSign('2000-01-10')]).toBe('الجدي');
    expect(ZODIAC[sunSign('2000-03-21')]).toBe('الحمل');
    const p = personalPlanets('محمد', 'فاطمة', '2000-04-15');
    expect(p.list).toEqual(['moon', 'mars']);
    expect(personalPlanets('', '', '2000-04-15').list).toEqual(['mars']);
    expect(PLANETS.jupiter.day).toBe('الخميس');
  });
});

describe('أوقاتي', () => {
  it('آخر ساعة الجمعة والثلث الأخير', () => {
    const s = emptyData().settings;
    const m = dayMoments('2026-12-25', SAL, s);
    const fr = m.find((x) => x.id === 'fridayLastHour')!;
    const mg = m.find((x) => x.id === 'maghrib')!;
    expect(fr.end).toBe(mg.start);
    const third = m.find((x) => x.id === 'lastThird')!;
    expect(third.start).toBeGreaterThan(1440); // بعد منتصف الليل
    expect(dayMoments('2026-12-24', SAL, s).some((x) => x.id === 'fridayLastHour')).toBe(false);
  });
  it('التنبيهات المتغيرة', () => {
    const s = emptyData().settings;
    s.notificationsEnabled = true;
    s.myTimes.profileName = 'محمد'; s.myTimes.profileMother = 'فاطمة'; s.birthDate = '2000-04-15';
    const ev = notifyEvents('2026-12-21', s); // الاثنين (يوم القمر)
    expect(ev.map((e) => e.key.split('-').pop())).toEqual(expect.arrayContaining(['zawal', 'lastThird', 'planet']));
    const z = ev.find((e) => e.key.endsWith('zawal'))!;
    expect(dueTimeEvents(s, z.at + 60000, () => false).some((e) => e.key === z.key)).toBe(true);
    expect(dueTimeEvents(s, z.at + 60000, (k) => k === z.key).some((e) => e.key === z.key)).toBe(false);
    s.notificationsEnabled = false;
    expect(dueTimeEvents(s, z.at + 60000, () => false)).toHaveLength(0);
  });
});

describe('الخصوصية', () => {
  it('لا يوجد تاريخ ميلاد افتراضي في الكود', () => {
    expect(emptyData().settings.birthDate).toBe('');
    expect(personalPlanets('محمد', 'فاطمة', '').list).toEqual(['moon']);
    expect(personalPlanets('', '', '').birthPlanet).toBeNull();
  });
});
