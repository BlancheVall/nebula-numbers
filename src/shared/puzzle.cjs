// Nebula Numbers — shared daily-puzzle generator.
// Pure, dependency-free, deterministic: the same date string always yields the
// same puzzle. Works as an ES module (server) and as a plain browser global
// (client loads it with a <script> tag before app.js).
// Puzzle design: 6 starting numbers, combine two at a time with + - x / to
// reach the target. The target is built by reverse construction, so every
// daily puzzle is guaranteed solvable.

(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof exports !== 'undefined') Object.assign(exports, api);
  root.NebulaPuzzle = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  // FNV-1a 32-bit hash of a string -> unsigned int seed.
  function hashString(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  // mulberry32 PRNG.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  // YYYY-MM-DD in UTC for a Date (defaults to now).
  function dateKey(d) {
    const t = d || new Date();
    return t.toISOString().slice(0, 10);
  }

  // Puzzle number: days since launch (2026-12-09 = #1).
  function puzzleNumber(key) {
    const launch = Date.UTC(2026, 11, 9);
    const day = Date.parse(key + 'T00:00:00Z');
    return Math.max(1, Math.round((day - launch) / 86400000) + 1);
  }

  // One construction step: combine two numbers with a random valid operation.
  // Returns null if no valid operation exists for the pair.
  function combine(a, b, rng) {
    const ops = [];
    const sum = a + b;
    if (sum <= 999) ops.push({ op: '+', value: sum });
    if (a !== b) ops.push({ op: '-', value: Math.abs(a - b) });
    const prod = a * b;
    if (prod <= 999 && prod > 0) ops.push({ op: 'x', value: prod });
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    if (small !== 0 && big % small === 0) ops.push({ op: '/', value: big / small });
    if (ops.length === 0) return null;
    return pick(rng, ops);
  }

  // Build a puzzle for a date key. Guaranteed solvable by construction:
  // start from the 6 numbers and fold them together with random valid
  // operations until one number in 101..999 remains (or 4 folds done).
  function puzzleForDay(key) {
    const rng = mulberry32(hashString('nebula-numbers|' + key));
    const LARGE = [25, 50, 75, 100];
    for (let attempt = 0; attempt < 200; attempt++) {
      const small = [];
      for (let i = 0; i < 4; i++) small.push(1 + Math.floor(rng() * 10));
      const large = LARGE.slice();
      const l1 = large.splice(Math.floor(rng() * large.length), 1)[0];
      const l2 = large.splice(Math.floor(rng() * large.length), 1)[0];
      const start = small.concat([l1, l2]);

      // Fold: repeatedly combine a random pair until 1 number left.
      let pool = start.map((v) => ({ value: v, expr: String(v) }));
      const steps = [];
      let ok = true;
      while (pool.length > 1) {
        const i = Math.floor(rng() * pool.length);
        let j = Math.floor(rng() * pool.length);
        if (j === i) j = (j + 1) % pool.length;
        const a = pool[i];
        const b = pool[j];
        const c = combine(a.value, b.value, rng);
        if (!c) {
          ok = false;
          break;
        }
        const expr = '(' + a.expr + ' ' + c.op + ' ' + b.expr + ')';
        pool = pool.filter((_, k) => k !== i && k !== j);
        pool.push({ value: c.value, expr });
        steps.push({ a: a.value, b: b.value, op: c.op, value: c.value });
      }
      if (!ok || pool.length !== 1) continue;
      const target = pool[0].value;
      if (target < 101 || target > 999) continue;
      if (start.includes(target)) continue;
      // Don't make the answer a single starting number away from trivial:
      // require at least 3 folds.
      if (steps.length < 3) continue;
      return {
        date: key,
        number: puzzleNumber(key),
        numbers: start,
        target,
        par: steps.length,
        solution: steps,
      };
    }
    // Extremely unlikely fallback (deterministic, still solvable by design).
    return {
      date: key,
      number: puzzleNumber(key),
      numbers: [3, 6, 7, 9, 25, 50],
      target: 300,
      par: 1,
      solution: [{ a: 50, b: 6, op: 'x', value: 300 }],
    };
  }

  // Validate a proposed operation on two values. Returns the result or null.
  function applyOp(a, b, op) {
    if (op === '+') {
      const v = a + b;
      return v <= 999 ? v : null;
    }
    if (op === '-') {
      const v = Math.abs(a - b);
      return v > 0 ? v : null;
    }
    if (op === 'x') {
      const v = a * b;
      return v <= 999 && v > 0 ? v : null;
    }
    if (op === '/') {
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      return small !== 0 && big % small === 0 ? big / small : null;
    }
    return null;
  }

  // Score for a win: 1000 base + 100 per unused move (max 5 moves from 6 tiles).
  function scoreForWin(movesUsed) {
    return 1000 + Math.max(0, 5 - movesUsed) * 100;
  }

  return { hashString, mulberry32, dateKey, puzzleNumber, puzzleForDay, applyOp, scoreForWin };
});
