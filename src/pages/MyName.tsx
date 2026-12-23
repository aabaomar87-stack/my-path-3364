// «اسمي ووردي الشخصي»: تحليل اسم المستخدم (من الملف الشخصي فقط) ومطابقته للأسماء الحسنى بقواعد «شمس المعارف» المنقولة بصفحاتها.
import ApplyNeed from '../components/ApplyNeed';
import { useMemo, useState } from 'react';
import { BookOpenCheck, Search } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, PageHeader, Tabs } from '../components/ui';
import { DEFAULT_ABJAD, type AbjadOptions, type LetterElement } from '../lib/abjad';
import { CATEGORIES, CATEGORY, type CategoryId } from '../lib/requests';
import { currentHour, PLANETS } from '../lib/jafr';
import { placeNow } from '../lib/solar';
import { calcOpts, placeOf } from '../lib/mytimes';
import { weekday } from '../lib/dates';
import { hourNames, readSlot, slotAt } from '../lib/hourKB';
import { callForm } from '../lib/nameMatch';
import {
  analyzeName, CRIT_LABEL, deepSearch, FORM_LABEL, formText, mazjFirstLine, RULE_STATE_LABEL, STATED_COUNTS, taksir, UNSTUDIED,
  WIRD_EDITION, WIRD_NOTE, WIRD_RULES, type Candidate, type CritStatus, type SearchReport, type Target
} from '../lib/personalWird';
import type { RouteId } from '../components/Layout';
import FajrWird from '../components/FajrWird';
import WafqCard from '../components/WafqCard';
import HourWird from '../components/HourWird';
import { NeedWird, OccasionDuas } from '../components/WirdTabs';

type Tab = 'fajr' | 'hour' | 'need' | 'apply' | 'occasion' | 'analysis' | 'matches' | 'full' | 'taksir' | 'wafq' | 'natures' | 'now' | 'purpose' | 'calendar' | 'sources';
const TABS: { id: Tab; label: string }[] = [
  { id: 'fajr', label: 'ورد الفجر' }, { id: 'hour', label: 'ورد الساعة' }, { id: 'need', label: 'ورد الحاجة' }, { id: 'apply', label: 'التطبيق على حاجتي' }, { id: 'occasion', label: 'أدعية المناسبات' },
  { id: 'analysis', label: 'تحليل الاسم' }, { id: 'matches', label: 'الأسماء الموافقة' }, { id: 'full', label: 'التوافق الشامل' },
  { id: 'taksir', label: 'البسط والتكسير' }, { id: 'wafq', label: 'الأوفاق' }, { id: 'natures', label: 'طبائع الحروف' },
  { id: 'now', label: 'الأذكار الآن' }, { id: 'purpose', label: 'الأذكار بحسب الغرض' }, { id: 'calendar', label: 'التقويم الكوكبي' },
  { id: 'sources', label: 'المصادر والتحقيقات' }
];
const EL: Record<LetterElement, string> = { fire: 'نار', air: 'هواء', water: 'ماء', earth: 'تراب' };
const ST_CLASS: Record<CritStatus, string> = { met: 'text-emerald-500', derived: 'text-sky-400', unmet: 'text-rose-400', unverifiable: 'text-amber-400', 'not-required': 'text-muted' };

function useTargets(): { targets: Target[]; opts: AbjadOptions } {
  const { data } = useStore();
  const mt = data.settings.myTimes;
  const opts: AbjadOptions = { ...DEFAULT_ABJAD, school: mt.abjad };
  const n = mt.profileName.trim(); const f = (mt.profileFather ?? '').trim(); const m = mt.profileMother.trim();
  const targets: Target[] = [];
  if (n) targets.push({ key: 'name', label: 'الاسم الأول', text: n });
  if (n && f) targets.push({ key: 'full', label: 'الاسم مع اسم الأب', text: `${n} ${f}` });
  if (n && m) targets.push({ key: 'mother', label: 'الاسم مع اسم الأم', text: `${n} ${m}` });
  return { targets, opts };
}

