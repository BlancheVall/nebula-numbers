# Nebula Numbers — a daily numbers puzzle for Reddit

**Nebula Numbers** is an original daily game built on **Devvit Web** for the
**Reddit Game of the Day Hackathon** (Devpost, deadline Dec 9, 2026 13:00 AEDT).

> Every day you get 6 numbers and one target. Tap two numbers, pick an
> operation (+ − × ÷), and combine them into a new number. Reach the target
> **exactly** to win. Fewer moves = more points. One puzzle a day, the same
> for everyone — win to keep your 🔥 streak alive, then share your result.

## How to play

1. You start with **6 numbers** (four small 1–10, two large 25/50/75/100).
2. Tap **two numbers**, then an operation. The two numbers are used up and
   replaced by the result. Division only works when it divides evenly, and
   results must stay between 1 and 999.
3. Reach the **target exactly** to win. You have at most 5 moves (6 numbers).
4. Score: **1000 points** for solving, **+100 per unused move** (max 1500).
5. **Undo**, **Reset**, and **Reveal solution** are always available.
6. **Practice mode** (🎲) gives you a random puzzle that doesn't affect
   your streak. The daily puzzle is the only one that counts.
7. **Share result** copies a text summary (puzzle number, moves, score,
   streak) to paste into a comment.

## The daily loop

- One puzzle per **UTC day** — the same numbers and target for every player
  worldwide. (UTC midnight = 11:00 AEDT.)
- The puzzle is generated deterministically from the date, so the server and
  the client always agree, and past/future puzzles can be checked.
- **Guaranteed solvable:** the target is built by reverse construction —
  starting from the 6 numbers and folding them together with random valid
  operations. Verified: all 60 days from Dec 8, 2026 replay their recorded
  solution to the target.
- **Streaks** are kept in the browser (localStorage) and on the server
  (Redis, one scored play per player per day).
- **Leaderboard:** the server keeps a daily sorted set of best scores and
  counts players and solvers (shown in the "Today on Nebula Numbers" card).

## Tech

- **Devvit Web** — vanilla HTML/CSS/JS client (no framework, no client
  bundler), Hono server, Redis for daily state.
- `src/client/` — `game.html`, `styles.css`, `app.js` (the game).
- `src/shared/puzzle.cjs` — deterministic daily-puzzle generator, shared by
  the server and the client (the client loads it as a plain script and uses
  it as an offline fallback, so the game never hard-fails if the server is
  unreachable).
- `src/server/index.ts` — Hono app bundled to `dist/server/index.cjs`:
  `GET /api/init`, `POST /api/complete`, `GET /api/leaderboard`.
- `devvit.json` — app name `nebula-numbers`, single `default` entrypoint
  (`game.html`, tall), server entry `dist/server/index.cjs`, Redis permission.
- `tools/build.mjs` — copies the client to `dist/client` and bundles the
  server with esbuild. No client build step.

## Project structure

```
nebula-numbers/
├── README.md            # this file (required by the hackathon, in app root)
├── SUBMIT_GUIDE.md      # step-by-step submission instructions for Alvin
├── devvit.json          # Devvit app config (name: nebula-numbers)
├── package.json         # deps: @devvit/web, hono, @hono/node-server
├── .nvmrc               # Node 24
├── src/
│   ├── client/          # game.html, styles.css, app.js
│   ├── shared/puzzle.cjs
│   └── server/index.ts
├── tools/build.mjs
├── dist/                # built output (gitignored): dist/client + dist/server
└── screenshots/         # real-browser test screenshots
```

## Run it

```bash
npm install
npm run build          # -> dist/client + dist/server/index.cjs

# Standalone demo (no Devvit server; the client generates the puzzle locally):
npx serve dist/client  # or: python3 -m http.server --directory dist/client 8901
# open http://localhost:8901/game.html

# On Reddit (needs Alvin's Reddit + Devvit login — see SUBMIT_GUIDE.md):
npm run dev            # devvit playtest — creates r/nebula-numbers_dev
npm run deploy         # devvit upload (DO NOT publish — stays private)
```

## Testing done (Dec 9, 2026, before submission)

- **Puzzle generator:** 60 consecutive days generated and replayed — every
  recorded solution reproduces its target; 0 failures.
- **Real browser (Chromium, headless):** loaded the built client over HTTP,
  played today's puzzle (target 131 from 4, 3, 5, 6, 75, 100) to a win in
  5 moves, score 1000, streak badge updated, share/result card shown,
  practice mode verified. Zero page errors (one expected 404 for `/api/init`
  in standalone mode — the client falls back to local generation by design).
- Screenshots: `screenshots/01-start.png`, `02-win.png`, `03-practice.png`.
- **Server bundle:** builds cleanly (`dist/server/index.cjs`, 3.1 MB). It
  cannot run outside Reddit — it throws "subreddit is missing from Context"
  without Devvit runtime metadata, which is expected. It must be tested with
  `devvit playtest` under Alvin's account (see SUBMIT_GUIDE.md).

## Known limitations

- The daily puzzle rolls over at **UTC midnight** (11:00 AEDT), not Sydney
  midnight — the same for every player, which is the fair choice for a
  global Reddit game.
- The server's `context`/`reddit`/`redis` imports come from
  `@devvit/web/server`; they only resolve inside the Devvit runtime. If
  playtest reports an import error, the game still works standalone via the
  client fallback, but the leaderboard/streak sync would need a fix.
- No demo video was recorded (optional for submission). Screenshots in
  `screenshots/` can be attached to the Devpost submission instead.

## Originality

Nebula Numbers is an original game written for this hackathon. It is not a
clone of Wordle or any existing Reddit game. The numbers-combination
mechanic is a classic puzzle genre; the daily seed, scoring, streaks,
share format, UI, and code are all original to this project. No third-party
assets are used (starfield is drawn on canvas; the only emoji is a favicon).
