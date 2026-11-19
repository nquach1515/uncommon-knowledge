---
name: test-locally
description: Run Uncommon Knowledge and its relay locally and check a change in a real browser (muted Playwright), including online games and reconnects. Use before telling the user a UI, network or game change works.
---

# Test Uncommon Knowledge locally

## 1. Start the servers (in the background)
- Relay: `cd relay && npm install && npx wrangler dev --config wrangler.toml --port 8799`
  You must pass `--config`. Without it wrangler uses the site's wrangler.jsonc.
- Site: `VITE_RELAY_URL=ws://localhost:8799 npx vite --port 5199 --strictPort`. The game is at http://localhost:5199/

## 2. Browser scripts
Put the scripts in the scratchpad, not the repo.
- **Every browser must be muted.** Add this to each context:
  ```js
  await ctx.addInitScript(() => { try { localStorage.setItem('uk-muted', '1'); } catch {}
    const C = window.AudioContext; if (C) window.AudioContext = class extends C { constructor(o) { super(o); super.suspend(); } resume() { return Promise.resolve(); } }; });
  ```
- Prefer `getByRole` to `getByText`.
- Log errors with `p.on('pageerror', …)`.
- Check results in localStorage: games against bots save to `uk-solo-session`, hosted games to `uk-host-session`.
- To test a particular moment (one question, a legendary answer, the last round), build a state with the engine in a
  script, write it as `uk-solo-session` (`{ code: 'SOLO', state, seats, settings, savedAt }`, with your seat's clientId
  also set as `uk-client-id`), and press **Resume your game**.
- Check that the page never scrolls sideways, and that the answer box stays on screen.
- For an online game, give the host and each player its own context.
- For phone layouts, set the viewport to 390×844. For desktop, use 1280×860.

## 3. Also run
- `npm run typecheck`
- After game or bot changes: `npm run sim`

Stop the servers when you're done. Report what you checked and what you didn't.
