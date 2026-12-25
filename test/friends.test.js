'use strict';
const test = require('node:test'), assert = require('node:assert'), { Friends, idOf } = require('../server/friends'), { MemoryStore } = require('../server/store'), { createApp } = require('../server/app'), { load } = require('../server/config');
const K = (c) => c.repeat(32), quiet = { info() {}, warn() {}, error() {} };
const table = () => { let t = 1e9; const store = new MemoryStore(), F = new Friends(store, () => t), me = (c, o = {}) => F.hello(K(c), { name: 'P' + c, doing: 'home', ...o }), view = async (c, o) => F.view(await me(c, o)); return { F, me, view, id: (c) => idOf(K(c)), pass: (s) => { t += s * 1000; }, store }; };
const pals = async (T, a, b) => { await T.me(a); await T.me(b); await T.F.add(await T.me(a), T.id(b)); await T.F.add(await T.me(b), T.id(a)); };

test('friends: nobody is a friend before the other one says yes', async () => {
  const T = table(); await T.me('a'); await T.me('b'); await T.F.add(await T.me('a'), T.id('b').toLowerCase().replace(/(.{4})/, '$1-')); assert.deepEqual((await T.view('a')).friends, []);
  const v = await T.view('b'); assert.deepEqual(v.asks.map((x) => x.name), ['PA']); assert.deepEqual(v.friends, []); await assert.rejects(T.F.invite(await T.me('a'), T.id('b'), 'ABCDEFGHJK'), /not friends/);
  await T.F.add(await T.me('b'), T.id('a')); assert.deepEqual((await T.view('a')).friends.map((x) => [x.name, x.on, x.doing]), [['PB', true, 'home']]); const w = await T.view('b'); assert.equal(w.friends.length, 1); assert.deepEqual(w.asks, []);
  await assert.rejects(T.F.add(await T.me('a'), T.id('a')), /your own/); await assert.rejects(T.F.add(await T.me('a'), 'ZZZZ2222'), /No player/); await assert.rejects(T.F.add(await T.me('a'), 'x'), /No player/); await assert.rejects(T.F.hello('short'), /Start the game/);
});
test('friends: no means no, and removing somebody works on both sides', async () => {
  const T = table(); await T.me('a'); await T.me('b'); await T.F.add(await T.me('a'), T.id('b')); await T.F.no(await T.me('b'), T.id('a')); await T.F.add(await T.me('a'), T.id('b')); assert.deepEqual((await T.view('b')).asks, [], 'not again');
  await T.F.add(await T.me('b'), T.id('a')); await T.F.add(await T.me('a'), T.id('b')); assert.equal((await T.view('a')).friends.length, 1, 'unless you change your mind'); await T.F.drop(await T.me('b'), T.id('a')); assert.deepEqual((await T.view('a')).friends, []); assert.deepEqual((await T.view('b')).friends, []);
});
test('friends: who is on, and an invitation that does not last', async () => {
  const T = table(), code = 'ABCDEFGHJK'; await pals(T, 'a', 'b'); await assert.rejects(T.F.invite(await T.me('a'), T.id('b'), 'nope'), /closed/); await T.F.invite(await T.me('a'), T.id('b'), code); assert.deepEqual((await T.view('b')).invites.map((i) => [i.name, i.code]), [['PA', code]]);
  T.pass(80); await T.me('a'); assert.equal((await T.view('a')).friends[0].on, true); T.pass(60); assert.deepEqual((await T.view('b')).invites, []); T.pass(3600); const f = (await T.view('a')).friends[0]; assert.equal(f.on, undefined); assert.equal(f.ago, 60); await assert.rejects(T.F.invite(await T.me('a'), T.id('b'), code), /offline/);
  await T.me('b', { doing: 'bye' }); assert.equal((await T.view('a')).friends[0].on, undefined, 'left just now'); assert.ok(!JSON.stringify(await T.view('a')).includes(K('b')), 'nobody is told a key'); assert.ok(!JSON.stringify([...T.store.m.values()]).includes(K('b')), 'and none is kept');
});
test('friends over the wire', async () => {
  const app = createApp({ cfg: load({ SESSION_SECRET: 'x' }), store: new MemoryStore(), log: quiet }); await new Promise((ok) => app.server.listen(0, ok)); const url = `http://127.0.0.1:${app.server.address().port}/api/friends`;
  const say = (c, b = {}) => fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + c, 'Content-Type': 'application/json' }, body: JSON.stringify({ me: { name: c[0] }, ...b }) }); const A = await (await say(K('a'))).json(), B = await (await say(K('b'))).json();
  assert.equal((await (await say(K('a'), { do: 'add', id: B.id })).json()).said, 'Request sent to B.'); const y = await (await say(K('b'), { do: 'add', id: A.id })).json(); assert.equal(y.friends[0].name, 'A'); assert.equal((await (await say(K('a'), { do: 'who', id: B.id })).json()).who.name, 'B');
  assert.equal((await say('bad')).status, 401); assert.equal((await say(K('a'), { do: 'hello' })).status, 200); assert.equal((await fetch(url)).status, 404); let last; for (let i = 0; i < 70; i++) last = await say(K('c')); assert.equal(last.status, 429); app.server.close();
});
test('looking at the list again and again hardly writes', async () => {
  let t = 1e9, wrote = 0; const s = new MemoryStore(), up = s.upsert.bind(s); s.upsert = (...a) => { wrote++; return up(...a); }; const F = new Friends(s, () => t), me = { name: 'Ann', doing: 'home' };
  for (let i = 0; i < 12; i++) { await F.hello(K('a'), me); t += 15000; } assert.ok(wrote <= 4 && wrote >= 3, `${wrote} writes in three minutes`); assert.ok(F.isOn(await s.get(F.k(idOf(K('a'))))), 'and still counts as on');
  const was = wrote; await F.hello(K('a'), { ...me, doing: 'match' }); assert.strictEqual(wrote, was + 1, 'something new is written at once');
});
