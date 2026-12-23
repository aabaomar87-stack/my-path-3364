import { describe, expect, it } from 'vitest';
import { currentHour, planetaryDay } from '../src/lib/jafr';
import { PLACES, absTime, dayTimes } from '../src/lib/solar';
import { calcOpts, notifyEvents, placeOf } from '../src/lib/mytimes';
import { defaultSettings } from '../src/lib/constants';
import { CATEGORIES } from '../src/lib/requests';

const place = PLACES[1];
const iso = '2026-03-21';

describe('الانتقال عند الشروق والغروب', () => {
  const pd = planetaryDay(iso, place);
  it('آخر دقيقة قبل الغروب ساعة نهارية 12، وأول دقيقة بعده ليلية 13', () => {
    const a = currentHour(iso, pd.sunset - 0.5, place);
    const b = currentHour(iso, pd.sunset + 0.5, place);
    expect(a.hour.index).toBe(12); expect(a.hour.isDay).toBe(true);
    expect(b.hour.index).toBe(13); expect(b.hour.isDay).toBe(false);
    expect(b.hour.planet).toBe(a.next?.planet);
  });
  it('قبل الشروق بدقيقة ساعة ليلية 24 من اليوم السابق، وبعده الأولى لحاكم اليوم', () => {
    const a = currentHour(iso, pd.sunrise - 0.5, place);
    const b = currentHour(iso, pd.sunrise + 0.5, place);
    expect(a.pd.date).toBe('2026-03-20'); expect(a.hour.index).toBe(24);
    expect(b.pd.date).toBe(iso); expect(b.hour.index).toBe(1); expect(b.hour.planet).toBe(pd.ruler);
  });
  it('بعد منتصف الليل يبقى في ليلة اليوم السابق', () => {
    const a = currentHour(iso, 30, place);
    expect(a.pd.date).toBe('2026-03-20'); expect(a.hour.isDay).toBe(false);
  });
});

describe('تنبيهات الأذكار', () => {
  it('معطلة افتراضياً، وعند التفعيل عند الفجر والعصر بلا أسماء', () => {
    const s = defaultSettings();
    expect(notifyEvents(iso, s).some((e) => e.key.includes('adhkar'))).toBe(false);
    s.myTimes.notify = { ...s.myTimes.notify, adhkarMorning: true, adhkarEvening: true };
    const ev = notifyEvents(iso, s).filter((e) => e.key.includes('adhkar'));
    expect(ev).toHaveLength(2);
    const pl = placeOf(s);
    const t = dayTimes(iso, pl, calcOpts(s));
    expect(ev[0].at).toBe(absTime(iso, t.fajr, pl.tz));
    expect(ev[1].at).toBe(absTime(iso, t.asr, pl.tz));
  });
});

describe('مصادر أدعية الأبواب', () => {
  it('كل دعاء مأثور برقمه أو بسورته وآيته (إلا ما لم يُتحقق من رقمه)', () => {
    for (const c of CATEGORIES) for (const d of c.duas) {
      if (d.source.includes('النسائي في عمل اليوم والليلة')) continue;
      expect(d.source, d.text).toMatch(/\d/);
    }
  });
});
