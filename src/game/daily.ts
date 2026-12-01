/*
 * The Daily Dig: every player gets the same five questions each day and gives one answer to each. The rarer the
 * answer, the more it scores, out of 500.
 *
 * Days are counted in the player's own time zone from Daily Dig #1 (1 December 2026). Each block of days deals the
 * bank out once in a fixed shuffle, so no question comes back until the whole bank has been used (with 40 questions,
 * every eight days).
 */
import { BANK, BANK_BY_ID, Question } from './bank';
import { matchAnswer } from './match';
import { Tier, tierIn, TIER_POINTS } from './rarity';

export const DAILY_COUNT = 5;
export const DAILY_SECONDS = 30;
export const DAILY_MAX = DAILY_COUNT * TIER_POINTS.legendary;
const FIRST_DAY = Date.UTC(2026, 11, 1);
const DAY_MS = 24 * 3600 * 1000;

/** Today's Daily Dig number, by the local calendar date. */
export function dayNumber(at = new Date()): number {
  const local = Date.UTC(at.getFullYear(), at.getMonth(), at.getDate());
  return Math.round((local - FIRST_DAY) / DAY_MS) + 1;
}

/** ms until local midnight, when the next dig opens */
export function msToNextDay(at = new Date()): number {
  const next = new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1);
  return next.getTime() - at.getTime();
}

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

const cycles: string[][] = [];

/** The order the bank is dealt in for one block of days. */
function cycleOrder(cycle: number): string[] {
  for (let c = cycles.length; c <= cycle; c++) {
    // sorted by id, so moving questions around in bank.ts doesn't change the schedule
    const ids = BANK.map((q) => q.id).sort();
    const rand = rng(c * 7919 + 104729);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    // the first day of a block shouldn't repeat a question from the day before it
    if (c > 0) {
      const prev = cycles[c - 1];
      const used = prev.length - (prev.length % DAILY_COUNT);
      const yesterday = new Set(prev.slice(used - DAILY_COUNT, used));
      for (let i = 0; i < DAILY_COUNT; i++) {
        if (!yesterday.has(ids[i])) continue;
        const j = ids.findIndex((id, k) => k >= DAILY_COUNT && !yesterday.has(id));
        if (j >= 0) [ids[i], ids[j]] = [ids[j], ids[i]];
      }
    }
    cycles.push(ids);
  }
  return cycles[cycle];
}

/** The question ids for a day. The same everywhere, given the same bank. */
export function dailyQuestions(day: number): string[] {
  const perCycle = Math.max(1, Math.floor(BANK.length / DAILY_COUNT));
  const d = Math.max(0, day - 1);
  const cycle = Math.floor(d / perCycle);
  const k = d - cycle * perCycle;
  return cycleOrder(cycle).slice(k * DAILY_COUNT, (k + 1) * DAILY_COUNT);
}

export const dailyQuestion = (id: string): Question => BANK_BY_ID.get(id)!;

export interface DailyResult {
  /** the answer's index in its question, or null if time ran out */
  index: number | null;
  tier: Tier | null;
  points: number;
}

export type DailyCheck = { ok: true; result: DailyResult } | { ok: false; why: 'none' | 'ambiguous' };

/** Check a typed answer. A miss costs nothing but time: the player can try again. */
export function checkDaily(q: Question, text: string): DailyCheck {
  const m = matchAnswer(q, text);
  if (m.kind !== 'ok') return { ok: false, why: m.kind };
  const tier = tierIn(q, m.index);
  return { ok: true, result: { index: m.index, tier, points: TIER_POINTS[tier] } };
}

/** "1 in 25": roughly how many people it takes before one gives this answer. */
export function oneIn(c: number): number {
  if (c <= 0) return 1000;
  const n = 100 / c;
  return n < 10 ? Math.max(1, Math.round(n)) : n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50;
}

/** The rarest answers to a question, for showing what else was out there. */
export function rarest(q: Question, count: number, except: number | null = null): string[] {
  return q.answers
    .map((a, i) => ({ a, i }))
    .filter(({ i }) => i !== except)
    .sort((x, y) => x.a.c - y.a.c)
    .slice(0, count)
    .map(({ a }) => a.name);
}

const SQUARE: Record<Tier | 'miss', string> = { common: '⬜', uncommon: '🟩', rare: '🟦', legendary: '🟨', miss: '⬛' };

export function shareText(day: number, results: DailyResult[], url: string): string {
  const score = results.reduce((sum, r) => sum + r.points, 0);
  const row = results.map((r) => SQUARE[r.tier ?? 'miss']).join('');
  return `Uncommon Knowledge · Daily Dig #${day}\n${row} ${score}/${DAILY_MAX}\n${url}`;
}
