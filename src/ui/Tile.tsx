import type { Tier } from '../game/rarity';

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A chunky cream letter tile, its letter in a rarity colour. */
export function LetterTile({ ch, tier }: { ch: string; tier: Tier }) {
  return (
    <div className={`tile letter ${tier}`}>
      <span className="ch">{ch}</span>
      <span className="gem" />
    </div>
  );
}
