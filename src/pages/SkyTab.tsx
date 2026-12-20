// تبويب «سمائي»: خريطة الميلاد، مراحل العمر (الفردارات والانتهاء)، ومنازل القمر — كلها محسوبة على الجهاز
import { useMemo } from 'react';
import { AlertTriangle, CalendarClock, Compass, Moon, Orbit, Repeat, ScrollText, Sparkles } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, Field } from '../components/ui';
import { PLACES } from '../lib/solar';
import { ELEMENT_META, PLANETS, ZODIAC, type Planet } from '../lib/jafr';
import {
  ageAt, birthChart, currentFirdar, dateAtAge, DIGNITY_META, FIRDAR_NAME, fmtDeg, MANSIONS, mansionVisits, moonMansionNow, profection, signOf, ascendant, localToDate
} from '../lib/sky';
import { birthPlaceOf, placeOf } from '../lib/mytimes';

export const HOUSE_MEANING = ['النفس والبدن', 'المال والكسب', 'الإخوة والسفر القريب والتعلّم', 'الوالدان والبيت والعقار', 'الأولاد والمسرّات', 'العمل اليومي والصحة',
  'الزواج والشركاء', 'المواريث وأموال الغير', 'السفر البعيد والعلم والدين', 'العمل والمكانة', 'الأصدقاء والآمال', 'الخفايا والعزلة والخصوم'];

const fmtDate = (d: Date, tz: number) => {
  const x = new Date(d.getTime() + tz * 3600000);
  return `${x.getUTCDate()}/${x.getUTCMonth() + 1}/${x.getUTCFullYear()}`;
};
const fmtDateTime = (d: Date, tz: number) => {
  const x = new Date(d.getTime() + tz * 3600000);
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  return `${days[x.getUTCDay()]} ${x.getUTCDate()}/${x.getUTCMonth() + 1} · ${String(x.getUTCHours()).padStart(2, '0')}:${String(x.getUTCMinutes()).padStart(2, '0')}`;
};

function PlanetName({ p }: { p: Planet }) {
  return <b style={{ color: PLANETS[p].color }}>{PLANETS[p].glyph} {PLANETS[p].name}</b>;
}

/** تغيّر الطالع داخل ساعة الميلاد (لمن لا يعرف الدقيقة) */
function ascWithinHour(iso: string, time: string, place: { lat: number; lon: number; tz: number }) {
  const hh = time.slice(0, 2);
  const at = (m: number) => signOf(ascendant(localToDate(iso, `${hh}:${String(m).padStart(2, '0')}`, place.tz), place.lat, place.lon));
  const out: { sign: number; from: number; to: number }[] = [];
  let cur = at(0); let from = 0;
  for (let m = 1; m <= 59; m++) { const s = at(m); if (s !== cur) { out.push({ sign: cur, from, to: m - 1 }); cur = s; from = m; } }
  out.push({ sign: cur, from, to: 59 });
  return { hh, parts: out };
}

