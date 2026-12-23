import { useMemo, useState } from 'react';
import { Calculator, CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, Sparkles, CalendarRange } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, Field, PageHeader, Toggle } from '../components/ui';
import { DISCLAIMER, EVENT_META, LOG_META } from '../lib/constants';
import { AR_MONTHS, AR_WEEKDAYS, daysInMonth, formatGregorian, formatHijri, formatHM12, hijriDay, hijriMonthLabel, isValidISO, parseISO, toISO, weekday } from '../lib/dates';
import { DAYS_OF_4, DAYS_OF_6, reduce, reduceDate, reduceDateBySection, symbolicKind, symbolicReasons } from '../lib/numerology';
import { uid } from '../lib/crypto';
import HijriCard from '../components/HijriCard';
import HoursCalendar from '../components/HoursCalendar';
import HourGuide from '../components/HourGuide';
import DayInfo from '../components/DayPanel';
import type { CalendarEvent, EventKind } from '../lib/types';

// ترتيب الأسبوع يبدأ بالسبت
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

export default function CalendarPage() {
  const { data, setSettings, today } = useStore();
  const t = parseISO(today);
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const [view, setView] = useState<'month' | 'year'>('month');
  const [selected, setSelected] = useState(today);
  const hl = data.settings.highlightSymbolic;

  const shift = (d: number) => {
    if (view === 'year') return setYm({ y: ym.y + d, m: ym.m });
    const idx = ym.y * 12 + ym.m - 1 + d;
    setYm({ y: Math.floor(idx / 12), m: (idx % 12) + 1 });
  };

  const byDate = useMemo(() => {
    const map = new Map<string, { events: CalendarEvent[]; logs: number; tasks: number }>();
    const get = (d: string) => { if (!map.has(d)) map.set(d, { events: [], logs: 0, tasks: 0 }); return map.get(d)!; };
    data.events.forEach((e) => get(e.date).events.push(e));
    data.logs.filter((l) => l.kind === 'decision' || l.kind === 'achievement' || l.kind === 'academic' || l.kind === 'event').forEach((l) => get(l.date).logs++);
    data.tasks.forEach((x) => get(x.date).tasks++);
    return map;
  }, [data.events, data.logs, data.tasks]);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="التقويم الذكي للأرقام" title="التقويم الميلادي والهجري" subtitle="إبراز الأيام الرمزية (4، 13، 22، 31) و(6، 15، 24)، مع المواعيد والقرارات والإنجازات. كل الأيام مناسبة للعمل — الإبراز للتحفيز والتنظيم فقط."
        actions={
          <label className="glass flex items-center gap-2 rounded-xl px-3 py-2 text-sm">
            <Sparkles className="h-4 w-4 text-gold" />إبراز التواريخ الرمزية
            <Toggle checked={hl} onChange={(v) => setSettings({ highlightSymbolic: v })} label="إبراز التواريخ الرمزية" />
          </label>
        } />

      <DayInfo date={selected} />
      <HourGuide />
      <HoursCalendar />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={view === 'month' ? `${AR_MONTHS[ym.m - 1]} ${ym.y}` : `سنة ${ym.y}`} icon={<CalendarDays className="h-5 w-5" />}
          action={
            <div className="flex items-center gap-1">
              <div className="glass ml-2 flex rounded-xl p-0.5">
                <button className={`tab py-1 ${view === 'month' ? 'tab-active' : ''}`} onClick={() => setView('month')}>شهري</button>
                <button className={`tab py-1 ${view === 'year' ? 'tab-active' : ''}`} onClick={() => setView('year')}>سنوي</button>
              </div>
              <button className="icon-btn" onClick={() => shift(-1)} aria-label="السابق"><ChevronRight className="h-5 w-5" /></button>
              <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { setYm({ y: t.y, m: t.m }); setSelected(today); }}>اليوم</button>
              <button className="icon-btn" onClick={() => shift(1)} aria-label="التالي"><ChevronLeft className="h-5 w-5" /></button>
            </div>
          }>
          {view === 'month' ? (
            <>
              <div className="-mt-2 mb-3 text-xs text-muted">{hijriMonthLabel(ym.y, ym.m)}</div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted">
                {WEEK_ORDER.map((w) => <div key={w} className="py-1">{AR_WEEKDAYS[w].replace('ال', '')}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1" data-testid="month-grid">
                {Array.from({ length: WEEK_ORDER.indexOf(weekday(toISO(ym.y, ym.m, 1))) }).map((_, i) => <div key={`e${i}`} />)}
                {Array.from({ length: daysInMonth(ym.y, ym.m) }, (_, i) => i + 1).map((d) => {
                  const iso = toISO(ym.y, ym.m, d);
                  const kind = hl ? symbolicKind(d) : null;
                  const info = byDate.get(iso);
                  const isToday = iso === today;
                  const isSel = iso === selected;
                  const isBirthday = !!data.settings.birthDate && iso.slice(5) === data.settings.birthDate.slice(5);
                  return (
                    <button key={iso} onClick={() => setSelected(iso)} data-symbolic={kind ?? undefined} aria-label={formatGregorian(iso)}
                      className={`relative flex aspect-square flex-col items-center justify-start rounded-xl border p-1 text-right transition sm:aspect-[1.15] sm:p-1.5
                        ${isSel ? 'border-gold ring-2 ring-gold/40' : 'border-line/10 hover:border-gold/40'}
                        ${kind === 'four' ? 'bg-gold/15' : kind === 'six' ? 'bg-emerald/15' : 'bg-surface/30'}`}>
                      <span className={`font-display text-base font-bold sm:text-lg ${isToday ? 'flex h-7 w-7 items-center justify-center rounded-full bg-gold text-[#1a140a]' : kind === 'four' ? 'text-gold' : kind === 'six' ? 'text-emerald' : ''}`}>{d}</span>
                      <span className="text-[9px] text-muted sm:text-[10px]">{hijriDay(iso)}</span>
                      <span className="absolute bottom-1 flex gap-0.5">
                        {info?.events.slice(0, 3).map((e) => <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: EVENT_META[e.kind].color }} />)}
                        {info && info.logs > 0 && <span className="h-1.5 w-1.5 rotate-45 bg-ink/60" />}
                      </span>
                      {isBirthday && <span className="absolute left-1 top-1 text-[9px]" title="ذكرى الميلاد">★</span>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
                <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-gold/40" />أيام 4: {DAYS_OF_4.join('، ')}</span>
                <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald/40" />أيام 6: {DAYS_OF_6.join('، ')}</span>
                {Object.entries(EVENT_META).map(([k, v]) => <span key={k} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: v.color }} />{v.label}</span>)}
                <span className="flex items-center gap-1"><span className="h-2 w-2 rotate-45 bg-ink/60" />قرار/إنجاز من السجل</span>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" data-testid="year-grid">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <button key={m} onClick={() => { setYm({ y: ym.y, m }); setView('month'); }} className="rounded-2xl border border-line/10 bg-surface/30 p-2 text-right transition hover:border-gold/40">
                  <div className="mb-1 text-xs font-bold">{AR_MONTHS[m - 1]}</div>
                  <div className="grid grid-cols-7 gap-px text-center text-[9px]">
                    {Array.from({ length: WEEK_ORDER.indexOf(weekday(toISO(ym.y, m, 1))) }).map((_, i) => <span key={i} />)}
                    {Array.from({ length: daysInMonth(ym.y, m) }, (_, i) => i + 1).map((d) => {
                      const iso = toISO(ym.y, m, d);
                      const k = hl ? symbolicKind(d) : null;
                      return <span key={d} className={`rounded-sm py-px ${iso === today ? 'bg-gold font-bold text-[#1a140a]' : k === 'four' ? 'bg-gold/25 text-gold' : k === 'six' ? 'bg-emerald/25 text-emerald' : 'text-muted'} ${byDate.get(iso)?.events.length ? 'underline decoration-gold' : ''}`}>{d}</span>;
                    })}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <DayPanel iso={selected} />
      </div>

      <HijriCard y={ym.y} m={ym.m} />

      <NumberCalculator />
      <p className="text-center text-[11px] text-muted">{DISCLAIMER}</p>
    </div>
  );
}

function DayPanel({ iso }: { iso: string }) {
  const { data, update } = useStore();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [kind, setKind] = useState<EventKind>('appointment');
  const [note, setNote] = useState('');
  const full = reduceDate(iso, data.settings.keepMasterNumbers);
  const section = reduceDateBySection(iso);
  const reasons = symbolicReasons(iso, data.settings.birthDate);
  const events = data.events.filter((e) => e.date === iso).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  const logs = data.logs.filter((l) => l.date === iso);
  const tasks = data.tasks.filter((t) => t.date === iso);

  const add = () => {
    if (!title.trim()) return;
    update('events', (l) => [...l, { id: uid(), title: title.trim(), date: iso, time: time || undefined, kind, note, createdAt: Date.now() }]);
    setTitle(''); setTime(''); setNote('');
  };

  return (
    <Card title={formatGregorian(iso, { weekday: true })} icon={<CalendarRange className="h-5 w-5" />}>
      <div className="-mt-2 mb-3 text-xs text-muted">{formatHijri(iso)}</div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border border-line/15 bg-surface/40 p-2">
          <div className="text-muted">اختزال التاريخ كاملاً</div>
          <div className="mt-0.5 font-display text-xl font-bold text-gold" data-testid="day-reduction">{full.final}</div>
          <div className="text-[10px] text-muted" dir="ltr">{full.digits.join('+')} = {full.steps.join(' → ')}</div>
        </div>
        <div className="rounded-xl border border-line/15 bg-surface/40 p-2">
          <div className="text-muted">اختزال كل جزء (يوم+شهر+سنة)</div>
          <div className="mt-0.5 font-display text-xl font-bold text-emerald">{section.final}</div>
          <div className="text-[10px] text-muted" dir="ltr">{section.day} + {section.month} + {section.year} = {section.total}</div>
        </div>
      </div>
      {reasons.length > 0 && data.settings.highlightSymbolic && (
        <div className="mt-2 rounded-xl border border-gold/25 bg-gold/5 p-2 text-xs"><Sparkles className="ml-1 inline h-3.5 w-3.5 text-gold" />{reasons.join(' · ')}</div>
      )}

      <div className="divider" />
      <div className="mb-2 text-sm font-bold">المواعيد والمناسبات</div>
      {events.length === 0 && <div className="mb-2 text-xs text-muted">لا مواعيد في هذا اليوم.</div>}
      <ul className="mb-3 space-y-1.5">
        {events.map((e) => (
          <li key={e.id} className="flex items-start gap-2 rounded-xl border border-line/10 bg-surface/30 p-2 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: EVENT_META[e.kind].color }} />
            <div className="min-w-0 flex-1">
              <div className="font-medium">{e.title}</div>
              <div className="text-[11px] text-muted">{EVENT_META[e.kind].label}{e.time ? ` · ${formatHM12(e.time)}` : ''}{e.note ? ` · ${e.note}` : ''}</div>
            </div>
            <button className="icon-btn h-7 w-7" onClick={() => update('events', (l) => l.filter((x) => x.id !== e.id))} aria-label="حذف الموعد"><Trash2 className="h-3.5 w-3.5" /></button>
          </li>
        ))}
      </ul>
      {(logs.length > 0 || tasks.length > 0) && (
        <div className="mb-3 space-y-1 text-xs">
          {logs.map((l) => <div key={l.id} className="flex gap-1"><span className="chip border-line/20 text-muted">{LOG_META[l.kind].label}</span>{l.title}</div>)}
          {tasks.length > 0 && <div className="text-muted">المهام: {tasks.filter((x) => x.done).length}/{tasks.length} منجزة</div>}
        </div>
      )}
      <form className="space-y-2 rounded-2xl border border-dashed border-line/25 p-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input aria-label="عنوان الموعد" className="input" placeholder="إضافة موعد / مناسبة / قرار…" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="نوع الموعد" className="input" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
            {Object.entries(EVENT_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <input aria-label="وقت الموعد" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <input aria-label="ملاحظة الموعد" className="input" placeholder="ملاحظة (اختياري)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn-gold w-full" type="submit"><Plus className="h-4 w-4" />إضافة إلى التقويم</button>
      </form>
    </Card>
  );
}

export function NumberCalculator() {
  const { data } = useStore();
  const [mode, setMode] = useState<'number' | 'date'>('date');
  const [num, setNum] = useState(String(new Date().getFullYear()));
  const { today } = useStore();
  const [date, setDate] = useState(data.settings.birthDate || today);
  const keep = data.settings.keepMasterNumbers;
  const valid = mode === 'date' ? isValidISO(date) : /\d/.test(num);
  const r = valid ? (mode === 'date' ? reduceDate(date, keep) : reduce(num, keep)) : null;
  const sec = mode === 'date' && valid ? reduceDateBySection(date) : null;

  return (
    <Card title="حاسبة الأرقام" icon={<Calculator className="h-5 w-5" />}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div className="glass flex w-fit rounded-xl p-0.5">
            <button className={`tab py-1.5 ${mode === 'date' ? 'tab-active' : ''}`} onClick={() => setMode('date')}>تاريخ</button>
            <button className={`tab py-1.5 ${mode === 'number' ? 'tab-active' : ''}`} onClick={() => setMode('number')}>رقم</button>
          </div>
          {mode === 'date' ? (
            <Field label="أدخل التاريخ"><input data-testid="calc-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          ) : (
            <Field label="أدخل أي رقم (يمكن استخدام الأرقام العربية ٠-٩)"><input data-testid="calc-number" inputMode="numeric" className="input text-lg" dir="ltr" value={num} onChange={(e) => setNum(e.target.value)} placeholder="مثال: 2026" /></Field>
          )}
          <p className="text-[11px] leading-relaxed text-muted">
            الاختزال: جمع كل الأرقام ثم تكرار الجمع حتى رقم مفرد. {keep ? 'يُحتفظ بالأرقام الرئيسية 11، 22، 33 عند ظهورها (قابل للتغيير من الإعدادات).' : 'لا يُحتفظ بالأرقام الرئيسية.'}
          </p>
        </div>
        {r ? (
          <div className="grid grid-cols-2 gap-2" data-testid="calc-result">
            <div className="rounded-2xl border border-line/15 bg-surface/40 p-3">
              <div className="text-[11px] text-muted">مجموع الأرقام</div>
              <div className="font-display text-3xl font-bold" data-testid="calc-sum">{r.sum}</div>
              <div className="text-[10px] text-muted" dir="ltr">{r.digits.join(' + ')}</div>
            </div>
            <div className="num-tile rounded-2xl p-3">
              <div className="text-[11px] text-muted">الاختزال النهائي</div>
              <div className="num3d mt-1 text-4xl" style={{ transform: 'none' }} data-testid="calc-final">{r.final}</div>
              {r.master && <div className="mt-1 text-[10px] text-gold">ظهر الرقم الرئيسي {r.master}</div>}
            </div>
            <div className="col-span-2 rounded-2xl border border-line/15 bg-surface/40 p-3 text-xs">
              <div className="text-muted">خطوات الاختزال</div>
              <div className="mt-1 font-display text-lg" dir="ltr" data-testid="calc-steps">{r.steps.join(' → ')}</div>
              {sec && <div className="mt-2 text-muted">اختزال كل جزء على حدة: اليوم {sec.day} + الشهر {sec.month} + السنة {sec.year} = {sec.total} → <b className="text-emerald">{sec.final}</b></div>}
            </div>
          </div>
        ) : <div className="text-sm text-muted">أدخل قيمة صحيحة.</div>}
      </div>
    </Card>
  );
}
