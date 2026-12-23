const test = require('node:test');
const assert = require('node:assert');
const WebSocket = require('ws');
const { createApp } = require('../server/app');
const { load } = require('../server/config');
const { MemoryStore } = require('../server/store');
const { Rooms, CHARS, netOf } = require('../server/match');

const quiet = { info() {}, warn() {}, error() {} };

async function boot() {
  const app = createApp({ cfg: load({ SESSION_SECRET: 'x' }), store: new MemoryStore(), log: quiet });
  await new Promise((ok) => app.server.listen(0, ok));
  return { app, url: `ws://127.0.0.1:${app.server.address().port}/race` };
}

// A test client that queues messages so the test can wait for a given type.
function client(url, ip) {
  const ws = new WebSocket(url, ip ? { headers: { 'x-forwarded-for': ip } } : {}), box = [], waiters = [];
  ws.on('message', (b) => {
    const m = JSON.parse(b);
    const i = waiters.findIndex((w) => w.t === m.t && (!w.f || w.f(m)));
    if (i >= 0) waiters.splice(i, 1)[0].ok(m); else box.push(m);
  });
  return {
    ws,
    open: () => new Promise((ok) => ws.on('open', ok)),
    send: (m) => ws.send(JSON.stringify(m)),
    next: (t, f) => {
      const i = box.findIndex((m) => m.t === t && (!f || f(m)));
      if (i >= 0) return Promise.resolve(box.splice(i, 1)[0]);
      return new Promise((ok, no) => { waiters.push({ t, f, ok }); setTimeout(() => no(new Error('timeout waiting for ' + t)), 3000); });
    },
    close: () => ws.close(),
  };
}

test('codes use the unambiguous alphabet', () => {
  const r = new Rooms();
  for (let k = 0; k < 200; k++) { const c = r.code(); assert.match(c, new RegExp(`^[${CHARS}]{6}$`)); }
});

test('a match is only for games that have the same tracks', async () => {
  const { app, url } = await boot(), a = client(url), b = client(url), c = client(url); await Promise.all([a, b, c].map((x) => x.open()));
  a.send({ t: 'create', mode: 'versus', v: 2 }); const { room } = await a.next('room'); assert.equal(room.v, 2);
  b.send({ t: 'join', code: room.code }); assert.match((await b.next('error')).error, /Update the game/);
  c.send({ t: 'join', code: room.code, v: 3 }); assert.match((await c.next('error')).error, /older version/);
  b.send({ t: 'join', code: room.code, v: 2 }); assert.equal((await b.next('room')).room.players.length, 2);
  for (const x of [a, b, c]) x.close(); app.server.close();
});

test('create a match, join with the code, race and get a result', async () => {
  const { app, url } = await boot();
  const a = client(url), b = client(url);
  await Promise.all([a.open(), b.open()]);
  a.send({ t: 'hello', name: 'jay!!', car: 'b8v' }); const ha = await a.next('hello');
  b.send({ t: 'hello', name: 'Sam', car: 'auron' }); const hb = await b.next('hello');

  a.send({ t: 'create', mode: 'team', map: 2 });
  const made = await a.next('room');
  assert.equal(made.room.mode, 'team'); assert.equal(made.room.map, 2);
  assert.equal(made.room.host, ha.id); assert.equal(made.room.players[0].name, 'JAY');

  b.send({ t: 'join', code: made.room.code.toLowerCase() });
  const joined = await b.next('room');
  assert.deepEqual(joined.room.players.map((p) => p.name), ['JAY', 'SAM']);
  await a.next('room', (m) => m.room.players.length === 2);

  b.send({ t: 'start' });                       // only the host can start
  assert.match((await b.next('error')).error, /host/);

  a.send({ t: 'start' });
  const [sa, sb] = await Promise.all([a.next('start'), b.next('start')]);
  assert.equal(sa.at, sb.at); assert.ok(sa.at > sa.now);

  a.send({ t: 's', d: { p: 12.5, o: -3, v: 40 }, ai: [[1, 2, 3]] });
  const st = await b.next('s');
  assert.equal(st.id, ha.id); assert.equal(st.d.p, 12.5); assert.deepEqual(st.ai, [[1, 2, 3]]);
  b.send({ t: 's', d: { p: 10, o: 3, v: 39 }, ai: [[9, 9, 9]] });
  const st2 = await a.next('s');
  assert.equal(st2.ai, undefined, 'only the host drives the AI cars');

  b.send({ t: 'fin', time: 151.2 });
  assert.equal((await a.next('fin')).time, 151.2);
  a.send({ t: 'fin', time: 149.9 });
  const res = await a.next('result');
  assert.deepEqual(res.result.order.map((x) => x.id), [ha.id, hb.id]);
  assert.equal(res.result.mode, 'team');
  a.close(); b.close(); app.server.close();
});

