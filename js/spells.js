/* Vessenmoor - spells. l is the learned level. Where a hero is passed, levels from gear are added
 * on top, so callers always hand over hero.spells[id] as it is. Mana cost follows the learned level only. */
(function () {
  'use strict';
  const VM = window.VM, MAX = 10;
  const bonus = (hero, id) => hero && hero.d && hero.d.spellLv && hero.d.spellLv[id] || 0;
  const up = (id, l, hero) => Math.max(1, l + bonus(hero, id));
  const scaled = (a, b, hero) => {
    const f = Math.max(0.2, 1 + (hero && hero.d ? hero.d.spellPct : 0) / 100), lo = Math.max(1, Math.round(a * f));
    return [lo, Math.max(lo, Math.round(b * f))];
  };
  const span = d => d[0] + ' to ' + d[1];

  /* kind: bolt flies, chain leaps between foes, floor burns where it is laid, self needs no target */
  const S = VM.spells = {
    ember: {
      name: 'Ember', icon: 'ember', elem: 'fire', kind: 'bolt', range: 11, speed: 9, lore: 12, loreStep: 5,
      mana: l => Math.round(4 + (l - 1) * 0.6),
      dmg(l, hero) { const n = up('ember', l, hero) - 1; return scaled(4 + n * 2, 9 + n * 3, hero); },
      text(l, hero) { return 'A coal thrown hard. ' + span(this.dmg(l, hero)) + ' fire damage.'; }
    },
    shard: {
      name: 'Ice Shard', icon: 'shard', elem: 'frost', kind: 'bolt', range: 11, speed: 11, lore: 21, loreStep: 5,
      mana: l => Math.round(5 + (l - 1) * 0.7),
      dmg(l, hero) { const n = up('shard', l, hero) - 1; return scaled(3 + n * 2, 7 + n * 2, hero); },
      slowPct: 40, slow: (l, hero) => 2 + up('shard', l, hero) * 0.3,
      text(l, hero) { return span(this.dmg(l, hero)) + ' frost damage. Slows for ' + this.slow(l, hero).toFixed(1) + ' seconds.'; }
    },
    skyfork: {
      name: 'Skyfork', icon: 'skyfork', elem: 'spark', kind: 'chain', range: 8, lore: 28, loreStep: 6,
      mana: l => 9 + (l - 1),
      dmg(l, hero) { const n = up('skyfork', l, hero) - 1; return scaled(2 + n, 15 + n * 5, hero); },
      jumps: (l, hero) => Math.min(6, 2 + Math.floor((up('skyfork', l, hero) - 1) / 2)), jumpRange: 4,
      text(l, hero) { return span(this.dmg(l, hero)) + ' spark damage. Leaps to ' + this.jumps(l, hero) + ' more.'; }
    },
    cinderwall: {
      name: 'Cinder Wall', icon: 'cinderwall', elem: 'fire', kind: 'floor', range: 8, lore: 32, loreStep: 6,
      mana: l => 12 + (l - 1) * 2,
      /* damage each second to anything standing in it */
      dmg(l, hero) { const n = up('cinderwall', l, hero) - 1; return scaled(4 + n * 2, 7 + n * 3, hero); },
      width: (l, hero) => Math.min(9, 4 + Math.floor(up('cinderwall', l, hero) / 2)), dur: (l, hero) => 4 + up('cinderwall', l, hero) * 0.5,
      text(l, hero) { return 'A line of fire on the floor. ' + span(this.dmg(l, hero)) + ' damage each second for ' + this.dur(l, hero).toFixed(1) + ' seconds.'; }
    },
    mend: {
      name: 'Mend', icon: 'mend', elem: 'none', kind: 'self', range: 0, lore: 23, loreStep: 5,
      mana: l => 10 + (l - 1) * 2,
      /* the amount healed */
      dmg(l, hero) { const n = up('mend', l, hero) - 1; return [9 + n * 4, 14 + n * 5]; },
      text(l, hero) { return 'Closes wounds. Heals ' + span(this.dmg(l, hero)) + '. It stings.'; }
    },
    lantern: {
      name: 'Lantern', icon: 'lantern', elem: 'none', kind: 'self', range: 0, lore: 18, loreStep: 4,
      mana: l => 6 + (l - 1),
      dmg: () => [0, 0],
      light: (l, hero) => 1.5 + up('lantern', l, hero) * 0.5, dur: (l, hero) => 60 + up('lantern', l, hero) * 20,
      text(l, hero) { return 'The staff burns brighter. Light reaches ' + this.light(l, hero).toFixed(1) + ' steps further for ' + this.dur(l, hero) + ' seconds.'; }
    }
  };

  const loreFor = (id, l) => S[id].lore + (l - 1) * S[id].loreStep;
  function canLearn(hero, id) {
    const l = (hero.spells[id] || 0) + 1;
    if (l > MAX) return { ok: false, why: 'There is nothing more to learn from this.' };
    const need = loreFor(id, l);
    return hero.d.lore < need ? { ok: false, why: 'Needs ' + need + ' Lore' } : { ok: true, why: '' };
  }
  function learn(hero, id) {
    const c = canLearn(hero, id);
    if (!c.ok) return false;
    hero.spells[id] = (hero.spells[id] || 0) + 1;
    if (hero.left === 'staff' && hero.spells[id] === 1 && hero.right !== id) hero.left = id;   /* a new spell goes straight to the free hand */
    VM.emit('learn', { spell: id, level: hero.spells[id] });
    return true;
  }
  /* hidden from loops, so Object.keys(VM.spells) stays a list of spells */
  const hide = (k, value) => Object.defineProperty(S, k, { value });
  hide('MAX', MAX); hide('bonus', bonus); hide('loreFor', loreFor); hide('canLearn', canLearn); hide('learn', learn);
})();