const Combo = ({ c }: { c: Candidate }) => (
  <span><b className="text-gold">{c.names.map((n) => (c.form === 'ya' ? callForm(n) : formText(n, c.form))).join(' + ')}</b>{' '}
    <span className="tabular-nums text-muted" dir="ltr">{c.values.join(' + ')} = {c.total}</span></span>
);

function Matrix({ c }: { c: Candidate }) {
  return (
    <table className="mt-1 w-full text-[11px]" data-testid="wird-matrix">
      <tbody>{c.criteria.map((x) => (
        <tr key={x.id} className="border-t border-line/20" data-testid="wird-crit">
          <td className="py-0.5 font-bold">{x.label}</td>
          <td className={`py-0.5 ${ST_CLASS[x.status]}`}>{CRIT_LABEL[x.status]}</td>
          <td className="py-0.5 text-muted">{x.detail} <span className="opacity-70">({x.src})</span></td>
        </tr>))}</tbody>
    </table>
  );
}

export default function MyName({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const { targets, opts } = useTargets();
  const [tab, setTab] = useState<Tab>('hour');
  const nameTab = !['fajr', 'hour', 'need', 'apply', 'occasion'].includes(tab);
  const [cats, setCats] = useState<CategoryId[]>([]);
  const [busy, setBusy] = useState(false);
  const [reports, setReports] = useState<SearchReport[] | null>(null);
  const analyses = useMemo(() => targets.map((t) => ({ t, a: analyzeName(t.text, opts) })), [targets.map((t) => t.text).join('|'), opts.school]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = () => {
    setBusy(true); setReports(null);
    setTimeout(() => { setReports(targets.map((t) => deepSearch(t, cats, opts))); setBusy(false); }, 30);
  };
  const toggleCat = (c: CategoryId) => { setCats((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c])); setReports(null); };

  const s = data.settings;
  const now = useMemo(() => {
    const place = placeOf(s); const pn = placeNow(place, new Date());
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const r = readSlot(slotAt(weekday(ch.pd.date), ch.hour.index));
    return { planet: ch.hour.planet, r, names: hourNames(r, 8) };
  }, [s]);

  const first = analyses[0]?.a;
  return (
    <div>
      <PageHeader eyebrow="محرك التوافق الشخصي" title="وردي — اسمي ووردي الشخصي"
        subtitle="حساب اسمك ومطابقته للأسماء الحسنى بقواعد «شمس المعارف» المنقولة بصفحاتها. الحساب صحيح، والنتيجة ليست «اسماً أعظم» ثابتاً لك، وقيمة الاسم ليست عدد ذكره." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'fajr' && <FajrWird />}
      {tab === 'hour' && <HourWird go={go} />}
      {tab === 'need' && <NeedWird />}
      {tab === 'apply' && <ApplyNeed />}
      {tab === 'occasion' && <OccasionDuas />}
      {!targets.length ? (nameTab && (
        <Card><p className="text-sm" data-testid="wird-empty">أدخل اسمك (واسم أبيك وأمك اختيارياً) في الملف الشخصي؛ يبقى على جهازك فقط.</p>
          <button className="btn-gold mt-2 min-h-[44px] px-4" onClick={() => go('basma')}>افتح الملف الشخصي</button></Card>
      )) : (
        <>
          {nameTab && <Card className="mb-4">
            <div className="text-[13px]">
              <div className="mb-1 font-bold">الحاجة (اختياري، تدخل في شرط «الحال والحاجة» ص165 و440):</div>
              <div className="flex flex-wrap gap-1" data-testid="wird-cats">
                {CATEGORIES.filter((c) => c.id !== 'eye').map((c) => (
                  <button key={c.id} onClick={() => toggleCat(c.id)} className={`rounded-full border px-2 py-1 text-[12px] ${cats.includes(c.id) ? 'border-gold bg-gold/15 text-gold' : 'border-line/40'}`}>{c.title}</button>
                ))}
              </div>
              <button className="btn-gold mt-3 inline-flex min-h-[48px] items-center gap-2 px-5" onClick={run} disabled={busy} data-testid="wird-deep">
                <Search className="h-4 w-4" />{busy ? 'جارٍ البحث…' : 'ابدأ البحث العميق'}
              </button>
              <p className="mt-1 text-[11px] text-muted">يفحص المفرد والاثنين والثلاثة والأربعة من 100 اسم، مجردةً ومع «ال» ومع «يا» كلاً على حدة، لكل صيغة من صيغ اسمك.</p>
            </div>
          </Card>}

          {tab === 'analysis' && analyses.map(({ t, a }) => (
            <Card key={t.key} title={`${t.label}: ${t.text}`} className="mb-3">
              <div className="grid gap-1 text-[13px] sm:grid-cols-2" data-testid="wird-analysis">
                <div>المشرقي: <b className="tabular-nums text-gold" data-testid="wird-mashriqi">{a.mashriqi}</b> · المغربي: <b className="tabular-nums">{a.maghribi}</b></div>
                <div>الجمل الصغير: ÷12 = {a.small.mod12}، ÷9 = {a.small.mod9}، ÷7 = {a.small.mod7}</div>
                <div>الحروف المكتوبة: {a.written} · الملفوظة (المشدد حرفان، ص547): {a.spoken}</div>
                <div>المكرر: {a.repeated.length ? a.repeated.join('، ') : 'لا شيء'} · العدد {a.parity} (ص228: الفرد «يقتضي الإفراد» والزوج «الائتلاف»)</div>
              </div>
              <div className="mt-2 overflow-x-auto"><table className="w-full text-[12px]"><thead><tr className="text-muted"><th>الحرف</th><th>مشرقي</th><th>مغربي</th><th>نوراني</th><th>شمسي</th></tr></thead>
                <tbody>{a.letters.map((l, i) => <tr key={i} className="border-t border-line/20 text-center"><td>{l.char}</td><td>{l.value}</td><td>{l.valueMaghribi}</td><td>{l.nurani ? 'نوراني' : 'ظلماني'}</td><td>{l.sun ? 'شمسي' : 'قمري'}</td></tr>)}</tbody></table></div>
            </Card>
          ))}

          {(tab === 'matches' || tab === 'full') && (!reports ? (
            <Card><p className="text-sm text-muted" data-testid="wird-need-run">اضغط «ابدأ البحث العميق».</p></Card>
          ) : reports.map((r) => {
            const top = r.candidates.slice(0, tab === 'matches' ? 30 : 8);
            return (
              <Card key={r.target.key} title={`${r.target.label} (${r.analysis.mashriqi})`} className="mb-3">
                <div className="text-[12px]" data-testid="wird-report">
                  <p className="text-muted" data-testid="wird-checked">فُحصت {r.checked.toLocaleString('ar')} تركيبة.</p>
                  <ul className="my-1 grid gap-0.5 sm:grid-cols-3">{(['bare', 'al', 'ya'] as const).map((f) => (
                    <li key={f}>{FORM_LABEL[f]}: مفرد {r.counts[f].singles}، اثنان {r.counts[f].pairs}، ثلاثة {r.counts[f].triples}، أربعة {r.counts[f].quads}</li>))}</ul>
                  {!top.length && <p>لا تركيب يساوي هذا العدد.</p>}
                  <ol className="mr-4 list-decimal space-y-1">{top.map((c, i) => (
                    <li key={i} data-testid="wird-cand">
                      <Combo c={c} /> <span className="text-muted">— {FORM_LABEL[c.form]}؛ الحروف {c.letters}/{r.analysis.written}{c.lettersMatch ? ' (متساوية)' : ''}{c.needHit ? '؛ فيه اسم من أسماء الحاجة' : ''}</span>
                      {tab === 'full' && <Matrix c={c} />}
                    </li>))}</ol>
                  {tab === 'full' && <p className="mt-2 text-[11px]" data-testid="wird-verdict">لم يكتمل «التوافق الشامل» لأي تركيب: الكسر (التكسير) والوفق يتحققان تبعاً متى تساوى العدد وعدد الحروف فلا يُعدّان دليلين مستقلين، والصورة لم يعرّفها النص صراحة. الترتيب بعدد الشروط المحسوبة المتحققة (العدد، ثم الحروف، ثم الحاجة).</p>}
                </div>
              </Card>
            );
          }))}

          {tab === 'taksir' && first && (() => {
            const tk = taksir(targets[0].text, opts);
            return (
              <Card title="البسط والتكسير (ص547)">
                <div className="space-y-2 text-[12px]" data-testid="wird-taksir">
                  <div>البسط بهجاء ص547: {first.bast547.spelled.join('، ')} — {first.bast547.letters} حرفاً، عدده {first.bast547.total}{first.bast547.analog.length ? ` (على القياس لا بالنص: ${first.bast547.analog.join(' ')})` : ''}</div>
                  <div>البسط بالهجاء المشهور (بالهمزة): {first.bastCommon.spelled.join('، ')} — {first.bastCommon.letters} حرفاً، عدده {first.bastCommon.total}</div>
                  <p className="text-muted">الهجاءان مختلفان، فيُعرضان منفصلين ولا يُختار أحدهما للوصول إلى تطابق.</p>
                  <div className="overflow-x-auto"><table className="text-center"><tbody>{tk.rows.map((row, i) => <tr key={i}>{row.map((ch, j) => <td key={j} className="border border-line/30 px-2">{ch}<div className="text-[10px] text-muted">{tk.values[i][j]}</div></td>)}<td className="px-2 text-gold">{tk.rowSums[i]}</td></tr>)}</tbody></table></div>
                  <p className="text-[11px] text-muted">كل صف وكل عمود = {tk.total}: لازم للطريقة (كل حرف مرة في كل صف وعمود)، فلا يُعدّ دليلاً مستقلاً.</p>
                  <div>المزج (ص51، السطر الأول فقط): مثال الكتاب «البر» + «عمرو» = {mazjFirstLine('البر', 'عمرو').join(' ')}؛ وبعده خطوات غير واضحة في المطبوع فلم تُنفَّذ.</div>
                </div>
              </Card>
            );
          })()}

          {tab === 'wafq' && (
            <Card title="الأوفاق — الوفق المثلث"><WafqCard targets={analyses.map(({ t, a }) => ({ label: `${t.label}: ${t.text}`, n: opts.school === 'maghribi' ? a.maghribi : a.mashriqi }))} /></Card>
          )}

          {tab === 'natures' && first && (
            <Card title="طبائع الحروف"><div className="text-[12px]" data-testid="wird-natures">
              <table className="w-full text-center"><thead><tr className="text-muted"><th>الحرف</th><th>المشرقي</th><th>المغربي (ابن خلدون ج1 ص665)</th></tr></thead>
                <tbody>{first.letters.map((l, i) => <tr key={i} className="border-t border-line/20"><td>{l.char}</td><td>{EL[l.element]}</td><td>{EL[l.elementMaghribi]}</td></tr>)}</tbody></table>
              <p className="mt-1">المجموع — المشرقي: {(Object.keys(EL) as LetterElement[]).map((k) => `${EL[k]} ${first.elements[k]}`).join('، ')} · المغربي: {(Object.keys(EL) as LetterElement[]).map((k) => `${EL[k]} ${first.elementsMaghribi[k]}`).join('، ')}</p>
              <p className="mt-1">النورانية (ص253: «طرق سمعك النصيحة»): {first.nurani} · الظلمانية: {first.zulmani}. في المطبوع «ثيب» للظلمانية وفيها الياء النورانية، فالظلمانية هنا ما ليس نورانياً.</p>
              <p className="mt-1 text-muted">الجدولان لا يُدمجان. الطبائع لم تُشترط في نص المقارنة (غير مطلوبة وفق المنهج)، والتقسيم الشمسي والقمري لغوي.</p>
            </div></Card>
          )}

          {tab === 'now' && (
            <Card title={`الساعة الآن: ${PLANETS[now.planet].name}`}><div className="text-[13px]" data-testid="wird-now">
              <ul className="space-y-1">{now.names.map((n) => <li key={n.name}><b className="text-gold">يا {n.name}</b> — {n.purpose || n.meaning} — {n.bare} <span className="text-[11px] text-muted">(عدد الاسم دون «يا»، لا عدد تلاوة)</span></li>)}</ul>
              <p className="mt-1 text-[11px] text-muted">ربط الاسم بساعة الكوكب اجتهاد رمزي: ص165 يذكر «وقت يناسب الاسم» ولا يحدده.</p>
            </div></Card>
          )}

          {tab === 'purpose' && (
            <Card title="الأذكار بحسب الغرض"><div className="space-y-2 text-[12px]" data-testid="wird-purpose">
              {(cats.length ? cats : CATEGORIES.filter((c) => c.id !== 'eye').map((c) => c.id)).map((c) => (
                <div key={c}><b>{CATEGORY[c].title}:</b> {CATEGORY[c].names.map((n) => `يا ${n}`).join('، ')}</div>
              ))}
              <p className="text-muted">ص439: «أن تنظر إلى تلك الحاجة وما يناسبها من أسماء الله… والتلاوة عدد الاسم» — قولٌ في طريق مشروط بالرياضة. العدد الوحيد المنصوص في الصفحات المراجعة: {STATED_COUNTS.map((x) => `${x.name} ${x.count} مرة (ص${x.page})`).join('، ')}.</p>
            </div></Card>
          )}

          {tab === 'calendar' && (
            <Card title="التقويم الكوكبي"><div className="text-[13px]">
              <p>أوقات ساعات الكواكب لأسبوعك، بنصوص منافعها، في «دليل الساعات».</p>
              <button className="btn-gold mt-2 min-h-[44px] px-4" onClick={() => go('calendar')} data-testid="wird-calendar">افتح الساعات والتقويم</button>
            </div></Card>
          )}

          {tab === 'sources' && (
            <Card title="المصادر والتحقيقات" icon={<BookOpenCheck className="h-5 w-5" />}><div className="space-y-2 text-[12px]" data-testid="wird-sources">
              <p className="font-bold">{WIRD_EDITION} — من صور الصفحات.</p>
              <ul className="space-y-2">{WIRD_RULES.map((r) => (
                <li key={r.id} className="rounded-xl border border-line/30 p-2" data-testid="wird-rule">
                  <div className="font-bold">{r.title} <span className="text-muted">— ص{r.page} — {RULE_STATE_LABEL[r.state]}</span></div>
                  {r.text && <blockquote className="mt-1 border-r-2 border-gold/60 pr-2">«{r.text}»</blockquote>}
                  <div className="mt-1">الخطوات: {r.steps}{r.example ? ` · المثال: ${r.example}` : ''}</div>
                  {r.conditions && <div>الشروط: {r.conditions}</div>}
                  {r.count && <div>العدد: {r.count}</div>}
                  <div className="text-muted">التحقق: {r.verify}</div>
                </li>))}</ul>
              <div className="font-bold">لم يُدرس:</div>
              <ul className="mr-4 list-disc">{UNSTUDIED.map((u) => <li key={u.title}>{u.title}: {u.why}</li>)}</ul>
            </div></Card>
          )}
          <p className="mt-3 text-[11px] text-muted" data-testid="wird-note">{WIRD_NOTE}</p>
        </>
      )}
    </div>
  );
}
