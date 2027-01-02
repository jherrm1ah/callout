// The sound of an engine, worked out from the engine: each cylinder that fires sends a blow of gas down its pipe. Which bank it belongs to, how
// long the pipe is, how evenly the blows come and how open the silencer is make a big V8 lope and growl, a V12 wail and a diesel hammer.
// render() gives one seamless loop at one speed of the engine; engine.js fades between a few of them and bends them a little. Plain numbers, so the
// tests can measure it: no recording is used.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.GROWL = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RATE = 24000, PI = Math.PI;
  // order: the bank each firing goes to, in turn. pipe: metres of exhaust per bank. open: where the silencer starts to take the top off, Hz. rasp: how
  // much torn gas is in it. lump: how uneven the cylinders are. lo, top: turns a minute at idle and at the limit. hit: a diesel's knock. body: [Hz, how strong].
  const E = {
    concept: { order: '010101', pipe: [1.7, 1.86], open: 3000, rasp: .5, lump: .10, lo: 950, top: 7600, body: [330, 1.0] },
    veyronis: { order: '0123012301230123', pipe: [2.3, 2.5, 2.2, 2.6], open: 2100, rasp: .55, lump: .16, lo: 820, top: 6700, body: [210, 1.3] },
    auron: { order: '0101010101', pipe: [1.25, 1.33], open: 5200, rasp: .55, lump: .09, lo: 1050, top: 8600, body: [520, 1.0] },
    b8v: { order: '01011010', pipe: [2.2, 2.45], open: 2600, rasp: .55, lump: .20, lo: 780, top: 6900, body: [190, 1.4] },
    b8k: { order: '01011010', pipe: [2.5, 2.7], open: 2300, rasp: .5, lump: .17, lo: 760, top: 6600, body: [215, 1.3] },
    fiend: { order: '01011010', pipe: [1.5, 1.62], open: 3400, rasp: .8, lump: .30, lo: 690, top: 6200, body: [165, 1.6] },
    vanta: { order: '01010101', pipe: [1.8, 1.95], open: 3100, rasp: .6, lump: .13, lo: 880, top: 8000, body: [270, 1.1] },
    razor: { order: '010101010101', pipe: [1.15, 1.22], open: 5600, rasp: .5, lump: .07, lo: 1050, top: 9200, body: [480, 1.0] },
    mantis: { order: '01010101', pipe: [1.45, 1.6], open: 3900, rasp: .65, lump: .12, lo: 950, top: 8400, body: [350, 1.1] },
    brute: { order: '01011010', pipe: [1.9, 2.05], open: 2900, rasp: .7, lump: .25, lo: 720, top: 6400, body: [175, 1.5] },
    kestrel: { order: '010101', pipe: [1.3, 1.5], open: 4400, rasp: .6, lump: .14, lo: 920, top: 8600, body: [420, 1.1] },
    grudge: { order: '01011010', pipe: [1.2, 1.3], open: 3300, rasp: .9, lump: .32, lo: 660, top: 5900, body: [150, 1.7] },
    anvil: { order: '01011010', pipe: [3.1, 3.3], open: 1700, rasp: .5, lump: .15, lo: 640, top: 4300, hit: .55, body: [140, 1.6] },
    mastodon: { order: '000000', pipe: [3.8], open: 1400, rasp: .45, lump: .12, lo: 560, top: 3300, hit: .7, body: [115, 1.8] },
    outrider: { order: '01011010', pipe: [2.1, 2.2], open: 2200, rasp: .7, lump: .2, lo: 680, top: 4900, hit: .45, body: [155, 1.6] },
  };
  /** One loop of engine `id` at `rpm`: {data, rate, rpm}. It ends where it begins. */
  function render(id, rpm, secs = 1.5) {
    const e = E[id] || E.b8v, n = e.order.length, cyc = Math.max(4, Math.round(secs * rpm / 120)), L = Math.round(cyc * 120 / rpm * RATE), T = L / cyc, banks = e.pipe.length, B = e.pipe.map(() => new Float32Array(L)), N = e.pipe.map(() => new Float32Array(L));
    let s = 7 + Math.round(rpm); for (const c of id) s = s * 31 + c.charCodeAt(0) | 0; s = Math.abs(s) % 2147483646 + 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, sym = () => rnd() * 2 - 1;
    const own = [...e.order].map(() => [1 + e.lump * 1.5 * sym(), sym() * .0006]), quick = Math.min(1, rpm / 7000), rise = (.0011 - .0006 * quick) * RATE, fall = (.0062 - .0042 * quick) * RATE, far = Math.ceil(fall * 7);
    for (let c = 0; c < cyc; c++) for (let i = 0; i < n; i++) {
      const b = +e.order[i] % banks, at = (c + i / n) * T + own[i][1] * RATE + sym() * T * .0025, g = own[i][0] * (1 + e.lump * .55 * sym()), i0 = Math.ceil(at);
      for (let k = 0; k < far; k++) { const t = i0 + k - at, v = g * (1 - Math.exp(-t / rise)) * Math.exp(-t / fall), j = ((i0 + k) % L + L) % L; B[b][j] += v; N[b][j] += v * v; }
      if (e.hit) { const w = 2 * PI * (1150 + 240 * sym()) / RATE; for (let k = 0; k < 130; k++) B[b][((i0 + k) % L + L) % L] += e.hit * .34 * g * Math.sin(k * w) * Math.exp(-k / 26); }   // fuel that goes off all at once knocks on the iron
    }
    const out = new Float32Array(L);
    for (let b = 0; b < banks; b++) {
      // gas torn at the valve, then the pipe: what comes back from its open end is turned over and duller each time
      const x = B[b], d = Math.max(2, Math.round(2 * e.pipe[b] / 510 * RATE)), y = new Float32Array(L), kl = 1 - Math.exp(-2 * PI * 1500 / RATE), kn = 1 - Math.exp(-2 * PI * Math.min(7000, e.open * 1.5) / RATE), kh = 1 - Math.exp(-2 * PI * 260 / RATE); let lp = 0, n1 = 0, n2 = 0, mean = 0; for (let i = 0; i < L; i++) mean += x[i] / L;
      const hiss = new Float32Array(L); for (let i = 0; i < L; i++) hiss[i] = sym(); for (let pass = 0; pass < 3; pass++) for (let i = 0; i < L; i++) { lp += (y[(i - d + L) % L] - lp) * kl; n1 += (hiss[i] - n1) * kn; n2 += (n1 - n2) * kh; y[i] = x[i] - mean + e.rasp * 1.9 * (n1 - n2) * Math.min(1.4, N[b][i]) - .52 * lp; }
      for (let i = 0; i < L; i++) out[i] += y[i];
    }
    // the silencer, the body of the car humming along, and the gas pushing back on itself when it is loud
    const two = (type, f, q, gain) => { const w = 2 * PI * f / RATE, c = Math.cos(w), a = Math.sin(w) / 2 / q, A = Math.pow(10, (gain || 0) / 40); let b0, b1, b2, a0, a1, a2; if (type === 'low') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else if (type === 'high') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A; }
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let pass = 0; pass < 2; pass++) for (let i = 0, src = pass ? null : out.slice(); i < L; i++) { if (!pass) { const v = src[i], r = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = r; if (i === L - 1) pend.push([src]); } else { const v = pend[pend.length - 1][0][i], r = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = r; out[i] = r; } } pend.pop(); }, pend = [];
    // what reaches the ear from the end of a pipe is how fast the gas changes, not how much there is: the edge of every blow
    { const k = 1 - Math.exp(-2 * PI * 620 / RATE); let l = 0; const src = out.slice(); for (let pass = 0; pass < 2; pass++) for (let i = 0; i < L; i++) { l += (src[i] - l) * k; out[i] = (src[i] - l) * 2.6 + l * .42; } }
    two('high', 38, .7); two('peak', e.body[0], .8, 4.5 * e.body[1]); two('peak', e.body[0] * 3.1, 1, 5); two('low', e.open * (.75 + .5 * quick), .75);
    let sum = 0; for (let i = 0; i < L; i++) sum += out[i] * out[i]; const k = 1 / Math.sqrt(sum / L); for (let i = 0; i < L; i++) out[i] = Math.tanh(out[i] * k * .42 + .12) - Math.tanh(.12); let m = 0; for (let i = 0; i < L; i++) m += out[i] / L; sum = 0; for (let i = 0; i < L; i++) { out[i] -= m; sum += out[i] * out[i]; } const q = .24 / Math.sqrt(sum / L); for (let i = 0; i < L; i++) out[i] *= q;
    return { data: out, rate: RATE, rpm: cyc * 120 * RATE / L };
  }
  /** The speeds of the engine that get a loop of their own: idle, and three more up to the limit. */
  const steps = (id) => { const e = E[id] || E.b8v, r = e.top * .94 / e.lo; return [0, 1, 2, 3].map((k) => e.lo * Math.pow(r, k / 3)); };
  /** How loud each loop is at this speed: two neighbours share the work, and together they stay equally loud. */
  function mix(st, rpm) { const g = st.map(() => 0), k = Math.max(0, Math.min(st.length - 1, Math.log(rpm / st[0]) / Math.log(st[1] / st[0]))), i = Math.min(st.length - 2, k | 0), t = Math.max(0, Math.min(1, (k - i - .2) / .6)); g[i] = Math.cos(t * PI / 2); g[i + 1] = Math.sin(t * PI / 2); return g; }
  return { E, RATE, render, steps, mix };
});
