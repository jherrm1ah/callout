// All configuration comes from the environment (or a .env file in the project root).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}
const num = (v, dflt) => { const n = Number(v); return v === undefined || v === '' || !Number.isFinite(n) ? dflt : n; };
const list = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean);

/** Vercel may put the project's own word in front of the name (RIFT3_REDIS_URL): any *REDIS_URL or *KV_URL that holds a redis address will do. */
const redisIn = (env) => { const k = Object.keys(env).sort().find((n) => /(^|_)(REDIS|KV)_URL$/i.test(n) && /^rediss?:\/\//.test(env[n] || '')); return k ? env[k] : ''; };
function load(env = process.env) {
  if (env === process.env) loadDotEnv(path.join(__dirname, '..', '.env'));
  const twilio = !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER);
  const live = twilio && env.CALL_ENGINE !== 'scripted' && !!(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN || env.CALL_ENGINE === 'live');
  const secret = env.SESSION_SECRET || (() => {
    // Serverless instances come and go, so they must agree on a secret without talking to each other.
    if (env.VERCEL && twilio) return crypto.createHmac('sha256', env.TWILIO_AUTH_TOKEN).update('callout-session').digest('hex');
    const s = crypto.randomBytes(32).toString('hex');
    if (twilio) console.warn('[config] SESSION_SECRET is not set: using a random one, so tokens break on restart and differ between instances.');
    return s;
  })();
  return {
    port: num(env.PORT, 3000),
    publicUrl: (env.PUBLIC_URL || (env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/+$/, ''),
    secret,
    twilio: {
      enabled: twilio,
      accountSid: env.TWILIO_ACCOUNT_SID, authToken: env.TWILIO_AUTH_TOKEN, from: env.TWILIO_FROM_NUMBER,
      apiBase: (env.TWILIO_API_BASE || 'https://api.twilio.com').replace(/\/+$/, ''),
      verifySid: env.TWILIO_VERIFY_SERVICE_SID || '',
      verifyBase: (env.TWILIO_VERIFY_BASE || 'https://verify.twilio.com').replace(/\/+$/, '')
    },
    // 'live': the rival is a Claude-driven voice agent over Twilio ConversationRelay.
    // 'scripted': one claim, one answer, through <Say> and <Gather>.
    engine: live ? 'live' : 'scripted',
    rival: {
      model: env.RIVAL_MODEL || 'claude-opus-5-6',
      effort: env.RIVAL_EFFORT || 'low',
      ttsProvider: env.RELAY_TTS_PROVIDER || 'ElevenLabs',
      voices: env.RIVAL_VOICES ? JSON.parse(env.RIVAL_VOICES) : null,
      maxSeconds: num(env.RIVAL_MAX_SECONDS, 60)
    },
    // Accounts and saves. The secret key may do everything in the database, so it lives here and never in the game.
    db: { url: env.SUPABASE_URL || '', key: env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '' },
    redisUrl: env.REDIS_URL || env.KV_URL || redisIn(env),
    // Hosts that cut websockets after a time limit (Vercel): ask games to move to a new one before that. 0 = no limit.
    wsMaxSeconds: num(env.WS_MAX_SECONDS, env.VERCEL ? 240 : 0),
    allowed: list(env.ALLOWED_NUMBERS),
    // Players must prove they own a number (SMS code via Twilio Verify) before the game may call it.
    requireVerify: env.REQUIRE_VERIFY ? env.REQUIRE_VERIFY !== '0' : !!env.TWILIO_VERIFY_SERVICE_SID,
    cooldownMs: num(env.COOLDOWN_SECONDS, 30) * 1000,
    maxPerHour: num(env.MAX_CALLS_PER_HOUR, 200),
    maxPerPhonePerDay: num(env.MAX_CALLS_PER_PHONE_PER_DAY, 40),
    maxVerifyPerHour: num(env.MAX_VERIFY_PER_HOUR, 5),
    // Text messages cost money: the most codes the whole server sends in an hour.
    maxVerifyTotalPerHour: num(env.MAX_VERIFY_TOTAL_PER_HOUR, 200),
    // How many proxies stand in front of the server (see ip.js). 0: none, X-Forwarded-For is ignored.
    trustProxy: num(env.TRUST_PROXY, 1),
    // Hang up on voicemail instead of talking to it (Twilio answering machine detection).
    machineDetection: env.MACHINE_DETECTION !== '0',
    // /metrics is served only with this bearer token.
    metricsToken: env.METRICS_TOKEN || '',
    page: path.join(__dirname, '..', 'dist', 'index.html')
  };
}

module.exports = { load };
