/*
 * The Daily Dig: today's five questions, one answer each, 30 seconds apiece. Progress is kept in this browser
 * (uk-daily) so a refresh picks up where you left off and a day can't be replayed, and a few totals are kept for
 * the streak (uk-daily-stats). Nothing is sent anywhere.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { checkDaily, DAILY_COUNT, DAILY_MAX, DAILY_SECONDS, dailyQuestion, dailyQuestions, DailyResult, dayNumber, msToNextDay, oneIn, rarest, shareText } from '../game/daily';
import { BANK_BY_ID } from '../game/bank';
import { TIER_LABEL } from '../game/rarity';
import { copyText, Modal, Rules, Stamp } from './common';
import { Mood, Mascot } from './Mascot';
import { CategoryIcon, OreBlock } from './icons';
import * as sound from './sound';
import { pad, reducedMotion } from './util';

const KEY = 'uk-daily';
const STATS_KEY = 'uk-daily-stats';
const TURN_MS = DAILY_SECONDS * 1000;

export interface DailyRun {
  day: number;
  /** today's questions, kept with the run so a bank update mid-day can't shuffle them */
  ids: string[];
  results: DailyResult[];
  /** answering the next question, or looking at the result of the last one */
  phase: 'answer' | 'result' | 'done';
  /** when time runs out on the question being answered */
  deadline: number;
}

export interface DailyStats {
  played: number;
  best: number;
  streak: number;
  lastDay: number;
}

export function loadDaily(day = dayNumber()): DailyRun | null {
  try {
    const run = JSON.parse(localStorage.getItem(KEY) ?? 'null') as DailyRun | null;
    if (!run || run.day !== day || !run.ids?.every((id) => BANK_BY_ID.has(id))) return null;
    return run;
  } catch {
    return null;
  }
}

function saveDaily(run: DailyRun) {
  try {
    localStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    /* ignore */
  }
}

export function loadStats(): DailyStats {
  try {
    return { played: 0, best: 0, streak: 0, lastDay: 0, ...JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}') };
  } catch {
    return { played: 0, best: 0, streak: 0, lastDay: 0 };
  }
}