test('battle mode relays arena events and settles on places', async () => {
  const { app, url } = await boot();
  const a = client(url), b = client(url);
  await Promise.all([a.open(), b.open()]);
  a.send({ t: 'hello', name: 'Jay', car: 'concept' }); const ha = await a.next('hello');
  b.send({ t: 'hello', name: 'Sam', car: 'veyronis' }); const hb = await b.next('hello');
  a.send({ t: 'create', mode: 'battle' });
  const made = await a.next('room'); assert.equal(made.room.mode, 'battle');
  b.send({ t: 'join', code: made.room.code }); await b.next('room');
  b.send({ t: 'e', d: { k: 'fire' } });          // nothing relays before the start
  a.send({ t: 'start' }); await Promise.all([a.next('start'), b.next('start')]);
  a.send({ t: 'e', d: { k: 'skill', f: ha.id, t: hb.id } });
  const ev = await b.next('e');
  assert.equal(ev.id, ha.id); assert.deepEqual(ev.d, { k: 'skill', f: ha.id, t: hb.id });
  b.send({ t: 'e', d: 'not an object' });
  b.send({ t: 'e', d: { k: 'dmg', to: ha.id, a: 12 } });
  assert.equal((await a.next('e')).d.k, 'dmg', 'bad events are dropped, good ones arrive');
  a.send({ t: 'fin', time: 1, place: 1 }); b.send({ t: 'fin', time: 3, place: 3 });
  const res = await a.next('result');
  assert.equal(res.result.mode, 'battle'); assert.deepEqual(res.result.order.map((x) => x.id), [ha.id, hb.id]);
  a.close(); b.close(); app.server.close();
});

test('team battle is a room mode that relays like battle', async () => {
  const { app, url } = await boot();
  const a = client(url), b = client(url);
  await Promise.all([a.open(), b.open()]);
  a.send({ t: 'hello', name: 'Jay', car: 'concept' }); const ha = await a.next('hello');
  b.send({ t: 'hello', name: 'Sam', car: 'b8k' }); await b.next('hello');
  a.send({ t: 'create', mode: 'teambattle' });
  const made = await a.next('room'); assert.equal(made.room.mode, 'teambattle');
  b.send({ t: 'join', code: made.room.code }); await b.next('room');
  a.send({ t: 'start' }); await Promise.all([a.next('start'), b.next('start')]);
  a.send({ t: 'e', d: { k: 'ko', f: 'ai4', by: ha.id } });
  assert.deepEqual((await b.next('e')).d, { k: 'ko', f: 'ai4', by: ha.id });
  a.close(); b.close(); app.server.close();
});

test('gun race is a room mode: hits are relayed, the clock decides', async () => {
  const { app, url } = await boot();
  const a = client(url), b = client(url);
  await Promise.all([a.open(), b.open()]);
  a.send({ t: 'hello', name: 'JAY' }); const ha = await a.next('hello');
  b.send({ t: 'hello', name: 'SAM' }); const hb = await b.next('hello');
  a.send({ t: 'create', mode: 'gunrace', map: 1 });
  const made = await a.next('room'); assert.equal(made.room.mode, 'gunrace'); assert.equal(made.room.map, 1);
  b.send({ t: 'join', code: made.room.code }); await a.next('room', (m) => m.room.players.length === 2);
  a.send({ t: 'start' }); await b.next('start');
  a.send({ t: 'e', d: { k: 'gh', to: hb.id, n: 3 } });
  const hit = await b.next('e'); assert.equal(hit.id, ha.id); assert.deepEqual(hit.d, { k: 'gh', to: hb.id, n: 3 });
  b.send({ t: 's', d: { p: 1, a: 91, g: 1 } }); assert.equal((await a.next('s')).d.a, 91);
  b.send({ t: 'fin', time: 60, place: 1 }); a.send({ t: 'fin', time: 62, place: 2 });
  const res = await a.next('result'); assert.deepEqual(res.result.order.map((x) => x.id), [hb.id, ha.id]);
  a.close(); b.close(); app.server.close();
});

