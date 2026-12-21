// «موافقة اسمك للأسماء الحسنى»: بطاقة كاملة في «بصمتي»، ومقطع مختصر لكل ساعة في «ماذا يناسبني الآن؟».
import { useMemo } from 'react';
import { useStore } from '../store/AppStore';
import { abjadValue, DEFAULT_ABJAD, type AbjadOptions } from '../lib/abjad';
import { PLANETS, type Planet } from '../lib/jafr';
import { CATEGORY, type CategoryId } from '../lib/requests';
import { KB_EDITION } from '../lib/hourKB';
import {
  callForm, combosForPurposes, MATCH_NOTE, MATCH_TEXTS, MATCH_VERDICT, nameMatches, planetCats, PURPOSE_WORDS, RECITE_NOTE,
  type Combo, type MatchResult
} from '../lib/nameMatch';

const ORDER: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

function useTargets() {
  const { data } = useStore();
  const mt = data.settings.myTimes;
  const opts: AbjadOptions = { ...DEFAULT_ABJAD, school: mt.abjad };
  const name = mt.profileName.trim();
  const mother = mt.profileMother.trim();
  return useMemo(() => {
    const t: { key: 'name' | 'mother'; label: string; value: number; m: MatchResult }[] = [];
    if (name) { const v = abjadValue(name, opts); if (v > 0) t.push({ key: 'name', label: 'اسمك', value: v, m: nameMatches(v, opts) }); }
    if (name && mother) { const v = abjadValue(`${name} ${mother}`, opts); if (v > 0) t.push({ key: 'mother', label: 'اسمك + اسم أمك', value: v, m: nameMatches(v, opts) }); }
    return { targets: t, opts, name };
  }, [name, mother, mt.abjad]); // eslint-disable-line react-hooks/exhaustive-deps
}

const ComboLine = ({ c }: { c: Combo }) => (
  <span><b className="text-gold">{c.names.map(callForm).join(' ')}</b> <span className="tabular-nums text-muted" dir="ltr">{c.values.join(' + ')} = {c.total}</span></span>
);

/** مقطع الساعة: تراكيب توافق عدد اسمك وفيها اسم من أسماء أغراض هذه الساعة */
export function HourNameMatch({ cats, planet }: { cats: CategoryId[]; planet: Planet }) {
  const { targets } = useTargets();
  if (!targets.length) return <p className="text-[11px] text-muted" data-testid="hour-name-match">أضف اسمك (واسم أمك اختيارياً) في الملف الشخصي لتظهر الأسماء التي يوافق مجموعها عدد اسمك في كل ساعة.</p>;
  return (
    <div data-testid="hour-name-match">
      <b className="text-gold">يوافق اسمك في ساعة {PLANETS[planet].name}</b>
      <ul className="mt-1 space-y-1 text-[12px]">
        {targets.map((t) => {
          const cs = combosForPurposes(t.m, cats, 2);
          return (
            <li key={t.key} data-testid="hour-name-match-item">
              <span className="text-muted">{t.label} ({t.value}): </span>
              {cs.length ? cs.map((c, i) => <span key={i}>{i ? ' · ' : ''}<ComboLine c={c} /> <span className="text-[11px]">({c.purposes.filter(Boolean).join('، ')})</span></span>)
                : <span className="text-muted">لا تركيب من اسمين أو ثلاثة فيه اسم من أسماء هذه الساعة يوافق هذا العدد</span>}
            </li>
          );
        })}
      </ul>
      <p className="mt-0.5 text-[10px] text-muted">الجمع حساب صحيح. أصل الموافقة في «شمس المعارف» ص380 و440، أما ربط التركيب بساعة الكوكب فاجتهاد رمزي من التطبيق. لا عدد تكرار: لم يرد عدد لتركيب يوافق اسمك.</p>
    </div>
  );
}

