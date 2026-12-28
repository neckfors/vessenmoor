/* Scares and the Sexton. The crypt lists its traps in w.traps and the bell room in w.boss; this file springs them.
 * Loaded after foes.js. Nothing here runs while a scene holds the world, so a scripted entrance picks up after it. */
(function () {
  'use strict';
  const VM = window.VM, F = VM.foes, TAU = Math.PI * 2;
  const REST = 25, WAKE = 6.5, SLAM = 1.9, RING = 4.2, MOB = 5;
  const RED = { red: 0.35, dark: 0.25 };
  const R = Math.random, rnd = (a, b) => a + (b - a) * R();
  let world = null, queue = [], rest = 8, last = '', look = 0, wave = null, boss = null;

  const later = (t, go) => { queue.push({ t, go }); };
  const alive = f => f.state !== 'dead';
  const quiet = () => { if (VM.mood === RED) VM.mood = null; };
  const spark = (x, y, z, c, r, i, life) => { const X = VM.fx; if (X && X.lights) X.lights.push({ x, y, z, c, r, i, life, max: life }); };
  const mark = (kind, x, y, r, grow, glow, a, k) => {
    const X = VM.fx; if (!X || !X.marks) return;
    X.marks.push({ kind, x, y, r: grow ? r * 0.35 : r, full: r, grow, rot: rnd(0, TAU), a, t: 0, glow, k, scale: r / 0.8 });
  };
  const burst = (k, x, y, z) => VM.emit('burst', { k, x, y, z: z || 0.1 });
  const scare = (x, y) => VM.emit('ambush', { x, y });

  /* ---------- putting foes into a running level ---------- */
  function put(def, x, y) {
    const s = F.freeSpot(x === undefined ? def.x : x, y === undefined ? def.y : y); if (!s) return null;
    const f = F.spawn(Object.assign({}, def, { x: s.x, y: s.y }), world.level); world.foes.push(f); return f;
  }
  /* Gets up off the floor. A sleeper of the crypt is worth its full price; one the bell called is not. */
  function climb(f, whole) {
    const xp = f.xp; F.stand(f); if (whole) { f.life = f.max; f.xp = xp; f.raised = false; }
  }
  function lying(def) { const f = put(def); if (f) { f.state = 'dead'; f.t = 1; f.life = 0; f.fellAt = 1e9; } return f; }
  /* A place the hero has already walked past: some steps back towards the stairs. */
  function behind(h, n) {
    const s = world.start, p = s && VM.path(h.x, h.y, s.x, s.y); if (!p || p.length < 4) return null;
    return p[Math.min(n, p.length - 1)];
  }

  /* ---------- scares ---------- */
  const spring = {
    bones(t) { t.foes.forEach((d, i) => { const f = lying(d); if (f) later(i * rnd(0.5, 0.9), () => { burst('dust', f.x, f.y); climb(f, true); }); }); scare(t.x, t.y); },
    coffin(t) { spring.bones(t); },
    drop(t, h) {
      t.foes.forEach((d, i) => later(i * 0.35, () => {
        const bx = h.x - Math.cos(h.dir) * 2.2, by = h.y - Math.sin(h.dir) * 2.2, back = VM.free(bx, by) && VM.sight(h.x, h.y, bx, by);
        const f = back ? put(d, bx + rnd(-0.4, 0.4), by + rnd(-0.4, 0.4)) : put(d); if (!f) return;
        burst('dust', f.x, f.y); f.dir = Math.atan2(h.y - f.y, h.x - f.x); F.rouse(f); f.cool = 0.8; f.state = 'hit'; f.t = 0;
        if (!i) scare(f.x, f.y);
      }));
    },
    snuff(t, h) {
      const l = world.lights[t.light]; if (!l) return;
      const p = world.props.find(q => q.on && Math.hypot(q.x - l.x, q.y - l.y) < 0.6), full = l.i === undefined ? 1 : l.i;
      [0.2, 0.9, 0.3, 0.7, 0.001].forEach((v, i) => later(i * 0.09, () => { l.i = v * full; }));
      later(0.4, () => { l.i = 0.001; if (p) p.on = false; burst('dust', l.x, l.y, l.z); scare(l.x, l.y); });
      if (t.foes.length) later(2.2, () => {
        const at = behind(h, 7);
        t.foes.forEach(d => { const f = at ? put(d, at.x + rnd(-0.5, 0.5), at.y + rnd(-0.5, 0.5)) : put(d); if (f) F.rouse(f); });
      });
    },
    eyes(t) { const f = put(t.foes[0]); if (f) { f.mind = 'stare'; f.phT = 1.7; scare(f.x, f.y); } },
    drag(t, h) {
      let x = t.x, y = t.y; const a = Math.atan2(y - h.y, x - h.x) + rnd(-0.25, 0.25), ux = Math.cos(a), uy = Math.sin(a);
      scare(x, y);
      for (let i = 0; i < 9; i++) {
        const nx = x + ux * 0.38, ny = y + uy * 0.38; if (!VM.free(nx, ny)) break; x = nx; y = ny;
        later(i * 0.2, () => { mark('blood', nx, ny, rnd(0.2, 0.34), 0, 0, 0.9, 'blood_0'); if (i % 2) burst('dust', nx, ny); VM.emit('step', { surface: 'stone', who: 'risen', x: nx, y: ny }); });
      }
    }
  };
  function director(h, dt) {
    rest -= dt; if (rest > 0 || (look -= dt) > 0) return; look = 0.12;
    const l = world.traps; if (!l || h.state === 'dead' || (boss && boss.up && alive(boss) && boss.d < 14)) return;
    for (let i = 0; i < l.length; i++) {
      const t = l[i]; if (t.k === last && !t.safe) continue;
      if (Math.hypot(t.x - h.x, t.y - h.y) > t.r || !VM.sight(h.x, h.y, t.x, t.y)) continue;
      l.splice(i, 1); last = t.k; rest = REST; spring[t.k](t, h); return;
    }
  }

  /* ---------- the Sexton ---------- */
  function wake(f) {
    if (f.up) return; f.up = true; boss = f; f.act = null; f.slams = 0; f.nextSlam = 2.2; f.nextToll = 9; f.rage = false;
    F.rouse(f); VM.emit('boss', { foe: f, phase: 'wake' }); f.cool = 1.4;
    const b = world.boss; if (!b) return;
    later(0.05, () => { if (alive(f)) burst('slam', f.x + Math.cos(f.dir) * 0.9, f.y + Math.sin(f.dir) * 0.9, 0); });
    b.ring.forEach((n, i) => later(0.2 + i * 0.18, () => light(n, 1)));
    const l = world.foes.filter(o => o.lies);
    l.forEach((o, i) => later(0.8 + i * 0.9, () => { if (o.lies && alive(f)) climb(o, true); }));
  }
  function light(n, i) {
    const l = world.lights[n]; if (!l) return; l.i = i;
    if (i > 0.1) spark(l.x, l.y, l.z, [1, 0.6, 0.25], 3.5, 2, 0.35);
  }
  function begin(f, k, dur, x, y) {
    f.state = 'attack'; f.t = 0; f.hitDone = true; f.blow = 'slam'; f.rate = 1; f.guard = false; f.tilt = 0;
    f.act = { k, t: 0, dur, x, y, shown: false, done: false }; VM.emit('foeAttack', { foe: f, blow: k });
  }
  function slamLands(f, a, h) {
    const C = VM.combat, dx = h.x - a.x, dy = h.y - a.y, d = Math.hypot(dx, dy), raw = rnd(f.dmg[0], f.dmg[1]);
    burst('slam', a.x, a.y, 0); F.noise(a.x, a.y, 10, 0.6);
    let hit = false;
    if (h.state !== 'dead' && d < SLAM && VM.sight(f.x, f.y, h.x, h.y)) { hit = true; C.hurtHero(raw * 1.4, 'phys', f); C.shove(h, dx, dy, 1.6); }
    wave = { x: a.x, y: a.y, r: SLAM * 0.6, hit, raw: raw * 0.4, f };
  }
  /* The crack runs on over the floor, weaker, and catches whoever only just stepped aside. */
  function ripple(h, dt) {
    const v = wave; if (!v) return; v.r += dt * 6; const d = Math.hypot(h.x - v.x, h.y - v.y);
    if (!v.hit && h.state !== 'dead' && Math.abs(d - v.r) < 0.3 && d > 1) { v.hit = true; if (VM.sight(v.x, v.y, h.x, h.y)) VM.combat.hurtHero(v.raw, 'phys', v.f); }
    if (v.r > RING) wave = null;
  }
  function call(f) {
    VM.emit('toll', { x: f.x, y: f.y, power: 0.8 }); if (VM.fx) VM.fx.wave = { x: f.x, y: f.y, t: 0, power: 0.7 };
    const b = world.boss, room = F.roomOf(f), l = world.foes;
    let live = 0; for (const o of l) if (o !== f && (alive(o) || o.rising) && Math.hypot(o.x - f.x, o.y - f.y) < 12) live++;
    for (let i = 0; i < 3 && live < MOB; i++, live++) {
      let o = null;
      if (b && b.toll.length) o = lying(b.toll.shift());
      else if (room) o = l.find(q => q.state === 'dead' && q.k === 'risen' && !q.champ && !q.raised && !q.rising && q.t >= 1 && F.inRoom(q, room));
      if (!o) break;
      o.raised = true; o.called = true; later(0.25 + i * 0.4, () => { if (alive(f) && o.state === 'dead') { burst('dust', o.x, o.y); climb(o, false); } });
    }
  }
  function acting(f, h, dt) {
    const a = f.act; a.t += dt * (f.slow > 0 ? 0.75 : 1); const u = a.t / a.dur;
    if (a.k === 'slam') {
      if (a.t < 0.35) { F.faceHero(f, h, dt, 6); a.x = f.x + Math.cos(f.dir) * 0.9; a.y = f.y + Math.sin(f.dir) * 0.9; }
      else if (!a.shown) { a.shown = true; mark('crack', a.x, a.y, SLAM, a.dur - 0.35, 0.8, 0.45); spark(a.x, a.y, 0.4, [1, 0.35, 0.12], 3, 1.6, a.dur); }
    }
    if (u < 1) { f.t = u < 0.85 ? u / 0.85 * 0.3 : 0.3 + (u - 0.85); return; }   // hangs at the top, then falls
    if (!a.done) { a.done = true; f.t = 0.45; if (a.k === 'slam') slamLands(f, a, h); else call(f); }
    f.t += dt * 0.7; if (f.t < 0.8) return;
    f.state = 'idle'; f.t = 0; f.blow = ''; f.act = null; f.cool = Math.max(f.cool, 0.5);
    /* In his rage one blow brings two more, each a step nearer. */
    if (a.k === 'slam' && f.rage && f.slams > 0) { f.slams--; f.nextSlam = 0.12; } else if (a.k === 'slam') { f.nextSlam = f.rage ? rnd(3, 4.5) : rnd(4.5, 6.5); f.cool = 1; }
  }
  function rage(f) {
    f.rage = true; VM.emit('boss', { foe: f, phase: 'rage' }); f.nextSlam = 0.8; f.slams = 2; f.nextToll = Math.min(f.nextToll, 5); f.speed *= 1.15;
    if (!VM.mood) VM.mood = RED;
    const b = world.boss; if (b) b.ring.forEach((n, i) => { if (i % 2) later(i * 0.1, () => light(n, 0.001)); });
  }
  /* True when he has done his own thing this frame; false leaves the walking and the plain swing to foes.js. */
  function sexton(f, h, dt) {
    if (!f.up) {
      F.halt(f); f.t += dt * 0.5;
      const room = F.roomOf(f);
      if (h.state !== 'dead' && f.sees && f.d < WAKE && (!room || F.inRoom(h, room) || f.d < 4)) wake(f);
      return true;
    }
    if (f.act && f.state !== 'attack') f.act = null;
    if (f.act) { acting(f, h, dt); return true; }
    if (h.state === 'dead') { quiet(); return false; }
    f.slamCool = 9; f.nextSlam -= dt; f.nextToll -= dt;   // foes.js keeps a plain slam of its own; not wanted here
    if (f.state === 'attack') return false;
    if (!f.rage && f.life < f.max * 0.4) rage(f);
    const b = world.boss;
    if (b && f.d > 5 && Math.hypot(f.x - b.x, f.y - b.y) > 14) { F.lose(f); f.wx = b.x; f.wy = b.y + 2.4; quiet(); return true; }
    if (!f.sees) return false;
    if (f.nextToll <= 0) { f.nextToll = f.rage ? rnd(11, 14) : rnd(14, 18); begin(f, 'toll', 1.2, f.x, f.y); return true; }
    if (f.nextSlam <= 0 && f.d < 2.7) { if (f.rage && f.slams <= 0 && f.nextSlam < -0.01 && R() < 0.5) f.slams = 2; begin(f, 'slam', f.rage ? 0.85 : 1.05, f.x, f.y); return true; }
    return false;
  }
  function falls(f) {
    quiet(); wave = null; f.act = null; queue = [];
    VM.emit('boss', { foe: f, phase: 'dead' });
    const l = world.foes; let n = 0;
    for (const o of l) {
      if (o === f) continue;
      if (o.rising) { o.rising = false; o.t = 1; o.raised = true; continue; }
      if (o.called && o.raised && alive(o)) later(0.5 + n++ * 0.35, () => { if (alive(o)) { o.life = 1; VM.combat.hurtFoe(o, 2, 'phys', f, true); } });
    }
    const b = world.boss; if (b) b.ring.forEach((k, i) => later(1.2 + i * 0.15, () => light(k, 1)));
    if (!world.cleared) { world.cleared = true; VM.emit('cleared', { level: world.level }); }
  }
  VM.bosses.sexton = { wake, think: sexton };
  VM.on('kill', e => { if (VM.bosses[e.foe.champ] && world === VM.world) falls(e.foe); });
  VM.on('heroDead', quiet);

  function update(dt) {
    const h = VM.hero;
    if (VM.world !== world) { world = VM.world; queue = []; wave = null; rest = 8; quiet(); boss = null; }
    if (world.place !== 'crypt') return;
    for (let i = 0; i < queue.length; i++) { const q = queue[i]; if ((q.t -= dt) <= 0) { queue.splice(i--, 1); q.go(); } }
    ripple(h, dt); director(h, dt); if (VM.below) VM.below.update(dt, h);
    if (VM.mood === RED && (!boss || boss.d > 16)) quiet();
  }
  /* For the levels below: `scares` takes more kinds, the rest are the tools they are built from. */
  VM.dread = { update, wake, sexton, scares: spring, spring: (k, t) => spring[k](t, VM.hero), RED, quiet, begin, light, later, alive, spark, mark, burst, scare, put, climb, lying, behind, setBoss: f => { boss = f; } };
})();
