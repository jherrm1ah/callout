// The database plan (supabase/migrations) and the accounts that stand on it (server/accounts.js), on a private Postgres.
const test = require('node:test'), assert = require('node:assert'), http = require('http'), pg = require('./pg'), A = require('../server/accounts'), M = require('../shared/market');
const { createApp } = require('../server/app'), { MemoryStore } = require('../server/store'), config = require('../server/config');
const quiet = { warn() {}, error: console.error, info() {}, log() {} };

test('save codes', () => {
  const c = A.newCode(); assert.match(c, /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/); assert.equal(A.cleanCode(c.toLowerCase().replace(/-/g, ' ')), c.replace(/-/g, ''));
  assert.equal(A.cleanCode('O1IL-0000-0000-0000'), '0111000000000000'); for (const s of ['', null, 'ABCD', c + '1', 'U'.repeat(16), "' or 1=1 --"]) assert.equal(A.cleanCode(s), null);
  assert.equal(new Set(Array.from({ length: 500 }, A.newCode)).size, 500); assert.match(A.hash('x'), /^[0-9a-f]{64}$/);
});
test('a gem has to come from a gift that exists', () => {
  const now = Date.parse('2026-12-30T12:00:00Z'), g = (r, n) => A.gift(r, n, now);
  assert.equal(g('welcome', 30), 30); assert.equal(g('welcome', 31), 0); assert.equal(g('level-5', 25), 25); assert.equal(g('level-5', 8), 0); assert.equal(g('level-1', 0), 0); assert.equal(g('level-61', 8), 0);
  assert.equal(g('season-1-f5', 10), 10); for (const t of [2, 8, 10]) assert.equal(g(`season-1-f${t}`, 10), 0); assert.equal(g('season-1-p3', 15), 15); assert.equal(g('season-1-f1', 10), 0); assert.equal(g('season-2-f5', 10), 0); assert.equal(g('season-0-f5', 10), 0); assert.equal(g('season-1-f31', 40), 0);
  assert.equal(g('spin-2026-12-30', 60), 60); assert.equal(g('spin-2026-12-30', 61), 0); assert.equal(g('spin-2027-01-09', 5), 0); assert.equal(g('spin-2026-13-45', 5), 0); assert.equal(g('gift', 5), 0);
  const r = A.check([['a-1', 'coins', 990, 'race'], ['a-2', 'coins', 2001, 'race'], ['a-3', 'gems', 5, 'x'], ['a-4', 'gems', -5, 'mythic'], ['a-5', 'coins', 1.5], ['a-6', 'gold', 5], ['paid:1', 'gems', -5], 'junk', ['a-7', 'coins', 0]], now);
  assert.deepEqual(r.ok.map((m) => m[0]), ['a-1', 'a-4']); assert.deepEqual(r.no, ['a-2', 'a-3', 'a-5', 'a-6', 'a-7']);
  assert.deepEqual(A.progress({ 'apex-car': '{}', 'callout-phone': '+1555', 'apex-x': 5, 'apex-BIG': 'x' }), { 'apex-car': '{}' }); assert.throws(() => A.progress({ 'apex-a': 'x'.repeat(39000), 'apex-b': 'x'.repeat(39000), 'apex-c': 'x'.repeat(39000), 'apex-d': 'x'.repeat(39000) }), /too big/); assert.throws(() => A.progress([]), /bad save/);
});
test('the key goes where Supabase looks for it, and a silent database is an error', async (t) => {
  let seen; const s = http.createServer((q, r) => { let b = ''; q.on('data', (d) => b += d).on('end', () => { seen = [q.url, q.headers.apikey, q.headers.authorization, b]; if (q.url.endsWith('slow')) return; r.statusCode = q.url.endsWith('bad') ? 404 : 200; r.end(q.url.endsWith('none') ? '' : '{"a":1}'); }); }); await new Promise((ok) => s.listen(0, ok)); t.after(() => { s.closeAllConnections(); s.close(); });
  const u = `http://127.0.0.1:${s.address().port}/`, n = new A.Rest(u, 'sb_secret_x', { timeoutMs: 300 }); assert.deepEqual(await n.rpc('go', { c: 1 }), { a: 1 }); assert.deepEqual(seen, ['/rest/v1/rpc/go', 'sb_secret_x', undefined, '{"c":1}']);
  await new A.Rest(u, 'eyJold').rpc('go', {}); assert.equal(seen[2], 'Bearer eyJold'); assert.equal(await n.rpc('none', {}), null); await assert.rejects(n.rpc('bad', {}), /404/); await assert.rejects(n.rpc('slow', {}));
});
test('without a database the game says so and plays on', async (t) => {
  const app = createApp({ cfg: config.load({}), store: new MemoryStore(), log: quiet }); await new Promise((ok) => app.server.listen(0, ok)); t.after(() => { app.server.closeAllConnections(); app.server.close(); app.store.close(); }); const u = `http://127.0.0.1:${app.server.address().port}/api/account`;
  assert.deepEqual(await (await fetch(u)).json(), { on: false }); assert.equal((await fetch(u + '/open', { method: 'POST', body: '{}' })).status, 503);
});

