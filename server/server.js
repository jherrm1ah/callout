// Callout server: serves the game and runs the rival phone calls over Twilio Voice.
// No dependencies. Node 18+.  Start with: npm start
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { twiml, validSignature, createCall } = require('./twilio');
const R = require('../shared/rivals');

// ---- config -------------------------------------------------------------
loadDotEnv(path.join(__dirname, '..', '.env'));
const env = process.env;
const CFG = {
  port: Number(env.PORT) || 3000,
  publicUrl: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
  accountSid: env.TWILIO_ACCOUNT_SID,
  authToken: env.TWILIO_AUTH_TOKEN,
  from: env.TWILIO_FROM_NUMBER,
  apiBase: (env.TWILIO_API_BASE || 'https://api.twilio.com').replace(/\/+$/, ''),
  allowed: (env.ALLOWED_NUMBERS || '').split(',').map(s => s.trim()).filter(Boolean),
  cooldownMs: num(env.COOLDOWN_SECONDS, 30) * 1000,
  maxPerHour: num(env.MAX_CALLS_PER_HOUR, 20),
  page: path.join(__dirname, '..', 'dist', 'index.html')
};
function num(v, dflt) { const n = Number(v); return v === undefined || v === '' || !Number.isFinite(n) ? dflt : n; }
const MODE = CFG.accountSid && CFG.authToken && CFG.from ? 'twilio' : 'browser';

function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

// ---- state ---------------------------------------------------------------
const calls = new Map();        // id -> callout record
const lastCallByPhone = new Map();
const recent = [];              // timestamps of placed calls, for the hourly cap
const TTL = 10 * 60 * 1000;
setInterval(() => { const t = Date.now(); for (const [id, c] of calls) if (t - c.created > TTL) calls.delete(id); }, 60000).unref();

const DONE = new Set(['resolved', 'missed', 'failed']);
function finish(c, choice, heard) {
  if (DONE.has(c.status)) return;
  c.choice = choice; c.heard = heard || '';
  c.outcome = R.resolve(c.bluff, choice);
  c.status = choice === 'none' ? 'missed' : 'resolved';
}
function publicView(c) {
  const talking = !['dialing', 'ringing'].includes(c.status);
  return { id: c.id, rival: c.rival, spoken: c.spoken, status: c.status, error: c.error,
    line: talking ? c.line : undefined, choice: c.choice, heard: c.heard, outcome: c.outcome,
    bluff: DONE.has(c.status) ? c.bluff : undefined };
}

// ---- http helpers ----------------------------------------------------------
function readBody(req, limit = 16 * 1024) {
  return new Promise((ok, fail) => {
    let s = '';
    req.on('data', d => { s += d; if (s.length > limit) { fail(new Error('body too large')); req.destroy(); } });
    req.on('end', () => ok(s)); req.on('error', fail);
  });
}
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
const xml = (res, body) => send(res, 200, body, 'text/xml');
function baseUrl(req) {
  if (CFG.publicUrl) return CFG.publicUrl;
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

// ---- routes ----------------------------------------------------------------
async function startCallout(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); } catch { return send(res, 400, { error: 'bad json' }); }
  if (MODE !== 'twilio') return send(res, 409, { error: 'Twilio is not configured on this server', mode: MODE });
  const phone = String(body.phone || '').replace(/[\s()-]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) return send(res, 400, { error: 'Phone must be in +15551234567 format' });
  if (CFG.allowed.length && !CFG.allowed.includes(phone)) return send(res, 403, { error: 'This number is not on the allowed list' });
  const now = Date.now();
  if (now - (lastCallByPhone.get(phone) || 0) < CFG.cooldownMs) return send(res, 429, { error: 'Your rival just called. Wait a moment.' });
  while (recent.length && now - recent[0] > 3600e3) recent.shift();
  if (recent.length >= CFG.maxPerHour) return send(res, 429, { error: 'Hourly call limit reached' });

  const c = Object.assign(R.makeCallout(body.rival, body.context), {
    id: crypto.randomBytes(9).toString('base64url'), phone, status: 'dialing', created: now });
  calls.set(c.id, c); lastCallByPhone.set(phone, now); recent.push(now);
  const base = baseUrl(req);
  try {
    const call = await createCall(CFG, { to: phone, url: `${base}/twilio/voice?id=${c.id}`,
      statusCallback: `${base}/twilio/status?id=${c.id}` });
    c.callSid = call.sid;
  } catch (e) {
    c.status = 'failed'; c.error = e.message; c.outcome = R.resolve(c.bluff, 'none');
    console.error('[callout] call failed:', e.message);
  }
  send(res, 200, publicView(c));
}

