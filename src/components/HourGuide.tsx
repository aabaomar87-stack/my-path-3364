// دليل الساعات: يوم أو أسبوع بالأوقات الفعلية (الشروق والغروب لموقعك)، ولكل ساعة ما ينسبه إليها نصّا البوني والأدهمي، مع التصفية بالغرض وتنبيهات اختيارية.
import { useMemo, useState } from 'react';
import { useStore } from '../store/AppStore';
import { fmtT } from './AnalysisView';
import { Toggle } from './ui';
import { placeOf } from '../lib/mytimes';
import { PLANETS } from '../lib/jafr';
import { formatGregorian } from '../lib/dates';
import { CATEGORY, hoursForRange, type CategoryId } from '../lib/requests';
import { requestNotificationPermission } from '../lib/notifications';
import { KB, ORDINAL_AR, hourNames, SRC_LABEL, TAG_LABEL, readAbs, readSlot, slotAt, wdOfRuler, type HourTag } from '../lib/hourKB';

const PURPOSES: CategoryId[] = Array.from(new Set(KB.flatMap((s) => readSlot(s).specific)));
const DOT: Record<HourTag, string> = { good: 'bg-emerald', avoid: 'bg-line', will: 'bg-violet-400', occult: 'bg-sky-400', harm: 'bg-danger', none: 'bg-line/40' };

