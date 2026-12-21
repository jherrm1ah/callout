// Minimal Twilio helpers with no dependencies: place a call, check webhook signatures, write TwiML.
const crypto = require('crypto');

const esc = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

/** Build TwiML from a tiny tree: ['Say', {voice}, 'text'] or ['Gather', {...}, child, ...]. */
function twiml(...nodes) {
  const render = n => {
    if (typeof n === 'string') return esc(n);
    const [tag, attrs = {}, ...kids] = n;
    const a = Object.entries(attrs).filter(([, v]) => v != null).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    return kids.length ? `<${tag}${a}>${kids.map(render).join('')}</${tag}>` : `<${tag}${a}/>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${nodes.map(render).join('')}</Response>`;
}

/** Twilio's X-Twilio-Signature: base64(HMAC-SHA1(authToken, fullUrl + sorted key/value pairs)). */
function signature(authToken, url, params) {
  const data = Object.keys(params).sort().reduce((s, k) => s + k + params[k], url);
  return crypto.createHmac('sha1', authToken).update(Buffer.from(data, 'utf8')).digest('base64');
}

function validSignature(authToken, url, params, header) {
  if (!header) return false;
  const want = Buffer.from(signature(authToken, url, params));
  const got = Buffer.from(String(header));
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

async function twilioPost(cfg, url, form) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${cfg.accountSid}:${cfg.authToken}`).toString('base64'),
               'Content-Type': 'application/x-www-form-urlencoded' },
    body: form
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(`Twilio ${res.status}: ${json.message || 'request failed'}`); e.status = res.status; e.code = json.code; throw e; }
  return json;
}

/** Place an outbound call. Returns the Call resource JSON. */
async function createCall(cfg, { to, url, statusCallback, timeout = 20, timeLimit, machineDetection }) {
  const body = new URLSearchParams({ To: to, From: cfg.from, Url: url, Method: 'POST', Timeout: String(timeout),
    StatusCallback: statusCallback, StatusCallbackMethod: 'POST' });
  if (timeLimit) body.set('TimeLimit', String(Math.ceil(timeLimit)));      // hard cap on call length (and cost)
  if (machineDetection) body.set('MachineDetection', 'Enable');            // AnsweredBy arrives on the voice webhook
  for (const ev of ['initiated', 'ringing', 'answered', 'completed']) body.append('StatusCallbackEvent', ev);
  return twilioPost(cfg, `${cfg.apiBase}/2010-04-01/Accounts/${cfg.accountSid}/Calls.json`, body);
}

/** Twilio Verify: text a one-time code to the number. */
function startVerification(cfg, to) {
  return twilioPost(cfg, `${cfg.verifyBase}/v2/Services/${cfg.verifySid}/Verifications`,
    new URLSearchParams({ To: to, Channel: 'sms' }));
}

/** Twilio Verify: check the code. Resolves true when approved. A wrong or expired code resolves false. */
async function checkVerification(cfg, to, code) {
  try {
    const r = await twilioPost(cfg, `${cfg.verifyBase}/v2/Services/${cfg.verifySid}/VerificationCheck`,
      new URLSearchParams({ To: to, Code: code }));
    return r.status === 'approved';
  } catch (e) {
    if (e.status === 404) return false; // no pending verification (expired, used, or too many attempts)
    throw e;
  }
}

module.exports = { twiml, signature, validSignature, createCall, startVerification, checkVerification };
