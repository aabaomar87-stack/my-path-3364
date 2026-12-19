// الحسابات والإحصاءات — دوال نقية قابلة للاختبار
import { addDays, diffDays, monthKey, rangeDays, startOfWeek } from './dates';
import { LIFE_AREAS, type AppData, type Cycle, type DailyRating, type Goal, type LifeArea } from './types';

export const clamp = (n: number, a = 0, b = 100) => Math.min(b, Math.max(a, n));
export const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

export function goalProgress(g: Goal): number {
  if (g.subtasks.length) return Math.round((g.subtasks.filter((s) => s.done).length / g.subtasks.length) * 100);
  return clamp(g.manualProgress ?? 0);
}

export function growthSeconds(data: AppData, date: string): number {
  return data.sessions.filter((s) => s.type === 'growth' && s.date === date).reduce((a, s) => a + s.seconds, 0);
}

export function meditationSeconds(data: AppData, date: string): number {
  return data.sessions.filter((s) => s.type === 'meditation' && s.date === date).reduce((a, s) => a + s.seconds, 0);
}

// ———————————————— دورات 33 يوماً ————————————————

export function activeCycle(data: AppData): Cycle | undefined {
  return data.cycles.find((c) => c.status === 'active');
}

export function cycleDayIndex(c: Cycle, today: string): number {
  return diffDays(c.startDate, today) + 1; // 1-based
}

export function cycleEndDate(c: Cycle): string {
  return addDays(c.startDate, c.length - 1);
}

export function cycleDates(c: Cycle): string[] {
  return rangeDays(c.startDate, cycleEndDate(c));
}

/** نسبة إنجاز يوم واحد داخل الدورة (العادات المنجزة / عدد العادات) */
export function cycleDayScore(c: Cycle, date: string): number {
  const d = c.days[date];
  if (!d || !c.habits.length) return 0;
  const valid = d.habits.filter((h) => c.habits.some((x) => x.id === h)).length;
  return Math.round((valid / c.habits.length) * 100);
}

/** اليوم يُعد "ملتزماً" إذا أُعلن الالتزام أو أُنجز 60% فأكثر من العادات */
export function isCommittedDay(c: Cycle, date: string): boolean {
  const d = c.days[date];
  if (!d) return false;
  return d.committed || cycleDayScore(c, date) >= 60;
}

export function cycleStreaks(c: Cycle, today: string): { current: number; best: number; committedDays: number } {
  const end = cycleEndDate(c) < today ? cycleEndDate(c) : today;
  if (end < c.startDate) return { current: 0, best: 0, committedDays: 0 };
  const dates = rangeDays(c.startDate, end);
  let best = 0, run = 0, committedDays = 0;
  for (const d of dates) {
    if (isCommittedDay(c, d)) { run++; committedDays++; best = Math.max(best, run); } else run = 0;
  }
  // السلسلة الحالية: إن لم يُسجَّل اليوم بعد، تُحسب حتى الأمس
  let current = 0;
  let cursor = end;
  if (cursor === today && !isCommittedDay(c, cursor)) cursor = addDays(cursor, -1);
  while (cursor >= c.startDate && isCommittedDay(c, cursor)) { current++; cursor = addDays(cursor, -1); }
  return { current, best, committedDays };
}

export interface CycleReport {
  elapsedDays: number;
  committedDays: number;
  commitmentRate: number;
  bestStreak: number;
  avgScore: number;
  firstWeekAvg: number;
  lastWeekAvg: number;
  improvement: number;
  habitRates: { name: string; rate: number }[];
  successes: number;
  challenges: number;
  avgMood: number;
}

export function cycleReport(c: Cycle, today: string): CycleReport {
  const end = cycleEndDate(c) < today ? cycleEndDate(c) : today;
  const dates = end >= c.startDate ? rangeDays(c.startDate, end) : [];
  const scores = dates.map((d) => cycleDayScore(c, d));
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const first = scores.slice(0, 7);
  const last = scores.length > 7 ? scores.slice(-7) : [];
  const { best, committedDays } = cycleStreaks(c, today);
  const moods = dates.map((d) => c.days[d]?.mood).filter((m): m is number => typeof m === 'number' && m > 0);
  return {
    elapsedDays: dates.length,
    committedDays,
    commitmentRate: dates.length ? Math.round((committedDays / dates.length) * 100) : 0,
    bestStreak: best,
    avgScore: Math.round(avg(scores)),
    firstWeekAvg: Math.round(avg(first)),
    lastWeekAvg: Math.round(avg(last.length ? last : first)),
    improvement: Math.round(avg(last.length ? last : first) - avg(first)),
    habitRates: c.habits.map((h) => ({
      name: h.name,
      rate: dates.length ? Math.round((dates.filter((d) => c.days[d]?.habits.includes(h.id)).length / dates.length) * 100) : 0
    })),
    successes: dates.filter((d) => c.days[d]?.success?.trim()).length,
    challenges: dates.filter((d) => c.days[d]?.challenge?.trim()).length,
    avgMood: round(avg(moods), 1)
  };
}

// ———————————————— الإنجاز اليومي ————————————————

export interface DailyBreakdown {
  percent: number;
  items: { label: string; done: number; total: number }[];
}

/**
 * نسبة الإنجاز اليومي = متوسط مرجّح لمكونات اليوم:
 * المهام اليومية، العادات في دورة 33، دقائق تطوير الذات (من 33)، تقييم المجالات الستة، المراجعة اليومية.
 */
