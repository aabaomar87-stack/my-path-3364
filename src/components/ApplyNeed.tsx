// تبويب «التطبيق على حاجتي» في «وردي»: اختر حاجة ← أسماؤها ← لكل اسم عدده وكسره ووفقه (طريقة الكتاب) ← كيف تستفيد.
import { useState } from 'react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import { Badge } from './HourWird';
import { DEFAULT_ABJAD, abjadValue } from '../lib/abjad';
import { CATEGORIES, CATEGORY, type CategoryId } from '../lib/requests';
import { NAME_PURPOSE } from '../lib/hourKB';
import { combosForPurposes, nameMatches, callForm } from '../lib/nameMatch';
import { APPLY_NOTE, APPLY_USE, applyName } from '../lib/applyNeed';
import { WAFQ_NOTE } from '../lib/wafq';

const Grid = ({ g, cls = '' }: { g: (string | number)[][]; cls?: string }) => (
  <table className={`border-collapse text-center tabular-nums ${cls}`}><tbody>{g.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="h-8 min-w-[2.2rem] border border-gold/40 px-1 text-[12px]">{v}</td>)}</tr>)}</tbody></table>
);

export default function ApplyNeed({ fixed }: { fixed?: CategoryId } = {}) {
  const { data } = useStore();
  const mt = data.settings.myTimes;
  const opts = { ...DEFAULT_ABJAD, school: mt.abjad };
  const [own, setCat] = useState<CategoryId>('wealth');
  const cat = fixed ?? own;
  const c = CATEGORY[cat];
  const [pick, setPick] = useState(0);
  const name = c.names[Math.min(pick, c.names.length - 1)];
  const a = applyName(name, opts);
  const mine = mt.profileName.trim() ? abjadValue(mt.profileName, opts) : 0;
  const combos = mine ? combosForPurposes(nameMatches(mine, opts), [cat], 3) : [];
  return (
    <Card title="التطبيق على حاجتي">
      <div className="space-y-3 text-[13px]" data-testid="apply-need">
        <p className="text-[12px] text-muted">الطريقة كما في شمس المعارف ص189 مع «الحفيظ»: «وجعل عدده وفقاً وكسره حروفاً… وهذه صورته حرفياً وعددياً»؛ وبناء الوفق من «منبع أصول الحكمة».</p>
        {!fixed && <label className="block"><b>١. حاجتك:</b>{' '}
          <select className="input mt-1" value={cat} onChange={(e) => { setCat(e.target.value as CategoryId); setPick(0); }} aria-label="الحاجة" data-testid="apply-select">
            {CATEGORIES.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select>
        </label>}
        <div><b>٢. الاسم المناسب لها بالمعنى</b> <Badge e="symbolic" />
          <div className="mt-1 flex flex-wrap gap-1">{c.names.map((n, i) => <button key={n} className={`rounded-full border px-2 py-1 text-[12px] ${n === name ? 'border-gold text-gold' : 'border-line/40'}`} onClick={() => setPick(i)} data-testid="apply-name">يا {n} <span className="text-[10px] text-muted">{NAME_PURPOSE[n] ?? ''}</span></button>)}</div>
        </div>
        <div data-testid="apply-calc"><b>٣. عدده</b> <Badge e="calc" />: {a.letters.map((l) => l).join(' + ')} = <b className="tabular-nums text-gold" data-testid="apply-value">{a.value}</b> ({a.letters.length} أحرف)</div>
        <div className="flex flex-wrap gap-4">
          <div><b>٤. كسره (صورته الحرفية)</b>
            {a.kasr ? <><div className="text-[11px] text-muted">على نمط مربع ص189: كل حرف مرة في كل صف وعمود وقطر</div><Grid g={a.kasr} cls="mt-1" /></> : null}
            <div className="mt-1 text-[11px] text-muted">التكسير بالدوران (ص547):</div><Grid g={a.taksir.rows} cls="mt-1 font-bold" />
          </div>
          <div data-testid="apply-wafq"><b>٥. وفقه (صورته العددية)</b>
            {a.w3.ok ? <><div className="text-[11px] text-muted">المثلث: مفتاحه {a.w3.key}</div><Grid g={a.w3.grid} cls="mt-1" /></> : <div className="text-[11px] text-muted">المثلث: لا يُنشأ (ليس له ثلث صحيح)</div>}
            {a.w4.ok && <><div className="mt-1 text-[11px] text-muted">المربع: مفتاحه {a.w4.key}{a.w4.jabr ? `، مجبور بـ${a.w4.jabr}` : ''}؛ المجاميع كلها {a.value}</div><Grid g={a.w4.grid} cls="mt-1" /></>}
          </div>
        </div>
        <div data-testid="apply-mine"><b>٦. صلته باسمك</b> <Badge e="calc" />: {!mine ? 'أدخل اسمك في الملف.' : combos.length ? <>تراكيب توافق عدد اسمك ({mine}) وفيها اسم من أسماء هذه الحاجة: {combos.map((x, i) => <span key={i} className="ml-2"><b>{x.names.map(callForm).join(' ')}</b></span>)}</> : `لا تركيب يوافق عدد اسمك (${mine}) فيه اسم من أسماء هذه الحاجة؛ فادعُ بالاسم بمعناه.`}</div>
        <div className="rounded-xl border border-emerald-500/30 p-2" data-testid="apply-use"><b>٧. كيف تستفيد</b>
          <ol className="mr-5 mt-1 list-decimal">{APPLY_USE.map((x, i) => <li key={i}>{x}</li>)}</ol>
          <p className="mt-1"><Badge e="composed" /> اللهم يا {name}، أسألك بهذا الاسم أن تقضي حاجتي في {c.title}، وأن تيسّر لي أسبابها، وترضيني بما قسمت.</p>
          {c.duas[0] && <p className="mt-1"><Badge e="mathur" /> {c.duas[0].text} <span className="text-[11px] text-gold">({c.duas[0].source})</span></p>}
        </div>
        <p className="text-[11px] text-muted">{APPLY_NOTE} {WAFQ_NOTE}</p>
      </div>
    </Card>
  );
}
