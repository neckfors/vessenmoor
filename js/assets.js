/* Vessenmoor - pictures for the game itself: loads sprite sheets and ground tiles, place by place. */
(function () {
  'use strict';
  const VM = window.VM, A = VM.assets = { s: {}, t: {}, progress: 0, failed: null };
  const small = Math.min(screen.width, screen.height) < 560;
  const FLAT = { flame: 1 };
  const GROUPS = {
    base: ['wizard', 'flame', 'items'],
    village: ['g_grass*', 'g_mud*', 'g_cobble*', 'village', 'houses', 'woods', 'smith', 'keep', 'herb', 'bell', 'cutter'],
    crypt: ['floor_crypt*', 'wall_crypt*', 'crypt', 'risen', 'warden', 'gnawer', 'cantor'],
    crypt2: ['floor_crypt2*', 'wall_crypt2*', 'crypt2', 'drowned', 'wretch', 'abbess'],
    crypt3: ['floor_crypt3*', 'wall_crypt3*', 'crypt3', 'ashen', 'stoker', 'kilnfather']
  };
  /* The lower levels can do without a sheet: something from the first one stands in. */
  const SOFT = { crypt2: 1, crypt3: 1 }, STAND = { drowned: 'warden', ashen: 'warden', stoker: 'warden', kilnfather: 'warden', wretch: 'gnawer', abbess: 'cantor', crypt2: 'crypt', crypt3: 'crypt' }, missed = {};
  const got = {};

  const bitmap = async (url, half) => {
    const r = await fetch(url); if (!r.ok) throw new Error(url);
    const b = await r.blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, im = await createImageBitmap(b, o);
    /* The tallest sheets: relief at half size saves a lot of memory, and nothing may be larger than the card can hold. */
    if (!half && im.height <= (url.endsWith('_n.webp') ? 4096 : VM.gl.most)) return im;
    const s = await createImageBitmap(im, Object.assign({ resizeWidth: im.width >> 1, resizeHeight: im.height >> 1, resizeQuality: 'medium' }, o)); im.close(); return s;
  };
  const texture = async (url, o, half) => { const im = await bitmap(url, half), t = await VM.gl.feed(im, o); im.close(); return t; };

  /* The bag's drawings double as things lying on the ground. One cell is about a hand's width. */
  const itemSheet = async () => {
    const at = { staff: [0, 0, 2, 3], robe: [2, 0, 2, 3], sword: [4, 0, 1, 3], wand: [5, 0, 1, 2], hood: [6, 0, 2, 2], boots: [8, 0, 2, 2], helm: [10, 0, 2, 2], shield: [6, 2, 2, 2], tome: [8, 2, 2, 2], ring: [5, 2, 1, 1], ring2: [4, 3, 1, 1], amulet: [5, 3, 1, 1], red: [0, 3, 1, 1], blue: [1, 3, 1, 1], scroll: [2, 3, 1, 1], gold: [3, 3, 1, 1], axe: [10, 2, 2, 3] };
    const f = {}; for (const k in at) { const [c, r, w, h] = at[k]; f[k] = [c * 128, r * 128, w * 128, h * 128, -w * 64, -h * 74]; }
    const im = new ImageData(new Uint8ClampedArray([128, 175, 26, 255]), 1, 1), d = VM.gl.texture(await createImageBitmap(im, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), {});
    return { name: 'items', c: await texture('assets/ui/items.webp', {}, small), d, meta: { ppm: 460, w: 1536, h: 640, hmin: 0, hmax: 1, f } };
  };

  const one = name => got[name] || (got[name] = (async () => {
    if (name === 'items') { A.s.items = await itemSheet(); return; }
    if (name.endsWith('*')) {
      const n = name.slice(0, -1), wall = n.startsWith('wall') ? 'x' : true;
      const [c, d] = await Promise.all([texture(`assets/spr/${n}.webp`, { rgb: true, tile: wall }, small), texture(`assets/spr/${n}_n.webp`, { rgb: true, tile: wall }, small)]);
      A.t[n] = c; A.t[n + '_n'] = d; return;
    }
    if (FLAT[name]) { A.s[name] = { name, t: await texture(`assets/spr/${name}.webp`, { rgb: true }), fw: 88, fh: 128, n: 48, cols: 12, rows: 4, foot: .06 }; return; }
    const [meta, c, d] = await Promise.all([fetch(`assets/spr/${name}.json`).then(r => r.json()), texture(`assets/spr/${name}.webp`, {}, small), texture(`assets/spr/${name}_n.webp`, {}, small)]);
    A.s[name] = { name, c, d, meta };
  })().catch(e => { delete got[name]; throw e; }));

  const fetchOne = (g, n) => SOFT[g] ? one(n).catch(() => { missed[n] = (missed[n] || 0) + 1; }) : one(n);
  const want = new Set();
  A.group = g => { want.add(g); return Promise.all(GROUPS[g].map(n => fetchOne(g, n))); };
  /* The same, one sheet after another, for while the game is being played. */
  A.later = async g => { want.add(g); for (const n of GROUPS[g]) { if (!want.has(g)) return; await fetchOne(g, n); } };
  /* The lower levels are large: only the ones named here stay on the graphics card, the rest come back from disk when needed. */
  A.keep = list => {
    for (const g in SOFT) {
      if (list.includes(g)) { want.add(g); continue; }
      want.delete(g); for (const n of GROUPS[g]) if (got[n]) got[n].then(() => { if (!want.has(g)) free(n); }, () => { });
    }
  };
  function free(n) {
    const gone = [], k = n.replace('*', ''); if (!got[n]) return; delete got[n];
    if (n !== k) { gone.push(A.t[k], A.t[k + '_n']); delete A.t[k]; delete A.t[k + '_n']; } else { gone.push(A.s[n].c, A.s[n].d); delete A.s[n]; }
    for (const t of gone) VM.gl.drop(t);
  }
  A.ready = g => GROUPS[g].every(n => (n.endsWith('*') ? A.t[n.slice(0, -1) + '_n'] : A.s[n]) || missed[n] > 1);
  A.sheet = k => A.s[k] || A.s[STAND[k]];

  A.start = async () => {
    const all = GROUPS.base.concat(GROUPS.village); let n = 0; A.failed = null;
    try { await Promise.all(all.map(k => one(k).then(() => { A.progress = Math.min(.999, ++n / all.length); }))); A.progress = 1; } catch (e) { A.failed = e; setTimeout(A.start, 4000); return; }
    A.later('crypt').catch(() => { });
  };
})();
