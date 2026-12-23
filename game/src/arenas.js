// The arenas for Stadium Battle: where the walls, pools, boost pads, crates and starting places are,
// what each one looks like, and how a rival finds its way around it. stadium.js runs the fight.
//
// Everything is in metres from the middle of a round floor (radius RW). The layouts below are drawn on a
// floor of radius 70 and spread out to the real size by K, so cover and distances grow together. A solid is a line with a
// thickness: a pillar is a line of no length, a wall or a container is a longer one, so one test
// covers cars, missiles, sight lines and the map drawing. Exposes window.ARENAS.
(() => {
  const PI = Math.PI, RW = 120, K = RW / 70, D = PI / 180;
  const at = (deg, r) => [Math.sin(deg * D) * r, Math.cos(deg * D) * r];
  const pillar = (x, z, r, k) => ({ x1: x, z1: z, x2: x, z2: z, r, k });
  const bar = (x, z, half, deg, r, k, o) => Object.assign({ x1: x - Math.cos(deg * D) * half, z1: z - Math.sin(deg * D) * half, x2: x + Math.cos(deg * D) * half, z2: z + Math.sin(deg * D) * half, r, k }, o);
  const pad = (deg, r) => { const [x, z] = at(deg, r); return { x, z, h: deg * D + PI / 2 }; };
  const inward = (deg, r = 55) => { const [x, z] = at(deg, r); return { x, z, h: deg * D + PI }; };
  const along = (deg, r) => { const [x, z] = at(deg, r); return { x, z, h: deg * D + PI / 2 }; };
  const quarter = (f) => [0, 90, 180, 270].map(f);
  const both = (list) => list.concat(list.map(([x, z, ...q]) => [-x, -z, ...q]));       // the same again on the far side

  // Four curved walls between the outer lane and the infield, with a gap at each corner.
  const ringWalls = () => { const out = []; for (const c of [0, 90, 180, 270]) for (let k = 0; k < 5; k++) { const a = c - 30 + k * 12, [x1, z1] = at(a, 47), [x2, z2] = at(a + 12, 47); out.push({ x1, z1, x2, z2, r: .9, k: 'wall' }); } return out; };
  const BOXES = both([[0, 15, 0, 2], [-22, 24, 90, 1], [24, 26, 0, 2], [38, 8, 90, 1], [-44, 16, 90, 2], [-6, 44, 0, 1], [16, 47, 0, 2], [41, 38, 135, 1]]);

  const LIST = [
    { id: 'apex', n: 'APEX ARENA', d: 'The original. Open floor, four pillars for cover.', tag: 'ALL-ROUND', col: '#f2f5fa', tm: 2, wall: ['#c3261d', '#d8d6d0'], lamp: 0xfff1d6,
      solids: [...[[28, 28], [-28, 28], [28, -28], [-28, -28]].map(([a, b]) => pillar(a, b, 3.4, 'pillar')), ...quarter((a) => { const [x, z] = at(a, 27); return bar(x, z, 5, a, .7, 'wall'); })],
      pads: quarter((a) => pad(a, 47)), crates: [...quarter((a) => at(a, 13)), ...quarter((a) => at(a + 45, 57)), ...quarter((a) => at(a + 22, 36))], spawns: [30, 90, 150, 210, 270, 330].map((a) => inward(a)) },
    { id: 'ring', n: 'THUNDER RING', d: 'A speed lane round the outside, a brawl in the middle. Eight boost pads.', tag: 'FASTEST', col: '#ffd23a', tm: 1, wall: ['#15171c', '#ffd23a'], lamp: 0xfff1d6, edge: [6, 1.4],
      solids: [...ringWalls(), pillar(0, 0, 4, 'pillar'), ...quarter((a) => { const [x, z] = at(a + 45, 27); return pillar(x, z, 2.4, 'pillar'); })],
      pads: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => pad(a + 22, 59)), crates: [...quarter((a) => at(a, 20)), ...quarter((a) => at(a + 45, 47)), ...[90, 270].map((a) => at(a, 63)), ...[0, 180].map((a) => at(a, 63))], spawns: [30, 80, 130, 210, 260, 310].map((a) => along(a, 57)) },
    { id: 'foundry', n: 'THE FOUNDRY', d: 'Four pools of molten metal. Knock them in, stay out.', tag: 'DANGEROUS', col: '#ff7a1a', tm: 2, wall: ['#1b1c1f', '#e08a1e'], lamp: 0xffb070, edge: [7, 1.3],
      solids: [...[[25, 25], [-25, 25], [25, -25], [-25, -25]].map(([a, b]) => pillar(a, b, 3, 'crucible')), ...quarter((a) => { const [x, z] = at(a, 47); return bar(x, z, 9, a, .8, 'plate'); }), ...quarter((a) => { const [x, z] = at(a + 45, 17); return bar(x, z, 4, a + 45, .7, 'plate'); })],
      pools: quarter((a) => { const [x, z] = at(a, 27); return { x, z, r: 8 }; }),
      pads: quarter((a) => pad(a + 45, 54)), crates: [...quarter((a) => at(a, 12)), ...quarter((a) => at(a, 57)), ...quarter((a) => at(a + 45, 63))], spawns: [30, 62, 122, 210, 242, 302].map((a) => inward(a)) },
    { id: 'dock', n: 'THE DOCKYARD', d: 'A maze of containers in the rain. Ambush, or get ambushed.', tag: 'TACTICAL', col: '#2f8be8', tm: 2, wx: 1, wall: ['#123a63', '#c9ced6'], lamp: 0xdfe9ff, edge: [5, 1.45],
      solids: BOXES.map(([x, z, a, up], k) => bar(x, z, 4.8, a, 1.35, 'box', { up, c: k % 6 })),
      pads: quarter((a) => pad(a + 20, 62)), crates: [[0, 0], ...both([[10, 33], [-33, 8], [31, 16], [-20, 40], [52, 14], [14, 26]])], armour: [5, 6], spawns: [40, 90, 140, 220, 270, 320].map((a) => along(a, 62)) },
    { id: 'frost', n: 'FROST BOWL', d: 'Polished ice. Everything slides, so aim early and ram hard.', tag: 'SLIPPERY', col: '#7fd8ff', tm: 2, ice: true, wall: ['#e9f4fb', '#4aa3d8'], lamp: 0xd6ecff, edge: [12, 1],
      solids: [pillar(0, 0, 5, 'berg'), ...[0, 60, 120, 180, 240, 300].map((a) => { const [x, z] = at(a, 36); return pillar(x, z, 2.6, 'ice'); }), ...[0, 60, 120, 180, 240, 300].map((a) => { const [x, z] = at(a, 58); return pillar(x, z, 2.2, 'ice'); })],
      pads: quarter((a) => pad(a + 30, 50)), crates: [...quarter((a) => at(a + 45, 17)), ...quarter((a) => at(a + 45, 57)), ...quarter((a) => at(a, 45))], spawns: [30, 90, 150, 210, 270, 330].map((a) => inward(a)) },
  ];
  // Spread out to the real size. Pillars, pools and barriers grow a little less than the gaps between them; a container
  // stays twelve metres long, so each stands in a row of two.
  const ROW = 6.4, FAT = { pillar: 1.35, wall: 1.15, plate: 1.25, crucible: 1.4, ice: 1.4, berg: 1.6, box: 1 };
  for (const m of LIST) {
    m.pools = (m.pools || []).map((o) => ({ x: o.x * K, z: o.z * K, r: o.r * 1.45 })); m.edge = m.edge || [16, .9];
    m.solids = m.solids.flatMap((o) => {
      const r = o.r * FAT[o.k]; if (o.k !== 'box') return [{ ...o, x1: o.x1 * K, z1: o.z1 * K, x2: o.x2 * K, z2: o.z2 * K, r }];
      const x = (o.x1 + o.x2) / 2 * K, z = (o.z1 + o.z2) / 2 * K, hx = (o.x2 - o.x1) / 2, hz = (o.z2 - o.z1) / 2, l = Math.hypot(hx, hz), ux = hx / l * ROW, uz = hz / l * ROW;
      return [-1, 1].map((q) => ({ ...o, x1: x + q * ux - hx, z1: z + q * uz - hz, x2: x + q * ux + hx, z2: z + q * uz + hz, up: q > 0 ? o.up : 3 - o.up, c: (o.c + (q > 0 ? 0 : 3)) % 6 }));
    });
    for (const o of [...m.pads, ...m.spawns]) { o.x *= K; o.z *= K; } m.crates = m.crates.map(([x, z]) => [x * K, z * K]);
  }

  // ---- geometry
  /** Distance from a point to a solid's middle line, and the nearest point on it. */
  function near(o, x, z) { const dx = o.x2 - o.x1, dz = o.z2 - o.z1, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - o.x1) * dx + (z - o.z1) * dz) / L)) : 0, px = o.x1 + dx * t, pz = o.z1 + dz * t; return { x: px, z: pz, d: Math.hypot(x - px, z - pz) }; }
  const side = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
  /** Smallest gap between the line a-b and a solid's middle line. */
  function gap(o, ax, az, bx, bz) {
    if (side(ax, az, bx, bz, o.x1, o.z1) * side(ax, az, bx, bz, o.x2, o.z2) < 0 && side(o.x1, o.z1, o.x2, o.z2, ax, az) * side(o.x1, o.z1, o.x2, o.z2, bx, bz) < 0) return 0;
    const l = { x1: ax, z1: az, x2: bx, z2: bz }; return Math.min(near(o, ax, az).d, near(o, bx, bz).d, near(l, o.x1, o.z1).d, near(l, o.x2, o.z2).d);
  }
  const blocked = (m, ax, az, bx, bz) => m.solids.some((o) => gap(o, ax, az, bx, bz) < o.r);
  const inside = (m, x, z, more) => m.solids.some((o) => near(o, x, z).d < o.r + more);
  const pool = (m, x, z, more = 0) => m.pools.find((p) => Math.hypot(x - p.x, z - p.z) < p.r + more) || null;
  /** Moves a point clear of every solid and the outer wall. */
  function clear(m, x, z, more) {
    for (let k = 0; k < 4; k++) for (const o of m.solids) { const q = near(o, x, z), w = o.r + more; if (q.d < w) { const nx = q.d > .01 ? (x - q.x) / q.d : 1, nz = q.d > .01 ? (z - q.z) / q.d : 0; x = q.x + nx * w; z = q.z + nz * w; } }
    const r = Math.hypot(x, z), M = RW - more; return r > M ? [x * M / r, z * M / r] : [x, z];
  }

  // ---- finding a way round: a 4 m grid, searched outward from the goal
  const C = 4, W = 61, H = (W - 1) / 2, cell = (v) => Math.max(0, Math.min(W - 1, Math.round(v / C) + H)), mid = (i) => (i - H) * C;
  const open = (m) => m.free || (m.free = Uint8Array.from({ length: W * W }, (_, i) => { const x = mid(i % W), z = mid(i / W | 0); return Math.hypot(x, z) < RW - 3.5 && !inside(m, x, z, 2.3) && !pool(m, x, z, 1.6) ? 1 : 0; }));
  const straight = (m, ax, az, bx, bz) => !m.solids.some((o) => gap(o, ax, az, bx, bz) < o.r + 1.9) && !m.pools.some((p) => near({ x1: ax, z1: az, x2: bx, z2: bz }, p.x, p.z).d < p.r + 1.2);
  const closest = (free, x, z) => { let b = -1, bd = 1e9; const cx = cell(x), cz = cell(z); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const u = cx + i, w = cz + j; if (u < 0 || w < 0 || u >= W || w >= W || !free[w * W + u]) continue; const d = Math.hypot(mid(u) - x, mid(w) - z); if (d < bd) { bd = d; b = w * W + u; } } return b; };
  /** The next point to drive to on the way from a to b: b itself when the way is open. */
  function way(m, ax, az, bx, bz) {
    if (straight(m, ax, az, bx, bz)) return [bx, bz];
    const free = open(m), goal = closest(free, bx, bz), start = closest(free, ax, az); if (goal < 0 || start < 0 || goal === start) return [bx, bz];
    const next = new Int16Array(W * W).fill(-1), q = [goal]; next[goal] = goal;
    for (let k = 0; k < q.length && next[start] < 0; k++) { const c = q[k], x = c % W, z = c / W | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = x + i, w = z + j, n = w * W + u; if (u < 0 || w < 0 || u >= W || w >= W || next[n] >= 0 || !free[n]) continue; if (i && j && !(free[z * W + u] && free[w * W + x])) continue; next[n] = c; q.push(n); } }
    if (next[start] < 0) return [bx, bz];
    let c = start, best = start; for (let k = 0; k < 40 && c !== goal; k++) { c = next[c]; if (straight(m, ax, az, mid(c % W), mid(c / W | 0))) best = c; else if (k > 3) break; }
    if (best === start) best = next[start];
    return [mid(best % W), mid(best / W | 0)];
  }

  // ---- the plan view: the radar in the fight and the cards on the entry screen
  function plan(c, m, size) {
    const s = size / (RW * 2 + 8), p = (x, z) => [size / 2 - x * s, size / 2 - z * s];
    c.save(); c.beginPath(); c.arc(size / 2, size / 2, RW * s + 2, 0, 7); c.fillStyle = m.ice ? '#1d4a66d0' : '#0b1220c0'; c.fill(); c.strokeStyle = '#fff5'; c.lineWidth = size / 75; c.stroke();
    for (const o of m.pools) { const [a, b] = p(o.x, o.z); c.fillStyle = '#ff6a1a'; c.beginPath(); c.arc(a, b, o.r * s, 0, 7); c.fill(); }
    c.lineCap = 'round'; for (const o of m.solids) { c.strokeStyle = o.k === 'box' ? '#c9d2de' : m.ice ? '#c8efff' : '#9a9b9e'; c.lineWidth = Math.max(size / 60, o.r * 2 * s); const [a, b] = p(o.x1, o.z1), [d, e] = p(o.x2 + .01, o.z2); c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
    const k = size / 300; for (const o of m.pads) { const [a, b] = p(o.x, o.z); c.fillStyle = '#28f0ff'; c.fillRect(a - 4 * k, b - 4 * k, 8 * k, 8 * k); }
    c.restore();
  }

  // ---- how each one looks. x = { X: THREE, cv, std, glow, radial }
  function floor(m, { cv }) {
    return cv(2048, 2048, (c) => { c.scale(2, 2); const S = 1024;
      const base = { apex: '#56575a', ring: '#3d3f43', foundry: '#3a3634', dock: '#4a4e52', frost: '#a9d3e8' }[m.id], q = S / (RW * 2 + 2), M = S / 2, circ = (r, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(M, M, r * K * q, 0, 7); c.stroke(); };
      c.fillStyle = base; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 30000; i++) { const v = (m.ice ? 200 : m.id === 'foundry' ? 45 : 70) + Math.random() * 40 | 0; c.fillStyle = `rgba(${v},${v},${v + (m.ice ? 15 : 3)},${m.ice ? .25 : .35})`; c.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
      c.lineCap = 'round';
      for (let i = 0; i < 90; i++) { c.strokeStyle = m.ice ? `rgba(255,255,255,${.15 + Math.random() * .3})` : `rgba(15,15,17,${.08 + Math.random() * .15})`; c.lineWidth = m.ice ? 1.5 : 6 + Math.random() * 6; c.beginPath(); c.arc(M + (Math.random() - .5) * 700, M + (Math.random() - .5) * 700, 40 + Math.random() * 260, Math.random() * 7, Math.random() * 7); c.stroke(); }
      if (m.id === 'apex') { circ(66.5, 'rgba(240,240,236,.75)', 6); circ(45.8, 'rgba(240,240,236,.75)', 6); }
      if (m.id === 'ring') {
        circ(59, 'rgba(24,25,28,.9)', 21 * K * q); for (const [r, w] of [[49.4, 9], [68.6, 9]]) for (let k = 0; k < 144; k++) { c.strokeStyle = k % 2 ? '#e8e6e0' : '#c3261d'; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.arc(M, M, r * K * q, k * PI / 72, (k + 1) * PI / 72); c.stroke(); }
        c.setLineDash([26, 30]); circ(59, 'rgba(255,210,58,.8)', 4); c.setLineDash([]);
      }
      if (m.id === 'foundry') { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; for (let k = 0; k <= S; k += 64) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, S); c.moveTo(0, k); c.lineTo(S, k); c.stroke(); } for (const o of m.pools) { const x = M + o.x * q, y = M + o.z * q, g = c.createRadialGradient(x, y, o.r * q * .8, x, y, o.r * q * 2.1); g.addColorStop(0, 'rgba(255,120,30,.75)'); g.addColorStop(1, 'rgba(255,80,10,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); } }
      if (m.id === 'dock') { c.strokeStyle = 'rgba(255,210,58,.55)'; c.lineWidth = 4; for (const o of m.solids) { c.save(); c.translate(M + (o.x1 + o.x2) / 2 * q, M + (o.z1 + o.z2) / 2 * q); c.rotate(Math.atan2(o.z2 - o.z1, o.x2 - o.x1)); c.strokeRect(-8 * q, -3 * q, 16 * q, 6 * q); c.restore(); } circ(66, 'rgba(240,240,236,.5)', 5); for (let i = 0; i < 26; i++) { const x = Math.random() * S, y = Math.random() * S, r = 20 + Math.random() * 50, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(20,26,34,.55)'); g.addColorStop(1, 'rgba(20,26,34,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }
      if (m.ice) { circ(66, 'rgba(40,120,190,.6)', 8); circ(28, 'rgba(200,50,60,.55)', 7); c.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 34; i++) { let x = Math.random() * S, y = Math.random() * S, a = Math.random() * 7; c.lineWidth = 1 + Math.random() * 1.6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (Math.random() - .5) * 1.2; x += Math.cos(a) * 26; y += Math.sin(a) * 26; c.lineTo(x, y); } c.stroke(); } }
      if (m.id === 'apex' || m.id === 'dock') { circ(16.6, m.col + 'd8', 14); const [a, b] = m.id === 'apex' ? ['APEX', 'ARENA'] : ['DOCK', 'YARD']; c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '900 72px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(a, M, M - 4); c.font = '800 38px Inter,system-ui,sans-serif'; c.fillStyle = m.col; c.fillText(b, M, M + 44); }
    });
  }
  // The wall: padded boards with the sponsors on every other one, seams, a worn lower edge and tyre marks.
  const barrier = (m, { cv, X }) => { const t = cv(2048, 128, (c, W, H) => {
    const dark = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) < 140; }, ad = ['RIFT3', 'VIRT TECHNOLOGIES', 'STADIUM BATTLE', 'RIFT3'];
    for (let k = 0; k < 8; k++) { const x = k * 256, col = m.wall[k % 2]; c.fillStyle = col; c.fillRect(x, 0, 256, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.12, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(x, 0, 256, H);
      if (k % 2) { c.fillStyle = dark(col) ? '#fff' : '#10192c'; c.font = 'italic 900 46px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ad[k >> 1], x + 128, 60, 226); }
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, 0, 3, H); for (const y of [16, 108]) for (const u of [14, 242]) { c.beginPath(); c.arc(x + u, y, 3.5, 0, 7); c.fill(); } }
    for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(12,12,14,${.1 + Math.random() * .3})`; c.lineWidth = 2 + Math.random() * 6; const x = Math.random() * W, y = 66 + Math.random() * 50; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30 + Math.random() * 150, y + (Math.random() - .5) * 12); c.stroke(); }
    c.fillStyle = '#d5dae3'; c.fillRect(0, 0, W, 5);
  }); t.wrapS = X.RepeatWrapping; t.repeat.set(-5, 1); return t; };

  /** Builds the solids, pools and pads of one arena into a group whose origin is the middle of the floor. */
  function scene(m, kit) {
    const { X, cv, std, glow, radial } = kit, grp = new X.Group(), add = (g, mat, x, y, z, ry = 0) => { const o = new X.Mesh(g, mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; grp.add(o); return o; };
    const hz = cv(128, 64, (c) => { c.fillStyle = m.id === 'ring' ? '#e8e6e0' : '#ffcf2e'; c.fillRect(0, 0, 128, 64); c.fillStyle = m.id === 'ring' ? '#c3261d' : '#111'; for (let x = -64; x < 128; x += 32) { c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 16, 64); c.lineTo(x + 80, 0); c.lineTo(x + 64, 0); c.fill(); } }); hz.wrapS = X.RepeatWrapping; hz.repeat.set(4, 1);
    const tick = [], hazard = std({ map: hz }), stone = std({ color: 0x77787c, envMapIntensity: .3 }), steel = std({ color: 0x4b4744, metalness: .7, roughness: .45 }), hot = glow(0xff7a1a), neon = glow(new X.Color(m.col));
    const iceM = std({ color: 0xbfe8ff, roughness: .12, metalness: .05, transparent: true, opacity: .86, emissive: 0x1c6a96, emissiveIntensity: .35, flatShading: true });
    const boxM = m.id !== 'dock' ? [] : ['#a8321f', '#1f5c8f', '#2f7a4d', '#c98a1c', '#6d7178', '#7a2f5c'].map((col, k) => { const paint = (label) => std({ roughness: .55, metalness: .35, map: cv(512, 128, (c) => { c.fillStyle = col; c.fillRect(0, 0, 512, 128); for (let x = 0; x < 512; x += 16) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, 6, 6, 116); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 7, 6, 3, 116); } for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(70,35,15,${Math.random() * .4})`; c.fillRect(Math.random() * 512, Math.random() * 128, 3 + Math.random() * 14, 2 + Math.random() * 20); } if (label) { c.fillStyle = 'rgba(255,255,255,.88)'; c.font = '900 58px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(label, 256, 84); } }) }); const a = paint(['CALLOUT', 'APEX LINE', 'BLUFF CO', 'APEX LINE', 'CALLOUT', 'BRING IT'][k]), b = paint(''); return [b, b, b, b, a, a]; });
    // Pillars are cast concrete with the arena's name on a printed band.
    let wm = null; const wrapM = () => wm = wm || std({ roughness: .85, envMapIntensity: .3, map: cv(1024, 512, (c, W, H) => {
      c.fillStyle = '#74767b'; c.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { const v = 90 + Math.random() * 60 | 0; c.fillStyle = `rgba(${v},${v},${v + 3},.35)`; c.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
      for (let i = 0; i < 26; i++) { const x = Math.random() * W, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(25,25,28,.4)'); g.addColorStop(1, 'rgba(25,25,28,0)'); c.fillStyle = g; c.fillRect(x, 0, 4 + Math.random() * 16, H * (.3 + Math.random() * .6)); }
      c.fillStyle = 'rgba(0,0,0,.4)'; for (const x of [0, 256, 512, 768]) c.fillRect(x, 0, 3, H); for (const y of [90, 395]) { c.fillRect(0, y, W, 2); for (let x = 40; x < W; x += 128) { c.beginPath(); c.arc(x, y - 22, 5, 0, 7); c.fill(); } }
      c.fillStyle = '#0f1a30'; c.fillRect(0, 170, W, 150); c.fillStyle = '#fff'; c.fillRect(0, 170, W, 8); c.fillRect(0, 312, W, 8); c.font = 'italic 900 92px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const x of [256, 768]) c.fillText('RIFT3', x, 248, 460);
      for (let i = 0; i < 22; i++) { c.strokeStyle = `rgba(12,12,14,${.15 + Math.random() * .35})`; c.lineWidth = 2 + Math.random() * 6; const x = Math.random() * W, y = 330 + Math.random() * 150; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 50 + Math.random() * 130, y + (Math.random() - .5) * 26); c.stroke(); }
    }) });
    for (const o of m.solids) {
      const x = (o.x1 + o.x2) / 2, z = (o.z1 + o.z2) / 2, L = Math.hypot(o.x2 - o.x1, o.z2 - o.z1), ry = -Math.atan2(o.z2 - o.z1, o.x2 - o.x1);
      if (o.k === 'pillar') { add(new X.CylinderGeometry(o.r, o.r + .3, 6, 32), wrapM(), x, 3, z); add(new X.CylinderGeometry(o.r + .16, o.r + .16, .34, 32), steel, x, 6.1, z); add(new X.CylinderGeometry(o.r + .06, o.r + .06, .16, 32, 1, true), neon, x, 5.6, z); add(new X.CylinderGeometry(o.r + .32, o.r + .32, 1.2, 24, 1, true), hazard, x, .6, z); }
      else if (o.k === 'wall') { add(new X.BoxGeometry(L + .7, 2.2, o.r * 2), stone, x, 1.1, z, ry); add(new X.BoxGeometry(L + .75, .7, o.r * 2 + .06), hazard, x, .75, z, ry); add(new X.BoxGeometry(L + .7, .12, .5), neon, x, 2.26, z, ry); }
      else if (o.k === 'plate') { add(new X.BoxGeometry(L + 1.6, 3, o.r * 2), steel, x, 1.5, z, ry); add(new X.BoxGeometry(L + 1.64, .8, o.r * 2 + .06), hazard, x, .5, z, ry); add(new X.BoxGeometry(L + 1.6, .14, .4), hot, x, 3.05, z, ry); }
      else if (o.k === 'crucible') { add(new X.CylinderGeometry(o.r + .2, o.r - .5, 7, 20), steel, x, 3.5, z); for (const y of [1.4, 4.4]) add(new X.CylinderGeometry(o.r + .1, o.r + .1, .35, 20, 1, true), hot, x, y, z); const top = add(new X.CircleGeometry(o.r, 20), hot, x, 7.02, z); top.rotation.x = -PI / 2; }
      else if (o.k === 'box') for (let k = 0; k < o.up; k++) add(new X.BoxGeometry(12.2, 2.6, 2.6), boxM[(o.c + k * 2) % 6], x, 1.33 + k * 2.62, z, ry + (k ? .05 : 0));
      else { const big = o.k === 'berg', n = big ? 9 : 4; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI + x, r = k ? o.r * (big ? .62 : .5) : 0, hgt = (big ? 9 : 5) * (k ? .45 + ((k * 37) % 10) / 22 : 1), s = add(new X.ConeGeometry(o.r * (k ? .5 : .72), hgt, 6), iceM, x + Math.sin(a) * r, hgt / 2 - .1, z + Math.cos(a) * r, k); s.rotation.z = k ? Math.sin(a) * -.22 : 0; s.rotation.x = k ? Math.cos(a) * .22 : 0; } add(new X.CylinderGeometry(o.r * .92, o.r, 1.1, 14), iceM, x, .55, z); }
    }
    if (m.pools.length) {
      const lavaT = cv(256, 256, (c) => { c.fillStyle = '#ff6a10'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { const px = Math.random() * 256, py = Math.random() * 256, r = 10 + Math.random() * 34, dark = i % 3 === 0; for (const u of [-256, 0, 256]) for (const w of [-256, 0, 256]) { const g = c.createRadialGradient(px + u, py + w, 0, px + u, py + w, r); g.addColorStop(0, dark ? 'rgba(90,14,0,.8)' : 'rgba(255,226,120,.8)'); g.addColorStop(1, dark ? 'rgba(90,14,0,0)' : 'rgba(255,160,40,0)'); c.fillStyle = g; c.fillRect(px + u - r, py + w - r, 2 * r, 2 * r); } } }); lavaT.wrapS = lavaT.wrapT = X.RepeatWrapping;
      const lava = new X.MeshBasicMaterial({ map: lavaT, toneMapped: false }), halo = new X.SpriteMaterial({ map: radial([[0, 'rgba(255,140,40,.55)'], [1, 'rgba(255,80,10,0)']]), blending: X.AdditiveBlending, depthWrite: false });
      for (const o of m.pools) { const l = add(new X.CircleGeometry(o.r, 40), lava, o.x, .07, o.z); l.rotation.x = -PI / 2; l.castShadow = false; const rim = add(new X.TorusGeometry(o.r + .1, .28, 6, 48), steel, o.x, .08, o.z); rim.rotation.x = PI / 2; const s = new X.Sprite(halo); s.position.set(o.x, 1.6, o.z); s.scale.set(o.r * 3, 7, 1); grp.add(s); }
      tick.push((t) => { lavaT.offset.set(Math.sin(t * .13) * .3, t * .025); halo.opacity = .8 + Math.sin(t * 2.1) * .2; });
    }
    if (m.ice) {
      const n = 1400, p = new Float32Array(n * 3); for (let k = 0; k < n; k++) { p[k * 3] = (Math.random() - .5) * 2 * RW; p[k * 3 + 1] = (k % 700) / 700 * 30 + (k < 700 ? 0 : 30); p[k * 3 + 2] = (Math.random() - .5) * 2 * RW; } for (let k = 0; k < 700; k++) for (const q of [0, 2]) p[(k + 700) * 3 + q] = p[k * 3 + q];
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(p, 3)); const s = new X.Points(g, new X.PointsMaterial({ color: 0xffffff, size: .24, transparent: true, opacity: .8, depthWrite: false })); s.frustumCulled = false; grp.add(s);
      tick.push((t) => { s.position.y = -(t * 2.8 % 30); s.position.x = Math.sin(t * .5) * 1.5; });     // two layers one above the other, sliding down together: nothing to send to the graphics chip
    }
    const padT = cv(128, 256, (c) => { c.fillStyle = '#062a33'; c.fillRect(0, 0, 128, 256); c.fillStyle = '#28f0ff'; for (let y = 20; y < 256; y += 80) { c.beginPath(); c.moveTo(64, y); c.lineTo(118, y + 50); c.lineTo(96, y + 50); c.lineTo(64, y + 22); c.lineTo(32, y + 50); c.lineTo(10, y + 50); c.fill(); } }), padM = new X.MeshBasicMaterial({ map: padT, toneMapped: false, transparent: true, opacity: .9 });
    for (const o of m.pads) { const p = new X.Mesh(new X.PlaneGeometry(7, 14), padM); p.rotation.order = 'YXZ'; p.rotation.set(-PI / 2, o.h + PI, 0); p.position.set(o.x, .06, o.z); grp.add(p); }
    return { grp, tick: (t, dt) => tick.forEach((f) => f(t, dt)) };
  }

  const API = { LIST, RW, near, gap, blocked, inside, pool, clear, way, straight, plan, floor, barrier, scene };
  if (typeof window !== 'undefined') window.ARENAS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
