// «على قاعدة القبيصي»: المستولي على الحاجة وسهامها الآن (وفي الميلاد إن وُجد)، مع الاتصالات بتعريفه، والنقد بجانبه دائماً.
import { useMemo } from 'react';
import { PLANETS, ZODIAC, type Planet } from '../lib/jafr';
import { birthChart, currentSky, fmtDeg, isDayAt, signOf } from '../lib/sky';
import { birthPlaceOf } from '../lib/mytimes';
import type { Settings } from '../lib/types';
import type { Place } from '../lib/solar';
import type { CategoryId } from '../lib/requests';
import {
  ALMUTEN_TEXT, CRITIQUE, cite, ittisalat, POWER_LABEL, purposeReading, ITTISAL_TEXT, type LotInput, type PurposeReading, type Quote
} from '../lib/heritage';

const pn = (p: Planet) => PLANETS[p].name;

/** مدخلات السهام من خريطة الميلاد إن كان التاريخ والساعة محفوظين */
export function natalLotInput(s: Settings): LotInput | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.birthDate) || !/^\d{2}:\d{2}$/.test(s.myTimes.birthTime)) return null;
  const c = birthChart(s.birthDate, s.myTimes.birthTime, birthPlaceOf(s));
  return { asc: c.asc, isDay: c.isDay, planets: c.planets };
}
export function QuoteBox({ q, tone = 'src' }: { q: Quote; tone?: 'src' | 'crit' }) {
  return (
    <blockquote className={`rounded-lg border-r-4 p-2 text-[12px] leading-6 ${tone === 'crit' ? 'border-danger/50 bg-danger/5' : 'border-gold/60 bg-gold/5'}`}>
      «{q.text}»
      <div className="mt-1 text-[10px] text-muted">{cite(q)} · [نص تراثي منقول]</div>
    </blockquote>
  );
}

