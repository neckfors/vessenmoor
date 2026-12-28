/* Vessenmoor interface, part 2: things. The bag, the carried item, item notes, naming, the shop. */
(function () {
  'use strict';
  const VM = window.VM, ui = VM.ui, el = ui.el;
  const SHEET = { staff: [0, 0, 2, 3], robe: [2, 0, 2, 3], sword: [4, 0, 1, 3], wand: [5, 0, 1, 2], hood: [6, 0, 2, 2], boots: [8, 0, 2, 2], helm: [10, 0, 2, 2], shield: [6, 2, 2, 2], tome: [8, 2, 2, 2], ring: [5, 2, 1, 1], ring2: [4, 3, 1, 1], amulet: [5, 3, 1, 1], red: [0, 3, 1, 1], blue: [1, 3, 1, 1], scroll: [2, 3, 1, 1], gold: [3, 3, 1, 1], axe: [10, 2, 2, 3] };
  /* hollows in the carved panel, in panel units */
  const SLOTS = { hood: [260, 64, 100, 100, 'Head'], robe: [260, 180, 100, 150, 'Body'], boots: [260, 346, 100, 100, 'Feet'], staff: [90, 180, 100, 150, 'Main hand'], off: [430, 180, 100, 150, 'Off hand'], amulet: [405, 98, 50, 50, 'Neck'], ring1: [115, 370, 50, 50, 'Ring'], ring2: [455, 370, 50, 50, 'Ring'] };
  const FITS = { hood: 'hood', helm: 'hood', robe: 'robe', boots: 'boots', staff: 'staff', sword: 'staff', axe: 'staff', wand: 'staff', shield: 'off', amulet: 'amulet', ring: 'ring1' };
  const small = it => it.kind === 'potion' || it.kind === 'scroll';
  const loot = () => VM.loot;
  let bag, gearEl, gridEl, packsEl, goldEl, infoEl, shade, ghost, tip, slotEl = {};
  const shape = {};
  let px = 0, py = 0, grab = null, picked = null;

  ui.nameOf = it => it.name;
  ui.tint = it => it.unique || it.magic === 3 ? 'rare' : it.magic ? 'magic' : '';
  const sprite = icon => {
    const [c, r, w, h] = SHEET[icon] || SHEET.scroll;
    return `background-size:${1200 / w}% ${500 / h}%;background-position:${c / (12 - w) * 100}% ${r / (5 - h) * 100}%`;
  };
  ui.itemEl = (it, focus) => {
    const cls = ui.tint(it), hero = VM.hero, bad = focus && !small(it) && FITS[it.kind] && !loot().canEquip(hero, it).ok;
    const e = el('div.it' + (cls ? '.' + cls : '') + (bad ? '.cannot' : ''), { style: `--w:${it.w};--h:${it.h}` }, el('i', { style: sprite(it.icon) }));
    e.item = it;
    if (focus) { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', ui.nameOf(it)); }
    return e;
  };

  /* ---- building ---- */
  ui.buildThings = host => {
    gearEl = el('div.gear');
    for (const s in SLOTS) {
      const [x, y, w, h, label] = SLOTS[s];
      gearEl.append(slotEl[s] = el('div.slot', { 'data-zone': 'slot', 'data-slot': s, title: null, 'aria-label': label, style: `left:${ui.k(x)};top:${ui.k(y)};width:${ui.k(w)};height:${ui.k(h)}` }));
      shape[s] = el('i.shape', { style: sprite({ hood: 'hood', off: 'shield', ring1: 'ring', ring2: 'ring' }[s] || s), 'aria-hidden': 'true' });
    }
    shade = el('div.shade', { hidden: true });
    gridEl = el('div.grid', { 'data-zone': 'pack' }, shade);
    goldEl = el('div.gold');
    infoEl = el('div.info.slab', { 'aria-live': 'polite' });
    bag = el('section#bag', { hidden: true, 'aria-label': 'Bag', 'data-zone': 'none' }, gearEl, packsEl = el('div.packs', null, el('div.scroll', null, gridEl), goldEl), infoEl,
      el('button.shut', { 'aria-label': 'Close the bag', onclick: () => ui.setBag(false) }, '×'));
    ghost = el('div#ghost', { hidden: true, 'aria-hidden': 'true' });
    tip = el('div#tip', { hidden: true, role: 'tooltip' });
    const shop = el('section#shop.lp.high', { hidden: true, 'data-zone': 'shop', 'aria-label': 'Trade' });
    host.append(bag, shop, tip, ghost);
    listen();
  };

  /* ---- drawing ---- */
  ui.refreshBag = () => {
    const h = VM.hero; if (!h || !ui.open.bag) return;
    const foc = document.activeElement && document.activeElement.item;
    ui.hideTip();
    for (const s in slotEl) {
      const it = h.gear[s]; slotEl[s].replaceChildren(shape[s]); slotEl[s].classList.toggle('full', !!it);
      if (it) slotEl[s].append(ui.itemEl(it, true));
    }
    /* a great staff takes both hands: show its shadow in the other one */
    const st = h.gear.staff;
    if (st && !h.gear.off && loot().BASES[st.base].two) { const e = ui.itemEl(st); e.classList.add('twin'); e.item = null; slotEl.off.append(e); }
    gridEl.replaceChildren(shade);
    for (const p of h.pack) { const e = ui.itemEl(p.item, true); e.style.left = ui.k(p.x * 50); e.style.top = ui.k(p.y * 50); gridEl.append(e); }
    goldEl.replaceChildren(el('b.purse', null, String(ui.purse())), ' gold');
    if (foc) for (const e of bag.querySelectorAll('.it')) if (e.item === foc) e.focus({ preventScroll: true });
    if (picked && !where(picked)) picked = null;
    drawInfo();
  };

  /* ---- where an item is, and taking it out ---- */
  function where(it) {
    const h = VM.hero;
    for (const p of h.pack) if (p.item === it) return { k: 'pack', x: p.x, y: p.y };
    for (const s in h.gear) if (h.gear[s] === it) return { k: 'slot', s };
    const i = h.belt.indexOf(it); return i >= 0 ? { k: 'belt', i } : null;
  }
  function pull(it) {
    const h = VM.hero, w = where(it); if (!w) return null;
    if (w.k === 'pack') h.pack.splice(h.pack.findIndex(p => p.item === it), 1);
    else if (w.k === 'belt') h.belt[w.i] = null;
    else { h.gear[w.s] = null; VM.rules.derive(h); }
    return w;
  }
  const over = (it, x, y) => VM.hero.pack.filter(p => x < p.x + p.item.w && x + it.w > p.x && y < p.y + p.item.h && y + it.h > p.y);
  const mayWear = (it, s) => {
    const f = FITS[it.kind]; if (!f || (f === 'ring1' ? s !== 'ring1' && s !== 'ring2' : s !== f)) return false;
    return loot().canEquip(VM.hero, it).ok;
  };

  /* ---- the carried item lives in hero.held, so that a save never loses it ---- */
  function lift(it, from) {
    const h = VM.hero; h.held = it; grab = from || null;
    ghost.replaceChildren(ui.itemEl(it)); ghost.hidden = false; ui.hideTip(); ui.sfx('pick');
    ui.push(ghost.firstChild, [{ transform: 'scale(.86)' }, { transform: 'scale(1.16)', offset: 0.5 }, { transform: 'scale(1.06)' }], 200);
    document.body.classList.add('carry');
    ui.refresh(); aim();
  }
  function letGo() {
    if (VM.hero) VM.hero.held = null;
    grab = null; ghost.hidden = true; shade.hidden = true;
    document.body.classList.remove('carry'); clearMarks(); ui.refresh();
  }
  /* put the carried item back where it came from, or anywhere there is room */
  const faces = it => [...document.querySelectorAll('#bag .it, #belt .it')].filter(e => e.item === it);
  /* it comes down on the stone with a little weight */
  const landed = it => { for (const e of faces(it)) ui.push(e.firstChild, [{ transform: 'scale(1.18) translateY(-7%)', filter: 'brightness(1.3)' }, { transform: 'scale(.96)', offset: 0.6 }, { transform: 'none', filter: 'none' }], 230); };
  ui.homeHeld = () => {
    const h = VM.hero, it = h && h.held; if (!it) return;
    const g = grab; h.held = null;
    if (g && g.k === 'pack' && !over(it, g.x, g.y).length) h.pack.push({ item: it, x: g.x, y: g.y });
    else if (g && g.k === 'slot' && !h.gear[g.s]) { h.gear[g.s] = it; VM.rules.derive(h); }
    else if (g && g.k === 'belt' && !h.belt[g.i]) h.belt[g.i] = it;
    else if (!loot().add(h, it)) { ui.game('dropItem', it); ui.log('No room. You put it on the ground.', 'bad'); }
    letGo();
  };

  let marked = [];
  const clearMarks = () => { for (const e of marked) e.classList.remove('yes', 'no'); marked = []; };
  const mark = (e, ok) => { e.classList.add(ok ? 'yes' : 'no'); marked.push(e); };
  /* what lies under the carried item, and whether it may go there */
  function aim() {
    const it = VM.hero.held; if (!it) return null;
    clearMarks(); shade.hidden = true;
    const lift = ui.touch && grab && grab.finger ? 46 : 0, cx = px, cy = py - lift;
    ghost.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
    const at = document.elementFromPoint(cx, cy), z = at && at.closest('[data-zone]');
    if (!z) return at && at.closest('#ui > *:not(#low):not(#place)') && at.id !== 'ui' ? { k: 'none' } : { k: 'ground', ok: true };
    const k = z.dataset.zone;
    if (k === 'pack') {
      const r = gridEl.getBoundingClientRect(), c = r.width / 10;
      const x = VM.clamp(Math.round((cx - r.left) / c - it.w / 2), 0, 10 - it.w), y = VM.clamp(Math.round((cy - r.top) / c - it.h / 2), 0, 4 - it.h);
      const hit = over(it, x, y), ok = hit.length < 2;
      shade.hidden = false; shade.className = 'shade ' + (ok ? 'yes' : 'no');
      shade.style.cssText = `left:${ui.k(x * 50)};top:${ui.k(y * 50)};width:${ui.k(it.w * 50)};height:${ui.k(it.h * 50)}`;
      return { k, x, y, ok, swap: hit[0] && hit[0].item };
    }
    if (k === 'slot') { const s = z.dataset.slot, ok = mayWear(it, s); mark(z, ok); return { k, s, ok }; }
    if (k === 'belt') { const c = at.closest('.cell'); if (!c) return { k: 'none' }; const ok = small(it); mark(c, ok); return { k, i: +c.dataset.belt, ok, swap: VM.hero.belt[+c.dataset.belt] }; }
    if (k === 'shop' && ui.shopWho) { mark(z, true); return { k, ok: true }; }
    return { k: 'none' };
  }
  /* returns true when the item left the hand */
  function drop() {
    const h = VM.hero, it = h.held, t = aim(); if (!it || !t || !t.ok) { if (t && t.k === 'slot') whyNot(it); return false; }
    let next = null;
    if (t.k === 'ground') { h.held = null; ui.game('dropItem', it); letGo(); return true; }
    if (t.k === 'shop') { h.held = null; VM.shop.sell(h, it); letGo(); return true; }
    if (t.k === 'pack') { if (t.swap) { pull(t.swap); next = t.swap; } h.pack.push({ item: it, x: t.x, y: t.y }); }
    else if (t.k === 'belt') { next = t.swap; h.belt[t.i] = it; }
    else if (t.k === 'slot') { h.held = null; next = loot().equip(h, it, t.s) || null; }
    ui.sfx('put');
    letGo();
    landed(it);
    /* loot.equip may already have found room for what came off */
    if (next && !where(next)) lift(next);
    return true;
  }
  const whyNot = it => { const c = loot().canEquip(VM.hero, it); ui.log(c.ok ? 'It does not go there.' : c.why, 'bad'); };

  /* ---- using ---- */
  ui.useItem = it => {
    const h = VM.hero; if (!it) return;
    if (ui.picking) return ui.pickItem(it);
    const w = where(it); if (!w) return;
    if (small(it) || it.kind === 'tome') {
      const r = loot().use(h, it);
      if (r === 'pick') startPick(it);
      ui.refresh(); return;
    }
    if (w.k === 'slot') {
      const f = loot().fit(h, it); if (!f) { ui.log('No room in the bag.', 'bad'); return; }
      pull(it); h.pack.push({ item: it, x: f.x, y: f.y }); ui.sfx('put'); ui.refresh(); return;
    }
    const c = loot().canEquip(h, it); if (!c.ok) { ui.log(c.why, 'bad'); return; }
    const s = FITS[it.kind] === 'ring1' ? (h.gear.ring1 && !h.gear.ring2 ? 'ring2' : 'ring1') : FITS[it.kind];
    pull(it);
    const off = loot().equip(h, it, s);
    if (off && !where(off)) {
      const f = w.k === 'pack' && !over(off, w.x, w.y).length && w.x + off.w <= 10 && w.y + off.h <= 4 ? w : loot().fit(h, off);
      if (f) h.pack.push({ item: off, x: f.x, y: f.y }); else { lift(off); return; }
    }
    ui.refresh();
  };
  /* from the bag, the body, the belt or the hand */
  function useAny(it) {
    if (VM.hero.held === it) ui.homeHeld();
    const w = where(it); if (!w) return;
    ui.hideTip(); if (w.k === 'belt') ui.useBelt(VM.hero.belt.indexOf(it)); else ui.useItem(it);
  }
  /* worn things have to be taken off first, so nobody sells the robe on their back by mistake */
  function sell(it) {
    const w = where(it); if (!w) return;
    if (w.k === 'slot') { ui.log('Take it off first.', 'bad'); return; }
    if (picked === it) picked = null;
    VM.shop.sell(VM.hero, it); ui.refresh();
  }
  function throwOut(it) { if (pull(it)) { ui.game('dropItem', it); ui.sfx('put'); ui.refresh(); } }

  /* ---- naming with a scroll: the pointer turns into an eye until something is chosen ---- */
  function startPick(scroll) {
    ui.picking = scroll; document.body.classList.add('naming');
    if (!ui.open.bag) ui.setBag(true);
    ui.log('What do you want to identify?');
  }
  ui.stopPick = () => { ui.picking = null; document.body.classList.remove('naming'); };
  ui.pickItem = it => {
    const s = ui.picking; if (!s || it === s) return ui.stopPick();
    if (!loot().nameWith(VM.hero, s, it)) return;
    ui.stopPick(); ui.refresh(); ui.reveal(it);
  };

  /* a thing that just got its name: light goes over it and its lines come one after another */
  ui.reveal = it => requestAnimationFrame(() => {
    const [e] = faces(it); if (!e) return;
    e.classList.add('named'); setTimeout(() => e.classList.remove('named'), 1500);
    if (ui.touch) { picked = it; drawInfo(); infoEl.classList.add('told'); setTimeout(() => infoEl.classList.remove('told'), 2500); return; }
    ui.hideTip(); ui.showTip(it, e); tip.classList.add('told');
  });

  /* ---- notes about an item ---- */
  const mid = it => it.dmg ? (it.dmg[0] + it.dmg[1]) / 2 : 0;
  function note(it, head, worn) {
    const h = VM.hero, d = el('div.note'); if (head) d.append(el('u', null, head));
    loot().lines(it, h).forEach((l, i) => {
      const p = el('p' + (l.cls ? l.cls.split(' ').filter(Boolean).map(c => '.' + c).join('') : ''), { style: `--i:${i}` }, l.text);
      const by = !worn ? 0 : /^Damage /.test(l.text) ? mid(it) - mid(worn) : /^Armour /.test(l.text) ? (it.armour || 0) - (worn.armour || 0) : 0;
      if (by) p.append(el('em.' + (by > 0 ? 'up' : 'down'), null, (by > 0 ? '+' : '−') + Math.abs(+by.toFixed(1))));
      d.append(p); if (i === 1) d.append(el('hr'));
    });
    return d;
  }
  function howTo(it, w) {
    if (ui.picking) return it.known ? '' : 'Click to identify this';
    const sp = loot().BASES[it.base].spell, lv = sp ? VM.hero.spells[sp] || 0 : 0;
    if (sp && lv >= VM.spells.MAX) return '';
    const short = sp ? VM.spells.loreFor(sp, lv + 1) - VM.hero.d.lore : 0;
    if (short > 0) return `You need ${short} more Lore to read it`;
    const verb = it.kind === 'potion' ? 'drink' : it.kind === 'scroll' || it.kind === 'tome' ? 'read' : w.k === 'slot' ? 'take off' : loot().canEquip(VM.hero, it).ok ? 'put on' : '';
    return !verb ? '' : w.k === 'belt' && !ui.open.bag ? 'Click to ' + verb : `Double-click or press E to ${verb}`;
  }
  function notes(it, inShop) {
    const h = VM.hero, w = where(it), s = FITS[it.kind], on = w && w.k === 'slot', worn = s && !on ? s === 'ring1' ? null : h.gear[s] : null, out = [note(it, null, worn)];
    const p = el('p.price');
    if (inShop) p.textContent = `Costs ${loot().price(it)} gold`;
    else if (ui.shopWho && w && w.k !== 'slot') p.textContent = `Sells for ${loot().sellPrice(it)} gold` + (ui.touch ? '' : ', shift and click');
    if (p.textContent) out[0].append(p);
    if (!it.known && !inShop && !ui.picking) out[0].append(el('p.how', null, `Old Maive identifies it for ${VM.shop.NAMING_FEE} gold, or read an Identify scroll`));
    const how = inShop || ui.touch || !w ? '' : howTo(it, w); if (how) out[0].append(el('p.how', null, how));
    if (s && (!w || w.k !== 'slot')) for (const k of s === 'ring1' ? ['ring1', 'ring2'] : [s]) if (h.gear[k]) out.push(note(h.gear[k], 'You wear'));
    return out;
  }
  let tipFor = null;
  ui.showTip = (it, box, inShop) => {
    if (ui.touch || VM.hero.held || tipFor === it) return;
    tipFor = it; tip.classList.remove('told'); tip.replaceChildren(...notes(it, inShop)); tip.hidden = false;
    const r = box.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, left = r.left > innerWidth / 2;
    tip.classList.toggle('flip', !left);
    let x = left ? r.left - w - 12 : r.right + 12; if (x < 6 || x + w > innerWidth - 6) x = VM.clamp(x, 6, Math.max(6, innerWidth - w - 6));
    tip.style.left = x + 'px'; tip.style.top = VM.clamp(r.top - 6, 6, Math.max(6, innerHeight - h - 6)) + 'px';
  };
  ui.hideTip = () => { if (tipFor) { tipFor = null; tip.hidden = true; } };

  /* on touch the note has its own place under the bag, with buttons */
  function drawInfo() {
    if (!ui.touch) return;
    if (!picked) { infoEl.replaceChildren(el('p.dim', null, ui.shopWho ? 'Tap a thing to see what it is worth.' : 'Tap a thing to look at it. Drag to move it.')); return; }
    const it = picked, w = where(it), b = (t, f) => el('button.btn', { onclick: f }, t), row = el('div.row');
    if (ui.picking) row.append(b('Identify', () => ui.pickItem(it)));
    else if (it.kind === 'potion') row.append(b('Drink', () => ui.useItem(it)));
    else if (it.kind === 'scroll' || it.kind === 'tome') row.append(b('Read', () => ui.useItem(it)));
    else row.append(b(w.k === 'slot' ? 'Take off' : 'Put on', () => ui.useItem(it)));
    if (ui.shopWho && w.k !== 'slot') row.append(b('Sell', () => sell(it)));
    if (!ui.shopWho) row.append(b('Drop', () => throwOut(it)));
    infoEl.replaceChildren(row, el('div.notes', null, ...notes(it)));
  }

  /* ---- pointer ---- */
  function listen() {
    let start = null, lastTap = 0, lastItem = null, lifted = null;
    const itemAt = e => { const i = e.target.closest && e.target.closest('.it'); return i && i.item && i.closest('#bag,#belt') ? i.item : null; };
    addEventListener('pointerdown', e => {
      if (ui.screen !== 'play') return;
      px = e.clientX; py = e.clientY;
      const h = VM.hero, second = ui.second(e), l = lifted; lifted = null;
      if (h && h.held) {
        ui.eat(e);
        if (second) ui.homeHeld();
        else if (start === null) { if (l && l.it === h.held && performance.now() - l.at < 450 && Math.hypot(px - l.x, py - l.y) < 9) useAny(l.it); else drop(); }
        return;
      }
      const it = itemAt(e); if (!it) return;
      const onBelt = !!e.target.closest('#belt');
      if (second) { ui.eat(e); if (onBelt) ui.useBelt(h.belt.indexOf(it)); else ui.useItem(it); return; }
      if (e.button) return;
      if (ui.picking) { ui.eat(e); ui.pickItem(it); return; }
      if (e.shiftKey && ui.shopWho) { ui.eat(e); sell(it); return; }
      if (onBelt && !ui.open.bag) { if (!ui.touch) { ui.eat(e); ui.useBelt(h.belt.indexOf(it)); } return; }
      start = { x: px, y: py, it, id: e.pointerId, finger: e.pointerType === 'touch', moved: false };
      if (!start.finger) { e.preventDefault(); const f = pull(it); lift(it, f); lifted = { it, x: px, y: py, at: performance.now() }; }
    }, true);
    addEventListener('pointermove', e => {
      const h = VM.hero; if (!h || (start && e.pointerId !== start.id)) return;
      px = e.clientX; py = e.clientY;
      if (start && !start.moved && Math.hypot(px - start.x, py - start.y) > 8) {
        start.moved = true;
        if (start.finger && !h.held) { const f = pull(start.it); if (f) { f.finger = true; lift(start.it, f); } }
      }
      if (h.held) {
        const s = packsEl.firstChild, r = s.getBoundingClientRect();
        if (ui.touch && py > r.top && py < r.bottom) { if (px < r.left + 24) s.scrollLeft -= 8; else if (px > r.right - 24) s.scrollLeft += 8; }
        aim();
      }
    }, true);
    const up = e => {
      if (!start || e.pointerId !== start.id) return;
      const s = start; start = null; px = e.clientX; py = e.clientY;
      if (e.type === 'pointercancel') { ui.homeHeld(); return; }
      if (s.moved) { if (VM.hero.held) { const was = VM.hero.held; if (!drop() && VM.hero.held === was) ui.homeHeld(); else if (VM.hero.held && s.finger) ui.homeHeld(); } return; }
      if (!s.finger) return;                       /* a plain click: it stays on the pointer until the next one */
      const now = performance.now(), twice = lastItem === s.it && now - lastTap < 380; lastTap = now; lastItem = s.it;
      if (twice) { lastItem = null; ui.useItem(s.it); return; }
      picked = s.it; if (ui.open.bag) { for (const i of bag.querySelectorAll('.it')) i.classList.toggle('sel', i.item === picked); drawInfo(); }
    };
    addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
    const hov = e => {
      const i = e.target.closest && e.target.closest('.it,.ware');
      if (!i || !i.item) return ui.hideTip();
      ui.showTip(i.item, i, i.classList.contains('ware'));
    };
    const ui0 = document.getElementById('ui');
    ui0.addEventListener('pointerover', hov); ui0.addEventListener('focusin', hov);
    ui0.addEventListener('focusout', () => ui.hideTip());
    ui0.addEventListener('pointerleave', () => ui.hideTip());
    document.getElementById('game').addEventListener('pointerenter', () => ui.hideTip());
    addEventListener('keydown', e => {
      if (e.key.toLowerCase() === 'e' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && ui.screen === 'play' && !ui.menuOpen && !ui.talking && !/INPUT|TEXTAREA/.test(e.target.tagName) && !document.getElementById('help').open) {
        const it = VM.hero && (VM.hero.held || tipFor); if (it) { ui.eat(e); start = null; useAny(it); } return;
      }
      const i = e.target.classList && e.target.classList.contains('it') && e.target.item; if (!i) return;
      if (e.key === 'Enter' || e.key === ' ') { ui.eat(e); if (e.shiftKey && ui.shopWho) sell(i); else ui.useItem(i); }
      else if (e.key === 'Delete') { ui.eat(e); throwOut(i); }
    }, true);
  }
})();
