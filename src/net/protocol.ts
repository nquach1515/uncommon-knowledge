import type { Difficulty } from '../game/bot';
import type { GameEvent, Miss, Phase } from '../game/engine';
import type { Tier } from '../game/rarity';

export type Action =
  | { type: 'sit'; seat: number }
  | { type: 'rename'; name: string }
  | { type: 'addBot'; seat: number }
  | { type: 'removeSeat'; seat: number }
  | { type: 'botify'; seat: number }
  | { type: 'start' }
  | { type: 'settings'; settings: Partial<Settings> }
  | { type: 'answer'; text: string }
  | { type: 'next' }
  | { type: 'newGame' };

export interface Settings {
  /** questions in a game */
  questions: number;
  /** seconds per turn */
  seconds: number;
  difficulty: Difficulty;
}

export const DEFAULT_SETTINGS: Settings = { questions: 10, seconds: 20, difficulty: 'normal' };
export const QUESTION_OPTIONS = [5, 10, 15];
export const SECONDS_OPTIONS = [10, 15, 20, 30];

export interface SeatView {
  name: string;
  isBot: boolean;
  /** a bot playing for a person who dropped out (the host can hand the seat back) */
  standIn: boolean;
  isHost: boolean;
  online: boolean;
  score: number;
  lives: number;
  /** points still needed for the next life */
  toLife: number;
  tiers: Record<Tier, number>;
}

export interface SaidView {
  seat: number;
  name: string;
  tier: Tier;
  points: number;
}

/** Every answer to the question, shown once it's over. */
export interface RevealAnswer {
  name: string;
  tier: Tier;
  /** roughly what percent of people say it */
  c: number;
  /** who said it this game, if anyone */
  seat: number | null;
}

export interface PlayerView {
  roomCode: string;
  online: boolean;
  you: number | null;
  isHost: boolean;
  /** four seats in the lobby; the players in play once the game starts */
  seats: (SeatView | null)[];
  phase: Phase;
  qNumber: number;
  qTotal: number;
  category: string;
  prompt: string;
  answerCount: number;
  turn: number;
  turnsLeft: number;
  turnRemainingMs: number | null;
  turnMs: number;
  said: SaidView[];
  misses: Miss[];
  event: GameEvent | null;
  /** the event's answer by name, for the mascot's speech bubble */
  eventAnswer: string | null;
  reveal: RevealAnswer[] | null;
  /** ms until the next question starts on its own */
  nextInMs: number | null;
  /** the result of your last answer, so your own screen can react */
  feedback: { id: number; ok: boolean; why?: string } | null;
  error: { id: number; text: string } | null;
  settings: Settings;
}

export type ClientMsg = { t: 'hello'; clientId: string; name: string } | { t: 'action'; action: Action };
export type HostMsg =
  | { t: 'view'; view: PlayerView }
  | { t: 'reject'; reason: string }
  // from the relay itself: the host's connection has gone quiet (often their phone locked), and when it's back
  | { t: 'hostAway'; away: boolean };
