// Live race commentary. Watches the whole running order, not just the
// player, and calls overtakes as they happen through the game's announcer
// voice: who passed whom, for which position, and how (up the inside, around
// the outside, late on the brakes, down the straight). It also calls lead
// changes, battles that build up, side-by-side moments, and pressure from
// behind. Lines go through the existing announcer queue, so priorities,
// cooldowns, subtitles and the voice settings all still apply.
(() => {
  if (typeof vsay !== 'function' || typeof LN === 'undefined') return;

  const LINES = {
    pass_rr: [
      '{a} goes {how} on {b}. That is P{p}.',
      'And {a} is through! {how}, and {b} gives up P{p}.',
      '{b} cannot hold on. {a} takes P{p}, {how}.',
      'Lovely move from {a}, {how}. Past {b} for P{p}.',
    ],
    lead_r: [
      '{a} takes the lead! {how}, past {b}.',
      'New leader! {a} gets by {b}, {how}.',
      '{b} loses the lead. {a} hits the front, {how}.',
    ],
    pass_me: [
      'You go {how} on {b}. P{p}!',
      'Brilliant move, {how}. {b} is gone. P{p}.',
      'Past {b}, {how}! Up to P{p}.',
      '{b} had no answer. You take P{p}, {how}.',
    ],
    lead_me: [
      'You take the lead! {how}, past {b}!',
      'Into the lead! {b} is beaten, {how}.',
      'P1! What a move on {b}, {how}.',
    ],
    lost_me: [
      '{a} gets you, {how}. Down to P{p}.',
      '{a} is through, {how}. P{p} now.',
      'You lose P{q} to {a}, {how}.',
    ],
    lost_lead: [
      '{a} takes the lead from you, {how}!',
      'You lose the lead! {a} is through, {how}.',
    ],
    battle: [
      '{a} is all over the back of {b}. This is a fight for P{p}.',
      '{a} is closing on {b}. Under a car length between them.',
      'Watch {a} on {b}. P{p} is under threat.',
    ],
    attack: [
      'You are right on the gearbox of {b}. P{p} is there for the taking.',
      '{b} has you in the mirrors. Find a way through.',
    ],
    defend: [
      '{a} is right behind you, looking for a way past.',
      'Pressure from {a}. Hold your line.',
    ],
    side: [
      'Side by side, {a} and {b}!',
      '{a} and {b}, wheel to wheel!',
    ],
  };
  const COOL = { pass_rr: 3, lead_r: 2, pass_me: 2, lead_me: 2, lost_me: 3, lost_lead: 2, battle: 14, attack: 18, defend: 16, side: 10 };
  for (const q in LN) if (LN[q].ann) Object.assign(LN[q].ann, LINES);
  if (typeof CD !== 'undefined') Object.assign(CD, COOL);

  const g = (k, d) => { try { const r = eval(k); return r === undefined ? d : r; } catch (e) { return d; } };
  const ME = 'me';
  let order = null, cand = null, candT = 0, goT = 0, lastRR = 0, lastTick = 0;
  const speed = new Map(), decel = new Map(), close = new Map(), said = new Map();

  function nameOf(c) {
    if (c === ME) return 'you';
    const all = g('ALL', []), names = g('names', []);
    const i = (all.length ? all : g('bots', [])).indexOf(c);
    return names[i] || 'a rival';
  }
  function cars() {
    const out = [{ id: ME, p: g('prog', 0), x: g('x', 0), z: g('z', 0), v: Math.abs(g('v', 0)) }];
    for (const b of g('bots', [])) out.push({ id: b, p: b.p, x: b.g.position.x, z: b.g.position.z, v: Math.abs(b.v || 0) });
    return out.sort((a, b) => b.p - a.p);
  }

  // How a pass was made, from the track shape where it happened and where
  // the two cars sat across the road.
  function how(A, B) {
    const P = g('P'), D = g('D'), N = g('N', 700), L0 = g('L0', 0);
    const i = ((Math.floor(L0 + A.p) % N) + N) % N, a = D[i], b = D[(i + 14) % N];
    const ang = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z), bend = Math.abs(ang);
    const lat = (c) => (c.x - P[i].x) * D[i].z - (c.z - P[i].z) * D[i].x;   // + is left
    const left = ang < 0, kind = bend > 1.1 ? 'hairpin' : (left ? 'left' : 'right') + '-hander';
    if (bend < .14) return ['down the straight', 'with the slipstream on the straight', 'on the run down the straight'][Math.random() * 3 | 0];
    if ((decel.get(B.id) || 0) > 4) return 'late on the brakes into the ' + kind;
    const inside = left ? lat(A) > lat(B) : lat(A) < lat(B);
    return inside ? 'up the inside into the ' + kind : 'around the outside of the ' + kind;
  }

  function nearMe(c, me) { return c.id === ME || Math.hypot(c.x - me.x, c.z - me.z) < 300; }

  function commit(prev, next) {
    const pos = new Map(next.map((c, k) => [c.id, k])), was = new Map(prev.map((c, k) => [c.id, k]));
    const byId = new Map(next.map((c) => [c.id, c])), me = byId.get(ME);
    const events = [];
    for (const A of next) {
      // The car A has just passed, closest to its new position.
      let B = null;
      for (const c of next) if (c.id !== A.id && was.get(A.id) > was.get(c.id) && pos.get(A.id) < pos.get(c.id) && (!B || pos.get(c.id) < pos.get(B.id))) B = c;
      if (!B || Math.abs(A.p - B.p) > 40) continue;
      events.push({ A, B, p: pos.get(A.id) + 1 });
    }
    if (!events.length) return;
    const now = performance.now(), early = now - goT < 4000;
    // Player passes first, then lead changes, then the rest of the field.
    const rankE = (e) => (e.A.id === ME || e.B.id === ME ? 0 : e.p === 1 ? 1 : 2);
    events.sort((a, b) => rankE(a) - rankE(b) || a.p - b.p);
    for (const e of events) {
      const a = nameOf(e.A.id), b = nameOf(e.B.id), h = how(e.A, e.B);
      if (e.A.id === ME) { vsay('ann', e.p === 1 ? 'lead_me' : 'pass_me', 3, { b, p: e.p, how: h }); continue; }
      if (e.B.id === ME) { vsay('ann', e.p === 1 ? 'lost_lead' : 'lost_me', 3, { a, p: pos.get(ME) + 1, q: e.p, how: h }); continue; }
      if (early) continue;
      if (e.p === 1) { vsay('ann', 'lead_r', 3, { a, b, how: h }); lastRR = now; continue; }
      if (now - lastRR < 5000 || !(nearMe(e.A, me) || e.p <= 3)) continue;
      vsay('ann', 'pass_rr', 2, { a, b, p: e.p, how: h }); lastRR = now;
    }
  }

  function tick() {
    if (window.arena && window.arena.on) return;
    const now = performance.now();
    if (now - lastTick < 200) return; const dt = (now - lastTick) / 1000; lastTick = now;
    const VS = g('VS', {}), V = g('V', null);
    if (V && VS.an) V.cool.annover = V.cool.annlost = 1e15; // our calls replace the generic ones
    const run = g('run', false), count = g('count', 1), done = g('done', false), cer = g('cer', null);
    if (!run || g('garage', false) || done || count > 0 || (cer && !cer.rel)) { if (count > 0 || !run) { order = null; goT = now; } return; }
    const cs = cars();
    for (const c of cs) { const s0 = speed.get(c.id); if (s0 != null) decel.set(c.id, (decel.get(c.id) || 0) * .5 + ((s0 - c.v) / dt) * .5); speed.set(c.id, c.v); }
    const sig = cs.map((c) => (c.id === ME ? 'me' : g('bots', []).indexOf(c.id))).join(',');
    if (!order) { order = cs; cand = sig; candT = now; return; }
    const cur = order.map((c) => (c.id === ME ? 'me' : g('bots', []).indexOf(c.id))).join(',');
    if (sig !== cur) {
      if (sig !== cand) { cand = sig; candT = now; }
      else if (now - candT > 500) { const prev = order; order = cs; commit(prev, cs); }
    } else cand = sig;

    // Battles, pressure and side-by-side moments between neighbours.
    const ds = g('len', 1) / g('N', 700), me = cs.find((c) => c.id === ME);
    for (let k = 1; k < cs.length; k++) {
      const A = cs[k], B = cs[k - 1], gap = (B.p - A.p) * ds, key = (A.id === ME ? 'me' : A.id.g.uuid) + '>' + (B.id === ME ? 'me' : B.id.g.uuid);
      const t = gap < 14 ? (close.get(key) || 0) + dt : 0; close.set(key, t);
      if (t < 3.5 || now - (said.get(key) || 0) < 25000 || now - goT < 6000) continue;
      const lat = Math.hypot(A.x - B.x, A.z - B.z);
      const vars = { a: nameOf(A.id), b: nameOf(B.id), p: k };
      if (gap < 3 && lat > 2) vsay('ann', 'side', 2, vars);
      else if (A.id === ME) vsay('ann', 'attack', 1, vars);
      else if (B.id === ME) vsay('ann', 'defend', 1, vars);
      else if (nearMe(A, me) || k <= 3) vsay('ann', 'battle', 1, vars);
      else continue;
      said.set(key, now);
    }
  }

  // vtick runs on the HUD clock while racing; ride along with it.
  if (typeof vtick === 'function') { const vt = vtick; vtick = function () { vt.apply(this, arguments); try { tick(); } catch (e) { if (!window.__comErr) { window.__comErr = e; console.warn('commentary', e); } } }; }
  window.commentary = { LINES, how, cars, get order() { return order; } };
})();
