// The address a request comes from, for the limits per IP.
// Every proxy adds the address it saw at the end of X-Forwarded-For. What stands before that was sent by the visitor, who can
// write anything there, so we count from the end: with one proxy the last entry is the real one, with two the one before it.
function ipOf(req, proxies = 1) {
  const l = proxies > 0 ? String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean) : [];
  return l[Math.max(0, l.length - proxies)] || req.socket.remoteAddress || '';
}
module.exports = { ipOf };
