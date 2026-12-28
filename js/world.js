/* Vessenmoor - turns the live world into a picture: what is in sight, what is lit, which walls turn see-through. */
(function () {
  'use strict';
  const VM = window.VM, S = VM.scene = { cam: { x: 0, y: 0, k: 0 } };
  const UP = 78.4, OCT = Math.PI / 4;
  let w = null, N = 0, deco = [], flat = [], flames = [], vis = null, recess = null, tall = null, rayT = 0, dirty = true, fade = 0, phases = new WeakMap(), drawn = [];
  const list = [], lights = [], casters = [], marks = [];

  const WALLED = { torch: 1, niche: 1, chains: 1, roots: 1, banner: 1, bonewall: 1, sluice: 1, furnace: 1, irondoor: 1 }, LOW = { blood: 1, blood2: 1, blood3: 1, puddle: 1, grate: 1, slab: 1 }, FACE = [[1, 0], [0, 1]];
  const HIGH = { pillar: [.3, 2.9], statue: [.26, 1.8], barrel: [.26, .85], brazier: [.2, .8], altar: [.5, .9], tomb: [.45, .7], chest: [.3, .5], bell: [.85, 2.4], coffin: [.34, .55], pew: [.4, .85], urn: [.18, .65], stump: [.3, .5], bookpile: [.2, .4], angel: [.3, 2.2], candles3: [.07, 1.2], skiff: [.6, .6], crucible: [.4, .9], anvil: [.28, .6] };
  const THIN = 5 / 16; // how solid a see-through wall stays; a number that floats hold exactly
  const HIDES = { pillar: 1, arch: 1, statue: 1, angel: 1, bell: 1 }, FLAME = { torch: 74, brazier: 116, candles3: 20, candles: 17 };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };

  S.key = (sheet, k, rot) => { const f = VM.assets.s[sheet].meta.f, a = k + '_' + (rot || 0); return f[a] ? a : k + '_0'; };

  function flameAt(l, wide, near, src, smoke) { flames.push({ src, smoke, puff: smoke ? smoke.s : 0, wide, o: { f: { s: VM.assets.s.flame }, n: 0, w: wide, x: l.x, y: l.y, z: l.z, a: 1, near }, seed: hash(l.x, l.y) * 48, x: l.x, y: l.y }); }

  /* A prop's picture: the level's own sheet first, then the first level's, then something like it. */
  const PLAIN = { bonewall: 'niche', skiff: 'pew', sluice: 'chains', furnace: 'niche', crucible: 'brazier', anvil: 'stump', ashheap: 'rubble', irondoor: 'niche' };
  function dress(o) {
    const p = o.p, A = VM.assets, own = A.s['crypt' + w.level], n = p.k + (p.open ? '_open' : ''), r = '_' + (p.rot || 0); o.was = p.open;
    for (const s of [own, A.s.crypt]) if (s) for (const k of [n + r, n + '_0']) if (s.meta.f[k]) { o.s = s; o.k = k; return true; }
    if (!PLAIN[p.k]) return false; o.s = A.s.crypt; o.k = S.key('crypt', PLAIN[p.k], p.rot); return true;
  }

  S.enter = world => {
    w = world; N = w.N; deco = []; flat = []; flames = []; VM.fx.clear(); recess = null; phases = new WeakMap(); drawn = []; if (!w.seen) w.seen = new Uint8Array(N * N);
    vis = new Uint8Array(N * N); tall = new Float32Array(N * N).fill(1); dirty = true; rayT = 0;
    if (w.place === 'crypt') {
      recess = new Uint8Array(N * N);
      for (const p of w.props) {
        const [fx, fy] = FACE[p.rot || 0] || FACE[0];
        if (p.k === 'up' || p.k === 'down') { const cx = Math.round(p.x), cy = Math.round(p.y); for (let a = 1; a <= 3; a++) for (let b = -1; b <= 0; b++) { const x = p.rot ? cx + b : cx - a, y = p.rot ? cy - a : cy + b; if (x >= 0 && y >= 0) recess[y * N + x] = 1; } }
        const o = { s: VM.assets.s.crypt, k: '', x: p.x, y: p.y, z: p.z || 0, lift: LOW[p.k] ? .1 : p.k === 'web' || WALLED[p.k] ? .05 : .04, a: 1, scale: p.k === 'web' || LOW[p.k] ? p.s || 1 : 1, p, cell: Math.floor(p.y - (p.rot === 1 && WALLED[p.k] ? .5 : 0)) * N + Math.floor(p.x - (p.rot === 0 && WALLED[p.k] ? .5 : 0)), wall: !!WALLED[p.k], see: 0 };
        if (p.k === 'web') { o.wall = true; o.cell = Math.max(0, Math.floor(p.y - .5)) * N + Math.max(0, Math.floor(p.x - .5)); }
        o.at = Math.floor(p.y + (WALLED[p.k] ? fy * .5 : p.k === 'web' ? .4 : 0)) * N + Math.floor(p.x + (WALLED[p.k] ? fx * .5 : p.k === 'web' ? .4 : 0));
        if (p.k === 'up' || p.k === 'down') { o.at = Math.floor(p.y + fy * .5 + (p.rot ? 0 : -.5)) * N + Math.floor(p.x + fx * .5 + (p.rot ? -.5 : 0)); o.lift = 0; }
        if (HIGH[p.k]) { const h = HIGH[p.k]; o.cast = { x: p.x, y: p.y, r: h[0], h: h[1] }; }
        if (dress(o)) (LOW[p.k] ? flat : deco).push(o);
      }
      for (const l of w.lights) {
        const kind = l.kind = FLAME[l.prop] ? l.prop : l.z > 1.5 ? 'torch' : l.z > .8 ? 'brazier' : 'candles', small = kind[0] === 'c'; if (l.bare) continue;   // only light: the fire is in the thing itself
        const smoke = { x: l.x, y: l.y, z: l.z + .1, s: kind === 'brazier' ? 1 : kind === 'torch' ? .5 : .06, smoke: small ? 0 : .07 }; VM.fx.smokes.push(smoke);
        flameAt({ x: l.x, y: l.y, z: kind === 'torch' ? 1.6 : kind === 'brazier' ? .84 : l.z - .18 }, FLAME[kind], small ? .3 : .4, l, smoke); if (kind === 'torch') flames[flames.length - 1].wall = deco.find(o => o.wall && Math.abs(o.x - l.x) + Math.abs(o.y - l.y) < .6 && o.p.k === 'torch');
      }
    } else {
      for (const d of w.deco || []) { const o = Object.assign({ a: 1, z: 0, lift: 0, see: 1 }, d, { s: VM.assets.s[d.s] }); if (/^(tuft|reed)/.test(d.k)) o.tint = [.5, .5, .4]; (d.flat ? flat : deco).push(o); if (d.cast) o.cast = { x: d.x, y: d.y, r: d.cast[0], h: d.cast[1] }; }
      for (const l of w.lights) if (l.flame) { flameAt({ x: l.x + (l.fx || 0), y: l.y + (l.fy || 0), z: l.flameZ ?? l.z - .15 }, l.flame * 1.3, .4, l); }
      for (const s of w.smokes || []) VM.fx.smokes.push(s);
      w.seen.fill(1);
    }
    for (const l of w.lights) { l.o = { x: l.x, y: l.y, z: l.z, r: l.r * (w.place === 'crypt' ? 1.35 : .85), c: l.color, i: 1, still: true, soft: .05 }; l.seed = hash(l.x, l.y) * 100; }
    VM.gl.build(w, recess, w.mask);
    const h = VM.hero; if (h) { const c = target(h); lead[0] = lead[1] = 0; S.cam.x = spring.px = c[0]; S.cam.y = spring.py = c[1]; spring.x = spring.y = spring.z = 0; VM.gl.zoom(zoom = S.zoom()); look(); if (w.place === 'crypt') { settle(1); } else { w.shown.fill(255); VM.gl.cells(); } }
    fade = 0;
  };

  const spring = { x: 0, y: 0, z: 0, px: 0, py: 0 }, lead = [0, 0]; let zoom = 1;
  /* How far away the player likes to stand: 1 is close by, less is further off. Films use their own distance. */
  S.NEAR = 1.3; S.FAR = .5;
  S.zoom = to => { if (to != null) VM.settings.zoom = VM.clamp(to, S.FAR, S.NEAR); return VM.clamp(+VM.settings.zoom || 1, S.FAR, S.NEAR); };
  const target = h => {
    const v = VM.view, o = VM.ui && VM.ui.open || {}, wide = v.cw > 1000, side = wide ? ((o.bag ? 1 : 0) - (o.left ? 1 : 0)) * v.w * .17 : 0;
    return [(h.x - h.y) * 64 + side, (h.x + h.y) * 32 - 52 + (v.cw < v.ch ? v.h * .06 : v.h * .03)];
  };

  /* What the hero can see from here: straight lines until stone stops them. */
  function look() {
    const h = VM.hero, c = w.cell; vis.fill(0); const R = 10.5;
    for (let i = 0; i < 240; i++) {
      const a = i / 240 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, ax = Math.abs(1 / dx), ay = Math.abs(1 / dy);
      let x = Math.floor(h.x), y = Math.floor(h.y), tx = (dx < 0 ? h.x - x : x + 1 - h.x) * ax, ty = (dy < 0 ? h.y - y : y + 1 - h.y) * ay, t = 0;
      while (t < R) { const q = y * N + x; vis[q] = 1; w.seen[q] = 1; if (c[q] !== 1) break; if (tx < ty) { x += sx; t = tx; tx += ax; } else { y += sy; t = ty; ty += ay; } if (x < 0 || y < 0 || x >= N || y >= N) break; }
    }
    /* corners between two seen walls, and the well of a staircase whose mouth is seen */
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const q = y * N + x; if (vis[q] || c[q] !== 2) continue; if ((vis[q + 1] && c[q + 1] === 2 && vis[q + N] && c[q + N] === 2) || (vis[q - 1] && vis[q - N] && c[q - 1] === 2 && c[q - N] === 2) || (vis[q + 1] && vis[q - N] && c[q + 1] === 2 && c[q - N] === 2) || (vis[q - 1] && vis[q + N] && c[q - 1] === 2 && c[q + N] === 2)) { vis[q] = 2; w.seen[q] = 1; } }
  }

  const cutFor = (x, y) => {
    const f = (a, b) => a >= 0 && b >= 0 && vis[b * N + a] === 1 && w.cell[b * N + a] === 1 ? 1 : 0;
    if (f(x - 1, y) || f(x, y - 1)) return true;
    for (let k = 1; k < 4; k++) if (f(x - k, y - k) || f(x - k - 1, y - k) || f(x - k, y - k - 1)) return true;
    return false;
  };
  /* The stone behind the inside of a corner goes with the two walls that meet there, or its cut side would show. */
  const cornerFor = (x, y) => {
    const f = (a, b) => a >= 0 && b >= 0 && a < N && b < N && w.shown[b * N + a] && w.cell[b * N + a] === 2 && cutFor(a, b);
    return (f(x - 1, y) && f(x, y + 1)) || (f(x, y - 1) && f(x + 1, y));
  };

  function settle(u) {
    const sh = w.shown, tl = w.tall, soft = u >= 1 ? 1 : u; let ch = false;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const q = y * N + x; let s = 0;
      for (let b = -1; b <= 1 && s < 2; b++) for (let a = -1; a <= 1; a++) { const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= N || j >= N) continue; const v = vis[j * N + i]; if (v) { s = 2; break; } if (w.seen[j * N + i]) s = 1; }
      if (!s && recess[q]) { for (let b = -3; b <= 3 && !s; b++) for (let a = -3; a <= 3; a++) if (vis[Math.max(0, Math.min(N - 1, y + b)) * N + Math.max(0, Math.min(N - 1, x + a))]) { s = 2; break; } }
      const want = s === 2 ? 255 : s ? 120 : 0, have = sh[q]; if (want !== have) { const d = want - have, n = have + (soft === 1 ? d : Math.sign(d) * Math.max(1, Math.abs(d) * soft)); sh[q] = Math.round(n); ch = true; }
      if (w.cell[q] === 2) { const t = cutFor(x, y) || (sh[q] && cornerFor(x, y)) ? THIN : 1, d = t - tall[q]; if (d) { tall[q] += soft === 1 || Math.abs(d) < .01 ? d : d * Math.min(1, soft * 1.4); tl[q] = Math.round(tall[q] * 255); ch = true; } }
    }
    if (ch) VM.gl.cells();
  }

  S.sees = (x, y) => !vis || w.place !== 'crypt' || !!vis[Math.floor(y) * N + Math.floor(x)];

  S.update = dt => {
    const h = VM.hero; if (!w || !h) return;
    const real = Math.min(.05, VM.real ?? dt), C = VM.cam, c = C ? [(C.x - C.y) * 64, (C.x + C.y) * 32 - 52] : target(h), k = C ? Math.max(1, (C.ease || 6) * .8) : 7.5, z = C ? C.zoom || 1 : S.zoom();
    /* someone moved the camera by hand: a cut, so nothing glides */
    if (Math.abs(S.cam.x - spring.px) + Math.abs(S.cam.y - spring.py) > 40) { spring.x = spring.y = spring.z = 0; zoom = z; lead[0] = lead[1] = 0; }
    const go = h.state === 'walk' ? 1.25 : h.state === 'cast' ? .8 : 0, f = Math.min(1, real * (go ? 2.2 : 1.3)); lead[0] += ((C ? 0 : Math.cos(h.dir) * go) - lead[0]) * f; lead[1] += ((C ? 0 : Math.sin(h.dir) * go) - lead[1]) * f;
    c[0] += (lead[0] - lead[1]) * 64; c[1] += (lead[0] + lead[1]) * 32;
    const pull = (at, to, key, o) => { const d = at - to, e = Math.exp(-o * real), q = (spring[key] + o * d) * real; spring[key] = (spring[key] - o * q) * e; return to + (d + q) * e; };
    S.cam.x = spring.px = pull(S.cam.x, c[0], 'x', k); S.cam.y = spring.py = pull(S.cam.y, c[1], 'y', k); zoom = pull(zoom, z, 'z', C ? Math.max(1, (C.ease || 6) * .6) : 9); VM.gl.zoom(zoom * (1 + (VM.fx.punch || 0) * .03));
    const m = VM.mood; mood.red += ((m && m.red || 0) - mood.red) * Math.min(1, real * 2.5); mood.dark += ((m && m.dark || 0) - mood.dark) * Math.min(1, real * 2.5);
    fade = Math.min(1, fade + real * 1.5); lens += ((C ? 1 : 0) - lens) * Math.min(1, real * 3); if (lens < .004) lens = 0;
    if (w.place === 'crypt') { rayT -= dt; if (rayT <= 0) { rayT = .12; look(); } settle(Math.min(1, dt * 5)); }
    VM.fx.update(dt);
  };

  /* ---- people and monsters ---- */
  const dirOf = a => ((Math.round(a / OCT) % 8) + 8) % 8;
  const COLD = [.62, .77, .91], WHITE = [1, 1, 1], DEAD = { fire: [2.6, .62, .1], frost: [.3, .6, .9], spark: [.5, .7, 1.8] }, mood = { red: 0, dark: 0 }; let lens = 0;
  /* Sheets say how many frames they hold. Neighbours melt into each other, so slow sheets still move softly. */
  const frames = (sheet, st) => { const a = VM.assets.sheet(sheet).meta.anim; return a && a[st] || 0; };
  function pose(o, st, n, u, loop, dir) {
    let x = u * n, i, j; if (loop) { x = ((x % n) + n) % n; i = Math.floor(x); j = (i + 1) % n; } else { x = VM.clamp(x, 0, n - 1); i = Math.floor(x); j = Math.min(n - 1, i + 1); }
    const m = x - i; o.k = st + i + '_' + dir; o.k2 = j === i ? '' : st + j + '_' + dir; o.mix = j === i ? 0 : m * m * (3 - 2 * m); return o;
  }
  /* The strongest fire near a figure draws a thin warm edge on the side that faces it. */
  const edges = Array.from({ length: 64 }, () => [0, 0, 0, 0, 0]); let edgeN = 0;
  function edgeFor(x, y, own, gain) {
    let best = null, bs = .05; for (const l of lights) { if (l.own && l.own === own) continue; const dx = l.x - x, dy = l.y - y, d2 = dx * dx + dy * dy; if (d2 > l.r * l.r) continue; const s = (l.i ?? 1) * (l.c[0] + l.c[1] + l.c[2]) * (1 - d2 / (l.r * l.r)) / (1 + d2 * .3); if (s > bs) { bs = s; best = l; } }
    if (!best) return null; const e = edges[edgeN++ % 64], dx = best.x - x, dy = best.y - y, dz = best.z - 1, a = (dx - dy) * .707, b = (dx + dy) * -.354 + dz * .866, L = Math.hypot(a, b) || 1, q = gain * Math.min(1.4, bs * .5) / Math.max(best.c[0], best.c[1], best.c[2]);
    e[0] = best.c[0] * q; e[1] = best.c[1] * q; e[2] = best.c[2] * q; e[3] = a / L; e[4] = b / L; return e;
  }

  const CLOTH = [.8, .78, .76];      // worn wool drinks light; without this the folds shine like silk
  function heroSprite(h) {
    let st = h.state, n = frames('wizard', st); if (!n) n = frames('wizard', st = 'idle');
    const o = { s: VM.assets.s.wizard, x: h.x, y: h.y, z: 0, lift: .02, a: 1, rim: [COLD[0], COLD[1], COLD[2], .4], tint: CLOTH, bump: .62, edge: edgeFor(h.x, h.y, 'hero', .9), flash: st === 'hit' ? Math.max(0, 1 - h.t / .16) * .5 : 0, scale: 1 };
    return pose(o, st, n, st === 'idle' ? VM.time / 3.2 : st === 'walk' ? h.phase || 0 : st === 'cast' ? h.t / ((h.act && h.act.len) || h.d.castTime) : st === 'dead' ? h.t / 1.3 : 0, st === 'idle' || st === 'walk', dirOf(h.dir));
  }
  const WALK = { gnawer: .7, cantor: 2, abbess: 2 };
  function foeSprite(f, hot) {
    let st = f.state === 'kneel' ? 'dead' : f.state, n = frames(f.k, st); if (!n) n = frames(f.k, st = 'idle');
    const dead = f.state === 'dead', cold = f.frozen || 0, t = f.tint || WHITE, u = st === 'attack' ? f.t / .8 : st === 'dead' ? f.t : st === 'hit' ? 0 : st === 'walk' || f.state === 'walk' ? VM.foes.KINDS[f.k].stride && st === 'walk' ? f.gait || 0 : f.t / (WALK[f.k] || 1) : VM.time * (1 - cold) / (st === 'feed' ? 1.1 : 2.4) + (f.id || 0) * .37;
    f.flash = Math.max(0, (f.flash || 0) - (VM.real ?? .016) * 5.5);
    const o = { s: VM.assets.sheet(f.k), x: f.x, y: f.y, z: 0, lift: .02, a: f.see ?? 1, scale: f.scale || 1, tint: t, rim: dead ? null : f.champ ? [.85, .5, .28, .5] : [COLD[0], COLD[1], COLD[2], .3], edge: edgeFor(f.x, f.y, '', dead ? .3 : .7), line: hot ? [.69, .08, .05, 1] : null, flash: f.flash * .7, frozen: cold, dissolve: f.dissolve || 0, burn: DEAD[f.burnt] || null };
    return pose(o, st, n, u, st === 'idle' || st === 'walk' || st === 'feed', dirOf(f.dir));
  }
  const FOLK = { work: 10, walk: 10, idle: 6 };
  function manSprite(p, hot) {
    const st = FOLK[p.state] ? p.state : 'idle', n = frames(p.k, st) || FOLK[st];
    return pose({ s: VM.assets.s[p.k], x: p.x, y: p.y, z: 0, lift: .02, a: 1, scale: 1, rim: [COLD[0], COLD[1], COLD[2], .3], edge: edgeFor(p.x, p.y, '', .8), line: hot ? [.75, .6, .36, .8] : null }, st, n, st === 'idle' ? VM.time / 3.4 + (p.seed || 0) : p.phase || 0, true, dirOf(p.dir));
  }

  /* Splinters the magic knocked loose; each lies on its own small shadow. */
  const STUFF = { bone: [.34, .3, .23], wood: [.12, .075, .04], stone: [.15, .15, .16], cloth: [.045, .04, .045] };
  function shards(a, n) {
    const put = (b, z, sx, sy, rot, type, c, sh, al) => { const i = n++ * 12; a[i] = b.x; a[i + 1] = b.y; a[i + 2] = z; a[i + 3] = 0; a[i + 4] = sx; a[i + 5] = sy; a[i + 6] = rot; a[i + 7] = type; a[i + 8] = c[0] * sh; a[i + 9] = c[1] * sh; a[i + 10] = c[2] * sh; a[i + 11] = al; };
    for (const b of VM.fx.bits || []) { if (n + 2 > VM.gl.MAXP) break; if (!S.sees(b.x, b.y)) continue; const c = STUFF[b.kind] || STUFF.stone, q = b.size; put(b, .01, q * 1.1, q * .55, 0, 5, c, 0, .6 * b.a / (1 + b.z * 2)); put(b, b.z, q * .75, q * (b.kind === 'bone' || b.kind === 'wood' ? .28 : .5), b.rot, 4, c, b.shade, b.a); }
    return n;
  }

  const gust = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return hash(i, 7) * (1 - u) + hash(i + 1, 7) * u; };

  /* ---- one picture ---- */
  const CRYPT = { amb: [.010, .013, .020], sky: [.008, .012, .020], moon: [0, 0, 0], beam: null, mist: [.009, .011, .014], wet: 1, fog: .7, air: .022, dust: 1, rain: 0, bend: 0, exp: 1.3, mask: true };
  const VILLAGE = { amb: [.005, .008, .013], sky: [.008, .0135, .022], moon: [.036, .057, .092], beam: [.022, .034, .052], mist: [.0055, .008, .012], wet: 1, fog: .8, air: .009, dust: 0, rain: .45, bend: 0, exp: 1.3, mask: false };
  /* Below: cold standing water and pale haze, then soot, heat and dull red. */
  const DROWNED = Object.assign({}, CRYPT, { amb: [.009, .016, .018], sky: [.008, .017, .019], mist: [.010, .017, .017], fog: 1, air: .028 });
  const KILN = Object.assign({}, CRYPT, { amb: [.018, .010, .008], sky: [.017, .009, .006], mist: [.019, .009, .005], wet: 0, fog: .85, air: .03 });
  S.look = { crypt: CRYPT, village: VILLAGE, crypt2: DROWNED, crypt3: KILN };

  S.draw = () => {
    if (!w || !VM.hero) return; const h = VM.hero, v = VM.view, T = VM.time, G = VM.gl, A = VM.assets, crypt = w.place === 'crypt', X = VM.fx, hv = VM.game.hover || {};
    const sk = X.shake; v.x = S.cam.x + (X.kx || 0) + (sk ? Math.sin(T * 71) * sk : 0); v.y = S.cam.y + (X.ky || 0) + (sk ? Math.cos(T * 83) * sk * .7 : 0);
    const x0 = v.x - v.w / 2, x1 = v.x + v.w / 2, y0 = v.y - v.h / 2, y1 = v.y + v.h / 2;
    const on = (o, r = 0) => { const sx = (o.x - o.y) * 64, sy = (o.x + o.y) * 32; return sx > x0 - 220 - r && sx < x1 + 220 + r && sy > y0 - 160 - r && sy < y1 + 330 + r * 2; };
    list.length = lights.length = casters.length = marks.length = 0; drawn.length = 0;
    const hd = h.x + h.y;

    for (const o of flat) if (on(o)) { if (crypt) { if (!w.seen[o.at]) continue; } marks.push(o); }
    for (const m of X.marks) if (on(m)) marks.push(m.k && A.s.crypt.meta.f[m.k] ? { s: A.s.crypt, k: m.k, x: m.x, y: m.y, z: 0, lift: .1, a: m.a, scale: m.scale } : { mark: m, x: m.x, y: m.y, z: 0 });

    for (const o of deco) {
      if (!on(o, 260)) continue; const p = o.p; let a = 1;
      if (crypt) {
        if (!w.seen[o.at]) continue; const big = p.k === 'up' || p.k === 'down' ? 1 : 0;
        if (o.was !== p.open) dress(o); if (o.wall) a = tall[o.cell];
        if (o.cast && !(p.open && p.k === 'barrel') && !big) casters.push(o.cast);
        o.line = hv.prop === p ? [.75, .6, .36, .8] : null; if (p.on === false && FLAME[p.k]) o.glow = .02;
      } else if (o.cast) casters.push(o.cast);
      if ((crypt ? HIDES[p.k] : o.fade)) { const d = o.x + o.y - hd, s = Math.abs((o.x - o.y) - (h.x - h.y)), rch = o.fade || 3; o.dim = VM.lerp(o.dim ?? 1, d > .1 && d < rch * 2 && s < (o.fadeW || .9) ? .34 : 1, .12); a *= o.dim; }
      if (a < .02) continue; o.a = a; list.push(o);
    }
    for (const f of flames) { const lit = VM.clamp((f.src.i ?? 1) * 2.5, 0, 1), see = f.wall ? tall[f.wall.cell] : 1; if (f.smoke) f.smoke.s = lit > .1 ? f.puff * lit * see : 0; if (lit < .04 || !on(f)) continue; if (crypt && !w.seen[Math.floor(f.y) * N + Math.floor(f.x)]) continue; const o = f.o; o.n = T * 24 + f.seed; o.a = lit * see; o.w = f.wide * (.45 + .55 * lit); list.push(o); }

    /* lights: the staff first, then magic, then fires by distance */
    const cast = h.state === 'cast' ? 1 : 0, ax = h.x + Math.cos(h.dir - .5) * .34, ay = h.y + Math.sin(h.dir - .5) * .34, R = h.d.lightR, br = 1 + Math.sin(T * 3.1) * .025 + Math.sin(T * 7.7) * .02;
    if (h.state !== 'dead') lights.push({ x: ax, y: ay, z: 1.75, r: crypt ? R + 1 : 5, c: h.buffs.some(b => b.k === 'lantern') ? [1.5, 1.32, .92] : [.62, .76, 1.05], i: (crypt ? 1.35 : .8) * br * (1 + cast * .25), own: 'hero', soft: .03 }); else lights.push({ x: h.x, y: h.y, z: .5, r: 3, c: [.3, .38, .6], i: Math.max(.25, 1 - h.t * .4) });
    for (const s of w.shots || []) { if (lights.length > 14) break; if (s.k === 'ember') lights.push({ x: s.x, y: s.y, z: s.z, r: 4, c: [1.5, .62, .16], i: 1.3 }); else if (s.k === 'shard') lights.push({ x: s.x, y: s.y, z: s.z, r: 2.6, c: [.35, .7, 1.1], i: .9 }); else if (s.k === 'void') lights.push({ x: s.x, y: s.y, z: s.z, r: 3, c: [.6, .2, 1.1], i: 1 }); else if (s.k === 'wallfire') { if ((s.id & 1) === 0) lights.push({ x: s.x, y: s.y, z: .6, r: 3.6, c: [1.3, .5, .13], i: Math.min(1, s.life - s.t) * (.9 + Math.sin(T * 17 + s.id) * .12) }); } else if (s.k === 'fork' && s.pts) for (const p of s.pts.slice(1, 4)) lights.push({ x: p.x, y: p.y, z: p.z, r: 4.5, c: [.7, .9, 1.7], i: s.life > .1 ? 1.4 : .6 }); }
    for (const l of X.lights) if (lights.length < 20) lights.push({ x: l.x, y: l.y, z: l.z, r: l.r, c: l.c, i: l.i * (l.life / l.max) });
    const near = w.lights.filter(l => on(l, l.r * 60) && (!crypt || w.shown[Math.floor(l.y) * N + Math.floor(l.x)] > 100)).sort((a, b) => Math.abs(a.x - h.x) + Math.abs(a.y - h.y) - Math.abs(b.x - h.x) - Math.abs(b.y - h.y));
    for (const l of near) { if (lights.length >= 28) break; const s = l.seed, k = l.flicker || 0, f = gust(T * 7 + s) * .6 + gust(T * 17 + s * 3) * .4, low = gust(T * 1.7 + s * 7); l.o.i = (l.i || 1) * (crypt ? 3.9 : 3) * (1 - k * (.45 * f + .3 * low * low)); l.o.jx = (gust(T * 5 + s * 2) - .5) * .09 * k; l.o.jy = (gust(T * 5.7 + s * 5) - .5) * .09 * k; lights.push(l.o); }
    edgeN = 0;
    const me = heroSprite(h); list.push(me); marks.push({ blob: .42, x: h.x, y: h.y, z: 0, a: .55 });
    if (h.buffs.some(b => b.k === 'lantern')) marks.push({ ring: .5 + Math.sin(T * 2) * .02, x: h.x, y: h.y, z: 0, tint: [.5, .42, .2], a: .35 });
    if (w.foes) for (const f of w.foes) {
      const see = S.sees(f.x, f.y); f.see = VM.clamp((f.see || 0) + (see ? .1 : -.1), 0, 1); if (f.see <= 0 || !on(f)) continue;
      const kind = VM.foes.KINDS[f.k], o = foeSprite(f, hv.foe === f), g = (f.scale || 1) * (kind.size > .5 ? 1.35 : 1); list.push(o); drawn.push({ foe: f, x: f.x, y: f.y, w: kind.low ? .62 * g : .42 * g, h: kind.low ? 1 * g : 1.85 * g, dead: f.state === 'dead' });
      if (f.state !== 'dead') { marks.push({ blob: .4 * g, x: f.x, y: f.y, z: 0, a: .5 * f.see }); casters.push({ x: f.x, y: f.y, r: .2 * g, h: 1.55 * g }); if (f.champ) marks.push({ ring: .5 * g, x: f.x, y: f.y, z: 0, tint: [.42, .13, .05], a: .4 * f.see }); }
    }
    for (const p of w.people || []) { if (!on(p)) continue; list.push(manSprite(p, hv.person === p)); marks.push({ blob: .42, x: p.x, y: p.y, z: 0, a: .5 }); casters.push({ x: p.x, y: p.y, r: .2, h: 1.6 }); drawn.push({ person: p, x: p.x, y: p.y, w: .45, h: 1.8 }); }
    for (const d of w.drops || []) {
      if (!on(d) || (crypt && !w.seen[Math.floor(d.y) * N + Math.floor(d.x)])) continue; const u = Math.min(1, d.t / .4), z = u < 1 ? Math.sin(u * Math.PI) * .9 : 0, it = d.item, hot = hv.drop === d;
      const sc = !it ? .8 + Math.min(.5, d.gold / 300) : it.kind === 'staff' ? .95 : it.kind === 'ring' || it.kind === 'amulet' ? 1 : 1.05;
      const o = { s: A.s.items, k: it ? (A.s.items.meta.f[it.icon] ? it.icon : 'scroll') : 'gold', x: d.x, y: d.y, z: .04 + z, lift: .16, a: 1, scale: sc, tint: [1.15, 1.15, 1.15], rim: it && it.magic ? it.magic === 3 ? [.8, .6, .25, .7] : [.3, .42, .9, .7] : [.6, .55, .45, .3], line: hot ? [.8, .66, .4, 1] : it && it.magic ? it.magic === 3 ? [.5, .36, .12, .9] : [.14, .2, .5, .9] : null };
      list.push(o); marks.push({ blob: .22, x: d.x, y: d.y, z: 0, a: .4 }); drawn.push({ drop: d, x: d.x, y: d.y, w: .32, h: .5 });
    }
    for (const s of w.shots || []) if (s.k === 'wallfire') { const g = Math.min(1, s.t * 5) * Math.min(1, (s.life - s.t) * 2); list.push({ f: { s: A.s.flame }, n: T * 24 + s.id * 7, w: 74 * g + 4, x: s.x, y: s.y, z: 0, a: g, near: .3 }); }

    casters.push({ x: h.x, y: h.y, r: .2, h: 1.6, own: 'hero' });
    casters.sort((a, b) => Math.abs(a.x - h.x) + Math.abs(a.y - h.y) - Math.abs(b.x - h.x) - Math.abs(b.y - h.y));

    list.sort((a, b) => (a.x + a.y + (a.near || 0) * .2) - (b.x + b.y + (b.near || 0) * .2));
    const t = A.t, own = n => { const q = 'crypt' + (w.level || 1); return t[n + '_' + q + '_n'] ? n + '_' + q : n + '_crypt'; }, tf = own('floor'), tw = own('wall'), ground = crypt ? [{ t: t[tf], u: 'uF' }, { t: t[tf + '_n'], u: 'uFn' }, { t: t[tw], u: 'uWl' }, { t: t[tw + '_n'], u: 'uWn' }] : [{ t: t.g_grass, u: 'uF' }, { t: t.g_grass_n, u: 'uFn' }, { t: t.g_mud, u: 'uWl' }, { t: t.g_mud_n, u: 'uWn' }, { t: t.g_cobble, u: 'uC2' }, { t: t.g_cobble_n, u: 'uC2n' }];
    const k = crypt ? S.look['crypt' + w.level] || CRYPT : VILLAGE; k.red = mood.red; k.dark = mood.dark; k.bend = lens; k.flash = X.flash || 0; k.wave = X.wave || null; k.haze = X.haze; k.fade = fade * (S.dim ?? 1); k.hurt = Math.min(1, X.hurt + (h.life < h.d.lifeMax * .3 && h.state !== 'dead' ? .35 + .2 * Math.sin(T * 5) : 0));
    G.draw({ ground, flat: marks, list, lights, casters, np: shards(G.parts, X.fill(G.parts)), ghost: Object.assign({}, me), look: k });
  };

  /* ---- from the screen to the world ---- */
  S.at = (sx, sy) => { const v = VM.view, ix = S.cam.x + (sx - v.cw / 2) / v.css, iy = S.cam.y + (sy - v.ch / 2) / v.css; return { x: (ix / 64 + iy / 32) / 2, y: (iy / 32 - ix / 64) / 2 }; };
  S.to = (x, y, z = 0) => { const v = VM.view; return { x: ((x - y) * 64 - S.cam.x) * v.css + v.cw / 2, y: ((x + y) * 32 - z * UP - S.cam.y) * v.css + v.ch / 2 }; };
  const USE = { chest: 'Chest', barrel: 'Barrel', tomb: 'Tomb', urn: 'Urn' };
  S.pick = (sx, sy, touch) => {
    if (!w) return null; const v = VM.view, ix = S.cam.x + (sx - v.cw / 2) / v.css, iy = S.cam.y + (sy - v.ch / 2) / v.css, pad = touch ? 26 : 5; let best = null, bs = 1e9;
    const test = (o, x, y, wd, ht, bias) => { const cx = (x - y) * 64, by = (x + y) * 32, W = wd * 90, H = ht * UP; if (Math.abs(ix - cx) > W + pad || iy > by + 16 + pad || iy < by - H - pad) return; const s = Math.abs(ix - cx) + Math.abs(iy - by + H * .45) * .5 + bias; if (s < bs) { bs = s; best = o; } };
    for (const d of drawn) { if (d.foe) { if (!d.dead && d.foe.see > .4) test({ foe: d.foe, label: d.foe.name }, d.x, d.y, d.w, d.h, -60); } else if (d.drop) test({ drop: d.drop, label: d.drop.item ? d.drop.item.name : d.drop.gold + ' gold' }, d.x, d.y, d.w, d.h, -15); else if (d.person) test({ person: d.person, label: d.person.name }, d.x, d.y, d.w, d.h, -50); }
    if (w.place === 'crypt') for (const p of w.props) { if (USE[p.k] && !p.open && S.sees(p.x, p.y)) { const m = p.k === 'tomb' ? (p.rot ? [0, 0] : [0, 0]) : [0, 0]; test({ prop: p, label: USE[p.k] }, p.x + m[0], p.y + m[1], p.k === 'tomb' ? .8 : .4, p.k === 'tomb' ? 1 : .8, 0); } }
    for (const [n, k, l] of [['up', w.up, w.upLabel || 'Stairs up to the village'], ['down', w.down, w.downLabel || 'Stairs down']]) if (k && (w.place !== 'crypt' || w.seen[Math.floor(k.y) * N + Math.floor(k.x)])) test({ stair: n, prop: { k: n, x: k.x, y: k.y }, label: l }, k.x - (w.place === 'crypt' ? .6 : 0), k.y - (w.place === 'crypt' ? .6 : 0), .9, w.place === 'crypt' ? 1.5 : 2, 20);
    return best;
  };
})();
