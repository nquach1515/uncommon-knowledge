# Uncommon Knowledge

> *Everyone knows that. Do you know this?*

A trivia game about the blocky world of Minecraft, for 1 to 4 players, online with friends or against bots, where
**the rarer your answer, the more it scores.** There's also a **Daily Dig**: the same five questions for everyone, every
day. No accounts and no database: a tiny relay server forwards messages.

> Unofficial fan trivia. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.

## How it plays

- Each round asks for one thing from a list, like *Name a mob that never attacks*. Players take turns giving an answer
  nobody has said yet this round.
- Every turn has a **timer**. A wrong or repeated answer only costs time. Running out of time costs a **heart**. Lose
  them all and you're out, though your score still counts.
- Every **150 points** earns a heart back, up to 5.
- When a round ends, everyone sees the **full list** with each answer's rarity and who said what.
- The game ends after the last round (5, 10 or 15), or when everyone is out. The highest score wins.
- Turns per round: 3 when you play alone, 4 with two players (twice around), one each with three or four.
- Bots come in three levels: wood, iron and diamond.

## The Daily Dig

Everyone gets the same five questions each day (by their own calendar date), and gives **one answer** to each, with
30 seconds per question. Wrong guesses only cost time; running out scores nothing. The best possible score is 500.

- `src/game/daily.ts` numbers the days from Daily Dig #1 on 1 December 2026 and deals the bank out in a fixed shuffle,
  so no question comes back until the whole bank has been used (every eight days with 40 questions), and no day repeats
  a question from the day before.
- After each answer you see how rare it was ("about 1 in 25 players would say it") and the rarest answers you could
  have given. At the end there's a shareable row of colored squares, like `🟩⬜🟨🟦⬛ 185/500`.
- Progress is kept in the browser (`uk-daily`), so a refresh resumes the dig and a day can't be replayed. Played, best
  and streak are kept beside it (`uk-daily-stats`). Nothing is sent anywhere.
- A link with `?dig` (what the share text contains) opens straight into today's dig.
- Adding or removing questions changes the schedule for the days that follow. A dig already started keeps its own
  questions.

## Rarity

Every question has a closed list of answers (`src/game/bank.ts`), so typed answers can be checked. Each answer carries
a **commonness**: an estimate of what percent of people would name it.

Rarity is **relative to the question** (`src/game/rarity.ts`). Sort the answers from most to least common and add up
their commonness as you go:

| Tier | Where it falls | Points |
|------|----------------|--------|
| ⬜ Common | the answers making up the first 50% of all mentions | 10 |
| 🟩 Uncommon | the next 30% | 25 |
| 🟦 Rare | the next 15% | 50 |
| 🟨 Legendary | the last 5%: **UNCOMMON KNOWLEDGE!** | 100 |

So Nether Gold is Legendary among the 11 ores even though more people know it than know the End Barrens biome, and
every question has a spread of tiers however long its list. With fixed cut-offs, short lists had no rare answers at all
and long lists were almost all Legendary.

The commonness numbers are hand-made estimates for now. The next step would be to learn them from real games: count
how often each answer is given (anonymously, per question) and blend those counts into the estimates as they
accumulate. That needs a small store beside the relay and an update to the privacy page.

### Matching answers

`src/game/match.ts` is forgiving where people are sloppy and strict where a guess could land on the wrong answer:

- Case, accents, punctuation, spaces, "the", "&" and "St." don't matter ("Enderdragon", "jack o lantern").
- Aliases count: old names (Zombie Pigman → Zombified Piglin, Mesa → Badlands) and shorthand (Prot, Eff, FF, Regen).
- Plurals count both ways ("Creepers", "Endermen", "Wolves", "Sweet Berry").
- A question's filler words are ignored, so "Diamond Ore", "Dark Oak Planks" and "Music Disc Cat" all count.
- Small typos and swapped letters are forgiven when they point at just one answer: one in words of 4 to 8 letters, two
  from 9. Four-letter words must have the right first letter and length, so Coral isn't Coal and Goat isn't Boat.
