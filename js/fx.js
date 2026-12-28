/* Vessenmoor - everything that flies, drips, burns or drifts: sparks, blood, smoke, ice, lightning, splinters. */
(function () {
  'use strict';
  const VM = window.VM, X = VM.fx = { shake: 0, hurt: 0, flash: 0, kx: 0, ky: 0, punch: 0, wave: null, lights: [], marks: [], smokes: [], haze: [], bits: [] };
  const MAX = 1700, MAXBITS = 160, MAXMARKS = 80, UP = 78.4, TAU = Math.PI * 2;
  const GLOW = 0, SOLID = 1, SMOKE = 2, STREAK = 3;
  const P = [], free = [], NONE = {};
  const rnd = (a, b) => a + Math.random() * (b - a), chance = p => Math.random() < p, few = n => Math.floor(n + Math.random());
  const hold = s => { if (VM.freeze) VM.freeze(s); }, slow = (k, s) => { if (VM.slow) VM.slow(k, s); };

  /* ---------- particles ---------- */
  /* The caller sets the rare fields on the returned particle; when the pool is full it gets a dummy. */
  function add(type, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a) {
    if (P.length >= MAX) return NONE;
    const p = free.pop() || {}; p.type = type; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.s0 = s0; p.s1 = s1; p.r = r; p.g = g; p.b = b; p.a = a;
    p.grav = 0; p.drag = 0; p.stick = 0; p.rot = Math.random() * TAU; p.spin = 0; p.wob = 0; p.thin = 1; p.still = 0; p.cool = 0; p.trail = 0; P.push(p); return p;
  }
  function lit(x, y, z, c, r, i, life) { const l = { x, y, z, c, r, i, life, max: life }; X.lights.push(l); if (X.lights.length > 14) X.lights.shift(); return l; }

  function sparks(x, y, z, n, c, v = 2.6, up = 1.6, life = .6, dx = 0, dy = 0) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(.25, 1) * v, p = add(STREAK, x, y, z, Math.cos(a) * s + dx * rnd(.3, 1), Math.sin(a) * s + dy * rnd(.3, 1), rnd(-.3, 1) * up, rnd(.4, 1) * life, rnd(3, 7), 1, c[0], c[1], c[2], 1); p.grav = 6; p.drag = 1.2; p.stick = 1; }
  }
  /* Embers cool from yellow to dark red as they go and bounce before they lie still. */
  function embers(x, y, z, n, v, up, life, dx = 0, dy = 0) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = Math.sqrt(Math.random()) * v, p = add(STREAK, x, y, z, Math.cos(a) * s + dx * rnd(.2, 1), Math.sin(a) * s + dy * rnd(.2, 1), rnd(.1, 1) * up, rnd(.2, 1) * life, rnd(1, 3.2), .5, 3, 1.25, .3, rnd(.5, 1)); p.grav = 8; p.drag = .7; p.stick = 1; p.cool = 1; }
  }
  /* Slow motes that rise on warm air. */
  function motes(x, y, z, n, r, c, up, life, size = 3) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * r, p = add(STREAK, x + Math.cos(a) * d, y + Math.sin(a) * d, z + rnd(-.1, .1), 0, 0, rnd(.4, 1) * up, rnd(.5, 1) * life, rnd(.6, 1) * size, .5, c[0], c[1], c[2], .9); p.wob = 3.4; }
  }
  function smoke(x, y, z, n, dark, size = 22, life = 1.3, a = .32, spread = .25, rise = .5) {
    for (let i = 0; i < n; i++) { const t = rnd(0, TAU), s = rnd(.3, 1) * spread, p = add(SMOKE, x + rnd(-.12, .12), y + rnd(-.12, .12), z + rnd(-.08, .15), Math.cos(t) * s, Math.sin(t) * s, rnd(.5, 1.4) * rise, rnd(.6, 1) * life, size * rnd(.5, .8), size * rnd(1.5, 2.4), dark, dark * .96, dark * .92, a); p.drag = 1.3; p.spin = rnd(-.6, .6); }
  }
  /* A low ring of dust pushed out along the floor. */
  function ring(x, y, n, v, dark, size, a) {
    const t0 = rnd(0, TAU); for (let i = 0; i < n; i++) { const t = t0 + i / n * TAU + rnd(-.2, .2), s = v * rnd(.7, 1.1), p = add(SMOKE, x + Math.cos(t) * .2, y + Math.sin(t) * .2, .1, Math.cos(t) * s, Math.sin(t) * s, rnd(.1, .4), rnd(.6, 1.2), size * .5, size * rnd(1.6, 2.3), dark, dark * .95, dark * .88, a); p.drag = 3; p.spin = rnd(-.5, .5); }
  }
  const RED = [.27, .012, .008], OLD = [.05, .012, .006];
  function blood(x, y, z, n, dx = 0, dy = 0, c = RED) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(.1, 1.1), q = Math.random(), p = add(SOLID, x, y, z + rnd(-.1, .1), Math.cos(a) * s + dx * q * 3.2, Math.sin(a) * s + dy * q * 3.2, rnd(.2, 2.3), rnd(1.4, 4), rnd(1, 2.6), rnd(1, 2.2), c[0], c[1], c[2], .95); p.grav = 10; p.stick = 2; }
  }
  function chips(x, y, z, n, c, v = 2, life = 2.5, thin = .5, dx = 0, dy = 0) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(.2, 1) * v, l = rnd(.7, 1.25), p = add(SOLID, x, y, z + rnd(-.2, .2), Math.cos(a) * s + dx * rnd(.2, 1), Math.sin(a) * s + dy * rnd(.2, 1), rnd(.6, 2.9), rnd(.5, 1) * life, rnd(1.4, 3.6), rnd(1.2, 2.8), c[0] * l, c[1] * l, c[2] * l, 1); p.grav = 9.8; p.stick = 3; p.thin = thin; p.spin = rnd(-14, 14); }
  }
  X.sparks = sparks; X.smoke = smoke; X.blood = blood;

  const EMBER = [2.6, .95, .2], ICE = [.75, 1.35, 2.1], VOID = [.9, .3, 1.7], BOLT = [1.1, 1.5, 2.8], LIFE = [1.1, 1.5, .8], LAMP = [1.8, 1.45, .85], PALE = [1, 1.25, 1.6];
  const TONE = { ember: EMBER, cinderwall: EMBER, shard: ICE, skyfork: BOLT, mend: LIFE, lantern: LAMP };
  const GLARE = { ember: [1, .5, .16], cinderwall: [1, .45, .13], shard: [.4, .72, 1], skyfork: [.6, .78, 1], mend: [.7, 1, .6], lantern: [1, .88, .6] };

  /* ---------- camera ---------- */
  /* A stiff spring, run on real time so the picture still recoils while the world is held. */
  let kvx = 0, kvy = 0;
  X.kick = (gx, gy, amount) => {
    let sx = gx - gy, sy = (gx + gy) / 2; const n = Math.hypot(sx, sy); if (n < 1e-4) { sx = 0; sy = 1; } else { sx /= n; sy /= n; }
    const v = Math.min(14, amount) * 52; kvx = VM.clamp(kvx + sx * v, -900, 900); kvy = VM.clamp(kvy + sy * v, -900, 900);
  };
  const punch = a => { X.punch = Math.max(X.punch, Math.min(1, a)); }, shake = a => { X.shake = Math.max(X.shake, a); }, glare = a => { X.flash = Math.max(X.flash, a); };
  const wave = (x, y, power) => { if (!X.wave || X.wave.power * (1 - X.wave.t / .7) < power) X.wave = { x, y, t: 0, power }; };
  const from = (x, y, reach) => { const h = VM.hero; return h ? VM.clamp(1 - Math.hypot(x - h.x, y - h.y) / reach, 0, 1) : 0; };
  function camera(real) {
    const n = Math.max(1, Math.ceil(real / .008)), dt = real / n;
    for (let i = 0; i < n; i++) { kvx += (-900 * X.kx - 32 * kvx) * dt; kvy += (-900 * X.ky - 32 * kvy) * dt; X.kx += kvx * dt; X.ky += kvy * dt; }
    if (Math.abs(X.kx) + Math.abs(X.ky) < .02 && Math.abs(kvx) + Math.abs(kvy) < 1) X.kx = X.ky = kvx = kvy = 0;
    X.punch = X.punch < .01 ? 0 : X.punch * Math.exp(-real * 9); X.flash = X.flash < .01 ? 0 : X.flash * Math.exp(-real * 11);
  }

  /* ---------- marks on the floor ---------- */
  function mark(kind, x, y, r, a = 1, rot = rnd(0, TAU), glow = 0, grow = 0) {
    if (!VM.world || VM.world.place !== 'crypt' || !VM.free(x, y, .02)) return null;
    const M = X.marks; if (kind !== 'blood') for (const m of M) if (m.kind === kind && Math.hypot(m.x - x, m.y - y) < r * .45) { m.glow = Math.max(m.glow, glow); m.a = Math.min(1, m.a + a * .25); return m; }
    const m = { kind, x, y, r: grow ? r * .35 : r, full: r, grow, rot, a, t: 0, glow };
    M.push(m); if (M.length > MAXMARKS) M.shift(); return m;
  }

  /* ---------- debris ---------- */
  function bit(kind, x, y, z, vx, vy, vz, size, shade) {
    const w = VM.world; if (!w || !w.cell) return; const B = X.bits, b = B.length >= MAXBITS ? B.shift() : {};
    b.kind = kind; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.size = size; b.shade = shade; b.rot = rnd(0, TAU); b.spin = rnd(-13, 13); b.rest = 0; b.a = 1; b.smoke = 0; B.push(b); return b;
  }
  function bits(kind, x, y, z, n, v, up, s0, s1, dx = 0, dy = 0, smoulder = 0) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(.25, 1) * v, b = bit(kind, x + Math.cos(a) * .12, y + Math.sin(a) * .12, Math.max(.05, z + rnd(-.3, .3)), Math.cos(a) * s + dx * rnd(.3, 1), Math.sin(a) * s + dy * rnd(.3, 1), rnd(.35, 1) * up, rnd(s0, s1), rnd(.65, 1.1)); if (b && smoulder) b.smoke = rnd(.3, 1) * smoulder; }
  }
  const BOUNCE = { bone: .42, wood: .34, stone: .24, cloth: .05 };
  const solid = (w, x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= w.N || j >= w.N || w.cell[j * w.N + i] !== 1; };
  function tumble(dt) {
    const B = X.bits, w = VM.world; if (!w || !w.cell) { B.length = 0; return; }
    let n = 0;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.smoke > 0) { b.smoke -= dt; if (chance(dt * 14)) { const p = add(STREAK, b.x, b.y, b.z + .03, 0, 0, rnd(.2, .7), rnd(.3, .7), 2.4, .6, 2.2, .7, .14, .8); p.wob = 2; } if (chance(dt * 5)) smoke(b.x, b.y, b.z, 1, .05, 7, .8, .16, .05, .5); }
      if (b.rest) { b.rest += dt; if (b.rest > 50) { b.a = 1 - (b.rest - 50) / 4; if (b.a <= 0) continue; } B[n++] = b; continue; }
      b.vz -= 11 * dt; b.rot += b.spin * dt; if (b.kind === 'cloth') { const q = 1 - Math.min(1, 3 * dt); b.vx *= q; b.vy *= q; b.vz = Math.max(b.vz, -1.7); }
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (solid(w, nx, b.y)) b.vx *= -.4; else b.x = nx; if (solid(w, b.x, ny)) b.vy *= -.4; else b.y = ny;
      b.z += b.vz * dt;
      if (b.z <= 0 && b.vz < 0) {
        b.z = 0; const e = BOUNCE[b.kind] || .3; if (b.vz < -2.6 && b.kind !== 'cloth' && chance(.4)) smoke(b.x, b.y, .03, 1, .1, 5, .5, .12, .1, .2);
        b.vz *= -e; b.vx *= .6; b.vy *= .6; b.spin *= .55; if (b.vz < .55) { b.vz = 0; b.vx *= .5; b.vy *= .5; b.spin *= .3; if (Math.abs(b.vx) + Math.abs(b.vy) < .12) { b.rest = .001; b.vx = b.vy = b.spin = 0; } }
      }
      B[n++] = b;
    }
    B.length = n;
  }

  /* ---------- lightning ---------- */
  /* Each arc keeps its broken line in a flat array: redrawn a few times while live, then left to fade. */
  const arcs = [], SEG = 7, MAXSEG = 150;
  function seg(A, ax, ay, az, bx, by, bz, w) { if (A.n >= MAXSEG) return; const i = A.n++ * SEG, s = A.s; s[i] = ax; s[i + 1] = ay; s[i + 2] = az; s[i + 3] = bx; s[i + 4] = by; s[i + 5] = bz; s[i + 6] = w; }
  function twig(A, x, y, z, dx, dy, dz, w, left) {
    for (let k = 0; k < left; k++) { const nx = x + dx * .24 + rnd(-.11, .11), ny = y + dy * .24 + rnd(-.11, .11), nz = Math.max(.03, z + dz * .24 + rnd(-.1, .07)); seg(A, x, y, z, nx, ny, nz, w * (1 - k / left * .75)); if (left > 3 && k === 1 && chance(.45)) twig(A, nx, ny, nz, dx + rnd(-.9, .9), dy + rnd(-.9, .9), dz - .3, w * .55, left - 2); x = nx; y = ny; z = nz; }
  }
  function strike(A) {
    A.n = 0; const Q = A.pts;
    for (let i = 1; i < Q.length; i++) {
      const a = Q[i - 1], b = Q[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy) || .01, m = Math.max(3, Math.round(L * 3.2)), px = -dy / L, py = dx / L; let x = a.x, y = a.y, z = a.z, off = 0;
      for (let k = 1; k <= m; k++) {
        const u = k / m; off = k === m ? 0 : off * .55 + rnd(-.24, .24); const nx = a.x + dx * u + px * off, ny = a.y + dy * u + py * off, nz = a.z + dz * u + (k === m ? 0 : rnd(-.13, .13));
        seg(A, x, y, z, nx, ny, nz, 1); if (k < m && chance(.3)) { const s = chance(.5) ? 1 : -1; twig(A, nx, ny, nz, dx / L * .8 + px * s * rnd(.3, 1), dy / L * .8 + py * s * rnd(.3, 1), rnd(-.8, .2), .55, 2 + Math.random() * 4 | 0); }
        x = nx; y = ny; z = nz;
      }
    }
  }
  function arc(pts) { const A = arcs.length > 3 ? arcs.shift() : { s: new Float32Array(MAXSEG * SEG) }; A.pts = pts; A.t = 0; A.next = .045; A.left = 3; strike(A); arcs.push(A); }

  /* ---------- bursts ---------- */
  const BURST = {
    ember(x, y, z) {
      const near = from(x, y, 9);
      for (let i = 0; i < 6; i++) { const p = add(GLOW, x, y, z, rnd(-.8, .8), rnd(-.8, .8), rnd(0, .9), rnd(.14, .34), rnd(15, 27), 6, 1.5, .4, .06, .6); p.drag = 3; } add(GLOW, x, y, z, 0, 0, 0, .1, 40, 20, 2, .9, .28, .9);
      embers(x, y, z, 34, 3.1, 3.4, 1.5); smoke(x, y, z + .1, 7, .04, 21, 1.9, .42, .5, .75); ring(x, y, 7, 1.7, .07, 13, .16);
      const m = mark('scorch', x, y, rnd(.55, .75), .9, undefined, 1); if (m) motes(x, y, .05, 6, .4, EMBER, .7, 1.6);
      lit(x, y, z + .25, [1, .52, .17], 6, 4.2, .16); lit(x, y, .4, [1, .36, .08], 3.4, 1.3, 1.1); wave(x, y, .3 * near); shake(2.4 * near);
    },
    shard(x, y, z) {
      chips(x, y, z, 26, [.5, .68, .82], 2.8, 2, .3); sparks(x, y, z, 14, ICE, 3.2, 1.3, .24); smoke(x, y, z, 7, .42, 17, 1.2, .24, .4, .1); ring(x, y, 6, 1, .26, 12, .1);
      add(GLOW, x, y, z, 0, 0, 0, .09, 24, 10, .3, .62, 1.2, .8); mark('frost', x, y, rnd(.4, .55), .7); lit(x, y, z, [.45, .75, 1], 4, 1.6, .2);
    },
    void(x, y, z) { smoke(x, y, z, 12, .012, 26, 1.7, .6, .7, .35); sparks(x, y, z, 14, VOID, 2.4, 1.6, .7); for (let i = 0; i < 3; i++) add(GLOW, x, y, z, 0, 0, 0, rnd(.15, .3), 40, 10, .7, .22, 1.5, .8); lit(x, y, z, [.5, .22, 1], 4.5, 2.4, .4); mark('frost', x, y, .35, .4); },
    fork(x, y, z) { sparks(x, y, z, 16, BOLT, 3.2, 2.4, .4); smoke(x, y, z, 3, .09, 12, 1.1, .16, .2, .7); mark('scorch', x, y, .3, .55, undefined, .35); },
    slam(x, y) {
      const n = Math.max(.25, from(x, y, 11)); ring(x, y, 18, 4.2, .1, 24, .3); smoke(x, y, .1, 8, .09, 26, 1.6, .3, .7, .6); bits('stone', x, y, .15, 16, 2.8, 4.6, 3, 7); chips(x, y, .1, 16, [.1, .09, .08], 3.2, 3, .7);
      mark('crack', x, y, 1.15, 1); wave(x, y, n); X.kick(0, 0, 11 * n); shake(8 * n); punch(.8 * n); hold(.05 * n); grit(x, y, 9 * n);
    },
    mend(x, y) {
      for (let i = 0; i < 38; i++) { const t = i / 38 * TAU * 2, r = rnd(.3, .55), p = add(GLOW, x + Math.cos(t) * r, y + Math.sin(t) * r, i / 38 * .9, -Math.sin(t) * .5, Math.cos(t) * .5, rnd(.5, 1.2), rnd(.5, 1.3), rnd(3, 5.5), 1, LIFE[0], LIFE[1], LIFE[2], .8); p.wob = 1.5; p.drag = .6; }
      add(GLOW, x, y, .9, 0, 0, .3, .5, 34, 60, .3, .42, .2, .5); lit(x, y, 1, [.75, 1, .6], 4.5, 1.8, 1);
    },
    lantern(x, y) { for (let i = 0; i < 26; i++) { const t = rnd(0, TAU), s = rnd(.3, 1.7), p = add(GLOW, x, y, rnd(1.2, 1.7), Math.cos(t) * s, Math.sin(t) * s, rnd(-.1, .5), rnd(1, 2.4), rnd(3, 5), 1, 1.5, 1.15, .6, .8); p.drag = 1.6; p.wob = 3; } add(GLOW, x, y, 1.6, 0, 0, 0, .45, 30, 90, .5, .4, .22, .6); lit(x, y, 1.6, [1, .9, .66], 9, 2.4, 1.1); },
    dust(x, y, z) { smoke(x, y, z, 5, .1, 16, .9, .22); }
  };
  /* What a heavy blow shakes loose from the vault. */
  function grit(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(.5, 4), gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r; smoke(gx, gy, 2.8, 1, .11, 9, 1.9, .16, .06, -.9); chips(gx, gy, 2.9, 1, [.12, .11, .09], .15, 2, .8); } }
  VM.on('burst', e => { const f = BURST[e.k]; if (f) f(e.x, e.y, e.z || .1); });
  /* The same tools for the deeper levels (foes2.js), and which of the dead are flesh or only cloth. */
  X.tools = { BURST, add, lit, sparks, embers, smoke, ring, motes, chips, blood, bits, mark, wave, shake, grit, rnd, chance, from, GLOW, SOLID, SMOKE, STREAK };
  const MEAT = { gnawer: 1, wretch: 1 }, GHOST = { cantor: 1, abbess: 1 };

  /* ---------- casting ---------- */
  const tip = { x: 0, y: 0, z: 1.6 };
  function staffTip(h) { const u = h.state === 'cast' ? .46 : .34, a = h.dir - (h.state === 'cast' ? .25 : .5); tip.x = h.x + Math.cos(a) * u; tip.y = h.y + Math.sin(a) * u; tip.z = h.state === 'cast' ? 1.55 : 1.7; return tip; }
  const charge = { x: 0, y: 0, z: 1.6, c: PALE, r: 3, i: 0, life: 0, max: 1, held: true };
  /* Power is drawn in from all round and packed tight just before it leaves. */
  function gather(h, dt) {
    const a = h.act; if (!a || a.k !== 'cast' || a.done || a.spell === 'staff' || !TONE[a.spell]) { charge.life = 0; return; }
    const u = VM.clamp(h.t / (a.len * .45), 0, 1), c = TONE[a.spell], t = staffTip(h), ice = a.spell === 'shard', dark = a.spell === 'skyfork';
    charge.x = t.x; charge.y = t.y; charge.z = t.z; charge.c = GLARE[a.spell]; charge.r = 2.5 + u * 2; charge.i = u * u * 1.7 * (dark ? rnd(.4, 1.3) : 1); charge.life = 1; if (!X.lights.includes(charge)) X.lights.unshift(charge);
    for (let n = few(dt * (45 + 70 * u)); n > 0; n--) { const k = rnd(0, TAU), e = rnd(-.9, .9), r = rnd(.35, .75) * (1.1 - u * .4), life = rnd(.14, .26), cx = Math.cos(k) * r, cy = Math.sin(k) * r, p = add(STREAK, t.x + cx, t.y + cy, t.z + e * r, -cx / life + cy * 1.6, -cy / life - cx * 1.6, -e * r / life, life, 1, 3, c[0], c[1], c[2], .75); p.wob = ice ? 0 : 2; }
    add(GLOW, t.x, t.y, t.z, 0, 0, 0, .06, 7 + u * 17, 5 + u * 13, c[0] * .5, c[1] * .5, c[2] * .5, .35 + u * .4);
    if (ice && chance(dt * 24)) smoke(t.x, t.y, t.z, 1, .3, 8, .7, .12, .15, -.3);
    if (dark && chance(dt * 26)) { const k = rnd(0, TAU); const p = add(STREAK, t.x, t.y, t.z, Math.cos(k) * 5, Math.sin(k) * 5, rnd(-5, 5), .05, 9, 9, BOLT[0], BOLT[1], BOLT[2], 1); p.drag = 0; }
  }
  VM.on('shot', e => {
    const h = VM.hero, c = Math.cos(h.dir), s = Math.sin(h.dir);
    if (e.k === 'void') { sparks(e.x, e.y, 1.15, 10, VOID, 1.2, 1, .5); lit(e.x, e.y, 1.2, [.5, .22, 1], 3.5, 1.8, .3); return; }
    const t = staffTip(h);
    if (e.k === 'ember') { embers(t.x, t.y, 1.3, 12, 1, 1.2, .6, c * 3, s * 3); add(GLOW, t.x, t.y, 1.3, 0, 0, 0, .1, 44, 16, 2.4, .9, .2, .9); smoke(t.x, t.y, 1.3, 2, .05, 10, .9, .2); lit(t.x, t.y, 1.3, GLARE.ember, 5, 3, .16); X.kick(-c, -s, 2.4); }
    else if (e.k === 'shard') { chips(t.x, t.y, 1.3, 6, [.36, .52, .64], .8, .8, .3, c * 2, s * 2); smoke(t.x, t.y, 1.3, 3, .3, 10, .8, .13, .3, 0); lit(t.x, t.y, 1.3, GLARE.shard, 4, 2, .14); X.kick(-c, -s, 1.8); }
    else if (e.k === 'fork') { if (e.shot && e.shot.pts) { arc(e.shot.pts); for (const q of e.shot.pts) lit(q.x, q.y, q.z + .3, GLARE.skyfork, 5.5, 2.6, .3); } glare(.38); lit(h.x + c, h.y + s, 2.2, [.6, .78, 1], 11, 2.8, .13); X.kick(-c, -s, 4.5); shake(2.5); }
    else if (e.k === 'wallfire') { embers(t.x, t.y, 1.2, 12, 1.4, .6, .6, c * 3, s * 3); X.kick(c, s, 3); shake(2); }
  });
  let fizzled = -9;
  VM.on('nomana', () => {
    const h = VM.hero, T = VM.time; if (!h || T - fizzled < .5 && T >= fizzled) return; fizzled = T; const t = staffTip(h);
    sparks(t.x, t.y, t.z, 9, [.7, .75, .8], 1.2, .6, .5); smoke(t.x, t.y, t.z, 6, .3, 11, 1.3, .42, .15, .45); add(GLOW, t.x, t.y, t.z, 0, 0, 0, .14, 16, 4, .5, .6, .8, .7); lit(t.x, t.y, t.z, [.5, .6, .8], 2, .8, .12);
  });

  /* ---------- blows ---------- */
  const BONE = [.22, .19, .13];
  VM.on('hit', e => {
    const f = e.foe, h = VM.hero; if (!f || !h) return; const d = Math.hypot(f.x - h.x, f.y - h.y) || 1, dx = e.dx ?? (f.x - h.x) / d, dy = e.dy ?? (f.y - h.y) / d, big = Math.min(1, e.dmg / (f.max || 20) * 2), g = f.scale || 1; f.flash = e.tick ? .35 : 1;
    if (MEAT[f.k]) { blood(f.x, f.y, .5, e.tick ? 2 : 6 + 14 * big, dx, dy); if (big > .5) mark('blood', f.x + dx * rnd(.3, .8), f.y + dy * rnd(.3, .8), rnd(.2, .35), .8); }
    else if (GHOST[f.k]) { smoke(f.x, f.y, 1, 3, .03, 18, .9, .4); chips(f.x, f.y, 1, 4, [.05, .045, .05], 1.5, 2, .6, dx, dy); }
    else { chips(f.x, f.y, .9 * g, e.tick ? 2 : 5 + 10 * big, BONE, 1.7, 2.5, .5, dx * 2.2, dy * 2.2); if (!e.tick) smoke(f.x, f.y, .9 * g, 2, .12, 11, .7, .16); if (f.k === 'risen' && !e.tick) blood(f.x, f.y, .8, 5, dx, dy, OLD); if (!e.tick && big > .7) bits('bone', f.x, f.y, .9 * g, 1, 1.4, 2.4, 3, 6, dx * 2, dy * 2); }
    if (e.elem === 'fire') { f.hotT = VM.time + (e.tick ? .7 : 1.1); embers(f.x, f.y, .8 * g, e.tick ? 3 : 8, 1.2, 1.8, .8, dx * 1.4, dy * 1.4); }
    else if (e.elem === 'spark') f.arcT = VM.time + .75; else if (e.elem === 'phys') sparks(f.x - dx * .2, f.y - dy * .2, 1, 5, [1.6, 1.3, .9], 1.6, 1, .25, dx, dy);
    if (e.tick) return; hold(.03 + .035 * big); X.kick(dx, dy, 1.6 + 3.4 * big);
  });
  VM.on('crit', e => { const f = e.foe; hold(.08); punch(.55); X.kick(f.x - VM.hero.x, f.y - VM.hero.y, 6); add(GLOW, f.x, f.y, .9, 0, 0, 0, .1, 56, 20, 1.7, 1.5, 1.2, .8); sparks(f.x, f.y, .9, 14, [2.2, 1.8, 1.2], 3.6, 2, .3); lit(f.x, f.y, 1, [1, .9, .7], 4, 2, .14); });
  VM.on('block', e => { const f = e.foe, h = VM.hero; if (!f) return; const d = Math.hypot(f.x - h.x, f.y - h.y) || 1, x = f.x - (f.x - h.x) / d * .35, y = f.y - (f.y - h.y) / d * .35; sparks(x, y, 1.05, 16, [2.4, 1.6, .7], 2.8, 2, .4, (h.x - f.x) / d * 2, (h.y - f.y) / d * 2); add(GLOW, x, y, 1.05, 0, 0, 0, .07, 26, 10, 2, 1.5, .8, .9); lit(x, y, 1.1, [1, .75, .4], 3, 1.8, .1); hold(.03); X.kick(h.x - f.x, h.y - f.y, 2); });
  VM.on('heroHit', e => {
    const h = VM.hero, q = Math.min(1, e.dmg / (h.d.lifeMax || 40) * 3), dx = e.dx || 0, dy = e.dy || 0;
    blood(h.x, h.y, 1.1, 5 + 14 * q, dx, dy); X.hurt = Math.min(1, X.hurt + .3 + q * .6); shake(2 + 7 * q); X.kick(dx, dy, 3 + 9 * q); punch(.25 + .5 * q); hold(.03 + .05 * q);
    if (e.elem === 'frost') { smoke(h.x, h.y, 1, 4, .25, 14, .9, .16); chips(h.x, h.y, 1, 6, [.36, .52, .64], 1.4, 1.2, .3); } else if (e.elem === 'fire') embers(h.x, h.y, 1, 10, 1.6, 2, .8);
    if (chance(.3 + q)) mark('blood', h.x + dx * rnd(.2, .6) + rnd(-.2, .2), h.y + dy * rnd(.2, .6) + rnd(-.2, .2), rnd(.18, .3) + q * .2, .85);
  });
  VM.on('heroDead', () => { const h = VM.hero; shake(9); punch(1); hold(.12); slow(.4, .9); X.hurt = 1; blood(h.x, h.y, 1, 34); mark('blood', h.x, h.y, .95, 1, 0, 0, 4); const t = staffTip(h); sparks(t.x, t.y, 1.5, 9, PALE, 2.4, 1.6, .6); smoke(h.x, h.y, .1, 5, .08, 18, 1.4, .2); });

  /* ---------- deaths ---------- */
  VM.on('kill', e => {
    const f = e.foe, g = f.scale || 1, dx = e.dx || 0, dy = e.dy || 0, over = e.over ? 1 : 0, how = f.burnt, bony = !MEAT[f.k] && !GHOST[f.k]; hold(over ? .075 : .05); X.kick(dx, dy, over ? 7 : 4); if (over) punch(.45);
    const v = over ? 2.6 : 1.3, up = over ? 5 : 3, px = dx * (over ? 4.5 : 1.8), py = dy * (over ? 4.5 : 1.8);
    if (how === 'frost') {
      chips(f.x, f.y, .8 * g, 46, [.5, .68, .82], 2.6, 4, .55, px, py); smoke(f.x, f.y, .6, 10, .42, 22, 1.5, .24, .6, .1); ring(f.x, f.y, 9, 1.8, .26, 14, .12); sparks(f.x, f.y, .9, 10, ICE, 2.6, 2, .4); mark('frost', f.x, f.y, .75, .9); bits(bony ? 'bone' : GHOST[f.k] ? 'cloth' : 'stone', f.x, f.y, .8 * g, bony ? 9 : 5, v, up, 3, 7, px, py); lit(f.x, f.y, .9, [.45, .75, 1], 4.5, 1.5, .3); if (f.k === 'gnawer') blood(f.x, f.y, .5, 8, dx, dy, [.09, .01, .012]);
    } else {
      if (bony) { bits('bone', f.x, f.y, .9 * g, over ? 13 : 7, v, up, 3, 8, px, py, how === 'fire' ? 2 : 0); chips(f.x, f.y, 1 * g, 16, BONE, 2.2, 5, .4, px, py); smoke(f.x, f.y, .4, 4, .11, 18, 1.2, .2); if (f.k === 'warden') bits('stone', f.x, f.y, 1, 4, v, up, 3, 6, px, py); }
      if (MEAT[f.k]) { blood(f.x, f.y, .5, over ? 34 : 18, px * .5, py * .5); mark('blood', f.x + dx * (f.slide || 0), f.y + dy * (f.slide || 0), rnd(.7, .95), 1, undefined, 0, 3.5); if (over) bits('bone', f.x, f.y, .4, 5, v, up, 3, 5, px, py); }
      else if (f.k === 'risen') { blood(f.x, f.y, .7, 8, px * .4, py * .4, OLD); mark('blood', f.x, f.y, rnd(.35, .5), .7, undefined, 0, 2.5); }
      else if (GHOST[f.k]) { smoke(f.x, f.y, .8, 14, .015, 30, 2.4, .55, .6, .4); sparks(f.x, f.y, 1, 12, VOID, 1.6, 2, 1); bits('cloth', f.x, f.y, 1.1, 7, 1.2, 2.2, 5, 10, px * .6, py * .6, how === 'fire' ? 1.5 : 0); }
      if (how === 'fire') { embers(f.x, f.y, .8 * g, 18, 1.8, 3, 1.3, px * .5, py * .5); mark('scorch', f.x, f.y, .5 * g, .7, undefined, .7); }
    }
    ring(f.x, f.y, 6, 1.1 * g, .09, 13 * g, .14);
    if (f.champ) { const boss = !!VM.bosses[f.champ], n = from(f.x, f.y, 14); hold(.1); slow(boss ? .22 : .32, boss ? 1.1 : .5); shake(boss ? 9 : 5); punch(1); wave(f.x, f.y, boss ? 1 : .55); add(GLOW, f.x, f.y, 1, 0, 0, 0, .25, 90, 40, 1.5, .8, .4, .6 * n); lit(f.x, f.y, 1.2, [1, .7, .4], 8, 2.6, .7); motes(f.x, f.y, .6, 30, .5, [1.8, .9, .4], 1.5, 2.6); bits(bony ? 'bone' : 'cloth', f.x, f.y, 1.2 * g, boss ? 18 : 7, 2.8, 5, 4, 10, px, py); if (boss) { ring(f.x, f.y, 20, 4, .1, 26, .28); grit(f.x, f.y, 12); } }
    else if (e.last) slow(.42, .3);
  });
  VM.on('raise', e => { const f = e.foe; if (!f) return; ring(f.x, f.y, 8, .8, .03, 18, .4); smoke(f.x, f.y, .1, 8, .02, 22, 1.8, .5); motes(f.x, f.y, .1, 26, .5, VOID, 2, 1.4, 4); bits('stone', f.x, f.y, .1, 4, 1, 2, 2, 4); lit(f.x, f.y, .5, [.5, .2, 1], 4, 2, 1.2); });
  VM.on('ambush', e => { if (e.x === undefined) return; grit(e.x, e.y, 5); smoke(e.x, e.y, .2, 5, .1, 20, 1.2, .24); shake(3); });
  VM.on('boss', e => { const f = e.foe; if (!f || e.phase === 'dead') return; const n = Math.max(.4, from(f.x, f.y, 12)); ring(f.x, f.y, 14, 3, .1, 22, .25); grit(f.x, f.y, 10); wave(f.x, f.y, .7 * n); shake(6 * n); X.kick(0, 0, 6 * n); if (e.phase === 'rage') { embers(f.x, f.y, 1.4, 30, 2.4, 3, 1.4); lit(f.x, f.y, 1.4, [1, .35, .12], 7, 3, .8); punch(.7); } });

  /* ---------- things that break and open ---------- */
  VM.on('barrel', e => {
    const p = e.prop, h = VM.hero, d = Math.hypot(p.x - h.x, p.y - h.y) || 1, dx = (p.x - h.x) / d, dy = (p.y - h.y) / d;
    if (p.k === 'urn') { bits('stone', p.x, p.y, .35, 16, 2, 3.2, 4, 9, dx, dy); chips(p.x, p.y, .35, 22, [.3, .2, .14], 2.2, 4, .6, dx, dy); smoke(p.x, p.y, .3, 8, .24, 18, 1.5, .42, .5, .4); X.kick(dx, dy, 2.4); }
    else { bits('wood', p.x, p.y, .5, 18, 2, 4, 6, 14, dx * 1.8, dy * 1.8); chips(p.x, p.y, .5, 30, [.24, .15, .08], 2.8, 5, .28, dx * 1.5, dy * 1.5); smoke(p.x, p.y, .4, 8, .2, 22, 1.5, .4, .5, .45); ring(p.x, p.y, 7, 1.5, .09, 14, .15); X.kick(dx, dy, 4); shake(1.5); }
    hold(.035);
  });
  VM.on('tomb', e => { const p = e.prop; ring(p.x, p.y, 14, 1.9, .13, 24, .26); smoke(p.x, p.y, .75, 9, .13, 26, 2.4, .28, .5, .3); chips(p.x, p.y, .8, 16, [.13, .12, .1], 1.7, 4, .7); bits('stone', p.x, p.y, .8, 6, 1.6, 1.8, 3, 6); X.kick(0, 0, 5); shake(3.5); hold(.04); });
  VM.on('chest', e => {
    const p = e.prop, m = e.magic || 0; smoke(p.x, p.y, .6, 8, .12, 16, 1.7, .24, .45, .5); chips(p.x, p.y, .6, 5, [.12, .1, .07], .9, 2, .5); X.kick(0, 0, 2.5);
    if (m) { const c = m === 3 ? [1.7, 1.15, .45] : [.55, .8, 1.5]; motes(p.x, p.y, .6, 26, .3, c, 1.2, 1.9, 3.4); add(GLOW, p.x, p.y, .7, 0, 0, .15, .7, 26, 46, c[0] * .5, c[1] * .5, c[2] * .5, .6); lit(p.x, p.y, .9, m === 3 ? [1, .74, .34] : [.45, .62, 1], 5, 2.4, 1.3); }
  });
  VM.on('levelup', () => { const h = VM.hero; for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), r = rnd(.2, .8), p = add(STREAK, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, rnd(0, .3), 0, 0, rnd(1.4, 3.6), rnd(.6, 1.4), rnd(6, 14), 2, 1.7, 1.2, .5, .7); p.drag = .8; p.wob = 1; } ring(h.x, h.y, 10, 2, .1, 15, .14); lit(h.x, h.y, 1.4, [1, .84, .5], 9, 3.2, 1.6); wave(h.x, h.y, .35); });
  VM.on('portal', () => { const h = VM.hero; sparks(h.x, h.y, 1, 50, [.6, 1, 1.9], 2, 3, 1); lit(h.x, h.y, 1.2, [.4, .7, 1], 8, 3, .9); wave(h.x, h.y, .5); });
  VM.on('hammer', e => { if (e.x !== undefined) { sparks(e.x, e.y, e.z || .85, 16, [2.6, 1.3, .4], 2.4, 2.2, .5); lit(e.x, e.y, 1, [1, .6, .25], 2.5, 1.6, .12); } });
  VM.on('step', e => {
    if (e.x === undefined) return; const x = e.x + rnd(-.08, .08), y = e.y + rnd(-.08, .08), s = e.surface;
    if (s === 'water') { for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), p = add(SOLID, x, y, .04, Math.cos(a) * rnd(.3, .9), Math.sin(a) * rnd(.3, .9), rnd(.6, 1.6), .5, 1.5, 1, .1, .13, .16, .6); p.grav = 9; p.stick = 2; } }
    else if (s === 'mud') { if (chance(.7)) for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), p = add(SOLID, x, y, .04, Math.cos(a) * .5, Math.sin(a) * .5, rnd(.5, 1.2), .6, 1.6, 1.2, .035, .026, .018, .9); p.grav = 9; p.stick = 2; } }
    else if (chance(.7)) smoke(x, y, .04, 1, .1, 7, .7, .13, .12, .25);
  });

  /* ---------- what bodies give off ---------- */
  let breathAt = 0;
  function heroAir(h, dt) {
    if (h.state === 'dead') return; const T = VM.time;
    if (T > breathAt || breathAt > T + 6) { const low = h.life < h.d.lifeMax * .3; breathAt = T + (h.state === 'walk' || low ? 1.7 : 3.1); const c = Math.cos(h.dir), s = Math.sin(h.dir); for (let i = 0; i < 4; i++) { const p = add(SMOKE, h.x + c * .2, h.y + s * .2, 1.52, c * rnd(.25, .5), s * rnd(.25, .5), rnd(.02, .14), rnd(.7, 1.3), 3, rnd(9, 14), .22, .25, .29, .085); p.drag = 1.4; p.spin = rnd(-.5, .5); } }
    if (h.life < h.d.lifeMax * .3) { if (chance(dt * 5)) motes(h.x, h.y, rnd(.3, 1.2), 1, .2, EMBER, .5, .9, 2.6); if (chance(dt * .5)) mark('blood', h.x + rnd(-.15, .15), h.y + rnd(-.15, .15), rnd(.08, .14), .8); }
    for (const b of h.buffs) if (b.k === 'lantern') { if (chance(dt * 7)) { const a = rnd(0, TAU), r = rnd(.5, 2.6), p = add(GLOW, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, rnd(.5, 1.9), 0, 0, rnd(-.05, .16), rnd(1.4, 2.8), rnd(2.4, 4), 1, 1.3, 1, .55, .6); p.wob = 3; } break; }
  }
  function foeAir(f, h, dt) {
    if (Math.abs(f.x - h.x) + Math.abs(f.y - h.y) > 18) return; const T = VM.time, g = f.scale || 1, z = f.state === 'dead' ? .25 : 1.5 * g;
    if (f.hotT > T && f.state !== 'dead') { if (chance(dt * 22)) motes(f.x, f.y, rnd(.2, z), 1, .22, EMBER, 1.1, .7, 3.4); if (chance(dt * 6)) smoke(f.x, f.y, z, 1, .04, 10, 1, .2, .1, .7); }
    if (f.arcT > T) for (let n = few(dt * 40); n > 0; n--) { const a = rnd(0, TAU), r = .24 * g, p = add(STREAK, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, rnd(.05, z), -Math.sin(a) * 4 + rnd(-2, 2), Math.cos(a) * 4 + rnd(-2, 2), rnd(-4, 4), rnd(.03, .07), 5, 5, BOLT[0], BOLT[1], BOLT[2], .9); p.drag = 0; }
    if (f.frozen > .15 && f.state !== 'dead' && chance(dt * 6 * f.frozen)) smoke(f.x, f.y, rnd(.1, 1), 1, .28, 9, 1.1, .1, .1, -.12);
    if (f.dissolve > 0 && f.dissolve < 1 && f.state === 'dead') { if (f.burnt === 'fire') { motes(f.x, f.y, .15, few(dt * 46), .5 * g, EMBER, 1.2, 1.4, 3.4); if (chance(dt * 9)) smoke(f.x, f.y, .2, 1, .035, 13, 1.8, .26, .1, .7); } else if (f.burnt === 'spark' && chance(dt * 8)) smoke(f.x, f.y, .2, 1, .08, 10, 1.4, .18, .1, .6); }
  }

  /* ---------- every frame ---------- */
  let owed = 0;
  X.update = dt => {
    const T = VM.time, w = VM.world, h = VM.hero, real = Math.min(.05, VM.real || dt); camera(real);
    X.hurt = Math.max(0, X.hurt - dt * 1.5); X.shake *= Math.pow(.002, real); if (X.shake < .1) X.shake = 0;
    if (X.wave && (X.wave.t += dt) > .7) X.wave = null;
    if (h && h.d) gather(h, dt);
    for (let i = X.lights.length; i--;) { const l = X.lights[i]; if (l.held ? l.life <= 0 : (l.life -= dt) <= 0) X.lights.splice(i, 1); }
    if (dt <= 0) return;
    for (const m of X.marks) { m.t += dt; if (m.glow > 0) { m.glow = Math.max(0, m.glow - dt * .28); if (chance(dt * 5 * m.glow)) motes(m.x, m.y, .04, 1, m.r * .7, EMBER, .7, 1.2, 2.6); } if (m.grow && m.t < m.grow) { const u = m.t / m.grow, q = .35 + .65 * (1 - (1 - u) * (1 - u)); m.r = m.full * q; } }
    let hz = 0; const heat = (x, y, z, r, power) => { if (hz >= 10) return; const q = X.haze[hz] || (X.haze[hz] = {}); q.x = x; q.y = y; q.z = z; q.r = r; q.power = power; hz++; };
    if (w) for (const s of w.shots || []) {
      if (s.k === 'ember') {
        for (let n = few(dt * 80); n > 0; n--) { const b = rnd(0, .16), a = s.t * 19, p = add(STREAK, s.x - s.dx * b - s.dy * Math.cos(a) * .07, s.y - s.dy * b + s.dx * Math.cos(a) * .07, s.z + Math.sin(a) * .07, -s.dx * rnd(.3, 1.6) - s.dy * Math.cos(a) * .8, -s.dy * rnd(.3, 1.6) + s.dx * Math.cos(a) * .8, rnd(-.2, .7), rnd(.2, .6), rnd(3, 6), 1, 2.8, 1.1, .25, .9); p.wob = 5; p.cool = 1; p.drag = 1.2; }
        for (let n = few(dt * 34); n > 0; n--) add(GLOW, s.x - s.dx * rnd(.05, .3), s.y - s.dy * rnd(.05, .3), s.z + rnd(-.03, .03), s.dx * .8, s.dy * .8, .15, rnd(.12, .26), rnd(16, 23), 5, 1.5, .4, .06, .55);
        if (chance(dt * 26)) smoke(s.x - s.dx * .35, s.y - s.dy * .35, s.z, 1, .04, 10, 1.2, .24, .08, .3); if (chance(dt * 9)) embers(s.x, s.y, s.z, 1, .4, .3, .9); heat(s.x, s.y, s.z, .5, .4);
      } else if (s.k === 'shard') {
        for (let n = few(dt * 30); n > 0; n--) { const p = add(SOLID, s.x - s.dx * rnd(0, .3), s.y - s.dy * rnd(0, .3), s.z, rnd(-.25, .25), rnd(-.25, .25), rnd(-.2, .3), rnd(.3, .8), rnd(1, 2.2), .8, .4, .56, .68, .9); p.grav = 4; p.thin = .4; p.spin = rnd(-9, 9); p.stick = 2; }
        if (chance(dt * 30)) smoke(s.x - s.dx * .25, s.y - s.dy * .25, s.z, 1, .28, 8, .8, .1, .06, -.15);
      } else if (s.k === 'void') { if (chance(dt * 40)) add(SMOKE, s.x, s.y, s.z, rnd(-.2, .2), rnd(-.2, .2), rnd(-.1, .3), rnd(.5, .9), 12, 26, .012, .008, .016, .5); if (chance(dt * 22)) { const p = add(STREAK, s.x, s.y, s.z, rnd(-.7, .7), rnd(-.7, .7), rnd(-.5, .7), rnd(.25, .5), 4, 1, VOID[0], VOID[1], VOID[2], .8); p.wob = 4; } }
      else if (s.k === 'wallfire') {
        if (!s.up) { s.up = 1; embers(s.x, s.y, .15, 12, 1.2, 4, 1.1); add(GLOW, s.x, s.y, .4, 0, 0, 1.6, .22, 36, 18, 2, .65, .12, .8); smoke(s.x, s.y, .3, 2, .05, 15, 1.4, .3, .4, .9); lit(s.x, s.y, .6, GLARE.cinderwall, 4, 2.2, .22); mark('scorch', s.x, s.y, .52, 1, undefined, 1); shake(1.6 * from(s.x, s.y, 9)); }
        const left = Math.min(1, s.life - s.t); if (s.id % 2 === 0) heat(s.x, s.y, .8, .75, left);
        if (chance(dt * 12 * left)) motes(s.x, s.y, .4, 1, .3, [2.6, .9, .18], 2, 1, 4); if (chance(dt * 4)) smoke(s.x, s.y, 1, 1, .035, 17, 1.8, .24, .1, .9);
      }
    }
    for (const m of X.marks) if (m.glow > .5) heat(m.x, m.y, .2, .45, m.glow * .35); X.haze.length = hz;
    if (h && h.d) { heroAir(h, dt); if (w && w.foes) for (const f of w.foes) if (f.slid > .13 && MEAT[f.k]) { f.slid = 0; mark('blood', f.x, f.y, rnd(.14, .22), .8); } else if (f.dissolve > 0 || f.frozen > 0 || f.hotT > T || f.arcT > T) foeAir(f, h, dt); }
    if (h && w && w.drops) for (const d of w.drops) {
      if (d.t >= .4 && !d.down) { d.down = 1; if (d.t < 1) { smoke(d.x, d.y, .04, 3, .1, 7, .8, .18, .35, .15); if (d.gold) sparks(d.x, d.y, .1, 6, [1.7, 1.2, .5], .8, 1.4, .4); if (d.item && d.item.magic) lit(d.x, d.y, .4, d.item.magic === 3 ? [1, .74, .34] : [.45, .62, 1], 3, 1.5, .8); } }
      if (d.item && d.item.magic && d.t > .4 && chance(dt * 1.6) && Math.abs(d.x - h.x) + Math.abs(d.y - h.y) < 16 && seen(d)) motes(d.x, d.y, .1, 1, .12, d.item.magic === 3 ? [1.3, .9, .35] : [.45, .65, 1.2], .5, 2.4, 2.6);
    }
    /* embers and smoke from fires near the hero */
    owed += dt;
    if (owed > .08) { owed = 0; if (h) for (const f of X.smokes) {
      if (Math.abs(f.x - h.x) + Math.abs(f.y - h.y) > 24) continue; const s = f.s || 1;
      if (chance(.16 * s)) { const p = add(STREAK, f.x + rnd(-.1, .1) * s, f.y + rnd(-.1, .1) * s, f.z, rnd(-.15, .15), rnd(-.15, .15), rnd(.5, 1.3), rnd(.5, 1.3), rnd(2, 4), .6, 2.2, .75, .16, .9); p.wob = 2.4; }
      if (chance(f.smoke || .05)) { const p = add(SMOKE, f.x, f.y, f.z + .3, .14, -.1, rnd(.35, .7), rnd(1.6, 3), 9 * s, 34 * s, .045, .042, .04, .16); p.spin = rnd(-.3, .3); }
    } }
    for (let i = arcs.length; i--;) { const A = arcs[i]; A.t += dt; if (A.left && A.t > A.next) { A.left--; A.next = A.t + .045; strike(A); } if (A.t > .6) arcs.splice(i, 1); }
    tumble(dt);
    for (let i = P.length; i--;) {
      const p = P[i]; p.life -= dt; if (p.life <= 0) { free.push(p); P[i] = P[P.length - 1]; P.pop(); continue; }
      if (p.still) continue;
      if (p.drag) { const q = 1 - Math.min(1, p.drag * dt); p.vx *= q; p.vy *= q; p.vz *= q; }
      p.vz -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt; if (p.wob) { p.x += Math.sin(T * 5 + p.rot * 9) * p.wob * .1 * dt; p.y += Math.cos(T * 4 + p.rot * 7) * p.wob * .1 * dt; }
      if (p.stick && p.z < .03 && p.vz < 0) {
        p.z = .03; if (p.stick === 2 || p.vz > -.7) { p.vx = p.vy = p.vz = p.grav = p.spin = 0; p.still = 1; } else { p.vz *= p.stick === 1 ? -.42 : -.3; p.vx *= .55; p.vy *= .55; p.spin *= .5; }
      }
    }
  };
  const seen = d => !VM.scene || !VM.scene.sees || VM.scene.sees(d.x, d.y);

  /* ---------- into the engine's buffer ---------- */
  const put = (o, n, x, y, z, sx, sy, rot, type, r, g, b, a) => { const i = n * 12; o[i] = x; o[i + 1] = y; o[i + 2] = z; o[i + 3] = 0; o[i + 4] = sx; o[i + 5] = sy; o[i + 6] = rot; o[i + 7] = type; o[i + 8] = r; o[i + 9] = g; o[i + 10] = b; o[i + 11] = a; return n + 1; };
  const line = (o, n, ax, ay, az, bx, by, bz, w, r, g, b, al) => { const x0 = (ax - ay) * 64, y0 = (ax + ay) * 32 - az * UP, x1 = (bx - by) * 64, y1 = (bx + by) * 32 - bz * UP; return put(o, n, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, Math.hypot(x1 - x0, y1 - y0) / 2 * 1.15 + 2, w, Math.atan2(y1 - y0, x1 - x0), STREAK, r, g, b, al); };

  /* Writes all particles into the engine's buffer and returns how many. */
  X.fill = o => {
    let n = 0; const v = VM.view, x0 = v.x - v.w / 2 - 80, x1 = v.x + v.w / 2 + 80, y0 = v.y - v.h / 2 - 80, y1 = v.y + v.h / 2 + 80, w = VM.world, T = VM.time;
    for (const p of P) {
      const sx = (p.x - p.y) * 64, sy = (p.x + p.y) * 32 - p.z * UP; if (sx < x0 || sx > x1 || sy < y0 || sy > y1) continue;
      const u = p.life / p.max, s = p.s1 + (p.s0 - p.s1) * u, a = p.a * (p.type === SMOKE ? Math.min(1, u * 1.6) * Math.min(1, (1 - u) * 6) : p.type === SOLID ? Math.min(1, u * 5) : Math.min(1, u * 2));
      if (p.type === STREAK) {
        const g = p.cool ? p.g * (.35 + .65 * u) : p.g, b = p.cool ? p.b * u * u : p.b;
        if (p.still) n = put(o, n, p.x, p.y, p.z, 2.6, 1.8, 0, GLOW, p.r, g, b, a);
        else { const vx = (p.vx - p.vy) * 64, vy = (p.vx + p.vy) * 32 - p.vz * UP; const q = Math.sqrt(vx * vx + vy * vy); n = q < 130 ? put(o, n, p.x, p.y, p.z, 1.7 + s * .35, 1.7 + s * .35, 0, GLOW, p.r, g, b, a) : put(o, n, p.x, p.y, p.z, Math.max(2, s + (q - 90) * .018), 1 + s * .06, Math.atan2(vy, vx), STREAK, p.r, g, b, a); }
      } else if (p.type === SOLID) n = put(o, n, p.x, p.y, p.z, s, s * (p.thin < 1 ? p.thin : p.still ? .6 : 1), p.thin < 1 ? p.rot : 0, SOLID, p.r, p.g, p.b, a);
      else n = put(o, n, p.x, p.y, p.z, s, s, p.rot, p.type, p.r, p.g, p.b, a);
      if (n > 1780) break;
    }
    for (const A of arcs) {
      const live = A.t < .13, k = live ? .75 + .25 * Math.sin(A.t * 190) : Math.max(0, 1 - (A.t - .13) / .47), al = live ? k : k * k * .5, s = A.s;
      for (let i = 0; i < A.n * SEG; i += SEG) { if (n > 2000) return n; const q = s[i + 6]; if (!live && q < .5) continue; n = line(o, n, s[i], s[i + 1], s[i + 2], s[i + 3], s[i + 4], s[i + 5], live ? 1.4 + q * 3.4 : 1 + q * 1.6, live ? .6 : .25, live ? .95 : .42, live ? 2.5 : 1.3, al * (.4 + q * .6)); if (live && q === 1 && i % (SEG * 3) === 0) n = put(o, n, s[i + 3], s[i + 4], s[i + 5], 24, 24, 0, GLOW, .22, .34, .85, .5 * k); }
    }
    if (w) for (const s of w.shots || []) {
      if (n > 2010) break;
      if (s.k === 'ember') { const f = 1 + Math.sin(T * 41 + s.id) * .1; n = put(o, n, s.x, s.y, s.z, 36 * f, 36 * f, 0, GLOW, 1.5, .42, .07, .8); n = line(o, n, s.x - s.dx * .62, s.y - s.dy * .62, s.z + .02, s.x + s.dx * .1, s.y + s.dy * .1, s.z, 7, 2.2, .7, .12, .7); n = put(o, n, s.x, s.y, s.z, 13 * f, 12, 0, GLOW, 5, 3, 1.1, 1); }
      else if (s.k === 'shard') { const r = s.t * 16; for (let i = 0; i < 3; i++) { const a = r + i * 2.09, c = Math.cos(a) * .075, z = s.z + Math.sin(a) * .075, L = .2 - i * .045, b = i * .13; n = line(o, n, s.x - s.dx * (L + b) - s.dy * c, s.y - s.dy * (L + b) + s.dx * c, z, s.x + s.dx * (L - b) - s.dy * c * .4, s.y + s.dy * (L - b) + s.dx * c * .4, z, 2.9 - i * .5, .34, .66, 1, .8); } n = put(o, n, s.x, s.y, s.z, 17, 17, 0, GLOW, .12, .3, .6, .55); }
      else if (s.k === 'void') { n = put(o, n, s.x, s.y, s.z, 30, 30, T * 2, SMOKE, .01, .004, .016, .95); const q = 1 + Math.sin(T * 14) * .15; n = put(o, n, s.x, s.y, s.z + .02, 24 * q, 24 * q, 0, GLOW, .7, .2, 1.5, .8); n = put(o, n, s.x, s.y, s.z + .02, 7, 7, 0, GLOW, 2.6, 1.8, 3.6, 1); }
    }
    if (w) for (const d of w.drops || []) {
      if (!d.item || !d.item.magic || d.t < .5 || n > 2030) continue; const sx = (d.x - d.y) * 64, sy = (d.x + d.y) * 32; if (sx < x0 || sx > x1 || sy < y0 || sy > y1 || !seen(d)) continue;
      const g = d.item.magic === 3, k = Math.min(1, (d.t - .5) * 2) * (.85 + .15 * Math.sin(T * 1.7 + d.id)); n = put(o, n, d.x, d.y, .75, 8, 74, 0, GLOW, g ? .8 : .24, g ? .54 : .38, g ? .18 : .8, .5 * k); n = put(o, n, d.x, d.y, .12, 24, 11, 0, GLOW, g ? .6 : .2, g ? .4 : .3, g ? .14 : .6, .5 * k);
    }
    return n;
  };
  X.clear = () => { while (P.length) free.push(P.pop()); X.lights.length = X.marks.length = X.smokes.length = X.bits.length = X.haze.length = arcs.length = 0; X.wave = null; X.shake = X.hurt = X.flash = X.punch = X.kx = X.ky = kvx = kvy = 0; charge.life = 0; };
})();
