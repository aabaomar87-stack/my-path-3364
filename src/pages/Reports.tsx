import { useState } from 'react';
import { Activity, AlertCircle, CalendarRange, Download, FileDown, Flame, Gem, PiggyBank, Printer, Scale, Target, TrendingUp } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store/AppStore';
import { Card, PageHeader, Stat, Empty } from '../components/ui';
import { APP_NAME, APP_NUMBERS, DISCLAIMER, GOAL_META, LIFE_AREA_META, SLOGAN } from '../lib/constants';
import { addDays, AR_MONTHS, formatGregorian, formatHijri, rangeDays, startOfWeek } from '../lib/dates';
import { activeCycle, avgCompletion, cycleEndDate, cycleReport, dailySeries, financeTotals, goalProgress, growthSeconds, monthlyFinanceSeries, monthShift, ratingsInRange, weakestAreas, averageRatings } from '../lib/stats';
import { CSV_DATASETS, datasetCSV, downloadBlob, type CsvDataset } from '../lib/exporters';
import { LIFE_AREAS } from '../lib/types';
import { tooltipStyle } from './Life6';
import { money } from './Records';

const axis = { tick: { fill: 'rgb(var(--muted))', fontSize: 10, fontFamily: 'Tajawal' }, stroke: 'rgb(var(--line) / .2)' };
const grid = <CartesianGrid stroke="rgb(var(--line) / .1)" vertical={false} />;
const legend = <Legend wrapperStyle={{ fontFamily: 'Tajawal', fontSize: 11, direction: 'rtl' }} />;
const short = (iso: string) => `${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`;

