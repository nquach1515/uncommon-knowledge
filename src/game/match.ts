/*
 * Matching a typed answer to a question's answer list. Forgiving where people are sloppy, strict where a guess could
 * land on the wrong answer:
 *  - case, accents, punctuation, "the", "&" and "St." don't matter, and neither do spaces ("Enderdragon")
 *  - plurals count ("Creepers", "Endermen", "Wolves", "Sweet Berry")
 *  - a question's filler words are ignored ("Diamond Ore", "Music Disc Cat")
 *  - small typos and swapped letters are forgiven when they point at just one answer: one in words of 4 to 8 letters,
 *    two from 9. Four-letter words are touchier (Coal and Coral, Boat and Goat): the first letter must be right and
 *    the length the same.
 *  - a typo is only a typo if it isn't a real answer somewhere in the bank: Villager never becomes Pillager, nor
 *    Carrot Parrot
 *  - what was typed counts before its singular, so "Ghats" is Ghast rather than "Ghat", one letter off Goat
 */
import { BANK, type Question } from './bank';

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[’'`.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '')
    .replace(/\bst\b/g, 'saint')
    .replace(/\s+/g, ' ');
}

/** Edit distance, counting a swap of two neighboring letters as one edit. Gives up (3) past two. */
function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** How many typos an answer this long may have. Short words must be exact, since a typo there is often another word. */
const allowed = (len: number) => (len >= 9 ? 2 : len >= 4 ? 1 : 0);

export type Match = { kind: 'ok'; index: number } | { kind: 'ambiguous' } | { kind: 'none' };

interface Key {
  key: string;
  /** the key without spaces, so "enderdragon" and "jack o lantern" still find it */
  flat: string;
  index: number;
}

const cache = new WeakMap<Question, Key[]>();

function keys(q: Question): Key[] {
  let k = cache.get(q);
  if (!k) {
    // answers are indexed in the singular too, so "Sweet Berry" finds Sweet Berries
    k = q.answers.flatMap((a, index) =>
      [a.name, ...a.alt].flatMap((n) => {
        const key = normalize(n);
        return [key, ...singulars(key)].map((x) => ({ key: x, flat: x.replace(/ /g, ''), index }));
      }),
    );
    cache.set(q, k);
  }
  return k;
}

const flat = (s: string) => s.replace(/ /g, '');

/** Singular forms of the last word, most likely first: "endermen" → "enderman", "wolves" → "wolf", "berries" → "berry". */
function singulars(input: string): string[] {
  const out: string[] = [];
  const swap = (from: RegExp, to: string) => {
    if (from.test(input)) out.push(input.replace(from, to));
  };
  swap(/men$/, 'man');
  swap(/ies$/, 'y');
  swap(/ves$/, 'f');
  swap(/ves$/, 'fe');
  swap(/(ch|sh|ss|x|z|o)es$/, '$1');
  swap(/([^s])s$/, '$1');
  return out;
}

/** Exact matches (spaces ignored) for any of the inputs, tried in order. */
function exact(all: Key[], inputs: string[]): Match {
  for (const input of inputs) {
    const f = flat(input);
    const found = new Set(all.filter((k) => k.key === input || k.flat === f).map((k) => k.index));
    if (found.size === 1) return { kind: 'ok', index: [...found][0] };
    if (found.size > 1) return { kind: 'ambiguous' };
  }
  return { kind: 'none' };
}

/** The closest answer within the typo budget, if exactly one answer is closest. Inputs are tried in order. */
function fuzzy(all: Key[], inputs: string[]): Match {
  for (const input of inputs) {
    const f = flat(input);
    const budget = allowed(f.length);
    if (!budget) continue;
    let best = 3;
    let found = new Set<number>();
    for (const k of all) {
      if (Math.min(f.length, k.flat.length) <= 4 && (k.flat[0] !== f[0] || k.flat.length !== f.length)) continue;
      const d = distance(f, k.flat);
      if (d > budget || d > allowed(k.flat.length)) continue;
      if (d < best) {
        best = d;
        found = new Set([k.index]);
      } else if (d === best) found.add(k.index);
    }
    if (found.size) return found.size === 1 ? { kind: 'ok', index: [...found][0] } : { kind: 'ambiguous' };
  }
  return { kind: 'none' };
}

let known: Set<string> | null = null;

/** Every answer and alias in the bank, without spaces, singulars included. */
function knownWords(): Set<string> {
  return (known ??= new Set(BANK.flatMap((q) => keys(q).map((k) => k.flat))));
}

export function matchAnswer(q: Question, raw: string): Match {
  const input = normalize(raw);
  if (!input) return { kind: 'none' };
  const all = keys(q);
  // "Diamond Ore", "Oak Planks", "Music Disc Cat": also try without the question's filler words
  const parts = input.split(' ');
  const kept = q.filler ? parts.filter((w) => !q.filler!.includes(w)).join(' ') : input;
  const bases = kept && kept !== input ? [input, kept] : [input];
  const inputs = [...bases, ...bases.flatMap(singulars)];
  const m = exact(all, inputs);
  if (m.kind !== 'none') return m;
  const words = knownWords();
  if (inputs.some((x) => words.has(flat(x)))) return m;
  return fuzzy(all, inputs);
}
