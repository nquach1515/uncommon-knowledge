import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { LIFE_EVERY } from '../game/engine';
import { Tier, TIER_LABEL, TIERS } from '../game/rarity';
import { Action, PlayerView, RevealAnswer, SeatView } from '../net/protocol';
import { Avatar, Feathers, Modal, Rules, TierBadge } from './common';
import { Confetti, Mood, Oddie } from './Oddie';
import * as sound from './sound';
import { reducedMotion } from './Tile';

type Props = {
  view: PlayerView;
  send: (a: Action) => void;
  onLeave: (keep?: boolean) => void;
  netState: string;
  netDetail: string;
};

const MISS_TEXT: Record<string, string> = {
  taken: 'Already said!',
  none: 'Not on the list',
  ambiguous: 'Be more specific',
};

/** What Oddie says about the latest answer. */
function bubbleFor(view: PlayerView): { text: string; tier?: Tier } | null {
  const ev = view.event;
  if (!ev) return null;
  const who = view.seats[ev.seat]?.name ?? 'Someone';
  if (ev.kind === 'timeout') return { text: ev.out ? `Time! ${who} is out of feathers.` : `Time! ${who} loses a feather.` };
  const said = view.eventAnswer ?? 'that';
  const line: Record<Tier, string> = {
    common: `${said}. Yawn… everyone says that.`,
    uncommon: `${said}? Ooh, interesting.`,
    rare: `Hoo! ${said} is a rare one.`,
    legendary: `${said}! UNCOMMON KNOWLEDGE!`,
  };
  return { text: line[ev.tier] + (ev.life ? ' +1 feather!' : ''), tier: ev.tier };
}

