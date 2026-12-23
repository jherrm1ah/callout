// Career: the rivals one after the other, each on their home track. First an event to earn the duel, then the duel.
// OMEN waits at the end. Every kind of race turns up on the way. Progress is kept on this device.
(() => {
  if (!window.MODES || !window.boss || !window.DRAG || !window.police || !window.trial || !window.callout) return;
  const CO = window.callout, G = window.GHOST, FIVE = ['ORBIT', 'KADA', 'FRACTAL', 'NEONDAY', 'VOLT'];
  // goal: [what to do, is it done? (finish info), start]
  const ROAD = [
    { who: 'ORBIT', map: 0, top: 43, line: 'So you want a career. Beat me round the coast once, and I will take you seriously.', goal: ['Win a Quick Race', (i) => i.id === 'first' && i.won, () => MODES.first()] },
    { who: 'KADA', map: 4, top: 45, line: 'My forest, my rules. Show me one quick lap, and then we talk.', goal: ['Lap Redwood Rally in under 1:10', (i) => i.id === 'trial' && i.map === 4 && i.best < 70000, () => trial.start({ map: 4, from: 'best' })] },
    { who: 'FRACTAL', map: 2, top: 46.5, traffic: [9], line: 'I do not race people who cannot change gear. A quarter mile, then the mountain. They have not closed the road for us, so watch for cars.', goal: ['Beat FRACTAL in a Drag Race', (i) => i.id === 'drag' && i.won && i.rival === 'FRACTAL', () => DRAG.start('FRACTAL')] },
    { who: 'NEONDAY', map: 3, top: 47.5, traffic: [17, true], line: 'You drive like the road is empty. Show me the highway first. Then Tokyo, at rush hour, taxis and all.', goal: ['Score 5,000 in Highway Battle', (i) => i.id === 'highway' && i.score >= 5000, () => highway.start()] },
    { who: 'VOLT', map: 5, top: 48.5, train: true, line: 'Lose the police once, and I will meet you at the yard. A freight train stands across the road there. I jump it. Do you?', goal: ['Escape a Police Chase', (i) => i.id === 'police' && i.escaped, () => police.start()] },
  ];
  const PAY = [500, 600, 700, 800, 950];
  const st = (() => { try { const s = JSON.parse(load('apex-career') || '{}'); return { c: Math.max(0, Math.min(6, s.c | 0)), s: s.s === 1 ? 1 : 0 }; } catch (e) { return { c: 0, s: 0 }; } })(), keep = () => save('apex-career', JSON.stringify(st));
  let live = null, won = false;                       // the step being raced right now, and whether it was just passed
  const duelDef = (r, k) => ({
    id: 'career', name: `Career: ${r.who}`, laps: 2, map: r.map, train: r.train, traffic: r.traffic, duel: true, bots: [names.indexOf(r.who)], callAt: 11,
    reset() { bots[0].top = r.top; },
    tick() { const b = bots[0], gap = (b.p - prog) * len / N; b.gr = CO.state.fx ? 0 : Math.max(-3, Math.min(8, (-gap - 12) * .06)); },
    end() { ALL.forEach((b) => { b.gr = 0; }); }, info: () => ({ rival: r.who }),
    sub: () => `${r.who} at ${G.TRACKS[r.map].n}  ·  Lap ${Math.min(lapN, LAPS)} of ${LAPS}`,
    pay: (w, place) => place === 1 ? (st.c === k && st.s === 1 ? PAY[k] : 400) : 150,
    result: (place) => ({ title: place === 1 ? `${r.who} is beaten` : `${r.who} holds the road`, sub: place === 1 ? (k < 4 ? `Next on the road: ${ROAD[k + 1].who}` : 'Only OMEN is left') : 'Try again when you are ready', line: place === 1 ? `Career: I beat ${r.who}` : `${r.who} got me this time` }),
  });
  function go(c, s) {
    if (c > st.c || c === st.c && s > st.s) return; pg.shut(); won = false; setTimeout(() => {
      if (c === 5) { live = { c, s: 0 }; if (!boss.start(1)) live = null; return; } const r = ROAD[c]; live = { c, s }; const ok = s ? MODES.start(duelDef(r, c)) : r.goal[2](); if (ok === false) live = null;
    }, 30);
  }
  MODES.ears.push((w, i) => {
    if (w !== 'finish' || !live) return; won = false; const { c, s } = live; if (c !== st.c || s !== st.s) return;
    if (c === 5) { if (i.id === 'boss' && i.won) { st.c = 6; won = true; keep(); MODES.toast('Career complete. The road is yours.', 4000); } return; }
    if (s === 0 ? ROAD[c].goal[1](i) : i.id === 'career' && i.won) { won = true; if (s) { st.c++; st.s = 0; } else { st.s = 1; MODES.money(300); MODES.toast(`Career: ${ROAD[c].who} will race you now  +300`, 4000); } keep(); }
  });
  (function watch() { if (live && garage && !MODES.on && !MODES.busy()) live = null; setTimeout(watch, 500); })();

  // ------------------------------------------------------------------ the road
  const pg = MODES.page(), COL = { NEONDAY: '#d6249f', FRACTAL: '#2a7de1', KADA: '#e8761f', ORBIT: '#6b4de6', VOLT: '#1fa37a', OMEN: '#b0121b' };
  const face = (n, on) => `<div style="flex:none;width:34px;height:34px;border-radius:50%;background:${on ? COL[n] : '#2a3344'};display:flex;align-items:center;justify-content:center;font-weight:900">${n[0]}</div>`;
  const tabs = (on) => `<div style="display:flex;gap:8px;margin:8px 0">${[['road', 'Rivals'], ['chal', 'Challenges']].map(([k, n]) => `<button data-tab="${k}" class="${k === on ? 'on' : ''}" style="flex:1">${n}</button>`).join('')}</div>`;
  function open(talk, tab) {
    const C = window.CHALLENGES, wire = () => pg.el.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => open(false, b.dataset.tab); });
    if (tab === 'chal' && C) { pg.open(`<div class="top"><b>Career</b><button data-x>Close</button></div>${tabs('chal')}${C.html()}`); wire(); C.wire(pg.el, pg.shut); return; }
    const row = (n, sub, state, btns) => `<div class="r${state === 1 ? ' hl' : ''}" style="${state === 0 ? 'opacity:.5' : ''}">${face(n, state)}<span><b>${n}</b> <i>${sub}</i></span>${btns}</div>`;
    pg.open(`<div class="top"><b>Career</b><span style="font-size:12px;opacity:.8">${Math.min(st.c, 6)} of 6 beaten</span><button data-x>Close</button></div>${C ? tabs('road') : ''}
      <p>${st.c > 5 ? 'You beat everyone. Race any of them again.' : st.c === 5 ? '“You took your time. Come out to the desert.”' : `“${CO.esc(ROAD[st.c].line)}”`}</p>` + ROAD.map((r, k) => {
      const t = G.TRACKS[r.map].n; if (k > st.c) return row(r.who, `<br>${t}`, 0, '<em>Locked</em>'); if (k < st.c) return row(r.who, `<br>${t}`, 2, `<em style="color:#6dff8a">Beaten</em><button data-c="${k}" data-s="1">Again</button>`);
      return row(r.who, `<br>${st.s ? '✓ ' : '1. '}${r.goal[0]}<br>2. Duel at ${t}, two laps${r.train ? ', over the train' : r.traffic ? ', in traffic' : ''}`, 1, `<button class="on" data-c="${k}" data-s="${st.s}">${st.s ? 'Duel' : 'Start'}</button>`);
    }).join('') + row('OMEN', '<br>Mesa Speedway, three laps', st.c < 5 ? 0 : st.c === 5 ? 1 : 2, st.c < 5 ? '<em>Locked</em>' : `<button class="${st.c === 5 ? 'on' : ''}" data-c="5" data-s="0">${st.c === 5 ? 'Race' : 'Again'}</button>`));
    wire(); pg.el.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => go(+b.dataset.c, +b.dataset.s); }); const h2 = pg.el.querySelector('.hl'); if (h2) h2.scrollIntoView({ block: 'nearest' });
    if (talk !== false && st.c < 5 && CO.mode() !== 'off') CO.speak(ROAD[st.c].line, ROAD[st.c].who);
  }
  /** The extra button on the results screen while a career step is being raced. */
  const after = (home) => live ? [[won ? 'Next' : 'Career', () => { home(); live = null; setTimeout(open, 150); }]] : [];
  const next = () => st.c > 5 ? 'All six beaten' : st.c === 5 ? 'Next: OMEN' : `Next: ${ROAD[st.c].who}${st.s ? ', duel' : ''}`;
  MODES.extra.push(() => ['Career', 'Beat the rivals one by one. Challenges, missions and the race of the week are in here too.', `${st.c} OF 6  |  ${next().toUpperCase()}`, () => open()]);
  const g0 = gDraw; gDraw = function () { const r = g0.apply(this, arguments); if (lscr !== 'home') return r; const cb = [...GU.querySelectorAll('button')].find((b) => b.textContent === 'Call a rival'); if (cb) { const b = cb.cloneNode(false); b.className = ''; b.textContent = 'Career'; b.title = next(); b.style.background = '#fff'; b.style.color = '#0b1220'; b.style.borderColor = '#fff'; b.onclick = () => open(); cb.after(b); } return r; };
  window.CAREER = { open, after, go, st, ROAD, beat: (n) => FIVE.indexOf(n) >= 0 && FIVE.indexOf(n) < st.c, get live() { return live; } };
})();
