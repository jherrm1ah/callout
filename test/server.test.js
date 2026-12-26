// End-to-end tests of the Callout server against mock Twilio and Claude APIs. Run: npm test
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const WebSocket = require('ws');
const Anthropic = require('@anthropic-ai/sdk');
const { signature } = require('../server/twilio');
const config = require('../server/config');
const { MemoryStore } = require('../server/store');
const { createApp } = require('../server/app');
const auth = require('../server/auth');
const R = require('../shared/rivals');

// ---- mock Twilio (REST + Verify) ----------------------------------------------------
const twilio = { calls: [], verifications: [] };
const mockTwilio = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const p = new URLSearchParams(b), out = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url.endsWith('/Calls.json')) {
      twilio.calls.push({ url: req.url, auth: req.headers.authorization, to: p.get('To'), from: p.get('From'), voiceUrl: p.get('Url'), events: p.getAll('StatusCallbackEvent'),
        timeLimit: p.get('TimeLimit'), amd: p.get('MachineDetection') });
      return p.get('To') === '+15550000666' ? out(400, { message: 'unverified number' }) : out(201, { sid: 'CA' + twilio.calls.length });
    }
    if (req.url.endsWith('/Verifications')) { twilio.verifications.push(p.get('To')); return out(201, { status: 'pending' }); }
    if (req.url.endsWith('/VerificationCheck')) return p.get('Code') === '123456' ? out(200, { status: 'approved' }) : out(200, { status: 'pending' });
    out(404, {});
  });
});

