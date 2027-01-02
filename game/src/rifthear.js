// What Riftfall sounds like when nobody shoots: wind, leaves, birds by day and crickets at sunset, gulls and surf by the
// water, rain; and what is underfoot. Everything is worked out here once, nothing is downloaded.
// Exposes window.RIFTHEAR {tick(dt, o), step(x, z, y, road, vol, rate), under(x, z, y, road), stop(), levels}.
(() => {
  if (!window.RIFTWORLD || typeof audio !== 'function') return;
  const WD = RIFTWORLD, PI = Math.PI, SR = 22050, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const far = { x: 1e6, z: 1e6 }, place = (id) => WD.PLACES.find((p) => p.id === id) || far;
  /** Everything that makes the sounds, on its own: it is sent as text to another thread (soundwork.js), so it may use nothing from outside. */
  function workshop() {
  const PI = Math.PI, SR = 22050, rnd = Math.random, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  /** Noise through a resonant filter that stays calm at any pitch; next(noise) gives what is left around the pitch. */
  const filter = () => { let p = 0, r = 0; return (x, f, q) => { const g = Math.tan(PI * Math.min(.45, f / SR)), a1 = 1 / (1 + g * (g + 1 / q)), v3 = x - r, v1 = a1 * p + g * a1 * v3, v2 = r + g * v1; p = 2 * v1 - p; r = 2 * v2 - r; return v1 / q; }; };
  /** Adds such noise to d: f(t) the pitch in hertz, a(t) how loud. */
  function band(d, f, q, a) { const F = filter(); for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] += F(rnd() * 2 - 1, f(t), q) * a(t); } }
  /** The end runs into the beginning, so that a loop has no seam. */
  const seam = (d, n) => { const m = d.length - n, o = d.slice(0, m); for (let i = 0; i < n; i++) { const k = i / n; o[i] = d[i] * Math.sqrt(k) + d[m + i] * Math.sqrt(1 - k); } return o; };
  const level = (d, top) => { let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= top / m; return d; };
  const chirp = (d, at, len, f, a) => { let p = 0; for (let i = 0, n = len * SR | 0, s = at * SR | 0; i < n && s + i < d.length; i++) { const t = i / n; p += 2 * PI * f(t) / SR; d[s + i] += Math.sin(p) * Math.sin(PI * t) ** .7 * a; } };
  const LOOPS = {
    wind: [9, (d) => { band(d, (t) => 260 + 90 * Math.sin(t * .9) + 50 * Math.sin(t * 2.3), 1.1, (t) => .7 + .3 * Math.sin(t * .7 + 1)); band(d, (t) => 520 + 160 * Math.sin(t * 1.4 + 2), 5, (t) => .12 + .1 * Math.sin(t * 1.1)); }],
    leaves: [8, (d) => { band(d, () => 3100, .7, (t) => .35 + .3 * Math.sin(t * .8) ** 2 + .2 * Math.sin(t * 2.1 + 1) ** 2); band(d, () => 1500, .8, (t) => .25 + .15 * Math.sin(t * 1.3 + .4)); }],
    surf: [13, (d) => { for (const [o, k] of [[0, 1], [6.6, .8]]) band(d, (t) => 420 + 1500 * Math.exp(-(((t - o - 13 * Math.round((t - o) / 13)) - 2) ** 2) / 3), .7, (t) => { const u = (t - o + 26) % 13; return k * (u < 2.4 ? sm(u / 2.4) : Math.exp(-(u - 2.4) * .55)); }); band(d, () => 300, .8, () => .16); }],
    rain: [6, (d) => { band(d, () => 4200, .6, () => .5); band(d, () => 1100, .7, () => .28); for (let k = 0; k < 420; k++) { const s = rnd() * (d.length - 500) | 0, f = 900 + rnd() * 2600, a = .5 + rnd() * 1.6; for (let i = 0; i < 400; i++) d[s + i] += Math.sin(i / SR * 2 * PI * f) * Math.exp(-i / 60) * a; } }],
    crickets: [4, (d) => { for (const [f, r, o, a] of [[4300, 15, 0, 1], [4750, 17, .3, .6], [3900, 13, .7, .5]]) for (let i = 0; i < d.length; i++) { const t = i / SR, on = Math.max(0, Math.sin(2 * PI * (t * .75 + o))); d[i] += Math.sin(2 * PI * f * t) * Math.max(0, Math.sin(2 * PI * r * 2 * t)) * sm(on * 3) * a; } }],
  };
  const CALLS = {
    // Close by, in the valley: a shell that comes in, one that goes off, a machine gun some streets away, two jets.
    whistle: [1.25, (d) => { band(d, (t) => 2300 - 1250 * (t / 1.15) ** 1.6, 14, (t) => .9 * sm(t / .5) * (t < 1.08 ? 1 : 0)); band(d, (t) => 900 - 300 * t, 2, (t) => .3 * sm(t / .8) * (t < 1.08 ? 1 : 0)); }],
    shell: [3.4, (d) => { band(d, (t) => 1700 * Math.exp(-t * 9) + 160, .6, (t) => 1.25 * Math.min(1, t * 400) * Math.exp(-t * 6.5)); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += 2 * PI * (34 + 70 * Math.exp(-t * 8)) / SR; d[i] += Math.sin(p) * Math.min(1, t * 300) * Math.exp(-t * 3) * 1.1; } band(d, (t) => 210 - 45 * t, .8, (t) => .55 * Math.min(1, t * 9) * Math.exp(-t * 1.35)); for (let k = 0; k < 46; k++) { const s = (.3 + rnd() * 1.7) * SR | 0, a = .12 * rnd(), f = 900 + rnd() * 2600; for (let i = 0; i < 260 && s + i < d.length; i++) d[s + i] += Math.sin(i / SR * 2 * PI * f) * Math.exp(-i / 45) * a; } }],
    rattle: [2.1, (d) => { const n = 7 + rnd() * 9 | 0, g = .072 + rnd() * .03; for (let k = 0; k < n; k++) { const o = .01 + k * g + rnd() * .006, a = .8 + rnd() * .3; band(d, (u) => 420 + 1500 * Math.exp(-Math.max(0, u - o) * 60), .8, (u) => u < o || u > o + .4 ? 0 : a * Math.min(1, (u - o) * 900) * Math.exp(-(u - o) * 34)); } band(d, () => 330, .8, (u) => .2 * Math.min(1, u * 6) * Math.exp(-Math.max(0, u - n * g) * 3.2)); }],
    jet: [7.5, (d) => { const c = 3.4, near = (t) => 1 / (1 + ((t - c) / .62) ** 2); band(d, (t) => 420 + 1500 * near(t) * (t < c ? 1.25 : .7), .55, (t) => .12 * sm(t / 2) * sm((7.4 - t) / 3) + 1.1 * near(t)); band(d, (t) => t < c ? 2900 : 2900 - 1500 * sm((t - c) / .8), 9, (t) => .4 * near(t)); band(d, () => 95, .8, (t) => (t < c ? near(t) : Math.exp(-(t - c) * .9)) * .9); }],
    // The front, a few kilometres off: single heavy guns, and a volley.
    guns: [4.2, (d) => { let t = .02; for (let k = 0; k < 3; k++) { const o = t, a = .6 + rnd() * .5, f = 58 + rnd() * 26; band(d, (u) => f + 90 * Math.exp(-Math.max(0, u - o) * 7), .9, (u) => u < o ? 0 : a * Math.min(1, (u - o) * 45) * Math.exp(-(u - o) * 2.1)); band(d, (u) => 190 - 40 * Math.min(1, Math.max(0, u - o)), .7, (u) => u < o ? 0 : a * .35 * Math.min(1, (u - o) * 12) * Math.exp(-(u - o) * 1.3)); t += .35 + rnd() * 1.1; } }],
    tit: [.9, (d) => { for (let k = 0; k < 3; k++) { chirp(d, k * .28, .1, () => 5200, .8); chirp(d, k * .28 + .12, .12, () => 3900, .8); } }],
    robin: [1.7, (d) => { let t = 0; for (let k = 0; k < 9; k++) { const f = 2300 + rnd() * 2400, g = f + (rnd() - .5) * 1700, l = .06 + rnd() * .13; chirp(d, t, l, (u) => f + (g - f) * u + 160 * Math.sin(u * 40), .5 + rnd() * .4); t += l + .02 + rnd() * .07; } }],
    finch: [1.3, (d) => { for (let k = 0; k < 11; k++) chirp(d, k * .085 * (1 - k * .02), .06, (u) => 5200 - k * 190 - u * 900, .35 + k * .05); }],
    dove: [1.8, (d) => { [[0, .28, 1], [.4, .6, 1.12], [1.15, .4, 1]].forEach(([o, l, m]) => chirp(d, o, l, (u) => 470 * m + 30 * Math.sin(PI * u), .9)); }],
    gull: [1.6, (d) => { for (let k = 0; k < 3; k++) for (const m of [1, 2, 3]) chirp(d, k * .5, .4 - k * .04, (u) => (900 + 500 * Math.sin(PI * Math.min(1, u * 1.4)) - 120 * k) * m, .7 / m); }],
  };
  const grains = (d, n, len, f0, f1, a, at) => { for (let k = 0; k < n; k++) { const s = at() * SR | 0, f = f0 + rnd() * (f1 - f0), g = a * (.3 + rnd()); const F = filter(); for (let i = 0; i < len * SR * (.5 + rnd()) && s + i < d.length; i++) { d[s + i] += F(rnd() * 2 - 1, f, 1.4) * g * Math.exp(-i / (len * SR * .3)); } } };
  // A step: the heel, then the rest of the sole a moment later.
  const roll = (k) => rnd() < .55 ? Math.abs(rnd() - rnd()) * .035 : k + rnd() * .06;
  const STEPS = {
    grass: [.26, (d) => { band(d, () => 2700, .8, (t) => .5 * Math.exp(-(((t - .035) / .025) ** 2)) + .38 * Math.exp(-(((t - .125) / .04) ** 2))); grains(d, 14, .012, 1800, 5200, .5, () => roll(.09)); }],
    sand: [.28, (d) => { band(d, (t) => 1100 - 1800 * Math.min(t, .3), .7, (t) => .7 * Math.exp(-(((t - .05) / .035) ** 2)) + .4 * Math.exp(-(((t - .15) / .045) ** 2))); }],
    gravel: [.26, (d) => grains(d, 34, .007, 1500, 6200, .9, () => roll(.1))],
    snow: [.32, (d) => { grains(d, 46, .009, 900, 2600, .55, () => .015 + rnd() * .2); band(d, () => 1500, 1.5, (t) => .25 * sm(t * 12) * Math.exp(-t * 9)); }],
    wet: [.34, (d) => { band(d, (t) => 700 + 5200 * t, 1.3, (t) => sm(t * 40) * Math.exp(-t * 13)); grains(d, 12, .02, 1200, 3600, .6, () => .04 + rnd() * .16); }],
  };
  /** The bare sound; and how it is played: loops without a seam, the rest fading out, all equally loud. A figure behind the name is only a version. */
  const raw = (k, more = 0) => { const [sec, f] = LOOPS[k] || CALLS[k] || STEPS[k], d = new Float32Array(Math.ceil((sec + more) * SR)); f(d); return d; };
  const make = (name) => { const k = name.replace(/\d$/, ''); let d = raw(k, LOOPS[k] ? 1 : 0); if (LOOPS[k]) d = seam(d, SR); else for (let i = 0; i < 200; i++) d[d.length - 1 - i] *= i / 200; return level(d, LOOPS[k] ? .9 : .8); };
  return { raw, make, LOOPS, CALLS, STEPS };
  }
  const { raw, LOOPS, CALLS, STEPS } = workshop(); if (window.SOUNDWORK) SOUNDWORK.add('place', workshop);
  // The battle round Last Protocol stays behind the player: their own steps, gun and engine, and the voices on the radio, come first.
  const WAR = .4, MINE = 1.35; let front = false;
  const made = new Map(), lv = {}; let live = null, wait = 0, call = 3, ctx = null;
  /** The sound with this name, or null while the other thread is still at it. */
  const buffer = (key) => { if (made.has(key)) return made.get(key); made.set(key, null); const C = A; SOUNDWORK.ask('place', key, SR, (d) => { if (!d || ctx !== C) return; const b = C.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); made.set(key, b); }); return null; };
  const ready = () => { if (typeof A === 'undefined' || !A || !snd || A.state !== 'running') return false; if (ctx !== A) { ctx = A; made.clear(); live = null; } return true; };
  function shoot(b, vol, rate, pan) { if (!b) return false; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); let o = g; if (pan && A.createStereoPanner) { o = A.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(snd.out); s.start(); s.onended = () => { s.disconnect(); g.disconnect(); if (o !== g) o.disconnect(); }; return true; }

  /** What lies at a place: road, gravel, grass, sand, snow or wet. */
  function under(x, z, y, road) {
    const w = WD.world; if (!w) return 'road'; const land = w.height(x, z); if (y > land + 1.2) return 'road'; if (land < .35) return 'wet'; for (const k in WD.FLOORS) { const f = WD.FLOORS[k]; if (x > f[0] && x < f[1] && z > f[2] && z < f[3]) return 'road'; } if (WD.shed(w, x, z)) return 'road';
    const q = w.roadAt(x, z); if (q && q.q && q.d < q.q.w) return w.roads[q.q.r].dirt ? 'gravel' : 'road'; if (road) return 'road'; if (land < 3.4) return 'sand'; return { dry: 'sand', snow: 'snow', peak: 'gravel' }[WD.soil(x, z, land)] || 'grass';
  }
  // Recorded boots (tools/sounds.py): which one for which ground, and how much lower or higher.
  const BOOT = { grass: ['stepgrass', 1], sand: ['stepsnow', 1.12], gravel: ['gravel', 1], snow: ['stepsnow', .95] };
  /** One foot put down. Says what it landed on; on a road the plain step of gun.js is enough. */
  function step(x, z, y, road, vol, rate) { const k = under(x, z, y, road); if (k !== 'road' && ready()) try { const r = BOOT[k], L = r && window.GUN && GUN.REAL && GUN.REAL[r[0]]; if (L) { shoot(L[Math.random() * L.length | 0], vol * 1.5, (rate || 1) * r[1] * (.95 + Math.random() * .1)); return k; } const v = Math.random() * 3 | 0; if (!shoot(buffer(k + v), vol * ({ grass: 1.15, sand: 1.1, gravel: 1, snow: 1.2, wet: 1.2 })[k], (rate || 1) * (.94 + Math.random() * .12))) return 'road'; } catch (e) {} return k; }

  /** How far it is to the water, roughly, up to 160 m. */
  function shore(w, x, z) { if (w.height(x, z) < 0) return 0; for (const r of [25, 55, 95, 150]) for (let k = 0; k < 8; k++) if (w.height(x + Math.cos(k * PI / 4) * r, z + Math.sin(k * PI / 4) * r) < 0) return r; return 170; }
  /** @param o {x, y, z} where one listens, {fast} 0..1 how much of it the car drowns out, {inside} under a roof, {sky} the name of the weather. */
  function tick(dt, o) {
    if (!ready()) return; if (!live) live = {}; if ((wait -= dt) > 0) return; wait = .35; const w = WD.world; if (!w) return;
    const WOOD = place('forest'), DES = place('desert'), wood = 1 - sm((Math.hypot(o.x - WOOD.x, o.z - WOOD.z) - 430) / 220), des = 1 - sm((Math.hypot(o.x - DES.x, o.z - DES.z) - 520) / 180), land = w.height(o.x, o.z), up = clamp((o.y - land) / 90, 0, 1), high = sm((land - 40) / 60), f = WD.FLOORS.city, town = f && o.x > f[0] && o.x < f[1] && o.z > f[2] && o.z < f[3] ? 1 : 0, sea = 1 - sm(shore(w, o.x, o.z) / 165), green = (1 - des) * (1 - town) * (1 - high) * (1 - up), wet = o.sky === 'rain', calm = (1 - .82 * o.fast) * (o.inside ? .35 : 1);
    Object.assign(lv, { wind: (.05 + .09 * high + .13 * up + .05 * des + .02 * town + (wet ? .02 : 0)) * calm, leaves: (.02 + .075 * wood) * green * calm, surf: .17 * sea * (1 - up) * calm, rain: wet ? (o.inside ? .13 : .2) * (1 - .55 * o.fast) : 0, crickets: o.sky === 'sunset' ? .022 * green * calm : 0 });
    // Over the combat zone one hears the battle in the next valley, all the time and far off: a recording.
    { front = o.sky === 'front'; const on = front ? .2 * WAR * (.45 + .55 * calm) : 0; let q = live.war; if (!q && on && window.GUN && GUN.endless) q = GUN.endless('war'), q && (live.war = q); if (q) q.g.gain.setTargetAtTime(on, A.currentTime, .9); }
    for (const k in LOOPS) { let q = live[k]; if (!q) { if (lv[k] < .004) continue; const b = buffer(k); if (!b) continue; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(snd.out); s.start(); q = live[k] = { s, g }; } q.g.gain.setTargetAtTime(lv[k], A.currentTime, .7); }
    if ((call -= .35) <= 0) { const war = o.sky === 'front', L = war ? ['guns'] : []; if (!wet && !war && green > .3) L.push(...(o.sky === 'sunset' ? ['dove', 'robin'] : ['tit', 'robin', 'finch', 'robin', 'dove'])); if (sea > .35 && !wet && !war) L.push('gull', 'gull'); call = (wood > .4 ? 1.4 : 3) + Math.random() * (wood > .4 ? 4 : 7); if (war) { call = 4 + Math.random() * 6; shoot(buffer('guns' + (Math.random() * 3 | 0)), (.1 + .16 * Math.random()) * WAR * (.45 + .55 * calm), .8 + Math.random() * .3, Math.random() * 1.6 - .8); } else if (L.length && calm > .3) { const k = L[Math.random() * L.length | 0], v = k + (Math.random() * 3 | 0), far = Math.random(); shoot(buffer(v), (.075 - .055 * far) * calm * (k === 'gull' ? 1.2 : 1), .92 + Math.random() * .16, Math.random() * 1.6 - .8); } }
  }
  function stop() { front = false; if (!live) return; const L = live; live = null; for (const k in L) try { L[k].g.gain.setTargetAtTime(0, A.currentTime, .15); L[k].s.stop(A.currentTime + .8); L[k].s.onended = () => { L[k].s.disconnect(); L[k].g.disconnect(); }; } catch (e) {} for (const k in lv) delete lv[k]; }
  /** Sounds of the battle: kind as in CALLS. The first time one is asked for it is only made ready. */
  function war(kind, vol, rate, pan) { if (!ready()) return; try { shoot(buffer(kind + (kind === 'jet' || kind === 'whistle' ? 0 : Math.random() * 3 | 0)), vol * WAR, rate, pan); } catch (e) {} }
  window.RIFTHEAR = { war, get mine() { return front ? MINE : 1; }, tick, step, under, stop, levels: lv, make: raw, kinds: { loops: Object.keys(LOOPS), calls: Object.keys(CALLS), steps: Object.keys(STEPS) } };
})();
