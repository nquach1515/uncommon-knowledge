# Uncommon Knowledge

A Minecraft trivia game for 1 to 4 players, online with friends or against bots, where the rarer your answer, the more it
scores, plus a Daily Dig: the same five questions for everyone each day.
Read README.md first: it explains the rules, how rarity works and the architecture. Its code is built like Rummy Tiles
(nquach1515/rummy-tiles) and Shengji (nquach1515/shengji), but it has its own look.

## Layout
- `src/game/`: the question bank (`bank.ts`), rarity tiers (`rarity.ts`), answer matching (`match.ts`), the rules
  (`engine.ts`), the bots (`bot.ts`), and the Daily Dig's schedule and scoring (`daily.ts`).
- `src/net/`: networking.
  - `host.ts`: the host's browser runs the game.
  - `client.ts`: the player side.
  - `relay.ts`: the socket watchdog.
  - `protocol.ts`: the message types.
- `src/ui/`: React components. `Game.tsx` is the game screen, `Daily.tsx` the Daily Dig, and `Oddie.tsx` the mascot.
- `relay/`: a Cloudflare Worker with one Durable Object per game code (the same code as Rummy Tiles' relay).
- `site/worker.js`: serves the site and sends `/room/*` to the relay.

## Rules for changes
- Commit and push only when the user asks. Run `git pull --rebase` before pushing.
- Pushing to main deploys the site and the relay automatically, through GitHub Actions: to Cloudflare, and to GitHub
  Pages (`pages.yml`, built with `VITE_ONLINE=0`, so no online play there).
- Never set GitHub secrets or Cloudflare credentials. The user sets them.
- Players must not see a question's answer list before the round ends. `viewFor()` sends `reveal` only in the reveal
  and over phases.
- Rarity is relative to each question (cumulative share of commonness). Keep it that way unless the user decides
  otherwise.
- After any change to the bank, matching, rarity, rules or the Daily Dig, `npm run sim` must pass. It also checks that
  autocorrect never turns a real answer from one question into a different answer of another; add a sim case for any
  matching complaint.
- Adding or removing a question reshuffles the Daily Dig for the days that follow, so everyone gets the new schedule
  at once. Mention this when changing the bank.
- The look is an original pixel-art block game, and must stay distinct from Rummy Tiles and Shengji:
  - a daytime sky over a strip of grass and dirt; night (dark mode) has stars, a square moon and deepslate panels
  - Pixelify Sans for words, Silkscreen for labels and numbers (ligatures off: they draw odd glyphs)
  - sandstone panels with pixel bevels and notched corners, beveled block buttons, slot-style choices
  - Oddie as a pixel sprite whose moves land in steps, with speech bubbles
  - four rarity ore colors (stone, emerald, diamond, gold) and a color for each seat (redstone, prismarine, amethyst,
    copper); hearts for lives
  - quiet 8-bit sounds
- Never use Minecraft's own textures, fonts, logo, characters or sounds, or its name as the game's brand. Keep the
  "Not an official Minecraft product" disclaimer on the title screen and the privacy page.
- Check UI changes at phone size (390×844) and desktop size.
- The privacy policy (`public/privacy.html`) says nothing about players is stored. Any new data collection needs a
  policy update.

## Verify
- `npm run typecheck`
- `npm run sim`
- For anything in the browser or network, use the `test-locally` skill: local relay and Vite, plus muted Playwright.
