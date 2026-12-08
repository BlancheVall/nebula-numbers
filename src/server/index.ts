// Nebula Numbers — Devvit Web server (Hono).
// Endpoints:
//   GET  /api/init         -> today's puzzle + today's stats + already-played flag
//   POST /api/complete     -> record a finished daily game (one scored play / player / day)
//   GET  /api/leaderboard  -> today's top 10
// The client falls back to a locally generated puzzle if this server is
// unreachable, so the game never hard-fails.
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer, getServerPort, context, reddit, redis } from '@devvit/web/server';
import Puzzle from '../shared/puzzle.cjs';

const app = new Hono();

const dayKey = () => Puzzle.dateKey(new Date());
const keys = {
  played: (day: string, userId: string) => `nn:day:${day}:played:${userId}`,
  scores: (day: string) => `nn:day:${day}:scores`,
  players: (day: string) => `nn:day:${day}:players`,
  wins: (day: string) => `nn:day:${day}:wins`,
};

async function dayStats(day: string) {
  try {
    const players = Number((await redis.get(keys.players(day))) || 0);
    const wins = Number((await redis.get(keys.wins(day))) || 0);
    let best: number | null = null;
    try {
      const top = await redis.zRange(keys.scores(day), 0, 0, { REV: true } as any);
      if (Array.isArray(top) && top.length > 0) {
        const entry: any = top[0];
        best = typeof entry === 'object' ? Number(entry.score ?? entry) : Number(entry);
      }
    } catch {
      best = null;
    }
    return { players, wins, best };
  } catch {
    return { players: 0, wins: 0, best: null };
  }
}

app.get('/api/init', async (c) => {
  try {
    const day = dayKey();
    const puzzle = Puzzle.puzzleForDay(day);
    const { userId } = context as { userId?: string };
    let username: string | null = null;
    try {
      username = (await reddit.getCurrentUsername()) ?? null;
    } catch {
      username = null;
    }
    let alreadyPlayed = false;
    if (userId) {
      try {
        alreadyPlayed = (await redis.get(keys.played(day, userId))) === '1';
      } catch {
        alreadyPlayed = false;
      }
    }
    const stats = await dayStats(day);
    return c.json({ puzzle, stats, alreadyPlayed, username, loggedIn: Boolean(userId) });
  } catch (error) {
    console.error('init failed', error);
    return c.json({ status: 'error', message: 'Could not load the game' }, 500);
  }
});

app.post('/api/complete', async (c) => {
  try {
    const { userId } = context as { userId?: string };
    if (!userId) return c.json({ status: 'error', message: 'Log in to play' }, 401);
    const body = (await c.req.json()) as { score?: unknown; won?: unknown };
    const score = typeof body.score === 'number' && Number.isFinite(body.score)
      ? Math.max(0, Math.min(1500, Math.round(body.score)))
      : 0;
    const won = body.won === true;
    const day = dayKey();

    // Atomic: only the first completion per player per day counts.
    const first = (await redis.incrBy(keys.played(day, userId), 1)) === 1;
    if (!first) return c.json({ ok: true, counted: false });

    let username = 'anonymous';
    try {
      username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    } catch {
      username = 'anonymous';
    }
    await redis.zAdd(keys.scores(day), { member: username, score } as any);
    await redis.incrBy(keys.players(day), 1);
    if (won) await redis.incrBy(keys.wins(day), 1);
    return c.json({ ok: true, counted: true });
  } catch (error) {
    console.error('complete failed', error);
    return c.json({ status: 'error', message: 'Could not save your result' }, 500);
  }
});

app.get('/api/leaderboard', async (c) => {
  try {
    const day = dayKey();
    let rows: { user: string; score: number }[] = [];
    try {
      const top = await redis.zRange(keys.scores(day), 0, 9, { REV: true } as any);
      rows = (Array.isArray(top) ? top : []).map((e: any) => ({
        user: typeof e === 'object' ? String(e.member ?? e.value ?? '?') : String(e),
        score: typeof e === 'object' ? Number(e.score ?? 0) : 0,
      }));
    } catch {
      rows = [];
    }
    return c.json({ day, rows });
  } catch (error) {
    console.error('leaderboard failed', error);
    return c.json({ status: 'error', message: 'Could not load the leaderboard' }, 500);
  }
});

serve({
  fetch: app.fetch,
  // @ts-ignore - createServer is provided by the Devvit runtime
  createServer,
  port: getServerPort(),
});
