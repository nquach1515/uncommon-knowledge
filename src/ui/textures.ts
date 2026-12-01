/*
 * Block textures, drawn here at 16×16 from seeded noise and our own palettes (nothing is copied from any game), then
 * handed to CSS as variables (--tex-stone, --tex-dirt, …) and scaled up with crisp pixels.
 */
import type { Tier } from '../game/rarity';

type Px = (x: number, y: number) => string | null;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r: () => number, xs: string[]) => xs[Math.floor(r() * xs.length)];

/** The textures as image URLs, for SVG patterns (filled in by installTextures). */
export const TEX: Record<string, string> = {};

function draw(size: number, px: Px): string {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const col = px(x, y);
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  return c.toDataURL();
}

/** Noise in clumps rather than salt and pepper: each pixel leans toward its upper and left neighbours. */
function clumpy(seed: number, shades: string[], stick = 0.45): string[][] {
  const r = rng(seed);
  const g: string[][] = [];
  for (let y = 0; y < 16; y++) {
    g.push([]);
    for (let x = 0; x < 16; x++) {
      const up = y ? g[y - 1][x] : null;
      const left = x ? g[y][x - 1] : null;
      const roll = r();
      g[y].push(roll < stick / 2 && up ? up : roll < stick && left ? left : pick(r, shades));
    }
  }
  return g;
}

const STONE = ['#8a8a8a', '#7d7d7d', '#7d7d7d', '#737373', '#969696', '#6b6b6b'];
const DIRT = ['#86603f', '#7a5536', '#946a47', '#6e4b30', '#86603f', '#5e402a'];
const GRASS = ['#6aab3d', '#5e9d35', '#78b84a', '#548f2f', '#6aab3d'];
const DEEP = ['#4a4a50', '#424248', '#3b3b40', '#525258', '#36363b'];

export const ORE_COLORS: Record<Tier, [string, string, string]> = {
  common: ['#3a3a3a', '#2b2b2b', '#555555'],
  uncommon: ['#1fbf5a', '#11843a', '#7ff0a6'],
  rare: ['#4fd6e6', '#1f97a8', '#c8fbff'],
  legendary: ['#ffd84a', '#c99412', '#fff6c2'],
};

/** Where an ore's specks sit, as little clumps. */
const SPECKS = [
  [2, 2], [3, 2], [2, 3], [3, 3], [4, 3],
  [10, 1], [11, 1], [10, 2], [11, 2], [12, 2], [11, 3],
  [6, 7], [7, 7], [6, 8], [7, 8], [8, 8], [7, 9],
  [12, 9], [13, 9], [12, 10], [13, 10], [13, 11],
  [2, 11], [3, 11], [2, 12], [3, 12], [3, 13],
  [9, 13], [10, 13], [10, 14],
];

function oreTexture(tier: Tier, seed = 7): string {
  const base = clumpy(seed, STONE);
  const [mid, dark, light] = ORE_COLORS[tier];
  // each clump: a light pixel at its top-left, a dark one at its bottom-right, the ore's color between
  const set = new Map(SPECKS.map(([x, y], i) => [`${x},${y}`, i % 5 === 0 ? light : i % 5 === 4 ? dark : mid]));
  return draw(16, (x, y) => set.get(`${x},${y}`) ?? base[y][x]);
}

export function installTextures() {
  if (typeof document === 'undefined') return;
  const stone = clumpy(11, STONE);
  const dirt = clumpy(23, DIRT, 0.3);
  const grass = clumpy(5, GRASS);
  const deep = clumpy(31, DEEP, 0.6);
  const r = rng(99);
  // how far the grass hangs down the side of the block, column by column
  const drip = Array.from({ length: 16 }, () => 2 + Math.floor(r() * 3));
  const plankShades = ['#a8834f', '#9d794a', '#b28c56', '#977347'];
  const pr = rng(4);
  const planks = clumpy(17, plankShades, 0.7);
  const gold = clumpy(3, ['#f5cf3a', '#efc52d', '#ffd94e', '#e8bb24']);
  const leaves = clumpy(8, ['#3f8a26', '#357a1f', '#4c9a2e', '#2b6418', '#56a838'], 0.25);
  const bark = clumpy(13, ['#6b4a2b', '#5e4026', '#7a5532', '#523720'], 0.75);
  const sand = clumpy(27, ['#dccf9e', '#d4c690', '#e3d8a9', '#cbbd86', '#dccf9e'], 0.35);
  const rings = clumpy(19, ['#b08a55', '#a07d4c', '#bb955e'], 0.6);
  const tex: Record<string, string> = {
    stone: draw(16, (x, y) => stone[y][x]),
    dirt: draw(16, (x, y) => dirt[y][x]),
    'grass-top': draw(16, (x, y) => grass[y][x]),
    'grass-side': draw(16, (x, y) => (y < drip[x] ? grass[y][x] : y === drip[x] && r() < 0.5 ? '#4f8a2b' : dirt[y][x])),
    deepslate: draw(16, (x, y) => (y % 4 === 0 && pr() < 0.6 ? '#2f2f34' : deep[y][x])),
    planks: draw(16, (x, y) => {
      if (y % 4 === 3) return '#6b5032';
      const board = Math.floor(y / 4);
      if (x === (board * 5 + 3) % 16) return '#7a5b38';
      return planks[y][x];
    }),
    leaves: draw(16, (x, y) => leaves[y][x]),
    log: draw(16, (x, y) => (x % 4 === 0 ? '#4a3420' : bark[y][x])),
    'log-top': draw(16, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return bark[y][x];
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      return Math.round(d) % 3 === 0 ? '#7f603a' : rings[y][x];
    }),
    sand: draw(16, (x, y) => sand[y][x]),
    gold: draw(16, (x, y) => {
      if (x === 0 || y === 0) return '#fff3a6';
      if (x === 15 || y === 15) return '#b98a12';
      return gold[y][x];
    }),
  };
  for (const t of ['common', 'uncommon', 'rare', 'legendary'] as Tier[]) tex[`ore-${t}`] = oreTexture(t);
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(tex)) {
    TEX[k] = v;
    root.setProperty(`--tex-${k}`, `url(${v})`);
  }
}
