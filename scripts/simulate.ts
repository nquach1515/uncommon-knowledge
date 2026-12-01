/*
 * Checks the question bank and the rules: every answer and alias parses, nothing collides by accident, each question
 * has answers in several tiers, matching forgives what it should and nothing more, and bot games play to the end.
 */
import { BANK } from '../src/game/bank';
import { checkDaily, dailyQuestion, dailyQuestions, DAILY_COUNT, dayNumber, oneIn, shareText } from '../src/game/daily';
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

const expectCounts: Record<string, number> = { dyes: 16, wood: 12, ores: 11, trims: 18, 'note-block': 16, gamemodes: 5 };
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
  ['hurt-mobs', 'creeper', 'Creeper'],
  ['hurt-mobs', '  ENDER   dragon ', 'Ender Dragon'],
  ['hurt-mobs', 'Zombie Pigman', 'Zombified Piglin'],
  ['hurt-mobs', 'Skeleton', 'Skeleton'],
  ['hurt-mobs', 'wither skeleton', 'Wither Skeleton'],
  ['hurt-mobs', 'Endermen', 'Enderman'],
  ['hurt-mobs', 'Pig', 'none'],
  ['passive-mobs', 'Creeper', 'none'],
  ['passive-mobs', 'mushroom cow', 'Mooshroom'],
  ['passive-mobs', 'axolotyl', 'Axolotl'],
  ['flowers', 'Tulip', 'ambiguous'],
  ['flowers', 'red tulip', 'Red Tulip'],
  ['flowers', 'lily of the valley', 'Lily of the Valley'],
  ['professions', 'blacksmith', 'ambiguous'],
  ['ores', 'Diamond Ore', 'Diamond'],
  ['ores', 'lapis', 'Lapis Lazuli'],
  ['ores', 'ore', 'none'],
  ['wood', 'dark oak planks', 'Dark Oak'],
  ['wood', 'Pale Oak', 'Pale Oak'],
  ['music-discs', 'music disc cat', 'Cat'],
  ['music-discs', '13', '13'],
  ['music-discs', '12', 'none'],
  ['effects', 'potion of swiftness', 'Speed'],
  ['effects', "dolphins grace", "Dolphin's Grace"],
  ['light', 'jack o lantern', "Jack o'Lantern"],
  ['tools', 'flint & steel', 'Flint and Steel'],
  ['biomes', 'mesa', 'Badlands'],
  ['biomes', 'the end', 'The End'],
  ['trims', 'silence armor trim', 'Silence'],
  ['armor', 'netherite armor', 'Netherite'],
  // autocorrect: plurals, missing spaces, typos and swapped letters
  ['hurt-mobs', 'Creepers', 'Creeper'],
  ['hurt-mobs', 'zombies', 'Zombie'],
  ['hurt-mobs', 'Endermen', 'Enderman'],
  ['hurt-mobs', 'enderdragon', 'Ender Dragon'],
  ['hurt-mobs', 'witherskeletons', 'Wither Skeleton'],
  ['hurt-mobs', 'creeepr', 'Creeper'],
  ['hurt-mobs', 'ghats', 'Ghast'],
  ['hurt-mobs', 'skelton', 'Skeleton'],
  ['hurt-mobs', 'Pigmen', 'Zombified Piglin'],
  ['hurt-mobs', 'Wolves', 'Wolf'],
  ['passive-mobs', 'sheeps', 'Sheep'],
  ['passive-mobs', 'Foxes', 'Fox'],
  ['passive-mobs', 'bunnies', 'Rabbit'],
  ['passive-mobs', 'axolotls', 'Axolotl'],
  ['passive-mobs', 'snowmen', 'Snow Golem'],
  ['crops', 'carots', 'Carrot'],
  ['crops', 'potatos', 'Potato'],
  ['crops', 'sweet berry', 'Sweet Berries'],
  ['enchantments', 'prot', 'Protection'],
  ['enchantments', 'FF', 'Feather Falling'],
  ['enchantments', 'sharpnes', 'Sharpness'],
  ['enchantments', 'unbreakin', 'Unbreaking'],
  ['enchantments', 'silktouch', 'Silk Touch'],
  ['effects', 'invisability', 'Invisibility'],
  ['effects', 'regen', 'Regeneration'],
  ['light', 'jackolantern', "Jack o'Lantern"],
  ['light', 'torches', 'Torch'],
  ['rideable', 'Bost', 'Boat'],
  ['rideable', 'horses', 'Horse'],
  ['water-mobs', 'fish', 'ambiguous'],
  ['water-mobs', 'dolphins', 'Dolphin'],
  ['biomes', 'dark forrest', 'Dark Forest'],
  ['biomes', 'Cherry Blossom', 'none'],
  ['nether-blocks', 'nether rack', 'Netherrack'],
  ['gravity', 'Dripstone Block', 'none'],
  ['stone', 'granite block', 'Granite'],
  // and nothing that would land on the wrong answer
  ['passive-mobs', 'Wolf', 'none'],
  ['passive-mobs', 'Spider', 'none'],
  ['passive-mobs', 'Iron Golem', 'none'],
  ['passive-mobs', 'Rat', 'none'],
  ['passive-mobs', 'Bear', 'none'],
  ['rideable', 'Goat', 'none'],
  ['rideable', 'Cow', 'none'],
  ['hurt-mobs', 'Pig', 'none'],
  ['hurt-mobs', 'Cow', 'none'],
  ['ores', 'Bedrock', 'none'],
  ['ores', 'Dirt', 'none'],
  ['ores', 'Stone', 'none'],
  ['ores', 'Coral', 'none'],
  ['water-mobs', 'Shark', 'none'],
  ['wood', 'Oak', 'Oak'],
  ['wood', 'Pine', 'none'],
  ['dyes', 'Gold', 'none'],
  ['dyes', 'Grey', 'Gray'],
  ['gamemodes', 'creativ', 'Creative'],
  ['gamemodes', 'peaceful', 'none'],
  ['passive-mobs', 'Pillager', 'none'],
  ['passive-mobs', 'Carrot', 'none'],
  ['hurt-mobs', 'Villager', 'none'],
  ['ores', 'Hopper', 'none'],
  ['redstone', 'Copper', 'none'],
  ['enchantments', 'Bone', 'none'],
  ['biomes', 'Nether Wart', 'none'],
  ['undead', 'Hoglin', 'none'],
  ['passive-mobs', 'Parot', 'Parrot'],
];

