// «خطتي اليوم»: بنود يومية تُحسب من بيانات التطبيق نفسها (العدّادات، النية، الطلبات والأهداف)، بلا بيانات جديدة.
import type { AppData } from './types';
import { ADHKAR } from './adhkar';
import { FAJR_ADHKAR } from './fajrWird';
import type { RouteId } from '../components/Layout';

export interface PlanItem { id: string; title: string; why: string; done: boolean; progress: string; route: RouteId }

const target = (id: string) => ADHKAR.find((d) => d.id === id)?.target ?? FAJR_ADHKAR.find((d) => d.id === id)?.target ?? 1;
const met = (counts: Record<string, number>, ids: string[]) => ids.filter((id) => (counts[id] ?? 0) >= target(id)).length;

const FAJR_IDS = FAJR_ADHKAR.map((d) => d.id);
const TAHSIN_IDS = ['kursi', 'muawwidhat', 'bismillah', 'sayyid'];
const DAILY_IDS = ['subhan', 'tahlil', 'istighfar', 'salah'];

export function planFor(data: AppData, date: string): PlanItem[] {
  const counts = data.adhkar.find((d) => d.date === date)?.counts ?? {};
  const f = met(counts, FAJR_IDS), t = met(counts, TAHSIN_IDS), d = met(counts, DAILY_IDS);
  const intention = data.intentions.some((x) => x.date === date);
  const active = data.wishes.filter((w) => w.status === 'active').length + data.activeGoals.filter((g) => !g.done).length;
  return [
    { id: 'fajr', title: 'ورد الفجر', why: 'أذكار دبر الصلاة بأعدادها الواردة (مسلم 597، 2692؛ أبو داود 5082)', done: f === FAJR_IDS.length, progress: `${f}/${FAJR_IDS.length}`, route: 'myname' },
    { id: 'tahsin', title: 'التحصين صباحاً ومساءً', why: 'آية الكرسي والمعوذات و«بسم الله الذي لا يضر…» وسيد الاستغفار', done: t === TAHSIN_IDS.length, progress: `${t}/${TAHSIN_IDS.length}`, route: 'adhkar' },
    { id: 'daily', title: 'الورد اليومي', why: 'التسبيح والتهليل والاستغفار مائة، والصلاة على النبي ﷺ', done: d === DAILY_IDS.length, progress: `${d}/${DAILY_IDS.length}`, route: 'adhkar' },
    { id: 'intention', title: 'نية اليوم وخطتها', why: 'ما تريده، والعائق، و«إذا… فسأفعل…» — أسلوب مدروس يزيد الالتزام', done: intention, progress: intention ? 'مكتوبة' : 'لم تُكتب', route: 'attraction' },
    { id: 'goal', title: 'طلب أو هدف واحد نشط', why: 'خطوة عملية ودعاء مأثور ووقت فاضل لما يهمك', done: active > 0, progress: active ? `${active} نشط` : 'لا شيء', route: 'wishes' }
  ];
}

/** آخر 7 أيام: عدد البنود المكتملة في كل يوم (وصفي) */
export function weekOf(data: AppData, today: string): { date: string; done: number; total: number }[] {
  const out = [];
  const base = new Date(`${today}T12:00:00Z`);
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(base.getTime() - i * 86400000).toISOString().slice(0, 10);
    const p = planFor(data, dt).filter((x) => x.id !== 'goal');
    out.push({ date: dt, done: p.filter((x) => x.done).length, total: p.length });
  }
  return out;
}
