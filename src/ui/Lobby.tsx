import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Action, PlayerView, QUESTION_OPTIONS, SECONDS_OPTIONS } from '../net/protocol';
import { inviteLink } from '../net/site';
import { Avatar, Seg, SHARE_INVITES, shareInvite } from './common';
import { reducedMotion } from './util';

export function Lobby({ view, send, onLeave, netState, netDetail }: { view: PlayerView; send: (a: Action) => void; onLeave: () => void; netState: string; netDetail: string }) {
  const [shared, setShared] = useState('');
  const [editing, setEditing] = useState(false);
  const me = view.you !== null ? view.seats[view.you] : null;
  const [name, setName] = useState(me?.name ?? '');
  const seated = view.seats.filter(Boolean).length;
  const url = inviteLink(view.roomCode);
  const s = view.settings;

  const invite = async () => {
    const r = await shareInvite(view.roomCode, url);
    if (r === 'copied') {
      setShared('Link copied');
      setTimeout(() => setShared(''), 2000);
    }
  };

  return (
    <div className="lobby">
      <div className="lobby-inner">
        <header className="lobby-head">
          <div className="eyebrow">Expedition roster</div>
          <div className="code-line">
            <span>Game</span>
            <motion.span
              className="code-stamp"
              initial={reducedMotion() ? false : { scale: 1.8, opacity: 0, rotate: -12 }}
              animate={{ scale: 1, opacity: 1, rotate: -4 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22, delay: 0.1 }}
            >
              {view.roomCode}
            </motion.span>
          </div>
          <div className="invite-row">
            <button className="btn primary" onClick={invite}>
              {SHARE_INVITES ? 'Invite friends' : 'Copy invite link'}
            </button>
            <AnimatePresence>
              {shared && (
                <motion.span className="aside" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {shared}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          {netState !== 'online' && netDetail && <div className="err">{netDetail}</div>}
        </header>

        <section className="roster">
          <div className="ledger-head">
            <span>No.</span>
            <span>Member</span>
            <span className="r">
              {seated}/4
            </span>
          </div>
          <ol>
            {view.seats.map((seat, i) => (
              <li key={i} className={`roster-row ${seat ? '' : 'open'}`}>
                <span className="no">{String(i + 1).padStart(2, '0')}</span>
                {seat ? (
                  <>
                    <Avatar seat={seat} you={i === view.you} index={i} size={30} />
                    <div className="who">
                      {i === view.you && editing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            send({ type: 'rename', name });
                            setEditing(false);
                          }}
                        >
                          <input className="inline-input" autoFocus value={name} maxLength={16} onChange={(e) => setName(e.target.value)} onBlur={() => setEditing(false)} />
                        </form>
                      ) : (
                        <button className="nm" onClick={() => i === view.you && setEditing(true)} disabled={i !== view.you} title={i === view.you ? 'Change your name' : undefined}>
                          {seat.name}
                          {i === view.you && <span className="edit"> ✎</span>}
                        </button>
                      )}
                      <span className="role">
                        {[seat.isHost && 'host', seat.isBot && 'bot', i === view.you && 'you', !seat.online && 'away'].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    {view.isHost && !seat.isHost && (
                      <button className="btn small ghost" onClick={() => send({ type: 'removeSeat', seat: i })}>
                        Remove
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <span className="blank-mark" />
                    <div className="who">
                      <span className="nm dim">open seat</span>
                    </div>
                    {view.isHost && (
                      <button className="btn small" onClick={() => send({ type: 'addBot', seat: i })}>
                        + Bot
                      </button>
                    )}
                    {!view.isHost && view.you !== null && (
                      <button className="btn small ghost" onClick={() => send({ type: 'sit', seat: i })}>
                        Sit here
                      </button>
                    )}
                  </>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="terms">
          <div className="eyebrow">Terms of the expedition</div>
          <div className="field">
            <span className="field-label">Rounds</span>
            <Seg value={s.questions} disabled={!view.isHost} options={QUESTION_OPTIONS.map((n) => [n, String(n)] as [number, string])} onChange={(questions) => send({ type: 'settings', settings: { questions } })} />
          </div>
          <div className="field">
            <span className="field-label">Timer</span>
            <Seg value={s.seconds} disabled={!view.isHost} options={SECONDS_OPTIONS.map((n) => [n, `${n}s`] as [number, string])} onChange={(seconds) => send({ type: 'settings', settings: { seconds } })} />
          </div>
          <div className="field">
            <span className="field-label">Bots' wits</span>
            <Seg
              value={s.difficulty}
              disabled={!view.isHost}
              options={[
                ['easy', 'dim'],
                ['normal', 'keen'],
                ['hard', 'brilliant'],
              ]}
              onChange={(difficulty) => send({ type: 'settings', settings: { difficulty } })}
            />
          </div>
          <p className="aside">Run out of time and you lose a feather. Wrong guesses only cost time.</p>
        </section>

        <footer className="lobby-actions">
          <button className="btn ghost" onClick={onLeave}>
            ← Leave
          </button>
          {view.isHost ? (
            <button className="btn primary" onClick={() => send({ type: 'start' })}>
              {seated < 2 ? 'Set out alone →' : `Set out, ${seated} of us →`}
            </button>
          ) : (
            <span className="aside">Waiting for the host to set out…</span>
          )}
          {view.error && <div className="err">{view.error.text}</div>}
        </footer>
      </div>
    </div>
  );
}
