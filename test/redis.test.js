// Two server instances sharing one Redis: a call placed through one instance is answered,
// talked through and polled on the other. Skipped when redis-server is not installed.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { spawn, execSync } = require('child_process');
const WebSocket = require('ws');
const config = require('../server/config');
const { RedisStore } = require('../server/store');
const { createApp } = require('../server/app');
const { signature } = require('../server/twilio');
const auth = require('../server/auth');

let hasRedis = true;
try { execSync('command -v redis-server', { stdio: 'ignore' }); } catch { hasRedis = false; }

const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const quiet = { info() {}, warn() {}, error() {} };

test('two instances share calls, limits and revocations through Redis', { skip: !hasRedis && 'redis-server not installed' }, async () => {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const redis = spawn('redis-server', ['--port', String(port), '--save', '', '--appendonly', 'no'], { stdio: 'ignore' });
  const mock = http.createServer((req, res) => { req.resume(); req.on('end', () => {
    res.writeHead(201, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(req.url.endsWith('VerificationCheck') ? { status: 'approved' } : { sid: 'CA1', status: 'pending' }));
  }); });
  const apps = [];
  try {
    await new Promise(r => setTimeout(r, 300));
    const twBase = await listen(mock);
    const env = { TWILIO_ACCOUNT_SID: 'AC', TWILIO_AUTH_TOKEN: 'tok', TWILIO_FROM_NUMBER: '+15550001111', TWILIO_API_BASE: twBase,
      TWILIO_VERIFY_BASE: twBase, TWILIO_VERIFY_SERVICE_SID: 'VA', SESSION_SECRET: 'shared', CALL_ENGINE: 'live',
      COOLDOWN_SECONDS: '30', REDIS_URL: `redis://127.0.0.1:${port}` };
    for (let i = 0; i < 2; i++) {
      const cfg = config.load(env);
      const a = createApp({ cfg, store: new RedisStore(cfg.redisUrl), log: quiet });
      a.base = await listen(a.server); apps.push(a);
    }
    const [A, B] = apps;
    // Both instances must sign webhooks for the same public URL, as behind a load balancer.
    const post = (app, path, body, token) => fetch(app.base + path, { method: 'POST', body: JSON.stringify(body),
      headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}) });

    await post(A, '/api/verify/start', { phone: '+15551230001' });
    const { token } = await (await post(B, '/api/verify/check', { phone: '+15551230001', code: '123456' })).json();
    const v = await (await post(A, '/api/callout', { rival: 'HARLOW' }, token)).json();
    assert.strictEqual(v.status, 'dialing');

    // cooldown is shared: the other instance refuses a second call
    assert.strictEqual((await post(B, '/api/callout', {}, token)).status, 429);

    // Twilio's webhook lands on B
    const path = `/twilio/status?id=${v.id}`, params = { CallStatus: 'ringing' };
    const r = await fetch(B.base + path, { method: 'POST', body: new URLSearchParams(params),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Twilio-Signature': signature('tok', B.base + path, params) } });
    assert.strictEqual(r.status, 204);
    assert.strictEqual((await (await fetch(`${A.base}/api/callout/${v.id}`)).json()).status, 'ringing');

    // the voice relay connects to B; the player answers with the keypad
    const ws = new WebSocket(B.base.replace('http', 'ws') + `/relay?id=${v.id}&k=${auth.relayKey('shared', v.id)}`);
    await new Promise((ok, fail) => { ws.on('open', ok); ws.on('error', fail); });
    const ended = new Promise(ok => ws.on('message', d => { if (JSON.parse(d).type === 'end') ok(); }));
    ws.send(JSON.stringify({ type: 'setup', callSid: 'CA1' }));
    ws.send(JSON.stringify({ type: 'dtmf', digit: '1' }));
    await ended; ws.close();

    // the game, polling A, sees the outcome
    const done = await (await fetch(`${A.base}/api/callout/${v.id}`)).json();
    assert.strictEqual(done.status, 'resolved');
    assert.strictEqual(done.choice, 'bluff');
    assert.deepStrictEqual(done.transcript.map(t => t.who), ['rival', 'rival']);

    // the rival's memory of the call, written by B's relay, is read on A
    const me = await (await fetch(`${A.base}/api/me`, { headers: { Authorization: 'Bearer ' + token } })).json();
    assert.strictEqual(me.record.HARLOW.calls, 1);

    // a revocation on B applies on A
    assert.strictEqual((await post(B, '/api/forget', {}, token)).status, 200);
    assert.strictEqual((await post(A, '/api/callout', {}, token)).status, 401);

    // concurrent updates through both instances are not lost
    await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? A : B).callouts.addLine(v.id, 'player', 'line ' + i)));
    assert.strictEqual((await A.callouts.get(v.id)).transcript.length, 22);
  } finally {
    for (const a of apps) { a.server.closeAllConnections(); a.server.close(); await a.store.close(); }
    mock.close(); redis.kill();
  }
});
