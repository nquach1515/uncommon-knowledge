/*
 * Checks the question bank and the rules: every answer and alias parses, nothing collides by accident, each question
 * has answers in several tiers, matching forgives what it should and nothing more, and bot games play to the end.
 */
import { BANK } from '../src/game/bank';
import { planTurn, Difficulty } from '../src/game/bot';
import { newGame, nextQuestion, question, standings, startGame, submit, timeout } from '../src/game/engine';
import { matchAnswer, normalize } from '../src/game/match';
import { tierIn, TIERS } from '../src/game/rarity';

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log('FAIL', msg);
};

// ---- the bank ----
const ids = new Set<string>();
for (const q of BANK) {
  if (ids.has(q.id)) fail(`duplicate question id ${q.id}`);
  ids.add(q.id);
  const names = new Map<string, number>();
  q.answers.forEach((a, i) => {
    if (!a.name || !Number.isFinite(a.c) || a.c < 0 || a.c > 100) fail(`${q.id}: bad entry ${JSON.stringify(a)}`);
    const key = normalize(a.name);
    if (names.has(key)) fail(`${q.id}: "${a.name}" listed twice`);
    names.set(key, i);
  });
  // every answer's own name must find it (aliases may be shared on purpose, names may not)
  q.answers.forEach((a, i) => {
    const m = matchAnswer(q, a.name);
    if (m.kind !== 'ok' || m.index !== i) fail(`${q.id}: "${a.name}" doesn't match itself (${JSON.stringify(m)})`);
  });
  const counts = Object.fromEntries(TIERS.map((t) => [t, q.answers.filter((_, i) => tierIn(q, i) === t).length]));
  console.log(`${q.id.padEnd(16)} ${String(q.answers.length).padStart(3)} answers  ${TIERS.map((t) => `${t[0].toUpperCase()}${counts[t]}`).join(' ')}`);
}

const expectCounts: Record<string, number> = { 'us-states': 50, 'state-capitals': 50, elements: 118, constellations: 88, africa: 54, nba: 30, nfl: 32, zodiac: 12 };
for (const [id, n] of Object.entries(expectCounts)) {
  const got = BANK.find((q) => q.id === id)!.answers.length;
  if (got !== n) fail(`${id} has ${got} answers, expected ${n}`);
}

// ---- matching ----
const byId = (id: string) => BANK.find((q) => q.id === id)!;
const name = (id: string, raw: string) => {
  const m = matchAnswer(byId(id), raw);
  return m.kind === 'ok' ? byId(id).answers[m.index].name : m.kind;
};
const cases: [string, string, string][] = [
  ['us-states', 'california', 'California'],
  ['us-states', '  NEW   york ', 'New York'],
  ['us-states', 'Pensylvania', 'Pennsylvania'],
  ['us-states', 'Virginia', 'Virginia'],
  ['us-states', 'west virginia', 'West Virginia'],
  ['us-states', 'Ohi', 'none'],
  ['europe', 'Australia', 'none'],
  ['europe', 'holland', 'Netherlands'],
  ['africa', 'Congo', 'ambiguous'],
  ['africa', "côte d'ivoire", 'Ivory Coast'],
  ['presidents', 'Roosevelt', 'ambiguous'],
  ['presidents', 'FDR', 'Franklin D. Roosevelt'],
  ['presidents', 'lincoln', 'Abraham Lincoln'],
  ['presidents', 'john quincy adams', 'John Quincy Adams'],
  ['nba', 'Los Angeles Lakers', 'Lakers'],
  ['nba', 'golden state warriors', 'Warriors'],
  ['nfl', 'San Francisco 49ers', '49ers'],
  ['nfl', 'new england patriots', 'Patriots'],
  ['state-capitals', 'St. Paul', 'Saint Paul'],
  ['pixar', 'toy story 2', 'Toy Story 2'],
  ['pixar', 'Monsters Inc', 'Monsters, Inc.'],
  ['pixar', 'the incredibles', 'The Incredibles'],
  ['shakespeare', 'midsummer nights dream', "A Midsummer Night's Dream"],
  ['elements', 'aluminum', 'Aluminium'],
  ['elements', 'erbum', 'Erbium'],
  ['elements', 'Iron', 'Iron'],
  ['moons', 'the moon', 'The Moon'],
  ['orchestra', 'drum', 'ambiguous'],
  ['body-3', 'arm', 'Arm'],
  ['body-3', 'arms', 'none'],
];
for (const [id, raw, want] of cases) {
  const got = name(id, raw);
  if (got !== want) fail(`match ${id} "${raw}": got ${got}, wanted ${want}`);
}

