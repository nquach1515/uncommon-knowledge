/*
 * Matching a typed answer to a question's answer list: case, accents, punctuation, "the", "&" and "St." don't matter,
 * aliases count, and small typos are forgiven when they point at just one answer.
 */
import type { Question } from './bank';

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

function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** How many typos a word this long may have. Short words must be exact, since a typo there is often another word. */
const allowed = (len: number) => (len >= 10 ? 2 : len >= 5 ? 1 : 0);

export type Match = { kind: 'ok'; index: number } | { kind: 'ambiguous' } | { kind: 'none' };

const cache = new WeakMap<Question, { key: string; index: number }[]>();

function keys(q: Question) {
  let k = cache.get(q);
  if (!k) {
    k = q.answers.flatMap((a, index) => [a.name, ...a.alt].map((n) => ({ key: normalize(n), index })));
    cache.set(q, k);
  }
  return k;
}

function lookup(q: Question, input: string): Match {
  const all = keys(q);
  const exact = new Set(all.filter((k) => k.key === input).map((k) => k.index));
  if (exact.size === 1) return { kind: 'ok', index: [...exact][0] };
  if (exact.size > 1) return { kind: 'ambiguous' };
  const budget = allowed(input.replace(/ /g, '').length);
  if (!budget) return { kind: 'none' };
  let best = budget + 1;
  let found = new Set<number>();
  for (const k of all) {
    const d = distance(input, k.key);
    if (d < best) {
      best = d;
      found = new Set([k.index]);
    } else if (d === best) found.add(k.index);
  }
  if (best > budget || found.size === 0) return { kind: 'none' };
  return found.size === 1 ? { kind: 'ok', index: [...found][0] } : { kind: 'ambiguous' };
}

export function matchAnswer(q: Question, raw: string): Match {
  const input = normalize(raw);
  if (!input) return { kind: 'none' };
  const m = lookup(q, input);
  if (m.kind !== 'none' || !q.suffix) return m;
  // "Los Angeles Lakers", "New England Patriots": try the last one, two and three words
  const words = input.split(' ');
  for (let n = Math.min(3, words.length - 1); n >= 1; n--) {
    const tail = lookup(q, words.slice(-n).join(' '));
    if (tail.kind !== 'none') return tail;
  }
  return m;
}
