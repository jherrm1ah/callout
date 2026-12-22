// Time Trial: alone on the track against a see-through car that drives your best lap, a friend's lap or this week's
// fastest. Every lap is recorded; a lap becomes a link (shared/ghost.js) that a friend can open and race, with no
// server in between. The Weekly Challenge is the same race on the week's track, and sends your best lap to the board.
(() => {
  if (!window.MODES || !window.GHOST || !window.CARLAB) return;
  const X = THREE, G = window.GHOST, HZ = G.HZ, CO = window.callout, esc = CO.esc, wrap2 = (i) => ((i % N) + N) % N;
  const read = (k, d) => { try { const v = JSON.parse(load(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  const mine = read('apex-ghosts', {}), sent = (Array.isArray(read('apex-sent', [])) ? read('apex-sent', []) : []).filter((s) => s && G.decode(s.g));
  const bestOf = (map) => mine[map] ? G.decode(mine[map]) : null, myName = () => G.cleanName(load('apex-name') || (window.DRIVERS ? DRIVERS.cur.name : ''));
  const myId = () => { let id = load('apex-id'); if (!/^[\w-]{16,64}$/.test(id || '')) { id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); save('apex-id', id); } return id; };

  // ------------------------------------------------------------------ the see-through car
  const skins = {}, glow = new X.MeshLambertMaterial({ color: 0x4dd8ff, emissive: 0x18a8e0, transparent: true, opacity: .62 });
  function body(id) {
    if (id !== 'concept' && !CARLAB.SPEC[id]) id = 'concept'; if (skins[id]) return skins[id];
    const b = { g: new X.Group(), ws: [], skin: null }; try { CARLAB.skinBot(b, id); } catch (e) { console.warn('ghost car', e); }
    b.g.traverse((o) => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(() => glow) : glow; o.castShadow = o.receiveShadow = false; } else if (o.isLight || o.isSprite) o.visible = false; });
    b.g.visible = false; return skins[id] = b.g;
  }
  const near = (i, x0, z0, a, b) => { let bd = 1e18, bi = i; for (let k = -a; k <= b; k++) { const p = P[wrap2(i + k)], d = (p.x - x0) ** 2 + (p.z - z0) ** 2; if (d < bd) { bd = d; bi = i + k; } } return bi; };
  const frac = (i, x0, z0) => { const p = P[wrap2(i)], d = D[wrap2(i)]; return Math.max(-1, Math.min(1, ((x0 - p.x) * d.x + (z0 - p.z) * d.z) / (len / N))); };
  /** Get a decoded lap ready to drive on the loaded track: where on the road it is at every sample. */
  function prepare(g) {
    if (!g) return null; let i = near(L0, g.pts[0][0], g.pts[0][1], 40, 40), top = 0; const at = [];
    for (const [px, pz] of g.pts) { i = near(i, px, pz, 6, 30); top = Math.max(top, i - L0 + frac(i, px, pz)); at.push(top); }
    return { g, at, i: L0, obj: body(g.car) };
  }
  const timeAt = (R, q) => { const a = R.at; let lo = 0, hi = a.length - 1; if (q >= a[hi]) return R.g.ms / 1000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= q) lo = m; else hi = m; } return (lo + Math.max(0, Math.min(1, (q - a[lo]) / Math.max(1e-6, a[hi] - a[lo])))) / HZ; };
  function drive(R, t) {
    const o = R.obj, p = R.g.pts, k = t * HZ, n = Math.floor(k); if (t < 0 || n >= p.length - 1) { o.visible = false; return; }
    const f = k - n, a = p[n], b = p[n + 1], c = p[Math.min(p.length - 1, n + 2)], px = a[0] + (b[0] - a[0]) * f, pz = a[1] + (b[1] - a[1]) * f;
    if (n === 0) R.i = L0; R.i = wrap2(near(R.i, px, pz, 10, 25)); const j = wrap2(R.i + 1), y0 = P[R.i].y + (P[j].y - P[R.i].y) * Math.max(0, frac(R.i, px, pz));
    const h0 = Math.atan2(b[0] - a[0], b[1] - a[1]), h1 = Math.atan2(c[0] - b[0], c[1] - b[1]); let dh = h1 - h0; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    o.position.set(px, y0 + .02, pz); o.rotation.set(-Math.atan((P[j].y - P[R.i].y) * N / len), h0 + dh * f, 0, 'YXZ');
    o.visible = o.position.distanceToSquared(cam.position) > 16;
  }

  // ------------------------------------------------------------------ the race
  let T = null;                                       // {weekly, from, R, laps, lap, t0, pts, px, pz, pt, best, wx, fresh, delta}
  const show = (R) => { if (T.R && T.R !== R) T.R.obj.visible = false; T.R = R; if (R && !R.obj.parent) S.add(R.obj); };
  const cross = () => { const d = frac(L0, x, z) * len / N; return time - d / Math.max(5, Math.abs(v)); };       // when exactly the car was on the line
  function closeLap() {
    if (!T || T.t0 == null || T.pts.length < 40) return; const t1 = cross(), ms = Math.round((t1 - T.t0) * 1000), g = { map: MODES.mapNow(), ms, car: curCar, name: myName(), pts: T.pts }; while (T.pts.length - 1 > ms / 1000 * HZ) T.pts.pop();
    T.t0 = null; const text = G.encode(g); if (!G.decode(text)) return;                                          // not a full lap: turned round, say
    T.laps.push({ ms, text }); const old = bestOf(g.map); if (old && old.ms <= ms) return;
    mine[g.map] = text; save('apex-ghosts', JSON.stringify(mine)); T.fresh = true; if (T.from === 'best') show(prepare(G.decode(text)));
  }
  const def = (o) => ({
    id: 'trial', name: o.weekly ? 'Weekly Challenge' : 'Time Trial', laps: 3, map: o.map, bots: [],
    begin() { T = { weekly: o.weekly, from: o.from, ghost: o.ghost, sent: o.sent, laps: [], wx, R: null }; wx = 0; },
    reset() { T.laps = []; T.lap = 0; T.t0 = null; T.pts = []; T.fresh = false; T.delta = null; T.paid = 0; T.px = x; T.pz = z; T.pt = 0; const g = T.from === 'best' ? bestOf(o.map) : T.ghost; show(prepare(g)); if (T.R) T.R.obj.visible = false; },
    tick() {
      const L = Math.floor(prog / N) + 1;
      if (prog >= 0 && L > T.lap) { closeLap(); T.lap = L; T.t0 = cross(); T.pts = []; }
      if (T.t0 != null) for (let ts = T.t0 + T.pts.length / HZ; ts <= time; ts += 1 / HZ) { const f = Math.max(0, Math.min(1, (ts - T.pt) / Math.max(1e-4, time - T.pt))); T.pts.push([T.px + (x - T.px) * f, T.pz + (z - T.pz) * f]); }
      T.px = x; T.pz = z; T.pt = time;
      const t = T.t0 == null ? 0 : time - T.t0; if (T.R) { if (T.t0 != null) { drive(T.R, t); const q = prog - (T.lap - 1) * N + frac(wrap2(idx), x, z); T.delta = q > 2 ? t - timeAt(T.R, q) : null; } else T.R.obj.visible = false; }
      const d = T.delta, list = [[T.t0 == null ? '-:--' : G.clock(t * 1000).slice(0, -2), 'THIS LAP']];
      if (T.R) { list.push([G.clock(T.R.g.ms), T.from === 'best' ? 'YOUR BEST' : T.R.g.name]); if (d != null) list.push([(d < 0 ? '−' : '+') + Math.abs(d).toFixed(1), d < 0 ? 'AHEAD' : 'BEHIND', d < 0 ? '#6dff8a' : '#ff8a7a']); }
      MODES.strip(list);
    },
    end() { if (T.R) { T.R.obj.visible = false; } wx = T.wx; T = null; },
    hud: () => `${o.weekly ? 'WEEKLY CHALLENGE' : 'TIME TRIAL'}<br>Lap ${Math.max(1, Math.min(LAPS, lapN))} of ${LAPS}`,
    sub: () => (o.weekly ? 'This week\'s track: ' : '') + G.TRACKS[o.map].n,
    pay() { closeLap(); const b = Math.min(...T.laps.map((l) => l.ms), 1e9); T.beat = T.from !== 'best' && T.ghost && b < T.ghost.ms; let n = 300 + (T.fresh ? 700 : 0); if (T.beat && !(T.sent && T.sent.beat)) { n += 1000; if (T.sent) { T.sent.beat = true; save('apex-sent', JSON.stringify(sent)); } } return n; },
    result() {
      const L = T.laps, k = L.length ? L.reduce((a, l, i) => l.ms < L[a].ms ? i : a, 0) : -1, rows = L.map((l, i) => [i + 1, 'Lap ' + (i + 1), G.clock(l.ms), i === k]);
      if (T.ghost && T.from !== 'best') rows.push(['·', T.ghost.name + (T.from === 'lead' ? ', fastest this week' : ''), G.clock(T.ghost.ms)]);
      if (k >= 0 && o.weekly) post(L[k].text);
      return { badge: k < 0 ? '--' : G.clock(L[k].ms).slice(0, -2), title: T.beat ? `You beat ${T.ghost.name}` : T.fresh ? 'New best lap' : k < 0 ? 'No full lap' : 'Time trial', sub: `${G.TRACKS[o.map].n}  ·  ${CN[curCar]}`, rows, line: k < 0 ? '' : 'Best lap ' + G.clock(L[k].ms), buttons: k < 0 ? [] : [['Send lap', () => share(L[k].text)]] };
    },
  });

  async function share(text) {
    const g = G.decode(text); if (!g) return; const url = location.origin + location.pathname + '#g=' + G.encode(Object.assign(g, { name: myName() }));
    const m = await MODES.send(`My lap at ${G.TRACKS[g.map].n}: ${G.clock(g.ms)}. Race my ghost.`, url); if (m) note2(m);
  }
  const toast = document.createElement('div'); toast.className = 'keep'; toast.style.cssText = 'position:absolute;left:50%;bottom:calc(22px + var(--b));transform:translateX(-50%);background:#fff;color:#0b1220;border-radius:10px;padding:9px 16px;font-weight:800;font-size:13px;z-index:90;display:none;pointer-events:none'; $('stage').appendChild(toast);
  let tt = 0; const note2 = (t) => { toast.textContent = t; toast.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => { toast.style.display = 'none'; }, 2600); };

  // ------------------------------------------------------------------ choosing a track and a ghost
  const pg = MODES.page(), nameBox = () => `<span style="flex:none;font-size:11px;opacity:.8">Your name</span><input data-n maxlength="12" value="${esc(myName())}" aria-label="Your name">`;
  const wire = () => { const i = pg.el.querySelector('[data-n]'); if (i) { i.onchange = () => { save('apex-name', G.cleanName(i.value)); i.value = myName(); }; for (const ev of ['keydown', 'keyup']) i.addEventListener(ev, (e) => e.stopPropagation()); } };
  const go = (o) => { const i = pg.el.querySelector('[data-n]'); if (i) save('apex-name', G.cleanName(i.value)); pg.shut(); setTimeout(() => MODES.start(def(o)), 30); };
  function open() {
    const S2 = sent.map((s, i) => { const g = G.decode(s.g); return `<div class="hl r" style="border-top:1px solid #4dd8ff88"><span><b>${esc(g.name)}</b> · ${G.TRACKS[g.map].n}<br><i>${G.clock(g.ms)} in the ${esc(CN[g.car] || CN.concept)}${s.beat ? ' · you beat it' : ''}</i></span><button data-del="${i}" aria-label="Remove">✕</button><button class="on" data-s="${i}">Race it</button></div>`; }).join('');
    pg.open(`<div class="top"><b>Time Trial</b>${nameBox()}<button data-x>Close</button></div><p>Three laps alone against the ghost of your best lap. Send a lap to a friend and they race your ghost, whenever they like.</p>${S2}
      ${G.TRACKS.map((t, i) => { const b = bestOf(i); return `<div class="r"><span>${t.n}<br><i>${b ? 'Your best ' + G.clock(b.ms) : 'No lap yet'}</i></span>${b ? `<button data-send="${i}">Send</button>` : ''}<button class="on" data-t="${i}">Race</button></div>`; }).join('')}`); wire();
    pg.el.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => go({ map: +b.dataset.t, from: 'best' }); });
    pg.el.querySelectorAll('[data-send]').forEach((b) => { b.onclick = () => { const i = pg.el.querySelector('[data-n]'); save('apex-name', G.cleanName(i.value)); share(mine[b.dataset.send]); }; });
    pg.el.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { sent.splice(+b.dataset.del, 1); save('apex-sent', JSON.stringify(sent)); open(); }; });
    pg.el.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const s = sent[+b.dataset.s], g = G.decode(s.g); go({ map: g.map, from: 'friend', ghost: g, sent: s }); }; });
  }
  // A friend's link: #g=<lap>
  function incoming() {
    const m = /^#g=([\w.~-]+)$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname + location.search); const g = G.decode(m[1]);
    if (!g) return note2('That lap link is not complete. Ask for it again.');
    if (!sent.some((s) => s.g === m[1])) { sent.unshift({ g: m[1] }); sent.length = Math.min(sent.length, 5); save('apex-sent', JSON.stringify(sent)); } open();
  }
  const hello = () => { if (garage && !document.getElementById('ld') && $('go') && !$('go').disabled) incoming(); else setTimeout(hello, 400); }; if (/^#g=/.test(location.hash)) hello(); addEventListener('hashchange', () => { if (garage) incoming(); });

  // ------------------------------------------------------------------ the week
  let board = null; const local = () => { const w = G.week(), s = read('apex-week', {}); return s.w === w ? s : { w }; };
  const api = (text) => fetch('api/weekly', { method: text ? 'POST' : 'GET', headers: Object.assign({ 'X-Player': myId() }, text ? { 'Content-Type': 'application/json' } : {}), body: text ? JSON.stringify({ ghost: text }) : undefined }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'The board is not answering'); return board = j; });
  async function post(text) {
    const g = G.decode(text), l = local(); if (!g) return; if (!l.g || G.decode(l.g).ms > g.ms) { l.g = text; save('apex-week', JSON.stringify(l)); }
    try { const j = await api(l.g), me = j.top.find((r) => r.me) || j.you, st = document.querySelector('#rs .st'); if (me && st && done) st.textContent += `  ·  ${place(me.place)} of ${j.drivers} this week`; } catch (e) { note2('Lap saved on this phone. ' + e.message); }
  }
  const place = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  function week() {
    const w = G.week(), map = board && board.week === w ? board.map : G.weekMap(w), left = G.weekEnds(w) - Date.now(), d = Math.floor(left / 864e5), h2 = Math.floor(left % 864e5 / 36e5), l = local(), my = l.g && G.decode(l.g), b = board && board.week === w ? board : null, lead = b && b.ghost && G.decode(b.ghost), first = b && b.top[0];
    const row = (r) => `<div class="r${r.me ? ' me' : ''}"><em style="width:26px">${r.place}</em><span>${esc(r.name)}${r.me ? ' (you)' : ''} <i>${esc(CN[r.car] || CN.concept)}</i></span><em>${G.clock(r.ms)}</em></div>`;
    pg.open(`<div class="top"><b>Weekly Challenge</b>${nameBox()}<button data-x>Close</button></div><p><b>${G.TRACKS[map].n}</b> · ends in ${d ? d + (d > 1 ? ' days ' : ' day ') : ''}${h2} h${my ? ' · your best ' + G.clock(my.ms) : ''}. Dry road, any car, fastest single lap wins.</p>
      <div class="r" style="border:0;padding-top:0"><button class="on" data-w style="flex:1">${lead && !first.me ? `Race the ghost of ${esc(lead.name)}` : 'Race'}</button></div>
      ${b ? (b.top.length ? b.top.map(row).join('') + (b.you ? row(b.you) : '') : '<p>Nobody has set a lap yet this week. Be the first.</p>') + (b.shared ? '' : '<p>The shared board is not switched on yet, so this list can start over at any time. Your own best stays on this phone.</p>') : '<p data-wait>Loading the board…</p>'}`); wire();
    pg.el.querySelector('[data-w]').onclick = () => go(lead && !first.me ? { map, weekly: true, from: 'lead', ghost: lead } : { map, weekly: true, from: 'best' });
  }
  function openWeek() { week(); api().then(() => { if (pg.el.style.display !== 'none' && pg.el.querySelector('[data-w]') && document.activeElement !== pg.el.querySelector('[data-n]')) week(); }).catch((e) => { const n = pg.el.querySelector('[data-wait]'); if (n) n.textContent = 'The board is not answering right now. You can still race: your lap is saved and sent next time.'; }); }

  MODES.extra.push(() => ['Time Trial', 'Alone against your own ghost. Send your lap to a friend and they race it.', '6 TRACKS  |  3 LAPS', open]);
  MODES.extra.push(() => ['Weekly Challenge', `Everyone, one track: ${G.TRACKS[G.weekMap(G.week())].n}. Fastest lap of the week wins.`, 'ONE BOARD FOR ALL', openWeek]);
  window.trial = { open, openWeek, start: (o) => MODES.start(def(o)), get state() { return T; }, ghosts: mine, sent };
})();
