import type { CSSProperties } from 'react';

/** Fiocchi con parametri fissi: nessun ricalcolo, tutta l'animazione è in CSS. */
const FLAKES = Array.from({ length: 26 }, (_, i) => ({
  '--x': `${(i * 37.7) % 100}%`,
  '--size': `${3 + ((i * 5) % 5)}px`,
  '--fall': `${11 + ((i * 7) % 12)}s`,
  '--delay': `${-((i * 3.1) % 22)}s`,
  '--drift': `${((i * 13) % 50) - 25}px`,
  '--alpha': 0.25 + ((i * 3) % 5) / 10,
})) as unknown as CSSProperties[];

export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
