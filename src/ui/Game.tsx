import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { LIFE_EVERY } from '../game/engine';
import { Tier, TIER_LABEL, TIER_POINTS, TIERS } from '../game/rarity';
import { Action, PlayerView, RevealAnswer, SeatView } from '../net/protocol';
import { Avatar, Hearts, Modal, Rules, Stamp } from './common';
import { Mood, Mascot } from './Mascot';
import { CategoryIcon, OreBlock } from './icons';
import * as sound from './sound';
import { pad, reducedMotion } from './util';

type Props = {
  view: PlayerView;
  send: (a: Action) => void;
  onLeave: (keep?: boolean) => void;
  netState: string;
  netDetail: string;
};

/** where the block bits fly when a legendary lands */
const BITS = Array.from({ length: 10 }, (_, k) => [Math.cos((k / 10) * Math.PI * 2) * 150, Math.sin((k / 10) * Math.PI * 2) * 110] as [number, number]);

const MISS_TEXT: Record<string, string> = {
  taken: 'already taken',
  none: 'not on the list',
  ambiguous: 'be more specific',
};

/** What Cobble says about the latest answer. */
function noteFor(view: PlayerView): { text: string; tier?: Tier } | null {
  const ev = view.event;
  if (!ev) return null;
  const who = view.seats[ev.seat]?.name ?? 'Someone';
  if (ev.kind === 'timeout') return { text: ev.out ? `Time! ${who} is out of hearts.` : `Time! ${who} loses a heart.` };
  const said = view.eventAnswer ?? 'that';
  const line: Record<Tier, string> = {
    common: `${said}. Everyone's got one of those.`,
    uncommon: `${said}? Nice find.`,
    rare: `Hoo! ${said} is a rare find.`,
    legendary: `${said}! Hardly anyone digs that deep.`,
  };
  return { text: line[ev.tier] + (ev.life ? ' +1 heart!' : ''), tier: ev.tier };
}

