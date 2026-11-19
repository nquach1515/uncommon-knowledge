/*
 * Rarity is relative to the question. Each answer in bank.ts has a commonness (roughly the percent of people who'd
 * name it). Sort a question's answers from most to least common and add up their commonness as you go: the answers
 * that make up the first half of all mentions are Common, the next 30% Uncommon, the next 15% Rare, and the last 5%
 * Legendary. So Delaware is Legendary among US states even though more people know it than know Ytterbium, and every
 * question has a spread of tiers however long its list is. Answers equally common always share a tier.
 */
import type { Question } from './bank';

export type Tier = 'common' | 'uncommon' | 'rare' | 'legendary';

export const TIERS: Tier[] = ['common', 'uncommon', 'rare', 'legendary'];

export const TIER_POINTS: Record<Tier, number> = { common: 10, uncommon: 25, rare: 50, legendary: 100 };

export const TIER_LABEL: Record<Tier, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary' };

/** Where each tier ends, as a share of the question's total mentions above an answer. */
const CUTS = [0.5, 0.8, 0.95];

const cache = new WeakMap<Question, Tier[]>();

/** The tier of every answer to a question, in the question's order. */
export function tiersOf(q: Question): Tier[] {
  let tiers = cache.get(q);
  if (!tiers) {
    const total = q.answers.reduce((sum, a) => sum + a.c, 0) || 1;
    tiers = q.answers.map((a) => {
      const above = q.answers.reduce((sum, b) => sum + (b.c > a.c ? b.c : 0), 0) / total;
      const k = CUTS.findIndex((cut) => above < cut);
      return TIERS[k === -1 ? 3 : k];
    });
    cache.set(q, tiers);
  }
  return tiers;
}

export const tierIn = (q: Question, index: number): Tier => tiersOf(q)[index];