// every question needs answers worth chasing
for (const q of BANK) {
  const rare = q.answers.filter((_, i) => tierIn(q, i) === 'rare' || tierIn(q, i) === 'legendary').length;
  if (rare < 2) fail(`${q.id}: only ${rare} rare or legendary answers`);
}

// ---- rules ----
{
  const s = newGame(2, ['us-states'], 10000);
  startGame(s);
  if (s.turn !== 0 || s.turnsLeft !== 4) fail('first turn');
  if (submit(s, 1, 'Texas').ok) fail('answered out of turn');
  if (submit(s, 0, 'Narnia').ok || s.misses.length !== 1) fail('nonsense should miss');
  if (!submit(s, 0, 'Texas').ok || s.scores[0] !== 10 || s.turn !== 1) fail('Texas should score 10 and pass the turn');
  const r = submit(s, 1, 'texas');
  if (r.ok || r.why !== 'taken') fail('repeat should be taken');
  if (!submit(s, 1, 'Delaware').ok || s.scores[1] !== 100) fail(`Delaware should be legendary (100), got ${s.scores[1]}`);
  timeout(s);
  if (s.lives[0] !== 2) fail('timeout costs a life');
  if (!submit(s, 1, 'Pierre').ok) {
    /* Pierre is a capital, not a state */
  } else fail('Pierre is not a state');
}
{
  const s = newGame(1, ['elements', 'us-states'], 10000);
  startGame(s);
  for (const el of ['Ytterbium', 'Lutetium']) submit(s, 0, el);
  if (s.scores[0] !== 200 || s.lives[0] !== 4) fail(`two legendaries: 200 points and a life, got ${s.scores[0]} / ${s.lives[0]}`);
  submit(s, 0, 'Oxygen');
  if (s.scores[0] !== 210) fail('Oxygen is common (10)');
}

// ---- bot games ----
const levels: Difficulty[] = ['easy', 'normal', 'hard'];
for (const level of levels) {
  const totals: number[] = [];
  let timeouts = 0;
  for (let game = 0; game < 200; game++) {
    const players = 1 + (game % 4);
    const qs = [...BANK].sort(() => Math.random() - 0.5).slice(0, 10).map((q) => q.id);
    const s = newGame(players, qs, 20000);
    startGame(s);
    let steps = 0;
    while (s.phase !== 'over' && steps++ < 1000) {
      if (s.phase === 'reveal') {
        nextQuestion(s);
        continue;
      }
      const plan = planTurn(question(s), new Set(s.said.map((x) => x.index)), level, s.turnMs);
      for (const slip of plan.slips) if (submit(s, s.turn, slip).ok) fail('a slip was accepted');
      if (plan.answer === null) {
        timeouts++;
        timeout(s);
      } else if (!submit(s, s.turn, plan.answer).ok) fail(`bot answer rejected: ${plan.answer} for ${question(s).id}`);
    }
    if (s.phase !== 'over') fail('game did not end');
    totals.push(s.scores[standings(s)[0]]);
  }
  const avg = totals.reduce((a, b) => a + b, 0) / totals.length;
  console.log(`${level.padEnd(6)} bots: winner averages ${avg.toFixed(0)} points over 10 questions, ${timeouts} timeouts in 200 games`);
}

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log('\nall checks passed');
