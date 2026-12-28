/* Vessenmoor - the hero's numbers: attributes, levels, hit chance, resistance.
 *
 * Mod keys understood here (items carry them as mods:[{k,v}]):
 *   might lore grace grit   attribute points        stats       all four at once
 *   life mana               maximum                 lifeRegen manaRegen   per second
 *   lifeKill manaKill       gained for each kill    armour armourPct      flat, % of all armour
 *   toHit dmg dmgPct        weapon blow             spellPct    spell damage %
 *   castPct                 cast time %, plus is slower
 *   resFire resFrost resSpark resAll   %            light       steps of lantern light
 *   walkPct gold xpPct      %                       durPct      used once, when the item is made
 *   emberLv shardLv skyforkLv cinderwallLv mendLv lanternLv allLv   levels on spells already known */
(function () {
  'use strict';
  const VM = window.VM;
  const CAP = 30, POINTS = 5, START = { might: 10, lore: 20, grace: 12, grit: 14 };
  const SLOTS = ['hood', 'robe', 'boots', 'staff', 'off', 'amulet', 'ring1', 'ring2'];
  const STATS = ['might', 'lore', 'grace', 'grit'];

  /* Sum of all mods from worn gear. Broken gear counts for nothing, magic that is not identified sleeps. */
  function totals(hero, skip) {
    const m = { gearArmour: 0 };
    for (const s of SLOTS) {
      const it = hero.gear[s];
      if (!it || s === skip || (it.durMax && it.dur <= 0)) continue;
      m.gearArmour += it.armour || 0;
      const base = VM.loot.BASES[it.base];
      if (base && base.mods) for (const e of base.mods) m[e.k] = (m[e.k] || 0) + e.v;
      if (it.known) for (const e of it.mods) m[e.k] = (m[e.k] || 0) + e.v;
    }
    return m;
  }
  const attr = (hero, m, k) => Math.max(1, hero.base[k] + (m[k] || 0) + (m.stats || 0));

  function derive(hero) {
    const m = totals(hero), v = k => m[k] || 0, d = {}, L = hero.level - 1;
    for (const k of STATS) d[k] = attr(hero, m, k);
    d.lifeMax = Math.max(5, Math.round(11 + d.grit * 1.5 + L * 2 + v('life')));
    d.manaMax = Math.max(4, Math.round(d.lore * 1.5 + L * 1.5 + v('mana')));
    d.armour = Math.max(0, Math.round((m.gearArmour + v('armour')) * (1 + v('armourPct') / 100) + d.grace / 6));
    d.toHit = Math.max(5, Math.round(62 + d.grace + v('toHit')));
    const w = hero.gear.staff, whole = w && w.dmg && !(w.durMax && w.dur <= 0);
    const a = whole ? w.dmg : [1, 2], f = Math.max(0.2, 1 + (v('dmgPct') + (d.might - 10) * 1.5) / 100);
    d.dmgMin = Math.max(1, Math.round((a[0] + v('dmg')) * f));
    d.dmgMax = Math.max(d.dmgMin, Math.round((a[1] + v('dmg')) * f));
    d.spellPct = Math.round((d.lore - 20) * 1.2 + v('spellPct'));
    d.castTime = VM.clamp(0.7 * (1 + v('castPct') / 100), 0.35, 1.4);
    for (const k of ['resFire', 'resFrost', 'resSpark']) d[k] = VM.clamp(v(k) + v('resAll'), -60, 75);
    d.lightR = Math.max(3, 6 + v('light') * 0.5);
    if (hero.spells.lantern && hero.buffs.some(b => b.k === 'lantern')) d.lightR += VM.spells.lantern.light(hero.spells.lantern, hero);
    d.lifeRegen = Math.max(0, 0.02 + d.grit * 0.003 + v('lifeRegen'));
    d.manaRegen = Math.max(0.1, 0.2 + d.lore * 0.02 + v('manaRegen'));
    d.lifeKill = v('lifeKill'); d.manaKill = v('manaKill');
    d.walk = 2.8 * VM.clamp(1 + v('walkPct') / 100, 0.6, 1.5);
    d.goldFind = v('gold'); d.xpPct = v('xpPct');
    d.spellLv = {};
    for (const id of Object.keys(VM.spells)) d.spellLv[id] = v(id + 'Lv') + v('allLv');
    hero.d = d;
    hero.life = VM.clamp(hero.life, 0, d.lifeMax);
    hero.mana = VM.clamp(hero.mana, 0, d.manaMax);
    return d;
  }

  const xpFor = level => level <= 1 ? 0 : Math.round(20 * Math.pow(level - 1, 2.35) + 30 * (level - 1));

  function gainXp(hero, n) {
    if (hero.level >= CAP || !(n > 0)) return 0;
    const got = Math.max(1, Math.round(n * (1 + (hero.d.xpPct || 0) / 100)));
    hero.xp += got;
    while (hero.level < CAP && hero.xp >= xpFor(hero.level + 1)) {
      hero.level++; hero.points += POINTS;
      derive(hero); hero.life = hero.d.lifeMax; hero.mana = hero.d.manaMax;
      VM.emit('levelup', { level: hero.level });
    }
    return got;
  }

  function spend(hero, stat) {
    if (hero.points < 1 || !STATS.includes(stat)) return false;
    const life = hero.d.lifeMax, mana = hero.d.manaMax;
    hero.points--; hero.base[stat]++; derive(hero);
    hero.life = Math.min(hero.d.lifeMax, hero.life + Math.max(0, hero.d.lifeMax - life));
    hero.mana = Math.min(hero.d.manaMax, hero.mana + Math.max(0, hero.d.manaMax - mana));
    return true;
  }

  /* toHit is in percent points against no armour at equal level. Returns 0.1 to 0.95. */
  const hitChance = (toHit, armour, lvA = 1, lvB = 1) => VM.clamp((toHit - armour * 0.6 + (lvA - lvB) * 2) / 100, 0.1, 0.95);
  /* resist in percent; a blow that lands always costs at least 1 */
  const hurt = (raw, resist = 0) => raw > 0 ? Math.max(1, Math.round(raw * (1 - VM.clamp(resist, -60, 90) / 100))) : 0;

  function newHero(name) {
    const L = VM.loot, gear = {}, S = o => L.make(o[0], o[1]);
    for (const s of SLOTS) gear[s] = null;
    gear.staff = S(['peatstaff', { worn: true }]);
    gear.robe = S(['tornrobe', { worn: true }]);
    const hero = {
      name: name || 'Nobody', cls: 'wizard', x: 0, y: 0, dir: Math.PI / 4, state: 'idle', t: 0,
      base: Object.assign({}, START), points: 0, level: 1, xp: 0, gold: 60, life: 1, mana: 1,
      gear, pack: [], belt: [S(['red']), S(['red']), S(['blue']), null, null, null, null, null],
      spells: { ember: 1 }, left: 'staff', right: 'ember', d: null, buffs: []
    };
    derive(hero); hero.life = hero.d.lifeMax; hero.mana = hero.d.manaMax;
    return hero;
  }

  VM.on('kill', () => {
    const h = VM.hero, d = h && h.d;
    if (!d || h.life <= 0) return;
    if (d.lifeKill) h.life = Math.min(d.lifeMax, h.life + d.lifeKill);
    if (d.manaKill) h.mana = Math.min(d.manaMax, h.mana + d.manaKill);
  });

  /* attributes without what one slot gives, so a ring cannot carry its own requirement */
  const attrsWithout = (hero, slot) => { const m = totals(hero, slot), o = {}; for (const k of STATS) o[k] = attr(hero, m, k); return o; };

  VM.rules = { CAP, SLOTS, STATS, newHero, derive, attrsWithout, xpFor, gainXp, spend, hitChance, hurt };
})();