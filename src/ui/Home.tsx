import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode, useState } from 'react';
import type { Difficulty } from '../game/bot';
import { loadSavedHost } from '../net/host';
import { DEFAULT_SETTINGS, QUESTION_OPTIONS, SECONDS_OPTIONS } from '../net/protocol';
import { ONLINE_PLAY } from '../net/site';
import { StartMode } from './App';
import { Modal, Rules, Seg } from './common';
import { loadDaily, totalOf } from './Daily';
import { dayNumber } from '../game/daily';
import { Oddie } from './Oddie';
import { reducedMotion } from './util';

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

type Choice = 'solo' | 'host' | 'join';

const rise = (delay: number) => (reducedMotion() ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } });

export function Home({ onStart }: { onStart: (mode: StartMode, name: string) => void }) {
  const [name, setName] = useState(savedName);
  const invite = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';
  const invited = ONLINE_PLAY && /^[A-Z]{4}$/.test(invite);
  const [code, setCode] = useState(invited ? invite : '');
  const [solo, setSolo] = useState(() =>
    prefs('uk-solo', { bots: 2, difficulty: 'normal' as Difficulty, questions: DEFAULT_SETTINGS.questions, seconds: DEFAULT_SETTINGS.seconds }),
  );
  const [choice, setChoice] = useState<Choice | null>(invited ? 'join' : null);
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
  const toggle = (c: Choice) => setChoice(choice === c ? null : c);

  const dig = loadDaily();
  const digSub = !dig ? `#${dayNumber()} · new today` : dig.phase === 'done' ? `done · ${totalOf(dig)} pts` : 'in progress';

  return (
    <div className="home">
      <div className="home-inner">
        <section className="titlepage">
          <motion.div className="eyebrow" {...rise(0.05)}>
            A trivia game for block builders
          </motion.div>
          <motion.h1 className="title" {...rise(0.12)}>
            Uncommon
            <br />
            <em>Knowledge</em>
          </motion.h1>
          <motion.p className="subtitle" {...rise(0.2)}>
            Name mobs, biomes, enchantments and more. The <b>rarer</b> your answer, the more it scores. For one to four players.
          </motion.p>
          <motion.figure className="plate" {...rise(0.3)}>
            <Oddie mood="idle" beat={0} size={130} />
            <figcaption>
              <span className="plate-no">Oddie the Owl.</span> Knows everything. Socks don't match.
            </figcaption>
          </motion.figure>
        </section>

        <motion.section className="contents panel" {...rise(0.35)}>
          <label className="signature">
            <span>Name</span>
            <input value={name} maxLength={16} placeholder="your name" onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
          </label>

          {invited && (
            <div className="invite-note">
              <span>
                You've been invited to game <b>{invite}</b>.
              </span>
              <button className="btn primary small" onClick={() => go({ kind: 'join', code: invite })}>
                Join →
              </button>
            </div>
          )}

          <ol className="toc">
            <li className="toc-entry featured">
              <button className="toc-line" onClick={() => go({ kind: 'daily' })}>
                <Block top="#ffe27a" side="#e0a40e" />
                <span className="toc-title">Daily Dig</span>
                <span className="leader" />
                <span className="toc-sub">{digSub}</span>
              </button>
            </li>
            <TocEntry icon={<Block top="#86cf55" side="#8a5a33" />} title="Singleplayer" sub={solo.bots ? `with ${solo.bots} ${solo.bots === 1 ? 'bot' : 'bots'}` : 'just you'} open={choice === 'solo'} onClick={() => toggle('solo')}>
              <Field label="Bots">
                <Seg value={solo.bots} options={[[0, 'none'], [1, '1'], [2, '2'], [3, '3']]} onChange={(bots) => setSoloPref({ bots })} />
              </Field>
              {solo.bots > 0 && (
                <Field label="Bot level">
                  <Seg
                    value={solo.difficulty}
                    options={[
                      ['easy', 'wood'],
                      ['normal', 'iron'],
                      ['hard', 'diamond'],
                    ]}
                    onChange={(difficulty) => setSoloPref({ difficulty })}
                  />
                </Field>
              )}
              <Field label="Rounds">
                <Seg value={solo.questions} options={QUESTION_OPTIONS.map((n) => [n, String(n)] as [number, string])} onChange={(questions) => setSoloPref({ questions })} />
              </Field>
              <Field label="Timer">
                <Seg value={solo.seconds} options={SECONDS_OPTIONS.map((n) => [n, `${n}s`] as [number, string])} onChange={(seconds) => setSoloPref({ seconds })} />
              </Field>
              {solo.bots === 0 && <p className="aside">Just you and the clock, three answers a round. How long can you keep your hearts?</p>}
              <div className="actions">
                {savedSolo && (
                  <button className="btn" onClick={() => go({ kind: 'resumeSolo' })}>
                    Resume
                  </button>
                )}
                <button className="btn primary" onClick={() => go({ kind: 'practice', bots: solo.bots, settings: { difficulty: solo.difficulty, questions: solo.questions, seconds: solo.seconds } })}>
                  Play →
                </button>
              </div>
            </TocEntry>
            {ONLINE_PLAY ? (
              <>
                <TocEntry icon={<Block top="#ff6b5e" side="#a3231c" />} title="Host a party" sub="up to four" open={choice === 'host'} onClick={() => toggle('host')}>
                  <p className="aside">Open a game and send the link. Empty seats can be bots, and you set the rounds and timer before you start.</p>
                  <div className="actions">
                    {saved && (
                      <button className="btn" onClick={() => go({ kind: 'resume' })}>
                        Resume {saved.code}
                      </button>
                    )}
                    <button className="btn primary" onClick={() => go({ kind: 'host' })}>
                      Open a game →
                    </button>
                  </div>
                </TocEntry>
                <TocEntry icon={<Block top="#5fe0d4" side="#137a74" />} title="Join a party" sub="with a code" open={choice === 'join'} onClick={() => toggle('join')}>
                  <div className="code-entry">
                    <input
                      className="code-input"
                      value={code}
                      maxLength={4}
                      placeholder="····"
                      aria-label="Game code"
                      autoCapitalize="characters"
                      autoComplete="off"
                      onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').toUpperCase())}
                      onKeyDown={(e) => e.key === 'Enter' && code.length === 4 && go({ kind: 'join', code })}
                    />
                    <button className="btn primary" disabled={code.length !== 4} onClick={() => go({ kind: 'join', code })}>
                      Join →
                    </button>
                  </div>
                </TocEntry>
              </>
            ) : (
              <li className="toc-entry offline-note">
                <p className="aside">Playing with friends online isn't on this version of the site yet. The Daily Dig and games against bots work here.</p>
              </li>
            )}
          </ol>

          <div className="colophon">
            <button className="link" onClick={() => setRules(true)}>
              How to play
            </button>
            <a className="link" href="privacy.html">
              Privacy
            </a>
            <span>
              v{__APP_VERSION__} · {__BUILD_SHA__}
            </span>
          </div>
          <p className="disclaimer">Unofficial fan trivia. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</p>
        </motion.section>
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

/** A little isometric-ish block for each menu entry. */
function Block({ top, side }: { top: string; side: string }) {
  return (
    <svg className="toc-n" viewBox="0 0 8 8" width={26} height={26} shapeRendering="crispEdges" aria-hidden>
      <rect x="0" y="0" width="8" height="8" fill="#2a2118" />
      <rect x="1" y="1" width="6" height="2" fill={top} />
      <rect x="1" y="3" width="6" height="4" fill={side} />
      <rect x="1" y="1" width="1" height="1" fill="#fff" fillOpacity=".5" />
      <rect x="5" y="4" width="1" height="1" fill="#000" fillOpacity=".25" />
      <rect x="2" y="5" width="1" height="1" fill="#000" fillOpacity=".25" />
    </svg>
  );
}

function TocEntry({ icon, title, sub, open, onClick, children }: { icon: ReactNode; title: string; sub: string; open: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <li className={`toc-entry ${open ? 'open' : ''}`}>
      <button className="toc-line" onClick={onClick} aria-expanded={open}>
        {icon}
        <span className="toc-title">{title}</span>
        <span className="leader" />
        <span className="toc-sub">{sub}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="toc-body"
            initial={reducedMotion() ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="toc-inner">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
    </div>
  );
}
