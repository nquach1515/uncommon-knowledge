import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode, useState } from 'react';
import type { Difficulty } from '../game/bot';
import { loadSavedHost } from '../net/host';
import { DEFAULT_SETTINGS, QUESTION_OPTIONS, SECONDS_OPTIONS } from '../net/protocol';
import { StartMode } from './App';
import { Modal, Rules, Seg } from './common';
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
  const invited = /^[A-Z]{4}$/.test(invite);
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

  return (
    <div className="home">
      <div className="home-inner">
        <section className="titlepage">
          <motion.div className="eyebrow" {...rise(0.05)}>
            A Field Guide to
          </motion.div>
          <motion.h1 className="title" {...rise(0.12)}>
            Uncommon
            <br />
            <em>Knowledge</em>
          </motion.h1>
          <motion.p className="subtitle" {...rise(0.2)}>
            Being a game of trivia in which the <i>rarest</i> answer wins. For one to four players.
          </motion.p>
          <motion.figure className="plate" {...rise(0.3)}>
            <Oddie mood="idle" beat={0} size={150} />
            <figcaption>
              <span className="plate-no">Plate I.</span> <i>Strix obscura</i>, the Odd Owl. Note the mismatched socks.
            </figcaption>
          </motion.figure>
        </section>

        <motion.section className="contents" {...rise(0.35)}>
          <label className="signature">
            <span>Field notes kept by</span>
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

          <div className="eyebrow">Contents</div>
          <ol className="toc">
            <TocEntry n="I" title="An expedition" sub={solo.bots ? `with ${solo.bots} ${solo.bots === 1 ? 'bot' : 'bots'}` : 'alone'} open={choice === 'solo'} onClick={() => toggle('solo')}>
              <Field label="Bots">
                <Seg value={solo.bots} options={[[0, 'none'], [1, '1'], [2, '2'], [3, '3']]} onChange={(bots) => setSoloPref({ bots })} />
              </Field>
              {solo.bots > 0 && (
                <Field label="Their wits">
                  <Seg
                    value={solo.difficulty}
                    options={[
                      ['easy', 'dim'],
                      ['normal', 'keen'],
                      ['hard', 'brilliant'],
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
              {solo.bots === 0 && <p className="aside">Just you and the clock, three sightings a round. How long can you keep your feathers?</p>}
              <div className="actions">
                {savedSolo && (
                  <button className="btn" onClick={() => go({ kind: 'resumeSolo' })}>
                    Resume
                  </button>
                )}
                <button className="btn primary" onClick={() => go({ kind: 'practice', bots: solo.bots, settings: { difficulty: solo.difficulty, questions: solo.questions, seconds: solo.seconds } })}>
                  Set out →
                </button>
              </div>
            </TocEntry>
            <TocEntry n="II" title="Host a party" sub="up to four" open={choice === 'host'} onClick={() => toggle('host')}>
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
            <TocEntry n="III" title="Join a party" sub="with a code" open={choice === 'join'} onClick={() => toggle('join')}>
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
          </ol>

          <div className="colophon">
            <button className="link" onClick={() => setRules(true)}>
              How to play
            </button>
            <a className="link" href="/privacy.html">
              Privacy
            </a>
            <span>
              Ed. {__APP_VERSION__} · {__BUILD_SHA__}
            </span>
          </div>
        </motion.section>
      </div>
      <Modal open={rules} onClose={() => setRules(false)} wide>
        <Rules />
        <div className="modal-actions">
          <button className="btn primary" onClick={() => setRules(false)}>
            Understood
          </button>
        </div>
      </Modal>
    </div>
  );
}

function TocEntry({ n, title, sub, open, onClick, children }: { n: string; title: string; sub: string; open: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <li className={`toc-entry ${open ? 'open' : ''}`}>
      <button className="toc-line" onClick={onClick} aria-expanded={open}>
        <span className="toc-n">{n}.</span>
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
