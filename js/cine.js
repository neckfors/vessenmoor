/* Vessenmoor - the short scenes: arriving, going down, the Sexton waking and falling, and dying. All can be skipped. */
(function () {
  'use strict';
  const VM = window.VM;
  const C = VM.cine = { busy: false, hold: false, bars: 0 };
  const cam = { x: 0, y: 0, zoom: 1, ease: 6 }, mood = { red: 0, dark: 0 }, woken = new WeakSet(), fallen = new WeakSet();
  let cur = null, barsTo = 0;

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }, mix = (a, b, t) => a + (b - a) * t;
  const title = (a, b) => { if (VM.ui && VM.ui.title) VM.ui.title(a, b); };
  const look = (x, y, zoom) => { cam.x = x; cam.y = y; cam.zoom = zoom; VM.cam = cam; };
  /* Starts a scene somewhere else at once, instead of sliding over from the hero. */
  const cut = () => { const S = VM.scene; if (S && S.cam && VM.cam) { S.cam.x = (cam.x - cam.y) * 64; S.cam.y = (cam.x + cam.y) * 32 - 52; } };
  const feel = (red, dark) => { mood.red = red; mood.dark = dark; VM.mood = mood; };
  /* Once each, in order, when their moment comes. */
  const beat = (c, i, at) => c.t >= at && c.beats < i && ((c.beats = i), true);

  /* A smooth line through points {x, y, z: zoom}, k runs 0..1 */
  function along(p, k) {
    const f = clamp(k, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), t = f - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const s = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
    look(s('x'), s('y'), s('z'));
  }

  /* A low fire on the side we look from. Without it he is one more shadow in his own room. */
  const lamp = (c, f, k) => {
    const l = VM.fx && VM.fx.lights; if (!l) return;
    if (!c.lamp) c.lamp = { x: 0, y: 0, z: 1.1, c: [1, .56, .3], r: 4.2, i: 1.5, life: 1, max: 1 };
    if (!l.includes(c.lamp)) l.push(c.lamp); c.lamp.x = f.x + 1; c.lamp.y = f.y + .8; c.lamp.life = Math.max(.02, k);
  };

  /* What each boss is called when it wakes, and what is said when it falls. */
  const WORDS = {
    abbess: ['Her choir never came up for air', 'The water is still', 'Nobody sings down here now'],
    kilnfather: ['He has kept the fire in since before the chapel', 'The kiln goes cold', 'Whatever he guarded is still shut in']
  };
  const SCENES = {
    /* From the bell tower, over the forge and the big fire, down to whoever has just walked in. */
    arrive: {
      len: 8.6, busy: true, hold: true, bars: 1,
      start(c) { const h = VM.hero, w = VM.world, f = w.fire || h; c.way = [{ x: 18.4, y: 5.4, z: 1.06 }, { x: 21.5, y: 9.6, z: 1 }, { x: 28.6, y: 17.4, z: .94 }, { x: f.x + .3, y: f.y - 2.2, z: 1.06 }, { x: h.x, y: h.y, z: 1.24 }]; along(c.way, 0); cut(); },
      run(c) { along(c.way, soft((c.t - .7) / 6.9)); if (beat(c, 1, 1.5)) title('Vessenmoor', 'The bell under the chapel rang again last night'); if (c.t > 7.5) c.bars = 0; }
    },
    /* The first time under ground: close on the hero, then the dark opens round them. */
    descend: {
      len: 5, busy: true, hold: true, bars: 1,
      start(c) { const h = VM.hero; c.x = h.x + Math.cos(h.dir) * 1.6; c.y = h.y + Math.sin(h.dir) * 1.6; look(h.x, h.y, 1.55); cut(); feel(0, 1); },
      run(c) { const h = VM.hero, k = soft((c.t - .8) / 3.6), out = Math.sin(k * Math.PI); look(mix(h.x, c.x, out), mix(h.y, c.y, out), mix(1.55, 1, k)); feel(0, 1 - soft((c.t - .4) / 3)); if (c.t > 4.1) c.bars = 0; }
    },
    /* Nobody moves but him. */
    sexton: {
      len: 3.8, busy: true, hold: true, bars: 1,
      start(c) { const h = VM.hero, f = c.foe; c.dir = f.dir; c.to = Math.atan2(h.y - f.y, h.x - f.x); c.mine = f.state === 'idle' || f.state === 'walk'; h.dir = c.to + Math.PI; look(h.x, h.y, 1); },
      run(c) {
        const h = VM.hero, f = c.foe, go = soft(c.t / .85), back = soft((c.t - 2.95) / .8), k = go * (1 - back); look(mix(h.x, f.x, k), mix(h.y, f.y, k), 1 + .42 * k + .05 * k * clamp((c.t - .9) / 2, 0, 1)); feel(.55 * k, .34 * k); lamp(c, f, k);
        let d = (c.to - c.dir) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; f.dir = c.dir + d * soft((c.t - .7) / .7);
        /* The hammer goes up slowly, stays there while the bell rings, and comes down again. */
        if (c.mine) { const up = soft((c.t - 1) / .9) * (1 - soft((c.t - 2.6) / .6)); f.state = up > .01 ? 'attack' : 'idle'; f.t = up > .01 ? up * .3 : c.t * .4; f.hitDone = true; }
        if (beat(c, 1, 1.05)) { if (!WORDS[f.k]) VM.emit('toll', { x: f.x, y: f.y, power: 1 }); shake(9); if (VM.fx) VM.fx.wave = { x: f.x, y: f.y, t: 0, power: .7 }; }
        else if (beat(c, 2, 1.35)) title(f.name || 'The Sexton', WORDS[f.k] ? WORDS[f.k][0] : 'Keeper of the sunk bell'); if (c.t > 3.1) c.bars = 0;
      },
      end(c) { const f = c.foe; VM.mood = null; if (c.lamp) c.lamp.life = Math.min(c.lamp.life, .25); if (c.mine && f.state !== 'dead') { f.state = 'idle'; f.t = 0; f.hitDone = false; f.cool = Math.max(f.cool || 0, .7); } if (VM.combat && VM.combat.busy && !VM.combat.busy()) VM.hero.state = 'idle'; }
    },
    /* The world runs at a quarter while he goes down, and the bell cracks. */
    sextonFalls: {
      len: 4.4, busy: false, hold: false, bars: 1,
      start(c) { c.x = c.foe.x; c.y = c.foe.y; VM.slow(.22, 2.3); shake(7); },
      run(c) {
        const h = VM.hero, k = soft(c.t / .7) * (1 - soft((c.t - 3) / 1.2)); look(mix(h.x, c.x, k), mix(h.y, c.y, k), 1 + .34 * k); feel(.5 * k, .35 * k);
        if (beat(c, 1, 1.5)) { if (!WORDS[c.foe.k]) VM.emit('toll', { x: c.x, y: c.y, power: .8, crack: true }); shake(12); if (VM.fx) VM.fx.wave = { x: c.x, y: c.y, t: 0, power: 1 }; }
        else if (beat(c, 2, 2.6)) title(...(WORDS[c.foe.k] ? WORDS[c.foe.k].slice(1) : ['The bell is cracked', 'He will not ring it again'])); if (c.t > 3.4) c.bars = 0;
      },
      end() { VM.mood = null; }
    },
    /* Stays close on the body until somebody gets up again. */
    heroFalls: {
      len: 1e9, busy: false, hold: false, bars: .8,
      start() { VM.slow(1.4, .9); },
      run(c) { const h = VM.hero; if (!h) return stop(); const k = soft(c.t / 2.6); look(h.x, h.y, 1 + .38 * k); feel(.35 * k, .8 * k); if (h.state !== 'dead') stop(); },
      end() { VM.mood = null; }
    }
  };
  const shake = n => { if (VM.fx) VM.fx.shake = Math.max(VM.fx.shake || 0, n); };

  function stop() {
    if (!cur) return; const c = cur; cur = null; C.busy = C.hold = false; barsTo = 0; VM.cam = null; if (VM.mood === mood) VM.mood = null;
    if (c.S.end) c.S.end(c); VM.emit('cine', { name: c.name, on: false });
  }
  C.stop = stop;
  C.play = (name, foe) => {
    const S = SCENES[name], h = VM.hero; if (!S || !h || !VM.world) return false; stop();
    cur = { name, S, foe, t: 0, beats: 0, bars: S.bars, x0: h.x, y0: h.y }; C.busy = S.busy; C.hold = S.hold; C.name = name;
    S.start(cur); VM.emit('cine', { name, on: true }); return true;
  };
  C.playing = () => cur ? cur.name : null;
  /* True when there was something to skip. */
  C.skip = () => { if (!cur || !cur.S.busy || cur.t < .25) return false; stop(); return true; };
  C.update = real => {
    if (cur && !(VM.ui && VM.ui.paused)) {
      const c = cur, h = VM.hero; c.t += real;
      if (!h || !VM.world || (c.S.busy && Math.hypot(h.x - c.x0, h.y - c.y0) > 3)) stop();
      else { c.S.run(c); if (cur === c && c.t >= c.S.len) stop(); }
    }
    barsTo = cur ? cur.bars : 0; const d = barsTo - C.bars; C.bars = Math.abs(d) < .004 ? barsTo : C.bars + d * (1 - Math.exp(-real * 5));
  };

  /* ---- when ---- */
  const seen = k => { const h = VM.hero, s = h.shown || (h.shown = {}); if (s[k]) return true; s[k] = 1; return false; };
  const isSexton = f => !!f && (f.k === 'sexton' || f.champ === 'sexton' || /sexton/i.test(f.name || ''));
  const wakes = f => { if (!f || f.state === 'dead' || woken.has(f) || VM.hero.state === 'dead') return; woken.add(f); C.play('sexton', f); };
  const falls = f => { if (!f || fallen.has(f)) return; fallen.add(f); C.play('sextonFalls', f); };
  VM.on('place', e => { stop(); if (e.place === 'village' && e.fresh) C.play('arrive'); else if (e.place === 'crypt' && !seen('crypt')) C.play('descend'); });
  VM.on('boss', e => { if (e.phase === 'wake') wakes(e.foe); else if (e.phase === 'dead') falls(e.foe); });
  VM.on('foeWake', e => { if (isSexton(e.foe)) wakes(e.foe); });
  VM.on('kill', e => { if (isSexton(e.foe)) falls(e.foe); });
  VM.on('heroDead', () => { C.play('heroFalls'); });

  /* First in line for the keys, so a skipped scene does not also open the bag. */
  if (typeof window.addEventListener === 'function') {
    const any = e => {
      if (e.type === 'keydown' && (e.repeat || /^(Shift|Control|Alt|Meta|F\d+)$/.test(e.key)) || VM.demo && VM.demo.on || VM.ui && VM.ui.paused) return;
      if (C.skip()) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
    };
    window.addEventListener('keydown', any, true); window.addEventListener('pointerdown', any, true);
  }
})();