- A real answer from anywhere in the bank is never "corrected": Villager doesn't become Pillager, nor Carrot Parrot.
- An alias shared by two answers (Tulip, Blacksmith, Fish) asks the player to be more specific.

`npm run sim` checks around a hundred typed answers both ways, and that no answer from one question is corrected into
a different answer of another.

### Adding a question

Add a `q(id, category, prompt, list, filler?)` to `BANK`. Answers are `Name|alias|alias=commonness`, separated by `;`;
`filler` is a space-separated list of words to ignore. Then run `npm run sim`. It checks that every answer matches
itself, that no name is listed twice, that each question has at least two Rare or Legendary answers, and that the Daily
Dig schedule still works.

## Oddie the Owl 🦉

The mascot (`src/ui/Oddie.tsx`), drawn as pixel art, is a knowledge owl who's a little off: mismatched socks (one
striped, one polka-dot), a crooked graduation cap, and one eye always a bit wider than the other. He moves in steps,
like a sprite.

- **Common:** a slow, bored blink. "Everyone's got one of those."
- **Uncommon:** a curious head tilt
- **Rare:** puffs up and his eyes go wide
- **Legendary:** a full owl head-turn and a hop, while the gold "Uncommon Knowledge!" banner drops in
- **Out of time:** droops while a heart drops away

## How it works

It's built the same way as [Rummy Tiles](https://github.com/nquach1515/rummy-tiles) and
[Shengji](https://github.com/nquach1515/shengji), but looks nothing like them: it's an original pixel-art look for a
block game. A daytime sky over a strip of grass and dirt, sandstone panels with pixel bevels, pixel fonts (Pixelify
Sans and Silkscreen), rarity badges in four ore colors, and hearts for lives. Night (dark mode) brings out the stars and
turns the panels to deepslate. Everything is drawn from scratch: no textures, fonts or art from Minecraft itself.

- It's a static site (Vite + React + TypeScript).
- Multiplayer goes through a small WebSocket relay (`relay/`, a Cloudflare Worker with one Durable Object per game
  code), the same relay code as Rummy Tiles, deployed as its own Worker (`uncommon-knowledge-relay`). The relay only
  forwards messages and stores nothing.
- The **host's browser runs the game**: it picks the questions, checks answers, keeps the clock and runs the bots.
  Players never receive the answer list until the round is over.
- If the host refreshes, **Resume game** brings everyone back. If a friend drops out, the host can put a bot in their
  seat until they return.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173 (solo and bot games work without the relay)
npm run sim        # bank, matching and rules checks, plus bot-vs-bot games
npm run build      # production build in dist/
```

For online games locally, run the relay too: `cd relay && npm install && npx wrangler dev --config wrangler.toml --port 8799`,
then `VITE_RELAY_URL=ws://localhost:8799 npm run dev`.

## Deploy

### GitHub Pages (for now)

`.github/workflows/pages.yml` publishes the game on every push to `main` (or by hand from the Actions tab), at
`https://<owner>.github.io/uncommon-knowledge/`. It's a static site with no relay, so it's built with `VITE_ONLINE=0`:
the Daily Dig and games against bots work, and hosting or joining online games is hidden.

One-time setup: Settings → Pages → Source: **GitHub Actions**. On a private repository, Pages needs a paid GitHub plan,
and the published site is public either way.

### Cloudflare (everything, including online play)


Every push to `main` deploys through GitHub Actions. It needs the repository secrets `CLOUDFLARE_API_TOKEN` (an "Edit
Cloudflare Workers" token) and `CLOUDFLARE_ACCOUNT_ID`:

- `.github/workflows/relay.yml` deploys the relay when `relay/` changes. Deploy it first: the site binds to it.
- `.github/workflows/cloudflare.yml` builds the game and deploys the site (`wrangler.jsonc`, `site/worker.js`), which
  serves `dist/` and passes `/room/*` to the relay, so the page and its game connection share one hostname.