export default function HourGuide() {
  const { data, today, setSettings } = useStore();
  const s = data.settings;
  const place = placeOf(s);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [from, setFrom] = useState(today);
  const [cat, setCat] = useState<CategoryId | 'general' | ''>('');
  const [hideHarm, setHideHarm] = useState(true);
  const rows = useMemo(() => hoursForRange(place, s, from, view === 'day' ? 1 : 7).map((h) => ({ h, r: readAbs(h) })),
    [from, view, place.lat, place.lon, place.tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = rows.filter(({ r }) => (cat === '' ? true : cat === 'general' ? r.general : r.specific.includes(cat))
    && !(hideHarm && r.visible.every((t) => t.tag === 'none' || t.tag === 'avoid') && !r.specific.length && !r.general));
  const now = Date.now();
  const req = s.requests;
  const bcats = (req.benefitCats ?? []) as CategoryId[];
  const setReq = (p: Partial<typeof req>) => setSettings({ requests: { ...req, ...p } });

  return (
    <section className="card space-y-3" data-testid="hour-guide">
      <div>
        <h2 className="font-display text-xl font-bold text-gold">دليل الساعات ومنافعها</h2>
        <p className="text-[12px] text-muted">الأوقات من شروق موقعك وغروبه ({place.name})، وطول الساعة يتغير بالفصل. المنافع منقولة من نصّي البوني (النهار) والأدهمي (النهار والليل) بصفحاتها؛ ما ينسبانه إلى الإضرار لا يُعرض. 168 موضعاً في الأسبوع.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div className="flex overflow-hidden rounded-xl border border-line/40">
          {(['day', 'week'] as const).map((k) => <button key={k} className={`px-3 py-1.5 ${view === k ? 'bg-gold text-bg' : ''}`} onClick={() => setView(k)} data-testid={`guide-${k}`}>{k === 'day' ? 'يوم' : 'أسبوع'}</button>)}
        </div>
        <input type="date" className="input w-auto" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="من تاريخ" />
        <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value as CategoryId)} aria-label="الغرض" data-testid="guide-purpose">
          <option value="">كل الأغراض</option>
          <option value="general">لعموم الخير</option>
          {PURPOSES.map((c) => <option key={c} value={c}>{CATEGORY[c].title}</option>)}
        </select>
        <label className="flex items-center gap-2 text-[12px]"><Toggle checked={hideHarm} onChange={setHideHarm} label="إخفاء ما لا غرض مشروعاً فيه" />إخفاء ما لا غرض مشروعاً فيه</label>
      </div>
      <div className="text-[12px] text-muted" data-testid="guide-count">{shown.length} ساعة{cat ? ` تنسب النصوص إليها ${cat === 'general' ? 'عموم الخير' : CATEGORY[cat].title}` : ''}</div>
      <ul className="divide-y divide-line/30 text-[13px]" data-testid="guide-rows">
        {shown.map(({ h, r }) => {
          const p = PLANETS[h.planet];
          const live = now >= h.start && now < h.end;
          return (
            <li key={h.start} className={`py-2 ${live ? 'rounded-lg bg-gold/10 px-2' : ''}`} data-testid="guide-row">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <b style={{ color: p.color }}>{p.glyph} {p.name}</b>
                <span className="text-muted">{view === 'week' ? `${formatGregorian(h.date, { weekday: true })} · ` : ''}{h.isDay ? 'النهار' : `ليلة ${['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'][wdOfRuler(h.dayRuler)]}`} · {ORDINAL_AR[(h.index - 1) % 12]}</span>
                <span dir="ltr" className="tabular-nums">{fmtT(h.start, place.tz)}–{fmtT(h.end, place.tz)}</span>
                {live && <span className="text-gold">الآن</span>}
              </div>
              <div className="mt-0.5 space-y-0.5">
                {slotAt(wdOfRuler(h.dayRuler), h.index).texts.map((t, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[12px]">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[t.tag]}`} title={TAG_LABEL[t.tag]} />
                    <span>{t.tag === 'harm' ? <span className="text-muted">{TAG_LABEL.harm}</span> : t.text || <span className="text-muted">لم يذكر لها شيئاً</span>} <span className="text-muted">— {t.src === 'buni' ? 'البوني' : 'الأدهمي'} ص{t.page}</span></span>
                  </div>
                ))}
                {(() => { const ns = hourNames(r, 3); return ns.length > 0 && (
                  <div className="flex flex-wrap gap-1 text-[11px]" data-testid="guide-names">{ns.map((n) => (
                    <span key={n.name} className="rounded-full border border-gold/30 px-1.5">يا {n.name} · {n.purpose} · <b className="tabular-nums">{n.bare}</b></span>
                  ))}</div>); })()}
                {r.specific.length > 0 && <div className="text-[11px] text-gold">الأغراض في النص: {r.specific.map((c) => CATEGORY[c].title).join('، ')}</div>}
              </div>
            </li>
          );
        })}
      </ul>
      <details className="rounded-xl border border-line/40 p-2 text-sm" data-testid="guide-alerts">
        <summary className="cursor-pointer text-gold">تنبيهات ساعات الغرض (اختيارية)</summary>
        <div className="mt-2 space-y-2">
          <p className="text-[12px] text-muted">تنبيه قبل بداية الساعة التي ينسب النص إليها الغرض، وعند بدايتها. لا تؤجّل عملاً ضرورياً أو قراراً مهماً لأجل ساعة. الإشعار خاص افتراضياً (بلا غرض على شاشة القفل).</p>
          <div className="flex flex-wrap gap-2">
            {PURPOSES.map((c) => (
              <label key={c} className="flex items-center gap-1 rounded-full border border-line/40 px-2 py-1 text-[12px]">
                <input type="checkbox" checked={bcats.includes(c)} data-testid={`guide-alert-${c}`} onChange={(e) => {
                  if (e.target.checked) void requestNotificationPermission().catch(() => 'unsupported');
                  setReq({ benefitCats: e.target.checked ? [...bcats, c] : bcats.filter((x) => x !== c) });
                }} />{CATEGORY[c].title}
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[12px]">قبلها بـ
            <select className="input w-auto" value={req.benefitBefore ?? 10} onChange={(e) => setReq({ benefitBefore: Number(e.target.value) })} aria-label="قبلها بدقائق">
              {[0, 5, 10, 15, 30].map((m) => <option key={m} value={m}>{m ? `${m} د` : 'بلا تنبيه مسبق'}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[12px]"><Toggle checked={req.benefitDuring !== false} onChange={(v) => setReq({ benefitDuring: v })} label="تنبيه عند بدايتها" />تنبيه عند بدايتها (أثناءها)</label>
          <p className="text-[11px] text-muted">رموز الألوان: <span className="text-emerald">مشروع</span> · <span className="text-violet-400">يدّعي التأثير في الغير</span> · <span className="text-sky-400">طلسمي</span> · <span className="text-danger">ضار (مخفي)</span> · رمادي: قول النص بترك العمل. المصادر: {SRC_LABEL.buni}؛ {SRC_LABEL.adhami}.</p>
        </div>
      </details>
    </section>
  );
}
