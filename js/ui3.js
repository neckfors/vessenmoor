/* Vessenmoor interface, part 3: spell and button pictures, hero sheet, spellbook, trade, talk, menu, death. */
(function () {
  'use strict';
  const VM = window.VM, ui = VM.ui, el = ui.el;

  /* ---- pictures, drawn as paths on a 64 grid ---- */
  const G = {
    staff: '<path d="M11 57 40 22l4 4L16 60z" fill="#6b4a2c"/><path d="M11 57 40 22l1.500 1.500L13 59z" fill="#a67a4a"/><path d="M38 25c-6-8-1-17 6-20-3 6-2 10 2 13 1-6 6-10 13-9-6 4-6 8-5 12 0 6-8 12-16 4z" fill="#4c3421" stroke="#8a653d"/><path d="m45 13 6 4-1 7-7 1-3-6z" fill="#cfe0ea"/><path d="m45 13 6 4-6 3z" fill="#fff"/><path d="m20 47 5 5m-1-9 5 5" stroke="#c49a4c" stroke-width="2.500"/>',
    ember: '<path d="M4 60c8-13 14-17 20-27l9 11C24 50 17 54 4 60z" fill="#7a1f0a"/><path d="M12 53c7-9 11-13 14-19l7 8c-6 4-12 7-21 11z" fill="#c8480f"/><path d="M24 40c-7-11 0-19 7-24-1 5 0 7 3 9C34 16 40 8 51 4c-3 6-2 9 1 13 4 5 5 13 0 20-7 10-22 11-28 3z" fill="#b5330b"/><path d="M29 38c-4-7 0-12 5-15 0 4 2 5 4 6 1-7 4-11 9-14-1 5 0 7 2 10 3 5 2 10-1 13-5 6-15 6-19 0z" fill="#ef8a1e"/><path d="M34 36c-2-4 0-7 3-9 1 3 3 3 4 3 1-3 2-5 4-6 0 3 3 6 1 10-2 5-9 6-12 2z" fill="#ffe7a0"/>',
    shard: '<path d="M7 57 27 28l9 9z" fill="#2b5a86" opacity=".7"/><path d="M57 5 45 36 32 45l-13-1 3-13 11-12z" fill="#3f7fb5"/><path d="M57 5 33 19 22 31l14 1z" fill="#a9dcf2"/><path d="M57 5 36 32l-4 13 13-9z" fill="#69aed8"/><path d="M22 31l14 1-4 13-13-1z" fill="#dff6ff"/><path d="m47 44 9 9-12-3zM14 20l8 2-10 6z" fill="#8cc9e8"/><path d="M57 5 36 32l-14-1m14 1-4 13" stroke="#f2fbff" stroke-width=".8" fill="none"/>',
    skyfork: '<path d="M36 2 21 25l9 2L15 45l7 1L8 62l24-19-8-2 13-14-8-2z" fill="#e9f1ff"/><path d="m31 27 15 8-5 4 15 8-6 3 9 12-19-14 6-2-15-7 5-3-10-4z" fill="#a8bdf0"/><path d="m24 41 5 10-4 1 4 10-11-12 4-1z" fill="#8a9fe0"/><path d="M36 2 21 25l9 2-15 18" stroke="#fff" fill="none"/>',
    cinderwall: '<path d="M2 58c14-5 46-5 60 0l-4 4H6z" fill="#3a1408"/><path d="M5 58C1 47 9 42 9 32c6 4 8 8 8 12 4-9 2-17 8-27 6 6 6 13 7 18 3-9 3-15 9-22 4 9 4 16 6 22 3-4 3-8 7-12 2 11 11 19 5 35z" fill="#a92f0a"/><path d="M10 58c-2-7 3-11 3-16 4 4 5 6 5 10 4-7 3-14 6-21 4 6 5 11 6 17 4-7 5-13 9-19 3 8 3 14 5 20 3-3 4-6 6-9 2 7 6 12 3 18z" fill="#ea7d1a"/><path d="M16 58c0-4 2-5 3-8l3 4c2-5 2-8 3-12 3 5 4 9 5 12 3-4 5-8 8-13 2 5 3 9 4 13l5-6c1 4 3 7 1 10z" fill="#ffdf8a"/>',
    mend: '<path d="M13 6c14 8 30 22 38 44l-6 8C39 38 26 24 8 14z" fill="#7d3a2a"/><path d="M13 9c14 8 28 22 35 42l-3 3C38 36 27 23 11 13z" fill="#e2a27a"/><path d="M14 11c13 8 25 20 32 39" stroke="#5a1710" stroke-width="2" fill="none"/><path d="m22 8-7 12m16-4-8 11m16-1-10 9m16 2-11 7m17 4-12 4" stroke="#f3e4bd" stroke-width="2.600"/><path d="m50 46 9 13" stroke="#cfd6da" stroke-width="2.600"/><circle cx="51" cy="47" r="2" fill="#1a100c"/>',
    lantern: '<path d="M24 12c0-10 16-10 16 0" stroke="#8a6a3e" stroke-width="3" fill="none"/><path d="M20 20 32 11l12 9z" fill="#5d4527"/><path d="M19 20h26v5H19z" fill="#9a7440"/><path d="M21 25h22l3 25H18z" fill="#f0b84a"/><path d="M27 25h10l2 25H25z" fill="#fff0bd"/><path d="M32 30c5 6 5 9 4 13-1 3-7 3-8 0-1-4 3-7 4-13z" fill="#fffef4"/><path d="M21 25 18 50m25-25 3 25M28 25l-1 25m9-25 1 25" stroke="#4a3520" stroke-width="2.200"/><path d="M15 50h34v7H15z" fill="#6d5230"/><path d="M15 50h34v2H15z" fill="#b08a50"/><path d="M12 34 4 32m8 12-8 3m48-13 8-2m-8 12 8 3" stroke="#f0b84a" stroke-width="2" opacity=".6"/>'
  };
  const L = 'fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="bevel"';
  const I = {
    bag: `<path d="M14 24h36l6 32H8z" ${L}/><path d="M22 30V16c0-9 20-9 20 0v14M10 38h44" ${L}/>`,
    sheet: `<path d="M32 6c9 0 11 7 9 15-2 7-16 7-18 0-2-8 0-15 9-15zM10 58c0-18 9-25 22-25s22 7 22 25z" ${L}/>`,
    book: `<path d="M8 12c10-4 18-3 24 3 6-6 14-7 24-3v40c-10-4-18-3-24 3-6-6-14-7-24-3zM32 15v38" ${L}/>`,
    map: `<path d="m6 14 16-6 20 8 16-6v40l-16 6-20-8-16 6zM22 8v40M42 16v40" ${L}/>`,
    tag: `<path d="M6 12h52v24H38l-6 9-6-9H6zM16 24h32M22 56h20" ${L}/>`,
    menu: `<path d="M8 16h48M8 32h48M8 48h48" ${L}/>`,
    hand: `<path d="M20 58 10 38c-2-5 4-7 7-3l5 7V14c0-5 7-5 7 0v16-20c0-5 7-5 7 0v20-16c0-5 7-5 7 0v18-10c0-5 7-5 7 0v20c0 8-3 11-5 16z" ${L}/>`
  };
  const svg = s => `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${s}</svg>`;
  ui.glyph = id => svg(G[id] || G.staff);
  ui.icon = id => svg(I[id]);
  ui.spellName = id => id === 'staff' ? 'Staff blow' : VM.spells && VM.spells[id] ? VM.spells[id].name : id;

  const $ = id => document.getElementById(id);
  const shut = () => el('button.shut', { 'aria-label': 'Close', onclick: () => ui.setLeft(null) }, '×');
  const btn = (text, fn, more) => el('button.btn', Object.assign({ onclick: fn }, more), text);

  ui.buildPanels = host => {
    host.append(
      el('section#sheet.lp', { hidden: true, 'aria-label': 'Hero', 'data-zone': 'none' }),
      el('section#book.lp.high', { hidden: true, 'aria-label': 'Spells', 'data-zone': 'none' }),
      el('div#picker.slab', { hidden: true, role: 'menu' }),
      el('section#talk.slab', { hidden: true, role: 'dialog', 'aria-label': 'Talk' }),
      el('div#menu', { hidden: true, role: 'dialog', 'aria-label': 'Menu' }),
      el('div#dead', { hidden: true, role: 'dialog', 'aria-label': 'You are dead' }));
    addEventListener('pointerdown', e => { if (ui.pickerOpen && !e.target.closest('#picker,.spell')) ui.closePicker(); }, true);
  };

  /* ---- hero sheet ---- */
  const STATS = [['might', 'Might', 'Heavier blows, heavier gear'], ['lore', 'Lore', 'Mana, stronger spells, harder books'], ['grace', 'Grace', 'Hits more, is hit less'], ['grit', 'Grit', 'Life, and slow healing']];
  ui.drawSheet = () => {
    const h = VM.hero, d = h.d, focus = document.activeElement && document.activeElement.dataset.stat; $('sheet').classList.toggle('lvl', h.points > 0);
    $('sheet').replaceChildren(
      el('header.who', null, h.name, el('small', null, `Wizard, level ${h.level}`)),
      el('div.pts', null, h.points ? `${h.points} ${h.points === 1 ? 'point' : 'points'} to place` : `Next level in ${Math.max(0, VM.rules.xpFor(h.level + 1) - h.xp)} experience`),
      el('div.stats', null, STATS.map(([k, n, why], i) => el('div.stat', { title: why, style: `--i:${i}` }, el('span', null, n), el('b', { class: d[k] > h.base[k] ? 'magic' : d[k] < h.base[k] ? 'bad' : '' }, String(d[k])),
        h.points ? el('button.plus', { 'data-stat': k, 'aria-label': `Raise ${n}`, onclick: () => {
          if (!VM.rules.spend(h, k)) return;
          ui.sfx('click'); ui.refresh(); ui.push($('sheet').querySelectorAll('.stat b')[i], [{ transform: 'scale(1.5)', filter: 'brightness(1.8)' }, { transform: 'none', filter: 'none' }], 320);
        } }, '+') : null))),
      el('dl.facts'), shut());
    ui.drawFacts();
    if (focus) { const b = $('sheet').querySelector(`[data-stat=${focus}]`); if (b) b.focus(); }
  };
  ui.drawFacts = () => {
    const h = VM.hero, d = h.d, box = $('sheet').querySelector('.facts'); if (!box) return;
    const r = h.right && h.right !== 'staff' ? h.right : 'ember', s = VM.spells[r], sd = s && h.spells[r] ? s.dmg(h.spells[r], h) : null;
    const res = v => [v + '%', v > 0 ? 'magic' : v < 0 ? 'bad' : ''];
    const l = [['Life', `${Math.max(0, Math.ceil(h.life))} / ${d.lifeMax}`], ['Mana', `${Math.floor(h.mana)} / ${d.manaMax}`], ['Armour', d.armour], ['Staff blow', `${d.dmgMin} to ${d.dmgMax}`]];
    if (sd && sd[1]) l.push([s.name, `${sd[0]} to ${sd[1]}`, 'magic']);
    l.push(['Against fire', ...res(d.resFire)], ['Against frost', ...res(d.resFrost)], ['Against sparks', ...res(d.resSpark)]);
    box.replaceChildren(...l.map(([a, v, c]) => el('div', null, el('dt', null, a), el('dd' + (c ? '.' + c : ''), null, String(v)))));
  };

  /* ---- spellbook ---- */
  const spellIds = () => Object.keys(VM.spells || {});
  const setHand = (side, id) => { if (VM.game && VM.game.setSpell) VM.game.setSpell(side, id); else VM.hero[side] = id; ui.sfx('click'); ui.refresh(); };
  ui.drawBook = () => {
    const h = VM.hero, foc = document.activeElement && document.activeElement.dataset.hand;
    $('book').replaceChildren(
      el('header.who', null, 'Spells', el('small', null, ui.touch ? 'Choose a hand for each' : 'Click for the right hand, right click for the left')),
      el('div.list', null, spellIds().map(id => {
        const s = VM.spells[id], l = h.spells[id] || 0, more = VM.spells.bonus ? VM.spells.bonus(h, id) : 0;
        const inner = [el('span.pic', { html: ui.glyph(id) }), el('span.txt', null,
          el('b', null, s.name, l ? el('em', { class: more ? 'magic' : '' }, `level ${l + more}`) : null, l ? el('em.magic', null, `${s.mana(l)} mana`) : null),
          el('i', null, l ? s.text(l, h) : `Not learned. Needs a book and ${VM.spells.loreFor ? VM.spells.loreFor(id, 1) : s.lore} Lore.`))];
        const cls = (h.right === id ? '.on' : '') + (l ? '' : '.unknown');
        if (!l) return el('div.spellrow' + cls, null, inner);
        if (ui.touch) return el('div.spellrow' + cls, null, inner, el('span.hands', null, ['left', 'right'].map(side => btn(side === 'left' ? 'Left' : 'Right', () => setHand(side, id), { 'data-hand': side + id, 'aria-pressed': String(h[side] === id) }))));
        return el('button.spellrow' + cls, { 'data-hand': id, 'aria-pressed': String(h.right === id), onclick: () => setHand('right', id), oncontextmenu: e => { e.preventDefault(); setHand('left', id); } }, inner, h.left === id ? el('u', null, 'left hand') : h.right === id ? el('u', null, 'right hand') : null);
      })), shut());
    if (foc) { const b = $('book').querySelector(`[data-hand=${foc}]`); if (b) b.focus({ preventScroll: true }); }
  };

  /* ---- small list over a spell button ---- */
  ui.picker = side => {
    const p = $('picker'); if (ui.pickerOpen === side) return ui.closePicker();
    const h = VM.hero, ids = ['staff', ...spellIds().filter(id => h.spells[id])];
    p.replaceChildren(...ids.map(id => el('button', { role: 'menuitemradio', 'aria-checked': String(h[side] === id), title: ui.spellName(id), 'aria-label': ui.spellName(id), html: ui.glyph(id), onclick: () => { setHand(side, id); ui.closePicker(); } })));
    p.className = 'slab ' + side; p.hidden = false; ui.push(p, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 180); ui.pickerOpen = side; p.querySelector('[aria-checked=true]')?.focus({ preventScroll: true }); ui.sfx('click');
  };
  ui.closePicker = () => { ui.pickerOpen = null; $('picker').hidden = true; };

  /* ---- trade ---- */
  const KEEPER = { smith: 'The smith', herbalist: 'The herbalist', bellkeeper: 'Old Maive' };
  const shelves = {}; let tab = 'buy';
  VM.on('place', e => { if ((e.place || VM.world && VM.world.place) !== 'village') for (const k in shelves) delete shelves[k]; });
  ui.shop = (who, name) => {
    ui.closeTalk(true); ui.shopWho = who; ui.shopName = name || KEEPER[who] || who; tab = 'buy';
    if (!shelves[who]) shelves[who] = VM.shop.stock(who, VM.hero, Math.random);
    if (ui.open.left === 'shop') ui.drawShop(); else ui.setLeft('shop');
    ui.setBag(true, true); ui.refreshBag();
  };
  ui.shopClosed = () => { ui.shopWho = null; if (ui.touch) ui.setBag(false, true); };
  const told = (r, named) => { if (r && !r.ok) ui.log(r.why + '.', 'bad'); ui.refresh(); if (named && r && r.ok) ui.reveal(named); };
  ui.drawShop = () => {
    const who = ui.shopWho, h = VM.hero, S = VM.shop; if (!who) return;
    const old = $('shop').querySelector('.list'), top = old ? old.scrollTop : 0;
    const tabs = [['buy', 'Buy'], who === 'smith' ? ['mend', 'Repair'] : who === 'herbalist' ? ['heal', 'Wounds'] : ['name', 'Name things']];
    const ware = (it, cost, fn, verb) => { const e = el('button.ware', { 'aria-label': `${verb} ${ui.nameOf(it)}, ${cost} gold`, onclick: fn }, el('span.pic', null, ui.itemEl(it)), el('span.txt.' + (ui.tint(it) || 'plain'), null, ui.nameOf(it)), el('span.cost' + (cost > h.gold ? '.bad' : ''), null, String(cost))); e.item = it; e.querySelector('.it').item = null; return e; };
    const mine = [...VM.rules.SLOTS.map(s => h.gear[s]), ...h.pack.map(p => p.item)].filter(Boolean);
    let body;
    if (tab === 'buy') body = shelves[who].map(it => ware(it, VM.loot.price(it), () => ask(it), 'Buy'));
    else if (tab === 'mend') {
      const l = mine.filter(it => S.repairCost(it) > 0), all = S.repairAllCost(h);
      body = l.length ? [all ? btn(`Mend all you wear, ${all} gold`, () => told(S.repairAll(h))) : null, ...l.map(it => ware(it, S.repairCost(it), () => told(S.repair(h, it)), 'Mend'))] : [el('p', null, 'Nothing of yours is broken.')];
    } else if (tab === 'heal') {
      const well = h.life >= h.d.lifeMax && h.mana >= h.d.manaMax, c = S.healCost(h);
      body = [el('p', null, well ? 'You are well enough.' : 'Sit down. This will not be gentle.'), well ? null : btn(c ? `Be patched up, ${c} gold` : 'Be patched up, no charge', () => told(S.heal(h)))];
    } else {
      const l = mine.filter(it => !it.known);
      body = l.length ? l.map(it => ware(it, S.NAMING_FEE, () => told(S.name(h, it), it), 'Name')) : [el('p', null, 'You carry nothing without a name.')];
    }
    let bought = null;
    const ask = it => {
      /* on a phone the first tap shows the thing, the second one buys it */
      if (ui.touch && bought !== it) { bought = it; showWare(it); return; }
      told(S.buy(h, it, shelves[who]));
    };
    const showWare = it => {
      for (const w of $('shop').querySelectorAll('.ware')) { w.classList.toggle('on', w.item === it); const n = w.nextSibling; if (n && n.className === 'about') n.remove(); }
      const w = [...$('shop').querySelectorAll('.ware')].find(x => x.item === it);
      w.after(el('div.about', null, VM.loot.lines(it, h).slice(1).map(x => el('p.' + x.cls.split(' ').join('.'), null, x.text)), btn('Buy', () => told(S.buy(h, it, shelves[who])))));
    };
    $('shop').replaceChildren(
      el('header.who', null, ui.shopName, el('small', null, 'You have ', el('b.purse', null, String(ui.purse())), ' gold')),
      el('div.tabs', { role: 'tablist' }, tabs.map(([k, t]) => el('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; ui.sfx('click'); ui.drawShop(); } }, t))),
      el('div.list', { role: 'tabpanel' }, body), shut());
    $('shop').querySelector('.list').scrollTop = top;
  };

  /* ---- talk: one line at a time, then the choices ---- */
  let talk = null;
  ui.talk = t => {
    if (ui.open.left || ui.open.bag) ui.closeAll(true);
    talk = { name: t.name || '', lines: [].concat(t.lines || []), choices: t.choices && t.choices.length ? t.choices : [{ label: 'Goodbye' }], at: 0 };
    ui.talking = true; document.body.classList.add('talking'); drawTalk();
  };
  function drawTalk() {
    const last = talk.at >= talk.lines.length - 1, box = $('talk');
    box.replaceChildren(el('h2', null, talk.name), el('p', { 'aria-live': 'polite' }, talk.lines[talk.at] || ''),
      el('div.choices', null, last ? talk.choices.map((c, i) => el('button', { onclick: () => ui.talkPick(i) }, el('em', null, `${i + 1}`), c.label)) : el('button', { onclick: () => ui.talkPick(0) }, el('em', null, '1'), 'Go on')));
    ui.slide(box, true); ui.push(box.querySelector('p'), [{ opacity: 0 }, { opacity: 1 }], 350, { easing: 'ease-out' }); box.querySelector('button').focus({ preventScroll: true });
  }
  ui.talkPick = i => {
    if (!talk) return;
    if (talk.at < talk.lines.length - 1) { talk.at++; ui.sfx('click'); drawTalk(); return; }
    const c = talk.choices[i]; if (!c) return;
    ui.sfx('click'); ui.closeTalk(true); if (c.fn) c.fn();
  };
  ui.closeTalk = quiet => { if (!talk) return; talk = null; ui.talking = false; document.body.classList.remove('talking'); ui.slide($('talk'), false); if (!quiet) ui.sfx('close'); };

  /* ---- a slider cut in stone, for the pointer and the arrow keys ---- */
  ui.slider = (label, min, max, v, fn) => {
    const cut = el('span.cut', null, el('s'), el('i')), e = el('div.range', { role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100 }, el('span', null, label), cut);
    const put = (n, tell) => { v = +VM.clamp(Math.round(n * 20) / 20, min, max).toFixed(2); const f = (v - min) / (max - min); e.style.setProperty('--f', f); e.setAttribute('aria-valuenow', Math.round(f * 100)); if (tell) fn(v); };
    const at = ev => { const r = cut.getBoundingClientRect(); put(min + (ev.clientX - r.left) / r.width * (max - min), true); };
    e.onpointerdown = ev => { if (ev.button) return; e.setPointerCapture(ev.pointerId); at(ev); };
    e.onpointermove = ev => { if (e.hasPointerCapture(ev.pointerId)) at(ev); };
    e.onkeydown = ev => { const d = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, Home: -9, End: 9 }[ev.key]; if (d) { ui.eat(ev); put(v + d, true); } };
    put(v); return e;
  };

  /* ---- menu ---- */
  ui.menu = (on, quiet) => {
    if (!!ui.menuOpen === on) return;
    ui.menuOpen = on; const m = $('menu'); ui.slide(m, on);
    if (!quiet) ui.sfx(on ? 'open' : 'close');
    if (!on) return;
    const S = VM.sound || {}, set = VM.settings;
    const full = () => document.fullscreenElement ? 'Leave fullscreen' : 'Fullscreen';
    const sound = btn(S.on === false ? 'Sound is off' : 'Sound is on', () => { S.on = !S.on; sound.textContent = S.on ? 'Sound is on' : 'Sound is off'; });
    const fs = document.documentElement.requestFullscreen ? btn(full(), async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch (e) { /* refused */ } fs.textContent = full(); }) : null;
    m.replaceChildren(el('div.slab.box', null, el('h2', null, 'Vessenmoor'),
      el('div.cols', null,
        el('div.col', null, btn('Continue', () => ui.menu(false), { class: 'btn main' }), sound, ui.slider('Volume', 0, 1, S.volume == null ? 0.8 : S.volume, v => { S.volume = v; }), ui.slider('Brightness', 0.7, 1.6, set.gamma, v => { set.gamma = v; ui.saveSettings(); }), ui.slider('Zoom', VM.scene.FAR, VM.scene.NEAR, VM.scene.zoom(), v => { VM.scene.zoom(v); ui.saveSettings(); }),
          fs, btn('About', () => $('helpBtn').click()), btn('Save and leave', () => { ui.menu(false, true); leave(); })),
        el('dl.keys', null, (ui.touch ? [['Stick', 'Walk'], ['Hand', 'Open, talk, pick up'], ['Name plate', 'Show things on the floor'], ['Spell buttons', 'Hold to keep casting'], ['Bag', 'Drag things, tap twice to use'], ['Two fingers', 'Zoom']] :
          [['Click', 'Walk, talk, open'], ['Left button', 'Strike or cast'], ['Right button', 'Cast'], ['1 to 8', 'Use the belt'], ['I', 'Bag'], ['C', 'Hero'], ['S', 'Spells'], ['Tab', 'Map'], ['Hold Alt', 'Show things on the floor'], ['Wheel, + and -', 'Zoom'], ['Esc', 'Close, menu']]).map(([a, b]) => el('div', null, el('dt', null, a), el('dd', null, b)))))));
    m.querySelector('button').focus({ preventScroll: true });
  };

  async function leave() { await ui.fade(1, 0.6); ui.killer = null; ui.game('quit'); ui.show('camp'); ui.fade(0, 1); }

  /* ---- death: red, then black, then words, and only then something to press ---- */
  let deadT = 0;
  ui.deadScreen = on => {
    const d = $('dead'); d.hidden = !on; clearTimeout(deadT); if (!on) return;
    const h = VM.hero || {}, by = ui.killer || 'the dark';
    d.replaceChildren(el('div', null, el('h2', null, 'You are dead'), el('p', null, `${h.name || 'The wizard'}, level ${h.level || 1}. ${by === 'the dark' ? 'Nobody saw what did it.' : `Killed by ${by}.`}`),
      el('div.row', null, btn('Wake in the village', async () => { d.inert = true; await ui.fade(1, 0.8); ui.killer = null; const there = ui.game('respawn'); ui.show('play'); await there; ui.fade(0, 1.2); }, { class: 'btn main' }), btn('Leave', () => { d.inert = true; leave(); }))));
    d.inert = false; deadT = setTimeout(() => d.querySelector('button').focus({ preventScroll: true }), ui.still() ? 0 : 2700);
  };
})();
