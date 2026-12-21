// تبويب «الزايرجة»: عرض تاريخي لما نقله ابن خلدون — الوصف، المثال المحلول كما ورد، طريقة القطب محسوبة خطوة خطوة حتى يتوقف النص، والنقد.
// السؤال لا يُحفظ ولا يُرسل.
import { useMemo, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card } from './ui';
import {
  distinct, LIST_LETTERS, PANGRAM_NOTE, QUTB_LIST_TEXT, QUTB_STOP, QUTB_VERSE, qutbMethod, RIDDLE, sameMultiset,
  VERSE_LETTERS, WATAR_VARIANT, WORKED_EXAMPLE as W, ZAIRJA_LABEL, ZAIRJA_QUOTES, ZAIRJA_SOURCE, zLetters
} from '../lib/zairja';

const Letters = ({ list, testid }: { list: string[]; testid?: string }) => (
  <div className="flex flex-wrap gap-1 font-display text-base" data-testid={testid}>{list.map((l, i) => <span key={i} className="rounded border border-line/60 px-1.5">{l}</span>)}</div>
);

export default function ZairjaDemo() {
  const { data } = useStore();
  const school = data.settings.myTimes?.abjad ?? 'mashriqi';
  const [q, setQ] = useState(W.question);
  const r = useMemo(() => qutbMethod(q, school), [q, school]);
  const chordN = zLetters(W.chord).length, qN = zLetters(W.questionLetters).length;
  return (
    <div className="space-y-4" data-testid="zairja">
      <p className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm font-bold" data-testid="zairja-label">{ZAIRJA_LABEL}</p>

      <Card title="ما الزايرجة؟ (الوصف كما نقله)" icon={<ScrollText className="h-5 w-5" />}>
        <div className="space-y-2 text-[13px]">
          {ZAIRJA_QUOTES.filter((x) => x.kind === 'وصف').map((x) => (
            <blockquote key={x.text} className="border-r-2 border-gold/50 pr-2 font-display leading-relaxed">«{x.text}» <span className="text-[11px] text-muted">({x.page})</span></blockquote>
          ))}
          <div className="rounded-xl bg-gold/5 p-2 text-center font-display text-lg" data-testid="zairja-verse">{QUTB_VERSE}</div>
          <p className="text-[11px] text-muted">بيت مالك بن وهيب «قانون العمل» (ص146). {ZAIRJA_SOURCE}.</p>
        </div>
      </Card>

      <Card title="المثال المحلول كما ورد في المقدمة">
        <div className="space-y-2 text-[13px]" data-testid="zairja-example">
          <div>السؤال: <b>«{W.question}»</b> بطالع {W.ascendant} ({W.pageIntro}).</div>
          <table className="w-full text-[12px]"><tbody>
            {W.principles.map(([k, v]) => <tr key={k} className="border-b border-line/40"><td className="py-1">{k}</td><td className="font-display text-gold">{v}</td></tr>)}
          </tbody></table>
          <p className="text-[11px] text-muted">الأصول ({W.pagePrinciples}).</p>
          <div><div className="text-[11px] text-muted">حروف الأوتار ({W.pagePrinciples}):</div><div className="font-display leading-loose" data-testid="zairja-chord">{W.chord}</div></div>
          <div><div className="text-[11px] text-muted">حروف السؤال:</div><div className="font-display">{W.questionLetters}</div></div>
          <p className="text-[11px]" data-testid="zairja-count">العدّ في النسخة الرقمية: حروف الأوتار {chordN} + حروف السؤال {qN} = {chordN + qN}، والنص يقول 93؛ الفرق غالباً خطأ في نسخ الحروف في النسخة الرقمية (لم تُطابَق بصورة الطبعة).</p>
          <div className="flex flex-wrap gap-1 text-[11px]">{W.cycles.map(([n, d, b]) => <span key={n} className="chip">الدور {n}: {d}{b && ` (الباقي ${b})`}</span>)}</div>
          <div className="flex flex-wrap gap-1 text-[11px]">{W.results.map(([n, d, b]) => <span key={n} className="chip border-gold/40">النتيجة {n}: {d}{b && ` (الباقي ${b})`}</span>)}</div>
          <div><div className="text-[11px] text-muted">الحروف الخارجة ({W.pageOutput}):</div><div className="font-display leading-loose">{W.output1}</div></div>
          <div><div className="text-[11px] text-muted">«{W.output2Rule}»:</div><div className="font-display leading-loose">{W.output2}</div></div>
          <p className="rounded-xl border border-line/60 p-2 text-[12px]">لا يعيد التطبيق حساب هذا المثال: العمل يدخل «في بيوت الجدول على قوانين معروفة» وجدول الزايرجة (55 × 131 بيتاً) غير منقول في النص. ولا يُذكر هنا بيت جواب لأنه غير موجود في هذه الطبعة.</p>
        </div>
      </Card>

      <Card title="جرّب «طريقة القطب» على سؤالك (حساب حرفي فقط)">
        <div className="space-y-3 text-[13px]" data-testid="qutb">
          <p className="text-[12px]">نقلها ابن خلدون عن «بعض المحققين منهم» ({QUTB_STOP.page.replace('–688', '')}). الحروف الثلاثة والأربعون كما في النص: <span className="font-display">{QUTB_LIST_TEXT}</span> — تحقق التطبيق: {sameMultiset(VERSE_LETTERS, LIST_LETTERS) ? 'هي حروف البيت نفسها بترتيب آخر' : 'لا تطابق حروف البيت'} ({VERSE_LETTERS.length} حرفاً، المشدد حرفان).</p>
          <label className="block text-[12px]">السؤال (لا يُحفظ)
            <input className="input mt-1 w-full" value={q} onChange={(e) => setQ(e.target.value)} data-testid="qutb-q" />
          </label>
          <ol className="list-decimal space-y-2 pr-5">
            <li>«احذف ما تكرر من حروفها»: حروف السؤال {r.question.length}، الباقي <b data-testid="qutb-qrest-n">{r.questionRest.length}</b><Letters list={r.questionRest} /></li>
            <li>«احذف من الأصل وهو القطب لكل حرف فضل من المسألة حرفا يماثله»: الباقي من البيت <b>{r.qutbRest.length}</b><Letters list={r.qutbRest} /></li>
            <li>«امزج الفضلين … تبدأ بالأول من فضله، والثاني من فضل المسألة»<Letters list={r.mixed} testid="qutb-mixed" /></li>
            <li>عدد الحروف بعد المزج <b data-testid="qutb-mixed-n">{r.mixed.length}</b> وعدد حروف الأصل {VERSE_LETTERS.length}: <b data-testid="qutb-valid">{r.valid ? '«فالعمل صحيح»' : 'غير موافق'}</b></li>
            <li>«تضيف إليها خمس نونات … وتكمل الحروف ثمانية وأربعين حرفا»: <b data-testid="qutb-48">{r.with48.length}</b></li>
            <li>الجدول المربع: «آخر ما في السطر الأول أول ما في السطر الثاني» — أول ثلاثة أسطر من {r.rows.length}، ويعود السطر الأول بعد آخرها:
              <div className="mt-1 space-y-1 overflow-x-auto" data-testid="qutb-rows">{r.rows.slice(0, 3).map((row, i) => <div key={i} className="whitespace-nowrap font-display text-sm">{row.join(' ')}</div>)}</div></li>
            <li>الوتر: «بقسمة مربعه على أعظم جزء يوجد له» (مثاله: الدال 4، مربعها 16 ÷ 2 = 8، ص692) — بالجمل {school === 'maghribi' ? 'المغربي' : 'المشرقي'} من إعداداتك:
              <div className="mt-1 flex flex-wrap gap-1 text-[12px]" data-testid="qutb-watar">{r.watar.map((w) => <span key={w.letter} className="chip">{w.letter}: {w.value}² = {w.square} ÷ {w.part ?? '—'} = <b>{w.watar ?? 'لا جزء للواحد في النص'}</b></span>)}</div>
              <p className="mt-1 text-[11px] text-muted">{WATAR_VARIANT}</p></li>
          </ol>
          <div className="rounded-xl border border-gold/40 p-2 text-[12px]" data-testid="qutb-stop"><b>هنا يتوقف الحساب.</b> بقية النص ({QUTB_STOP.page}): «{QUTB_STOP.text}». {QUTB_STOP.why}</div>
          <p className="rounded-xl bg-gold/5 p-2 text-[12px]" data-testid="qutb-pangram">البيت فيه {distinct(VERSE_LETTERS)} حرفاً مختلفاً. {PANGRAM_NOTE}</p>
        </div>
      </Card>

      <Card title="حكم ابن خلدون">
        <div className="space-y-2 text-[13px]" data-testid="zairja-critique">
          {ZAIRJA_QUOTES.filter((x) => x.kind === 'نقد').map((x) => (
            <blockquote key={x.text} className="border-r-2 border-gold/50 pr-2 font-display leading-relaxed">«{x.text}» <span className="text-[11px] text-muted">({x.page})</span></blockquote>
          ))}
          <div className="rounded-xl border border-line/60 p-2" data-testid="zairja-riddle">
            <div className="text-[11px] text-muted">المثال الذي ضربه ({RIDDLE.page}):</div>
            <div className="font-display">«{RIDDLE.question}» — الجواب: <b>{RIDDLE.answer}</b>، «{RIDDLE.why}».</div>
            <p className="mt-1 text-[12px]">{RIDDLE.lesson}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
