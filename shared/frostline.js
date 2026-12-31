// Frostline: the second island, for Last Protocol. A smaller one (2.3 km across) in deep snow: container docks on a fjord, a dead power
// plant, an army camp, a fishing village, a quarry, and a watchpost on the mountain. It runs on the same rules as the first one
// (riftworld.js); in here is only what is different: where things are, how the land lies and what stands on it.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./riftworld')); else factory(root.RIFTWORLD); })(typeof self !== 'undefined' ? self : this, function (W) {
  'use strict';
  const { sm, mix, fbm, vn } = W, PEAK = { x: -600, z: -420 }, R = 1130;
  const PLACES = [
    { id: 'docks', n: 'Greywater Docks', x: 624, z: 640, r: 320, tier: 3, flat: [284, 204, 9, 80] },
    { id: 'plant', n: 'Blackout Plant', x: 640, z: -320, r: 290, tier: 3, flat: [236, 204, 12, 80] },
    { id: 'camp', n: 'Camp Sentinel', x: -560, z: 560, r: 280, tier: 3, flat: [252, 156, 12, 80] },
    { id: 'radar', n: 'Watchpost 9', x: -600, z: -420, r: 110, tier: 3 },
    { id: 'nordvik', n: 'Nordvik', x: 40, z: -790, r: 200, tier: 2 },
    { id: 'quarry', n: 'Hollow Quarry', x: 60, z: 110, r: 170, tier: 2, flat: [120, 110, 6, 90] },
  ];
  // The way out: four places near the coast where a helicopter can come down. Which one it is, the mission says at the end.
  const EXITS = [[-900, 30], [70, 930], [960, 200], [-330, -900]];
  const layout = {
    cold: true,
    PLACES, BEST: { docks: 6, plant: 5, camp: 5, radar: 2, quarry: 2 }, CITY: 0, RAD: PLACES[3], RADY: 84,
    RIVER: [[262, 1300], [248, 1080], [250, 900], [250, 740], [258, 560], [250, 440], [285, 350]], LAKE: [315, 300, 55],
    FLOORS: { docks: [352, 896, 448, 832, 9], plant: [416, 864, -512, -128, 12], camp: [-800, -320, 416, 704, 12] },
    SHEDS: [[-170, 520, 0, 13]],
    ROADS: [
      { id: 'main', w: 8, route: 'the coast road', pts: [[-1030, 80], [-960, 90], [-820, 90], [-600, 50], [-330, -40], [-60, -110], [200, -100], [460, -64], [640, -64], [840, -40], [960, 30], [1030, 50]] },
      { id: 'north', w: 8, route: 'the north road', pts: [[50, -1040], [40, -940], [30, -800], [10, -560], [-20, -330], [-60, -110], [-130, 90], [-140, 280], [-80, 470], [-20, 640], [20, 800], [60, 930], [75, 1000]] },
      { id: 'ring', w: 6, pts: [[30, -800], [-300, -850], [-660, -800], [-880, -560], [-930, -240], [-820, 90], [-880, 380], [-800, 680], [-560, 790], [-260, 800], [20, 800], [120, 800], [380, 800], [450, 820], [620, 890], [860, 850], [960, 660], [950, 380], [960, 30], [930, -280], [800, -580], [560, -640], [320, -760], [30, -800]] },
      { id: 'power', w: 6, pts: [[460, -64], [440, -200], [430, -320]] },
      { id: 'quay', w: 6, pts: [[950, 380], [860, 430], [780, 500]] },
      { id: 'camp', w: 6, pts: [[-140, 280], [-240, 380], [-340, 470]] },
      { id: 'pit', w: 5, dirt: 1, pts: [[-60, -110], [10, -40], [50, 40]] },
      { id: 'watch', w: 5, dirt: 1, pts: [[-330, -40], [-380, -190], [-470, -260], [-540, -340], [-590, -400]] },
    ],
    DECKS: [{ k: 'bridge', id: 'fjord bridge', road: 'ring', x0: 144, x1: 352, z0: 792, z1: 808, ax: 'x' }],
    meet: [[-60, -110], [30, -800], [-820, 90], [20, 800], [960, 30], [460, -64], [950, 380], [-140, 280], [-330, -40]],
    land(x, z, flats) {
      const a = Math.atan2(x, z), e = Math.hypot(x, z), coast = R + (fbm(Math.sin(a) * 2.1 + 5, Math.cos(a) * 2.1 + 9, 3) - .5) * 190 + (fbm(x * .006 + 2, z * .006, 2) - .5) * 60 + 190 * Math.exp(-(((a - .8) / .32) ** 2)), in1 = sm((coast - e) / 130);
      let h = 12 + (fbm(x * .0031 + 40, z * .0031 + 13, 4) - .5) * 30; const m = sm((560 - Math.hypot(x - PEAK.x, z - PEAK.z)) / 470); if (m) h += Math.pow(m, 1.25) * (62 + 130 * fbm(x * .0042 + 3, z * .0042 + 1, 4));
      return mix(-14, flats(x, z, h), in1);
    },
    soil: (x, z, y) => y < 6 ? 'open' : 'snow',
    wide: 1150, trees: 1500, rocks: 300, bushes: 0,
    kick: [[-700, 60, 1.57, 14, 3], [-200, -90, -1.9, 14, 3], [200, -60, 1.57, 14, 3], [-20, 360, 3, 14, 3], [820, -80, -1.5, 14, 3], [-420, 760, 1.57, 14, 3], [560, 860, -1.4, 14, 3], [-860, -380, .2, 14, 3], [20, -640, 0, 14, 3], [960, 500, 3.1, 14, 3], [250, -560, .7, 15, 3.4], [-250, 180, -.9, 15, 3.4]],
    recalls: [[-420, 230, .4], [260, -330, 1.1], [-230, -560, -.3], [620, 170, .8], [-60, 680, 0], [860, -560, .5], [-900, 620, .2]],
    gates: [[-250, -230], [720, 330], [-700, 330], [330, -560]], exits: EXITS,
    fill({ w, rnd, vary, pick, solid, free, prop, bld, crate, lot, station, at, RAD, dist }) {
      const raw = (kind, x, z, a, b, ry, h, v = 0) => w.buildings.push({ kind, x, z, a, b, ry, h, v, y: w.height(x, z) });
      const tank = (x, z, r, h, v) => { raw('tank', x, z, r, r, 0, h, v); solid('tank', x, z, 0, 0, 0, h, r); }, cool = (x, z) => { raw('cooling', x, z, 19, 19, 0, 46); solid('tank', x, z, 0, 0, 0, 46, 19); }, stack = (x, z) => { raw('chimney', x, z, 3, 3, 0, 62); solid('tank', x, z, 0, 0, 0, 62, 3); }, crane = (x, z, ry) => { raw('crane', x, z, 1.4, 1.4, ry, 58); solid('post', x, z, 0, 0, 0, 58, 1.5); };
      const hangar = (x, z, v) => { raw('hangar', x, z, 34, 27, 0, 17, v); solid('hangar', x - 34, z, .6, 27, 0, 4.5); solid('hangar', x + 34, z, .6, 27, 0, 4.5); solid('hangar', x, z + 27, 34, .6, 0, 12); w.vaults.push({ x, z, a: 34, b: 27.3, h: 17, y: w.height(x, z) }); crate(x - 12, z + 10, 3); };
      const frame = (x, z, nx, nz, f) => { raw('frame', x, z, nx, nz, 0, f * 4.2, f); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) solid('post', x + (i - (nx - 1) / 2) * 9, z + (j - (nz - 1) / 2) * 9, 0, 0, 0, f * 4.2, .55); crate(x + 4.5 * (nx % 2 ? 1 : 0), z + 4.5 * (nz % 2 ? 1 : 0), 2); };
      /** Rows of containers with lanes between them, wide enough for a car. */
      const yard = (x, z, nx, nz, gone = .2) => { for (let a = 0; a < nz; a++) for (let b = 0; b < nx; b++) { if (rnd() < gone) continue; const px = x + (b - (nx - 1) / 2) * 14.5, pz = z + (a - (nz - 1) / 2) * 9, n = 1 + (rnd() * 3 | 0); if (!free(px, pz, 6.6, 0)) continue; for (let s = 0; s < n; s++) prop('box', px, pz, 0, 1, w.height(px, pz) + s * 2.6, rnd() * 10 | 0); solid('box', px, pz, 6.1, 1.25, 0, n * 2.6); } };
      const wreck = (x, z) => { if (!free(x, z, 3, 1)) return; const ry = rnd() * 6.283; prop('wreck', x, z, ry, 1, null, rnd() * 5 | 0); solid('wreck', x, z, 1, 2.1, ry, 1.4); };

      // The docks: three yards of containers under the cranes, warehouses along the back, oil tanks at the end of the quay.
      yard(440, 520, 4, 5); yard(560, 520, 5, 5); yard(440, 640, 4, 5, .3); yard(570, 655, 5, 5, .3); yard(820, 740, 5, 5);
      for (const [x, z, ry] of [[500, 585, 1.2], [650, 590, -1.9], [845, 660, 2.6]]) crane(x, z, ry); bld('hall', 440, 760, 32, 17, 0, 13, 1); bld('hall', 560, 760, 32, 17, 0, 14, 0); bld('hall', 690, 740, 17, 32, 0, 12, 2);
      for (const [x, z, r, h] of [[700, 480, 10, 12], [728, 478, 10, 12], [700, 510, 9, 11], [840, 590, 9, 11], [866, 600, 9, 12]]) tank(x, z, r, h, rnd() * 2 | 0); for (const [x, z] of [[505, 480], [505, 700], [630, 700], [760, 650], [640, 470], [390, 580], [820, 470], [780, 800], [600, 800]]) crate(x, z, 3); station(730, 610);
      // The power plant: three cooling towers, two chimneys, the turbine halls, the switching yard.
      for (const [x, z] of [[540, -450], [612, -450], [684, -450]]) cool(x, z); stack(760, -420); stack(790, -420); bld('hall', 600, -330, 40, 18, 0, 17, 1); bld('hall', 720, -330, 32, 18, 0, 15, 0); bld('hall', 520, -230, 18, 30, 0, 12, 2); bld('control', 640, -240, 4.5, 4.5, 0, 26);
      for (const [x, z, r] of [[780, -240, 10], [806, -240, 10], [780, -212, 9], [806, -212, 9]]) tank(x, z, r, 11, 1); yard(700, -190, 4, 3, .35); for (const [x, z] of [[470, -400], [648, -390], [576, -480], [570, -270], [690, -260], [830, -330], [610, -170], [830, -470], [460, -180]]) crate(x, z, 3); station(460, -260);
      // The camp: hangars, a control tower, barracks in two rows, concrete skeletons that were never finished.
      hangar(-740, 470, 0); hangar(-650, 470, 2); hangar(-560, 470, 1); bld('control', -480, 470, 4.5, 4.5, 0, 30); for (let k = 0; k < 5; k++) for (const j of [0, 1]) bld('house', -740 + k * 34, 610 + j * 44, 11, 5, 0, 4.2, 2 + j); frame(-420, 640, 4, 3, 3); frame(-500, 650, 3, 3, 2); yard(-400, 520, 4, 4, .3);
      { const x = -590, z = 560; raw('plane', x, z, 3, 21, 1.1, 8); solid('plane', x, z, 2.1, 19, 1.1, 6); } for (const [x, z] of [[-770, 560], [-700, 632], [-560, 620], [-450, 560], [-350, 600], [-640, 540], [-380, 440], [-460, 690]]) crate(x, z, 3); station(-520, 590);
      // The village along its two roads.
      { const p = at('nordvik'); let n = 0; for (let t = 0; t < 900 && n < 26; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 175, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, q = w.roadAt(x, z), A = vary(4.4, 6.2), B = vary(3.8, 4.8); if (!q.q || q.d > 60 || !free(x, z, 10, 3)) continue; const ry = Math.atan2(q.q.dx, q.q.dz) + Math.PI / 2 + vary(-.12, .12); bld('house', x, z, A, B, ry, vary(3.4, 5.8), rnd() * 4 | 0); n++; } lot(p.x, p.z, 3, 2, 7, 160); }
      { let b = null; for (let k = 0; k < 60 && !b; k++) { const x = 100 + (k % 8) * 12, z = -900 + (k >> 3) * 14; if (free(x, z, 17, 2)) b = [x, z]; } if (b) bld('church', b[0], b[1], 6, 11, 0, 9); } station(-70, -775, 0);
      // The watchpost, the quarry, what lies about in between.
      { const p = RAD; for (const [a, b] of [[-28, 16], [26, 24], [-34, -14]]) bld('house', p.x + a, p.z + b, 7, 4.5, .4, 4, 3); raw('dish', p.x + 4, p.z - 26, 7, 7, 2.4, 18); solid('tank', p.x + 4, p.z - 26, 0, 0, 0, 14, 4); for (const [a, b] of [[-14, -14], [-6, 32], [36, -4], [-40, 34]]) crate(p.x + a, p.z + b, 3); station(p.x + 40, p.z - 24); }
      frame(130, 60, 3, 4, 2); frame(-10, 160, 4, 3, 3); crane(80, 150, .6); bld('hall', 130, 170, 16, 26, 0, 12, 2); yard(20, 90, 2, 3, .2); for (const [x, z] of [[60, 60], [80, 200], [-40, 90], [100, 110]]) crate(x, z, 2);
      for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 1000, x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.paved(x, z) || k % 3 === 0) wreck(x, z); }
      lot(300, -250, 3, 1, 5, 200); lot(-250, 300, 3, 1, 5, 200); lot(-250, -300, 3, 1, 5, 220); lot(-880, -100, 3, 1, 4, 150); lot(650, 150, 3, 1, 5, 200); lot(80, 480, 3, 1, 4, 150); lot(-600, -800, 3, 1, 4, 170);
      // Where the helicopter can land: a clear, even spot with a ring of posts lit at night.
      w.exits = EXITS.map(([ax, az], i) => { let b = null, bd = 1e9; for (let r = 0; r < 260; r += 14) for (let k = 0, m = Math.max(1, Math.round(r / 8)); k < m; k++) { const a = k / m * 6.283, x = ax + Math.sin(a) * r, z = az + Math.cos(a) * r, y = w.height(x, z); if (y < 5) continue; let e = 0; for (let q = 0; q < 8; q++) e = Math.max(e, Math.abs(w.height(x + Math.sin(q * .785) * 15, z + Math.cos(q * .785) * 15) - y)); const cost = r + e * 60; if (e > 2.6 || cost >= bd || !free(x, z, 17, 2) || w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < 24)) continue; b = [x, z, y]; bd = cost; } b = b || [ax, az, w.height(ax, az)]; for (let k = 0; k < 8; k++) { const a = k * .785 + .39; solid('post', b[0] + Math.sin(a) * 19, b[1] + Math.cos(a) * 19, 0, 0, 0, 1.2, .2); } return { i, x: b[0], z: b[1], y: b[2], r: 16 }; });
    },
  };
  W.add('frost', layout); return layout;
});
