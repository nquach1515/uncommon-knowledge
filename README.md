# Uncommon Knowledge

> *Everyone knows that. Do you know this?*

A trivia game for 1 to 4 players, online with friends or against bots, where **the rarer your answer, the more it
scores.** No accounts and no database: a tiny relay server forwards messages.

## How it plays

- Each round asks for one thing from a list, like *Name a US state*. Players take turns giving an answer nobody has
  said yet this round.
- Every turn has a **timer**. A wrong or repeated answer only costs time. Running out of time costs a **life** (one of
  Oddie's feathers). Lose them all and you're out, though your score still counts.
- Every **150 points** earns a feather back, up to 5.
- When a round ends, everyone sees the **full list** with each answer's rarity and who said what.
- The game ends after the last round (5, 10 or 15), or when everyone is out. The highest score wins.
- Turns per round: 3 when you play alone, 4 with two players (twice around), one each with three or four.

## Rarity

Every question has a closed list of answers (`src/game/bank.ts`), so typed answers can be checked. Each answer carries
a **commonness**: an estimate of what percent of people would name it.

Rarity is **relative to the question** (`src/game/rarity.ts`). Sort the answers from most to least common and add up
their commonness as you go:

| Tier | Where it falls | Points |
|------|----------------|--------|
| ⚪ Common | the answers making up the first 50% of all mentions | 10 |
| 🟢 Uncommon | the next 30% | 25 |
| 🔵 Rare | the next 15% | 50 |
| 🟡 Legendary | the last 5%: **UNCOMMON KNOWLEDGE!** | 100 |

So Delaware is Legendary among the 50 states even though more people know it than know Ytterbium, and every question
has a spread of tiers however long its list. With fixed cut-offs, short lists had no rare answers at all and long
lists were almost all Legendary.

The commonness numbers are hand-made estimates for now. The next step would be to learn them from real games: count
how often each answer is given (anonymously, per question) and blend those counts into the estimates as they
accumulate. That needs a small store beside the relay and an update to the privacy page.

### Matching answers

`src/game/match.ts` ignores case, accents, punctuation, "the", "&" and "St.", and accepts aliases (Holland →
Netherlands, FDR, Big Dipper). Small typos are forgiven (one in words of 5 to 9 letters, two from 10) when they point at
just one answer. An alias shared by two answers (Roosevelt, Bush, Congo) asks the player to be more specific. Team
questions also accept a city in front ("Los Angeles Lakers").

### Adding a question

Add a `q(id, category, prompt, list)` to `BANK`. Answers are `Name|alias|alias=commonness`, separated by `;`. Then run
`npm run sim`. It checks that every answer matches itself, that no name is listed twice, and that each question has at
least two Rare or Legendary answers.

## Oddie the Owl 🦉

The mascot (`src/ui/Oddie.tsx`), drawn as a field-guide engraving, is a knowledge owl who's a little off: mismatched socks (one striped, one
polka-dot), a crooked graduation cap, and one eye always a bit wider than the other.

- **Common:** a slow, bored blink. "Yawn… everyone says that."
- **Uncommon:** a curious head tilt
- **Rare:** feathers puff up and eyes go wide
- **Legendary:** a full owl head-turn, while the gold stamp comes down
- **Out of time:** droops while a feather floats away

## How it works

It's built the same way as [Rummy Tiles](https://github.com/nquach1515/rummy-tiles) and
[Shengji](https://github.com/nquach1515/shengji), but looks nothing like them: it's a naturalist's field guide.
Answers are "sightings" logged in a ledger and stamped with their rarity, a legendary one brings down a gold
"Uncommon Knowledge" stamp, and each round ends on a birder's checklist. Warm paper and ink by day, a night edition in
dark mode.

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

## Deploy (Cloudflare)

Every push to `main` deploys through GitHub Actions. It needs the repository secrets `CLOUDFLARE_API_TOKEN` (an "Edit
Cloudflare Workers" token) and `CLOUDFLARE_ACCOUNT_ID`:

- `.github/workflows/relay.yml` deploys the relay when `relay/` changes. Deploy it first: the site binds to it.
- `.github/workflows/cloudflare.yml` builds the game and deploys the site (`wrangler.jsonc`, `site/worker.js`), which
  serves `dist/` and passes `/room/*` to the relay, so the page and its game connection share one hostname.