// a real answer from one question must never be "corrected" into a different answer of another
for (const q of BANK) {
  const mine = new Set(q.answers.flatMap((a) => [a.name, ...a.alt].map(normalize)));
  for (const other of BANK)
    for (const a of other.answers) {
      if (mine.has(normalize(a.name))) continue;
      const m = matchAnswer(q, a.name);
      if (m.kind !== 'ok') continue;
      const got = normalize(q.answers[m.index].name);
      // filler words ("Nether Gold Ore" for Nether Gold) are fine; anything else is a wrong correction
      if (!normalize(a.name).startsWith(got) && !normalize(a.name).endsWith(got)) fail(`${q.id}: "${a.name}" became ${q.answers[m.index].name}`);
    }
}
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
  const s = newGame(2, ['ores'], 10000);
  startGame(s);
  if (s.turn !== 0 || s.turnsLeft !== 4) fail('first turn');
  if (submit(s, 1, 'Iron').ok) fail('answered out of turn');
  if (submit(s, 0, 'Bedrock').ok || s.misses.length !== 1) fail('nonsense should miss');
  if (!submit(s, 0, 'Diamond').ok || s.scores[0] !== 10 || s.turn !== 1) fail('Diamond should score 10 and pass the turn');
  const r = submit(s, 1, 'diamond ore');
  if (r.ok || r.why !== 'taken') fail('repeat should be taken');
  if (!submit(s, 1, 'Nether Gold').ok || s.scores[1] !== 100) fail(`Nether Gold should be legendary (100), got ${s.scores[1]}`);
  timeout(s);
  if (s.lives[0] !== 2) fail('timeout costs a life');
}
{
  const s = newGame(1, ['biomes', 'ores'], 10000);
  startGame(s);
  for (const b of ['End Barrens', 'Deep Cold Ocean']) submit(s, 0, b);
  if (s.scores[0] !== 200 || s.lives[0] !== 4) fail(`two legendaries: 200 points and a life, got ${s.scores[0]} / ${s.lives[0]}`);
  submit(s, 0, 'Plains');
  if (s.scores[0] !== 210) fail('Plains is common (10)');
}

// ---- the daily dig ----
{
  if (dayNumber(new Date(2026, 11, 1, 0, 5)) !== 1 || dayNumber(new Date(2026, 11, 1, 23, 55)) !== 1) fail('1 Dec 2026 is Daily Dig #1');
  if (dayNumber(new Date(2027, 2, 15, 12)) !== 105) fail(`15 Mar 2027 should be #105, got ${dayNumber(new Date(2027, 2, 15, 12))}`);
  const perCycle = Math.floor(BANK.length / DAILY_COUNT);
  for (let start = 1; start < 400; start += perCycle) {
    const seen = new Set<string>();
    for (let day = start; day < start + perCycle; day++) {
      const qs = dailyQuestions(day);
      if (qs.length !== DAILY_COUNT) fail(`day ${day} has ${qs.length} questions`);
      if (qs.join() !== dailyQuestions(day).join()) fail(`day ${day} is not the same every time`);
      for (const id of qs) {
        if (seen.has(id)) fail(`day ${day} repeats ${id} within its cycle`);
        seen.add(id);
      }
    }
  }
  if (dailyQuestions(1).join() === dailyQuestions(1 + perCycle).join()) fail('cycles should be shuffled differently');
  for (let day = 2; day < 800; day++) {
    const before = new Set(dailyQuestions(day - 1));
    const same = dailyQuestions(day).filter((id) => before.has(id));
    if (same.length) fail(`day ${day} repeats ${same.join()} from the day before`);
  }
  const ores = dailyQuestion('ores');
  const hit = checkDaily(ores, 'nether gold ore');
  if (!hit.ok || hit.result.tier !== 'legendary' || hit.result.points !== 100) fail('Nether Gold Ore should be a legendary daily answer');
  const miss = checkDaily(ores, 'bedrock');
  if (miss.ok || miss.why !== 'none') fail('Bedrock is not an ore');
  if (oneIn(50) !== 2 || oneIn(4) !== 25 || oneIn(0.3) !== 350) fail(`oneIn: ${oneIn(50)} ${oneIn(4)} ${oneIn(0.3)}`);
  const gone = { index: null, tier: null, points: 0 };
  const share = shareText(3, [hit.ok ? hit.result : gone, gone, { index: 0, tier: 'common', points: 10 }, gone, gone], 'https://example.com');
  if (!share.includes('#3') || !share.includes('🟨⬛⬜⬛⬛ 110/500')) fail(`share text: ${share}`);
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
