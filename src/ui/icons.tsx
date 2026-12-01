/*
 * Pixel icons, drawn here as character maps: one per question category, plus ore blocks for the rarity tiers.
 */
import type { Tier } from '../game/rarity';

const PALETTE: Record<string, string> = {
  k: '#1c1c20', // outline
  w: '#8a5a2b', // wood
  W: '#b07a3e',
  i: '#e4e4e4', // iron
  I: '#9a9a9a',
  c: '#5fe3e8', // diamond
  C: '#1f9aa5',
  g: '#5fbf3a', // green
  G: '#2f7a1f',
  r: '#e0372e', // red
  R: '#8e1b16',
  y: '#ffd84a', // gold
  Y: '#c99412',
  p: '#a66bf0', // purple
  P: '#5b2ea0',
  b: '#4a7be8', // blue
  B: '#23408e',
  e: '#efe2b8', // egg and paper
  E: '#c7b47e',
  s: '#ffffff',
  o: '#e8892a', // orange
  d: '#7a5536', // dirt
};

const ICONS: Record<string, string[]> = {
  pickaxe: [
    '..kkkkkkk...',
    '.kcccccCCk..',
    'kcCkkkkwCCk.',
    'kCk...kwkCk.',
    'kk...kwk.kCk',
    '....kwk...kk',
    '...kwk......',
    '..kwk.......',
    '.kwk........',
    'kwk.........',
    'kk..........',
  ],
  egg: [
    '....kkkk....',
    '...keeeek...',
    '..keeGeeek..',
    '..keGGeeek..',
    '.keeeeeGGek.',
    '.keeeeeGGek.',
    '.kGeeeeeeek.',
    '.kGGeeeGeek.',
    '..keeeeeek..',
    '...keeeek...',
    '....kkkk....',
  ],
  compass: [
    '...kkkkkk...',
    '..kIIIIIIk..',
    '.kIiiiiiiIk.',
    'kIiiikriiiIk',
    'kIiiikrriiIk',
    'kIiiiksiiiIk',
    'kIiiikiiiiIk',
    'kIiiiiiiiiIk',
    '.kIiiiiiiIk.',
    '..kIIIIIIk..',
    '...kkkkkk...',
  ],
  book: [
    '.kkkkkkkkk..',
    'kPppppppppk.',
    'kPpkkkkkppk.',
    'kPppppppppk.',
    'kPpkkkkppPk.',
    'kPppppppppk.',
    'kPppyppppPk.',
    'kPpyyyppppk.',
    'kPppyppppPk.',
    'kPeeeeeeeek.',
    '.kkkkkkkkk..',
  ],
  potion: [
    '....kkkk....',
    '....kwWk....',
    '....kkkk....',
    '....ksik....',
    '...kssiik...',
    '..ksrrrrik..',
    '.ksrrrrrrik.',
    '.krsrrrrrRk.',
    '.krrrrrrrRk.',
    '..kRrrrRRk..',
    '...kkkkkk...',
  ],
  carrot: [
    '.......kk.k.',
    '......kgGkGk',
    '.....kkgGgk.',
    '....kookkk..',
    '...koook....',
    '...koook....',
    '..kookok....',
    '..koook.....',
    '.koook......',
    '.kook.......',
    '.kk.........',
  ],
  table: [
    'kkkkkkkkkkkk',
    'kWWwkWWwkWWk',
    'kWwwkWwwkWwk',
    'kkkkkkkkkkkk',
    'kwkIkdddkwwk',
    'kwkIkdddkwwk',
    'kwkkkkkkkwwk',
    'kwwwwwwwwwwk',
    'kwkkwwwkkwwk',
    'kwkkwwwkkwwk',
    'kkkkkkkkkkkk',
  ],
  torch: [
    '.....kk.....',
    '....krrk....',
    '...krRrrk...',
    '...krrRrk...',
    '....kRRk....',
    '....kwwk....',
    '....kwWk....',
    '....kwwk....',
    '....kwWk....',
    '....kwwk....',
    '....kkkk....',
  ],
  note: [
    '.....kkkkkk.',
    '.....kbbbbk.',
    '.....kbkkkk.',
    '.....kbk....',
    '.....kbk....',
    '.....kbk....',
    '..kkkkbk....',
    '.kbbbbbk....',
    '.kbbbbBk....',
    '.kBbbBBk....',
    '..kkkkk.....',
  ],
  helmet: [
    '............',
    '...kkkkkk...',
    '..kcccccck..',
    '.kcsccccCCk.',
    '.kcccccccCk.',
    '.kccCkkkcCk.',
    '.kcCk...kCk.',
    '.kcCk...kCk.',
    '.kkkk...kkk.',
    '............',
    '............',
  ],
  grass: [
    'kkkkkkkkkkkk',
    'kgGgggGggggk',
    'kgggGgggGggk',
    'kGgdGgdgGdgk',
    'kddddGdddddk',
    'kdWddddddWdk',
    'kddddddWdddk',
    'kdddWdddddWk',
    'kWdddddddddk',
    'kddddWdddddk',
    'kkkkkkkkkkkk',
  ],
};

const CATEGORY_ICON: Record<string, string> = {
  Mobs: 'egg',
  Exploring: 'compass',
  Mining: 'pickaxe',
  Enchanting: 'book',
  Brewing: 'potion',
  Farming: 'carrot',
  Crafting: 'table',
  Redstone: 'torch',
  Music: 'note',
  Style: 'helmet',
  Basics: 'grass',
};

export function PixelIcon({ name, size = 24 }: { name: string; size?: number }) {
  const rows = ICONS[name] ?? ICONS.grass;
  const w = Math.max(...rows.map((r) => r.length));
  return (
    <svg className="pixel-icon" viewBox={`0 0 ${w} ${rows.length}`} width={size} height={(size * rows.length) / w} shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => (PALETTE[ch] ? <rect key={`${x},${y}`} x={x} y={y} width={1.02} height={1.02} fill={PALETTE[ch]} /> : null)),
      )}
    </svg>
  );
}

export const CategoryIcon = ({ category, size }: { category: string; size?: number }) => <PixelIcon name={CATEGORY_ICON[category] ?? 'grass'} size={size} />;

/** A rarity tier as an ore block, in an inventory slot. */
export function OreBlock({ tier, size = 24 }: { tier: Tier | null; size?: number }) {
  return <span className={`ore-block ${tier ?? 'empty'}`} style={{ width: size, height: size }} aria-hidden />;
}
