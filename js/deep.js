/* Vessenmoor - the two levels below the crypt: the Drowned Ossuary and the Kiln. Plans, rooms, furniture and who waits there. */
(() => {
  'use strict';
  const VM = window.VM, N = 72, { crowd, SIDES } = VM.dig, many = (k, n) => Array(n).fill(k);

  // ---- plans: [kind, x, y, w, h, optional] as in dungeon.js ----
  const DROWNED = [
    { rooms: [['entry', 3, 3, 14, 13], ['bones', 22, 4, 26, 6], ['landing', 52, 3, 17, 14], ['vault', 3, 21, 15, 14], ['vault', 23, 15, 15, 14], ['cell', 42, 15, 6, 7, 1], ['sluice', 44, 27, 12, 12], ['shelves', 60, 22, 9, 20], ['cell', 3, 40, 7, 7, 1], ['shelves', 14, 39, 10, 13], ['vault', 29, 34, 11, 13], ['choir', 38, 51, 17, 18], ['bones', 3, 57, 30, 6], ['down', 59, 47, 11, 17]],
      must: [[0, 1], [0, 3], [1, 2], [1, 4], [4, 6], [2, 7], [3, 9], [9, 12], [12, 11], [11, 13], [8, 9], [5, 4], [4, 10]], loop: [[6, 10], [6, 7], [3, 4], [9, 10], [5, 2]] },
    { rooms: [['entry', 29, 3, 14, 13], ['landing', 48, 3, 20, 13], ['shelves', 3, 4, 21, 9], ['vault', 3, 17, 13, 17], ['sluice', 20, 20, 13, 12], ['vault', 37, 20, 16, 13], ['bones', 58, 20, 6, 28], ['cell', 37, 37, 7, 7, 1], ['choir', 18, 36, 16, 17], ['cell', 3, 38, 8, 7, 1], ['shelves', 3, 50, 11, 18], ['vault', 38, 48, 15, 13], ['stores', 57, 53, 12, 14], ['down', 18, 57, 16, 12]],
      must: [[0, 1], [0, 2], [0, 4], [2, 3], [1, 6], [1, 5], [6, 12], [12, 11], [11, 8], [8, 13], [3, 9], [9, 10], [5, 7]], loop: [[3, 4], [4, 5], [10, 8], [6, 5], [7, 11], [3, 10]] },
    { rooms: [['entry', 3, 28, 13, 14], ['vault', 3, 4, 16, 19], ['bones', 24, 4, 27, 6], ['cell', 56, 3, 8, 7, 1], ['shelves', 23, 15, 12, 14], ['landing', 40, 15, 14, 17], ['vault', 58, 15, 11, 20], ['sluice', 20, 34, 13, 12], ['vault', 3, 47, 13, 20], ['bones', 21, 51, 6, 17], ['stores', 37, 37, 12, 11], ['cell', 53, 40, 7, 7, 1], ['choir', 32, 52, 19, 17], ['down', 56, 52, 13, 16]],
      must: [[0, 1], [0, 8], [1, 2], [2, 3], [2, 5], [5, 4], [5, 6], [5, 10], [10, 7], [8, 9], [9, 12], [12, 13], [11, 10]], loop: [[4, 7], [0, 7], [10, 12], [6, 11], [7, 9], [1, 4], [3, 6]] }];
  const KILN = [
    { rooms: [['entry', 3, 3, 13, 14], ['flue', 21, 5, 24, 6], ['furnace', 50, 3, 19, 13], ['coal', 3, 22, 11, 12], ['ashpit', 19, 16, 15, 15], ['cages', 39, 20, 6, 22], ['forge', 50, 21, 18, 13], ['cell', 3, 39, 7, 7, 1], ['furnace', 15, 36, 18, 13], ['ashpit', 50, 39, 15, 13], ['coal', 3, 52, 10, 15], ['hearth', 18, 53, 22, 16], ['flue', 45, 57, 24, 6]],
      must: [[0, 1], [0, 3], [1, 2], [2, 6], [4, 3], [5, 6], [6, 9], [9, 12], [12, 11], [4, 8], [8, 10], [7, 3]], loop: [[1, 4], [10, 11], [5, 8], [4, 5], [5, 9], [7, 8]] },
    { rooms: [['entry', 29, 55, 14, 14], ['coal', 47, 57, 10, 12], ['furnace', 3, 53, 21, 13], ['flue', 62, 40, 6, 28], ['ashpit', 3, 31, 14, 15], ['forge', 27, 36, 14, 14], ['cages', 21, 26, 20, 6], ['furnace', 46, 34, 12, 18], ['cell', 46, 22, 7, 7, 1], ['coal', 3, 14, 12, 12], ['ashpit', 57, 20, 12, 15], ['hearth', 23, 3, 21, 18], ['flue', 48, 5, 21, 6]],
      must: [[0, 1], [1, 3], [0, 2], [2, 4], [0, 5], [5, 7], [5, 6], [3, 10], [10, 12], [12, 11], [4, 9], [8, 7]], loop: [[9, 11], [4, 6], [3, 7], [6, 8], [8, 10]] },
    { rooms: [['entry', 3, 3, 14, 13], ['ashpit', 22, 3, 15, 14], ['flue', 42, 6, 26, 6], ['forge', 3, 21, 14, 15], ['flue', 22, 22, 6, 24], ['furnace', 33, 21, 16, 13], ['coal', 54, 17, 14, 11], ['cell', 33, 39, 8, 7, 1], ['ashpit', 54, 33, 15, 13], ['furnace', 3, 41, 14, 18], ['cages', 22, 51, 19, 6], ['coal', 22, 61, 12, 8], ['hearth', 46, 51, 22, 18]],
      must: [[0, 1], [0, 3], [1, 2], [2, 6], [6, 8], [8, 12], [3, 9], [9, 10], [1, 5], [5, 4], [7, 5], [11, 10]], loop: [[10, 12], [4, 3], [5, 6], [4, 10], [7, 8]] }];

  // ---- outlines: true means rock ----
  const chamfer = (W, H, c) => (i, j) => Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j) < c;
  const oval = (W, H) => (i, j) => { const u = (i + .5) / W * 2 - 1, v = (j + .5) / H * 2 - 1; return Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(v), 2.6) > 1.06; };
  function shape(r, corner, ri, R) {
    const { w: W, h: H, kind: k } = r;
    if (k === 'choir') { r.form = 'oct'; return chamfer(W, H, 4); }
    if (k === 'hearth') { r.form = 'oct'; return chamfer(W, H, 3); }
    if (k === 'ashpit') { r.form = 'pit'; return oval(W, H); }
    if (k === 'vault') { r.form = 'oct'; return chamfer(W, H, ri(1, 3)); }
    if (k === 'landing') { const q = ri(0, 3), a = Math.floor(W * .38), b = Math.floor(H * .38); r.form = 'L'; return (i, j) => { const [u, v] = corner(i, j, q); return u < a && v < b; }; }
    if (k === 'furnace') { const a = 3, b = 2; r.form = 'cross'; if (W > 13 && H > 11 && R() < .7) return (i, j) => Math.min(i, W - 1 - i) < a && Math.min(j, H - 1 - j) < b; }
    if (k === 'forge' || k === 'coal' || k === 'sluice') { const s = [0, 1, 2, 3].map(() => ri(0, 3)); r.form = 'rough'; return (i, j) => s.some((n, q) => { const [u, v] = corner(i, j, q); return u + v < n; }); }
    return null;
  }

  // ---- things both levels do ----
  const HUE = { pale: [.36, .62, .56], well: [.3, .52, .6], ember: [1, .27, .07], melt: [1, .42, .1] };
  function more(G) {
    const { w, R, ri, add, jit, loose, faces, wallFaces, hung, shuffle } = G;
    /* A light without a flame of its own: water, embers, a mouth of fire. */
    const glow = (x, y, z, r, hue, flicker = .3) => { w.lights.push({ x, y, z, r, prop: 'glow', bare: true, color: HUE[hue].slice(), flicker }); return w.lights.length - 1; };
    /* Something on the wall, with its own glow a step out into the room. */
    const mount = (r, k, f, hue, rad) => { const p = G.hang(k, f); if (!p) return null; hung.add((f.x + (f.rot ? 1 : 0)) + ',' + (f.y + (f.rot ? 0 : 1))); hung.add((f.x - (f.rot ? 1 : 0)) + ',' + (f.y - (f.rot ? 0 : 1))); if (hue) { const d = SIDES[f.rot]; r.glow = p.light = glow(f.x + d[0] * .55, f.y + d[1] * .55, .8, rad, hue, .5); } return p; };
    const apart = (fs, gap) => { const o = []; for (const f of fs) if (o.every(q => Math.hypot(q.x - f.x, q.y - f.y) >= gap)) o.push(f); return o; };
    /* Black water: it lies in sheets, and it is remembered where, since things rise out of it. */
    const pool = (r, x, y, n, wide) => { for (let k = 0; k < n; k++) { const a = R() * 6.28, d = Math.sqrt(R()) * wide, p = loose(r, 'puddle', x + Math.cos(a) * d, y + Math.sin(a) * d, { s: 1.3 + R() * .9 }); if (p) (r.wet = r.wet || []).push([p.x, p.y]); } };
    /* An iron grate the fire breathes through. */
    const vent = (r, x, y, t) => { const p = loose(r, 'grate', x, y); if (!p) return null; p.x = Math.floor(x) + .5; p.y = Math.floor(y) + .5; p.rot = 0; w.vents.push({ x: p.x, y: p.y, r: .85, t, light: glow(p.x, p.y, .25, 2.6, 'ember', .4) }); return p; };
    return { glow, mount, apart, pool, vent, spread: (r, d) => apart(wallFaces(r, 2), d) };
  }
  /* Two wall cells side by side, in view, for the wide things. */
  function pairOf(G, r) {
    const f = G.faces(r.cells).filter(f => !G.S[f.c] && !G.byDoor(r, f.c, 3)), has = new Set(f.map(q => q.rot + ':' + q.c)), mid = q => Math.hypot(q.x - r.x - r.w / 2, q.y - r.y - r.h / 2);
    return f.filter(q => has.has(q.rot + ':' + (q.c + (q.rot ? 1 : N)))).sort((a, b) => mid(a) - mid(b)).map(q => ({ x: q.x + (q.rot ? .5 : 0), y: q.y + (q.rot ? 0 : .5), rot: q.rot, c: q.c }))[0];
  }
  function common(G, r, M) {
    const { R, ri, pick, put, corners, byDoor, xy, chest, stand, wallCells, loose, shine, cold, hang, torch, wallFaces, cluster } = G;
    if (r.kind === 'entry') {
      const f = r.back, side = (o, d) => f ? [r.sx + o, r.sy + d] : [r.sx + d, r.sy + o], face = o => { const [x, y] = side(o, 0); return f ? { x: x + .5, y, rot: 1 } : { x, y: y + .5, rot: 0 }; };
      const p = hang('torch', face(pick([-2, 1]))); if (p) shine(p, 'torch', 5 + R());
      const far = (f ? r.h : r.w) - 3; for (const [o, d] of [[-3, far], [2, far]]) put(r, 'pillar', [side(o, d)], 0);
    } else if (r.kind === 'down') {
      if (!torch(r, wallFaces(r), 4.4)) return false;
      corners(r).filter(c => !byDoor(r, c, 2)).slice(0, 2).forEach(c => put(r, 'candles', [xy(c)], 0, { on: false }));
    } else if (r.kind === 'cell') {
      if (r.refuge) { chest(r, true); const c = corners(r).find(c => !byDoor(r, c, 1.8)); if (c === undefined || !stand(r, xy(c), true, 4.4)) return false; const q = wallCells(r).filter(c => !byDoor(r, c, 1.5)); if (q.length) { const c = pick(q), b = loose(r, 'bookpile', c % N + .5, (c / N | 0) + .5); if (b) shine(b, 'candles', 2.2); } }
      else { chest(r, true); cold(r, 2).forEach(f => hang('chains', f)); }
    } else if (r.kind === 'stores' || r.kind === 'coal') {
      corners(r).filter(c => !byDoor(r, c, 2.5)).slice(0, 2).forEach((c, k) => cluster(r, c, k ? 3 : 6, k ? 'barrel' : 'mix'));
      if (R() < .6) torch(r, wallFaces(r));
    }
    return true;
  }
  function arches(G, grand) {
    for (const h of G.halls) for (const [r, s, d] of h.mouths) if (grand[r.kind] || G.R() < .4) G.add('arch', s === 0 ? r.x + r.w + .5 : s === 2 ? r.x - .5 : d + 1, s === 1 ? r.y + r.h + .5 : s === 3 ? r.y - .5 : d + 1, s & 1);
  }
  /* Enough to open, not too much. */
  function goods(G, from, chests, barrels) {
    const { rooms, chest, num, shuffle, corners, byDoor, cluster, ri } = G;
    for (const r of shuffle(rooms.filter(r => from.includes(r.kind)))) if (num.chests < chests && !r.chest) chest(r, true);
    const o = shuffle(rooms.filter(r => from.includes(r.kind)));
    for (let k = 0; k < 24 && num.barrels < barrels; k++) { const r = o[k % o.length], c = corners(r).find(c => !byDoor(r, c, 2.5)); if (c !== undefined) cluster(r, c, Math.min(ri(2, 3), barrels - num.barrels)); }
    return num.chests >= 4 && num.barrels >= 12;
  }

  // ---- the Drowned Ossuary ----
  function drown(G) {
    const { w, S, R, ri, pick, shuffle, at, own, rooms, halls, add, jit, put, loose, faces, hang, frame, corners, wallCells, byDoor, xy, facing, cluster, tomb, mess, statues, coffins, stand, torch, wallFaces, cold, rhythm, chest } = G, M = more(G);
    w.vents = [];
    for (const r of rooms) {
      const F = frame(r), { L, D, p } = F, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (!common(G, r, M)) return false;
      if (r.kind === 'vault') {
        // piers standing in black water; what light there is comes down a shaft
        const gap = L > 14 ? 5 : 4; for (let u = 3; u < L - 2; u += gap) for (const v of [3, D - 4]) if (R() < .85) put(r, R() < .8 ? 'pillar' : 'stump', [p(u, v)], 0);
        M.pool(r, cx, cy, Math.round(r.cells.length / 9), Math.min(r.w, r.h) * .46);
        r.glow = M.glow(cx + jit(2), cy + jit(2), 2.2, 5.5, 'pale', .08); r.heap = [cx + jit(1.5), cy + jit(1.5)];
        for (const c of corners(r).slice(0, ri(1, 3))) loose(r, 'reeds', c % N + .5, (c / N | 0) + .5);
        cold(r, 3).forEach(f => hang(pick(['roots', 'chains', 'bonewall']), f));
      } else if (r.kind === 'bones') {
        // stacked from floor to roof by people who took their time over it
        rhythm(r.cells, 1, .8, 'bonewall'); const a = p(L >> 1, D >> 1); M.pool(r, a[0], a[1], 5, 4);
        for (const u of [ri(3, 6), ri(L - 9, L - 5)]) cluster(r, at(...p(u, R() < .5 ? 0 : D - 1)), ri(2, 3), 'urn');
        stand(r, p(ri(7, L - 8), R() < .5 ? 0 : D - 1), R() < .7, 3.6); mess(r, a[0], a[1], 6, 0);
      } else if (r.kind === 'landing') {
        // someone rowed here once, and tied up, and stayed
        const o = shuffle(r.cells.slice()).map(xy); let boat = null;
        for (const [x, y] of o) { const rot = ri(0, 1), b = rot ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]]; if (byDoor(r, at(x, y), 3) || b.some(([a, c]) => [1, -1, N, -N].some(d => own[at(a, c) + d] !== r.i))) continue; if (boat = put(r, 'skiff', b, rot)) break; }
        if (!boat) return false; r.heap = [boat.x + jit(1), boat.y + jit(1)];
        M.pool(r, boat.x, boat.y, 13, 4.4); r.glow = M.glow(boat.x, boat.y, 1.9, 5, 'well', .1);
        for (let k = 0; k < 6; k++) { const a = R() * 6.28; loose(r, 'reeds', boat.x + Math.cos(a) * (2 + R() * 2), boat.y + Math.sin(a) * (2 + R() * 2)); }
        torch(r, wallFaces(r), 4); cold(r, 2).forEach(f => hang('chains', f)); const c = corners(r).find(c => !byDoor(r, c, 2.5)); if (c !== undefined) cluster(r, c, 4);
      } else if (r.kind === 'sluice') {
        const f = wallFaces(r, 3)[0]; if (!f) return false; M.mount(r, 'sluice', f); const d = SIDES[f.rot];
        for (let k = 0; k < 6; k++) M.pool(r, f.x + d[0] * (.8 + k * 1.2), f.y + d[1] * (.8 + k * 1.2), 2, .5 + k * .3);
        r.gate = [f.x + d[0] * 1.3, f.y + d[1] * 1.3]; loose(r, 'grate', cx, cy); torch(r, wallFaces(r), 4.6); cold(r, 3).forEach(q => hang('chains', q));
        r.heap = [cx + jit(1), cy + jit(1)];
      } else if (r.kind === 'shelves') {
        for (let u = 2; u < L - 3; u += 4) { const v = D >> 1; tomb(r, p(u, v), p(u + 1, v), F.along, R() < .3 ? { cracked: true } : null); }
        coffins(r, 6, 3); rhythm(r.cells, 2, .6, 'bonewall'); M.pool(r, cx, cy, 5, 4); stand(r, p(L - 2, 1), R() < .6, 4);
      } else if (r.kind === 'choir') {
        // stalls in a half circle, and the water in the middle of them
        const ring = [], rad = Math.min(r.w, r.h) / 2 - 2.6; r.kneel = [];
        for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4, q = put(r, k % 2 ? 'candles3' : 'statue', [[Math.floor(cx + Math.cos(a) * rad), Math.floor(cy + Math.sin(a) * rad)]], ri(0, 1), k % 2 ? { on: false } : null); if (q && k % 2) { G.shine(q, 'candles3', 4.4); ring.push(w.lights.length - 1); } }
        if (ring.length < 3) return false;
        M.pool(r, cx, cy, 18, 4.2); const l = M.glow(cx, cy, 2.4, 6.5, 'pale', .06); cold(r, 4).forEach((f, k) => hang(k < 2 ? 'banner' : 'roots', f)); if (!chest(r, false)) return false;
        const wells = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .4; wells.push({ x: cx + Math.cos(a) * 3.4, y: cy + Math.sin(a) * 3.4 }); }
        w.boss = { x: cx, y: cy, room: rooms.indexOf(r), ring, light: l, wells, toll: [] };
      }
    }
    for (const h of halls) {
      if (R() < .3) rhythm(h.cells, 2, .7, 'bonewall');
      const c = h.cells[ri(0, h.cells.length - 1)]; for (let k = 0; k < 3; k++) add('puddle', c % N + .5 + jit(.4), (c / N | 0) + .5 + jit(.4), ri(0, 3), { s: 1 + R() * .5 });
      const f = shuffle(faces(h.cells)); if (f.length && (h.a.kind === 'choir' || h.b.kind === 'choir')) { const t = hang('torch', f[0]); if (t) G.shine(t, 'torch', 4); } else if (R() < .35 && f.length) hang(pick(['roots', 'chains']), f[0]);
    }
    for (const r of rooms) if (!r.refuge) for (const c of r.cells) if (G.C[c - 1] !== 1 && G.C[c - N] !== 1 && R() < .4) add('web', c % N, c / N | 0, 0, { s: .7 + R() * .5 });
    arches(G, { choir: 1, vault: 1 });
    return !!w.boss && goods(G, ['vault', 'landing', 'stores', 'shelves', 'sluice'], ri(4, 6), ri(14, 20));
  }

  // ---- the Kiln ----
  function burn(G) {
    const { w, S, R, ri, pick, shuffle, at, rooms, halls, add, jit, put, loose, faces, hang, frame, corners, byDoor, xy, tomb, mess, torch, wallFaces, cold, chest, hung } = G, M = more(G);
    w.vents = [];
    for (const r of rooms) {
      const F = frame(r), { L, D, p } = F, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (!common(G, r, M)) return false;
      const ash = (n, wide) => { for (let k = 0; k < n; k++) loose(r, 'ashheap', cx + jit(wide), cy + jit(wide)); };
      if (r.kind === 'furnace') {
        // mouths in the wall, piers down the middle, and the floor swept by long use
        r.mouths = M.spread(r, 4).slice(0, 4).map(f => M.mount(r, 'furnace', f, 'ember', 4.6)).filter(Boolean); if (r.mouths.length < 2) return false;
        for (let u = 4; u < L - 3; u += 5) put(r, 'pillar', [p(u, D >> 1)], 0);
        const c = corners(r).find(c => !byDoor(r, c, 3)); if (c !== undefined) { const q = put(r, 'crucible', [xy(c)], 0); if (q) M.glow(q.x, q.y, .9, 3, 'melt'); }
        ash(4, 4); cold(r, 2).forEach(f => hang('chains', f));
      } else if (r.kind === 'flue') {
        // the fire breathes along it, one grate after the other
        for (let u = 4, k = 0; u < L - 3; u += 4, k++) { const [x, y] = p(u, k % 2 ? 1 : D - 2); M.vent(r, x + .5, y + .5, k * .9); }
        cold(r, 3).forEach(f => hang(R() < .6 ? 'chains' : 'niche', f)); ash(3, 5);
      } else if (r.kind === 'ashpit') {
        r.heap = [cx + jit(1), cy + jit(1)]; ash(10, 4.2); mess(r, cx, cy, 8, 0); mess(r, cx + jit(3), cy + jit(3), 5, 0);
        r.glow = M.glow(cx, cy, .5, 5, 'ember', .5); for (const c of corners(r).slice(0, 3)) put(r, 'rubble', [xy(c)], ri(0, 3), null, .1);
      } else if (r.kind === 'forge') {
        const x = Math.floor(cx), y = Math.floor(cy); if (!put(r, 'anvil', [[x, y]], ri(0, 1))) return false;
        const f = M.spread(r, 4); r.mouths = f.slice(0, 2).map(q => M.mount(r, 'furnace', q, 'ember', 5)).filter(Boolean); if (!r.mouths.length) return false;
        for (const [a, b] of [[x - 3, y + 1], [x + 2, y - 3]]) { const q = put(r, 'crucible', [[a, b]], 0); if (q) M.glow(q.x, q.y, .9, 3.4, 'melt'); }
        cold(r, 3).forEach(q => hang('chains', q)); ash(3, 4);
      } else if (r.kind === 'cages') {
        r.cages = []; for (let u = 3, k = ri(0, 1); u < L - 2; u += 4, k++) { const c = p(u, k % 2 ? 1 : D - 2), x = c[0] + .5, y = c[1] + .5; r.cages.push(add('cage', x, y, ri(0, 1), { z: .95 + R() * .25 })); if (k % 2) M.vent(r, x, y, k * 1.3); else { loose(r, 'grate', x, y); M.glow(x, y, .25, 3, 'ember', .5); loose(r, 'bones', x + jit(.5), y + jit(.5), { s: .8 }); } }
      } else if (r.kind === 'coal') ash(6, Math.min(r.w, r.h) * .4);
      else if (r.kind === 'hearth') {
        // the last room: iron that has not been opened, and the one who sees to that
        const d = pairOf(G, r); if (!d) return false; const n = SIDES[d.rot]; add('irondoor', d.x, d.y, d.rot); for (let k = -2.5; k <= 2.5; k++) hung.add((d.x + (d.rot ? k : 0)) + ',' + (d.y + (d.rot ? 0 : k)));
        w.goal = w.iron = { x: d.x + n[0] * 1.2, y: d.y + n[1] * 1.2, rot: d.rot }; if (S[at(Math.floor(w.goal.x), Math.floor(w.goal.y))]) return false;
        r.mouths = M.spread(r, 4).slice(0, 4).map(f => M.mount(r, 'furnace', f, 'ember', 5)).filter(Boolean); if (r.mouths.length < 2) return false;
        const ring = r.mouths.map(m => m.light), cover = [], rx = r.w / 2 - 4.5, ry = r.h / 2 - 4;
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = put(r, 'pillar', [[Math.floor(cx + a * rx), Math.floor(cy + b * ry)]], 0); if (q) cover.push(q); } if (cover.length < 3) return false;
        const c = corners(r).find(c => !byDoor(r, c, 3)); if (c !== undefined) { const q = put(r, 'crucible', [xy(c)], 0); if (q) M.glow(q.x, q.y, .9, 3.6, 'melt'); }
        loose(r, 'grate', cx, cy); M.glow(cx, cy, 2.6, 7, 'ember', .25); ash(6, 6); cold(r, 3).forEach(f => hang('chains', f)); if (!chest(r, false)) return false;
        w.boss = { x: cx, y: cy, room: rooms.indexOf(r), ring, toll: [] };
      }
    }
    for (const r of rooms) if (R() < .35 && r.cells.length > 60 && !r.refuge && r.kind !== 'entry' && r.kind !== 'hearth') { const c = corners(r).find(c => !byDoor(r, c, 3)); if (c !== undefined) { const [x, y] = xy(c), s = G.facing(c) & 1; tomb(r, [x, y], [x + s, y + 1 - s], s ? 0 : 1); } }
    for (const h of halls) {
      const f = shuffle(faces(h.cells)), last = h.a.kind === 'hearth' || h.b.kind === 'hearth';
      if (f.length && (last || R() < .3)) { const t = hang('torch', f[0], last ? null : { on: false }); if (t && last) G.shine(t, 'torch', 4); } else if (f.length && R() < .4) hang('chains', f[0]);
    }
    arches(G, { hearth: 1, furnace: 1 });
    return !!w.boss && goods(G, ['coal', 'forge', 'furnace', 'ashpit'], ri(4, 6), ri(14, 20));
  }

  // ---- who waits: groups by how deep in one is (t from 0 to 1) ----
  const PACKS = {
    2: (t, R, ri) => { const u = R(); return u < .24 ? many('wretch', t < .4 ? 3 : ri(3, 5)) : u < .46 ? many('drowned', t < .4 ? 1 : 2) : u < .66 ? ['drowned', 'wretch', 'wretch'] : u < .78 ? ['cantor', ...many('risen', 3)] : u < .9 ? ['drowned', 'risen', 'risen', 'risen'] : ['warden', 'risen', 'risen']; },
    3: (t, R, ri) => { const u = R(); return u < .32 ? many('ashen', t < .4 ? 2 : ri(2, 4)) : u < .5 ? ['stoker', 'ashen'] : u < .62 ? many('stoker', t < .5 ? 1 : 2) : u < .74 ? many('gnawer', ri(3, 4)) : u < .87 ? ['cantor', 'ashen', 'ashen'] : ['warden', 'warden', 'ashen']; }
  };
  const HOLD = { 2: { choir: 1, landing: ['wretch', 'wretch', 'wretch', 'wretch'], sluice: ['drowned', 'drowned'] }, 3: { hearth: 1, forge: ['stoker', 'ashen', 'ashen'], ashpit: ['ashen', 'ashen', 'ashen'] } };
  const LORDS = {
    2: { risen: ['The Sexton\'s Boy', 'Wet Harrick', 'Dun Oswin'], warden: ['The Drowned Bailiff', 'Lockkeeper Stoat'], cantor: ['Sister Undertow', 'The Low Note'], gnawer: ['Eelmouth'], drowned: ['Heavy Agnes', 'The Ferryman', 'Jonah Slack', 'Brother Bloat'], wretch: ['Half of Edda', 'Crawling Wat', 'The Hand Under', 'Pike-Eater'] },
    3: { risen: ['Cold Tobin'], warden: ['Captain Slag', 'The Doorward'], cantor: ['The Bellows Voice', 'Brother Cinder'], gnawer: ['Soot', 'Coalbiter'], ashen: ['Sir Aldous Char', 'The Last Watchman', 'Ember Joan', 'Black Halloran'], stoker: ['Rake Morrow', 'Old Bellows', 'The Second Shift'] }
  };
  const SCARES = {
    2: r => r.kind === 'bones' ? ['skulls', 'skulls', 'sing'] : r.wet ? ['hands', 'float', 'hands', 'tide'] : ['sing', 'tide'],
    3: r => r.mouths ? ['breath', 'breath', 'hammer'] : r.cages ? ['rattle', 'rattle', 'hammer'] : ['ashmen', 'ashmen', 'cinders', 'hammer']
  };
  const people = level => G => {
    const { w, C, S, R, ri, pick, shuffle, at, own, halls, add, jit } = G, K = crowd(G, w.down || w.goal, LORDS[level]); if (!K) return false;
    const { end, dist, open, free, band, spot, champion, group, order, num } = K, pack = t => PACKS[level](t, R, ri), hold = HOLD[level], b = w.boss, lords = [], rough = [];
    const quiet = new Set(order.filter(r => r.kind === 'entry' || r.kind === 'down' || r.refuge)), calm = order.filter(r => ['bones', 'coal', 'stores', 'flue'].includes(r.kind) && r.t > .12 && r.t < .8); if (calm.length) quiet.add(pick(calm));
    for (const r of order) {
      if (quiet.has(r)) continue;
      if (hold[r.kind] === 1) {
        const k = level === 2 ? 'abbess' : 'kilnfather', at0 = level === 3 ? [w.iron.x + SIDES[w.iron.rot][0] * 1.8, w.iron.y + SIDES[w.iron.rot][1] * 1.8] : [b.x, b.y], g = band(r.cells, at0[0], at0[1], [k]); if (!g.length) return false;
        const d = r.doors[0]; g[0].champ = k; g[0].dir = Math.atan2(d[1] - g[0].y, d[0] - g[0].x); r.foes++; num.champs++;
        if (level === 2) for (const q of b.wells.filter(open)) b.toll.push({ k: b.toll.length % 3 ? 'wretch' : 'drowned', x: q.x, y: q.y });
        else for (let k = 0; k < 4; k++) { const s = spot(r); if (s) b.toll.push({ k: 'ashen', x: s[0], y: s[1] }); }
        if (b.toll.length < 3) return false; rough.push(r); continue;
      }
      if (r.kind === 'cell') { r.foes += group(r, [level === 2 ? 'drowned' : 'stoker']).length; continue; }
      const own0 = Array.isArray(hold[r.kind]) && R() < .75 ? hold[r.kind] : null, g = group(r, own0 && r.t < .3 ? own0.slice(0, 2) : own0 || pack(r.t)); r.lead = g[0]; if (g[0]) lords.push(r);
      if (r.t > .3 && r.cells.length > 110) { r.heap = null; group(r, pack(r.t)); }
    }
    const want = ri(3, 4); for (const r of shuffle(lords.filter(r => r.t > .3))) if (num.champs < want) { champion(r.lead, r.lead.k + '-lord'); rough.push(r); }
    if (num.champs < 3) return false;

    let last = '', hidden = b.toll.length; w.traps = [];
    const hide = (r, x, y, kinds) => band(r.cells, x, y, kinds, null, []);
    for (const r of order) {
      if (hold[r.kind] === 1 || ['entry', 'down', 'cell'].includes(r.kind) || w.traps.length > 6 || r.t < .08) continue;
      const o = SCARES[level](r).filter(k => k !== last); if (!o.length || (w.traps.length > 2 && R() < .2)) continue;
      const k = pick(o), early = r.t < .35, s = r.wet && (k === 'hands' || k === 'float') ? pick(r.wet) : k === 'rattle' ? (c => [c.x, c.y])(pick(r.cages)) : spot(r); if (!s || !open({ x: s[0], y: s[1] })) continue;
      const near = { hands: many('wretch', early ? 2 : 3), float: ['drowned'], skulls: early ? [] : ['wretch', 'wretch'], sing: ['cantor'], tide: [], breath: early ? ['ashen'] : ['ashen', 'ashen'], ashmen: many('ashen', early ? 1 : 3), rattle: ['gnawer', 'gnawer'], hammer: early ? [] : ['stoker'], cinders: [] }[k];
      let x = s[0], y = s[1]; const m = k === 'breath' && pick(r.mouths); if (m) { x = m.x + SIDES[m.rot][0] * 1.2; y = m.y + SIDES[m.rot][1] * 1.2; }
      const f = hide(r, x, y, near); if (near.length && !f.length) continue;
      if (k === 'ashmen') f.forEach(q => add('ashheap', q.x, q.y, ri(0, 3)));
      hidden += f.length; last = k; w.traps.push({ k, x, y, r: k === 'sing' || k === 'hammer' ? 5.5 : k === 'float' ? 3 : 2.6, foes: f, light: m ? m.light : r.glow, glare: (r.mouths || []).map(q => q.light) });
    }
    if (w.traps.length < 3) return false;

    const goal = level === 2 ? ri(50, 60) : ri(46, 56), count = () => w.foes.length + hidden;
    for (const h of shuffle(halls.slice())) if (h.cells.length > 14 && count() < goal && R() < .3 && !hold[h.a.kind] && !hold[h.b.kind]) { const c = h.cells[h.cells.length >> 1]; if (dist[c] / end > .3) band(h.cells, c % N + .5, (c / N | 0) + .5, level === 2 ? ['risen', 'risen'] : ['ashen']); }
    for (let k = 0; k < 40 && count() < goal; k++) {
      const o = order.filter(r => !quiet.has(r) && hold[r.kind] !== 1 && r.kind !== 'cell' && r.foes < r.cells.length / 14 && r.t > .15).sort((a, b) => a.foes / a.cells.length - b.foes / b.cells.length); if (!o.length) break;
      o[0].heap = null; if (!group(o[0], pack(o[0].t)).length) o[0].foes += 99;
    }
    if (count() < goal - 12 || count() > goal + 8) return false;
    for (const f of w.foes) if (!f.champ && f.asleep === undefined) f.asleep = (f.k === 'risen' || f.k === 'drowned' || f.k === 'ashen') && R() < .25;
    for (const r of new Set(rough)) for (const h of halls) if ((h.a === r || h.b === r) && (h.a === r ? h.b : h.a).t <= r.t) for (const [x, y] of h.trail) if (R() < .22) { const px = x + jit(.6), py = y + jit(.6), c = at(Math.floor(px), Math.floor(py)); if (C[c] === 1 && !S[c]) add(level === 2 ? (R() < .6 ? 'puddle' : 'bones') : R() < .6 ? 'ashheap' : 'bones', px, py, ri(0, 3), { s: .5 + R() * .4 }); }
    return true;
  };

  VM.deep = {
    2: { plans: DROWNED, small: { bones: 5, cell: 5, choir: 99 }, shape, dress: drown, people: people(2) },
    3: { plans: KILN, small: { flue: 5, cages: 5, cell: 5, hearth: 99 }, shape, dress: burn, people: people(3) }
  };
  VM.levels = {
    1: { title: 'Under the chapel', danger: 1 },
    2: { title: 'The Drowned Ossuary', danger: 5, up: 'Stairs up to the crypt' },
    3: { title: 'The Kiln', danger: 9, up: 'Stairs up to the ossuary' }
  };
})();
