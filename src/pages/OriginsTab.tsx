// تبويب «الأصول»: ما نُقل من كتب الأحكام ونقدها، وما يحسبه التطبيق على قواعدها — منفصلاً وبمصدره وصفحته.
import { useMemo, useState } from 'react';
import { BookOpen, Calculator, Scale, ScrollText } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from '../components/ui';
import { HeritageCard, natalLotInput, QuoteBox } from '../components/HeritageCard';
import { useNow } from '../components/AnalysisView';
import { PLANETS, SIGN_RULER, ZODIAC, type Planet } from '../lib/jafr';
import { currentSky, fmtDeg, isDayAt } from '../lib/sky';
import { placeOf } from '../lib/mytimes';
import { CATEGORIES, type CategoryId } from '../lib/requests';
import {
  ALMUTEN_EXAMPLE, almutenOf, CAZIMI_TEXT, computeLots, CRITIQUE, DEBATE_NOTE, EXALT_DEGREE, faceLord, HERITAGE_SOURCES, HOUSE_TEXT, JOY,
  KHALDUN_LETTERS, LOTS_SKIPPED, PLANET_LORE, HOUR_LORDS_KABIR, HOUR_LORDS_TAFHIM, TAFHIM_NOTE, PLANET_SIGNIF, PLANET_SIGNIF_CAVEAT, POWER_LABEL, TERMS, TRIPLICITY3, UNAVAILABLE, type HeritageSourceId
} from '../lib/heritage';

const pn = (p: Planet) => PLANETS[p].name;
const PLANET_ORDER: Planet[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];

