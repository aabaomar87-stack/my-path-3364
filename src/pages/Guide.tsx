// «افهم تطبيقك»: شرح كل طريقة في التطبيق خطوة بخطوة، بمصدرها وصفحتها، ومثال محسوب من بياناتك، وحدودها.
// لا يُكتب هنا اسم ولا عدد شخصي: الأمثلة تُحسب وقت العرض من الملف المحفوظ على الجهاز.
import { useMemo, type ReactNode } from 'react';
import { useStore } from '../store/AppStore';
import { calcOpts, placeOf } from '../lib/mytimes';
import { placeNow } from '../lib/solar';
import { currentHour, PLANETS } from '../lib/jafr';
import { analyzeName, taksir } from '../lib/personalWird';
import { nameMatches } from '../lib/nameMatch';
import { tarhOf, wafqFard, wafqMurabba, wafqMuthallath } from '../lib/wafq';
import type { RouteId } from '../components/Layout';

type Kind = 'calc' | 'text' | 'symbolic' | 'hadith';
const KIND: Record<Kind, { label: string; cls: string }> = {
  calc: { label: 'حساب رياضي أو فلكي قابل للتحقق', cls: 'bg-sky-500/15 text-sky-400' },
  text: { label: 'نص تراثي منقول بصفحته', cls: 'bg-gold/15 text-gold' },
  symbolic: { label: 'اجتهاد رمزي من التطبيق', cls: 'bg-violet-500/15 text-violet-400' },
  hadith: { label: 'ذكر مأثور بمخرّجه', cls: 'bg-emerald-500/15 text-emerald-500' }
};

const hm = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

function Section({ id, title, kinds, what, steps, source, example, limits, go, route }: {
  id: string; title: string; kinds: Kind[]; what: string; steps: string[]; source: string; example: ReactNode; limits: string; go: (r: RouteId) => void; route?: [RouteId, string]
}) {
  return (
    <details className="card" data-testid={`guide-${id}`}>
      <summary className="cursor-pointer text-[15px] font-bold">{title}</summary>
      <div className="mt-2 space-y-2 text-[13px] leading-relaxed">
        <div className="flex flex-wrap gap-1">{kinds.map((k) => <span key={k} className={`rounded-full px-2 py-0.5 text-[11px] ${KIND[k].cls}`}>{KIND[k].label}</span>)}</div>
        <p><b>ما هو:</b> {what}</p>
        <div><b>الخطوات:</b><ol className="mr-5 list-decimal">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
        <p><b>المصدر:</b> {source}</p>
        <div className="rounded-xl border border-line/30 p-2" data-testid={`guide-${id}-example`}><b>مثالك:</b> {example}</div>
        <p className="text-[12px] text-muted"><b>ما لا يثبته:</b> {limits}</p>
        {route && <button className="btn-ghost text-[12px]" onClick={() => go(route[0])}>افتح {route[1]} ←</button>}
      </div>
    </details>
  );
}

