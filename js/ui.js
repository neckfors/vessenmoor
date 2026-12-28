/* Vessenmoor interface, part 1: helpers, screens, keys, the bar with globes and belt, messages, foe bar.
 * ui2.js = things (bag, dragging, shop). ui3.js = glyphs, sheet, spellbook, talk, menus. ui4.js = camp and map. */
(function () {
  'use strict';
  const VM = window.VM;
  const ui = VM.ui = {};
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let host;

  /* el('button.btn#x', {title:'..', onclick:fn}, child, 'text') */
  const el = ui.el = (sel, props, ...kids) => {
    const m = sel.match(/^[a-z0-9]+|[.#][\w-]+/g), e = document.createElement(m[0]);
    for (let i = 1; i < m.length; i++) if (m[i][0] === '#') e.id = m[i].slice(1); else e.classList.add(m[i].slice(1));
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e[k] = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  };
  ui.still = () => still.matches;
  ui.k = n => `calc(var(--k)*${n})`;
  const say = (k) => VM.emit('ui', { k });
  ui.sfx = say;
  const game = ui.game = (fn, ...a) => VM.game && typeof VM.game[fn] === 'function' ? VM.game[fn](...a) : undefined;

  /* ---- motion: short pushes on single elements, sliding panels, the black over everything ---- */
  ui.push = (e, frames, ms, more) => { if (e && e.animate && !still.matches) e.animate(frames, Object.assign({ duration: ms, easing: 'cubic-bezier(.2,.8,.3,1)' }, more)); };
  const leaving = new WeakMap();
  ui.slide = (e, on) => {
    clearTimeout(leaving.get(e)); e.inert = !on;
    if (on) { if (e.hidden) { e.classList.add('off'); e.hidden = false; void e.offsetWidth; } e.classList.remove('off'); }
    else if (!e.hidden) { e.classList.add('off'); leaving.set(e, setTimeout(() => { e.hidden = true; }, still.matches ? 0 : 300)); }
  };
  let veil, veilT = 0;
  /* to: 1 black, 0 clear. Resolves when it is there. A newer fade wins over an older one */
  ui.fade = (to, secs) => new Promise(done => {
    if (!veil) return done();
    if (still.matches) secs = Math.min(secs, 0.05);
    clearTimeout(veilT); veil.hidden = false; void veil.offsetWidth;
    veil.style.transition = secs ? `opacity ${secs}s ${to ? 'ease-in' : 'ease-out'}` : 'none'; veil.style.opacity = to; veil.style.pointerEvents = to ? 'auto' : 'none';
    const end = () => { if (!to) veil.hidden = true; done(); };
    if (secs) veilT = setTimeout(end, secs * 1000); else done();
  });

  /* ---- settings, kept in this browser ---- */
  const KEY = 'vessenmoor-settings';
  VM.settings = Object.assign({ gamma: 1 }, VM.settings);
  try { Object.assign(VM.settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage blocked: defaults */ }
  ui.saveSettings = () => {
    try { localStorage.setItem(KEY, JSON.stringify(VM.settings)); } catch (e) { /* not kept */ }
    VM.emit('settings', VM.settings);
  };

  /* ---- stone for all slabs, cut out of the carved panel picture ---- */
  function cutStone(img) {
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const use = (c, name, q) => c.toBlob(b => { if (b) root.style.setProperty(name, `url(${URL.createObjectURL(b)})`); }, 'image/webp', q);
    try {
      /* a plain patch, mirrored both ways so that it tiles without a seam */
      const sw = 300, sh = 330, [s, sx] = cv(sw * 2, sh * 2);
      for (let i = 0; i < 4; i++) { sx.setTransform(i & 1 ? -1 : 1, 0, 0, i & 2 ? -1 : 1, i & 1 ? sw * 2 : 0, i & 2 ? sh * 2 : 0); sx.drawImage(img, 105, 255, sw, sh, 0, 0, sw, sh); }
      use(s, '--stone', 0.85);
      /* the edge with its iron corners: four corners and a clean piece of each side */
      const C = 120, [f, fx] = cv(360, 360), L = 32, T = 32, R = 718, B = 1070;
      const put = (x, y, w, h, X, Y) => fx.drawImage(img, x, y, w, h, X, Y, C, C);
      put(L, T, C, C, 0, 0); put(R - C, T, C, C, 240, 0); put(L, B - C, C, C, 0, 240); put(R - C, B - C, C, C, 240, 240);
      put(170, T, 150, C, 120, 0); put(200, B - C, 300, C, 120, 240); put(L, 200, C, 300, 0, 120); put(R - C, 200, C, 300, 240, 120);
      fx.globalCompositeOperation = 'destination-out';
      const hole = fx.filter !== undefined; if (hole) fx.filter = 'blur(12px)';
      fx.fillRect(66, 66, 228, 228); fx.filter = 'none';
      use(f, '--edge', 0.9);
      /* the left panel with one tall hollow, for lists */
      const [p, px] = cv(750, 1088), hx = 78, hw = 594, hy = 676, hh = 340, to = 250, H = 1016 - to;
      px.drawImage(img, 0, 0);
      px.drawImage(img, hx, hy, hw, 40, hx, to, hw, 40);
      px.drawImage(img, hx, hy + 40, hw, hh - 80, hx, to + 40, hw, H - 80);
      px.drawImage(img, hx, hy + hh - 40, hw, 40, hx, to + H - 40, hw, 40);
      use(p, '--tall', 0.9);
    } catch (e) { /* opened from disk: the plain colours in style.css stay */ }
  }

  /* ---- size classes ---- */
  function fit() {
    const w = innerWidth, h = innerHeight, touch = matchMedia('(pointer: coarse)').matches || h < 560;
    document.body.classList.toggle('touch', touch);
    document.body.classList.toggle('tall', touch && h > w);
    ui.touch = touch; ui.tall = touch && h > w;
    if (ui.fitCamp) ui.fitCamp(w, h);
    if (ui.redrawMap) ui.redrawMap();
    if (life.cv) { life.dirty = mana.dirty = true; }
    if (ui.refreshBag) ui.refreshBag();
  }

  /* ---- screens ---- */
  let screen = '';
  ui.show = s => {
    if (s === screen) return;
    const from = screen; screen = s;
    document.body.dataset.screen = s;
    if (s !== 'play') ui.closeAll(true);
    if (s !== 'dead') lowEl.classList.remove('die');
    if (s === 'camp') ui.openCamp(); else if (from === 'camp') ui.closeCamp();
    if (s === 'play') { ui.homeHeld(); shown = {}; boss = null; ui.refresh(); ui.push(hudEl, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 900, { delay: 350, fill: 'backwards' }); }
    ui.deadScreen(s === 'dead');
  };
  Object.defineProperty(ui, 'screen', { get: () => screen, set: v => ui.show(v) });
  /* true while the world should hold still */
  Object.defineProperty(ui, 'paused', { get: () => !!(ui.menuOpen || document.getElementById('help').open) });

  /* ---- panels: one on the left, the bag on the right ---- */
  const open = ui.open = { left: null, bag: false };
  ui.setLeft = (name, quiet) => {
    if (open.left === name) return;
    const was = open.left; open.left = name;
    if (was === 'shop') ui.shopClosed();
    if (ui.touch && name && name !== 'shop' && open.bag) ui.setBag(false, true);
    document.body.dataset.left = name || '';
    for (const n of ['sheet', 'book', 'shop']) ui.slide(document.getElementById(n), n === name);
    if (name) ui.refreshLeft();
    if (!quiet) say(name ? 'open' : 'close');
  };
  ui.setBag = (on, quiet) => {
    if (open.bag === on) return;
    if (!on) { ui.homeHeld(); ui.stopPick(); ui.hideTip(); }
    open.bag = on;
    if (ui.touch && on && open.left && open.left !== 'shop') ui.setLeft(null, true);
    document.body.classList.toggle('bagOpen', on);
    ui.slide(document.getElementById('bag'), on);
    if (on) ui.refreshBag();
    if (!on && open.left === 'shop') ui.setLeft(null, true);
    if (!quiet) say(on ? 'open' : 'close');
  };
  ui.toggle = name => {
    if (screen !== 'play') return;
    if (name === 'bag') ui.setBag(!open.bag);
    else if (name === 'map') ui.cycleMap();
    else if (name === 'menu') ui.menu(!ui.menuOpen);
    else ui.setLeft(open.left === name ? null : name);
  };
  ui.closeAll = quiet => {
    if (!host) return;
    const any = open.left || open.bag;
    ui.setBag(false, true); ui.setLeft(null, true); ui.closeTalk(true); ui.menu(false, true); ui.closePicker();
    if (any && !quiet) say('close');
  };
  ui.refreshLeft = () => { if (open.left === 'sheet') ui.drawSheet(); else if (open.left === 'book') ui.drawBook(); else if (open.left === 'shop') ui.drawShop(); };
  ui.refresh = () => {
    if (!VM.hero || screen === 'camp') return;
    drawBelt(); drawSpells(); ui.refreshLeft();
    if (open.bag) ui.refreshBag();
  };

  /* ---- keys. Handled ones are stopped here, so game.js never sees them twice ---- */
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
  function onKey(e) {
    if (VM.sound && VM.sound.wake) VM.sound.wake();
    if (VM.demo && VM.demo.on) return;                /* any key ends it, and that is demo.js's to do */
    if (screen === 'camp') { if (ui.campKey(e)) eat(e); return; }
    if (screen !== 'play' || typing(e) || e.ctrlKey || (e.altKey && !/^[1-8]$/.test(e.key)) || e.metaKey || document.getElementById('help').open) return;
    const k = e.key;
    if (k === 'Escape') {
      eat(e);
      if (ui.picking) return ui.stopPick();
      if (VM.hero && VM.hero.held) return ui.homeHeld();
      if (ui.pickerOpen) return ui.closePicker();
      if (ui.talking) return ui.closeTalk();
      if (ui.menuOpen) return ui.menu(false);
      if (open.left || open.bag) return ui.closeAll();
      if (ui.mapMode === 2) return ui.setMap(1);
      return ui.menu(true);
    }
    if (ui.menuOpen) return;
    /* Tab walks through buttons while a panel is open, otherwise it is the map */
    if (k === 'Tab') { if (!open.left && !open.bag && !ui.talking && !ui.pickerOpen) { eat(e); if (!e.repeat) ui.cycleMap(); } return; }
    if (e.repeat) return;
    if (ui.talking) { if (/^[1-9]$/.test(k)) { eat(e); ui.talkPick(+k - 1); } return; }
    const w = { i: 'bag', c: 'sheet', s: 'book', m: 'map' }[k.toLowerCase()];
    if (w) { eat(e); ui.toggle(w); return; }
    if (/^[1-8]$/.test(k)) { eat(e); ui.useBelt(+k - 1); }
  }
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  ui.eat = eat;
  /* the second mouse button, or Ctrl and click, which is how a Mac says the same */
  ui.second = e => e.button === 2 || (e.button === 0 && e.ctrlKey && e.pointerType !== 'touch');

  /* ---- globes: the liquid in the hud picture is cut out and painted live ---- */
  const GW = 300, GH = 240, TOP = 100, BOT = 236;
  const globe = (cx, cols, pale) => ({ cv: null, g: null, cx, cols, pale, frame: null, murk: null, glass: null, lv: 1, to: 1, tr: 1, trWait: 0, tilt: 0, v: 0, t: Math.random() * 9, dirty: true, wait: 0, bub: [0, 1, 2, 3, 4].map(i => ({ x: Math.sin(i * 2.4) * 48, p: i / 5, s: 0.05 + i * 0.013, r: 1.2 + i % 3 * 0.7 })) });
  const life = globe(113, ['#7d120e', '#4d0807', '#100101', '#b0402a'], '#d9a88c'), mana = globe(187, ['#1a3a70', '#0f234b', '#03060f', '#4d78b4'], '#9db8dc');
  function dome(g, cx, m) {
    g.beginPath(); g.moveTo(cx - 25 - m, 90 - m); g.lineTo(cx + 25 + m, 90 - m);
    g.quadraticCurveTo(cx + 68 + m, 112 - m, cx + 83 + m, 172); g.lineTo(cx + 79 + m, 240);
    g.lineTo(cx - 79 - m, 240); g.lineTo(cx - 83 - m, 172); g.quadraticCurveTo(cx - 68 - m, 112 - m, cx - 25 - m, 90 - m); g.closePath();
  }
  function cutGlobe(o, img, sx, red) {
    const c = document.createElement('canvas'); c.width = GW; c.height = GH;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, sx, 0, GW, GH, 0, 0, GW, GH);
    try {
      const d = g.getImageData(0, 0, GW, GH), a = d.data;
      dome(g, o.cx, 5);
      for (let y = 80; y < GH; y++) for (let x = 0; x < GW; x++) {
        const i = (y * GW + x) * 4; if (!a[i + 3] || !g.isPointInPath(x, y)) continue;
        const shine = VM.clamp((Math.min(a[i], a[i + 1], a[i + 2]) - 80) / 40, 0, 1); if (red ? a[i] > 70 && a[i + 2] > a[i + 1] * 0.9 && a[i] > a[i + 1] * 1.2 : a[i + 2] > 80 && a[i + 2] > a[i] * 1.35) { a[i + 3] = 0; continue; }
        if (shine > 0) { a[i + 3] *= 1 - shine; continue; }
        const main = red ? a[i] : a[i + 2], rest = red ? Math.max(a[i + 1], a[i + 2]) : Math.max(a[i], a[i + 1] * 0.62);
        const wet = VM.clamp((main - rest * 1.55 - 12) / 34, 0, 1);
        if (wet > 0) { a[i + 3] *= 1 - wet; if (red) a[i] = Math.min(main, rest * 1.25); else a[i + 2] = Math.min(main, rest * 1.2); }
      }
      g.putImageData(d, 0, 0); o.frame = c;
    } catch (e) { o.frame = null; o.cv.hidden = true; }
    o.dirty = true; dress(o);
  }
  /* what never changes in a globe is painted once: the murk clouds, the shade of the round glass and its light */
  function dress(o) {
    const blot = (a, b) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, a); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; };
    o.murk = [blot('#0007', '#0000'), blot(o.cols[3] + '70', o.cols[3] + '00')];
    const c = o.glass = document.createElement('canvas'), g = c.getContext('2d'), cx = o.cx; c.width = GW; c.height = GH;
    dome(g, cx, 0); g.clip();
    let q = g.createRadialGradient(cx - 14, 168, 18, cx, 172, 92); q.addColorStop(0, '#0000'); q.addColorStop(0.6, '#0003'); q.addColorStop(1, '#000d');
    g.fillStyle = q; g.fillRect(0, 80, GW, 160);
    q = g.createLinearGradient(cx - 62, 118, cx - 30, 200); q.addColorStop(0, '#fff5'); q.addColorStop(1, '#fff0');
    g.fillStyle = q; g.beginPath(); g.moveTo(cx - 34, 112); g.quadraticCurveTo(cx - 66, 140, cx - 66, 204); g.quadraticCurveTo(cx - 54, 150, cx - 22, 116); g.fill();
    q = g.createRadialGradient(cx - 34, 124, 0, cx - 34, 124, 15); q.addColorStop(0, '#fff8'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(cx - 60, 100, 60, 50);
    q = g.createRadialGradient(cx + 44, 214, 0, cx + 44, 214, 34); q.addColorStop(0, o.cols[3] + '55'); q.addColorStop(1, o.cols[3] + '00'); g.fillStyle = q; g.fillRect(cx, 170, 90, 70);
  }
  /* two knocks and a rest */
  const beat = t => { const p = t * 0.95 % 1, a = (p - 0.1) / 0.06, b = (p - 0.32) / 0.08; return Math.exp(-a * a) + 0.6 * Math.exp(-b * b); };
  function paintGlobe(o, dt) {
    o.t += dt; o.wait -= dt;
    const gap = o.to - o.lv;
    if (Math.abs(gap) > 0.001) { o.lv += gap * Math.min(1, dt * 7); o.dirty = true; } else o.lv = o.to;
    o.trWait -= dt;
    if (o.tr < o.lv) o.tr = o.lv; else if (o.tr > o.lv) { if (o.trWait <= 0) o.tr = Math.max(o.lv, o.tr - dt * 0.42); o.dirty = true; }
    const faint = o === life && o.to > 0 && o.to < 0.25;
    o.v += (-o.tilt * 70 - o.v * 2.6) * dt; o.tilt += o.v * dt;
    const lively = Math.abs(o.tilt) + Math.abs(o.v) * 0.1 > 0.004;
    if (!o.frame || (!o.dirty && (still.matches || o.wait > 0))) return;
    o.wait = lively || faint ? 0 : 0.045; o.dirty = false;
    const g = o.g, cx = o.cx, [hi, mid, deep, skin] = o.cols, y0 = BOT - (BOT - TOP) * o.lv, tilt = still.matches ? 0 : VM.clamp(o.tilt, -0.3, 0.3);
    g.clearRect(0, 0, GW, GH);
    g.save(); dome(g, cx, 0); g.clip();
    g.fillStyle = '#070506'; g.fillRect(0, 80, GW, 160);
    /* what was just lost stays a moment as a pale stain on the glass */
    if (o.tr > o.lv + 0.004) { const yt = BOT - (BOT - TOP) * o.tr; g.globalAlpha = 0.42; g.fillStyle = o.pale; g.fillRect(0, yt, GW, y0 - yt + 10); g.globalAlpha = 0.8; g.fillRect(0, yt, GW, 1.6); g.globalAlpha = 1; }
    if (o.lv > 0.002) {
      const up = Math.max(0, 172 - y0) / 82, half = 83 - 54 * up * up - 4 * up;
      g.save(); g.translate(cx, y0); g.rotate(Math.atan(tilt)); g.beginPath(); g.ellipse(0, 0, half + 6, 8, 0, 0, 7); g.fillStyle = skin; g.globalAlpha = 0.75; g.fill(); g.restore();
      const gr = g.createLinearGradient(0, y0, 0, BOT + 14); gr.addColorStop(0, hi); gr.addColorStop(0.35, mid); gr.addColorStop(1, deep);
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 95, 245);
      for (let x = -95; x <= 95; x += 10) {
        const q = x / (half + 6), sag = q * q < 1 ? Math.sqrt(1 - q * q) * 7 : 0;
        g.lineTo(cx + x, y0 + sag + x * tilt + (still.matches ? 0 : Math.sin(x * 0.06 + o.t * 2.1) * (0.9 + Math.abs(o.v) * 3)));
      }
      g.lineTo(cx + 95, 245); g.fill();
      if (!still.matches) {
        /* a second, slower wave behind the skin, and murk turning below it */
        g.globalAlpha = 0.3; g.fillStyle = skin; g.beginPath(); g.moveTo(cx - 95, y0 + 26);
        for (let x = -95; x <= 95; x += 10) g.lineTo(cx + x, y0 + 9 + x * tilt * 0.6 + Math.sin(x * 0.045 - o.t * 1.5) * (1.8 + Math.abs(o.v) * 2));
        for (let x = 95; x >= -95; x -= 10) g.lineTo(cx + x, y0 + 12 + x * tilt * 0.6 + Math.sin(x * 0.05 - o.t * 1.3) * (2.6 + Math.abs(o.v) * 2));
        g.fill(); g.globalAlpha = 1;
      }
      g.save(); g.beginPath(); g.rect(cx - 95, y0 + 8, 190, 245); g.clip();
      for (let i = 0; i < 7; i++) {
        const a = o.t * (0.16 + i * 0.03) + i * 2.1, mx = cx + Math.cos(a) * (18 + i * 8), my = y0 + 24 + (BOT - y0) * (0.5 + 0.42 * Math.sin(a * 1.3 + i)), r = 24 + i * 5;
        g.drawImage(o.murk[i % 3 ? 0 : 1], mx - r * 1.3, my - r * 0.8, r * 2.6, r * 1.6);
      }
      g.restore();
      g.fillStyle = skin;
      for (const b of o.bub) {
        b.p = (b.p + b.s * dt * 6) % 1; const by = BOT + 4 - b.p * (BOT - y0 - 6);
        if (o.lv > 0.12) { g.globalAlpha = 0.35 * Math.sin(b.p * 3.14); g.beginPath(); g.arc(cx + b.x + Math.sin(o.t + b.x) * 3, by, b.r, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
    }
    if (faint && !still.matches) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75 * beat(o.t); g.drawImage(o.murk[1], cx - 110, 80, 220, 190); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (o.glass) g.drawImage(o.glass, 0, 0);
    g.restore();
    if (ui.touch) { g.save(); g.beginPath(); g.rect(cx - 98, 0, 196, GH); g.clip(); g.drawImage(o.frame, 0, 0); g.restore(); } else g.drawImage(o.frame, 0, 0);
  }

  /* ---- hud ---- */
  let beltEl, xpEl, lifeN, manaN, spL, spR, logEl, foeEl, foeFill, foeTrail, foeName, titleEl, lowEl, ptsEl, labelEl, hudEl, glowEl, barT, barB, demoEl;
  function buildHud() {
    const mk = (o, id, label) => {
      o.cv = el('canvas#' + id, { width: GW, height: GH, 'aria-hidden': 'true' }); o.g = o.cv.getContext('2d');
      return el('div.globe.' + id, { title: label }, o.cv, el('span', { role: 'status', 'aria-live': 'off' }));
    };
    const a = mk(life, 'life', 'Life'), b = mk(mana, 'mana', 'Mana'); lifeN = a.lastChild; manaN = b.lastChild;
    beltEl = el('div#belt', { 'data-zone': 'belt', role: 'group', 'aria-label': 'Belt' });
    for (let i = 0; i < 8; i++) beltEl.append(el('button.cell', { 'data-belt': i, 'aria-label': `Belt ${i + 1}, empty` }, el('em', null, String(i + 1))));
    beltEl.addEventListener('click', e => { const c = e.target.closest('.cell'); if (c && (ui.touch || e.detail === 0)) ui.useBelt(+c.dataset.belt); });
    const spell = side => el('button.spell.' + side, { 'aria-haspopup': 'true', onclick: () => ui.picker(side) });
    spL = spell('left'); spR = spell('right');
    xpEl = el('div#xp', { role: 'progressbar', 'aria-label': 'Experience', 'aria-valuemin': 0, 'aria-valuemax': 100 }, el('s'), el('u'));
    ptsEl = el('button#pts.btn', { hidden: true, onclick: () => ui.setLeft('sheet') });
    foeFill = el('s.fill'); foeTrail = el('s.trail'); foeName = el('span'); foeEl = el('div#foe', { hidden: true }, foeName, el('div.bar', null, foeTrail, foeFill));
    veil = el('div#veil', { hidden: true, 'aria-hidden': 'true' });
    host.append(
      lowEl = el('div#low', { 'aria-hidden': 'true' }), glowEl = el('div#glow', { 'aria-hidden': 'true' }), el('div#dim', { 'aria-hidden': 'true' }),
      titleEl = el('div#place', { role: 'status' }), labelEl = el('div#label', { hidden: true }), foeEl,
      logEl = el('div#log', { role: 'log', 'aria-label': 'Messages' }),
      hudEl = el('div#hud', { role: 'region', 'aria-label': 'Hero' }, a, b, beltEl, spL, spR, xpEl), ptsEl,
      barT = el('div.film.top', { 'aria-hidden': 'true' }), barB = el('div.film.low', { 'aria-hidden': 'true' }), demoEl = el('p#demo', { hidden: true }, 'Demonstration. Press any key'), veil);
    buildPad();
  }

  ui.useBelt = i => {
    const h = VM.hero; if (!h || !h.belt[i]) return;
    if (ui.picking) return ui.pickItem(h.belt[i]);
    const it = h.belt[i]; press(beltEl.children[i]);
    if (it.kind === 'scroll') ui.useItem(it); else if (VM.game && VM.game.useBelt) VM.game.useBelt(i); else VM.loot.use(h, it);
    ui.refresh();
  };
  let beltSeen = [];
  const press = e => ui.push(e, [{ transform: 'none', filter: 'none' }, { transform: 'translateY(6%) scale(.93)', filter: 'brightness(1.7)', offset: 0.25 }, { transform: 'none', filter: 'none' }], 260);
  const flinch = e => ui.push(e, [0, -3, 3, -2, 1, 0].map(x => ({ transform: `translateX(${x}px)` })), 260);
  function drawBelt() {
    const h = VM.hero; beltSeen = h.belt.slice();
    [...beltEl.children].forEach((c, i) => {
      const it = h.belt[i], old = c.querySelector('.it'); if (old) old.remove();
      if (it) c.append(ui.itemEl(it));
      c.classList.toggle('empty', !it);
      c.setAttribute('aria-label', `Belt ${i + 1}, ${it ? ui.nameOf(it) : 'empty'}`);
    });
  }
  function drawSpells() {
    const h = VM.hero;
    for (const [side, bs] of [['left', [spL, padL]], ['right', [spR, padR]]]) {
      const id = h[side] || 'staff', nm = ui.spellName(id);
      for (const b of bs) { b.innerHTML = ui.glyph(id); b.setAttribute('aria-label', `${side === 'left' ? 'Left' : 'Right'} hand: ${nm}`); b.title = nm; }
    }
  }

  /* ---- messages ---- */
  ui.log = (text, cls) => {
    if (!logEl || !text) return;
    const last = logEl.lastChild;
    if (last && last.dataset.t === text && !last.classList.contains('out')) { clearTimeout(last.timer); fade(last); return; }
    const p = el('p' + (cls ? '.' + cls : ''), { 'data-t': text }, text);
    logEl.append(p); while (logEl.children.length > 6) logEl.firstChild.remove();
    fade(p);
  };
  const fade = p => { p.timer = setTimeout(() => { p.classList.add('out'); setTimeout(() => p.remove(), 1300); }, 5500); };

  /* cut letters that settle into place, a line of light under them, then a short second line */
  let titleT;
  ui.title = (big, small) => {
    const n = big.length; let i = 0;
    const words = big.split(' ').map(w => { const e = el('span', null, [...w].map(c => el('s', { style: `--i:${i};--d:${(i++ - (n - 1) / 2).toFixed(1)}` }, c))); i++; return e; });
    titleEl.classList.remove('on'); clearTimeout(titleT);
    titleEl.replaceChildren(el('b', { 'aria-hidden': 'true' }, words.flatMap((w, k) => k ? [' ', w] : [w])), el('span.said', null, big), el('hr'), small ? el('i', null, small) : '');
    void titleEl.offsetWidth; titleEl.classList.add('on');
    titleT = setTimeout(() => titleEl.classList.remove('on'), 4600);
  };
  ui.placeName = w => !w ? '' : w.place === 'village' ? 'Vessenmoor' : `${VM.levels[w.level || 1].title}, level ${w.level || 1}`;

  /* ---- touch controls ---- */
  let padL, padR;
  function buildPad() {
    const nub = el('s'), stick = el('div#stick', { 'aria-hidden': 'true' }, nub);
    let sid = null;
    const steer = e => {
      const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
      const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
      nub.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
      game('stick', d < 0.18 ? 0 : x, d < 0.18 ? 0 : y);
    };
    const loose = e => { if (e.pointerId !== sid) return; sid = null; nub.style.transform = ''; game('stick', 0, 0); };
    stick.addEventListener('pointerdown', e => { if (sid !== null) return; sid = e.pointerId; stick.setPointerCapture(sid); steer(e); e.preventDefault(); });
    stick.addEventListener('pointermove', e => { if (e.pointerId === sid) steer(e); });
    stick.addEventListener('pointerup', loose); stick.addEventListener('pointercancel', loose); stick.addEventListener('lostpointercapture', loose);
    const hold = side => {
      const b = el('button.act.' + side, {});
      const off = () => { if (b.classList.contains('down')) { b.classList.remove('down'); if (VM.game && VM.game.castHeld === side) VM.game.castHeld = null; } };
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); if (VM.game) VM.game.castHeld = side; });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off);
      return b;
    };
    padL = hold('left'); padR = hold('right');
    const hand = el('button.act.hand', { 'aria-label': 'Open, talk or pick up', html: ui.icon('hand') });
    hand.addEventListener('pointerdown', e => { e.preventDefault(); game('tapAct'); });
    const names = el('button#namesBtn.act.tags', { 'aria-label': 'Names of things on the floor', 'aria-pressed': 'false', html: ui.icon('tag') });
    names.addEventListener('pointerdown', e => { e.preventDefault(); VM.labels.toggle(); });
    const top = (n, label) => el('button', { 'aria-label': label, title: label, html: ui.icon(n), onclick: () => ui.toggle(n) });
    host.append(stick, el('div#acts', null, hand, names, padR, padL),
      el('div#bar', { role: 'toolbar', 'aria-label': 'Panels' }, top('bag', 'Bag'), top('sheet', 'Hero'), top('book', 'Spells'), top('map', 'Map'), top('menu', 'Menu')));
  }

  /* ---- each frame: only what changed ---- */
  let shown = {}, foeHit = null, foeT = 0, low = false, boss = null, bossT = 0, purse = 0, purseOf = null, filmed = 0;
  const set = (k, v) => shown[k] !== v && (shown[k] = v, true);
  /* black bars of the short scenes, and the line that says nobody is at the keys */
  function film() {
    const c = VM.cine, b = c && c.bars > 0.01 && screen !== 'camp' ? c.bars : 0, d = !!(VM.demo && VM.demo.on);
    if (b !== filmed) {
      if (!filmed !== !b) { document.body.classList.toggle('film', !!b); if (b && c.busy) ui.closeAll(true); }
      filmed = b; barT.style.transform = `translateY(${(b - 1) * 100}%)`; barB.style.transform = `translateY(${(1 - b) * 100}%)`;
    }
    if (demoEl.hidden === d) demoEl.hidden = !d;
  }
  ui.purse = () => Math.round(purse);
  function countGold(h, dt) {
    if (purseOf !== h || still.matches) { purseOf = h; purse = h.gold; }
    if (purse !== h.gold) { const d = h.gold - purse; purse = Math.abs(d) < 1 ? h.gold : purse + d * Math.min(1, dt * 7); }
    if (set('purse', ui.purse())) for (const e of document.querySelectorAll('.purse')) e.textContent = shown.purse;
  }
  const spellDry = (h, id) => { const s = id && id !== 'staff' && VM.spells && VM.spells[id], l = s && h.spells[id]; return !!l && h.mana < s.mana(l); };
  ui.update = dt => {
    if (!host) return; film();
    if (screen !== 'play' && screen !== 'dead') return;
    const h = VM.hero; if (!h || !h.d) return;
    dt = Math.min(dt, 0.05);
    const L = Math.max(0, Math.ceil(h.life)), LM = Math.round(h.d.lifeMax), M = Math.max(0, Math.floor(h.mana)), MM = Math.round(h.d.manaMax);
    if (set('life', L + ' / ' + LM)) { lifeN.textContent = shown.life; pour(life, L / LM); if (open.left === 'sheet') ui.drawFacts(); }
    if (set('mana', M + ' / ' + MM)) { manaN.textContent = shown.mana; pour(mana, M / MM); if (open.left === 'sheet') ui.drawFacts(); }
    paintGlobe(life, dt); paintGlobe(mana, dt);
    const weak = L > 0 && L / LM < 0.25; if (weak !== low) { low = weak; lowEl.classList.toggle('on', low); }
    if (set('xp', h.xp + '/' + h.level)) {
      const a = VM.rules ? VM.rules.xpFor(h.level) : 0, b = VM.rules ? VM.rules.xpFor(h.level + 1) : 1, f = VM.clamp((h.xp - a) / Math.max(1, b - a), 0, 1);
      if (xpEl.firstChild.style.transform) ui.push(xpEl.firstChild, [{ filter: 'brightness(2.2)' }, { filter: 'none' }], 700);
      xpEl.firstChild.style.transform = `scaleX(${f})`; xpEl.setAttribute('aria-valuenow', Math.round(f * 100)); xpEl.title = `Level ${h.level}. ${Math.max(0, b - h.xp)} more experience to the next.`;
      if (open.left === 'sheet') ui.drawSheet();
    }
    if (set('pts', h.points)) { ptsEl.hidden = !h.points; ptsEl.textContent = h.points === 1 ? '1 point to place' : `${h.points} points to place`; if (open.left === 'sheet') ui.drawSheet(); }
    if (set('hands', h.left + h.right)) drawSpells();
    for (const [k, id, a, b] of [['dryL', h.left, spL, padL], ['dryR', h.right, spR, padR]]) if (set(k, spellDry(h, id))) { a.classList.toggle('dry', shown[k]); b.classList.toggle('dry', shown[k]); }
    for (let i = 0; i < 8; i++) if (h.belt[i] !== beltSeen[i]) { drawBelt(); break; }
    if (open.bag && set('pack', h.pack.length)) ui.refreshBag();
    if (open.left === 'shop' && set('till', h.gold)) ui.drawShop();
    countGold(h, dt);
    foeBar(dt);
    if (ui.tickMap) ui.tickMap(dt);
  };
  const pour = (o, to) => { to = VM.clamp(to || 0, 0, 1); o.v += VM.clamp((to - o.to) * 6, -2.4, 2.4) * (Math.random() < 0.5 ? -1 : 1); if (to < o.to) o.trWait = 0.5; o.to = to; o.dirty = true; };
  function foeBar(dt) {
    const hv = VM.game && VM.game.hover;
    foeT -= dt; if (boss && boss.state === 'dead' && (bossT -= dt) < 0) boss = null;
    const f = boss || (hv && hv.foe && hv.foe.state !== 'dead' ? hv.foe : foeT > 0 ? foeHit : null), fresh = set('foe', f);
    if (fresh) { foeEl.hidden = !f; if (f) { foeName.textContent = f.name || 'Something'; foeEl.className = 'fresh' + (f === boss ? ' boss' : f.champ ? ' champ' : ''); } }
    if (f && set('foeLife', f.id + ':' + Math.ceil(f.life))) { const s = `scaleX(${VM.clamp(f.life / f.max, 0, 1)})`; foeFill.style.transform = s; foeTrail.style.transform = s; }
    if (fresh && f) { void foeEl.offsetWidth; foeEl.classList.remove('fresh'); }
    const lab = !f && hv && hv.label ? hv.label : '';
    if (set('label', lab)) {
      labelEl.hidden = !lab; labelEl.textContent = lab;
      const it = hv && hv.drop && hv.drop.item; labelEl.className = it ? ui.tint(it) : '';
    }
  }

  ui.init = () => {
    if (host) return;
    host = document.getElementById('ui');
    const img = new Image(); img.onload = () => cutStone(img); img.src = 'assets/ui/left.webp';
    buildHud(); ui.buildThings(host); ui.buildPanels(host); ui.buildCamp(host); ui.buildMap(host);
    const hud = new Image(); hud.onload = () => { cutGlobe(life, hud, 0, true); cutGlobe(mana, hud, hud.width - GW, false); }; hud.src = 'assets/ui/hud.webp';
    addEventListener('resize', fit); fit(); document.body.dataset.left = '';
    addEventListener('keydown', onKey, true);
    addEventListener('pointerdown', () => { if (VM.sound && VM.sound.wake) VM.sound.wake(); }, { capture: true });
    host.addEventListener('contextmenu', e => e.preventDefault());
    ui.saveSettings();

    VM.on('log', e => ui.log(e.text, e.cls));
    VM.on('hit', e => { if (e.foe) { foeHit = e.foe; foeT = e.foe.life > 0 ? 2.5 : 0.7; } });
    VM.on('kill', e => { if (e.foe === foeHit) foeT = 0.7; if (e.foe === boss) bossT = 2.5; });
    VM.on('heroHit', () => { lowEl.classList.remove('hit'); void lowEl.offsetWidth; lowEl.classList.add('hit'); });
    VM.on('levelup', e => { ui.title(`Level ${e.level || VM.hero.level}`, 'You feel less likely to die'); ui.push(glowEl, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 2600); ui.refresh(); });
    VM.on('cast', e => { const h = VM.hero; if (h) for (const b of h.right === e.spell ? [spR, padR] : h.left === e.spell ? [spL, padL] : []) press(b); });
    VM.on('drink', () => ui.push(hudEl, [{ filter: 'brightness(1.35)' }, { filter: 'none' }], 450));
    const chief = e => { const f = e.foe; if (!f || !(f.k === 'sexton' || f.champ === 'sexton' || e.phase) || f.state === 'dead') return; boss = f; shown.foe = undefined; foeEl.dataset.rage = e.phase === 'rage' ? 1 : ''; };
    VM.on('foeWake', chief); VM.on('boss', e => { if (e.phase !== 'dead') chief(e); });
    VM.on('place', () => {
      if (ui.open.left === 'shop') ui.closeAll(true);
      foeT = 0; boss = null; ui.fade(1, 0); ui.fade(0, 1.3);
      const w = VM.world, crypt = w && w.place !== 'village';
      if (!(VM.cine && VM.cine.playing && VM.cine.playing() === 'arrive')) ui.title(crypt ? VM.levels[w.level || 1].title :'Vessenmoor', crypt ? `Level ${w.level || 1}` : 'The village on the moor');
      if (ui.redrawMap) ui.redrawMap();
    });
    VM.on('heroDead', e => { ui.killer = e.by; boss = null; ui.closeAll(true); lowEl.classList.add('die'); setTimeout(() => { if (VM.hero && VM.hero.state === 'dead') ui.show('dead'); }, 2000); });
    let dryAt = 0;
    VM.on('nomana', () => { const t = performance.now(); if (t - dryAt < 700) return; dryAt = t; ui.log('Not enough mana.', 'bad'); flinch(mana.cv); for (const b of [spL, spR, padL, padR]) if (b.classList.contains('dry')) flinch(b); });
    VM.on('full', () => ui.log('Your bag is full.', 'bad'));
    for (const n of ['equip', 'drink', 'read', 'learn', 'pickup', 'buy', 'sell', 'repair']) VM.on(n, () => ui.refresh());
    if (!screen) ui.show('camp');
  };
})();