export function SkyTab() {
  const { data, setSettings } = useStore();
  const s = data.settings;
  const mt = s.myTimes;
  const setMT = (patch: Partial<typeof mt>) => setSettings({ myTimes: { ...mt, ...patch } });
  const bplace = birthPlaceOf(s);
  const here = placeOf(s);
  const hasDate = /^\d{4}-\d{2}-\d{2}$/.test(s.birthDate);
  const hasTime = /^\d{2}:\d{2}$/.test(mt.birthTime);

  const chart = useMemo(() => (hasDate && hasTime ? birthChart(s.birthDate, mt.birthTime, bplace) : null), [hasDate, hasTime, s.birthDate, mt.birthTime, bplace]);
  const hourAsc = useMemo(() => (chart ? ascWithinHour(s.birthDate, mt.birthTime, bplace) : null), [chart, s.birthDate, mt.birthTime, bplace]);
  const now = new Date();
  const visits = useMemo(() => (chart ? mansionVisits(chart.moonMansion, now, 6) : []), [chart?.moonMansion]); // eslint-disable-line react-hooks/exhaustive-deps
  const moonNow = moonMansionNow(now);

  const inputs = (
    <Card title="بيانات الميلاد" icon={<CalendarClock className="h-5 w-5" />}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="تاريخ الميلاد"><input type="date" aria-label="تاريخ الميلاد" className="input" value={s.birthDate} onChange={(e) => setSettings({ birthDate: e.target.value })} /></Field>
        <Field label="ساعة الميلاد (تقريبية)"><input type="time" aria-label="ساعة الميلاد" className="input" value={mt.birthTime} onChange={(e) => setMT({ birthTime: e.target.value })} /></Field>
        <Field label="مكان الميلاد">
          <select aria-label="مكان الميلاد" className="input" value={mt.birthPlaceId} onChange={(e) => setMT({ birthPlaceId: e.target.value })}>
            {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      </div>
      <p className="mt-2 text-[11px] text-muted">تُحفظ على جهازك فقط. إن لم تعرف الدقيقة فاكتب بداية الساعة؛ سيُبيَّن لك ما يتغيّر داخلها وما يبقى ثابتاً.</p>
    </Card>
  );

  if (!chart || !hourAsc) {
    return (
      <div className="space-y-4">
        {inputs}
        <Card><div className="text-sm text-muted"><Sparkles className="ml-1 inline h-4 w-4 text-gold" />أدخل تاريخ الميلاد وساعته لتظهر خريطة السماء، ومراحل العمر، وعودة القمر إلى منزلتك.</div></Card>
      </div>
    );
  }

  const age = ageAt(chart.date, now);
  const years = Math.floor(age);
  const fir = currentFirdar(chart.isDay, age);
  const anniv = (n: number) => { const [y, m, d] = s.birthDate.split('-').map(Number); return localToDate(`${y + n}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, mt.birthTime, bplace.tz); };
  const yearsDone = now >= anniv(years + 1) ? years + 1 : now < anniv(years) ? years - 1 : years;
  const prof = profection(chart.ascSign, yearsDone);
  const profFrom = anniv(yearsDone);
  const profTo = anniv(yearsDone + 1);
  const nextProf = profection(chart.ascSign, yearsDone + 1);
  const totalEl = chart.planets.length;
  const hourChanges = hourAsc.parts.length > 1;

  return (
    <div className="space-y-4">
      {inputs}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="sky-summary">
        <div className="card text-center">
          <div className="text-[11px] text-muted">الطالع</div>
          <div className="font-display text-2xl font-bold gold-text" data-testid="sky-asc">{ZODIAC[chart.ascSign]}</div>
          <div className="text-xs text-muted">{fmtDeg(chart.asc)} · صاحبه <PlanetName p={chart.ascLord} /></div>
        </div>
        <div className="card text-center">
          <div className="text-[11px] text-muted">منزلة القمر</div>
          <div className="font-display text-2xl font-bold gold-text" data-testid="sky-mansion">{MANSIONS[chart.moonMansion]}</div>
          <div className="text-xs text-muted">ترتيبها {chart.moonMansion + 1} من 28</div>
        </div>
        <div className="card text-center">
          <div className="text-[11px] text-muted">القمر</div>
          <div className="font-display text-2xl font-bold gold-text">{chart.moonIllum.toFixed(1)}%</div>
          <div className="text-xs text-muted">{chart.moonIllum > 98 ? (chart.moonWaxing ? 'قُبيل البدر' : 'بُعيد البدر') : chart.moonWaxing ? 'متزايد' : 'متناقص'}</div>
        </div>
        <div className="card text-center">
          <div className="text-[11px] text-muted">خريطة</div>
          <div className="font-display text-2xl font-bold gold-text">{chart.isDay ? 'نهارية' : 'ليلية'}</div>
          <div className="text-xs text-muted">سهم السعادة في {ZODIAC[chart.fortuneSign]}</div>
        </div>
      </div>

      {hourChanges && (
        <div className="card border-gold/30 text-sm" data-testid="asc-hour">
          <AlertTriangle className="ml-1 inline h-4 w-4 text-gold" />
          الطالع يتغيّر داخل الساعة {hourAsc.hh}:
          {hourAsc.parts.map((p, i) => <span key={i}> {i > 0 && '، ثم'} <b>{ZODIAC[p.sign]}</b> <span dir="ltr">({hourAsc.hh}:{String(p.from).padStart(2, '0')}–{hourAsc.hh}:{String(p.to).padStart(2, '0')})</span></span>)}.
          أما مواضع الكواكب والمنزلة فثابتة طوال الساعة.
        </div>
      )}

      <Card title="الكواكب السبعة عند ميلادك" icon={<Orbit className="h-5 w-5" />}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm" data-testid="sky-planets">
            <thead><tr className="text-right text-[11px] text-muted"><th className="py-2">الكوكب</th><th>البرج</th><th>الدرجة</th><th>البيت</th><th>الحال</th></tr></thead>
            <tbody>
              {chart.planets.map((p) => {
                const dm = DIGNITY_META[p.dignity];
                return (
                  <tr key={p.id} className="border-t border-line/10">
                    <td className="py-2"><PlanetName p={p.id} />{p.retro && <span className="mr-1 text-[11px] text-danger">(راجع)</span>}</td>
                    <td>{ZODIAC[p.sign]}</td>
                    <td dir="ltr" className="text-right">{fmtDeg(p.lon)}</td>
                    <td title={HOUSE_MEANING[p.house - 1]}>{p.house} <span className="text-[11px] text-muted">· {HOUSE_MEANING[p.house - 1]}</span></td>
                    <td><span className={dm.tone === 'good' ? 'text-emerald' : dm.tone === 'bad' ? 'text-danger' : 'text-muted'} title={dm.note}>{dm.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted">البيوت بطريقة «البرج الكامل» المستعملة في الكتب العربية القديمة. الحال بحسب البيت والشرف والوبال والهبوط والمثلثة.</p>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="العناصر الأربعة" icon={<Compass className="h-5 w-5" />}>
          <div className="space-y-2">
            {(['fire', 'earth', 'air', 'water'] as const).map((e) => (
              <div key={e} className="flex items-center gap-2 text-sm">
                <span className="w-14 shrink-0">{ELEMENT_META[e].name}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line/15"><div className="h-full rounded-full" style={{ width: `${(chart.elements[e] / totalEl) * 100}%`, background: ELEMENT_META[e].color }} /></div>
                <span className="w-16 shrink-0 text-left text-xs text-muted">{chart.elements[e]} من {totalEl}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="إلى أي كوكب تنتهي السلسلة؟" icon={<Repeat className="h-5 w-5" />}>
          {chart.finalDispositor ? (
            <p className="text-sm" data-testid="final-dispositor">كل الكواكب تُسلِّم في النهاية إلى <PlanetName p={chart.finalDispositor} />، لأنه في بيته. وعند أهل هذا الفن هو «مدبّر» الخريطة.</p>
          ) : <p className="text-sm">لا ينتهي التسليم إلى كوكب واحد (توجد حلقة أو أكثر من كوكب في بيته).</p>}
          <ul className="mt-2 space-y-1 text-[12px] text-muted">
            {chart.dispositorChains.filter((c) => c.length > 1).map((c, i) => <li key={i}>{c.map((p) => PLANETS[p].name).join(' ← ')}</li>)}
          </ul>
        </Card>
      </div>

      <Card title="مراحل العمر عند أبي معشر" icon={<ScrollText className="h-5 w-5" />}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3" data-testid="firdar">
          <div className="rounded-2xl border border-gold/30 bg-gold/5 p-3">
            <div className="text-[11px] text-muted">الفردار الحالي (عمرك {years})</div>
            {fir.period && <div className="mt-1 text-lg font-bold">{FIRDAR_NAME[fir.period.lord]}</div>}
            {fir.period && <div className="text-[11px] text-muted">من {fmtDate(dateAtAge(chart.date, fir.period.startAge), bplace.tz)} إلى {fmtDate(dateAtAge(chart.date, fir.period.endAge), bplace.tz)}</div>}
            {fir.sub && <div className="mt-2 text-sm">قسمه الحالي: <PlanetName p={fir.sub.lord} /><div className="text-[11px] text-muted">حتى {fmtDate(dateAtAge(chart.date, fir.sub.endAge), bplace.tz)}</div></div>}
          </div>
          <div className="rounded-2xl border border-line/15 p-3">
            <div className="text-[11px] text-muted">سنة الانتهاء الحالية</div>
            <div className="mt-1 text-lg font-bold" data-testid="profection">{ZODIAC[prof.sign]} · <PlanetName p={prof.lord} /></div>
            <div className="text-[11px] text-muted">من {fmtDate(profFrom, bplace.tz)} إلى {fmtDate(profTo, bplace.tz)} · البيت {prof.house} ({HOUSE_MEANING[prof.house - 1]})</div>
            <div className="mt-2 text-[12px]">اقتراح عملي: {PLANETS[prof.lord].practical}</div>
          </div>
          <div className="rounded-2xl border border-line/15 p-3">
            <div className="text-[11px] text-muted">القادم</div>
            {fir.next && <div className="mt-1 text-sm">فردار <b>{FIRDAR_NAME[fir.next.lord]}</b> يبدأ {fmtDate(dateAtAge(chart.date, fir.next.startAge), bplace.tz)}</div>}
            <div className="mt-1 text-sm">سنة الانتهاء التالية: <b>{ZODIAC[nextProf.sign]}</b> · <PlanetName p={nextProf.lord} /></div>
          </div>
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-gold">جدول الفردارات كاملاً</summary>
          <ul className="mt-2 grid grid-cols-1 gap-1 text-[12px] sm:grid-cols-3">
            {fir.list.map((p) => (
              <li key={p.lord} className={`rounded-lg px-2 py-1 ${fir.period?.lord === p.lord ? 'bg-gold/10 font-bold' : ''}`}>
                {FIRDAR_NAME[p.lord]}: {Math.round(p.startAge * 10) / 10}–{Math.round(p.endAge * 10) / 10} سنة
              </li>
            ))}
          </ul>
        </details>
        <p className="mt-2 text-[11px] text-muted">الفردارات: تقسيم العمر على الكواكب بحسب كون الخريطة نهارية أو ليلية، وكل فردار يُقسم سبعة أقسام. الانتهاء: ينتقل الطالع برجاً كل سنة من العمر.</p>
      </Card>

      <Card title={`عودة القمر إلى ${MANSIONS[chart.moonMansion]}`} icon={<Moon className="h-5 w-5" />}>
        <p className="mb-2 text-sm">القمر الآن في منزلة <b>{MANSIONS[moonNow.index]}</b>{moonNow.index === chart.moonMansion && <span className="text-emerald"> — وهي منزلة ميلادك</span>}. ويعود إلى منزلتك كل 27 يوماً تقريباً، ويبقى فيها نحو يوم:</p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="mansion-visits">
          {visits.map((v, i) => (
            <li key={i} className="rounded-xl border border-line/15 px-3 py-2 text-[13px]">
              <span className="block">{fmtDateTime(v.start, here.tz)}</span>
              <span className="text-[11px] text-muted">حتى {fmtDateTime(v.end, here.tz)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-muted">المنازل في الأصل لمعرفة المواسم واختيار الأوقات. اقتراح: اجعل هذا اليوم موعد مراجعتك الشهرية للأهداف الأربعة. يمكنك تفعيل تنبيهه من تبويب الإعدادات.</p>
      </Card>

      <div className="card border-line/20 text-[12px] leading-relaxed text-muted">
        <b className="text-ink">قبل أن تبني على هذه النتائج:</b> الحسابات الفلكية هنا دقيقة (تحقّقنا منها بمكتبتين مستقلتين)، أما «الأحكام» المبنية عليها فموروث تختلف فيه الكتب.
        ردّها الفارابي، وكتب ابن خلدون «فصل في إبطال صناعة النجوم»، وأطال ابن القيم في نقدها. وتكرار رقم معيّن في حساباتك (مثل 6) لا يعني شواهد مستقلة: كلما كثرت الطرق ظهر تكرار ما.
        استعملها للتأمل وتنظيم المراجعات، لا لاتخاذ قرارات مصيرية.
      </div>
    </div>
  );
}
