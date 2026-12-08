# SUBMIT_GUIDE — Nebula Numbers (Reddit Game of the Day Hackathon)

**Deadline: Tuesday Dec 9, 2026, 13:00 AEDT (Dec 8, 18:00 PT).**
**Winners announced: on/around Dec 17, 2026.**
**Total prizes: $35,000** — Best Daily Game $15,000 · Best Ported Daily Game
$6,000 · Honourable Mentions $1,000 ×10 · Devvit Helper $500 ×6 · Feedback
$200 ×5.

## What Muse already did (you do NOT need to redo)

- ✅ Built the full game in `~/workspace/reddit-daily-game/` (Devvit Web app,
  name **`nebula-numbers`**).
- ✅ Verified the puzzle generator (60 days, all solvable) and play-tested
  the game in a real browser (screenshots in `screenshots/`).
- ✅ Wrote the detailed `README.md` in the app root (required by the rules).
- ✅ Built it: `dist/client` + `dist/server/index.cjs` are ready.

## What Muse could NOT do (needs your accounts — do NOT skip)

Muse has no Reddit account, no Devpost account, and no Devvit login, and it
must not create accounts or credentials for you. **Only you can do this
part.** Budget **45–60 minutes** total. Aim to start by **11:30 AEDT** at
the latest so there is slack before 13:00.

---

## Step 1 — Devpost: register (5 min)

1. Go to https://redditgameofday2026.devpost.com/
2. Click **"Join Hackathon"** (free — create a Devpost account or log in).
3. Leave the page open; you will come back in Step 5 to submit.

## Step 2 — Devvit: set up your developer account (10 min)

1. Go to https://developers.reddit.com/ and sign in with your Reddit account.
2. Accept the **Developer Terms** when asked ("finish setting up your
   developer account").
3. On your computer, in `~/workspace/reddit-daily-game/`:
   ```bash
   npm install        # already done, but safe to re-run
   npm run build      # rebuilds dist/
   npx devvit login   # a browser tab opens — log in and click Allow
   ```
4. Start a playtest:
   ```bash
   npm run dev        # runs: devvit playtest
   ```
   - It prints a URL like `https://www.reddit.com/r/nebula-numbers_dev/?playtest=nebula-numbers`.
   - Open it, play today's puzzle, and check the leaderboard card loads.
   - If it says **"Your app doesn't exist yet"**, run
     `npx devvit init --force` once, then `npm run dev` again.
   - Leave the terminal running while you test; every save rebuilds.

## Step 3 — Upload the app (5 min, DO NOT publish)

```bash
npm run deploy       # runs: npm run build && devvit upload
```

- After upload, your app listing exists at:
  **https://developers.reddit.com/apps/nebula-numbers**
  (copy this link — it goes on the Devpost submission form).
- ⚠️ **Do NOT run `devvit publish` and do NOT submit the app for
  publishing/review.** The rules say the app stays private on Devvit:
  upload and playtest only.

## Step 4 — Demo post (10–15 min)

The judges need a link to a Reddit post running the game.

1. Use a **public subreddit with fewer than 200 members**. Easiest: the
   playtest subreddit `r/nebula-numbers_dev` is private — instead, create
   your own tiny public test subreddit (or use any small public subreddit
   you moderate), then **install the app** on it from
   developers.reddit.com/apps/nebula-numbers.
   - Alternative if the subreddit is not public: install
     https://developers.reddit.com/apps/devvit-dev-bot into it so admins
     can join automatically.
2. In that subreddit, create a post with the app (the installed app appears
   as a post option). Play it once in the post to confirm it works.
3. Copy the **post link** — it goes on the Devpost submission form.

## Step 5 — Submit on Devpost (10 min, before 13:00 AEDT)

Go to https://redditgameofday2026.devpost.com/ → **"Enter a Submission"**
and fill in:

| Field | What to put |
|---|---|
| App listing link | `https://developers.reddit.com/apps/nebula-numbers` |
| Demo post link | The link from Step 4 |
| Text description | Paste the text in the box below |
| README.md | Already in the app root (`README.md`) — no action needed |
| Demo video | Optional — skipped (screenshots in `screenshots/` can be attached as images instead) |
| Public repo link | Optional — `https://github.com/BlancheVall/nebula-numbers` (if the repo was pushed; if not, leave blank) |

### Paste-ready description

> **Nebula Numbers** — a daily numbers puzzle that lives inside a Reddit
> post. Every day you get 6 numbers and one target. Tap two numbers, pick
> an operation (+ − × ÷), and combine them into a new number. Reach the
> target exactly to win — fewer moves means more points. One puzzle a day,
> the same for everyone, with a new puzzle at UTC midnight; win to keep
> your 🔥 streak alive, then share your result in the comments and challenge
> the sub.
>
> Features: a new deterministic puzzle every day (guaranteed solvable —
> every puzzle is built by reverse construction and verified); scoring
> (1000 points + 100 per unused move); daily streaks; a shareable emoji
> result; practice mode with random puzzles; a daily leaderboard and
> player counts powered by Devvit Redis (one scored play per player per
> day); undo, reset, and reveal-solution; a starfield canvas and a
> mobile-friendly layout that fits the Reddit post. Built with Devvit Web
> (vanilla JS client, Hono server, Redis). The app is private on Devvit
> (uploaded and playtested only, not published).

Click **Submit**. You can save a draft first and submit before 13:00 AEDT —
after the deadline you cannot change the submission.

---

## Checklist (tick off before 13:00 AEDT)

- [ ] Joined the hackathon on Devpost (Step 1)
- [ ] Devvit developer account set up (Step 2)
- [ ] Playtested at `r/nebula-numbers_dev` — game loads and plays
- [ ] `npm run deploy` uploaded the app — listing link works (Step 3)
- [ ] Demo post live in a public subreddit with < 200 members (Step 4)
- [ ] Devpost submission filed with app link + demo post link + description (Step 5)
- [ ] Did **NOT** publish the app on Devvit

## If something goes wrong

- **"Please finish setting up your developer account"** → open the
  developer account page in the browser, accept the terms, then choose
  "I have finished setting up my developer account; check again".
- **"Your app doesn't exist yet"** → `npx devvit init --force`, then
  `npm run dev` again.
- **Leaderboard shows "—"** → the server isn't reachable from the post;
  the game still works (it generates the puzzle locally). Re-upload and
  re-check; if it persists, submit anyway — the game itself is the entry.
- **Out of time?** The Devpost submission only needs the app link, the demo
  post link, and the description. The video and public repo link are
  optional — skip them rather than missing the deadline.