// ---- mock Claude Messages API (streams SSE) --------------------------------------------
const claude = { requests: [], replies: [] };
const mockClaude = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    claude.requests.push({ url: req.url, headers: req.headers, body: JSON.parse(b) });
    const r = claude.replies.shift() || { text: 'Well?' };
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify(Object.assign({ type }, data))}\n\n`);
    ev('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
    let i = 0;
    if (r.text) {
      ev('content_block_start', { index: i, content_block: { type: 'text', text: '' } });
      for (const w of r.text.match(/\S+\s*/g)) ev('content_block_delta', { index: i, delta: { type: 'text_delta', text: w } });
      ev('content_block_stop', { index: i++ });
    }
    if (r.choice) {
      ev('content_block_start', { index: i, content_block: { type: 'tool_use', id: 'toolu_1', name: 'player_committed', input: {} } });
      ev('content_block_delta', { index: i, delta: { type: 'input_json_delta', partial_json: JSON.stringify({ choice: r.choice }) } });
      ev('content_block_stop', { index: i++ });
    }
    ev('message_delta', { delta: { stop_reason: r.stop ? r.stop : r.refusal ? 'refusal' : r.choice ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 5 } });
    ev('message_stop', {});
    res.end();
  });
});

let base, app;
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));

test.before(async () => {
  const twBase = await listen(mockTwilio), clBase = await listen(mockClaude);
  const cfg = config.load({ TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'secret', TWILIO_FROM_NUMBER: '+15550001111',
    TWILIO_API_BASE: twBase, TWILIO_VERIFY_BASE: twBase, TWILIO_VERIFY_SERVICE_SID: 'VAtest', SESSION_SECRET: 's3cret',
    CALL_ENGINE: 'live', COOLDOWN_SECONDS: '0', RIVAL_MAX_SECONDS: '30', METRICS_TOKEN: 'mtok' });
  app = createApp({ cfg, store: new MemoryStore(), makeClient: () => new Anthropic({ apiKey: 'test', baseURL: clBase, maxRetries: 0 }),
    log: { info() {}, warn() {}, error() {} } });
  base = await listen(app.server);
});
test.after(() => { app.server.closeAllConnections(); app.server.close(); app.store.close(); mockTwilio.close(); mockClaude.close(); });

const post = (path, body, token) => fetch(base + path, { method: 'POST',
  headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) });
async function hook(path, params, { sign = true } = {}) {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (sign) headers['X-Twilio-Signature'] = signature('secret', base + path, params);
  return fetch(base + path, { method: 'POST', headers, body: new URLSearchParams(params) });
}
const view = async id => (await fetch(base + '/api/callout/' + id)).json();
async function signIn(phone) {
  assert.strictEqual((await post('/api/verify/start', { phone })).status, 200);
  const r = await post('/api/verify/check', { phone, code: '123456' });
  assert.strictEqual(r.status, 200);
  return (await r.json()).token;
}

/** Play Twilio's side of a ConversationRelay session. */
function relay(id, key) {
  const url = base.replace('http', 'ws') + `/relay?id=${id}&k=${key || auth.relayKey('s3cret', id)}`;
  const ws = new WebSocket(url), got = [];
  const waitFor = pred => new Promise((ok, fail) => {
    const t = setTimeout(() => fail(new Error('timeout; got ' + JSON.stringify(got))), 5000);
    const check = () => { const m = got.find(pred); if (m) { clearTimeout(t); ok(m); } else setTimeout(check, 10); };
    check();
  });
  ws.on('message', d => got.push(JSON.parse(d)));
  const opened = new Promise((ok, fail) => { ws.on('open', ok); ws.on('error', fail); ws.on('unexpected-response', (q, r) => fail(new Error('HTTP ' + r.statusCode))); });
  return { ws, got, waitFor, opened, send: m => ws.send(JSON.stringify(m)),
    spoken: () => got.filter(m => m.type === 'text').map(m => m.token).join('') };
}

test('config reports mode, engine and verification', async () => {
  assert.deepStrictEqual(await (await fetch(base + '/api/config')).json(), { mode: 'twilio', engine: 'live', verify: true });
  assert.deepStrictEqual(await (await fetch(base + '/healthz')).json(), { ok: true });
});

test('a callout needs a verified number; the number comes from the token, not the request', async () => {
  assert.strictEqual((await post('/api/callout', { phone: '+15551230001' })).status, 401);
  assert.strictEqual((await post('/api/verify/check', { phone: '+15551230001', code: '000000' })).status, 401);
  const token = await signIn('+15551230001');
  const r = await post('/api/callout', { phone: '+19998887777', rival: 'COLE' }, token);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(twilio.calls.at(-1).to, '+15551230001');
});

test('forgetting a number revokes its token', async () => {
  const token = await signIn('+15551230009');
  assert.strictEqual((await post('/api/forget', {}, token)).status, 200);
  assert.strictEqual((await post('/api/callout', {}, token)).status, 401);
  const again = await signIn('+15551230009');
  assert.strictEqual((await post('/api/callout', {}, again)).status, 200);
  assert.strictEqual((await post('/api/callout', {}, token)).status, 401, 'verifying again does not bring the old token back');
});

test('the whole server sends only so many codes an hour, whatever the number or address', async () => {
  const cfg = Object.assign({}, app.cfg, { maxVerifyTotalPerHour: 2 }), a = createApp({ cfg, store: new MemoryStore(), log: { info() {}, warn() {}, error() {} } }), at = await listen(a.server), sent = twilio.verifications.length;
  try {
    const ask = async (n) => (await fetch(at + '/api/verify/start', { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.' + n }, body: JSON.stringify({ phone: '+1555777000' + n }) })).status;
    assert.deepStrictEqual([await ask(1), await ask(2), await ask(3)], [200, 200, 429]);
    assert.strictEqual(twilio.verifications.length, sent + 2);
  } finally { a.server.closeAllConnections(); a.server.close(); a.store.close(); }
});

test('live call: ConversationRelay TwiML, a conversation with the rival, then the decision', async () => {
  const token = await signIn('+15551230002');
  const v = await (await post('/api/callout', { rival: 'BRANDT', context: 'behind' }, token)).json();
  assert.strictEqual(v.engine, 'live');
  assert.ok(v.gameKey);
  const rec = await app.callouts.get(v.id);

  const tw = await (await hook(`/twilio/voice?id=${v.id}`, { CallStatus: 'in-progress' })).text();
  assert.match(tw, /<Connect action="\/twilio\/relay-done\?id=/);
  assert.match(tw, /<ConversationRelay url="ws:\/\/127\.0\.0\.1:\d+\/relay\?id=[\w-]+&amp;k=[\w-]+"/);
  assert.match(tw, /ttsProvider="ElevenLabs" voice="pNInz6obpgDQGcFmaJgB"/);
  assert.ok(tw.includes(`welcomeGreeting="It&apos;s Elias Brandt. ${rec.line.replace(/'/g, '&apos;')}"`));

  // the game reports the race while the call is on
  assert.strictEqual((await post(`/api/callout/${v.id}/race`, { key: 'nope', race: {} })).status, 404);
  assert.strictEqual((await post(`/api/callout/${v.id}/race`, { key: v.gameKey,
    race: { place: 4, rivalPlace: 3, gap: 38.4, lap: 1, laps: 2, speed: 212, nitro: .4 } })).status, 204);

  const s = relay(v.id); await s.opened;
  s.send({ type: 'setup', callSid: 'CA9', sessionId: 'VX1', customParameters: {} });
  await new Promise(r => setTimeout(r, 50));
  assert.strictEqual((await view(v.id)).status, 'talking');

  claude.replies.push({ text: "My model gives you a 2.4 percent chance. Pull over." });
  s.send({ type: 'prompt', voicePrompt: 'What makes you so sure?', lang: 'en-US', last: true });
  await s.waitFor(m => m.type === 'text' && m.last === true);
  assert.strictEqual(s.spoken(), 'My model gives you a 2.4 percent chance. Pull over.');

  const req = claude.requests.at(-1);
  assert.strictEqual(req.body.model, 'claude-opus-5-6');
  assert.strictEqual(req.body.stream, true);
  assert.strictEqual(req.body.fallbacks, 'default');
  assert.match(req.headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.deepStrictEqual(req.body.output_config, { effort: 'low' });
  assert.strictEqual(req.body.tools[0].name, 'player_committed');
  assert.match(req.body.system, rec.bluff ? /You are BLUFFING/ : /You are TELLING THE TRUTH/);
  const msgs = req.body.messages;
  assert.deepStrictEqual(msgs[0], { role: 'user', content: 'What makes you so sure?' });
  assert.strictEqual(msgs[1].role, 'system');
  assert.match(msgs[1].content, /You are P3, the player is P4, you are 38 metres ahead of them, lap 1 of 2, their speed 212 km\/h, their nitro 40 percent/);

  // the player commits in a longer sentence: the model records it with the tool
  claude.replies.push({ choice: 'bluff' });
  s.send({ type: 'prompt', voicePrompt: "I think you're making all of that up, buddy", lang: 'en-US', last: true });
  const end = await s.waitFor(m => m.type === 'end');
  assert.deepStrictEqual(JSON.parse(end.handoffData), { id: v.id, choice: 'bluff' });
  const expected = rec.bluff ? 'busted' : 'burned';
  assert.ok(s.spoken().endsWith(R.OUTCOMES[expected].reply));
  // the second request carries the first turn back, including the assistant content
  const second = claude.requests.at(-1).body.messages;
  assert.deepStrictEqual(second.map(m => m.role), ['user', 'system', 'assistant', 'user', 'system']);

  const done = await view(v.id);
  assert.deepStrictEqual([done.status, done.outcome.key, done.bluff], ['resolved', expected, rec.bluff]);
  assert.deepStrictEqual(done.transcript.map(t => t.who), ['rival', 'player', 'rival', 'player', 'rival']);
  s.ws.close();
});

test('live call: a short, clear answer is decided without asking the model', async () => {
  const token = await signIn('+15551230003');
  const v = await (await post('/api/callout', {}, token)).json();
  const before = claude.requests.length;
  const s = relay(v.id); await s.opened;
  s.send({ type: 'setup', callSid: 'CA10' });
  s.send({ type: 'prompt', voicePrompt: 'Bring it on!', last: true });
  await s.waitFor(m => m.type === 'end');
  assert.strictEqual(claude.requests.length, before);
  assert.strictEqual((await view(v.id)).choice, 'accept');
  s.ws.close();
});

test('live call: keypad, and "yeah right" goes to the model rather than counting as yes', async () => {
  const token = await signIn('+15551230004');
  const v = await (await post('/api/callout', {}, token)).json();
  const s = relay(v.id); await s.opened;
  s.send({ type: 'setup', callSid: 'CA11' });
  claude.replies.push({ text: 'Laugh all you want.' });
  s.send({ type: 'prompt', voicePrompt: 'yeah right', last: true });
  await s.waitFor(m => m.type === 'text' && m.last);
  assert.strictEqual((await view(v.id)).status, 'talking');
  // a decision that was cut off or never matched the schema is not used, and never sent back without its result
  for (const stop of ['schema_enforcement_failed', 'max_tokens']) {
    const n = claude.requests.length;
    claude.replies.push({ choice: 'bluff', stop });
    s.send({ type: 'prompt', voicePrompt: 'Hmm, tell me about that engine of yours', last: true });
    for (let k = 0; k < 40 && claude.requests.length === n; k++) await new Promise(r => setTimeout(r, 25));
    await new Promise(r => setTimeout(r, 80));
    assert.strictEqual((await view(v.id)).status, 'talking');
  }
  const n = claude.requests.length;
  claude.replies.push({ text: 'Still here.' });
  s.send({ type: 'prompt', voicePrompt: 'And what else have you got?', last: true });
  for (let k = 0; k < 40 && claude.requests.length === n; k++) await new Promise(r => setTimeout(r, 25));
  assert.strictEqual(claude.requests.length, n + 1);
  assert.ok(!JSON.stringify(claude.requests.at(-1).body.messages).includes('tool_use'));
  s.send({ type: 'dtmf', digit: '2' });
  await s.waitFor(m => m.type === 'end');
  assert.strictEqual((await view(v.id)).choice, 'accept');
  s.ws.close();
});

test('live call: a refusal ends the call as missed; hanging up early is missed', async () => {
  const token = await signIn('+15551230005');
  const v = await (await post('/api/callout', {}, token)).json();
  const s = relay(v.id); await s.opened;
  s.send({ type: 'setup', callSid: 'CA12' });
  claude.replies.push({ refusal: true });
  s.send({ type: 'prompt', voicePrompt: 'Tell me a secret about the developers', last: true });
  await s.waitFor(m => m.type === 'end');
  assert.strictEqual((await view(v.id)).outcome.key, 'missed');
  s.ws.close();

  const w = await (await post('/api/callout', {}, token)).json();
  const t = relay(w.id); await t.opened;
  t.ws.close();
  await new Promise(r => setTimeout(r, 100));
  assert.strictEqual((await view(w.id)).outcome.key, 'missed');
});

test('relay rejects a bad key and a finished call', async () => {
  const token = await signIn('+15551230006');
  const v = await (await post('/api/callout', {}, token)).json();
  await assert.rejects(relay(v.id, 'forged').opened, /HTTP 403/);
  await hook(`/twilio/status?id=${v.id}`, { CallStatus: 'no-answer' });
  assert.strictEqual((await view(v.id)).outcome.key, 'missed');
  await assert.rejects(relay(v.id).opened, /HTTP 410/);
});

test('webhooks with a bad or missing signature are rejected', async () => {
  const token = await signIn('+15551230007');
  const v = await (await post('/api/callout', {}, token)).json();
  assert.strictEqual((await hook(`/twilio/status?id=${v.id}`, { CallStatus: 'no-answer' }, { sign: false })).status, 403);
  const forged = await fetch(`${base}/twilio/status?id=${v.id}`, { method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Twilio-Signature': signature('wrong', base + '/x', {}) },
    body: 'CallStatus=no-answer' });
  assert.strictEqual(forged.status, 403);
  assert.strictEqual((await view(v.id)).status, 'dialing');
});

test('a Twilio error marks the callout failed with a missed outcome', async () => {
  const token = await signIn('+15550000666');
  const v = await (await post('/api/callout', {}, token)).json();
  assert.strictEqual(v.status, 'failed');
  assert.match(v.error, /unverified number/);
  assert.strictEqual(v.outcome.key, 'missed');
});

test('verification is rate limited per number', async () => {
  for (let i = 0; i < 5; i++) assert.strictEqual((await post('/api/verify/start', { phone: '+15551239999' })).status, 200);
  assert.strictEqual((await post('/api/verify/start', { phone: '+15551239999' })).status, 429);
  assert.strictEqual((await post('/api/verify/start', { phone: '12345' })).status, 400);
});

// ---- scripted engine (no Claude): <Say> + <Gather> -----------------------------------------
test('scripted call: claim, call the bluff, outcome reaches the game', async () => {
  const twBase = `http://127.0.0.1:${mockTwilio.address().port}`;
  const cfg = config.load({ TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'secret', TWILIO_FROM_NUMBER: '+15550001111',
    TWILIO_API_BASE: twBase, SESSION_SECRET: 'x', COOLDOWN_SECONDS: '0', ALLOWED_NUMBERS: '+15551230001' });
  const a = createApp({ cfg, store: new MemoryStore(), log: { info() {}, warn() {}, error() {} } });
  const b = await listen(a.server);
  try {
    assert.deepStrictEqual(await (await fetch(b + '/api/config')).json(), { mode: 'twilio', engine: 'scripted', verify: false });
    assert.strictEqual((await fetch(b + '/api/callout', { method: 'POST', body: JSON.stringify({ phone: '+447700900123' }) })).status, 403);
    const v = await (await fetch(b + '/api/callout', { method: 'POST', body: JSON.stringify({ phone: '+15551230001', rival: 'COLE' }) })).json();
    assert.strictEqual(v.bluff, undefined, 'the game must not learn the answer early');
    const call = twilio.calls.at(-1);
    assert.strictEqual(call.auth, 'Basic ' + Buffer.from('ACtest:secret').toString('base64'));
    assert.deepStrictEqual(call.events, ['initiated', 'ringing', 'answered', 'completed']);
    const h = (path, params) => fetch(b + path, { method: 'POST', body: new URLSearchParams(params),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Twilio-Signature': signature('secret', b + path, params) } });
    const tw = await (await h(`/twilio/voice?id=${v.id}`, {})).text();
    assert.match(tw, /<Say voice="Polly\.Olivia-Neural">It&apos;s Sienna Cole\./);
    assert.match(tw, /<Gather input="speech dtmf"/);
    const again = await (await h(`/twilio/answer?id=${v.id}&try=1`, {})).text();
    assert.match(again, /Didn&apos;t catch that/);
    const out = await (await h(`/twilio/answer?id=${v.id}&try=2`, { SpeechResult: "You're bluffing!" })).text();
    const rec = await a.callouts.get(v.id), expected = rec.bluff ? 'busted' : 'burned';
    assert.ok(out.includes(R.OUTCOMES[expected].reply.replace(/'/g, '&apos;')));
    await h(`/twilio/status?id=${v.id}`, { CallStatus: 'completed' });
    const done = await (await fetch(`${b}/api/callout/${v.id}`)).json();
    assert.deepStrictEqual([done.status, done.outcome.key, done.heard], ['resolved', expected, "You're bluffing!"]);
  } finally { a.server.closeAllConnections(); a.server.close(); a.store.close(); }
});

test('tokens: signed, expiring, and bound to the secret', () => {
  const t = auth.issuePlayer('k', '+15551234567', 1000);
  assert.deepStrictEqual(auth.readPlayer('k', t, 2000), { phone: '+15551234567', iat: 1000 });
  assert.strictEqual(auth.readPlayer('other', t, 2000), null);
  assert.strictEqual(auth.readPlayer('k', t.replace(/^./, 'x'), 2000), null);
  assert.strictEqual(auth.readPlayer('k', t, 1000 + 91 * 24 * 3600e3), null);
});

test('parseChoice', () => {
  const cases = [["You're bluffing", 'bluff'], ['liar', 'bluff'], ['Bring it on', 'accept'], ["you're on", 'accept'],
    ["let's go", 'accept'], ['hmm', 'none'], ['', 'none'], ['No way, prove it', 'bluff']];
  for (const [s, want] of cases) assert.strictEqual(R.parseChoice(s), want, s);
  assert.strictEqual(R.parseChoice('', '1'), 'bluff');
  assert.strictEqual(R.parseChoice('bring it', '1'), 'bluff', 'keypad wins over speech');
});

test('every rival has lines for every case, and bluffs carry their tell', () => {
  const tells = { MERCER: /honestly/i, BRANDT: /\d\.\d|\bpercent\b/i, COLE: /\bha\b/i, HARLOW: /\b([\w' ]+?)[.!?]\s+\1\b/i, ROURKE: /engineer/i, KANE: /\?/ };
  for (const [name, r] of Object.entries(R.RIVALS)) for (const ctx of ['ahead', 'behind']) {
    assert.ok(r.honest[ctx].length && r.bluff[ctx].length, name + ctx);
    for (const l of r.bluff[ctx]) assert.match(l, tells[name], `${name} bluff missing tell: ${l}`);
    for (const l of r.honest[ctx]) assert.doesNotMatch(l, tells[name], `${name} honest line has the tell: ${l}`);
  }
});

// ---- memory, voicemail, page delivery, metrics ------------------------------------------
async function quickCall(token, say = 'Bring it on!', body = {}) {
  const v = await (await post('/api/callout', body, token)).json();
  const s = relay(v.id); await s.opened;
  s.send({ type: 'setup', callSid: 'CAq' });
  s.send({ type: 'prompt', voicePrompt: say, last: true });
  await s.waitFor(m => m.type === 'end');
  s.ws.close();
  return view(v.id);
}

test('rivals remember the player: record, memory in the prompt, final-lap call, and forgetting clears it', async () => {
  const token = await signIn('+15551230020');
  const first = await quickCall(token, 'You are bluffing', { rival: 'COLE' });
  await quickCall(token, 'Bring it on!', { rival: 'ROURKE' });
  const me = await (await fetch(base + '/api/me', { headers: { Authorization: 'Bearer ' + token } })).json();
  assert.strictEqual(me.record.COLE.calls, 1);
  assert.strictEqual(me.record.ROURKE.calls, 1);
  assert.strictEqual(me.record.COLE.right, first.outcome.key === 'busted' ? 1 : 0);

  // a second call from COLE on the final lap knows the history
  const v = await (await post('/api/callout', { rival: 'COLE', round: 2, prev: 'busted' }, token)).json();
  const s = relay(v.id); await s.opened;
  s.send({ type: 'setup', callSid: 'CAm' });
  claude.replies.push({ text: 'Not this time.' });
  s.send({ type: 'prompt', voicePrompt: 'what do you want', last: true });
  await s.waitFor(m => m.type === 'text' && m.last);
  const sys = claude.requests.at(-1).body.system;
  assert.match(sys, /Your earlier calls with this player/);
  assert.match(sys, /second call of this race/);
  assert.match(sys, /called your bluff and was right/);
  assert.match(sys, /against other drivers they read \d of 1/);
  s.send({ type: 'dtmf', digit: '1' }); await s.waitFor(m => m.type === 'end'); s.ws.close();

  assert.strictEqual((await post('/api/forget', {}, token)).status, 200);
  const token2 = await signIn('+15551230020');
  const me2 = await (await fetch(base + '/api/me', { headers: { Authorization: 'Bearer ' + token2 } })).json();
  assert.deepStrictEqual(me2.record, {});
});

test('rivals adapt their bluff rate to how the player answers', () => {
  const many = c => Array.from({ length: 10 }, () => ({ choice: c }));
  assert.strictEqual(R.bluffRate([]), 0.5);
  assert.strictEqual(R.bluffRate(many('bluff')), 0.3);     // always calls bluff: rivals tell the truth more
  assert.strictEqual(R.bluffRate(many('accept')), 0.7);    // always accepts: rivals bluff more
  assert.strictEqual(R.bluffRate(many('none')), 0.5);      // no answers: no adjustment
  let n = 0; for (let i = 0; i < 2000; i++) n += R.makeCallout('HARLOW', 'ahead', Math.random, 0.3).bluff;
  assert.ok(n > 480 && n < 720, 'bluffs about 30% of the time: ' + n);
});

test('arena trash talk: every rival has wrecked and revenge lines, bluffs keep the tell', () => {
  const tells = { MERCER: /honestly/i, BRANDT: /\d|point/i, COLE: /^ha/i, HARLOW: /\b([\w ]{3,}?)[.!] \1\b/i, ROURKE: /engineer/i, KANE: /\?/ };
  for (const name of Object.keys(R.RIVALS)) for (const ctx of R.ARENA_CONTEXTS) {
    const lies = R.ARENA[name].bluff[ctx], truths = R.ARENA[name].honest[ctx];
    assert.ok(lies.length && truths.length, name + ' ' + ctx);
    for (const l of lies) assert.match(l, tells[name], `${name} bluff keeps the tell: ${l}`);
    for (const l of truths) assert.doesNotMatch(l, name === 'HARLOW' ? /^$/ : tells[name], `${name} honest line has no tell: ${l}`);
  }
  const c = R.makeCallout('ROURKE', 'wrecked', () => 0, 0.5);
  assert.strictEqual(c.arena, true); assert.strictEqual(c.context, 'wrecked'); assert.strictEqual(c.bluff, true);
  assert.match(c.line, /engineer/); assert.match(c.intro, /wreck/);
  assert.strictEqual(R.makeCallout('ROURKE', 'ahead', () => .99).arena, false);
  for (const k of Object.keys(R.OUTCOMES)) assert.ok(R.ARENA_TEXT[k], 'arena text for ' + k);
});

test('an arena callout rings the phone with an arena line', async () => {
  const token = await signIn('+15551230031');
  const v = await (await post('/api/callout', { rival: 'COLE', context: 'revenge' }, token)).json();
  assert.ok(v.id);
  const all = [...Object.values(R.ARENA.COLE.honest.revenge), ...Object.values(R.ARENA.COLE.bluff.revenge)];
  const xml = await (await hook(`/twilio/voice?id=${v.id}`, { CallStatus: 'in-progress' })).text();
  assert.ok(all.some((l) => xml.includes(l.replace(/'/g, '&apos;')) || xml.includes(l)), 'speaks an arena line: ' + xml.slice(0, 300));
});

test('garage challenge: jibes cover every car in the game, claims keep the tells, answers set the stakes', () => {
  const tells = { MERCER: /honestly/i, BRANDT: /\d|point/i, COLE: /\bha\b/i, HARLOW: /\b([\w' ]{3,}?)[.!] \1\b/i, ROURKE: /engineer/i, KANE: /\?/ };
  const html = require('fs').readFileSync(require('path').join(__dirname, '../game/src/index.html'), 'utf8');
  const list = html.slice(html.indexOf('var CARS=['), html.indexOf('CARS.sort('));
  const cars = [...list.matchAll(/\{id:'(\w+)'/g)].map(m => m[1]);
  assert.ok(cars.length >= 12);
  assert.deepStrictEqual(Object.keys(R.CAR_JIBES).sort(), cars.slice().sort());
  const jibes = [...R.ANY_JIBE, ...Object.values(R.CAR_JIBES).flatMap(c => c.jibes)].map(j => j.replace(/B8/g, 'B'));
  for (const name of Object.keys(R.RIVALS)) {
    const g = R.GARAGE[name];
    for (const l of g.bluff) assert.match(l, tells[name], `${name} bluff keeps the tell: ${l}`);
    for (const l of g.honest) assert.doesNotMatch(l, tells[name], `${name} honest line has no tell: ${l}`);
    if (!R.RIVALS[name].boss) for (const j of jibes) assert.doesNotMatch(j, tells[name], `${name}'s tell must not be in a jibe: ${j}`);
  }
  const c = R.makeCallout('COLE', 'garage', () => 0, .5, { car: 'mantis', grudge: 'won' });
  assert.ok(c.garage && c.bluff && !c.arena); assert.strictEqual(c.carName, 'Mantis');
  assert.match(c.line, /Mantis/); assert.match(c.intro, /last duel/);
  const odd = R.makeCallout('COLE', 'garage', () => 0, .5, { car: '__proto__', grudge: 'x' });   // junk from the network
  assert.strictEqual(odd.car, undefined); assert.strictEqual(odd.intro, "It's Sienna Cole."); assert.ok(odd.line);
  for (const [bluff, choice, key] of [[true, 'bluff', 'busted'], [false, 'bluff', 'burned'], [true, 'accept', 'fooled'], [false, 'accept', 'duel']]) {
    const o = R.resolve(bluff, choice, 'garage');
    assert.strictEqual(o.key, key); assert.ok(o.stakes.win > 0); assert.strictEqual(o.nitro, null); assert.strictEqual(o.reply, R.GARAGE_REPLY[key]);
  }
  assert.strictEqual(R.resolve(true, 'none', 'garage').stakes, null);
  assert.strictEqual(R.resolve(true, 'bluff').nitro, 'full');                                     // race calls are unchanged
});

test('a garage challenge rings the phone, talks about the picked car, and returns the stakes', async () => {
  const token = await signIn('+15551230032');
  const v = await (await post('/api/callout', { rival: 'ROURKE', context: 'garage', car: 'brute', grudge: 'lost' }, token)).json();
  const xml = await (await hook(`/twilio/voice?id=${v.id}`, { CallStatus: 'in-progress' })).text();
  assert.match(xml, /beat you last time/); assert.match(xml, /Brute/);
  const rec = await app.callouts.get(v.id);
  const { systemPrompt, raceLine } = require('../server/rival');
  assert.match(systemPrompt(rec), /in their garage and just picked the Brute/);
  assert.match(systemPrompt(rec), /You drive the B8 Zero/);
  assert.match(raceLine(rec, undefined, Date.now()), /still in the garage with the Brute/);
  const done = await app.callouts.finish(v.id, 'accept', 'bring it');
  assert.strictEqual(done.outcome.reply, R.GARAGE_REPLY[done.outcome.key]);
  assert.ok((await view(v.id)).outcome.stakes.win > 0);
});

test('calls carry a time limit and voicemail detection; voicemail is hung up on', async () => {
  const token = await signIn('+15551230021');
  const v = await (await post('/api/callout', {}, token)).json();
  const call = twilio.calls.at(-1);
  assert.strictEqual(call.amd, 'Enable');
  assert.strictEqual(call.timeLimit, '60');                // RIVAL_MAX_SECONDS 30 + 30
  const r = await hook('/twilio/voice?id=' + v.id, { CallSid: 'CA1', AnsweredBy: 'machine_start' });
  assert.match(await r.text(), /<Hangup\/>/);
  assert.strictEqual((await view(v.id)).status, 'missed');
});

test('the page is gzipped with an ETag, and /metrics needs its token', async () => {
  const r = await fetch(base + '/', { headers: { 'Accept-Encoding': 'gzip' } });
  // fetch decodes gzip itself; the headers show what was sent
  if (r.status === 200) {
    assert.strictEqual(r.headers.get('content-encoding'), 'gzip');
    const etag = r.headers.get('etag'); await r.arrayBuffer();
    assert.strictEqual((await fetch(base + '/', { headers: { 'If-None-Match': etag } })).status, 304);
  } else assert.strictEqual(r.status, 500);              // dist/ not built in this checkout
  assert.strictEqual((await fetch(base + '/metrics')).status, 404);
  const m = await (await fetch(base + '/metrics', { headers: { Authorization: 'Bearer mtok' } })).text();
  assert.match(m, /callout_calls_started\{engine="live"\} \d+/);
  assert.match(m, /callout_outcomes\{engine="live",outcome="\w+"\} \d+/);
  assert.match(m, /callout_voicemail 1/);
});
