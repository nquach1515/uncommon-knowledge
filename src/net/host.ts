import { BANK } from '../game/bank';
import { planTurn } from '../game/bot';
import { GameState, MAX_PLAYERS, newGame, nextQuestion, question, startGame, submit, timeout, turnsFor } from '../game/engine';
import { tierIn } from '../game/rarity';
import { Action, ClientMsg, DEFAULT_SETTINGS, HostMsg, PlayerView, QUESTION_OPTIONS, SECONDS_OPTIONS, Settings } from './protocol';
import { PlayerLink, roomUrl, watchSocket } from './relay';
import { reliableTimeout } from './timer';

export interface SeatInfo {
  clientId: string;
  name: string;
  isBot: boolean;
  online: boolean;
}

const BOT_NAMES = ['Ada', 'Bo', 'Cleo', 'Dex', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kit', 'Lou', 'Mira', 'Nico', 'Pia', 'Rex', 'Sol', 'Tess', 'Vic', 'Wren'];
/** how long the answers stay up before the next question starts on its own */
const REVEAL_MS = 25000;

export type SaveSlot = 'table' | 'solo';
const SAVE_KEYS: Record<SaveSlot, string> = { table: 'uk-host-session', solo: 'uk-solo-session' };
const RECENT_KEY = 'uk-recent-questions';
const SAVE_DAYS = 7;

export type NetStatus = 'offline' | 'connecting' | 'online' | 'error';

if (import.meta.hot) import.meta.hot.accept(() => window.location.reload());

interface Saved {
  code: string;
  state: GameState;
  seats: (SeatInfo | null)[];
  settings?: Settings;
  savedAt: number;
}

export function loadSavedHost(slot: SaveSlot = 'table'): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_KEYS[slot]);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    if (Date.now() - saved.savedAt > SAVE_DAYS * 24 * 3600 * 1000) return null;
    if (saved.state.phase === 'lobby' || saved.state.phase === 'over') return null;
    if (saved.state.questions.some((id) => !BANK.some((q) => q.id === id))) return null;
    return saved;
  } catch {
    return null;
  }
}

export function clearSavedHost(slot: SaveSlot = 'table') {
  try {
    localStorage.removeItem(SAVE_KEYS[slot]);
  } catch {
    /* ignore */
  }
}

export const randomInt = (n: number) => Math.floor(Math.random() * n);

export function randomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('');
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Questions for a game: ones with room for everyone's turns, and ones this device hasn't played lately first. */
function pickQuestions(count: number, players: number): string[] {
  let recent: string[] = [];
  try {
    recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
  } catch {
    /* none */
  }
  const fit = BANK.filter((q) => q.answers.length >= turnsFor(players) * 2);
  const fresh = shuffle(fit.filter((q) => !recent.includes(q.id)));
  const stale = recent.map((id) => fit.find((q) => q.id === id)).filter((q) => q !== undefined);
  const ids = [...fresh, ...stale].slice(0, count).map((q) => q.id);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([...recent.filter((id) => !ids.includes(id)), ...ids].slice(-BANK.length + 3)));
  } catch {
    /* ignore */
  }
  return ids;
}

/** Runs the authoritative game in the host's browser and serves each player their own view. */
export class HostController {
  state: GameState;
  seats: (SeatInfo | null)[];
  settings: Settings = { ...DEFAULT_SETTINGS };
  status: NetStatus = 'offline';
  statusDetail = '';
  private socket: WebSocket | null = null;
  private links = new Map<string, PlayerLink>();
  private conns = new Map<string, PlayerLink>();
  private errors = new Map<string, { id: number; text: string }>();
  private feedback = new Map<string, { id: number; ok: boolean; why?: string }>();
  private seq = 0;
  private cancelTimers: (() => void)[] = [];
  private nextAt = 0;
  private listeners = new Set<() => void>();
  private destroyed = false;

  constructor(
    public code: string,
    public hostClientId: string,
    hostName: string,
    public online: boolean,
    saved?: Saved,
    settings?: Partial<Settings>,
  ) {
    this.settings = { ...this.settings, ...saved?.settings, ...settings };
    if (saved) {
      this.state = saved.state;
      this.seats = saved.seats.map((s) => (s ? { ...s, online: s.isBot || s.clientId === hostClientId } : null));
      // a turn restarts from full time after a resume
      if (this.state.phase === 'playing') this.state.turnDeadline = Date.now() + this.state.turnMs;
    } else {
      this.state = newGame(MAX_PLAYERS, [], this.settings.seconds * 1000);
      this.seats = [{ clientId: hostClientId, name: hostName, isBot: false, online: true }, null, null, null];
    }
    if (online) this.openRelay(0);
    this.pump();
  }