async function twilioHook(req, res, url) {
  const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
  if (!validSignature(CFG.authToken, baseUrl(req) + req.url, params, req.headers['x-twilio-signature'])) {
    console.warn('[callout] rejected webhook with bad signature:', url.pathname);
    return send(res, 403, { error: 'bad signature' });
  }
  const c = calls.get(url.searchParams.get('id'));
  if (!c) return xml(res, twiml(['Say', {}, 'This race is over.'], ['Hangup']));

  if (url.pathname === '/twilio/voice') {
    c.status = 'talking';
    return xml(res, twiml(['Say', { voice: c.voice }, `${c.intro} ${c.line}`], gather(c, 1, R.PROMPT)));
  }
  if (url.pathname === '/twilio/answer') {
    const attempt = Number(url.searchParams.get('try')) || 1;
    const choice = R.parseChoice(params.SpeechResult, params.Digits);
    if (choice === 'none' && attempt < 2 && !DONE.has(c.status))
      return xml(res, twiml(gather(c, 2, "Didn't catch that. Bluff, or bring it?")));
    finish(c, choice, params.SpeechResult || params.Digits);
    return xml(res, twiml(['Say', { voice: c.voice }, c.outcome.reply], ['Hangup']));
  }
  if (url.pathname === '/twilio/status') {
    const s = params.CallStatus;
    if (s === 'ringing' && c.status === 'dialing') c.status = 'ringing';
    else if (['busy', 'no-answer', 'canceled', 'completed'].includes(s)) finish(c, 'none');
    else if (s === 'failed') { finish(c, 'none'); c.status = 'failed'; }
    return send(res, 204, '', 'text/plain');
  }
  send(res, 404, { error: 'not found' });
}

function gather(c, attempt, prompt) {
  return ['Gather', { input: 'speech dtmf', numDigits: 1, timeout: 5, speechTimeout: 'auto', language: 'en-US',
    hints: R.SPEECH_HINTS, actionOnEmptyResult: 'true', method: 'POST',
    action: `/twilio/answer?id=${c.id}&try=${attempt}` }, ['Say', { voice: c.voice }, prompt]];
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      if (!fs.existsSync(CFG.page)) return send(res, 500, 'Run "npm run build" first.', 'text/plain');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(CFG.page).pipe(res);
    }
    if (req.method === 'GET' && url.pathname === '/api/config') return send(res, 200, { mode: MODE });
    if (req.method === 'POST' && url.pathname === '/api/callout') return await startCallout(req, res);
    if (req.method === 'GET' && url.pathname.startsWith('/api/callout/')) {
      const c = calls.get(url.pathname.split('/').pop());
      return c ? send(res, 200, publicView(c)) : send(res, 404, { error: 'not found' });
    }
    if (req.method === 'POST' && url.pathname.startsWith('/twilio/')) return await twilioHook(req, res, url);
    send(res, 404, { error: 'not found' });
  } catch (e) {
    console.error(e); if (!res.headersSent) send(res, 500, { error: 'server error' });
  }
});

if (require.main === module) {
  server.listen(CFG.port, () => {
    console.log(`Callout on http://localhost:${CFG.port}  mode: ${MODE}`);
    if (MODE === 'twilio' && !CFG.publicUrl) console.log('PUBLIC_URL is not set: webhook URLs will use the Host header of each request.');
    if (MODE === 'twilio' && !CFG.allowed.length) console.log('ALLOWED_NUMBERS is not set: anyone who can open the game can make it call any number.');
  });
}
module.exports = { server, calls, CFG, MODE };
