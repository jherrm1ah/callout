'use strict';
const test = require('node:test'), assert = require('node:assert');
const G = require('../shared/ghost.js');
function lap(map, secs, name) { const L = G.TRACKS[map].len, n = Math.round(secs * G.HZ), r = L / 2 / Math.PI, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return G.encode({ map, ms: Math.round(n / G.HZ * 1000), car: 'concept', name, pts }); }
const id = (c) => c.repeat(24);

test('the weekly board keeps each driver\'s best lap, in order', async () => {
  const { spawn } = require('child_process'), port = 4700 + process.pid % 200, env = Object.assign({}, process.env, { PORT: port }); delete env.REDIS_URL; delete env.KV_URL;
  const p = spawn(process.execPath, [require('path').join(__dirname, '../server/server.js')], { env, stdio: 'ignore' }), url = `http://127.0.0.1:${port}/api/weekly`;
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(url, { headers: { 'x-player': id('a') } }); break; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
    const get = (who) => fetch(url, { headers: { 'x-player': id(who) } }).then((r) => r.json()), put = (who, g) => fetch(url, { method: 'POST', headers: { 'x-player': id(who), 'content-type': 'application/json' }, body: JSON.stringify({ ghost: g }) });
    const w = await get('a'), L = G.TRACKS[w.map].len; assert.deepEqual(w.top, []); assert.equal(w.shared, false);
    assert.equal((await put('a', lap(w.map, L / 45, 'ACE'))).status, 200); assert.equal((await put('b', lap(w.map, L / 50, 'BEE'))).status, 200);
    await put('b', lap(w.map, L / 40, 'BEE'));                                     // slower: the best one stays
    const v = await get('a'); assert.deepEqual(v.top.map((r) => [r.place, r.name, !!r.me]), [[1, 'BEE', false], [2, 'ACE', true]]); assert.equal(v.drivers, 2);
    assert.equal(G.decode(v.ghost).name, 'BEE'); assert.ok(!JSON.stringify(v).includes(id('b')), 'nobody else\'s id is sent');
    for (const bad of ['nope', lap((w.map + 1) % 6, 60, 'X'), 5, null]) assert.ok((await put('c', bad)).status >= 400);
    assert.ok((await fetch(url, { method: 'POST', body: '{}' })).status >= 400); assert.equal((await get('a')).drivers, 2);
  } finally { p.kill(); }
});
