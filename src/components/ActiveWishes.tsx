// بطاقة «طلباتي النشطة» في الرئيسية: الغرض، العمل، التوقيت القادم والوقت المتبقي، «طريقة العمل»، وتفعيل التنبيه.
// تُحدَّث كل دقيقة، فإذا انتهت الساعة الكوكبية انتقل التوقيت إلى التالي تلقائياً.
import { useMemo } from 'react';
import { Bell, BellOff, ListChecks, Plus } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useToast } from '../store/Toast';
import { Card } from './ui';
import { dayLabel, fmtLeft, fmtT, useNow } from './AnalysisView';
import { wishPerson, worksForWish } from '../lib/wishes';
import { placeOf } from '../lib/mytimes';
import { requestNotificationPermission } from '../lib/notifications';
import type { RouteId } from './Layout';

export default function ActiveWishes({ go }: { go: (r: RouteId) => void }) {
  const { data, update } = useStore();
  const toast = useToast();
  const place = placeOf(data.settings);
  const tick = useNow(1000);
  const minute = Math.floor(tick / 60000) * 60000;
  const active = (data.wishes ?? []).filter((w) => w.status === 'active');
  const rows = useMemo(() => active.map((w) => ({ w, ...worksForWish(w, data, minute) }))
    .sort((a, b) => (a.work?.timing?.start ?? Infinity) - (b.work?.timing?.start ?? Infinity)),
  [active.map((w) => `${w.id}${w.workId}${w.alert}`).join(), data.excerpts, data.people, data.settings, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (id: string) => { sessionStorage.setItem('mp-wish-open', id); go('wishes'); };
  const toggle = async (id: string, on: boolean) => {
    if (!on) await requestNotificationPermission().catch(() => 'unsupported');
    update('wishes', (l) => l.map((x) => (x.id === id ? { ...x, alert: !on } : x)));
    toast({ kind: 'success', title: on ? 'أُوقف التنبيه' : 'فُعّل التنبيه' });
  };
  return (
    <Card title={<span data-testid="active-wishes-title">طلباتي النشطة ({active.length})</span>} icon={<ListChecks className="h-5 w-5" />}
      action={<button className="btn-ghost min-h-[40px] px-3 text-xs" onClick={() => { sessionStorage.setItem('mp-wish-new', '1'); go('wishes'); }} data-testid="active-wishes-new"><Plus className="ml-1 inline h-4 w-4" />طلب</button>}>
      {!rows.length && <p className="text-[13px] text-muted">لا طلبات نشطة. اكتب غرضك في «طلباتي» ليظهر هنا بعمله وتوقيته.</p>}
      <ul className="space-y-2" data-testid="active-wishes">
        {rows.map(({ w, r, work }) => {
          const t = work?.timing;
          const p = wishPerson(w, data.people);
          return (
            <li key={w.id} className="rounded-xl border border-line/15 p-2.5" data-testid="active-wish">
              <div className="font-bold">{r.purpose.split(' — ')[0]}{p ? ` — ${p.name}` : ''}</div>
              <div className="text-[12px]">العمل: <b>{work?.title ?? '—'}</b></div>
              {t ? <div className="text-[12px]">{t.label} <b dir="ltr">{fmtT(t.start, place.tz)}</b> {dayLabel(t.start, place.tz, tick)} · {t.start > tick ? 'بعد' : 'ينتهي بعد'} <b className="font-display text-gold" dir="ltr" data-testid="active-wish-left">{fmtLeft(Math.max(0, Math.round(((t.start > tick ? t.start : t.end) - tick) / 1000)))}</b></div>
                : <div className="text-[12px] text-muted">التوقيت: عند الأمر نفسه</div>}
              <div className="mt-1.5 flex gap-1.5">
                <button className="btn-gold min-h-[44px] px-3 text-xs" onClick={() => open(w.id)} data-testid="active-wish-open">عرض طريقة العمل</button>
                <button className="btn-ghost min-h-[44px] px-3 text-xs" onClick={() => void toggle(w.id, w.alert)} data-testid="active-wish-alert">{w.alert ? <><Bell className="ml-1 inline h-4 w-4 text-gold" />التنبيه مفعّل</> : <><BellOff className="ml-1 inline h-4 w-4" />فعّل التنبيه</>}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
