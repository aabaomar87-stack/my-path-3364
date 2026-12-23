// «ماذا يناسبني الآن؟» — بطاقة الرئيسية الديناميكية: الساعة الكوكبية الجارية، ومنافعها العامة، ونص المصدرين لهذه الساعة بعينها،
// وصلتها بملفك وطلباتك، والأسماء وقيمها، والساعة التالية. تتغير تلقائياً عند انتهاء الساعة.
import { useMemo } from 'react';
import { useStore } from '../store/AppStore';
import { fmtLeft, fmtT, useNow } from './AnalysisView';
import { birthPlaceOf, calcOpts, placeOf } from '../lib/mytimes';
import { currentHour, PLANETS } from '../lib/jafr';
import { placeNow } from '../lib/solar';
import { formatGregorian, formatHijri, weekday } from '../lib/dates';
import { CATEGORY, classify, hoursAhead, type CategoryId } from '../lib/requests';
import { GHAYA_PLANETS, pageOf } from '../lib/ghaya';
import { computeBasma } from '../lib/basma';
import { ACTIVITIES } from '../lib/guidance';
import { cite, PLANET_SIGNIF } from '../lib/heritage';
import { HourNameMatch } from './NameMatch';
import { planetCats } from '../lib/nameMatch';
import {
  AGREEMENT_LABEL, AQD_NOTE, HOUR_KB_NOTE, KB_EDITION, KB_SCAN, NAMES_NOTE, ORDINAL_AR, SRC_LABEL, TAG_LABEL, TAG_NOTE,
  hourNames, needsAqdNote, nextSourceHour, readAbs, readSlot, slotAt, wishLinks, type HourTag
} from '../lib/hourKB';
import type { RouteId } from './Layout';

const TAG_CLASS: Record<HourTag, string> = {
  good: 'border-emerald/50 text-emerald', avoid: 'border-line/60 text-muted', will: 'border-violet-400/60 text-violet-400',
  occult: 'border-sky-400/60 text-sky-400', harm: 'border-danger/60 text-danger', none: 'border-line/40 text-muted'
};