test('accounts, wallet and saves', { skip: !pg.has && 'no Postgres here' }, async (t) => {
  const P = pg.start(); t.after(P.stop); assert.equal(P.setup(), ''); const sql = P.sql, srv = (q) => sql('set role service_role; ' + q);
  const app = createApp({ cfg: config.load({}), store: new MemoryStore(), db: P.db, log: quiet }); await new Promise((ok) => app.server.listen(0, ok)); t.after(() => { app.server.closeAllConnections(); app.server.close(); app.store.close(); });
  const u = `http://127.0.0.1:${app.server.address().port}/api/account`, post = async (p, b, code) => { const r = await fetch(`${u}/${p}`, { method: 'POST', headers: code ? { Authorization: 'Bearer ' + code } : {}, body: JSON.stringify(b || {}) }); return { s: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json()) }; };
  let me; const at = (r) => [r.s, r.coins, r.gems, r.rev];

  await t.test('opening keeps what the phone has, but no gems that nothing gave', async () => {
    assert.deepEqual(await (await fetch(u)).json(), { on: true }); me = await post('open', { coins: 5000, gems: 38, once: ['welcome', 'level-2', 'skin-x'], save: { 'apex-car': '{"a":1}', 'callout-token': 'secret' } }); assert.deepEqual(at(me), [200, 5000, 38, 1]); assert.equal(me.cors, '*');
    const c = await post('open', { coins: 9e9, gems: 99999, once: ['welcome'] }); assert.deepEqual(at(c), [200, 250000, 30, 1]); assert.equal(srv(`select count(*) from players where code like '%${me.code.slice(0, 4)}%' and length(code) < 64`), '0'); assert.equal(srv(`select data::text from saves order by updated_at limit 1`), '{"apex-car": "{\\"a\\":1}"}');
  });
  await t.test('what happened counts once, however often it is sent', async () => {
    const b = { base: 1, moves: [['r-1', 'coins', 500, 'race'], ['level-3', 'gems', 8, 'level'], ['r-2', 'coins', -600, 'skin stealth']], save: { 'apex-car': '2' } }, r = await post('sync', b, me.code); assert.deepEqual(at(r), [200, 4900, 46, 2]); assert.deepEqual(r.refused, []); assert.equal(r.save, null);
    const again = await post('sync', { ...b, base: 2 }, me.code.toLowerCase()); assert.deepEqual(at(again), [200, 4900, 46, 3]);
    const taken = await post('sync', { base: 3, moves: [['level-2', 'gems', 8, 'level'], ['welcome', 'gems', 30, 'welcome']] }, me.code); assert.deepEqual(at(taken), [200, 4900, 46, 3], 'taken before the account: not again');
  });
  await t.test('gems from nowhere, money that is not there and a flood of coins are refused', async () => {
    const r = await post('sync', { base: 3, moves: [['x-1', 'gems', 500, 'gift'], ['x-2', 'gems', -47, 'pass'], ['x-3', 'coins', -5000, 'gun'], ['x-4', 'coins', 100, 'race']] }, me.code); assert.deepEqual(at(r), [200, 5000, 46, 3]); assert.deepEqual(r.refused, ['x-1', 'x-2', 'x-3']);
    const f = await post('sync', { base: 3, moves: Array.from({ length: 50 }, (_, i) => ['f-' + i, 'coins', 990, 'race']) }, me.code); assert.ok(f.coins < 5000 + 21000 && f.refused.length > 25, String(f.coins)); srv(`update players set synced_at = now() - interval '2 hours'`); const g = await post('sync', { base: 3, moves: Array.from({ length: 50 }, (_, i) => ['g-' + i, 'coins', 990, 'race']) }, me.code); assert.deepEqual([g.coins - f.coins, g.refused.length], [49500, 0], 'two hours of racing fit');
  });
  await t.test('an old phone gets the newer save instead of overwriting it', async () => {
    const old = await post('sync', { base: 2, moves: [['o-1', 'coins', 100, 'race']], save: { 'apex-car': 'old' } }, me.code); assert.equal(old.rev, 3); assert.deepEqual(old.save, { 'apex-car': '2' }); assert.equal(srv(`select count(*) from ledger where ref = 'o-1'`), '1', 'the coins it won still count');
    const mine = await post('sync', { base: 3, moves: [], save: { 'apex-car': 'mine' } }, me.code); assert.deepEqual([mine.rev, mine.save], [4, null]); const look = await post('sync', { base: 0 }, me.code); assert.deepEqual([look.rev, look.save['apex-car']], [4, 'mine']);
  });
  await t.test('a new code ends the old one; closing deletes everything', async () => {
    const n = await post('code', {}, me.code); assert.notEqual(n.code, me.code); assert.equal((await post('sync', {}, me.code)).s, 401); assert.equal((await post('sync', { base: 4 }, n.code)).rev, 4);
    assert.equal((await post('sync', {}, 'nonsense')).s, 401); assert.equal((await post('steal', {}, n.code)).s, 404); assert.equal((await post('sync', { save: 'x' }, n.code)).s, 400);
    const id = srv(`select id from players where code = '${A.hash(A.cleanCode(n.code))}'`); assert.equal((await post('close', {}, n.code)).ok, true); assert.equal((await post('close', {}, n.code)).s, 401); assert.equal(srv(`select (select count(*) from ledger where player = '${id}') + (select count(*) from saves where player = '${id}')`), '0');
  });
  await t.test('twenty phones at once spend the same money only once', async () => {
    const p = await post('open', { coins: 1000 }), R = await Promise.all([...Array(20)].map((_, i) => post('sync', { base: 1, moves: [['rush-' + i, 'coins', -300, 'skin']] }, p.code))); assert.equal(R.filter((r) => !r.refused.length).length, 3); assert.equal((await post('sync', { base: 1 }, p.code)).coins, 100);
  });
  await t.test('one receipt is one purchase, whoever sends it', async () => {
    const a = await post('open', {}), b = await post('open', {}), pay = (c, r) => srv(`select account_paid('${A.hash(A.cleanCode(c))}','google','${r}','g100',100)`); assert.equal(pay(a.code, 'r1'), '100'); assert.equal(pay(a.code, 'r1'), '100'); assert.equal(pay(b.code, 'r1'), '0'); assert.equal(pay(b.code, 'r2'), '100');
  });
  await t.test('a player with a sign-in sees only themselves and can change nothing', async () => {
    const U = '00000000-0000-0000-0000-00000000000a', V = '00000000-0000-0000-0000-00000000000b', p = await post('open', { coins: 77, save: { 'apex-car': '1' } }), h = A.hash(A.cleanCode(p.code)), as = (w, q) => sql(`set role authenticated; set test.uid = '${w}'; ` + q); sql(`insert into auth.users values ('${U}'), ('${V}'); update public.players set login = '${U}' where code = '${h}'`);
    assert.equal(as(U, 'select coins from players'), '77'); assert.equal(as(U, 'select count(*) from saves'), '1'); assert.equal(as(V, 'select (select count(*) from players) + (select count(*) from ledger) + (select count(*) from saves)'), '0'); assert.match(as(U, 'select code from players'), /^ERR permission denied/);
    for (const q of ['update players set gems = 9999', 'delete from ledger', `select account_sync('${h}','[]',0,null)`, `select account_paid('${h}','google','z','g',5)`, `select account_close('${h}')`, `select account_code('${h}','${h}')`, `select account_open('${'0'.repeat(64)}',1,1,'{}','{}')`]) assert.match(as(U, q), /^ERR permission denied/, q);
    for (const n of ['players', 'ledger', 'saves', 'purchases']) assert.match(sql(`set role anon; select * from ${n}`), /^ERR permission denied/); assert.match(sql(`set role anon; select account_sync('${h}','[]',0,null)`), /^ERR permission denied/);
  });
});
test('the gems of a weekend event count, for that weekend and that place on its track', () => {
  const E = require('../shared/event'), now = Date.now(), n = E.at(new Date(now).toISOString().slice(0, 10)).n; assert.ok(n >= 0);
  E.TRACK.forEach((_, i) => { const w = E.reward(n, i).gems || 0; if (!w) return assert.equal(A.gift(`event-${n}-${i}`, 10, now), 0); assert.equal(A.gift(`event-${n}-${i}`, w, now), w); assert.equal(A.gift(`event-${n}-${i}`, w + 1, now), 0); assert.equal(A.gift(`event-${n + 5}-${i}`, w, now), 0, 'not before it is there'); });
  assert.equal(A.gift('event-0-99', 10, now), 0);
});
test('an address that is no address gets an answer, and the server stays up', async (t) => {
  const app = createApp({ cfg: config.load({}), store: new MemoryStore(), log: quiet }); await new Promise((ok) => app.server.listen(0, ok)); t.after(() => { app.server.closeAllConnections(); app.server.close(); }); const port = app.server.address().port;
  const raw = (text) => new Promise((ok) => { const s = require('net').connect(port, '127.0.0.1', () => s.write(text)); let d = ''; s.on('data', (b) => { d += b; s.end(); }); s.on('close', () => ok(d)); s.on('error', () => ok(d)); });
  assert.match(await raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), /^HTTP\/1\.1 400/); await raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n');
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/account`)).status, 200);
});
