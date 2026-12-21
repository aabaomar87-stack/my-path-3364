import { describe, expect, it } from 'vitest';
import { KB, slotAt, readSlot, MISMATCHES, ADHAMI_COUNT, slotsForPurpose, namesFor, tagOf, planetAt } from '../src/lib/hourKB';
import { planetaryDay } from '../src/lib/jafr';
import { weekday, addDays } from '../src/lib/dates';

const PLACES = [
  { lat: 23.588, lon: 58.3829, tz: 4 }, // مسقط
  { lat: 21.4225, lon: 39.8262, tz: 3 }, // مكة
  { lat: 51.5074, lon: -0.1278, tz: 0 }, // لندن
  { lat: -33.8688, lon: 151.2093, tz: 10 } // سيدني
];

describe('قاعدة الساعات: 168 موضعاً', () => {
  it('7 أيام × 24 ساعة، 84 نهارية و84 ليلية', () => {
    expect(KB).toHaveLength(168);
    expect(KB.filter((s) => s.isDay)).toHaveLength(84);
    expect(KB.filter((s) => !s.isDay)).toHaveLength(84);
  });

  it('الأدهمي: 12 موضعاً لكل كوكب ×7 = 84 نصاً، كل منها لنهار وليل = 168', () => {
    expect(ADHAMI_COUNT).toBe(84);
    expect(KB.reduce((n, s) => n + s.texts.filter((t) => t.src === 'adhami').length, 0)).toBe(168);
  });

  it('البوني: نص واحد لكل ساعة نهارية (فارغ حيث لم يذكر شيئاً)، ولا شيء ليلاً', () => {
    for (const s of KB) expect(s.texts.filter((t) => t.src === 'buni')).toHaveLength(s.isDay ? 1 : 0);
    const empty = KB.filter((s) => s.texts.some((t) => t.src === 'buni' && t.tag === 'none')).map((s) => `${s.wd}-${s.index}`);
    expect(empty).toEqual(['5-10', '5-11', '6-5']);
  });

  it('المخالفات للترتيب الكلداني محصورة ومعروفة: جمعة البوني 6–12، وثامنة السبت عند الأدهمي', () => {
    const buni = MISMATCHES.filter((m) => m.t.src === 'buni').map((m) => `${m.slot.wd}-${m.slot.index}`);
    expect(buni).toEqual(['5-6', '5-7', '5-8', '5-9', '5-10', '5-11', '5-12']);
    expect(MISMATCHES.filter((m) => m.t.src === 'adhami')).toHaveLength(0);
    // المشتري «الثامنة من يوم السبت» نُقلت إلى الثانية مع التنبيه
    const sat2 = slotAt(6, 2).texts.find((t) => t.src === 'adhami')!;
    expect(sat2.text).toContain('للصلح');
    expect(sat2.mismatch).toContain('الثامنة');
  });

  it('كل موضع له نص من الأدهمي لكوكبه نفسه', () => {
    for (const s of KB) {
      const ad = s.texts.filter((t) => t.src === 'adhami');
      expect(ad.length, `${s.wd}-${s.index}`).toBe(1);
      expect(ad[0].stated).toBe(s.planet);
    }
  });

  it('ليلة الإثنين = ليل الأحد: الساعة الأولى منها للمشتري كأول نهار الخميس', () => {
    expect(slotAt(0, 13).planet).toBe('jupiter');
    expect(slotAt(0, 13).texts[0].text).toBe(slotAt(4, 1).texts.find((t) => t.src === 'adhami')!.text);
    expect(slotAt(0, 13).label).toContain('ليلة الإثنين');
  });

  it('ساعة المشتري يوم الإثنين: البوني والأدهمي مختلفان، ويُعرض القولان', () => {
    const r3 = readSlot(slotAt(1, 3));
    expect(r3.slot.planet).toBe('jupiter');
    expect(r3.slot.texts.map((t) => t.page)).toEqual([21, 580]);
    expect(r3.specific).toEqual(expect.arrayContaining(['love', 'status']));
    const r10 = readSlot(slotAt(1, 10));
    expect(r10.slot.texts.find((t) => t.src === 'adhami')!.tag).toBe('will');
    expect(r10.general).toBe(true);
  });
});

