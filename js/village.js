/* Vessenmoor - the village: where everything stands, the roads worn between, and the five who stayed. */
(function () {
  'use strict';
  const VM = window.VM, N = 46, TAU = Math.PI * 2;
  const FIRE = [1, .5, .18], WARM = [1, .6, .28];

  /* x, y = middle of the house; w, h = its footprint; door = where the path begins */
  const HOUSES = [
    { k: 'tower', x: 23, y: 9.4, w: 4.6, h: 4.6, door: [23, 12.4], tall: 4, r: 2.1, ch: 11 },
    { k: 'inn', x: 14.8, y: 17.4, w: 8, h: 5.6, door: [15.6, 21], tall: 3.4, r: 2.6, ch: 6 },
    { k: 'forge', x: 33, y: 16.2, w: 4.4, h: 4, door: [31.2, 20.6], tall: 3, r: 1.9, ch: 5 },
    { k: 'herbs', x: 14, y: 28.6, w: 4.6, h: 3.8, door: [14.4, 31.2], tall: 3, r: 1.8, ch: 5 },
    { k: 'cot', x: 39.8, y: 18, w: 4.6, h: 3.6, door: [39.8, 20.4], tall: 2.6, r: 1.7, ch: 4.6 },
    { k: 'cot2', x: 18, y: 35, w: 4.4, h: 3.8, door: [20.8, 35], tall: 2.6, r: 1.7, ch: 4.6 },
    { k: 'cot3', x: 36.4, y: 27.8, w: 4.6, h: 3.6, door: [36.4, 30.2], tall: 2.6, r: 1.7, ch: 4.6 },
    { k: 'cot4', x: 28.8, y: 36.8, w: 4.4, h: 3.8, door: [31.6, 36.8], tall: 2.6, r: 1.7, ch: 4.6 }
  ];
  const ROADS = [
    [[23, 12.2], [22.7, 17], [23.2, 22.4], [22.4, 28], [23.8, 33], [23.2, 41]], [[5, 21.4], [12, 22.3], [23, 22.2], [31, 21.8], [41, 22.6]],
    [[14.4, 31.2], [18, 31.6], [23, 30.4]], [[36.4, 30.2], [31, 31.4], [23, 29.8]], [[31.6, 36.8], [31.4, 33.8], [27, 33], [23.6, 33.4]], [[20.8, 35], [23.4, 35.4]], [[39.8, 20.4], [39.2, 22.2]], [[31.2, 20.4], [30.8, 22]], [[23, 13], [16.5, 11], [12.5, 11.4]]
  ];

  const FOLK = {
    smith: { name: 'Odda Brandt', shop: 'smith', lines: [
      ['If you broke it, I can mend it. If it broke you, see Sefa.', 'Coal is dear and the road is shut. My prices are what they are.'],
      ['The iron they bring up from below is older than the tower. It takes an edge badly, and it hums when the bell does.'],
      ['I hammer so I do not have to listen. Try it, some night.'] ] },
    keep: { name: 'Joran Pell', lines: [
      ['Welcome to the Grey Heron. Nine beds, no guests. You may take your pick.', 'Folk used to stop here for the fair. Then the bell sank a hand deeper, and rang on its own, and they stopped stopping.'],
      ['You want advice? Do not stand in the open with your light up. The robed ones can throw a good deal farther than you can see.'],
      ['The small ones squeal before they bite. The large ones do not trouble.', 'The dead with shields are slow to turn. My brother told me that. He was right, for a while.'],
      ['Potions weigh less than regret. Fill your belt before you go down, not after.'] ] },
    herb: { name: 'Sefa Linn', shop: 'herbalist', lines: [
      ['Red to close a wound, blue to clear the head. Do not mix them. I have seen it done.'],
      ['Moor-lily, bog iron, and a little of what the reeds grow in. Drink quickly, and through the teeth.'],
      ['Three went down before you. Two were careful. Come back up while you still have something left to come back with.'] ] },
    bell: { name: 'Old Maive', shop: 'bellkeeper', lines: [
      ['I rang that bell for forty years. Now it rings, and I sit here and count.', 'There is a stair under the tower. We dug it to find how far down the stones went. We did not find that.'],
      ['Things from below lie about what they are. Bring them to me and I will tell you their names. A name is half a leash.'],
      ['The crypt is never the same twice. My husband made a map. It was correct for one day.'],
      ['Below the first floor there is another. I would not go there yet, child. It is not ready for you, nor you for it.'] ] },
    cutter: { name: 'Tam Rusk', lines: [
      ['Peat burns slow and stinks, but it burns. Mind the edge there, the moor takes a boot and keeps it.'],
      ['Found a hand in the cut last week. Good ring on it. I put it back.'],
      ['When the light goes low, look for barrels. The old sextons hid things in barrels. Mostly nothing. Sometimes a rat the size of my dog.'] ] }
  };

  const seg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = VM.clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };
  const road = (x, y) => { let d = 1e9; for (let i = 0; i < ROADS.length; i++) for (let k = 1; k < ROADS[i].length; k++) d = Math.min(d, seg(x, y, ROADS[i][k - 1], ROADS[i][k]) + (i < 2 ? 0 : .5)); return d; };
  const plaza = (x, y) => Math.min(Math.hypot((x - 23.4) * .8, y - 21.6) - 3.1, Math.hypot(x - 23, (y - 12.9) * 1.2) - 1.9);

  /* Smooth noise for ragged edges. */
  function noise(seed) {
    const r = VM.rng(seed), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r();
    const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (a, b) => t[((b & 63) << 6) | (a & 63)]; return VM.lerp(VM.lerp(g(i, j), g(i + 1, j), u), VM.lerp(g(i, j + 1), g(i + 1, j + 1), u), v); };
    return (x, y) => one(x, y) * .55 + one(x * 2.1 + 9, y * 2.1) * .3 + one(x * 4.3, y * 4.3 + 5) * .15;
  }

  function mask() {
    const n = 512, a = new Uint8Array(n * n * 4), z = noise(77), s = (e0, e1, v) => { v = VM.clamp((v - e0) / (e1 - e0), 0, 1); return v * v * (3 - 2 * v); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + .5) / n * N, y = (j + .5) / n * N, q = z(x * .9, y * .9) - .5, d = road(x, y) + q * 1.7, p = plaza(x, y) + q * 2.2; let mud = 1 - s(.75, 1.75, d), cob = 1 - s(-.3, .5, p);
      let shade = 0; for (const h of HOUSES) { const dx = Math.abs(x - h.x) - h.w / 2, dy = Math.abs(y - h.y) - h.h / 2, e = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); mud = Math.max(mud, (1 - s(.1, 1.1, e + q * 1.4)) * .9); shade = Math.max(shade, 1 - s(0, .9, e)); }
      const wet = s(.56, .68, z(x * .55 + 20, y * .55 + 7)) * (.35 + mud * .65), k = (j * n + i) * 4;
      a[k] = mud * 255; a[k + 1] = cob * 255; a[k + 2] = wet * 255; a[k + 3] = shade * 170;
    }
    return { n, a };
  }
  let M = null; VM.paintVillage = () => { M = M || mask(); };   // slow, so it is done while the first screen loads

  VM.makeVillage = () => {
    const w = { place: 'village', level: 0, N, cell: new Uint8Array(N * N).fill(1), solid: new Uint8Array(N * N), rooms: [], props: [], foes: null, shots: [], drops: [], lights: [], deco: [], smokes: [], people: [], seen: new Uint8Array(N * N).fill(1), start: { x: 23.2, y: 25.4, dir: -1.5 }, up: null, down: { x: 23, y: 12.35, dir: 1.57 }, downLabel: 'Down into the crypt', upLabel: '', mask: M = M || mask() };
    const R = VM.rng(7341), at = (x, y) => Math.floor(y) * N + Math.floor(x), solid = (x, y) => { w.solid[at(x, y)] = 1; }, pick = a => a[Math.floor(R() * a.length)];
    const put = (k, x, y, o) => { w.deco.push(Object.assign({ s: 'village', k, x, y }, o)); if (o && o.solid) solid(x, y); return w.deco[w.deco.length - 1]; };
    const light = (x, y, z, color, r, o) => w.lights.push(Object.assign({ x, y, z, color, r, flicker: 1 }, o));

    for (const h of HOUSES) {
      w.deco.push({ s: 'houses', k: h.k + '_0', x: h.x, y: h.y, fade: h.tall + 1.5, fadeW: (h.w + h.h) / 2, cast: [h.r, h.ch], house: true });
      for (let y = Math.round(h.y - h.h / 2); y < Math.round(h.y + h.h / 2); y++) for (let x = Math.round(h.x - h.w / 2); x < Math.round(h.x + h.w / 2); x++) w.cell[y * N + x] = 2;
    }
    /* fires, lamps and lit doors */
    for (const s of [-1, 1]) light(23 + s * 1.45, 11.95, 1.95, FIRE, 6, { flame: 30, flameZ: 1.7 });
    light(26.6, 24.6, .7, FIRE, 9.5, { flame: 124, flameZ: .02, i: 1.35 }); w.fire = { x: 26.6, y: 24.6 }; w.smokes.push({ x: 26.6, y: 24.6, z: .9, s: 1.4, smoke: .12 }); solid(26.6, 24.6);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + .3; put(k % 2 ? 'rock_0' : 'rock2_0', 26.6 + Math.cos(a) * .52, 24.6 + Math.sin(a) * .52, { scale: .34 }); }
    put('logs_0', 24.3, 25.0, { solid: 1 }); put('logs_1', 26.2, 22.4, { solid: 1 });
    light(34.4, 19.2, 1, FIRE, 7, { i: 1.2 }); w.smokes.push({ x: 32.4, y: 15.6, z: 5.2, s: 0, smoke: .16 });
    light(15.6, 21, 1.9, WARM, 6.5); light(14.4, 31.2, 1.7, [.75, .8, .4], 4.6); light(39.8, 20.5, 1.7, WARM, 4.4); light(36.4, 30.3, 1.7, WARM, 4.4);
    for (const [x, y] of [[21.2, 16.6], [19.2, 23.9], [25.2, 30.8], [21.6, 39], [34, 23.9]]) { put('post_0', x, y, { cast: [.09, 2.4], solid: 1 }); light(x + .3, y, 2.05, WARM, 6.2); }
    for (const [x, y, z] of [[12.4, 17, 6.4], [13.4, 28, 5], [35.8, 27.2, 4.6], [17.6, 34.6, 4.6]]) w.smokes.push({ x, y, z, s: 0, smoke: .08 });

    /* the square and the yards */
    put('well_0', 20.6, 20, { cast: [.6, 1.1] }); for (const [a, b] of [[20, 19], [20, 20], [21, 20], [21, 19]]) w.solid[b * N + a] = 1;
    put('anvil_0', 33.4, 20.2, { solid: 1, cast: [.3, .8] }); put('tub_0', 35.5, 20.4, { solid: 1 }); put('crates_0', 36.4, 17.4, { solid: 1 }); put('crates_1', 19.6, 18.2, { solid: 1 }); put('crates_0', 11.2, 21.3, { solid: 1 }); put('tub_0', 17.2, 29.6, { solid: 1 });
    put('cart_0', 18, 26, { solid: 1 }); solid(18.9, 26); solid(17.2, 26); put('cart_1', 32.4, 25.8, { solid: 1 }); solid(32.4, 26.7);
    put('logs_0', 39.6, 30.6, { solid: 1 }); put('logs_1', 14.8, 34.6, { solid: 1 }); put('planks_0', 29.8, 18.3, { solid: 1 }); put('planks_1', 42.4, 19.6, { solid: 1 });
    put('gibbet_0', 27.4, 11.4, { solid: 1, cast: [.12, 3.4], fade: 2.5, fadeW: .8 });
    for (const [k, x, y] of [['grave_0', 17.4, 8.6], ['grave2_1', 15.7, 9.2], ['grave3_0', 13.8, 8.2], ['grave_1', 12, 9.6], ['grave2_0', 16.4, 6.5], ['grave3_1', 14.4, 6.2], ['grave_0', 18.6, 12.7], ['grave2_0', 14.2, 12.8], ['grave_1', 11.6, 12.9], ['grave3_0', 29, 8]]) put(k, x, y, { solid: 1, cast: [.22, .8] });
    const fence = (x0, y0, n, along) => { for (let i = 0; i < n; i++) { const x = x0 + (along ? 0 : i * 1.9), y = y0 + (along ? i * 1.9 : 0); put(pick(['fence', 'fence2']) + (along ? '_1' : '_0'), x, y); for (let q = -.9; q <= .9; q += .45) solid(x + (along ? 0 : q), y + (along ? q : 0)); } };
    fence(10.4, 14, 3, 0); fence(9, 6.4, 4, 1); fence(34.6, 33, 3, 1); fence(9.6, 33.2, 2, 0); fence(39, 24.6, 1, 0); fence(18.6, 40.4, 2, 0); fence(26.4, 40.4, 3, 0);

    /* rocks, reeds and grass, kept off the roads */
    const clear = (x, y, m) => road(x, y) > m && plaza(x, y) > .4 && HOUSES.every(h => Math.abs(x - h.x) > h.w / 2 + m * .6 || Math.abs(y - h.y) > h.h / 2 + m * .6) && Math.hypot(x - 26.6, y - 24.6) > 2;
    const z = noise(501);
    /* the wood closes in around the village; anything beyond the trees is dark */
    const trees = []; const edge = (x, y) => Math.min(x, y, N - x, N - y) - z(x * .4, y * .4) * 5;
    for (let i = 0; i < 2600 && trees.length < 190; i++) {
      const x = 1 + R() * (N - 2), y = 1 + R() * (N - 2), e = edge(x, y), lone = R() < .02; if (!(e < 3.4 || lone) || !clear(x, y, e < 3.4 ? 1.7 : 2.6)) continue; if (trees.some(t => Math.hypot(t.x - x, t.y - y) < (e < 1.5 ? 1.35 : 1.9))) continue;
      const near = x + y > N * 1.35, k = pick(['tree', 'tree2', 'tree3', 'pine', 'pine2', 'pine3', 'pine', 'pine2']) + '_0', t = { s: 'woods', k, x, y, scale: .8 + R() * .3, cast: e > 1.2 ? [.24, 3.5] : null, fade: 4, fadeW: 1.5 }; trees.push(t); w.deco.push(t); solid(x, y); if (near) t.fade = 5;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 3 || y < 3 || x >= N - 3 || y >= N - 3) w.solid[y * N + x] = 1;
    for (let i = 0; i < 1500; i++) { const x = 2 + R() * (N - 4), y = 2 + R() * (N - 4); if (z(x * .7, y * .7) < .47 || !clear(x, y, 1.25)) continue; put(pick(['tuft_0', 'tuft2_0', 'tuft3_0']), x, y, { scale: .7 + R() * .6 }); }
    for (const [cx, cy, n] of [[10, 25.6, 16], [36, 28.6, 14], [11.4, 36.8, 12], [8, 18.6, 8]]) for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 2; if (clear(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.2)) put('reed_0', cx + Math.cos(a) * r, cy + Math.sin(a) * r, { scale: .8 + R() * .4 }); }
    for (let i = 0; i < 26; i++) { const x = 5 + R() * (N - 10), y = 5 + R() * (N - 10); if (clear(x, y, 1.6)) put(pick(['rock_0', 'rock2_0']), x, y, { scale: .5 + R() * .7, solid: 1 }); }
    /* nobody should be able to lock the hero in: the square and the doors stay open */
    for (const [x, y] of [[23, 12.35], [23, 13.3], [23.2, 25.4], [15.6, 21.3], [14.4, 31.4], [31.2, 20.6]]) w.solid[at(x, y)] = 0;

    const who = (k, x, y, dir, state, extra) => { const p = Object.assign({ k, x, y, dir, state, phase: R(), seed: R() * 10, home: { x, y, dir }, wait: 2 + R() * 4 }, FOLK[k], extra); p.onTalk = talk; w.people.push(p); };
    who('smith', 32.75, 20.35, -.2, 'work'); who('keep', 17, 21.6, 1.1, 'idle'); who('herb', 16.2, 31.8, .5, 'idle', { beat: [[16.2, 31.8], [17.4, 31.1], [14.9, 32.2]] }); who('bell', 20.9, 13.2, .9, 'idle');
    who('cutter', 26, 29.9, 1.2, 'idle', { beat: [[26, 29.9], [23.4, 27.4], [22.8, 33.2], [25, 23], [32.4, 22.2]] });

    w.surface = (x, y) => { const m = w.mask, k = (Math.floor(y / N * m.n) * m.n + Math.floor(x / N * m.n)) * 4; return m.a[k + 1] > 128 ? 'stone' : m.a[k + 2] > 170 ? 'water' : 'mud'; };
    w.update = dt => { const h = VM.hero; for (const p of w.people) live(p, h, dt); };
    return w;
  };

  const turn = (p, a, k) => { const d = ((a - p.dir) % TAU + TAU * 1.5) % TAU - Math.PI; p.dir += d * Math.min(1, k); return Math.abs(d); };
  function live(p, h, dt) {
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (p.talk) { p.state = 'idle'; p.phase = (p.phase + dt * .3) % 1; turn(p, Math.atan2(h.y - p.y, h.x - p.x), dt * 6); if (!VM.ui.talking && d > 2.2) p.talk = 0; return; }
    if (p.k === 'smith') {
      if (p.state !== 'work') { p.phase = (p.phase + dt * .3) % 1; if ((p.wait -= dt) < 0) { p.state = 'work'; p.phase = 0; p.blows = 5 + Math.floor(Math.random() * 6); } }
      if (p.state === 'work') { turn(p, p.home.dir, dt * 5); const was = p.phase; p.phase += dt / 1.25; if (was < .64 && p.phase >= .64) VM.emit('hammer', { x: 33.4, y: 20.2, z: .85 }); if (p.phase >= 1) { p.phase -= 1; if (--p.blows <= 0) { p.state = 'idle'; p.wait = 3 + Math.random() * 4; } } }
      return;
    }
    if (p.path && p.path.length) {
      const n = p.path[0], q = Math.hypot(n.x - p.x, n.y - p.y); if (q < .08) { p.path.shift(); return; }
      const a = Math.atan2(n.y - p.y, n.x - p.x), off = turn(p, a, dt * 7); if (d < .8 && Math.cos(Math.atan2(h.y - p.y, h.x - p.x) - a) > .2) { p.state = 'idle'; return; }
      if (off < 1) { const v = Math.min(q, dt * 1.05); p.x += (n.x - p.x) / q * v; p.y += (n.y - p.y) / q * v; p.phase = (p.phase + v / 1.2) % 1; p.state = 'walk'; } return;
    }
    if (p.state === 'walk') { p.state = 'idle'; p.wait = 4 + Math.random() * 8; }
    p.phase = (p.phase + dt * .3) % 1; if (d < 2.6) turn(p, Math.atan2(h.y - p.y, h.x - p.x), dt * 3); else if (!p.beat) turn(p, p.home.dir, dt * 2);
    if (p.beat && d > 2 && (p.wait -= dt) < 0) { p.at = ((p.at || 0) + 1 + Math.floor(Math.random() * (p.beat.length - 1))) % p.beat.length; const b = p.beat[p.at]; p.path = VM.path(p.x, p.y, b[0], b[1]); p.wait = 6; }
  }

  function talk(p) {
    p.said = ((p.said ?? -1) + 1) % p.lines.length; const choices = [];
    if (p.shop) choices.push({ label: { smith: 'Show me your work', herbalist: 'What have you brewed?', bellkeeper: 'Look at what I found' }[p.shop], fn: () => VM.ui.shop(p.shop, p.name) });
    choices.push({ label: 'Tell me more', fn: () => talk(p) }, { label: 'Goodbye' }); VM.ui.talk({ name: p.name, lines: p.lines[p.said], choices });
  }
})();
