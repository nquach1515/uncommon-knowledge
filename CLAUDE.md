# Uncommon Knowledge

A trivia game for 1 to 4 players, online with friends or against bots, where the rarer your answer, the more it scores.
Read README.md first: it explains the rules, how rarity works and the architecture. Its code is built like Rummy Tiles
(nquach1515/rummy-tiles) and Shengji (nquach1515/shengji), but it has its own look.

## Layout
- `src/game/`: the question bank (`bank.ts`), rarity tiers (`rarity.ts`), answer matching (`match.ts`), the rules
  (`engine.ts`), and the bots (`bot.ts`).
- `src/net/`: networking.
  - `host.ts`: the host's browser runs the game.
  - `client.ts`: the player side.
  - `relay.ts`: the socket watchdog.
  - `protocol.ts`: the message types.
- `src/ui/`: React components. `Game.tsx` is the game screen, and `Oddie.tsx` is the mascot.
- `relay/`: a Cloudflare Worker with one Durable Object per game code (the same code as Rummy Tiles' relay).
- `site/worker.js`: serves the site and sends `/room/*` to the relay.

## Rules for changes
- Commit and push only when the user asks. Run `git pull --rebase` before pushing.
- Pushing to main deploys the site and the relay automatically, through GitHub Actions.
- Never set GitHub secrets or Cloudflare credentials. The user sets them.
- Players must not see a question's answer list before the round ends. `viewFor()` sends `reveal` only in the reveal
  and over phases.
- Rarity is relative to each question (cumulative share of commonness). Keep it that way unless the user decides
  otherwise.
- After any change to the bank, matching, rarity or rules, `npm run sim` must pass.
- The look is a field guide, and must stay distinct from Rummy Tiles and Shengji (no chunky tiles, rounded candy
  panels or press-down buttons):
  - warm paper with grain and printer's ink; a night edition (dark mode) swaps paper and ink
  - Fraunces (serif, with its soft and wonky italics) for words, IBM Plex Mono for labels and numbers
  - hairline rules, ledger rows, dotted leaders, rubber stamps for rarity, choices circled as if by pencil
  - Oddie drawn as an engraving in the margin, with italic margin notes
  - four rarity inks (graphite, moss, indigo, gold leaf) and an ink for each seat (vermilion, teal, violet, umber)
  - quiet sounds
- Check UI changes at phone size (390×844) and desktop size.
- The privacy policy (`public/privacy.html`) says nothing about players is stored. Any new data collection needs a
  policy update.

## Verify
- `npm run typecheck`
- `npm run sim`
- For anything in the browser or network, use the `test-locally` skill: local relay and Vite, plus muted Playwright.
