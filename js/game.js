/* Vessenmoor - the game loop: input, walking, picking things up, travelling and saving. */
(function () {
  'use strict';
  const VM = window.VM, KEY = 'vessenmoor-saves', TAU = Math.PI * 2;
  const G = VM.game = { hover: null, castHeld: null };
  const $ = id => document.getElementById(id);
  let canvas, worlds = {}, slot = null, seed = 1, order = null, last = 0, saveT = 0, busyTravel = false;
  const mouse = { x: 0, y: 0, left: false, right: false, touch: false, shift: false, since: 0 }, stick = { x: 0, y: 0 }, keys = new Set();
  let pace = 0, wayX = 1, wayY = 0, wish = null, heldWas = null, fresh = false;   // how fast the legs are going (0..1), where to, and the next blow asked for
  VM.time = 0;

  /* ---- saving ---- */
  const readAll = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const writeAll = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { VM.emit('log', { text: 'This device refused to save the game.', cls: 'bad' }); } };
  G.saves = () => readAll().map(s => ({ name: s.hero.name, slot: s.slot, level: s.hero.level, place: s.place }));
  G.remove = id => writeAll(readAll().filter(s => s.slot !== id));
  function save() {
    const h = VM.hero, w = VM.world; if (!h || !w || !slot) return; if (h.held) { VM.loot.add(h, h.held) && (h.held = null); }
    const { act, push, d, buffs, phase, held, target, ...keep } = h; if (h.held) keep.pack = keep.pack.slice();
    if (h.state === 'dead') { keep.life = 1; } keep.state = 'idle';
    const all = readAll().filter(s => s.slot !== slot); all.unshift({ slot, place: w.place, level: w.level || 0, seed, hero: keep }); writeAll(all.slice(0, 8));
  }
  G.save = save;

  /* ---- places ---- */
  const newSeed = () => (crypto.getRandomValues(new Uint32Array(1))[0] | 1) >>> 0;
  async function travel(place, level, from) {
    if (busyTravel) return; busyTravel = true; order = null; G.hover = null; mouse.left = mouse.right = false; const cover = $('loading'); let tries = 0;
    try {
      const who = VM.hero;
      for (const g of place === 'crypt' ? level > 1 ? ['crypt', 'crypt' + level] : ['crypt'] : ['village']) while (!VM.assets.ready(g)) { if (cover) cover.hidden = false; try { await VM.assets.group(g); } catch (e) { if (++tries > 5) throw e; await new Promise(r => setTimeout(r, 1200)); } }
      if (!who || VM.hero !== who) return;                 // left for the first screen while the place was loading
      const id = place + (level || ''); let w = worlds[id];
      if (!w) { w = worlds[id] = place === 'village' ? VM.makeVillage() : VM.makeCrypt((seed + level * 7919) >>> 0, level); w.shots = w.shots || []; w.foes = w.foes || []; w.drops = w.drops || []; }
      VM.world = w; const h = VM.hero, at = from === 'down' && w.down ? w.down : from === 'up' && w.up ? w.up : w.start;
      h.x = at.x; h.y = at.y; h.dir = at.dir ?? w.start.dir ?? .8; h.act = null; h.push = null; h.state = 'idle'; w.shots.length = 0;
      if (from && from !== 'start') { const q = spot(at); h.x = q.x; h.y = q.y; }
      pace = 0; wish = null; VM.scene.enter(w); VM.assets.keep(place === 'crypt' ? ['crypt' + level, 'crypt' + (level + 1)] : []); VM.emit('place', { place, level, fresh }); fresh = false; save();
      if (place === 'crypt' && VM.levels[level + 1]) VM.assets.later('crypt' + (level + 1));   // the next level down, while this one is walked
    } finally { busyTravel = false; if (cover) cover.hidden = true; }
  }
  const spot = p => { for (let r = 0; r < 2; r += .3) for (let k = 0; k < 8; k++) { const x = p.x + Math.cos(k / 8 * TAU) * r, y = p.y + Math.sin(k / 8 * TAU) * r; if (VM.free(x, y)) return { x, y }; } return p; };
  G.travel = travel;

  G.newGame = async name => { VM.hero = VM.rules.newHero(String(name || '').trim().slice(0, 16) || 'Nobody'); slot = 's' + Date.now().toString(36); seed = newSeed(); worlds = {}; fresh = true; await travel('village', 0, 'start'); };
  /* A hero that is never written down: no slot, so save() has nowhere to put it. */
  G.play = async (hero, s) => { VM.hero = hero; slot = null; seed = s >>> 0; worlds = {}; fresh = true; await travel('village', 0, 'start'); };
  G.load = async id => {
    const s = readAll().find(q => q.slot === id); if (!s) return; const h = Object.assign({ buffs: [], t: 0, state: 'idle' }, s.hero); VM.hero = h; for (const it of [...h.pack.map(p => p.item), ...h.belt, ...Object.values(h.gear), h.held]) if (it) it.name = VM.loot.nameOf(it); /* older saves carry older names */ VM.rules.derive(h); h.life = Math.max(1, Math.min(h.life, h.d.lifeMax)); h.mana = Math.min(h.mana, h.d.manaMax);
    slot = id; seed = newSeed(); worlds = {}; await travel('village', 0, 'start');
  };
  G.quit = () => { VM.labels.off(); const h = VM.hero; if (h && h.state === 'dead') G.wakeUp(); save(); VM.world = null; VM.hero = null; slot = null; order = null; wish = null; G.hover = null; stick.x = stick.y = 0; };
  G.wakeUp = () => { const h = VM.hero; h.act = h.push = null; h.state = 'idle'; h.buffs = []; h.gold = Math.floor(h.gold * .85); VM.rules.derive(h); h.life = h.d.lifeMax; h.mana = h.d.manaMax; };
  G.respawn = () => { G.wakeUp(); VM.fx.hurt = 0; return travel('village', 0, 'start'); };

  /* ---- things the screens ask for ---- */
  G.useBelt = i => { const h = VM.hero, it = h && h.belt[i]; if (it && h.state !== 'dead') VM.loot.use(h, it); };
  G.dropItem = it => { const h = VM.hero; VM.loot.remove(h, it); if (h.held === it) h.held = null; VM.combat.drop({ item: it }, h.x, h.y); };
  G.setSpell = (side, id) => { VM.hero[side] = id; };
  G.stick = (x, y) => { stick.x = x; stick.y = y; if (x || y) order = null; };

  /* The hand button: whatever is closest, people and loot first. */
  function closest() {
    const w = VM.world, h = VM.hero; let best = null, bs = 2.4; const t = (o, x, y, b = 0) => { const d = Math.hypot(x - h.x, y - h.y) + b; if (d < bs) { bs = d; best = o; } };
    for (const p of w.people || []) t({ person: p, label: p.name }, p.x, p.y, -.4); for (const d of w.drops) t({ drop: d }, d.x, d.y, -.3);
    if (w.place === 'crypt') for (const p of w.props) if (!p.open && /^(chest|barrel|tomb|urn)$/.test(p.k) && VM.scene.sees(p.x, p.y)) t({ prop: p }, p.x, p.y);
    if (w.up) t({ stair: 'up', prop: w.up }, w.up.x, w.up.y); if (w.down) t({ stair: 'down', prop: w.down }, w.down.x, w.down.y); return best;
  }
  G.tapAct = () => { if (!alive()) return; const c = closest(); if (c) order = aim(c); };
  /* Orders given by the demonstration: the same ones a click gives. */
  G.order = o => { order = !o ? null : o.x !== undefined ? { o: null, t: o, path: null, think: 0, tries: 0, reach: 0 } : aim(o); };
  G.idle = () => !order && !busyTravel;
  const alive = () => VM.hero && VM.world && VM.hero.state !== 'dead' && !VM.ui.paused && !busyTravel;

  function aim(o) {
    const t = o.foe || o.drop || o.prop || o.person;
    const reach = o.foe ? 1.35 * (o.foe.scale || 1) : o.drop ? .75 : o.stair ? .7 : o.person ? 1.35 : t.k === 'tomb' ? 1.7 : 1.15;
    return { o, t, reach, path: null, think: 0, tries: 0 };
  }

  function act(o) {
    const h = VM.hero, w = VM.world;
    if (o.drop) {
      const d = o.drop; if (!w.drops.includes(d)) return;
      if (d.item) { if (!VM.loot.add(h, d.item)) { VM.emit('full'); return; } VM.emit('pickup', { item: d.item }); VM.emit('log', { text: d.item.name, cls: VM.ui.tint(d.item) || 'text' }); } else { h.gold += d.gold; VM.emit('pickup', { gold: d.gold }); }
      w.drops.splice(w.drops.indexOf(d), 1);
    } else if (o.person) { const p = o.person; p.dir = Math.atan2(h.y - p.y, h.x - p.x); p.talk = 1; VM.emit('talk', { who: p }); if (p.onTalk) p.onTalk(p); }
    else if (o.stair) {
      if (w.place === 'village') travel('crypt', 1, 'up'); else if (o.stair === 'up') w.level > 1 ? travel('crypt', w.level - 1, 'down') : travel('village', 0, 'down');
      else if (VM.levels[w.level + 1]) travel('crypt', w.level + 1, 'up');
    } else if (o.prop) VM.combat.open(o.prop);
  }

  /* ---- walking ---- */
  /* The legs take a moment to get going and a moment to stop. `hard` 0..1 is how far the stick is pushed. */
  function step(dx, dy, dt, hard = 1) {
    const h = VM.hero, l = Math.hypot(dx, dy); if (l < 1e-4) return false; const a = Math.atan2(dy, dx); dx /= l; dy /= l;
    if (dx * wayX + dy * wayY < -.2) pace *= .45;                                 // turning on the heel costs speed
    pace = pace < hard ? Math.min(hard, Math.max(pace, .3) + dt * 6.5) : Math.max(hard, pace - dt * 8);
    turn(h, a, dt * 17);
    if (!walk(dx, dy, a, dt)) { pace = Math.min(pace, .4); return false; }
    wayX = dx; wayY = dy; h.state = 'walk'; return true;
  }
  function walk(dx, dy, a, dt) {
    const h = VM.hero, v = h.d.walk * pace * dt, x = h.x, y = h.y;
    if (!tryTo(dx * v, dy * v)) for (let k = 0; k < 4; k++) { const t = a + (k & 1 ? -1 : 1) * (k < 2 ? .7 : 1.25); if (tryTo(Math.cos(t) * v * .8, Math.sin(t) * v * .8)) break; }
    const gone = Math.hypot(h.x - x, h.y - y); if (gone <= v * .12) return false;
    const was = h.phase || 0; h.phase = was + gone / 1.43;
    if (Math.floor(was * 2) !== Math.floor(h.phase * 2)) VM.emit('step', { surface: VM.world.surface ? VM.world.surface(h.x, h.y) : 'stone', who: 'hero', x: h.x, y: h.y });
    return true;
  }
  function tryTo(mx, my) {
    const h = VM.hero, w = VM.world, sx = h.x, sy = h.y; if (!VM.move(h, mx, my)) return false; let bad = w.foes && VM.foes.blocked(h.x, h.y, .24) && !VM.foes.blocked(sx, sy, .24);
    if (!bad && w.people) for (const p of w.people) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < .5 && d < Math.hypot(p.x - sx, p.y - sy)) { bad = true; break; } }
    if (bad) { h.x = sx; h.y = sy; } return !bad;
  }
  /* Nothing more to walk to: the last step carries on for a hand's breadth. */
  function rest(dt) {
    const h = VM.hero; if (pace > .08) { pace *= Math.exp(-dt * 15); if (walk(wayX, wayY, Math.atan2(wayY, wayX), dt)) { h.state = pace > .3 ? 'walk' : 'idle'; return; } }
    pace = 0; h.state = 'idle';
  }
  const turn = (h, a, k) => { let d = ((a - h.dir) % TAU + TAU * 1.5) % TAU - Math.PI; h.dir += d * Math.min(1, k); };

  const strike = (side, tx, ty, foe) => {
    const h = VM.hero, id = h[side]; if (h.act) return; pace = 0; h.dir = Math.atan2(ty - h.y, tx - h.x);
    if (!id || id === 'staff') { if (foe && Math.hypot(foe.x - h.x, foe.y - h.y) < 1.7 * (foe.scale || 1)) VM.combat.staff(foe); return; }
    VM.combat.cast(id, tx, ty, foe);
  };
  /* On a touch screen the nearest enemy in front is the target. */
  const autoAim = () => { const h = VM.hero; let best = null, bs = 1e9; for (const f of VM.world.foes || []) { if (f.state === 'dead' || !VM.scene.sees(f.x, f.y)) continue; const d = Math.hypot(f.x - h.x, f.y - h.y); if (d > 10) continue; let a = Math.abs(((Math.atan2(f.y - h.y, f.x - h.x) - h.dir) % TAU + TAU * 1.5) % TAU - Math.PI); const s = d + a * 1.6; if (s < bs) { bs = s; best = f; } } return best; };

  /* A press during a cast is kept and thrown as soon as the hands are free. */
  const want = (side, tx, ty, foe) => { wish = { side, tx, ty, foe, until: VM.time + .55 }; };
  function control(dt) {
    const h = VM.hero, S = VM.scene, tap = G.castHeld && G.castHeld !== heldWas; heldWas = G.castHeld;
    if (h.act) { pace = 0; if (tap) want(G.castHeld); return; }
    if (wish) {
      const q = wish; wish = null; if (VM.time < q.until) {
        const f = q.tx === undefined ? autoAim() : q.foe && q.foe.state !== 'dead' ? q.foe : null, far = f && h[q.side] === 'staff' && Math.hypot(f.x - h.x, f.y - h.y) > 1.35 * (f.scale || 1);
        if (!far) { strike(q.side, f ? f.x : q.tx ?? h.x + Math.cos(h.dir) * 6, f ? f.y : q.ty ?? h.y + Math.sin(h.dir) * 6, f); if (h.act) return; }
      }
    }
    if (G.castHeld) {
      const f = autoAim(), side = G.castHeld; order = null; if (f && h[side] === 'staff' && Math.hypot(f.x - h.x, f.y - h.y) > 1.35 * (f.scale || 1)) order = aim({ foe: f }), order.side = side;
      else { strike(side, f ? f.x : h.x + Math.cos(h.dir) * 6, f ? f.y : h.y + Math.sin(h.dir) * 6, f); if (h.act) return; }
    }
    if (mouse.right) { const p = S.at(mouse.x, mouse.y), f = G.hover && G.hover.foe; strike('right', f ? f.x : p.x, f ? f.y : p.y, f); if (h.act) { order = null; return; } }
    if (mouse.left && mouse.shift) { const p = S.at(mouse.x, mouse.y), f = G.hover && G.hover.foe; strike('left', f ? f.x : p.x, f ? f.y : p.y, f); if (h.act) { order = null; return; } }
    let kx = 0, ky = 0; if (keys.has('ArrowUp')) ky--; if (keys.has('ArrowDown')) ky++; if (keys.has('ArrowLeft')) kx--; if (keys.has('ArrowRight')) kx++;
    if (stick.x || stick.y) { kx = stick.x; ky = stick.y; }
    if (kx || ky) { order = null; const gx = kx / 2 + ky, gy = ky - kx / 2; if (!step(gx, gy, dt, stick.x || stick.y ? VM.clamp(Math.hypot(kx, ky) * 1.15, .35, 1) : 1)) h.state = 'idle'; return; }
    if (mouse.left && !order && VM.time - mouse.since > .16) {                    // holding the button keeps walking
      const f = G.hover && G.hover.foe; if (f) order = aim(G.hover); else { const p = S.at(mouse.x, mouse.y), dx = p.x - h.x, dy = p.y - h.y; if (Math.hypot(dx, dy) > .3) { if (!step(dx, dy, dt)) h.state = 'idle'; return; } }
    }
    if (!order) { rest(dt); return; }
    const o = order, t = o.t, d = Math.hypot(t.x - h.x, t.y - h.y);
    if (o.o && o.o.foe) {
      const f = o.o.foe; if (f.state === 'dead') { order = null; h.state = 'idle'; return; }
      const side = o.side || 'left', id = h[side]; if (id !== 'staff' && d < 9 && VM.sight(h.x, h.y, f.x, f.y)) { strike(side, f.x, f.y, f); if (h.act || h.mana < 5) { if (!mouse.left && !G.castHeld) order = null; return; } }
      if (id === 'staff' && d < o.reach && VM.sight(h.x, h.y, f.x, f.y)) { strike(side, f.x, f.y, f); if (!mouse.left && !G.castHeld) order = null; return; }
    } else if (o.o && d < o.reach) { order = null; h.state = 'idle'; h.dir = Math.atan2(t.y - h.y, t.x - h.x); act(o.o); return; }
    o.think -= dt;
    if (!o.path || (o.think <= 0 && o.o && o.o.foe)) { o.think = .35; let q = VM.free(t.x, t.y, .1) ? t : near(t, h); o.path = q ? VM.path(h.x, h.y, q.x, q.y) : null; if (!o.path) { if (++o.tries > 2 || !o.o || !o.o.foe) { order = null; } h.state = 'idle'; return; } }
    const n = o.path[0]; if (!n) { if (o.o && d < o.reach + .5 && !o.o.foe) { const q = o.o; order = null; h.state = 'idle'; act(q); return; } order = null; h.state = 'idle'; return; }
    const nd = Math.hypot(n.x - h.x, n.y - h.y); if (nd < Math.max(.06, h.d.walk * dt)) { o.path.shift(); if (!o.path.length) { if (!o.o) order = null; rest(dt); return; } }
    const m = o.path[0], left = o.path.length > 1 ? 9 : Math.hypot(m.x - h.x, m.y - h.y) - (o.o ? o.reach : 0);
    if (!step(m.x - h.x, m.y - h.y, dt, VM.clamp(left * 2.6 + .3, .3, 1))) { o.stuck = (o.stuck || 0) + dt; h.state = 'idle'; if (o.stuck > .3) { o.stuck = 0; o.path = null; if (++o.tries > 3) order = null; } }
  }
  /* A free place beside something solid, on the side the hero comes from. */
  const near = (t, h) => { let best = null, bs = 1e9; for (let r = .5; r < 2.4; r += .3) { for (let k = 0; k < 16; k++) { const x = t.x + Math.cos(k / 16 * TAU) * r, y = t.y + Math.sin(k / 16 * TAU) * r; if (!VM.free(x, y)) continue; const d = Math.hypot(x - h.x, y - h.y) + r * 3; if (d < bs) { bs = d; best = { x, y }; } } if (best) break; } return best; };

  /* A click near a foe means the foe. Exact hits win, then loot, then whoever stands closest to the pointer. */
  const pick = (px, py, touch) => {
    const tag = VM.labels.at(px, py, touch); if (tag) return tag;
    const S = VM.scene, hit = S.pick(px, py, touch), w = VM.world; if (hit && (hit.foe || hit.drop) || !w || !w.foes) return hit;
    const g = S.at(px, py), z = VM.view.css || 1; let best = null, bs = (touch ? 74 : 48) * Math.max(.7, z);
    for (const f of w.foes) {
      if (f.state === 'dead' || Math.abs(f.x - g.x) > 4 || Math.abs(f.y - g.y) > 4 || !(f.see > .4) || !S.sees(f.x, f.y)) continue;
      const q = S.to(f.x, f.y, .8 * (f.scale || 1)), d = Math.hypot(q.x - px, (q.y - py) * .7); if (d < bs) { bs = d; best = f; }
    }
    return best ? { foe: best, label: best.name } : hit;
  };

  /* ---- a controller ---- */
  let pads = false, padWas = 0, padMoved = false, padHold = null;
  const PAD_BELT = { 4: 0, 5: 1, 12: 0, 15: 1, 13: 2, 14: 3 };
  function pad() {
    if (!pads || !navigator.getGamepads) return; let p = null; for (const q of navigator.getGamepads()) if (q && q.connected) { p = q; break; } if (!p) return;
    let now = 0; for (let i = 0; i < Math.min(16, p.buttons.length); i++) if (p.buttons[i].pressed || p.buttons[i].value > .4) now |= 1 << i;
    const x = p.axes[0] || 0, y = p.axes[1] || 0, l = Math.hypot(x, y), down = now & ~padWas, hit = i => down >> i & 1; padWas = now;
    if (down || l > .5) { if (VM.demo && VM.demo.touch && VM.demo.touch()) return; if (down && VM.cine && VM.cine.skip && VM.cine.skip()) return; }
    if (VM.ui.screen === 'camp') { if (hit(0)) { const b = document.querySelector('#camp .go:not(:disabled)'); if (b) b.click(); else VM.ui.campKey && VM.ui.campKey({ key: 'Enter', target: document.body }); } return; }
    if (hit(9)) VM.ui.toggle('menu'); if (hit(3)) VM.ui.toggle('bag'); if (hit(8)) VM.ui.toggle('map');
    if (l > .22) { const k = Math.min(1, (l - .22) / .7) / l; G.stick(x * k, y * k); padMoved = true; } else if (padMoved) { padMoved = false; G.stick(0, 0); }
    if (!alive()) return; if (hit(0)) G.tapAct(); for (const b in PAD_BELT) if (hit(b)) G.useBelt(PAD_BELT[b]);
    const hold = now >> 7 & 1 || now >> 1 & 1 ? 'right' : now >> 6 & 1 || now >> 2 & 1 ? 'left' : null; if (hold !== padHold) { padHold = hold; G.castHeld = hold; }
  }

  /* ---- pointer and keys ---- */
  function press(e) {
    if (fingers.size > 1) return;
    if (e.pointerType === 'touch' && !e.isPrimary && (stick.x || stick.y) === 0) return; if (!alive()) return; if (VM.ui.talking) { return; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.touch = e.pointerType === 'touch'; mouse.shift = e.shiftKey; mouse.since = VM.time; const h = VM.hero;
    if (h.held) { G.dropItem(h.held); return; }
    G.hover = pick(mouse.x, mouse.y, mouse.touch); const foe = G.hover && G.hover.foe, throwIt = side => { const p = VM.scene.at(mouse.x, mouse.y); want(side, p.x, p.y, foe); };
    if (VM.ui.second(e)) { mouse.right = true; throwIt('right'); return; } if (e.button) return; mouse.left = true; if (mouse.shift) { throwIt('left'); return; } if (foe && h.act && h.left !== 'staff') throwIt('left');
    if (G.hover) order = aim(G.hover); else { const p = VM.scene.at(mouse.x, mouse.y); order = { o: null, t: p, path: null, think: 0, tries: 0, reach: 0 }; if (!VM.free(p.x, p.y)) { const q = near(p, h); if (q) order.t = q; } }
  }
  function release(e) { if (e.button === 2) mouse.right = false; else mouse.left = mouse.right = false; if (e.pointerType === 'touch') { mouse.left = mouse.right = false; } }

  /* F does what the second button does, for a trackpad that has none */
  function castKey(e) {
    if (e.key.toLowerCase() !== 'f') return; if (e.type === 'keyup') { mouse.right = false; return; }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || VM.ui.screen !== 'play' || VM.ui.menuOpen || VM.ui.talking || /INPUT|TEXTAREA/.test(document.activeElement.tagName) || $('help').open || !alive() || VM.hero.held) return;
    mouse.right = true; const p = VM.scene.at(mouse.x, mouse.y); want('right', p.x, p.y, G.hover && G.hover.foe);
  }

  /* ---- nearer and further: wheel, two fingers, or + and - ---- */
  let zoomT = 0, pinch = 0; const fingers = new Map();
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  function zoomBy(k) { if (VM.ui.screen !== 'play' || VM.cam) return; VM.scene.zoom(VM.scene.zoom() * k); clearTimeout(zoomT); zoomT = setTimeout(VM.ui.saveSettings, 400); }
  function zoomInput() {
    canvas.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode ? 400 : 1); zoomBy(Math.exp(-VM.clamp(d, -120, 120) * (e.ctrlKey ? .008 : .0011))); }, { passive: false });
    canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { pinch = gap(); order = null; mouse.left = mouse.right = false; } }, true);
    addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY; if (fingers.size === 2) { const g = gap(); zoomBy(g / pinch); pinch = g; } });
    const lift = e => { if (fingers.delete(e.pointerId) && fingers.size === 2) pinch = gap(); }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || VM.ui.screen !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === '-' || e.key === '_') zoomBy(1 / 1.12); else if (e.key === '+' || e.key === '=') zoomBy(1.12); else if (e.key === '0') zoomBy(1 / VM.scene.zoom()); });
  }

  function boot() {
    canvas = $('game'); let ok = false; try { ok = VM.gl.init(canvas); } catch (e) { console.error(e); }
    if (!ok) { const m = $('nogl') || document.body.appendChild(Object.assign(document.createElement('p'), { id: 'nogl' })); m.setAttribute('role', 'alert'); m.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#0b0a09;color:#c9b99a;font:18px serif;padding:2em;text-align:center;z-index:99'; m.textContent = 'Vessenmoor needs WebGL 2, and this browser does not offer it. Try a newer browser, or turn on hardware acceleration.'; return; }
    const fit = () => VM.gl.size(innerWidth, innerHeight, devicePixelRatio || 1); fit(); addEventListener('resize', fit); VM.gl.warm(); setTimeout(VM.paintVillage, 0);
    addEventListener('keydown', castKey); addEventListener('keyup', castKey);
    zoomInput(); canvas.addEventListener('pointerdown', press); addEventListener('pointerup', release); addEventListener('pointercancel', release);
    addEventListener('pointermove', e => { if (e.pointerType === 'touch' && e.target !== canvas) return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.shift = e.shiftKey; mouse.over = e.target === canvas; mouse.touch = e.pointerType === 'touch'; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && VM.ui.screen === 'play' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { keys.add(e.key); if (!VM.ui.menuOpen) e.preventDefault(); } mouse.shift = e.shiftKey; });
    addEventListener('keyup', e => { keys.delete(e.key); mouse.shift = e.shiftKey; }); addEventListener('blur', () => { keys.clear(); mouse.left = mouse.right = false; G.castHeld = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
    addEventListener('gamepadconnected', () => { pads = true; });
    VM.on('portal', () => { if (VM.world && VM.world.place === 'crypt') setTimeout(() => travel('village', 0, 'start'), 700); });
    VM.on('heroDead', () => { order = wish = null; pace = 0; mouse.left = mouse.right = false; });
    VM.assets.start(); VM.ui.init(); requestAnimationFrame(loop);
  }

  function loop(ts) {
    requestAnimationFrame(loop); const raw = (ts - last) / 1000; last = ts; const dt = Math.min(.05, Math.max(0, raw)), wait = busyTravel || !VM.world;
    /* before the picture is drawn, since a new size clears it; sheets still on their way up get a small part of each frame */
    if (wait) VM.gl.pump(VM.clamp(raw * 600, 30, 400)); else { VM.gl.tune(raw); VM.gl.pump(VM.clamp(raw * 150, 2, 100)); }
    G.frame(dt);
  }
  /* Time bends for heavy blows and big moments: freeze holds the world for a few hundredths, slow runs it at a fraction. */
  let hold = 0, slowK = 1, slowFor = 0, held = 0, since = 1;
  /* blows that land close together share one short stop, or a quick fight stutters */
  VM.freeze = s => { if (since > .25) held = since = 0; s = Math.min(s, .08 - held); if (s > hold) { held += s - hold; hold = s; } };
  VM.slow = (k, s) => { slowK = k; slowFor = s; };
  const bend = dt => { since += dt; if (slowFor > 0) { slowFor -= dt; dt *= slowK; } if (hold > 0) { hold -= dt; dt = 0; } return dt; };
  G.frame = real => {
    VM.real = real; pad(); if (VM.cine && VM.cine.update) VM.cine.update(real); if (VM.demo && VM.demo.update) VM.demo.update(real);
    const h = VM.hero, w = VM.world, dt = VM.ui.paused ? real : bend(real);                // read after the demo, which may have left the place
    if (h && w && !busyTravel) {
      if (!VM.ui.paused) {
        VM.time += dt; if (h.state !== 'dead') { if (VM.ui.talking) h.state = h.act ? h.state : 'idle'; else if (VM.cine && VM.cine.busy) { order = wish = null; if (!h.act) rest(dt); } else if (dt) control(dt); }
        if (VM.world === w && !busyTravel) { const held = VM.cine && VM.cine.hold; VM.combat.update(held ? 0 : dt); if (w.foes && !held) VM.foes.update(dt); if (w.update) w.update(dt); VM.scene.update(dt); }
        if ((saveT += dt) > 20) { saveT = 0; if (h.state !== 'dead') save(); }
      }
      if (VM.world === w && !busyTravel) { VM.labels.update(); G.hover = alive() && !mouse.touch && mouse.over && !VM.ui.talking ? pick(mouse.x, mouse.y) : mouse.touch && order && order.o ? order.o : null; VM.labels.mark(G.hover); canvas.style.cursor = G.hover ? 'pointer' : ''; VM.scene.draw(); }
    }
    VM.ui.update(real);
  };
  boot();
})();
