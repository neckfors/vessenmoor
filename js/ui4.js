/* Vessenmoor interface, part 4: the camp where a hero is chosen, and the map. */
(function () {
  'use strict';
  const VM = window.VM, ui = VM.ui, el = ui.el;
  const $ = id => document.getElementById(id);

  /* ---- camp ---- */
  const NAMES = ['Osric', 'Aldwin', 'Hesper', 'Maren', 'Corvane', 'Tolly', 'Brannoch', 'Wystan', 'Edda', 'Perrin', 'Sunniva'];
  const SEAT = { sit: [20, 2, true], rise: [30, 2.2, false], idle: [20, 2, true], sink: [30, 1.7, false] };
  let camp, cam, pic, wizCv, fireCv, warm, dark, title, hit, hint, nav, card, sparkCv, moteCv, mote, sound;
  let pics = null, mode = 'sit', t0 = 0, raf = 0, last = 0, wiz = null, wantRise = false, busy = false, drawn = '', sparks = [], motes = [], near = 0, introT = 0, seen = false;

  ui.buildCamp = host => {
    wizCv = el('canvas.wiz', { width: 500, height: 750 }); fireCv = el('canvas.fire', { width: 300, height: 382 }); sparkCv = el('canvas.sparks', { width: 300, height: 400 });
    warm = el('div.warm'); dark = el('div.dark');
    moteCv = el('canvas.motes', { 'aria-hidden': 'true' });
    title = el('h1.title', null, el('img', { src: 'assets/ui/title.webp', alt: 'Vessenmoor' }), el('span.gleam', null, el('i')));
    hit = el('button.hit', { 'aria-label': 'The wizard by the fire. Choose who goes down.', onclick: rise });
    pic = el('div.pic', null, wizCv, dark, warm, fireCv, sparkCv, hit);
    cam = el('div.cam', null, pic); nav = el('nav.cut', { 'aria-label': 'Start' });
    hint = el('p.hint', { role: 'status' }); card = el('form.card.slab', { hidden: true, autocomplete: 'off', onsubmit: e => { e.preventDefault(); enter(); } });
    camp = el('section#camp', { hidden: true, 'aria-label': 'Camp' }, cam, title, moteCv, el('div.lower', null, nav, hint), card, el('div.black', { 'aria-hidden': 'true' }));
    camp.addEventListener('pointerdown', () => endIntro(), true);
    host.append(camp);
  };
  const soundText = () => { if (sound) sound.firstChild.textContent = VM.sound.on ? 'Sound is on' : 'Sound is off'; };
  const slotOf = (s, i) => s.slot != null ? s.slot : i, whereIs = s => `Level ${s.level || 1}${s.place ? s.place === 'village' ? ', in the village' : ', under the chapel' : ''}`;
  const saved = () => [].concat(ui.game('saves') || []).filter(Boolean);

  /* the first choices, cut straight into the dark of the picture */
  function drawNav() {
    const list = saved(), at = list.reduce((b, s, i) => slotOf(s, i) >= slotOf(list[b], b) ? i : b, 0), s = list[at];
    const item = (text, fn, small, cls) => el('button' + (cls || ''), { onclick: () => { ui.sfx('click'); fn(); } }, el('span', null, text), small ? el('small', null, small) : null);
    sound = VM.sound ? item('Sound', () => { VM.sound.on = !VM.sound.on; if (VM.sound.wake) VM.sound.wake(); soundText(); }) : null;
    nav.replaceChildren(...[
      s ? item(`Continue as ${s.name}`, () => start(() => ui.game('load', slotOf(s, at))), whereIs(s), '.needs') : null,
      item(s ? 'Choose a wizard' : 'New wizard', rise),
      VM.demo && VM.demo.start ? item('Watch', () => VM.demo.start()) : null, sound, item('About', () => $('helpBtn').click())].filter(Boolean));
    [...nav.children].forEach((b, i) => b.style.setProperty('--i', i)); soundText();
  }

  /* black, then the picture, then the name, then something to press. Only once, and any key or click ends it */
  function endIntro() { if (!camp.classList.contains('intro')) return false; clearTimeout(introT); camp.classList.remove('intro', 'wait'); return true; }
  function startIntro() { camp.classList.remove('wait'); introT = setTimeout(endIntro, 6500); }

  ui.fitCamp = (w, h) => {
    if (!pic) return;
    let c, x, y;
    if (ui.tall) { c = w / 780; x = -230 * c; y = Math.max(70, h * 0.13); } else { c = Math.max(w / 1600, h / 900); x = (w - 1600 * c) / 2; y = h - 900 * c; }
    pic.style.transform = `translate(${x}px,${y}px) scale(${c})`;
    camp.style.setProperty('--base', y + 900 * c + 'px');
    cam.style.transformOrigin = `${x + 460 * c}px ${y + 520 * c}px`; moteCv.width = Math.ceil(w / 2); moteCv.height = Math.ceil(h / 2);
  };

  const need = ['camp', 'bonfire', 'sit', 'rise', 'idle'];
  ui.openCamp = () => {
    camp.hidden = false; card.hidden = true; card.replaceChildren(); card.go = null; camp.classList.remove('chosen'); mode = 'sit'; near = 0; wantRise = busy = false; wiz = null; drawn = ''; hit.hidden = nav.inert = false; drawNav();
    if (!seen && !ui.still()) camp.classList.add('intro', 'wait'); 
    pics = {};
    for (const n of need) { const i = new Image(); i.onload = () => { i.ok = true; if (n === 'camp' && pics) { pic.style.backgroundImage = `url(${i.src})`; if (!seen) startIntro(); seen = true; } }; i.onerror = () => { i.ok = i.broken = true; if (n === 'camp') { seen = true; endIntro(); } }; i.src = `assets/ui/${n}.webp`; pics[n] = i; }
    ui.fitCamp(innerWidth, innerHeight);
    if (VM.sound && VM.sound.place) VM.sound.place('camp');
    t0 = last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  };
  /* the wizard sheets are large, so they are let go as soon as the fire is out of sight */
  ui.closeCamp = () => { camp.hidden = true; endIntro(); card.replaceChildren(); card.go = null; cancelAnimationFrame(raf); pics = null; pic.style.backgroundImage = ''; for (const c of [wizCv, fireCv]) c.getContext('2d').clearRect(0, 0, c.width, c.height); };

  /* 0..1: the wizard's pictures count as much as the world's */
  function loaded() {
    let n = 0; for (const k of need) if (pics[k].ok) n++;
    const w = VM.assets && typeof VM.assets.progress === 'number' ? VM.assets.progress : 1;
    return (n / need.length + w) / 2;
  }
  function rise() {
    if (mode !== 'sit') return;
    wantRise = true;
    if (!pics.rise.ok || !pics.idle.ok) return;
    ui.sfx('click'); hit.hidden = true; nav.inert = true; camp.classList.add('chosen');
    if (ui.still()) { mode = 'idle'; showCard(); } else { mode = 'rise'; t0 = performance.now(); }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!pics || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (wantRise && mode === 'sit' && !busy) rise();
    let t = (now - t0) / 1000;
    if (mode === 'rise' && t >= 1.2 && !card.go) showCard();
    if (mode === 'rise' && t >= SEAT.rise[1]) { mode = 'idle'; t0 = now; t = 0; }
    if (mode === 'sink' && t >= SEAT.sink[1]) { mode = 'sit'; t0 = now; t = 0; }
    const down = mode === 'sink', im = pics[down ? 'rise' : mode], [n, len, loop] = SEAT[mode], still = ui.still();
    let f = still ? 0 : Math.floor(t / len * n); f = loop ? f % n : Math.min(n - 1, f); if (down) f = n - 1 - f;
    if (im.ok && !im.broken && drawn !== mode + f) {
      drawn = mode + f; const g = wizCv.getContext('2d'); g.clearRect(0, 0, 500, 750);
      g.drawImage(im, f % 10 * 500, (f / 10 | 0) * 750, 500, 750, 0, 0, 500, 750);
    }
    fire(now / 1000, dt, still); drift(now / 1000, dt, still);
    const p = loaded(), pc = Math.floor(p * 100);
    const say = mode === 'sit' && (p < 1 || wantRise) ? `The fire is catching, ${pc}%` : '';
    if (hint.textContent !== say) hint.textContent = say;
    for (const b of nav.querySelectorAll('.needs')) if (b.disabled !== (p < 1 || busy)) b.disabled = p < 1 || busy;
    if (!card.hidden && card.go) {
      const w = p < 1, s = busy ? 'Going down' : w ? `The fire is catching, ${pc}%` : 'Enter Vessenmoor';
      if (card.go.textContent !== s) card.go.textContent = s;
      for (const b of card.querySelectorAll('.needs')) b.disabled = w || busy;
    }
  }
  function fire(t, dt, still) {
    const b = pics.bonfire;
    if (b.ok && !b.broken) {
      const f = still ? 0 : Math.floor(t / 2.4 * 48) % 48, w = b.width / 12, h = b.height / 4, g = fireCv.getContext('2d');
      g.clearRect(0, 0, 300, 382); g.drawImage(b, f % 12 * w, (f / 12 | 0) * h, w, h, 0, 0, 300, 382);
    }
    if (still) return;
    /* three slow waves that never line up, plus a rare drop when a log shifts */
    const n = 0.5 + 0.2 * Math.sin(t * 7.3) * Math.sin(t * 2.9) + 0.16 * Math.sin(t * 13.7 + 1) + 0.12 * Math.sin(t * 3.1 + Math.sin(t * 5));
    warm.style.opacity = (0.45 + n * 0.5).toFixed(3); dark.style.opacity = (0.5 - n * 0.42).toFixed(3);
    const g = sparkCv.getContext('2d'); g.clearRect(0, 0, 300, 400);
    if (sparks.length < 16 && Math.random() < dt * 7) sparks.push({ x: 120 + Math.random() * 70, y: 300, v: 45 + Math.random() * 70, a: Math.random() * 6, l: 1, r: 0.8 + Math.random() * 1.1 });
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.l -= dt * 0.38; s.y -= s.v * dt; s.x += Math.sin(t * 2 + s.a) * 22 * dt;
      if (s.l <= 0) { sparks.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, s.l * 1.6); g.fillStyle = s.l > 0.6 ? '#ffd58a' : '#e0702a'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill();
    }
  }

  /* the camera breathes, and steps closer to a wizard who stands up. Embers pass between it and the title */
  function drift(t, dt, still) {
    const want = mode === 'rise' || mode === 'idle' ? 1 : 0;
    near = still ? want : near + (want - near) * (1 - Math.exp(-dt * 1.5));
    const z = 1.02 + (still ? 0 : 0.008 * Math.sin(t * 0.42)) + near * (ui.tall ? 0.06 : 0.2), x = still ? 0 : Math.sin(t * 0.23) * 6, y = still ? 0 : Math.sin(t * 0.31 + 1) * 3;
    cam.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${z.toFixed(5)})`;
    if (still) return;
    if (!mote) { mote = el('canvas', { width: 32, height: 32 }); const m = mote.getContext('2d'), q = m.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#ffd9a0'); q.addColorStop(0.2, '#f08a34'); q.addColorStop(0.5, '#a0400c40'); q.addColorStop(1, '#40100000'); m.fillStyle = q; m.fillRect(0, 0, 32, 32); }
    const g = moteCv.getContext('2d'), W = moteCv.width, H = moteCv.height; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    if (motes.length < 26 && Math.random() < dt * 3) motes.push({ x: 0.3 + Math.random() * 0.55, y: 1.03, v: 0.05 + Math.random() * 0.07, a: Math.random() * 6, s: 2 + Math.random() * Math.random() * 9, l: 0 });
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.l += dt; m.y -= m.v * dt; m.x += (Math.sin(t * 0.7 + m.a) * 0.012 - 0.006) * dt;
      if (m.y < -0.05) { motes.splice(i, 1); continue; }
      const s = m.s * H / 450; g.globalAlpha = Math.min(1, m.l, m.y * 2.2 + 0.1) * (0.45 + 0.3 * Math.sin(t * 5 + m.a * 9)) * (m.s > 7 ? 0.55 : 1); g.drawImage(mote, m.x * W - s / 2, m.y * H - s / 2, s, s);
    }
  }
  function back() {
    if (mode !== 'idle' && mode !== 'rise' || busy) return;
    ui.sfx('close'); ui.slide(card, false); card.go = null; setTimeout(() => { if (!card.go) card.replaceChildren(); }, 320); drawNav();
    camp.classList.remove('chosen'); nav.inert = false; hit.hidden = false; wantRise = false; mode = ui.still() ? 'sit' : 'sink'; t0 = performance.now();
    if (!ui.touch) nav.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  }

  function showCard() {
    const list = saved(), taken = list.map(s => s.name);
    const free = NAMES.filter(n => !taken.includes(n)), first = free[Math.random() * free.length | 0] || 'Osric';
    const name = el('input#heroName', { maxlength: 14, value: first, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Name', enterkeyhint: 'go' });
    const go = el('button.go.needs', { type: 'submit' }, 'Enter Vessenmoor');
    const saves = list.map((s, i) => {
      const slot = slotOf(s, i);
      let sure = 0;
      const del = el('button.btn.del', { type: 'button', 'aria-label': `Remove ${s.name}`, onclick: () => {
        if (!sure) { del.textContent = 'Sure?'; sure = setTimeout(() => { sure = 0; del.textContent = 'Remove'; }, 3000); return; }
        clearTimeout(sure); ui.game('remove', slot); showCard();
      } }, 'Remove');
      return el('div.save', null, el('span', null, s.name, el('small', null, whereIs(s))), el('button.btn.needs', { type: 'button', 'aria-label': `Continue as ${s.name}`, onclick: () => start(() => ui.game('load', slot)) }, 'Continue'), del);
    });
    card.replaceChildren(...[el('h2', null, saves.length ? 'Who goes down?' : 'A new wizard'), saves.length ? el('div.saves', null, saves) : null, saves.length ? el('h3', null, 'Or somebody new') : null, el('p', null, 'Weak in the arm and slow to heal. The dead burn all the same.'),
      el('div.name', null, name, el('button.btn', { type: 'button', 'aria-label': 'Another name', title: 'Another name', onclick: () => { const o = free.filter(n => n !== name.value); name.value = o[Math.random() * o.length | 0] || first; } }, 'Other')),
      go, el('button.back', { type: 'button', onclick: back }, 'Back to the fire')].filter(Boolean));
    card.field = name; card.go = go; if (card.hidden || card.classList.contains('off')) ui.slide(card, true);
    if (!ui.touch) { name.focus({ preventScroll: true }); name.select(); }
  }
  async function start(fn) {
    if (busy || loaded() < 1) return;
    busy = true;
    try { await ui.fade(1, 0.9); await fn(); if (ui.screen === 'camp') ui.show('play'); } catch (e) { console.error(e); ui.log('That did not work. Try again.', 'bad'); ui.fade(0, 0.5); }
    busy = false;
  }
  function enter() {
    const n = card.field.value.replace(/\s+/g, ' ').trim().slice(0, 14);
    if (!n) { card.field.focus(); return; }
    start(() => ui.game('newGame', n));
  }
  ui.campKey = e => {
    if ($('help').open) return false;
    if (endIntro()) return e.key !== 'Tab';
    if (e.key === 'Escape' && card.go) { back(); return true; }
    if (mode !== 'sit' && mode !== 'sink') return false;
    const all = [...nav.querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { all[(i < 0 ? (e.key === 'ArrowUp' ? all.length - 1 : 0) : i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus(); return true; }
    if (e.key !== 'Enter' || e.target.tagName === 'BUTTON') return false;
    all[0].click(); return true;
  };

  /* ---- map: thin lines over the world. 0 off, 1 in the corner, 2 large ---- */
  let cv, g, wait = 0, W = 0, H = 0, lastX = -1, lastY = -1, lastD = 9;
  ui.mapMode = 0;
  ui.buildMap = host => { cv = el('canvas#map', { hidden: true, 'aria-hidden': 'true' }); g = cv.getContext('2d'); host.prepend(cv); };
  ui.setMap = n => { ui.mapMode = n; cv.hidden = !n; cv.className = n === 2 ? 'big' : ''; ui.redrawMap(); if (n) ui.push(cv, [{ opacity: 0 }, { opacity: 1 }], 250); };
  ui.cycleMap = () => { ui.setMap((ui.mapMode + 1) % 3); ui.sfx('click'); };
  ui.redrawMap = () => {
    if (!cv || !ui.mapMode) return;
    const q = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * q; cv.height = H * q; g.setTransform(q, 0, 0, q, 0, 0); lastX = -1; draw();
  };
  ui.tickMap = dt => { if (!ui.mapMode) return; wait -= dt; if (wait > 0) return; wait = 0.13; draw(); };

  function draw() {
    const w = VM.world, h = VM.hero; if (!w || !w.cell || !h || !W) return;
    if (h.x === lastX && h.y === lastY && h.dir === lastD) return;
    lastX = h.x; lastY = h.y; lastD = h.dir;
    const big = ui.mapMode === 2, a = big ? Math.max(5, Math.min(W / 100, H / 52)) : Math.max(4.2, W / 51), b = a / 2, N = w.N, town = w.place === 'village';
    const X = (x, y) => W / 2 + (x - y - h.x + h.y) * a, Y = (x, y) => H / 2 + (x + y - h.x - h.y) * b;
    /* pillars and tombs are left out of the crypt lines; in the village only the houses block the way */
    const open = i => w.cell[i] === 1 && !(town && w.solid[i]);
    const R = Math.ceil(W / a / 2 + H / b / 2) + 1, x0 = Math.max(1, Math.floor(h.x) - R), x1 = Math.min(N - 2, Math.floor(h.x) + R), y0 = Math.max(1, Math.floor(h.y) - R), y1 = Math.min(N - 2, Math.floor(h.y) + R);
    g.clearRect(0, 0, W, H); g.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * N + x; if (!open(i) || !(town || w.seen[i])) continue;
      const sx = X(x, y), sy = Y(x, y); if (sx < -a || sx > W + a || sy < -a || sy > H + a) continue;
      if (!open(i - N)) { g.moveTo(sx, sy); g.lineTo(sx + a, sy + b); }
      if (!open(i - 1)) { g.moveTo(sx, sy); g.lineTo(sx - a, sy + b); }
      if (!open(i + N)) { g.moveTo(sx - a, sy + b); g.lineTo(sx, sy + a); }
      if (!open(i + 1)) { g.moveTo(sx + a, sy + b); g.lineTo(sx, sy + a); }
    }
    g.globalAlpha = 0.45; g.strokeStyle = '#000'; g.lineWidth = 3; g.stroke();
    g.globalAlpha = big ? 0.72 : 0.68; g.strokeStyle = '#c98f3a'; g.lineWidth = 1.2; g.stroke();
    g.globalAlpha = 1; g.strokeStyle = '#ffd98a'; g.lineWidth = 1.6; g.beginPath();
    for (const s of [w.up, w.down]) {
      if (!s || !(town || w.seen[Math.floor(s.y) * N + Math.floor(s.x)])) continue;
      const sx = X(s.x, s.y), sy = Y(s.x, s.y); for (let i = -1.5; i < 2; i++) { g.moveTo(sx - 5 + i * 3, sy + i * 3 + 2.5); g.lineTo(sx + 5 + i * 3, sy + i * 3 - 2.5); }
    }
    g.stroke();
    const dx = Math.cos(h.dir || 0), dy = Math.sin(h.dir || 0); let vx = (dx - dy) * 2, vy = dx + dy; const l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l;
    const cx = W / 2, cy = H / 2; g.fillStyle = '#f6ead0'; g.beginPath(); g.moveTo(cx + vx * 8, cy + vy * 8); g.lineTo(cx - vx * 5 - vy * 5, cy - vy * 5 + vx * 5); g.lineTo(cx - vx * 2, cy - vy * 2); g.lineTo(cx - vx * 5 + vy * 5, cy - vy * 5 - vx * 5); g.fill();
  }
})();
