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

/** Place an outbound call. Returns the Call resource JSON. */
async function createCall(cfg, { to, url, statusCallback, timeout = 20 }) {
  const body = new URLSearchParams({ To: to, From: cfg.from, Url: url, Method: 'POST', Timeout: String(timeout),
    StatusCallback: statusCallback, StatusCallbackMethod: 'POST' });
  for (const ev of ['initiated', 'ringing', 'answered', 'completed']) body.append('StatusCallbackEvent', ev);
  const res = await fetch(`${cfg.apiBase}/2010-04-01/Accounts/${cfg.accountSid}/Calls.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${cfg.accountSid}:${cfg.authToken}`).toString('base64'),
               'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${json.message || 'call failed'}`);
  return json;
}

module.exports = { twiml, signature, validSignature, createCall };