export default function OriginsTab() {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const now = useNow(60000);
  const [cat, setCat] = useState<CategoryId>((s.requests.goals[0] as CategoryId) ?? 'wealth');
  const natal = useMemo(() => natalLotInput(s), [s.birthDate, s.myTimes.birthTime, s.myTimes.birthPlaceId]); // eslint-disable-line react-hooks/exhaustive-deps
  const lotsInput = useMemo(() => {
    if (natal) return { input: natal, label: 'خريطة ميلادك' };
    const sky = currentSky(new Date(now), place);
    return { input: { asc: sky.asc, isDay: isDayAt(new Date(now), place), planets: sky.planets }, label: 'الآن (لا توجد ساعة ميلاد محفوظة)' };
  }, [natal, now, place.lat, place.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  const lots = useMemo(() => computeLots(lotsInput.input), [lotsInput]);
  // تحقق حيّ من مثال القبيصي: البيت الثاني في 5° من الحمل نهاراً
  const check = almutenOf(5, true);

  return (
    <div className="space-y-4" data-testid="origins-tab">
      <Card title="الكتب وما أُخذ منها" icon={<BookOpen className="h-5 w-5" />}>
        <ul className="space-y-1 text-[13px]" data-testid="origins-books">
          {(Object.keys(HERITAGE_SOURCES) as HeritageSourceId[]).map((k) => (
            <li key={k}><b>{HERITAGE_SOURCES[k].author}، «{HERITAGE_SOURCES[k].title}»</b> <span className={`chip ${HERITAGE_SOURCES[k].kind === 'نقد' ? 'text-danger' : ''}`}>{HERITAGE_SOURCES[k].kind}</span>
              <div className="text-[11px] text-muted">{HERITAGE_SOURCES[k].edition} — {HERITAGE_SOURCES[k].via ?? 'عن النسخة الرقمية في مشروع OpenITI'}</div></li>
          ))}
        </ul>
        <div className="mt-3 text-[12px]" data-testid="origins-unavailable">
          <div className="font-bold">لم يُنقل منها شيء، أو نُقل منها جزء محدود</div>
          <ul className="list-disc pr-4">{UNAVAILABLE.map((u) => <li key={u.title}>{u.title}: {u.why}</li>)}</ul>
        </div>
        <p className="mt-2 text-[11px] text-muted">كل نص هنا بلفظه، والحذف معلَّم بـ«…». الحساب تطبيق آلي للقاعدة كما في الكتاب، لا دليل على صحتها. ونصوص النقد معروضة معه.</p>
      </Card>

      <Card title="المستولي على الحاجة" icon={<Calculator className="h-5 w-5" />}>
        <label className="mb-2 block text-[12px]">الغرض
          <select className="input mt-1" value={cat} onChange={(e) => setCat(e.target.value as CategoryId)} data-testid="origins-cat">
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        <HeritageCard cat={cat} at={now} place={place} natal={natal} />
      </Card>

      <Card title={`السهام (${lotsInput.label})`} icon={<ScrollText className="h-5 w-5" />}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[12px]" data-testid="origins-lots">
            <thead><tr className="text-muted"><th className="p-1 text-right">السهم</th><th className="p-1 text-right">الموضع</th><th className="p-1 text-right">البيت</th><th className="p-1 text-right">رب برجه</th><th className="p-1 text-right">طريقة الأخذ</th></tr></thead>
            <tbody>{lots.map((l) => (
              <tr key={l.def.id} className="border-t border-line/10">
                <td className="p-1 font-bold">{l.def.name}</td><td className="p-1">{ZODIAC[l.sign]} {fmtDeg(l.lon)}</td><td className="p-1">{l.houseFromAsc}</td><td className="p-1">{pn(l.lord)}</td>
                <td className="p-1 text-[11px]">{l.formula} · ص{l.def.page}</td>
              </tr>))}</tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted">القاعدة (القبيصي ص140): «تأخذ ما بين الشمس والقمر وتلقيه من الطالع وذلك بأن تزيد عليه درجات الطالع». البيوت المستعملة لدرجة البيت ولربّه متساوية من درجة الطالع (تبسيط من التطبيق). {LOTS_SKIPPED}</p>
      </Card>

      <Card title="الحظوظ الخمسة وقواها" icon={<Scale className="h-5 w-5" />}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[11px]" data-testid="origins-dignities">
            <thead><tr className="text-muted"><th className="p-1 text-right">البرج</th><th className="p-1 text-right">البيت (5)</th><th className="p-1 text-right">الشرف (4)</th><th className="p-1 text-right">المثلثة نهاراً/ليلاً/الشريك (3)</th><th className="p-1 text-right">الحدود (2)</th><th className="p-1 text-right">الوجوه (1)</th></tr></thead>
            <tbody>{ZODIAC.map((z, i) => {
              const ex = PLANET_ORDER.find((p) => EXALT_DEGREE[p][0] === i);
              let acc = 0;
              return (
                <tr key={z} className="border-t border-line/10">
                  <td className="p-1 font-bold">{z}</td><td className="p-1">{pn(SIGN_RULER[i])}</td><td className="p-1">{ex ? `${pn(ex)} ${EXALT_DEGREE[ex][1]}°` : '—'}</td>
                  <td className="p-1">{TRIPLICITY3[i % 4].map(pn).join(' / ')}</td>
                  <td className="p-1">{TERMS[i].map(([p, n]) => { const t = `${pn(p)} ${acc}–${acc + n}`; acc += n; return t; }).join('، ')}</td>
                  <td className="p-1">{[0, 10, 20].map((d) => pn(faceLord(i * 30 + d))).join('، ')}</td>
                </tr>);
            })}</tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted">الأشراف ص22، المثلثات ص22–24، حدود المصريين ص26، الوجوه ص28، القوى ص32 — القبيصي.</p>
        <div className="mt-2 rounded-xl border border-line/20 p-2 text-[12px]" data-testid="origins-check">
          <div className="font-bold">تحقق من مثال الكتاب</div>
          <QuoteBox q={ALMUTEN_EXAMPLE} />
          حساب التطبيق للدرجة نفسها نهاراً: {check.all.map((x) => `${pn(x.planet)} ${x.total} (${x.parts.map((p) => POWER_LABEL[p.kind]).join('+')})`).join('، ')} ← المستولي: <b className="text-gold">{check.winners.map(pn).join(' و')}</b>
        </div>
      </Card>

      <Card title="البيوت الاثنا عشر وأفراح الكواكب">
        <ol className="space-y-1 text-[12px]" data-testid="origins-houses">
          {HOUSE_TEXT.map((q, i) => <li key={i}><b>{i + 1}.</b> «{q.text}» <span className="text-[10px] text-muted">ص{q.page}</span>{PLANET_ORDER.filter((p) => JOY[p] === i + 1).map((p) => <span key={p} className="chip mr-1">فرح {pn(p)}</span>)}</li>)}
        </ol>
      </Card>

      <Card title="الكواكب السبعة عند القبيصي">
        <ul className="space-y-2" data-testid="origins-planets">
          {PLANET_ORDER.map((p) => (
            <li key={p}><div className="text-[12px]"><b>{pn(p)}</b> · {PLANET_LORE[p].nature} · يومه {PLANET_LORE[p].day} · جرمه {PLANET_LORE[p].orb}° · سنو فرداريته {PLANET_LORE[p].firdar}</div><QuoteBox q={PLANET_LORE[p].quote} /></li>
          ))}
        </ul>
        <div className="mt-2"><QuoteBox q={CAZIMI_TEXT} /></div>
        <p className="text-[11px] text-muted">عُدّل حد «الصميم» في التطبيق إلى 16 دقيقة اتباعاً لهذا النص.</p>
      </Card>

      <Card title="أرباب الأيام والساعات: أبو معشر والبيروني">
        <div className="space-y-2" data-testid="origins-hour-lords">
          <div className="text-[12px] font-bold">«المدخل الكبير»، القول السادس، الفصلان 32–33</div>
          {HOUR_LORDS_KABIR.map((q, i) => <QuoteBox key={i} q={q} />)}
          <div className="text-[12px] font-bold">«التفهيم»، الفقرات 390–391 و393</div>
          <div data-testid="origins-tafhim" className="space-y-2">{HOUR_LORDS_TAFHIM.map((q, i) => <QuoteBox key={i} q={q} tone={i ? 'crit' : 'src'} />)}</div>
          <p className="text-[11px] text-muted">{TAFHIM_NOTE}</p>
          <p className="text-[11px] text-muted">التحقق: حساب الساعات في التطبيق (الترتيب الكلداني، الساعة الأولى لصاحب اليوم، 168 ساعة في الأسبوع، النهار من الشروق والليل من الغروب) مطابق لنص أبي معشر ونص البيروني، ومختبر آلياً.</p>
        </div>
      </Card>

      <Card title="الكواكب السبعة في «المدخل الكبير»">
        <div className="space-y-2" data-testid="origins-signif">
          <QuoteBox q={PLANET_SIGNIF_CAVEAT} />
          {PLANET_ORDER.map((p) => <div key={p}><div className="text-[12px] font-bold">{pn(p)}</div><QuoteBox q={PLANET_SIGNIF[p]} /></div>)}
          <p className="text-[11px] text-muted">منقول ما يتصل بالمنافع من كل فقرة، والمحذوف (ومنه دلالات الشر والأخلاق المذمومة) معلَّم بـ«…». هذه دلالات الكوكب عامة عند أبي معشر، لا منافع ساعة بعينها؛ ولم يذكر أبو معشر في هذا الفصل منفعة لساعة.</p>
        </div>
      </Card>

      <Card title="الحروف والطبائع عند ابن خلدون">
        <QuoteBox q={KHALDUN_LETTERS} />
        <p className="text-[11px] text-muted">هذا توزيع المغاربة (على ترتيب حروفهم)، ويستعمله التطبيق في «الطبع الغالب» حين تختار المدرسة المغربية؛ والمشرقية على ترتيب أبجد. وابن خلدون نفسه يقول إن مستند هذا «الذوق والكشف» لا القياس.</p>
      </Card>

      <Card title="النقد" icon={<Scale className="h-5 w-5 text-danger" />}>
        <div className="space-y-2" data-testid="origins-critique">
          {CRITIQUE.map((q) => <div key={q.text}><div className="text-[12px] font-bold">{q.point}</div><QuoteBox q={q} tone="crit" /></div>)}
        </div>
        <div className="mt-3 text-[12px]">
          <div className="font-bold">مناظرة بين الطرفين</div>
          <p className="text-[11px] text-muted">القبيصي يذكر في مقدمة كتابه أنه ردّ على رسالة علي بن عيسى في إبطال الأحكام، وابن القيم ينقل الرسالة نفسها ويؤيدها:</p>
          <QuoteBox q={DEBATE_NOTE.qabisi} />
          <QuoteBox q={DEBATE_NOTE.qayyim} tone="crit" />
        </div>
      </Card>
    </div>
  );
}