export function Game({ view, send, onLeave, netState, netDetail }: Props) {
  const [leaving, setLeaving] = useState(false);
  const [rules, setRules] = useState(false);
  const [muted, setMutedState] = useState(sound.isMuted());
  const myTurn = view.phase === 'playing' && view.you !== null && view.turn === view.you;
  const ev = view.event;

  const [mood, setMood] = useState<{ mood: Mood; beat: number }>({ mood: 'idle', beat: 0 });
  const [legend, setLegend] = useState<{ id: number; name: string } | null>(null);
  const lastEvent = useRef(ev?.id ?? 0);
  useEffect(() => {
    if (!ev || ev.id === lastEvent.current) return;
    lastEvent.current = ev.id;
    if (ev.kind === 'answer') {
      sound.chime(ev.tier);
      setMood({ mood: ev.tier, beat: ev.id });
      if (ev.tier === 'legendary') {
        setLegend({ id: ev.id, name: view.eventAnswer ?? '' });
        setTimeout(() => setLegend((l) => (l?.id === ev.id ? null : l)), 2400);
      }
    } else {
      sound.buzz();
      setMood({ mood: 'timeout', beat: ev.id });
    }
    const t = setTimeout(() => setMood((m) => (m.beat === ev.id ? { mood: 'thinking', beat: ev.id } : m)), 2800);
    return () => clearTimeout(t);
  }, [ev, view.eventAnswer]);

  const lastMiss = useRef(view.misses.at(-1)?.id ?? 0);
  useEffect(() => {
    const m = view.misses.at(-1);
    if (!m || m.id === lastMiss.current) return;
    lastMiss.current = m.id;
    setMood((cur) => (cur.mood === 'legendary' || cur.mood === 'rare' ? cur : { mood: 'miss', beat: m.id }));
  }, [view.misses]);

  const wasMyTurn = useRef(false);
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) sound.yourTurn();
    wasMyTurn.current = myTurn;
  }, [myTurn]);

  useEffect(() => {
    if (view.phase === 'over') sound.fanfare();
  }, [view.phase]);

  const note = noteFor(view);
  const turnSeat = view.seats[view.turn];
  const finished = view.phase === 'reveal' || view.phase === 'over';
  const fresh = note && mood.beat === ev?.id && mood.mood !== 'thinking';
  const marginNote = fresh
    ? note.text
    : view.phase === 'over'
      ? 'GG! What a run.'
      : view.phase === 'reveal'
        ? 'The whole list. How deep did you dig?'
        : myTurn
          ? 'Your turn. Name something nobody has.'
          : `${turnSeat?.name ?? 'Someone'} is thinking…`;

  return (
    <div className="game">
      <header className="running-head">
        <button className="btn small ghost" onClick={() => setLeaving(true)}>
          ← Leave
        </button>
        <span className="folio">
          Round {view.qNumber} <span className="of">of {view.qTotal}</span>
        </span>
        <span className="row">
          <button className="btn small ghost icon" aria-label="How to play" onClick={() => setRules(true)}>
            ?
          </button>
          <button
            className="btn small ghost icon"
            aria-label={muted ? 'Unmute' : 'Mute'}
            onClick={() => {
              sound.setMuted(!muted);
              setMutedState(!muted);
            }}
          >
            {muted ? 'Sound off' : 'Sound on'}
          </button>
        </span>
      </header>

      {netState !== 'online' && netDetail && <div className="net-note">{netDetail}</div>}

      <div className={`game-body ${view.phase}`}>
        <Players view={view} send={send} />

        {view.phase === 'over' ? (
          <Report view={view} send={send} onLeave={() => onLeave(false)} />
        ) : (
          <section className="entry panel" key={view.qNumber}>
            <motion.div initial={reducedMotion() ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
              <div className="q-head">
                <span className="q-slot slot">
                  <CategoryIcon category={view.category} size={28} />
                </span>
                <div className="eyebrow">
                  Round {view.qNumber} · {view.category}
                </div>
              </div>
              <h2 className="prompt">{view.prompt}</h2>
              <div className="meta">
                {view.answerCount} answers on the list
                {view.phase === 'playing' && (
                  <>
                    {' · '}
                    {view.turnsLeft} {view.turnsLeft === 1 ? 'turn' : 'turns'} left
                  </>
                )}
              </div>
            </motion.div>
            {view.phase === 'playing' && <Clock view={view} mine={myTurn} />}
          </section>
        )}

        <aside className="margin-mascot">
          <Mascot mood={view.phase === 'over' ? 'win' : view.phase === 'reveal' ? 'idle' : mood.mood} beat={view.phase === 'over' ? 1 : mood.beat} size={84} />
          <AnimatePresence mode="wait">
            <motion.p
              key={marginNote}
              className={`margin-note ${fresh ? note?.tier ?? 'timeout' : ''}`}
              initial={reducedMotion() ? false : { opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {marginNote}
            </motion.p>
          </AnimatePresence>
        </aside>

        {view.phase !== 'over' && <section className="log panel">{finished ? <Checklist view={view} send={send} /> : <Ledger view={view} />}</section>}
      </div>

      {view.phase === 'playing' && <Dock view={view} send={send} myTurn={myTurn} />}

      <AnimatePresence>
        {legend && (
          <motion.div className="legend-overlay" key={legend.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <motion.div
              className="legend-stamp"
              initial={reducedMotion() ? false : { scale: 2.6, rotate: -18, opacity: 0 }}
              animate={{ scale: 1, rotate: -7, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 700, damping: 26 }}
            >
              {!reducedMotion() &&
                BITS.map(([x, y], k) => (
                  <motion.span key={k} className="bit" initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x, y, opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
                ))}
              <OreBlock tier="legendary" size={44} />
              <span className="ls-top">Legendary · +{TIER_POINTS.legendary}</span>
              <span className="ls-main">Struck Gold!</span>
              <span className="ls-name">{legend.name}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={leaving} onClose={() => setLeaving(false)}>
        <h2>Leave the game?</h2>
        <p className="aside">
          {view.isHost && view.online
            ? "You're the host, so the game pauses for everyone. You can resume it from the title screen."
            : view.isHost
              ? 'You can resume it from the title screen.'
              : 'You can rejoin with the same link while the game is running.'}
        </p>
        <div className="modal-actions">
          <button className="btn ghost" onClick={() => setLeaving(false)}>
            Stay
          </button>
          <button className="btn primary" onClick={() => onLeave(true)}>
            Leave
          </button>
        </div>
      </Modal>
      <Modal open={rules} onClose={() => setRules(false)} wide>
        <Rules />
        <div className="modal-actions">
          <button className="btn primary" onClick={() => setRules(false)}>
            Got it
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Players({ view, send }: { view: PlayerView; send: (a: Action) => void }) {
  return (
    <section className="players panel" aria-label="Players">
      {view.seats.map((seat, i) => (seat ? <PlayerLine key={i} seat={seat} index={i} view={view} onBotify={() => send({ type: 'botify', seat: i })} /> : null))}
    </section>
  );
}

function PlayerLine({ seat, index, view, onBotify }: { seat: SeatView; index: number; view: PlayerView; onBotify: () => void }) {
  const active = view.phase === 'playing' && view.turn === index;
  const out = seat.lives === 0;
  const progress = Math.max(0, Math.min(1, 1 - seat.toLife / LIFE_EVERY));
  return (
    <div className={`player s${index % 4} ${active ? 'active' : ''} ${out ? 'out' : ''}`}>
      {active && <motion.span layoutId="turn-mark" className="turn-mark" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
      <Avatar seat={seat} you={index === view.you} index={index} size={26} />
      <div className="player-text">
        <div className="player-name">
          {seat.name}
          {seat.isBot && <span className="role"> {seat.standIn ? 'sub' : 'bot'}</span>}
        </div>
        <div className="player-sub">{out ? <span className="role">out</span> : <Hearts lives={seat.lives} />}</div>
      </div>
      <div className="player-score">
        <AnimatedNumber value={seat.score} />
        <span className="life-rule" title={`${seat.toLife} points to the next heart`}>
          <motion.span animate={{ scaleX: progress }} transition={{ type: 'spring', stiffness: 200, damping: 26 }} />
        </span>
      </div>
      {view.isHost && !seat.isHost && (!seat.online || seat.standIn) && (
        <button className="btn small sub-btn" onClick={onBotify}>
          {seat.standIn ? 'Hand back' : 'Bot sub'}
        </button>
      )}
    </div>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reducedMotion()) return setShown(value);
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      const v = Math.round(a + (value - a) * (1 - (1 - k) ** 3));
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <b className="num">{shown}</b>;
}

/** The turn clock: a bar that runs down in steps, with the seconds. Ticks on your own turn. */
function Clock({ view, mine }: { view: PlayerView; mine: boolean }) {
  const deadline = useMemo(() => Date.now() + (view.turnRemainingMs ?? 0), [view.turnRemainingMs, view.turn, view.turnsLeft, view.qNumber]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, deadline - now);
  const secs = Math.ceil(left / 1000);
  const lastTick = useRef(0);
  useEffect(() => {
    if (mine && secs <= 5 && secs > 0 && secs !== lastTick.current) sound.tick();
    lastTick.current = secs;
  }, [secs, mine]);
  const frac = view.turnMs ? left / view.turnMs : 0;
  const seat = view.seats[view.turn];
  return (
    <div className={`clock s${view.turn % 4} ${frac < 0.25 ? 'low' : ''}`}>
      <span className="clock-who">{mine ? 'Your turn' : seat?.name}</span>
      <span className="clock-line">
        <span style={{ transform: `scaleX(${frac})` }} />
      </span>
      <b className="clock-secs">{pad(secs)}</b>
    </div>
  );
}

/** This round's answers, numbered in order, with struck-out misses below. */
function Ledger({ view }: { view: PlayerView }) {
  const misses = view.misses.slice(-4);
  return (
    <div className="ledger">
      <div className="ledger-head">
        <span>#</span>
        <span>Answer</span>
        <span className="r">Rarity</span>
      </div>
      {!view.said.length && <div className="ledger-empty">Nothing yet. Be the first.</div>}
      <ol>
        <AnimatePresence initial={false}>
          {view.said.map((s) => (
            <motion.li key={s.name} className={`sighting ${s.tier}`} initial={reducedMotion() ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
              <span className="no">
                <OreBlock tier={s.tier} size={28} />
              </span>
              <span className="what">
                {s.name}
                <span className={`by s${s.seat % 4}`}>{view.seats[s.seat]?.name}</span>
              </span>
              <motion.span
                className="stamp-slot"
                initial={reducedMotion() ? false : { scale: 2, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: -3, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 600, damping: 24, delay: 0.15 }}
              >
                <Stamp tier={s.tier} points />
              </motion.span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {misses.length > 0 && (
        <ul className="struck">
          <AnimatePresence initial={false}>
            {misses.map((m) => (
              <motion.li key={m.id} className={`s${m.seat % 4}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <s>{m.text}</s> <em>{MISS_TEXT[m.why]}</em>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

function Dock({ view, send, myTurn }: { view: PlayerView; send: (a: Action) => void; myTurn: boolean }) {
  const [text, setText] = useState('');
  const [shake, setShake] = useState(0);
  const [note, setNote] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const lastFeedback = useRef(view.feedback?.id ?? 0);

  useEffect(() => {
    if (myTurn) {
      setText('');
      setNote('');
      input.current?.focus({ preventScroll: true });
    }
  }, [myTurn, view.turnsLeft]);

  useEffect(() => {
    const f = view.feedback;
    if (!f || f.id === lastFeedback.current) return;
    lastFeedback.current = f.id;
    if (f.ok) {
      setText('');
      setNote('');
    } else {
      sound.nope();
      setShake((k) => k + 1);
      setNote(MISS_TEXT[f.why ?? 'none']);
      input.current?.select();
    }
  }, [view.feedback]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !myTurn) return;
    send({ type: 'answer', text });
  };

  if (!myTurn) {
    const seat = view.seats[view.turn];
    const out = view.you !== null && view.seats[view.you]?.lives === 0;
    return (
      <footer className="dock waiting">
        {out ? <span>You're out of hearts. Watch the others dig deeper.</span> : <span>Waiting on {seat?.name ?? '…'}. Think of a rare one for your turn.</span>}
      </footer>
    );
  }
  return (
    <footer className="dock">
      <motion.form key={shake} className="answer-form" onSubmit={submit} animate={shake && !reducedMotion() ? { x: [0, -8, 8, -5, 5, 0] } : undefined} transition={{ duration: 0.35 }}>
        <label className="answer-label" htmlFor="answer">
          Answer
        </label>
        <input
          id="answer"
          ref={input}
          className="answer-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (note) setNote('');
          }}
          placeholder="type an answer"
          maxLength={60}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="send"
        />
        <button className="btn primary" type="submit" disabled={!text.trim()}>
          Mine it
        </button>
      </motion.form>
      <div className={`dock-note ${note ? 'bad' : ''}`}>{note ? `Nope: ${note}.` : 'Wrong guesses only cost time.'}</div>
    </footer>
  );
}

/** After a round: every answer, rarest first, with a tick and initials by everything that was said. */
function Checklist({ view, send }: { view: PlayerView; send: (a: Action) => void }) {
  const list = view.reveal ?? [];
  const [nextIn, setNextIn] = useState(view.nextInMs);
  useEffect(() => {
    if (view.nextInMs === null) return setNextIn(null);
    const end = Date.now() + view.nextInMs;
    const id = setInterval(() => setNextIn(Math.max(0, end - Date.now())), 250);
    return () => clearInterval(id);
  }, [view.nextInMs]);
  const last = view.qNumber >= view.qTotal || view.seats.every((s) => !s || s.lives === 0);
  return (
    <motion.div className="checklist" initial={reducedMotion() ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <div className="checklist-head">
        <div className="eyebrow">Every answer</div>
        {view.isHost ? (
          <button className="btn primary" onClick={() => send({ type: 'next' })}>
            {last ? 'Results' : 'Next round'} →{nextIn !== null && <span className="countdown">{Math.ceil(nextIn / 1000)}</span>}
          </button>
        ) : (
          <span className="aside">{nextIn !== null ? `Next round in ${Math.ceil(nextIn / 1000)}s` : 'Waiting for the host'}</span>
        )}
      </div>
      {[...TIERS].reverse().map((t) => (
        <CheckGroup key={t} tier={t} items={list.filter((a) => a.tier === t)} view={view} />
      ))}
    </motion.div>
  );
}

/** Long tiers (28 legendary biomes) show what was said plus the first few, with the rest a tap away. */
const SHORT = 18;
function CheckGroup({ tier, items, view }: { tier: Tier; items: RevealAnswer[]; view: PlayerView }) {
  const [all, setAll] = useState(false);
  const shown = all || items.length <= SHORT + 4 ? items : [...items.filter((a) => a.seat !== null), ...items.filter((a) => a.seat === null)].slice(0, SHORT);
  return (
    <div className="check-group">
      <div className="check-title">
        <Stamp tier={tier} points />
        <span className="count">{items.length}</span>
      </div>
      <ul className="checks">
        {shown.map((a) => (
          <CheckItem key={a.name} a={a} view={view} />
        ))}
      </ul>
      {shown.length < items.length && (
        <button className="link more" onClick={() => setAll(true)}>
          and {items.length - shown.length} more
        </button>
      )}
    </div>
  );
}

function CheckItem({ a, view }: { a: RevealAnswer; view: PlayerView }) {
  const said = a.seat !== null;
  return (
    <li className={said ? `ticked s${a.seat! % 4}` : ''}>
      <span className="box">{said ? '✓' : ''}</span>
      <span className="nm">{a.name}</span>
      {said && <span className="initial">{view.seats[a.seat!]?.name.slice(0, 1)}</span>}
    </li>
  );
}

function Report({ view, send, onLeave }: { view: PlayerView; send: (a: Action) => void; onLeave: () => void }) {
  const order = view.seats
    .map((_, i) => i)
    .filter((i) => view.seats[i])
    .sort((a, b) => view.seats[b]!.score - view.seats[a]!.score || view.seats[b]!.lives - view.seats[a]!.lives);
  const winner = view.seats[order[0]];
  const solo = order.length === 1;
  const youWon = order[0] === view.you;
  return (
    <section className="report panel">
      <div className="eyebrow">Results</div>
      <motion.h2 className="report-title" initial={reducedMotion() ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {solo ? (
          <>
            {winner?.score ?? 0} <em>points</em>
          </>
        ) : youWon ? (
          <>
            You <em>win.</em>
          </>
        ) : (
          <>
            {winner?.name ?? 'Nobody'} <em>wins.</em>
          </>
        )}
      </motion.h2>
      <p className="aside">
        {solo
          ? winner?.lives
            ? `You made it with ${winner.lives} ${winner.lives === 1 ? 'heart' : 'hearts'} left.`
            : 'Out of hearts. Dig rarer next time.'
          : 'Ranked by points, with every answer by rarity.'}
      </p>
      <table className="report-table">
        <thead>
          <tr>
            <th />
            <th>Player</th>
            {TIERS.map((t) => (
              <th key={t} className={`t ${t}`} title={TIER_LABEL[t]}>
                {TIER_LABEL[t].slice(0, 1)}
              </th>
            ))}
            <th className="r">Pts</th>
          </tr>
        </thead>
        <tbody>
          {order.map((i, k) => {
            const seat = view.seats[i]!;
            return (
              <motion.tr key={i} initial={reducedMotion() ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + k * 0.1 }}>
                <td className="place">{k + 1}</td>
                <td>
                  <span className="report-name">
                    <Avatar seat={seat} you={i === view.you} index={i} size={24} />
                    {seat.name}
                  </span>
                </td>
                {TIERS.map((t) => (
                  <td key={t} className={`t ${t}`}>
                    {seat.tiers[t]}
                  </td>
                ))}
                <td className="r final">{seat.score}</td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
      <div className="report-actions">
        <button className="btn ghost" onClick={onLeave}>
          Title screen
        </button>
        {view.isHost ? (
          <button className="btn primary" onClick={() => send({ type: 'newGame' })}>
            Play again →
          </button>
        ) : (
          <span className="aside">Waiting for the host…</span>
        )}
      </div>
    </section>
  );
}
