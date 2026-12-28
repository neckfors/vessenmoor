/* The dead of the lower levels: the drowned, the wretches and their abbess, the ashen, the stokers and the kilnfather.
 * Also what lies about down there and hurts: foul pools, water spouts, falling embers, the grates over the fire.
 * Loaded after foes.js, dread.js and combat.js, which stay as they are for the first level. */
(function () {
  'use strict';
  const VM = window.VM, F = VM.foes, D = VM.dread, K = F.KINDS, hunt = F.hunt, TAU = Math.PI * 2;
  const R = Math.random, rnd = (a, b) => a + (b - a) * R(), pick = l => l[Math.floor(R() * l.length)];
  const T = () => VM.fx && VM.fx.tools, burst = D.burst, later = D.later, alive = D.alive;
  const MOB = 5, WATER = [.2, .27, .26], FOUL = [.16, .3, .08], HOT = [1, .42, .1], COLD = [.5, .8, .85];

  Object.assign(K, {
    drowned: { name: 'Drowned', life: 27, dmg: [4, 7], armour: 8, toHit: 66, xp: 30, speed: 0.98, stride: 0.78, reach: 1.25, size: 0.38,
      res: { fire: 15, frost: 10, spark: -30 }, stagger: 0.3, heavy: 0.62, reel: 0.5, stout: true, shoves: 0.5 },
    wretch: { name: 'Wretch', life: 11, dmg: [2, 4], armour: 2, toHit: 64, xp: 14, speed: 3.5, stride: 1.4, reach: 1.0, size: 0.3,
      res: { fire: -10, frost: 0, spark: 0 }, stagger: 0.12, heavy: 0.85, reel: 0.3, low: true },
    ashen: { name: 'Ashen', life: 19, dmg: [3, 6], armour: 14, toHit: 68, xp: 28, speed: 1.75, stride: 1.02, reach: 1.2, size: 0.31,
      res: { fire: 35, frost: -20, spark: 0 }, stagger: 0.2, heavy: 0.8, reel: 0.38 },
    stoker: { name: 'Stoker', life: 34, dmg: [5, 8], armour: 10, toHit: 72, xp: 42, speed: 1.15, stride: 0.88, reach: 2.3, size: 0.42, arc: 1.3,
      res: { fire: 30, frost: -10, spark: 0 }, stagger: 0.34, heavy: 0.36, reel: 0.5, stout: true, shoves: 1 },
    abbess: { name: 'The Drowned Abbess', life: 135, dmg: [4, 7], armour: 8, toHit: 74, xp: 170, speed: 1.75, reach: 9, size: 0.36,
      res: { fire: 10, frost: 45, spark: -10 }, stagger: 2, reel: 0.4, floats: true, boss: true },
    kilnfather: { name: 'The Kilnfather', life: 165, dmg: [5, 8], armour: 18, toHit: 76, xp: 190, speed: 1.35, stride: 1.78, reach: 1.9, size: 0.6, arc: 1.15,
      res: { fire: 40, frost: -10, spark: 10 }, stagger: 2, heavy: 0.55, reel: 0.4, stout: true, shoves: 1.3, boss: true }
  });

  /* ---------- how they come ---------- */
  /* Wades in heaves, and brings the whole arm down. Easy to outwalk, bad to be cornered by. */
  hunt.drowned = (f, h, dt) => {
    if (f.sees && f.d < f.reach * 0.93) {
      F.halt(f); F.faceHero(f, h, dt, 3);
      if (f.cool <= 0 && F.limit() && F.angle(f.dir, Math.atan2(h.y - f.y, h.x - f.x)) < 0.5) { F.strike(f, 0.8); f.cool = rnd(1.1, 1.9); }
      return;
    }
    if ((f.phT -= dt) <= 0) { f.ph = f.ph === 'wade' ? 'heave' : 'wade'; f.phT = f.ph === 'wade' ? rnd(1.4, 2.6) : rnd(0.5, 0.9); }
    f.tilt = Math.sin(VM.time * 2.2 + f.id) * 0.3; F.close(f, h, f.speed * (f.ph === 'heave' ? 1.5 : 0.95), dt);
  };
  /* Rushes, snaps, scrabbles back and lies flat a moment. That moment is yours. */
  hunt.wretch = (f, h, dt) => {
    f.phT -= dt;
    if (f.ph === 'flat') { F.halt(f); F.faceHero(f, h, dt, 6); if (f.phT <= 0) { f.ph = 'rush'; f.phT = 3; } return; }
    if (f.ph === 'back') {
      if (f.phT <= 0) { f.ph = 'flat'; f.phT = rnd(0.5, 1.2); return; }
      F.away(f, (f.x - h.x) / (f.d || 1), (f.y - h.y) / (f.d || 1), f.speed * 0.7, dt); return;
    }
    if (f.ph !== 'rush') { f.ph = f.d > 3 ? 'flat' : 'rush'; f.phT = f.ph === 'flat' ? rnd(0.1, 0.7) : 3; return; }
    if (f.sees && f.d < 1.35) {
      if (f.cool <= 0 && F.limit()) { F.strike(f, 1); f.cool = 0.5; f.ph = 'back'; f.phT = rnd(0.5, 0.9); } else { F.halt(f); F.faceHero(f, h, dt); }
      return;
    }
    if (f.phT <= 0) { f.ph = 'flat'; f.phT = rnd(0.3, 0.7); return; }
    F.close(f, h, f.speed * (f.d > 6 ? 0.75 : 1), dt);
  };
  /* A swordsman still: a cut, sometimes a second. Nearly spent, the fire inside may come out all at once. */
  hunt.ashen = (f, h, dt) => {
    if (f.ph === 'flare') { flare(f, h, dt); return; }
    if (!f.flared && f.life < f.max * 0.28) { f.flared = true; if (R() < 0.6) { f.ph = 'flare'; f.phT = 0.95; D.mark('scorch', f.x, f.y, 1.7, 0.9, 1, 0.5); VM.emit('scare', { k: 'flare', x: f.x, y: f.y }); return; } }
    if (f.sees && f.d < f.reach * 0.93) {
      F.halt(f); F.faceHero(f, h, dt, 5);
      if (f.cool <= 0 && F.limit()) { const again = !f.twice && R() < 0.4; F.strike(f, f.twice ? 1.2 : 0.95); f.twice = again; f.cool = again ? 0 : rnd(0.8, 1.5); }
      return;
    }
    f.twice = false; F.close(f, h, f.speed * (f.burst ? 1.25 : 1), dt);
  };
  function flare(f, h, dt) {
    F.halt(f); f.phT -= dt; const u = 1 - f.phT / 0.95, t = T(); f.tilt = Math.sin(VM.time * 40) * 0.12;
    D.spark(f.x, f.y, 0.9, HOT, 2 + 2.5 * u, 0.6 + 2.4 * u, 0.06); if (t && t.chance(dt * 30)) t.embers(f.x, f.y, 0.8, 2, 0.8, 1.8, 0.8);
    if (f.phT > 0) return;
    f.ph = ''; f.tilt = 0; f.burst = true; f.cool = 0.9; burst('vent', f.x, f.y, 0.5); burst('ash', f.x, f.y, 0.5);
    if (h.state !== 'dead' && f.d < 1.7 && VM.sight(f.x, f.y, h.x, h.y)) VM.combat.hurtHero(rnd(f.dmg[0], f.dmg[1]) * 1.15, 'fire', f);
  }
  /* The rake reaches far and takes its time. He gives ground to keep you at the end of it. */
  hunt.stoker = (f, h, dt) => {
    if (f.sees && f.d < f.reach * 0.92) {
      if (f.cool <= 0 && F.limit()) { F.halt(f); F.faceHero(f, h, dt, 5); if (F.angle(f.dir, Math.atan2(h.y - f.y, h.x - f.x)) < 0.6) { F.strike(f, 0.9); f.cool = rnd(1.2, 2); } return; }
      if (f.d < 1.35) F.away(f, (f.x - h.x) / (f.d || 1), (f.y - h.y) / (f.d || 1), f.speed * 0.8, dt, Math.atan2(h.y - f.y, h.x - f.x));
      else { F.halt(f); F.faceHero(f, h, dt, 4); }
      return;
    }
    F.close(f, h, f.speed, dt);
  };
  /* Hangs over the water at speaking distance and never quite stops moving. */
  hunt.abbess = (f, h, dt) => {
    if (!f.sees) { F.seek(f, f.lastX, f.lastY, f.speed * 0.8, dt); return; }
    const ax = (f.x - h.x) / (f.d || 1), ay = (f.y - h.y) / (f.d || 1), to = Math.atan2(-ay, -ax);
    if (f.d < 4.2) F.away(f, ax, ay, f.speed, dt, to);
    else if (f.d > 7) F.seek(f, h.x, h.y, f.speed * 0.9, dt, to);
    else { const s = Math.sin(VM.time * 0.5) > 0 ? 1 : -1; if (VM.free(f.x - ay * s * 0.6, f.y + ax * s * 0.6)) F.step(f, -ay * s, ax * s, f.speed * 0.4, dt, to); else { F.halt(f); F.faceHero(f, h, dt); } }
  };
  hunt.kilnfather = (f, h, dt) => {
    if (f.sees && f.d < f.reach * 0.9) {
      F.halt(f); F.faceHero(f, h, dt, 3);
      if (f.cool <= 0 && F.limit() && F.angle(f.dir, Math.atan2(h.y - f.y, h.x - f.x)) < 0.6) { F.strike(f, f.rage ? 0.95 : 0.8); f.cool = rnd(1, 1.7); }
      return;
    }
    F.close(f, h, f.speed, dt);
  };

  /* ---------- things that hurt without a hand on them ---------- */
  let world = null, falls = [], flows = [];
  const hits = (x, y, r) => { const h = VM.hero; return h.state !== 'dead' && Math.hypot(h.x - x, h.y - y) < r; };
  /* A spot on the floor that is about to be struck: t seconds of warning, then it lands. k: 'spout' or 'cinder'. */
  function strikeAt(k, x, y, r, t, dmg, from, wait = 0) {
    if (!VM.free(x, y, 0.05)) return false;
    falls.push({ k, x, y, r, t: t + wait, dur: t, dmg, from, shown: false }); return true;
  }
  function stepFalls(dt) {
    const t = T();
    for (let i = 0; i < falls.length; i++) {
      const s = falls[i], wet = s.k === 'spout'; s.t -= dt;
      if (!s.shown && s.t <= s.dur) { s.shown = true; D.mark(wet ? 'frost' : 'scorch', s.x, s.y, s.r, s.dur * 0.9, wet ? 0 : 1, 0.6); VM.emit('scare', { k: wet ? 'bubble' : 'whistle', x: s.x, y: s.y }); }
      if (s.shown) {
        const u = 1 - Math.max(0, s.t) / s.dur; D.spark(s.x, s.y, 0.25, wet ? COLD : HOT, s.r * 1.5, 0.3 + 1.3 * u, 0.06);
        if (t && t.chance(dt * 26)) { const a = rnd(0, TAU), q = s.r * Math.sqrt(R()); if (wet) t.chips(s.x + Math.cos(a) * q, s.y + Math.sin(a) * q, 0.05, 1, WATER, 0.3, 1.6 + 2 * u, 0.3); else t.embers(s.x, s.y, 0.1 + 4 * (1 - u), 1, 0.2, -0.5, 0.4); }
      }
      if (s.t > 0) continue;
      falls.splice(i--, 1); burst(wet ? 'spout' : 'vent', s.x, s.y, 0.1);
      if (hits(s.x, s.y, s.r)) VM.combat.hurtHero(rnd(s.dmg[0], s.dmg[1]), wet ? 'frost' : 'fire', s.from);
    }
  }
  /* What a drowned one leaves: it spreads for a second, then burns the cold way for some more. */
  function pool(x, y, r, dmg, life) {
    const X = VM.fx, m = { kind: 'foul', k: 'puddle_0', x, y, r, full: r, grow: 0, rot: 0, a: 0.05, t: 0, glow: 0, scale: r / 0.75 };
    if (X && X.marks) X.marks.push(m); (world.hazards = world.hazards || []).push({ x, y, r, t: 0, life, wait: 0.9, tick: 0, dmg, m }); burst('foul', x, y, 0.3);
  }
  function stepPools(dt) {
    const l = world.hazards, t = T(); if (!l) return;
    for (let i = 0; i < l.length; i++) {
      const p = l[i]; p.t += dt; const u = Math.min(1, p.t / p.wait), out = VM.clamp((p.life - p.t) / 1.5, 0, 1); p.m.a = 0.95 * u * out;
      if (p.t > p.life) { p.m.a = 0; l.splice(i--, 1); continue; }
      D.spark(p.x, p.y, 0.2, [0.4, 0.75, 0.2], p.r * 2, 0.55 * u * out, 0.06);
      if (t && t.chance(dt * 9 * out)) { const a = rnd(0, TAU), q = p.r * Math.sqrt(R()); t.motes(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, 0.04, 1, 0.05, [0.3, 0.6, 0.15], 0.5, 0.9, 3); if (R() < 0.3) t.smoke(p.x, p.y, 0.1, 1, 0.07, 16, 1.2, 0.12); }
      p.tick -= dt; if (u >= 1 && out > 0.5 && p.tick <= 0 && hits(p.x, p.y, p.r)) { p.tick = 0.5; VM.combat.hurtHero(p.dmg, 'frost', null); }
    }
  }
  /* The grates breathe in turn: quiet, a second of glow, then fire. */
  const BREATH = 4.6, WARN = 2.9, FIRE = 3.9;
  function stepVents(dt, h) {
    const l = world.vents, t = T(); if (!l) return;
    for (let i = 0; i < l.length; i++) {
      const v = l[i], was = v.t; v.t += dt; if (v.t > BREATH) v.t -= BREATH;
      const d = Math.hypot(h.x - v.x, h.y - v.y), q = world.lights[v.light]; if (d > 15) continue;
      const warn = v.t > WARN && v.t < FIRE, fire = v.t >= FIRE; if (q) q.i = fire ? 1.6 : warn ? 0.3 + 0.8 * (v.t - WARN) / (FIRE - WARN) : 0.25;
      if (warn && was <= WARN && d < 9) VM.emit('scare', { k: 'draw', x: v.x, y: v.y });
      if (warn && t && t.chance(dt * 14)) t.embers(v.x + rnd(-0.3, 0.3), v.y + rnd(-0.3, 0.3), 0.05, 1, 0.2, 1.6, 0.7);
      if (!fire) continue;
      if (was < FIRE) { v.hit = 0; VM.emit('scare', { k: 'vent', x: v.x, y: v.y }); }
      if (t && t.chance(dt * 60)) for (let k = 0; k < 2; k++) { const p = t.add(t.GLOW, v.x + rnd(-0.35, 0.35), v.y + rnd(-0.35, 0.35), 0.05, rnd(-0.2, 0.2), rnd(-0.2, 0.2), rnd(1.6, 3.6), rnd(0.25, 0.5), 22, 6, 1.5, 0.45, 0.07, 0.6); if (p) p.drag = 1; }
      if ((v.hit -= dt) <= 0 && d < v.r) { v.hit = 0.4; const g = 1 + 0.13 * (F.depth(world.level) - 1); VM.combat.hurtHero(rnd(3, 5) * g, 'fire', null); }
    }
  }

  /* ---------- the scares ---------- */
  const say = (k, x, y, more) => VM.emit('scare', Object.assign({ k, x, y }, more));
  const wake = (f, cool = 0.6) => { if (f) { F.rouse(f); f.cool = cool; } return f; };
  const rise = (d, wait, k) => { const f = D.lying(d); if (f) later(wait, () => { if (f.state === 'dead') { burst(k, f.x, f.y); D.climb(f, true); } }); return f; };
  /* Dims the lamp a trap belongs to and brings it back. */
  function dim(n, dur, low = 0.15) { const l = world.lights[n]; if (!l) return; const i = l.i === undefined ? 1 : l.i; if (i < 0.1) return; for (let k = 0; k < 6; k++) later(k * 0.1, () => { l.i = i * (1 - (1 - low) * (k + 1) / 6); }); later(dur, () => { l.i = i; }); }
  Object.assign(D.scares, {
    /* The water that lay so still has hands in it. */
    hands(t) { say('hands', t.x, t.y); for (let i = 0; i < 5; i++) later(i * 0.16, () => burst('splash', t.x + rnd(-0.7, 0.7), t.y + rnd(-0.7, 0.7))); t.foes.forEach((d, i) => rise(d, 0.7 + i * 0.45, 'splash')); D.scare(t.x, t.y); },
    /* One of the bodies in the pools was only waiting. It lay there when you came in. */
    float(t) { const f = t.body; if (!f || f.state !== 'dead') return; say('float', f.x, f.y); burst('splash', f.x, f.y); later(0.8, () => { if (f.lies) { D.climb(f, true); D.scare(f.x, f.y); } }); },
    /* The bone wall gives a rattle, then gives way. */
    skulls(t, h) {
      const a = T(), x = t.x, y = t.y; say('skulls', x, y);
      for (let i = 0; i < 8; i++) later(i * i * 0.03, () => { if (a) { a.bits('bone', x + rnd(-0.8, 0.8), y + rnd(-0.8, 0.8), rnd(1, 2.2), 2, 0.8, 0.6, 3, 7, 0, 0); a.smoke(x, y, 1.2, 1, 0.12, 18, 1.2, 0.2); } });
      later(0.9, () => { burst('dust', x, y, 0.6); D.scare(x, y); t.foes.forEach((d, i) => { const f = D.put(d); if (f) { f.dir = Math.atan2(h.y - f.y, h.x - f.x); wake(f, 0.7 + i * 0.4); } }); });
    },
    /* A voice first, the light goes low, and only then the eyes. */
    sing(t) { say('sing', t.x, t.y); dim(t.light, 4.5); later(3, () => { const f = D.put(t.foes[0]); if (f) { f.mind = 'stare'; f.phT = 1.6; D.scare(f.x, f.y); } }); },
    /* Wet steps come up behind you and stop. Nobody is there. */
    tide(t, h) {
      const at = D.behind(h, 10) || t, n = 9, x0 = at.x, y0 = at.y; dim(t.light, 4, 0.3);
      for (let i = 0; i < n; i++) later(i * 0.34, () => { const u = (i + 1) / n * 0.86, x = x0 + (h.x - x0) * u + (i % 2 ? 0.14 : -0.14), y = y0 + (h.y - y0) * u; if (!VM.free(x, y, 0.05)) return; say('tide', x, y, { step: i }); burst('drip', x, y); D.mark('foul', x, y, 0.2, 0, 0, 0.8, 'puddle_0'); });
      later(n * 0.34 + 0.9, () => { say('sigh', h.x, h.y); burst('dust', h.x, h.y, 1.5); });
    },
    /* Every furnace in the hall opens its mouth at once, and something walks out. */
    breath(t, h) {
      say('breath', t.x, t.y); (t.glare || []).forEach(n => { const l = world.lights[n]; if (!l) return; const i = l.i === undefined ? 1 : l.i; for (let k = 0; k < 9; k++) later(k * 0.12, () => { l.i = i * (1 + 1.6 * Math.sin((k + 1) / 9 * Math.PI)); burst('puff', l.x, l.y, 0.6); }); later(1.2, () => { l.i = i; }); });
      t.foes.forEach((d, i) => later(0.8 + i * 0.7, () => { const f = D.put(d); if (!f) return; burst('vent', f.x, f.y, 0.4); f.dir = Math.atan2(h.y - f.y, h.x - f.x); wake(f, 0.9); if (!i) D.scare(f.x, f.y); }));
    },
    /* Heaps of ash are not all ash. */
    ashmen(t) { say('ashmen', t.x, t.y); t.foes.forEach((d, i) => rise(d, 0.5 + i * 0.5, 'ash')); later(0.4, () => D.scare(t.x, t.y)); },
    /* The cage above swings by itself, faster, until it opens. */
    rattle(t, h) {
      say('rattle', t.x, t.y); const a = T(); for (let i = 0; i < 9; i++) later(i * 0.2, () => { if (a) { a.sparks(t.x + rnd(-0.3, 0.3), t.y + rnd(-0.3, 0.3), 1.6, 4, [1.8, 1, 0.4], 1, 0.4, 0.4); a.chips(t.x, t.y, 1.5, 2, [0.1, 0.06, 0.04], 0.6, 0.2, 0.5); } });
      later(2, () => { D.scare(t.x, t.y); burst('dust', t.x, t.y); t.foes.forEach((d, i) => { const f = D.put(d, t.x + (i ? 0.5 : -0.5), t.y); if (f) { f.dir = Math.atan2(h.y - f.y, h.x - f.x); wake(f, 0.8); f.state = 'hit'; f.t = 0; } }); });
    },
    /* Iron on iron, three times, each time nearer. */
    hammer(t, h) {
      const at = D.behind(h, 9) || t; for (let i = 0; i < 3; i++) later(i * 1.25, () => { const u = i / 3; say('hammer', at.x + (h.x - at.x) * u, at.y + (h.y - at.y) * u, { step: i }); if (VM.fx && VM.fx.tools) VM.fx.tools.shake(1.5 + 1.5 * i); dim(t.light, 0.5, 0.35); });
      if (t.foes.length) later(3.9, () => { const f = D.put(t.foes[0], at.x, at.y); if (f) { wake(f, 1); D.scare(f.x, f.y); } });
    },
    /* The vault lets go of some of its fire. */
    cinders(t, h) { say('cinders', h.x, h.y); const g = 1 + 0.13 * (F.depth(world.level) - 1); for (let i = 0; i < 7; i++) { const a = rnd(0, TAU), q = i ? rnd(0.8, 3) : 0; strikeAt('cinder', h.x + Math.cos(a) * q, h.y + Math.sin(a) * q, 0.8, 1.1, [3 * g, 5 * g], null, i * 0.28); } }
  });

  /* ---------- what both bosses share ---------- */
  /* Holds the wind-up of an attack until dur is over, then lets it fall. step(a, u) runs during it, land(a) once. */
  function acting(f, dt, step, land) {
    const a = f.act; a.t += dt * (f.slow > 0 ? 0.8 : 1); const u = a.t / a.dur; if (u < 1) { step(a, u); f.t = u < 0.85 ? u / 0.85 * 0.3 : 0.3 + (u - 0.85); return; }
    if (!a.done) { a.done = true; f.t = 0.45; land(a); }
    f.t += dt * 0.7; if (f.t < 0.8) return; f.state = 'idle'; f.t = 0; f.blow = ''; f.act = null; f.cool = Math.max(f.cool, 0.4);
  }
  function rest(f, h, dt, near, wakeUp) {
    F.halt(f); f.t += dt * 0.5; const room = F.roomOf(f);
    if (h.state !== 'dead' && f.sees && f.d < near && (!room || F.inRoom(h, room) || f.d < 4)) wakeUp(f);
  }
  function rises(f) { f.up = true; D.setBoss(f); f.act = null; f.rage = false; F.rouse(f); VM.emit('boss', { foe: f, phase: 'wake' }); f.cool = 1.4; const b = world.boss; if (b) (b.ring || []).forEach((n, i) => later(0.2 + i * 0.16, () => D.light(n, 1))); }
  const mob = f => { let n = 0; for (const o of world.foes) if (o !== f && (alive(o) || o.rising) && Math.hypot(o.x - f.x, o.y - f.y) < 13) n++; return n; };
  function call(f, n, k, spare) {
    const b = world.boss, out = []; if (!b) return; let live = mob(f);
    for (let i = 0; i < n && live < MOB; i++, live++) {
      let d = b.toll.shift(); if (!d && spare && (f.spare = (f.spare || 0) + 1) <= 5) d = Object.assign({ k: spare }, (({ x, y }) => ({ x, y }))(pick(b.wells))); if (!d) break;
      const o = D.lying(d); if (!o) continue; o.raised = o.called = true; out.push(o); later(0.2 + i * 0.45, () => { if (alive(f) && o.state === 'dead') { burst(k, o.x, o.y); D.climb(o, false); } });
    }
  }
  function leash(f, far) { const b = world.boss; if (!b || f.d < 5 || Math.hypot(f.x - b.x, f.y - b.y) < far) return false; F.lose(f); f.wx = b.x; f.wy = b.y + 0.5; D.quiet(); return true; }

  /* ---------- the abbess ---------- */
  const abbess = {
    wake(f) { if (f.up) return; rises(f); f.next = { fan: 1.8, well: 4.5, call: 8, sink: 9, ring: 6 }; for (const w of (world.boss && world.boss.wells) || []) later(rnd(0.2, 1.4), () => burst('splash', w.x, w.y)); },
    think(f, h, dt) {
      if (!f.up) { rest(f, h, dt, 8.5, abbess.wake); return true; }
      if (f.act && f.state !== 'attack') f.act = null;
      if (f.act) { acting(f, dt, (a, u) => abbess.wind(f, h, dt, a, u), a => abbess.lets(f, h, a)); return true; }
      if (h.state === 'dead') { D.quiet(); return false; }
      if (f.state === 'attack') return false;
      if (leash(f, 13)) return true;
      const q = f.next; for (const k in q) q[k] -= dt;
      if (!f.rage && f.life < f.max * 0.5) {
        f.rage = true; VM.emit('boss', { foe: f, phase: 'rage' }); (world.boss && world.boss.ring || []).forEach((n, i) => { if (i % 2) later(i * 0.12, () => D.light(n, 0.001)); });
        q.call = 2.5; q.sink = 5; q.ring = 3; D.begin(f, 'scream', 1.3, f.x, f.y); return true;
      }
      if (!f.sees || f.cool > 0) return false;
      const m = f.rage ? 0.78 : 1, go = (k, dur, lo, hi) => { q[k] = rnd(lo, hi) * m; f.cool = rnd(0.7, 1.2) * m; D.begin(f, k, dur, h.x, h.y); return true; };
      if (q.call <= 0 && mob(f) < 3) return go('call', 1.3, 13, 17);
      if (f.rage && q.sink <= 0) return go('sink', 0.7, 8, 12);
      if (f.rage && q.ring <= 0) return go('ring', 1.2, 7, 10);
      if (q.well <= 0) return go('well', 0.9, 5.5, 8);
      if (q.fan <= 0 && f.d < 10) return go('fan', 0.85, 2.4, 3.6);
      return false;
    },
    wind(f, h, dt, a, u) {
      F.halt(f); F.faceHero(f, h, dt, 6); const s = 0.4 + u * 1.5; D.spark(f.x, f.y, 1.5, a.k === 'fan' || a.k === 'ring' ? [0.45, 0.35, 1] : COLD, 3 + u * 2, s, 0.06);
      if (a.k === 'well' && !a.shown && u > 0.25) { a.shown = true; const n = f.rage ? 5 : 3, g = f.dmg; strikeAt('spout', h.x, h.y, 1.1, 1.15, [g[0] * 1.3, g[1] * 1.3], f); for (let i = 1; i < n; i++) { const t = i / (n - 1) * TAU + rnd(-0.4, 0.4), r = rnd(1.7, 2.6); strikeAt('spout', h.x + Math.cos(t) * r, h.y + Math.sin(t) * r, 1.1, 1.15, [g[0] * 1.3, g[1] * 1.3], f, i * 0.22); } }
    },
    lets(f, h, a) {
      const B = VM.combat.voidBolt;
      if (a.k === 'fan') { for (let i = -2; i <= 2; i++) B(f, h.x, h.y, i * 0.27, f.rage ? 5 : 4.4); }
      else if (a.k === 'ring' || a.k === 'scream') { const gap = Math.floor(rnd(0, 16)), n = 16, turn = rnd(0, TAU); for (let i = 0; i < n; i++) if ((i - gap + n) % n > 1 && (i - gap + n + 8) % n > 1) B(f, f.x + Math.cos(turn), f.y + Math.sin(turn), i / n * TAU, 3.3); }
      else if (a.k === 'call') { VM.emit('toll', { x: f.x, y: f.y, power: 0.5 }); call(f, f.rage ? 3 : 2, 'splash', 'wretch'); }
      else if (a.k === 'sink') {
        const w = ((world.boss && world.boss.wells) || []).filter(p => VM.free(p.x, p.y) && Math.hypot(p.x - h.x, p.y - h.y) > 3.2 && Math.hypot(p.x - f.x, p.y - f.y) > 2); if (!w.length) return;
        const p = pick(w); burst('splash', f.x, f.y); f.x = p.x; f.y = p.y; f.path = null; f.sees = VM.sight(p.x, p.y, h.x, h.y); burst('spout', p.x, p.y); f.next.fan = Math.max(f.next.fan, 0.8);
      }
    }
  };

  /* ---------- the kilnfather ---------- */
  const SLAM = 2.1;
  const kiln = {
    wake(f) { if (f.up) return; rises(f); f.next = { slam: 2.4, chain: 5, call: 0 }; f.slams = 0; f.called1 = false; later(0.05, () => { if (alive(f)) burst('slam', f.x + Math.cos(f.dir), f.y + Math.sin(f.dir), 0); }); },
    think(f, h, dt) {
      if (!f.up) { rest(f, h, dt, 7, kiln.wake); return true; }
      if (f.act && f.state !== 'attack') f.act = null;
      if (f.act) { acting(f, dt, (a, u) => kiln.wind(f, h, dt, a, u), a => kiln.lets(f, h, a)); return true; }
      if (h.state === 'dead') { D.quiet(); return false; }
      if (f.state === 'attack') return false;
      if (leash(f, 14)) return true;
      const q = f.next, soft = f.life / f.max; q.slam -= dt; q.chain -= dt;
      if (!f.called1 && soft < 0.7) { f.called1 = true; D.begin(f, 'stoke', 1.2, f.x, f.y); return true; }
      if (!f.rage && soft < 0.45) { f.rage = true; VM.emit('boss', { foe: f, phase: 'rage' }); if (!VM.mood) VM.mood = D.RED; f.speed *= 1.18; f.slams = 1; q.slam = 0.6; D.begin(f, 'stoke', 1.2, f.x, f.y); return true; }
      if (!f.sees) return false;
      if (q.slam <= 0 && f.d < 3) { D.begin(f, 'slam', f.yank ? 1.35 : f.rage ? 0.95 : 1.15, f.x, f.y); f.yank = false; return true; }
      if (q.chain <= 0 && f.d > 3 && f.d < 8.5) { q.chain = f.rage ? rnd(6, 8) : rnd(8, 11); D.begin(f, 'chain', 1.1, h.x, h.y); return true; }
      return false;
    },
    wind(f, h, dt, a, u) {
      F.halt(f); const t = T();
      if (a.k === 'slam') {
        if (a.t < 0.35) { F.faceHero(f, h, dt, 5); a.x = f.x + Math.cos(f.dir) * 1.1; a.y = f.y + Math.sin(f.dir) * 1.1; }
        else if (!a.shown) { a.shown = true; D.mark('crack', a.x, a.y, SLAM, a.dur - 0.35, 1, 0.5); D.spark(a.x, a.y, 0.4, HOT, 3.6, 2, a.dur); }
      } else if (a.k === 'chain') {
        if (u < 0.4) { F.faceHero(f, h, dt, 7); return; }
        if (!a.shown) { a.shown = true; a.dir = f.dir; a.len = 0; while (a.len < 9 && VM.free(f.x + Math.cos(a.dir) * (a.len + 0.4), f.y + Math.sin(a.dir) * (a.len + 0.4), 0.1)) a.len += 0.4; for (let r = 1; r < a.len; r += 0.8) D.mark('scorch', f.x + Math.cos(a.dir) * r, f.y + Math.sin(a.dir) * r, 0.42, 0.2, 0.9, 0.5); VM.emit('scare', { k: 'chain', x: f.x, y: f.y }); }
        if (t) for (let n = 0; n < 2; n++) { const r = rnd(0.6, a.len); t.sparks(f.x + Math.cos(a.dir) * r, f.y + Math.sin(a.dir) * r, 0.1, 1, [2, 0.9, 0.25], 0.5, 0.9, 0.4); }
        for (let r = 1.2; r < a.len; r += 2.4) D.spark(f.x + Math.cos(a.dir) * r, f.y + Math.sin(a.dir) * r, 0.3, HOT, 1.8, 0.9 * u, 0.06);
      } else { D.spark(f.x, f.y, 1.6, HOT, 5, 1 + 2 * u, 0.06); if (t && t.chance(dt * 30)) t.embers(f.x, f.y, 1.4, 2, 1.4, 2.2, 1); }
    },
    lets(f, h, a) {
      const C = VM.combat, raw = rnd(f.dmg[0], f.dmg[1]);
      if (a.k === 'slam') {
        const dx = h.x - a.x, dy = h.y - a.y; burst('slam', a.x, a.y, 0); burst('ash', a.x, a.y, 0.2); F.noise(a.x, a.y, 10, 0.6);
        if (hits(a.x, a.y, SLAM) && VM.sight(f.x, f.y, h.x, h.y)) { C.hurtHero(raw * 1.35, 'phys', f); C.shove(h, dx, dy, 1.6); }
        for (let i = 0, n = f.rage ? 8 : 5; i < n; i++) { const t = rnd(0, TAU), r = i ? rnd(1, 4.2) : 0.3; strikeAt('cinder', h.x + Math.cos(t) * r, h.y + Math.sin(t) * r, 0.85, 0.95, [f.dmg[0] * 0.7, f.dmg[1] * 0.7], f, 0.25 + i * 0.1); }
        if (f.rage && f.slams > 0) { f.slams--; f.next.slam = 0.2; } else { f.next.slam = f.rage ? rnd(3, 4.4) : rnd(4.4, 6.4); f.slams = f.rage ? 1 : 0; f.cool = 1.1; }
      } else if (a.k === 'chain') {
        const ux = Math.cos(a.dir || f.dir), uy = Math.sin(a.dir || f.dir), dx = h.x - f.x, dy = h.y - f.y, on = dx * ux + dy * uy, off = Math.abs(dy * ux - dx * uy), t = T();
        if (t) for (let r = 0.6; r < a.len; r += 0.3) t.sparks(f.x + ux * r, f.y + uy * r, 0.9, 2, [2.2, 1.2, 0.5], 0.8, 0.8, 0.3); VM.emit('scare', { k: 'yank', x: h.x, y: h.y });
        if (h.state !== 'dead' && on > 0.5 && on < a.len + 0.3 && off < 0.6 && VM.sight(f.x, f.y, h.x, h.y)) { C.hurtHero(raw * 0.6, 'phys', f); C.shove(h, -dx, -dy, Math.max(0, Math.hypot(dx, dy) - 1.5)); f.yank = true; f.next.slam = 0.15; }
      } else { call(f, 2, 'ash'); burst('vent', f.x, f.y, 1); }
    }
  };
  VM.bosses.abbess = abbess; VM.bosses.kilnfather = kiln;

  /* ---------- every frame, called by dread.js ---------- */
  function enter(w) {
    world = w; falls.length = 0; flows = [];
    for (const t of w.traps || []) if (t.k === 'float') { const f = D.lying(t.foes[0]); if (f) { f.lies = true; t.body = f; } }
  }
  function update(dt, h) {
    if (VM.world !== world) enter(VM.world);
    if (flows.length) { const l = flows; flows = []; l.forEach(go => go()); }
    stepFalls(dt); stepPools(dt); stepVents(dt, h); const t = T(); if (!t) return;
    for (const f of world.foes) {
      if (f.max === undefined || f.state === 'dead' || !(f.d < 13)) continue;
      if (f.k === 'stoker' && f.state === 'attack' && f.t < 0.45) { const a = f.dir + 1.2 - f.t * 2, x = f.x + Math.cos(a) * 1.7, y = f.y + Math.sin(a) * 1.7; D.spark(x, y, 0.4, HOT, 2.2, 0.5 + f.t * 3, 0.06); if (t.chance(dt * 40)) t.sparks(x, y, 0.1, 2, [2, 0.9, 0.3], 0.8, 1, 0.4); }
      else if ((f.k === 'ashen' || f.k === 'kilnfather') && t.chance(dt * (f.k === 'ashen' ? 1.6 : 8))) t.embers(f.x, f.y, f.k === 'ashen' ? 0.9 : 1.6, 1, 0.3, 0.8, 1.2);
      else if ((f.k === 'drowned' || f.k === 'abbess') && t.chance(dt * 5)) t.chips(f.x + rnd(-0.2, 0.2), f.y + rnd(-0.2, 0.2), rnd(0.3, 1.1), 1, WATER, 0.05, 0, 0.3);
    }
  }
  VM.on('kill', e => {
    const f = e.foe; if (!world || world !== VM.world) return;
    if (f.k === 'drowned' && !(f.burnt === 'frost')) flows.push(() => pool(f.x + (f.slideX || 0) * 0.2, f.y + (f.slideY || 0) * 0.2, 0.95, (f.dmg[0] + f.dmg[1]) * 0.14, 7));   // frozen through, it only breaks
    if (f.k === 'ashen' || f.k === 'stoker') burst('ash', f.x, f.y, 0.5);
    if (VM.bosses[f.champ]) falls.length = 0;
  });
  VM.on('boss', e => {
    if (e.phase !== 'dead' || !world) return;
    if (e.foe.k === 'kilnfather' && world.iron) { const g = world.iron; later(3.2, () => { say('door', g.x, g.y); if (VM.fx && VM.fx.tools) VM.fx.tools.shake(4); VM.emit('log', { text: 'Something behind the iron door knocks back.', kind: 'bad' }); }); }
    if (e.foe.k === 'abbess') (world.boss.wells || []).forEach((w, i) => later(0.3 + i * 0.2, () => burst('splash', w.x, w.y)));
  });

  /* ---------- how it looks when it lands ---------- */
  const t = T();
  if (t) Object.assign(t.BURST, {
    splash(x, y, z) { t.chips(x, y, z, 22, WATER, 1.7, 3.6, .55); t.smoke(x, y, .15, 4, .16, 18, 1, .16); t.ring(x, y, 8, 1.3, .2, 13, .15); t.lit(x, y, .4, COLD, 2.4, .5, .25); },
    drip(x, y, z) { t.chips(x, y, z, 5, WATER, .6, 1.4, .3); },
    spout(x, y) { for (let i = 0; i < 4; i++) t.chips(x, y, .1 + i * .5, 16, WATER, 1.1, 5.2 - i, .7); t.smoke(x, y, .5, 8, .24, 24, 1.1, .26, .5, 1.1); t.ring(x, y, 14, 2.4, .25, 18, .22); t.lit(x, y, 1, COLD, 5, 2, .35); t.shake(2.5 * t.from(x, y, 9)); },
    foul(x, y, z) { t.chips(x, y, z, 26, FOUL, 1.6, 2.6, .5); t.smoke(x, y, z, 6, .05, 22, 1.8, .3, .5, .3); t.lit(x, y, .4, [.4, .8, .2], 2.8, .8, .4); },
    ash(x, y, z) { t.smoke(x, y, z, 14, .1, 28, 2.4, .4, .7, .4); t.chips(x, y, z, 14, [.1, .095, .09], 1.6, 2.4, .5); t.embers(x, y, z, 7, 1.2, 1.6, 1.4); },
    puff(x, y, z) { t.embers(x, y, z, 5, 1.6, 1.6, .9); t.add(t.GLOW, x, y, z, 0, 0, .6, .3, 30, 12, 1.4, .45, .08, .5); },
    vent(x, y, z) { for (let i = 0; i < 9; i++) { const p = t.add(t.GLOW, x + rnd(-.4, .4), y + rnd(-.4, .4), z, rnd(-.8, .8), rnd(-.8, .8), rnd(1, 3), rnd(.2, .5), 26, 7, 1.6, .5, .08, .7); if (p) p.drag = 2; } t.embers(x, y, z, 22, 2.4, 3, 1.2); t.smoke(x, y, z, 5, .05, 22, 1.5, .34, .5, .8); t.mark('scorch', x, y, .6, .8, undefined, .8); t.lit(x, y, z + .3, HOT, 5, 2.8, .3); t.shake(1.6 * t.from(x, y, 8)); }
  });
  VM.below = { update, strikeAt, pool, get falls() { return falls; } };
})();