test('cash run: the money decides, the clock breaks a tie', async () => {
  const { app, url } = await boot();
  const a = client(url), b = client(url);
  await Promise.all([a.open(), b.open()]);
  a.send({ t: 'hello', name: 'JAY' }); const ha = await a.next('hello');
  b.send({ t: 'hello', name: 'SAM' }); const hb = await b.next('hello');
  a.send({ t: 'create', mode: 'cashrun' }); const made = await a.next('room'); assert.equal(made.room.mode, 'cashrun');
  b.send({ t: 'join', code: made.room.code }); await a.next('room', (m) => m.room.players.length === 2);
  a.send({ t: 'start' }); await b.next('start');
  a.send({ t: 'fin', time: 60, place: 1, score: 1200 }); assert.equal((await b.next('fin')).score, 1200);
  b.send({ t: 'fin', time: 75, place: 2, score: 1900 });
  assert.deepEqual((await a.next('result')).result.order, [{ id: hb.id, time: 75, score: 1900 }, { id: ha.id, time: 60, score: 1200 }]);
  a.send({ t: 'start' }); await b.next('start');
  b.send({ t: 'fin', time: 70, score: 'lots' }); a.send({ t: 'fin', time: 71, score: -5 });
  assert.deepEqual((await a.next('result')).result.order.map((x) => [x.id, x.score]), [[hb.id, 0], [ha.id, 0]]);
  a.close(); b.close(); app.server.close();
});

test('police chase: the runner decides when it is over, and the next one is somebody else\'s turn', async () => {
  const { app, url } = await boot(); 
  const a = client(url), b = client(url);
  await Promise.all([a.open(), b.open()]);
  a.send({ t: 'hello', name: 'JAY' }); const ha = await a.next('hello');
  b.send({ t: 'hello', name: 'SAM' }); const hb = await b.next('hello');
  a.send({ t: 'create', mode: 'chase' }); const made = await a.next('room'); assert.equal(made.room.mode, 'chase'); assert.equal(made.room.runner, ha.id);
  b.send({ t: 'join', code: made.room.code }); await a.next('room', (m) => m.room.players.length === 2);
  // the host picks who runs, a guest cannot, and a stranger is no choice
  a.send({ t: 'set', runner: hb.id }); await a.next('room', (m) => m.room.runner === hb.id);
  b.send({ t: 'set', runner: ha.id }); a.send({ t: 'set', runner: 'nobody' }); a.send({ t: 'set', runner: ha.id }); await a.next('room', (m) => m.room.runner === ha.id);
  a.send({ t: 'start' }); const go = await b.next('start'); assert.equal(go.runner, ha.id); assert.ok(go.at - go.now > 4000);
  b.send({ t: 'e', d: { k: 'ram', w: 1 } }); assert.equal((await a.next('e')).d.k, 'ram');
  b.send({ t: 'fin', time: 20, place: 1, score: 1 });                      // the police cannot end it
  a.send({ t: 'fin', time: 131.5, place: 4, score: 1 }); assert.equal((await b.next('fin', (m) => m.id === ha.id)).score, 1);
  const res = (await b.next('result')).result; assert.equal(res.runner, ha.id); assert.equal(res.free, true); assert.deepEqual(res.order.map((x) => x.id), [ha.id]);
  await b.next('room', (m) => m.room.runner === hb.id && !m.room.racing);
  // the runner walks out: that is the end of it
  a.send({ t: 'start' }); assert.equal((await a.next('start', (m) => m.round === 2)).runner, hb.id);
  b.send({ t: 'leave' }); const r2 = (await a.next('result', (m) => m.result.round === 2)).result; assert.equal(r2.free, false); assert.deepEqual(r2.order, []);
  await a.next('room', (m) => m.room.players.length === 1 && m.room.runner === ha.id);
  a.close(); b.close(); app.server.close();
});

