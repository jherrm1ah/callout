// End-to-end tests of the Callout server against a mock Twilio REST API. Run: npm test
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { signature } = require('../server/twilio');
const R = require('../shared/rivals');

const placed = [];
const mock = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const p = new URLSearchParams(b);
    placed.push({ url: req.url, auth: req.headers.authorization, to: p.get('To'), from: p.get('From'), voiceUrl: p.get('Url'),
      events: p.getAll('StatusCallbackEvent') });
    if (p.get('To') === '+15550000666') { res.writeHead(400); return res.end('{"message":"unverified number"}'); }
    res.writeHead(201, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ sid: 'CA' + placed.length }));
  });
});

let base, srv;
test.before(async () => {
  await new Promise(r => mock.listen(0, r));
  Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'secret', TWILIO_FROM_NUMBER: '+15550001111',
    TWILIO_API_BASE: `http://127.0.0.1:${mock.address().port}`, COOLDOWN_SECONDS: '0',
    ALLOWED_NUMBERS: '+15551230001,+15551230002,+15551230003,+15551230004,+15550000666' });
  srv = require('../server/server');
  await new Promise(r => srv.server.listen(0, r));
  base = `http://127.0.0.1:${srv.server.address().port}`;
});
test.after(() => { srv.server.close(); mock.close(); });

const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function hook(path, params, { sign = true } = {}) {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (sign) headers['X-Twilio-Signature'] = signature('secret', base + path, params);
  return fetch(base + path, { method: 'POST', headers, body: new URLSearchParams(params) });
}
const view = async id => (await fetch(base + '/api/callout/' + id)).json();

test('config reports twilio mode', async () => {
  assert.deepStrictEqual(await (await fetch(base + '/api/config')).json(), { mode: 'twilio' });
});

