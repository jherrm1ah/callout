/* A recorded lap ("ghost") as a short text that fits in a link, and the tracks it can be driven on.
   The path is sampled five times a second; each step is two signed bytes in units of 20 cm, so a minute is about 800 letters.
   Used by the game (record, replay, share) and by the server (check a lap before it goes on the weekly board). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GHOST = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const HZ = 5, U = .2, MAX_S = 400, MAX_LEN = 6000;
  // In the order of the game's maps, with each lap's length in metres. V counts the shapes the tracks have had: a lap, a weekly
  // board and a private match only fit the tracks they were made on. Raise it whenever the points in game/src/tracks.js change.
  const V = 2;
  const TRACKS = [['Coastline', 3860], ['Mesa Speedway', 4317], ['Alpine Switchbacks', 3227], ['Tokyo Streets', 3620], ['Redwood Rally', 4432], ['Railyard', 4193], ['Pyramid Run', 4434]].map(([n, len]) => ({ n, len }));
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', AT = {}; for (let i = 0; i < 64; i++) AT[ABC[i]] = i;
  const b64 = (a) => { let s = ''; for (let i = 0; i < a.length; i += 3) { const n = a[i] << 16 | (a[i + 1] || 0) << 8 | (a[i + 2] || 0); s += ABC[n >> 18] + ABC[n >> 12 & 63] + (i + 1 < a.length ? ABC[n >> 6 & 63] : '') + (i + 2 < a.length ? ABC[n & 63] : ''); } return s; };
  const un64 = (s) => { const a = []; for (let i = 0; i < s.length; i += 4) { const c = [0, 1, 2, 3].map((k) => AT[s[i + k]]); if (c[0] == null || c[1] == null) return null; a.push(c[0] << 2 | c[1] >> 4); if (c[2] != null) a.push((c[1] & 15) << 4 | c[2] >> 2); if (c[3] != null) a.push((c[2] & 3) << 6 | c[3]); } return a; };
  const cleanName = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12) || 'RIFTBORN';
  const cleanCar = (s) => String(s || '').replace(/[^\w]/g, '').slice(0, 16) || 'concept';

  /** g: {map, ms, car, name, pts: [[x, z], ...] five a second, the first one on the line}. */
  function encode(g) {
    const u = (v) => Math.round(v / U), p0 = [u(g.pts[0][0]), u(g.pts[0][1])], out = [p0[0] >> 8 & 255, p0[0] & 255, p0[1] >> 8 & 255, p0[1] & 255];
    let a = p0[0], b = p0[1];
    for (let i = 1; i < g.pts.length; i++) for (const [k, prev] of [[0, a], [1, b]]) { const d = Math.max(-127, Math.min(127, u(g.pts[i][k]) - prev)); out.push(d & 255); if (k) b += d; else a += d; }   // rounding never adds up
    return [V, g.map, Math.round(g.ms), cleanCar(g.car), cleanName(g.name).replace(/ /g, '~'), b64(out)].join('.');
  }
  /** Back to an object, or null if the text is not a lap somebody could have driven. */
  function decode(s) {
    if (typeof s !== 'string' || s.length > MAX_LEN) return null;
    const q = s.split('.'); if (q.length !== 6 || q[0] !== String(V) || !/^\d$/.test(q[1]) || !/^\d{4,6}$/.test(q[2])) return null;
    const map = +q[1], ms = +q[2], T = TRACKS[map], a = un64(q[5]); if (!T || !a || a.length < 40 || a.length % 2) return null;
    const i16 = (h, l) => (h << 8 | l) << 16 >> 16, i8 = (n) => n << 24 >> 24;
    let x = i16(a[0], a[1]), z = i16(a[2], a[3]), dist = 0; const pts = [[x * U, z * U]];
    for (let i = 4; i < a.length; i += 2) { const dx = i8(a[i]), dz = i8(a[i + 1]), st = Math.hypot(dx, dz) * U; if (st > 125 / HZ) return null; dist += st; x += dx; z += dz; pts.push([x * U, z * U]); }
    const sec = ms / 1000, open = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
    if (sec > MAX_S || Math.abs((pts.length - 1) / HZ - sec) > .5 || dist < T.len * .75 || dist > T.len * 2 || dist / sec > 105 || open > 60) return null;
    return { map, ms, car: cleanCar(q[3]), name: cleanName(q[4].replace(/~/g, ' ')), pts };
  }
  /** Is this a lap from before the tracks were last changed? */
  const old = (s) => { const m = /^(\d+)\.\d\.\d{4,6}\./.exec(String(s || '')); return !!m && +m[1] < V; };
  /** Weeks start on Monday, 00:00 UTC. Every week has one track, out of the first six: an older app has no other. */
  const week = (now = Date.now()) => Math.floor((now / 864e5 - 4) / 7);
  const weekMap = (w) => ((w % 6) + 6) % 6;
  const weekEnds = (w) => ((w + 1) * 7 + 4) * 864e5;
  const clock = (ms) => `${Math.floor(ms / 60000)}:${(ms % 60000 / 1000).toFixed(3).padStart(6, '0')}`;
  return { HZ, V, TRACKS, encode, decode, old, cleanName, cleanCar, week, weekMap, weekEnds, clock };
});