export function ReadingView({ r, label }: { r: PurposeReading; label: string }) {
  return (
    <div className="space-y-2" data-testid="heritage-reading">
      <div className="text-[13px] font-bold">{label}</div>
      <div className="text-[12px]">بيت الغرض: <b>البيت {r.rule.house}</b> — درجته {ZODIAC[signOf(r.cusp)]} {fmtDeg(r.cusp)}{r.rule.extraHouse ? ` (ويُنظر معه البيت ${r.rule.extraHouse})` : ''}</div>
      <QuoteBox q={r.houseText} />
      <div className="overflow-x-auto">
        <table className="w-full text-[12px]" data-testid="heritage-powers">
          <thead><tr className="text-muted"><th className="p-1 text-right">الكوكب</th><th className="p-1 text-right">حظوظه في درجة البيت</th><th className="p-1 text-right">القوى</th></tr></thead>
          <tbody>{r.almuten.all.map((x) => (
            <tr key={x.planet} className={`border-t border-line/10 ${r.almuten.winners.includes(x.planet) ? 'font-bold text-gold' : ''}`}>
              <td className="p-1">{pn(x.planet)}</td><td className="p-1">{x.parts.map((p) => `${POWER_LABEL[p.kind]} ${p.points}`).join(' + ')}</td><td className="p-1">{x.total}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <div className="text-[13px]" data-testid="heritage-almuten">
        المستولي على بيت الغرض: <b className="text-gold">{r.almuten.winners.map(pn).join(' و')}</b>{r.almuten.tie ? ' (تساوٍ في القوى؛ لا يرجّح التطبيق بينهما)' : ''}
        {r.natural && <> · الدليل بالطبع: <b>{pn(r.natural.planet)}</b> في {ZODIAC[signOf(r.natural.lon)]}{r.natural.isAlmuten ? ' — وهو المستولي نفسه' : ''}</>}
      </div>
      {r.lots.length > 0 && (
        <ul className="space-y-1 text-[12px]" data-testid="heritage-lots">
          {r.lots.map((l) => (
            <li key={l.def.id} className="rounded-lg border border-line/15 p-2">
              <b>{l.def.name}</b> في {ZODIAC[l.sign]} {fmtDeg(l.lon)} (البيت {l.houseFromAsc} من الطالع) — المستولي عليه: {l.almuten.winners.map(pn).join(' و')}
              <div className="text-[10px] text-muted">{l.formula} · القبيصي ص{l.def.page}{l.def.note ? ` · ${l.def.note}` : ''}</div>
            </li>
          ))}
        </ul>
      )}
      <div className="text-[12px]" data-testid="heritage-testimonies">«وتمزج بين الشهادات»: {r.testimonies.map((t) => `${pn(t.planet)} (${t.where.join('، ')})`).join(' · ')}</div>
    </div>
  );
}

export function HeritageCard({ cat, at, place, natal: natalProp, settings }: { cat: CategoryId | null; at: number; place: Pick<Place, 'lat' | 'lon'>; natal?: LotInput | null; settings?: Settings }) {
  const natalAuto = useMemo(() => (settings ? natalLotInput(settings) : null), [settings?.birthDate, settings?.myTimes.birthTime, settings?.myTimes.birthPlaceId]); // eslint-disable-line react-hooks/exhaustive-deps
  const natal = natalProp ?? natalAuto;
  const now = useMemo<LotInput>(() => {
    const sky = currentSky(new Date(at), place);
    return { asc: sky.asc, isDay: isDayAt(new Date(at), place), planets: sky.planets };
  }, [at, place.lat, place.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  const rNow = useMemo(() => (cat ? purposeReading(cat, now) : null), [cat, now]);
  const rNatal = useMemo(() => (cat && natal ? purposeReading(cat, natal) : null), [cat, natal]);
  const itt = useMemo(() => ittisalat(now.planets).slice(0, 6), [now]);
  return (
    <div className="space-y-3 text-[13px]" data-testid="heritage-card">
      <p className="text-[11px] text-muted">تطبيق آلي لقاعدة «المستولي على الحاجة» كما نصّ عليها القبيصي، بحسابات فلكية على جهازك. هو عرض لما يقوله الكتاب، لا حكم بأن الأمر سيقع، ولا تقدير لإرادة أحد. [حساب فلكي + نص تراثي]</p>
      <QuoteBox q={ALMUTEN_TEXT} />
      {!cat && <p data-testid="heritage-nocat">لم يتحدد للطلب باب من أبواب التطبيق، فلا يُعيَّن له بيت.</p>}
      {rNow && <ReadingView r={rNow} label={`الآن (${now.isDay ? 'نهار' : 'ليل'})`} />}
      {rNatal && <ReadingView r={rNatal} label="في خريطة ميلادك" />}
      {cat && !natal && <p className="text-[11px] text-muted">أدخل تاريخ الميلاد وساعته في «سمائي» ليُحسب المستولي في خريطة ميلادك أيضاً.</p>}
      <div>
        <div className="font-bold">الاتصالات الآن بتعريف القبيصي ({itt.length})</div>
        <ul className="text-[12px]" data-testid="heritage-ittisal">
          {itt.map((x) => <li key={`${x.light}-${x.heavy}`}>{pn(x.light)} {x.state} بـ{pn(x.heavy)} من {x.aspect} (بقي {x.gap}°)</li>)}
          {!itt.length && <li className="text-muted">لا كوكب ذاهب إلى الاتصال الآن ضمن ست درج.</li>}
        </ul>
        <details className="text-[11px]"><summary className="cursor-pointer text-muted">التعريف</summary><QuoteBox q={ITTISAL_TEXT} /></details>
      </div>
      <div className="space-y-2" data-testid="heritage-critique">
        <div className="font-bold text-danger">النقد (يُعرض مع القاعدة دائماً)</div>
        {CRITIQUE.slice(0, 3).map((q) => <QuoteBox key={q.text} q={q} tone="crit" />)}
        <p className="text-[11px] text-muted">بقية النصوص في «الأصول» داخل «التحليل».</p>
      </div>
    </div>
  );
}
