/* Vessenmoor - shared helpers: random numbers, events, and questions about the live world.
 * Game units are tiles, one tile is one metre. +x runs right-down on the screen, +y left-down. */
(function () {
  'use strict';
  const VM = window.VM = window.VM || {};
  VM.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  VM.lerp = (a, b, t) => a + (b - a) * t;

  /* Seeded random generator: rng() -> 0..1 */
  VM.rng = seed => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const ears = {};
  VM.on = (ev, fn) => { (ears[ev] = ears[ev] || []).push(fn); };
  VM.emit = (ev, data) => { const l = ears[ev]; if (l) for (let i = 0; i < l.length; i++) l[i](data || {}); };

  VM.world = null;
  VM.hero = null;

  const shut = (x, y) => {
    const w = VM.world, i = Math.floor(x), j = Math.floor(y);
    return i < 0 || j < 0 || i >= w.N || j >= w.N || w.cell[j * w.N + i] !== 1 || w.solid[j * w.N + i] === 1;
  };
  VM.free = (x, y, r = 0.28) => !shut(x - r, y - r) && !shut(x + r, y - r) && !shut(x - r, y + r) && !shut(x + r, y + r);

  /* Slides along walls. Returns true if anything moved. */
  VM.move = (o, dx, dy, r) => {
    let moved = false;
    if (dx && VM.free(o.x + dx, o.y, r)) { o.x += dx; moved = true; }
    if (dy && VM.free(o.x, o.y + dy, r)) { o.y += dy; moved = true; }
    return moved;
  };

  VM.sight = (x0, y0, x1, y1) => {
    const w = VM.world, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 4);
    for (let k = 1; k < n; k++) {
      const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
      if (w.cell[Math.floor(y) * w.N + Math.floor(x)] !== 1) return false;
    }
    return true;
  };

  /* Can a body walk the straight line? */
  VM.clear = (x0, y0, x1, y1, r = 0.26) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 5);
    for (let k = 1; k <= n; k++) if (!VM.free(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, r)) return false;
    return true;
  };

  /* A* over cells with a binary heap, then straightened. Null when there is no way. */
  let g, came, stamp, run = 0;
  VM.path = (x0, y0, x1, y1, limit = 9000) => {
    const w = VM.world, N = w.N, at = (x, y) => Math.floor(y) * N + Math.floor(x);
    const ok = i => w.cell[i] === 1 && w.solid[i] !== 1;
    const s = at(x0, y0), e = at(x1, y1);
    if (!(e >= 0 && e < N * N) || !ok(e)) return null;
    if (VM.clear(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
    if (!g || g.length !== N * N) { g = new Float32Array(N * N); came = new Int32Array(N * N); stamp = new Uint32Array(N * N); }
    run++;
    const heap = [], push = (i, f) => {
      let k = heap.length; heap.push([f, i]);
      while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; }
    }, pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last; let k = 0;
        for (;;) {
          let c = 2 * k + 1; if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[k][0] <= heap[c][0]) break;
          const t = heap[c]; heap[c] = heap[k]; heap[k] = t; k = c;
        }
      }
      return top[1];
    };
    const ex = e % N, ey = (e / N) | 0;
    const h = i => { const dx = Math.abs(i % N - ex), dy = Math.abs(((i / N) | 0) - ey); return dx > dy ? dx + dy * 0.414 : dy + dx * 0.414; };
    stamp[s] = run; g[s] = 0; came[s] = -1; push(s, h(s));
    let n = 0, found = false;
    while (heap.length && n++ < limit) {
      const c = pop(); if (c === e) { found = true; break; }
      const cx = c % N;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, i = c + dy * N + dx;
        if (nx < 0 || nx >= N || i < 0 || i >= N * N || !ok(i)) continue;
        if (dx && dy && (!ok(c + dx) || !ok(c + dy * N))) continue;
        const ng = g[c] + (dx && dy ? 1.414 : 1);
        if (stamp[i] === run && g[i] <= ng) continue;
        stamp[i] = run; g[i] = ng; came[i] = c; push(i, ng + h(i));
      }
    }
    if (!found) return null;
    const cells = []; for (let c = e; c !== s && c >= 0; c = came[c]) cells.push({ x: c % N + 0.5, y: ((c / N) | 0) + 0.5 });
    cells.reverse(); cells[cells.length - 1] = { x: x1, y: y1 };
    const out = []; let px = x0, py = y0, k = 0;
    while (k < cells.length) {
      let m = Math.min(cells.length - 1, k + 9);
      while (m > k && !VM.clear(px, py, cells[m].x, cells[m].y)) m--;
      out.push(cells[m]); px = cells[m].x; py = cells[m].y; k = m + 1;
    }
    return out;
  };
})();
