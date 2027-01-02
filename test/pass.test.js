// What the season is made of besides its tiers (shared/pass.js), and the ranked board of the server.
const test = require('node:test'), assert = require('node:assert/strict'), P = require('../shared/pass.js'), M = require('../shared/market.js'), R = require('../shared/riftsim.js'), fs = require('fs'), path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('every cosmetic is complete, and every one of a season lies on exactly one of its tiers', () => {
  assert.equal(new Set(P.FLAIR.map((q) => q.id)).size, P.FLAIR.length); const at = {}; for (let n = 1; n <= 6; n++) for (let t = 1; t <= M.SEASON.tiers; t++) for (const p of [false, true]) { const r = M.reward(t, p, n); if (r.flair) { at[r.flair] = (at[r.flair] || 0) + 1; assert.equal(P.of(r.flair).n, n); } }
  const moves = src('game/src/hero.js'), voices = src('game/src/engine.js'); for (const q of P.FLAIR) { assert.ok(q.name && P.KINDS[q.kind] && P.GRADE[q.grade], q.id); assert.equal(at[q.id] || 0, q.rank ? 0 : 1, q.id); if (q.move) assert.ok(moves.includes(`    ${q.move}: { t:`), q.move); if (q.voice) assert.match(voices, new RegExp(`^    ${q.voice}: +\\{ label:`, 'm')); }
});
test('the five phases cover the season, one after the other', () => {
  assert.equal(P.phase(0), 0); assert.equal(P.phase(M.SEASON.days - 1), 4); P.PHASES.forEach((q, i) => { assert.equal(P.phase(q.from), i); if (i) assert.equal(P.phase(q.from - 1), i - 1); }); assert.equal(P.rate(4, false), 1.5); assert.equal(P.rate(3, true), 1.5); assert.equal(P.rate(3, false), 1); assert.equal(P.rate(0, true), 1);
});
test('missions: what happens is counted, a phase opens with its day, and nothing is paid twice', () => {
  const day = '2027-01-05', s = {}, win = { id: 'riftfall', place: 1, ko: 25, won: true, ranked: true, lived: 600 }; let r = P.hear(s, day, 0, 'finish', win); assert.ok(r.moved); assert.ok(r.out.some(([t, n]) => /Eliminate 20 rivals/.test(t) && n === P.SEASONXP)); assert.equal(s.ch['c-first10'], 1); assert.equal(s.ch['c-riftwin'], undefined, 'the finale is not open yet');
  r = P.hear(s, day, 0, 'finish', win); assert.ok(!r.out.some(([t]) => /Eliminate 20 rivals/.test(t))); r = P.hear(s, day, 4, 'finish', win); assert.ok(r.out.some(([t]) => /Win a Riftfall match/.test(t)));
  assert.equal(P.hear({}, day, 4, 'nothing', {}).moved, false); const ids = [...P.CHAL, ...P.WEEKLY].flat().map((m) => m[0]); assert.equal(new Set(ids).size, ids.length); for (const m of [...P.CHAL, ...P.WEEKLY].flat()) for (const [w, i] of [['finish', win], ['arena', {}], ['nitro', { s: 1 }], ['x', {}]]) assert.ok(Number.isFinite(+m[3](w, i)), m[0]);
  const a = P.weekly(P.weekOf('2027-01-04')), b = P.weekly(P.weekOf('2027-01-10')); assert.deepEqual(a.map((m) => m[0]), b.map((m) => m[0]), 'Monday to Sunday'); assert.equal(a.length, 5); assert.equal(P.weekOf('2027-01-11'), P.weekOf('2027-01-10') + 1); assert.equal(P.weekLeft('2027-01-10'), 1);
  P.hear(s, '2027-01-12', 0, 'finish', win); assert.equal(s.wk.k, P.weekOf('2027-01-12')); assert.equal(s.wk.all, 0);
});
test('a season can be finished by playing about every day, without the pass, and the pass gives no points', () => {
  const need = M.SEASON.tiers * M.SEASON.step, days = M.SEASON.days, weeks = Math.floor(days / 7), miss = days * (P.DAILYXP * 3 + P.DAILYALL) + weeks * (5 * P.WEEKLYXP + P.WEEKLYALL) + 25 * P.SEASONXP; assert.ok(miss > need, 'missions alone reach the last tier'); assert.ok(miss < need * 2, 'but not in half the time');
});
test('crates: the same one always holds the same thing, and never nothing', () => { const L = [1, 2, 3, 4, 5].map((k) => ({ ban: k })); assert.deepEqual(P.crack('season-1-f18-0', L), P.crack('season-1-f18-0', L)); assert.deepEqual(P.crack('x', []), { coins: 600 }); assert.equal(new Set(Array.from({ length: 60 }, (_, i) => P.crack('c' + i, L).ban)).size, 5); });
test('ranks: paid for the highest one reached, and set back a little, never to nothing', () => {
  assert.equal(P.RANKPAY.length, R.RANKS.length); P.RANKPAY.forEach((L, i) => { for (const r of L) assert.ok(r.coins || r.crate || P.of(r.flair).rank === i); assert.ok(!L.some((r) => r.gems)); }); for (let p = 0; p < 30000; p += 311) { const a = R.tier(p).i, b = R.tier(P.reset(p)).i; assert.ok(P.reset(p) <= p && a - b <= 1 && b <= a, String(p)); }
});
test('the ranked board: in order, nobody twice, and only points that can be true', async () => {
  const { Season, most } = require('../server/season.js'), { Store } = (() => { const s = require('../server/store.js'); return { Store: s.Store || s.MemoryStore || Object.values(s).find((c) => typeof c === 'function' && c.prototype && c.prototype.upsert) }; })(); let t = Date.parse('2027-01-02T12:00:00Z'); const B = new Season(new Store(), 'k', () => t), id = (c) => c.repeat(24), put = (c, pts, o) => B.submit(id(c), Object.assign({ n: 1, pts, games: 9, name: c.repeat(4), av: 'coder' }, o));
  assert.equal((await put('a', 900)).kept, 'ok'); await put('b', 1500); let v = await B.view(id('a')); assert.deepEqual(v.top.map((r) => [r.place, r.pts, !!r.me]), [[1, 1500, false], [2, 900, true]]); assert.ok(!JSON.stringify(v).includes(id('b')));
  await put('a', 9000); v = await B.view(id('a')); const mine = v.top.find((r) => r.me).pts; assert.ok(mine <= 900 + R.DAY * 2, 'a day is a day: ' + mine); assert.equal(v.players, 2);
  for (const [pts, o] of [[9e9], [-1], ['x'], [500, { games: 1 }], [500, { n: 2 }]]) assert.ok((await put('c', pts, o)).error); assert.ok((await B.submit('short', { n: 1, pts: 1, games: 9 })).error); assert.equal((await B.view(id('a'))).players, 2);
  t = Date.parse('2027-02-20T12:00:00Z'); assert.deepEqual((await B.view(id('a'))).top, [], 'a new season, an empty board'); assert.ok(most(2, 1) > R.DAY && most(2, 1) < most(1, 59) + R.DAY * 2);
});
