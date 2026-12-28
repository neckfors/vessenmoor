/* Vessenmoor - sound effects. No files: every effect is calculated once into a small buffer
 * (struck modes, filtered noise, stick-slip, a rough throat model) and then played back like a recording.
 * Buffers are made in idle time, several versions of each. js/music.js adds ambience and music. */
(function () {
  'use strict';
  const VM = window.VM = window.VM || {};
  const SR = 32000, TAU = Math.PI * 2, BASE_DB = 0;
  const dB = v => Math.pow(10, v / 20);

  /* ---------- building blocks ---------- */
  /* p is a number, or evenly spaced points read at u = 0..1 */
  const at = (p, u) => {
    if (typeof p === 'number') return p;
    const k = u * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k));
    return p[i] + (p[i + 1] - p[i]) * (k - i);
  };
  /* env: {a, k} = attack seconds and decay rate, or an array of points */
  const envAt = (e, t, u) => Array.isArray(e) ? at(e, u) : t < e.a ? t / e.a : Math.exp(-(t - e.a) * e.k);

  const hiss = (r, len, env) => {
    const n = Math.floor(len * SR), x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = (r() * 2 - 1) * envAt(env, i / SR, i / n);
    return x;
  };
  /* Things that stick and slip: hinges, iron dragged on stone */
  const slips = (r, len, rate, jitter, env, grit) => {
    const n = Math.floor(len * SR), x = new Float32Array(n);
    let next = 0, hold = 0;
    for (let i = 0; i < n; i++) {
      const e = envAt(env, i / SR, i / n);
      if (i >= next) { hold = 0.4 + r() * 0.6; x[i] += hold * 9 * e; next = i + SR / at(rate, i / n) * (1 + (r() - 0.5) * jitter); }
      x[i] += (r() * 2 - 1) * grit * e * hold; hold *= 0.997;
    }
    return x;
  };
  /* Air pulses from a throat. growl makes every other pulse uneven, breath adds noise in time with them */
  const throat = (r, len, pitch, growl, breath, env) => {
    const n = Math.floor(len * SR), x = new Float32Array(n);
    let ph = 0, amp = 1, f = 1, y = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      ph += at(pitch, u) * f / SR;
      if (ph >= 1) { ph -= 1; amp = 1 - growl * r() * 0.9; f = 1 + (r() - 0.5) * (0.04 + growl * 0.35); }
      const open = ph < 0.6 ? Math.sin(Math.PI * ph / 0.6) : 0, pulse = open * open * (ph < 0.42 ? 1 : 0.7);
      y += (pulse * amp - y) * 0.55;
      x[i] = ((y - 0.28) * 1.6 + (r() * 2 - 1) * breath * (0.25 + pulse)) * envAt(env, i / SR, u);
    }
    return x;
  };
  /* Runs x through parallel band-passes [freq, q, amp] and adds the result to b. Narrow bands are
     lifted so that amp means about the same loudness whatever the width. */
  const bank = (b, x, start, bands, amp) => {
    const s = Math.floor(start * SR), n = Math.min(x.length, b.length - s);
    for (const [fq, q, a] of bands) {
      let c1 = 0, c2 = 0, g = 0, k = 1 / q, a1 = 0, a2 = 0, a3 = 0, lift = 0;
      for (let i = 0; i < n; i++) {
        if ((i & 31) === 0) {
          const f = Math.min(SR * 0.45, at(fq, i / n));
          g = Math.tan(Math.PI * f / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
          lift = a * (amp || 1) * k * Math.min(9, Math.sqrt(SR / 2 * q / f));
        }
        const v3 = x[i] - c2, v1 = a1 * c1 + a2 * v3, v2 = c2 + a2 * c1 + a3 * v3;
        c1 = 2 * v1 - c1; c2 = 2 * v2 - c2;
        b[s + i] += v1 * lift;
      }
    }
  };
  const air = (b, r, start, len, env, bands, amp) => bank(b, hiss(r, len, env), start, bands, amp);

  /* Struck body: decaying partials. soft = seconds of attack, 0 for a hard hit */
  const MODES = {
    bone: [[1, 1], [2.31, 0.8], [3.9, 0.5], [5.3, 0.3], [7.1, 0.15]],
    wood: [[1, 1], [2.1, 0.55], [3.3, 0.3], [4.7, 0.16]],
    stone: [[1, 1], [1.73, 0.8], [2.6, 0.6], [3.4, 0.35], [5.2, 0.2]],
    iron: [[1, 0.7], [1.51, 1], [2.27, 0.8], [2.93, 0.75], [3.71, 0.5], [4.93, 0.4], [6.2, 0.25], [7.9, 0.15]],
    coin: [[1, 1], [1.62, 0.6], [2.41, 0.5], [3.3, 0.2]],
    glass: [[1, 1], [2.32, 0.6], [4.25, 0.35], [5.9, 0.15]],
    bowl: [[1, 1], [2.76, 0.35], [5.4, 0.1]],
    bell: [[0.5, 0.8], [1, 0.9], [1.19, 0.75], [1.5, 0.4], [2, 0.8], [2.52, 0.3], [2.67, 0.25], [3.01, 0.3], [4.1, 0.15], [5.4, 0.08]]
  };
  const strike = (b, r, start, kind, f0, decay, amp, soft) => {
    const s = Math.floor(start * SR), twin = kind === 'bell' || kind === 'bowl';
    for (const [ratio, a] of MODES[kind]) {
      const damp = kind === 'bell' ? 0.45 : kind === 'iron' ? 0.25 : 0.4;
      const T = decay / (1 + damp * Math.max(0, ratio - 1)), n = Math.min(b.length - s, Math.floor(T * 7 * SR));
      const level = amp * a * (0.6 + r() * 0.7);
      for (let d = 0; d < (twin ? 2 : 1); d++) { // bells are never quite round, so each tone beats with itself
        const f = f0 * ratio * (1 + (r() - 0.5) * 0.02 * (twin ? 0.12 : 1)) + d * (0.4 + r() * 0.7);
        if (f > SR * 0.45) continue;
        const w = TAU * f / SR, q = Math.exp(-1 / (T * SR)), c = 2 * q * Math.cos(w), q2 = q * q, sa = (soft || 0.0004) * SR;
        let y1 = 0, y2 = -Math.sin(w) / q * level * (twin ? 0.6 : 1);
        for (let i = 0; i < n; i++) {
          const y = c * y1 - q2 * y2; y2 = y1; y1 = y;
          b[s + i] += i < sa ? y * i / sa : y;
        }
      }
    }
  };
  /* Weight of a body or a blow: a low tone that sags in pitch */
  const thud = (b, start, f0, f1, len, amp) => {
    const s = Math.floor(start * SR), n = Math.min(b.length - s, Math.floor(len * SR));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n; ph += TAU * (f1 + (f0 - f1) * Math.exp(-u * 6)) / SR;
      b[s + i] += Math.sin(ph) * amp * Math.min(1, i / 60) * Math.exp(-u * 5) * (1 - u);
    }
  };
  /* Air closing under water: a short tone that slides up */
  const bubble = (b, start, f, up, len, amp) => {
    const s = Math.floor(start * SR), n = Math.min(b.length - s, Math.floor(len * SR));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n; ph += TAU * f * (1 + (up - 1) * u * u) / SR;
      b[s + i] += Math.sin(ph) * amp * Math.min(1, i / 50) * Math.exp(-u * 4.5) * (1 - u);
    }
  };
  /* n small events between t0 and t1. bias > 1 crowds them towards the start */
  const scatter = (r, n, t0, t1, bias, fn) => {
    for (let i = 0; i < n; i++) { const u = Math.pow(r(), bias); fn(t0 + (t1 - t0) * u, (0.35 + r() * 0.65) * (1 - u * 0.6), i); }
  };
  const crackle = (b, r, n, t0, t1, amp, bias) => scatter(r, n, t0, t1, bias || 1.4, (t, a) =>
    air(b, r, t, 0.012 + r() * 0.02, { a: 0.0006, k: 260 + r() * 300 }, [[900 + r() * 3800, 2.5, 1], [400 + r() * 500, 2, 0.5]], a * a * amp));
  const pluck = (b, r, start, f, T60, amp, bright) => {
    const s = Math.floor(start * SR), soften = 0.5 - bright * 0.28, P = SR / f - soften, N = Math.floor(P - 0.3), fr = P - N, C = (1 - fr) / (1 + fr);
    const line = new Float32Array(N), cut = 0.12 + bright * 0.5, g = Math.pow(10, -3 / (f * T60)), pick = Math.max(1, Math.floor(N * (0.14 + r() * 0.08)));
    let y = 0, mean = 0;
    for (let i = 0; i < N * 2; i++) { y += ((r() * 2 - 1) - y) * cut; line[i % N] = y; }
    const raw = line.slice();
    for (let i = 0; i < N; i++) { line[i] = raw[i] - 0.85 * raw[(i + N - pick) % N]; mean += line[i] / N; }
    let e = 0; for (let i = 0; i < N; i++) { line[i] -= mean; e += line[i] * line[i]; }
    const lv = amp * 0.3 / Math.sqrt(e / N + 1e-9);
    let x1 = 0, ax = 0, ay = 0, p = 0;
    for (let i = s; i < b.length; i++) {
      const x = line[p]; b[i] += x * lv;
      const m = g * ((1 - soften) * x + soften * x1); x1 = x;
      ay = C * (m - ay) + ax; ax = m; line[p] = ay; p = p + 1 === N ? 0 : p + 1;
    }
  };
  /* Everything leaves here without DC, faded to silence and with its peak at 1 */
  const finish = (b, keep) => {
    let x1 = 0, y1 = 0, peak = 0, top = 0;
    for (let i = 0; i < b.length; i++) { const x = b[i]; y1 = x - x1 + 0.9955 * y1; x1 = x; b[i] = y1; const a = Math.abs(y1); if (a > peak) peak = a; }
    if (!(peak > 0)) return b;
    let end = b.length; while (!keep && end > 400 && Math.abs(b[end - 1]) < peak * 0.0006) end--;
    const out = b.slice(0, end), fade = Math.min(end, Math.floor(SR * Math.min(0.06, end / SR * 0.25)));
    for (let i = 0; i < fade; i++) out[end - 1 - i] *= i / fade;
    for (let i = 0; i < end; i++) top = Math.max(top, Math.abs(out[i]));
    for (let i = 0; i < end; i++) out[i] /= top;
    return out;
  };

  /* ---------- the effects ---------- */
  const S = {};
  /* db = peak at the hero's own ear, wet = how much of the room it wakes */
  const def = (name, db, len, n, wet, make) => { S[name] = { db, len, n, wet, make, bufs: [], turn: 0 }; };
  const rattle = (b, r, t, n, spread, amp, lo, hi) => scatter(r, n, t, t + spread, 1.3, (q, a) => {
    strike(b, r, q, 'bone', lo + r() * (hi - lo), 0.012 + r() * 0.022, a * amp);
    air(b, r, q, 0.01, { a: 0.0005, k: 420 }, [[2600 + r() * 1500, 1.2, 1]], a * amp * 0.3);
  });
  const claws = (b, r, t, amp) => { for (let i = 0; i < 3; i++) strike(b, r, t + i * 0.011 + r() * 0.008, 'bone', 1900 + r() * 900, 0.007, amp * (0.5 + r() * 0.5)); };
  const wet = (b, r, t, len, amp) => air(b, r, t, len, [0, 1, 0.5, 0.7, 0], [[[420, 1100, 600], 4, 1], [[1500, 2300], 5, 0.35]], amp);
  const paper = (b, r, t, len, amp) => {
    const e = [0]; for (let i = 0; i < len * 60; i++) e.push(r() < 0.35 ? r() : r() * 0.25); e.push(0);
    air(b, r, t, len, e, [[3300, 0.8, 1], [5600, 1.2, 0.7], [1300, 1.5, 0.35]], amp);
  };
  const cloth = (b, r, t, len, amp) => air(b, r, t, len, [0, 0.9, 0.4, 0.55, 0.15, 0], [[[500, 900, 450], 0.7, 1], [2100, 0.8, 0.35]], amp);

  // hero's feet: deliberately far below everything else
  def('stepMud', -39, 0.2, 5, 0.1, (b, r) => {
    air(b, r, 0, 0.12, { a: 0.012, k: 34 }, [[190, 1, 1], [520, 1.1, 0.6], [1500, 1, 0.15]]);
    air(b, r, 0.06 + r() * 0.02, 0.09, [0, 0.4, 1, 0], [[[320, 820 + r() * 300], 5, 0.35]]);
  });
  def('stepStone', -39, 0.18, 6, 0.3, (b, r) => {
    air(b, r, 0, 0.05, { a: 0.002, k: 85 }, [[260, 1, 1], [1100, 1, 0.5], [2700, 1, 0.2]]);
    air(b, r, 0.06 + r() * 0.03, 0.06, { a: 0.006, k: 70 }, [[700, 0.9, 0.35], [2300, 0.9, 0.2]]);
    crackle(b, r, 3, 0.01, 0.12, 0.15);
  });
  def('stepWood', -38, 0.22, 5, 0.15, (b, r) => {
    strike(b, r, 0, 'wood', 150 + r() * 45, 0.035, 0.7); air(b, r, 0, 0.06, { a: 0.003, k: 70 }, [[420, 1.2, 0.8], [1600, 1, 0.2]]);
    air(b, r, 0.07, 0.06, { a: 0.005, k: 60 }, [[600, 1, 0.3]]);
  });
  def('stepWater', -36, 0.34, 5, 0.3, (b, r) => {
    air(b, r, 0, 0.2, { a: 0.02, k: 20 }, [[[400, 900], 1.5, 1], [2600, 0.8, 0.3]]);
    scatter(r, 5, 0.03, 0.26, 1, (t, a) => bubble(b, t, 600 + r() * 900, 1.6, 0.04, a * 0.7));
  });
  def('boneStep', -27, 0.2, 6, 0.4, (b, r) => { rattle(b, r, 0, 4, 0.09, 0.8, 700, 1500); air(b, r, 0, 0.03, { a: 0.002, k: 140 }, [[380, 1, 0.4]]); });
  def('wardStep', -25, 0.3, 5, 0.4, (b, r) => {
    rattle(b, r, 0, 4, 0.1, 0.7, 500, 1100); thud(b, 0, 95, 60, 0.12, 0.5);
    strike(b, r, 0.05 + r() * 0.04, 'iron', 480 + r() * 90, 0.03, 0.25);
  });
  def('clawStep', -28, 0.16, 6, 0.3, (b, r) => { claws(b, r, 0, 0.8); wet(b, r, 0.01, 0.07, 0.4); });
  def('ironDrag', -21, 1.1, 4, 0.7, (b, r) => {
    bank(b, slips(r, 1, [55, 85, 60, 95, 50], 1.3, [0, 0.8, 0.5, 1, 0.6, 0.2, 0], 0.7), 0,
      [[610, 14, 0.6], [1130, 18, 0.7], [1870, 20, 0.5], [2950, 14, 0.35], [240, 2, 0.9], [4200, 2, 0.15]]);
    thud(b, 0.9, 80, 50, 0.18, 1.2);
  });

  // spells
  def('emberCast', -15, 0.7, 4, 0.4, (b, r) => {
    air(b, r, 0, 0.55, [0, 0.5, 1, 0.5, 0.2, 0], [[[180, 750, 380], 0.9, 1], [[900, 2400, 1200], 0.8, 0.4]]);
    thud(b, 0.09, 120, 55, 0.25, 0.7); crackle(b, r, 9, 0.08, 0.6, 1.2);
  });
  def('emberFly', -25, 0.9, 4, 0.3, (b, r) => {
    const e = [0]; for (let i = 0; i < 22; i++) e.push((0.35 + r() * 0.65) * Math.sin(Math.PI * (i + 1) / 24)); e.push(0);
    air(b, r, 0, 0.85, e, [[320, 1, 1], [[900, 650], 1, 0.5]]); crackle(b, r, 5, 0.1, 0.7, 0.8, 1);
  });
  def('emberBurst', -11, 1.2, 5, 0.7, (b, r) => {
    air(b, r, 0, 0.8, { a: 0.004, k: 8 }, [[[130, 60], 0.8, 1.3], [[800, 220], 0.7, 0.9]]);
    air(b, r, 0, 0.12, { a: 0.001, k: 45 }, [[2400, 0.7, 0.7]]); thud(b, 0, 110, 38, 0.4, 1.3); crackle(b, r, 26, 0.05, 1.1, 1.6);
    air(b, r, 0.05, 1.1, [0, 1, 0.5, 0.2, 0], [[[95, 55], 1, 0.6]]); scatter(r, 6, 0.15, 0.9, 1.3, (t, a) => strike(b, r, t, 'stone', 500 + r() * 1100, 0.01, a * 0.22));
  });
  def('fireWall', -14, 1.9, 3, 0.5, (b, r) => {
    air(b, r, 0, 1.8, [0, 0.7, 1, 0.75, 0.8, 0.55, 0.3, 0.1, 0], [[[140, 260, 160], 0.8, 1], [[500, 1100, 480], 0.7, 0.7], [2600, 0.7, 0.15]]);
    crackle(b, r, 34, 0.1, 1.8, 1.4, 1.1);
  });
  def('shardCast', -16, 0.6, 4, 0.5, (b, r) => {
    air(b, r, 0, 0.4, [0, 0.4, 1, 0.3, 0], [[[1800, 4600], 1.4, 0.8], [[500, 900], 1, 0.4]]);
    scatter(r, 7, 0.05, 0.4, 1, (t, a) => strike(b, r, t, 'glass', 1500 + r() * 1900, 0.03, a * 0.4)); air(b, r, 0.02, 0.05, { a: 0.001, k: 80 }, [[1300, 2, 0.8]]);
  });
  def('shardFly', -28, 0.6, 3, 0.3, (b, r) => air(b, r, 0, 0.55, [0, 1, 0.7, 0], [[[3600, 2400], 2.5, 1], [900, 1, 0.3]]));
  def('shardBurst', -12, 0.8, 5, 0.6, (b, r) => {
    air(b, r, 0, 0.14, { a: 0.001, k: 34 }, [[1500, 0.8, 1], [3800, 0.8, 0.7], [320, 1, 0.7]]);
    scatter(r, 15, 0, 0.6, 2, (t, a) => strike(b, r, t, 'glass', 1300 + r() * 2600, 0.02 + r() * 0.05, a * 0.45)); thud(b, 0, 150, 58, 0.24, 0.9); air(b, r, 0.03, 0.7, [0, 1, 0.3, 0], [[[5200, 2600], 1.2, 0.12]]);
  });
  def('skyfork', -10, 2.2, 4, 0.8, (b, r) => {
    let t = 0;
    for (let i = 0; i < 6; i++) { // a real strike is several, some milliseconds apart
      const a = i ? 0.3 + r() * 0.55 : 1;
      air(b, r, t, 0.13, { a: 0.0008, k: 50 }, [[[3800, 1500], 0.6, 0.9], [700, 0.7, 0.8]], a); crackle(b, r, 5, t, t + 0.07, a * 1.6, 1); t += 0.022 + r() * 0.055;
    }
    air(b, r, 0.03, 2, [0, 1, 0.55, 0.65, 0.3, 0.32, 0.15, 0.08, 0], [[[150, 60], 0.7, 1.1], [[420, 160], 0.8, 0.4]]); thud(b, 0, 90, 32, 0.5, 1);
  });
  def('spark', -16, 0.3, 4, 0.5, (b, r) => { air(b, r, 0, 0.07, { a: 0.0008, k: 60 }, [[2600, 0.7, 1], [600, 0.8, 0.6]]); crackle(b, r, 8, 0, 0.25, 1.4); });
  def('mend', -17, 2.4, 3, 0.7, (b, r) => {
    air(b, r, 0, 1.3, [0, 0.5, 1, 0.5, 0], [[[380, 620, 420], 2, 0.4], [1400, 1, 0.1]]);
    strike(b, r, 0.08, 'bowl', 196, 0.7, 0.5, 0.12); strike(b, r, 0.3, 'bowl', 293.7, 0.6, 0.35, 0.12); strike(b, r, 0.55, 'bowl', 392, 0.5, 0.2, 0.12);
  });
  def('lantern', -19, 1.8, 3, 0.6, (b, r) => {
    strike(b, r, 0, 'iron', 900, 0.02, 0.35); air(b, r, 0.06, 0.6, [0, 1, 0.45, 0.25, 0], [[[160, 420, 260], 0.9, 1], [1500, 0.8, 0.2]]);
    strike(b, r, 0.12, 'bowl', 440, 0.5, 0.25, 0.09); strike(b, r, 0.2, 'bowl', 659, 0.4, 0.12, 0.09); crackle(b, r, 4, 0.1, 0.8, 0.5);
  });
  def('noMana', -23, 0.2, 4, 0.2, (b, r) => {
    strike(b, r, 0, 'wood', 640 + r() * 90, 0.009, 1); strike(b, r, 0.045, 'wood', 480, 0.008, 0.45); air(b, r, 0.02, 0.12, { a: 0.01, k: 34 }, [[1900, 0.8, 0.2]]);
  });

  // blows
  def('swish', -22, 0.32, 5, 0.2, (b, r) => air(b, r, 0, 0.26 + r() * 0.05, [0, 0.12, 0.6, 1, 0.3, 0], [[[420, 1500, 600], 1.6, 1], [[1500, 3300, 1500], 1.5, 0.35]]));
  def('swishBig', -19, 0.5, 4, 0.3, (b, r) => air(b, r, 0, 0.44, [0, 0.15, 0.6, 1, 0.3, 0], [[[160, 620, 240], 1.4, 1], [[700, 1600, 700], 1.4, 0.3]]));
  def('staffHit', -13, 0.3, 5, 0.3, (b, r) => {
    strike(b, r, 0, 'wood', 205 + r() * 40, 0.045, 0.9); thud(b, 0, 125, 62, 0.14, 0.9); air(b, r, 0, 0.05, { a: 0.0015, k: 90 }, [[700, 0.9, 0.9], [2200, 1, 0.3]]);
  });
  def('boneHit', -13, 0.35, 6, 0.4, (b, r) => {
    rattle(b, r, 0, 5, 0.025, 1, 480, 1250); strike(b, r, 0, 'bone', 330 + r() * 80, 0.035, 0.9);
    air(b, r, 0, 0.05, { a: 0.0008, k: 95 }, [[1700, 0.8, 0.9], [380, 1, 0.6]]); rattle(b, r, 0.06, 4, 0.2, 0.25, 900, 1900); thud(b, 0, 120, 55, 0.15, 0.6);
  });
  def('fleshHit', -13, 0.3, 5, 0.3, (b, r) => {
    thud(b, 0, 130, 58, 0.15, 1); air(b, r, 0, 0.09, { a: 0.002, k: 48 }, [[260, 1, 1], [900, 1, 0.5]]); wet(b, r, 0.03, 0.14, 0.5);
  });
  def('clothHit', -15, 0.4, 5, 0.4, (b, r) => { cloth(b, r, 0, 0.28, 0.9); thud(b, 0, 105, 60, 0.12, 0.6); air(b, r, 0.03, 0.32, [0, 1, 0.3, 0], [[[620, 480], 9, 0.4]]); });
  def('boneCollapse', -12, 1.4, 5, 0.6, (b, r) => {
    rattle(b, r, 0, 7, 0.09, 0.9, 420, 1300); thud(b, 0.14, 100, 52, 0.2, 0.7);
    scatter(r, 9, 0.12, 0.85, 1.4, (t, a) => { let gap = 0.07 + r() * 0.05, f = 420 + r() * 1100; for (let k = 0; k < 4; k++) { strike(b, r, t, 'bone', f, 0.024, a * 0.8 * Math.pow(0.6, k)); t += gap; gap *= 0.65; } });
    air(b, r, 0.1, 0.7, [0, 1, 0.4, 0.1, 0], [[500, 0.7, 0.18]]);
  });
  def('block', -11, 1.1, 5, 0.6, (b, r) => {
    strike(b, r, 0, 'iron', 265 + r() * 60, 0.17, 0.55); strike(b, r, 0.004, 'iron', 710 + r() * 100, 0.07, 0.35); strike(b, r, 0, 'wood', 170, 0.05, 0.8);
    air(b, r, 0, 0.04, { a: 0.0006, k: 120 }, [[2300, 0.7, 1], [600, 0.8, 0.8]]); thud(b, 0, 120, 60, 0.14, 0.8);
  });
  def('slam', -9, 1.8, 4, 0.9, (b, r) => {
    thud(b, 0, 88, 34, 0.55, 1.6); strike(b, r, 0, 'iron', 131 + r() * 15, 0.3, 0.45); strike(b, r, 0.003, 'iron', 395, 0.12, 0.3);
    air(b, r, 0, 0.35, { a: 0.0015, k: 15 }, [[180, 0.7, 1], [[1300, 500], 0.7, 0.8]]);
    scatter(r, 14, 0.08, 1.2, 1.8, (t, a) => strike(b, r, t, 'stone', 380 + r() * 1300, 0.012, a * 0.4));
  });

  // the dead
  def('snarl', -14, 0.9, 5, 0.5, (b, r) => {
    const p = 62 + r() * 22;
    bank(b, throat(r, 0.8, [p, p * 1.5, p * 1.25, p * 0.8], 1, 0.7, [0, 0.8, 1, 0.75, 0.8, 0.3, 0]), 0, [[[380, 640, 420], 4, 1], [[1000, 1450, 1050], 6, 0.7], [2500, 5, 0.35], [130, 1.5, 0.15]]);
    wet(b, r, 0.5, 0.25, 0.12);
  });
  def('bite', -13, 0.5, 5, 0.4, (b, r) => {
    const p = 85 + r() * 25;
    bank(b, throat(r, 0.34, [p, p * 1.7, p], 0.9, 0.8, [0, 0.7, 1, 0.2, 0]), 0, [[[450, 800, 420], 4, 1], [[1200, 1700, 1200], 5, 0.7], [2800, 4, 0.35]]);
    strike(b, r, 0.29, 'bone', 780, 0.014, 1.3); strike(b, r, 0.297, 'bone', 1150, 0.011, 1); wet(b, r, 0.3, 0.16, 0.6);
  });
  def('yelp', -15, 0.4, 5, 0.5, (b, r) => {
    const p = 330 + r() * 90;
    bank(b, throat(r, 0.3, [p, p * 1.6, p * 1.2, p * 0.7], 0.45, 0.5, [0, 1, 0.8, 0.35, 0]), 0, [[[700, 1000, 600], 4, 1], [[1700, 2100, 1500], 6, 0.6], [3200, 5, 0.25]]);
  });
  def('pant', -27, 1.5, 4, 0.7, (b, r) => {
    for (let i = 0, t = 0; i < 3; i++, t += 0.42 + r() * 0.08) { bank(b, throat(r, 0.2, [70, 95], 1, 1.8, [0, 1, 0.4, 0]), t, [[[600, 900], 3, 1], [2200, 3, 0.5]], 0.8); air(b, r, t + 0.22, 0.15, [0, 0.8, 0], [[[1500, 2400], 2, 0.3]]); }
    wet(b, r, 0.3, 0.5, 0.2);
  });
  def('gnawDeath', -14, 1.5, 4, 0.6, (b, r) => {
    const p = 230 + r() * 50;
    bank(b, throat(r, 1.05, [p, p * 1.2, p * 0.7, p * 0.4, p * 0.25], 0.9, 0.8, [0, 1, 0.8, 0.6, 0.45, 0.3, 0]), 0, [[[750, 560, 340], 4, 1], [[1500, 1000], 6, 0.6], [2500, 5, 0.25]]);
    scatter(r, 9, 0.5, 1.2, 0.9, (t, a) => bubble(b, t, 170 + r() * 260, 1.7, 0.06, a * 0.5)); thud(b, 0.85, 90, 48, 0.22, 1); claws(b, r, 1.02, 0.4); claws(b, r, 1.16, 0.25);
  });
  /* Something without lungs that remembers a choir */
  const choir = (b, r, t, len, f, env, amp) => air(b, r, t, len, env, [[[f * 0.985, f, f * 0.99], 45, 1], [[f * 1.06, f * 1.055], 45, 0.5], [[f * 1.5, f * 1.49], 35, 0.4], [f * 2.02, 25, 0.25], [[900, 1300, 800], 2, 0.12], [3000, 1, 0.05]], amp);
  def('cantorBreath', -21, 2.6, 4, 0.5, (b, r, v) => choir(b, r, 0, 2.5, [294, 262, 311, 277][v % 4], [0, 0.4, 0.9, 1, 0.5, 0.75, 0.3, 0], 1));
  def('cantorBolt', -15, 0.9, 4, 0.8, (b, r) => {
    choir(b, r, 0, 0.55, 330 + r() * 40, [0, 0.15, 0.5, 1, 0], 1); air(b, r, 0.36, 0.4, { a: 0.02, k: 10 }, [[[1100, 260], 1.2, 1], [[2800, 900], 1.2, 0.3]]); thud(b, 0.38, 85, 45, 0.25, 0.7);
  });
  def('voidFly', -26, 1, 3, 0.7, (b, r) => air(b, r, 0, 0.95, [0, 1, 0.7, 0.9, 0], [[[340, 290], 12, 1], [[510, 430], 14, 0.5], [1800, 1, 0.12]]));
  def('voidBurst', -13, 1, 4, 0.8, (b, r) => {
    air(b, r, 0, 0.13, [0, 0.1, 0.4, 1, 0], [[[500, 1600], 1, 0.7]]); thud(b, 0.11, 105, 40, 0.35, 1.2);
    air(b, r, 0.11, 0.7, { a: 0.003, k: 8 }, [[[900, 200], 1, 1], [[2500, 700], 1, 0.4]]); strike(b, r, 0.11, 'stone', 370, 0.03, 0.5); choir(b, r, 0.15, 0.7, 247, [0, 1, 0.4, 0], 0.4);
  });
  def('cantorDeath', -16, 2, 3, 0.6, (b, r) => {
    air(b, r, 0, 1.6, [0, 1, 0.8, 0.5, 0.25, 0.1, 0], [[[415, 196], 30, 1], [[440, 205], 30, 0.6], [[1500, 400], 1.2, 0.45]]); cloth(b, r, 0.7, 0.5, 0.7); thud(b, 0.85, 80, 50, 0.16, 0.5);
  });
  def('wakeRisen', -19, 1.3, 4, 0.7, (b, r) => {
    scatter(r, 8, 0, 0.9, 0.8, (t, a) => rattle(b, r, t, 2, 0.03, a * 0.6, 500, 1500)); rattle(b, r, 0.95, 5, 0.06, 0.9, 420, 1100);
    const q = 54 + r() * 16; // dry air dragged through what is left of a throat
    bank(b, throat(r, 1.05, [q, q * 1.3, q * 0.8], 1, 1.5, [0, 0.2, 0.7, 1, 0.5, 0]), 0.1, [[[520, 430, 360], 5, 0.5], [[1250, 1050], 7, 0.4], [2700, 3, 0.25]], 0.8);
  });
  def('wakeWarden', -18, 1.6, 3, 0.7, (b, r) => {
    bank(b, slips(r, 0.8, [30, 60, 42], 0.5, [0, 0.8, 0.5, 0.9, 0], 0.15), 0, [[540, 18, 0.6], [1220, 22, 0.5], [1980, 20, 0.3], [260, 3, 0.4]]);
    scatter(r, 6, 0.3, 1, 1, (t, a) => rattle(b, r, t, 2, 0.03, a * 0.6, 420, 1100)); strike(b, r, 1.02, 'iron', 330, 0.07, 0.6); strike(b, r, 1.02, 'wood', 160, 0.05, 0.8);
    const q = 44 + r() * 8; // a growl inside an iron helmet
    bank(b, throat(r, 1.1, [q, q * 1.25, q * 0.85], 1, 0.9, [0, 0.4, 0.9, 1, 0.4, 0]), 0.35, [[[240, 310, 230], 5, 1], [[620, 700, 600], 12, 0.6], [1480, 14, 0.3]], 0.75);
  });
  def('wakeGnawer', -17, 1.3, 4, 0.6, (b, r) => {
    air(b, r, 0, 0.13, [0, 1, 0], [[[1400, 2300], 2, 0.4]]); air(b, r, 0.19, 0.15, [0, 1, 0], [[[1500, 2600], 2, 0.5]]);
    const p = 48 + r() * 14; bank(b, throat(r, 0.85, [p, p * 1.2, p * 1.8], 1, 0.6, [0, 0.4, 0.6, 1, 0.3, 0]), 0.36, [[[300, 380, 620], 4, 1], [[950, 1300], 6, 0.6], [2400, 5, 0.25]]);
  });
  def('raise', -15, 2.1, 3, 0.7, (b, r) => {
    choir(b, r, 0, 1.9, 220, [0, 0.3, 0.7, 1, 0.8, 0], 0.7); air(b, r, 0, 1.6, [0, 0.4, 1, 0], [[[60, 110], 1.2, 0.8]]);
    for (let t = 0.2, g = 0.23; t < 1.6; t += g, g = Math.max(0.03, g * 0.84)) rattle(b, r, t, 2, 0.02, 0.3 + t * 0.35, 480, 1400); thud(b, 1.6, 90, 48, 0.25, 0.8);
  });

  // the hero: a chest and a throat, never a word
  const grunt = (b, r, t, len, p, amp) => bank(b, throat(r, len, [p, p * 1.12, p * 0.92, p * 0.7], 0.25, 0.55, [0, 1, 0.75, 0.35, 0.1, 0]), t,
    [[[640, 560, 450], 6, 1], [[1080, 980, 900], 8, 0.55], [2450, 8, 0.2], [3300, 6, 0.08], [150, 2, 0.12]], amp);
  def('heroHurt', -13, 0.45, 6, 0.3, (b, r) => { grunt(b, r, 0.02, 0.22 + r() * 0.08, 112 + r() * 26, 1); thud(b, 0, 115, 60, 0.13, 0.7); cloth(b, r, 0, 0.2, 0.35); });
  def('heroDeath', -12, 2.6, 2, 0.8, (b, r) => {
    grunt(b, r, 0, 0.5, 122, 1); air(b, r, 0.5, 0.8, [0, 1, 0.5, 0.2, 0], [[[700, 450], 3, 0.25], [1700, 1.5, 0.12]]);
    thud(b, 0.72, 95, 45, 0.3, 1.1); cloth(b, r, 0.68, 0.5, 0.6); thud(b, 0.98, 80, 45, 0.2, 0.6);
    let t = 1.15, g = 0.2; for (let k = 0; k < 7; k++) { strike(b, r, t, 'wood', 310 + (k % 2) * 70, 0.045, 0.75 * Math.pow(0.7, k)); t += g; g *= 0.74; }
  });
  def('heart', -21, 0.6, 3, 0, (b, r) => { thud(b, 0, 66, 44, 0.2, 1); thud(b, 0.23, 58, 40, 0.22, 0.65); air(b, r, 0, 0.1, { a: 0.01, k: 40 }, [[120, 1, 0.3]]); });

  // things in the world
  def('barrel', -12, 1.2, 4, 0.5, (b, r) => {
    air(b, r, 0, 0.12, { a: 0.001, k: 32 }, [[900, 0.7, 1], [2600, 0.7, 0.5], [240, 0.9, 0.8]]); thud(b, 0, 130, 58, 0.22, 1);
    scatter(r, 13, 0, 0.7, 1.7, (t, a) => strike(b, r, t, 'wood', 210 + r() * 520, 0.03 + r() * 0.03, a * 0.75)); strike(b, r, 0.22, 'iron', 720, 0.09, 0.25); strike(b, r, 0.43, 'iron', 735, 0.07, 0.14);
  });
  def('chest', -16, 1.6, 4, 0.5, (b, r) => {
    strike(b, r, 0, 'iron', 820, 0.025, 0.6); strike(b, r, 0.05, 'wood', 260, 0.03, 0.7);
    bank(b, slips(r, 0.95, [45, 120, 85, 170, 60], 0.35, [0, 0.5, 0.9, 0.55, 1, 0.4, 0], 0.08), 0.18, [[640, 22, 0.55], [1370, 28, 0.6], [2240, 26, 0.4], [3350, 20, 0.2], [310, 4, 0.3]]);
    strike(b, r, 1.2, 'wood', 135, 0.06, 1); thud(b, 1.2, 105, 60, 0.18, 0.8);
  });
  def('tomb', -13, 2.4, 3, 0.9, (b, r) => {
    const e = [0]; for (let i = 0; i < 60; i++) e.push((0.3 + r() * 0.7) * Math.min(1, i / 8) * (i > 50 ? 0.5 : 1)); e.push(0);
    air(b, r, 0, 1.75, e, [[170, 1.5, 1], [430, 2, 0.8], [980, 2, 0.4], [2300, 1, 0.2]]); air(b, r, 0, 1.7, [0, 1, 0.8, 1, 0.3], [[70, 1, 0.8]]);
    thud(b, 1.78, 80, 36, 0.4, 2.2); strike(b, r, 1.78, 'stone', 260, 0.03, 1.2); scatter(r, 8, 1.8, 2.3, 1.5, (t, a) => strike(b, r, t, 'stone', 700 + r() * 1300, 0.01, a * 0.4));
  });
  const coins = (b, r, n, t, span, amp) => scatter(r, n, t, t + span, 1, (q, a) => { strike(b, r, q, 'coin', 2500 + r() * 1700, 0.03 + r() * 0.04, a * amp); strike(b, r, q, 'coin', 1500 + r() * 300, 0.012, a * amp * 0.5); });
  def('gold', -19, 0.6, 5, 0.3, (b, r) => { coins(b, r, 5, 0, 0.25, 0.7); air(b, r, 0, 0.03, { a: 0.001, k: 130 }, [[700, 1, 0.4]]); });
  def('trade', -18, 1, 4, 0.15, (b, r) => { for (let i = 0; i < 6; i++) { const t = i * 0.095 + r() * 0.03; coins(b, r, 1, t, 0.01, 0.8); strike(b, r, t, 'wood', 340, 0.018, 0.4); } cloth(b, r, 0.55, 0.25, 0.25); });
  def('dropMetal', -17, 0.9, 5, 0.5, (b, r) => {
    let t = 0, g = 0.13; const f = 390 + r() * 220;
    for (let k = 0; k < 5; k++) { strike(b, r, t, 'iron', f * (1 + r() * 0.03), 0.1, 0.7 * Math.pow(0.55, k)); air(b, r, t, 0.02, { a: 0.0006, k: 200 }, [[2200, 0.8, 0.6]], Math.pow(0.55, k)); t += g; g *= 0.68; }
  });
  def('dropCloth', -23, 0.4, 4, 0.2, (b, r) => { cloth(b, r, 0, 0.3, 0.8); thud(b, 0.05, 95, 60, 0.12, 0.5); });
  def('dropGlass', -20, 0.5, 5, 0.4, (b, r) => { let t = 0, g = 0.1; const f = 1700 + r() * 500; for (let k = 0; k < 4; k++) { strike(b, r, t, 'glass', f, 0.035, 0.8 * Math.pow(0.5, k)); t += g; g *= 0.7; } bubble(b, 0.05, 420, 1.5, 0.07, 0.3); });
  def('dropWood', -18, 0.8, 5, 0.4, (b, r) => { let t = 0, g = 0.15; const f = 270 + r() * 120; for (let k = 0; k < 6; k++) { strike(b, r, t, 'wood', f * (k % 2 ? 1.22 : 1), 0.035, 0.9 * Math.pow(0.65, k)); t += g; g *= 0.72; } });
  def('dropPaper', -24, 0.4, 4, 0.2, (b, r) => { paper(b, r, 0, 0.25, 0.8); air(b, r, 0.04, 0.05, { a: 0.003, k: 70 }, [[350, 1, 0.5]]); });
  def('dropRing', -20, 0.8, 5, 0.4, (b, r) => { let t = 0, g = 0.11; const f = 2900 + r() * 900; for (let k = 0; k < 8; k++) { strike(b, r, t, 'coin', f, 0.05, 0.8 * Math.pow(0.7, k)); t += g; g *= 0.76; } });

  // hands, bottles, paper
  def('uiOpen', -26, 0.45, 4, 0, (b, r) => { // a flap, a buckle, a leaf
    cloth(b, r, 0, 0.2, 0.5); bank(b, slips(r, 0.16, [90, 150], 0.5, [0, 1, 0.5, 0], 0.2), 0.01, [[420, 5, 0.4], [980, 6, 0.25]]); strike(b, r, 0.03, 'iron', 940 + r() * 120, 0.014, 0.3); paper(b, r, 0.09, 0.18, 0.28);
  });
  def('uiClose', -27, 0.3, 4, 0, (b, r) => { cloth(b, r, 0, 0.13, 0.45); thud(b, 0.07, 130, 80, 0.08, 0.6); strike(b, r, 0.09, 'iron', 700 + r() * 60, 0.012, 0.35); strike(b, r, 0.09, 'wood', 170, 0.02, 0.4); });
  def('uiClick', -28, 0.09, 5, 0, (b, r) => { strike(b, r, 0, 'iron', 860 + r() * 120, 0.006, 0.4); strike(b, r, 0.004, 'wood', 380 + r() * 60, 0.01, 0.8); air(b, r, 0, 0.02, { a: 0.001, k: 200 }, [[1100, 1, 0.35]]); });
  def('uiPick', -27, 0.18, 4, 0, (b, r) => { cloth(b, r, 0, 0.12, 0.6); strike(b, r, 0.01, 'wood', 390, 0.01, 0.35); });
  def('uiPut', -26, 0.2, 4, 0, (b, r) => { thud(b, 0, 125, 80, 0.08, 0.7); air(b, r, 0, 0.07, { a: 0.002, k: 60 }, [[480, 0.9, 0.7], [1700, 1, 0.2]]); });
  def('full', -24, 0.25, 3, 0, (b, r) => { thud(b, 0, 100, 68, 0.12, 0.9); cloth(b, r, 0.01, 0.16, 0.5); });
  def('gulp', -18, 0.95, 4, 0.1, (b, r) => {
    bubble(b, 0, 380, 1.9, 0.045, 0.9); air(b, r, 0, 0.02, { a: 0.0008, k: 220 }, [[1300, 1.2, 0.8]]);
    for (let i = 0; i < 3; i++) { const t = 0.2 + i * 0.21 + r() * 0.02; bubble(b, t, 175 - i * 12, 2.1, 0.1, 1); bubble(b, t + 0.05, 420, 1.5, 0.05, 0.25); wet(b, r, t, 0.09, 0.2); }
    strike(b, r, 0.86, 'glass', 1650, 0.02, 0.25);
  });
  def('scroll', -20, 1.3, 4, 0.5, (b, r) => { paper(b, r, 0, 0.5, 0.9); air(b, r, 0.4, 0.8, [0, 1, 0.4, 0.15, 0], [[[220, 520, 300], 1, 0.5], [2200, 0.8, 0.1]]); crackle(b, r, 7, 0.45, 1.1, 0.5); });
  def('tome', -16, 3.2, 3, 0.7, (b, r) => {
    thud(b, 0, 105, 62, 0.2, 0.9); strike(b, r, 0, 'wood', 180, 0.03, 0.5); paper(b, r, 0.14, 0.4, 0.45); paper(b, r, 0.62, 0.3, 0.35);
    strike(b, r, 0.9, 'bowl', 146.8, 0.8, 0.5, 0.05); strike(b, r, 1.2, 'bowl', 220, 0.7, 0.35, 0.05); strike(b, r, 1.5, 'bowl', 233.1, 0.5, 0.16, 0.08);
  });
  def('levelUp', -10, 5.4, 2, 0.8, (b, r) => {
    [[0, 146.8, 1], [0.13, 220, 0.75], [0.3, 293.7, 0.65], [0.52, 349.2, 0.5], [1.5, 73.4, 0.8]].forEach(([t, f, a]) => strike(b, r, t, 'bell', f, 1.5, a * 0.6, 0.004));
    let y = 0, z = 0; // the light goes out of it: the top is taken away while it still rings
    for (let i = 0; i < b.length; i++) { const u = i / b.length, c = 1 - Math.exp(-TAU * (7500 * Math.exp(-u * 3.6) + 120) / SR); y += (b[i] - y) * c; z += (y - z) * c; b[i] = z; }
  });
  def('portal', -13, 2.6, 2, 1, (b, r) => {
    air(b, r, 0, 2.4, [0, 0.2, 0.5, 1, 0.6, 0.3, 0.1, 0], [[[120, 260, 480, 240, 90], 1.5, 1], [[600, 1500, 800, 1900, 500], 3, 0.4], [[300, 700, 420, 900, 250], 5, 0.5]]);
    strike(b, r, 0.8, 'bell', 110, 0.7, 0.35, 0.1); thud(b, 1.0, 70, 34, 0.6, 1);
  });
  def('stairs', -20, 2, 3, 0.8, (b, r) => {
    for (let i = 0; i < 5; i++) { const a = 1 - i * 0.14, t = i * 0.36 + r() * 0.03; thud(b, t, 95, 60, 0.1, 0.5 * a); air(b, r, t, 0.07, { a: 0.002, k: 60 }, [[320, 0.9, a], [1500, 0.9, 0.35 * a]]); air(b, r, t + 0.09, 0.08, { a: 0.01, k: 45 }, [[1100, 0.8, 0.3 * a]]); }
  });
  const anvil = (b, r, t, amp) => { strike(b, r, t, 'iron', 640, 0.16, amp * 0.7); strike(b, r, t, 'iron', 1480, 0.07, amp * 0.3); air(b, r, t, 0.02, { a: 0.0005, k: 230 }, [[2700, 0.8, amp * 0.7]]); thud(b, t, 140, 80, 0.08, amp * 0.5); };
  def('repair', -17, 1.9, 3, 0.3, (b, r) => { anvil(b, r, 0, 0.9); anvil(b, r, 0.42, 1); anvil(b, r, 0.53, 0.22); anvil(b, r, 0.9, 0.85); });
  def('hammer', -23, 1.1, 5, 0.5, (b, r) => { anvil(b, r, 0, 1); if (r() < 0.6) anvil(b, r, 0.12 + r() * 0.03, 0.2); });
  def('bell', -17, 7.5, 2, 0.7, (b, r) => { strike(b, r, 0, 'bell', 131, 2.3, 0.7, 0.002); strike(b, r, 0, 'iron', 420, 0.05, 0.25); air(b, r, 0, 0.05, { a: 0.001, k: 80 }, [[900, 0.8, 0.4]]); });

  // great moments
  const quake = (b, r, t, len, amp) => { air(b, r, t, len, [0, 1, 0.7, 0.5, 0.25, 0.1, 0], [[[62, 38], 1, 1], [[150, 90], 1, 0.35]], amp); scatter(r, 16, t + 0.1, t + len * 0.8, 1.4, (q, a) => strike(b, r, q, 'stone', 320 + r() * 1500, 0.012, a * 0.22 * amp)); };
  def('toll', -7, 9, 2, 0.9, (b, r) => {
    thud(b, 0, 74, 30, 0.9, 1.5); strike(b, r, 0, 'iron', 212, 0.09, 0.4); air(b, r, 0, 0.09, { a: 0.0008, k: 50 }, [[640, 0.8, 0.9], [1900, 0.8, 0.35]]);
    strike(b, r, 0.002, 'bell', 87.3, 2.6, 0.62, 0.003); strike(b, r, 0.004, 'bell', 174, 1.1, 0.16, 0.003); quake(b, r, 0.03, 2.6, 0.8);
  });
  def('crack', -8, 5, 2, 0.9, (b, r) => { // the same bell, but the metal has let go: it buzzes and stops
    thud(b, 0, 80, 32, 0.7, 1.5); strike(b, r, 0, 'bell', 83, 0.5, 0.7, 0.002); strike(b, r, 0, 'iron', 193, 0.3, 0.6); strike(b, r, 0.012, 'iron', 477, 0.12, 0.6);
    bank(b, slips(r, 1.1, [174, 168, 150], 0.12, [0.9, 0.6, 0.3, 0.1, 0], 0.1), 0.01, [[830, 8, 0.6], [1620, 10, 0.5], [2700, 6, 0.3]]);
    air(b, r, 0, 0.1, { a: 0.0006, k: 55 }, [[2600, 0.7, 1], [700, 0.8, 0.9]]); thud(b, 1.02, 92, 34, 0.6, 1.3); strike(b, r, 1.02, 'iron', 150, 0.16, 0.6); quake(b, r, 0.2, 3.4, 0.9);
  });
  def('title', -15, 7, 1, 0.9, (b, r) => {
    air(b, r, 0, 0.8, [0, 0.05, 0.2, 0.6, 1, 0], [[[90, 260], 1, 0.7]]); thud(b, 0.78, 62, 31, 1.1, 1.5); strike(b, r, 0.78, 'wood', 92, 0.09, 0.6, 0.004);
    strike(b, r, 0.8, 'bell', 73.4, 1.9, 0.34, 0.02); strike(b, r, 0.84, 'bowl', 110, 1.5, 0.2, 0.06); air(b, r, 0.78, 3.5, [0, 1, 0.5, 0.25, 0.1, 0], [[[75, 50], 1, 0.8], [[420, 200], 1, 0.1]]);
  });
  def('under', -17, 5.5, 1, 1, (b, r) => { // the first look into the crypt: the weight of what lies above
    thud(b, 0, 58, 29, 1.3, 1.5); air(b, r, 0, 4.8, [0, 1, 0.6, 0.8, 0.4, 0.2, 0], [[[58, 44], 1.4, 1], [[210, 130], 3, 0.25]]);
    air(b, r, 1.2, 3.2, [0, 0.5, 1, 0.4, 0], [[[146, 139], 30, 0.35], [[220, 207], 30, 0.22]]); scatter(r, 6, 0.5, 3, 1, (t, a) => strike(b, r, t, 'stone', 500 + r() * 900, 0.012, a * 0.2));
  });
  def('ambush', -11, 2.2, 3, 0.9, (b, r) => {
    air(b, r, 0, 0.3, [0, 0.1, 0.45, 1, 0], [[[350, 1500], 1.2, 0.6]]); thud(b, 0.3, 82, 33, 0.7, 1.6); air(b, r, 0.3, 0.4, { a: 0.001, k: 13 }, [[[1200, 420], 0.7, 0.8], [190, 0.8, 1]]);
    scatter(r, 18, 0.3, 1.6, 1.8, (t, a) => strike(b, r, t, 'stone', 300 + r() * 1500, 0.015, a * 0.5)); rattle(b, r, 0.42, 6, 0.4, 0.5, 420, 1200);
  });
  def('roar', -11, 2.9, 3, 0.9, (b, r) => { // two throats a little apart, in a chest as big as a cask
    const q = 41 + r() * 5, e = [0, 0.35, 0.9, 1, 0.8, 0.85, 0.4, 0.1, 0], F = [[[260, 420, 330, 230], 3.5, 1], [[690, 980, 800, 600], 5, 0.7], [[1900, 2300, 1800], 4, 0.3], [95, 1.4, 0.5]];
    bank(b, throat(r, 2.5, [q, q * 1.5, q * 1.35, q * 0.8], 1, 1.1, e), 0, F); bank(b, throat(r, 2.4, [q * 1.47, q * 2.2, q * 1.9, q * 1.1], 0.8, 0.8, e), 0.05, F, 0.6); air(b, r, 2.1, 0.7, [0, 0.8, 0.3, 0], [[[700, 420], 2, 0.25]]);
  });
  def('fall', -11, 3.6, 2, 0.9, (b, r) => {
    bank(b, throat(r, 1.6, [52, 60, 44, 30], 1, 1.4, [0, 0.9, 0.6, 0.3, 0]), 0, [[[330, 260, 200], 4, 0.7], [[800, 600], 6, 0.4], [2100, 3, 0.2]]);
    thud(b, 1.1, 90, 36, 0.5, 1.6); strike(b, r, 1.1, 'iron', 118, 0.35, 0.5); strike(b, r, 1.36, 'iron', 240, 0.16, 0.35); rattle(b, r, 1.12, 12, 1.1, 0.6, 380, 1200); quake(b, r, 1.1, 2.2, 0.6);
  });
  def('crit', -12, 0.8, 4, 0.6, (b, r) => {
    air(b, r, 0, 0.03, { a: 0.0004, k: 170 }, [[3100, 0.7, 1], [900, 0.8, 0.9]]); strike(b, r, 0.002, 'bone', 240 + r() * 40, 0.05, 1.1); strike(b, r, 0.014, 'wood', 520, 0.02, 0.6); thud(b, 0, 120, 38, 0.34, 1.5); rattle(b, r, 0.05, 5, 0.3, 0.3, 700, 1700);
  });
  def('overkill', -11, 1.5, 4, 0.7, (b, r) => {
    thud(b, 0, 105, 36, 0.42, 1.5); air(b, r, 0, 0.22, { a: 0.001, k: 24 }, [[[1700, 500], 0.7, 1], [260, 0.9, 0.8]]); wet(b, r, 0.03, 0.25, 0.4);
    scatter(r, 20, 0.02, 1.2, 1.7, (t, a) => strike(b, r, t, 'bone', 420 + r() * 1700, 0.018, a * 0.6)); 
  });
  def('cleared', -17, 6.5, 1, 0.9, (b, r) => [[0, 73.4, 0.8], [0.06, 110, 0.6], [1.15, 146.8, 0.5], [2.4, 174.6, 0.3], [2.46, 220, 0.22]].forEach(([t, f, a]) => { strike(b, r, t, 'bowl', f, 1.7, a, 0.05); air(b, r, t, 2.2, [0, 0.7, 1, 0.4, 0], [[f * 2, 40, 0.16]], a); }));
  def('urn', -14, 1, 4, 0.5, (b, r) => {
    air(b, r, 0, 0.06, { a: 0.0006, k: 75 }, [[1300, 0.8, 1], [420, 1, 0.8]]); strike(b, r, 0, 'stone', 410 + r() * 90, 0.03, 0.9); thud(b, 0, 150, 80, 0.1, 0.6);
    scatter(r, 16, 0.01, 0.75, 1.7, (t, a) => strike(b, r, t, 'stone', 850 + r() * 1500, 0.012 + r() * 0.014, a * 0.5)); air(b, r, 0.05, 0.5, [0, 1, 0.3, 0], [[2600, 0.7, 0.1]]); // ash
  });
  /* How good a find is, laid over the sound of what it is made of */
  def('fine', -27, 1.8, 3, 0.7, (b, r) => { strike(b, r, 0.05, 'bowl', 587 + r() * 8, 0.4, 0.6, 0.03); strike(b, r, 0.12, 'bowl', 880, 0.3, 0.25, 0.04); });
  def('finer', -23, 2.8, 2, 0.8, (b, r) => { [[0.05, 293.7, 0.6], [0.17, 440, 0.45], [0.34, 587.3, 0.35]].forEach(([t, f, a]) => strike(b, r, t, 'bowl', f, 0.7, a, 0.03)); air(b, r, 0, 0.9, [0, 1, 0.3, 0], [[[900, 2100], 1.4, 0.08]]); });
  def('finest', -15, 6, 1, 0.9, (b, r) => {
    thud(b, 0.05, 72, 36, 0.8, 1); strike(b, r, 0.05, 'bell', 146.8, 1.6, 0.55, 0.004); strike(b, r, 0.34, 'bowl', 293.7, 1.2, 0.35, 0.03); strike(b, r, 0.62, 'bowl', 349.2, 1.1, 0.28, 0.03); strike(b, r, 1, 'bowl', 440, 1.2, 0.26, 0.04); coins(b, r, 5, 0.05, 0.4, 0.12);
  });

  // far things, used by the ambience
  def('drip', -33, 0.3, 7, 1, (b, r) => { const f = 750 + r() * 900; air(b, r, 0, 0.006, { a: 0.0004, k: 700 }, [[3200, 1.2, 0.4]]); bubble(b, 0.012, f, 1.55, 0.07, 1); if (r() < 0.4) bubble(b, 0.09, f * 1.3, 1.4, 0.04, 0.3); });
  def('settle', -29, 2.2, 4, 1, (b, r) => { air(b, r, 0, 1.8, [0, 1, 0.4, 0.6, 0.2, 0], [[80, 1, 1], [210, 1.5, 0.5]]); scatter(r, 7, 0.2, 1.7, 1.2, (t, a) => strike(b, r, t, 'stone', 280 + r() * 700, 0.014, a * 0.6)); });
  def('scratch', -33, 1.5, 4, 1, (b, r) => { for (let t = 0, i = 0; i < 4; i++, t += 0.24 + r() * 0.16) bank(b, slips(r, 0.16, [170, 260], 0.8, [0, 1, 0.6, 0], 0.5), t, [[1700, 5, 0.6], [2900, 6, 0.6], [700, 3, 0.3]]); });
  def('chain', -32, 1.4, 4, 1, (b, r) => scatter(r, 13, 0, 1.1, 0.9, (t, a) => strike(b, r, t, 'iron', 620 + r() * 800, 0.03, a * 0.5)));
  def('farBell', -31, 7, 2, 1, (b, r) => { strike(b, r, 0, 'bell', 98, 1.9, 0.7, 0.03); air(b, r, 0, 2, [0, 1, 0.4, 0], [[70, 1, 0.3]]); });
  /* Something large, asleep two rooms away: in, a stop, out */
  def('breathing', -32, 5.2, 3, 1, (b, r) => {
    air(b, r, 0, 1.7, [0, 0.3, 0.8, 1, 0], [[[210, 340], 3, 1], [[620, 900], 4, 0.4]]); const q = 27 + r() * 5;
    bank(b, throat(r, 2.4, [q, q * 0.9, q * 0.75], 0.9, 2, [0, 1, 0.8, 0.45, 0.2, 0]), 2.2, [[[300, 190], 3, 1], [[760, 480], 5, 0.4], [90, 1.5, 0.3]]);
  });
  def('rubble', -31, 1.8, 4, 1, (b, r) => { let t = 0, g = 0.3; for (let i = 0; i < 6; i++) { strike(b, r, t, 'stone', 420 + r() * 500, 0.018, 0.9 - i * 0.12); t += g * (0.7 + r() * 0.6); g *= 0.8; } air(b, r, 0, 1.4, [0, 0.5, 1, 0.3, 0], [[1800, 0.8, 0.06]]); });
  def('dog', -28, 1.4, 3, 1, (b, r, v) => {
    for (let i = 0, t = 0; i < 2 + v; i++, t += 0.34 + r() * 0.12) bank(b, throat(r, 0.17, [250, 400, 230], 0.35, 0.3, [0, 1, 0.6, 0]), t, [[[600, 950, 550], 4, 1], [1600, 5, 0.4]]);
  });
  def('creak', -29, 1.5, 4, 0.4, (b, r) => bank(b, slips(r, 1.3, [24, 52 + r() * 25, 36, 20], 0.4, [0, 0.7, 1, 0.4, 0.6, 0], 0.05), 0, [[330, 16, 0.7], [720, 22, 0.6], [1290, 22, 0.3]]));
  def('ember', -26, 0.12, 10, 0.05, (b, r) => { crackle(b, r, 1 + Math.floor(r() * 4), 0, 0.07, 1); });

  /* ---------- rendering in idle time ---------- */
  const seedOf = (name, v) => { let h = 7 + v * 7919; for (let i = 0; i < name.length; i++) h = Math.imul(h, 31) + name.charCodeAt(i) | 0; return h; };
  const render = (name, v) => { const s = S[name], b = new Float32Array(Math.ceil(s.len * SR)); s.make(b, VM.rng(seedOf(name, v)), v); return finish(b); };
  let ac = null, offline = false, bus = null, send = null, music = null, master = null, veil = null, front = null, hush = null, hushWet = null, rooms = null, size = 0.5, timer = 0, voices = 0, placeName = '';
  const jobs = []; let pumping = false;
  const idle = fn => window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 24);
  const pump = () => { const j = jobs.shift(); if (!j) { pumping = false; return; } try { j(); } catch (e) { /* one lost sound is not worth a stop */ } idle(pump); };
  const later = fn => { jobs.push(fn); if (!pumping && !offline) { pumping = true; idle(pump); } };
  const wrap = (data, rate) => { const a = ac.createBuffer(1, data.length, rate || SR); a.getChannelData(0).set(data); return a; };
  const ready = (name, v) => S[name].bufs[v] || (S[name].bufs[v] = wrap(render(name, v)));
  const bufferOf = name => {
    const s = S[name]; let have = 0; while (s.bufs[have]) have++;
    if (!have) { ready(name, 0); have = 1; }
    s.turn = (s.turn + 1 + (have > 3 && Math.random() < 0.3 ? 1 : 0)) % have; // round robin that sometimes skips one
    return s.bufs[s.turn];
  };

  /* ---------- rooms and master ---------- */
  /* The open village throws back two house walls; under ground the same vault is heard small or large */
  const ROOM = {
    village: { len: 0.9, k: 9, build: 0.004, low: 0.12, high: 0.1, dies: 6, body: 0.2, taps: [0.019, 0.034, 0.061, 0.118, 0.123, 0.207], tap: 1.5 },
    small: { len: 1.3, k: 5.2, build: 0.006, low: 0.07, high: 0.42, dies: 4.5, body: 1, taps: [0.004, 0.007, 0.011, 0.013, 0.019, 0.026, 0.033], tap: 1.1 },
    hall: { len: 4.4, k: 1.5, build: 0.045, low: 0.028, high: 0.4, dies: 2.3, body: 1, taps: [0.013, 0.022, 0.031, 0.037, 0.052, 0.061, 0.083, 0.104, 0.131], tap: 0.9 }
  };
  function echo(kind) {
    const m = ROOM[kind], rate = ac.sampleRate, n = Math.floor(rate * m.len), a = ac.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) {
      const d = a.getChannelData(c), r = VM.rng(91 + c * 17 + n); let y = 0, z = 0, x1 = 0, h = 0;
      for (let i = 0; i < n; i++) { // the treble dies first
        const t = i / rate, cut = m.low + m.high * Math.exp(-t * m.dies); y += ((r() * 2 - 1) - y) * cut; z += (y - z) * Math.min(1, cut * 1.6);
        d[i] = z * m.body * Math.min(1, t / m.build) * Math.exp(-t * m.k) * (1 - t / m.len) / Math.sqrt(cut);
      }
      m.taps.forEach((t, k) => {
        const s = Math.floor(rate * t * (1 + r() * 0.16)), g = (r() < 0.5 ? -1 : 1) * m.tap * (1 - k / m.taps.length * 0.65);
        for (let i = 0; i < 40 && s + i < n; i++) d[s + i] += g * Math.exp(-i / 9) * (1 - i / 40) * 0.4;
      });
      for (let i = 0; i < n; i++) { const x = d[i]; h = x - x1 + 0.985 * h; x1 = x; d[i] = h; }
    }
    return a;
  }
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  function boot(ctx) {
    ac = ctx; offline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
    for (const k in S) { S[k].bufs = []; S[k].turn = 0; } voices = 0; jobs.length = 0; for (const k in last) delete last[k];
    /* the compressor lifts everything by 0.6 * its reduction at full scale; the next gain takes that back */
    const lim = ac.createDynamicsCompressor(), back = gain(dB(-0.6 * (8 - 8 / 20))), clip = ac.createWaveShaper(), curve = new Float32Array(2049);
    lim.threshold.value = -8; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.16;
    for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
    clip.curve = curve;
    master = gain(level(), lim); lim.connect(back); back.connect(clip); clip.connect(ac.destination);
    /* world and music pass the veil, which closes when the hero is hurt; front goes round it */
    veil = ac.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = OPEN; veil.Q.value = 0.3; veil.connect(master); thin = OPEN; still = { db: 0, end: 0 };
    front = gain(dB(BASE_DB), master); bus = gain(dB(BASE_DB), veil); send = gain(1); hush = gain(1, veil); hushWet = gain(1, send); music = gain(1, hush);
    rooms = {};
    for (const k in ROOM) {
      const c = ac.createConvolver(), g = gain(0, veil); send.connect(c); c.connect(g); rooms[k] = g;
      if (offline) c.buffer = echo(k); else later(() => { c.buffer = echo(k); });
    }
    if (VM.music) VM.music.boot(api());
    // common ones first, so that the first fight is not the slowest
    const order = ['uiClick', 'stepMud', 'stepStone', 'emberCast', 'emberFly', 'emberBurst', 'boneHit', 'boneStep', 'swish', 'heroHurt', 'boneCollapse'];
    for (const k in S) if (order.indexOf(k) < 0 && !S[k].deep) order.push(k); // deep: made on the way into its level
    if (!offline) for (let v = 0; v < 10; v++) for (const k of order) if (v < S[k].n) later(() => ready(k, v));
    if (placeName) { const p = placeName; placeName = ''; setPlace(p); }
  }
  const api = () => ({ ac, SR, TAU, bus: music, send: hushWet, master: hush, play, later, offline, wrap, gain, dB, at, pluck, bank, finish });

  /* Music and ambience step back by db, stay there for hold seconds and return slowly. A smaller step never cuts a deeper one short */
  let still = { db: 0, end: 0 }, thin = 0;
  function duck(db, hold, down, up, when) {
    if (!ac) return; const t = Math.max(ac.currentTime, when || 0);
    if (t < still.end && db < still.db) return;
    still = { db, end: t + hold }; for (const g of [hush.gain, hushWet.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(db >= 60 ? 0 : dB(-db), t, down || 0.05); g.setTargetAtTime(1, t + hold, up || 0.6); }
  }
  const OPEN = 15500;
  function veilTo(f, slow) { if (Math.abs(f - thin) < thin * 0.04) return; thin = f; veil.frequency.setTargetAtTime(f, ac.currentTime, slow); }
  /* Under ground the echo follows the room the hero stands in; passages count as small */
  function measure(quick) {
    const h = VM.hero, w = VM.world, t = ac.currentTime, below = placeName === 'crypt'; let k = 0.22;
    if (below && h && w && w.rooms) for (const q of w.rooms) if (h.x >= q.x && h.y >= q.y && h.x <= q.x + q.w && h.y <= q.y + q.h) { k = VM.clamp((Math.sqrt(q.w * q.h) - 5) / 10, 0.1, 1); break; }
    if (!quick && Math.abs(k - size) < 0.02) return; size = k;
    const slow = offline ? 0.001 : 0.5; rooms.village.gain.setTargetAtTime(below ? 0 : 0.8, t, slow);
    rooms.small.gain.setTargetAtTime(below ? 0.8 * Math.cos(k * Math.PI / 2) : 0, t, slow); rooms.hall.gain.setTargetAtTime(below ? 0.95 * Math.sin(k * Math.PI / 2) : 0, t, slow);
  }

  /* ---------- playing ---------- */
  const last = {};
  function play(name, o) {
    const s = S[name]; if (!s || !ac || !on || (!offline && ac.state !== 'running')) return;
    o = o || {};
    try {
      const now = ac.currentTime, t = Math.max(now, o.when || now + (o.delay || 0));
      if (!o.when && last[name] !== undefined && Math.abs(t - last[name]) < 0.045) return;
      if (voices > 40 || (voices > 24 && s.db < -22)) return;
      if (!o.when) last[name] = t;
      let pan = o.pan || 0, vol = o.vol === undefined ? 1 : o.vol, far = 0, cut = o.lp || 15000;
      const h = VM.hero;
      if (o.x !== undefined && o.y !== undefined && h && h.x !== undefined) {
        const dx = o.x - h.x, dy = o.y - h.y; far = Math.hypot(dx, dy);
        if (far > 30) return;
        pan = VM.clamp((dx - dy) / 12, -0.85, 0.85); vol *= 1 / (1 + far * far / 42); cut = Math.max(500, cut * Math.exp(-far / 9));
        if (far > 1.5 && far < 24 && VM.world && VM.world.place === 'crypt' && VM.world.cell && !VM.sight(h.x, h.y, o.x, o.y)) { vol *= 0.6; cut = Math.max(380, cut * 0.35); }
      }
      if (vol < 0.004) return;
      const src = ac.createBufferSource(); src.buffer = bufferOf(name);
      src.playbackRate.value = (o.rate || 1) * (0.96 + Math.random() * 0.08);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(cut, ac.sampleRate * 0.45); f.Q.value = 0.4;
      const g = gain(vol * dB(s.db + (Math.random() - 0.5) * 2.4));
      src.connect(f); f.connect(g);
      let end = g;
      if (ac.createStereoPanner) { end = ac.createStereoPanner(); end.pan.value = pan; g.gain.value *= 1.41 - 0.41 * Math.abs(pan); g.connect(end); }
      end.connect(o.front ? front : o.amb ? hush : bus);
      const w = gain((o.wet === undefined ? s.wet : o.wet) * (1 + Math.min(2, far / 7)), o.amb ? hushWet : send); end.connect(w);
      voices++; src.onended = () => { voices--; end.disconnect(); w.disconnect(); };
      src.start(t); return src;
    } catch (e) { /* sound must never stop the game */ }
  }

  let floor = 1;
  function setPlace(name) {
    const lv = name === 'crypt' && VM.world && VM.world.level || 1;
    if (name === placeName && lv === floor) return;
    placeName = name; floor = lv; if (!ac) return;
    measure(true);
    if (lv > 1 && !offline) for (let v = 0; v < 6; v++) for (const k in S) if (S[k].deep === lv && v < S[k].n && !S[k].bufs[v]) later(() => ready(k, v));
    if (VM.music) VM.music.place(name);
  }

  /* ---------- settings, start and rest ---------- */
  const KEY = 'vessenmoor-sound';
  let on = true, volume = 0.8;
  try { on = localStorage.getItem(KEY) !== 'off'; const v = parseFloat(localStorage.getItem(KEY + '-volume')); if (v >= 0 && v <= 1) volume = v; } catch (e) { /* storage blocked: defaults */ }
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* not saved */ } };
  const level = () => on ? Math.pow(volume / 0.8, 1.6) : 0; // 0.8 on the slider is the level everything is balanced for
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  let nap = 0;
  function settle() {
    if (!ac || offline) return;
    clearTimeout(nap);
    master.gain.setTargetAtTime(level(), ac.currentTime, 0.05);
    if (on && !hidden()) { if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } }
    else nap = setTimeout(() => { if ((!on || hidden()) && ac.state === 'running') { const p = ac.suspend(); if (p && p.catch) p.catch(() => {}); } }, 300);
  }
  let beat = 0;
  function tick() {
    if (!ac || !on || ac.state !== 'running') return;
    const h = VM.hero, now = ac.currentTime;
    const out = placeName !== 'camp' && h && h.d, dead = out && (h.state === 'dead' || h.life <= 0), worry = out && !dead ? VM.clamp(1 - h.life / (h.d.lifeMax * 0.25), 0, 1) : 0;
    veilTo(dead ? 420 : worry > 0 ? 4200 - 2900 * worry : OPEN, dead ? 0.5 : 0.7);
    if (worry > 0 && now > beat) { play('heart', { vol: 0.6 + worry * 0.6, front: true }); beat = now + 1.05 - worry * 0.35; }
    if (placeName === 'crypt') measure();
    if (VM.music) VM.music.tick(now, now + 1.4);
  }
  function wake() {
    try {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !on) return; boot(new AC({ latencyHint: 'interactive' })); timer = setInterval(() => { try { tick(); } catch (e) { /* skip a beat */ } }, 300); }
      if (on && ac.state !== 'running') settle();
    } catch (e) { /* no sound on this machine */ }
  }
  if (typeof window.addEventListener === 'function') {
    ['pointerdown', 'keydown', 'touchend'].forEach(n => window.addEventListener(n, wake, { passive: true }));
    window.addEventListener('visibilitychange', settle);
  }

  VM.sound = {
    wake, play, duck, place: setPlace,
    get on() { return on; }, set on(v) { on = !!v; keep(KEY, on ? 'on' : 'off'); if (on && !ac) wake(); settle(); },
    get volume() { return volume; }, set volume(v) { volume = VM.clamp(+v || 0, 0, 1); keep(KEY + '-volume', volume); settle(); },
    step(ground) { play({ cobble: 'stepStone', stone: 'stepStone', plank: 'stepWood', wood: 'stepWood', water: 'stepWater' }[ground] || 'stepMud'); },
    kit: { def, S, hiss, slips, throat, bank, air, strike, thud, bubble, scatter, crackle, rattle, wet, cloth, choir, anvil, quake, p },
    lab: { S, SR, render, boot, jobs, dsp: { at, pluck, bank, finish }, tick, get nodes() { return { hush, veil, front, rooms }; } }
  };

  /* ---------- what the game says, and what it sounds like ---------- */
  function p(o, vol, delay) { return { x: o && o.x, y: o && o.y, vol, delay }; }
  const own = f => VM.voices && VM.voices[f.k]; // foes of the lower levels, sound2.js
  const sexton = f => f.k === 'sexton' || /sexton/i.test(f.name || '');
  const nearest = (x, y) => { let best = null, bd = 4; for (const f of (VM.world && VM.world.foes) || []) { const d = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y); if (d < bd) { bd = d; best = f; } } return best; };
  const FEEL = { sword: 'dropMetal', axe: 'dropMetal', shield: 'dropMetal', helm: 'dropMetal', staff: 'dropWood', wand: 'dropWood', robe: 'dropCloth', hood: 'dropCloth', boots: 'dropCloth',
    potion: 'dropGlass', scroll: 'dropPaper', tome: 'dropPaper', ring: 'dropRing', amulet: 'dropRing' };
  const feel = it => it ? FEEL[it.kind] || 'dropCloth' : 'gold';
  const RARE = [null, 'fine', 'finer', 'finest'], rare = (it, o) => { const k = it && RARE[it.magic]; if (!k) return; play(k, o); if (it.magic === 3) duck(12, 1.6, 0.08, 1.2); };
  let cued = []; // cinematic sounds still to come; a skipped scene takes them back
  const cue = (name, delay, vol) => { const s = play(name, { delay, vol, front: true }); if (s) cued.push({ s, at: ac.currentTime + delay }); };
  const hear = {
    cine(e) {
      if (!ac) return;
      if (!e.on) { for (const c of cued) if (c.at > ac.currentTime + 0.05) try { c.s.stop(); } catch (x) { /* already over */ } cued = []; return; }
      if (e.name === 'arrive') { duck(9, 3, 0.3, 2); cue('title', 0.75); }
      else if (e.name === 'descend') { duck(14, 2.5, 0.2, 2); cue('under', 0.1); cue('farBell', 2.6, 1.6); }
      else if (e.name === 'sexton') duck(60, 1.4, 0.09, 1.6); // nothing at all until the bell
      else if (e.name === 'sextonFalls') duck(60, 3.2, 0.15, 2.5);
      else if (e.name === 'heroFalls') duck(16, 3.5, 0.3, 2);
    },
    toll(e) { play(e.crack ? 'crack' : 'toll', { vol: Math.min(1.2, (e.power || 1) * (e.crack ? 1.25 : 1)), front: true }); if (!e.crack) duck(18, 1.6, 0.03, 1.5); },
    boss(e) { const f = e.foe || {}, V = own(f); if (V) V.boss(f, e.phase); else if (e.phase === 'rage') { duck(20, 1.4, 0.05, 0.8); play('roar', p(f, 1.2)); } else if (e.phase === 'wake') play('ironDrag', p(f, 1.4, 1.9)); else if (e.phase === 'dead') play('fall', p(f, 1.2)); if (VM.music.boss) VM.music.boss(e.phase); },
    ambush(e) { duck(60, 0.5, 0.03, 0.7); play('ambush', p(e, 1.1)); },
    crit(e) { play('crit', p(e.foe)); duck(5, 0.12, 0.02, 0.3); },
    overkill(e) { play('overkill', p(e.foe)); duck(7, 0.2, 0.02, 0.4); },
    cleared() { play('cleared', { delay: 1.6, front: true }); duck(14, 5, 0.8, 3); },
    urn(e) { play('urn', p(e.prop)); },
    step(e) {
      if (e.who !== 'foe') { play({ stone: 'stepStone', wood: 'stepWood', water: 'stepWater' }[e.surface] || 'stepMud'); return; }
      const f = e.foe || nearest(e.x, e.y); if (!f || f.k === 'cantor') return;
      if (own(f)) { if (own(f).step) play(own(f).step, p(e)); return; }
      if (sexton(f)) play('ironDrag', p(e));
      play(f.k === 'gnawer' ? 'clawStep' : f.k === 'warden' || sexton(f) ? 'wardStep' : 'boneStep', p(e));
    },
    cast(e) { play({ ember: 'emberCast', shard: 'shardCast', skyfork: 'skyfork', cinderwall: 'fireWall', mend: 'mend', lantern: 'lantern' }[e.spell] || 'swish'); },
    shot(e) { const k = { ember: 'emberFly', shard: 'shardFly', void: 'voidFly' }[e.k]; if (k) play(k, p(e)); },
    burst(e) { const k = { ember: 'emberBurst', shard: 'shardBurst', void: 'voidBurst', fork: 'spark', wallfire: 'spark', slam: 'slam' }[e.k]; if (k) play(k, p(e)); if (e.k === 'slam') duck(6, 0.2, 0.02, 0.4); },
    hit(e) {
      if (e.tick) { play('spark', p(e.foe, 0.25)); return; }
      const f = e.foe || {}, blunt = !e.elem || !/fire|frost|spark|void/.test(e.elem);
      if (blunt) play('staffHit', p(f));
      if (own(f)) { play(own(f).hurt, p(f, blunt ? 1 : 0.6)); return; }
      if (f.k === 'gnawer') { play('fleshHit', p(f, blunt ? 1 : 0.6)); if (Math.random() < 0.45) play('yelp', p(f)); } else play(f.k === 'cantor' ? 'clothHit' : 'boneHit', p(f, blunt ? 1 : 0.6));
    },
    block(e) { play('block', p(e.foe)); },
    miss() { play('swish'); },
    heroHit(e) { const now = ac ? ac.currentTime : 0; play('clothHit', { vol: 0.8 }); if (e.dmg > 0 && now > (hear.sore || 0)) { play('heroHurt'); hear.sore = now + 0.55; } },
    heroDead() { hear.fell = true; play('heroDeath', { front: true }); },
    kill(e) {
      const f = e.foe || {};
      if (own(f)) play(own(f).die, p(f)); else if (f.k === 'gnawer') play('gnawDeath', p(f)); else if (f.k === 'cantor') play('cantorDeath', p(f));
      else { play('boneCollapse', p(f)); if (f.k === 'warden') play('dropMetal', p(f, 1, 0.45)); }
    },
    foeAttack(e) { // the blow lands .45 s in
      const f = e.foe || {}; if (e.blow === 'raise') return;
      if (own(f)) own(f).attack(f, e.blow); else if (sexton(f)) { play('swishBig', p(f, 1, 0.12)); if (e.blow !== 'slam') play('slam', p(f, 0.45, 0.45)); } else if (f.k === 'gnawer') play('bite', p(f, 1, 0.14));
      else if (f.k === 'cantor') play('cantorBolt', p(f, 1, 0.05)); else play(f.k === 'warden' ? 'swishBig' : 'swish', p(f, 1, 0.24));
    },
    foeWake(e) { const f = e.foe || {}; if (own(f)) { if (own(f).wake) play(own(f).wake, p(f)); return; } play({ warden: 'wakeWarden', gnawer: 'wakeGnawer', cantor: 'cantorBreath' }[f.k] || 'wakeRisen', p(f)); if (f.k === 'gnawer') play('pant', p(f, 1, 1.3)); },
    raise(e) { play('raise', p(e.foe)); },
    levelup() { play('levelUp'); },
    drop(e) { const d = e.drop || {}; play(feel(d.item), p(d)); rare(d.item, p(d, 1, 0.12)); },
    pickup(e) { if (e.item) { play('uiPick'); play(feel(e.item), { vol: 0.35 }); if (e.item.magic) play(RARE[Math.min(2, e.item.magic)], { vol: 0.5 }); } else play('gold'); },
    equip(e) { play('uiPut'); play(feel(e.item), { vol: 0.4 }); },
    drink() { play('gulp'); }, read() { play('scroll'); }, learn() { play('tome'); },
    chest(e) { play('chest', p(e.prop)); }, barrel(e) { play('barrel', p(e.prop)); }, tomb(e) { play('tomb', p(e.prop)); },
    talk() { play('dropCloth', { vol: 0.5 }); },
    buy() { play('trade'); }, sell() { play('trade'); }, repair() { play('repair'); },
    place(e) { const fell = hear.fell; hear.fell = false; if (!fell && placeName && placeName !== 'camp' && e.place !== 'camp' && (!ac || ac.currentTime > (hear.gate || 0))) play('stairs'); setPlace(e.place); },
    portal() { hear.gate = ac ? ac.currentTime + 4 : 0; play('portal'); },
    nomana() { play('noMana'); }, full() { play('full'); },
    ui(e) { play({ open: 'uiOpen', close: 'uiClose', pick: 'uiPick', put: 'uiPut' }[e.k] || 'uiClick'); },
    bell(e) { play('bell', e.x === undefined ? { lp: 2600 } : p(e)); },
    hammer(e) { play('hammer', e.x === undefined ? { vol: 0.35, lp: 3000 } : p(e)); }
  };
  Object.keys(hear).forEach(k => VM.on(k, hear[k]));
})();
