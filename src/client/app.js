// Nebula Numbers — client game logic (vanilla JS, no framework).
// Talks to the Devvit server at /api/* when running inside Reddit;
// falls back to a locally generated puzzle (same seed algorithm) so the
// game always works, including in the standalone demo.
(function () {
  'use strict';

  var P = window.NebulaPuzzle;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- starfield ----------
  (function stars() {
    var c = $('stars');
    if (!c) return;
    var ctx = c.getContext('2d');
    function size() {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, c.width, c.height);
      var rng = P.mulberry32(42);
      for (var i = 0; i < 130; i++) {
        var x = rng() * c.width;
        var y = rng() * c.height;
        var r = rng() * 1.6 + 0.3;
        ctx.globalAlpha = 0.25 + rng() * 0.65;
        ctx.fillStyle = rng() > 0.85 ? '#ffb000' : '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    window.addEventListener('resize', size);
    size();
  })();

  // ---------- state ----------
  var state = {
    puzzle: null,
    practice: false,
    tiles: [], // {id, value, made}
    nextId: 1,
    selected: [],
    moves: 0,
    log: [],
    history: [],
    over: false,
    won: false,
    score: 0,
    serverOk: false,
  };

  function todayKey() { return P.dateKey(new Date()); }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    setTimeout(function () { t.classList.add('hidden'); }, 2600);
  }

  // ---------- puzzle loading ----------
  async function loadPuzzle() {
    var key = todayKey();
    try {
      var res = await fetch('/api/init', { headers: { 'Accept': 'application/json' } });
      if (res.ok) {
        var data = await res.json();
        if (data && data.puzzle) {
          state.serverOk = true;
          return { puzzle: data.puzzle, stats: data.stats || null, alreadyPlayed: !!data.alreadyPlayed };
        }
      }
    } catch (e) { /* offline / standalone: fall through to local generation */ }
    return { puzzle: P.puzzleForDay(key), stats: null, alreadyPlayed: false };
  }

  function startPuzzle(puzzle, practice) {
    state.puzzle = puzzle;
    state.practice = !!practice;
    state.tiles = puzzle.numbers.map(function (v) { return { id: state.nextId++, value: v, made: false }; });
    state.selected = [];
    state.moves = 0;
    state.log = [];
    state.history = [];
    state.over = false;
    state.won = false;
    state.score = 0;
    $('targetNum').textContent = puzzle.target;
    $('puzzleLabel').textContent = (practice ? 'Practice' : 'Puzzle #' + puzzle.number);
    $('dateLabel').textContent = practice ? 'random day' : puzzle.date;
    $('resultCard').classList.add('hidden');
    $('shareNote').textContent = '';
    render();
  }

  // ---------- rendering ----------
  function render() {
    var wrap = $('tiles');
    wrap.innerHTML = '';
    state.tiles.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile' + (t.made ? ' made' : '') + (state.selected.indexOf(t.id) !== -1 ? ' selected' : '');
      b.textContent = t.value;
      b.disabled = state.over;
      b.addEventListener('click', function () { toggleSelect(t.id); });
      wrap.appendChild(b);
    });

    // operation buttons
    var ops = document.querySelectorAll('#ops button');
    var canOp = state.selected.length === 2 && !state.over;
    ops.forEach(function (btn) {
      var ok = false;
      if (canOp) {
        var a = tileById(state.selected[0]);
        var b = tileById(state.selected[1]);
        ok = a && b && P.applyOp(a.value, b.value, btn.getAttribute('data-op')) !== null;
      }
      btn.disabled = !ok;
    });

    $('movesLabel').textContent = 'Moves used: ' + state.moves + ' / 5';
    $('hint').textContent = state.over
      ? (state.won ? 'Solved! Share it before tomorrow brings a new puzzle.' : 'No more moves — reveal the solution or try practice.')
      : state.selected.length === 0
        ? 'Tap two numbers, then pick an operation.'
        : state.selected.length === 1
          ? 'Pick one more number.'
          : 'Now pick an operation below.';

    var log = $('log');
    log.innerHTML = '';
    if (state.log.length === 0) {
      var li = document.createElement('li');
      li.className = 'muted';
      li.textContent = 'No moves yet.';
      log.appendChild(li);
    } else {
      state.log.forEach(function (line) {
        var li = document.createElement('li');
        li.textContent = line;
        log.appendChild(li);
      });
    }
    $('undoBtn').disabled = state.history.length === 0 || state.over;
    $('resetBtn').disabled = state.moves === 0 || state.over;
  }

  function tileById(id) {
    for (var i = 0; i < state.tiles.length; i++) if (state.tiles[i].id === id) return state.tiles[i];
    return null;
  }

  function toggleSelect(id) {
    if (state.over) return;
    var i = state.selected.indexOf(id);
    if (i !== -1) state.selected.splice(i, 1);
    else if (state.selected.length < 2) state.selected.push(id);
    else state.selected = [state.selected[1], id];
    render();
  }

  function snapshot() {
    state.history.push({
      tiles: state.tiles.map(function (t) { return { id: t.id, value: t.value, made: t.made }; }),
      moves: state.moves,
      log: state.log.slice(),
    });
  }

  function applySelected(op) {
    if (state.selected.length !== 2 || state.over) return;
    var a = tileById(state.selected[0]);
    var b = tileById(state.selected[1]);
    if (!a || !b) return;
    var result = P.applyOp(a.value, b.value, op);
    if (result === null) return;
    snapshot();
    var label = a.value + ' ' + op + ' ' + b.value + ' = ' + result;
    state.tiles = state.tiles.filter(function (t) { return t.id !== a.id && t.id !== b.id; });
    state.tiles.push({ id: state.nextId++, value: result, made: true });
    state.moves += 1;
    state.log.push(label);
    state.selected = [];
    if (result === state.puzzle.target) return endGame(true, P.scoreForWin(state.moves));
    if (state.tiles.length === 1 || !anyMoveLeft()) return endGame(false, 0);
    render();
  }

  function anyMoveLeft() {
    for (var i = 0; i < state.tiles.length; i++) {
      for (var j = i + 1; j < state.tiles.length; j++) {
        var ops = ['+', '-', 'x', '/'];
        for (var k = 0; k < ops.length; k++) {
          if (P.applyOp(state.tiles[i].value, state.tiles[j].value, ops[k]) !== null) return true;
        }
      }
    }
    return false;
  }

  function endGame(won, score) {
    state.over = true;
    state.won = won;
    state.score = score;
    var card = $('resultCard');
    if (won) {
      $('resultEmoji').textContent = '🎉';
      $('resultTitle').textContent = 'You reached the target!';
      $('resultText').textContent = 'Solved in ' + state.moves + ' move' + (state.moves === 1 ? '' : 's') +
        ' (par ' + state.puzzle.par + ').';
      $('resultScore').textContent = score;
      if (!state.practice) bumpStreak();
      submitScore(score, true);
    } else {
      var best = null;
      state.tiles.forEach(function (t) { if (best === null || Math.abs(t.value - state.puzzle.target) < Math.abs(best - state.puzzle.target)) best = t.value; });
      $('resultEmoji').textContent = '🌠';
      $('resultTitle').textContent = 'So close — out of moves';
      $('resultText').textContent = 'Closest you got was ' + best + ' (target ' + state.puzzle.target + '). The solution is one tap away below.';
      $('resultScore').textContent = '0';
      submitScore(0, false);
    }
    $('againBtn').textContent = 'Practice another';
    card.classList.remove('hidden');
    render();
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---------- streak (local) ----------
  function streakKey() { return 'nebula-numbers-streak-v1'; }
  function readStreak() {
    try {
      var s = JSON.parse(localStorage.getItem(streakKey()) || 'null');
      return s && typeof s.streak === 'number' ? s : { streak: 0, lastDate: '' };
    } catch (e) { return { streak: 0, lastDate: '' }; }
  }
  function bumpStreak() {
    var s = readStreak();
    var key = todayKey();
    if (s.lastDate === key) return s.streak; // already counted today
    var y = new Date(Date.now() - 86400000);
    var yesterday = P.dateKey(y);
    var next = s.lastDate === yesterday ? s.streak + 1 : 1;
    try { localStorage.setItem(streakKey(), JSON.stringify({ streak: next, lastDate: key })); } catch (e) {}
    $('streakNum').textContent = next;
    return next;
  }
  function showStreak() { $('streakNum').textContent = readStreak().streak; }

  // ---------- server score ----------
  async function submitScore(score, won) {
    if (!state.serverOk || state.practice) return;
    try {
      await fetch('/api/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: score, won: won }),
      });
    } catch (e) { /* leaderboard is a bonus, not required */ }
  }

  function shareText() {
    var p = state.puzzle;
    var lines = [
      '🌌 Nebula Numbers #' + p.number,
      state.won
        ? '🎯 ' + p.target + ' in ' + state.moves + ' moves — ' + state.score + ' pts'
        : '🌠 Closest: ' + (state.tiles[0] ? state.tiles[0].value : '?') + ' (target ' + p.target + ')',
      '🔥 Streak: ' + readStreak().streak,
    ];
    return lines.join('\n');
  }

  // ---------- wire up ----------
  document.querySelectorAll('#ops button').forEach(function (btn) {
    btn.addEventListener('click', function () { applySelected(btn.getAttribute('data-op')); });
  });
  $('undoBtn').addEventListener('click', function () {
    var h = state.history.pop();
    if (!h) return;
    state.tiles = h.tiles;
    state.moves = h.moves;
    state.log = h.log;
    state.selected = [];
    render();
  });
  $('resetBtn').addEventListener('click', function () {
    startPuzzle(state.puzzle, state.practice);
  });
  $('revealBtn').addEventListener('click', function () {
    var steps = state.puzzle.solution.map(function (s) { return s.a + ' ' + s.op + ' ' + s.b + ' = ' + s.value; });
    state.log.push('— Solution: ' + steps.join(' → '));
    if (!state.over) { state.over = true; }
    render();
    toast('Solution revealed in your move log.');
  });
  $('shareBtn').addEventListener('click', function () {
    var text = shareText();
    function done() { $('shareNote').textContent = 'Copied! Paste it in a comment to challenge the sub.'; toast('Result copied 📋'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  $('againBtn').addEventListener('click', function () {
    var key = 'practice-' + Math.floor(Math.random() * 100000);
    startPuzzle(P.puzzleForDay(key), true);
  });
  $('practiceBtn').addEventListener('click', function () {
    var key = 'practice-' + Math.floor(Math.random() * 100000);
    startPuzzle(P.puzzleForDay(key), true);
    toast('Practice mode — streaks only count on the daily puzzle.');
  });
  $('howBtn').addEventListener('click', function () { $('howModal').classList.remove('hidden'); });
  $('howClose').addEventListener('click', function () { $('howModal').classList.add('hidden'); });
  $('howModal').addEventListener('click', function (e) { if (e.target === $('howModal')) $('howModal').classList.add('hidden'); });

  // ---------- boot ----------
  showStreak();
  loadPuzzle().then(function (res) {
    startPuzzle(res.puzzle, false);
    if (res.stats) {
      $('playersNum').textContent = res.stats.players ?? '—';
      $('bestNum').textContent = res.stats.best ?? '—';
      $('winsNum').textContent = res.stats.wins ?? '—';
    }
    if (res.alreadyPlayed) toast('You already played today — come back tomorrow!');
  });
})();