test('bad codes, full rooms and a player dropping out', async () => {
  const { app, url } = await boot();
  const cs = [0, 1, 2, 3, 4].map(() => client(url));
  await Promise.all(cs.map((c) => c.open()));
  cs[0].send({ t: 'join', code: 'ZZZZZZ' });
  assert.match((await cs[0].next('error')).error, /No match/);

  cs[0].send({ t: 'create', mode: 'versus', map: 0 });
  const { room } = await cs[0].next('room');
  for (const c of cs.slice(1, 4)) { c.send({ t: 'join', code: room.code }); await c.next('room'); }
  cs[4].send({ t: 'join', code: room.code });
  assert.match((await cs[4].next('error')).error, /full/);

  // Start a race, one player finishes, the other leaves: the race still settles.
  for (const c of cs.slice(2, 4)) { c.send({ t: 'leave' }); await c.next('room', (m) => m.room === null); }
  cs[0].send({ t: 'start' }); await cs[0].next('start'); await cs[1].next('start');
  cs[1].send({ t: 'fin', time: 140 });
  cs[0].close();
  const res = await cs[1].next('result');
  assert.equal(res.result.order.length, 1);
  const after = await cs[1].next('room', (m) => m.room && m.room.players.length === 1);
  assert.equal(after.room.host, after.room.players[0].id, 'host passes to the player left');
  for (const c of cs) c.close();
  app.server.close();
});

test('same WiFi: a room shows only when the host turns it on, only on that network, and can be joined', async () => {
  const { app, url } = await boot();
  const at = (ip) => { const c = client(url, ip); return c; };
  const a = at('203.0.113.7'), b = at('203.0.113.7'), far = at('198.51.100.9');
  await Promise.all([a.open(), b.open(), far.open()]);
  const see = async (c) => { c.send({ t: 'nearby' }); return (await c.next('nearby')).list; };
  a.send({ t: 'hello', name: 'Jay' }); a.send({ t: 'create', mode: 'versus', map: 1 });
  const { room } = await a.next('room'); assert.equal(room.near, false);
  assert.deepEqual(await see(b), [], 'private until the host says so');
  a.send({ t: 'near', on: true }); await a.next('room', (m) => m.room.near);
  assert.deepEqual(await see(b), [{ code: room.code, name: 'JAY', mode: 'versus', map: 1, n: 1 }]);
  assert.deepEqual(await see(far), [], 'other networks never see it');
  b.send({ t: 'join', code: room.code }); await b.next('room', (m) => m.room.players.length === 2);
  b.send({ t: 'near', on: false }); assert.match((await b.next('error')).error, /Only the host/);
  a.send({ t: 'near', on: false }); await a.next('room', (m) => m.room.near === false && m.room.players.length === 2);
  assert.deepEqual(await see(b), []);
  for (const c of [a, b, far]) c.close(); app.server.close();
});

test('the same network: IPv4 as it is, IPv6 by its first half', () => {
  assert.equal(netOf('::ffff:10.0.0.2'), '10.0.0.2');
  assert.equal(netOf('2001:db8:1:2::5'), netOf('2001:0db8:1:2:aaaa:bbbb:cccc:dddd'));
  assert.notEqual(netOf('2001:db8:1:2::5'), netOf('2001:db8:1:3::5'));
  assert.notEqual(netOf('2001:db8::5'), netOf('2001:db8:1::5'));
});

test('the callout relay still refuses unknown paths', async () => {
  const { app } = await boot();
  const port = app.server.address().port;
  await assert.rejects(new Promise((ok, no) => { const w = new WebSocket(`ws://127.0.0.1:${port}/nope`); w.on('open', ok); w.on('error', no); }));
  app.server.close();
});
