/* Vessenmoor - names of the things on the floor, while Alt is held or the button on a touch screen is on.
 * Everything is reckoned in "floor pixels": screen pixels that move with the camera. A label finds its place among the others
 * once, and after that only the layer moves. Only labels pushed about by the screen edge or the bar are placed again. */
(function () {
  'use strict';
  const VM = window.VM, ui = VM.ui, L = VM.labels = { on: false };
  const GAP = 3, EDGE = 6, shown = [], spare = [], ofDrop = new Map(), put = [];
  let layer = null, ink = null, font = 0, H = 0, stale = true, walls = [], stamp = 0, zoom = 0, cx = NaN, cy = NaN, hot = null, mapWas, held = false, gliding = false, last = 0;

  /* Sizes are read when the labels come up or the window changes, never during play. */
  function measure() {
    stale = false; mapWas = ui.mapMode;
    if (!layer) { layer = ui.el('div#names', { 'aria-hidden': 'true' }); document.getElementById('ui').prepend(layer); ink = document.createElement('canvas').getContext('2d'); }
    const f = Math.round(Math.max(14, Math.min(innerWidth / 1600, innerHeight / 900) * 15)), h = ui.touch ? 27 : Math.round(f * 1.3) + 4;
    if (f !== font || h !== H) { font = f; H = h; clear(); ink.font = `${f}px ${getComputedStyle(document.body).fontFamily}`; layer.style.fontSize = f + 'px'; layer.style.lineHeight = h - 2 + 'px'; }
    walls = []; for (const id of ['hud', 'stick', 'acts', 'bar', 'map']) {
      const e = document.getElementById(id); if (!e || !e.offsetWidth || (id === 'map' && ui.mapMode === 2)) continue;
      walls.push({ sx: e.offsetLeft, sy: e.offsetTop, x: 0, y: 0, w: e.offsetWidth, h: e.offsetHeight });
    }
    cx = NaN;
  }
  function make(d) {
    const l = spare.pop() || { e: layer.appendChild(document.createElement('div')) }, it = d.item, text = it ? ui.nameOf(it) : d.gold + ' gold';
    l.d = d; l.w = Math.ceil(ink.measureText(text).width) + 16; l.h = H; l.set = false; l.off = false; l.px = l.py = l.tx = l.ty = NaN; l.ox = l.oy = 0;
    l.e.textContent = text; l.e.className = it ? ui.tint(it) : 'coin'; l.e.style.width = l.w + 'px'; l.e.style.height = H + 'px'; l.e.hidden = false; ofDrop.set(d, l); return l;
  }
  function free(l) { l.e.hidden = true; ofDrop.delete(l.d); if (hot === l) hot = null; l.d = null; spare.push(l); }
  function clear() { for (const l of shown) free(l); shown.length = 0; }

  /* ---- finding room: the nearest gap in the rows above and below what is already there ---- */
  const cost = (dx, dy) => Math.abs(dx) * .8 + (dy > 0 ? dy + 8 : -dy);
  const clash = (x, y, l, r) => x < r.x + r.w + GAP && x + l.w + GAP > r.x && y < r.y + r.h + GAP && y + l.h + GAP > r.y;
  const open = (x, y, l) => { for (const r of put) if (clash(x, y, l, r)) return false; return true; };
  const row = []; let bx = 0, by = 0, best = 0;
  function tryRow(l, x, y, b) {
    if (y < b.y0 || y > b.y1 - l.h || cost(0, y - l.wy) >= best) return; row.length = 0; for (const r of put) if (y < r.y + r.h + GAP && y + l.h + GAP > r.y) row.push(r);
    for (let i = -1; i < row.length * 2; i++) {
      const r = row[i >> 1], q = i < 0 ? x : i & 1 ? r.x + r.w + GAP : r.x - l.w - GAP, c = cost(q - l.wx, y - l.wy);
      if (c >= best || q < b.x0 || q > b.x1 - l.w) continue; let ok = true; for (const o of row) if (q < o.x + o.w + GAP && q + l.w + GAP > o.x) { ok = false; break; }
      if (ok) { best = c; bx = q; by = y; }
    }
  }
  function find(l, x, y, b) { best = 1e9; tryRow(l, x, y, b); for (const r of put) { tryRow(l, x, r.y - l.h - GAP, b); tryRow(l, x, r.y + r.h + GAP, b); } return best < 1e9; }
  const ANY = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }, view = { x0: 0, y0: 0, x1: 0, y1: 0 };

  /* A label that has to change places glides there instead of hopping. */
  function place(ease) {
    gliding = false;
    for (const l of shown) {
      const was = l.e.hidden; if (was !== l.off) l.e.hidden = l.off; if (l.off) { l.tx = NaN; continue; }
      if (Math.abs(l.x - l.tx) + Math.abs(l.y - l.ty) > 10) { l.ox += l.tx - l.x; l.oy += l.ty - l.y; } else if (l.tx !== l.tx) l.ox = l.oy = 0;
      l.tx = l.x; l.ty = l.y; l.ox *= ease; l.oy *= ease; if (Math.abs(l.ox) + Math.abs(l.oy) < 1) l.ox = l.oy = 0; else gliding = true;
      const x = Math.round(l.x + l.ox), y = Math.round(l.y + l.oy);
      if (x !== l.px || y !== l.py) { l.px = x; l.py = y; l.e.style.transform = `translate(${x}px,${y}px)`; }
    }
  }

  /* ---- each frame, after the camera has moved ---- */
  L.update = () => {
    if (!L.on) return; if (shut()) return L.off(); if (stale || mapWas !== ui.mapMode) measure();
    const w = VM.world, v = VM.view, k = v.css, cam = VM.scene.cam, X = Math.round(v.cw / 2 - cam.x * k), Y = Math.round(v.ch / 2 - cam.y * k), up = VM.gl.UP * .62 * k;
    let fresh = k !== zoom; zoom = k; stamp++;
    for (const d of w.drops) {
      const x = d.ex ?? d.x, y = d.ey ?? d.y, ax = Math.round((x - y) * 64 * k), ay = Math.round((x + y) * 32 * k);
      if (ax + X < 0 || ax + X > v.cw || ay + Y < 0 || ay + Y > v.ch || (w.place === 'crypt' && !w.seen[Math.floor(y) * w.N + Math.floor(x)])) continue;
      let l = ofDrop.get(d); if (!l) { l = make(d); shown.push(l); fresh = true; } l.stamp = stamp; l.ax = ax; l.ay = Math.round(ay - up);
    }
    let n = 0; for (const l of shown) if (l.stamp === stamp) shown[n++] = l; else { free(l); fresh = true; } shown.length = n;
    const now = performance.now(), ease = Math.exp((last - now) / 70); last = now;
    if (!fresh && X === cx && Y === cy) { if (gliding) place(ease); return; }
    if (X !== cx || Y !== cy) { cx = X; cy = Y; layer.style.transform = `translate(${X}px,${Y}px)`; }
    /* a place among the others, kept until the zoom changes */
    if (fresh) {
      const all = zoom !== L.zoomed; L.zoomed = zoom; put.length = 0; if (!all) for (const l of shown) if (l.set) { l.x = l.hx; l.y = l.hy; put.push(l); }
      for (const l of shown) if (all || !l.set) { l.wx = l.ax - (l.w >> 1); l.wy = l.ay - l.h; find(l, l.wx, l.wy, ANY); l.x = l.hx = bx; l.y = l.hy = by; l.set = true; put.push(l); }
    }
    /* then the screen: who stands clear stays, the rest make way for the edge and the bar */
    view.x0 = EDGE - X; view.y0 = EDGE - Y; view.x1 = v.cw - EDGE - X; view.y1 = v.ch - EDGE - Y; put.length = 0; for (const r of walls) { r.x = r.sx - X; r.y = r.sy - Y; put.push(r); }
    let moved = 0; for (const l of shown) { let ok = l.hx >= view.x0 && l.hx + l.w <= view.x1 && l.hy >= view.y0 && l.hy + l.h <= view.y1; if (ok) for (const r of walls) if (clash(l.hx, l.hy, l, r)) { ok = false; break; } l.ok = ok; if (ok) { l.x = l.hx; l.y = l.hy; l.off = false; } else moved++; }
    if (moved) {
      for (const l of shown) if (l.ok) put.push(l);
      /* first those that can stay about where they were, so that nobody hops without need; then the ones without a place */
      for (const l of shown) if (!l.ok) {
        const fitX = x => Math.max(view.x0, Math.min(view.x1 - l.w, x)), fitY = y => Math.max(view.y0, Math.min(view.y1 - l.h, y)), x = fitX(l.x), y = fitY(l.y); l.wx = fitX(l.hx); l.wy = fitY(l.hy);
        if (!l.off && cost(x - l.wx, y - l.wy) < H * 4 && open(x, y, l)) { l.x = x; l.y = y; l.ok = true; put.push(l); }
        else if (!l.off) { l.wx = (l.wx + x) / 2; l.wy = (l.wy + y) / 2; }                            // look for room between home and where it was
      }
      for (const l of shown) if (!l.ok) { l.off = !find(l, l.wx, l.wy, view); if (l.off) continue; l.x = bx; l.y = by; put.push(l); }
    }
    place(ease);
  };
  /* the thing whose label is under the pointer */
  L.at = (px, py, touch) => {
    if (!L.on) return null; const x = px - cx, y = py - cy, m = touch ? 2 : 0;
    for (const l of shown) if (!l.off && x >= l.x - m && x < l.x + l.w + m && y >= l.y - m && y < l.y + l.h + m) return { drop: l.d, label: l.e.textContent };
    return null;
  };
  L.mark = hv => { if (!L.on) return; const l = hv && hv.drop && ofDrop.get(hv.drop) || null; if (l === hot) return; if (hot) hot.e.classList.remove('hot'); if (l) l.e.classList.add('hot'); hot = l; };

  /* ---- on and off ---- */
  const shut = () => !VM.world || !VM.hero || VM.hero.state === 'dead' || ui.screen !== 'play' || ui.paused || ui.talking || ui.open.left || ui.open.bag || !!(VM.cine && VM.cine.busy);
  const light = () => { const b = document.getElementById('namesBtn'); if (b) { b.classList.toggle('down', L.on); b.setAttribute('aria-pressed', L.on); } };
  L.show = () => { if (L.on || shut()) return; L.on = true; stale = true; light(); };
  L.off = () => { if (!L.on) return; L.on = false; clear(); light(); };
  L.toggle = () => L.on ? L.off() : L.show();
  /* The right Alt of Nordic keyboards calls itself AltGraph and brings a Ctrl along; only the name of the key counts here. */
  const isAlt = e => e.key === 'Alt' || e.key === 'AltGraph', drop = () => { held = false; L.off(); };
  addEventListener('keydown', e => { if (!isAlt(e) || ui.screen !== 'play' || (VM.demo && VM.demo.on)) return; e.preventDefault(); held = true; L.show(); });
  addEventListener('keyup', e => { if (!isAlt(e)) return; if (held || ui.screen === 'play') e.preventDefault(); if (held) drop(); });
  addEventListener('pointermove', e => { if (held && e.pointerType === 'mouse' && !e.altKey && !e.getModifierState('AltGraph')) drop(); });   // the key went up somewhere else
  addEventListener('blur', drop); document.addEventListener('visibilitychange', drop); addEventListener('resize', () => { stale = true; });
  VM.on('heroDead', drop);
})();
