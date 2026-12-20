// بطاقة «الهلال والشهر الهجري (عُمان)»: بدايات الأشهر وبيانات الهلال ليلة التحري، وتصحيح يدوي بإعلان الوزارة.
import { Moon, Minus, Plus, RotateCcw } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, Field } from './ui';
import { CRITERION_LABEL, DEFAULT_HIJRI, HIJRI_MONTHS, omanMonthStarts, ZONE_LABEL, type HijriSettings } from '../lib/hijri';
import { AR_WEEKDAYS, daysInMonth, formatGregorian, toISO, weekday } from '../lib/dates';

const hm = (ms: number) => new Date(ms + 4 * 3600000).toISOString().slice(11, 16);
const addIso = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

export default function HijriCard({ y, m }: { y: number; m: number }) {
  const { data, setSettings } = useStore();
  const cfg: HijriSettings = data.settings.hijri ?? DEFAULT_HIJRI;
  const set = (patch: Partial<HijriSettings>) => setSettings({ hijri: { ...cfg, ...patch } });
  const starts = omanMonthStarts(addIso(toISO(y, m, 1), -3), addIso(toISO(y, m, daysInMonth(y, m)), 3), cfg)
    .filter((s) => s.start >= addIso(toISO(y, m, 1), -3) && s.start <= addIso(toISO(y, m, daysInMonth(y, m)), 3));
  const adjust = (key: string, d: number) => {
    const v = (cfg.adjust[key] ?? 0) + d;
    const a = { ...cfg.adjust };
    if (v === 0 || Math.abs(v) > 2) delete a[key]; else a[key] = v;
    set({ adjust: a });
  };

  return (
    <Card title="الهلال والشهر الهجري" icon={<Moon className="h-5 w-5" />}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Field label="التقويم الهجري">
          <select aria-label="التقويم الهجري" className="input" value={cfg.system} onChange={(e) => set({ system: e.target.value as HijriSettings['system'] })}>
            <option value="oman">عُمان: رؤية الهلال من مسقط</option>
            <option value="umalqura">أم القرى (السعودية)</option>
          </select>
        </Field>
        {cfg.system === 'oman' && (
          <Field label="معيار قبول الرؤية">
            <select aria-label="معيار الرؤية" className="input" value={cfg.criterion} onChange={(e) => set({ criterion: e.target.value as HijriSettings['criterion'] })}>
              {Object.entries(CRITERION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        )}
      </div>
      {cfg.system === 'oman' && (
        <ul className="mt-3 space-y-2" data-testid="hijri-starts">
          {starts.map((s) => {
            const c = s.second ?? s.check;
            return (
              <li key={s.key} className="rounded-xl border border-line/15 p-2 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>1 {HIJRI_MONTHS[s.m - 1]} {s.y} هـ = {AR_WEEKDAYS[weekday(s.start)]} {formatGregorian(s.start)}</b>
                  <span className="flex items-center gap-1">
                    <button className="icon-btn h-7 w-7" aria-label={`قدّم بداية ${HIJRI_MONTHS[s.m - 1]}`} onClick={() => adjust(s.key, -1)}><Minus className="h-3.5 w-3.5" /></button>
                    <span className={`chip ${s.offset ? 'border-gold/50 text-gold' : ''}`}>{s.offset ? `مصحَّح ${s.offset > 0 ? '+' : ''}${s.offset}` : 'محسوب'}</span>
                    <button className="icon-btn h-7 w-7" aria-label={`أخّر بداية ${HIJRI_MONTHS[s.m - 1]}`} onClick={() => adjust(s.key, 1)}><Plus className="h-3.5 w-3.5" /></button>
                    {s.offset !== 0 && <button className="icon-btn h-7 w-7" aria-label="إلغاء التصحيح" onClick={() => adjust(s.key, -s.offset)}><RotateCcw className="h-3.5 w-3.5" /></button>}
                  </span>
                </div>
                <div className="mt-1 text-[12px] text-muted">
                  الاقتران {formatGregorian(new Date(s.check.conjunction + 4 * 3600000).toISOString().slice(0, 10))} {hm(s.check.conjunction)} ·
                  مساء التحري {formatGregorian(s.check.evening)}: {s.check.ageH > 0 ? <>عمر الهلال {s.check.ageH.toFixed(1)} س، المكث {s.check.lagMin > 0 ? `${Math.round(s.check.lagMin)} د` : 'يغرب قبل الشمس'}، {ZONE_LABEL[s.check.zone]}</> : 'الاقتران بعد الغروب'}
                  {s.second && <> ← فأُكمل الشهر ثلاثين؛ وفي الليلة التالية: المكث {Math.round(c.lagMin)} د، {ZONE_LABEL[c.zone]}</>}
                </div>
              </li>
            );
          })}
          {!starts.length && <li className="text-[12px] text-muted">لا تبدأ أشهر في هذه المدة.</li>}
        </ul>
      )}
      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        في عُمان تثبت بداية الشهر بإعلان وزارة الأوقاف والشؤون الدينية بعد تحرّي الهلال، وقد تخالف السعودية بيوم. التطبيق يقدّر الرؤية من مسقط حسابياً (معيار عودة لإمكان الرؤية، بمواضع astronomy-engine): إن أمكنت مساء التحري بدأ الشهر في الغد، وإلا أُكمل ثلاثين. التقدير قد يخطئ يوماً، فإذا خالف الإعلان الرسمي صحّح الشهر بزر +/− فيتغير التاريخ الهجري في التطبيق كله.
      </p>
    </Card>
  );
}
