/* Vessenmoor - blows, spells, fire on the floor, and what is left lying about afterwards. */
(function () {
  'use strict';
  const VM = window.VM;
  const TAU = Math.PI * 2, RELEASE = 0.45, HIT_R = 0.45, CORPSES = 60;
  const SPEED = { ember: 9.5, shard: 8, void: 4.3 };
  const CRIT = 0.06, CRIT_X = 1.6;
  /* How far a blow moves a living foe, in metres. */
  const PUSH = { risen: 0.22, gnawer: 0.3, cantor: 0.28, warden: 0.08, drowned: 0.07, wretch: 0.34, ashen: 0.18, stoker: 0.06 };
  /* The great ones are not pushed about, do not burn away, and shake off half the cold. */
  const great = f => !!(VM.bosses && VM.bosses[f.champ]);
  let R = VM.rng(4711), nextId = 1;
  const rnd = (a, b) => a + (b - a) * R();
  const roll = p => rnd(p[0], p[1]);
  const wall = (x, y) => { const w = VM.world, i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= w.N || j >= w.N || w.cell[j * w.N + i] !== 1; };
  const alive = f => f && f.state !== 'dead';
  /* Taking a blow scuffs armour, striking and casting wear the staff, but not every time. */
  const wear = (slot, chance) => { if (VM.loot && VM.loot.wear && R() < chance && (!slot || VM.hero.gear[slot])) VM.loot.wear(VM.hero, slot); };

  /* ---------- the hero acts ---------- */
  /* hero.act is the running cast, blow or stagger; hero.t follows from its start so nobody can count it twice. */
  function busy(h) { return h.state === 'dead' || !!h.act; }
  function begin(h, act, len) { act.start = VM.time; act.len = len; h.act = act; h.state = act.k; h.t = 0; }

  function cast(id, tx, ty, foe) {
    const h = VM.hero, S = VM.spells[id], l = h.spells && h.spells[id];
    if (!S || !l || busy(h)) return false;
    const cost = S.mana(l);
    if (h.mana < cost) { VM.emit('nomana', {}); return false; }
    h.mana -= cost; h.dir = Math.atan2(ty - h.y, tx - h.x) || 0;
    begin(h, { k: 'cast', spell: id, lv: l, tx, ty, foe: foe || null, done: false }, h.d.castTime || 0.7);
    VM.emit('cast', { spell: id });
    return true;
  }

  function staff(foe) {
    const h = VM.hero; if (busy(h) || !alive(foe)) return false;
    if (Math.hypot(foe.x - h.x, foe.y - h.y) > 1.35 + (foe.size || 0.3)) return false;
    h.dir = Math.atan2(foe.y - h.y, foe.x - h.x);
    begin(h, { k: 'cast', spell: 'staff', foe, done: false }, Math.max(0.6, h.d.castTime || 0.7));
    return true;
  }

  function release(h, a) {
    if (a.spell === 'staff') {
      const f = a.foe;
      if (!alive(f) || Math.hypot(f.x - h.x, f.y - h.y) > 1.6 + (f.size || 0.3) || R() > VM.rules.hitChance(h.d.toHit, f.armour, h.level, f.level)) { VM.emit('miss', { from: h }); return; }
      hurtFoe(f, rnd(h.d.dmgMin, h.d.dmgMax), 'phys', h); wear('staff', 0.4); return;
    }
    if (alive(a.foe)) { a.tx = a.foe.x; a.ty = a.foe.y; }
    const S = VM.spells[a.spell]; let dx = a.tx - h.x, dy = a.ty - h.y; const n = Math.hypot(dx, dy);
    if (n < 0.05) { dx = Math.cos(h.dir); dy = Math.sin(h.dir); } else { dx /= n; dy /= n; }
    h.dir = Math.atan2(dy, dx); wear('staff', 0.1);
    const kind = KIND[a.spell] || 'ember'; make[kind](h, a, S, dx, dy, n);
  }

  function shot(k, x, y, z, dx, dy, life) {
    const s = { id: nextId++, k, x, y, z, dx, dy, t: 0, life, dmg: null, elem: 'fire', slow: 0, v: 0, foe: null, dead: false };
    VM.world.shots.push(s); return s;
  }
  function bolt(k, h, a, S, dx, dy) {
    const v = S.speed || SPEED[k], s = shot(k, h.x + dx * 0.35, h.y + dy * 0.35, 1.05, dx, dy, (S.range || 11) / v); s.v = v;
    s.dmg = S.dmg(a.lv, h); s.elem = S.elem || (k === 'shard' ? 'frost' : 'fire'); if (S.slow) s.slow = S.slow(a.lv, h);
    VM.emit('shot', { k, x: s.x, y: s.y });
  }
  const KIND = { ember: 'ember', shard: 'shard', skyfork: 'fork', cinderwall: 'wall', mend: 'mend', lantern: 'lantern' };
  const make = {
    ember(h, a, S, dx, dy) { bolt('ember', h, a, S, dx, dy); },
    shard(h, a, S, dx, dy) { bolt('shard', h, a, S, dx, dy); },
    fork(h, a, S, dx, dy) {
      const range = S.range || 8, max = 1 + (S.jumps ? S.jumps(a.lv, h) : 2), pts = [{ x: h.x + dx * 0.3, y: h.y + dy * 0.3, z: 1.3 }], hits = [];
      let x = h.x, y = h.y, f = alive(a.foe) && Math.hypot(a.foe.x - x, a.foe.y - y) <= range && VM.sight(x, y, a.foe.x, a.foe.y) ? a.foe : null;
      if (!f) f = nearest(x, y, range, hits, h.dir, 0.45);
      while (f && hits.length < max) { hits.push(f); pts.push({ x: f.x, y: f.y, z: 0.8 }); x = f.x; y = f.y; f = nearest(x, y, S.jumpRange || 4, hits); }
      if (!hits.length) { let d = 0.4; while (d < range && !wall(h.x + dx * d, h.y + dy * d)) d += 0.25; pts.push({ x: h.x + dx * (d - 0.25), y: h.y + dy * (d - 0.25), z: 0.7 }); }
      const s = shot('fork', pts[0].x, pts[0].y, 1.3, dx, dy, 0.25); s.pts = pts;
      VM.emit('shot', { k: 'fork', x: s.x, y: s.y, shot: s });
      const e = pts[pts.length - 1]; VM.emit('burst', { k: 'fork', x: e.x, y: e.y, z: e.z }); VM.foes.noise(e.x, e.y, 9, 0.6);
      const d = S.dmg(a.lv, h);
      for (let i = 0, m = 1; i < hits.length; i++, m *= 0.8) hurtFoe(hits[i], roll(d) * m, S.elem || 'spark', h, false, pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    },
    wall(h, a, S, dx, dy, n) {
      /* Laid across the line of aim, as far out as you pointed, stopping at stone. */
      let d = 0.6; const want = Math.min(n || 1, S.range || 8); while (d + 0.25 <= want && !wall(h.x + dx * (d + 0.25), h.y + dy * (d + 0.25))) d += 0.25;
      const cx = h.x + dx * d, cy = h.y + dy * d, half = Math.max(2, Math.round((S.width ? S.width(a.lv, h) : 4) / 1.4)), dmg = S.dmg(a.lv, h), life = S.dur ? S.dur(a.lv, h) : 4;
      VM.emit('shot', { k: 'wallfire', x: cx, y: cy });
      for (let side = -1; side <= 1; side += 2) for (let i = side < 0 ? 0 : 1; i <= half; i++) {
        const x = cx - dy * i * 0.7 * side, y = cy + dx * i * 0.7 * side; if (wall(x, y)) break;
        /* The fire runs outward from the middle. */
        pending.push({ at: VM.time + i * 0.075, world: VM.world, x, y, life: life + i * 0.12, dmg, elem: S.elem || 'fire' });
      }
      kindle();
      VM.foes.noise(cx, cy, 8, 0.5);
    },
    mend(h, a, S) {
      const v = S.dmg ? roll(S.dmg(a.lv, h)) : 12 + a.lv * 6; h.buffs.push({ k: 'heal', rate: v / 0.9, until: VM.time + 0.9 });
      VM.emit('burst', { k: 'mend', x: h.x, y: h.y, z: 0.8 });
    },
    lantern(h, a, S) {
      for (let i = h.buffs.length - 1; i >= 0; i--) if (h.buffs[i].k === 'lantern') h.buffs.splice(i, 1);
      h.buffs.push({ k: 'lantern', lv: a.lv, until: VM.time + (S.dur ? S.dur(a.lv, h) : 60) }); VM.rules.derive(h);
      VM.emit('burst', { k: 'lantern', x: h.x, y: h.y, z: 1.6 });
    }
  };

  const pending = [];
  function kindle() {
    let n = 0;
    for (let i = 0; i < pending.length; i++) {
      const p = pending[i]; if (p.world !== VM.world) continue; if (p.at > VM.time) { pending[n++] = p; continue; }
      const s = shot('wallfire', p.x, p.y, 0, 0, 0, p.life); s.dmg = p.dmg; s.elem = p.elem;
    }
    pending.length = n;
  }

  function nearest(x, y, r, skip, dir, cone) {
    const l = VM.world.foes; let best = null, bd = r;
    for (let i = 0; i < l.length; i++) {
      const f = l[i]; if (f.state === 'dead' || skip.includes(f)) continue;
      const d = Math.hypot(f.x - x, f.y - y); if (d >= bd) continue;
      if (cone && VM.foes.angle(dir, Math.atan2(f.y - y, f.x - x)) > cone) continue;
      if (VM.sight(x, y, f.x, f.y)) { bd = d; best = f; }
    }
    return best;
  }

  /* ---------- the cantor's bolt ---------- */
  /* off turns it aside, for a fan; v is its speed. A shot with a foe on it hurts the hero and nobody else. */
  function voidBolt(f, tx, ty, off = 0, v = SPEED.void) {
    const a = Math.atan2(ty - f.y, tx - f.x) + off, dx = Math.cos(a), dy = Math.sin(a);
    const s = shot('void', f.x + dx * 0.4, f.y + dy * 0.4, 1.15, dx, dy, 11 / v);
    s.foe = f; s.v = v; s.dmg = f.dmg; s.elem = 'frost'; VM.emit('shot', { k: 'void', x: s.x, y: s.y });
  }

  /* ---------- damage ---------- */
  function hurtHero(raw, elem, from) {
    const h = VM.hero; if (h.state === 'dead' || !(raw > 0)) return 0;
    const d = h.d, res = elem === 'fire' ? d.resFire : elem === 'frost' ? d.resFrost : elem === 'spark' ? d.resSpark : 0;
    const dmg = Math.max(1, Math.round(elem === 'phys' ? raw : VM.rules.hurt(raw, res || 0)));
    let dx = 0, dy = 0; if (from && from.x !== undefined) { const n = Math.hypot(h.x - from.x, h.y - from.y) || 1; dx = (h.x - from.x) / n; dy = (h.y - from.y) / n; }
    h.life -= dmg; VM.emit('heroHit', { dmg, elem, dx, dy }); if (elem === 'phys') wear(null, 0.4);
    if (h.life <= 0) {
      h.life = 0; h.act = null; h.push = null; h.buffs.length = 0; h.state = 'dead'; h.t = 0; h.deadAt = VM.time; VM.rules.derive(h); h.life = 0;
      VM.emit('heroDead', { by: from && from.name || 'the dark' }); return dmg;
    }
    /* Only a heavy blow breaks a cast, and not twice in a row: a pack must not hold you still until you die. */
    if (dmg > d.lifeMax * 0.12 && VM.time > (h.steady || 0)) { h.steady = VM.time + 1.2; begin(h, { k: 'hit' }, 0.3); }
    return dmg;
  }
  function shove(h, dx, dy, far) { const n = Math.hypot(dx, dy) || 1; if (h.state !== 'dead') h.push = { x: dx / n * far, y: dy / n * far }; }

  /* splash: true for the edge of a burst, 'tick' for standing in fire. dx, dy say which way the blow travels. */
  function hurtFoe(f, raw, elem, from, splash, dx, dy) {
    if (!alive(f) || !(raw > 0)) return 0;
    const F = VM.foes, src = from || VM.hero;
    if (dx === undefined) { dx = f.x - src.x; dy = f.y - src.y; } const far = Math.hypot(dx, dy) || 1; dx /= far; dy /= far;
    if (f.k === 'warden' && f.guard && !splash && elem !== 'spark' && f.state !== 'hit') {
      const front = F.angle(f.dir, Math.atan2(src.y - f.y, src.x - f.x)) < 0.9;
      if (front && R() < 0.3) { VM.emit('block', { foe: f }); F.wake(f); return 0; }
    }
    const crit = !splash && src === VM.hero && R() < CRIT, tick = splash === 'tick'; if (crit) raw *= CRIT_X;
    const dmg = Math.max(1, Math.round(elem === 'phys' ? raw : VM.rules.hurt(raw, f.res[elem] || 0)));
    f.life -= dmg; VM.emit('hit', { foe: f, dmg, elem, dx, dy, crit, tick }); if (crit) VM.emit('crit', { foe: f });
    if (f.life <= 0) { fell(f, src, elem, dx, dy, crit); return dmg; }
    if (!tick && !great(f)) { const p = (PUSH[f.k] || 0.16) * (f.champ ? 0.5 : 1) * (crit ? 1.6 : 1) * (splash ? 0.6 : 1); f.pushX = dx * p; f.pushY = dy * p; }
    F.wake(f); f.alert = 1; f.lastX = VM.hero.x; f.lastY = VM.hero.y; f.seenT = VM.time;
    if (f.ritual) { f.ritual = null; f.state = 'hit'; f.t = 0; f.cool = 1.2; }
    else if (dmg > f.max * f.stagger && VM.time - f.hurtT > 0.9 && f.blow !== 'slam') { f.state = 'hit'; f.t = 0; f.blow = ''; f.rate = 1; f.hurtT = VM.time; f.guard = false; if (f.ph === 'dart' || f.ph === 'lunge') { f.ph = ''; f.phT = 0.5; } }
    return dmg;
  }

  function fell(f, src, elem, dx, dy, crit) {
    const h = VM.hero, w = VM.world, over = -f.life > f.max * (crit ? 0.25 : 0.5), boss = great(f);
    f.burnt = elem === 'frost' || f.frozen > 0.3 ? 'frost' : elem === 'fire' ? 'fire' : elem === 'spark' ? 'spark' : null; f.dissolve = 0; f.frozen = 0;
    f.slide = boss ? 0 : (PUSH[f.k] || 0.2) * (over ? 3.4 : 1.8); f.slideX = dx; f.slideY = dy; f.slid = 0;
    f.life = 0; f.state = 'dead'; f.t = 0; f.guard = false; f.tilt = 0; f.ritual = null; f.pushX = f.pushY = 0; f.fellAt = VM.time; f.slow = 0; f.wakeIn = 0;
    const gap = f.level - h.level, xp = Math.max(1, Math.round(f.xp * VM.clamp(1 + gap * (gap < 0 ? 0.14 : 0.08), 0.1, 1.4)));
    VM.emit('kill', { foe: f, by: src, dx, dy, over, last: lastOne(f) }); if (over) VM.emit('overkill', { foe: f }); VM.rules.gainXp(h, xp);
    /* Raised bones already gave what they carried. */
    if (!f.raised && VM.loot) spill(VM.loot.roll({ mlvl: f.level, rng: R, champ: f.champ, source: 'foe' }), f.x, f.y);
    fresh = true;
  }
  let fresh = false;
  /* The end of a real fight, not of every stray: three down lately and nobody left who has seen you. */
  let recent = [], calm = -99;
  function lastOne(f) {
    const T = VM.time, l = VM.world.foes; if (calm > T) { calm = -99; recent.length = 0; }
    recent = recent.filter(t => T - t < 12 && t <= T); recent.push(T); if (recent.length < 3 || T - calm < 20) return false;
    for (let i = 0; i < l.length; i++) { const o = l[i]; if (o !== f && o.state !== 'dead' && o.alert && Math.hypot(o.x - f.x, o.y - f.y) < 12) return false; }
    calm = T; recent.length = 0; return true;
  }
  /* Bodies: ice on the living, and the dead slide, burn down or fall to pieces. */
  function bodies(l, dt) {
    for (let i = 0; i < l.length; i++) {
      const f = l[i];
      if (f.state !== 'dead' || f.rising) {
        if (f.slow > 0 || f.frozen > 0) f.frozen = f.state === 'dead' ? 0 : Math.min(1, Math.max(0, f.slow) / 0.6);
        /* Raised again: what fell apart draws together. */
        if (f.dissolve > 0) { f.dissolve = Math.max(0, f.dissolve - dt * 1.6); if (!f.dissolve) f.burnt = null; } continue;
      }
      if (f.slide > 0.01) { const s = f.slide * Math.min(1, dt * 8), x = f.x, y = f.y; VM.move(f, f.slideX * s, f.slideY * s); f.slide -= s; f.slid += Math.hypot(f.x - x, f.y - y); }
      if (!f.burnt || f.burnt === 'spark' || great(f) || f.dissolve >= 1) continue;
      const T = VM.time - (f.fellAt || 0);
      f.dissolve = f.burnt === 'frost' ? Math.min(1, T / 0.14) : VM.clamp((T - 0.55) / 1.7, 0, 1); if (f.dissolve > 0) f.eaten = true;
    }
  }
  /* Only so many dead can lie about; the ones that fell first go first. */
  function clearOld(l) {
    fresh = false; let n = 0; for (let i = 0; i < l.length; i++) if (l[i].state === 'dead' && !l[i].rising) n++;
    while (n > CORPSES) {
      let old = -1; for (let i = 0; i < l.length; i++) if (l[i].state === 'dead' && !l[i].rising && (old < 0 || (l[i].fellAt || 0) < (l[old].fellAt || 0))) old = i;
      l.splice(old, 1); n--;
    }
  }
  /* ---------- things on the floor ---------- */
  function spill(list, x, y) { if (list) for (let i = 0; i < list.length; i++) { const g = list[i]; if (g) drop(g.gold && !g.kind ? { gold: g.gold } : { item: g }, x, y); } }
  function drop(what, x, y) {
    const w = VM.world; let bx = x, by = y;
    const taken = (px, py) => { for (let i = 0; i < w.drops.length; i++) if (Math.hypot((w.drops[i].ex ?? w.drops[i].x) - px, (w.drops[i].ey ?? w.drops[i].y) - py) < 0.5) return true; return false; };
    const turn0 = R() * TAU;
    search: for (let r = 0.35; r < 3; r += 0.4) for (let k = 0; k < 8; k++) {
      const px = x + Math.cos(turn0 + k / 8 * TAU) * r, py = y + Math.sin(turn0 + k / 8 * TAU) * r;
      if (VM.free(px, py, 0.2) && !taken(px, py) && VM.sight(x, y, px, py)) { bx = px; by = py; break search; }
    }
    /* It leaves from where it was and lands at ex, ey. */
    const d = { id: nextId++, x, y, z: 0, sx: x, sy: y, ex: bx, ey: by, t: 0 }; if (what.item) d.item = what.item; else d.gold = what.gold;
    w.drops.push(d); VM.emit('drop', { drop: d }); return d;
  }

  /* Thrown up, down after .4 s, one low bounce and a short skid. */
  function toss(d, dt) {
    d.t += dt; if (d.ex === undefined) return;
    if (d.t >= 0.62) { d.x = d.ex; d.y = d.ey; d.z = 0; return; }
    const u = d.t < 0.4 ? d.t / 0.4 * 0.86 : 0.86 + 0.14 * (1 - Math.pow(1 - (d.t - 0.4) / 0.22, 2));
    d.x = d.sx + (d.ex - d.sx) * u; d.y = d.sy + (d.ey - d.sy) * u;
    d.z = d.t < 0.4 ? Math.sin(d.t / 0.4 * Math.PI) * 0.9 : Math.sin((d.t - 0.4) / 0.22 * Math.PI) * 0.14;
  }

  function open(p) {
    if (!p || p.open || !/^(chest|barrel|urn|tomb)$/.test(p.k)) return false;
    const w = VM.world, h = VM.hero, breaks = p.k === 'barrel' || p.k === 'urn'; p.open = true;
    const list = VM.loot && VM.loot.roll({ mlvl: VM.foes.depth(w.level) + (p.k === 'chest' ? 1 : 0), rng: R, champ: false, source: p.k === 'urn' ? 'barrel' : p.k }) || [];
    let magic = 0; for (let i = 0; i < list.length; i++) if (list[i] && list[i].magic > magic) magic = list[i].magic;
    VM.emit(breaks ? 'barrel' : p.k, { prop: p, magic });
    if (breaks && p.solid) { p.solid = false; w.solid[Math.floor(p.y) * w.N + Math.floor(p.x)] = 0; }
    /* Things land on the opener's side, never behind the box. */
    const a = Math.atan2(h.y - p.y, h.x - p.x), r = breaks ? 0.2 : 1; let x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
    if (!VM.free(x, y, 0.2)) { x = h.x; y = h.y; }
    spill(list, x, y);
    /* A first chest always holds a second spell, once per hero: one bolt alone gets dull. */
    if (VM.loot && p.k === 'chest' && !h.firstTome) { h.firstTome = true; if (!h.spells.shard) spill([VM.loot.make('tome_shard')], x, y); }
    VM.foes.noise(p.x, p.y, p.k === 'tomb' ? 7 : 6, 0.45);
    if (p.k === 'tomb' && R() < 0.3) VM.foes.emerge(p.x + Math.cos(a + 1.2) * 1.6, p.y + Math.sin(a + 1.2) * 1.6, w.level || 1);
    return true;
  }

  /* ---------- every frame ---------- */
  function burst(s) { s.dead = true; VM.emit('burst', { k: s.k, x: s.x, y: s.y, z: s.z }); }
  function fly(s, dt) {
    const v = s.v || SPEED[s.k], n = Math.max(1, Math.ceil(v * dt / 0.2)), st = v * dt / n, h = VM.hero, l = VM.world.foes;
    for (let i = 0; i < n; i++) {
      const nx = s.x + s.dx * st, ny = s.y + s.dy * st;
      if (wall(nx, ny)) {
        /* Your own bolt slips past a corner it only brushes: if you can see a foe you can hit it. */
        const g = s.foe ? 0 : !wall(nx - s.dy * 0.22, ny + s.dx * 0.22) ? 0.22 : !wall(nx + s.dy * 0.22, ny - s.dx * 0.22) ? -0.22 : 0;
        if (!g) { burst(s); splash(s, null); return; }
        s.x = nx - s.dy * g; s.y = ny + s.dx * g; continue;
      }
      s.x = nx; s.y = ny;
      if (s.foe) {
        if (h.state !== 'dead' && Math.hypot(h.x - nx, h.y - ny) < 0.4) { burst(s); hurtHero(roll(s.dmg), s.elem, s.foe); return; }
        continue;
      }
      for (let k = 0; k < l.length; k++) {
        const f = l[k]; if (f.state === 'dead') continue;
        const dx = f.x - nx, dy = f.y - ny, r = Math.max(f.size + 0.1 || 0, HIT_R * (f.scale > 1 ? f.scale : 1)); if (dx * dx + dy * dy > r * r) continue;
        burst(s);
        const got = hurtFoe(f, roll(s.dmg), s.elem, h, false, s.dx, s.dy);
        if (s.k === 'shard' && got && alive(f)) f.slow = Math.max(f.slow, (s.slow || 2) * (great(f) ? 0.5 : 1));
        splash(s, f); return;
      }
    }
  }
  function splash(s, hit) {
    if (s.foe) return;
    VM.foes.noise(s.x, s.y, 7, 0.45); if (s.k !== 'ember') return;
    const l = VM.world.foes, x = s.x - s.dx * 0.1, y = s.y - s.dy * 0.1;
    for (let i = 0; i < l.length; i++) {
      const f = l[i]; if (f === hit || f.state === 'dead' || Math.hypot(f.x - x, f.y - y) > 1.05 || !VM.sight(x, y, f.x, f.y)) continue;
      hurtFoe(f, roll(s.dmg) * 0.35, s.elem, VM.hero, true, f.x - x, f.y - y);
    }
  }
  function burnFloor(s) {
    const l = VM.world.foes;
    for (let i = 0; i < l.length; i++) {
      const f = l[i]; if (f.state === 'dead' || VM.time < (f.burnT || 0) || Math.hypot(f.x - s.x, f.y - s.y) > 0.6) continue;
      f.burnT = VM.time + 0.5; hurtFoe(f, roll(s.dmg) * 0.5, s.elem, VM.hero, 'tick');
    }
  }

  function heroTick(h, dt) {
    if (h.state === 'dead') { h.t = VM.time - (h.deadAt || VM.time); return; }
    const a = h.act;
    if (a) {
      h.state = a.k; h.t = VM.time - a.start;
      if (a.k === 'cast' && !a.done && h.t >= a.len * RELEASE) { a.done = true; release(h, a); }
      if (h.act === a && h.t >= a.len) { h.act = null; h.state = 'idle'; h.t = 0; }
    }
    if (h.push) {
      const s = Math.min(1, dt * 10), x = h.push.x * s, y = h.push.y * s; VM.move(h, x, y); h.push.x -= x; h.push.y -= y;
      if (Math.abs(h.push.x) + Math.abs(h.push.y) < 0.03) h.push = null;
    }
    const d = h.d; let life = d.lifeRegen || 0, mana = d.manaRegen || 0, over = false;
    for (let i = h.buffs.length - 1; i >= 0; i--) {
      const b = h.buffs[i];
      if (b.k === 'heal') life += b.rate; else if (b.k === 'restore') mana += b.rate;
      if (VM.time >= b.until) { h.buffs.splice(i, 1); if (b.k !== 'heal' && b.k !== 'restore') over = true; }
    }
    if (over) VM.rules.derive(h);
    h.life = Math.min(h.d.lifeMax, h.life + life * dt); h.mana = Math.min(h.d.manaMax, h.mana + mana * dt);
  }

  function update(dt) {
    const w = VM.world, h = VM.hero; if (!w || !h) return;
    if (!w.shots) w.shots = []; if (!w.drops) w.drops = [];
    heroTick(h, dt); if (pending.length) kindle();
    const s = w.shots;
    for (let i = 0; i < s.length; i++) {
      const o = s[i]; if (o.dead) continue;
      o.t += dt; if (o.t >= o.life) { if (SPEED[o.k]) burst(o); o.dead = true; continue; }
      if (o.k === 'wallfire') burnFloor(o); else if (SPEED[o.k]) fly(o, dt);
    }
    let n = 0; for (let i = 0; i < s.length; i++) if (!s[i].dead) s[n++] = s[i]; s.length = n;
    for (let i = 0; i < w.drops.length; i++) if (w.drops[i].t < 5) toss(w.drops[i], dt);
    if (w.foes) bodies(w.foes, dt); if (fresh) clearOld(w.foes);
  }

  VM.combat = { cast, staff, hurtHero, hurtFoe, open, update, drop, spill, voidBolt, shove, busy: () => busy(VM.hero), seed: s => { R = VM.rng(s); } };
})();
