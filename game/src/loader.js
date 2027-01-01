// A browser may refuse to keep anything for a page (cookies blocked). Then the game gets a store that lasts until the page is closed, and opens like anywhere else.
try { window.localStorage.getItem('apex-name'); } catch (e) {
  const keep = {}, own = (k, value) => Object.defineProperty(keep, k, { value }), has = (k) => Object.prototype.hasOwnProperty.call(keep, k) && Object.prototype.propertyIsEnumerable.call(keep, k);
  own('getItem', (k) => has(k) ? keep[k] : null); own('setItem', (k, v) => { keep[k] = String(v); }); own('removeItem', (k) => { if (has(k)) delete keep[k]; }); own('clear', () => { for (const k of Object.keys(keep)) delete keep[k]; }); own('key', (i) => Object.keys(keep)[i] || null);
  try { Object.defineProperty(window, 'localStorage', { value: keep, configurable: true }); } catch (e2) {}
}
// Runs first, inline in the page: starts every download at once and drives the loading screen.
// The game asks for files with ASSETS.get(name) -> Promise<ArrayBuffer>.
window.ASSETS = (() => {
  const M = '@MANIFEST@', got = {}, done = {}, seen = {};          // M: name -> [url, bytes unpacked, packed, on the loading bar]
  const el = (i) => document.getElementById(i), total = Object.values(M).reduce((s, m) => s + (m[3] ? m[1] : 0), 0);
  let shown = 0, over = false;

  // ---- the picture and the tips: another moment of Riftfall each time, the next one fetched while you play
  const PICS = '@SHOTS@', TIPS = [
    ['CALLS', 'Every rival has a habit that slips out when they bluff. Learn it, and call it.'], ['CALLS', 'Catch a bluff and your nitro fills to the top. Doubt an honest rival and it is gone.'], ['CALLS', 'You can ring them first: once in every race.'],
    ['DRIVING', 'Brake in a straight line, turn, then go. Trying all three at once is how walls happen.'], ['DRIVING', 'Tuck in behind the car ahead: the air pulls you along.'], ['DRIVING', 'Save some nitro for the last straight. Everybody else forgets to.'], ['DRIVING', 'The glowing ramps beside the road fill your nitro while you are in the air.'],
    ['POLICE CHASE', 'The stars fill up on their own. At four, look for the truck, and do not be late.'], ['GUN RACE', 'Five hunters and one of you. Reaching the line alive is the win.'], ['STADIUM', 'Out of armour? Some crates carry it.'],
    ['VAULT', 'A skin you own fits every car in your Vault.'], ['MARKET', 'One skin is 30% off every day. It changes at midnight.'], ['REWARDS', 'Log in on seven days and the First Light skin is yours.'], ['FRIENDS', 'On the same WiFi or hotspot, two phones with the app can race with no internet at all.'],
  ];
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  let turn = parseInt(keep('apex-load'), 10); turn = turn >= 0 ? turn : Math.floor(Math.random() * PICS.length); keep('apex-load', (turn + 1) % PICS.length);
  let tip = Math.floor(Math.random() * TIPS.length); const say = () => { const e = el('ld-tip'); if (!e) return; const [k, t] = TIPS[tip++ % TIPS.length]; e.innerHTML = '<b>' + k + '</b>' + t; };
  { const im = new Image(), src = PICS[turn % PICS.length]; im.onload = () => { const e = el('ld-p'); if (e) { e.style.backgroundImage = 'url(' + src + ')'; e.classList.add('on'); } }; im.src = src; }
  const tipT = setInterval(() => { if (over) return clearInterval(tipT); say(); }, 5200);
  /** Fetches every file of the game afresh, past anything the phone has kept, and starts again. Cars and coins are not files. */
  async function fix(tell) {
    const all = [...new Set([location.pathname, ...Object.values(M).map((m) => m[0]), ...PICS, ...[...document.scripts].map((s) => s.src).filter(Boolean)])]; let n = 0;
    for (const u of all) { try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) await r.arrayBuffer(); } catch (e) {} n++; if (tell) tell(n / all.length); }
    location.reload();
  }
  /** Called by the loading screen's own markup, which comes after this script. */
  function here() { say(); const b = el('ld-fix'); b.onclick = (e) => { e.stopPropagation(); b.disabled = true; clearInterval(tipT); fix((p) => { b.textContent = 'Fixing ' + Math.round(p * 100) + '%'; }); }; setTimeout(() => { if (!over && el('ld')) el('ld').classList.add('slow'); }, 14000); }

  function bar(p, text) {
    shown = Math.max(shown, Math.min(1, p)); const c = el('ld-run'); if (!c) return;
    c.style.transform = 'translateX(' + (shown * 100 - 100) + '%)'; el('ld-pct').textContent = Math.round(shown * 100) + '%'; if (text) el('ld-t').textContent = text;
  }
  const tally = () => { let s = 0; for (const k in seen) if (M[k][3]) s += seen[k]; bar(.03 + .82 * s / total); };
  const canUnzip = typeof DecompressionStream === 'function';
  async function pull(k) {
    const [url, size, packed] = M[k], r = await fetch(packed && !canUnzip ? url.replace(/z$/, '') : url);
    if (!r.ok) throw new Error(url + ' ' + r.status);
    if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); seen[k] = size; tally(); return b; }
    const rd = (packed && canUnzip ? r.body.pipeThrough(new DecompressionStream('gzip')) : r.body).getReader(), out = new Uint8Array(size); let n = 0;
    for (;;) { const { done: end, value } = await rd.read(); if (end) break; out.set(value, n); n += value.length; seen[k] = n; tally(); }
    if (n !== size) throw new Error(url + ' is incomplete');
    return out.buffer;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function get(k) {
    return got[k] = got[k] || (async () => { for (let i = 0; ; i++) try { return done[k] = await pull(k); } catch (e) { if (i > 2) { got[k] = null; throw e; } await wait(400 * 3 ** i); } })();
  }
  const page = new Promise((ok) => document.addEventListener('DOMContentLoaded', ok));     // all game scripts have run
  for (const k in M) if (M[k][3]) get(k).catch(() => {});

  // ---- decoders for game/pack.js ----------------------------------------------------------
  function glb(buf) {
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    const out = buf.slice(4 + n, 4 + n + head.size), v = new DataView(out), b = new Uint8Array(buf); let p = 4 + n + head.size;
    for (const [at, st, c, cn, f, mn, k] of head.ops) for (let q = 0; q < cn; q++) {
      let x = 0, o = at + q * (f === 1 ? 4 : f ? 1 : 2);
      if (f === 2) { for (let i = 0; i < c; i++, o += st) { const z = b[p + i]; x = (x + ((z >>> 1) ^ -(z & 1))) & 0xff; v.setUint8(o, x); } p += c; continue; }
      for (let i = 0; i < c; i++, o += st) {
        const z = b[p + i] | b[p + c + i] << 8; x = (x + ((z >>> 1) ^ -(z & 1))) & 0xffff;
        if (f) v.setFloat32(o, mn + x * k, true); else v.setUint16(o, x, true);
      }
      p += 2 * c;
    }
    return out;
  }
  function hdr(buf) {
    const v = new DataView(buf), w = v.getUint32(0, true), h = v.getUint32(4, true), b = new Uint8Array(buf, 8), data = new Uint8Array(w * h * 4);
    for (let c = 0; c < 4; c++) {
      const q = c < 3 ? 3 : 1, s = w * h * c, W = w * 4;
      for (let y = 0, i = 0, o = c; y < h; y++) for (let x = 0; x < w; x++, i++, o += 4) {
        const l = x ? data[o - 4] : 0, u = y ? data[o - W] : 0, g = x && y ? data[o - W - 4] : 0, e = l + u - g, A = Math.abs(e - l), B = Math.abs(e - u), C = Math.abs(e - g), z = b[s + i];
        data[o] = (A <= B && A <= C ? l : B <= C ? u : g) + ((z >>> 1) ^ -(z & 1)) * q;
      }
    }
    return { data, width: w, height: h };
  }

  return {
    has: (k) => Object.prototype.hasOwnProperty.call(M, k),
    get, glb, hdr, page, fix, here, loading: true, now: (k) => done[k], bar,
    /** The game is built: draw it behind the screen, finish the drive, lift the screen, then fetch what can wait (sounds). */
    ready() {
      if (over) return; over = true; this.loading = false; bar(.95, 'Rolling out'); const l = el('ld'), frame = () => new Promise(requestAnimationFrame);
      if (window.LOCKER) setTimeout(() => LOCKER.prep(), 0); const lift = () => { bar(1, 'Ready'); setTimeout(() => { l.classList.add('out'); setTimeout(() => l.remove(), 450); for (const k in M) get(k).catch(() => {}); setTimeout(() => { new Image().src = PICS[(turn + 1) % PICS.length]; }, 6000); }, 450); };
      Promise.race([frame().then(frame).then(frame), wait(8000)]).then(lift);     // a tab in the background gets no frames
    },
    failed(e) {
      if (over) return; console.error('[load]', e); el('ld').classList.add('bad'); el('ld-t').textContent = 'Could not load the game. Check your connection and tap to try again, or fix the game.';
      el('ld').onclick = () => location.reload();
    },
  };
})();
