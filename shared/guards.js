// The machines that stand round the best boxes in Riftfall: at some of the red crates one Strider and two Breachers, on nobody's side. Where they stand
// comes from the number of the match alone. They keep to their box: whoever comes near is shot at, whoever goes away is left alone. No pictures in here.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.GUARDS = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const hyp = Math.hypot, POSTS = 6, APART = 260, SEE = 72, LEASH = 62, TEAM = 'guards', CREW = ['strider', 'breacher', 'breacher'];

  /** The boxes that are watched and who stands there: [{box, x, z, k: what it is}, ...]. R: dice of their own. open: is there room at (x, z)? */
  function posts(w, crates, R, open) {
    const L = crates.filter((c) => c.tier === 3 && Math.abs(c.y - w.height(c.x, c.z)) < 1.2).map((c) => [R(), c]).sort((a, b) => a[0] - b[0]).map((e) => e[1]), at = [], out = [];
    for (const c of L) {
      if (at.length >= POSTS) break; if (at.some((q) => hyp(q.x - c.x, q.z - c.z) < APART)) continue;
      const a0 = R() * 6.283, mine = []; CREW.forEach((k, n) => { for (let t = 0; t < 30; t++) { const a = a0 + n * 2.1 + (t ? (R() - .5) * 2 : 0), d = (k === 'strider' ? 10 : 6.5) + t * .35, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (!open(x, z, k === 'strider' ? 2.6 : 1.6) || Math.abs(w.height(x, z) - c.y) > 2.5) continue; mine.push({ box: c.i, x, z, k, h: a }); break; } }); if (mine.length === CREW.length) { at.push(c); out.push(...mine); }
    }
    return out;
  }
  /** What one of them does: h is {S, W, w, goal, veiled, rnd, by}. */
  function mind(h) {
    const { S, W, w, goal, veiled, rnd } = h;
    return function (c) {
      const A = c.ai, P = c.post, off = hyp(c.x - P.x, c.z - P.z); A.foe = null; let bd = S.t - A.know < 8 ? SEE * 1.5 : SEE;
      for (const o of S.cars) { if (o.alien || o.state !== 'live' || o.air || o.safe > S.t || S.t - (o.at || 0) < 9) continue; const d = hyp(o.x - c.x, o.z - c.z); if (d > bd || o.foot > 0 && o.low && d > 34 || hyp(o.x - P.x, o.z - P.z) > LEASH + SEE * .5 || veiled(c, o)) continue; if (d > 14 && W.blocked(w, c.x, c.y + 1.5, c.z, o.x, o.y + 1, o.z)) continue; bd = d; A.foe = o; }
      if (S.t - c.hurtT < 1.5) { const o = c.last != null && h.by.get(c.last); if (o && o.state === 'live') for (const q of S.cars) if (q.alien && q.post && q.post.box === P.box) { q.ai.know = S.t; q.ai.kx = o.x; q.ai.kz = o.z; } }
      if (A.foe) { A.know = S.t; A.kx = A.foe.x; A.kz = A.foe.z; if (off > LEASH) { A.foe = bd < 40 ? A.foe : null; return goal(c, 'home', P.x, P.z); } A.goal = 'close'; A.path = null; return; }
      if (S.t - A.know < 8 && off < LEASH * .6) return goal(c, 'foe', A.kx, A.kz); if (off > 20) return goal(c, 'home', P.x, P.z);
      if (A.goal !== 'round' || !A.path) { if (rnd() < .75) { A.goal = 'watch'; A.path = null; return; } const a = rnd() * 6.283, d = 4 + rnd() * 9; goal(c, 'round', P.x + Math.sin(a) * d, P.z + Math.cos(a) * d); }
    };
  }
  return { POSTS, TEAM, posts, mind };
});
