/* Vessenmoor - the three people who still trade. They sell honest plain goods; anything better has to be found. */
(function () {
  'use strict';
  const VM = window.VM, NAMING_FEE = 25;
  const yes = o => Object.assign({ ok: true, why: '' }, o), no = why => ({ ok: false, why });
  const poor = () => no('You cannot afford it');

  /* endless goods are copied when bought and stay on the shelf */
  const shelf = id => { const it = VM.loot.make(id); it.endless = true; return it; };

  /* Returns a new list of items. Keep it until the next visit from the moor, or the shop becomes a slot machine. */
  function stock(who, hero, rng = Math.random) {
    const L = VM.loot, lv = Math.max(1, Math.min(12, hero.level)), out = [];
    const plain = (kinds, n) => {
      for (let i = 0; i < n; i++) {
        let it = null;
        for (let t = 0; t < 12 && (!it || it.magic || out.some(e => e.base === it.base)); t++) it = L.gear(rng, lv, 0, 0, kinds, true);
        if (!it.magic && !out.some(e => e.base === it.base)) out.push(it);
      }
    };
    /* one affix at most, never a cursed one: they would not dare */
    const odd = kinds => {
      for (let t = 0; t < 20; t++) { const it = L.gear(rng, lv, 0, 1, kinds, true); if (it.magic === 1 && !it.cursed) { it.value = Math.round(it.value * 1.6); out.push(it); return; } }
    };
    if (who === 'smith') {
      plain(['staff'], 2); plain(['sword', 'axe'], 1); plain(['helm', 'shield'], 2); plain(['boots'], 1);
      if (rng() < 0.4) odd(['staff', 'helm', 'shield', 'boots', 'sword']);
    } else if (who === 'herbalist') {
      out.push(shelf('red'), shelf('blue'));
      if (hero.level >= 4) out.push(shelf('redbig'), shelf('bluebig'));
      plain(['robe'], 1); plain(['hood'], 1);
      if (rng() < 0.25) odd(['robe', 'hood']);
    } else if (who === 'bellkeeper') {
      out.push(shelf('naming'), shelf('home'));
      plain(['wand'], 1);
      if (rng() < 0.35) odd(['ring', 'amulet', 'wand']);
      if (rng() < 0.3) {
        const t = Object.values(L.BASES).filter(b => b.kind === 'tome' && b.lvl <= lv), it = L.make(t[Math.floor(rng() * t.length)].id);
        it.value = Math.round(it.value * 1.5); out.push(it);
      }
    }
    return out;
  }

  /* list: the array from stock(); the item is taken off it */
  function buy(hero, item, list) {
    const cost = VM.loot.price(item);
    if (hero.gold < cost) return poor();
    const got = item.endless ? VM.loot.make(item.base) : item;
    if (!VM.loot.add(hero, got)) { VM.emit('full', {}); return no('There is no room in your pack'); }
    /* back to its common worth, so it cannot be sold on at the shop's own markup */
    if (!item.endless) got.value = worth(got);
    hero.gold -= cost;
    if (list && !item.endless) { const i = list.indexOf(item); if (i >= 0) list.splice(i, 1); }
    VM.emit('buy', { item: got, cost });
    return yes({ item: got, cost });
  }
  function worth(it) {
    const L = VM.loot;
    return Math.max(2, L.BASES[it.base].value + (it.pre ? L.PRE[it.pre].value : 0) + (it.suf ? L.SUF[it.suf].value : 0));
  }

  /* works for things in the pack, in the belt or held on the cursor */
  function sell(hero, item) {
    const got = VM.loot.sellPrice(item);
    VM.loot.remove(hero, item); hero.gold += got;
    VM.emit('sell', { item, got });
    return yes({ got });
  }

  function repairCost(item) {
    if (!item || !item.durMax || item.dur >= item.durMax) return 0;
    const v = item.known ? item.value : VM.loot.BASES[item.base].value;
    return Math.max(1, Math.ceil(Math.min(400, v) * 0.35 * (1 - item.dur / item.durMax)));
  }
  function repair(hero, item) {
    const cost = repairCost(item);
    if (!cost) return no('Nothing to mend');
    if (hero.gold < cost) return poor();
    hero.gold -= cost; item.dur = item.durMax;
    VM.rules.derive(hero); VM.emit('repair', { item, cost });
    return yes({ cost });
  }
  const wornGear = hero => VM.rules.SLOTS.map(s => hero.gear[s]).filter(it => repairCost(it) > 0);
  const repairAllCost = hero => wornGear(hero).reduce((n, it) => n + repairCost(it), 0);
  function repairAll(hero) {
    const l = wornGear(hero), cost = repairAllCost(hero);
    if (!l.length) return no('Nothing to mend');
    if (hero.gold < cost) return poor();
    hero.gold -= cost; for (const it of l) it.dur = it.durMax;
    VM.rules.derive(hero); VM.emit('repair', { cost });
    return yes({ cost });
  }

  const healCost = hero => hero.life >= hero.d.lifeMax && hero.mana >= hero.d.manaMax || hero.level < 4 ? 0 : hero.level;
  /* never turns anyone away: takes what there is */
  function heal(hero) {
    if (hero.life >= hero.d.lifeMax && hero.mana >= hero.d.manaMax) return no('You are well enough');
    const cost = Math.min(hero.gold, healCost(hero));
    hero.gold -= cost; hero.life = hero.d.lifeMax; hero.mana = hero.d.manaMax;
    return yes({ cost });
  }

  function name(hero, item) {
    if (!item || item.known) return no('That is already identified');
    if (hero.gold < NAMING_FEE) return poor();
    hero.gold -= NAMING_FEE; VM.loot.identify(item); VM.rules.derive(hero);
    VM.emit('buy', { cost: NAMING_FEE });
    return yes({ cost: NAMING_FEE, item });
  }

  VM.shop = { NAMING_FEE, stock, buy, sell, repairCost, repair, repairAllCost, repairAll, healCost, heal, name };
})();
