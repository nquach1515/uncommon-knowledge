/*
 * The rules. One question at a time; players take turns giving an answer nobody has said yet for this question. The
 * rarer the answer, the more points. A wrong or repeated answer costs only time; running out of time costs a life, and
 * every LIFE_EVERY points earns one back. The game ends when the questions run out or everyone is out of lives.
 */
import { BANK_BY_ID, Question } from './bank';
import { matchAnswer } from './match';
import { Tier, tierIn, TIER_POINTS } from './rarity';

export const MAX_PLAYERS = 4;
export const START_LIVES = 3;
export const MAX_LIVES = 5;
export const LIFE_EVERY = 150;

export type Phase = 'lobby' | 'playing' | 'reveal' | 'over';

export interface Said {
  seat: number;
  index: number;
  tier: Tier;
  points: number;
}

export interface Miss {
  id: number;
  seat: number;
  text: string;
  why: 'taken' | 'none' | 'ambiguous';
}

export type GameEvent =
  | { id: number; seat: number; kind: 'answer'; index: number; tier: Tier; points: number; life: boolean }
  | { id: number; seat: number; kind: 'timeout'; out: boolean };

export interface GameState {
  phase: Phase;
  players: number;
  scores: number[];
  lives: number[];
  /** score at which each player earns their next life */
  lifeAt: number[];
  /** best answers per player, counted by tier */
  tiers: Record<Tier, number>[];
  questions: string[];
  qIndex: number;
  turn: number;
  turnsLeft: number;
  /** who answers first this question (moves round the table) */
  startSeat: number;
  said: Said[];
  misses: Miss[];
  /** ms per turn */
  turnMs: number;
  turnDeadline: number;
  event: GameEvent | null;
  seq: number;
}

export function newGame(players: number, questions: string[], turnMs: number): GameState {
  return {
    phase: 'lobby',
    players,
    scores: Array(players).fill(0),
    lives: Array(players).fill(START_LIVES),
    lifeAt: Array(players).fill(LIFE_EVERY),
    tiers: Array.from({ length: players }, () => ({ common: 0, uncommon: 0, rare: 0, legendary: 0 })),
    questions,
    qIndex: 0,
    turn: 0,
    turnsLeft: 0,
    startSeat: 0,
    said: [],
    misses: [],
    turnMs,
    turnDeadline: 0,
    event: null,
    seq: 0,
  };
}

export const question = (s: GameState): Question => BANK_BY_ID.get(s.questions[s.qIndex])!;
export const alive = (s: GameState) => s.lives.map((l, i) => (l > 0 ? i : -1)).filter((i) => i >= 0);

/** Turns per question: a solo player gets three, two players go round twice, bigger tables once. */
export function turnsFor(aliveCount: number) {
  return aliveCount <= 1 ? 3 : aliveCount === 2 ? 4 : aliveCount;
}

function nextAlive(s: GameState, from: number): number {
  for (let k = 1; k <= s.players; k++) {
    const i = (from + k) % s.players;
    if (s.lives[i] > 0) return i;
  }
  return -1;
}

export function startQuestion(s: GameState) {
  s.phase = 'playing';
  s.said = [];
  s.misses = [];
  s.event = null;
  const living = alive(s);
  s.turnsLeft = Math.min(turnsFor(living.length), question(s).answers.length);
  // the first answer rotates: the first living player at or after this question's starting seat
  const start = s.qIndex % s.players;
  s.startSeat = s.lives[start] > 0 ? start : nextAlive(s, start);
  s.turn = s.startSeat;
  s.turnDeadline = Date.now() + s.turnMs;
}

export function startGame(s: GameState) {
  s.qIndex = 0;
  startQuestion(s);
}

function advance(s: GameState) {
  s.turnsLeft--;
  const next = nextAlive(s, s.turn);
  const exhausted = s.said.length >= question(s).answers.length;
  if (next < 0 || s.turnsLeft <= 0 || exhausted) {
    s.phase = 'reveal';
    s.turnDeadline = 0;
    return;
  }
  s.turn = next;
  s.turnDeadline = Date.now() + s.turnMs;
}

export type SubmitResult = { ok: true } | { ok: false; why: Miss['why'] | 'turn' };

/** A player's answer. Wrong or repeated answers are noted for everyone to see; the turn carries on. */
export function submit(s: GameState, seat: number, text: string): SubmitResult {
  if (s.phase !== 'playing' || s.turn !== seat) return { ok: false, why: 'turn' };
  const q = question(s);
  const m = matchAnswer(q, text);
  const miss = (why: Miss['why']): SubmitResult => {
    s.misses = [...s.misses.slice(-11), { id: ++s.seq, seat, text: text.trim().slice(0, 40), why }];
    return { ok: false, why };
  };
  if (m.kind === 'none') return miss('none');
  if (m.kind === 'ambiguous') return miss('ambiguous');
  if (s.said.some((x) => x.index === m.index)) return miss('taken');
  const tier = tierIn(q, m.index);
  const points = TIER_POINTS[tier];
  s.said.push({ seat, index: m.index, tier, points });
  s.scores[seat] += points;
  s.tiers[seat][tier]++;
  let life = false;
  while (s.scores[seat] >= s.lifeAt[seat]) {
    s.lifeAt[seat] += LIFE_EVERY;
    if (s.lives[seat] < MAX_LIVES) {
      s.lives[seat]++;
      life = true;
    }
  }
  s.event = { id: ++s.seq, seat, kind: 'answer', index: m.index, tier, points, life };
  advance(s);
  return { ok: true };
}

/** The clock ran out on the player whose turn it is: they lose a life. */
export function timeout(s: GameState) {
  if (s.phase !== 'playing') return;
  const seat = s.turn;
  s.lives[seat] = Math.max(0, s.lives[seat] - 1);
  s.event = { id: ++s.seq, seat, kind: 'timeout', out: s.lives[seat] === 0 };
  advance(s);
}

/** After the answers are shown: the next question, or the end. */
export function nextQuestion(s: GameState) {
  if (s.phase !== 'reveal') return;
  if (alive(s).length === 0 || s.qIndex + 1 >= s.questions.length) {
    s.phase = 'over';
    s.event = null;
    return;
  }
  s.qIndex++;
  startQuestion(s);
}

/** Final places: by score, then by lives left. */
export function standings(s: GameState): number[] {
  return [...Array(s.players).keys()].sort((a, b) => s.scores[b] - s.scores[a] || s.lives[b] - s.lives[a]);
}
