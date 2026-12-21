// «بطاقة الاستخدام»: بعد كل تحليل — المقصد، الأعداد وطريقة استخراجها، دلالاتها التراثية الموثقة (إن وجدت)، الاستخدام الرمزي،
// النية، التصور، المدة، عدد المرات، التوقيت، الخطوات، المتابعة، المصادر، الحدود — مع تمييز بصري لأنواع الموثوقية الأربعة.
import { useMemo, useState } from 'react';
import { BookOpen, CalendarPlus, Compass, ExternalLink, HelpCircle, LineChart, Play, Save, ScrollText } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import AttractionPlan from './AttractionPlan';
import SessionTimer from './SessionTimer';
import { fmtT, dayLabel, useNow } from './AnalysisView';
import { dailyProgram, extractNumbers, heritageUses, REL_CLASS, REL_LABEL, type Reliability } from '../lib/usage';
import { CATEGORY, upcomingWindows, type CategoryId } from '../lib/requests';
import { placeOf } from '../lib/mytimes';
import { PLANETS } from '../lib/jafr';
import { scanUrl } from '../lib/ghaya';
import { uid } from '../lib/crypto';
import type { PracticeProgram } from '../lib/types';

export const Rel = ({ k }: { k: Reliability }) => <span className={`ml-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${REL_CLASS[k]}`} data-testid={`rel-${k}`}>{REL_LABEL[k]}</span>;

export const PROGRAMS_TAB_KEY = 'mp-attraction-tab';

type Panel = 'how' | 'program' | 'heritage' | 'attraction' | 'sources';

