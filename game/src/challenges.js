// Everything to chase besides the rivals, on one page of its own: Missions. Today's three missions, this week's track, and eight
// challenges with a twist each. A button on Home, under the season, opens it. Done ones are kept on this device.
(() => {
  if (!window.MODES || !window.STUNT || !window.trial) return;
  const CO = window.callout, G = window.GHOST, FIRST = 900, AGAIN = 250, LOST = 100, ALL5 = [0, 1, 2, 3, 4], GONE = 25;
  const st = (() => { try { const s = JSON.parse(load('apex-chal') || '{}'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } })();
  let T = null;                                                             // the challenge being raced: what has happened so far
  const place = () => T && T.lost ? 9 : rank();
  // ok: is it passed, at the line? show: the strip while driving.
  const LIST = [
    { id: 'freight', n: 'Freight Run', map: 4, laps: 2, train: true, d: 'A freight train stands across the forest road. Only the ramp on the left gets over it, and whoever misses it hits the train. Finish first.', ok: () => place() === 1, show: () => [[T.n.train || 0, 'TRAINS JUMPED']] },
    { id: 'loop', n: 'Loop the Mesa', map: 1, laps: 2, d: 'Go through the loop on both laps, and still finish first.', ok: () => (T.n.loop || 0) > 1 && place() === 1, show: () => [[`${T.n.loop || 0} / 2`, 'LOOPS', (T.n.loop || 0) > 1 ? '#6dff8a' : '']] },
    { id: 'sky', n: 'High Road', map: 3, laps: 2, d: 'Where Tokyo splits, take the skyway on both laps. Finish in the top two.', ok: () => (T.n.sky || 0) > 1 && place() < 3, show: () => [[`${T.n.sky || 0} / 2`, 'SKYWAY', (T.n.sky || 0) > 1 ? '#6dff8a' : '']] },
    { id: 'tank', n: 'One Tank', map: 0, laps: 2, d: 'Nitro no longer refills by itself. Only the jump and the tunnel give it back. Finish first.', ok: () => place() === 1, tick() { if (nitro > T.tank && nitro - T.tank < .03 && !STUNT.me.tun) nitro = T.tank; T.tank = nitro; }, show: () => [[Math.round(nitro * 100) + '%', 'NITRO LEFT', nitro < .2 ? '#ff7a6a' : '']] },
    { id: 'clean', n: 'Clean Lines', map: 2, laps: 2, d: 'The mountain road, and only two touches of the wall allowed. The third ends it. Finish in the top three.', ok: () => T.walls < 3 && place() < 4, tick() { if (typeof wallT === 'number' && wallT > T.wt + 900) { T.wt = wallT; T.walls++; MODES.say(T.walls > 2 ? 'THAT WAS THE THIRD' : 'WALL', T.walls > 2 ? '' : `${3 - T.walls} left`, '#ff7a6a'); if (T.walls > 2) { T.lost = true; MODES.finish(); } } }, show: () => [[`${T.walls} / 2`, 'WALL TOUCHES', T.walls > 1 ? '#ff7a6a' : '']] },
    { id: 'sand', n: 'Sand Jumper', map: 6, laps: 2, d: 'Through the pyramid twice. Take at least four of the glowing ramps, and still finish first.', ok: () => (T.n.jump || 0) > 3 && place() === 1, show: () => [[`${T.n.jump || 0} / 4`, 'JUMPS', (T.n.jump || 0) > 3 ? '#6dff8a' : '']] },
    { id: 'rush', n: 'Rush Hour', map: 3, laps: 2, traffic: [20, true], tops: [42, 43, 44, 45, 46], d: 'Tokyo, and everyone is driving home. Taxis, buses and five rivals. Hit fewer than four cars and finish in the top two.', ok: () => (T.n.bump || 0) < 4 && place() < 3, show: () => [[`${T.n.bump || 0} / 3`, 'CARS HIT', (T.n.bump || 0) > 3 ? '#ff7a6a' : ''], [T.n.near || 0, 'NEAR MISSES']] },
    { id: 'last', n: 'Last Car Out', map: 5, laps: 12, d: `Every ${GONE} seconds the last car is out. Be the only one left.`, ok: () => !T.lost && !bots.length, tick: lastOut, show: () => [[Math.max(0, Math.ceil(T.next - time)), 'SECONDS', T.next - time < 8 && rank() > bots.length ? '#ff7a6a' : ''], [bots.length + 1, 'CARS LEFT'], [rank() > bots.length ? 'LAST' : 'SAFE', 'YOU ARE', rank() > bots.length ? '#ff7a6a' : '#6dff8a']] },
  ];
  function lastOut() {
    if (time < T.next || !bots.length) return; T.next += GONE; if (rank() > bots.length) { T.lost = true; MODES.finish(); return; }
    let k = 0; bots.forEach((b, i) => { if (b.p < bots[k].p) k = i; }); const n = names[k], [b] = bots.splice(k, 1); b.g.visible = false;
    // The lists stay in step: whoever is out goes to the back of them.
    const a = ALL.indexOf(b), [c] = ALL.splice(a, 1), [m] = names.splice(k, 1); ALL.push(c); names.push(m); if (tags[bots.length]) tags[bots.length].style.display = 'none';
    MODES.say(`${n} IS OUT`, bots.length ? `${bots.length + 1} cars left` : 'Only you', '#6dff8a'); if (!bots.length) MODES.finish();
  }
  const make = (c) => ({
    id: 'chal', name: c.n, laps: c.laps, map: c.map, bots: ALL5, train: c.train, traffic: c.traffic, tops: c.tops, callAt: 999, quiet: true,
    reset() { T = { n: {}, walls: 0, wt: performance.now(), tank: nitro, next: GONE, lost: false }; if (bots.length < 5) { bots.splice(0, bots.length, ...ALL.slice(0, 5)); bots.forEach((b) => { b.g.visible = true; }); grid(); } },
    tick() { if (!T) return; if (c.tick) c.tick(); if (!done) MODES.strip(c.show()); },
    end() { T = null; }, info: () => ({ chal: c.id, passed: T && T.passed }),
    sub: () => c.n + (c.id === 'last' ? '' : `  ·  Lap ${Math.min(lapN, LAPS)} of ${LAPS}`),
    pay() { const first = !st[c.id]; T.passed = !!c.ok(); if (T.passed) { st[c.id] = 1; save('apex-chal', JSON.stringify(st)); } T.first = first; return T.passed ? (first ? FIRST : AGAIN) : LOST; },
    result: (p) => ({ title: T && T.passed ? (T.first ? 'Challenge done' : 'Done again') : 'Not this time', sub: c.d, line: `${c.n}: ${T && T.passed ? 'done' : 'I will be back'}`, buttons: [['Missions', () => { window.polish && polish.leave(); setTimeout(open, 150); }]] }),
  });
  MODES.ears.push((w) => { if (T && w !== 'finish') T.n[w] = (T.n[w] || 0) + 1; });
  const start = (id) => { const c = LIST.find((q) => q.id === id); return !!c && MODES.start(make(c)); };

  function html() {
    const w = G.week(), left = G.weekEnds(w) - Date.now(), d = Math.floor(left / 864e5), h2 = Math.floor(left % 864e5 / 36e5), Q = window.MISSIONS, n = LIST.filter((c) => st[c.id]).length;
    return (Q ? `<p style="margin:8px 0 0;font-weight:800;opacity:1">Today's missions, ${Q.done} of 3 done <span style="font-weight:500;opacity:.75">· new ones every day</span></p>` + Q.rows() : '')
      + `<div class="r hl" style="margin-top:10px"><span><b>This week: ${CO.esc(G.TRACKS[G.weekMap(w)].n)}</b><br><i>One track for everyone, fastest lap wins. Ends in ${d ? d + (d > 1 ? ' days ' : ' day ') : ''}${h2} h</i></span><button class="on" data-week>Open</button></div>`
      + `<p style="margin:12px 0 0;font-weight:800;opacity:1">Challenges, ${n} of ${LIST.length} done <span style="font-weight:500;opacity:.75">· ${FIRST} coins the first time</span></p>`
      + LIST.map((c) => `<div class="r"><span><b>${c.n}</b> <i>${CO.esc(G.TRACKS[c.map].n)}</i><br><i>${c.d}</i></span>${st[c.id] ? '<em style="color:#6dff8a">Done</em>' : ''}<button class="${st[c.id] ? '' : 'on'}" data-ch="${c.id}">${st[c.id] ? 'Again' : 'Start'}</button></div>`).join('');
  }
  function wire(el, shut) { el.querySelector('[data-week]').onclick = () => { shut(); trial.openWeek(); }; el.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { shut(); setTimeout(() => MODES.go(b.dataset.go), 30); }; }); el.querySelectorAll('[data-ch]').forEach((b) => { b.onclick = () => { shut(); setTimeout(() => start(b.dataset.ch), 30); }; }); }
  const pg = MODES.page(); function open() { pg.open(`<div class="top"><b>Missions</b><button data-x>Close</button></div>${html()}`); wire(pg.el, pg.shut); }

  // On Home, under the season.
  const css = document.createElement('style'); css.textContent = `#ms{position:absolute;left:calc(14px + var(--l));top:calc(199px + var(--t));width:min(250px,31%);height:36px;border:0;border-radius:10px;background:#1c1d20e8;color:#fff;text-align:left;padding:0 12px;pointer-events:auto;box-shadow:0 4px 18px #0007;display:flex;align-items:center;gap:5px;font:800 12px Inter,system-ui,sans-serif}#ms span{flex:1}#ms i{width:16px;height:5px;border-radius:3px;background:#ffffff30}#ms i.on{background:#6dff8a}#ms em{font-style:normal;margin-left:4px;opacity:.85}
@media (max-height:360px){body #stage #bn{height:46px}body #stage #bn .go{bottom:8px;padding:6px 12px}body #stage #bn .t{top:6px}body #stage #bn .t b{font-size:14px;margin-top:1px}body #stage #sn{top:calc(107px + var(--t));height:34px;padding:4px 10px}body #stage #sn i{margin-top:5px}body #stage #ms{top:calc(144px + var(--t));height:32px;padding:0 10px}#hmCar{display:none}}`; document.head.appendChild(css);
  const g0 = gDraw; gDraw = function () { const r = g0.apply(this, arguments); if (lscr !== 'home' || MODES.fresh() || !window.MISSIONS) return r; const n = MISSIONS.done, b = document.createElement('button'); b.id = 'ms'; b.setAttribute('aria-label', `Missions, ${n} of 3 done today`); b.innerHTML = `<span>MISSIONS</span>${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}<em>${n} / 3</em>`; b.onclick = open; GU.appendChild(b); return r; };
  window.CHALLENGES = { open, LIST, html, wire, start, st, get state() { return T; } };
})();