/** البطاقة الكاملة في «بصمتي» */
export function NameMatchCard() {
  const { targets, opts } = useTargets();
  const nameV = targets.find((t) => t.key === 'name')?.value ?? 0;
  return (
    <div className="space-y-3 text-[13px]" data-testid="basma-name-match">
      {!targets.length && <p className="text-muted">أدخل اسمك في الملف الشخصي (يبقى على جهازك) ليُحسب.</p>}
      {targets.map((t) => (
        <div key={t.key} className="rounded-xl border border-line/40 p-2" data-testid="name-match-target">
          <div className="font-bold">{t.label}: <span className="font-display text-gold tabular-nums">{t.value}</span></div>
          <div className="mt-1"><span className="text-muted">اسم مفرد يساويه: </span>{t.m.singles.length ? t.m.singles.map((c, i) => <span key={i}>{i ? '، ' : ''}<ComboLine c={c} /></span>) : 'لا اسم مفرداً في القائمة'}</div>
          <div className="mt-1"><span className="text-muted">اسمان مجموعهما يساويه ({t.m.pairs.length}): </span>
            <ul className="mr-4 list-disc" data-testid="name-match-pairs">{t.m.pairs.map((c, i) => <li key={i}><ComboLine c={c} /></li>)}</ul>
          </div>
          <details className="mt-1"><summary className="cursor-pointer text-gold">ثلاثة أسماء ({t.m.triplesTotal})</summary>
            <ul className="mr-4 mt-1 list-disc text-[12px]">{t.m.triples.slice(0, 60).map((c, i) => <li key={i}><ComboLine c={c} /></li>)}</ul>
            {t.m.triplesTotal > 60 && <p className="text-[11px] text-muted">أول 60 من {t.m.triplesTotal}.</p>}
          </details>
          <p className="mt-1 text-[11px] text-muted">فُحصت {t.m.checked.toLocaleString('ar')} تركيبة (مفرد، اثنان، ثلاثة؛ بلا تكرار اسم).</p>
        </div>
      ))}

      {targets.length > 0 && (
        <div className="overflow-x-auto" data-testid="name-match-planets">
          <div className="font-bold">لكل ساعة كوكبية: تركيب يوافق عددك وفيه من أسماء أبواب الكوكب</div>
          <table className="mt-1 w-full text-[12px]">
            <thead><tr className="text-muted"><th className="text-right">الكوكب</th><th className="text-right">الأبواب</th>{targets.map((t) => <th key={t.key} className="text-right">{t.label}</th>)}</tr></thead>
            <tbody>{ORDER.map((p) => {
              const cats = planetCats(p);
              return (
                <tr key={p} className="border-t border-line/30">
                  <td style={{ color: PLANETS[p].color }}>{PLANETS[p].glyph} {PLANETS[p].name}</td>
                  <td>{cats.map((c) => CATEGORY[c].title).join('، ')}</td>
                  {targets.map((t) => { const c = combosForPurposes(t.m, cats, 1)[0]; return <td key={t.key}>{c ? <ComboLine c={c} /> : <span className="text-muted">لا تركيب</span>}</td>; })}
                </tr>
              );
            })}</tbody>
          </table>
          <p className="mt-1 text-[11px] text-muted">الجدول اجتهاد رمزي من التطبيق (الأسماء بمعناها لأبواب الكوكب)، وليس جدولاً تراثياً؛ ولم يرد نص يخص كوكباً بتركيب موافق للاسم.</p>
        </div>
      )}

      {nameV > 0 && (
        <details data-testid="name-match-purpose">
          <summary className="cursor-pointer text-gold">اسمك + كلمة الغرض (تفسير محتمل لنص ص440)</summary>
          <table className="mt-1 w-full text-[12px]"><thead><tr className="text-muted"><th className="text-right">الغرض</th><th>قيمة الكلمة</th><th>اسمك + الغرض</th></tr></thead>
            <tbody>{PURPOSE_WORDS.map((w) => { const v = abjadValue(w, opts); return <tr key={w} className="border-t border-line/30"><td>{w}</td><td className="text-center tabular-nums">{v}</td><td className="text-center tabular-nums">{nameV + v}</td></tr>; })}</tbody>
          </table>
          <p className="text-[11px] text-muted">النص يقول «تحسب اسمك واسم مطلوبك، وانظر اسماً يوافق اسمك والحاجة» ولا يذكر طريقة الجمع؛ فهذا الجمع اختبار لاحتمال، لا معادلة منقولة.</p>
        </details>
      )}

      <div className="space-y-1.5" data-testid="name-match-texts">
        <div className="font-bold">النصوص (من صور الصفحات)</div>
        {MATCH_TEXTS.map((q, i) => (
          <blockquote key={i} className={`rounded-lg border-r-4 p-2 text-[12px] leading-6 ${q.will ? 'border-danger/50 bg-danger/5' : 'border-gold/60 bg-gold/5'}`}>
            «{q.text}»
            <div className="mt-1 text-[10px] text-muted">البوني، «شمس المعارف الكبرى»، {KB_EDITION}، ص{q.page} · [نص تراثي منقول]</div>
            <div className="mt-0.5 text-[11px]">{q.note}</div>
          </blockquote>
        ))}
      </div>

      <table className="w-full text-[12px]" data-testid="name-match-verdict">
        <tbody>{MATCH_VERDICT.map(([a, b]) => <tr key={a} className="border-t border-line/30"><td className="py-0.5">{a}</td><td className="py-0.5 text-gold">{b}</td></tr>)}</tbody>
      </table>
      <p className="text-[11px] text-muted">{RECITE_NOTE}</p>
      <p className="text-[11px] text-muted">{MATCH_NOTE}</p>
    </div>
  );
}
