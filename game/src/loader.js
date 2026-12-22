// Runs first, inline in the page: starts every download at once and drives the loading screen.
// The game asks for files with ASSETS.get(name) -> Promise<ArrayBuffer>.
window.ASSETS = (() => {
  const M = '@MANIFEST@', got = {}, done = {}, seen = {};          // M: name -> [url, bytes unpacked, packed, on the loading bar]
  const el = (i) => document.getElementById(i), total = Object.values(M).reduce((s, m) => s + (m[3] ? m[1] : 0), 0);
  let shown = 0, over = false;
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
      let x = 0, o = at + q * (f ? 4 : 2);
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
    get, glb, hdr, page, loading: true, now: (k) => done[k], bar,
    /** The game is built: draw it behind the screen, finish the drive, lift the screen, then fetch what can wait (sounds). */
    ready() {
      if (over) return; over = true; this.loading = false; bar(.95, 'Rolling out'); const l = el('ld'), frame = () => new Promise(requestAnimationFrame);
      if (window.LOCKER) setTimeout(() => LOCKER.prep(), 0); const lift = () => { bar(1, 'Ready'); setTimeout(() => { l.classList.add('out'); setTimeout(() => l.remove(), 450); for (const k in M) get(k).catch(() => {}); }, 450); };
      Promise.race([frame().then(frame).then(frame), wait(8000)]).then(lift);     // a tab in the background gets no frames
    },
    failed(e) {
      if (over) return; console.error('[load]', e); el('ld').classList.add('bad'); el('ld-t').textContent = 'Could not load the game. Check your connection, then tap to try again.';
      el('ld').onclick = () => location.reload();
    },
  };
})();
