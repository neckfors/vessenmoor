/* Vessenmoor - ambience and music. Load after js/sound.js, which owns the audio context and calls in here.
 * Wind and fire are one noise loop through wandering filters. The players: a plucked double string, a low bow,
 * a reed that is mostly breath, and a slack skin drum. */
(function () {
  'use strict';
  const VM = window.VM;
  let A = null, cur = null, noise = null, strings = {}, bows = {}, reeds = {}, skins = [];
  const rand = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* Eight seconds of stereo pink noise whose end runs into its start */
  function makeNoise() {
    const n = A.SR * 8, x = A.SR >> 1, a = A.ac.createBuffer(2, n, A.SR);
    for (let c = 0; c < 2; c++) {
      const d = a.getChannelData(c), r = VM.rng(5 + c), t = new Float32Array(n + x); let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n + x; i++) { const w = r() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; t[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; }
      for (let i = 0; i < n; i++) { const u = i / x; d[i] = i < x ? t[i] * Math.sqrt(u) + t[n + i] * Math.sqrt(1 - u) : t[i]; }
    }
    return a;
  }
  /* One note: two strings a hair apart, over a small wooden body */
  function stringOf(m) {
    if (strings[m]) return strings[m];
    const len = m < 50 ? 5.5 : 4.2, b = new Float32Array(Math.floor(len * A.SR)), r = VM.rng(m * 131), f = hz(m), T = m < 50 ? 6.5 : 4.6 - (m - 50) * 0.08;
    A.pluck(b, r, 0, f, T, 0.7, m < 50 ? 0.3 : 0.42); A.pluck(b, r, 0.009, f * 1.0016, T * 0.8, 0.45, 0.3);
    const dry = b.slice(); A.bank(b, dry, 0, [[118, 3, 0.18], [236, 4, 0.16], [430, 4, 0.1], [910, 3, 0.05]]);
    return (strings[m] = A.wrap(A.finish(b, true)));
  }
  /* A wooden reed blown so softly that the air is louder than the tone. It starts flat and sinks as the lungs empty */
  function reedOf(m) {
    if (reeds[m]) return reeds[m];
    const len = 5.2, n = Math.floor(len * A.SR), b = new Float32Array(n), x = new Float32Array(n), r = VM.rng(m * 53), f = hz(m); let sway = 0;
    for (let i = 0; i < n; i++) { const u = i / n; if ((i & 255) === 0) sway += (r() - 0.5 - sway) * 0.06; x[i] = (r() * 2 - 1) * Math.min(1, u / 0.22) * Math.pow(1 - u, 1.3) * (1 + sway * 1.6); }
    const bend = k => [f * k * 0.982, f * k, f * k * 1.002, f * k, f * k * 0.991];
    A.bank(b, x, 0, [[bend(1), 70, 1], [bend(2), 60, 0.32], [bend(3), 55, 0.2], [bend(5), 40, 0.05], [[700, 1100, 800], 1.2, 0.07], [2600, 0.8, 0.035]]);
    return (reeds[m] = A.wrap(A.finish(b, true)));
  }
  function skinOf(v) {
    if (skins[v]) return skins[v];
    const n = Math.floor(1.3 * A.SR), b = new Float32Array(n), x = new Float32Array(n), r = VM.rng(400 + v); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / A.SR; ph += A.TAU * (43 + 30 * Math.exp(-t * 16) + v) / A.SR; b[i] = Math.sin(ph) * Math.min(1, t / 0.004) * Math.exp(-t * 5.2); x[i] = (r() * 2 - 1) * Math.min(1, t / 0.002) * Math.exp(-t * 42); }
    A.bank(b, x, 0, [[185, 2, 0.5], [430, 1.5, 0.22], [1500, 1, 0.04]]);
    return (skins[v] = A.wrap(A.finish(b)));
  }
  /* Bowed low string as a seamless loop: every partial and every wobble fits the loop a whole number of times */
  function bowOf(m) {
    if (bows[m]) return bows[m];
    const rate = 16000, L = 8, n = rate * L, buf = A.ac.createBuffer(1, n, rate), d = buf.getChannelData(0), r = VM.rng(m * 77), f = hz(m);
    const part = h => {
      const fr = f * h, body = 0.5 + 1.4 * Math.exp(-Math.pow((fr - 240) / 130, 2)) + 0.8 * Math.exp(-Math.pow((fr - 520) / 160, 2)), amp = 0.07 * body / Math.pow(h, 0.9) * Math.exp(-fr / 1500);
      for (let s = 0; s < 2; s++) {
        const w = A.TAU * (Math.round(fr * L) + s * (1 + (h >> 2))) / n, l = A.TAU * (1 + Math.floor(r() * 5)) / n, p0 = r() * 7, p1 = r() * 7;
        const cw = 2 * Math.cos(w), cl = 2 * Math.cos(l); let a1 = Math.sin(p0 - w), a2 = Math.sin(p0 - 2 * w), l1 = Math.sin(p1 - l), l2 = Math.sin(p1 - 2 * l);
        for (let i = 0; i < n; i++) { const y = cw * a1 - a2, q = cl * l1 - l2; a2 = a1; a1 = y; l2 = l1; l1 = q; d[i] += y * amp * (0.62 + 0.38 * q); }
      }
    };
    for (let h = 1; h <= 18; h++) if (A.offline) part(h); else A.later(() => part(h));
    return (bows[m] = buf);
  }

  /* ---------- parts of a place ---------- */
  const loop = (buf, rate, to) => { const s = A.ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(A.ac.currentTime, Math.random() * 7); cur.srcs.push(s); return s; };
  /* A band of noise whose level drifts between lo and hi (dB). The tone rises with it, as wind does */
  function drift(type, f, q, lo, hi, slow, sway, group) {
    const flt = A.ac.createBiquadFilter(), g = A.gain(A.dB(lo), cur.amb); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    loop(noise, rand(0.8, 1.1), flt); flt.connect(g); cur.drifts.push({ flt, g, f, lo, hi, slow, sway, group, next: A.ac.currentTime });
  }
  function bow(m, group) {
    const g = A.gain(0, cur.mus), v = A.ac.createBiquadFilter(); v.type = 'lowpass'; v.frequency.value = 700; v.connect(g); loop(bowOf(m), 1, v);
    const hair = A.ac.createBiquadFilter(), hg = A.gain(0.05, v); hair.type = 'bandpass'; hair.frequency.value = hz(m) * 6; hair.Q.value = 3; loop(noise, 1, hair); hair.connect(hg);
    cur.bows.push({ g, v, group, next: 0 }); g.connect(cur.musWet);
  }
  const some = (name, lo, hi, opt, first) => cur.events.push({ name, lo, hi, opt, next: A.ac.currentTime + (first === undefined ? rand(lo * 0.4, hi) : first) });

  const BED = { camp: 4.8, village: 7, crypt: 2.6 }; // brings each bed to about -36 dB
  const BUILD = {
    camp() {
      drift('bandpass', 170, 0.7, -35, -31, 0.8, 0.15, 0); drift('bandpass', 620, 0.6, -42, -37, 0.35, 0.2, 1); // the fire breathing
      drift('bandpass', 300, 0.8, -45, -35, 5, 0.5, 2); drift('bandpass', 760, 4, -58, -46, 6, 0.35, 2);
      some('ember', 0.05, 0.7, () => ({ vol: Math.pow(Math.random(), 2) * 1.3 + 0.15, pan: rand(-0.25, 0.25) }), 0.3);
      some('creak', 50, 120, () => ({ vol: 0.3, pan: rand(-0.7, 0.7), lp: 1400, rate: 0.8 }));
      bow(38, 'camp'); cur.song = campSong; cur.songAt = A.ac.currentTime + 2.5;
    },
    village() {
      drift('bandpass', 210, 0.7, -41, -30, 5, 0.45, 2); drift('bandpass', 520, 2.2, -52, -37, 5, 0.4, 2); drift('bandpass', 930, 7, -64, -49, 6, 0.25, 2);
      drift('highpass', 2600, 0.5, -58, -44, 4, 0.1, 2); // reeds answer the same gusts
      some('dog', 110, 300, () => ({ vol: 0.7, pan: rand(-0.8, 0.8), lp: 1300, wet: 1.5 }));
      some('creak', 28, 80, () => ({ vol: rand(0.4, 0.9), pan: rand(-0.6, 0.6), lp: 2600, rate: rand(0.75, 1.1) }));
      cur.song = villageSong; cur.songAt = A.ac.currentTime + rand(5, 9);
    },
    crypt() {
      const bed = VM.beds && VM.beds[(VM.world && VM.world.level) || 1]; // the lower levels bring their own air (sound2.js)
      if (bed) { bed({ drift, some, rand, pick }); cur.song = cryptSong; cur.songAt = A.ac.currentTime + rand(14, 26); bow(33, 'low'); bow(38, 'fear'); bow(39, 'dread'); bow(45, 'dread2'); return; }
      drift('lowpass', 125, 0.7, -36, -32, 7, 0.1, 0); drift('bandpass', 63, 6, -46, -39, 9, 0.05, 1); drift('bandpass', 340, 1, -45, -37, 8, 0.4, 2);
      some('drip', 2.5, 11, () => ({ vol: rand(0.3, 1.1), pan: rand(-0.85, 0.85), lp: rand(2500, 9000), wet: rand(1, 2), rate: rand(0.8, 1.25) }));
      some('settle', 35, 95, () => ({ vol: rand(0.5, 1.1), pan: rand(-0.8, 0.8), lp: 1200, wet: 1.6 }));
      some('scratch', 70, 190, () => ({ vol: rand(0.4, 0.8), pan: pick([-0.8, 0.8]), lp: 2400, wet: 1.8 }));
      some('chain', 110, 260, () => ({ vol: rand(0.4, 0.8), pan: pick([-0.8, 0.8]), lp: 1900, wet: 1.8 }));
      some('farBell', 150, 330, () => ({ vol: rand(0.5, 1), pan: rand(-0.4, 0.4), lp: 900, wet: 2 }), rand(50, 120));
      some('breathing', 75, 200, () => ({ vol: rand(0.45, 0.9), pan: pick([-0.7, 0.7]), lp: 900, wet: 1.6 }), rand(30, 80));
      some('rubble', 45, 130, () => ({ vol: rand(0.4, 0.9), pan: rand(-0.85, 0.85), lp: 2200, wet: 1.8 }));
      cur.song = cryptSong; cur.songAt = A.ac.currentTime + rand(9, 16);
      bow(33, 'low'); bow(38, 'fear'); bow(39, 'dread'); bow(45, 'dread2');
    }
  };

  /* ---------- songs: they only fill cur.notes with {t, m, v}, tick() plays them ---------- */
  const note = (t, m, v) => cur.notes.push({ t: t + rand(-0.018, 0.022), m, v });
  /* Camp: a hand that has nothing to do. Steps around D with a flat second, no beat, no plan */
  const SCALE = [50, 51, 53, 55, 57, 58, 60, 62, 63, 65];
  function campSong(t) {
    if (Math.random() < 0.8) note(t, pick([38, 38, 45]), 0.5);
    let k = cur.deg === undefined ? 4 : cur.deg; t += rand(0.7, 1.6);
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      k = VM.clamp(k + pick([-1, -1, -1, 1, 1, -2, 2, 3, -3]), 0, SCALE.length - 1);
      note(t, SCALE[k], rand(0.4, 0.72)); if (Math.random() < 0.16) note(t + 0.07, SCALE[Math.max(0, k - 2)], 0.3);
      t += pick([0.75, 1.1, 1.1, 1.6, 2.3]) * rand(0.93, 1.1);
    }
    if (Math.random() < 0.55) { note(t, 51, 0.4); t += rand(0.9, 1.3); note(t, 50, 0.5); k = 0; } // home by the half step
    cur.deg = k; return t + rand(4, 11);
  }
  /* Crypt, when nothing hunts: one breath, a long wait, another. Now and then the string answers from below */
  const LOW = [50, 51, 53, 55, 57, 58];
  function cryptSong(t) {
    let k = pick([2, 3, 4]); const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) { cur.notes.push({ t, m: LOW[k], v: rand(0.5, 0.75), reed: true }); if (Math.random() < 0.3) note(t + rand(1.4, 2), 38, 0.34); k = VM.clamp(k + pick([-2, -1, -1, 1]), 0, 5); t += rand(3.1, 4.6); }
    if (Math.random() < 0.6) { cur.notes.push({ t, m: 50, v: 0.6, reed: true }); note(t + 0.3, 38, 0.4); }
    return t + rand(16, 40);
  }
  /* Village: a theme in three. [note, beats], 0 = rest */
  const T1 = [[57, 2], [62, 1], [65, 1.5], [64, 0.5], [60, 1], [62, 2], [57, 1], [55, 3], [58, 2], [60, 1], [57, 1], [55, 1], [53, 1], [52, 2], [57, 1], [50, 3]];
  const T2 = [[65, 2], [67, 1], [69, 1.5], [67, 0.5], [64, 1], [65, 1], [62, 1], [58, 1], [60, 3], [58, 1.5], [57, 0.5], [55, 1], [57, 2], [52, 1], [50, 3]];
  const B1 = [38, 45, 38, 43, 43, 41, 45, 38], B2 = [38, 45, 46, 41, 43, 45, 38];
  function phrase(t, tune, bass, beat, how) {
    let at = 0; const total = tune.reduce((s, x) => s + x[1], 0), stop = how.part || 1;
    const when = b => t + b * beat * (1 + 0.05 * Math.pow(b / total, 3)); // leans back at the end
    for (const [m, len] of tune) {
      if (at / total >= stop) break;
      if (how.grace && len >= 2 && Math.random() < 0.6) note(when(at) - 0.09, m + (m === 57 || m === 64 || m === 52 ? 1 : 2), 0.28);
      if (Math.random() > (how.lose || 0)) note(when(at), m + (how.shift || 0), (at % 3 === 0 ? 0.72 : 0.56) * rand(0.88, 1.08)); at += len;
    }
    bass.forEach((m, i) => {
      if (i * 3 / total >= stop) return;
      if (!how.bare || i % 2 === 0) note(when(i * 3), m, 0.5);
      if (how.full) { note(when(i * 3 + 1), m + 12, 0.24); note(when(i * 3 + 2), m + (m === 45 ? 10 : m === 41 || m === 46 ? 16 : 15), 0.22); }
    });
    return when(Math.min(total, Math.ceil(total * stop)));
  }
  function villageSong(t) {
    const v = cur.turn = cur.turn === undefined ? 0 : (cur.turn + 1 + (Math.random() < 0.35 ? 1 : 0)) % 3;
    if (v !== 1) [[0, 50], [5.6, 45], [11, 50]].forEach(q => cur.notes.push({ t: t + q[0] + rand(0, 0.3), m: q[1], v: 0.42, reed: true })); // someone hums along, far back
    if (v === 0) { t = phrase(t, T1, B1, 0.92, { bare: true }); t = phrase(t + 0.6, T2, B2, 0.94, {}); }
    else if (v === 1) { t = phrase(t, T1, B1, 0.86, { grace: true, full: true }); t = phrase(t + 0.3, T2, B2, 0.88, { grace: true, full: true }); t = phrase(t + 1.2, T1, B1, 1, { bare: true, part: 0.5 }); note(t + 0.4, 50, 0.4); note(t + 0.46, 38, 0.4); }
    else t = phrase(t, pick([T1, T2]), pick([B1, B2]).slice(0, 1), 1.12, { shift: -12, lose: 0.14, part: pick([0.6, 1]) });
    return t + rand(38, 85);
  }
  function playNote(o) {
    const buf = o.reed ? reedOf(o.m) : o.skin !== undefined ? skinOf(o.skin) : stringOf(o.m);
    const s = A.ac.createBufferSource(), f = A.ac.createBiquadFilter(), g = A.gain(A.dB(o.reed ? -23 : o.skin !== undefined ? -14 : -18) * o.v, cur.mus);
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 700 + 4200 * o.v; f.Q.value = 0.3; // softer means darker
    s.connect(f); f.connect(g); g.connect(cur.musWet); s.onended = () => { g.disconnect(); }; s.start(Math.max(A.ac.currentTime, o.t));
  }

  /* ---------- danger in the crypt: 0 calm, 1 something is near, 2 fight, 3 the Sexton ---------- */
  function mood(now) {
    let n = 0, near = 0, boss = 0; const h = VM.hero, foes = VM.world && VM.world.foes;
    if (h && foes && h.state !== 'dead') for (let i = 0; i < foes.length; i++) {
      const f = foes[i], far = Math.abs(f.x - h.x) + Math.abs(f.y - h.y); if (far > 26 || f.state === 'dead' || !(f.life > 0)) continue;
      if (f.alert) { n++; if (VM.bosses && VM.bosses[f.champ]) boss = 1; } else if (far < 15) near++;
    }
    const seen = boss ? 3 : n ? 2 : near ? 1 : 0;
    if (seen >= cur.danger) { cur.danger = seen; cur.since = now; } else if (now - cur.since > (cur.danger > 1 ? 3.5 : 6)) { if (cur.danger > 1) cur.songAt = now + rand(14, 30); cur.danger = seen; cur.since = now; } // the music believes it later than the hero does
    const d = cur.danger, key = d * 10 + Math.min(8, n); if (key === cur.key) return;
    const up = key > cur.key; cur.key = key; const m = Math.min(6, n);
    const want = { low: d === 0 ? -90 : d === 1 ? -31 : -25 + m * 0.7, fear: d > 2 || (d === 2 && n > 1) ? -29 + m * 0.8 : -90, dread: d > 2 || (d === 2 && n > 3) ? -31 + m * 0.6 : -90, dread2: d > 2 ? -29 : -90 };
    for (const b of cur.bows) { const db = want[b.group]; b.g.gain.setTargetAtTime(db < -80 ? 0 : A.dB(db), now, up ? (d === 1 ? 3 : 1.3) : 2.2); b.v.frequency.setTargetAtTime(d === 1 ? 300 : 420 + 130 * m, now, 2); }
    if (d > 1) cur.notes = cur.notes.filter(o => o.skin !== undefined || o.t < now + 0.5); // the reed stops where it is
  }
  /* The drum of a fight. A bar is always finished, and a hand never lands twice in the same place */
  const BARS = [[[0, 1], [1.5, 0.45], [2, 0.7]], [[0, 1], [2.5, 0.4], [3, 0.6]], [[0, 1], [1, 0.35], [2, 0.75], [3.5, 0.4]]];
  function drum(now, until) {
    if (cur.danger < 2) { cur.bar = 0; return; }
    if (!cur.bar) cur.bar = now + 0.5;
    while (cur.bar < until) {
      const boss = cur.danger > 2, beat = cur.rage ? 0.44 : boss ? 0.6 : 0.56, v = boss ? 0.95 : 0.4 + Math.min(5, cur.key % 10) * 0.08;
      for (const [b, a] of pick(BARS)) cur.notes.push({ t: cur.bar + b * beat + rand(-0.012, 0.02), skin: Math.floor(Math.random() * 4), v: v * a * rand(0.85, 1.1) });
      if (boss || Math.random() < 0.6) note(cur.bar, boss ? pick([38, 38, 39]) : 38, 0.5);
      if (boss && Math.random() < 0.5) note(cur.bar + beat * 2, pick([45, 46, 44]), 0.42);
      cur.bar += beat * 4; cur.notes.sort((a, b) => a.t - b.t);
    }
  }
  /* What the sound of the Sexton asks of the music */
  function boss(phase) {
    if (!cur || cur.name !== 'crypt') return; const now = A.ac.currentTime;
    if (phase === 'rage') { cur.rage = true; cur.bar = now + 1.3; cur.notes = []; }
    if (phase === 'dead') {
      cur.rage = false; cur.danger = 0; cur.key = -1; cur.bar = 0; cur.songAt = now + 45; cur.notes = [[9, 38, 0.5], [9.05, 45, 0.4], [12.6, 53, 0.3], [16.4, 50, 0.45]].map(q => ({ t: now + q[0], m: q[1], v: q[2] }));
      [[9.2, 50, 0.7], [13, 53, 0.6], [16.6, 50, 0.7]].forEach(q => cur.notes.push({ t: now + q[0], m: q[1], v: q[2], reed: true })); cur.notes.sort((a, b) => a.t - b.t);
    }
  }

  /* Called a few times a second; puts everything due before `until` on the audio clock */
  function tick(now, until) {
    if (!A || !cur) return;
    for (const d of cur.drifts) while (d.next < until) {
      const g = cur.gusts[d.group] || (cur.gusts[d.group] = { t: -1, v: 0 });
      if (g.t < d.next - 0.001) { g.t = d.next + d.slow * rand(0.7, 1.6); g.v = Math.pow(Math.random(), 1.4); g.from = d.next; }
      d.g.gain.setTargetAtTime(A.dB(d.lo + (d.hi - d.lo) * g.v), d.next, d.slow * 0.4);
      d.flt.frequency.setTargetAtTime(d.f * (1 + d.sway * (g.v - 0.4)), d.next, d.slow * 0.45);
      d.next = Math.max(g.t, d.next + 0.1);
    }
    for (const e of cur.events) while (e.next < until) { const o = e.opt(); o.when = Math.max(now, e.next) + 0.001; o.amb = true; A.play(e.name, o); e.next = Math.max(now, e.next) + rand(e.lo, e.hi); }
    if (cur.name === 'crypt') { mood(now); drum(now, until); if (cur.danger > 1) cur.songAt = Math.max(cur.songAt, until + 1); }
    if (cur.name === 'camp') { const b = cur.bows[0]; while (b.next < until) { b.g.gain.setTargetAtTime(A.dB(rand(-33, -28)), Math.max(now, b.next), 4); b.next = Math.max(now, b.next) + rand(8, 15); } }
    if (cur.song && cur.songAt < until) { cur.songAt = cur.song(Math.max(now + 0.1, cur.songAt)); cur.notes.sort((a, b) => a.t - b.t); }
    while (cur.notes.length && cur.notes[0].t < until) playNote(cur.notes.shift());
  }

  function place(name) {
    if (!A) return;
    const t = A.ac.currentTime, old = cur;
    if (old) {
      old.amb.gain.setTargetAtTime(0, t, 0.9); old.mus.gain.setTargetAtTime(0, t, 0.7); old.musWet.gain.setTargetAtTime(0, t, 0.7);
      old.srcs.forEach(s => s.stop(t + 6)); setTimeout(() => { old.amb.disconnect(); old.mus.disconnect(); old.musWet.disconnect(); }, 7000);
    }
    cur = null; if (!BUILD[name]) return;
    noise = noise || makeNoise();
    cur = { name, amb: A.gain(0, A.master), mus: A.gain(1, A.bus), musWet: A.gain(name === 'crypt' ? 0.35 : 0.5, A.send), srcs: [], drifts: [], events: [], bows: [], notes: [], gusts: {}, danger: 0, since: 0, key: -1, bar: 0, rage: false };
    cur.amb.gain.setTargetAtTime(BED[name], t, A.offline ? 0.01 : 1.2);
    BUILD[name]();
    if (!A.offline && name !== 'crypt') [38, 45, 50, 51, 53, 55, 57, 58, 60, 62, 63, 64, 65, 67, 69, 41, 43, 46, 52].forEach(m => A.later(() => stringOf(m)));
    if (!A.offline) { (name === 'crypt' ? LOW : [45, 50]).forEach(m => A.later(() => reedOf(m))); if (name === 'crypt') { [0, 1, 2, 3].forEach(v => A.later(() => skinOf(v))); [38, 39, 44, 45, 46, 50, 53].forEach(m => A.later(() => stringOf(m))); } }
  }
  VM.music = { boot(api) { A = api; cur = null; noise = null; strings = {}; bows = {}; reeds = {}; skins = []; }, place, tick, boss, lab: { get cur() { return cur; }, reedOf, skinOf, stringOf, bowOf, BUILD, T1, T2 } };
})();
