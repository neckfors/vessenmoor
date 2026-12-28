/* Vessenmoor - things you find: bases, affixes, uniques, drops, the pack and what you wear.
 * Mod keys are listed in rules.js. */
(function () {
  'use strict';
  const VM = window.VM;
  const PW = 10, PH = 4;
  const SIZE = {
    staff: [2, 3], robe: [2, 3], sword: [1, 3], axe: [2, 3], wand: [1, 2], hood: [2, 2], helm: [2, 2], boots: [2, 2],
    shield: [2, 2], tome: [2, 2], ring: [1, 1], ring2: [1, 1], amulet: [1, 1], red: [1, 1], blue: [1, 1], scroll: [1, 1]
  };
  const SLOT = { staff: 'staff', sword: 'staff', axe: 'staff', wand: 'staff', robe: 'robe', hood: 'hood', helm: 'hood', boots: 'boots', shield: 'off', ring: 'ring1', amulet: 'amulet' };
  const mod = o => Object.keys(o).map(k => ({ k, v: o[k] }));

  /* lvl: first monster level that drops it (one below is allowed). rag: already ragged, never called worn. */
  const BASES = {};
  const base = (id, kind, name, lvl, w, value, o) => { BASES[id] = Object.assign({ id, kind, name, lvl, w, value, icon: kind, dur: 0, req: {} }, o); };

  base('peatstaff', 'staff', "Peat-cutter's Staff", 1, 12, 18, { dmg: [2, 5], dur: 30 });
  base('eelcrook', 'staff', 'Eel Crook', 1, 10, 30, { dmg: [2, 6], dur: 28, mods: mod({ mana: 2 }) });
  base('ashstaff', 'staff', 'Ash Staff', 2, 9, 60, { dmg: [3, 7], dur: 34, req: { lore: 22 }, mods: mod({ mana: 4 }) });
  base('greatstaff', 'staff', 'Great Staff', 3, 7, 130, { dmg: [4, 10], dur: 40, two: true, req: { lore: 26, might: 11 }, mods: mod({ mana: 5, spellPct: 6 }) });
  base('bogoak', 'staff', 'Bog-oak Staff', 5, 7, 220, { dmg: [5, 10], dur: 55, req: { lore: 34 }, mods: mod({ mana: 8, spellPct: 6 }) });
  base('bellstaff', 'staff', "Ringer's Staff", 8, 5, 420, { dmg: [7, 15], dur: 50, two: true, req: { lore: 48, might: 14 }, mods: mod({ mana: 12, spellPct: 14 }) });
  base('gravestaff', 'staff', 'Barrow Staff', 12, 4, 800, { dmg: [9, 19], dur: 60, two: true, req: { lore: 66, might: 16 }, mods: mod({ mana: 18, spellPct: 22 }) });
  base('willow', 'wand', 'Willow Wand', 1, 6, 45, { dmg: [1, 3], dur: 16, req: { lore: 20 }, mods: mod({ castPct: -5 }) });
  base('heron', 'wand', 'Heron-bone Wand', 4, 5, 160, { dmg: [2, 4], dur: 18, req: { lore: 30 }, mods: mod({ castPct: -8, spellPct: 4 }) });
  base('glasswand', 'wand', 'Kiln-glass Wand', 9, 4, 460, { dmg: [2, 6], dur: 12, req: { lore: 50 }, mods: mod({ castPct: -12, spellPct: 10 }) });

  base('shortsword', 'sword', 'Notched Sword', 1, 8, 25, { dmg: [2, 7], dur: 26, req: { might: 12 }, mods: mod({ castPct: 20 }) });
  base('sexton', 'sword', "Sexton's Sword", 3, 6, 80, { dmg: [4, 9], dur: 34, req: { might: 16 }, mods: mod({ castPct: 20 }) });
  base('longsword', 'sword', 'Moor Sword', 7, 5, 260, { dmg: [6, 15], dur: 40, req: { might: 24, grace: 16 }, mods: mod({ castPct: 25 }) });
  base('peataxe', 'axe', 'Peat Axe', 1, 7, 28, { dmg: [3, 8], dur: 24, req: { might: 14 }, mods: mod({ castPct: 25 }) });
  base('fellaxe', 'axe', 'Felling Axe', 5, 5, 170, { dmg: [7, 17], dur: 34, two: true, req: { might: 24 }, mods: mod({ castPct: 35 }) });

  base('tornrobe', 'robe', 'Torn Robe', 1, 12, 10, { armour: [2, 4], dur: 16, rag: true });
  base('homespun', 'robe', 'Homespun Robe', 1, 11, 32, { armour: [4, 7], dur: 24 });
  base('waxed', 'robe', 'Waxed Robe', 3, 8, 95, { armour: [7, 11], dur: 32, req: { might: 11 } });
  base('vestry', 'robe', 'Vestry Robe', 6, 6, 240, { armour: [11, 16], dur: 34, req: { lore: 32 }, mods: mod({ mana: 6 }) });
  base('hidecoat', 'robe', 'Horsehide Robe', 10, 5, 480, { armour: [17, 24], dur: 48, req: { might: 18 } });

  base('raghood', 'hood', 'Rag Hood', 1, 10, 8, { armour: [1, 2], dur: 12, rag: true });
  base('woolhood', 'hood', 'Wool Hood', 1, 9, 24, { armour: [2, 4], dur: 18 });
  base('eelhood', 'hood', 'Eelskin Hood', 4, 7, 90, { armour: [4, 7], dur: 24, req: { lore: 26 }, mods: mod({ mana: 3 }) });
  base('pothelm', 'helm', 'Pot Helm', 1, 7, 34, { armour: [4, 7], dur: 28, req: { might: 14 }, mods: mod({ castPct: 8 }) });
  base('watchhelm', 'helm', 'Watch Helm', 5, 5, 150, { armour: [8, 13], dur: 40, req: { might: 22 }, mods: mod({ castPct: 10 }) });

  base('sodden', 'boots', 'Sodden Boots', 1, 10, 9, { armour: [1, 2], dur: 14, rag: true });
  base('peatboots', 'boots', 'Peat Boots', 1, 9, 26, { armour: [2, 4], dur: 22 });
  base('hobnail', 'boots', 'Hobnail Boots', 4, 7, 100, { armour: [5, 8], dur: 34, req: { might: 13 } });

  base('lid', 'shield', 'Barrel-lid Shield', 1, 7, 22, { armour: [3, 6], dur: 18, req: { might: 12 }, mods: mod({ castPct: 12 }) });
  base('coffin', 'shield', 'Coffin-board Shield', 4, 6, 95, { armour: [7, 12], dur: 28, req: { might: 17 }, mods: mod({ castPct: 15 }) });
  base('ironshield', 'shield', 'Gate-iron Shield', 8, 5, 280, { armour: [13, 20], dur: 50, req: { might: 27 }, mods: mod({ castPct: 20 }) });

  base('bonering', 'ring', 'Bone Ring', 1, 6, 40, {});
  base('pewter', 'ring', 'Pewter Ring', 1, 6, 45, { icon: 'ring2' });
  base('tinamulet', 'amulet', 'Tin Amulet', 1, 5, 55, {});
  base('toothamulet', 'amulet', 'Tooth Amulet', 5, 4, 120, {});

  const tome = (spell, title, lvl, w, value) => base('tome_' + spell, 'tome', title, lvl, w, value, { spell });
  tome('ember', 'Tome of Ember', 1, 2.2, 160);
  tome('shard', 'Tome of the Ice Shard', 1, 1.8, 200);
  tome('lantern', 'Tome of the Lantern', 1, 1.8, 120);
  tome('mend', 'Tome of Mending', 2, 1.4, 220);
  tome('skyfork', 'Tome of the Skyfork', 3, 1.1, 340);
  tome('cinderwall', 'Tome of the Cinder Wall', 4, 1, 400);

  base('red', 'potion', 'Small Red Draught', 1, 38, 22, { heal: [16, 22] });
  base('blue', 'potion', 'Small Blue Draught', 1, 36, 22, { icon: 'blue', fill: [18, 24] });
  base('redbig', 'potion', 'Large Red Draught', 3, 7, 60, { heal: [42, 54] });
  base('bluebig', 'potion', 'Large Blue Draught', 3, 7, 60, { icon: 'blue', fill: [45, 58] });
  BASES.red.icon = BASES.redbig.icon = 'red';
  base('naming', 'scroll', 'Scroll of Naming', 1, 13, 35, {});
  base('home', 'scroll', 'Scroll of the Way Home', 1, 9, 40, {});

  /* Affixes. Kinds: S staff and wand, M sword and axe, B robe, H hood and helm, F boots, D shield, J ring and amulet.
   * mods: key -> [min, max]. A sixth argument marks a bad one. */
  const LETTER = { staff: 'S', wand: 'S', sword: 'M', axe: 'M', robe: 'B', hood: 'H', helm: 'H', boots: 'F', shield: 'D', ring: 'J', amulet: 'J' };
  const PRE = {}, SUF = {};
  const row = (to, id, name, lvl, w, kinds, value, mods, bad) => { to[id] = { id, name, lvl, w, kinds, value, mods, bad: !!bad }; };
  const p = row.bind(null, PRE), s = row.bind(null, SUF);

  p('moonlit', 'Moonlit', 1, 9, 'SHJ', 45, { light: [1, 2], mana: [2, 5] });
  p('mended', 'Mended', 1, 10, 'BHFD', 20, { armour: [1, 3] });
  p('stitched', 'Twice-stitched', 2, 8, 'BHF', 35, { armourPct: [8, 18] });
  p('oiled', 'Oiled', 1, 8, 'SM', 20, { toHit: [4, 9] });
  p('honed', 'Honed', 1, 8, 'SM', 28, { dmg: [1, 2] });
  p('ironshod', 'Iron-shod', 2, 7, 'SM', 45, { dmgPct: [20, 45] });
  p('sooted', 'Sooted', 1, 8, 'SBDJ', 30, { resFire: [5, 13] });
  p('furlined', 'Fur-lined', 1, 8, 'BHF', 30, { resFrost: [5, 13] });
  p('tarred', 'Tarred', 1, 8, 'BFDJ', 30, { resSpark: [5, 13] });
  p('lettered', 'Lettered', 1, 8, 'SBHJ', 55, { lore: [1, 3] });
  p('annotated', 'Annotated', 5, 5, 'SBHJ', 140, { lore: [4, 7] });
  p('stubborn', 'Stubborn', 1, 8, 'BHFDJ', 40, { grit: [1, 3] });
  p('smouldering', 'Smouldering', 2, 5, 'S', 100, { emberLv: [1, 1] });
  p('rimed', 'Rimed', 3, 5, 'S', 105, { shardLv: [1, 1], resFrost: [3, 8] });
  p('stormsplit', 'Storm-split', 4, 4, 'S', 130, { skyforkLv: [1, 1], resSpark: [3, 8] });
  p('humming', 'Humming', 2, 6, 'SJ', 85, { spellPct: [4, 9] });
  p('howling', 'Howling', 7, 4, 'S', 220, { spellPct: [12, 20] });
  p('supple', 'Supple', 2, 6, 'SBJ', 85, { castPct: [-7, -3] });
  p('eelslick', 'Eel-slick', 6, 4, 'SBJ', 210, { castPct: [-14, -8] });
  p('brimming', 'Brimming', 1, 8, 'SBHJ', 42, { mana: [4, 9] });
  p('blackwater', 'Black-water', 5, 5, 'SBHJ', 125, { mana: [11, 20] });
  p('marrowfed', 'Marrow-fed', 1, 8, 'BHFDJ', 42, { life: [3, 7] });
  p('oxhearted', 'Ox-hearted', 5, 5, 'BDJ', 125, { life: [9, 16] });
  p('bellcast', 'Bell-cast', 4, 5, 'HDF', 95, { armour: [4, 8] });
  p('thrifty', "Miser's", 1, 6, 'FHJ', 32, { gold: [8, 18] });
  p('heirloom', 'Heirloom', 3, 4, 'SMBHFDJ', 120, { stats: [1, 2] });
  p('warm', 'Warm', 1, 7, 'BHJ', 35, { lifeRegen: [0.04, 0.1] });
  p('smiths', "Smith's", 1, 6, 'MFDJ', 25, { might: [2, 4] });
  p('cursed', 'Cursed', 1, 5, 'SMBHFDJ', -10, { stats: [-3, -1] }, 1);
  p('brittle', 'Brittle', 1, 6, 'SMBHFD', -8, { durPct: [-65, -40] }, 1);
  p('leaden', 'Leaden', 1, 5, 'SMBFD', -10, { walkPct: [-9, -4] }, 1);
  p('mouldering', 'Mouldering', 1, 5, 'SBHF', -10, { life: [-8, -3] }, 1);
  p('dim', 'Dim', 1, 4, 'SHJ', -8, { light: [-3, -1] }, 1);
  p('splintered', 'Splintered', 1, 4, 'S', -8, { spellPct: [-12, -5] }, 1);
  p('motheaten', 'Moth-eaten', 1, 4, 'BH', -6, { armourPct: [-20, -8] }, 1);
  p('gravedamp', 'Grave-damp', 2, 4, 'BHFJ', -12, { resAll: [-10, -4] }, 1);

  s('cinders', 'of Cinders', 1, 5, 'SJ', 95, { emberLv: [1, 1], resFire: [2, 6] });
  s('kiln', 'of the Kiln', 6, 3, 'S', 230, { emberLv: [2, 2], resFire: [6, 12] });
  s('blackice', 'of Black Ice', 2, 5, 'SJ', 90, { shardLv: [1, 1] });
  s('longwall', 'of the Burning Hedge', 4, 4, 'S', 120, { cinderwallLv: [1, 1] });
  s('wick', 'of the Wick', 1, 6, 'SHJ', 50, { lanternLv: [1, 1], light: [1, 1] });
  s('linen', 'of Clean Linen', 2, 5, 'BHJ', 85, { mendLv: [1, 1] });
  s('broth', 'of Broth', 1, 8, 'BHFDJ', 36, { life: [2, 6] });
  s('stillwater', 'of Still Water', 1, 6, 'SBHJ', 70, { manaRegen: [0.06, 0.15] });
  s('deepwell', 'of the Deep Well', 5, 4, 'SBHJ', 180, { manaRegen: [0.2, 0.35] });
  s('scars', 'of Old Scars', 1, 8, 'BHFDJ', 30, { armour: [1, 4] });
  s('digger', 'of the Gravedigger', 3, 4, 'SMJ', 115, { manaKill: [1, 2] });
  s('knacker', 'of the Knacker', 3, 4, 'SMJ', 105, { lifeKill: [1, 2] });
  s('dryfeet', 'of Dry Feet', 1, 8, 'F', 60, { walkPct: [4, 8] });
  s('latepost', 'of the Late Post', 5, 5, 'F', 150, { walkPct: [9, 14] });
  s('steady', 'of the Steady Hand', 1, 7, 'SMJ', 24, { toHit: [5, 11] });
  s('pupil', 'of the Slow Pupil', 2, 5, 'SHJ', 80, { xpPct: [3, 7] });
  s('change', 'of Loose Change', 1, 7, 'BFJ', 34, { gold: [10, 22] });
  s('hearth', 'of the Hearth', 2, 6, 'BHDJ', 42, { resFire: [8, 16] });
  s('thaw', 'of the Thaw', 2, 6, 'BHFDJ', 42, { resFrost: [8, 16] });
  s('drystone', 'of Dry Stone', 2, 6, 'BHFDJ', 42, { resSpark: [8, 16] });
  s('winters', 'of Three Winters', 4, 4, 'BHFDJ', 140, { resAll: [4, 8] });
  s('ditch', 'of the Ditch', 1, 7, 'SMBHFDJ', 34, { might: [1, 3], grit: [1, 2] });
  s('eel', 'of the Eel', 1, 7, 'SMBHFJ', 32, { grace: [2, 4] });
  s('smallprint', 'of Small Print', 2, 6, 'SBHJ', 75, { lore: [2, 4] });
  s('hardbread', 'of Hard Bread', 2, 6, 'BHFDJ', 60, { grit: [2, 5] });
  s('quarry', 'of the Quarry', 1, 7, 'SMBHFD', 18, { durPct: [40, 80] });
  s('tower', 'of the Ninth Bell', 7, 1.5, 'SJ', 380, { allLv: [1, 1] });
  s('leech', 'of the Leech', 1, 6, 'SMBHFDJ', -10, { life: [-6, -2], lifeRegen: [-0.05, -0.02] }, 1);
  s('lostnames', 'of Lost Names', 1, 5, 'SBHJ', -10, { lore: [-4, -1] }, 1);
  s('slowhands', 'of Slow Hands', 1, 5, 'SMBDJ', -10, { castPct: [4, 11] }, 1);
  s('drain', 'of the Cracked Jug', 1, 4, 'SBHJ', -10, { manaRegen: [-0.15, -0.05] }, 1);
  s('chilblains', 'of Chilblains', 1, 5, 'BHFDJ', -8, { resFrost: [-15, -6] }, 1);
  s('debt', 'of Debt', 1, 4, 'BFJ', -8, { gold: [-25, -10] }, 1);
  s('shakes', 'of the Shakes', 1, 4, 'SMJ', -8, { toHit: [-12, -5] }, 1);

  const UNIQUES = {};
  const uniq = (id, baseId, name, lvl, value, mods, tale, o) => { UNIQUES[id] = Object.assign({ id, base: baseId, name, lvl, value, mods, tale }, o); };
  uniq('tam', 'eelcrook', "Tam's Walking Stick", 1, 260, { walkPct: [6, 9], grit: [3, 4], dmg: [1, 2] },
    'Tam walked to the tower and back every night for thirty years. The last night he only walked there.');
  uniq('candleend', 'willow', 'Candle-End', 1, 320, { emberLv: [2, 2], light: [2, 3], manaRegen: [-0.1, -0.06] },
    'It has been about to go out since before your grandmother was born.');
  uniq('ninepatch', 'homespun', 'Nine-Patch', 1, 280, { life: [8, 12], resFrost: [12, 18] },
    'Nine owners, nine patches. The tenth hole is yours.', { armour: 10 });
  uniq('leftboots', 'peatboots', 'Two Left Boots', 1, 270, { walkPct: [12, 16], grace: [-3, -2] },
    'The man who wore them ran in a slight curve. The others ran straight, and were caught.', { armour: 5 });
  uniq('thimble', 'pewter', "The Widow's Thimble", 2, 340, { mendLv: [1, 1], armour: [3, 5], life: [4, 7] },
    'She sewed shrouds for the whole parish. She charged by the foot.');
  uniq('clapper', 'greatstaff', 'The Bell Tongue', 3, 520, { spellPct: [10, 15], skyforkLv: [1, 1], castPct: [4, 6] },
    'The tongue of the tower bell, lashed to a pole. Nobody has said how it got out of the water.', { dmg: [6, 14] });
  uniq('souppot', 'pothelm', 'Pot of the Last Supper', 2, 330, { lore: [3, 5], castPct: [-14, -10] },
    'It still smells of turnip. That is the best thing about it.', { armour: 9 });
  uniq('straw', 'tinamulet', 'The Short Straw', 2, 380, { stats: [2, 3], gold: [-30, -20] },
    'Five men drew to see who went down first. This one won, in a way.');
  uniq('door', 'coffin', "Hask's Front Door", 3, 420, { castPct: [-13, -10], life: [6, 10], resFire: [8, 14] },
    'Hask left the village and took the door with him. It was the only part of the house that was paid for.', { armour: 15 });
  uniq('ledger', 'vestry', "The Tithe-man's Robe", 5, 600, { gold: [25, 40], manaRegen: [0.15, 0.25], lore: [3, 5] },
    'It has eleven pockets. When they pulled him from the bog, all eleven were full.', { armour: 18 });

  /* ---- making ---- */
  const GEAR = Object.values(BASES).filter(b => SLOT[b.kind]);
  const TOMES = Object.values(BASES).filter(b => b.kind === 'tome');
  const USABLE = Object.values(BASES).filter(b => b.kind === 'potion' || b.kind === 'scroll');
  const JEWEL = { ring: 1, amulet: 1 };
  /* the session part keeps new ids clear of the ones in an old save */
  const session = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  let count = 0;

  function pick(rng, list, weight) {
    let sum = 0; for (const e of list) sum += weight(e);
    if (sum <= 0) return null;
    let r = rng() * sum;
    for (const e of list) { r -= weight(e); if (r < 0) return e; }
    return list[list.length - 1];
  }
  /* low things fade slowly as the monsters get older */
  const levelled = (mlvl, reach) => e => e.lvl > mlvl + reach ? 0 : e.w * Math.pow(0.86, Math.max(0, mlvl - e.lvl - 2));
  const between = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  function rollMod(rng, k, a, b) {
    const fine = !Number.isInteger(a) || !Number.isInteger(b);
    return { k, v: fine ? Math.round((a + rng() * (b - a)) * 100) / 100 : between(rng, a, b) };
  }
  function affix(rng, table, kind, mlvl) {
    const c = LETTER[kind], w = levelled(mlvl, 1);
    return pick(rng, Object.values(table), e => e.kinds.includes(c) ? w(e) * (e.bad ? 0.75 : 1) : 0);
  }

  /* opts: rng, mlvl, worn, pre, suf (ids), unique (id), known */
  function make(baseId, opts) {
    const o = opts || {}, rng = o.rng || Math.random, u = o.unique ? UNIQUES[o.unique] : null;
    const b = BASES[u ? u.base : baseId];
    if (!b) throw new Error('No such item: ' + baseId);
    const pre = !u && o.pre ? PRE[o.pre] : null, suf = !u && o.suf ? SUF[o.suf] : null;
    const magic = u ? 3 : (pre ? 1 : 0) + (suf ? 1 : 0), worn = !!o.worn && !magic && !!b.dur;
    const mods = [];
    for (const src of [u, pre, suf]) if (src) for (const k of Object.keys(src.mods)) mods.push(rollMod(rng, k, src.mods[k][0], src.mods[k][1]));
    const size = SIZE[b.icon], it = {
      id: session + '-' + (++count).toString(36), base: b.id, kind: b.kind, icon: b.icon, w: size[0], h: size[1], name: '',
      pre: pre ? pre.id : null, suf: suf ? suf.id : null, unique: u ? u.id : null, magic, known: magic ? !!o.known : true,
      dur: 0, durMax: 0, dmg: null, armour: 0, req: Object.assign({}, b.req), mods, worn: worn ? 'worn' : null,
      cursed: !!(pre && pre.bad || suf && suf.bad), value: 0, n: 1
    };
    if (b.spell) it.req.lore = VM.spells.loreFor(b.spell, 1);
    if (b.dmg) { it.dmg = (u && u.dmg || b.dmg).slice(); if (worn) it.dmg[1] = Math.max(it.dmg[0], it.dmg[1] - 1); }
    if (b.armour) { it.armour = u && u.armour || between(rng, b.armour[0], b.armour[1]); if (worn) it.armour = Math.max(1, Math.floor(it.armour * 0.7)); }
    if (b.dur) {
      let f = worn ? 0.6 : 1;
      for (const m of mods) if (m.k === 'durPct') f *= 1 + m.v / 100;
      it.durMax = Math.max(3, Math.round(b.dur * f));
      /* found things have been lying about; made ones are whole */
      it.dur = o.found ? Math.max(1, Math.round(it.durMax * (0.35 + rng() * 0.6))) : it.durMax;
    }
    it.value = u ? u.value : Math.max(2, Math.round(b.value * (worn ? 0.45 : 1) * (it.cursed && magic === 1 ? 0.6 : 1) + (pre ? pre.value : 0) + (suf ? suf.value : 0)));
    it.name = nameOf(it);
    return it;
  }

  function nameOf(it) {
    const b = BASES[it.base];
    if (!it.known) return 'Unnamed ' + it.kind;
    if (it.unique) return UNIQUES[it.unique].name;
    const worn = it.worn && !b.rag ? 'Worn ' : '';
    return worn + (it.pre ? PRE[it.pre].name + ' ' : '') + b.name + (it.suf ? ' ' + SUF[it.suf].name : '');
  }
  function identify(it) { it.known = true; it.name = nameOf(it); return it; }

  /* uniqueRate: chance that this piece is a unique. least: 1 forces at least one affix. */
  function gear(rng, mlvl, uniqueRate, least, kinds, known) {
    const fits = b => !kinds || kinds.includes(b.kind);
    if (rng() < uniqueRate) {
      const u = pick(rng, Object.values(UNIQUES), e => e.lvl <= mlvl + 1 && fits(BASES[e.base]) ? 1 : 0);
      if (u) return make(null, { rng, unique: u.id, known, found: !known });
    }
    const q = least ? 0.78 + rng() * 0.22 : rng(), w = levelled(mlvl, 1);
    if (q < 0.78) {
      const pool = known ? GEAR : GEAR.concat(TOMES);
      const b = pick(rng, pool, e => JEWEL[e.kind] || !fits(e) ? 0 : w(e));
      return make(b.id, { rng, worn: rng() < 0.5 && !known, found: !known });
    }
    const b = pick(rng, GEAR, e => fits(e) ? w(e) * (JEWEL[e.kind] ? 1.6 : 1) : 0), two = q >= 0.98, first = rng() < 0.5;
    const pre = two || first ? affix(rng, PRE, b.kind, mlvl) : null, suf = two || !first ? affix(rng, SUF, b.kind, mlvl) : null;
    return make(b.id, { rng, pre: pre && pre.id, suf: suf && suf.id, known, found: !known });
  }
  const usable = (rng, mlvl) => make(pick(rng, USABLE, e => e.lvl <= mlvl + 1 ? e.w : 0).id, { rng });

  function coins(rng, mlvl, f) {
    const find = VM.hero && VM.hero.d ? VM.hero.d.goldFind || 0 : 0;
    return { gold: Math.max(1, Math.round((8 + rng() * 14 + mlvl * 3) * f * Math.max(0.2, 1 + find / 100))) };
  }

  /* Gold find is already counted in here. */
  function roll(opts) {
    const o = opts || {}, rng = o.rng || Math.random, mlvl = Math.max(1, Math.round(o.mlvl || 1)), src = o.source || 'foe', out = [], r = rng();
    if (src === 'chest') {
      if (r < 0.85) out.push(coins(rng, mlvl, 1.7));
      if (rng() < 0.6) out.push(usable(rng, mlvl));
      if (rng() < 0.5) out.push(gear(rng, mlvl, 0.015, 0));
      if (rng() < 0.12) { const w = levelled(mlvl, 1); out.push(make(pick(rng, TOMES, w).id, { rng })); }
      if (!out.length) out.push(coins(rng, mlvl, 0.5));
    } else if (src === 'barrel') {
      if (r < 0.14) out.push(coins(rng, mlvl, 0.5));
      else if (r < 0.25) out.push(usable(rng, mlvl));
      else if (r < 0.28) out.push(gear(rng, mlvl, 0.005, 0));
    } else if (src === 'tomb') {
      if (r < 0.22) out.push(coins(rng, mlvl, 1.2));
      else if (r < 0.35) out.push(usable(rng, mlvl));
      else if (r < 0.53) out.push(gear(rng, mlvl, 0.02, 0));
    } else if (o.champ) {
      out.push(coins(rng, mlvl, 1.6), gear(rng, mlvl, 0.05, 1));
      if (r < 0.4) out.push(usable(rng, mlvl));
      if (VM.bosses && VM.bosses[o.champ] && o.champ !== 'sexton') out.push(gear(rng, mlvl, 0.12, 1), make('redbig', { rng }), coins(rng, mlvl, 1.6)); // the lower bosses pay better
    } else if (r >= 0.65) {
      if (r < 0.83) out.push(coins(rng, mlvl, 1));
      else if (r < 0.93) out.push(usable(rng, mlvl));
      else out.push(gear(rng, mlvl, 1 / 28, 0));
    }
    return out;
  }

  /* ---- words ---- */
  const LABEL = { might: 'Might', lore: 'Lore', grace: 'Grace', grit: 'Grit' };
  const sign = v => (v > 0 ? '+' : '') + v;
  const PLAIN = {
    stats: 'to all attributes', life: 'to life', mana: 'to mana', armour: 'armour', armourPct: '% armour', toHit: 'to hit', dmg: 'to blow damage',
    dmgPct: '% blow damage', spellPct: '% spell damage', resFire: '% against fire', resFrost: '% against frost', resSpark: '% against sparks',
    resAll: '% against fire, frost and sparks', gold: '% gold found', xpPct: '% experience', durPct: '% wear before it breaks',
    lifeRegen: 'life each second', manaRegen: 'mana each second', lifeKill: 'life for each kill', manaKill: 'mana for each kill', allLv: 'to all known spells'
  };
  function modText(k, v) {
    if (LABEL[k]) return sign(v) + ' to ' + LABEL[k];
    if (k === 'castPct') return 'Casts ' + Math.abs(v) + '% ' + (v > 0 ? 'slower' : 'faster');
    if (k === 'walkPct') return 'Walks ' + Math.abs(v) + '% ' + (v > 0 ? 'faster' : 'slower');
    if (k === 'light') return v > 0 ? 'Light reaches further (' + sign(v) + ')' : 'Light falls short (' + v + ')';
    if (PLAIN[k]) return sign(v) + (PLAIN[k][0] === '%' ? '' : ' ') + PLAIN[k];
    const sp = k.endsWith('Lv') && VM.spells[k.slice(0, -2)];
    return sp ? sign(v) + ' to ' + sp.name : sign(v) + ' ' + k;
  }
  const isBad = (k, v) => k === 'castPct' ? v > 0 : v < 0;
  const KIND = { staff: 'Staff', sword: 'Sword', axe: 'Axe', wand: 'Wand', robe: 'Robe', hood: 'Hood', helm: 'Helm', boots: 'Boots', shield: 'Shield, off hand', tome: 'Tome', ring: 'Ring', amulet: 'Amulet', potion: 'Draught', scroll: 'Scroll' };

  function lines(it, hero) {
    const b = BASES[it.base], out = [], add = (text, cls) => out.push({ text, cls: cls || 'text' });
    add(it.name, it.magic === 3 && it.known ? 'rare' : it.magic ? 'magic' : 'name');
    const hand = LETTER[it.kind] === 'S' || LETTER[it.kind] === 'M';
    add(KIND[it.kind] + (hand ? (b.two ? ', two hands' : ', one hand') : ''), 'dim');
    if (it.dmg) add('Damage ' + it.dmg[0] + ' to ' + it.dmg[1]);
    if (it.armour) add('Armour ' + it.armour);
    if (it.durMax) {
      if (it.dur <= 0) add('Broken. Useless until mended', 'bad');
      else add('Wear ' + it.dur + ' of ' + it.durMax, it.dur <= it.durMax * 0.2 ? 'bad' : 'text');
    }
    if (b.heal) add('Gives back ' + b.heal[0] + ' to ' + b.heal[1] + ' life');
    if (b.fill) add('Gives back ' + b.fill[0] + ' to ' + b.fill[1] + ' mana');
    if (it.base === 'naming') add('Tells you what one thing really is');
    if (it.base === 'home') add('Opens a way back to the village');
    /* what the base gives and what the name gives are added up, so a tooltip never argues with itself */
    const own = it.known ? it.mods.map(m => ({ k: m.k, v: m.v })) : [];
    if (b.mods) for (const m of b.mods) {
      const same = own.find(e => e.k === m.k);
      if (same) same.v += m.v; else add(modText(m.k, m.v), isBad(m.k, m.v) ? 'bad' : 'text');
    }
    if (!it.known) add('Not yet named', 'magic');
    else for (const m of own) if (m.v) add(modText(m.k, m.v), isBad(m.k, m.v) ? 'bad' : 'magic');
    if (b.spell) {
      const sp = VM.spells[b.spell], l = hero && hero.spells[b.spell] || 0, top = l >= VM.spells.MAX;
      add(top ? 'You know all of this' : l ? 'Raises ' + sp.name + ' to level ' + (l + 1) : 'Teaches ' + sp.name, top ? 'dim' : 'magic');
      if (!top) { add(sp.text(l + 1, hero)); const n = VM.spells.loreFor(b.spell, l + 1); add('Needs ' + n + ' Lore', hero && hero.d.lore < n ? 'bad' : 'dim'); }
    } else for (const k of Object.keys(it.req)) add('Needs ' + it.req[k] + ' ' + LABEL[k], hero && hero.d[k] < it.req[k] ? 'bad' : 'dim');
    if (it.unique && it.known) add(UNIQUES[it.unique].tale, 'dim');
    return out;
  }

  /* An unnamed thing is priced as what it looks like, so selling blind is a poor deal. */
  function price(it) {
    let v = it.known ? it.value : BASES[it.base].value;
    if (it.durMax) v *= 0.5 + 0.5 * it.dur / it.durMax;
    return Math.max(1, Math.round(v));
  }
  const sellPrice = it => Math.max(1, Math.floor(price(it) * 0.25));

  /* ---- pack ---- */
  const holds = (e, x, y) => x >= e.x && y >= e.y && x < e.x + e.item.w && y < e.y + e.item.h;
  function free(hero, it, x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x + it.w > PW || y + it.h > PH) return false;
    for (const e of hero.pack) if (e.item.id !== it.id && x < e.x + e.item.w && e.x < x + it.w && y < e.y + e.item.h && e.y < y + it.h) return false;
    return true;
  }
  function fit(hero, it) {
    for (let x = 0; x <= PW - it.w; x++) for (let y = 0; y <= PH - it.h; y++) if (free(hero, it, x, y)) return { x, y };
    return null;
  }
  function drop(hero, it) {
    const i = hero.pack.findIndex(e => e.item.id === it.id), j = hero.belt.findIndex(e => e && e.id === it.id);
    if (i >= 0) hero.pack.splice(i, 1);
    if (j >= 0) hero.belt[j] = null;
    return i >= 0 || j >= 0;
  }
  function put(hero, it, x, y) {
    if (!free(hero, it, x, y)) return false;
    drop(hero, it); hero.pack.push({ item: it, x, y });
    return true;
  }
  function take(hero, x, y) {
    const i = hero.pack.findIndex(e => holds(e, x, y));
    return i < 0 ? null : hero.pack.splice(i, 1)[0].item;
  }
  const beltable = it => it.kind === 'potion' || it.kind === 'scroll';
  function add(hero, it) {
    if (it.kind === 'potion') { const i = hero.belt.indexOf(null); if (i >= 0) { drop(hero, it); hero.belt[i] = it; return true; } }
    const at = fit(hero, it);
    return at ? put(hero, it, at.x, at.y) : false;
  }

  /* ---- wearing ---- */
  /* with a hero, a ring goes to the empty finger */
  function slotFor(it, hero) {
    const sl = SLOT[it.kind] || null;
    return sl === 'ring1' && hero && hero.gear.ring1 && !hero.gear.ring2 ? 'ring2' : sl;
  }
  const isTwo = it => !!(it && BASES[it.base].two);
  /* what has to leave the other hand */
  const otherHand = (hero, it, slot) => slot === 'staff' && isTwo(it) && hero.gear.off ? 'off' : slot === 'off' && isTwo(hero.gear.staff) ? 'staff' : null;

  function canEquip(hero, it, slot) {
    const own = slotFor(it, hero), sl = slot || own, no = why => ({ ok: false, why });
    if (!own) return no('You cannot wear that');
    if (sl !== own && !(it.kind === 'ring' && (sl === 'ring1' || sl === 'ring2'))) return no('It does not go there');
    const have = VM.rules.attrsWithout(hero, sl);
    for (const k of Object.keys(it.req)) if (have[k] < it.req[k]) return no('Needs ' + it.req[k] + ' ' + LABEL[k]);
    const o = otherHand(hero, it, sl);
    if (o && hero.gear[sl]) {
      /* two things come off, only one can stay in hand; the new item leaves its own cells free */
      const rest = { pack: hero.pack.filter(e => e.item.id !== it.id) };
      if (!fit(rest, hero.gear[o])) return no('Needs both hands, and the pack is full');
    }
    return { ok: true, why: '' };
  }

  /* Returns what came off, or null. If the item is refused it comes straight back, so nothing is lost. */
  function equip(hero, it, slot) {
    const sl = slot || slotFor(it, hero);
    if (!canEquip(hero, it, sl).ok) return it;
    drop(hero, it);
    const o = otherHand(hero, it, sl);
    let off = hero.gear[sl];
    if (o) {
      const second = hero.gear[o]; hero.gear[o] = null;
      if (off) { const at = fit(hero, second); put(hero, second, at.x, at.y); } else off = second;
    }
    hero.gear[sl] = it;
    VM.rules.derive(hero); VM.emit('equip', { item: it });
    return off || null;
  }
  function unequip(hero, slot) {
    const it = hero.gear[slot]; if (!it) return null;
    hero.gear[slot] = null; VM.rules.derive(hero);
    return it;
  }

  /* n points of wear. Without a slot, one worn piece of armour is picked. True when it breaks. */
  function wear(hero, slot, n = 1) {
    if (!slot) { const l = ['hood', 'robe', 'boots', 'off'].filter(k => hero.gear[k] && hero.gear[k].dur > 0); slot = l[Math.floor(Math.random() * l.length)]; }
    const it = slot && hero.gear[slot];
    if (!it || !it.durMax || it.dur <= 0) return false;
    it.dur = Math.max(0, it.dur - n);
    if (it.dur) return false;
    VM.rules.derive(hero);
    VM.emit('log', { text: it.name + ' has broken.', cls: 'bad' });
    return true;
  }

  /* ---- using ---- */
  const say = (text, cls) => VM.emit('log', { text, cls: cls || 'text' });
  function use(hero, it) {
    const b = BASES[it.base], d = hero.d;
    if (hero.life <= 0) return false;
    if (it.kind === 'potion') {
      const k = b.heal ? 'life' : 'mana', r = b.heal || b.fill;
      if (hero[k] >= d[k + 'Max']) { say(b.heal ? 'You are not hurt.' : 'Your mana is full.', 'dim'); return false; }
      hero.buffs.push({ k: b.heal ? 'heal' : 'restore', rate: between(Math.random, r[0], r[1]) / 1.2, until: (VM.time || 0) + 1.2 });
      drop(hero, it); VM.emit('drink', { item: it });
      return true;
    }
    if (it.base === 'naming') return 'pick';
    if (it.base === 'home') {
      if (VM.world && VM.world.place === 'village') { say('You are already there.', 'dim'); return false; }
      drop(hero, it); VM.emit('read', { item: it }); VM.emit('portal', {});
      return true;
    }
    if (b.spell) {
      const c = VM.spells.canLearn(hero, b.spell);
      if (!c.ok) { say(c.why, 'bad'); return false; }
      drop(hero, it); VM.emit('read', { item: it });
      return VM.spells.learn(hero, b.spell);
    }
    return false;
  }
  /* second half of the Scroll of Naming, after the player has picked a target */
  function nameWith(hero, scroll, target) {
    if (!target || target.known) { say('That already has a name.', 'dim'); return false; }
    if (!drop(hero, scroll)) return false;
    identify(target); VM.rules.derive(hero); VM.emit('read', { item: scroll });
    say('It is ' + target.name + '.', 'magic');
    return true;
  }

  VM.loot = {
    PW, PH, BASES, PRE, SUF, UNIQUES, roll, make, gear, identify, nameOf, nameWith, lines, modText, price, sellPrice,
    slotFor, canEquip, equip, unequip, wear, fit, put, take, add, free, remove: drop, beltable, use
  };
})();
