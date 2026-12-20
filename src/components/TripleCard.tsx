// بطاقة التحليل الثلاثي: الجفر + الفلك + الرمل، بقواعد معروضة وبلا نسب.
import { useMemo } from 'react';
import { Dice5, Layers } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { tripleAnalysis, SIGNAL_LABEL, VERDICT_LABEL, type Verdict } from '../lib/triple';
import { CATEGORY, type CategoryId } from '../lib/requests';
import { personalPlanets, PLANETS } from '../lib/jafr';
import { placeOf } from '../lib/mytimes';
import { figureOf, keyOf, metaOf, randomMothers, CLASS_LABEL } from '../lib/geomancy';
import { KIND_META } from '../lib/sources';
import { uid } from '../lib/crypto';

const VERDICT_COLOR: Record<Verdict, string> = { agree: 'border-emerald/40 text-emerald', partial: 'border-gold/40 text-gold', conflict: 'border-danger/40 text-danger', insufficient: 'border-line/30 text-muted', 'no-text': 'border-line/30 text-muted' };
const fmt = (ms: number, tz: number) => new Date(ms + tz * 3600000).toISOString().slice(11, 16);
const Tag = ({ k }: { k: keyof typeof KIND_META }) => <span className={`text-[10px] ${KIND_META[k].color}`}>[{KIND_META[k].label}]</span>;