export function Game({ view, send, onLeave, netState, netDetail }: Props) {
  const [leaving, setLeaving] = useState(false);
  const [rules, setRules] = useState(false);
  const [muted, setMutedState] = useState(sound.isMuted());
  const myTurn = view.phase === 'playing' && view.you !== null && view.turn === view.you;
  const ev = view.event;

  // Oddie's mood: the latest event while it's fresh, otherwise thinking along with whoever's answering
  const [mood, setMood] = useState<{ mood: Mood; beat: number }>({ mood: 'idle', beat: 0 });
  const lastEvent = useRef(ev?.id ?? 0);
  useEffect(() => {
    if (!ev || ev.id === lastEvent.current) return;
    lastEvent.current = ev.id;
    if (ev.kind === 'answer') {
      sound.chime(ev.tier);
      setMood({ mood: ev.tier, beat: ev.id });
    } else {
      sound.buzz();
      setMood({ mood: 'timeout', beat: ev.id });
    }
    const t = setTimeout(() => setMood((m) => (m.beat === ev.id ? { mood: 'thinking', beat: ev.id } : m)), 2600);
    return () => clearTimeout(t);
  }, [ev]);

  // a miss anywhere: Oddie shakes its head
  const lastMiss = useRef(view.misses.at(-1)?.id ?? 0);
  useEffect(() => {
    const m = view.misses.at(-1);
    if (!m || m.id === lastMiss.current) return;
    lastMiss.current = m.id;
    setMood((cur) => (cur.mood === 'legendary' || cur.mood === 'rare' ? cur : { mood: 'miss', beat: m.id }));
  }, [view.misses]);

  // your turn: a chime
  const wasMyTurn = useRef(false);
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) sound.yourTurn();
    wasMyTurn.current = myTurn;
  }, [myTurn]);

  useEffect(() => {
    if (view.phase === 'over') sound.fanfare();
  }, [view.phase]);

  const bubble = bubbleFor(view);
  const turnSeat = view.seats[view.turn];
  const finished = view.phase === 'reveal' || view.phase === 'over';

  return (
    <div className="game">
      <header className="topbar">
        <button className="btn small ghost" onClick={() => setLeaving(true)}>
          ← Leave
        </button>
        <div className="round-chip">
          <span className="label">Round</span>
          <b>
            {view.qNumber}
            <span className="dim">/{view.qTotal}</span>
          </b>
        </div>
        <div className="row">
          <button className="btn small ghost icon-btn" aria-label="How to play" onClick={() => setRules(true)}>
            ?
          </button>
          <button
            className="btn small ghost icon-btn"
            aria-label={muted ? 'Unmute' : 'Mute'}
            onClick={() => {
              sound.setMuted(!muted);
              setMutedState(!muted);
            }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {netState !== 'online' && netDetail && <div className="net-banner">{netDetail}</div>}

      <Players view={view} send={send} />

      <main className="stage">
        {view.phase === 'over' ? (
          <Over view={view} send={send} onLeave={() => onLeave(false)} />
        ) : (
          <>
            <motion.section
              key={view.qNumber}
              className="qcard"
              initial={reducedMotion() ? false : { rotateX: -70, opacity: 0, y: -10 }}
              animate={{ rotateX: 0, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            >
              <div className="q-cat">{view.category}</div>
              <h2 className="q-prompt">{view.prompt}</h2>
              <div className="q-meta">
                <span>{view.answerCount} answers on the list</span>
                {view.phase === 'playing' && <span>· {view.turnsLeft} {view.turnsLeft === 1 ? 'turn' : 'turns'} left</span>}
              </div>
            </motion.section>

            {view.phase === 'playing' && <Clock view={view} mine={myTurn} />}

            <div className="owl-row">
              <Oddie mood={view.phase === 'reveal' ? 'idle' : mood.mood} beat={mood.beat} size={72} />
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={bubble?.text ?? `turn-${view.turn}-${view.phase}`}
                  className={`bubble ${bubble?.tier ?? ''}`}
                  initial={reducedMotion() ? false : { scale: 0.8, opacity: 0, x: -10 }}
                  animate={{ scale: 1, opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                >
                  {bubble && mood.beat === ev?.id && mood.mood !== 'thinking'
                    ? bubble.text
                    : view.phase === 'reveal'
                      ? 'Here’s everything on the list. How rare did you go?'
                      : myTurn
                        ? 'Your turn! Name one nobody’s said.'
                        : `${turnSeat?.name ?? 'Someone'} is thinking…`}
                </motion.div>
              </AnimatePresence>
              {ev?.kind === 'answer' && ev.tier === 'legendary' && mood.beat === ev.id && mood.mood === 'legendary' && <Confetti beat={ev.id} />}
            </div>

            {finished ? (
              <Reveal view={view} send={send} />
            ) : (
              <>
                <Board view={view} />
                <Misses view={view} />
              </>
            )}
          </>
        )}
      </main>

      {view.phase === 'playing' && <Dock view={view} send={send} myTurn={myTurn} />}

      <Modal open={leaving} onClose={() => setLeaving(false)}>
        <h2 className="serif">Leave the game?</h2>
        <p className="note">
          {view.isHost && view.online
            ? 'You’re the host, so the game pauses for everyone. You can resume it from the home screen.'
            : view.isHost
              ? 'You can resume it from the home screen.'
              : 'You can rejoin with the same link while the game is running.'}
        </p>
        <div className="modal-actions">
          <button className="btn" onClick={() => setLeaving(false)}>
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
    <div className="players">
      {view.seats.map((seat, i) =>
        seat ? <PlayerChip key={i} seat={seat} index={i} view={view} onBotify={() => send({ type: 'botify', seat: i })} /> : null,
      )}
    </div>
  );
}

function PlayerChip({ seat, index, view, onBotify }: { seat: SeatView; index: number; view: PlayerView; onBotify: () => void }) {
  const active = view.phase === 'playing' && view.turn === index;
  const out = seat.lives === 0;
  const progress = 1 - seat.toLife / LIFE_EVERY;
  return (
    <div className={`pchip p${index % 4} ${active ? 'active' : ''} ${out ? 'out' : ''}`}>
      {active && <motion.span layoutId="turn-glow" className="turn-glow" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
      <Avatar seat={seat} you={index === view.you} index={index} size={34} />
      <div className="pchip-text">
        <div className="pchip-name">
          {seat.name}
          {seat.isBot && <span className="tag">{seat.standIn ? 'Bot sub' : 'Bot'}</span>}
        </div>
        <div className="pchip-score">
          <AnimatedNumber value={seat.score} />
          {out ? <span className="tag">Out</span> : <Feathers lives={seat.lives} />}
        </div>
        <div className="life-bar" title={`${seat.toLife} points to the next feather`}>
          <motion.span animate={{ scaleX: Math.max(0, Math.min(1, progress)) }} transition={{ type: 'spring', stiffness: 200, damping: 26 }} />
        </div>
      </div>
      {view.isHost && !seat.isHost && (!seat.online || seat.standIn) && (
        <button className="btn small pchip-sub" onClick={onBotify}>
          {seat.standIn ? 'Hand back' : 'Bot sub'}
        </button>
      )}
    </div>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (reducedMotion() || shown === value) return setShown(value);
    const from = shown;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      setShown(Math.round(from + (value - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <b className="num">{shown}</b>;
}

/** The turn clock: a bar that drains, turning red near the end; ticks on your own turn. */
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
  return (
    <div className={`clock ${frac < 0.25 ? 'low' : ''}`}>
      <div className="clock-track">
        <span style={{ transform: `scaleX(${frac})` }} />
      </div>
      <b className="clock-secs">{secs}s</b>
    </div>
  );
}

function Board({ view }: { view: PlayerView }) {
  if (!view.said.length) return <div className="board empty">Answers land here</div>;
  return (
    <div className="board">
      <AnimatePresence initial={false}>
        {view.said.map((s) => (
          <motion.div
            key={s.name}
            className={`answer-tile ${s.tier} p${s.seat % 4}`}
            layout
            initial={reducedMotion() ? false : { y: -40, opacity: 0, scale: 0.7, rotate: -6 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
          >
            <span className="who" />
            <span className="ans">{s.name}</span>
            <span className="pts">
              <span className="gem" />+{s.points}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Misses({ view }: { view: PlayerView }) {
  const recent = view.misses.slice(-5);
  if (!recent.length) return null;
  return (
    <div className="misses">
      <AnimatePresence initial={false}>
        {recent.map((m) => (
          <motion.span key={m.id} className={`miss p${m.seat % 4}`} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} layout>
            <s>{m.text}</s>
            <em>{MISS_TEXT[m.why]}</em>
          </motion.span>
        ))}
      </AnimatePresence>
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
      // focus without scrolling the page under the phone's keyboard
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
        {out ? (
          <span>You’re out of feathers. Cheer the others on!</span>
        ) : (
          <span>
            Waiting for <b>{seat?.name ?? '…'}</b>. Think of a rare one for your turn…
          </span>
        )}
      </footer>
    );
  }
  return (
    <footer className="dock">
      <motion.form key={shake} className="answer-form" onSubmit={submit} animate={shake && !reducedMotion() ? { x: [0, -10, 10, -6, 6, 0] } : undefined} transition={{ duration: 0.35 }}>
        <input
          ref={input}
          className="input answer-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (note) setNote('');
          }}
          placeholder="Type your answer"
          maxLength={60}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="send"
          aria-label="Your answer"
        />
        <button className="btn primary" type="submit" disabled={!text.trim()}>
          Answer
        </button>
      </motion.form>
      <div className={`dock-note ${note ? 'bad' : ''}`}>{note || 'Wrong guesses only cost time. Keep trying!'}</div>
    </footer>
  );
}

function Reveal({ view, send }: { view: PlayerView; send: (a: Action) => void }) {
  const list = view.reveal ?? [];
  const [nextIn, setNextIn] = useState(view.nextInMs);
  useEffect(() => {
    if (view.nextInMs === null) return setNextIn(null);
    const end = Date.now() + view.nextInMs;
    const id = setInterval(() => setNextIn(Math.max(0, end - Date.now())), 250);
    return () => clearInterval(id);
  }, [view.nextInMs]);
  const byTier = (t: Tier) => list.filter((a) => a.tier === t);
  const last = view.qNumber >= view.qTotal || view.seats.every((s) => !s || s.lives === 0);
  return (
    <motion.section className="panel reveal" initial={reducedMotion() ? false : { y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <div className="reveal-head">
        <h3 className="serif">The full list</h3>
        {view.isHost ? (
          <button className="btn primary" onClick={() => send({ type: 'next' })}>
            {last ? 'Final scores' : 'Next round'}
            {nextIn !== null && <span className="dim-count">{Math.ceil(nextIn / 1000)}</span>}
          </button>
        ) : (
          <span className="note">{nextIn !== null ? `Next round in ${Math.ceil(nextIn / 1000)}s` : 'Waiting for the host'}</span>
        )}
      </div>
      <div className="reveal-cols">
        {[...TIERS].reverse().map((t) => (
          <div key={t} className={`reveal-col ${t}`}>
            <TierBadge tier={t} points />
            <div className="reveal-chips">
              {byTier(t).map((a) => (
                <RevealChip key={a.name} a={a} view={view} />
              ))}
              {!byTier(t).length && <span className="dim small">none</span>}
            </div>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

function RevealChip({ a, view }: { a: RevealAnswer; view: PlayerView }) {
  const said = a.seat !== null;
  return (
    <span className={`rchip ${said ? `said p${a.seat! % 4}` : ''}`} title={said ? `Said by ${view.seats[a.seat!]?.name}` : undefined}>
      {a.name}
    </span>
  );
}

function Over({ view, send, onLeave }: { view: PlayerView; send: (a: Action) => void; onLeave: () => void }) {
  const order = view.seats.map((_, i) => i).sort((a, b) => (view.seats[b]?.score ?? 0) - (view.seats[a]?.score ?? 0) || (view.seats[b]?.lives ?? 0) - (view.seats[a]?.lives ?? 0));
  const winner = view.seats[order[0]];
  const solo = view.seats.filter(Boolean).length === 1;
  const youWon = order[0] === view.you;
  return (
    <motion.section className="over" initial={reducedMotion() ? false : { scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
      <div className="over-owl">
        <Oddie mood="win" beat={1} size={96} />
        <Confetti beat={1} />
      </div>
      <h2 className="serif over-title">
        {solo ? `${winner?.score ?? 0} points` : youWon ? 'You win!' : `${winner?.name ?? 'Nobody'} wins!`}
      </h2>
      <p className="note">
        {solo
          ? winner?.lives
            ? `You kept ${winner.lives} ${winner.lives === 1 ? 'feather' : 'feathers'}.`
            : 'Out of feathers. Try for rarer answers next time!'
          : 'The rarest minds at the table.'}
      </p>
      <ol className="panel standings">
        {order.map((i, k) => {
          const seat = view.seats[i];
          if (!seat) return null;
          return (
            <motion.li key={i} initial={reducedMotion() ? false : { x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + k * 0.1 }}>
              <span className="place">{k + 1}</span>
              <Avatar seat={seat} you={i === view.you} index={i} size={36} />
              <div className="grow">
                <div className="nm">{seat.name}</div>
                <div className="tier-counts">
                  {TIERS.map((t) => (
                    <span key={t} className={`tcount ${t}`} title={TIER_LABEL[t]}>
                      <span className="gem" />
                      {seat.tiers[t]}
                    </span>
                  ))}
                </div>
              </div>
              <b className="final">{seat.score}</b>
            </motion.li>
          );
        })}
      </ol>
      <div className="over-actions">
        <button className="btn" onClick={onLeave}>
          Home
        </button>
        {view.isHost ? (
          <button className="btn primary big" onClick={() => send({ type: 'newGame' })}>
            Play again
          </button>
        ) : (
          <span className="note">Waiting for the host…</span>
        )}
      </div>
    </motion.section>
  );
}
