/*
 * Bots. A bot "knows" the answers above a commonness floor for its level and picks among those not yet said, easy bots
 * leaning on common answers and hard bots reaching for rare ones. Sometimes it blurts an answer that's already taken
 * first, and now and then it blanks and runs out the clock, like a person.
 */
import type { Question } from './bank';

export type Difficulty = 'easy' | 'normal' | 'hard';

const LEVEL: Record<Difficulty, { floor: number; lean: number; blank: number }> = {
  // floor: least common answer it knows; lean: how strongly it prefers common answers; blank: chance it freezes
  easy: { floor: 3, lean: 1.4, blank: 0.14 },
  normal: { floor: 0.8, lean: 0.6, blank: 0.07 },
  hard: { floor: 0, lean: 0.1, blank: 0.03 },
};

export interface BotPlan {
  /** answers it tries first that were already said */
  slips: string[];
  /** its answer, or null to run out the clock */
  answer: string | null;
  /** ms before its answer */
  delay: number;
}

export function planTurn(q: Question, said: Set<number>, level: Difficulty, turnMs: number, rand = Math.random): BotPlan {
  const L = LEVEL[level];
  const known = q.answers.map((a, i) => ({ a, i })).filter(({ a, i }) => a.c >= L.floor && !said.has(i));
  const think = Math.min(turnMs * 0.6, 1800 + rand() * 3600);
  if (!known.length || rand() < L.blank) return { slips: [], answer: null, delay: think };
  const weights = known.map(({ a }) => Math.pow(Math.max(a.c, 0.05), L.lean));
  let r = rand() * weights.reduce((x, y) => x + y, 0);
  let pick = known[known.length - 1];
  for (let k = 0; k < known.length; k++) {
    r -= weights[k];
    if (r <= 0) {
      pick = known[k];
      break;
    }
  }
  const taken = [...said];
  const slips = taken.length && rand() < 0.25 ? [q.answers[taken[Math.floor(rand() * taken.length)]].name] : [];
  return { slips, answer: pick.a.name, delay: think };
}