export default function TripleCard({ cat, question, now, onRaml }: { cat: CategoryId; question: string; now: number; onRaml?: () => void }) {
  const { data, update } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const pp = personalPlanets(s.myTimes.profileName, s.myTimes.profileMother, s.birthDate, s.myTimes.abjad);
  const cast = useMemo(() => {
    const qn = question.trim();
    const list = [...data.casts].sort((a, b) => b.at - a.at);
    return list.find((c) => c.question === qn) ?? null;
  }, [data.casts, question]);
  const mothers = cast ? cast.mothers.map(figureOf) : null;
  const t = useMemo(() => tripleAnalysis(cat, { place, settings: s, now, personalTotal: pp.reading?.total ?? null, personalPlanets: pp.list, mothers }), [cat, place, s, now, pp.reading?.total, pp.list.join(), cast?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const c = CATEGORY[cat];
  const digital = () => update('casts', (l) => [...l, { id: uid(), at: Date.now(), question: question.trim(), method: 'random', mothers: randomMothers().map(keyOf) }]);

  return (
    <Card title={<span data-testid="triple-title">التحليل الثلاثي · {c.icon} {c.title}</span>} icon={<Layers className="h-5 w-5" />}>
      <div className={`mb-3 rounded-xl border p-3 ${VERDICT_COLOR[t.verdict]}`} data-testid="triple-verdict">
        <div className="text-lg font-bold">{VERDICT_LABEL[t.verdict]}</div>
        <div className="text-[12px] text-ink">{t.explanation}</div>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-line/15 p-3 text-[13px]" data-testid="triple-jafr">
          <div className="mb-1 font-bold">١ · الجفر <Tag k="math" /></div>
          {t.jafr.personal ? <div>عددك (الاسم + الأم) = <b>{t.jafr.personal}</b> ← {t.jafr.personalReduce!.join(' ← ')}</div> : <div className="text-muted">أدخل اسمك واسم أمك في «أوقاتي» ليظهر عددك.</div>}
          <div className="mt-1">أسماء الباب: {t.jafr.names.map((n) => <span key={n.name} className="ml-1 inline-block">{n.name} <b className="text-gold">{n.value}</b></span>)}</div>
          {t.jafr.matches.length > 0 && <div className="mt-1">موافقات تامة لعددك: {t.jafr.matches.map((m) => m.names.join(' + ')).join('، ')}</div>}
          {t.jafr.personal && !t.jafr.matches.length && <div className="mt-1 text-muted">لا موافقة تامة بين عددك وأسماء الباب.</div>}
          <div className="mt-1 text-[11px] text-muted">{t.jafr.note} <Tag k="heritage" /> {VERDICT_LABEL['no-text']}</div>
        </div>
        <div className="rounded-xl border border-line/15 p-3 text-[13px]" data-testid="triple-astro">
          <div className="mb-1 font-bold">٢ · الفلك <Tag k="astro" /></div>
          <div>كوكب الباب: <b style={{ color: PLANETS[t.astro.planet].color }}>{PLANETS[t.astro.planet].name}</b> — {t.astro.planetState.retro ? 'راجع' : 'مستقيم'}، {t.astro.planetState.sun}</div>
          <div>الساعة الآن: {PLANETS[t.astro.hourPlanet].name}{t.astro.hourIsPlanet && <b className="text-emerald"> (ساعة الباب جارية)</b>} · متبقٍ {Math.round(t.astro.minutesLeft)} د</div>
          {t.astro.next ? <div>أقرب ساعة {PLANETS[t.astro.planet].name}: <span dir="ltr">{fmt(t.astro.next.start, place.tz)}–{fmt(t.astro.next.end, place.tz)}</span></div> : <div className="text-muted">لا ساعة له في 24 ساعة.</div>}
          <ul className="mt-1 list-disc pr-4 text-[12px]">{t.astro.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          <div className="mt-1 text-[12px]">الدلالة: <b>{SIGNAL_LABEL[t.astro.signal]}</b> <Tag k="heritage" /></div>
        </div>
        <div className="rounded-xl border border-line/15 p-3 text-[13px]" data-testid="triple-raml">
          <div className="mb-1 font-bold">٣ · الرمل <Tag k="math" /></div>
          {t.raml ? (
            <>
              <div className="text-[11px] text-muted">ضربة {new Date(cast!.at).toLocaleString('ar')} · {cast!.method === 'random' ? 'توليد رقمي (محاكاة)' : cast!.method === 'mothers' ? 'أمهات مباشرة' : 'ضرب يدوي'}</div>
              <ul className="mt-1 list-disc pr-4 text-[12px]">{t.raml.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <div className="text-[12px]">الشاهدان: {metaOf(t.raml.rightWitness).ar} / {metaOf(t.raml.leftWitness).ar}</div>
              <div className="text-[12px]">بيوت الباب الأخرى: {c.houses.slice(1).map((h) => `البيت ${h}`).join('، ')}</div>
              <div className="mt-1 text-[12px]">الدلالة: <b>{SIGNAL_LABEL[t.raml.signal]}</b> <Tag k="heritage" /></div>
              <div className="text-[11px] text-muted">({CLASS_LABEL[metaOf(t.raml.figure).cls]} = تصنيف موروث للشكل، لا حكم على الواقع)</div>
            </>
          ) : <div className="text-muted">لم يُضرب الرمل لهذا الطلب بعد.</div>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button className="btn-ghost px-2 py-1 text-xs" onClick={digital} data-testid="triple-digital"><Dice5 className="ml-1 inline h-3.5 w-3.5" />توليد رقمي</button>
            {onRaml && <button className="btn-ghost px-2 py-1 text-xs" onClick={onRaml}>ضرب يدوي في لوحة الرمل</button>}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        قاعدة الدمج المعروضة: يُقارَن اتجاه الفلك باتجاه الرمل؛ فإن اتفقا فـ«توافق رمزي»، وإن كان أحدهما ممتزجاً فـ«جزئي»، وإن تعاكسا فـ«تعارض»، وبلا ضربة رمل «بيانات غير كافية». الجفر يُعرض حساباً فقط لأنه لا نص موثق يجعله دليلاً.
        لا نسب ولا وعد بمبلغ أو نتيجة؛ والتحقق الحقيقي في «سجل التجارب»: اكتب توقعك قبل النتيجة.
      </p>
    </Card>
  );
}
