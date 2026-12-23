// مكتبة «أذكاري» بأبوابها الاثني عشر: عدّاد يُحفظ في data.adhkar، والمفضلة، وتكبير الخط، والفصل بين المأثور والمصاغ والتراثي.
import { useState } from 'react';
import { Check, Minus, Plus, RotateCcw, Star } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Card, Tabs, Toggle } from './ui';
import { requestNotificationPermission } from '../lib/notifications';
import { ALL_ENTRIES, KIND_LABEL, LIB_CATS, LIB_NOTES, LIBRARY, type EntryKind, type LibCat, type LibEntry } from '../lib/adhkarLibrary';

const KIND_CLS: Record<EntryKind, string> = { mathur: 'border-emerald-500/50 text-emerald-500', composed: 'border-amber-400/60 text-amber-400', heritage: 'border-gold/60 text-gold' };
const SIZES = ['text-base', 'text-lg', 'text-xl', 'text-2xl'];

export default function AdhkarLibrary() {
  const { data, today, update, setSettings } = useStore();
  const [cat, setCat] = useState<LibCat | 'fav'>('fajr');
  const fav = data.settings.adhkarFav ?? [];
  const font = Math.min(4, Math.max(1, data.settings.adhkarFont ?? 2));
  const counts = data.adhkar.find((d) => d.date === today)?.counts ?? {};
  const write = (id: string, v: number) => update('adhkar', (list) => {
    const cur = list.find((d) => d.date === today)?.counts ?? {};
    return [...list.filter((d) => d.date !== today), { date: today, counts: { ...cur, [id]: Math.max(0, v) } }].sort((a, b) => a.date.localeCompare(b.date)).slice(-400);
  });
  const toggleFav = (id: string) => setSettings({ adhkarFav: fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id] });
  const list: LibEntry[] = cat === 'fav' ? ALL_ENTRIES().filter((e) => fav.includes(e.id)) : LIBRARY[cat];
  const done = list.filter((e) => (counts[e.id] ?? 0) >= e.target).length;

  return (
    <Card title="مكتبة الأذكار والأدعية" action={
      <div className="flex items-center gap-1">
        <button className="icon-btn" aria-label="تصغير الخط" onClick={() => setSettings({ adhkarFont: font - 1 })} data-testid="lib-font-down"><Minus className="h-4 w-4" /></button>
        <span className="text-xs text-muted" data-testid="lib-font">الخط {font}</span>
        <button className="icon-btn" aria-label="تكبير الخط" onClick={() => setSettings({ adhkarFont: font + 1 })} data-testid="lib-font-up"><Plus className="h-4 w-4" /></button>
      </div>}>
      <div data-testid="adhkar-library">
        <Tabs value={cat} onChange={setCat} tabs={[...LIB_CATS.map((c) => ({ id: c.id as LibCat | 'fav', label: c.title })), { id: 'fav', label: `المفضلة (${fav.length})` }]} />
        <div className="mb-2 flex flex-wrap gap-2 text-[11px]">
          {(Object.keys(KIND_LABEL) as EntryKind[]).map((k) => <span key={k} className={`rounded-full border px-2 ${KIND_CLS[k]}`}>{KIND_LABEL[k]}</span>)}
          {(['adhkarMorning', 'adhkarEvening'] as const).map((k) => (
            <label key={k} className="flex items-center gap-1" data-testid={`lib-alert-${k}`}>
              <Toggle checked={!!data.settings.myTimes.notify[k]} label={k === 'adhkarMorning' ? 'تنبيه أذكار الصباح' : 'تنبيه أذكار المساء'}
                onChange={(v) => { if (v) void requestNotificationPermission().catch(() => 'unsupported'); setSettings({ myTimes: { ...data.settings.myTimes, notify: { ...data.settings.myTimes.notify, [k]: v } } }); }} />
              <span>{k === 'adhkarMorning' ? 'نبّهني عند الفجر' : 'نبّهني عند العصر'}</span>
            </label>
          ))}
          <span className="text-muted" data-testid="lib-progress">المكتمل في هذا الباب اليوم: {done} من {list.length}</span>
        </div>
        {cat !== 'fav' && LIB_NOTES[cat] && <p className="mb-2 text-[12px] text-muted" data-testid="lib-note">{LIB_NOTES[cat]}</p>}
        {!list.length && <p className="text-sm text-muted">لا مداخل في المفضلة بعد؛ اضغط النجمة بجانب أي ذكر.</p>}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {list.map((e) => {
            const c = counts[e.id] ?? 0; const ok = c >= e.target; const isFav = fav.includes(e.id);
            return (
              <div key={e.id} className={`rounded-2xl border p-3 ${ok ? 'border-emerald-500/40' : 'border-line/30'}`} data-testid="lib-entry">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={`rounded-full border px-2 text-[11px] ${KIND_CLS[e.kind]}`} data-testid="lib-kind">{KIND_LABEL[e.kind]}{e.grade && e.kind === 'mathur' ? ` · ${e.grade}` : ''}</span>
                  <button className="icon-btn" aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'} aria-pressed={isFav} onClick={() => toggleFav(e.id)} data-testid="lib-fav"><Star className={`h-4 w-4 ${isFav ? 'fill-gold text-gold' : ''}`} /></button>
                </div>
                <p className={`font-display leading-loose ${SIZES[font - 1]}`}>{e.text}</p>
                <div className="mt-1 text-[12px] text-gold">{e.source}</div>
                {e.note && <div className="text-[12px] text-muted">{e.note}</div>}
                <div className="mt-2 flex items-center gap-2">
                  <button className={`flex-1 rounded-2xl border px-4 py-3 font-bold ${ok ? 'border-emerald-500/50 text-emerald-500' : 'border-gold/40 bg-gold/10 text-gold'}`} onClick={() => write(e.id, Math.min(e.target, c + 1))} aria-label={`عدّ: ${e.text.slice(0, 30)}`} data-testid="lib-tap">
                    {ok && <Check className="ml-1 inline h-5 w-5" />}<span dir="ltr">{c} / {e.target}</span>
                  </button>
                  {c > 0 && <button className="icon-btn" aria-label="تصفير" onClick={() => write(e.id, 0)}><RotateCcw className="h-4 w-4" /></button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
