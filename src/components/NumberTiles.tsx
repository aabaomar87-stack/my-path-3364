import { PERSONAL_NUMBERS } from '../lib/constants';

export function NumberTiles({ onSelect }: { onSelect?: (k: 'gift' | 'life' | 'luck') => void }) {
  const items = [
    { k: 'gift' as const, ...PERSONAL_NUMBERS.gift },
    { k: 'life' as const, ...PERSONAL_NUMBERS.life },
    { k: 'luck' as const, ...PERSONAL_NUMBERS.luck }
  ];
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      {items.map((n) => (
        <button key={n.k} onClick={() => onSelect?.(n.k)} className="num-tile group rounded-3xl p-3 text-center transition hover:shadow-gold sm:p-5">
          <div className="num3d text-5xl sm:text-7xl" aria-label={String(n.value)}>{n.value}</div>
          <div className="mt-3 font-display text-sm font-bold text-gold sm:text-base">{n.title}</div>
          <div className="mt-0.5 hidden text-[11px] leading-snug text-muted sm:block">{n.meaning}</div>
        </button>
      ))}
    </div>
  );
}
