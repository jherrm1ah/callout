// The same match spread over two server instances, as on a serverless host: once with a shared in-memory
// store and once through Redis (skipped when redis-server is not installed).
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { spawn, execSync } = require('child_process');
const WebSocket = require('ws');
const { MemoryStore, RedisStore } = require('../server/store');
const { attachMatches, Rooms } = require('../server/match');

let hasRedis = true;
try { execSync('command -v redis-server', { stdio: 'ignore' }); } catch { hasRedis = false; }
const quiet = { info() {}, warn() {}, error() {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function instance(store, { maxSocketMs, ...o } = {}) {
  const server = http.createServer();
  const m = attachMatches(server, { store, log: quiet, maxSocketMs, rooms: new Rooms({ store, raceGraceMs: 400, lobbyGraceMs: 400, ...o }) });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { m, server, url: `ws://127.0.0.1:${server.address().port}/race`, stop() { for (const c of m.wss.clients) c.terminate(); server.close(); } };
}
async function client(url) {
  const ws = new WebSocket(url), box = [], waiters = [];
  ws.on('message', (b) => { const m = JSON.parse(b), i = waiters.findIndex((w) => w.t === m.t && (!w.f || w.f(m))); if (i >= 0) waiters.splice(i, 1)[0].ok(m); else box.push(m); });
  await new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); });
  return { ws, box, send: (m) => ws.send(JSON.stringify(m)),
    next: (t, f) => { const i = box.findIndex((m) => m.t === t && (!f || f(m))); if (i >= 0) return Promise.resolve(box.splice(i, 1)[0]);
      return new Promise((ok, no) => { const w = { t, f, ok }; waiters.push(w); setTimeout(() => { if (waiters.includes(w)) no(new Error('timeout waiting for ' + t)); }, 3000).unref(); }); } };
}
async function pair(A, B, mode = 'versus') {
  const a = await client(A.url), b = await client(B.url);
  a.send({ t: 'hello', name: 'Jay', car: 'fiend' }); a.me = await a.next('hello');
  b.send({ t: 'hello', name: 'Sam', car: 'auron' }); b.me = await b.next('hello');
  a.send({ t: 'create', mode }); const code = (await a.next('room')).room.code;
  b.send({ t: 'join', code }); await b.next('room', (m) => m.room.players.length === 2); await a.next('room', (m) => m.room.players.length === 2);
  return { a, b, code };
}

