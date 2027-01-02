// HTTP routes: the game page, player verification, callouts, and Twilio's webhooks.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { Metrics } = require('./metrics');
const T = require('./twilio');
const auth = require('./auth');
const { ipOf } = require('./ip');
const { Callouts } = require('./callouts');
const { attachRelay } = require('./relay');
const { attachMatches } = require('./match');
const { voiceFor } = require('./rival');
const { MemoryStore } = require('./store');
const { Friends, goodKey } = require('./friends');
const { Weekly } = require('./weekly');
const { Season } = require('./season');
const { Accounts, Rest, cleanCode, hash } = require('./accounts');
const R = require('../shared/rivals');

const E164 = /^\+[1-9]\d{7,14}$/;
const cleanPhone = p => String(p || '').replace(/[\s().-]/g, '');

function createApp({ cfg, store, makeClient, db, log = console, metrics = new Metrics() }) {
  const callouts = new Callouts(store, cfg.secret), weekly = new Weekly(store, cfg.secret), season = new Season(store, cfg.secret), pals = new Friends(store);
  const base = db || (cfg.db && cfg.db.url && cfg.db.key ? new Rest(cfg.db.url, cfg.db.key) : null), accounts = base && new Accounts(base, { log });
  const tw = Object.assign({}, cfg.twilio);
  const mode = cfg.twilio.enabled ? 'twilio' : 'browser';

  // ---- helpers ---------------------------------------------------------------
  const send = (res, code, body, type = 'application/json') => {
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(type === 'application/json' ? JSON.stringify(body) : body);
  };
  const xml = (res, body) => send(res, 200, body, 'text/xml');
  const readBody = (req, limit = 16 * 1024) => new Promise((ok, fail) => {
    let s = '';
    req.on('data', d => { s += d; if (s.length > limit) { fail(Object.assign(new Error('body too large'), { status: 413 })); req.destroy(); } });
    req.on('end', () => ok(s)); req.on('error', fail);
  });
  const json = async (req, max) => { try { const b = JSON.parse(await readBody(req, max) || '{}'); return b && typeof b === 'object' ? b : {}; } catch (e) { throw Object.assign(new Error('bad json'), { status: e.status || 400 }); } };
  const baseUrl = req => {
    if (cfg.publicUrl) return cfg.publicUrl;
    const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
    return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
  };
  const ip = req => ipOf(req, cfg.trustProxy) || '?';
  const limit = async (k, max, sec) => (await store.incr('rl:' + k, sec)) <= max;
  const here = new MemoryStore(), limitHere = async (k, max, sec) => (await here.incr(k, sec)) <= max;      // counted by this process alone, for what is asked all the time

  async function player(req) {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    const p = m && auth.readPlayer(cfg.secret, m[1]);
    if (!p) return null;
    const revoked = await store.get('revoked:' + p.phone);
    return revoked && revoked >= p.iat ? null : p;
  }

  // ---- player verification (Twilio Verify) ---------------------------------------
  async function verifyStart(req, res) {
    if (!cfg.twilio.verifySid) return send(res, 409, { error: 'Phone verification is not configured on this server' });
    const phone = cleanPhone((await json(req)).phone);
    if (!E164.test(phone)) return send(res, 400, { error: 'Phone must be in +15551234567 format' });
    if (cfg.allowed.length && !cfg.allowed.includes(phone)) return send(res, 403, { error: 'This number is not on the allowed list' });
    if (!await limit('vs:' + phone, cfg.maxVerifyPerHour, 3600) || !await limit('vsip:' + ip(req), cfg.maxVerifyPerHour * 4, 3600))
      return send(res, 429, { error: 'Too many codes requested. Try again later.' });
    if (!await limit('vhour', cfg.maxVerifyTotalPerHour, 3600)) return send(res, 429, { error: 'The server is at its hourly limit for codes. Try again later.' });
    await T.startVerification(tw, phone);
    metrics.inc('verify_started');
    send(res, 200, { sent: true });
  }
  async function verifyCheck(req, res) {
    if (!cfg.twilio.verifySid) return send(res, 409, { error: 'Phone verification is not configured on this server' });
    const body = await json(req), phone = cleanPhone(body.phone), code = String(body.code || '').trim();
    if (!E164.test(phone) || !/^\d{4,10}$/.test(code)) return send(res, 400, { error: 'Enter the code from the text message' });
    if (!await limit('vc:' + phone, 10, 3600)) return send(res, 429, { error: 'Too many attempts. Try again later.' });
    if (!await T.checkVerification(tw, phone, code)) return send(res, 401, { error: 'That code is wrong or has expired' });
    metrics.inc('verify_approved');
    // Record consent: this number asked to receive game calls.
    await store.set('consent:' + phone, { at: Date.now(), ip: ip(req) }, 400 * 24 * 3600);
    // A revocation stays: the token issued now is newer than it, and the ones from before must never work again.
    send(res, 200, { token: auth.issuePlayer(cfg.secret, phone), phone });
  }
  async function forget(req, res) {
    const p = await player(req);
    if (!p) return send(res, 401, { error: 'Not signed in' });
    await store.set('revoked:' + p.phone, Date.now(), 100 * 24 * 3600);
    await store.del('consent:' + p.phone);
    await callouts.forgetHistory(p.phone);
    send(res, 200, { forgotten: true });
  }

  // The player's record against each rival, from the server's memory of their calls.
  async function me(req, res) {
    const p = await player(req);
    if (!p) return send(res, 401, { error: 'Not signed in' });
    send(res, 200, { phone: '•••• ' + p.phone.slice(-4), record: R.record(await callouts.history(p.phone)) });
  }

  // ---- the weekly board ----------------------------------------------------------------
  async function board(req, res) {
    const id = req.headers['x-player']; let kept;
    if (req.method === 'POST') {
      if (!await limit('wk:' + ip(req), 60, 3600)) return send(res, 429, { error: 'Too many laps sent. Try again later.' });
      const r = await weekly.submit(id, (await json(req)).ghost);
      if (r.error) return send(res, 400, r);
      kept = r.kept;
    }
    send(res, 200, Object.assign(await weekly.view(id), { kept, shared: !!cfg.redisUrl }));
  }

  /** The ranked board of the season. */
  async function ranked(req, res) {
    const id = req.headers['x-player']; if (req.method === 'POST') { if (!await limit('sn:' + ip(req), 120, 3600)) return send(res, 429, { error: 'Too many at once. Try again later.' }); const r = await season.submit(id, await json(req)); if (r.error) return send(res, 400, r); }
    send(res, 200, Object.assign(await season.view(id), { shared: !!cfg.redisUrl }));
  }

  // ---- the game page: gzip once, then serve from memory with an ETag ----------------
  let pageCache = null;
  function page(req, res) {
    let st; try { st = fs.statSync(cfg.page); } catch { return send(res, 500, 'Run "npm run build" first.', 'text/plain'); }
    if (!pageCache || pageCache.mtime !== st.mtimeMs) {
      const raw = fs.readFileSync(cfg.page);
      pageCache = { mtime: st.mtimeMs, raw, gz: zlib.gzipSync(raw, { level: 9 }),
        etag: '"' + crypto.createHash('sha1').update(raw).digest('base64url').slice(0, 20) + '"' };
    }
    const h = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ETag: pageCache.etag, Vary: 'Accept-Encoding',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
    if (req.headers['if-none-match'] === pageCache.etag) { res.writeHead(304, h); return res.end(); }
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const body = gz ? pageCache.gz : pageCache.raw;
    res.writeHead(200, Object.assign(h, { 'Content-Length': body.length }, gz ? { 'Content-Encoding': 'gzip' } : {}));
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  // ---- its files: names carry a content hash, so browsers may keep them for good ----
  const assets = new Map(), TYPES = { js: 'text/javascript; charset=utf-8', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2' };
  function asset(req, res, name) {
    let a = assets.get(name);
    if (!a) {
      let raw; try { raw = fs.readFileSync(path.join(path.dirname(cfg.page), 'a', name)); } catch { return send(res, 404, { error: 'Not found' }); }
      const ext = name.split('.').pop();
      a = { raw, gz: ext === 'js' ? zlib.gzipSync(raw, { level: 9 }) : null, type: TYPES[ext] || 'application/octet-stream' }; assets.set(name, a);
    }
    const gz = a.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), body = gz ? a.gz : a.raw;
    res.writeHead(200, Object.assign({ 'Content-Type': a.type, 'Content-Length': body.length, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', Vary: 'Accept-Encoding' }, gz ? { 'Content-Encoding': 'gzip' } : {}));
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  // ---- callouts ----------------------------------------------------------------
  async function startCallout(req, res) {
    const body = await json(req);
    if (mode !== 'twilio') return send(res, 409, { error: 'Twilio is not configured on this server', mode });
    let phone;
    if (cfg.requireVerify) {
      const p = await player(req);
      if (!p) return send(res, 401, { error: 'Verify your phone number first' });
      phone = p.phone;
    } else {
      phone = cleanPhone(body.phone);
      if (!E164.test(phone)) return send(res, 400, { error: 'Phone must be in +15551234567 format' });
    }
    if (cfg.allowed.length && !cfg.allowed.includes(phone)) return send(res, 403, { error: 'This number is not on the allowed list' });
    if (!await limit('cd:' + phone, 1, Math.max(1, cfg.cooldownMs / 1000)) && cfg.cooldownMs > 0)
      return send(res, 429, { error: 'Your rival just called. Wait a moment.' });
    if (!await limit('day:' + phone, cfg.maxPerPhonePerDay, 86400)) return send(res, 429, { error: 'Daily call limit reached for this number' });
    if (!await limit('hour', cfg.maxPerHour, 3600)) return send(res, 429, { error: 'The server is at its hourly call limit' });

    const c = await callouts.create({ phone, rival: body.rival, context: body.context, engine: cfg.engine,
      round: Number(body.round), prev: body.prev, car: body.car, grudge: body.grudge });
    const base = baseUrl(req);
    metrics.inc('calls_started', { engine: c.engine });
    try {
      const call = await T.createCall(tw, { to: phone, url: `${base}/twilio/voice?id=${c.id}`, statusCallback: `${base}/twilio/status?id=${c.id}`,
        timeLimit: (c.engine === 'live' ? cfg.rival.maxSeconds : 30) + 30, machineDetection: cfg.machineDetection });
      await callouts.update(c.id, x => { x.callSid = call.sid; });
    } catch (e) {
      log.error('[callout] call failed:', e.message);
      metrics.inc('calls_failed', { reason: e.code || e.status || 'network' });
      await callouts.finish(c.id, 'none', '', 'failed');
      await callouts.update(c.id, x => { x.error = e.message; });
    }
    const v = Callouts.publicView(await callouts.get(c.id));
    send(res, 200, Object.assign(v, { gameKey: c.gameKey }));
  }

  // Live race telemetry from the game, so the rival can talk about the actual race.
  async function race(req, res, id) {
    const body = await json(req);
    const c = await callouts.get(id);
    if (!c || body.key !== c.gameKey) return send(res, 404, { error: 'not found' });
    const n = (v, lo, hi) => { const x = Number(v); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : undefined; };
    const r = body.race || {};
    await callouts.setRace(id, { place: n(r.place, 1, 20), rivalPlace: n(r.rivalPlace, 1, 20), gap: n(r.gap, -9999, 9999),
      lap: n(r.lap, 1, 99), laps: n(r.laps, 1, 99), speed: n(r.speed, 0, 600), nitro: n(r.nitro, 0, 1),
      hp: n(r.hp, 0, 100), ko: n(r.ko, 0, 99), rivalKo: n(r.rivalKo, 0, 99), at: Date.now() });
    send(res, 204, '', 'text/plain');
  }

  // ---- Twilio webhooks ------------------------------------------------------------
  function gather(c, attempt, prompt) {
    return ['Gather', { input: 'speech dtmf', numDigits: 1, timeout: 5, speechTimeout: 'auto', language: 'en-US',
      hints: R.SPEECH_HINTS, actionOnEmptyResult: 'true', method: 'POST',
      action: `/twilio/answer?id=${c.id}&try=${attempt}` }, ['Say', { voice: c.voice }, prompt]];
  }

  async function twilioHook(req, res, url) {
    const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
    if (!T.validSignature(tw.authToken, baseUrl(req) + req.url, params, req.headers['x-twilio-signature'])) {
      log.warn('[twilio] rejected webhook with bad signature:', url.pathname);
      return send(res, 403, { error: 'bad signature' });
    }
    const id = url.searchParams.get('id');
    const c = await callouts.get(id);
    if (!c) return xml(res, T.twiml(['Say', {}, 'This race is over.'], ['Hangup']));

    if (url.pathname === '/twilio/voice') {
      // Voicemail or a fax picked up: don't waste the rival on it.
      if (/^(machine|fax)/.test(params.AnsweredBy || '')) {
        metrics.inc('voicemail');
        await callouts.finish(id, 'none');
        return xml(res, T.twiml(['Hangup']));
      }
      if (c.engine === 'live') {
        const ws = baseUrl(req).replace(/^http/, 'ws') + `/relay?id=${c.id}&k=${auth.relayKey(cfg.secret, c.id)}`;
        return xml(res, T.twiml(['Connect', { action: `/twilio/relay-done?id=${c.id}` },
          ['ConversationRelay', { url: ws, welcomeGreeting: `${c.intro} ${c.line}`, welcomeGreetingInterruptible: 'speech',
            language: 'en-US', ttsProvider: cfg.rival.ttsProvider, voice: voiceFor(cfg.rival, c.rival),
            interruptible: 'speech', dtmfDetection: 'true', hints: R.SPEECH_HINTS }]]));
      }
      await callouts.setStatus(id, 'talking', { answeredAt: Date.now() });
      return xml(res, T.twiml(['Say', { voice: c.voice }, `${c.intro} ${c.line}`], gather(c, 1, R.PROMPT)));
    }
    if (url.pathname === '/twilio/answer') {
      const attempt = Number(url.searchParams.get('try')) || 1;
      const choice = R.parseChoice(params.SpeechResult, params.Digits);
      if (choice === 'none' && attempt < 2 && !Callouts.isDone(c))
        return xml(res, T.twiml(gather(c, 2, "Didn't catch that. Bluff, or bring it?")));
      const done = await callouts.finish(id, choice, params.SpeechResult || params.Digits);
      if (done && done.outcome) metrics.inc('outcomes', { engine: 'scripted', outcome: done.outcome.key });
      return xml(res, T.twiml(['Say', { voice: c.voice }, (done || c).outcome.reply], ['Hangup']));
    }
    if (url.pathname === '/twilio/relay-done') return xml(res, T.twiml(['Hangup']));
    if (url.pathname === '/twilio/status') {
      const s = params.CallStatus;
      if (s === 'ringing') await callouts.update(id, x => { if (x.status === 'dialing') x.status = 'ringing'; });
      else if (['busy', 'no-answer', 'canceled', 'completed'].includes(s)) await callouts.finish(id, 'none');
      else if (s === 'failed') await callouts.finish(id, 'none', '', 'failed');
      return send(res, 204, '', 'text/plain');
    }
    send(res, 404, { error: 'not found' });
  }

  // ---- accounts --------------------------------------------------------------------------
  // The app's page has an address of its own, so these answer to any page. That is safe: they use no cookies, only the
  // save code that the player's own game sends along.
  async function account(req, res, what) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' }); return res.end(); }
    if (req.method === 'GET') return what ? send(res, 404, { error: 'not found' }) : send(res, 200, { on: !!accounts });
    if (!accounts) return send(res, 503, { error: 'Saving online is not switched on yet' });
    if (what === 'open') { if (!await limit('acc:' + ip(req), 60, 3600)) return send(res, 429, { error: 'Too many new accounts from this network. Try again in an hour.' }); return send(res, 200, await accounts.open(await json(req, 400000))); }
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''), code = m && cleanCode(m[1]), body = await json(req, 400000); if (!code) return send(res, 401, { error: 'That is not a save code' });
    if (!await limit('acs:' + hash(code).slice(0, 24), 60, 60)) return send(res, 429, { error: 'Too fast. Try again in a minute.' });
    const r = what === 'sync' ? await accounts.sync(code, body) : what === 'code' ? await accounts.renew(code) : what === 'close' ? await accounts.close(code) : undefined;
    return r === undefined ? send(res, 404, { error: 'not found' }) : r ? send(res, 200, r) : send(res, 401, { error: 'No game is saved under that code' });
  }

  // ---- friends ----------------------------------------------------------------------------
  // Like the accounts: no cookies, only the player's own key, so any page may ask. Every answer carries the whole list.
  async function friends(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' }); return res.end(); }
    if (req.method !== 'POST') return send(res, 404, { error: 'not found' });
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''), key = m && m[1], b = await json(req, 4000), slow = () => send(res, 429, { error: 'Too fast. Wait a minute.' });
    if (!goodKey(key)) return send(res, 401, { error: 'That did not work. Start the game again.' });
    const count = b.do && b.do !== 'hello' ? limit : limitHere;      // looking at the list is asked again and again, and costs the shared store nothing extra
    if (!await count('fr:' + ip(req), 900, 60) || !await count('frk:' + hash(key).slice(0, 24), 60, 60)) return slow();
    if ((b.do === 'add' || b.do === 'who') && (!await limit('fra:' + hash(key).slice(0, 24), 40, 3600) || !await limit('frai:' + ip(req), 200, 3600))) return send(res, 429, { error: 'Too many requests. Try again in an hour.' });
    let me = await pals.hello(key, b.me || {}); if (b.me && b.me.doing === 'bye') return send(res, 200, {}); let out = {};
    if (['add', 'no', 'drop', 'who', 'invite'].includes(b.do)) { out = await pals[b.do](me, b.id, b.code); me = await store.get(pals.k(me.id)) || me; }
    return send(res, 200, { ...await pals.view(me), ...out });
  }

  // ---- router ---------------------------------------------------------------------------
  const server = http.createServer(async (req, res) => {
    let url; try { url = new URL(req.url, 'http://x'); } catch (e) { return send(res, 400, { error: 'bad address' }); }      // "//" is no address, and must not stop the server
    const p = url.pathname, m = req.method;
    try {
      if ((m === 'GET' || m === 'HEAD') && (p === '/' || p === '/index.html')) return page(req, res);
      if ((m === 'GET' || m === 'HEAD') && /^\/a\/[\w-]+(\.\w+)+$/.test(p)) return asset(req, res, p.slice(3));
      if (m === 'GET' && p === '/metrics') {
        if (!cfg.metricsToken || req.headers.authorization !== 'Bearer ' + cfg.metricsToken) return send(res, 404, { error: 'not found' });
        return send(res, 200, metrics.text(), 'text/plain; version=0.0.4');
      }
      if ((m === 'GET' || m === 'POST') && p === '/api/weekly') return await board(req, res);
      if ((m === 'GET' || m === 'POST') && p === '/api/season') return await ranked(req, res);
      { const a = p.match(/^\/api\/account(?:\/(\w+))?$/); if (a) return await account(req, res, a[1]); }
      if (p === '/api/friends') return await friends(req, res);
      if (m === 'GET' && p === '/api/me') return await me(req, res);
      if (m === 'GET' && p === '/healthz') return send(res, 200, { ok: true });
      if (m === 'GET' && p === '/api/config') return send(res, 200, { mode, engine: cfg.engine, verify: cfg.requireVerify });
      if (m === 'POST' && p === '/api/verify/start') return await verifyStart(req, res);
      if (m === 'POST' && p === '/api/verify/check') return await verifyCheck(req, res);
      if (m === 'POST' && p === '/api/forget') return await forget(req, res);
      if (m === 'POST' && p === '/api/callout') return await startCallout(req, res);
      let r;
      if (m === 'POST' && (r = p.match(/^\/api\/callout\/([\w-]+)\/race$/))) return await race(req, res, r[1]);
      if (m === 'GET' && (r = p.match(/^\/api\/callout\/([\w-]+)$/))) {
        const c = await callouts.get(r[1]);
        return c ? send(res, 200, Callouts.publicView(c)) : send(res, 404, { error: 'not found' });
      }
      if (m === 'POST' && p.startsWith('/twilio/')) return await twilioHook(req, res, url);
      send(res, 404, { error: 'not found' });
    } catch (e) {
      if (e.status && e.status < 500) return send(res, e.status, { error: e.message });
      log.error('[server]', e);
      if (!res.headersSent) send(res, e.status === 429 ? 429 : 502, { error: e.status ? e.message : 'server error' });
    }
  });
  attachRelay(server, { cfg, callouts, makeClient, log, metrics });
  const matches = attachMatches(server, { store, log, metrics, maxSocketMs: cfg.wsMaxSeconds * 1000, trustProxy: cfg.trustProxy });
  return { server, callouts, store, cfg, metrics, matches };
}

module.exports = { createApp };
