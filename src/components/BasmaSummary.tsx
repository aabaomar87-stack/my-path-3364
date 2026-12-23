// «ملخصي العددي وأورادي» في «بصمتي»: من الملف الشخصي فقط، بلا استنتاج صفات أو قدرات من الأرقام.
import { wafqMurabba, wafqMuthallath } from '../lib/wafq';
import { useMemo } from 'react';
import { useStore } from '../store/AppStore';
import { DEFAULT_ABJAD } from '../lib/abjad';
import { analyzeName, taksir } from '../lib/personalWird';
import { fajrPairs } from '../lib/fajrWird';
import { ALL_ENTRIES } from '../lib/adhkarLibrary';
import { addDays } from '../lib/dates';
import type { RouteId } from './Layout';

export default function BasmaSummary({ go }: { go: (r: RouteId) => void }) {
  const { data, today } = useStore();
  const mt = data.settings.myTimes;
  const opts = { ...DEFAULT_ABJAD, school: mt.abjad };
  const name = mt.profileName.trim();
  const v = useMemo(() => {
    if (!name) return null;
    const a = analyzeName(name, opts);
    return { a, tk: taksir(name, opts), pairs: fajrPairs(name, opts).pairs };
  }, [name, mt.abjad]); // eslint-disable-line react-hooks/exhaustive-deps
  const fav = ALL_ENTRIES().filter((e) => (data.settings.adhkarFav ?? []).includes(e.id));
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -i));
  const log = days.map((d) => { const c = data.adhkar.find((x) => x.date === d)?.counts ?? {}; return { d, n: Object.values(c).reduce((a, b) => a + b, 0) }; });
  const goals = data.activeGoals.filter((g) => !g.done);
  const wishes = data.wishes.filter((w) => w.status === 'active');
  return (
    <div className="space-y-2 text-[13px]" data-testid="basma-summary">
      <div className="grid gap-1 sm:grid-cols-2">
        <div>الاسم: <b>{name || '—'}</b> · الميلاد: {data.settings.birthDate || '—'} {mt.birthTime || ''}</div>
        {v ? <>
          <div>القيمة الأبجدية: <b className="tabular-nums text-gold">{v.a.mashriqi}</b> (مغربي {v.a.maghribi}) · عدد الحروف {v.a.written} (ملفوظة {v.a.spoken})</div>
          <div>البسط بهجاء ص547: {v.a.bast547.letters} حرفاً، عدده {v.a.bast547.total}</div>
          <div>التكسير: مربع {v.tk.rows.length}×{v.tk.rows.length}، كل صف وعمود {v.tk.total} (لازم للطريقة)</div>
          <div>التركيبات الموافقة (اسمان): {v.pairs.length ? v.pairs.slice(0, 4).map((p) => p.names.join(' + ')).join('، ') : 'لا يوجد'}</div>
          <div data-testid="basma-wafq">الأوفاق (منبع أصول الحكمة): {(() => { const w = wafqMuthallath(v.a.mashriqi); const m = wafqMurabba(v.a.mashriqi); return `المثلث ${w.ok ? `مفتاحه ${w.key}` : 'لا يُنشأ (ليس لعددك ثلث صحيح، والمجبور مخروم الجهة)'}؛ المربع ${m.ok ? `مفتاحه ${m.key}${m.jabr ? ` مجبور بـ${m.jabr}` : ''}` : 'لا يُنشأ'} — في «وردي» ← الأوفاق`; })()}</div>
        </> : <div className="text-muted">أدخل اسمك في الملف الشخصي ليُحسب.</div>}
      </div>
      <div>الأوراد المحفوظة (المفضلة في «أذكاري»): {fav.length ? fav.map((e) => e.text.slice(0, 30)).join('، ') : 'لا شيء بعد'}</div>
      <div>الأهداف والطلبات النشطة: {goals.length + wishes.length ? [...wishes.map((w) => w.text), ...goals.map((g) => g.title)].join('، ') : 'لا شيء'}</div>
      <div data-testid="basma-adhkar-log">سجل الأذكار (7 أيام): {log.map((x) => <span key={x.d} className="ml-2 tabular-nums">{x.d.slice(5)}: {x.n}</span>)}</div>
      <p className="text-[11px] text-muted">لا تُستنتج من هذه الأرقام صفات شخصية ولا قدرات؛ هي حسابات على الاسم. والتصنيفات الفلكية التراثية في بطاقات «الكواكب المتكررة» أدناه.</p>
      <button className="btn-ghost min-h-[44px] px-4 text-xs" onClick={() => go('myname')}>التحليل الكامل في «وردي»</button>
    </div>
  );
}