function recordFinish(day: number, score: number): DailyStats {
  const s = loadStats();
  if (s.lastDay === day) return s;
  const next = { played: s.played + 1, best: Math.max(s.best, score), streak: s.lastDay === day - 1 ? s.streak + 1 : 1, lastDay: day };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export const totalOf = (run: DailyRun) => run.results.reduce((sum, r) => sum + r.points, 0);

/** A link that opens straight into the Daily Dig. */
export const digLink = () => `${location.origin}${location.pathname}?dig`;

const MISS_TEXT = { none: 'not on the list', ambiguous: 'be more specific' };

export function Daily({ onLeave }: { onLeave: () => void }) {
  const day = useRef(dayNumber()).current;
  const [run, setRunState] = useState<DailyRun | null>(() => loadDaily(day));
  const ids = run?.ids ?? dailyQuestions(day);
  const [rules, setRules] = useState(false);
  const [muted, setMutedState] = useState(sound.isMuted());
  const [mood, setMood] = useState<{ mood: Mood; beat: number }>({ mood: 'idle', beat: 0 });
  const setRun = (r: DailyRun) => {
    saveDaily(r);
    setRunState(r);
  };

  const index = run ? Math.min(run.results.length, DAILY_COUNT - 1) : 0;
  const current = run?.phase === 'result' ? run.results.length - 1 : index;
  const q = dailyQuestion(ids[current]);

  const finish = (r: DailyResult) => {
    if (!run) return;
    const results = [...run.results, r];
    setRun({ ...run, results, phase: 'result', deadline: 0 });
    if (results.length === DAILY_COUNT) recordFinish(day, results.reduce((sum, x) => sum + x.points, 0));
    if (r.tier) {
      sound.chime(r.tier);
      setMood({ mood: r.tier, beat: Date.now() });
    } else {
      sound.buzz();
      setMood({ mood: 'timeout', beat: Date.now() });
    }
  };

  const start = () => {
    setRun({ day, ids, results: [], phase: 'answer', deadline: Date.now() + TURN_MS });
    setMood({ mood: 'thinking', beat: Date.now() });
    sound.yourTurn();
  };

  const next = () => {
    if (!run) return;
    if (run.results.length >= DAILY_COUNT) {
      setRun({ ...run, phase: 'done' });
      sound.fanfare();
      setMood({ mood: 'win', beat: Date.now() });
    } else {
      setRun({ ...run, phase: 'answer', deadline: Date.now() + TURN_MS });
      setMood({ mood: 'thinking', beat: Date.now() });
    }
  };

  // the clock: when it runs out (even while the page was closed), the question scores nothing
  const [now, setNow] = useState(Date.now());
  const answering = run?.phase === 'answer';
  useEffect(() => {
    if (!answering) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [answering]);
  const left = answering ? Math.max(0, run!.deadline - now) : 0;
  const secs = Math.ceil(left / 1000);
  useEffect(() => {
    if (answering && left <= 0) finish({ index: null, tier: null, points: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answering, left <= 0]);
  const lastTick = useRef(0);
  useEffect(() => {
    if (answering && secs <= 5 && secs > 0 && secs !== lastTick.current) sound.tick();
    lastTick.current = secs;
  }, [secs, answering]);

  return (
    <div className="game">
      <header className="running-head">
        <button className="btn small ghost" onClick={onLeave}>
          ← Title
        </button>
        <span className="folio">Daily Dig #{day}</span>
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

      <div className="dig">
        <div className="dig-inner">
          {run && run.phase !== 'done' && <Steps run={run} />}
          {!run ? (
            <Intro day={day} onStart={start} />
          ) : run.phase === 'done' ? (
            <Done run={run} ids={ids} onLeave={onLeave} />
          ) : (
            <>
              <section className="dig-card panel" key={current}>
                <motion.div initial={reducedMotion() ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                  <div className="q-head">
                    <span className="q-slot slot">
                      <CategoryIcon category={q.category} size={28} />
                    </span>
                    <div className="eyebrow">
                      Question {current + 1} of {DAILY_COUNT} · {q.category}
                    </div>
                  </div>
                  <h2 className="prompt">{q.prompt}</h2>
                  <div className="meta">{q.answers.length} answers on the list · one answer only</div>
                </motion.div>
                {run.phase === 'answer' ? (
                  <div className={`clock ${left / TURN_MS < 0.25 ? 'low' : ''}`}>
                    <span className="clock-who">Time</span>
                    <span className="clock-line">
                      <span style={{ transform: `scaleX(${left / TURN_MS})` }} />
                    </span>
                    <b className="clock-secs">{pad(secs)}</b>
                  </div>
                ) : (
                  <Result r={run.results[current]} ids={ids} current={current} onNext={next} last={run.results.length >= DAILY_COUNT} />
                )}
              </section>
              <aside className="margin-mascot">
                <Mascot mood={mood.mood} beat={mood.beat} size={80} />
                <p className={`margin-note ${run.phase === 'result' ? run.results[current]?.tier ?? 'timeout' : ''}`}>
                  {run.phase === 'answer' ? 'One shot. Go for something nobody else will say.' : note(run.results[current], q.answers)}
                </p>
              </aside>
            </>
          )}
        </div>
      </div>

      {run?.phase === 'answer' && (
        <AnswerBar
          key={current}
          onSubmit={(text) => {
            const c = checkDaily(q, text);
            if (c.ok) finish(c.result);
            return c.ok ? null : MISS_TEXT[c.why];
          }}
          onMiss={() => setMood({ mood: 'miss', beat: Date.now() })}
        />
      )}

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

function note(r: DailyResult | undefined, answers: { name: string }[]): string {
  if (!r || r.index === null) return 'Out of time! That one scores nothing.';
  const name = answers[r.index].name;
  return {
    common: `${name}. Everyone's got one of those.`,
    uncommon: `${name}? Nice find.`,
    rare: `Hoo! ${name} is a rare find.`,
    legendary: `${name}! Hardly anyone digs that deep.`,
  }[r.tier!];
}

function Steps({ run }: { run: DailyRun }) {
  return (
    <div className="dig-steps" aria-hidden>
      {Array.from({ length: DAILY_COUNT }, (_, k) => {
        const r = run.results[k];
        const now = run.phase === 'answer' && k === run.results.length;
        return (
          <span key={k} className={`step ${now ? 'now' : ''}`}>
            {r ? <OreBlock tier={r.tier} size={28} /> : <span className="n">{k + 1}</span>}
          </span>
        );
      })}
    </div>
  );
}

function Intro({ day, onStart }: { day: number; onStart: () => void }) {
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <section className="dig-card panel">
      <div className="eyebrow">
        Daily Dig #{day} · {date}
      </div>
      <h2 className="dig-title">Five questions. One answer each.</h2>
      <p className="aside">
        Everyone gets the same questions today. You have {DAILY_SECONDS} seconds for each, and a wrong guess only costs time. The rarer your answer,
        the more it scores, up to {DAILY_MAX}.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Mascot mood="idle" beat={0} size={92} />
      </div>
      <button className="btn primary" onClick={onStart}>
        Start digging →
      </button>
    </section>
  );
}

function Result({ r, ids, current, onNext, last }: { r: DailyResult; ids: string[]; current: number; onNext: () => void; last: boolean }) {
  const q = dailyQuestion(ids[current]);
  const others = rarest(q, 3, r.index);
  return (
    <motion.div className="dig-result" initial={reducedMotion() ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
      {r.index === null ? (
        <>
          <div className="dig-answer">Out of time</div>
          <div className="dig-odds">0 points</div>
        </>
      ) : (
        <>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <Stamp tier={r.tier!} points />
          </div>
          <div className={`dig-answer ${r.tier}`}>{q.answers[r.index].name}</div>
          <div className="dig-odds">
            About <b>1 in {oneIn(q.answers[r.index].c)}</b> players would say it
          </div>
        </>
      )}
      <div className="dig-rarest">
        The rarest answers: <b>{others.join(', ')}</b>
      </div>
      <button className="btn primary" onClick={onNext} autoFocus>
        {last ? 'See your score →' : 'Next question →'}
      </button>
    </motion.div>
  );
}

function AnswerBar({ onSubmit, onMiss }: { onSubmit: (text: string) => string | null; onMiss: () => void }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [misses, setMisses] = useState<string[]>([]);
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const why = onSubmit(text);
    if (why) {
      sound.nope();
      onMiss();
      setShake((k) => k + 1);
      setNote(why);
      setMisses((m) => [...m.slice(-3), text.trim().slice(0, 30)]);
      input.current?.select();
    }
  };
  return (
    <footer className="dock">
      {misses.length > 0 && (
        <ul className="struck">
          {misses.map((m, k) => (
            <li key={k}>
              <s>{m}</s>
            </li>
          ))}
        </ul>
      )}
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
      <div className={`dock-note ${note ? 'bad' : ''}`}>{note ? `Nope: ${note}. Try again.` : 'Wrong guesses only cost time.'}</div>
    </footer>
  );
}

function Done({ run, ids, onLeave }: { run: DailyRun; ids: string[]; onLeave: () => void }) {
  const total = totalOf(run);
  const stats = loadStats();
  const [shared, setShared] = useState('');
  const [wait, setWait] = useState(msToNextDay());
  useEffect(() => {
    const id = setInterval(() => setWait(msToNextDay()), 1000);
    return () => clearInterval(id);
  }, []);
  const share = async () => {
    const text = shareText(run.day, run.results, digLink());
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    setShared((await copyText(text)) ? 'Copied!' : "Couldn't copy");
    setTimeout(() => setShared(''), 2000);
  };
  const h = Math.floor(wait / 3600000);
  const m = Math.floor((wait % 3600000) / 60000);
  const s = Math.floor((wait % 60000) / 1000);
  return (
    <section className="dig-card panel">
      <div className="eyebrow">Daily Dig #{run.day} · done</div>
      <motion.div className="dig-score" initial={reducedMotion() ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        {total}
        <small>/{DAILY_MAX}</small>
      </motion.div>
      <ResultRow results={run.results} />
      <ol className="dig-rows">
        {run.results.map((r, k) => {
          const q = dailyQuestion(ids[k]);
          return (
            <li key={k}>
              <OreBlock tier={r.tier} size={30} />
              <span className="q">{q.prompt}</span>
              <span className={`a ${r.index === null ? 'none' : ''}`}>
                {r.index === null ? 'out of time' : q.answers[r.index].name}
                {r.index !== null && <span className="odds">1 in {oneIn(q.answers[r.index].c)}</span>}
              </span>
              {r.tier ? <Stamp tier={r.tier} points /> : <span className="role">0</span>}
            </li>
          );
        })}
      </ol>
      <div className="stats">
        <div>
          <b>{stats.played}</b>
          <span>played</span>
        </div>
        <div>
          <b>{stats.streak}</b>
          <span>day streak</span>
        </div>
        <div>
          <b>{stats.best}</b>
          <span>best</span>
        </div>
      </div>
      <div className="actions">
        <button className="btn" onClick={onLeave}>
          Title screen
        </button>
        <button className="btn gold" onClick={share}>
          {shared || 'Share result'}
        </button>
      </div>
      <p className="aside" style={{ textAlign: 'center' }}>
        Next dig in {pad(h)}:{pad(m)}:{pad(s)}
      </p>
    </section>
  );
}

/** Today's five answers as colored blocks, the same row the share text uses. */
export function ResultRow({ results }: { results: DailyResult[] }) {
  return (
    <div className="daily-row" aria-label={results.map((r) => (r.tier ? TIER_LABEL[r.tier] : 'missed')).join(', ')}>
      <AnimatePresence initial>
        {results.map((r, k) => (
          <motion.span key={k} initial={reducedMotion() ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: k * 0.08 }}>
            <OreBlock tier={r.tier} size={26} />
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
