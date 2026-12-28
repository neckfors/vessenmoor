/* Vessenmoor - the demonstration: a wizard who plays by himself on a stand or a big screen.
 * He uses the same orders and spells as a player, never saves, and stops at any key. */
(function () {
  'use strict';
  const VM = window.VM, D = VM.demo = { on: false }, IDLE = 60, SEED = 7741, TAU = Math.PI * 2;
  const POTION = { red: /^red/, blue: /^blue/ };
  let quiet = 0, reel = null, run = 0, black = null, shade = 0, shadeTo = 0, R = Math.random, clock = 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), span = (a, b) => a + R() * (b - a);
  const G = () => VM.game, alive = f => f.state !== 'dead' && f.life > 0;

  /* ---- the black between two places ---- */
  function curtain(k, now) {
    if (!black && k) { black = document.createElement('div'); black.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:45'; black.setAttribute('aria-hidden', 'true'); document.body.append(black); }
    shadeTo = k; if (now) { shade = k; if (black) black.style.opacity = k; }
  }
  function* fadeOut() { curtain(1); while (shade < 1) yield; }

  /* ---- small habits ---- */
  function* rest(s) { const end = clock + s; while (clock < end) yield; }
  function* scene() { yield; while (VM.cine && VM.cine.busy) yield; }
  function* face(a, s) {
    const h = VM.hero, end = clock + s;
    while (clock < end) { let d = (a - h.dir) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; if (!VM.combat.busy()) h.dir += d * Math.min(1, VM.real * 6); yield; }
  }
  function* glance() { const a = VM.hero.dir, s = R() < .5 ? -1 : 1; yield* face(a + s * span(.5, .9), .7); yield* face(a - s * span(.3, .7), .75); }
  /* Clicks on something and waits until the hero is there. Gives up if he makes no headway. `stop` may cut it short. */
  function* go(o, limit, stop) {
    const h = VM.hero, w = VM.world, end = clock + limit; let x = h.x, y = h.y, look = clock + 1.2; G().order(o); yield;
    while (clock < end && VM.world === w && !G().idle()) {
      if (stop && stop()) { G().order(null); return false; }
      if (clock > look) { if (Math.hypot(h.x - x, h.y - y) < .15 && !(VM.cine && VM.cine.busy)) { G().order(null); return false; } x = h.x; y = h.y; look = clock + 1.2; }
      yield;
    }
    if (VM.world === w && !G().idle()) { G().order(null); return false; } return true;
  }
  let sip = 0;
  function drink(kind) {
    const b = VM.hero.belt, i = b.findIndex(it => it && POTION[kind].test(it.base)); if (i < 0 || clock < sip) return false;
    G().useBelt(i); sip = clock + 1.6; return true;
  }

  /* ---- fighting ---- */
  let foesNow = [], lookAt = 0;
  const near = (a, b) => dist(a, VM.hero) - dist(b, VM.hero);
  function threats() {
    if (clock < lookAt) return foesNow; lookAt = clock + .12; const h = VM.hero, w = VM.world; foesNow = [];
    if (w && w.foes) for (const f of w.foes) if (alive(f) && dist(f, h) < 8.6 && f.see !== 0 && VM.sight(h.x, h.y, f.x, f.y)) foesNow.push(f);
    return foesNow.sort(near);
  }
  const danger = () => threats().length > 0;
  /* Where to step back to: open floor, away from everybody, with room to go on from there. */
  function retreat(list) {
    const h = VM.hero; let best = null, bs = -1e9;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, ux = Math.cos(a), uy = Math.sin(a); let r = 3.4; while (r > 1.2 && !VM.clear(h.x, h.y, h.x + ux * r, h.y + uy * r)) r -= .7; if (r < 1.2) continue;
      const x = h.x + ux * r, y = h.y + uy * r; let s = r * .5, close = 9;
      for (const f of list) { const d = Math.hypot(f.x - x, f.y - y), on = Math.hypot(f.x - (h.x + ux), f.y - (h.y + uy)); close = Math.min(close, d); if (on < 1.2) s -= 3; }
      s += Math.min(close, 6) + (VM.clear(x, y, x + ux * 2, y + uy * 2) ? 1.2 : 0) + ((h.x - x) * back.x + (h.y - y) * back.y < 0 ? .5 : 0);
      if (s > bs) { bs = s; best = { x, y }; }
    }
    return best;
  }
  const back = { x: 0, y: 0 }, used = { cinderwall: -99, skyfork: -99, shard: -99, mend: -99 };
  /* The spell a careful player would reach for, and not the same one all evening. */
  function choose(f, list) {
    const h = VM.hero, d = dist(f, h), can = id => h.spells[id] && h.mana >= VM.spells[id].mana(h.spells[id]); let pack = 0; for (const o of list) if (dist(o, f) < 3) pack++;
    if (pack > 2 && d > 1.8 && clock - used.cinderwall > 7 && can('cinderwall')) return 'cinderwall';
    if (pack > 1 && d < 6.5 && clock - used.skyfork > 2.6 && can('skyfork')) return 'skyfork';
    if (d < 5.5 && !(f.slow > 0) && clock - used.shard > 1.5 && can('shard')) return 'shard';
    if (f.champ && clock - used.cinderwall > 6 && d > 2 && can('cinderwall')) return 'cinderwall';
    return can('ember') ? 'ember' : null;
  }
  function* fight(limit) {
    const h = VM.hero, w = VM.world, end = clock + limit; let shots = 0, next = clock + span(.12, .3), last = null, tired = clock + 34;
    while (clock < end && VM.world === w) {
      if (VM.cine && VM.cine.busy) { yield* scene(); next = clock + .25; continue; }
      const list = threats(); if (!list.length) { if (last && alive(last) && dist(last, h) < 11) { yield* go({ x: last.x, y: last.y }, 2.5, danger); if (danger()) continue; } break; }
      const close = list[0], cd = dist(close, h);
      if (h.life < h.d.lifeMax * .4) drink('red'); if (h.mana < 9) drink('blue');
      if (clock > tired && close.life > 1) { close.life = Math.max(1, close.life - VM.real * 2.5); }
      if (VM.combat.busy()) { yield; continue; }
      /* Two or three shots, a few steps back, turn, and again. */
      if (cd < 2.3 * (close.scale || 1) && shots > 1 || cd < 1.5 && shots > 0 || close.blow === 'slam' && close.state === 'attack' && cd < 3.4) {
        const to = retreat(list); shots = 0;
        if (to) { back.x = to.x - h.x; back.y = to.y - h.y; const until = clock + span(.55, .95); G().order(to); yield; while (clock < until && !G().idle()) yield; G().order(null); next = clock + .06; continue; }
      }
      if (clock < next) { yield; continue; }
      /* Stays with one target until it falls, unless something else is at his throat. */
      const f = last && list.includes(last) && dist(last, h) < cd + 2.5 ? last : close; last = f; const id = choose(f, list);
      if (!id) { if (cd < 1.6) VM.combat.staff(close); else { const to = retreat(list); if (to) yield* go(to, .8); } drink('blue'); yield; continue; }
      const d = dist(f, h), lead = f.state === 'walk' && id !== 'skyfork' ? Math.min(.35, d / 16) : 0, sp = (f.speed || 2) * lead, tx = f.x + Math.cos(f.dir) * sp, ty = f.y + Math.sin(f.dir) * sp;
      if (d > 7.6) { yield* go({ x: f.x, y: f.y }, .6, () => dist(f, h) < 7); continue; }
      G().order(null); G().setSpell(id === 'cinderwall' || id === 'shard' ? 'left' : 'right', id);
      if (VM.combat.cast(id, id === 'cinderwall' ? (tx * 3 + h.x) / 4 : tx, id === 'cinderwall' ? (ty * 3 + h.y) / 4 : ty, f)) { used[id] = clock; shots++; next = clock + span(.05, .22); }
      yield;
    }
    G().order(null); yield* rest(span(.35, .7));
    if (!danger() && h.life < h.d.lifeMax * .55 && h.spells.mend && h.mana > 8) { VM.combat.cast('mend', h.x, h.y); yield* rest(.9); }
  }

  /* ---- looking for things ---- */
  function* gather(limit) {
    const w = VM.world, h = VM.hero, end = clock + limit, left = new Set();
    while (clock < end && !danger()) {
      let best = null, bs = 6; for (const d of w.drops) { const s = dist(d, h); if (s < bs && !left.has(d) && (d.gold || d.item.magic || /potion|tome/.test(d.item.kind)) && VM.sight(h.x, h.y, d.x, d.y)) { bs = s; best = d; } }
      if (!best) return; left.add(best); yield* go({ drop: best }, 4, danger); yield* rest(.15);
    }
  }
  function* explore(seconds) {
    const h = VM.hero, w = VM.world, done = new Set(), end = clock + seconds; let chest = false; done.add(w.rooms.find(r => r.kind === 'entry'));
    while (VM.world === w && (clock < end || !chest && clock < end + 6)) {
      if (danger()) { yield* fight(28); yield* gather(6); continue; }
      let best = null, bs = 1e9, kind = '';
      for (const p of w.props) if (!p.open && !done.has(p) && (p.k === 'chest' || p.k === 'barrel' || p.k === 'urn' || p.k === 'tomb')) {
        const s = dist(p, h) - (p.k === 'chest' ? 9 : 0); if (dist(p, h) < (p.k === 'chest' ? 14 : 3.2) && s < bs && (p.k === 'chest' || VM.sight(h.x, h.y, p.x, p.y))) { bs = s; best = p; kind = 'prop'; }
      }
      if (!best) for (const r of w.rooms) if (!done.has(r) && r.kind !== 'chapel' && r.kind !== 'down') { const s = Math.hypot(r.x + r.w / 2 - h.x, r.y + r.h / 2 - h.y); if (s < bs) { bs = s; best = r; kind = 'room'; } }
      if (!best) return chest;
      if (kind === 'prop') { yield* go({ prop: best }, 9, danger); if (danger()) continue; done.add(best); if (best.open && best.k === 'chest') { chest = true; yield* rest(1.1); yield* gather(6); } else yield* rest(.25); continue; }
      let to = null; for (let k = 0; k < 24 && !to; k++) { const a = k * 2.4, r = k * .13, x = best.x + best.w / 2 + Math.cos(a) * r, y = best.y + best.h / 2 + Math.sin(a) * r; if (VM.free(x, y)) to = { x, y }; }
      if (to) yield* go(to, 14, danger); if (danger()) continue; done.add(best); yield* glance();
    }
    return chest;
  }
  /* A clear spot some steps from a thing, with an easy way to it. */
  function clearing(o, from, to) {
    const w = VM.world; let g = o; for (let k = 0; k < 16 && !VM.free(g.x, g.y, .3); k++) g = { x: o.x + Math.cos(k / 16 * TAU) * 1.1, y: o.y + Math.sin(k / 16 * TAU) * 1.1 };
    for (let r = from; r > to; r -= .5) for (let k = 0; k < 24; k++) {
      const x = o.x + Math.cos(k / 24 * TAU) * r, y = o.y + Math.sin(k / 24 * TAU) * r; if (!VM.free(x, y, .4) || w.foes.some(f => alive(f) && Math.hypot(f.x - x, f.y - y) < 4)) continue;
      const p = VM.path(x, y, g.x, g.y); if (p && p.length && p.length < 6) return { x, y };
    }
    return null;
  }
  function stand(at, o) { const h = VM.hero; h.x = at.x; h.y = at.y; h.dir = Math.atan2(o.y - h.y, o.x - h.x); VM.scene.enter(VM.world); foesNow = []; lookAt = 0; }
  /* If the walk went past every chest, the reel cuts to one. */
  function* treasure() {
    const h = VM.hero, w = VM.world, l = w.props.filter(p => p.k === 'chest' && !p.open).sort((a, b) => dist(a, h) - dist(b, h));
    for (const p of l) {
      const at = clearing(p, 5.5, 2); if (!at) continue; yield* fadeOut(); stand(at, p); curtain(0); yield* rest(.9);
      for (let i = 0; i < 3 && !p.open; i++) { if (danger()) yield* fight(20); yield* go({ prop: p }, 8, danger); yield* rest(.2); }
      if (p.open) { yield* rest(1.1); yield* gather(6); return; }
    }
  }
  /* Opens the bag, looks at the best find, puts it on. */
  function* admire() {
    const h = VM.hero, ui = VM.ui; let it = null; for (const p of h.pack) if (p.item.dur !== undefined && VM.loot.slotFor(p.item, h) && (!it || p.item.magic > it.magic)) it = p.item;
    ui.setBag(true); yield* rest(1.2); if (!it) { yield* rest(1.5); return ui.setBag(false); }
    const box = () => { for (const e of document.querySelectorAll('#bag .it')) if (e.item === it) return e; return null; }; let e = box(); if (e && ui.showTip) ui.showTip(it, e); yield* rest(3);
    if (ui.hideTip) ui.hideTip(); const s = VM.loot.slotFor(it, h), off = VM.loot.equip(h, it, s); if (off && off !== it) VM.loot.add(h, off); ui.refreshBag(); yield* rest(1.6); ui.setBag(false); yield* rest(.4);
  }

  /* ---- the reel ---- */
  function wizard() {
    const h = VM.rules.newHero('Aldric'), L = VM.loot, make = (id, o) => L.make(id, Object.assign({ known: true, rng: R }, o));
    h.level = 8; h.xp = VM.rules.xpFor ? VM.rules.xpFor(8) + 40 : h.xp; Object.assign(h.base, { lore: 40, grit: 32, grace: 22, might: 18 }); Object.assign(h.spells, { ember: 1, shard: 2, skyfork: 1, cinderwall: 1, mend: 2 });
    h.gear.staff = make('bogoak', { pre: 'brimming' }); h.gear.robe = make('waxed', { pre: 'warm' }); h.gear.boots = make('peatboots', { suf: 'dryfeet' }); h.gold = 212; h.right = 'ember'; h.left = 'shard';
    h.belt = ['redbig', 'redbig', 'redbig', 'red', 'bluebig', 'bluebig', 'bluebig', 'blue'].map(id => make(id)); L.add(h, make('eelhood', { pre: 'annotated', suf: 'broth' })); L.add(h, make('naming')); VM.rules.derive(h); h.life = h.d.lifeMax; h.mana = h.d.manaMax; return h;
  }
  function* load(p) { let done = false, bad = null; p.then(() => { done = true; }, e => { done = true; bad = e; }); while (!done) yield; if (bad) throw bad; }
  /* The game turns a journey away while another one is still loading, so ask again until we are there. */
  function* reach(place, ask) { while (!VM.world || VM.world.place !== place) { yield* load(ask()); if (!VM.world || VM.world.place !== place) { const t = clock + .5; while (clock < t) yield; } } }
  function* story() {
    const ui = VM.ui;
    for (;;) {
      R = VM.rng(SEED); yield* fadeOut(); for (const k in used) used[k] = -99; sip = lookAt = 0; foesNow = [];
      const h = wizard(); yield* reach('village', () => G().play(h, SEED)); if (VM.hero !== h) return D.stop(); ui.show('play'); curtain(0);
      yield* scene(); yield* rest(.5);
      const w = VM.world, fire = w.fire, smith = (w.people || []).find(p => /smith/i.test(p.name + p.role + p.k)) || { x: 32.75, y: 20.35 };
      if (fire) { yield* go({ x: fire.x - 1.7, y: fire.y + 1.1 }, 8); yield* face(Math.atan2(fire.y - h.y, fire.x - h.x), 2.2); }
      yield* go({ x: smith.x - 1.7, y: smith.y + 1.5 }, 10); yield* face(Math.atan2(smith.y - h.y, smith.x - h.x), 2.6);
      yield* go({ stair: 'down', prop: w.down }, 16); let t = clock + 12; while (VM.world === w && clock < t) yield; yield* reach('crypt', () => G().travel('crypt', 1, 'up'));
      yield* scene(); yield* rest(.4); yield* glance(); const opened = yield* explore(48); if (danger()) yield* fight(20); if (!opened) yield* treasure(); yield* admire();
      yield* chapel(); yield* rest(1.2); yield* fadeOut(); if (VM.cine && VM.cine.stop) VM.cine.stop(); G().quit(); ui.show('camp'); curtain(0); yield* rest(9);
    }
  }
  function* chapel() {
    const h = VM.hero, w = VM.world, boss = w.foes.find(f => f.champ === 'sexton' || f.k === 'sexton'); if (!boss || !alive(boss)) return;
    yield* fadeOut(); const at = clearing(boss, 11, 5); if (at) stand(at, boss);
    h.life = h.d.lifeMax; h.mana = h.d.manaMax; for (let i = 0; i < 8; i++) if (!h.belt[i]) h.belt[i] = VM.loot.make(i < 4 ? 'redbig' : 'bluebig');
    /* This wizard is stronger than most who get here. The fight should still last. */
    boss.life *= 1.7; boss.max *= 1.7;
    curtain(0); yield* rest(1.1);
    /* Never short of mana here, and past forty seconds the next few hits settle it: the reel must end with the bell cracking. */
    const end = clock + 60, late = clock + 40, tend = () => { if (h.mana < 16) h.mana = 16; if (clock > late) boss.life = Math.min(boss.life, boss.max * .06); };
    while (alive(boss) && clock < end) { tend(); if (danger()) yield* fight(5); else yield* go({ x: boss.x, y: boss.y }, 5, danger); yield; }
    yield* rest(4.2); if (danger()) yield* fight(12); yield* gather(6);
  }

  /* ---- on and off ---- */
  D.start = () => { if (D.on || !VM.ui) return; if (VM.hero) G().quit(); D.on = true; quiet = 0; run++; reel = story(); };
  D.stop = () => {
    if (!D.on) return; D.on = false; reel = null; quiet = 0; run++; if (VM.cine && VM.cine.stop) VM.cine.stop(); VM.slow(1, 0);
    VM.ui.closeAll(true); if (VM.hero) { G().order(null); G().quit(); } VM.ui.show('camp'); curtain(0);
  };
  D.touch = () => { quiet = 0; if (!D.on) return false; D.stop(); return true; };
  D.update = real => {
    if (shade !== shadeTo) { shade = shadeTo > shade ? Math.min(shadeTo, shade + real * 2.2) : Math.max(shadeTo, shade - real * 1.6); if (black) black.style.opacity = shade; }
    if (!D.on) { if (VM.ui && VM.ui.screen === 'camp' && !VM.ui.paused) { if ((quiet += real) > IDLE) D.start(); } else quiet = 0; return; }
    clock += real; const h = VM.hero;
    /* A showing never ends on a corpse. */
    if (h && h.d && h.state !== 'dead' && h.life < h.d.lifeMax * .22) h.life = h.d.lifeMax * .22;
    const mine = run;
    try { if (h && h.state === 'dead') reel = story(); reel.next(); } catch (e) { console.error(e); if (run === mine) D.stop(); }
  };
  if (typeof window.addEventListener === 'function') {
    const any = e => { if (e.type === 'pointermove') { quiet = 0; return; } if (D.touch()) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } };
    for (const k of ['keydown', 'pointerdown', 'wheel', 'touchstart']) window.addEventListener(k, any, { capture: true, passive: false }); window.addEventListener('pointermove', any, true);
  }
})();
