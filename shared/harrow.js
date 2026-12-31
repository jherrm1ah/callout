// Harrow Valley: the field of Last Protocol. No island one can see the edge of, but a valley between hills, some two kilometres long. The front runs through it
// from the north-west to the south, one sector after the other: the gate under the pass, a village, a rail depot, fuel works and the fort. A lake lies to
// the west of them, the highway goes round them in the east, and a watchpost looks down on it all. It runs on the same rules as the island of Riftfall
// (riftworld.js); in here is only what is different: where things are, how the land lies and what stands on it.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./riftworld')); else factory(root.RIFTWORLD); })(typeof self !== 'undefined' ? self : this, function (W) {
  'use strict';
  const { sm, mix, fbm } = W;
  // zone: the bounds of a sector as the map shows them. They lie side by side and make one field together.
  const PLACES = [
    { id: 'gate', n: 'North Gate', x: -590, z: -560, r: 190, tier: 2, zone: [[-780, -690], [-640, -760], [-470, -730], [-398, -636], [-442, -392], [-600, -400], [-790, -540]] },
    { id: 'harrow', n: 'Harrow', x: -270, z: -310, r: 200, tier: 2, zone: [[-380, -632], [-190, -520], [-58, -330], [-148, -188], [-250, -110], [-380, -130], [-470, -230], [-426, -392]] },
    { id: 'depot', n: 'Rail Depot', x: 10, z: -30, r: 190, tier: 3, flat: [160, 120, 12, 60], zone: [[-44, -318], [130, -260], [240, -120], [200, 88], [52, 110], [-160, 110], [-236, -10], [-236, -100], [-134, -176]] },
    { id: 'works', n: 'Fuel Works', x: 250, z: 250, r: 200, tier: 3, flat: [140, 140, 11, 60], zone: [[56, 128], [214, 104], [262, 60], [410, 74], [474, 230], [440, 436], [240, 484], [84, 438]] },
    { id: 'base', n: 'Fort Sentinel', x: 300, z: 700, r: 290, tier: 3, flat: [260, 160, 12, 70], zone: [[82, 456], [240, 502], [446, 452], [600, 560], [612, 800], [470, 906], [120, 890], [18, 760], [16, 560]] },
    { id: 'radar', n: 'Watchpost 9', x: 690, z: -150, r: 110, tier: 3, zone: [[590, -240], [720, -270], [800, -170], [760, -50], [620, -40], [566, -130]] },
  ];
  // The way out: four places round the field where a helicopter can come down. Which one it is, the mission says at the end.
  const EXITS = [[-890, 90], [-170, 640], [740, 480], [520, 1020]];
  // The line of the front. Near it the land is low; away from it the hills begin.
  const FRONT = [[-820, -660], [-560, -540], [-270, -300], [10, -30], [250, 250], [320, 520], [300, 900]], GULLY = [[-120, -560], [60, -400], [260, -270], [380, -60], [540, 120], [560, 420], [660, 620]], LAKE = [-545, 200, 262, 236];
  const off = (L, x, z) => { let b = 1e12; for (let k = 0; k < L.length - 1; k++) { const [ax, az] = L[k], [bx, bz] = L[k + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (q < b) b = q; } return Math.sqrt(b); };
  const layout = {
    own: true, start: [-20, -40],
    PLACES, BEST: { depot: 5, works: 6, base: 6, radar: 2, harrow: 2 }, CITY: 0, RAD: PLACES[5], RADY: 62,
    RIVER: [[6000, 6000], [6100, 6000]], LAKE: [6000, 6000, 1],
    FLOORS: { depot: [-150, 170, -150, 90, 12], works: [110, 390, 110, 390, 11], base: [40, 560, 540, 860, 12] },
    SHEDS: [[-95, 330, 0, 12]],
    ROADS: [
      { id: 'main', w: 8, route: 'the highway', pts: [[-1290, -800], [-1110, -770], [-930, -670], [-760, -600], [-560, -560], [-330, -620], [-60, -610], [210, -520], [420, -380], [500, -210], [500, 0], [570, 150], [620, 260], [690, 420], [730, 560], [712, 660], [650, 800], [640, 960], [740, 1110], [900, 1230]] },
      { id: 'north', w: 8, route: 'the valley road', pts: [[-560, -560], [-470, -440], [-330, -330], [-230, -240], [-130, -120], [-20, -40], [90, 40], [160, 105], [230, 180], [230, 260], [235, 400], [270, 500], [300, 600], [300, 700], [340, 880], [470, 960], [640, 960]] },
      { id: 'ring', w: 6, pts: [[-760, -600], [-900, -400], [-940, -120], [-900, 250], [-740, 510], [-470, 620], [-180, 690], [60, 700], [300, 700]] },
      { id: 'east', w: 6, pts: [[-20, -40], [130, -60], [270, -120], [390, -170], [500, -210]] },
      { id: 'pump', w: 6, pts: [[230, 260], [380, 270], [500, 280], [620, 260]] },
      { id: 'fort', w: 6, pts: [[300, 700], [430, 700], [570, 690], [712, 660]] },
      { id: 'hamlet', w: 5, pts: [[-330, -330], [-270, -430], [-300, -530], [-330, -620]] },
      { id: 'shore', w: 5, dirt: 1, pts: [[-230, -240], [-290, -130], [-250, 40], [-200, 200], [-190, 400], [-190, 560], [-180, 690]] },
      { id: 'watch', w: 5, dirt: 1, pts: [[420, -380], [560, -430], [700, -410], [800, -320], [810, -200], [740, -130]] },
    ],
    DECKS: [],
    meet: [[-560, -560], [-760, -600], [-20, -40], [500, -210], [420, -380], [230, 260], [620, 260], [300, 700], [712, 660], [-330, -330], [-330, -620], [640, 960], [-230, -240], [-180, 690]],
    land(x, z, flats) {
      const far = Math.hypot(x, z), in1 = sm((1820 - far + (fbm(x * .003, z * .003, 3) - .5) * 240) / 160), lake = Math.hypot((x - LAKE[0]) / LAKE[2], (z - LAKE[1]) / LAKE[3]) + (fbm(x * .006 + 4, z * .006 + 8, 3) - .5) * .5;
      const hill = sm((off(FRONT, x, z) - 330) / 430) * sm((lake - 1.35) / .9), n = fbm(x * .0034 + 11, z * .0034 + 5, 5), crest = 1 - Math.abs(2 * n - 1);
      let h = 13 + (fbm(x * .0042 + 40, z * .0042 + 13, 4) - .5) * 15 + hill * (26 + 105 * crest * crest + 40 * n); h -= 8.5 * Math.exp(-(((off(GULLY, x, z) + (fbm(x * .02, z * .02, 2) - .5) * 16) / 15) ** 2)) * (1 - hill);
      h = flats(x, z, h); h = mix(-7, h, sm((lake - .82) / .34)); return mix(-14, h, in1);
    },
    soil: (x, z, y) => y < 5 ? 'open' : off(FRONT, x, z) > 440 ? 'wood' : 'open',
    wide: 1240, trees: 2500, rocks: 420, bushes: 1500,
    kick: [[-700, -510, .6, 14, 3], [-170, -230, 2.3, 14, 3], [330, -200, 1.2, 14, 3], [-880, 330, 2.6, 14, 3], [-330, 720, 1.5, 14, 3], [640, 340, .3, 14, 3], [560, 900, 2.4, 14, 3], [70, -480, 1.2, 15, 3.4], [-60, 440, 0, 15, 3.4], [520, 440, 3, 14, 3]],
    recalls: [[-700, -430, .4], [-90, -450, 1.1], [330, -30, -.3], [-20, 520, .8], [570, 400, 0], [-840, 320, .5], [500, 930, .2]],
    gates: [[-420, -90], [560, 40], [-760, -260], [160, -400]], exits: EXITS,
    fill({ w, rnd, vary, pick, solid, free, prop, bld, crate, lot, station, at, RAD, dist }) {
      const raw = (kind, x, z, a, b, ry, h, v = 0) => w.buildings.push({ kind, x, z, a, b, ry, h, v, y: w.height(x, z) });
      const tank = (x, z, r, h, v) => { raw('tank', x, z, r, r, 0, h, v); solid('tank', x, z, 0, 0, 0, h, r); }, cool = (x, z) => { raw('cooling', x, z, 19, 19, 0, 46); solid('tank', x, z, 0, 0, 0, 46, 19); }, stack = (x, z) => { raw('chimney', x, z, 3, 3, 0, 62); solid('tank', x, z, 0, 0, 0, 62, 3); }, crane = (x, z, ry) => { raw('crane', x, z, 1.4, 1.4, ry, 58); solid('post', x, z, 0, 0, 0, 58, 1.5); };
      const hangar = (x, z, v) => { raw('hangar', x, z, 34, 27, 0, 17, v); solid('hangar', x - 34, z, .6, 27, 0, 4.5); solid('hangar', x + 34, z, .6, 27, 0, 4.5); solid('hangar', x, z + 27, 34, .6, 0, 12); w.vaults.push({ x, z, a: 34, b: 27.3, h: 17, y: w.height(x, z) }); crate(x - 12, z + 10, 3); };
      const frame = (x, z, nx, nz, f) => { raw('frame', x, z, nx, nz, 0, f * 4.2, f); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) solid('post', x + (i - (nx - 1) / 2) * 9, z + (j - (nz - 1) / 2) * 9, 0, 0, 0, f * 4.2, .55); crate(x + 4.5 * (nx % 2 ? 1 : 0), z + 4.5 * (nz % 2 ? 1 : 0), 2); };
      /** Rows of containers with lanes between them, wide enough for a car. */
      const yard = (x, z, nx, nz, gone = .2) => { for (let a = 0; a < nz; a++) for (let b = 0; b < nx; b++) { if (rnd() < gone) continue; const px = x + (b - (nx - 1) / 2) * 14.5, pz = z + (a - (nz - 1) / 2) * 9, n = 1 + (rnd() * 3 | 0); if (!free(px, pz, 6.6, 0)) continue; for (let s = 0; s < n; s++) prop('box', px, pz, 0, 1, w.height(px, pz) + s * 2.6, rnd() * 10 | 0); solid('box', px, pz, 6.1, 1.25, 0, n * 2.6); } };
      const wreck = (x, z) => { if (!free(x, z, 3, 1)) return; const ry = rnd() * 6.283; prop('wreck', x, z, ry, 1, null, rnd() * 5 | 0); solid('wreck', x, z, 1, 2.1, ry, 1.4); };

      const S1 = at('gate'), V1 = at('harrow');
      /** Houses along the roads round a place. */
      const homes = (p, most, far) => { let n = 0; for (let t = 0; t < 3000 && n < most; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * far, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, q = w.roadAt(x, z), A = vary(4.6, 7), B = vary(3.9, 5.2); if (!q.q || q.d > 58 || !free(x, z, 8.6, 1)) continue; bld(rnd() < .42 ? 'ruin' : 'house', x, z, A, B, Math.atan2(q.q.dx, q.q.dz) + Math.PI / 2 + vary(-.12, .12), vary(3.6, 6.2), rnd() * 4 | 0); n++; } };
      // The streets: blocks of flats and big houses in rows along the roads into and through the villages, shot to pieces, many of them on fire.
      w.fires = []; const street = (id, from, to, odds, tall) => { const P = w.roads.find((r) => r.id === id).p; for (const s of [-1, 1]) for (let k = 0, next = 0; k < P.length - 1; k++) { const q = P[k], in1 = Math.hypot(q.x - from[0], q.z - from[1]) < from[2] || to && Math.hypot(q.x - to[0], q.z - to[1]) < to[2]; if (!in1 || q.s < next || W.paved(q.x, q.z)) continue; if (rnd() > odds) { next = q.s + 14; continue; }
        const big = rnd() < tall, A = big ? vary(8, 12.5) : vary(5.5, 8), B = big ? vary(5.5, 7) : vary(4.4, 5.6), o = q.w + 3.4 + B + vary(0, 2.4), x = q.x + q.dz * s * o, z = q.z - q.dx * s * o, ry = Math.atan2(q.dx, q.dz) + Math.PI / 2; if (![-.75, -.25, .25, .75].every((u) => free(x + q.dx * A * u, z + q.dz * A * u, B + 1.2, .6)) || W.paved(x, z) || Math.abs(w.height(x + q.dx * A, z + q.dz * A) - w.height(x - q.dx * A, z - q.dz * A)) > 4) { next = q.s + 6; continue; }
        const h = big ? vary(9, 18) : vary(4.5, 6.5); bld(big ? 'gutted' : 'ruin', x, z, A, B, ry, h, rnd() * 4 | 0); next = q.s + 2 * A + vary(3, 9); if (rnd() < .5) w.fires.push([x - q.dz * s * (B + .5) + q.dx * vary(-A, A) * .7, z + q.dx * s * (B + .5) + q.dz * vary(-A, A) * .7, 0, vary(.7, 1.5)]); if (rnd() < .45) w.fires.push([x, z, h * (big ? .42 : .2), vary(1.6, 2.8)]); if (rnd() < .5) smoky.push([x, z, 1]); } }, smoky = [];
      street('north', [V1.x, V1.z, 330], [-520, -500, 130], .9, .7); street('hamlet', [V1.x, V1.z - 60, 260], null, .85, .55); street('main', [S1.x, S1.z, 190], [-330, -620, 130], .7, .4); street('shore', [-250, -200, 130], null, .8, .5); street('north', [300, 480, 130], [420, 930, 170], .5, .35); street('ring', [-790, -560, 120], null, .6, .3);
      // North Gate: a few houses where the highway comes down from the pass, and the post that guards it.
      homes(S1, 18, 180); { let b = 0; for (let k = 0; k < 90 && !b; k++) { const x = S1.x + 60 + (k % 9) * 9, z = S1.z + 40 + (k / 9 | 0) * 9; if (free(x, z, 7, 2)) { bld('control', x, z, 4.5, 4.5, 0, 22); b = 1; } } } station(S1.x - 60, S1.z + 95, .3); lot(S1.x, S1.z, 3, 3, 4, 150);
      // Harrow: the village on both sides of the road, with its church.
      homes(V1, 62, 195); { let b = null; for (let k = 0; k < 120 && !b; k++) { const x = V1.x + 30 + (k % 10) * 9, z = V1.z - 70 + (k / 10 | 0) * 10; if (free(x, z, 14, 2)) b = [x, z]; } if (b) bld('church', b[0], b[1], 6, 11, 0, 9); } for (let k = 0; k < 90; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 170, x = V1.x + Math.sin(a) * d, z = V1.z + Math.cos(a) * d; if (k % 6 === 0 && free(x, z, 8, 1)) { prop('rubble', x, z, a, vary(7, 10)); solid('rubble', x, z, 0, 0, 0, 3, 6.5); } } lot(V1.x, V1.z, 3, 3, 6, 165);
      // The rail depot: goods sheds along the lines, containers, two cranes.
      bld('hall', -90, -105, 34, 15, 0, 12, 1); bld('hall', 110, -105, 30, 15, 0, 13, 0); bld('hall', 125, 45, 24, 16, 0, 12, 2); yard(-95, 20, 5, 5, .25); yard(20, 55, 4, 3, .3); yard(10, -125, 4, 2, .2); crane(-30, 70, .8); crane(75, -30, -2.1); for (const [x, z] of [[-125, -60], [-40, -85], [50, -80], [160, -60], [80, 10], [-40, 5], [-130, 75]]) crate(x, z, 3); station(125, -10);
      // The fuel works: tanks in rows, the towers and stacks behind them, the pump halls.
      for (const [x, z, r, h] of [[330, 140, 15, 13], [366, 140, 15, 13], [330, 178, 15, 13], [366, 178, 15, 13], [140, 340, 12, 15], [170, 340, 12, 15], [140, 368, 12, 15], [170, 368, 12, 15]]) tank(x, z, r, h, rnd() * 2 | 0); cool(330, 350); cool(330, 298 + 100); stack(290, 340); stack(290, 366); bld('hall', 160, 150, 26, 16, 0, 14, 1); bld('hall', 155, 215, 22, 13, 0, 12, 0); bld('control', 300, 215, 4.5, 4.5, 0, 24);
      for (const [x, z] of [[205, 175], [300, 165], [348, 215], [210, 355], [255, 330], [130, 260], [370, 300], [190, 295]]) crate(x, z, 3); station(355, 250);
      // Fort Sentinel: hangars, barracks in rows, a tower over the field, a transport that never got away.
      hangar(110, 610, 0); hangar(205, 610, 2); hangar(400, 610, 1); bld('control', 360, 660, 4.5, 4.5, 0, 30); for (let k = 0; k < 5; k++) for (const e of [0, 1]) bld('house', 85 + k * 34, 780 + e * 40, 11, 5, 0, 4.2, 2 + e); frame(480, 800, 4, 3, 3); frame(420, 790, 3, 3, 2); yard(500, 600, 4, 5, .3); bld('hall', 250, 820, 24, 13, 0, 12, 1);
      { const x = 180, z = 710, a = 1.15; raw('plane', x, z, 3, 21, a, 8); solid('plane', x, z, 2.1, 19, a, 6); } for (const [x, z] of [[90, 660], [255, 660], [70, 740], [340, 760], [450, 700], [520, 740], [400, 830], [150, 840], [530, 660]]) crate(x, z, 3); station(480, 660, .2);
      // The watchpost on its hill.
      { const p = RAD; for (const [a, b] of [[-28, 16], [26, 24], [-34, -14]]) bld('house', p.x + a, p.z + b, 7, 4.5, .4, 4, 3); raw('dish', p.x + 4, p.z - 26, 7, 7, 2.4, 18); solid('tank', p.x + 4, p.z - 26, 0, 0, 0, 14, 4); for (const [a, b] of [[-14, -14], [-6, 32], [36, -4], [-40, 34]]) crate(p.x + a, p.z + b, 3); station(p.x + 40, p.z - 24); }
      for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 1000, x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.paved(x, z) || k % 3 === 0) wreck(x, z); }
      lot(-330, -30, 3, 1, 3, 90); lot(-820, -330, 3, 1, 5, 200); lot(-820, 420, 3, 1, 4, 170); lot(-150, 520, 3, 1, 5, 190); lot(560, 420, 3, 1, 5, 190); lot(200, -400, 3, 1, 5, 200); lot(620, 900, 3, 1, 4, 170); lot(520, 60, 3, 1, 3, 120);

      // The front has been through here: walls of earth baskets, sandbags, tank traps and wire round the places, posts at the roads into them, tents, watchtowers,
      // burnt-out tanks, craters, tracks in the ground, and smoke from what still burns. (w.scars, w.tracks and w.smokes are only to look at.)
      w.scars = []; w.tracks = []; w.smokes = smoky;
      const clear = (x, z, r) => !w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < r + 3.5) && !w.stations.some((c) => Math.hypot(c.x - x, c.z - z) < r + 13) && !EXITS.some((c) => Math.hypot(c[0] - x, c[1] - z) < 60);
      const KIT = { hesco: [2.05, .68, 1.45], sand: [1.75, .42, 1.05], block: [1.5, .32, 1], hog: [0, 0, 1.3, .85], tent: [4, 2.5, 3], watch: [0, 0, 8, 1.7], wagon: [1.45, 6.4, 3.4], armor: [1.75, 3.5, 2] };
      const put = (t, x, z, ry, near = 0) => { const [a, b, h, r = 0] = KIT[t], e = Math.hypot(a, b) + r; if (!clear(x, z, e) || !free(x, z, near ? r || .5 : e, near ? .2 : 1.5)) return false; prop(t, x, z, ry, 1, null, rnd() * 4 | 0); solid(t === 'hog' || t === 'watch' ? 'post' : t === 'armor' ? 'wreck' : 'block', x, z, a, b, ry, h, r); return true; };
      const wire = (x, z, ry) => { if (free(x, z, 3.2, .5) && clear(x, z, 2)) prop('wire', x, z, ry); };
      /** Everything of one position is laid out from its middle; f looks to where the enemy comes from. */
      const post = (x, z, f, k) => {
        const c = Math.cos(f), s = Math.sin(f), P = (u, v) => [x + u * c + v * s, z - u * s + v * c], set = (t, u, v, ry = 0, n = 0) => put(t, ...P(u, v), f + ry, n);
        if (k === 0) { set('sand', 0, 3.2, 0, 1); set('sand', -3.1, 1.9, -.75, 1); set('sand', 3.1, 1.9, .75, 1); for (const u of [-7, -2.4, 2.4, 7]) set('hog', u, 11 + (rnd() - .5) * 2, rnd() * 3); wire(...P(-4, 15), f); wire(...P(3, 15.4), f); }
        else if (k === 1) { for (const u of [-4.3, 0, 4.3]) set('hesco', u, 7, 0, 1); set('hesco', -7.2, 4.4, 1.571, 1); set('hesco', 7.2, 4.4, 1.571, 1); set('tent', 0, 0); set('watch', 9.5, 9); }
        else if (k === 2) { const [a, b] = P(0, 0); if (put('armor', a, b, f + (rnd() - .5))) { w.scars.push([a, b, 6.5]); w.smokes.push([a, b, 1]); w.fires.push([a, b, 1.1, vary(1, 1.7)]); } for (const [u, v, r] of [[9, 5, 4], [-7, 11, 5.5], [3, -12, 3.4]]) w.scars.push([...P(u, v), r]); }
        else { for (const u of [-6.6, -3.3, 0, 3.3, 6.6]) if (rnd() < .85) set('block', u, 5, (rnd() - .5) * .3, 1); set('sand', -2, 1.5, 0, 1); set('hesco', 9.5, 3, 1.2, 1); }
      };
      // The depot: three lines of rail through the middle, and the wagons that were left on them.
      w.rails = [[-146, 166, -62], [-146, 166, -69], [-146, 166, -76]]; w.rails.forEach(([a, b, z], j) => { for (let x = a + 12 + j * 9; x < b - 8; x += 13.6) if (rnd() < .42) put('wagon', x, z, Math.PI / 2, 1); });
      // The fort is a camp in use: a wall of earth baskets along the side that faces the front, tents in rows, a field of barriers before the hangars.
      for (let x = 52; x < 552; x += 4.3) if ((x / 60 | 0) % 4 !== 3) put('hesco', x, 552, 0, 1); for (let z = 562; z < 850; z += 4.3) if ((z / 48 | 0) % 5 !== 4) put('hesco', 49, z, Math.PI / 2, 1);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { put('tent', 380 + i * 13, 726 + k * 11, 0); put('tent', 74 + i * 13, 716 + k * 11, 0); } for (let k = 0; k < 7; k++) { put('block', 64 + k * 17, 668 + (k % 2) * 7, .2 * (k % 3 - 1), 1); put('block', 390 + k * 17, 672 + (k % 2) * 7, .2 * (k % 3 - 1), 1); } for (const [x, z, a] of [[300, 640, .4], [470, 624, 2], [262, 776, 1.2], [520, 800, .1]]) put('watch', x, z, a);
      // The fuel works: baskets round the tanks, as far as they got with them.
      for (const [x, z] of [[348, 159], [155, 354]]) for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c) / 44, Math.abs(s) / 44); if (k % 10 > 1) put('hesco', x + c / m, z + s / m, Math.abs(c) > Math.abs(s) ? Math.PI / 2 : 0, 1); }
      for (const p of PLACES) {
        // where a road comes in
        const door = []; for (let k = 0; k < 90; k++) { const a = k / 90 * 6.283, x = p.x + Math.sin(a) * p.r * .92, z = p.z + Math.cos(a) * p.r * .92, n = w.roadAt(x, z); if (!n.q || n.d > 6 || door.some((q) => Math.hypot(q.x - n.q.x, q.z - n.q.z) < 70)) continue; const q = n.q, W1 = q.w; door.push({ x: q.x, z: q.z });
          const f = Math.atan2(q.dx, q.dz), P = (u, v) => [q.x + u * Math.cos(f) + v * Math.sin(f), q.z - u * Math.sin(f) + v * Math.cos(f)]; for (const e of [-1, 1]) { for (const v of [-4.4, 0, 4.4]) put('hesco', ...P(e * (W1 + 2.1), v), f + 1.571, 1); put('hog', ...P(e * (W1 + 2), 8.5), 1, 1); put('hog', ...P(e * (W1 + 2.4), -8.5), 2, 1); put('sand', ...P(e * (W1 + 5.4), 6), f, 1); wire(...P(e * (W1 + 7.5), 9), f); } put('watch', ...P(W1 + 6.6, -1), f); }
        // positions round it, facing out, and more inside
        const n = Math.round(p.r / 24); for (let k = 0; k < n; k++) for (let t = 0; t < 12; t++) { const a = (k + rnd() * .8) / n * 6.283, d = p.r * (.42 + .5 * rnd()), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!free(x, z, 4.5, 3) || !clear(x, z, 4)) continue; post(x, z, a + (rnd() - .5) * .5, k % 4); break; }
        for (let k = 0; k < p.r / 14; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * p.r, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (w.height(x, z) > 3 && free(x, z, 2, -20)) w.scars.push([x, z, 1.8 + rnd() * rnd() * 5]); }
        for (let k = 0; k < 4; k++) { const a = rnd() * 6.283, d = p.r * (.5 + .6 * rnd()); w.tracks.push([p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, a + 1 + rnd() * 1.4, (rnd() - .5) * .03, 60 + rnd() * 70]); }
      }
      // and out in the open
      for (let k = 0, t = 0; k < 22 && t < 400; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 960, x = Math.sin(a) * d, z = Math.cos(a) * d; if (PLACES.some((p) => Math.hypot(p.x - x, p.z - z) < p.r) || !free(x, z, 6, 3) || !clear(x, z, 5) || Math.abs(w.height(x + 5, z) - w.height(x - 5, z)) + Math.abs(w.height(x, z + 5) - w.height(x, z - 5)) > 4) continue; post(x, z, rnd() * 6.283, [0, 2, 3, 2][k % 4]); w.tracks.push([x + 6, z, rnd() * 6.283, (rnd() - .5) * .03, 80 + rnd() * 60]); k++; }

      // Along every road: wrecks on the shoulder, some still burning, and shell holes that reach into the asphalt.
      for (const r of w.roads) for (let k = 5; k < r.p.length - 5; k += 3 + (rnd() * 5 | 0)) { const q = r.p[k], s = rnd() < .5 ? -1 : 1, o = q.w + vary(1.4, 4.5), x = q.x + q.dz * s * o, z = q.z - q.dx * s * o; if (Math.hypot(x, z) > 1150 || EXITS.some((e) => Math.hypot(e[0] - x, e[1] - z) < 60)) continue; if (rnd() < .6) w.scars.push([q.x + q.dz * vary(-9, 9), q.z - q.dx * vary(-9, 9), vary(1.6, 4)]); if (rnd() < .55 && free(x, z, 2.6, -1.5) && clear(x, z, 3)) { const ry = Math.atan2(q.dx, q.dz) + vary(-.9, .9); prop('wreck', x, z, ry, 1, null, rnd() * 5 | 0); solid('wreck', x, z, 1, 2.1, ry, 1.4); if (rnd() < .42) w.fires.push([x, z, .7, vary(.7, 1.15)]); } }
      // The big works burn too.
      for (const [x, z, y, s] of [[366, 178, 12, 4.5], [140, 368, 13, 4], [-90, -98, 12, 3.4], [125, 38, 11, 3], [205, 700, 0, 2.2], [160, 158, 12, 3.4], [250, 812, 10, 3]]) { w.fires.push([x, z, y, s]); w.smokes.unshift([x, z, 1]); }

      // Where the helicopter can land: a clear, even spot with a ring of posts lit at night.
      w.exits = EXITS.map(([ax, az], i) => { let b = null, bd = 1e9; for (let r = 0; r < 260; r += 14) for (let k = 0, m = Math.max(1, Math.round(r / 8)); k < m; k++) { const a = k / m * 6.283, x = ax + Math.sin(a) * r, z = az + Math.cos(a) * r, y = w.height(x, z); if (y < 5) continue; let e = 0; for (let q = 0; q < 8; q++) e = Math.max(e, Math.abs(w.height(x + Math.sin(q * .785) * 15, z + Math.cos(q * .785) * 15) - y)); const cost = r + e * 60; if (e > 2.6 || cost >= bd || !free(x, z, 17, 2) || w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < 24)) continue; b = [x, z, y]; bd = cost; } b = b || [ax, az, w.height(ax, az)]; for (let k = 0; k < 8; k++) { const a = k * .785 + .39; solid('post', b[0] + Math.sin(a) * 19, b[1] + Math.cos(a) * 19, 0, 0, 0, 1.2, .2); } return { i, x: b[0], z: b[1], y: b[2], r: 16 }; });
    },
  };
  W.add('harrow', layout); return layout;
});
