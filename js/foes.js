/* Vessenmoor - the dead under the bell tower: what they are, what they notice, how they come for you.
 * foe.state/t is only the animation. foe.mind is what it wants: sleep, idle, pray, stare, hunt, search, feed.
 * Scares and the Sexton live in dread.js; without that file he fights like any other warden. */
(function () {
  'use strict';
  const VM = window.VM;
  const TAU = Math.PI * 2, BODY = 0.25, SIM = 22, HIT_AT = 0.45;
  let R = VM.rng(90210), nextId = 1, budget = 0, blows = 0, darts = 0;

  /* heavy: slower wind-up. reel: how long a hit holds it. low: runs close to the ground. floats: no steps, strikes from afar. shoves: metres a hit throws you.
   * The deeper kinds are added by foes2.js, with land(f, h) or arc where a blow differs. */
  const KINDS = {
    risen: { name: 'Risen', life: 14, dmg: [3, 5], armour: 6, toHit: 60, xp: 14, speed: 1.55, reach: 1.15, size: 0.3,
      res: { fire: 0, frost: 20, spark: 0 }, stagger: 0.16, heavy: 0.8, reel: 0.4 },
    warden: { name: 'Warden', life: 27, dmg: [5, 9], armour: 16, toHit: 70, xp: 30, speed: 1.2, reach: 1.3, size: 0.36,
      res: { fire: 10, frost: 20, spark: -15 }, stagger: 0.32, heavy: 0.72, reel: 0.48, shoves: 1.1, stout: true },
    gnawer: { name: 'Gnawer', life: 11, dmg: [2, 5], armour: 4, toHit: 66, xp: 16, speed: 4.7, reach: 1.0, size: 0.32,
      res: { fire: -15, frost: 0, spark: 0 }, stagger: 0.14, reel: 0.28, low: true },
    cantor: { name: 'Cantor', life: 15, dmg: [3, 7], armour: 4, toHit: 72, xp: 28, speed: 1.9, reach: 9, size: 0.3,
      res: { fire: 0, frost: 30, spark: 10 }, stagger: 0.12, reel: 0.4, floats: true }
  };
  /* The ones with a fight of their own: champ -> { wake(f), think(f, h, dt) }. Filled by dread.js and foes2.js. */
  const bosses = VM.bosses = {};
  /* How strong the dead of a level are; not the same as its number. */
  const depth = l => VM.levels && VM.levels[l] ? VM.levels[l].danger : l || 1;
  const TRAITS = {
    fast: { tint: [1.0, 0.86, 0.55], scale: 1.1 },
    burning: { tint: [1.35, 0.62, 0.38], scale: 1.15 },
    drains: { tint: [0.72, 0.55, 1.2], scale: 1.15 },
    summons: { tint: [0.6, 1.05, 0.75], scale: 1.18 }
  };
  const TRAIT_KEYS = Object.keys(TRAITS);
  const NAMES = ['Osk the Unpaid', 'Long Berrit', 'Hob Under-Stair', 'Widow Carrow', 'Tam Half-Buried', 'The Tithe Man',
    'Grey Annet', 'Pell the Late', 'Corder', 'The Second Digger'];

  const rnd = (a, b) => a + (b - a) * R();
  const turn = (a, b, m) => {
    let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
    return a + (d > m ? m : d < -m ? -m : d);
  };
  const angle = (a, b) => { let d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; };

  /* Nearest standable point, so a sloppy placement never leaves a body in a wall. */
  function freeSpot(x, y, from) {
    if (VM.free(x, y, BODY)) return { x, y };
    for (let r = 0.25; r < 4; r += 0.25) for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (VM.free(px, py, BODY) && (!from || VM.sight(from.x, from.y, px, py))) return { x: px, y: py };
    }
    return null;
  }

  function spawn(def, level) {
    const K = KINDS[def.k] || KINDS.risen, k = KINDS[def.k] ? def.k : 'risen';
    let trait = null, sexton = false; const own = !!K.boss; level = depth(level);   // own: a boss drawn and measured as itself
    if (def.champ && !own) {
      sexton = def.champ === 'sexton' || def.trait === 'sexton';
      const want = def.trait || def.champ;
      trait = sexton ? null : TRAITS[want] ? want : TRAIT_KEYS[Math.floor(R() * TRAIT_KEYS.length)];
    }
    const lv = Math.max(1, (level || 1) + (trait || sexton || own ? 1 : 0)), up = lv - 1;
    const lifeMul = sexton ? 2.6 : trait ? 1.9 : 1, dmgMul = (sexton ? 1.05 : trait ? 1.15 : 1) * (1 + up * 0.13);
    const life = Math.round(K.life * (1 + up * 0.2) * lifeMul * rnd(0.88, 1.12));
    const f = {
      id: nextId++, k, name: def.name || (sexton ? 'The Sexton' : trait ? NAMES[Math.floor(R() * NAMES.length)] : K.name),
      champ: own ? k : sexton ? 'sexton' : trait, x: def.x, y: def.y, dir: def.dir === undefined ? rnd(0.2, 1.4) : def.dir,
      state: 'idle', t: rnd(0, 2), life, max: life, level: lv,
      scale: sexton ? 1.45 : trait ? TRAITS[trait].scale : own ? 1 : rnd(0.96, 1.05),
      tint: sexton ? [1.1, 0.82, 0.6] : trait ? TRAITS[trait].tint : null,
      armour: K.armour + up * 5, toHit: K.toHit + up * 5,
      dmg: [Math.max(1, Math.round(K.dmg[0] * dmgMul)), Math.max(2, Math.round(K.dmg[1] * dmgMul))],
      xp: Math.round(K.xp * (1 + up * 0.35) * (sexton ? 6 : trait ? 3.2 : 1)),
      speed: K.speed * (trait === 'fast' ? 1.4 : sexton ? 1.12 : 1) * rnd(0.93, 1.07), reach: K.reach * (sexton ? 1.3 : 1),
      size: K.size * (sexton ? 1.35 : 1), res: K.res, stagger: sexton ? 0.5 : trait ? K.stagger * 1.5 : K.stagger, slow: 0, alert: 0, tilt: 0, guard: false,
      mind: def.asleep ? 'sleep' : 'idle', asleep: !!def.asleep, homeX: def.x, homeY: def.y, lastX: def.x, lastY: def.y,
      seenT: 0, sees: false, lookT: 0, wakeIn: 0, ph: '', phT: 0, cool: 0, slamCool: 0, blow: '', hitDone: false, rate: 1,
      path: null, pathN: 0, pathT: 0, goalX: 0, goalY: 0, clearT: 0, direct: false, stuck: 0,
      side: nextId % 2 ? 1 : -1, packA: 0, wx: 0, wy: 0, waitT: 0, px: 0, py: 0, hurtT: -9, raised: false, raiseUsed: false,
      ritual: null, rising: false, called: false, balked: false, broke: false, slot: 0, ward: null, wardT: 0, gaze: undefined, gazeT: 0, up: false, lies: false, preach: !!def.preach, stepT: 0, pushX: 0, pushY: 0, burnT: 0, d: 99
    };
    if (def.kneel) { f.mind = 'pray'; f.state = 'kneel'; f.t = 0.3; }
    if (def.feed) { f.mind = 'feed'; f.meal = null; f.phT = 1e9; f.table = true; }
    /* Lying from the start: one is only meat, the other gets up when it is called. */
    if (def.dead || def.lies) { f.state = 'dead'; f.t = 1; f.life = 0; f.fellAt = 1e9; f.lies = !!def.lies; f.raised = !!def.dead; if (def.dead) { f.xp = 0; return f; } }
    if (VM.world && VM.world.cell) {
      const s = freeSpot(f.x, f.y); if (s) { f.x = f.homeX = s.x; f.y = f.homeY = s.y; }
    }
    return f;
  }

  /* ---------- noticing ---------- */
  function rouse(f) {
    if (f.state === 'dead' || f.mind === 'hunt') return;
    const h = VM.hero;
    if (bosses[f.champ] && !f.up) { bosses[f.champ].wake(f); return; }
    f.mind = 'hunt'; f.asleep = false; f.alert = 1; f.wakeIn = 0; f.lastX = h.x; f.lastY = h.y; f.seenT = VM.time;
    f.path = null; f.ph = ''; f.phT = 0; f.cool = Math.max(f.cool, rnd(0.2, 0.7));
    f.packA = Math.atan2(f.y - h.y, f.x - h.x);
    if (f.state === 'feed' || f.state === 'kneel') { f.state = 'idle'; f.t = 0; }
    f.balked = false; f.table = false;
    VM.emit('foeWake', { foe: f });
  }
  /* One sees you and the ones beside it follow, a moment later. They do not pass it on, or the whole crypt would come. */
  function wake(f) {
    if (f.state === 'dead' || f.mind === 'hunt') return;
    rouse(f);
    const boss = !!bosses[f.champ], flock = f.preach || f.mind === 'pray', room = (boss || flock) && roomOf(f), l = VM.world.foes;
    let side = f.side;
    for (let i = 0; i < l.length; i++) {
      const o = l[i]; if (o === f || o.state === 'dead' || o.mind === 'hunt' || o.wakeIn > 0) continue;
      const d = Math.hypot(o.x - f.x, o.y - f.y);
      const with_ = boss ? (room ? inRoom(o, room) : d < 9) : flock && room && (o.preach || o.mind === 'pray') && inRoom(o, room) ? true : d < 5 && VM.sight(f.x, f.y, o.x, o.y);
      if (!with_) continue;
      o.wakeIn = o.mind === 'pray' ? 0.5 + d * 0.28 + rnd(0, 0.4) : (o.asleep ? rnd(0.7, 1.6) : rnd(0.25, 0.8)) * (boss ? 2 : 1);   // the flock gets up one by one
      if (o.k === 'gnawer') o.side = side = -side;
    }
  }
  const inRoom = (o, r) => o.x >= r.x && o.y >= r.y && o.x < r.x + r.w && o.y < r.y + r.h;
  function roomOf(f) { const l = VM.world.rooms; if (l) for (let i = 0; i < l.length; i++) if (inRoom(f, l[i])) return l[i]; return null; }

  function noise(x, y, r, loud = 0.5) {
    const l = VM.world.foes;
    for (let i = 0; i < l.length; i++) {
      const f = l[i]; if (f.state === 'dead' || f.mind === 'hunt') continue;
      const d = Math.hypot(f.x - x, f.y - y); if (d > r || (d > r * 0.5 && !VM.sight(x, y, f.x, f.y))) continue;
      f.alert += loud * (1 - d / r * 0.6) * (f.asleep ? 0.55 : 1);
      if (f.alert >= 1) wake(f);
    }
  }

  function notice(f, dt, h) {
    if (h.state === 'dead') return;
    const light = (h.d && h.d.lightR) || 5, near = f.asleep || f.mind === 'pray' ? light * 0.6 : f.mind === 'feed' ? light * 0.7 : light * 1.1 + 1;
    if (f.d < near && f.sees) {
      const behind = angle(f.dir, Math.atan2(h.y - f.y, h.x - f.x)) > 1.9;
      f.alert += dt * (f.asleep ? 0.3 + 0.8 * (1 - f.d / near) : 0.7 + 2.2 * (1 - f.d / near)) * (behind ? 0.5 : 1);
      if (f.alert >= 1) wake(f);
    } else if (f.alert > 0) f.alert = Math.max(0, f.alert - dt * 0.15);
  }

  /* ---------- walking ---------- */
  function step(f, ux, uy, sp, dt, face) {
    const slow = f.slow > 0 ? 0.6 : 1;
    let vx = ux + f.px, vy = uy + f.py; const n = Math.hypot(vx, vy);
    if (n < 0.05) return halt(f);
    if (n > 1) { vx /= n; vy /= n; }
    const s = sp * slow * dt, ox = f.x, oy = f.y;
    VM.move(f, vx * s, vy * s, BODY);
    const went = Math.hypot(f.x - ox, f.y - oy);
    f.stuck = went < s * 0.25 ? f.stuck + dt : 0;
    if (face === undefined) f.dir = turn(f.dir, Math.atan2(uy, ux), dt * 9); else f.dir = turn(f.dir, face, dt * 9);
    if (f.state !== 'walk') { f.state = 'walk'; f.t = 0; }
    /* stride: metres in one turn of the walk, so feet stay where they are put, backwards too. */
    const stride = KINDS[f.k].stride; if (stride) f.gait = (f.gait || 0) + ((f.x - ox) * Math.cos(f.dir) + (f.y - oy) * Math.sin(f.dir) < 0 ? -went : went) / stride / (f.scale || 1);
    f.stepT -= went;
    if (f.stepT <= 0 && !KINDS[f.k].floats) { f.stepT = f.k === 'gnawer' ? 1.3 : stride ? stride * (f.scale || 1) * (KINDS[f.k].low ? 1 : 0.5) : 0.75; if (f.d < 13) VM.emit('step', { surface: 'stone', who: 'foe', foe: f, x: f.x, y: f.y }); }
  }
  function halt(f) { if (f.state === 'walk') { f.state = 'idle'; f.t = 0; } }

  /* Heads for a point: straight when the way is clear, else along a path. Searches are rationed per frame. */
  function seek(f, tx, ty, sp, dt, face) {
    const T = VM.time;
    let gx = tx, gy = ty;
    if (T >= f.clearT) { f.clearT = T + 0.16 + R() * 0.12; f.direct = VM.clear(f.x, f.y, tx, ty, 0.26); if (f.direct) f.path = null; }
    if (f.stuck > 0.45) { f.stuck = 0; f.direct = false; f.path = null; f.clearT = T + 0.7; f.pathT = 0; f.side = -f.side; }
    if (!f.direct) {
      const moved = Math.abs(tx - f.goalX) + Math.abs(ty - f.goalY) > 1.2;
      if ((!f.path || moved) && T >= f.pathT && budget > 0) {
        budget--;
        const p = VM.path(f.x, f.y, tx, ty, 1600);
        f.goalX = tx; f.goalY = ty; f.pathN = 0; f.pathT = T + (p ? 0.5 : 1.8) + R() * 0.3;
        f.path = p;
      }
      if (!f.path) { halt(f); return false; }
      let w = f.path[f.pathN];
      while (w && Math.abs(w.x - f.x) + Math.abs(w.y - f.y) < 0.3) w = f.path[++f.pathN];
      if (!w) { f.path = null; return true; }
      gx = w.x; gy = w.y;
    }
    const dx = gx - f.x, dy = gy - f.y, d = Math.hypot(dx, dy);
    if (d < 0.12) { halt(f); return true; }
    step(f, dx / d, dy / d, sp, dt, face);
    return true;
  }
  const faceHero = (f, h, dt, sp = 7) => { f.dir = turn(f.dir, Math.atan2(h.y - f.y, h.x - f.x), dt * sp); };

  /* ---------- blows ---------- */
  const limit = () => 2 + (VM.world.level > 3 ? 1 : 0);
  function strike(f, rate, blow) {
    f.state = 'attack'; f.t = 0; f.hitDone = false; f.rate = rate || 1; f.blow = blow || ''; f.tilt = 0; f.guard = false;
    if (!KINDS[f.k].floats) blows++;
    VM.emit('foeAttack', { foe: f, blow: f.blow });
  }
  function land(f, h) {
    const C = VM.combat, K = KINDS[f.k];
    if (f.k === 'cantor') { C.voidBolt(f, h.x, h.y); return; }
    if (h.state === 'dead') return;
    const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy), raw = rnd(f.dmg[0], f.dmg[1]);
    if (f.blow === 'slam') {
      VM.emit('burst', { k: 'slam', x: f.x, y: f.y, z: 0 }); noise(f.x, f.y, 10, 0.6);
      if (d <= 2 && VM.sight(f.x, f.y, h.x, h.y)) { C.hurtHero(raw * 1.5, 'phys', f); C.shove(h, dx, dy, 1.6); }
      return;
    }
    if (d > f.reach + 0.2 || angle(f.dir, Math.atan2(dy, dx)) > (K.arc || 1.05) || !VM.sight(f.x, f.y, h.x, h.y)) { VM.emit('miss', { foe: f }); return; }
    if (R() > VM.rules.hitChance(f.toHit, h.d.armour, f.level, h.level)) { VM.emit('miss', { foe: f }); return; }
    const got = C.hurtHero(raw, 'phys', f);
    if (f.champ === 'burning') C.hurtHero(raw * 0.4, 'fire', f);
    if (f.champ === 'drains') { f.life = Math.min(f.max, f.life + got * 1.5); h.mana = Math.max(0, h.mana - h.d.manaMax * 0.08); }
    if (K.shoves) C.shove(h, dx, dy, f.champ === 'sexton' ? 1.4 : K.shoves);
    if (K.landed) K.landed(f, h);
  }
  function attacking(f, h, dt) {
    /* Slow up, fast down: the same time in all, but one can read it. */
    const low = KINDS[f.k].low, heavy = KINDS[f.k].heavy || 1;
    f.t += dt * f.rate * (f.slow > 0 ? 0.7 : 1) * (f.t < 0.3 ? heavy : f.t < HIT_AT ? 1.8 : 1);
    if (f.t < 0.18) faceHero(f, h, dt, 5);
    if (low && f.t > 0.1 && f.t < HIT_AT && f.d > 0.75) VM.move(f, Math.cos(f.dir) * 3 * dt, Math.sin(f.dir) * 3 * dt, BODY);
    if (!f.hitDone && f.t >= HIT_AT) { f.hitDone = true; land(f, h); }
    if (f.t >= 0.8) { f.state = 'idle'; f.t = 0; f.blow = ''; f.rate = 1; }
  }

  /* ---------- how each kind hunts ---------- */
  const hunt = {
    risen(f, h, dt) {
      f.phT -= dt;
      if (f.ph === 'reel') { halt(f); f.tilt = -f.side * Math.min(1, f.phT * 2); if (f.phT <= 0) f.ph = ''; return; }
      if (f.d > 2.7 || !f.sees) {
        f.tilt = 0;
        if (f.ph !== 'shuffle' && f.ph !== 'pause') { f.ph = 'shuffle'; f.phT = rnd(0.8, 2.4); }
        if (balk(f, h)) { f.ph = 'pause'; f.phT = rnd(0.5, 1.1); }
        if (f.phT <= 0) { const p = f.ph === 'shuffle'; f.ph = p ? 'pause' : 'shuffle'; f.phT = p ? rnd(0.25, 0.7) : rnd(1.3, 3.2); }
        if (f.ph === 'pause') { halt(f); faceHero(f, h, dt, 2); f.tilt = Math.sin(VM.time * 9 + f.id) * 0.25; return; }
        close(f, h, f.speed, dt); return;
      }
      if (f.ph !== 'tilt' && f.ph !== 'lunge') { f.ph = 'tilt'; f.phT = rnd(0.3, 0.65); }
      if (f.ph === 'tilt') {
        halt(f); faceHero(f, h, dt); f.tilt = VM.clamp(f.tilt + f.side * dt * 4, -1, 1);
        if (f.phT <= 0 && f.cool <= 0 && blows < limit()) { f.ph = 'lunge'; f.phT = 1.3; f.tilt = 0; }
        return;
      }
      if (f.d < f.reach * 0.92) { if (blows < limit()) { strike(f, 1); f.cool = rnd(0.5, 1.2); } f.ph = 'tilt'; f.phT = rnd(0.35, 0.8); return; }
      if (f.phT <= 0) { f.ph = 'tilt'; f.phT = rnd(0.3, 0.6); return; }
      seek(f, h.x, h.y, f.speed * 1.75, dt);
    },

    warden(f, h, dt) {
      f.guard = f.sees && f.d < 9;
      if (shield(f, h, dt)) return;
      if (f.champ === 'sexton' && f.sees && f.d < 2.1 && f.slamCool <= 0 && f.cool <= 0) { strike(f, HIT_AT, 'slam'); f.slamCool = rnd(5, 7.5); f.cool = 1; return; }
      if (f.d < f.reach * 0.93 && f.sees) {
        halt(f); faceHero(f, h, dt, 4);
        if (f.cool <= 0 && blows < limit() && angle(f.dir, Math.atan2(h.y - f.y, h.x - f.x)) < 0.5) { strike(f, 0.85); f.cool = rnd(0.9, 1.6); }
        return;
      }
      close(f, h, f.speed * (f.champ === 'sexton' && f.life < f.max * 0.4 ? 1.35 : 1), dt);
    },

    gnawer(f, h, dt) {
      f.phT -= dt;
      const ring = VM.clamp(((h.d && h.d.lightR) || 5) * 0.95, 3.2, 6.2);
      if (!f.ph) { f.ph = 'ring'; f.phT = rnd(0.9, 2.6); }
      if (!f.sees) { f.ph = 'ring'; f.phT = Math.max(f.phT, 0.6); seek(f, f.lastX, f.lastY, f.speed * 0.72, dt); return; }
      if (f.ph === 'dart') {
        if (f.d < 1.45 && blows < limit()) { strike(f, 1); f.ph = 'back'; f.phT = rnd(0.8, 1.4); return; }
        if (f.phT <= 0) { f.ph = 'back'; f.phT = 1; return; }
        if (f.d > 1.1) seek(f, h.x, h.y, f.speed, dt); else { halt(f); faceHero(f, h, dt); }
        return;
      }
      const ax = (f.x - h.x) / (f.d || 1), ay = (f.y - h.y) / (f.d || 1), toHero = Math.atan2(-ay, -ax);
      if (f.ph === 'back') {
        if (f.phT <= 0 || f.d > ring) { f.ph = 'ring'; f.phT = rnd(1.2, 3); return; }
        away(f, ax, ay, f.speed * 0.8, dt); return;
      }
      if (f.phT <= 0) {
        if (f.d < ring + 2 && darts < limit() && blows < limit()) { f.ph = 'dart'; f.phT = 2.4; darts++; return; }
        f.phT = rnd(0.2, 0.6);
      }
      if (f.d > ring + 2.5) { seek(f, h.x, h.y, f.speed * 0.8, dt); return; }
      /* Each half of the pack drifts to its own flank of the line it came from, then paces there. */
      let off = (Math.atan2(ay, ax) - f.packA - f.side * 1.8) % TAU; if (off > Math.PI) off -= TAU; else if (off < -Math.PI) off += TAU;
      const way = Math.abs(off) < 0.35 ? (Math.sin(VM.time * 1.3 + f.id) > 0 ? 1 : -1) * 0.5 : off > 0 ? -1 : 1;
      const pull = VM.clamp((ring - f.d) * 0.9, -1, 1);
      let ux = -ay * way + ax * pull, uy = ax * way + ay * pull; const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n;
      if (!VM.free(f.x + ux * 0.7, f.y + uy * 0.7, BODY)) {
        if (Math.abs(pull) > 0.25 && VM.free(f.x + ax * pull * 0.7, f.y + ay * pull * 0.7, BODY)) { ux = ax * Math.sign(pull); uy = ay * Math.sign(pull); }
        else { f.packA = Math.atan2(ay, ax) - f.side * 1.8; halt(f); faceHero(f, h, dt); return; }
      }
      step(f, ux, uy, f.speed * 0.5, dt, Math.abs(off) < 0.35 ? toHero : undefined);
    },

    cantor(f, h, dt) {
      if (f.ritual) { ritual(f, dt); return; }
      if (!f.sees) { seek(f, f.lastX, f.lastY, f.speed * 0.8, dt); return; }
      if (!f.raiseUsed && f.d > 3.5) {
        const c = corpse(f, 6, true);
        if (c) { f.raiseUsed = true; f.ritual = { foe: c, t: 0 }; f.state = 'attack'; f.t = 0; f.hitDone = true; VM.emit('foeAttack', { foe: f, blow: 'raise' }); return; }
      }
      const ax = (f.x - h.x) / (f.d || 1), ay = (f.y - h.y) / (f.d || 1), toHero = Math.atan2(-ay, -ax);
      if (f.cool <= 0 && f.d < 9.5) { strike(f, 0.9); f.cool = rnd(2.1, 3.3); return; }
      if (f.d < 4.8) away(f, ax, ay, f.speed, dt, toHero);
      else if (f.d > 7) seek(f, h.x, h.y, f.speed * 0.8, dt, toHero);
      else {
        const s = Math.sin(VM.time * 0.7 + f.id * 2) > 0 ? 1 : -1;
        if (VM.free(f.x - ay * s * 0.6, f.y + ax * s * 0.6, BODY)) step(f, -ay * s, ax * s, f.speed * 0.35, dt, toHero);
        else { halt(f); faceHero(f, h, dt); }
      }
    }
  };

  /* Each looks once at the rim of the light before it steps in. */
  function balk(f, h) {
    if (f.balked || !f.sees) return false; const l = (h.d && h.d.lightR) || 5;
    if (f.d > l || f.d < l - 1.4) return false; f.balked = true; return R() < 0.7;
  }
  /* Comes on, but to a free side when another already stands in front. */
  function close(f, h, sp, dt) {
    if (!f.sees || f.d > 6.5 || !f.slot) { seek(f, f.lastX, f.lastY, sp, dt); return; }
    const a = Math.atan2(f.y - h.y, f.x - h.x) + f.slot, r = Math.min(1.9, f.d * 0.8), x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r;
    if (f.d > 1.5 && VM.free(x, y, BODY)) seek(f, x, y, sp, dt); else seek(f, f.lastX, f.lastY, sp, dt);
  }
  function slotFor(f, h) {
    const l = near, a = Math.atan2(f.y - h.y, f.x - h.x); let left = 0, right = 0;
    for (let i = 0; i < l.length; i++) {
      const o = l[i]; if (o === f || o.state === 'dead' || o.mind !== 'hunt' || o.d > f.d || KINDS[o.k].floats) continue;
      let q = (Math.atan2(o.y - h.y, o.x - h.x) - a) % TAU; if (q > Math.PI) q -= TAU; else if (q < -Math.PI) q += TAU;
      if (Math.abs(q) < 0.8) { if (q > 0) left++; else right++; }
    }
    return left + right === 0 ? 0 : (left > right ? -1 : right > left ? 1 : f.side) * Math.min(1.6, 0.7 + 0.35 * (left + right));
  }
  /* A warden puts itself between you and the one that sings, or one that is nearly done for. */
  function shield(f, h, dt) {
    if (f.champ === 'sexton' || !f.sees || f.d < 2.4) return false;
    if (VM.time >= f.wardT) {
      f.wardT = VM.time + 0.5; f.ward = null; let best = 5.5;
      for (let i = 0; i < near.length; i++) {
        const o = near[i]; if (o === f || o.state === 'dead' || o.mind !== 'hunt' || o.k === 'warden' || o.d < 2.5) continue;
        if (o.k !== 'cantor' && o.life > o.max * 0.5) continue;
        const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < best) { best = d; f.ward = o; }
      }
    }
    const o = f.ward; if (!o || o.state === 'dead') return false;
    const x = o.x + (h.x - o.x) / (o.d || 1) * 1.3, y = o.y + (h.y - o.y) / (o.d || 1) * 1.3, face = Math.atan2(h.y - f.y, h.x - f.x);
    if (Math.hypot(x - f.x, y - f.y) > 0.35 && VM.free(x, y, BODY)) seek(f, x, y, f.speed * 1.25, dt, face); else { halt(f); faceHero(f, h, dt, 4); }
    return true;
  }

  /* Backs away, bending along walls instead of pressing into them. */
  function away(f, ax, ay, sp, dt, face) {
    for (let k = 0; k < 5; k++) {
      const a = (k + 1 >> 1) * (k % 2 ? 0.7 : -0.7) * f.side, c = Math.cos(a), s = Math.sin(a), ux = ax * c - ay * s, uy = ax * s + ay * c;
      if (VM.free(f.x + ux * 0.5, f.y + uy * 0.5, BODY)) { step(f, ux, uy, sp, dt, face); return; }
    }
    halt(f); faceHero(f, VM.hero, dt);
  }

  function corpse(f, r, risenOnly) {
    const l = VM.world.foes; let best = null, bd = r;
    for (let i = 0; i < l.length; i++) {
      const o = l[i]; if (o.state !== 'dead' || o.rising || o.t < 1 || o.lies) continue;
      if (risenOnly ? o.k !== 'risen' || o.raised || o.champ : o.eaten) continue;
      const d = Math.hypot(o.x - f.x, o.y - f.y);
      if (d < bd && VM.sight(f.x, f.y, o.x, o.y)) { bd = d; best = o; }
    }
    return best;
  }
  function ritual(f, dt) {
    const r = f.ritual; r.t += dt; f.state = 'attack'; f.t = Math.min(0.44, r.t * 0.22);
    f.dir = turn(f.dir, Math.atan2(r.foe.y - f.y, r.foe.x - f.x), dt * 6);
    if (r.t < 2) return;
    f.ritual = null; f.t = HIT_AT; f.cool = 1.5;
    if (r.foe.state === 'dead' && VM.world.foes.includes(r.foe)) stand(r.foe);
  }
  /* The fall plays backwards (t runs 1 to 0 while state is still 'dead'), then it hunts again. */
  function stand(o) {
    o.rising = true; o.raised = true; o.lies = false; o.fellAt = VM.time; o.dissolve = 0; o.burnt = null; o.t = 1; o.life = Math.max(1, Math.round(o.max * 0.6)); o.xp = Math.round(o.xp * 0.25); o.slow = 0;
    VM.emit('raise', { foe: o });
  }
  function rising(f, dt) {
    f.t -= dt * 0.8; if (f.t > 0) return;
    f.rising = false; f.state = 'idle'; f.t = 0; f.mind = 'idle'; rouse(f); f.cool = 0.6;
  }
  /* Bones that were lying in the dust all along. Used by the summoning champions and by opened tombs. */
  function emerge(x, y, level) {
    const s = freeSpot(x, y, { x, y }); if (!s) return null;
    const f = spawn({ k: 'risen', x: s.x, y: s.y }, level);
    f.state = 'dead'; f.life = 0; VM.world.foes.push(f); const xp = f.xp; stand(f); f.life = Math.round(f.max * 0.75); f.xp = Math.round(xp * 0.4);
    return f;
  }

  /* ---------- between fights ---------- */
  function wander(f, x, y, r) {
    for (let k = 0; k < 6; k++) {
      const a = R() * TAU, d = rnd(0.6, r), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (VM.free(px, py, BODY)) { f.wx = px; f.wy = py; return true; }
    }
    return false;
  }
  function idle(f, dt) {
    f.waitT -= dt; f.tilt *= 0.95; f.guard = false;
    if (f.preach) { halt(f); if (f.home === undefined) f.home = f.dir; f.dir = turn(f.dir, f.home + Math.sin(VM.time * 0.7) * 0.35, dt * 2); hum(f, 0.35); return; }
    if (f.waitT > 0) { halt(f); fidget(f, dt); return; }
    if (!f.wx || Math.hypot(f.wx - f.x, f.wy - f.y) < 0.35 || f.waitT < -7) {
      f.waitT = rnd(2.5, 8); const far = Math.hypot(f.homeX - f.x, f.homeY - f.y) > 3;
      if (far) { f.wx = f.homeX; f.wy = f.homeY; f.waitT = 0.4; } else wander(f, f.homeX, f.homeY, 1.8);
      halt(f); return;
    }
    seek(f, f.wx, f.wy, f.speed * (KINDS[f.k].low ? 0.3 : 0.55), dt);
  }
  /* Standing about is not standing still: a look over the shoulder, a jerk of the head. */
  function fidget(f, dt) {
    f.gazeT -= dt;
    if (f.gazeT <= 0) { const q = R(); f.gazeT = rnd(1.2, 4.5); f.gaze = q < 0.5 ? f.dir + rnd(-1.5, 1.5) : undefined; if (q > 0.75) f.tilt = f.side * rnd(0.4, 0.9); }
    if (f.gaze !== undefined) f.dir = turn(f.dir, f.gaze, dt * (f.k === 'gnawer' ? 6 : 1.6));
  }
  /* The sick light round a cantor. Kept as one lamp per cantor, not a new one each frame. */
  function hum(f, i) {
    const X = VM.fx; if (!X || !X.lights || f.d > 14) return;
    const l = f.lamp || (f.lamp = { x: 0, y: 0, z: 1.55, c: [0.55, 0.2, 1], r: 2.6, i: 0, life: 0, max: 0.3 });
    l.x = f.x + Math.cos(f.dir) * 0.3; l.y = f.y + Math.sin(f.dir) * 0.3; l.i = i * (0.8 + 0.2 * Math.sin(VM.time * 5 + f.id)); l.life = 0.3;
    if (!X.lights.includes(l)) X.lights.push(l);
  }
  /* Two points of violet in the dark, and then it speaks. */
  function stare(f, h, dt) {
    f.phT -= dt; halt(f); f.dir = Math.atan2(h.y - f.y, h.x - f.x); hum(f, 0.7);
    if (f.phT <= 0 || f.d < 3.2) { f.mind = 'idle'; wake(f); f.cool = 0.25; }
  }
  function lose(f) {
    f.guard = false; f.tilt = 0; f.path = null; f.ph = '';
    const c = f.k === 'gnawer' && corpse(f, 8, false);
    if (c) { f.mind = 'feed'; f.meal = c; f.alert = 0; f.phT = rnd(8, 16); return; }
    f.mind = 'search'; f.phT = rnd(6, 10); f.alert = 0.45; f.wx = f.lastX; f.wy = f.lastY; f.waitT = 0;
  }
  function search(f, dt) {
    f.phT -= dt;
    if (f.phT <= 0) { f.mind = 'idle'; f.wx = f.homeX; f.wy = f.homeY; f.waitT = 0; f.path = null; return; }
    if (f.waitT > 0) { f.waitT -= dt; halt(f); f.dir += Math.sin(VM.time * 1.7 + f.id) * dt * 1.2; return; }
    if (Math.hypot(f.wx - f.x, f.wy - f.y) < 0.4 || !seek(f, f.wx, f.wy, f.speed * (KINDS[f.k].low ? 0.45 : 0.85), dt)) { wander(f, f.lastX, f.lastY, 4); f.waitT = rnd(0.5, 1.5); }
  }
  function feed(f, dt) {
    if (!f.meal && f.table) { f.meal = corpse(f, 4, false); if (!f.meal) f.table = false; }
    const m = f.meal; f.phT -= dt;
    if (!m || (m === VM.hero && m.state !== 'dead') || (m !== VM.hero && (m.state !== 'dead' || m.rising)) || (f.phT <= 0 && m !== VM.hero)) {
      if (m && m !== VM.hero && m.state === 'dead') m.eaten = true;
      f.meal = null; f.mind = 'idle'; f.state = 'idle'; f.t = 0; f.waitT = 1; return;
    }
    if (Math.hypot(m.x - f.x, m.y - f.y) > (f.table ? 1.15 : 0.75)) { seek(f, m.x, m.y, f.speed * 0.5, dt); return; }
    if (f.state !== 'feed') { f.state = 'feed'; f.t = 0; }
    f.dir = turn(f.dir, Math.atan2(m.y - f.y, m.x - f.x), dt * 5); f.life = Math.min(f.max, f.life + f.max * 0.03 * dt);
  }

  function heroFell(f, h) {
    f.guard = false; f.tilt = 0; f.ritual = null;
    if (f.k === 'gnawer') { f.mind = 'feed'; f.meal = h; return; }
    lose(f);
  }

  function think(f, h, dt) {
    if (f.wakeIn > 0 && (f.wakeIn -= dt) <= 0) rouse(f);
    if (VM.time >= f.lookT) {
      f.lookT = VM.time + 0.1 + R() * 0.1;
      f.sees = f.d < 15 && VM.sight(f.x, f.y, h.x, h.y);
      if (f.mind === 'hunt' && !KINDS[f.k].low && !KINDS[f.k].floats) f.slot = f.sees && f.d < 7 ? slotFor(f, h) : 0;
    }
    f.cool -= dt; f.slamCool -= dt;
    if (f.state === 'hit') {
      f.t += dt; if (f.t < KINDS[f.k].reel) return;
      f.state = 'idle'; f.t = 0;
      /* Once, when half of it is gone, it stands and seems to look for the rest. */
      if (f.k === 'risen' && !f.broke && f.life < f.max * 0.5) { f.broke = true; f.ph = 'reel'; f.phT = rnd(0.8, 1.3); }
      return;
    }
    if (bosses[f.champ] && (f.mind === 'hunt' || !f.up)) { if (bosses[f.champ].think(f, h, dt)) return; }
    if (f.state === 'attack' && !f.ritual) { attacking(f, h, dt); return; }
    f.t += dt * (f.slow > 0 ? 0.6 : 1);
    if (f.mind === 'hunt') {
      if (h.state === 'dead') { heroFell(f, h); return; }
      const T = VM.time;
      if (f.sees || f.d < 2.5) { f.seenT = T; f.lastX = h.x; f.lastY = h.y; }
      else if (T - f.seenT < 1.1) { f.lastX = h.x; f.lastY = h.y; }
      else if (T - f.seenT > 9 || Math.hypot(f.lastX - f.x, f.lastY - f.y) < 0.6) { if (f.ritual) { f.ritual = null; f.state = 'idle'; } lose(f); return; }
      if (f.champ === 'summons' && !f.called && f.life < f.max * 0.6) { f.called = true; for (let k = 0; k < 2; k++) emerge(f.x + rnd(-2, 2), f.y + rnd(-2, 2), VM.world.level); }
      hunt[f.k](f, h, dt); return;
    }
    if (f.mind === 'feed') feed(f, dt); else if (f.mind === 'search') search(f, dt); else if (f.mind === 'idle') idle(f, dt); else if (f.mind === 'stare') { stare(f, h, dt); return; }
    if (f.mind === 'pray') { f.state = 'kneel'; f.t = 0.3; f.tilt = Math.sin(VM.time * 0.9 + f.x) * 0.2; }
    if (f.mind !== 'hunt') notice(f, dt, h);
  }

  /* ---------- every frame ---------- */
  const near = []; let tidyT = 1;
  /* Tells the rest of the game, once, that this level has nothing left in it. */
  function tidy(w, l) {
    if (w.cleared || w.place !== 'crypt' || !l.length) return;
    for (let i = 0; i < l.length; i++) if (l[i].max === undefined || l[i].state !== 'dead' || l[i].rising || l[i].lies) return;
    w.cleared = true; VM.emit('cleared', { level: w.level });
  }
  function update(dt) {
    const w = VM.world, h = VM.hero; if (!w || !h || !w.foes) return;
    const l = w.foes; near.length = 0; budget = 2; blows = 0; darts = 0;
    if (VM.dread) VM.dread.update(dt);
    for (let i = 0; i < l.length; i++) {
      let f = l[i]; if (f.max === undefined) f = l[i] = spawn(f, w.level);
      const dx = h.x - f.x, dy = h.y - f.y, d2 = dx * dx + dy * dy;
      if (d2 > SIM * SIM) continue;
      f.d = Math.sqrt(d2);
      if (f.state === 'dead') { if (f.rising) { rising(f, dt); f.px = f.py = 0; near.push(f); } else if (f.t < 1) f.t = Math.min(1, f.t + dt); continue; }
      if (f.slow > 0) f.slow -= dt;
      if (f.state === 'attack' && f.t < HIT_AT && !KINDS[f.k].floats) blows++;
      if (f.ph === 'dart' && f.mind === 'hunt') darts++;
      f.px = f.py = 0; near.push(f);
    }
    if ((tidyT -= dt) <= 0) { tidyT = 1; tidy(w, l); }
    const n = near.length;
    /* Lean away from neighbours, with a little sideways so a queue spreads round you instead of stacking. */
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = near[i], b = near[j], dx = b.x - a.x, dy = b.y - a.y, m = a.size + b.size + 0.35, d2 = dx * dx + dy * dy;
      if (d2 >= m * m || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), s = (m - d) / m * 1.3 / d, ux = dx * s, uy = dy * s;
      a.px -= ux + uy * 0.5 * a.side; a.py -= uy - ux * 0.5 * a.side; b.px += ux + uy * 0.5 * b.side; b.py += uy - ux * 0.5 * b.side;
    }
    for (let i = 0; i < n; i++) {
      const f = near[i]; if (f.state === 'dead') continue; think(f, h, dt);
      if (f.pushX || f.pushY) {
        const s = Math.min(1, dt * 9), x = f.pushX * s, y = f.pushY * s; VM.move(f, x, y, BODY); f.pushX -= x; f.pushY -= y;
        if (Math.abs(f.pushX) + Math.abs(f.pushY) < 0.02) f.pushX = f.pushY = 0;
      }
    }
    /* Bodies never share ground, whatever the steering wanted. */
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
      const a = near[i]; if (a.state === 'dead' && !a.rising) continue;
      for (let j = i + 1; j < n; j++) {
        const b = near[j]; if (b.state === 'dead' && !b.rising) continue; let dx = b.x - a.x, dy = b.y - a.y; const m = a.size + b.size;
        if (dx > m || dx < -m || dy > m || dy < -m) continue;
        let d = Math.sqrt(dx * dx + dy * dy); if (d >= m) continue;
        if (d < 1e-3) { dx = 0.01; dy = 0.01 * a.side; d = 0.0141; }
        const o = (m - d) / d * 0.5, ox = dx * o, oy = dy * o;
        const am = VM.move(a, -ox, -oy, BODY), bm = VM.move(b, ox, oy, BODY);
        if (!am) VM.move(b, ox, oy, BODY); else if (!bm) VM.move(a, -ox, -oy, BODY);
      }
      if (h.state === 'dead') continue;
      const dx = a.x - h.x, dy = a.y - h.y, d = Math.hypot(dx, dy), m = a.size + 0.28;
      if (d < m && d > 1e-3) {
        const o = (m - d) / d;
        if (KINDS[a.k].stout || !VM.move(a, dx * o, dy * o, BODY)) VM.move(h, -dx * o, -dy * o);
      }
    }
  }

  /* A living body in the way of a circle, for the hero's own walking. */
  function blocked(x, y, r = 0.28, skip) {
    const l = VM.world.foes;
    for (let i = 0; i < l.length; i++) { const f = l[i]; if (f !== skip && f.state !== 'dead' && Math.hypot(f.x - x, f.y - y) < r + (f.size || 0.3)) return f; }
    return null;
  }

  VM.foes = { KINDS, hunt, depth, close, away, step, noise, TRAITS, spawn, update, wake, blocked, emerge, freeSpot, angle, turn, stand, rouse, strike, seek, halt, faceHero, lose, roomOf, inRoom, limit: () => blows < limit(), seed: s => { R = VM.rng(s); } };
})();