describe('الحسابات الفلكية: الكوكب والانتقال في الأيام السبعة', () => {
  it('كوكب كل ساعة من planetaryDay يطابق القاعدة، والساعات متصلة بلا فجوة، في 4 مواقع و3 فصول', () => {
    for (const place of PLACES) for (const start of ['2026-03-20', '2026-06-21', '2026-12-21']) {
      for (let k = 0; k < 7; k++) {
        const d = addDays(start, k);
        const pd = planetaryDay(d, place);
        expect(pd.hours).toHaveLength(24);
        pd.hours.forEach((h, i) => {
          expect(h.planet).toBe(slotAt(weekday(d), i + 1).planet);
          if (i) expect(Math.abs(h.start - pd.hours[i - 1].end)).toBeLessThan(1e-6);
        });
        // الساعة الرابعة والعشرون تنتهي عند شروق اليوم التالي، وأولها لحاكم اليوم التالي
        const next = planetaryDay(addDays(d, 1), place);
        expect(Math.abs(pd.hours[23].end - (next.hours[0].start + 1440))).toBeLessThan(0.5);
        expect(planetAt(weekday(addDays(d, 1)), 1)).toBe(next.ruler);
        // طول ساعة النهار يختلف عن ساعة الليل خارج الاعتدالين
        if (start !== '2026-03-20' && Math.abs(place.lat) > 20) expect(Math.abs((pd.hours[0].end - pd.hours[0].start) - (pd.hours[12].end - pd.hours[12].start))).toBeGreaterThan(5);
      }
    }
  });
});

describe('التصنيف والأغراض والأسماء', () => {
  it('الضار لا غرض له ولا يظهر نصه', () => {
    expect(tagOf('اعمل فيها للفرقة والبغضاء والعداوة وشبهها.')).toBe('harm');
    expect(tagOf('اعمل فيها لجلب الزبون وللبيع والشراء والتجارة.')).toBe('good');
    expect(tagOf('اكتب فيها لجلب الناس وعطف القلوب')).toBe('will');
    expect(tagOf('اعمل فيها الطلسمات والخواتم')).toBe('occult');
    expect(tagOf('لا تعمل فيها شيئاً.')).toBe('avoid');
    const r = readSlot(slotAt(0, 5)); // الأحد الخامسة لزحل
    expect(r.hidden.length).toBeGreaterThan(0);
    expect(r.specific).toEqual([]);
  });

  it('«لا تسافر» لا تُعد ساعة سفر', () => {
    const t = slotAt(4, 3).texts.find((x) => x.src === 'buni')!;
    expect(t.purposes).not.toContain('travel');
    expect(slotAt(4, 6).texts.find((x) => x.src === 'buni')!.purposes).toContain('travel');
  });

  it('مواضع الرزق بالنص', () => {
    const w = slotsForPurpose('wealth').map((s) => `${s.wd}-${s.index}`);
    expect(w).toEqual(expect.arrayContaining(['4-1', '2-4']));
    for (const s of slotsForPurpose('wealth')) expect(['jupiter', 'mercury'].includes(s.planet)).toBe(true);
  });

  it('قيم الأسماء: مجردة ومع «ال» ومع «يا»، ولا عدد تكرار', () => {
    const rows = namesFor(['wealth', 'mind', 'love'], 30);
    const v = Object.fromEntries(rows.map((r) => [r.name, r]));
    expect(v['رزاق'].bare).toBe(308);
    expect(v['فتاح'].bare).toBe(489);
    expect(v['عليم'].bare).toBe(150);
    expect(v['حكيم'].bare).toBe(78);
    expect(v['ودود'].bare).toBe(20);
    expect(v['رزاق'].withAl).toBe(339);
    expect(v['رزاق'].withYa).toBe(319);
    for (const r of rows) { expect(r.meaning).not.toBe('لم يُدخل معناه بعد'); expect(r.repeat).toContain('لم يرد'); }
  });
});

import { wishLinks, nextSourceHour, readAbs } from '../src/lib/hourKB';
import { classify, hoursAhead } from '../src/lib/requests';
import { dueGoalAlerts } from '../src/lib/goalAlerts';
import { defaultSettings, emptyData } from '../src/lib/constants';
import { placeOf } from '../src/lib/mytimes';
import type { AppData } from '../src/lib/types';

