// Deep Station: a base under the hill in the north of Harrow Valley. A road goes down from the south through a tunnel into a hall, another one comes up again in the east.
// In here is where everything of it lies; the land over it is made by harrow.js, and game/src/deepstation.js draws it. All of it runs along the axes, on the squares of 32 m
// by which riftworld.js finds its ways, so that the middle of every square is open floor.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.STATION = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = 20, F = 5, MID = 11, ROOF = 9, LOW = 7.4;                                       // the yard before the gates, the floor of the hall, of the tunnels at their gates; how high the hall and the tunnels are
  const HALL = { x0: -32, x1: 96, z0: -928, z1: -832 };
  const CAP = G - 2, DECKS = [
    { k: 'cut', id: 'deep south', x0: 8, x1: 24, z0: -736, z1: -672, ax: 'z', y0: MID, y1: G, deep: 1 }, { k: 'tube', id: 'deep south', x0: 8, x1: 24, z0: -832, z1: -736, ax: 'z', y0: F, y1: MID, deep: 1, roof: LOW, cap: CAP },
    Object.assign({ k: 'room', id: 'deep hall', ax: 'z', y0: F, y1: F, deep: 1, roof: ROOF, cap: CAP }, HALL),
    { k: 'tube', id: 'deep east', x0: 96, x1: 160, z0: -888, z1: -872, ax: 'x', y0: F, y1: MID, deep: 1, roof: LOW, cap: CAP }, { k: 'cut', id: 'deep east', x0: 160, x1: 224, z0: -888, z1: -872, ax: 'x', y0: MID, y1: G, deep: 1 },
  ];
  /** The two gates: where the tunnel opens, the way in (s, c), and the yard before the ramp. */
  const GATES = [{ x: 16, z: -736, s: 0, c: -1, yard: [16, -652] }, { x: 160, z: -880, s: -1, c: 0, yard: [242, -880] }];
  // Rooms in the hall one goes into on foot: the middle, which way the far wall is (ry), half width and half depth.
  const ROOMS = [{ n: 'control', x: -26.4, z: -880, ry: -Math.PI / 2, a: 9, b: 5 }, { n: 'store', x: 90.4, z: -912, ry: Math.PI / 2, a: 9, b: 5 }], FLOOR = .3, TALL = 3.3, DOOR = .95, STEP = 1.6;
  const PILLARS = []; for (const x of [0, 32, 64]) for (const z of [-904, -888, -872, -856]) PILLARS.push([x, z]);
  const GEN = { x: -28, z: -846, a: 3, b: 7.5, h: 3.6, at: [-19, -848] };                       // the generator, and where one stops to start it
  const CAGES = { x: 16, z: -925, a: 20, b: 2.6, h: 3.4 };
  // What else stands on the floor: kind, middle, half sizes, height.
  const THINGS = [['crates', 62, -836.6, 7, 1.7, 2.6], ['truck', 36, -837.4, 3.8, 1.35, 3], ['crates', 91.6, -848, 1.8, 7, 2.6], ['barrels', -10, -835.2, 4, 1.2, 1.2], ['crates', 60, -925.4, 6, 1.8, 2.6], ['barrels', 93.4, -866, 1.3, 3, 1.2],
    ['crates', 0, -864, 1.2, 3.4, 2.6], ['crates', 32, -896, 1.2, 3.4, 2.6], ['crates', 64, -864, 1.2, 3.4, 2.6], ['barrels', 64, -896, 1.2, 3.2, 1.2]];
  const BOXES = [[42, -920], [88, -857], [-27, -904], [62, -880], [-25, -921]];
  const sm = (t) => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)), box = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  /** How the land lies over it: a round hill, and two even yards cut into its foot. */
  function land(x, z, h) {
    const d = box(x, z, -62, 172, -968, -744); if (d < 90) { const e = Math.hypot((x - 32) / 130, (z + 885) / 105), up = G + 13 * sm(1.15 - e) + Math.sin(x * .05) * Math.cos(z * .043) * 1.6 * sm(1.2 - e); h = up + (h - up) * sm(d / 90); }
    const y = Math.min(box(x, z, -14, 46, -744, -640), box(x, z, 152, 250, -906, -854)); return y < 46 ? G + (h - G) * sm(y / 46) : h;
  }
  /** Is something at height y in there, under the ground? */
  const within = (x, y, z) => { if (x < HALL.x0 || x > 160 || z < HALL.z0 || z > -736) return false; for (const d of DECKS) if (d.roof && x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return y < G - 4; return false; };
  /** How high the ceiling is over somebody in there: of the room, of the hall under its beams, of the tunnel. Infinity outside. The eye behind a player stays below it. */
  function ceiling(x, y, z) {
    if (!within(x, y, z)) return Infinity; for (const r of ROOMS) if (Math.abs(x - r.x) < r.b + .2 && Math.abs(z - r.z) < r.a + .2) return F + TALL + .3; if (x >= HALL.x0 && x <= HALL.x1 && z <= HALL.z1) return F + ROOF - 1.3;
    const E = z > HALL.z1, t = E ? (z - HALL.z1) / 96 : (x - HALL.x1) / 64, o = Math.abs(E ? x - 16 : z + 880); return F + (MID - F) * t + LOW - Math.max(0, o - 5) * (LOW - 5.4) / 3;
  }
  /** Does it lie under this spot of the land? */
  const under = (x, z, m = 0) => DECKS.some((d) => d.roof && x > d.x0 - m && x < d.x1 + m && z > d.z0 - m && z < d.z1 + m);
  /** What grows or stands by chance keeps out of the yards. */
  const keep = (x, z, r) => Math.min(box(x, z, -8, 40, -744, -646), box(x, z, 152, 250, -900, -860)) < r;
  /** The yards as a paved floor: [x0, x1, z0, z1, y]. Roads come in level there. */
  const even = (x, z) => x > -8 && x < 40 && z > -744 && z < -650 || x > 152 && x < 246 && Math.abs(z + 880) < 20 ? [0, 0, 0, 0, G] : null;
  /** From one side of the gates to the other one has to go through one of them: the nearer one, or null when both are on the same side. */
  function via(a, b) { const p = within(a.x, a.y, a.z), q = within(b.x, b.y, b.z); if (p === q) return null; const E = GATES.map((g) => [Math.hypot(g.x - a.x, g.z - a.z) + Math.hypot(g.x - b.x, g.z - b.z) * .6, g]).sort((u, v) => u[0] - v[0])[0][1]; return { x: E.x, y: MID, z: E.z }; }
  /** Somebody up on the hill over the station: the points that lead them down round its walls to the head of the nearer ramp, so that they do not look for a way straight through the ground. */
  const down = (x, z) => x > 130 ? [[150, z < -880 ? -912 : -848], [236, z < -880 ? -912 : -848], [250, -880]] : [[x < 16 ? -10 : 42, -748], [x < 16 ? -10 : 42, -652], [16, -636]];
  /** Every wall and everything that stands in it. solid: as in riftworld.js. */
  function walls({ w, solid, crate }) {
    const S = (x, z, a, b, y0 = F - 3, y1 = F + ROOF, k = 'wall') => solid(k, x, z, a, b, 0, y1 - y0, 0, y0), H = HALL, mx = (H.x0 + H.x1) / 2, mz = (H.z0 + H.z1) / 2;
    // the hall, open where the tunnels come in. thin: drawn from the inside only, so the eye behind a player may stand in it and still see the player
    for (const q of [[mx, H.z0 - .5, 64, .5], [H.x0 - .5, mz, .5, 48], [(H.x0 + 8) / 2, H.z1 + .5, 20, .5], [(24 + H.x1) / 2, H.z1 + .5, 36, .5], [H.x1 + .5, (H.z0 - 888) / 2, .5, 20], [H.x1 + .5, (H.z1 - 872) / 2, .5, 20]]) S(...q).thin = true;
    // the tunnels in pieces that go down with them, the ramps before them, and the wall over each gate
    for (const d of DECKS) { if (d.k === 'room') continue; const X = d.ax === 'x', L = X ? d.x1 - d.x0 : d.z1 - d.z0, n = d.roof ? L / 32 : 2, c = X ? (d.z0 + d.z1) / 2 : (d.x0 + d.x1) / 2; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const m = (k + .5) / n * L, f = d.y0 + (d.y1 - d.y0) * (k + .5) / n, l = L / n / 2, t = X ? d.x0 + m : d.z0 + m; S(X ? t : c + s * 8.35, X ? c + s * 8.35 : t, X ? l : .35, X ? .35 : l, d.roof ? f - 4 : MID - 1, d.roof ? f + LOW + .6 : G + 1.1, d.roof ? 'wall' : 'rail'); } }
    // walls that open out from the head of each ramp and lead onto it
    for (const e of [-1, 1]) { const a = .62; solid('rail', 16 + e * 13.35, -664.9, 8.6, .35, e > 0 ? a - Math.PI / 2 : Math.PI / 2 - a, 3.1, 0, G - 2); solid('rail', 231.1, -880 + e * 13.35, 8.6, .35, -e * a, 3.1, 0, G - 2); }
    S(16, -736.4, 8.7, .4, G - .4, G + 2.2, 'rail'); S(159.6, -880, .4, 8.7, G - .4, G + 2.2, 'rail');
    for (const [x, z] of PILLARS) S(x, z, .95, .95); S(GEN.x, GEN.z, GEN.a, GEN.b, F - 1.4, F + GEN.h); S(CAGES.x, CAGES.z, CAGES.a, CAGES.b, F - 1.4, F + CAGES.h); for (const [k, x, z, a, b, h] of THINGS) S(x, z, a, b, F - 1, F + h, k === 'barrels' ? 'drums' : 'crate');
    for (const [x, z] of BOXES) crate(x, z, 3, F);
    // the rooms: four walls, a door people fit through, a step up to it
    for (const r of ROOMS) {
      const c = Math.round(Math.cos(r.ry)), s = Math.round(Math.sin(r.ry)), P = (u, v) => [r.x + u * c + v * s, r.z - u * s + v * c], W1 = (u, v, a, b, top = TALL + .6) => { const [x, z] = P(u, v); return S(x, z, c ? a : b, c ? b : a, F - 1, F + top, 'hall'); }, top = F + FLOOR;
      for (const e of [-1, 1]) { W1(e * (r.a + .1), 0, .1, r.b); W1(e * (r.a + DOOR) / 2, -r.b - .1, (r.a - DOOR) / 2, .1); } W1(0, r.b + .1, r.a + .2, .1); W1(0, r.b - .45, 1.3, .35, FLOOR + .85); for (const e of [-1, 1]) if (r.n === 'control') W1(e * 4.9, r.b - .5, 2.8, .4, FLOOR + .85); else W1(e * 5, r.b - .45, 3.4, .35, 2.9); W1(0, -r.b - 1.1, DOOR, 1.2).wide = true;
      const pad = (v, b, a, y0, y1) => { const [x, z] = P(0, v); w.pads.push({ x, z, a, b, c, s, y0, y1, far: a * a + b * b + 1 }); }, at = (u, v) => { const [x, z] = P(u, v); return { x, z, y: top, u, v }; }; pad(0, r.b + .2, r.a + .05, top, top); pad(-r.b - STEP / 2, STEP / 2, DOOR + .15, F, top);
      const [gx, gz] = P(0, -r.b - STEP - 3.5); w.halls.push({ t: 'room', n: r.n, x: r.x, z: r.z, ry: r.ry, y: F, p: 'deep', a: r.a, b: r.b, f: FLOOR, h: TALL, ramp: STEP, door: DOOR, foot: 0, gate: { x: gx, z: gz, y: F }, seats: [at(-r.a + .3, -1.4), at(r.a - .3, .2), at(-r.a + .3, 1.8)], end: at(0, r.b - .45) });
    }
    if (w.props.bush) w.props.bush = w.props.bush.filter((q) => !keep(q.x, q.z, 2));
    w.deep = { rubble: [], ceiling, under, within, down };
  }
  /** The gates fall in (on), or are free again. Nothing gets through the rubble, neither up nor down. */
  function cave(w, on, hc, hn, half) {
    const D = w.deep; if (!D) return; for (const [L, s] of D.rubble) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } D.rubble = []; D.shut = !!on; if (!on) return;
    for (const g of GATES) { const x = g.x + g.s * 5, z = g.z + g.c * 5, a = g.c ? 8.2 : 4, b = g.c ? 4 : 8.2, s = { k: 'wall', x, z, a, b, c: 1, s: 0, ry: 0, r: 0, y: MID - 4, top: MID + 8, i: -1 }; for (let j = Math.floor((z - b + half) / hc); j <= Math.floor((z + b + half) / hc); j++) for (let i = Math.floor((x - a + half) / hc); i <= Math.floor((x + a + half) / hc); i++) { const L = w.cells[j * hn + i]; L.push(s); D.rubble.push([L, s]); } }
  }
  /** Drums that went up are out of the way (q), or all of them stand there again (null). */
  function clear(w, q) {
    const D = w.deep; if (!D) return; if (!q) { for (const [L, s] of D.gone || []) if (!L.includes(s)) L.push(s); D.gone = []; return; } D.gone = D.gone || []; for (const L of w.cells) { const i = L.findIndex((s) => s.k === 'drums' && s.x === q.x && s.z === q.z && s.y < F); if (i >= 0) { D.gone.push([L, L[i]]); L.splice(i, 1); } }
  }
  return { G, F, MID, ROOF, LOW, HALL, DECKS, GATES, ROOMS, FLOOR, TALL, DOOR, STEP, PILLARS, GEN, CAGES, THINGS, BOXES, land, ceiling, within, under, keep, even, via, down, walls, cave, clear };
});