  // ---------- networking ----------

  private openRelay(attempt: number) {
    if (this.destroyed) return;
    this.status = 'connecting';
    let ws: WebSocket;
    try {
      ws = new WebSocket(roomUrl(this.code, 'host'));
    } catch {
      setTimeout(() => this.openRelay(attempt + 1), 3000);
      return;
    }
    this.socket = ws;
    const watch = watchSocket(ws, () => lost(0));
    const lost = (code: number) => {
      watch.stop();
      for (const link of this.links.values()) link.closed();
      this.links.clear();
      if (this.destroyed || this.socket !== ws) return;
      this.socket = null;
      this.status = 'error';
      if (code === 4000) {
        this.statusDetail = 'This game was opened in another tab';
        this.emit();
        return;
      }
      this.statusDetail = 'Lost connection to the server — retrying…';
      this.emit();
      setTimeout(() => this.openRelay(attempt + 1), attempt === 0 ? 200 : Math.min(8000, 1000 * 2 ** Math.min(attempt, 3)));
    };
    ws.onopen = () => {
      watch.heard();
      this.status = 'online';
      this.statusDetail = '';
      attempt = 0;
      this.emit();
    };
    ws.onmessage = (e) => {
      watch.heard();
      if (typeof e.data !== 'string' || e.data === 'pong') return;
      let msg: { k: 'open' | 'msg' | 'close'; id: string; data?: unknown };
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg.k === 'open') {
        const link = new PlayerLink(msg.id, ws);
        this.links.set(msg.id, link);
        this.attach(link);
      } else if (msg.k === 'msg') this.links.get(msg.id)?.deliver(msg.data);
      else {
        this.links.get(msg.id)?.closed();
        this.links.delete(msg.id);
      }
    };
    ws.onclose = (e) => lost(e.code);
  }

  private attach(conn: PlayerLink) {
    let clientId: string | null = null;
    conn.on('data', (raw) => {
      const msg = raw as ClientMsg;
      if (msg?.t === 'hello' && typeof msg.clientId === 'string') {
        clientId = msg.clientId;
        if (!this.join(msg.clientId, String(msg.name ?? ''))) {
          conn.send({ t: 'reject', reason: this.state.phase === 'lobby' ? 'This game is full' : 'This game has already started' } satisfies HostMsg);
          setTimeout(() => conn.close(), 500);
          return;
        }
        const old = this.conns.get(msg.clientId);
        if (old && old !== conn) old.close();
        this.conns.set(msg.clientId, conn);
        this.changed();
      } else if (msg?.t === 'action' && clientId && msg.action && typeof msg.action === 'object') {
        this.handle(clientId, msg.action);
      }
    });
    conn.on('close', () => {
      if (clientId && this.conns.get(clientId) === conn) {
        this.conns.delete(clientId);
        const seat = this.seatOf(clientId);
        if (seat !== null) this.seats[seat]!.online = false;
        this.changed();
      }
    });
  }

  private join(clientId: string, name: string): boolean {
    const existing = this.seatOf(clientId);
    if (existing !== null) {
      const s = this.seats[existing]!;
      s.online = true;
      s.isBot = false;
      return true;
    }
    if (this.state.phase !== 'lobby') return false;
    const empty = this.seats.findIndex((s) => s === null);
    if (empty < 0) return false;
    this.seats[empty] = { clientId, name: name.trim().slice(0, 16) || 'Player', isBot: false, online: true };
    return true;
  }

  private seatOf(clientId: string): number | null {
    const i = this.seats.findIndex((s) => s?.clientId === clientId);
    return i >= 0 ? i : null;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private changed() {
    for (const [clientId, conn] of this.conns) {
      if (conn.open) conn.send({ t: 'view', view: this.viewFor(clientId) } satisfies HostMsg);
    }
    this.persist();
    this.emit();
  }

  private persist() {
    try {
      const saved: Saved = { code: this.code, state: this.state, seats: this.seats, settings: this.settings, savedAt: Date.now() };
      localStorage.setItem(SAVE_KEYS[this.online ? 'table' : 'solo'], JSON.stringify(saved));
    } catch {
      /* storage unavailable: resume just won't work */
    }
  }

  destroy() {
    this.destroyed = true;
    this.clearTimers();
    this.socket?.close(1000, 'left');
    this.listeners.clear();
  }

  // ---------- actions ----------

  handle(clientId: string, action: Action) {
    const before = this.clockKey();
    const err = this.apply(clientId, action);
    if (err) this.errors.set(clientId, { id: ++this.seq, text: err });
    // a seat handed to a bot (or back) needs the clock rescheduled too, so the bot answers this turn
    if (this.clockKey() !== before || action.type === 'botify') this.pump();
    this.changed();
  }

  /** Changes whenever the clock needs rescheduling: a new turn, a new question, a new phase. */
  private clockKey() {
    const s = this.state;
    return `${s.phase}:${s.qIndex}:${s.turnsLeft}:${s.turn}`;
  }

  private apply(clientId: string, a: Action): string | null {
    const s = this.state;
    const seat = this.seatOf(clientId);
    const isHost = clientId === this.hostClientId;
    const lobby = s.phase === 'lobby';
    const inSeat = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < this.seats.length;
    switch (a.type) {
      case 'sit':
        if (!lobby || seat === null || !inSeat(a.seat)) return null;
        if (this.seats[a.seat]) return 'Seat taken';
        this.seats[a.seat] = this.seats[seat];
        this.seats[seat] = null;
        return null;
      case 'rename': {
        if (seat === null) return 'You are not seated';
        if (!lobby) return 'Names are locked once the game starts';
        const name = String(a.name ?? '').trim().slice(0, 16);
        if (!name) return 'Name can’t be empty';
        this.seats[seat]!.name = name;
        return null;
      }
      case 'addBot': {
        if (!isHost || !lobby) return 'Only the host can add bots';
        if (!inSeat(a.seat) || this.seats[a.seat]) return 'Seat taken';
        const used = new Set(this.seats.map((x) => x?.name));
        const free = BOT_NAMES.filter((n) => !used.has(n));
        const name = free.length ? free[randomInt(free.length)] : 'Bot';
        this.seats[a.seat] = { clientId: `bot-${a.seat}-${Date.now()}`, name, isBot: true, online: true };
        return null;
      }
      case 'removeSeat': {
        if (!isHost || !lobby || !inSeat(a.seat)) return null;
        const target = this.seats[a.seat];
        if (!target || target.clientId === this.hostClientId) return null;
        this.conns.get(target.clientId)?.close();
        this.conns.delete(target.clientId);
        this.seats[a.seat] = null;
        return null;
      }
      case 'botify': {
        if (!isHost || !inSeat(a.seat)) return null;
        const target = this.seats[a.seat];
        if (!target || target.clientId === this.hostClientId) return null;
        target.isBot = !target.isBot;
        target.online = true;
        return null;
      }
      case 'settings': {
        if (!isHost) return 'Only the host can change settings';
        const n = a.settings ?? {};
        const next = { ...this.settings };
        if (QUESTION_OPTIONS.includes(n.questions as number)) next.questions = n.questions!;
        if (SECONDS_OPTIONS.includes(n.seconds as number)) next.seconds = n.seconds!;
        if (['easy', 'normal', 'hard'].includes(n.difficulty as string)) next.difficulty = n.difficulty!;
        this.settings = next;
        return null;
      }
      case 'start': {
        if (!isHost || !lobby) return 'Only the host can start';
        const players = this.seats.filter((x): x is SeatInfo => x !== null);
        this.seats = players;
        this.state = newGame(players.length, pickQuestions(this.settings.questions, players.length), this.settings.seconds * 1000);
        startGame(this.state);
        return null;
      }
      case 'next':
        if (!isHost) return 'Waiting for the host';
        nextQuestion(s);
        return null;
      case 'newGame': {
        if (!isHost) return 'Waiting for the host';
        if (!this.online) {
          // a game against bots goes straight into a fresh one
          this.state = newGame(this.seats.length, pickQuestions(this.settings.questions, this.seats.length), this.settings.seconds * 1000);
          startGame(this.state);
          return null;
        }
        this.seats = [...this.seats, null, null, null, null].slice(0, MAX_PLAYERS);
        this.state = newGame(MAX_PLAYERS, [], this.settings.seconds * 1000);
        return null;
      }
      case 'answer': {
        if (seat === null) return 'You are not seated';
        const text = String(a.text ?? '').slice(0, 60);
        if (!text.trim()) return null;
        const r = submit(s, seat, text);
        if (!r.ok && r.why === 'turn') return null;
        this.feedback.set(clientId, { id: ++this.seq, ok: r.ok, why: r.ok ? undefined : r.why });
        return null;
      }
    }
    return null;
  }

  // ---------- clock: bots, the turn timer, and the pause between questions ----------

  private clearTimers() {
    for (const c of this.cancelTimers) c();
    this.cancelTimers = [];
  }

  private later(ms: number, fn: () => void) {
    this.cancelTimers.push(reliableTimeout(fn, Math.max(0, ms)));
  }

  /** Schedule whatever happens next on its own: a bot's answer, a turn running out, or the next question. */
  private pump() {
    this.clearTimers();
    this.nextAt = 0;
    const s = this.state;
    if (this.destroyed) return;
    const key = this.clockKey();
    const still = () => !this.destroyed && this.clockKey() === key;
    if (s.phase === 'reveal') {
      this.nextAt = Date.now() + REVEAL_MS;
      this.later(REVEAL_MS, () => {
        if (!still()) return;
        nextQuestion(this.state);
        this.pump();
        this.changed();
      });
      return;
    }
    if (s.phase !== 'playing') return;
    this.later(s.turnDeadline - Date.now(), () => {
      if (!still()) return;
      timeout(this.state);
      this.pump();
      this.changed();
    });
    const seat = s.turn;
    if (this.seats[seat]?.isBot) {
      const q = question(s);
      const plan = planTurn(q, new Set(s.said.map((x) => x.index)), this.settings.difficulty, s.turnMs);
      plan.slips.forEach((slip, k) => {
        this.later(plan.delay * (0.4 + 0.2 * k), () => {
          if (!still()) return;
          submit(this.state, seat, slip);
          this.changed();
        });
      });
      if (plan.answer) {
        const answer = plan.answer;
        this.later(plan.delay, () => {
          if (!still()) return;
          submit(this.state, seat, answer);
          this.pump();
          this.changed();
        });
      }
    }
  }

  // ---------- views ----------

  viewFor(clientId: string): PlayerView {
    const s = this.state;
    const you = this.seatOf(clientId);
    const lobby = s.phase === 'lobby';
    const q = lobby ? null : question(s);
    const showAll = s.phase === 'reveal' || s.phase === 'over';
    const ev = s.event;
    return {
      roomCode: this.code,
      online: this.online,
      you,
      isHost: clientId === this.hostClientId,
      seats: this.seats.map((x, i) =>
        x
          ? {
              name: x.name,
              isBot: x.isBot,
              standIn: x.isBot && !x.clientId.startsWith('bot-'),
              isHost: x.clientId === this.hostClientId,
              online: x.online,
              score: lobby ? 0 : s.scores[i] ?? 0,
              lives: lobby ? 0 : s.lives[i] ?? 0,
              toLife: lobby ? 0 : Math.max(0, (s.lifeAt[i] ?? 0) - (s.scores[i] ?? 0)),
              tiers: s.tiers[i] ?? { common: 0, uncommon: 0, rare: 0, legendary: 0 },
            }
          : null,
      ),
      phase: s.phase,
      qNumber: s.qIndex + 1,
      qTotal: s.questions.length,
      category: q?.category ?? '',
      prompt: q?.prompt ?? '',
      answerCount: q?.answers.length ?? 0,
      turn: s.turn,
      turnsLeft: s.turnsLeft,
      turnRemainingMs: s.phase === 'playing' ? Math.max(0, s.turnDeadline - Date.now()) : null,
      turnMs: s.turnMs,
      said: q ? s.said.map((x) => ({ seat: x.seat, name: q.answers[x.index].name, tier: x.tier, points: x.points })) : [],
      misses: s.misses,
      event: ev,
      eventAnswer: ev?.kind === 'answer' && q ? q.answers[ev.index]?.name ?? null : null,
      // the full list stays on the host until the question is over, so nobody can peek
      reveal:
        showAll && q
          ? q.answers
              .map((a, i) => ({ name: a.name, tier: tierIn(q, i), c: a.c, seat: s.said.find((x) => x.index === i)?.seat ?? null }))
              .sort((a, b) => b.c - a.c)
          : null,
      nextInMs: s.phase === 'reveal' && this.nextAt ? Math.max(0, this.nextAt - Date.now()) : null,
      feedback: this.feedback.get(clientId) ?? null,
      error: this.errors.get(clientId) ?? null,
      settings: this.settings,
    };
  }
}
