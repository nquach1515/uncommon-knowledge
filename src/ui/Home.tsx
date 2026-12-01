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
import { OreBlock, PixelIcon } from './icons';
import { Logo } from './Logo';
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
          <motion.h1 className="logo" {...rise(0.1)} aria-label="Deep Dig">
            <Logo />
            <Splash />
          </motion.h1>
          <motion.p className="subtitle" {...rise(0.2)}>
            Block-game trivia. Name mobs, biomes, enchantments and more: the rarer your answer, the more it scores.
          </motion.p>
        </section>

        <motion.section className="contents" {...rise(0.3)}>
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
                <span className="toc-n"><OreBlock tier="legendary" size={28} /></span>
                <span className="toc-title">Daily Dig</span>
                <span className="leader" />
                <span className="toc-sub">{digSub}</span>
              </button>
            </li>
            <TocEntry icon={<span className="toc-n"><PixelIcon name="grass" size={26} /></span>} title="Singleplayer" sub={solo.bots ? `with ${solo.bots} ${solo.bots === 1 ? 'bot' : 'bots'}` : 'just you'} open={choice === 'solo'} onClick={() => toggle('solo')}>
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
                <TocEntry icon={<span className="toc-n"><PixelIcon name="table" size={26} /></span>} title="Host a party" sub="up to four" open={choice === 'host'} onClick={() => toggle('host')}>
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
                <TocEntry icon={<span className="toc-n"><PixelIcon name="compass" size={26} /></span>} title="Join a party" sub="with a code" open={choice === 'join'} onClick={() => toggle('join')}>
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

        </motion.section>
      </div>
      <footer className="home-foot">
        <span className="left">
          <span>
            Deep Dig {__APP_VERSION__} · {__BUILD_SHA__}
          </span>
          <button className="link" onClick={() => setRules(true)}>
            How to play
          </button>
          <a className="link" href="privacy.html">
            Privacy
          </a>
        </span>
        <span className="disclaimer">Unofficial fan trivia. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</span>
      </footer>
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

const SPLASHES = [
  'Rarer is better!',
  'Now with 40 questions!',
  'Also try the Daily Dig!',
  'Dig straight down? Never!',
  '100% unofficial!',
  'Mind the gravel!',
  'Ores not included!',
  'Nether Gold counts!',
  'Dig deeper!',
  'Now in 3D!',
  'Endermen welcome!',
  'Not just Diamonds!',
  'Typos forgiven!',
];

/** The yellow line that bounces at the corner of the title, a new one each visit. */
function Splash() {
  const [text] = useState(() => SPLASHES[Math.floor(Math.random() * SPLASHES.length)]);
  return (
    <span className="splash" aria-hidden>
      {text}
    </span>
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