export default function Guide({ go }: { go: (r: RouteId) => void }) {
  const { data } = useStore();
  const s = data.settings;
  const name = s.myTimes.profileName.trim();
  const place = placeOf(s);
  const v = useMemo(() => {
    const pn = placeNow(place, new Date());
    const ch = currentHour(pn.iso, pn.minutes, place, calcOpts(s));
    const an = name ? analyzeName(name) : null;
    const tk = name ? taksir(name) : null;
    const nm = an ? nameMatches(an.mashriqi) : null;
    return { ch, an, tk, nm };
  }, [name, place.lat, place.lon, place.tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const { ch, an, tk, nm } = v;
  const n = an?.mashriqi ?? 0;
  const noName = <span className="text-muted">أدخل اسمك في «بصمتي» أو «أوقاتي» ليُحسب المثال من بياناتك (يبقى على جهازك فقط).</span>;
  const w3 = n ? wafqMuthallath(n) : null; const w4 = n ? wafqMurabba(n) : null;
  const wf = n ? ([5, 7, 9] as const).map((k) => wafqFard(n, k)) : [];

  return (
    <div className="space-y-3" data-testid="guide">
      <section className="card space-y-2 text-[13px]">
        <h1 className="text-lg font-bold">افهم تطبيقك</h1>
        <p>كل قسم أدناه يشرح طريقة واحدة: ما هي، وكيف تُحسب خطوة بخطوة، ومن أي كتاب وصفحة أُخذت، ومثال محسوب الآن من بياناتك، وما لا تثبته. والألوان تميّز نوع المعلومة:</p>
        <div className="flex flex-wrap gap-1">{(Object.keys(KIND) as Kind[]).map((k) => <span key={k} className={`rounded-full px-2 py-0.5 text-[11px] ${KIND[k].cls}`}>{KIND[k].label}</span>)}</div>
        <p className="text-[12px] text-muted">القاعدة العامة: ما لم يرد فيه نص يُقال «لم يرد»، ولا يُستكمل بالتخمين؛ والقيمة العددية للاسم ليست عدد تلاوة؛ ولا حساب يتحكم في إرادة أحد ولا يضمن نتيجة.</p>
      </section>

      <Section id="hours" go={go} route={['hours', 'الساعات']} title="١. الساعات الكوكبية" kinds={['calc', 'text']}
        what="يُقسم النهار (من الشروق إلى الغروب) اثنتي عشرة ساعة متساوية، والليل كذلك؛ فطول الساعة يتغير بالفصول. ولكل ساعة كوكب بالترتيب الكلداني."
        steps={['يُحسب الشروق والغروب لموقعك فلكياً.', 'طول ساعة النهار = (الغروب − الشروق) ÷ 12، وساعة الليل = (الشروق التالي − الغروب) ÷ 12.', 'الساعة الأولى من نهار كل يوم لكوكب اليوم (الأحد للشمس، الإثنين للقمر…).', 'ثم تتوالى الكواكب: زحل، المشتري، المريخ، الشمس، الزهرة، عطارد، القمر، وتعود.', 'ما قبل الشروق من ليل اليوم السابق.']}
        source="أبو معشر «المدخل الكبير» القول 6 الفصلان 32–33 (ص708–712، تحقيق ياماموتو وبرنيت)؛ والبيروني «التفهيم» الفقرات 390–393 مع نقده لتقسيم الليل. ومنافع الساعات من شمس المعارف ص20–22 و575–581."
        example={<span>الآن في موقعك: الساعة {ch.hour.index} من {ch.hour.isDay ? 'النهار' : 'الليل'}، كوكبها <b>{PLANETS[ch.hour.planet].name}</b>، من {hm(ch.hour.start)} إلى {hm(ch.hour.end)} (طولها {Math.round(ch.hour.end - ch.hour.start)} دقيقة)، وحاكم اليوم {PLANETS[ch.pd.ruler].name}.</span>}
        limits="الحساب فلكي دقيق؛ أما نسبة المنافع إلى الساعات فقول المصادر، ولا دليل على أن التوقيت يزيد إجابة الدعاء أو يؤثر في أحد. ولا يوصف يوم أو ساعة بأنه «سيئ»." />

      <Section id="abjad" go={go} route={['myname', 'وردي']} title="٢. حساب الجُمَّل (القيمة العددية للاسم)" kinds={['calc']}
        what="لكل حرف عربي قيمة بترتيب «أبجد هوز حطي كلمن سعفص قرشت ثخذ ضظغ»: الآحاد ثم العشرات ثم المئات ثم الألف. وفي المغربي ترتيب آخر لبعض الحروف."
        steps={['يُكتب الاسم كما يُكتب (المكتوب لا الملفوظ؛ المشدد حرف واحد).', 'تُجمع قيم حروفه.', 'الجمل الصغير: باقي القسمة على 12 و9 و7.']}
        source="اصطلاح حساب الجمل المشهور (المشرقي والمغربي)، وطبائع الحروف المغربية على توزيع ابن خلدون."
        example={an ? <span>{an.letters.map((l) => `${l.base}=${l.value}`).join(' + ')} = <b>{an.mashriqi}</b> (مشرقي)، {an.maghribi} (مغربي)؛ عدد الحروف {an.written}؛ الجمل الصغير ÷12 = {an.small.mod12}، ÷9 = {an.small.mod9}، ÷7 = {an.small.mod7}.</span> : noName}
        limits="القيمة العددية ليست عدد ذكر ولا تلاوة، ولا تدل على صفات شخصية." />

      <Section id="match" go={go} route={['myname', 'وردي']} title="٣. موافقة اسمك للأسماء الحسنى" kinds={['calc', 'text']}
        what="البحث عن اسم أو اثنين أو ثلاثة من الأسماء الحسنى مجموعها يساوي عدد اسمك."
        steps={['يُحسب عدد اسمك.', 'تُجرَّب كل تركيبة من التسعة والتسعين ولفظ الجلالة (مفرداً واثنين وثلاثة، بلا تكرار).', 'يُعرض ما ساوى العدد، ثم يُقارن عدد الحروف، ثم الحاجة.']}
        source="شمس المعارف ص165 و228: «ومهما وافق اسم من أسماء الله تعالى اسم ذات في العدد الحرفي والعددي وكسره واتفق وفقه…»، وص380 و439–440."
        example={nm ? <span>عددك {n}: {nm.singles.length} اسم مفرد، و{nm.pairs.length} زوجاً، و{nm.triplesTotal} ثلاثية تساويه.{nm.singles[0] ? ` مثال: ${nm.singles[0].names.join(' + ')}.` : nm.pairs[0] ? ` مثال: ${nm.pairs[0].names.join(' + ')} = ${nm.pairs[0].values.join(' + ')}.` : ''}</span> : noName}
        limits="لا تُسمّى النتيجة «اسمك الأعظم». التطابق العددي حتمي لكثرة التراكيب، وليس دليلاً على أثر." />

      <Section id="conditions" go={go} route={['myname', 'وردي']} title="٤. شروط الموافقة: العدد، الحروف، الكسر، الوفق، الصورة" kinds={['text', 'calc']}
        what="نص الكتاب يذكر خمسة أمور؛ وهذا ما يمكن حسابه منها."
        steps={['العددي: تساوي القيمة بالجُمَّل — يُحسب.', 'الحرفي: تساوي عدد الحروف — يُحسب.', '«كسره»: الكسر في اصطلاح الكتاب هو التكسير («وصفة الكسر والبسط» ص547)؛ ومربع التكسير ضلعه عدد الحروف وكل صف بعدد الاسم، فيتطابق تلقائياً إذا تساوى الشرطان الأولان.', '«وفقه»: تنزيل العدد في وفق («وجعل عدده وفقاً وكسره حروفاً» ص189)؛ والوفق يُبنى من العدد وحده، فتساوي العددين يطابق الوفقين.', '«وصوره» (ص228): بلا تعريف؛ مقابلته بقول ص189 «وهذه صورته حرفياً وعددياً» (مربع حروف بجانب مربع أعداد) ترجّح أنها صورة الوفق، لكنه ترجيح لا نص.']}
        source="شمس المعارف ص165، 189، 228، 547؛ ومنبع أصول الحكمة في بناء الوفق."
        example={an ? <span>اسمك: {an.mashriqi} عدداً و{an.written} حرفاً. أي تركيب يساوي الأمرين يتحقق فيه الكسر والوفق «تبعاً»، فلا يُعدّان دليلين زائدين.</span> : noName}
        limits="الكسر والوفق لا يضيفان دليلاً مستقلاً، والصورة غير معرَّفة؛ فلا يُحكم بـ«توافق شامل» لأي اسم." />

      <Section id="taksir" go={go} route={['myname', 'وردي']} title="٥. التكسير" kinds={['text', 'calc']}
        what="ترتيب حروف الاسم في مربع: يُكتب الاسم سطراً، ثم يُدار في كل سطر تالٍ بأخذ الحرف الأول ثم الأخير ثم الثاني ثم ما قبل الأخير…"
        steps={['السطر الأول حروف الاسم.', 'كل سطر جديد: أول ثم آخر ثم ثانٍ ثم ما قبل الآخر من السطر السابق.', 'حتى يعود السطر الأول أو يكتمل المربع.']}
        source="شمس المعارف ص547، ومثاله «حي قيوم»."
        example={tk ? <span className="font-mono">{tk.rows.slice(0, 4).map((r) => r.join(' ')).join(' / ')}{tk.rows.length > 4 ? ' / …' : ''}</span> : noName}
        limits="مجاميع المربع تتبع العدد وعدد الحروف؛ فلا تدل على شيء زائد." />

      <Section id="wafq" go={go} route={['myname', 'وردي ← الأوفاق']} title="٦. الأوفاق (المربعات السحرية)" kinds={['text', 'calc']}
        what="ترتيب أعداد في مربع تتساوى فيه مجاميع الصفوف والأعمدة والقطرين. وتنزيل عدد فيه: أن يصير ذلك العدد هو المجموع."
        steps={[
          'الطرح = (مساحة الوفق − 1) × نصف الضلع: المثلث 12، المربع 30، المخمس 60، المسبع 168، المتسع 360 (ص32، وجدول ص61).',
          'يُطرح من العدد، ويُقسم الباقي على الضلع؛ فالناتج الصحيح «المفتاح» يوضع في البيت الأول، ثم بزيادة واحد على ترتيب الوفق.',
          'إن بقي كسر: «الكسر ليس له مدخل» (ص32). والمثلث «لا ينزل فيه إلا ما له ثلث صحيح»، والمجبور مخروم الجهة فلا يُنشأ.',
          'المربع (مربع هرمس ص33): «يؤخذ الربع الصحيح ويُجبر ما بقي في أول الدور الرابع» (البيوت 13–16) فيكون وفقاً كاملاً لكل عدد من 34.',
          '«بقية المربعات» تُجبر إن «وُزّعت توزيعاً يقبل الجبر، فإن لم… فاعدل إلى غيره»؛ والمطوَّقات 5 و7 و9 (ص57–58) لا يقبل ترتيبها الجبر، فيُعدل إلى المربع.'
        ]}
        source="البوني «بغية المشتاق» (ص57–58، 61، 112) و«الأصول والضوابط المحكمة» (ص32–33)، ضمن «منبع أصول الحكمة». والأوفاق المطبوعة صُحّحت أخطاؤها المطبعية حيث تخالف نفسها، مع بيان كل تصحيح."
        example={n ? <span>عددك {n}: المثلث {w3?.ok ? `مفتاحه ${w3.key}` : 'لا يُنشأ'}؛ المربع {w4?.ok ? `مفتاحه ${w4.key}${w4.jabr ? ` ومجبور بـ${w4.jabr}` : ' بلا جبر'}` : 'لا يُنشأ'}؛ {wf.map((r) => `${r.size}×${r.size} ${r.ok ? `مفتاحه ${r.key}` : (n - tarhOf(r.size) >= r.size ? 'لا يُنشأ (كسر)' : 'العدد أصغر من أقله')}`).join('، ')}.</span> : noName}
        limits="الوفق حساب فقط: لا يُقترح حمله ولا كتابته ولا ربطه بخادم أو قسم، ولا يُدّعى له أثر؛ وتساوي المجاميع نتيجة حتمية للترتيب." />

      <Section id="raml" go={go} route={['requests', 'التحليل ← الرمل']} title="٧. علم الرمل" kinds={['calc', 'symbolic']}
        what="أربعة أشكال «أمهات» (كل شكل أربعة أسطر، فردي أو زوجي) يتولد منها بقية الأشكال الستة عشر بالجمع."
        steps={['الأمهات من ضربة (أو محاكاة حاسوبية معلنة).', 'البنات بالتحويل (أسطر الأمهات أعمدةً).', 'المتولدات بجمع كل شكلين: فرد + فرد = زوج، وفرد + زوج = فرد.', 'الشاهدان ثم الحاكم ثم الشكل السادس عشر؛ والحاكم زوجي دائماً (مختبر على 65536 تركيبة).']}
        source="الترتيب المشهور في كتب الرمل، كما هو منفّذ في التطبيق؛ وقراءة الأشكال للغرض اجتهاد رمزي موسوم."
        example={<span>افتح لوحة الرمل في «التحليل» لترى الاشتقاق خطوة بخطوة.</span>}
        limits="التوليد الرقمي «محاكاة حاسوبية»؛ ولا يُستدل به على رغبة شخص آخر. وفيه حديث مسلم «كان نبي من الأنبياء يخط» وكلام الفقهاء في حكمه." />

      <Section id="adhkar" go={go} route={['adhkar', 'أذكاري']} title="٨. الأذكار والأعداد" kinds={['hadith', 'symbolic']}
        what="الأذكار المأثورة بأعدادها الواردة في الحديث، وأدعية مصاغة يوسمها التطبيق «صياغة التطبيق»."
        steps={['المأثور: النص والمخرّج ورقم الحديث والعدد الوارد (مثل «سبحان الله وبحمده» 100، مسلم 2692).', 'المصاغ: دعاء بألفاظ عامة لا يحاكي الحديث، بلا عدد.', 'لا يُجعل عدد اسمك عدداً لذكر؛ العدد المنصوص في شمس المعارف لاسم واحد: «البر» 233 (ص51).']}
        source="الصحيحان والسنن بأرقامها؛ وشمس المعارف ص51 للعدد المنصوص الوحيد."
        example={<span>العدّاد في «أذكاري» يحفظ عدّك على جهازك؛ وتنبيها الصباح والمساء اختياريان.</span>}
        limits="لا عدد مستخرج بالجُمَّل هدفاً للذكر، ولا وعد بنتيجة." />

      <p className="text-center text-[11px] text-muted">ما لم يُراجَع من الكتب مذكور في «وردي» ← «ما لم يُدرس». وكل نص منقول من صورة صفحته.</p>
    </div>
  );
}
