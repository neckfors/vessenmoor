/* Vessenmoor - the crypt under the bell tower. Rooms come from hand drawn floor plans, turned and shaken by the
 * seed, so every crypt has a reason to its shape. Corridors are dug with a 2x2 brush: two bodies always fit. */
(function () {
  'use strict';
  const VM = window.VM;
  const N = 72;

  /* kind, x, y, w, h: the largest the room may be. A gallery becomes a cage hall or an ossuary. Slots keep about 4 cells apart. `must` links hold the crypt together,
   * `loop` links are dug when there is space. A trailing 1 marks a dead end that may be left out. */
  const PLANS = [
    { rooms: [['entry', 3, 3, 14, 14], ['gallery', 21, 8, 21, 6], ['store', 46, 3, 11, 10], ['cell', 61, 4, 7, 7, 1],
      ['collapsed', 4, 22, 12, 12], ['tombs', 20, 18, 17, 13], ['flooded', 41, 17, 13, 12], ['gallery', 60, 16, 6, 24],
      ['cell', 3, 39, 6, 7, 1], ['feeding', 20, 35, 14, 11], ['chapel', 39, 34, 15, 11], ['burial', 4, 50, 12, 18],
      ['bell', 38, 50, 14, 18], ['store', 21, 51, 12, 8, 1], ['down', 57, 52, 12, 16]],
    must: [[0, 1], [0, 4], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [4, 11], [11, 8], [5, 9], [9, 10], [9, 13], [10, 12], [12, 14]],
    loop: [[1, 5], [7, 10], [11, 13], [2, 7], [6, 10]] },
    { rooms: [['entry', 29, 3, 14, 13], ['gallery', 5, 8, 19, 6], ['store', 47, 4, 11, 10], ['cell', 62, 5, 7, 7, 1],
      ['collapsed', 4, 18, 12, 12], ['tombs', 21, 21, 22, 14], ['flooded', 49, 19, 14, 12], ['gallery', 5, 34, 6, 18],
      ['feeding', 16, 40, 13, 11], ['chapel', 34, 40, 14, 10], ['bell', 31, 55, 20, 13], ['down', 13, 56, 13, 13],
      ['burial', 53, 36, 15, 13], ['cell', 57, 55, 8, 8, 1]],
    must: [[0, 1], [0, 2], [1, 4], [4, 5], [2, 6], [2, 3], [4, 7], [7, 8], [8, 9], [6, 12], [12, 13], [9, 10], [10, 11]],
    loop: [[5, 6], [9, 12], [5, 8]] },
    { rooms: [['entry', 3, 28, 13, 14], ['gallery', 25, 22, 23, 6], ['gallery', 25, 41, 23, 6], ['cell', 27, 32, 7, 5, 1],
      ['cell', 39, 32, 7, 5, 1], ['tombs', 20, 3, 18, 14], ['collapsed', 3, 6, 10, 11], ['store', 42, 4, 12, 10],
      ['flooded', 20, 53, 14, 14], ['feeding', 4, 50, 12, 14], ['burial', 39, 52, 17, 13], ['chapel', 60, 50, 9, 14],
      ['bell', 52, 30, 16, 15], ['down', 57, 9, 12, 16]],
    must: [[0, 1], [0, 2], [0, 6], [6, 5], [5, 7], [1, 3], [2, 4], [2, 8], [8, 9], [8, 10], [10, 11], [11, 12], [12, 13]],
    loop: [[5, 1], [2, 9], [7, 1], [2, 10]] }
  ];

  const NAMES = {
    risen: ['Odd Wymark', 'The Candle Thief', 'Ditcher Holm', 'Hob Underlid'],
    gnawer: ['Shinbone Nell', 'Old Slaver', 'The Lap Dog', 'Mother Gristle'],
    cantor: ['Precentor Vole', 'The Second Voice', 'Brother Hoarse'],
    warden: ['Gatekeeper Brann', 'Lidless Tam', 'Sergeant Rust']
  };
  const FLAME = { torch: [1, 0.55, 0.22], candles: [1, 0.62, 0.3], candles3: [1, 0.6, 0.27], brazier: [1, 0.48, 0.17] };
  const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // same order as rot

  function blank(n, level) {
    return { place: 'crypt', level, N: n, cell: new Uint8Array(n * n), solid: new Uint8Array(n * n), rooms: [], start: null,
      up: null, down: null, props: [], lights: [], foes: [], traps: [], boss: null, seen: new Uint8Array(n * n) };
  }
  function edgeWalls(w) {
    const n = w.N, c = w.cell;
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) if (c[y * n + x] === 1)
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = (y + b) * n + x + a; if (!c[i]) c[i] = 2; }
  }
  /* Steps stand in a recess 2 wide and 3 deep. (fx, fy) is the middle of its mouth, on the wall line. */
  function stair(w, k, fx, fy, rot, extra) {
    const [dx, dy] = SIDES[rot];
    w.props.push(Object.assign({ id: w.props.length + 1, k, x: fx, y: fy, rot, w: 2, d: 3, solid: true }, extra));
    w[k] = { x: fx + dx * 0.7, y: fy + dy * 0.7 };
  }
  const recess = (fx, fy, rot) => {
    const out = [];
    for (let d = 1; d <= 3; d++) for (let s = -1; s <= 0; s++) out.push(rot === 0 ? [fx - d, fy + s] : [fx + s, fy - d]);
    return out;
  };

  // ---- furnishing ----
  const LOOT = { chest: 1, barrel: 1, tomb: 1, urn: 1 };

  /* The tools every level furnishes its rooms with. */
  function kit(G) {
    const { w, C, S, R, ri, pick, shuffle, at, own, rooms } = G;
    const of = k => rooms.filter(r => r.kind === k), hung = new Set(), mark = new Int32Array(N * N); let run = 0;
    const add = (k, x, y, rot, extra) => { const p = Object.assign({ id: w.props.length + 1, k, x, y, rot }, extra); if (LOOT[k]) p.open = false; w.props.push(p); return p; };
    const jit = a => (R() - 0.5) * 2 * a;
    G.add = add; G.jit = jit;

    /* The room still works: the 2x2 brush gets from door to door, no floor is shut in, everything that opens can be reached. */
    function sound(r) {
      const brush = c => !(S[c] || S[c + 1] || S[c + N] || S[c + N + 1]) && C[c] === 1 && C[c + 1] === 1 && C[c + N] === 1 && C[c + N + 1] === 1 && own[c] === r.i && own[c + N + 1] === r.i;
      const d0 = at(...r.doors[0]);
      if (!brush(d0)) return false;
      let q = [d0]; mark[d0] = ++run;
      for (let k = 0; k < q.length; k++) for (const n of [1, -1, N, -N]) { const c = q[k] + n; if (mark[c] !== run && brush(c)) { mark[c] = run; q.push(c); } }
      for (const d of r.doors) if (mark[at(...d)] !== run) return false;
      const wide = q.length;
      q = [d0]; mark[d0] = ++run;
      for (let k = 0; k < q.length; k++) for (const n of [1, -1, N, -N]) { const c = q[k] + n; if (mark[c] !== run && own[c] === r.i && C[c] === 1 && !S[c]) { mark[c] = run; q.push(c); } }
      let open = 0; for (const c of r.cells) if (!S[c]) open++;
      if (q.length !== open || wide < open * 0.3) return false;
      for (const cells of r.use) if (!cells.some(c => [1, -1, N, -N].some(n => mark[c + n] === run))) return false;
      return true;
    }
    const inRoom = (r, x, y) => x >= 0 && y >= 0 && x < N && y < N && own[at(x, y)] === r.i && C[at(x, y)] === 1;
    /* Puts a solid thing on whole cells, or leaves the room as it was. */
    function put(r, k, cells, rot, extra, wobble) {
      if (!cells.every(([x, y]) => inRoom(r, x, y) && !S[at(x, y)])) return null;
      const ids = cells.map(([x, y]) => at(x, y));
      ids.forEach(c => { S[c] = 1; }); if (LOOT[k]) r.use.push(ids);
      if (!sound(r)) { ids.forEach(c => { S[c] = 0; }); if (LOOT[k]) r.use.pop(); return null; }
      let x = 0, y = 0; cells.forEach(c => { x += c[0] + 0.5; y += c[1] + 0.5; });
      return add(k, x / cells.length + jit(wobble || 0), y / cells.length + jit(wobble || 0), rot, Object.assign({ solid: true }, extra));
    }
    const loose = (r, k, x, y, extra) => inRoom(r, Math.floor(x), Math.floor(y)) && !S[at(Math.floor(x), Math.floor(y))] ? add(k, x, y, ri(0, 3), extra) : null;

    // wall faces the player can see, in the order one walks past them
    const faces = (cells) => {
      const o = [];
      for (const c of cells) { const x = c % N, y = (c / N) | 0; if (C[c - 1] !== 1) o.push({ x, y: y + 0.5, rot: 0, c }); if (C[c - N] !== 1) o.push({ x: x + 0.5, y, rot: 1, c }); }
      return o;
    };
    const hang = (k, f, extra) => { const key = f.x + ',' + f.y; if (hung.has(key)) return null; hung.add(key); return add(k, f.x, f.y, f.rot, extra); };
    const shine = (p, k, r) => {
      const f = SIDES[p.rot], wall = k === 'torch';
      p.on = true;
      w.lights.push({ x: p.x + (wall ? f[0] * 0.25 : 0), y: p.y + (wall ? f[1] * 0.25 : 0), z: wall ? 1.7 : k === 'brazier' ? 0.95 : k === 'candles3' ? 1.45 : 0.5, prop: k, color: FLAME[k].slice(), r: r || (k !== 'torch' && k !== 'brazier' ? 3.5 + R() : 4.6 + R() * 1.4), flicker: 0.35 + R() * 0.35 });
    };

    const frame = r => {   // u runs along the long side
      const wide = r.w >= r.h, L = wide ? r.w : r.h, D = wide ? r.h : r.w;
      return { wide, L, D, p: (u, v) => wide ? [r.x + u, r.y + v] : [r.x + v, r.y + u], along: wide ? 0 : 1, across: wide ? 1 : 0 };
    };
    const corners = r => shuffle(r.cells.filter(c => !S[c] && [1, -1].some(a => C[c + a] !== 1) && [N, -N].some(a => C[c + a] !== 1)));
    const wallCells = r => r.cells.filter(c => !S[c] && [1, -1, N, -N].some(a => C[c + a] !== 1));
    const byDoor = (r, c, d) => r.doors.some(([x, y]) => Math.hypot(x + 1 - c % N - 0.5, y + 1 - ((c / N) | 0) - 0.5) < d);
    const xy = c => [c % N, (c / N) | 0];
    const facing = c => C[c - N] !== 1 ? 1 : C[c - 1] !== 1 ? 0 : C[c + N] !== 1 ? 3 : 2;   // looks away from the wall it stands at

    const num = { barrels: 0, chests: 0, tombs: 0, urns: 0 };
    /* Barrels or urns gathered in a corner, spreading along the walls. */
    function cluster(r, c, n, what = 'barrel') {
      const q = [c], seen = new Set(q); let got = 0;
      for (let k = 0; k < q.length && got < n; k++) {
        const kind = what === 'mix' ? (R() < 0.35 ? 'urn' : 'barrel') : what;
        if (!byDoor(r, q[k], 2) && put(r, kind, [xy(q[k])], kind === 'urn' ? 0 : ri(0, 3), null, 0.09)) { got++; if (kind === 'urn') num.urns++; else num.barrels++; }
        for (const a of shuffle([1, -1, N, -N])) { const d = q[k] + a; if (!seen.has(d) && own[d] === r.i && C[d] === 1 && [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1].some(b => C[d + b] !== 1)) { seen.add(d); q.push(d); } }
      }
      return got;
    }
    function chest(r, far) {
      const o = shuffle(wallCells(r)).filter(c => !byDoor(r, c, 2.2));
      if (far) o.sort((a, b) => Math.min(...r.doors.map(d => Math.hypot(b % N - d[0], ((b / N) | 0) - d[1]))) - Math.min(...r.doors.map(d => Math.hypot(a % N - d[0], ((a / N) | 0) - d[1]))));
      // the lid should open towards the player when the wall allows it
      if (!far || r.kind === 'cell') o.sort((a, b) => (facing(a) > 1) - (facing(b) > 1));
      for (const c of o) { const p = put(r, 'chest', [xy(c)], facing(c)); if (p) { num.chests++; r.chest = p; return p; } }
      return null;
    }
    const tomb = (r, a, b, rot, extra) => { const p = num.tombs < 16 && put(r, 'tomb', [a, b], rot, extra); if (p) num.tombs++; return p; };
    function mess(r, x, y, n, blood) {
      for (let k = 0; k < n; k++) loose(r, k < blood ? 'blood' : 'bones', x + jit(1.3), y + jit(1.3), { s: 0.7 + R() * 0.6 });
    }
    /* A pair of statues; now and then one of them has come down. */
    function statues(r, a, b, ra, rb) {
      const lost = R() < 0.6 ? ri(0, 1) : -1;
      [[a, ra], [b, rb]].forEach(([c, rot], k) => { if (k === lost) put(r, 'rubble', [c], ri(0, 3), { of: 'statue' }); else put(r, 'statue', [c], rot); });
    }
    /* Coffins lean on the two walls the player can see. */
    function coffins(r, n, gap) {
      const o = faces(r.cells).filter(f => !S[f.c] && !byDoor(r, f.c, 1.8) && (f.rot ? f.c % N : (f.c / N) | 0) % gap === 0);
      r.coffins = [];
      for (const f of shuffle(o)) {
        if (r.coffins.length >= n) break;
        const p = put(r, 'coffin', [xy(f.c)], f.rot); if (!p) continue;
        if (f.rot) p.y = f.y + 0.27; else p.x = f.x + 0.27;
        hung.add(f.x + ',' + f.y); r.coffins.push(p);
      }
    }
    const stand = (r, c, on, rad) => { const p = put(r, 'candles3', [c], 0, { on: false }); if (p && on) { shine(p, 'candles3', rad); r.glow = w.lights.length - 1; } return p; };
    const torch = (r, fs, rad) => { const f = fs.shift(); if (!f) return null; const p = hang('torch', f); if (p) { shine(p, 'torch', rad); r.glow = w.lights.length - 1; } return p && f; };
    const wallFaces = (r, d = 1.5) => shuffle(faces(r.cells).filter(f => !S[f.c] && !byDoor(r, f.c, d) && !hung.has(f.x + ',' + f.y)));
    const cold = (r, n) => wallFaces(r).slice(0, n);
    const rhythm = (cells, gap, keep, k = 'niche') => { for (const f of faces(cells)) if ((f.rot ? f.c % N : (f.c / N) | 0) % gap === 0 && !(S[f.c] && !w.props.some(q => (q.k === 'barrel' || q.k === 'urn') && Math.floor(q.x) + Math.floor(q.y) * N === f.c)) && R() < keep) hang(k, f); };
    return Object.assign(G, { of, hung, add, jit, sound, inRoom, put, loose, faces, hang, shine, frame, corners, wallCells, byDoor, xy, facing, num, cluster, chest, tomb, mess, statues, coffins, stand, torch, wallFaces, cold, rhythm });
  }

  function dress(G) {
    const { w, S, C, R, ri, pick, shuffle, at, own, rooms, halls, of, hung, add, jit, put, loose, faces, hang, shine, frame, corners, wallCells, byDoor, xy, facing, num, cluster, chest, tomb, mess, statues, coffins, stand, torch, wallFaces, cold, rhythm } = kit(G);

    // ---- each kind of room ----
    for (const r of rooms) {
      const F = frame(r), { L, D, p } = F, cx = r.x + (r.w >> 1), cy = r.y + (r.h >> 1), axis = F.wide ? 0 : 1;
      const door = r.doors[0], inU = door[axis] - (axis ? r.y : r.x) > L / 2, U = u => inU ? L - 1 - u : u;   // u = 0 is the end one comes in by
      if (r.fallen !== undefined) {
        const q = r.fallen, X = q & 1 ? r.x + r.w : r.x, Y = q & 2 ? r.y + r.h : r.y;
        const o = r.cells.filter(c => Math.hypot(c % N + 0.5 - X, ((c / N) | 0) + 0.5 - Y) < 5.2 && !byDoor(r, c, 1.6));
        for (const c of o) { const d = Math.hypot(c % N + 0.5 - X, ((c / N) | 0) + 0.5 - Y); if (d < 3.9 && R() < 0.75) put(r, 'rubble', [xy(c)], ri(0, 3), null, 0.1); else if (R() < 0.3) loose(r, 'rubble', c % N + 0.5 + jit(0.3), ((c / N) | 0) + 0.5 + jit(0.3), { s: 0.5 }); }
      }
      if (r.kind === 'entry') {
        const f = r.back, side = (o, d) => f ? [r.sx + o, r.sy + d] : [r.sx + d, r.sy + o];
        const face = o => { const [x, y] = side(o, 0); return f ? { x: x + 0.5, y, rot: 1 } : { x, y: y + 0.5, rot: 0 }; };
        const near = pick([-2, 1]); shine(hang('torch', face(near)), 'torch', 5 + R());
        hang('torch', face(-1 - near), { on: false });
        const far = (f ? r.h : r.w) - 3;
        for (const [o, d] of [[-4, 2], [3, 2], [-4, far], [3, far]]) put(r, 'pillar', [side(o, d)], 0);
      } else if (r.kind === 'ossuary') {
        // skulls from floor to roof, and a mourner at the far end with the only light
        const on = R() < 0.65, end = [D >> 1, (D >> 1) - 1].find(v => put(r, 'angel', [p(U(L - 1), v)], F.along)) !== undefined;
        if (end) { stand(r, p(U(L - 2), 0), on, 3.6) || stand(r, p(U(L - 2), D - 1), on, 3.6); loose(r, 'bookpile', ...p(U(L - 3), D - 1).map(v => v + 0.5)); }
        for (const u of [ri(3, 5), ri(9, 12)]) if (u < L - 4) cluster(r, at(...p(U(u), R() < 0.5 ? 0 : D - 1)), ri(2, 3), 'urn');
        const [x, y] = p(U(ri(5, L - 6)), D >> 1); mess(r, x, y, 5, 0);
      } else if (r.kind === 'cages') {
        // the cages hang in a line over the way; the torch burns at the wrong end
        const fs = wallFaces(r).sort((a, b) => Math.abs((axis ? a.y - r.y : a.x - r.x) - U(L - 2)) - Math.abs((axis ? b.y - r.y : b.x - r.x) - U(L - 2)));
        torch(r, fs, 4.6); r.cages = [];
        for (let u = 3, k = ri(0, 1); u < L - 2; u += ri(3, 4), k++) { const c = p(U(u), k % 2 ? 1 : D - 2); r.cages.push(add('cage', c[0] + 0.5, c[1] + 0.5, ri(0, 1), { z: 0.85 + R() * 0.25 })); if (R() < 0.6) loose(r, R() < 0.5 ? 'blood' : 'bones', c[0] + 0.5 + jit(0.4), c[1] + 0.5 + jit(0.4), { s: 0.6 + R() * 0.4 }); }
        const g = p(U(L >> 1), D >> 1); loose(r, 'grate', g[0] + 0.5, g[1] + 0.5); cold(r, 2).forEach(f => hang('chains', f));
      } else if (r.kind === 'collapsed') {
        // the roof came down on one side; roots found the hole
        const [a, b] = r.arm, posts = [[a, b], [r.w - 1 - a, b], [a, r.h - 1 - b], [r.w - 1 - a, r.h - 1 - b]], bad = ri(0, 3);
        posts.forEach(([x, y], k) => put(r, k === bad ? 'stump' : R() < 0.45 ? 'pillar' : 'stump', [[r.x + x, r.y + y]], 0));
        const [hx, hy] = posts[bad], X = r.x + hx + 0.5, Y = r.y + hy + 0.5;
        for (const c of shuffle(r.cells.slice())) { const d = Math.hypot(c % N + 0.5 - X, ((c / N) | 0) + 0.5 - Y); if (d < 2.4 && !byDoor(r, c, 2) && R() < 0.5) put(r, 'rubble', [xy(c)], ri(0, 3), null, 0.1); else if (d < 3.6 && R() < 0.4) loose(r, 'rubble', c % N + 0.5 + jit(0.3), ((c / N) | 0) + 0.5 + jit(0.3), { s: 0.5 }); }
        loose(r, 'slab', cx + 0.5, cy + 0.5); r.heap = null; r.bed = [cx + (cx - X) * 0.35 + 0.5, cy + (cy - Y) * 0.35 + 0.5]; mess(r, r.bed[0], r.bed[1], 5, 0);
        cold(r, 4).forEach(f => hang('roots', f));
      } else if (r.kind === 'tombs') {
        // two rows, heads to the wall, a pillar between each pair, an aisle down the middle
        const step = 4, off = (L - 1) % step >> 1, open = ri(0, 3), warm = R() < 0.4; let k = 0;
        for (let u = 1 + off; u < L - 1; u += step) for (const far of [0, 1]) {
          const v = far ? D - 3 : 1;
          if (num.tombs < 8) tomb(r, p(u, v), p(u, v + 1), (F.across + (far ? 2 : 0)) % 4, k++ === open ? { cracked: true } : null);
          if (u + 2 < L - 1) put(r, 'pillar', [p(u + 2, far ? D - 4 : 3)], 0);
        }
        if (warm) for (const u of [2, L - 3]) { const b = put(r, 'brazier', [p(u, D >> 1)], 0); if (b) { shine(b, 'brazier', 5.4); r.glow = w.lights.length - 1; } }
        else if (R() < 0.6) torch(r, wallFaces(r));
        put(r, 'angel', [p(U(L - 1), D >> 1)], F.along);
        if (R() < 0.6) cold(r, 2).forEach(f => hang('banner', f));
      } else if (r.kind === 'burial') {
        // the poor stand along the walls, the rich lie down the middle
        const v = (D >> 1), base = num.tombs;
        for (let u = 2; u + 1 < L - 2 && num.tombs - base < 4; u += 3) tomb(r, p(u, v), p(u + 1, v), F.along);
        coffins(r, 9, 2);
        for (let u = 4; u < L - 2; u += 6) { const q = v + 3; if (q < D - 1) put(r, 'pillar', [p(u, q)], 0); }
        stand(r, p(U(L - 2), v), R() < 0.55, 4); loose(r, 'slab', ...p(U(1), v).map(n => n + 0.5));
      } else if (r.kind === 'flooded') {
        // one torch, and all the water lies where it can be seen in it
        const fs = wallFaces(r, 2).filter(f => { const c = at(Math.floor(f.x + SIDES[f.rot][0] * 3), Math.floor(f.y + SIDES[f.rot][1] * 3)); return own[c] === r.i; }), f = torch(r, fs, 5);
        if (!f) return false;
        const X = f.x + SIDES[f.rot][0] * 2.6, Y = f.y + SIDES[f.rot][1] * 2.6; r.heap = [X + SIDES[f.rot][0] * 2, Y + SIDES[f.rot][1] * 2];
        for (let k = 0; k < 9; k++) loose(r, 'puddle', X + jit(k < 4 ? 1.3 : 3.4), Y + jit(k < 4 ? 1.3 : 3.4), { s: 0.8 + R() * 1.1 });
        loose(r, 'grate', X, Y); cold(r, 3).forEach(q => hang(R() < 0.5 ? 'roots' : 'chains', q));
        const c = corners(r).find(c => !byDoor(r, c, 2.5)); if (c !== undefined) cluster(r, c, 3);
      } else if (r.kind === 'store') {
        const o = corners(r).filter(c => !byDoor(r, c, 2.5)), n = rooms.filter(q => q.kind === 'store').length > 1 ? 5 : 8;
        o.slice(0, 2).forEach((c, k) => cluster(r, c, k ? 3 : n, k ? 'urn' : 'mix'));
        if (R() < 0.5) torch(r, wallFaces(r));
        const c = pick(wallCells(r)); if (R() < 0.6) { const b = loose(r, 'bookpile', c % N + 0.5, ((c / N) | 0) + 0.5); if (b && r.glow === undefined) shine(b, 'candles', 2.2); }
      } else if (r.kind === 'cell') {
        const o = corners(r).filter(c => !byDoor(r, c, 2));
        if (r.refuge) {   // swept, a candle lit, a book left open
          chest(r, true); const c = corners(r).find(c => !byDoor(r, c, 1.8)); if (c === undefined || !stand(r, xy(c), true, 4.4)) return false;
          const q = wallCells(r).filter(c => !byDoor(r, c, 1.5)); if (q.length) { const c = pick(q), b = loose(r, 'bookpile', c % N + 0.5, ((c / N) | 0) + 0.5); if (b) shine(b, 'candles', 2.2); }
        } else { if (o.length) { const [x, y] = xy(o[0]); loose(r, 'bones', x + 0.5, y + 0.5, { s: 1 }); } cold(r, 2).forEach(f => hang('chains', f)); }
      } else if (r.kind === 'feeding') {
        r.heap = [cx + jit(1.5) + 0.5, cy + jit(1.5) + 0.5];
        for (let k = 0; k < 11; k++) { const s = k / 11 * 1.7, a = R() * 6.28; loose(r, k < 7 ? 'blood' : 'bones', r.heap[0] + Math.cos(a) * s, r.heap[1] + Math.sin(a) * s, { s: 1.3 - s * 0.35 }); }
        for (const c of corners(r).slice(0, 3)) if (R() < 0.7) put(r, 'rubble', [xy(c)], ri(0, 3), null, 0.1);
        cold(r, 3).forEach(f => hang(R() < 0.6 ? 'chains' : 'roots', f));
      } else if (r.kind === 'chapel') {
        // altar at the far end, pews in rows, an aisle left clear for whoever still comes
        const m = (D >> 1) - 1, back = (F.along + (inU ? 0 : 2)) % 4, look = (back + 2) % 4;
        const alt = [L - 3, L - 4, L - 2, L - 5].find(u => r.altar = put(r, 'altar', [p(U(u), m), p(U(u), m + 1)], back));
        if (!r.altar) return false;
        const c = add('candles', r.altar.x, r.altar.y, back, { on: false, z: 1 }); shine(c, 'candles', 3.8); w.lights[w.lights.length - 1].z = 1.5; r.glow = w.lights.length - 1;
        stand(r, p(U(alt), m - 1), true, 3.2); stand(r, p(U(alt), m + 2), R() < 0.5, 3.2);
        r.kneel = []; r.front = p(U(alt - 1), m); r.look = look;
        for (let u = 3; u < alt - 2; u += 2) for (const v of [m - 1, m + 3]) {
          if (v < 1 || v > D - 1) continue;
          const q = R() < 0.85 && put(r, 'pew', [p(U(u), v - 1), p(U(u), v)], look % 2, null, 0.07);
          if (q) r.kneel.push([q.x + SIDES[look][0] * 0.95, q.y + SIDES[look][1] * 0.95]);
        }
        statues(r, p(U(L - 1), m - 2), p(U(L - 1), m + 3), back, back);
        cold(r, 3).forEach(f => hang('banner', f));
      } else if (r.kind === 'bell') {
        // it fell through three floors and nobody has moved it since
        const cells = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) cells.push([cx + a, cy + b]);
        const bell = put(r, 'bell', cells, ri(0, 1)); if (!bell) return false;
        const ring = [], rad = Math.min(4.3, D / 2 - 1.9), turn = R() * 0.3;
        for (let k = 0; k < 8; k++) {
          const a = (k + 0.5) * Math.PI / 4 + turn, c = [Math.floor(bell.x + Math.cos(a) * rad), Math.floor(bell.y + Math.sin(a) * rad)], kind = k % 2 ? 'brazier' : 'candles3', q = put(r, kind, [c], 0, { on: false });
          if (q) { shine(q, kind, k % 2 ? 5.6 : 4); const l = w.lights[w.lights.length - 1]; if (k !== 0 && k !== 4) { l.i = 0.001; q.on = false; } ring.push(w.lights.length - 1); }
        }
        if (ring.length < 6) return false;
        coffins(r, 7, 2); if (r.coffins.length < 3) return false;
        cold(r, 4).forEach((f, k) => hang(k < 3 ? 'banner' : 'roots', f));
        if (!chest(r, false)) return false;
        for (const c of shuffle(wallCells(r))) if (!byDoor(r, c, 2.5)) { const [x, y] = xy(c), s = facing(c) & 1; if (tomb(r, [x, y], [x + s, y + 1 - s], s ? 0 : 1)) break; }
        for (let k = 0; k < 9; k++) { const a = R() * 6.28, d = 1.7 + R(); loose(r, k < 6 ? 'rubble' : 'bones', bell.x + Math.cos(a) * d, bell.y + Math.sin(a) * d, { s: 0.4 + R() * 0.3 }); }
        w.boss = { x: bell.x, y: bell.y, room: rooms.indexOf(r), ring, coffins: r.coffins.map(c => ({ x: c.x + SIDES[c.rot][0] * 1.24, y: c.y + SIDES[c.rot][1] * 1.24, dir: c.rot * Math.PI / 2 })), toll: [] };
      } else if (r.kind === 'down') {
        if (!torch(r, wallFaces(r), 4.4)) return false;
        corners(r).filter(c => !byDoor(r, c, 2)).slice(0, 2).forEach(c => put(r, 'candles', [xy(c)], 0, { on: false }));
      }
      if (r.glow === undefined && r.kind !== 'entry' && R() < 0.4) { const f = wallFaces(r)[0]; if (f) hang('torch', f, { on: false }); }
    }

    // ---- things worth opening ----
    const want = ri(4, 7);
    for (const r of of('cell')) if (!r.chest) chest(r, true);
    for (const r of [...of('store'), ...of('burial'), ...of('chapel'), ...of('tombs'), ...of('flooded'), ...of('collapsed')]) if (num.chests < want && !r.chest) chest(r, true);
    const goal = ri(17, 24), spots = shuffle(rooms.filter(r => ['flooded', 'collapsed', 'cages', 'entry', 'feeding', 'store', 'tombs', 'burial'].includes(r.kind)));
    for (let k = 0; k < 24 && num.barrels < goal; k++) { const r = spots[k % spots.length], c = corners(r).find(c => !byDoor(r, c, 2.5)); if (c !== undefined) cluster(r, c, Math.min(ri(2, 4), goal - num.barrels)); }
    if (num.chests < 4 || num.chests > 7 || num.barrels < 15 || num.barrels > 25 || num.tombs < 8) return false;

    // ---- walls: skulls in a steady rhythm, the odd one missing ----
    for (const r of rooms) {
      if (r.kind === 'ossuary') rhythm(r.cells, 1, 0.92);
      else if (r.kind === 'tombs') rhythm(r.cells, 2, 0.75);
      else if (r.kind === 'chapel') rhythm(r.cells, 3, 0.7);
      // webs only where both walls of the corner are in view; x, y is the corner itself
      if (!r.refuge) for (const c of r.cells) if (C[c - 1] !== 1 && C[c - N] !== 1 && R() < 0.55) add('web', c % N, (c / N) | 0, 0, { s: 0.7 + R() * 0.5 });
      if (r.kind !== 'feeding' && !r.refuge && R() < 0.5) { const c = pick(r.cells); mess(r, c % N + 0.5, ((c / N) | 0) + 0.5, ri(1, 3), 0); }
    }
    for (const h of halls) {
      const last = h.b.kind === 'bell' || h.a.kind === 'bell';
      if (R() < 0.3) rhythm(h.cells, 3, 0.8);
      const f = shuffle(faces(h.cells).filter(f => !hung.has(f.x + ',' + f.y)));
      if (last && f.length) shine(hang('torch', f[0]), 'torch', 4);        // a light to stand in before the last door
      else if (R() < 0.3 && f.length) hang(pick(['chains', 'torch', 'roots']), f[0], { on: false });
      for (const [r, s, d] of h.mouths) if (r.kind === 'bell' || r.kind === 'chapel' || R() < 0.45) {
        const x = s === 0 ? r.x + r.w + 0.5 : s === 2 ? r.x - 0.5 : d + 1, y = s === 1 ? r.y + r.h + 0.5 : s === 3 ? r.y - 0.5 : d + 1;
        add('arch', x, y, s & 1);
      }
    }
    return true;
  }

  // ---- the dead ----
  /* Where they can stand and how groups are laid out. Null when the last room is too close. */
  function crowd(G, last, names0) {
    const { w, C, S, R, ri, pick, shuffle, at, own, rooms, add, jit } = G;
    const dist = new Int32Array(N * N).fill(-1), q = [at(Math.floor(w.start.x), Math.floor(w.start.y))]; dist[q[0]] = 0;
    for (let k = 0; k < q.length; k++) for (const n of [1, -1, N, -N]) { const c = q[k] + n; if (dist[c] < 0 && C[c] === 1 && !S[c]) { dist[c] = dist[q[k]] + 1; q.push(c); } }
    const end = dist[at(Math.floor(last.x), Math.floor(last.y))];
    if (end < 75) return null;                                       // the way down must be a journey
    const seen = (x, y) => {
      const dx = x - w.start.x, dy = y - w.start.y, d = Math.hypot(dx, dy), n = Math.ceil(d * 4);
      if (d < 10) return true;
      for (let k = 1; k < n; k++) if (C[at(Math.floor(w.start.x + dx * k / n), Math.floor(w.start.y + dy * k / n))] !== 1) return false;
      return true;
    };
    const open = p => { const c = at(Math.floor(p.x), Math.floor(p.y)); return C[c] === 1 && !S[c] && dist[c] >= 0; };
    const taken = new Set(), free = c => C[c] === 1 && !S[c] && dist[c] >= 0 && !taken.has(c) && !seen(c % N + 0.5, ((c / N) | 0) + 0.5);
    const far = r => { let m = 1e9; for (const c of r.cells) if (dist[c] >= 0 && dist[c] < m) m = dist[c]; return m / end; };
    /* A group around a point, inside one room or corridor. The first of the list stands nearest to it. */
    function band(cells, x, y, kinds, extra, into = w.foes) {
      const o = cells.filter(free).map(c => [Math.hypot(c % N + 0.5 - x, ((c / N) | 0) + 0.5 - y) + R() * 1.4, c]).sort((a, b) => a[0] - b[0]), out = [];
      for (const k of kinds) {
        const s = o.find(([, c]) => !taken.has(c) && !taken.has(c + 1) && !taken.has(c - 1)); if (!s) break;
        taken.add(s[1]); const f = Object.assign({ k, x: s[1] % N + 0.5, y: ((s[1] / N) | 0) + 0.5 }, extra); into.push(f); out.push(f);
      }
      return out;
    }
    const many = (k, n) => Array(n).fill(k);
    const spot = r => { const o = r.cells.filter(free); if (!o.length) return null; const c = pick(o); return [c % N + 0.5, ((c / N) | 0) + 0.5]; };
    const names = {}; for (const k in names0) names[k] = shuffle(names0[k].slice());
    const num = { champs: 0 };
    const champion = (f, id, name) => { if (!f) return; f.champ = id; f.name = name || names[f.k].pop(); num.champs++; delete f.asleep; };
    function group(r, kinds) {
      const s = r.heap || spot(r); if (!s) return [];
      const g = band(r.cells, s[0], s[1], kinds); r.foes += g.length;
      if (kinds[0] === 'gnawer' && g.length && !r.heap) for (let k = 0; k < 4; k++) {   // they are eating something
        const x = s[0] + jit(0.9), y = s[1] + jit(0.9), c = at(Math.floor(x), Math.floor(y)); if (own[c] === r.i && C[c] === 1 && !S[c]) add(k < 2 ? 'blood' : 'bones', x, y, ri(0, 3), { s: 0.8 + R() * 0.4 });
      }
      return g;
    }

    const order = rooms.map(r => { r.t = far(r); return r; }).sort((a, b) => a.t - b.t);
    return { dist, end, open, taken, free, band, many, spot, champion, group, order, num };
  }

  function people(G) {
    const { w, C, S, R, ri, pick, shuffle, at, own, halls, add, jit } = G, K = crowd(G, w.down, NAMES); if (!K) return false;
    const { dist, end, open, taken, free, band, many, spot, champion, group, order, num } = K;
    const deep = t => t > 0.5 && R() < 0.5 ? ['cantor', ...many('risen', ri(2, 3))] : t > 0.4 && R() < 0.4 ? ['warden', ...many('risen', ri(1, 3))] : many('risen', ri(2, t > 0.5 ? 4 : 3));
    // left empty on purpose: the foot of the stairs, the way down, the swept cell, and one or two more
    const quiet = new Set(order.filter(r => r.kind === 'entry' || r.kind === 'down' || r.refuge));
    const calm = shuffle(order.filter(r => ['collapsed', 'store', 'cages', 'ossuary'].includes(r.kind) && r.t > 0.12 && r.t < 0.8)); if (calm.length) quiet.add(calm[0]); if (calm[1] && R() < 0.4) quiet.add(calm[1]);
    let shy = 0;
    const NEAR = 0.3, rough = [];
    for (const r of order) {
      if (quiet.has(r)) continue;
      const t = r.t, big = r.cells.length > 110;
      if (r.kind === 'bell') {
        const b = w.boss, d = r.doors[0], a = Math.atan2(d[1] + 1 - b.y, d[0] + 1 - b.x) + pick([-1, 1]) * 1.7;
        const g = band(r.cells, b.x + Math.cos(a) * 2.6, b.y + Math.sin(a) * 2.6, ['warden']); if (!g.length) return false;
        g[0].dir = Math.atan2(b.y - g[0].y, b.x - g[0].x); champion(g[0], 'sexton', 'The Sexton');
        for (let k = 0; k < 5; k++) { const v = a + (k + 0.8) * 1.13; r.foes += band(r.cells, b.x + Math.cos(v) * 2.7, b.y + Math.sin(v) * 2.7, ['risen'], { lies: true, dir: v }).length; }
        for (const c of shuffle(b.coffins.filter(open)).slice(0, 4)) b.toll.push({ k: 'risen', x: c.x, y: c.y, dir: c.dir });
        rough.push(r);
      } else if (r.kind === 'chapel') {
        // the one at the altar speaks, the others listen; two stand at the door behind
        const [x, y] = r.front, g = band(r.cells, x + 0.5, y + 0.5, ['cantor']); if (!g.length) return false;
        g[0].preach = true; g[0].dir = (r.look + 2) % 4 * Math.PI / 2; r.lead = g[0]; r.foes++;
        for (const [kx, ky] of shuffle(r.kneel).slice(0, ri(4, 6))) { const c = at(Math.floor(kx), Math.floor(ky)); if (own[c] === r.i && free(c)) { taken.add(c); w.foes.push({ k: 'risen', x: kx, y: ky, dir: r.look * Math.PI / 2, kneel: true, asleep: false }); r.foes++; } }
        const d = r.doors[r.doors.length - 1]; r.foes += band(r.cells, d[0] + 1, d[1] + 1, ['warden', 'warden']).length;
      } else if (r.kind === 'feeding') {
        const g = band(r.cells, r.heap[0], r.heap[1], many('gnawer', t < 0.35 ? 3 : ri(4, 5)), { feed: true }); r.foes += g.length; r.lead = g[0]; rough.push(r);
        w.foes.push({ k: 'risen', x: r.heap[0], y: r.heap[1], dead: true });
      } else if (r.kind === 'flooded') { group(r, many('gnawer', t < 0.35 ? 3 : ri(3, 5))); rough.push(r); }
      else if (t < NEAR) {
        for (let k = ri(1, 2); k > 0 && shy < 5; k--) { const s = spot(r); if (s) { r.foes += band(r.cells, s[0], s[1], ['risen'], { asleep: true }).length; shy++; } }
        r.shy = true;
      } else if (r.kind === 'cell' || r.kind === 'store') {
        const c = r.chest; if (c) r.foes += band(r.cells, c.x + SIDES[c.rot][0], c.y + SIDES[c.rot][1], R() < 0.6 ? ['warden'] : ['warden', 'risen']).length; else group(r, many('risen', 2));
      } else { const g = group(r, deep(t)); r.lead = g[0]; if (big) group(r, deep(t)); }
    }
    if (!w.boss || w.foes.filter(f => f.lies).length < 3) return false;
    const lead = shuffle(order.filter(r => r.lead && r.t > 0.4)), more = ri(2, 3);
    for (const r of lead) if (num.champs < 1 + more) { champion(r.lead, r.lead.k + '-lord'); rough.push(r); }
    if (num.champs < 3) return false;

    // ---- scares, in the order one walks into them; never two of a kind in a row ----
    w.traps = [];
    let last = '', hidden = w.boss.toll.length;
    const trap = (k, x, y, r, foes, extra) => { last = k; hidden += foes.length; w.traps.push(Object.assign({ k, x, y, r, foes }, extra)); };
    const hide = (r, x, y, kinds, extra) => band(r.cells, x, y, kinds, extra, []);
    for (const r of order) {
      if (['entry', 'bell', 'chapel', 'down', 'feeding'].includes(r.kind) || w.traps.length > 6 || r.t < 0.08) continue;
      const s = r.bed && open({ x: r.bed[0], y: r.bed[1] }) ? r.bed : spot(r); if (!s) continue;
      const can = [], early = r.t < 0.4, mx = r.x + r.w / 2, my = r.y + r.h / 2, l = r.glow === undefined ? null : w.lights[r.glow];
      if (r.refuge) { if (last === 'snuff') { w.traps.pop(); } trap('snuff', mx, my, 1.9, hide(r, mx, my, ['gnawer', 'gnawer']), { light: r.glow, safe: true }); continue; }
      if (r.coffins && r.coffins.length > 1) can.push('coffin', 'coffin');
      if (['collapsed', 'ossuary', 'tombs'].includes(r.kind)) can.push('bones', 'bones');
      if (r.cages || r.kind === 'store') can.push('drop');
      if (l && l.z > 1.5 && r.kind !== 'flooded') can.push('snuff');
      if (!l && r.t > 0.5) can.push('eyes');
      if (r.t > 0.15) can.push('drag');
      const o = can.filter(k => k !== last && !(early && k === 'drop')); if (!o.length || (w.traps.length && R() < 0.15)) continue;
      const k = pick(o);
      if (k === 'bones') { const f = hide(r, s[0], s[1], many('risen', early ? 1 : ri(2, 3))); if (f.length) { f.forEach(q => add('bones', q.x, q.y, ri(0, 3), { s: 1 })); trap(k, f[0].x, f[0].y, 2.3, f); } }
      else if (k === 'coffin') { const c = shuffle(r.coffins.filter(c => open({ x: c.x + SIDES[c.rot][0] * 1.24, y: c.y + SIDES[c.rot][1] * 1.24 }))).slice(0, early ? 1 : 2).map(c => ({ k: 'risen', x: c.x + SIDES[c.rot][0] * 1.24, y: c.y + SIDES[c.rot][1] * 1.24, dir: c.rot * Math.PI / 2 })); if (c.length) trap(k, c[0].x, c[0].y, 2.6, c); }
      else if (k === 'drop') { const c = r.cages && r.cages.length ? r.cages[r.cages.length >> 1] : { x: s[0], y: s[1] }; trap(k, c.x, c.y, 2.2, hide(r, c.x, c.y, many('gnawer', 2))); }
      else if (k === 'eyes') { const f = hide(r, s[0], s[1], ['cantor']); if (f.length) trap(k, f[0].x, f[0].y, 7.5, f); }
      else if (k === 'snuff') trap(k, l.x, l.y, 2.6, [], { light: r.glow });
      else trap(k, s[0], s[1], 6.5, []);
    }
    if (w.traps.length < 3) return false;

    // ---- strays in the corridors, then fill or thin to the number we want ----
    const goal = ri(64, 78), count = () => w.foes.length - 1 + hidden;         // less the one being eaten
    for (const h of shuffle(halls.slice())) if (h.a.kind !== 'bell' && h.b.kind !== 'bell' && h.cells.length > 14 && count() < goal - 2 && R() < 0.35) {
      const c = h.cells[h.cells.length >> 1]; if (dist[c] / end > NEAR) band(h.cells, c % N + 0.5, ((c / N) | 0) + 0.5, many('risen', ri(1, 2)), { asleep: R() < 0.4 });
    }
    for (let k = 0; k < 40 && count() < goal; k++) {
      const o = order.filter(r => !quiet.has(r) && !r.shy && !['cell', 'bell', 'chapel'].includes(r.kind) && r.foes < r.cells.length / 10); if (!o.length) break;
      o.sort((a, b) => a.foes / a.cells.length - b.foes / b.cells.length);
      const r = o[0], kinds = r.kind === 'feeding' || (r.t > 0.35 && R() < 0.2) ? many('gnawer', 3) : deep(r.t);
      if (!group(r, kinds.slice(0, Math.max(2, goal - count()))).length) r.foes += 99;
    }
    for (let k = 0; k < 200 && count() > goal; k++) { const i = ri(0, w.foes.length - 1), f = w.foes[i]; if (!f.champ && f.k === 'risen' && !f.lies && !f.dead && !f.kneel) w.foes.splice(i, 1); }
    if (count() < 62 || count() > 80) return false;
    for (const f of w.foes) if (!f.champ && f.asleep === undefined) f.asleep = f.k === 'risen' && !f.lies && R() < 0.3;

    // ---- drag marks: they thicken towards the rooms where it went wrong ----
    for (const r of new Set(rough)) for (const h of halls) {
      if (h.a !== r && h.b !== r) continue;
      const other = h.a === r ? h.b : h.a; if (other.t > r.t) continue;
      const way = h.b === r ? h.trail : h.trail.slice().reverse();
      way.forEach(([x, y], k) => { if (R() < 0.12 + 0.4 * k / way.length) { const px = x + jit(0.6), py = y + jit(0.6); if (C[at(Math.floor(px), Math.floor(py))] === 1 && !S[at(Math.floor(px), Math.floor(py))]) add(R() < 0.65 ? 'blood' : 'bones', px, py, ri(0, 3), { s: 0.4 + 0.7 * k / way.length }); } });
    }
    return true;
  }

  /* T: what a deeper level does its own way (kinds, shape, dress, people), see deep.js. */
  function attempt(R, plan, level, T) {
    const w = blank(N, level), C = w.cell, S = w.solid;
    const own = new Int16Array(N * N).fill(-1), near = new Uint8Array(N * N);
    const ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    const at = (x, y) => y * N + x, floor = (x, y) => C[at(x, y)] === 1;

    // ---- rooms ----
    const swap = R() < 0.5, fx = R() < 0.5, fy = R() < 0.5;
    const drop = new Set(), spare = shuffle(plan.rooms.map((r, i) => r[5] ? i : -1).filter(i => i >= 0));
    if (R() < 0.55) drop.add(spare[0]);
    const links = [];
    plan.must.forEach(l => { if (!drop.has(l[0]) && !drop.has(l[1])) links.push({ a: l[0], b: l[1], must: true }); });
    shuffle(plan.loop.slice()).forEach(l => { if (!drop.has(l[0]) && !drop.has(l[1])) links.push({ a: l[0], b: l[1] }); });

    const long = T ? null : shuffle(['ossuary', 'cages']);
    const rooms = plan.rooms.map((p, i) => {
      if (drop.has(i)) return null;
      let [kind, x, y, W, H] = p;
      if (kind === 'gallery') kind = long.pop();
      if (fx) x = N - x - W;
      if (fy) y = N - y - H;
      if (swap) { let t = x; x = y; y = t; t = W; W = H; H = t; }
      return { i, kind, x, y, w: W, h: H, slot: [x + W / 2, y + H / 2], doors: [], cells: [], use: [], paths: [], foes: 0 };
    });
    for (const r of rooms) {
      if (!r) continue;
      if (r.kind === 'entry' || r.kind === 'down') {
        // the steps want a wall the player can see, and rock behind it; use the side no corridor asks for
        const cost = [0, 0];
        for (const l of links) if (l.a === r.i || l.b === r.i) {
          const o = rooms[l.a === r.i ? l.b : l.a], dx = o.slot[0] - r.slot[0], dy = o.slot[1] - r.slot[1];
          if (Math.abs(dx) > Math.abs(dy)) { if (dx < 0) cost[0]++; } else if (dy < 0) cost[1]++;
        }
        r.back = cost[0] === cost[1] ? ri(0, 1) : cost[0] < cost[1] ? 0 : 1;
        if (r.back === 0) { r.x += 4; r.w -= 4; } else { r.y += 4; r.h -= 4; }
        if (r.h > 12) { const c = r.h - ri(10, 12); r.y += r.back ? 0 : c >> 1; r.h -= c; }
        if (r.w > 12) { const c = r.w - ri(10, 12); r.x += r.back ? c >> 1 : 0; r.w -= c; }
      } else {
        const small = T ? T.small[r.kind] || 8 : r.kind === 'cell' ? 5 : r.kind === 'ossuary' || r.kind === 'cages' ? 5 : r.kind === 'bell' ? 99 : 8;
        const cw = Math.min(ri(0, 2), Math.max(0, r.w - small)), ch = Math.min(ri(0, 2), Math.max(0, r.h - small));
        r.x += ri(0, cw); r.y += ri(0, ch); r.w -= cw; r.h -= ch;
      }
      shape(r);
      if (r.back !== undefined) {
        const rot = r.back;
        // a corridor on the same wall pushes the steps to the other end of it
        let push = 0;
        for (const l of links) if (l.a === r.i || l.b === r.i) {
          const o = rooms[l.a === r.i ? l.b : l.a], dx = o.slot[0] - r.x - r.w / 2, dy = o.slot[1] - r.y - r.h / 2;
          if (rot ? dy < -Math.abs(dx) : dx < -Math.abs(dy)) push = (rot ? dx : dy) > 0 ? -1 : 1;
        }
        const mid = n => push ? (push > 0 ? n - 4 : 4) : n >> 1;
        r.sx = rot ? r.x + mid(r.w) : r.x; r.sy = rot ? r.y : r.y + mid(r.h);
        for (const [x, y] of recess(r.sx, r.sy, rot)) { dig(x, y, r.i); S[at(x, y)] = 1; }
        r.cells.length -= 6;                                        // the recess is not room to play in
        r.doors.push(rot ? [r.sx - 1, r.sy] : [r.sx, r.sy - 1]);
      }
    }

    function dig(x, y, id) {
      const c = at(x, y);
      if (C[c] === 1) return;
      C[c] = 1; own[c] = id;
      if (id >= 0) rooms ? rooms[id].cells.push(c) : 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) near[at(x + a, y + b)] = 1;
    }
    function shape(r) {
      const { x, y, w: W, h: H, kind } = r, m = Math.min(W, H);
      let cut = () => false;
      const corner = (i, j, q) => [q & 1 ? W - 1 - i : i, q & 2 ? H - 1 - j : j];
      if (T && kind !== 'entry') cut = T.shape(r, corner, ri, R) || cut;
      else if (kind === 'entry') { const c = 2; cut = (i, j) => Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j) < c; r.form = 'oct'; }
      else if (kind === 'collapsed') { const a = Math.round(W * 0.27), b = Math.round(H * 0.27); cut = (i, j) => Math.min(i, W - 1 - i) < a && Math.min(j, H - 1 - j) < b; r.form = 'cross'; r.arm = [a, b]; }
      else if (kind === 'flooded') { const q = ri(0, 3), a = Math.floor(W * 0.42), b = Math.floor(H * 0.42); cut = (i, j) => { const [u, v] = corner(i, j, q); return u < a && v < b; }; r.form = 'L'; }
      else if (kind === 'feeding') { const s = [0, 1, 2, 3].map(() => ri(1, 4)); cut = (i, j) => s.some((n, q) => { const [u, v] = corner(i, j, q); return u + v < n; }); r.form = 'rough'; }
      else if ((kind === 'tombs' || kind === 'burial' || kind === 'store') && R() < 0.6) {
        const q = ri(0, 3), n = ri(3, 4), k = ri(0, 1); r.fallen = q; r.form = 'fallen';
        cut = (i, j) => { const [u, v] = corner(i, j, q); return u + v < n || (u === 0 && v < n + k); };
      }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!cut(i, j)) dig(x + i, y + j, r.i);
    }

    // ---- corridors ----
    const inEdge = (r, s, d, lax) => {   // are the two door cells at offset d on side s floor of the room, away from corners?
      const good = e => { const [x, y] = edge(r, s, e); return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h && own[at(x, y)] === r.i && floor(x, y); };
      return good(d) && good(d + 1) && (lax || (good(d - 1) && good(d + 2)));
    };
    const edge = (r, s, d) => s === 0 ? [r.x + r.w - 1, d] : s === 2 ? [r.x, d] : s === 1 ? [d, r.y + r.h - 1] : [d, r.y];
    const doorsOn = (r, s, lax) => { const o = [], a = s & 1 ? r.x : r.y, n = s & 1 ? r.w : r.h; for (let d = a; d < a + n - 1; d++) if (inEdge(r, s, d, lax)) o.push(d); return o; };
    // no foreign floor within 2 cells of the box
    const clearBox = (x0, y0, x1, y1, a, b) => {
      if (x0 < 2 || y0 < 2 || x1 > N - 3 || y1 > N - 3) return false;
      for (let y = y0 - 2; y <= y1 + 2; y++) for (let x = x0 - 2; x <= x1 + 2; x++) { const c = at(x, y); if (C[c] === 1 && ((own[c] !== a && own[c] !== b) || S[c])) return false; }
      return true;
    };
    const stub = (r, s, d) => {   // the box of 4 cells out from a door, and the brush position at its end
      const [x, y] = edge(r, s, d);
      return s === 0 ? { box: [x + 1, d, x + 4, d + 1], p: [x + 3, d] } : s === 2 ? { box: [x - 4, d, x - 1, d + 1], p: [x - 4, d] }
        : s === 1 ? { box: [d, y + 1, d + 1, y + 4], p: [d, y + 3] } : { box: [d, y - 4, d + 1, y - 1], p: [d, y - 4] };
    };
    const inside = (r, s, d) => { const [x, y] = edge(r, s, d); return s === 0 ? [x - 1, d] : s === 1 ? [d, y - 1] : [x, y]; };
    const halls = [];
    function join(a, b, s, t, d, e, boxes, trail) {
      const id = -2 - halls.length, cells = [];
      for (const [x0, y0, x1, y1] of boxes) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (C[at(x, y)] !== 1) { dig(x, y, id); cells.push(at(x, y)); }
      a.doors.push(inside(a, s, d)); b.doors.push(inside(b, t, e));
      halls.push({ a, b, id, cells, trail, mouths: [[a, s, d], [b, t, e]] });
      return true;
    }
    function link(a, b, long) {
      const dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2;
      const mid = (r, s) => s & 1 ? r.x + r.w / 2 - 1 : r.y + r.h / 2 - 1;
      // straight across, when the rooms face each other
      for (const lax of [false, true]) for (const s of Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 0 : 2, dy > 0 ? 1 : 3] : [dy > 0 ? 1 : 3, dx > 0 ? 0 : 2]) {
        const t = (s + 2) % 4, other = new Set(doorsOn(b, t, lax)), want = R() < 0.5 ? mid(a, s) : mid(b, t);
        const c = doorsOn(a, s, lax).filter(d => other.has(d)).sort((p, q) => Math.abs(p - want) - Math.abs(q - want));
        for (const d of c) {
          const [x0, y0] = edge(a, s, d), [x1, y1] = edge(b, t, d);
          const box = s === 0 ? [x0 + 1, d, x1 - 1, d + 1] : s === 2 ? [x1 + 1, d, x0 - 1, d + 1] : s === 1 ? [d, y0 + 1, d + 1, y1 - 1] : [d, y1 + 1, d + 1, y0 - 1];
          if (box[2] < box[0] || box[3] < box[1] || !clearBox(...box, a.i, b.i)) continue;
          const trail = []; const n = s & 1 ? box[3] - box[1] : box[2] - box[0];
          for (let k = 0; k <= n; k++) { const q = s === 0 || s === 1 ? k : n - k; trail.push(s & 1 ? [d + 1, box[1] + q + 0.5] : [box[0] + q + 0.5, d + 1]); }
          return join(a, b, s, t, d, d, [box], trail);
        }
      }
      const ways = [];
      for (let s = 0; s < 4; s++) for (let t = 0; t < 4; t++) {
        const [ux, uy] = SIDES[s], [vx, vy] = SIDES[t];
        ways.push([Math.abs(a.x + a.w / 2 + ux * a.w / 2 - b.x - b.w / 2 - vx * b.w / 2) + Math.abs(a.y + a.h / 2 + uy * a.h / 2 - b.y - b.h / 2 - vy * b.h / 2) - 5 * Math.sign(ux * dx + uy * dy) + 5 * Math.sign(vx * dx + vy * dy), s, t]);
      }
      ways.sort((p, q) => p[0] - q[0]);
      for (const [, s, t] of ways.slice(0, long ? 16 : 7)) {
        const open = (r, side, o) => doorsOn(r, side).filter(d => { const q = stub(r, side, d); return clearBox(...q.box, r.i, r.i) && fits(...q.p); }).sort((p, q) => Math.abs(p - mid(o, side)) - Math.abs(q - mid(o, side)));
        const A = open(a, s, b), B = open(b, t, a);
        if (!A.length || !B.length) continue;
        const d = A[ri(0, Math.min(2, A.length - 1))], e = B[ri(0, Math.min(2, B.length - 1))];
        const p = stub(a, s, d), q = stub(b, t, e), way = route(p.p, q.p, long ? 90 : 48);
        if (!way) continue;
        const boxes = [p.box, q.box]; way.forEach(([x, y]) => boxes.push([x, y, x + 1, y + 1]));
        return join(a, b, s, t, d, e, boxes, way.map(([x, y]) => [x + 1, y + 1]));
      }
      return false;
    }
    function fits(x, y) { return x >= 3 && y >= 3 && x < N - 4 && y < N - 4 && !near[at(x, y)] && !near[at(x + 1, y)] && !near[at(x, y + 1)] && !near[at(x + 1, y + 1)]; }
    /* Cheapest way for the brush. A turn costs 4 steps, so corridors run straight and bend for a reason. */
    function route(p, q, limit) {
      const from = new Int32Array(N * N * 4).fill(-2), bins = [[]], goal = at(q[0], q[1]);
      for (let d = 0; d < 4; d++) bins[0].push([at(p[0], p[1]) * 4 + d, -1]);
      for (let cost = 0; cost < bins.length && cost < limit; cost++) {
        const bin = bins[cost]; if (!bin) continue;
        for (let k = 0; k < bin.length; k++) {
          const [s, f] = bin[k]; if (from[s] !== -2) continue;
          from[s] = f;
          const c = s >> 2, d = s & 3;
          if (c === goal) { const out = []; for (let i = s; i >= 0; i = from[i]) out.push([(i >> 2) % N, Math.floor((i >> 2) / N)]); return out.reverse(); }
          for (let e = 0; e < 4; e++) {
            if (e === (d + 2) % 4) continue;
            const x = c % N + SIDES[e][0], y = Math.floor(c / N) + SIDES[e][1];
            if (!fits(x, y)) continue;
            const m = cost + (e === d ? 1 : 5), i = at(x, y) * 4 + e;
            if (from[i] === -2) (bins[m] = bins[m] || []).push([i, s]);
          }
        }
      }
      return null;
    }
    for (const l of links) if (!link(rooms[l.a], rooms[l.b], l.must) && l.must) return null;
    if (halls.length < rooms.filter(Boolean).length) return null;       // at least one loop
    edgeWalls(w);

    const live = rooms.filter(Boolean), G = { w, C, S, N, R, ri, pick, shuffle, at, own, rooms: live, halls };
    // of the cells, the one furthest in is kept swept and lit
    const e = live[0], cells = live.filter(r => r.kind === 'cell').sort((a, b) => Math.hypot(b.x - e.x, b.y - e.y) - Math.hypot(a.x - e.x, a.y - e.y));
    if (cells[0]) cells[0].refuge = true;
    w.rooms = live.map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h, kind: r.kind }));
    for (const r of live) if (r.back !== undefined) {
      stair(w, r.kind === 'entry' ? 'up' : 'down', r.sx, r.sy, r.back);
      if (r.kind === 'entry') { const [dx, dy] = SIDES[r.back]; w.start = { x: r.sx + dx * 1.5, y: r.sy + dy * 1.5, dir: r.back ? Math.PI / 2 : 0 }; }
    }
    if (T) return T.dress(kit(G)) && T.people(G) ? w : null;
    return dress(G) && people(G) ? w : null;
  }

  VM.dig = { crowd, FLAME, SIDES, NAMES };
  VM.makeCrypt = (seed, level = 1) => {
    const T = VM.deep && VM.deep[level], plans = T ? T.plans : PLANS;
    const R = VM.rng((seed ^ 0x9e37) >>> 0), plan = plans[Math.floor(R() * plans.length)];   // fixed first, or the easy plans would win
    for (let k = 0; k < 400; k++) { const w = attempt(R, plan, level, T); if (w) { w.tries = k + 1; return w; } }
    throw new Error('crypt: no plan fits seed ' + seed);
  };
})();