export function dailyCompletion(data: AppData, date: string): DailyBreakdown {
  const items: DailyBreakdown['items'] = [];
  const tasks = data.tasks.filter((t) => t.date === date);
  if (tasks.length) items.push({ label: 'المهام', done: tasks.filter((t) => t.done).length, total: tasks.length });

  const c = data.cycles.find((x) => x.status === 'active' && date >= x.startDate && date <= cycleEndDate(x));
  if (c && c.habits.length) {
    const d = c.days[date];
    items.push({ label: 'عادات الدورة', done: d ? d.habits.filter((h) => c.habits.some((x) => x.id === h)).length : 0, total: c.habits.length });
  }
  const target = data.settings.growthTargetMinutes * 60;
  items.push({ label: 'تطوير الذات', done: Math.min(growthSeconds(data, date), target) / target, total: 1 });
  items.push({ label: 'تقييم التوازن', done: data.ratings.some((r) => r.date === date) ? 1 : 0, total: 1 });
  items.push({ label: 'المراجعة اليومية', done: data.reviews.some((r) => r.date === date) ? 1 : 0, total: 1 });

  const parts = items.map((i) => (i.total ? i.done / i.total : 0));
  const percent = Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
  return { percent, items };
}

export function dailySeries(data: AppData, from: string, to: string) {
  return rangeDays(from, to).map((d) => ({ date: d, value: dailyCompletion(data, d).percent }));
}

export function avgCompletion(data: AppData, from: string, to: string): number {
  const s = dailySeries(data, from, to);
  return s.length ? Math.round(s.reduce((a, b) => a + b.value, 0) / s.length) : 0;
}

export function weeklyCommitment(data: AppData, today: string) {
  const from = startOfWeek(today);
  return avgCompletion(data, from, today);
}

export function monthlyCommitment(data: AppData, today: string) {
  return avgCompletion(data, `${monthKey(today)}-01`, today);
}

// ———————————————— المجالات الستة ————————————————

export function ratingFor(data: AppData, date: string): DailyRating | undefined {
  return data.ratings.find((r) => r.date === date);
}

export function averageRatings(ratings: DailyRating[]): Record<LifeArea, number> {
  const out = {} as Record<LifeArea, number>;
  for (const a of LIFE_AREAS) {
    const vals = ratings.map((r) => r.scores[a]).filter((v) => typeof v === 'number');
    out[a] = vals.length ? round(vals.reduce((x, y) => x + y, 0) / vals.length, 1) : 0;
  }
  return out;
}

export function ratingsInRange(data: AppData, from: string, to: string) {
  return data.ratings.filter((r) => r.date >= from && r.date <= to);
}

export function weakestAreas(data: AppData, from: string, to: string): { area: LifeArea; avg: number }[] {
  const rs = ratingsInRange(data, from, to);
  if (!rs.length) return [];
  const avg = averageRatings(rs);
  return LIFE_AREAS.map((a) => ({ area: a, avg: avg[a] })).sort((x, y) => x.avg - y.avg);
}

// ———————————————— المالية ————————————————

export function financeTotals(data: AppData, from?: string, to?: string) {
  const list = data.finance.filter((f) => (!from || f.date >= from) && (!to || f.date <= to));
  const sum = (t: string) => list.filter((f) => f.type === t).reduce((a, f) => a + f.amount, 0);
  const income = sum('income'), expense = sum('expense'), saving = sum('saving');
  return { income, expense, saving, balance: income - expense - saving };
}

export function savedForGoal(data: AppData, goalId: string): number {
  return data.finance.filter((f) => f.type === 'saving' && f.savingGoalId === goalId).reduce((a, f) => a + f.amount, 0);
}

export function monthlyFinanceSeries(data: AppData, months = 6, today: string) {
  const out: { month: string; income: number; expense: number; saving: number; cumulativeSaving: number }[] = [];
  const [y, m] = today.split('-').map(Number);
  let cumulative = data.finance
    .filter((f) => f.type === 'saving' && f.date < `${monthShift(y, m, -(months - 1))}-01`)
    .reduce((a, f) => a + f.amount, 0);
  for (let i = months - 1; i >= 0; i--) {
    const key = monthShift(y, m, -i);
    const list = data.finance.filter((f) => f.date.startsWith(key));
    const s = (t: string) => list.filter((f) => f.type === t).reduce((a, f) => a + f.amount, 0);
    cumulative += s('saving');
    out.push({ month: key, income: s('income'), expense: s('expense'), saving: s('saving'), cumulativeSaving: cumulative });
  }
  return out;
}

export function monthShift(y: number, m: number, delta: number): string {
  const idx = y * 12 + (m - 1) + delta;
  const ny = Math.floor(idx / 12);
  const nm = (idx % 12) + 1;
  return `${ny}-${String(nm).padStart(2, '0')}`;
}

export function expenseByCategory(data: AppData, from: string, to: string) {
  const map = new Map<string, number>();
  for (const f of data.finance) if (f.type === 'expense' && f.date >= from && f.date <= to) map.set(f.category, (map.get(f.category) ?? 0) + f.amount);
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

/** أيام البرنامج: عدد الأيام منذ بداية البرنامج (أو الأيام المتبقية لبدايته) */
export function programStatus(start: string, today: string) {
  const d = diffDays(start, today);
  return d < 0 ? { started: false, daysUntil: -d, dayNumber: 0 } : { started: true, daysUntil: 0, dayNumber: d + 1 };
}
