// Three small goals a day (shared/daily.js), paid the moment they are done, with a bonus for all three.
// Shown on the Missions page (challenges.js). Kept on this device.
(() => {
  if (!window.MODES || !window.DAILY || !window.callout) return;
  const CO = window.callout, Q = window.DAILY; let day = '', list = [], s = null;
  const store2 = () => save('apex-daily', JSON.stringify(s));
  function today() {
    const d = Q.dayOf(new Date()); if (d === day) return; day = d; list = Q.pick(d); let o = null; try { o = JSON.parse(load('apex-daily') || 'null'); } catch (e) {}
    s = o && o.d === d && Array.isArray(o.p) ? { d, p: [0, 1, 2].map((i) => +o.p[i] || 0), all: !!o.all } : { d, p: [0, 0, 0], all: false };
  }
  const ok = (i) => s.p[i] >= list[i][2]; let queue = [], qt = 0;
  const tell = (t) => { queue.push(t); }; setInterval(() => { if (queue.length && performance.now() > qt) { qt = performance.now() + 2700; MODES.toast(queue.shift()); } }, 200);
  function hear(what, info) {
    today(); let hit = false;
    list.forEach((m, i) => { if (ok(i)) return; const n = m[4](what, info); if (!n) return; hit = true; s.p[i] = Math.min(m[2], s.p[i] + n); if (ok(i)) { MODES.money(m[3]); tell(`Mission done: ${m[1]}  +${m[3]}`); } });
    if (!hit) return; if (!s.all && [0, 1, 2].every(ok)) { s.all = true; MODES.money(Q.BONUS); tell(`All three missions done  +${Q.BONUS.toLocaleString()}`); } if (what !== 'nitro') store2();
  }
  // Things the races do not announce by themselves.
  let seen = CO.state.hist.reduce((a, c) => Math.max(a, c.at), 0), rk = 0, rkT = 0, nit = 0, fast = false, wall = 0, last = 0, rung = false;
  MODES.ears.push((w, i) => { if (w === 'finish') { i.clean = i.clean !== false && !wall; if (nit > .2) { hear('nitro', { s: nit }); nit = 0; } } hear(w, i); if (w === 'finish') store2(); });
  setInterval(() => {
    if (garage || (window.arena && arena.on)) { rk = 0; return; }
    if (time < last || time === 0) { rk = 0; nit = 0; fast = false; wall = 0; rung = false; } const dt = time - last; last = time;
    for (const c of CO.state.hist) if (c.at > seen && c.rival !== 'DISPATCH') { if (c.outcome === 'busted' || c.outcome === 'duel') MODES.count('read'); if (c.outcome === 'busted') MODES.count('bust'); }
    seen = CO.state.hist.reduce((a, c) => Math.max(a, c.at), seen); if (CO.state.called && !rung) { rung = true; MODES.count('ring'); }
    if (!run || done || count > 0) return;
    if (time > 1 && typeof wallT === 'number' && performance.now() - wallT < 250) wall = 1; if (K.nitro && nitro > 0 && v > 5 && dt > 0 && dt < 1) { nit += dt; if (nit > 1) { MODES.count('nitro', { s: nit }); nit = 0; } }
    if (!fast && v * 3.6 >= 270) { fast = true; MODES.count('fast'); }
    if (bots.length > 1) { const r = rank(); if (!rk || r === rk) { if (!rk) rk = r; rkT = 0; } else if (r > rk) rk = r; else if ((rkT += .1) > .8) { for (let k = r; k < rk; k++) MODES.count('pass'); rk = r; rkT = 0; } }       // a pass counts once it has held
  }, 100);

  // The rows for the Missions page (challenges.js).
  function rows() { today(); return list.map((m, i) => { const d = ok(i); return `<div class="r"><span style="${d ? 'opacity:.55;text-decoration:line-through' : ''}">${CO.esc(m[1])}</span><em style="color:${d ? '#6dff8a' : '#fff'}">${d ? 'Done' : m[2] > 1 ? `${Math.floor(s.p[i])}/${m[2]}` : '+' + m[3]}</em>${d ? '' : `<button data-go="${m[5]}" aria-label="Go: ${CO.esc(m[1])}">GO</button>`}</div>`; }).join('') + `<div class="r"><span><i>All three</i></span><em>${s.all ? 'Done' : '+' + Q.BONUS}</em></div>`; }
  today(); window.MISSIONS = { rows, get done() { today(); return [0, 1, 2].filter(ok).length; }, get list() { return list; }, get state() { return s; }, hear };
})();
