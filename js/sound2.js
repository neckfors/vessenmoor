/* Vessenmoor - sounds of the two lower levels: water and bone, furnace and iron.
 * Built from the same blocks as sound.js. Marked deep = level, so they are only made on the way into it. */
(function () {
  'use strict';
  const VM = window.VM, K = VM.sound && VM.sound.kit; if (!K) return;
  const { S, slips, throat, bank, air, strike, thud, bubble, scatter, crackle, rattle, wet, cloth, choir, anvil, quake, p } = K;
  const play = (n, o) => VM.sound.play(n, o), duck = (...a) => VM.sound.duck(...a);
  let deep = 2;
  const def = (name, ...a) => { K.def(name, ...a); S[name].deep = deep; };
  const gurgle = (b, r, n, t0, t1, amp) => scatter(r, n, t0, t1, 0.9, (t, a) => bubble(b, t, 130 + r() * 330, 1.5 + r() * 0.5, 0.05 + r() * 0.05, a * amp));
  const slosh = (b, r, t, len, amp) => air(b, r, t, len, [0, 1, 0.5, 0.65, 0.2, 0], [[[260, 700, 380], 1.6, 1], [[1100, 1900, 900], 1.4, 0.4]], amp);

  /* ---------- level 2: the drowned ---------- */
  def('dropStep', -25, 0.45, 5, 0.6, (b, r) => { thud(b, 0, 92, 50, 0.13, 0.7); slosh(b, r, 0.01, 0.2, 0.8); wet(b, r, 0.16, 0.16, 0.5); if (r() < 0.6) bubble(b, 0.3, 700 + r() * 500, 1.5, 0.05, 0.25); });
  /* A chest full of water that still tries to call out */
  def('drownWake', -17, 2, 4, 0.7, (b, r) => {
    const q = 46 + r() * 12; gurgle(b, r, 16, 0, 1.1, 0.5);
    bank(b, throat(r, 1.5, [q, q * 1.2, q * 0.9, q * 0.7], 0.8, 0.9, [0, 0.2, 0.9, 1, 0.5, 0.2, 0]), 0.3, [[[260, 380, 250], 4, 1], [[620, 760, 480], 7, 0.5], [1900, 5, 0.1]]);
    slosh(b, r, 1.2, 0.5, 0.5);
  });
  def('drownSwing', -15, 0.95, 4, 0.6, (b, r) => {
    const q = 60 + r() * 14; bank(b, throat(r, 0.45, [q, q * 1.3, q * 0.8], 0.8, 0.8, [0, 0.6, 1, 0]), 0, [[[300, 430, 280], 4, 0.8], [900, 7, 0.3]]);
    air(b, r, 0.36, 0.3, [0, 0.4, 1, 0], [[[300, 850, 350], 1.6, 0.9]]); slosh(b, r, 0.58, 0.3, 0.6);
  });
  def('soddenHit', -14, 0.4, 5, 0.4, (b, r) => { thud(b, 0, 130, 58, 0.15, 1); wet(b, r, 0.005, 0.18, 1); air(b, r, 0, 0.05, { a: 0.001, k: 70 }, [[700, 1, 0.8]]); rattle(b, r, 0.03, 2, 0.04, 0.35, 400, 900); });
  def('drownDeath', -13, 2.3, 3, 0.7, (b, r) => {
    const q = 70 + r() * 14; bank(b, throat(r, 1, [q, q * 0.8, q * 0.5, q * 0.35], 0.9, 1, [0, 1, 0.8, 0.5, 0]), 0, [[[480, 330, 200], 4, 1], [[1000, 600], 6, 0.4]]);
    thud(b, 0.75, 80, 42, 0.3, 1); slosh(b, r, 0.74, 0.7, 1.1); gurgle(b, r, 22, 0.8, 2.1, 0.45);
  });
  def('wretchStep', -29, 0.18, 6, 0.4, (b, r) => { K.wet(b, r, 0, 0.07, 0.6); strike(b, r, 0.004, 'bone', 1300 + r() * 700, 0.007, 0.5); });
  def('wretchWake', -17, 1.1, 4, 0.7, (b, r) => {
    slosh(b, r, 0, 0.3, 0.7); const q = 190 + r() * 60; // thin, wet and far too quick
    for (let i = 0, t = 0.2; i < 4; i++, t += 0.12 + r() * 0.05) bank(b, throat(r, 0.13, [q, q * 1.5, q * 0.8], 0.9, 1, [0, 1, 0.5, 0]), t, [[[800, 1300, 700], 4, 0.9], [2600, 5, 0.4]]);
  });
  def('wretchBite', -16, 0.55, 5, 0.4, (b, r) => {
    const q = 230 + r() * 60; bank(b, throat(r, 0.24, [q, q * 1.4, q], 0.9, 1.1, [0, 0.5, 1, 0]), 0, [[[900, 1500], 3, 0.8], [2700, 4, 0.4]]);
    strike(b, r, 0.29, 'bone', 1250, 0.014, 0.9); strike(b, r, 0.31, 'bone', 1600, 0.012, 0.6); wet(b, r, 0.3, 0.12, 0.7);
  });
  def('wretchDeath', -15, 1, 4, 0.6, (b, r) => {
    const q = 330 + r() * 80; bank(b, throat(r, 0.5, [q, q * 1.2, q * 0.6, q * 0.3], 0.8, 1, [0, 1, 0.7, 0]), 0, [[[1200, 1500, 700], 4, 1], [2800, 4, 0.4]]);
    thud(b, 0.42, 120, 60, 0.12, 0.7); wet(b, r, 0.42, 0.25, 0.8); rattle(b, r, 0.45, 5, 0.2, 0.5, 600, 1500);
  });
  /* The abbess: three throats that never agree on the note, over water */
  const sisters = (b, r, t, len, f, env, amp) => { choir(b, r, t, len, f, env, amp); choir(b, r, t + 0.05, len - 0.05, f * 1.19, env, amp * 0.6); choir(b, r, t, len, f * 0.5, env, amp * 0.7); };
  def('abbessWake', -13, 4, 1, 1, (b, r) => { sisters(b, r, 0, 3.6, 247, [0, 0.2, 0.5, 1, 0.9, 0.4, 0], 1); strike(b, r, 1.6, 'bell', 131, 1.5, 0.4, 0.02); gurgle(b, r, 24, 0.4, 3, 0.25); });
  def('abbessCast', -15, 1.2, 4, 0.9, (b, r) => { sisters(b, r, 0, 0.8, 311 + r() * 30, [0, 0.3, 1, 0.3, 0], 1); air(b, r, 0.42, 0.4, { a: 0.02, k: 9 }, [[[1500, 350], 1.2, 0.8]]); });
  def('abbessCall', -14, 2.4, 2, 1, (b, r) => { sisters(b, r, 0, 2, 220, [0, 0.4, 1, 0.8, 0], 0.8); strike(b, r, 0.5, 'bell', 165, 1, 0.5, 0.005); gurgle(b, r, 26, 0.6, 2.2, 0.45); });
  def('abbessScream', -10, 2.1, 2, 1, (b, r) => {
    air(b, r, 0, 0.75, [0, 0.2, 0.5, 1, 0.1], [[[400, 1100], 3, 0.5]]); // the breath before it is the warning
    bank(b, throat(r, 1.2, [420, 640, 600, 390], 0.6, 0.9, [0, 1, 0.9, 0.6, 0]), 0.75, [[[1000, 1500, 900], 4, 1], [[2300, 2900, 2000], 5, 0.7], [600, 3, 0.4]]);
    sisters(b, r, 0.75, 1.2, 466, [0, 1, 0.6, 0], 0.7);
  });
  def('abbessHurt', -16, 0.7, 4, 0.7, (b, r) => { cloth(b, r, 0, 0.25, 0.8); wet(b, r, 0.01, 0.14, 0.5); choir(b, r, 0.02, 0.55, 370 + r() * 60, [0, 1, 0.4, 0], 0.6); });
  def('abbessDeath', -10, 5.5, 1, 1, (b, r) => {
    air(b, r, 0, 3.2, [0, 1, 0.8, 0.5, 0.25, 0.1, 0], [[[494, 165], 30, 1], [[588, 185], 30, 0.7], [[247, 98], 25, 0.8], [[1800, 300], 1.2, 0.4]]);
    strike(b, r, 0.9, 'bell', 98, 2.2, 0.5, 0.004); thud(b, 2.5, 70, 36, 0.5, 1); slosh(b, r, 2.5, 1.3, 1.2); gurgle(b, r, 34, 2.7, 5.2, 0.4);
  });
  def('spout', -13, 1.2, 4, 0.7, (b, r) => { thud(b, 0, 95, 45, 0.25, 0.9); slosh(b, r, 0, 0.8, 1.2); air(b, r, 0, 0.5, { a: 0.02, k: 8 }, [[[900, 2600], 0.9, 0.5]]); scatter(r, 14, 0.35, 1.1, 0.9, (t, a) => bubble(b, t, 700 + r() * 1200, 1.5, 0.04, a * 0.3)); });
  def('splash', -21, 0.8, 4, 0.6, (b, r) => { slosh(b, r, 0, 0.45, 1); scatter(r, 8, 0.15, 0.7, 1, (t, a) => bubble(b, t, 600 + r() * 900, 1.5, 0.05, a * 0.4)); });
  def('bubbles', -24, 1.5, 4, 0.8, (b, r) => gurgle(b, r, 26, 0, 1.4, 1));
  def('swell', -25, 1.8, 4, 1, (b, r) => air(b, r, 0, 1.7, [0, 0.3, 1, 0.5, 0], [[[180, 420, 200], 1.2, 1], [[700, 1400, 600], 1.2, 0.3]]));
  def('hymn', -21, 6, 2, 1, (b, r) => { let t = 0; for (const f of [220, 247, 233, 196]) { sisters(b, r, t, 1.7, f, [0, 0.7, 1, 0.6, 0], 0.8); t += 1.35; } });
  def('sigh', -21, 1.9, 3, 0.9, (b, r) => air(b, r, 0, 1.7, [0, 0.5, 1, 0.5, 0.15, 0], [[[650, 480, 330], 4, 1], [[1500, 1100], 6, 0.4], [2700, 4, 0.12]]));
  def('teeth', -21, 1.4, 3, 0.8, (b, r) => { for (let t = 0, g = 0.12; t < 1.2; t += g, g = Math.max(0.035, g * 0.9)) strike(b, r, t, 'bone', 1500 + r() * 900, 0.01, 0.5 + r() * 0.5); });
  // air of the level
  def('dripDeep', -31, 0.5, 6, 1, (b, r) => { const f = 330 + r() * 420; bubble(b, 0, f, 1.7, 0.12, 1); bubble(b, 0.15, f * 1.4, 1.4, 0.06, 0.3); });
  def('lap', -34, 2.4, 4, 0.8, (b, r) => air(b, r, 0, 2.2, [0, 0.8, 0.3, 1, 0.2, 0.4, 0], [[[300, 520, 280], 1.6, 1], [[1000, 1500, 900], 2, 0.25]]));
  def('sunkBell', -30, 8, 2, 1, (b, r, v) => { const f = v ? 87 : 73; strike(b, r, 0, 'bell', f, 2.4, 0.8, 0.09); strike(b, r, 2.9 + r() * 0.4, 'bell', f * 1.06, 1.8, 0.35, 0.09); });
  def('hullKnock', -32, 1.8, 3, 1, (b, r) => { for (let i = 0, t = 0; i < 3; i++, t += 0.45 + r() * 0.2) { strike(b, r, t, 'wood', 120 + r() * 25, 0.06, 0.9 - i * 0.2); thud(b, t, 85, 55, 0.15, 0.5); } });

  /* ---------- level 3: the kiln ---------- */
  deep = 3;
  const roar = (b, r, t, len, env, amp) => air(b, r, t, len, env, [[[110, 260, 130], 0.9, 1], [[420, 900, 380], 0.8, 0.5], [2400, 0.8, 0.12]], amp);
  const links = (b, r, n, t0, t1, amp) => scatter(r, n, t0, t1, 0.9, (t, a) => strike(b, r, t, 'iron', 520 + r() * 900, 0.028, a * amp));
  def('ashStep', -28, 0.3, 5, 0.4, (b, r) => { air(b, r, 0, 0.12, { a: 0.006, k: 32 }, [[900, 0.8, 0.8], [2600, 0.8, 0.5]]); thud(b, 0, 105, 60, 0.08, 0.6); crackle(b, r, 4, 0.02, 0.2, 0.3); });
  def('ashWake', -18, 1.4, 4, 0.6, (b, r) => {
    air(b, r, 0, 1.2, [0, 0.3, 0.6, 1, 0], [[[500, 750, 420], 3, 0.8], [[2100, 2700], 2, 0.4]]); crackle(b, r, 22, 0, 1.2, 0.6, 0.9);
    const q = 72 + r() * 16; bank(b, throat(r, 0.8, [q, q * 1.3, q], 1, 2, [0, 0.5, 1, 0]), 0.45, [[[480, 640, 400], 5, 0.7], [1400, 6, 0.4]]);
  });
  def('ashHit', -14, 0.4, 5, 0.3, (b, r) => { strike(b, r, 0, 'stone', 520 + r() * 200, 0.018, 0.8); air(b, r, 0, 0.2, { a: 0.002, k: 22 }, [[1500, 0.7, 0.7], [420, 1, 0.6]]); crackle(b, r, 10, 0.01, 0.3, 0.6); });
  def('ashDeath', -15, 1.7, 4, 0.5, (b, r) => { air(b, r, 0, 0.9, [0, 1, 0.6, 0.3, 0], [[[900, 300], 2, 0.8], [[3000, 1200], 1, 0.4]]); scatter(r, 12, 0.2, 1, 0.9, (t, a) => strike(b, r, t, 'stone', 380 + r() * 600, 0.014, a * 0.5)); thud(b, 0.6, 85, 48, 0.2, 0.7); air(b, r, 0.6, 1, { a: 0.02, k: 5 }, [[1700, 0.6, 0.45]]); });
  def('flare', -11, 1.5, 3, 0.7, (b, r) => { air(b, r, 0, 0.5, [0, 0.2, 0.5, 1, 0.2], [[[300, 1500], 2, 0.6]]); roar(b, r, 0.45, 0.95, [0, 1, 0.6, 0.3, 0], 1.2); crackle(b, r, 24, 0.45, 1.4, 0.7); });
  def('stokeStep', -23, 0.5, 4, 0.6, (b, r) => { thud(b, 0, 78, 42, 0.17, 1); air(b, r, 0, 0.1, { a: 0.004, k: 36 }, [[650, 0.9, 0.6]]); links(b, r, 3, 0.03, 0.3, 0.25); });
  def('stokeWake', -16, 1.8, 3, 0.8, (b, r) => {
    bank(b, slips(r, 0.9, [40, 90, 60], 0.6, [0, 0.8, 1, 0.5, 0], 0.4), 0, [[620, 14, 0.6], [1480, 18, 0.5], [2500, 14, 0.3]]);
    const q = 40 + r() * 7; bank(b, throat(r, 1.2, [q, q * 1.3, q * 0.8], 1, 0.9, [0, 0.4, 1, 0.8, 0]), 0.5, [[[230, 330, 210], 4, 1], [[540, 700, 480], 8, 0.6], [1500, 8, 0.2]]);
  });
  /* The hook is dragged back over the stone first: that is what one learns to listen for */
  def('stokeSweep', -13, 1.5, 4, 0.7, (b, r) => {
    bank(b, slips(r, 0.55, [70, 160], 0.7, [0, 0.6, 1, 0], 0.6), 0, [[900, 9, 0.6], [2100, 12, 0.5]]);
    air(b, r, 0.52, 0.45, [0, 0.5, 1, 0.3, 0], [[[180, 620, 220], 1.4, 1.2], [[900, 1700], 1.5, 0.25]]); links(b, r, 5, 0.7, 1.2, 0.3);
  });
  def('stokeHit', -13, 0.5, 5, 0.4, (b, r) => { thud(b, 0, 115, 52, 0.16, 1); strike(b, r, 0, 'iron', 420 + r() * 120, 0.05, 0.5); air(b, r, 0, 0.09, { a: 0.001, k: 55 }, [[800, 0.9, 0.7]]); });
  def('stokeDeath', -12, 2.4, 3, 0.7, (b, r) => {
    const q = 62 + r() * 8; bank(b, throat(r, 1.1, [q, q * 1.1, q * 0.6, q * 0.4], 1, 0.9, [0, 1, 0.8, 0.4, 0]), 0, [[[430, 330, 190], 4, 1], [[950, 600], 7, 0.5]]);
    thud(b, 0.95, 72, 34, 0.4, 1.3); strike(b, r, 1.02, 'iron', 300, 0.16, 0.7); links(b, r, 9, 1, 2, 0.4); air(b, r, 0.95, 0.9, { a: 0.01, k: 6 }, [[1300, 0.6, 0.35]]);
  });
  /* The kilnfather breathes like a furnace with the door open */
  def('kilnStep', -16, 0.9, 4, 0.9, (b, r) => { thud(b, 0, 62, 32, 0.32, 1.3); air(b, r, 0, 0.3, { a: 0.004, k: 16 }, [[[260, 120], 1, 0.8]]); links(b, r, 5, 0.04, 0.5, 0.25); });
  def('kilnRoar', -9, 3, 2, 1, (b, r) => {
    for (const q of [38, 43]) bank(b, throat(r, 2.6, [q, q * 1.5, q * 1.6, q * 1.1, q * 0.7], 1, 1, [0, 0.6, 1, 0.9, 0.5, 0]), 0, [[[230, 420, 330, 200], 3, 1], [[620, 900, 560], 5, 0.7], [1900, 4, 0.2]]);
    roar(b, r, 0.2, 2.6, [0, 0.5, 1, 0.8, 0.3, 0], 0.7);
  });
  def('kilnSwing', -13, 1.2, 4, 0.7, (b, r) => { const q = 50 + r() * 7; bank(b, throat(r, 0.55, [q, q * 1.4, q], 1, 0.9, [0, 0.5, 1, 0]), 0, [[[260, 400], 4, 0.8], [800, 6, 0.4]]); air(b, r, 0.42, 0.4, [0, 0.4, 1, 0], [[[140, 480, 160], 1.3, 1.3]]); });
  def('kilnSlam', -8, 2.3, 3, 1, (b, r) => { thud(b, 0, 70, 28, 0.6, 1.5); anvil(b, r, 0, 0.7); quake(b, r, 0.02, 1.9, 0.7); roar(b, r, 0.03, 0.8, [0, 1, 0.5, 0.2, 0], 0.8); crackle(b, r, 26, 0.05, 1.6, 0.6); });
  def('kilnHurt', -14, 0.7, 4, 0.5, (b, r) => { thud(b, 0, 100, 45, 0.18, 1); strike(b, r, 0, 'iron', 260 + r() * 60, 0.09, 0.6); crackle(b, r, 9, 0.02, 0.5, 0.5); });
  def('kilnDeath', -8, 5.5, 1, 1, (b, r) => {
    const q = 46; bank(b, throat(r, 2.4, [q, q * 1.5, q, q * 0.6, q * 0.4], 1, 1, [0, 1, 0.9, 0.6, 0.3, 0]), 0, [[[420, 500, 260, 170], 3, 1], [[950, 600], 6, 0.6]]);
    thud(b, 2, 66, 30, 0.5, 1.2); thud(b, 2.9, 58, 24, 0.8, 1.6); quake(b, r, 2.9, 2, 0.8); anvil(b, r, 2.95, 0.6); roar(b, r, 2.9, 2.4, [0, 1, 0.5, 0.25, 0.1, 0], 0.7);
  });
  def('chainThrow', -12, 1.3, 3, 0.7, (b, r) => { bank(b, slips(r, 0.5, [60, 120], 0.8, [0, 0.6, 1, 0], 0.3), 0, [[1100, 8, 0.6], [2700, 9, 0.5]]); air(b, r, 0.45, 0.35, [0, 1, 0.5, 0], [[[350, 900], 2, 0.6]]); links(b, r, 26, 0.45, 1.1, 0.7); });
  def('chainYank', -11, 0.8, 3, 0.6, (b, r) => { anvil(b, r, 0, 0.8); links(b, r, 14, 0.02, 0.5, 0.7); thud(b, 0.02, 110, 50, 0.2, 0.9); });
  def('bellows', -15, 2.2, 3, 0.8, (b, r) => { air(b, r, 0, 1.1, [0, 0.6, 1, 0], [[[320, 620], 2, 0.9], [1800, 1, 0.2]]); roar(b, r, 1.05, 1.1, [0, 1, 0.5, 0], 1.1); });
  def('ventDraw', -20, 1.2, 3, 0.7, (b, r) => { air(b, r, 0, 1.1, [0, 0.2, 0.5, 1, 0], [[[250, 1100], 3, 1], [[1500, 3000], 3, 0.3]]); crackle(b, r, 8, 0.2, 1.1, 0.4, 0.7); });
  def('ventFire', -13, 1.2, 4, 0.7, (b, r) => { thud(b, 0, 85, 42, 0.22, 0.8); roar(b, r, 0, 1.1, [0, 1, 0.7, 0.35, 0], 1.2); crackle(b, r, 16, 0, 0.9, 0.5); });
  def('hotIron', -19, 1.6, 3, 0.8, (b, r) => air(b, r, 0, 1.5, [0, 0.4, 1, 0.8, 0], [[[900, 1650, 1500], 30, 0.8], [[2400, 3300], 20, 0.3], [3800, 1, 0.12]]));
  def('forgeBlow', -17, 1.6, 3, 1, (b, r) => { anvil(b, r, 0, 1); strike(b, r, 0, 'iron', 410, 0.3, 0.5); thud(b, 0, 90, 45, 0.2, 0.8); });
  def('cage', -20, 1.8, 3, 0.9, (b, r) => { for (let i = 0, t = 0; i < 4; i++, t += 0.24 + r() * 0.14) { strike(b, r, t, 'iron', 240 + r() * 60, 0.09, 0.9 - i * 0.15); links(b, r, 4, t, t + 0.2, 0.3); } });
  def('doorBlow', -8, 4, 1, 1, (b, r) => { for (const [t, a] of [[0, 1], [1, 0.9], [2.1, 1.2]]) { thud(b, t, 60, 27, 0.6, 1.4 * a); strike(b, r, t, 'iron', 88, 0.4, 0.8 * a); air(b, r, t, 0.5, { a: 0.003, k: 9 }, [[[240, 90], 1, 0.8 * a]]); } });
  def('emberFall', -23, 1, 4, 0.5, (b, r) => { crackle(b, r, 26, 0, 0.9, 1, 1); air(b, r, 0, 0.7, [0, 1, 0.3, 0], [[1500, 0.7, 0.2]]); });
  // air of the level
  def('farForge', -31, 2.6, 3, 1, (b, r) => { for (let i = 0, t = 0; i < 2 + (r() < 0.5 ? 1 : 0); i++, t += 0.75 + r() * 0.1) { strike(b, r, t, 'iron', 390, 0.24, 0.9 - i * 0.15, 0.003); thud(b, t, 75, 45, 0.2, 0.5); } });
  def('ironGroan', -31, 3, 3, 1, (b, r) => bank(b, slips(r, 2.6, [14, 30, 22, 12], 0.35, [0, 0.6, 1, 0.5, 0.7, 0], 0.08), 0, [[[150, 170, 140], 18, 1], [410, 24, 0.7], [930, 24, 0.3]]));
  def('furnace', -31, 4.5, 3, 1, (b, r) => { air(b, r, 0, 1.9, [0, 0.5, 1, 0.2, 0], [[[220, 380], 2, 0.6], [1200, 1, 0.1]]); roar(b, r, 1.9, 2.4, [0, 1, 0.8, 0.4, 0.15, 0], 0.9); });
  def('slag', -32, 1.4, 4, 0.8, (b, r) => { crackle(b, r, 9, 0, 1, 0.7, 0.9); scatter(r, 4, 0, 1.1, 1, (t, a) => strike(b, r, t, 'stone', 700 + r() * 900, 0.012, a * 0.5)); });

  /* ---------- who sounds like what ---------- */
  const swing = (name, more) => (f, blow) => { if (!blow || !more || !more[blow]) play(name, p(f)); else more[blow](f); };
  const chief = (o) => (f, phase) => {
    if (phase === 'wake') play(o.wake, p(f, 1.3)); else if (phase === 'rage') { duck(20, 1.4, 0.05, 0.8); play(o.rage, p(f, 1.3)); }
    else if (phase === 'dead') { duck(30, 3, 0.1, 2.5); play(o.dead, p(f, 1.3)); }
    if (VM.music.boss) VM.music.boss(phase);
  };
  const none = () => {};
  VM.voices = {
    drowned: { step: 'dropStep', wake: 'drownWake', hurt: 'soddenHit', die: 'drownDeath', attack: swing('drownSwing'), boss: none },
    wretch: { step: 'wretchStep', wake: 'wretchWake', hurt: 'fleshHit', die: 'wretchDeath', attack: swing('wretchBite'), boss: none },
    abbess: {
      hurt: 'abbessHurt', die: 'abbessHurt', boss: chief({ wake: 'abbessWake', rage: 'abbessScream', dead: 'abbessDeath' }), // no steps: she never touches the floor
      attack: swing('abbessCast', { call: f => play('abbessCall', p(f, 1.1)), scream: f => { duck(10, 0.7, 0.1, 0.4); play('abbessScream', p(f, 1.1)); }, ring: f => play('abbessCall', p(f)), sink: f => { play('bubbles', p(f, 1.5)); play('swell', p(f, 1.5)); } })
    },
    ashen: { step: 'ashStep', wake: 'ashWake', hurt: 'ashHit', die: 'ashDeath', attack: swing('swish'), boss: none },
    stoker: { step: 'stokeStep', wake: 'stokeWake', hurt: 'stokeHit', die: 'stokeDeath', attack: swing('stokeSweep'), boss: none },
    kilnfather: {
      step: 'kilnStep', hurt: 'kilnHurt', die: 'kilnHurt', boss: chief({ wake: 'kilnRoar', rage: 'kilnRoar', dead: 'kilnDeath' }),
      attack: swing('kilnSwing', { slam: f => play('kilnSwing', p(f, 1.2)), chain: f => play('chainThrow', p(f, 1.2)), stoke: f => play('bellows', p(f, 1.2)) })
    }
  };
  const SCARE = { flare: 'flare', bubble: 'bubbles', whistle: 'hotIron', draw: 'ventDraw', vent: 'ventFire', hands: 'splash', float: 'swell', skulls: 'teeth', sing: 'hymn', tide: 'swell', sigh: 'sigh', breath: 'bellows', ashmen: 'ashWake', rattle: 'cage', hammer: 'forgeBlow', cinders: 'emberFall', chain: 'chainThrow', yank: 'chainYank', door: 'doorBlow' };
  VM.on('scare', e => { const n = SCARE[e.k]; if (!n) return; if (e.k === 'sing' || e.k === 'hands' || e.k === 'ashmen') duck(40, 0.7, 0.04, 1); play(n, p(e, e.k === 'door' ? 1.4 : 1)); });
  const BURST = { splash: 'splash', spout: 'spout', foul: 'bubbles', vent: 'ventFire', flare: 'flare' };
  VM.on('burst', e => { if (BURST[e.k]) play(BURST[e.k], p(e)); else if (e.k === 'slam' && VM.world && VM.world.level === 3) play('kilnSlam', p(e)); });

  /* ---------- the air of each level, used by music.js ---------- */
  VM.beds = {
    2: m => { // standing water under a low roof, and bells that hang where nobody rings them
      m.drift('lowpass', 150, 0.7, -37, -32, 7, 0.12, 0); m.drift('bandpass', 420, 1.1, -47, -37, 6, 0.4, 1); m.drift('bandpass', 1250, 2.5, -62, -50, 5, 0.3, 1);
      m.some('drip', 0.8, 4, () => ({ vol: m.rand(0.3, 1.2), pan: m.rand(-0.85, 0.85), lp: m.rand(2500, 9000), wet: m.rand(1, 2), rate: m.rand(0.75, 1.3) }));
      m.some('dripDeep', 3, 12, () => ({ vol: m.rand(0.4, 1.1), pan: m.rand(-0.85, 0.85), wet: 2, rate: m.rand(0.8, 1.2) }));
      m.some('lap', 7, 22, () => ({ vol: m.rand(0.4, 1), pan: m.rand(-0.8, 0.8), lp: 2600, wet: 1.4 }));
      m.some('sunkBell', 45, 120, () => ({ vol: m.rand(0.5, 1), pan: m.rand(-0.6, 0.6), lp: 800, wet: 2 }), m.rand(14, 30));
      m.some('hullKnock', 50, 140, () => ({ vol: m.rand(0.5, 1), pan: m.pick([-0.7, 0.7]), lp: 1200, wet: 1.8 }));
      m.some('swell', 40, 110, () => ({ vol: m.rand(0.3, 0.7), pan: m.pick([-0.7, 0.7]), lp: 1500, wet: 1.8 }));
      m.some('breathing', 90, 220, () => ({ vol: m.rand(0.4, 0.8), pan: m.pick([-0.7, 0.7]), lp: 800, wet: 1.8 }), m.rand(50, 100));
    },
    3: m => { // the whole level breathes with the furnaces
      m.drift('lowpass', 95, 0.8, -33, -28, 4, 0.15, 0); m.drift('bandpass', 230, 0.9, -42, -33, 4, 0.35, 0); m.drift('bandpass', 720, 0.8, -52, -43, 3, 0.3, 1);
      m.some('ember', 0.25, 2.2, () => ({ vol: Math.pow(Math.random(), 2) * 0.8 + 0.1, pan: m.rand(-0.8, 0.8), wet: 0.8 }));
      m.some('furnace', 9, 24, () => ({ vol: m.rand(0.5, 1.1), pan: m.rand(-0.7, 0.7), lp: 1500, wet: 1.6 }), 4);
      m.some('farForge', 35, 100, () => ({ vol: m.rand(0.4, 1), pan: m.rand(-0.7, 0.7), lp: 1300, wet: 2 }), m.rand(12, 25));
      m.some('ironGroan', 30, 85, () => ({ vol: m.rand(0.4, 1), pan: m.pick([-0.8, 0.8]), lp: 1600, wet: 1.8 }));
      m.some('chain', 40, 110, () => ({ vol: m.rand(0.4, 0.9), pan: m.pick([-0.8, 0.8]), lp: 2200, wet: 1.8 }));
      m.some('slag', 14, 45, () => ({ vol: m.rand(0.4, 1), pan: m.rand(-0.85, 0.85), lp: 3500, wet: 1.4 }));
    }
  };
})();