async function suite(sa, sb) {
  const A = await instance(sa), B = await instance(sb);
  try {
    // A whole race with the players on different instances.
    let { a, b, code } = await pair(A, B, 'team');
    b.send({ t: 'start' }); assert.match((await b.next('error')).error, /host/);
    a.send({ t: 'start' });
    const [x, y] = await Promise.all([a.next('start'), b.next('start')]); assert.equal(x.at, y.at);
    a.send({ t: 's', d: { p: 5 }, ai: [[1, 2, 3]] }); const s = await b.next('s'); assert.equal(s.id, a.me.id); assert.deepEqual(s.ai, [[1, 2, 3]]);
    b.send({ t: 's', d: { p: 4 }, ai: [[9]] }); assert.equal((await a.next('s')).ai, undefined);
    b.send({ t: 'e', d: { k: 'look' } }); assert.equal((await a.next('e')).d.k, 'look');

    // B's signal drops in the race. They come back through the other instance and take their seat.
    b.ws.terminate();
    await a.next('room', (m) => m.room.players.some((p) => p.off));
    let b2 = await client(A.url);
    b2.send({ t: 'resume', id: b.me.id, key: 'wrong', code, round: 1 }); assert.equal((await b2.next('resumed')).ok, false);
    b2.send({ t: 'resume', id: b.me.id, key: b.me.key, code, round: 1, open: true }); assert.equal((await b2.next('resumed')).ok, true);
    const back = await a.next('room', (m) => m.room.players.length === 2 && !m.room.players.some((p) => p.off));
    assert.equal(back.room.racing, true); assert.equal(JSON.stringify(back).includes(b.me.key), false, 'seat keys are never sent to players');
    a.send({ t: 's', d: { p: 9 } }); assert.equal((await b2.next('s')).d.p, 9);

    // Move to a new connection while the old one is still open, as when a time limit is near: no gap, nobody 'left'.
    const b3 = await client(B.url);
    b3.send({ t: 'resume', id: b.me.id, key: b.me.key, code, round: 1, open: true }); await b3.next('resumed');
    b2.ws.close(); await wait(600);
    assert.equal(a.box.some((m) => m.t === 'left'), false, 'moving is not leaving');
    b3.send({ t: 's', d: { p: 11 } }); assert.equal((await a.next('s')).d.p, 11);

    // Both cross at the same moment on different instances: exactly one result each.
    a.send({ t: 'fin', time: 100, place: 1 }); b3.send({ t: 'fin', time: 101, place: 2 });
    const [ra, rb] = await Promise.all([a.next('result'), b3.next('result')]);
    assert.deepEqual(ra.result, rb.result); assert.deepEqual(ra.result.order.map((o) => o.id), [a.me.id, b.me.id]);
    await wait(150); assert.equal([...a.box, ...b3.box].filter((m) => m.t === 'result').length, 0);

    // The host closes the page: the other player hears it and becomes host.
    a.ws.close(1000); await b3.next('left');
    assert.equal((await b3.next('room', (m) => m.room.players.length === 1)).room.host, b.me.id);
    b3.send({ t: 'leave' }); await b3.next('room', (m) => m.room === null);
    b3.send({ t: 'join', code }); assert.match((await b3.next('error')).error, /No match/);

    // A dropped player who does not come back is removed after the grace time, and the race settles without them.
    ({ a, b, code } = await pair(A, B));
    a.send({ t: 'start' }); await b.next('start'); b.send({ t: 'fin', time: 90 }); await a.next('fin');
    a.ws.terminate(); assert.equal((await b.next('result')).result.order.length, 1); await b.next('left');
    b.ws.close();

    // Four players joining at once through both instances: never more than four seats.
    const h = await client(A.url); h.send({ t: 'create' }); code = (await h.next('room')).room.code;
    const many = await Promise.all([A, B, A, B, B].map((i) => client(i.url)));
    many.forEach((c) => c.send({ t: 'join', code })); await wait(400);
    assert.equal(many.filter((c) => c.box.some((m) => m.t === 'error' && /full/.test(m.error))).length, 2);
    assert.equal((await A.m.rooms.get(code)).players.length, 4);
    for (const c of [h, ...many]) c.ws.close(); await wait(200);
    assert.equal(await A.m.rooms.get(code), null, 'empty rooms are removed');
    assert.equal(A.m.hubs.size + B.m.hubs.size, 0, 'no subscriptions left behind');
  } finally { A.stop(); B.stop(); }
}

test('a match across two instances, shared memory', async () => { const s = new MemoryStore(); await suite(s, s); await s.close(); });

test('a match across two instances, Redis', { skip: !hasRedis && 'redis-server not installed' }, async () => {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const redis = spawn('redis-server', ['--port', String(port), '--save', '', '--appendonly', 'no'], { stdio: 'ignore' });
  await wait(300); const sa = new RedisStore(`redis://127.0.0.1:${port}`), sb = new RedisStore(`redis://127.0.0.1:${port}`);
  try { await suite(sa, sb); } finally { await sa.close(); await sb.close(); redis.kill(); }
});

test('games are asked to move before the connection time limit', async () => {
  const A = await instance(new MemoryStore(), { maxSocketMs: 200 });
  const a = await client(A.url); await a.next('move'); a.ws.close(); A.stop();
});

test('the Vercel function serves the API and websockets', async () => {
  const server = require('../api/server');
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`http://${base}/api/config`)).status, 200);
  const a = await client(`ws://${base}/race`); a.send({ t: 'create' }); assert.match((await a.next('room')).room.code, /^\w{6}$/);
  a.ws.close(); server.close();
});