export default function Reports() {
  const { data, today } = useStore();
  const [days, setDays] = useState(30);
  const [dataset, setDataset] = useState<CsvDataset>('finance');
  const from = addDays(today, -(days - 1));
  const cur = data.settings.currency;

  const series = dailySeries(data, from, today).map((d) => ({ ...d, label: short(d.date), growth: Math.round(growthSeconds(data, d.date) / 60) }));
  const avg = avgCompletion(data, from, today);

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const s = addDays(startOfWeek(today), -7 * (7 - i));
    const e = addDays(s, 6) > today ? today : addDays(s, 6);
    return { label: short(s), value: avgCompletion(data, s, e) };
  });
  const [ty, tm] = today.split('-').map(Number);
  const months = Array.from({ length: 6 }, (_, i) => {
    const key = monthShift(ty, tm, -(5 - i));
    const s = `${key}-01`;
    const endDay = new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5)), 0)).getUTCDate();
    const eRaw = `${key}-${String(endDay).padStart(2, '0')}`;
    const e = eRaw > today ? today : eRaw;
    return { label: AR_MONTHS[Number(key.slice(5)) - 1], value: s > today ? 0 : avgCompletion(data, s, e) };
  });

  const ratings = ratingsInRange(data, from, today).sort((a, b) => a.date.localeCompare(b.date));
  const areaTrend = ratings.map((r) => ({ label: short(r.date), ...r.scores }));
  const avgAreas = averageRatings(ratings);
  const weak = weakestAreas(data, from, today);

  const cycle = activeCycle(data);
  const habitRates = cycle ? cycleReport(cycle, today).habitRates : [];
  const goals = data.goals.filter((g) => !g.archived).map((g) => ({ name: g.title.length > 22 ? g.title.slice(0, 22) + '…' : g.title, value: goalProgress(g), cat: GOAL_META[g.category].label }));
  const fin = monthlyFinanceSeries(data, 6, today).map((m) => ({ ...m, label: AR_MONTHS[Number(m.month.slice(5)) - 1] }));
  const totals = financeTotals(data, from, today);
  const cycles = [...data.cycles].sort((a, b) => a.number - b.number).map((c) => {
    const r = cycleReport(c, c.completedAt ?? (cycleEndDate(c) < today ? cycleEndDate(c) : today));
    return { label: `الدورة ${c.number}`, commitment: r.commitmentRate, avg: r.avgScore, streak: r.bestStreak };
  });
  const growthTotal = series.reduce((a, s) => a + s.growth, 0);

  const exportCSV = (id: CsvDataset) => downloadBlob(datasetCSV(data, id), `my-path-${id}-${today}.csv`, 'text/csv;charset=utf-8');

  return (
    <div className="space-y-4">
      <div className="print-only mb-4 border-b pb-3">
        <div className="text-2xl font-bold" dir="ltr">{APP_NAME} · {APP_NUMBERS}</div>
        <div className="text-sm">تقرير الأداء: {formatGregorian(from)} — {formatGregorian(today)} · {formatHijri(today)}{data.settings.userName ? ` · ${data.settings.userName}` : ''}</div>
        <div className="text-xs">{SLOGAN}</div>
      </div>

      <PageHeader eyebrow="التقارير والتحليلات" title="تقدّمك بالأرقام" subtitle="رسوم بيانية تفاعلية للإنجاز اليومي، والأداء الأسبوعي والشهري، والمجالات الستة، والعادات، والأهداف، والمال، ودورات 33 يوماً."
        actions={<>
          <select aria-label="الفترة" className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>آخر 7 أيام</option><option value={30}>آخر 30 يوماً</option><option value={90}>آخر 90 يوماً</option><option value={365}>آخر سنة</option>
          </select>
          <button className="btn-gold" onClick={() => window.print()} data-testid="export-pdf"><Printer className="h-4 w-4" />تصدير PDF</button>
        </>} />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="متوسط الإنجاز اليومي" value={`${avg}%`} accent="text-emerald" />
        <Stat label="دقائق تطوير الذات" value={growthTotal} sub={`متوسط ${Math.round(growthTotal / days)} د/يوم`} />
        <Stat label="أيام تقييم التوازن" value={`${ratings.length}/${days}`} />
        <Stat label="صافي المال للفترة" value={money(totals.balance, cur)} accent={totals.balance >= 0 ? 'text-emerald' : 'text-danger'} />
      </div>

      <Card title="مستوى الإنجاز اليومي" icon={<TrendingUp className="h-5 w-5" />}>
        <div className="h-64" dir="ltr">
          <ResponsiveContainer>
            <ComposedChart data={series}>
              <defs><linearGradient id="gEm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgb(31 185 132)" stopOpacity={0.45} /><stop offset="1" stopColor="rgb(31 185 132)" stopOpacity={0} /></linearGradient></defs>
              {grid}
              <XAxis dataKey="label" {...axis} reversed minTickGap={14} />
              <YAxis yAxisId="p" orientation="right" domain={[0, 100]} {...axis} unit="%" />
              <YAxis yAxisId="m" orientation="left" {...axis} unit="د" />
              <Tooltip {...tooltipStyle} />
              {legend}
              <Bar yAxisId="m" dataKey="growth" name="دقائق تطوير الذات" fill="rgb(201 162 74)" fillOpacity={0.55} radius={[4, 4, 0, 0]} />
              <Area yAxisId="p" type="monotone" dataKey="value" name="الإنجاز %" stroke="rgb(31 185 132)" fill="url(#gEm)" strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="الأداء الأسبوعي" icon={<CalendarRange className="h-5 w-5" />}>
          <div className="h-56" dir="ltr">
            <ResponsiveContainer><BarChart data={weeks}>{grid}<XAxis dataKey="label" {...axis} reversed /><YAxis orientation="right" domain={[0, 100]} {...axis} unit="%" /><Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'متوسط الإنجاز']} /><Bar dataKey="value" fill="rgb(201 162 74)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
          </div>
        </Card>
        <Card title="الأداء الشهري" icon={<CalendarRange className="h-5 w-5" />}>
          <div className="h-56" dir="ltr">
            <ResponsiveContainer><BarChart data={months}>{grid}<XAxis dataKey="label" {...axis} reversed /><YAxis orientation="right" domain={[0, 100]} {...axis} unit="%" /><Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'متوسط الإنجاز']} /><Bar dataKey="value" fill="rgb(31 185 132)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="تطور المجالات الحياتية الستة" icon={<Scale className="h-5 w-5" />}>
          {areaTrend.length === 0 ? <Empty text="لا توجد تقييمات في هذه الفترة." /> : (
            <div className="h-64" dir="ltr">
              <ResponsiveContainer>
                <LineChart data={areaTrend}>{grid}<XAxis dataKey="label" {...axis} reversed /><YAxis orientation="right" domain={[0, 10]} {...axis} /><Tooltip {...tooltipStyle} />{legend}
                  {LIFE_AREAS.map((a) => <Line key={a} type="monotone" dataKey={a} name={LIFE_AREA_META[a].label} stroke={LIFE_AREA_META[a].color} strokeWidth={2} dot={false} />)}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card title="المجالات الأكثر احتياجاً للتحسين" icon={<AlertCircle className="h-5 w-5" />}>
          {weak.length === 0 ? <Empty text="قيّم مجالاتك الستة لتظهر التوصيات." /> : (
            <ol className="space-y-2" data-testid="weak-areas">
              {weak.map((w, i) => (
                <li key={w.area} className={`flex items-center justify-between rounded-xl border p-2 text-sm ${i < 2 ? 'border-danger/30 bg-danger/5' : 'border-line/10'}`}>
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LIFE_AREA_META[w.area].color }} />{LIFE_AREA_META[w.area].label}</span>
                  <span className="font-display font-bold">{avgAreas[w.area]}<span className="text-[10px] text-muted">/10</span></span>
                </li>
              ))}
            </ol>
          )}
          {weak[0] && <p className="mt-3 text-xs leading-relaxed text-muted">اقتراح: خصص هذا الأسبوع خطوة صغيرة يومية لمجال «{LIFE_AREA_META[weak[0].area].label}» ({LIFE_AREA_META[weak[0].area].hint}).</p>}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="الالتزام بالعادات (الدورة الحالية)" icon={<Activity className="h-5 w-5" />}>
          {habitRates.length === 0 ? <Empty text="ابدأ دورة 33 يوماً لمتابعة العادات." /> : (
            <div className="h-60" dir="ltr">
              <ResponsiveContainer><BarChart data={habitRates} layout="vertical" margin={{ left: 8 }}>{grid}<XAxis type="number" domain={[0, 100]} {...axis} unit="%" /><YAxis type="category" dataKey="name" orientation="right" width={130} tick={{ fill: 'rgb(var(--ink))', fontSize: 11, fontFamily: 'Tajawal' }} /><Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'الالتزام']} /><Bar dataKey="rate" fill="rgb(31 185 132)" radius={[0, 6, 6, 0]} barSize={16} /></BarChart></ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card title="التقدم نحو الأهداف" icon={<Target className="h-5 w-5" />}>
          {goals.length === 0 ? <Empty text="أضف أهدافك الأربعة لمتابعة تقدمها." /> : (
            <div className="h-60" dir="ltr">
              <ResponsiveContainer><BarChart data={goals} layout="vertical" margin={{ left: 8 }}>{grid}<XAxis type="number" domain={[0, 100]} {...axis} unit="%" /><YAxis type="category" dataKey="name" orientation="right" width={140} tick={{ fill: 'rgb(var(--ink))', fontSize: 11, fontFamily: 'Tajawal' }} /><Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'الإنجاز']} /><Bar dataKey="value" fill="rgb(201 162 74)" radius={[0, 6, 6, 0]} barSize={16} /></BarChart></ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="تطور الادخار والمصروفات (6 أشهر)" icon={<PiggyBank className="h-5 w-5" />}>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer>
              <ComposedChart data={fin}>{grid}<XAxis dataKey="label" {...axis} reversed /><YAxis orientation="right" {...axis} /><Tooltip {...tooltipStyle} formatter={(v) => money(Number(v), cur)} />{legend}
                <Bar dataKey="income" name="الدخل" fill="rgb(31 185 132)" fillOpacity={0.7} radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="المصروفات" fill="rgb(235 110 95)" fillOpacity={0.75} radius={[4, 4, 0, 0]} />
                <Line dataKey="cumulativeSaving" name="الادخار التراكمي" stroke="rgb(201 162 74)" strokeWidth={2.5} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="نتائج دورات 33 يوماً" icon={<Flame className="h-5 w-5" />}>
          {cycles.length === 0 ? <Empty text="لا توجد دورات بعد." /> : (
            <div className="h-64" dir="ltr">
              <ResponsiveContainer><BarChart data={cycles}>{grid}<XAxis dataKey="label" {...axis} reversed /><YAxis orientation="right" domain={[0, 100]} {...axis} /><Tooltip {...tooltipStyle} />{legend}
                <Bar dataKey="commitment" name="الالتزام %" fill="rgb(31 185 132)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avg" name="متوسط الإنجاز %" fill="rgb(201 162 74)" radius={[6, 6, 0, 0]} />
              </BarChart></ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card title="جلسات تطوير الذات اليومية" icon={<Gem className="h-5 w-5" />}>
        <div className="h-48" dir="ltr">
          <ResponsiveContainer><AreaChart data={rangeDays(from, today).map((d) => ({ label: short(d), m: Math.round(growthSeconds(data, d) / 60) }))}>{grid}<XAxis dataKey="label" {...axis} reversed minTickGap={14} /><YAxis orientation="right" {...axis} unit="د" /><Tooltip {...tooltipStyle} formatter={(v) => [`${v} د`, 'تطوير الذات']} /><Area dataKey="m" stroke="rgb(201 162 74)" fill="rgb(201 162 74)" fillOpacity={0.2} /></AreaChart></ResponsiveContainer>
        </div>
      </Card>

      <Card title="تصدير البيانات (CSV)" icon={<FileDown className="h-5 w-5" />} className="no-print">
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-[14rem] flex-1"><span className="label">مجموعة البيانات</span>
            <select className="input" value={dataset} onChange={(e) => setDataset(e.target.value as CsvDataset)}>{CSV_DATASETS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select>
          </label>
          <button className="btn-gold" onClick={() => exportCSV(dataset)} data-testid="export-csv"><Download className="h-4 w-4" />تنزيل CSV</button>
          <button className="btn-ghost" onClick={() => CSV_DATASETS.forEach((d, i) => setTimeout(() => exportCSV(d.id), i * 350))}>تنزيل كل الملفات</button>
        </div>
        <p className="mt-2 text-[11px] text-muted">الملفات بترميز UTF-8 مع BOM لتظهر العربية بشكل صحيح في Excel وGoogle Sheets. تصدير PDF يفتح نافذة الطباعة: اختر «حفظ بتنسيق PDF».</p>
      </Card>

      <p className="text-center text-[11px] text-muted">{DISCLAIMER}</p>
    </div>
  );
}
