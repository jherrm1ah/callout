// One match of Riftfall on many phones. One player's phone leads: it runs the match (riftsim.js), drives the AI rivals and
// tells everybody ten times a second how things stand. The others drive their own car at once, show the rest as they are
// told, and send the leader where they are and what they did. Every phone holds the whole match, so when the leader leaves
// or puts the game away, the next one takes over where it was. Used by riftfall.js and the tests.
(function (root, factory) { const node = typeof module === 'object' && module.exports, api = factory(node ? require('./riftsim') : root.RIFTSIM, node ? require('./arms') : root.ARMDATA); if (node) module.exports = api; else root.RIFTNET = api; })(typeof self !== 'undefined' ? self : this, function (SIM, ARMS) {
  'use strict';
  const EVERY = .11, WHOLE = 1, NEAR = 280, FAR = 700, hyp = Math.hypot, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100;
  const GUNS = ['rattler', 'breaker', 'hammer', 'furnace', 'cutter', 'hornets', 'needle', 'longhorn', 'tandem', 'warden', 'outlaws'], PARTS = ['engine', 'armour', 'tyres', 'gun'], STATES = ['truck', 'live', 'down', 'out'], WAY = ['gun', 'ram', 'shock', 'emp', 'swarm', 'zone', 'water', 'crash', 'left', 'bleed'], KINDS = Object.keys(SIM.CARS);
  const SMALL = { swing: 1, shot: 1, shell: 1, hurt: 1, bump: 1, power: 1, emp: 1, swarm: 1, shove: 1, knock: 1, fixed: 1, loot: 1 };        // only matters to people close by
  const good = (n) => Number.isFinite(n);

  // Where the cars are, 13 bytes each, as text: number, x, y, z in tenths, heading and flags, speed in tenths, health, armour (never over 127: the bit above it is the 256 of a tank's health).
  const CAR = 13, lim = (n, a, b) => Math.max(a, Math.min(b, Math.round(n) || 0));
  function squeeze(L) {
    const n = L.length / 9, v = new DataView(new ArrayBuffer(n * CAR)); for (let k = 0; k < n; k++) { const [i, x, y, z, h, s, hp, ar, f] = L.slice(k * 9, k * 9 + 9), o = k * CAR; v.setUint8(o, i); [x, y, z].forEach((q, j) => v.setInt16(o + 1 + j * 2, lim(q * 10, -32768, 32767))); v.setUint16(o + 7, (Math.round(ang(h) / Math.PI * 2048) & 4095) << 4 | f & 15); v.setInt16(o + 9, lim(s * 10, -32768, 32767)); const H = lim(hp, 0, 511); v.setUint8(o + 11, H & 255); v.setUint8(o + 12, lim(ar, 0, 127) | (H & 256) >> 1); }
    let t = ''; for (let k = 0; k < v.byteLength; k++) t += String.fromCharCode(v.getUint8(k)); return btoa(t);
  }
  function unsqueeze(s) {
    let t; try { t = atob(s); } catch (e) { return null; } const v = new DataView(Uint8Array.from(t, (c) => c.charCodeAt(0)).buffer), L = [];
    for (let o = 0; o + CAR <= v.byteLength; o += CAR) { const q = v.getUint16(o + 7), h = q >> 4; L.push(v.getUint8(o), v.getInt16(o + 1) / 10, v.getInt16(o + 3) / 10, v.getInt16(o + 5) / 10, (h > 2047 ? h - 4096 : h) / 2048 * Math.PI, v.getInt16(o + 9) / 10, v.getUint8(o + 11) + (v.getUint8(o + 12) > 127 ? 256 : 0), v.getUint8(o + 12) & 127, q & 15); } return L;
  }

  /** sim: this phone's copy. me: the number of this player's car. host: does this phone lead? send(d): to the leader, or to everybody when leading. */
  function join(sim, { me, host, send }) {
    const S = sim, own = S.by.get(me), base = S.w.crates.length, real = {}; for (const k of ['tick', 'drain', 'move', 'hit', 'hurt', 'deploy', 'power', 'skill', 'kit', 'spend', 'rescue', 'leave', 'order', 'exit', 'enter', 'gate', 'knock', 'swap', 'take', 'toss', 'use', 'lob', 'upgrade', 'bring', 'hand', 'swing']) real[k] = S[k];
    let inbox = [], out = [], acts = [], used = 0, sendT = 0, wholeT = 0, turn = 0, told = 0; const left = new Set();
    const N = { host: !!host, off: false, get quiet() { return told; }, stale: false, away() { if (!N.host) N.stale = true; }, hear, lead, follow, gone, alone, flush, whole };
    for (const c of S.cars) c.far = c.human && c.id !== me;
    // What a real player shoots: c.gun is [where to, seen from where they face, how high, how many shots so far (0 to 99), silenced], c.gunAt when that came.
    const firing = (c) => c.human && c.state === 'live' && !!c.gun && S.t - c.gunAt < .2, aims = (c) => [r2(c.gun[0]), r2(c.gun[1]), c.gun[2], c.gun[3]];
    function shoots(c, a, up, n, q) { if (!good(a) || !good(up) || !Number.isInteger(n)) return; c.gun = [Math.atan2(Math.sin(a), Math.cos(a)), Math.max(-1.5, Math.min(1.5, up)), (n % 100 + 100) % 100, q ? 1 : 0]; c.gunAt = S.t; }
    const others = () => S.cars.some((c) => c.far && !left.has(c.id));

    // ---- what the leader says
    function pack(full) {
      const P = S.cars.filter((c) => c.human && c.state !== 'out'), d = (x, z) => P.reduce((a, c) => Math.min(a, hyp(c.x - x, c.z - z)), 1e9), c1 = []; turn++;
      for (const c of S.cars) { if (c.state !== 'live' && c.state !== 'down' || !full && turn % 3 && !c.human && d(c.x, c.z) > FAR) continue; c1.push(c.i, c.x, c.y, c.z, c.h, c.v, Math.ceil(c.hp), Math.round(c.armour), (c.air ? 1 : 0) + ((c.foot > 0 ? c.low : c.onRoad) ? 2 : 0) + (c.on > 0 ? 4 : 0) + (c.emp > 0 ? 8 : 0)); }
      const e = []; let n = 0; for (const q of out) { if (SMALL[q.t]) { const c = S.by.get(q.id == null ? q.a : q.id), o = S.by.get(q.to != null ? q.to : q.by != null ? q.by : q.b); if (!(c.human || o && o.human) && (n > 30 || Math.min(d(c.x, c.z), o ? d(o.x, o.z) : 1e9) > NEAR) || n > 80) continue; n++; } const p = Object.assign({}, q); for (const k in p) if (typeof p[k] === 'number') p[k] = r2(p[k]); e.push(p); } out = [];
      const T = S.truck, m = { t: r2(S.t), k: T.gone ? -1 : r1(T.s), o: T.open ? 1 : 0, c: squeeze(c1) }; if (e.length) m.e = e; const y = S.cars.filter(firing).map((c) => [c.i, ...aims(c)]); if (y.length) m.y = y; const q = S.recalls.filter((b) => b.t > 0).map((b) => [b.i, r1(b.t), b.team, b.held ? 1 : 0]); if (q.length) m.r = q; if (full) m.f = whole(); return m;
    }
    /** Everything that is not a position: the zone, the crates, what every car has. */
    function whole() {
      const Z = S.zone; let bits = ''; for (let i = 0; i < base; i += 4) { let n = 0; for (let k = 0; k < 4; k++) if (S.crates[i + k] && i + k < base && S.crates[i + k].open) n |= 1 << k; bits += n.toString(16); }
      return { z: [Z.i, r2(Math.min(Z.t, 9999)), Z.still ? 1 : 0, r1(Z.x), r1(Z.z), r1(Z.r), r1(Z.nx), r1(Z.nz), Z.nr, r1(Z.fx), r1(Z.fz), r1(Z.fr), Z.hurt], d: S.dropped, b: bits, w: S.over ? S.winner == null ? -1 : S.winner : undefined,
        x: S.crates.slice(base).map((b) => b.open ? 0 : [r1(b.x), r1(b.y), r1(b.z), b.tier, b.fall > 0 ? r1(b.fall) : 0, b.own ? [GUNS.indexOf(b.own.weapon), b.own.kits, b.own.parts.map((p) => PARTS.indexOf(p)).join(''), b.own.who, b.own.cards || 0, b.own.coins || 0] : 0, ...(b.hold ? [SIM.bale(b.hold)] : [])]), s: S.stations.map((s) => Math.round(s.left)), q: S.recalls.map((b) => Math.round(b.cool)), g: S.rifts.map((b) => [r1(b.open), r1(b.cool)]), y: S.crates.slice(0, base).filter((b) => b.cut && !b.open).map((b) => [b.i, SIM.bale(b.hold)]), n: [...S.w.fallen], l: S.w.lifts.map((q) => [Math.round(q.up * 100) / 100, q.go, q.off ? 1 : 0]), v: Object.entries(S.sweeps).filter((e) => e[1] > S.t).map((e) => [e[0], r1(e[1])]),
        u: S.rigs.map((q) => [r1(q.x), r1(q.y), r1(q.z), r2(q.h)]), j: S.cars.filter((c) => c.state === 'live' && (c.foot > 0 || c.inRig >= 0)).map((c) => { const H = c.husk; return [c.i, r1(c.foot), c.inRig, H ? [r1(H.x), r1(H.y), r1(H.z), r2(H.h), KINDS.indexOf(H.car)] : 0, c.hand || 0]; }),
        c: S.cars.map((c) => c.state === 'out' ? [3, c.kos, c.place, c.killer == null ? -1 : c.killer, WAY.indexOf(c.how), Math.round(c.out), Math.round(c.dmg), c.assists, c.revives, c.objectives, Math.round(c.at || 0), ...(c.ret > 0 ? [r1(c.ret), c.retAt] : [])] : [STATES.indexOf(c.state), c.kos, GUNS.indexOf(c.weapon), Math.round(c.ammo), +PARTS.map((p) => c.up[p]).join(''), c.kits, r1(c.cd), r1(c.on), r1(c.emp), Math.round(c.dmg), Math.round(c.dist), r1(c.at || 0), r1(c.bleed), r1(c.tow), c.assists, c.revives, c.objectives, GUNS.indexOf(c.spare), ...(c.human ? [c.cards, c.coins, c.lv, r1(c.sk), r1(c.skT), r1(c.rush), SIM.LOOT.pack(c)] : [])]),
        a: S.fields.map((q) => [q.id, r1(q.x), r1(q.y), r1(q.z), r2(q.h), r1(q.t), q.g]) };
    }

    // ---- what the others make of it
    function put(m) {
      if (!m || typeof m.c !== 'string' || !good(m.t)) return; const c0 = unsqueeze(m.c); if (!c0) return; m = { ...m, c: c0 }; told = 0; S.t = Math.abs(m.t - S.t) > .4 ? m.t : S.t + (m.t - S.t) * .15; const T = S.truck; if (m.k < 0) T.gone = true; else { T.gone = false; T.s = Math.abs(m.k - T.s) > 9 ? m.k : T.s + (m.k - T.s) * .2; } T.open = !!m.o; for (const b of S.recalls) { const q = (m.r || []).find((e) => e[0] === b.i); if (!q) { b.t = 0; b.team = null; b.held = false; } else { if (Math.abs(b.t - q[1]) > .4) b.t = q[1]; b.team = q[2]; b.held = !!q[3]; } }
      for (const e of m.e || []) news(e); if (Array.isArray(m.y)) for (const q of m.y) { const c = Array.isArray(q) && S.cars[q[0]]; if (c && c.human && c !== own) shoots(c, ...q.slice(1, 5)); }
      for (let j = 0; j + 8 < m.c.length; j += 9) {
        const c = S.cars[m.c[j]]; if (!c || c.state === 'out') continue; const [, x, y, z, h, v, hp, ar, f] = m.c.slice(j, j + 9); c.hp = hp; c.armour = ar; if (!(f & 4)) c.on = 0; else if (!(c.on > 0)) c.on = .5; if (!(f & 8)) c.emp = 0; else if (!(c.emp > 0)) c.emp = .5;
        if (c === own) { if ((!own.moved || N.stale) && own.state !== 'truck') { Object.assign(own, { x, y, z, h, v, air: false }); own.moved = S.t; N.stale = false; astray = null; } else if (own.state === 'live' && hyp(own.x - x, own.z - z) > 150) { if (astray == null) astray = S.t; else if (S.t - astray > 2.5) { astray = null; Object.assign(own, { x, y, z, h, v, air: false, vy: 0 }); own.moved = S.t; inbox.push({ t: 'placed', id: me }); } } else astray = null; continue; } c.air = !!(f & 1); c.onRoad = !!(f & 2); c.low = c.foot > 0 && c.onRoad; if (c.state === 'truck') continue; c.aim = [x, y, z, h, v]; c.moved = S.t;
      }
      if (m.f) { m0 = m; all(m.f); }
    }
    const helped = (as) => { for (const id of as || []) { const c = S.by.get(id); if (c) c.assists++; } };
    /** One thing that happened: this copy is changed the same way, and the game gets to hear it. */
    function news(e) {
      const c = e.id != null ? S.by.get(e.id) : null, k = e.by != null ? S.by.get(e.by) : null; switch (e.t) {
        case 'open': S.truck.open = true; break; case 'gone': S.truck.gone = true; break;
        case 'deploy': if (!c || c.state !== 'truck') return; S.truck.open = true; { const g = S.truck.gone; S.truck.gone = false; real.deploy(e.id); S.truck.gone = g; real.drain(); } break;
        case 'loot': if (S.crates[e.i]) S.crates[e.i].open = true; if (c && good(e.cards)) { c.cards = e.cards; c.coins = e.coins; } break;
        case 'stash': { let b = S.crates[e.i]; if (!b && e.i === S.crates.length) S.crates.push(b = { i: e.i, own: null, fall: 0 }); if (b) { [b.x, b.y, b.z] = e.at; b.tier = e.tier; b.cut = true; if (e.out) b.own = null; b.fall = 0; b.hold = SIM.unbale(e.hold); b.open = !e.hold.length; } if (c) { let u; const own2 = c === own && e.k === 'small', g = [c.weapon, c.spare], a = c.ammo; [c.weapon, c.spare, c.kits, c.ammo, u, c.cards, c.coins] = e.has; if (own2 && S.t - (own.swapT || -9) < 1) [c.weapon, c.spare] = g; if (own2 && S.t - (own.shotT || -9) < .8) c.ammo = Math.max(a, c.ammo); if (!own2 || S.t - (own.useT || -9) > 1) SIM.LOOT.unpack(c, e.has[7]); Object.assign(c.up, u); if (e.k === 'fix' && !e.out) c.hp = c.max; if (c === own && e.k !== 'small') own.swapT = S.t; } break; }
        case 'use': if (c) { SIM.LOOT.unpack(c, e.has); if (e.k === 'drink') c.rush = SIM.LOOT.DO.fast; if (e.k === 'scan') S.sweeps[c.team] = Math.max(S.sweeps[c.team] || 0, S.t + SIM.LOOT.DO.scan); if (e.k === 'dome') S.field(e.id, e.x, e.y, e.z, e.h, SIM.LOOT.DO.dome, 'dome'); } break;
        case 'lob': if (c) { SIM.LOOT.unpack(c, e.has); if (c !== own) c.lobT = S.t; } break;
        case 'burst': if (e.k === 'fog') S.field(e.id, e.x, SIM.floorAt(S.w, e.x, e.z, e.y), e.z, 0, SIM.LOOT.LOB.smoke, 'fog'); break;
        case 'hand': if (c && typeof e.w === 'string') c.hand = e.w; break;
        case 'upgrade': if (c) { c.lv[e.w] = e.n; c.cards = e.cards; } break;
        case 'exit': if (!c || c === own) break; if (c.inRig >= 0) S.stowRig(c); else c.husk = e.at ? { x: e.at[0], y: e.at[1], z: e.at[2], h: e.at[3], car: c.car } : { x: c.x, y: c.y, z: c.z, h: c.h, car: c.car }; c.foot = SIM.FOOT; c.v = 0; c.aim = null; break;
        case 'board': if (c && c !== own && S.rigs[e.rig]) { S.board(c, S.rigs[e.rig]); real.drain(); } break;
        case 'reclaim': if (c && (c !== own || own.foot > 0 && own.foot < 3)) { S.reclaim(c); real.drain(); } break;      // our own: only when the time on foot is up; whatever else we did here already
        case 'hurt': if (c && e.how !== 'zone') c.kitT = 0; break;
        case 'fixed': if (c) c.kitT = 0; break;
        case 'power': if (c) { c.on = SIM.POWERS[e.k] ? SIM.POWERS[e.k].last : 0; c.cd = SIM.POWERS[e.k] ? SIM.POWERS[e.k].cd : c.cd; } break;
        case 'skill': S.skilled(e); break;
        case 'emp': if (c) c.emp = 5; break;
        case 'down': if (!c || c.state !== 'live') return; S.fall(c); c.state = 'down'; c.hp = 0; c.bleed = SIM.BLEED; c.tow = 0; c.kitT = 0; if (k) { k.kos++; c.scored = true; } helped(e.as); break;
        case 'up': if (c) { c.state = 'live'; c.scored = false; c.bleed = 0; } break;
        case 'ko': if (!c || c.state === 'out') return; c.state = 'out'; c.foot = 0; S.stowRig(c); c.hp = 0; c.out = S.t; c.cards = c.coins = 0; c.place = e.place; c.killer = e.by; c.how = e.how; c.ret = e.ret > 0 ? e.ret : 0; c.retAt = c.ret && Number.isInteger(e.q) ? e.q : -1; if (k && k !== c && !c.scored) k.kos++; helped(e.as); break;
        case 'knock': if (S.w.solids[e.i] && S.w.solids[e.i].loose) S.w.fallen.add(e.i); break;
        case 'gate': if (c && c !== own) c.aim = null; { const r = S.rifts[e.a >> 1]; if (r && !(r.open > 0)) { r.open = SIM.GATE.open; r.cool = 0; } } break;
        case 'recall': for (const p of e.at || []) S.back(...p); break;
        case 'sweep': S.sweeps[e.team] = S.t + SIM.RECALL.sweep; break;
        case 'ping': S.orders[e.team] = { id: e.id, k: e.k, x: e.x, z: e.z, to: e.to, t: S.t }; break;
        case 'end': if (S.over) return; S.over = true; S.winner = e.team; for (const q of S.cars) if (q.team === e.team) q.place = 1; break;
      } inbox.push(e);
    }
    let astray = null;                             // since when the leader has this car somewhere else entirely: something it was asked for was refused
    let m0 = null; const near = (L, i) => { for (let j = 0; j < L.length; j += 9) if (L[j] === i) return [L[j + 1], L[j + 2], L[j + 3], L[j + 4]]; return null; };
    function all(f) {
      const Z = S.zone; [Z.i, Z.t, , Z.x, Z.z, Z.r, Z.nx, Z.nz, Z.nr, Z.fx, Z.fz, Z.fr, Z.hurt] = f.z; Z.still = !!f.z[2]; S.dropped = f.d; for (let i = 0; i < base; i++) S.crates[i].open = !!(parseInt(f.b[i >> 2], 16) >> (i & 3) & 1); for (const [i, L] of f.y || []) if (S.crates[i] && i < base) { S.crates[i].hold = SIM.unbale(L); S.crates[i].cut = true; }
      f.x.forEach((q, k) => { const i = base + k, b = S.crates[i] || (S.crates[i] = { i, x: 0, y: 0, z: 0, tier: 0, open: false, own: null }); if (!q) { b.open = true; b.fall = 0; return; } b.open = false; [b.x, b.y, b.z, b.tier, b.fall] = q; b.own = q[5] ? { weapon: GUNS[q[5][0]] || 'rattler', kits: q[5][1], parts: [...q[5][2]].map((p) => PARTS[+p]), who: q[5][3], cards: q[5][4] || 0, coins: q[5][5] || 0 } : null; b.hold = Array.isArray(q[6]) ? SIM.unbale(q[6]) : null; }); S.crates.length = base + f.x.length; S.falls.splice(0, S.falls.length, ...S.crates.slice(base).filter((b) => b.tier > 3)); f.s.forEach((n, i) => { if (S.stations[i]) S.stations[i].left = n; }); f.q.forEach((n, i) => { if (S.recalls[i]) S.recalls[i].cool = n; }); (f.l || []).forEach((a, i) => { const q = S.w.lifts[i]; if (!q || Math.hypot(own.x - q.x, own.z - q.z) < 12) return; if (Math.abs(q.up - a[0]) > .12 || !a[1]) q.up = a[0]; q.go = a[1]; q.off = !!a[2]; }); for (const i of f.n || []) if (S.w.solids[i] && S.w.solids[i].loose && !S.w.fallen.has(i)) news({ t: 'knock', id: me, i, a: i % 6 }); (f.g || []).forEach((q, i) => { const b = S.rifts[i]; if (b && S.t - (own.gateT || -9) > 1) [b.open, b.cool] = q; }); for (const [t, n] of f.v) S.sweeps[t] = n;
      f.c.forEach((q, i) => {
        const c = S.cars[i], s = STATES[q[0]]; if (!c) return; c.kos = q[1]; if (s === 'out') { if (c.state !== 'out') news({ t: 'ko', id: c.id, by: q[3] < 0 ? null : q[3], how: WAY[q[4]] || 'gun', place: q[2], left: f.c.filter((e) => e[0] < 3).length, ret: q[11] || undefined, q: q[12] }); else { c.ret = q[11] > 0 ? q[11] : 0; c.retAt = c.ret ? q[12] : -1; } c.kos = q[1]; c.place = q[2]; c.dmg = q[6]; [c.assists, c.revives, c.objectives] = q.slice(7, 10); if (q[10]) c.at = q[10]; return; }
        if (c.state === 'out') { const p = m0 && m0.c.indexOf(i) >= 0 ? near(m0.c, i) : null; S.back(c.id, ...(p || [c.x, c.y, c.z, c.h])); inbox.push({ t: 'recall', team: c.team, by: [], at: [[c.id, c.x, c.y, c.z, c.h]] }); }
        if (s !== 'truck' && c.state === 'truck') news({ t: 'deploy', id: c.id }); if (s === 'down' && c.state === 'live') { news({ t: 'down', id: c.id, by: null, how: 'gun' }); } else if (s === 'live' && c.state !== 'live') { c.state = 'live'; c.bleed = 0; }
        if (GUNS[q[2]] && (c !== own || S.t - (own.swapT || -9) > 1)) { c.weapon = GUNS[q[2]]; c.spare = GUNS[q[17]] || null; } if (c !== own || S.t - (own.shotT || -9) > .8) c.ammo = q[3]; const u = String(q[4]).padStart(4, '0'); PARTS.forEach((p, k) => { c.up[p] = +u[k]; }); c.kits = q[5]; if (c !== own || Math.abs(c.cd - q[6]) > 1.5 && S.t - (own.askT || -9) > 1) c.cd = q[6]; if (q[7] > 0) c.on = q[7]; if (q[8] > 0) c.emp = q[8]; c.dmg = q[9]; if (c !== own) c.dist = q[10]; c.at = q[11]; c.bleed = q[12]; c.tow = q[13]; [c.assists, c.revives, c.objectives] = q.slice(14, 17); if (q.length > 20) { c.cards = q[18]; c.coins = q[19]; c.lv = q[20] || {}; } if (q.length > 23) { const mineNow = c === own && S.t - (own.askS == null ? -9 : own.askS) < 1; if (!mineNow && Math.abs(c.sk - q[21]) > .5) c.sk = q[21]; if (!mineNow && Math.abs(c.skT - q[22]) > .5) c.skT = q[22]; if (Math.abs(c.rush - q[23]) > .5) c.rush = q[23]; if (c !== own || S.t - (own.useT || -9) > 1) SIM.LOOT.unpack(c, q[24]); }
      });
      // Who is on foot and who drives a rig. Our own stands until the leader had time to hear of it; after that the leader is right.
      if (Array.isArray(f.u)) { const J = f.j || []; for (const c of S.cars) {
        if (c.state !== 'live' || c === own && S.t - (own.footT || -9) < 1.5) continue; const q = J.find((e) => e[0] === c.i), foot = q ? q[1] : 0, rig = q && S.rigs[q[2]] ? q[2] : -1, H = q && q[3], was = c.foot > 0 !== foot > 0 || c.inRig !== rig;
        if (was) { S.stowRig(c); S.setCar(c, rig >= 0 ? 'tank' : c.base); if (rig >= 0) { S.rigs[rig].who = c.id; c.inRig = rig; } const p = m0 && near(m0.c, c.i); if (p) [c.x, c.y, c.z, c.h] = p; c.v = 0; c.aim = null; c.moved = S.t; if (c === own) inbox.push({ t: 'placed', id: me }); }
        if (q && typeof q[4] === 'string' && c !== own) c.hand = q[4]; c.foot = foot; c.husk = H ? { x: H[0], y: H[1], z: H[2], h: H[3], car: KINDS[H[4]] || c.base } : null;
      } f.u.forEach((q, i) => { const r = S.rigs[i]; if (r && r.who == null) [r.x, r.y, r.z, r.h] = q; }); }
      for (const q of Array.isArray(f.a) ? f.a : []) if (!S.fields.some((o) => o.id === q[0] && o.g === (q[6] || ''))) S.field(...q);                 // a wall or a cloud this phone never heard of
      if (f.w !== undefined && !S.over) news({ t: 'end', team: f.w < 0 ? null : f.w });
    }

    // ---- what the leader is asked to do. Nobody can act for anybody else, and the match checks every one of these itself.
    const DO = { deploy: (id) => real.deploy(id), power: (id) => real.power(id), skill: (id, way) => real.skill(id, way), kit: (id) => real.kit(id), rescue: (id) => real.rescue(id), leave: (id) => real.leave(id), exit: (id, x, y, z, h) => { const c = S.by.get(id); if (![x, y, z, h].every(good) || hyp(c.x - x, c.z - z) > 14) return false; Object.assign(c, { x, y, z, h, v: 0, air: false }); return real.exit(id); }, enter: (id, want) => { const c = S.by.get(id), A = c.aim; if (A) [c.x, c.y, c.z] = A; return real.enter(id, Number.isInteger(want) ? want : -1); }, gate: (id, i) => real.gate(id, i), knock: (id, i, a) => Number.isInteger(i) && real.knock(id, i, a), swap: (id) => real.swap(id), take: (id, i, n, was) => Number.isInteger(i) && Number.isInteger(n) && real.take(id, i, n, was), toss: (id, k, w) => real.toss(id, k, w), use: (id, k) => real.use(id, k), lob: (id, k, x, z) => real.lob(id, k, x, z), hand: (id, w) => real.hand(id, w), swing: (id, n) => real.swing(id, n), upgrade: (id, w) => real.upgrade(id, w), bring: (id, n) => good(n) && real.bring(id, n), order: (id, k, x, z, to) => real.order(id, k, x, z, to), spend: (id, n) => good(n) && n > 0 && real.spend(id, n), hit: (id, to, n, how) => good(n) && real.hit(id, to, n, how === 'gun' ? how : undefined), hurt: (id, n, how) => good(n) && n > 0 && real.hurt(id, Math.min(n, 200), null, how === 'water' ? how : 'crash') };
    function asked(id, d) { const c = S.by.get(id); if (!c || !c.human || !c.far || !d || typeof d !== 'object') return; if (Array.isArray(d.m)) real.move(id, ...d.m.slice(0, 7)); if (Array.isArray(d.g) && c.state === 'live') shoots(c, ...d.g.slice(0, 4)); if (Array.isArray(d.a)) for (const a of d.a.slice(0, 60)) if (Array.isArray(a) && Object.prototype.hasOwnProperty.call(DO, a[0])) DO[a[0]](id, ...a.slice(1, 5)); }
    /** Something came over the line from car number id. lead: did it come from the leader? */
    function hear(id, d, lead) { if (!d) return; if (N.host) { if (!d.p) asked(id, d); } else if (d.p && lead) put(d.p); }

    // ---- this phone's own match, whoever leads it
    const ask = (...a) => { if (acts.length < 200) acts.push(a); };
    function mirror(dt) {
      if (S.over || !(dt > 0)) return; dt = Math.min(dt, .06); S.t += dt; told += dt; const T = S.truck, Z = S.zone, z = SIM.ZONES[Z.i]; if (!T.gone) S.rideTo(Math.min(T.span, T.s + SIM.PACE * dt)); Z.t = Math.max(0, Z.t - dt); if (z && !Z.still) { const k = Math.max(0, Math.min(1, 1 - Z.t / z[1])); Z.x = Z.fx + (Z.nx - Z.fx) * k; Z.z = Z.fz + (Z.nz - Z.fz) * k; Z.r = Z.fr + (Z.nr - Z.fr) * k; }
      S.machines(dt); for (const b of S.falls) if (b.fall > 0) b.fall = Math.max(0, b.fall - dt); for (const b of S.recalls) { b.cool = Math.max(0, b.cool - dt); if (b.team != null && !b.held) b.t = Math.min(SIM.RECALL.time, b.t + dt); }
      for (const c of S.cars) {
        if (c.state === 'out') { if (c.ret > 0) c.ret = Math.max(.01, c.ret - dt); continue; } if (c.state === 'truck') { S.seat(c); continue; } if (S.hoist(c, dt)) continue; c.cd = Math.max(0, c.cd - dt); c.on = Math.max(0, c.on - dt); c.emp = Math.max(0, c.emp - dt); if (c.kitT > 0) c.kitT = Math.max(.01, c.kitT - dt); if (c.foot > 0) c.foot = Math.max(.01, c.foot - dt); if (c.state === 'down') c.bleed = Math.max(0, c.bleed - dt); if (c === own) continue;
        if (c.aim && S.t - c.moved < 1.5) S.trail(c, dt); if (c.state === 'live' && own.state === 'live' && Math.abs(c.y - own.y) < 1.6) { const dx = own.x - c.x, dz = own.z - c.z, d = hyp(dx, dz) || .01; if (d < 2.5) { own.x += dx / d * (2.5 - d) * .5; own.z += dz / d * (2.5 - d) * .5; } }
      }
    }
    const mirror1 = (dt) => { mirror(dt); S.calls(); };
    S.tick = (dt) => { if (N.host) real.tick(dt); else mirror1(dt); if (N.off) return; sendT += Math.min(dt, .06); wholeT += Math.min(dt, .06); if (sendT >= EVERY) flush(); };
    S.drain = () => { if (!N.host) { real.drain(); return inbox.splice(0, inbox.length); } const e = [...inbox.splice(0, inbox.length), ...real.drain()]; if (!N.off && out.length < 900) out.push(...e); return e; };
    const mine = (id) => !N.host && id === me;
    S.hit = (id, to, n, how) => mine(id) ? (own.guard = 0, ask('hit', to, r2(n), how || 'gun'), 0) : N.host ? real.hit(id, to, n, how) : 0;
    S.hand = (id, w) => { if (!mine(id)) return real.hand(id, w); if (own.hand === w) return false; own.hand = w; ask('hand', w); return true; };
    S.swing = (id, n) => mine(id) ? (ask('swing', n), true) : real.swing(id, n);
    S.hurt = (id, n, from, how) => mine(id) ? (ask('hurt', r2(n), how), 0) : N.host ? real.hurt(id, n, from, how) : 0;
    S.deploy = (id) => mine(id) ? own.state === 'truck' && S.truck.open && !S.truck.gone && (ask('deploy'), true) : real.deploy(id);
    S.power = (id) => { if (!mine(id)) return real.power(id); if (own.state !== 'live' || own.foot > 0 || own.cd > 0 || own.emp > 0) return false; own.cd = SIM.POWERS[own.K.kind].cd; own.askT = S.t; ask('power'); return true; };
    S.skill = (id, way) => { if (!mine(id)) return real.skill(id, way); if (!S.able(own)) return false; own.sk = own.skill.cd; own.skT = own.skill.last; own.askS = S.t; ask('skill', good(way) ? r2(way) : 0); return true; };
    S.kit = (id) => { if (!mine(id)) return real.kit(id); if (own.state !== 'live' || !own.kits || own.foot > 0 || own.kitT > 0 || own.hp >= own.max) return false; own.kitT = SIM.KITTIME; ask('kit'); return true; };
    S.spend = (id, n) => { const ok = real.spend(id, n); if (ok && mine(id)) { used += n; own.shotT = S.t; } return ok; };
    S.rescue = (id) => { if (!mine(id)) return real.rescue(id); if (own.state !== 'live' && own.state !== 'down') return null; ask('rescue'); S.free(own); own.moved = S.t; return own; };
    S.order = (id, k, x, z, to) => { if (!mine(id)) return real.order(id, k, x, z, to); if (S.t - (own.said || -9) < .4) return false; own.said = S.t; ask('order', k, r1(x), r1(z), to); return true; };
    S.leave = (id) => { if (!mine(id)) return real.leave(id); ask('leave'); flush(); };
    S.exit = (id) => { if (!mine(id)) return real.exit(id); const { x, y, z, h } = own, ok = real.exit(id); if (ok) { own.footT = S.t; ask('exit', r2(x), r2(y), r2(z), r2(h)); } return ok; };
    S.swap = (id) => { if (!mine(id)) return real.swap(id); const ok = real.swap(id); if (ok) { own.swapT = S.t; ask('swap'); } return ok; };
    S.take = (id, i, n, was) => { if (!mine(id)) return real.take(id, i, n, was); if (S.may(id, i, n)) return false; ask('take', i, n, was); return true; };
    S.toss = (id, k, w) => { if (!mine(id)) return real.toss(id, k, w); if (own.state !== 'live' || own.foot > 0 || k === 'kit' && !own.kits || k === 'gun' && !own.spare || k in own.bag && !(own.bag[k] > 0)) return false; ask('toss', k, w); return true; };
    S.use = (id, k) => { if (!mine(id)) return real.use(id, k); if (!S.usable(own, k)) return false; own.bag[k]--; own.useT = S.t; if (k === 'drink') own.rush = SIM.LOOT.DO.fast; ask('use', k); return true; };
    S.lob = (id, k, x, z) => { if (!mine(id)) return real.lob(id, k, x, z); if (own.state !== 'live' || !(own.bag[k] > 0) || own.emp > 0 || S.t - own.lobT < SIM.LOOT.LOB.wait) return false; own.bag[k]--; own.useT = own.lobT = S.t; ask('lob', k, r1(x), r1(z)); return true; };
    S.upgrade = (id, w) => { if (!mine(id)) return real.upgrade(id, w); ask('upgrade', w); return true; };
    S.bring = (id, n) => { if (!mine(id)) return real.bring(id, n); ask('bring', n); return true; };
    S.knock = (id, i, a) => { const ok = real.knock(id, i, a); if (ok && mine(id)) ask('knock', i, a); return ok; };
    S.gate = (id, i) => { if (!mine(id)) return real.gate(id, i); const ok = real.gate(id, i); if (ok) { own.gateT = S.t; ask('gate', i); } return ok; };
    S.enter = (id) => { if (!mine(id)) return real.enter(id); const ok = real.enter(id); if (ok) { own.footT = S.t; ask('enter', own.inRig); } return ok; };
    /** Sends what there is to send. */
    function flush() {
      sendT = 0; if (N.off) return; if (N.host) { if (!others()) { out = []; return; } const full = wholeT >= WHOLE; if (full) wholeT = 0; send({ p: pack(full) }); return; }
      if (used) { ask('spend', r1(used)); used = 0; } const d = {}; if (!N.stale) if (own.state === 'live' || own.state === 'down') d.m = [r2(own.x), r2(own.y), r2(own.z), r2(own.h), r2(own.v), own.air ? 1 : 0, own.low ? 1 : 0]; if (d.m && firing(own)) d.g = aims(own); if (acts.length) d.a = acts.splice(0, 60); if (d.m || d.a) send(d);
    }

    // ---- the lead goes from one phone to another
    /** From now on this phone runs the match. */
    function lead() {
      if (N.host) return; N.host = true; N.stale = false; told = 0; for (const c of S.cars) { if (c.far) { c.moved = Math.max(c.moved || 0, S.t - .5); continue; } if (c === own) continue; const A = c.ai; A.path = null; A.goal = ''; A.foe = null; A.think = Math.random() * .4; A.back = 0; A.px = c.x; A.pz = c.z; A.pt = S.t; c.vy = 0; if (S.t - (c.at || 0) > 40) A.been = true; if (!A.jump) A.jump = S.truck.s + Math.random() * 300; }
      const todo = acts.splice(0, acts.length); if (used) { used = 0; } for (const a of todo) if (a[0] !== 'spend') DO[a[0]](me, ...a.slice(1)); for (const id of left) real.leave(id); wholeT = WHOLE; sendT = EVERY; out = [];
    }
    /** Somebody else runs it now, and this copy listens. */
    function follow() { if (!N.host) return; N.host = false; out = []; acts = []; used = 0; told = 0; for (const c of S.cars) { c.aim = null; if (c !== own) c.moved = S.t; } }
    /** A real player is gone for good. */
    function gone(id) { const c = S.by.get(id); if (!c || c === own) return; left.add(id); if (N.host) real.leave(id); }
    /** No line any more: this phone goes on by itself, and AI drives for the others. */
    function alone() { N.off = true; for (const c of S.cars) if (c.far) { c.human = c.far = false; c.aim = null; } lead(); }
    return N;
  }
  return { join, squeeze, unsqueeze, EVERY, NEAR };
});
