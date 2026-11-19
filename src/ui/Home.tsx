import { motion } from 'framer-motion';
import { ReactNode, useState } from 'react';
import type { Difficulty } from '../game/bot';
import type { Tier } from '../game/rarity';
import { loadSavedHost } from '../net/host';
import { DEFAULT_SETTINGS, QUESTION_OPTIONS, SECONDS_OPTIONS } from '../net/protocol';
import { StartMode } from './App';
import { Modal, Rules, Seg } from './common';
import { Oddie } from './Oddie';
import { LetterTile, reducedMotion } from './Tile';

function savedName(): string {
  try {
    return localStorage.getItem('uk-name') ?? '';
  } catch {
    return '';
  }
}

function prefs<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

/** The title's letters run from common to legendary and back, like a shelf of mixed-up books. */
const TITLE_TIERS: Tier[] = ['common', 'uncommon', 'rare', 'legendary', 'rare', 'uncommon'];
type Choice = 'solo' | 'host' | 'join';

export function Home({ onStart }: { onStart: (mode: StartMode, name: string) => void }) {
  const [name, setName] = useState(savedName);
  const invite = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';
  const invited = /^[A-Z]{4}$/.test(invite);
  const [code, setCode] = useState(invited ? invite : '');
  const [solo, setSolo] = useState(() =>
    prefs('uk-solo', { bots: 2, difficulty: 'normal' as Difficulty, questions: DEFAULT_SETTINGS.questions, seconds: DEFAULT_SETTINGS.seconds }),
  );
  const [choice, setChoice] = useState<Choice>(invited ? 'join' : 'solo');
  const [rules, setRules] = useState(false);
  const saved = loadSavedHost();
  const savedSolo = loadSavedHost('solo');
  const go = (mode: StartMode) => {
    const n = name.trim().slice(0, 16) || 'Player';
    try {
      localStorage.setItem('uk-name', n);
      localStorage.setItem('uk-solo', JSON.stringify(solo));
    } catch {
      /* ignore */
    }
    onStart(mode, n);
  };
  const setSoloPref = (p: Partial<typeof solo>) => setSolo({ ...solo, ...p });

  return (
    <div className="home">
      <div className="home-inner">
        <section className="hero">
          <div className="hero-top">
            <h1 className="title-shelves" aria-label="Uncommon Knowledge">
              {['UNCOMMON', 'KNOWLEDGE'].map((word, w) => (
                <div key={word} className="title-shelf">
                  <div className="title-row">
                    {word.split('').map((ch, k) => (
                      <TitleLetter key={k} ch={ch} tier={TITLE_TIERS[(k + w * 2) % TITLE_TIERS.length]} delay={0.08 + 0.05 * (k + w * 8)} tilt={((k * 7 + w * 3) % 5) - 2} />
                    ))}
                  </div>
                </div>
              ))}
            </h1>
            <motion.div
              className="hero-owl"
              initial={reducedMotion() ? false : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.9, type: 'spring', stiffness: 300, damping: 16 }}
            >
              <Oddie mood="idle" beat={0} size={matchMedia("(min-width: 900px)").matches ? 96 : 78} />
            </motion.div>
          </div>
          <p className="tagline">
            Everyone knows <i>that</i>. Do you know <b>this</b>? Take turns naming answers. The rarer yours, the more it scores.
          </p>
          <label className="card-name">
            <span className="card-top">
              <b>Library card</b>
              <span>Borrower</span>
            </span>
            <input className="card-input" value={name} maxLength={16} placeholder="Your name" onChange={(e) => setName(e.target.value)} />
          </label>
        </section>

        <section className="choices">
          {invited && (
            <motion.div className="invite-banner" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              <span>You're invited to game</span>
              <b>{invite}</b>
            </motion.div>
          )}
          <div className="choice-grid" role="tablist">
            <ChoiceTile on={choice === 'solo'} onClick={() => setChoice('solo')} title="Play" sub="Solo or bots" delay={0.35} icon={<BotIcon />} />
            <ChoiceTile on={choice === 'host'} onClick={() => setChoice('host')} title="Host" sub="Invite friends" delay={0.42} icon={<HostIcon />} />
            <ChoiceTile on={choice === 'join'} onClick={() => setChoice('join')} title="Join" sub="With a code" delay={0.49} icon={<KeyIcon />} />
          </div>

          <motion.div
            key={choice}
            className="panel choice-sheet"
            initial={reducedMotion() ? false : { y: 14, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {choice === 'solo' && (
              <>
                <div className="opt-row">
                  <span className="label">Bots</span>
                  <Seg value={solo.bots} options={[[0, 'None'], [1, '1'], [2, '2'], [3, '3']]} onChange={(bots) => setSoloPref({ bots })} />
                </div>
                {solo.bots > 0 && (
                  <div className="opt-row">
                    <span className="label">Level</span>
                    <Seg
                      value={solo.difficulty}
                      options={[
                        ['easy', 'Easy'],
                        ['normal', 'Normal'],
                        ['hard', 'Brainy'],
                      ]}
                      onChange={(difficulty) => setSoloPref({ difficulty })}
                    />
                  </div>
                )}
                <div className="opt-row">
                  <span className="label">Rounds</span>
                  <Seg value={solo.questions} options={QUESTION_OPTIONS.map((n) => [n, String(n)] as [number, string])} onChange={(questions) => setSoloPref({ questions })} />
                </div>
                <div className="opt-row">
                  <span className="label">Timer</span>
                  <Seg value={solo.seconds} options={SECONDS_OPTIONS.map((n) => [n, `${n}s`] as [number, string])} onChange={(seconds) => setSoloPref({ seconds })} />
                </div>
                {solo.bots === 0 && <p className="sheet-note">Just you against the clock: three answers a round. How long can you keep your feathers?</p>}
                <div className="sheet-actions">
                  {savedSolo && (
                    <button className="btn" onClick={() => go({ kind: 'resumeSolo' })}>
                      Resume your game
                    </button>
                  )}
                  <button
                    className="btn primary big"
                    onClick={() =>
                      go({ kind: 'practice', bots: solo.bots, settings: { difficulty: solo.difficulty, questions: solo.questions, seconds: solo.seconds } })
                    }
                  >
                    Start
                  </button>
                </div>
              </>
            )}
            {choice === 'host' && (
              <>
                <p className="sheet-note">Open a game, then send the link. Up to four players. Empty seats can be bots, and you set the rounds and timer before you start.</p>
                <div className="sheet-actions">
                  {saved && (
                    <button className="btn" onClick={() => go({ kind: 'resume' })}>
                      Resume game {saved.code}
                    </button>
                  )}
                  <button className="btn primary big" onClick={() => go({ kind: 'host' })}>
                    Open a game
                  </button>
                </div>
              </>
            )}
            {choice === 'join' && (
              <>
                <p className="sheet-note">Type the four letters your host shared.</p>
                <input
                  className="input code"
                  value={code}
                  maxLength={4}
                  placeholder="CODE"
                  aria-label="Game code"
                  autoCapitalize="characters"
                  autoComplete="off"
                  onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && code.length === 4 && go({ kind: 'join', code })}
                />
                <div className="sheet-actions">
                  <button className="btn primary big" disabled={code.length !== 4} onClick={() => go({ kind: 'join', code })}>
                    Join game
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </section>
      </div>
      <div className="foot">
        <button className="link" onClick={() => setRules(true)}>
          How to play
        </button>
        <a className="link" href="/privacy.html">
          Privacy
        </a>
        <span className="version">
          v{__APP_VERSION__} · {__BUILD_SHA__}
        </span>
      </div>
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

function TitleLetter({ ch, tier, delay, tilt }: { ch: string; tier: Tier; delay: number; tilt: number }) {
  return (
    <motion.div
      className="title-letter"
      initial={reducedMotion() ? false : { y: -120, opacity: 0, rotate: tilt * 6 }}
      animate={{ y: 0, opacity: 1, rotate: tilt }}
      transition={{ delay, type: 'spring', stiffness: 420, damping: 15 }}
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 500, damping: 15 } }}
      whileTap={{ y: -18, rotate: -tilt * 3, transition: { type: 'spring', stiffness: 500, damping: 12 } }}
    >
      <LetterTile ch={ch} tier={tier} />
    </motion.div>
  );
}

function ChoiceTile({ on, onClick, title, sub, icon, delay }: { on: boolean; onClick: () => void; title: string; sub: string; icon: ReactNode; delay: number }) {
  return (
    <motion.button
      role="tab"
      aria-selected={on}
      className={`choice ${on ? 'on' : ''}`}
      onClick={onClick}
      initial={reducedMotion() ? false : { y: 30, opacity: 0 }}
      animate={{ y: on ? -4 : 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24, delay: on ? 0 : delay }}
      whileTap={{ scale: 0.95 }}
    >
      <span className="choice-icon">{icon}</span>
      <span className="choice-title">{title}</span>
      <span className="choice-sub">{sub}</span>
      {on && <motion.span layoutId="choice-pip" className="choice-pip" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
    </motion.button>
  );
}

function BotIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden>
      <rect x="8" y="12" width="24" height="20" rx="6" fill="var(--rare)" />
      <circle cx="16" cy="21" r="3" fill="#fff" />
      <circle cx="24" cy="21" r="3.6" fill="#fff" />
      <rect x="15" y="26.5" width="10" height="2.4" rx="1.2" fill="#fff" opacity=".85" />
      <rect x="19" y="5" width="2" height="7" fill="var(--rare)" />
      <circle cx="20" cy="5" r="2.6" fill="var(--legendary)" />
    </svg>
  );
}

function HostIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden>
      <rect x="9" y="10" width="22" height="20" rx="4" fill="var(--cream)" stroke="var(--edge)" strokeWidth="2" />
      <text x="20" y="25" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--uncommon)" fontFamily="Fredoka">?</text>
      <circle cx="20" cy="4.5" r="3.4" fill="var(--p0)" />
      <circle cx="35.5" cy="20" r="3.4" fill="var(--p1)" />
      <circle cx="20" cy="35.5" r="3.4" fill="var(--p2)" />
      <circle cx="4.5" cy="20" r="3.4" fill="var(--p3)" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden>
      <rect x="4" y="11" width="9" height="12" rx="2.5" fill="var(--cream)" stroke="var(--edge)" strokeWidth="1.5" />
      <rect x="15.5" y="11" width="9" height="12" rx="2.5" fill="var(--cream)" stroke="var(--edge)" strokeWidth="1.5" />
      <rect x="27" y="11" width="9" height="12" rx="2.5" fill="var(--cream)" stroke="var(--edge)" strokeWidth="1.5" />
      <text x="8.5" y="20.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--uncommon)" fontFamily="Fredoka">A</text>
      <text x="20" y="20.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--rare)" fontFamily="Fredoka">B</text>
      <text x="31.5" y="20.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--legendary-ink)" fontFamily="Fredoka">C</text>
      <path d="M12 31h16m-5-4 5 4-5 4" stroke="var(--accent-lo)" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
