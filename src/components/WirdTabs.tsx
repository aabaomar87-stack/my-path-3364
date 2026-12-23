// تبويبات «وردي»: ورد الحاجة (الأسماء بالمعنى، الموافقة العددية، المأثور، المصاغ) وأدعية المناسبات والأهداف.
import { useMemo, useState } from 'react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { Badge, useGoalCats } from './HourWird';
import { abjadValue, DEFAULT_ABJAD } from '../lib/abjad';
import { CATEGORIES, CATEGORY, type CategoryId } from '../lib/requests';
import { callForm, combosForPurposes, nameMatches } from '../lib/nameMatch';
import { NAME_PURPOSE } from '../lib/hourKB';
import { CAT_PETITION, COMPOSED_NOTE, goalsDua, OCCASIONS, type Occasion } from '../lib/duaEngine';
import { LIBRARY, type LibCat } from '../lib/adhkarLibrary';

const CAT_LIB: Partial<Record<CategoryId, LibCat>> = { wealth: 'rizq', love: 'love', intimacy: 'love', status: 'status', presence: 'status', mind: 'knowledge', poetry: 'eloquence', protection: 'protect', eye: 'protect', career: 'travel', travel: 'travel', negotiate: 'ease', reconcile: 'love', rights: 'ease', wellbeing: 'ease' };

export function NeedWird() {
  const { data } = useStore();
  const mt = data.settings.myTimes;
  const opts = { ...DEFAULT_ABJAD, school: mt.abjad };
  const [cat, setCat] = useState<CategoryId>('wealth');
  const c = CATEGORY[cat];
  const value = mt.profileName.trim() ? abjadValue(mt.profileName, opts) : 0;
  const combos = useMemo(() => (value ? combosForPurposes(nameMatches(value, opts), [cat], 4) : []), [value, cat, mt.abjad]); // eslint-disable-line react-hooks/exhaustive-deps
  const lib = CAT_LIB[cat] ? LIBRARY[CAT_LIB[cat]!].filter((e) => e.kind === 'mathur') : [];
  return (
    <Card title="ورد الحاجة">
      <div className="space-y-3 text-[13px]" data-testid="need-wird">
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value as CategoryId)} aria-label="الحاجة" data-testid="need-select">
          {CATEGORIES.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </select>
        <div><Badge e="symbolic" /> الأسماء بالمعنى: {c.names.map((n) => <span key={n} className="ml-2"><b className="text-gold">يا {n}</b> <span className="text-[11px] text-muted">({NAME_PURPOSE[n] ?? ''} {abjadValue(n, opts)})</span></span>)}</div>
        <div data-testid="need-combos"><Badge e="calc" /> تراكيب توافق عدد اسمك وفيها اسم من أسماء الحاجة: {!value ? 'أدخل اسمك في الملف الشخصي.' : combos.length ? combos.map((x, i) => <span key={i} className="ml-2"><b>{x.names.map(callForm).join(' ')}</b> <span className="tabular-nums text-muted" dir="ltr">{x.values.join('+')}={x.total}</span></span>) : 'لا يوجد.'}</div>
        <div><Badge e="mathur" /> المأثور:
          <ul className="mr-4 mt-1 list-disc">{[...c.duas, ...lib.map((e) => ({ text: e.text, source: e.source }))].slice(0, 6).map((d, i) => <li key={i}>{d.text} <span className="text-[11px] text-gold">({d.source})</span></li>)}</ul>
        </div>
        <div className="rounded-xl border border-amber-400/30 p-2" data-testid="need-dua"><Badge e="composed" /> اللهم {c.names.slice(0, 2).map((n) => `يا ${n}`).join(' ')}، {CAT_PETITION[cat]}</div>
        <p className="text-[11px] text-muted">العدد: لا عدد تكرار إلا الوارد في نص المأثور؛ قيمة الاسم ليست عدد تلاوته.</p>
      </div>
    </Card>
  );
}

export function OccasionDuas() {
  const goals = useGoalCats();
  const [o, setO] = useState<Occasion | 'goals'>('morning');
  const text = o === 'goals' ? goalsDua(goals) : OCCASIONS[o].text;
  return (
    <Card title="أدعية المناسبات">
      <div className="space-y-2 text-[14px]" data-testid="occasion-duas">
        <div className="flex flex-wrap gap-1">
          {(Object.keys(OCCASIONS) as Occasion[]).map((k) => <button key={k} className={`rounded-full border px-2 py-1 text-[12px] ${o === k ? 'border-gold text-gold' : 'border-line/40'}`} onClick={() => setO(k)}>{OCCASIONS[k].title}</button>)}
          <button className={`rounded-full border px-2 py-1 text-[12px] ${o === 'goals' ? 'border-gold text-gold' : 'border-line/40'}`} onClick={() => setO('goals')} data-testid="occasion-goals">دعاء الأهداف النشطة</button>
        </div>
        <div><Badge e="composed" /></div>
        {text.length ? text.map((p, i) => <p key={i} className="leading-8" data-testid="occasion-line">{p}</p>) : <p className="text-muted">لا أهداف ولا طلبات نشطة.</p>}
        <p className="text-[11px] text-muted">دعاء الفجر الشامل في تبويب «ورد الفجر». {COMPOSED_NOTE}</p>
      </div>
    </Card>
  );
}