export default function UsageCard({ cat, purposeWord, otherName, otherMother, wishId, title }: { cat?: CategoryId; purposeWord?: string; otherName?: string; otherMother?: string; wishId?: string; title?: string }) {
  const { data, update, today } = useStore();
  const toast = useToast();
  const s = data.settings;
  const tick = useNow(60000);
  const place = placeOf(s);
  const rows = useMemo(() => extractNumbers({ selfName: s.myTimes.profileName, selfMother: s.myTimes.profileMother, otherName, otherMother, purposeWord, school: s.myTimes.abjad }),
    [s.myTimes.profileName, s.myTimes.profileMother, s.myTimes.abjad, otherName, otherMother, purposeWord]);
  const her = useMemo(() => heritageUses(rows, data.excerpts), [rows, data.excerpts]);
  const prog = useMemo(() => dailyProgram(rows, cat, otherName), [rows, cat, otherName]);
  const win = useMemo(() => (cat ? upcomingWindows([cat], place, s, tick, [], 36, true)[0] : undefined), [cat, tick, place.lat, place.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<Set<Panel>>(new Set());
  const [savedId, setSavedId] = useState<string | null>(null);
  const [session, setSession] = useState(false);
  const toggle = (p: Panel) => setOpen((o) => { const n = new Set(o); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const segments = prog.blocks.flatMap((b) => b.segments.map((x) => ({ ...x, from: b.from })));
  const save = (): string => {
    if (savedId) return savedId;
    const p: PracticeProgram = {
      id: uid(), createdAt: Date.now(), title: title || (cat ? CATEGORY[cat].title : 'برنامج يومي'), category: cat, wishId,
      numbers: rows.map(({ label, value, how }) => ({ label, value, how })), intention: prog.intention,
      segments: segments.map(({ title, minutes, text, from }) => ({ title, minutes, text, from })),
      goals: prog.goals, steps: prog.steps, frequency: prog.frequency, active: true, sessions: []
    };
    update('programs', (l) => [...l, p]);
    setSavedId(p.id);
    toast({ kind: 'success', title: 'حُفظ البرنامج', body: 'تجده في «النية والجذب ← برامجي».' });
    return p.id;
  };
  const logSession = (minutes: number, completed: boolean) => {
    const id = save();
    update('programs', (l) => l.map((p) => (p.id === id ? { ...p, sessions: [...p.sessions, { at: Date.now(), date: today, minutes, completed }] } : p)));
  };
  const follow = () => { sessionStorage.setItem(PROGRAMS_TAB_KEY, 'programs'); location.hash = '#/attraction'; };
  const btn = (p: Panel, label: string, icon: React.ReactNode, testid: string) => (
    <button className={`min-h-[44px] rounded-xl border px-3 text-xs ${open.has(p) ? 'border-gold bg-gold/10 text-gold' : 'border-line/40'}`} onClick={() => toggle(p)} data-testid={testid} aria-pressed={open.has(p)}>{icon}{label}</button>
  );
  const purpose = cat ? CATEGORY[cat] : undefined;
  return (
    <div className="space-y-3 rounded-2xl border border-gold/50 p-3 text-[13px]" data-testid="usage-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base text-gold">بطاقة الاستخدام</h3>
        <div className="flex flex-wrap gap-1">{(['math', 'heritage', 'symbolic', 'evidence'] as Reliability[]).map((k) => <Rel key={k} k={k} />)}</div>
      </div>
      <dl className="grid gap-1.5 sm:grid-cols-[11rem_1fr]" data-testid="usage-items">
        <dt className="text-[12px] font-bold text-gold">المقصد</dt><dd data-testid="usage-purpose">{purpose ? `${purpose.icon} ${purpose.title}` : 'لم يتحدد باب'}</dd>
        <dt className="text-[12px] font-bold text-gold">الأعداد المستخرجة <Rel k="math" /></dt>
        <dd data-testid="usage-numbers">{rows.length ? rows.filter((r) => ['sum', 'diff', 'selfM', 'self', 'otherM', 'other', 'red1', 'red2'].includes(r.id)).map((r) => `${r.label}: ${r.value}`).join(' · ') : 'لا أسماء محفوظة في ملفك — أضف اسمك واسم أمك في «الملف الشخصي».'}</dd>
        <dt className="text-[12px] font-bold text-gold">طريقة استخراجها</dt><dd>الجمل الكبير {s.myTimes.abjad === 'maghribi' ? 'المغربي' : 'المشرقي'}، والجمع والفرق، والاختزال بجمع الأرقام — التفصيل في «كيف أستخدم هذه النتيجة؟».</dd>
        <dt className="text-[12px] font-bold text-gold">الدلالة التراثية الموثقة <Rel k="heritage" /></dt>
        <dd data-testid="usage-heritage-summary">{her.some((h) => h.matched) ? her.filter((h) => h.matched).map((h) => `${h.title}: ${h.result}`).join(' · ') : 'لم يُعثر على نص يحدد دلالة لهذه الأعداد أو طريقة لاستعمالها لهذا الغرض؛ فلا يُبنى عليها حكم تراثي.'}</dd>
        <dt className="text-[12px] font-bold text-gold">الاستخدام الرمزي <Rel k="symbolic" /></dt>
        <dd data-testid="usage-symbolic">{prog.blocks.map((b) => `برنامج ${b.value || '—'}: ${b.segments.map((x) => `${x.title} ${x.minutes} د`).join('، ')}`).join(' | ')} · اكتب {prog.goalsCount} أهداف ونفّذ {prog.stepsCount} خطوات.</dd>
        <dt className="text-[12px] font-bold text-gold">عبارة النية <Rel k="evidence" /></dt><dd data-testid="usage-intention">{prog.intention}</dd>
        <dt className="text-[12px] font-bold text-gold">تمرين التصور الذهني <Rel k="evidence" /></dt><dd>{segments.find((x) => x.title.startsWith('تصور'))?.text ?? prog.blocks[0].segments[0].text}</dd>
        <dt className="text-[12px] font-bold text-gold">مدة الممارسة</dt><dd data-testid="usage-minutes">{prog.totalMinutes} دقيقة</dd>
        <dt className="text-[12px] font-bold text-gold">عدد المرات المقترح</dt><dd>{prog.frequency}</dd>
        <dt className="text-[12px] font-bold text-gold">التوقيت الفلكي <Rel k="math" /></dt>
        <dd data-testid="usage-timing">{win && purpose ? <>ساعة {PLANETS[win.planet].name} <span dir="ltr">{fmtT(win.start, place.tz)}–{fmtT(win.end, place.tz)}</span> {dayLabel(win.start, place.tz, tick)} — الحساب فلكي؛ ودلالته التراثية: {purpose.planetWhy} <Rel k="heritage" /> الممارسة النفسية تصلح في أي وقت.</> : 'أي وقت هادئ؛ لا شرط فلكي لهذه الممارسة.'}</dd>
        <dt className="text-[12px] font-bold text-gold">الخطوات العملية <Rel k="evidence" /></dt><dd><ol className="list-decimal pr-4" data-testid="usage-steps">{prog.steps.map((x) => <li key={x}>{x}</li>)}</ol>{prog.extraSteps > 0 && <div className="text-[12px] text-muted">+ {prog.extraSteps} خطوات صغيرة تكتبها بنفسك (المجموع {prog.stepsCount})</div>}</dd>
        <dt className="text-[12px] font-bold text-gold">طريقة المتابعة</dt><dd>{prog.follow}</dd>
        <dt className="text-[12px] font-bold text-gold">المصادر</dt><dd>الجمل: حساب. التراث: {her.map((h) => h.source).join('؛ ') || '—'}. الأساليب النفسية: مراجعها في «اعرض قانون الجذب».</dd>
        <dt className="text-[12px] font-bold text-gold">حدود التحقق</dt><dd data-testid="usage-limits">الأعداد صحيحة حسابياً؛ ربطها بمدد الممارسة اختيار رمزي من التطبيق لا قاعدة مأثورة؛ لا شيء هنا يضمن نتيجة أو يؤثر في إرادة أحد أو مشاعره.</dd>
      </dl>

      <div className="flex flex-wrap gap-1.5" data-testid="usage-buttons">
        {btn('how', 'كيف أستخدم هذه النتيجة؟', <HelpCircle className="ml-1 inline h-4 w-4" />, 'usage-how-btn')}
        {btn('program', 'أنشئ برنامجاً يومياً', <CalendarPlus className="ml-1 inline h-4 w-4" />, 'usage-program-btn')}
        {btn('heritage', 'اعرض الطريقة التراثية', <ScrollText className="ml-1 inline h-4 w-4" />, 'usage-heritage-btn')}
        {btn('attraction', 'اعرض قانون الجذب', <Compass className="ml-1 inline h-4 w-4" />, 'usage-attraction-btn')}
        {btn('sources', 'اعرض المصادر الأصلية', <BookOpen className="ml-1 inline h-4 w-4" />, 'usage-sources-btn')}
        <button className="min-h-[44px] rounded-xl border border-line/40 px-3 text-xs" onClick={save} data-testid="usage-save"><Save className="ml-1 inline h-4 w-4" />{savedId ? 'محفوظ' : 'احفظ البرنامج'}</button>
        <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={() => setSession(true)} data-testid="usage-session"><Play className="ml-1 inline h-4 w-4" />ابدأ جلسة التأمل</button>
        <button className="min-h-[44px] rounded-xl border border-line/40 px-3 text-xs" onClick={follow} data-testid="usage-follow"><LineChart className="ml-1 inline h-4 w-4" />متابعة النتائج</button>
      </div>

      {session && <SessionTimer segments={segments} onDone={logSession} onClose={() => setSession(false)} speed={Number(sessionStorage.getItem('mp-timer-speed')) || 1} />}

      {open.has('how') && (
        <div className="overflow-x-auto" data-testid="usage-how">
          <table className="w-full min-w-[560px] text-[12px]">
            <thead><tr className="text-muted"><th className="p-1 text-right">العدد</th><th className="p-1 text-right">القيمة</th><th className="p-1 text-right">طريقة الحساب <Rel k="math" /></th><th className="p-1 text-right">ما يُستعمل فيه</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-line/10"><td className="p-1">{r.label}</td><td className="p-1 font-display text-gold">{r.value}</td><td className="p-1" dir="auto">{r.how}</td><td className="p-1">{r.use}</td></tr>)}</tbody>
          </table>
          <p className="mt-1 text-[11px] text-muted">لا تُستعمل هذه الأعداد أعداداً للذكر أو الدعاء: تلك تبقى بعددها الوارد في النص فقط.</p>
        </div>
      )}
      {open.has('program') && (
        <div className="space-y-2" data-testid="usage-program">
          {prog.blocks.map((b) => (
            <div key={b.from} className="rounded-xl border border-violet-400/40 p-2">
              <div className="font-bold">برنامج {b.value || ''} <span className="text-[11px] text-muted">({b.from})</span> <Rel k="symbolic" /></div>
              <ul className="list-disc pr-4">{b.segments.map((x) => <li key={x.title}>{x.title}: <b>{x.minutes} د</b> <Rel k={x.kind} /></li>)}</ul>
            </div>
          ))}
          <div><b>اكتب {prog.goalsCount} أهداف:</b><ol className="list-decimal pr-4" data-testid="usage-goals">{prog.goals.map((g) => <li key={g}>{g}</li>)}</ol>{prog.extraGoals > 0 && <div className="text-[12px] text-muted">+ {prog.extraGoals} أهداف تكتبها بنفسك</div>}</div>
          <p className="text-[11px] text-muted" data-testid="usage-program-note">{prog.note}</p>
        </div>
      )}
      {open.has('heritage') && (
        <div className="space-y-2" data-testid="usage-heritage">
          {her.length ? her.map((h) => (
            <div key={h.title} className="rounded-xl border border-gold/40 p-2 text-[12px]">
              <div className="font-bold">{h.title} <Rel k="heritage" /></div>
              <div className="text-muted">{h.source}</div>
              <blockquote className="my-1 border-r-2 border-gold/50 pr-2 font-display">{h.text}</blockquote>
              <div>الحساب: <span dir="auto">{h.method}</span> <Rel k="math" /> ← <b>{h.result}</b></div>
              <div>الشروط: {h.conditions}</div>
              <div className="text-muted">الحدود: {h.limits}</div>
            </div>
          )) : <p>لا نص في التطبيق أو مكتبتك يحدد طريقة لاستعمال هذه الأعداد. لا يخترع التطبيق قاعدة جفرية.</p>}
          <p className="text-[11px] text-muted">الأوفاق والتكسير: لا يُنشئ التطبيق وفقاً أو تكسيراً بلا نص بطبعته وصفحته في مكتبتك (أضفه من «المكتبة»)، لأنه لا طريقة موحدة موثقة.</p>
        </div>
      )}
      {open.has('attraction') && <div data-testid="usage-attraction"><AttractionPlan cat={cat} personName={otherName} wishId={wishId} /></div>}
      {open.has('sources') && (
        <ul className="list-disc space-y-1 pr-4 text-[12px]" data-testid="usage-sources">
          <li>غاية الحكيم، طبعة ريتر 1933، الطلسم (21) ص32–33 — <a className="text-gold underline" href={scanUrl(26)} target="_blank" rel="noreferrer">صورة الصفحة <ExternalLink className="inline h-3 w-3" /></a></li>
          <li>ابن خلدون، المقدمة، تحقيق خليل شحادة، دار الفكر 1988، ج1 ص692 (الوتر) وص147–149 (النقد) — النص في تبويب «الزايرجة».</li>
          <li>حساب الجمل: جدول الحروف في «الجفر» (المدرسة المختارة في ملفك).</li>
          {data.excerpts.length > 0 && <li>نصوص مكتبتك ({data.excerpts.length}) يُبحث فيها عن أعدادك ومصطلحات الوفق والتكسير والبسط والبواقي.</li>}
          <li>الأساليب النفسية: مراجعها المحكّمة في «النية والجذب ← العلم والمعتقد».</li>
        </ul>
      )}
    </div>
  );
}