describe('الربط بالطلبات والتنبيهات', () => {
  const s = defaultSettings();
  const place = placeOf(s);
  const now = Date.UTC(2026, 11, 21, 4, 0); // الإثنين 08:00 مسقط

  it('طلب الرزق يرتبط بساعة ينسب نصها الرزق، ولا يرتبط بساعة محذورة', () => {
    const wishes = [{ id: 'w1', text: 'أبغى الرزق يزيد', status: 'active' }, { id: 'w2', text: 'قديم', status: 'done' }];
    const thuJup = readSlot(slotAt(4, 1));
    const l = wishLinks(wishes, thuJup, classify);
    expect(l).toHaveLength(1);
    expect(l[0].kind).toBe('specific');
    expect(wishLinks(wishes, readSlot(slotAt(0, 7)), classify)[0].kind).toBe('none');
  });

  it('أقرب ساعة بنص المصدر للرزق خلال 8 أيام، وكوكبها مما يطابق القاعدة', () => {
    const ahead = hoursAhead(place, s, now, 24 * 8);
    const nx = nextSourceHour('wealth', ahead, now)!;
    expect(nx).toBeTruthy();
    expect(nx.start).toBeGreaterThan(now);
    expect(nx.reading.specific).toContain('wealth');
    expect(readAbs(nx).slot.planet).toBe(nx.planet);
  });

  it('تنبيه ساعة الغرض قبلها وعند بدايتها، مرة واحدة، وخاص على شاشة القفل', () => {
    const data: AppData = { ...emptyData(), settings: { ...s, requests: { ...s.requests, benefitCats: ['wealth'], benefitBefore: 10, benefitDuring: true } } };
    const nx = nextSourceHour('wealth', hoursAhead(place, s, now, 24 * 8), now)!;
    const pre = dueGoalAlerts(data, nx.start - 10 * 60000 + 30000, () => false).filter((a) => a.key.startsWith('mpb-'));
    expect(pre).toHaveLength(1);
    expect(pre[0].title).toContain('الرزق');
    expect(pre[0].sysBody).not.toContain('الرزق');
    const during = dueGoalAlerts(data, nx.start + 30000, () => false).filter((a) => a.key.startsWith('mpb-in'));
    expect(during).toHaveLength(1);
    expect(dueGoalAlerts(data, nx.start + 30000, () => true).filter((a) => a.key.startsWith('mpb-'))).toHaveLength(0);
    const off: AppData = { ...data, settings: { ...s } };
    expect(dueGoalAlerts(off, nx.start + 30000, () => false).filter((a) => a.key.startsWith('mpb-'))).toHaveLength(0);
  });
});

describe('ألفاظ الأغراض', () => {
  it('«تصلح» ليست «صلحاً»، و«للصلح» صلح', () => {
    expect(readSlot(slotAt(1, 10)).specific).not.toContain('reconcile');
    expect(readSlot(slotAt(6, 2)).specific).toContain('reconcile');
    expect(readSlot(slotAt(1, 8)).specific).toContain('reconcile');
  });
});

import { hourNames, NAME_PURPOSE } from '../src/lib/hourKB';
describe('أسماء كل ساعة', () => {
  it('كل موضع من الـ168 له ثلاثة أسماء على الأقل بغرضها وقيمتها', () => {
    for (const s of KB) {
      const ns = hourNames(readSlot(s), 6);
      expect(ns.length, `${s.wd}-${s.index}`).toBeGreaterThanOrEqual(3);
      for (const n of ns) { expect(n.purpose).toBeTruthy(); expect(n.bare).toBeGreaterThan(0); }
    }
  });
  it('الأمثلة: رزاق الرزق والمال 308، فتاح 489، عليم 150، حكيم 78، ودود 20', () => {
    expect(NAME_PURPOSE['رزاق']).toBe('الرزق والمال');
    expect(NAME_PURPOSE['فتاح']).toBe('تيسير الأمور');
    expect(NAME_PURPOSE['عليم']).toBe('العلم والفهم');
    expect(NAME_PURPOSE['حكيم']).toBe('الحكمة وحسن القرار');
    expect(NAME_PURPOSE['ودود']).toBe('المودة والقبول');
    const v = Object.fromEntries(namesFor(['wealth', 'mind', 'love'], 30).map((n) => [n.name, n.bare]));
    expect([v['رزاق'], v['فتاح'], v['عليم'], v['حكيم'], v['ودود']]).toEqual([308, 489, 150, 78, 20]);
  });
  it('ساعة المشتري تبدأ بأسماء الرزق، وساعة المريخ لها أسماء', () => {
    const jup = KB.find((s) => s.planet === 'jupiter')!;
    expect(hourNames(readSlot(jup)).map((n) => n.name)).toContain('رزاق');
    const mars = KB.filter((s) => s.planet === 'mars');
    for (const s of mars) expect(hourNames(readSlot(s)).length).toBeGreaterThan(0);
  });
});