export default function HourBenefits({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const mt = s.myTimes;
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const place = placeOf(s);
  const v = useMemo(() => {
    const pn = placeNow(place, new Date(minute));
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const start = minute - (pn.minutes + ch.offset - ch.hour.start) * 60000;
    const end = start + (ch.hour.end - ch.hour.start) * 60000;
    const wd = weekday(ch.pd.date);
    const reading = readSlot(slotAt(wd, ch.hour.index));
    const ahead = hoursAhead(place, s, minute, 24 * 8);
    const next = ahead.find((h) => h.start >= end - 30000) ?? null;
    return { pn, ch, start, end, reading, ahead, next, nextReading: next ? readAbs(next) : null };
  }, [minute, place.lat, place.lon, place.tz, s.myTimes.fajrAngle, s.myTimes.ishaAngle]); // eslint-disable-line react-hooks/exhaustive-deps

  const bp = birthPlaceOf(s);
  const basma = useMemo(() => (s.birthDate || mt.profileName ? computeBasma({ name: mt.profileName, mother: mt.profileMother, birthDate: s.birthDate, birthTime: mt.birthTime, place: bp, abjad: mt.abjad }) : null),
    [mt.profileName, mt.profileMother, s.birthDate, mt.birthTime, bp, mt.abjad]);

  const { reading: r, ch } = v;
  const p = PLANETS[ch.hour.planet];
  const slot = r.slot;
  const left = Math.max(0, Math.round((v.end - tick) / 1000));
  const personal = basma?.tally.find((t) => t.planet === slot.planet)?.reasons ?? [];
  const links = wishLinks(data.wishes, r, classify);
  const goals = (s.requests.goals as CategoryId[]).filter((g) => CATEGORY[g]);
  // أغراض نص الساعة أولاً، ثم أبواب الكوكب العامة
  const names = hourNames(r, 8);
  const acts = ACTIVITIES.filter((a) => a.planets[0] === slot.planet).slice(0, 2);
  // نص الساعة يقول «يُترك فيها العمل» ولا نص آخر يجعلها صالحة
  const avoidNow = r.visible.some((t) => t.tag === 'avoid') && !r.visible.some((t) => t.tag === 'good');
  const gp = GHAYA_PLANETS[slot.planet];

  return (
    <section className="card relative overflow-hidden border-gold/50" data-testid="hour-now">
      <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 font-display text-4xl" style={{ borderColor: p.color, color: p.color }} aria-hidden>{p.glyph}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] text-muted" data-testid="hour-now-ordinal">ماذا يناسبني الآن؟ · الساعة {ORDINAL_AR[slot.ordinal - 1]} {slot.isDay ? 'من نهار' : 'من'} {slot.label.replace(/^نهار /, '')}</div>
          <h1 className="font-display text-3xl font-bold" data-testid="hour-now-planet">ساعة {p.name}</h1>
          <div className="text-sm"><span dir="ltr">{fmtT(v.start, place.tz)}–{fmtT(v.end, place.tz)}</span> · تنتهي بعد <b className="font-display text-gold tabular-nums" dir="ltr" data-testid="hour-now-left">{fmtLeft(left)}</b></div>
        </div>
      </div>

      <div className="relative mt-3 space-y-2 text-[13px]">
        <div data-testid="hour-general"><b className="text-gold">المنافع العامة:</b> {p.traditional} <span className="text-[11px] text-muted">(دلالة الكوكب عند أهل الأحكام، لا هذه الساعة بعينها)</span></div>

        <div className="rounded-xl border border-gold/30 p-2" data-testid="hour-src">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
            <b className="text-gold">في نص هذه الساعة بعينها</b>
            <span className="text-[11px] text-muted" data-testid="hour-agreement">{AGREEMENT_LABEL[r.agreement]}</span>
          </div>
          <ul className="space-y-1.5">
            {r.visible.map((t, i) => (
              <li key={i} data-testid="hour-src-item">
                <span className={`ml-1 inline-block rounded-full border px-1.5 text-[10px] ${TAG_CLASS[t.tag]}`}>{TAG_LABEL[t.tag]}</span>
                {t.text ? <>«{t.text}»</> : <span className="text-muted">لم يذكر لها شيئاً</span>}
                <span className="block text-[11px] text-muted">— {SRC_LABEL[t.src]}، ص{t.page} ({t.where}){t.mismatch ? '' : ''}</span>
                {t.mismatch && <span className="block text-[11px] text-gold">تنبيه: {t.mismatch}</span>}
                {TAG_NOTE[t.tag] && <span className="block text-[11px] text-muted">{TAG_NOTE[t.tag]}</span>}
                {needsAqdNote(t.text) && <span className="block text-[11px] text-muted">{AQD_NOTE}</span>}
              </li>
            ))}
            {r.hidden.map((t, i) => (
              <li key={`h${i}`} className="text-[12px]" data-testid="hour-hidden">
                <span className={`ml-1 inline-block rounded-full border px-1.5 text-[10px] ${TAG_CLASS.harm}`}>{TAG_LABEL.harm}</span>
                {TAG_NOTE.harm} <span className="text-[11px] text-muted">— {SRC_LABEL[t.src]}، ص{t.page}</span>
              </li>
            ))}
          </ul>
        </div>

        {names.length > 0 && (
          <div data-testid="hour-names">
            <b className="text-gold">أسماء تناسب هذه الساعة</b>
            <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {names.slice(0, 6).map((n) => (
                <div key={n.name} className="rounded-xl border border-gold/30 bg-gold/5 p-2 text-center" data-testid="hour-name-card">
                  <div className="font-display text-lg font-bold text-gold">يا {n.name}</div>
                  <div className="text-[12px]">{n.purpose}</div>
                  <div className="font-display text-xl tabular-nums" data-testid="hour-name-value">{n.bare}</div>
                  <div className="text-[10px] text-muted">عدد الاسم دون «يا»</div>
                </div>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-muted">العدد قيمة الاسم بالجُمَّل، وليس عدد ذكر. {r.specific.length ? 'الأسماء لأغراض نص الساعة ثم لأبواب كوكبها.' : 'لا غرض بعينه في نص الساعة؛ الأسماء لأبواب كوكبها العامة.'} القيم مع «ال» و«يا» في التفاصيل أدناه.</p>
          </div>
        )}

        <HourNameMatch cats={Array.from(new Set([...r.specific, ...(r.planetGeneral.length ? r.planetGeneral : planetCats(slot.planet))]))} planet={slot.planet} />

        <div data-testid="hour-personal">
          <b className="text-gold">لك أنت:</b>{' '}
          {links.length > 0 ? (
            <ul className="mt-1 space-y-1" data-testid="hour-wishes">{links.slice(0, 3).map((l) => {
              const nx = l.cats.length ? l.cats.map((c) => nextSourceHour(c, v.ahead, v.end - 30000)).filter(Boolean).sort((x, y) => x!.start - y!.start)[0] : null;
              return (
                <li key={l.id} className="text-[12px]" data-testid="hour-wish-link">
                  <button type="button" className="underline decoration-dotted" onClick={() => go('wishes')}>«{l.text.slice(0, 40)}»</button>{' '}
                  {l.kind === 'specific' ? <span className="text-emerald">الآن: نص الساعة يذكر {l.linked.map((c) => CATEGORY[c].title).join('، ')} · باقٍ {fmtLeft(left)}</span>
                    : l.kind === 'general' ? <span>الآن: نص الساعة يجعلها لعموم الخير، ولا يذكر غرضك بعينه</span>
                    : <span className="text-muted">لا نص يربط هذه الساعة بهذا الطلب</span>}
                  {nx && <span className="block text-muted">التوقيت التالي بنص المصدر: ساعة {PLANETS[nx.planet].name} {formatGregorian(new Date(nx.start + place.tz * 3600000).toISOString().slice(0, 10), { weekday: true })} <span dir="ltr">{fmtT(nx.start, place.tz)}</span> — {SRC_LABEL[nx.reading.slot.texts.find((t) => t.purposes.some((c) => l.cats.includes(c)))?.src ?? 'adhami']}</span>}
                  {!l.cats.length && <span className="block text-muted">لم يتبين باب الطلب من نصه.</span>}
                </li>
              );
            })}</ul>
          ) : null}
          {goals.some((g) => r.specific.includes(g)) && <span> · من اهتماماتك: {goals.filter((g) => r.specific.includes(g)).map((g) => CATEGORY[g].title).join('، ')}</span>}
          {personal.length > 0 && <span className="block text-[12px]">صلة حسابية بملفك: {personal.map((x) => x.label).join('، ')}. <span className="text-muted">لم أجد في المصدرين قاعدة تجعل هذه الصلة تزيد منفعة الساعة.</span></span>}
          {!basma && !links.length && <span className="text-muted">أضف اسمك وميلادك في الملف الشخصي أو اكتب طلباً ليظهر ما يخصك.</span>}
        </div>

        {acts.length > 0 && <div data-testid="hour-acts">
          <b className="text-gold">{avoidNow ? 'إن احتجت أن تعمل شيئاً الآن:' : 'ماذا تعمل الآن؟'}</b>
          <ul className="mt-0.5 list-disc space-y-0.5 pr-4 text-[13px]">{acts.map((a) => <li key={a.id}><b>{a.title}:</b> {a.action}</li>)}</ul>
          <div className="text-[11px] text-muted">{avoidNow ? 'نص هذه الساعة يقول يُترك فيها العمل؛ وهذه اقتراحات عامة من معنى الكوكب لمن احتاج، لا من نص الساعة.' : `اقتراحات عملية من معنى ${PLANETS[slot.planet].name} العام، لا من نص هذه الساعة بعينها.`}</div>
        </div>}

        {v.next && v.nextReading && (
          <div className="text-[12px]" data-testid="hour-next">
            <b className="text-gold">التالية:</b> ساعة {PLANETS[v.next.planet].name} <span dir="ltr">{fmtT(v.next.start, place.tz)}</span>
            {' — '}{v.nextReading.specific.length ? v.nextReading.specific.map((c) => CATEGORY[c].title).join('، ') : v.nextReading.general ? 'لعموم الخير بنص أحد المصدرين' : v.nextReading.hidden.length && !v.nextReading.visible.some((t) => t.tag === 'good') ? 'لم يرد فيها غرض مشروع' : PLANETS[v.next.planet].traditional}
          </div>
        )}

        <details className="rounded-xl border border-line/40 p-2" data-testid="hour-more-details">
          <summary className="cursor-pointer text-gold">الأسماء والحسابات والمراجع</summary>
          <div className="mt-2 space-y-2">
            {names.length > 0 && (
              <div className="overflow-x-auto" data-testid="hour-names-table">
                <table className="w-full text-[12px]">
                  <thead><tr className="text-muted"><th className="text-right">الاسم</th><th className="text-right">معناه</th><th>الغرض</th><th>القيمة</th><th>بـ«ال»</th><th>بـ«يا»</th><th>التكرار</th></tr></thead>
                  <tbody>{names.map((n) => (
                    <tr key={n.name} className="border-t border-line/30"><td className="font-bold">{n.name}</td><td>{n.meaning}</td><td className="text-center">{CATEGORY[n.cat].title}</td><td className="text-center tabular-nums">{n.bare}</td><td className="text-center tabular-nums">{n.withAl}</td><td className="text-center tabular-nums">{n.withYa}</td><td className="text-center text-muted">لم يرد</td></tr>
                  ))}</tbody>
                </table>
                <p className="mt-1 text-[11px] text-muted">{NAMES_NOTE} {r.specific.length ? `أغراض نص الساعة: ${r.specific.map((c) => CATEGORY[c].title).join('، ')}؛ ثم أبواب الكوكب العامة.` : 'لا غرض مشروع بعينه في نص هذه الساعة؛ الأسماء لأبواب الكوكب العامة.'}</p>
              </div>
            )}
            <div className="text-[12px]" data-testid="hour-kabir"><b>أبو معشر، «المدخل الكبير»</b> (دلالة {p.name} عامة، لا هذه الساعة): «{PLANET_SIGNIF[slot.planet].text}» <span className="text-[10px] text-muted">— {cite(PLANET_SIGNIF[slot.planet])}</span></div>
            <p className="text-[11px] text-muted" data-testid="hour-tafhim"><b>البيروني، «التفهيم»</b> (الفقرة 391): يقدّم طريقة الهند — صاحب اليوم لساعاته كلها بالساعات المستوية — ويقول إنها «الأقرب إلى القياس»، وإن تقسيم الليل بالساعات المعوجة «مبني على الوضع». النصوص كاملة في «التحليل ← الأصول».</p>
            <p className="text-[12px]"><b>غاية الحكيم</b> (المقالة 3 الفصل 1، ص{pageOf(gp.image, gp.side)}): {gp.power}؛ {gp.domain}.</p>
            <p className="text-[11px] text-muted">{HOUR_KB_NOTE} المصدر: {KB_EDITION}؛ صور الصفحات: <a className="underline" href={KB_SCAN} target="_blank" rel="noreferrer">أرشيف الإنترنت</a>.</p>
            <p className="text-[11px] text-muted" data-testid="hour-now-meta">اليوم لـ{PLANETS[ch.pd.ruler].name} · {formatGregorian(v.pn.iso, { weekday: true })} · {formatHijri(v.pn.iso)} · {place.name}</p>
            <button type="button" className="text-[12px] text-gold underline" onClick={() => go('calendar')} data-testid="hour-open-guide">دليل الساعات الأسبوعي والتنبيهات</button>
          </div>
        </details>
      </div>
    </section>
  );
}

/** في نتيجة «طلباتي»: الساعات التي ينسب نصٌّ إليها غرض الطلب (الآن، وأقرب موعد لكل باب) */
export function WishSourceHours({ cats }: { cats: CategoryId[] }) {
  const { data } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const minute = Math.floor(useNow(60000) / 60000) * 60000;
  const ahead = useMemo(() => hoursAhead(place, s, minute, 24 * 8), [minute, place.lat, place.lon, place.tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = ahead.find((h) => h.start <= minute && h.end > minute);
  const curR = cur ? readAbs(cur) : null;
  return (
    <section className="card space-y-2 text-[13px]" data-testid="wish-source-hours">
      <h3 className="font-bold text-gold">ساعات الطلب في نصوص الساعات</h3>
      {cur && curR && (
        <p data-testid="wish-source-now">الآن ساعة {PLANETS[cur.planet].name}: {cats.some((c) => curR.specific.includes(c))
          ? <span className="text-emerald">نصها يذكر {cats.filter((c) => curR.specific.includes(c)).map((c) => CATEGORY[c].title).join('، ')} — باقٍ {Math.max(1, Math.round((cur.end - minute) / 60000))} د</span>
          : curR.general ? 'نصها لعموم الخير، ولا يذكر غرضك بعينه.' : 'لا نص يربط هذه الساعة بغرضك.'}</p>
      )}
      {cats.length === 0 && <p className="text-muted">لم يتبين باب الطلب، فلا يمكن ربطه بنص ساعة.</p>}
      <ul className="space-y-1.5">
        {cats.map((c) => {
          const nx = nextSourceHour(c, ahead, minute);
          const t = nx?.reading.slot.texts.find((x) => x.purposes.includes(c));
          return (
            <li key={c} data-testid="wish-source-next">
              <b>{CATEGORY[c].title}:</b>{' '}
              {nx && t ? <>ساعة {PLANETS[nx.planet].name} {formatGregorian(new Date(nx.start + place.tz * 3600000).toISOString().slice(0, 10), { weekday: true })} <span dir="ltr">{fmtT(nx.start, place.tz)}</span> — «{t.text}» <span className="text-muted">({SRC_LABEL[t.src]}، ص{t.page})</span>
                {t.tag === 'will' && <span className="block text-[11px] text-violet-400">{TAG_NOTE.will}</span>}</>
                : <span className="text-muted">لم يرد في نصّي الساعات هذا الغرض بعينه خلال 8 أيام؛ الدلالة العامة لكواكب الباب: {CATEGORY[c].planets.map((p) => PLANETS[p].name).join('، ')}.</span>}
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-muted">دلالات تراثية منقولة بصفحاتها، لا ضمان ولا تأثير مثبت. الإجراء العملي الآمن في «بطاقة التنفيذ» أعلاه.</p>
    </section>
  );
}