test('full call: claim, call the bluff, outcome reaches the game', async () => {
  const r = await post('/api/callout', { phone: '+15551230001', rival: 'KADA', context: 'behind' });
  const v = await r.json();
  assert.strictEqual(r.status, 200);
  assert.strictEqual(v.status, 'dialing');
  assert.strictEqual(v.bluff, undefined, 'the game must not learn the answer early');
  const call = placed.at(-1);
  assert.strictEqual(call.url, '/2010-04-01/Accounts/ACtest/Calls.json');
  assert.strictEqual(call.auth, 'Basic ' + Buffer.from('ACtest:secret').toString('base64'));
  assert.deepStrictEqual([call.to, call.from], ['+15551230001', '+15550001111']);
  assert.deepStrictEqual(call.events, ['initiated', 'ringing', 'answered', 'completed']);

  await hook(`/twilio/status?id=${v.id}`, { CallStatus: 'ringing' });
  assert.strictEqual((await view(v.id)).status, 'ringing');

  const tw = await (await hook(`/twilio/voice?id=${v.id}`, { CallStatus: 'in-progress' })).text();
  const rec = srv.calls.get(v.id);
  assert.match(tw, /<Say voice="Polly\.Olivia-Neural">It&apos;s Kada\./);
  assert.match(tw, /<Gather input="speech dtmf"/);
  assert.ok(tw.includes(`action="/twilio/answer?id=${v.id}&amp;try=1"`));
  assert.strictEqual((await view(v.id)).line, rec.line);

  const out = await (await hook(`/twilio/answer?id=${v.id}&try=1`, { SpeechResult: "You're bluffing!" })).text();
  const expected = rec.bluff ? 'busted' : 'burned';
  assert.ok(out.includes(R.OUTCOMES[expected].reply.replace(/'/g, '&apos;')));
  assert.match(out, /<Hangup\/>/);
  const done = await view(v.id);
  assert.strictEqual(done.status, 'resolved');
  assert.strictEqual(done.outcome.key, expected);
  assert.strictEqual(done.bluff, rec.bluff);
  assert.strictEqual(done.heard, "You're bluffing!");

  // the hang-up status that follows must not overwrite the outcome
  await hook(`/twilio/status?id=${v.id}`, { CallStatus: 'completed' });
  assert.strictEqual((await view(v.id)).outcome.key, expected);
});

test('keypad 2 accepts; silence re-prompts once, then counts as missed', async () => {
  const v = await (await post('/api/callout', { phone: '+15551230002', rival: 'VOLT' })).json();
  await hook(`/twilio/voice?id=${v.id}`, {});
  await hook(`/twilio/answer?id=${v.id}&try=1`, { Digits: '2' });
  assert.strictEqual((await view(v.id)).outcome.key, srv.calls.get(v.id).bluff ? 'fooled' : 'duel');

  const w = await (await post('/api/callout', { phone: '+15551230003' })).json();
  const again = await (await hook(`/twilio/answer?id=${w.id}&try=1`, {})).text();
  assert.match(again, /Didn&apos;t catch that/);
  assert.ok(again.includes('try=2'));
  await hook(`/twilio/answer?id=${w.id}&try=2`, { SpeechResult: 'what' });
  const m = await view(w.id);
  assert.deepStrictEqual([m.status, m.outcome.key], ['missed', 'missed']);
});

test('unanswered call is missed', async () => {
  const v = await (await post('/api/callout', { phone: '+15551230004' })).json();
  await hook(`/twilio/status?id=${v.id}`, { CallStatus: 'no-answer' });
  assert.strictEqual((await view(v.id)).outcome.key, 'missed');
});

test('webhooks with a bad or missing signature are rejected', async () => {
  const v = await (await post('/api/callout', { phone: '+15551230001' })).json();
  assert.strictEqual((await hook(`/twilio/answer?id=${v.id}&try=1`, { Digits: '1' }, { sign: false })).status, 403);
  const forged = await fetch(`${base}/twilio/answer?id=${v.id}&try=1`, { method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Twilio-Signature': signature('wrong', base + '/x', {}) },
    body: 'Digits=1' });
  assert.strictEqual(forged.status, 403);
  assert.strictEqual((await view(v.id)).status, 'dialing');
});

test('phone validation and allow list', async () => {
  assert.strictEqual((await post('/api/callout', { phone: '555-1234' })).status, 400);
  assert.strictEqual((await post('/api/callout', { phone: '+447700900123' })).status, 403);
});

test('a Twilio error marks the callout failed with a missed outcome', async () => {
  const v = await (await post('/api/callout', { phone: '+15550000666' })).json();
  assert.strictEqual(v.status, 'failed');
  assert.match(v.error, /unverified number/);
  assert.strictEqual(v.outcome.key, 'missed');
});

test('parseChoice', () => {
  const cases = [["You're bluffing", 'bluff'], ['liar', 'bluff'], ['Bring it on', 'accept'], ["you're on", 'accept'],
    ["let's go", 'accept'], ['hmm', 'none'], ['', 'none'], ['No way, prove it', 'bluff']];
  for (const [s, want] of cases) assert.strictEqual(R.parseChoice(s), want, s);
  assert.strictEqual(R.parseChoice('', '1'), 'bluff');
  assert.strictEqual(R.parseChoice('bring it', '1'), 'bluff', 'keypad wins over speech');
});

test('every rival has lines for every case, and bluffs carry their tell', () => {
  const tells = { NEONDAY: /honestly/i, FRACTAL: /\d\.\d|\bpercent\b/i, KADA: /\bha\b/i, ORBIT: /\b([\w' ]+?)[.!?]\s+\1\b/i, VOLT: /engineer/i };
  for (const [name, r] of Object.entries(R.RIVALS)) for (const ctx of ['ahead', 'behind']) {
    assert.ok(r.honest[ctx].length && r.bluff[ctx].length, name + ctx);
    for (const l of r.bluff[ctx]) assert.match(l, tells[name], `${name} bluff missing tell: ${l}`);
    for (const l of r.honest[ctx]) assert.doesNotMatch(l, tells[name], `${name} honest line has the tell: ${l}`);
  }
});
