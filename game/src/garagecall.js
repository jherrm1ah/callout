/* Garage challenges: pick a car and a rival who saw it phones to mock it and call you out.
   Answer them (bluff / bring it) and the duel starts from the garage, against that rival in their own car,
   for the prize your answer earned. Loaded last: uses callout.js, garage.js and the game's globals
   (garage, lscr, curCar, swapCar, ALL, bots, names, setMode, duel, mb, startRace, credits, prog, done, run, gDraw). */
(function () {
  const CO = window.callout, RV = window.CALLOUT_RIVALS;
  if (!CO || !RV || typeof swapCar !== 'function' || typeof ALL === 'undefined') return;
  const SETTLE = 2500;        // ms on the same car before the phone rings
  const GAP = 180000;         // at least this long between calls the player did not ask for
  const AUTO = 6;             // seconds until an accepted duel starts by itself
  const BASE_TOP = 47;        // the duel rival's top speed in setMode()

  const book = (() => { try { return JSON.parse(load('apex-duels') || '{}') || {}; } catch (e) { return {}; } })();
  const score = r => { const b = book[r]; return b && (b.w || b.l) ? `Duels: you ${b.w || 0}, them ${b.l || 0}` : ''; };
  let due = 0, dueCar = '', asked = false, lastAt = -1e9, lastCar = '', lastRival = '';
  let offer = null;           // the challenge on the card, waiting for "race now"
  let D = null;               // the duel being raced

  // ---- when to ring ---------------------------------------------------------------------
  const shown = id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none'; };
  const free = () => garage && !run && !D && !offer && !CO.state.active && !document.hidden &&
    (lscr === 'home' || lscr === 'garage') && !(window.arena && window.arena.on) &&
    !(window.GARAGE && GARAGE.playing) && !['pm', 'entry', 'arintro', 'arres', 'coSet'].some(shown);

  const swap0 = swapCar;
  swapCar = function () {
    const was = curCar, r = swap0.apply(this, arguments);
    if (garage && curCar !== was) { due = performance.now() + SETTLE; dueCar = curCar; asked = false; }
    return r;
  };

  function call() {
    const all = Object.keys(RV.RIVALS).filter(n => names.includes(n));
    const pool = all.filter(n => n !== lastRival);
    const rival = (pool.length ? pool : all)[Math.floor(Math.random() * (pool.length || all.length))];
    if (!rival) return false;
    const ok = CO.garageCall(rival, { car: curCar, grudge: (book[rival] || {}).last, sub: score(rival) },
      { landed: (o, card) => landed(rival, o, card) });
    if (ok) { lastAt = performance.now(); lastCar = curCar; lastRival = rival; due = 0; }
    return ok;
  }
  /** Ring now, however recent the last call was (P in the garage, or the Rival calls panel). */
  function now() {
    if (!garage || CO.mode() === 'off' || lscr !== 'home' && lscr !== 'garage') return;
    due = performance.now(); asked = true;                  // waits for the entrance show to end, if one is on
  }

  // ---- the challenge after the call --------------------------------------------------------
  function landed(rival, o, card) {
    if (typeof gDraw === 'function') gDraw();              // credits may have changed
    if (!o.stakes) return;
    const auto = o.key === 'duel' || o.key === 'fooled';    // they said "bring it", so bring it
    offer = { rival, win: o.stakes.win, pace: o.stakes.pace, at: performance.now(), until: auto ? AUTO : 0 };
    CO.state.hideAt = 0;
    const box = document.createElement('div');
    box.innerHTML = `<div class="stake">Duel against ${CO.esc(rival)} in the ${CO.esc(RV.GARAGE[rival].car)}. Beat them for <b>+${o.stakes.win} credits</b>.</div>
      <div class="ch"><button class="yes">1 · Race now</button><button>2 · Not now</button></div>`;
    card.appendChild(box);
    const [yes, no] = box.querySelectorAll('button');
    offer.btn = yes;
    yes.onclick = e => { e.stopPropagation(); go(); };
    no.onclick = e => { e.stopPropagation(); drop(); };
  }
  function drop() { offer = null; CO.hangUp(); }
  addEventListener('keydown', e => {
    if (e.repeat || !garage) return;
    if (offer) { if (performance.now() - offer.at < 600) return; if (e.key === '1') go(); else if (e.key === '2' || e.key === 'Escape') drop(); }
    else if (e.key === 'p' || e.key === 'P') now();
  });

  // ---- the duel ---------------------------------------------------------------------------
  // Two-car duels race ALL[0], so the caller moves to the front (car, name and all) until we are back in the garage.
  function go() {
    if (!offer || !ALL.length) return;
    const k = names.indexOf(offer.rival), o = offer; offer = null; CO.hangUp();
    if (k < 0 || !ALL[k]) return;
    D = { rival: o.rival, win: o.win, all: ALL.slice(), names: names.slice(), tops: ALL.map(b => b.top), duel, label: mb.textContent, won: null };
    ALL.unshift(ALL.splice(k, 1)[0]); names.unshift(names.splice(k, 1)[0]);
    setMode(true); mb.textContent = 'Mode: Two-Car Duel';
    ALL[0].top = BASE_TOP + o.pace;
    startRace();
  }
  function settle() {
    const won = !(bots[0].p > prog), b = book[D.rival] = book[D.rival] || { w: 0, l: 0 };
    D.won = won; b[won ? 'w' : 'l']++; b.last = won ? 'won' : 'lost'; save('apex-duels', JSON.stringify(book));
    if (won) { credits += D.win; save('apex-credits', credits); }
    CO.speak(won ? 'Fine. You earned that one. Next time, I pick the track.' : 'Told you. Pick a better car next time.', D.rival);
  }
  function restore() {
    const d = D; D = null;
    ALL.splice(0, ALL.length, ...d.all); d.names.forEach((n, i) => { names[i] = n; });
    setMode(d.duel); ALL.forEach((b, i) => { b.top = d.tops[i]; }); mb.textContent = d.label;
    if (d.won === null) return;                             // left before the finish: no result
    // setMode() just reset the race clock, and callout.js clears its card when that happens: show ours after.
    setTimeout(() => garage && !CO.state.active && CO.showCard('', `${CO.who({ rival: d.rival, garage: true }, score(d.rival))}
      <div class="ttl" style="color:${d.won ? '#52d273' : '#ff5a4a'}">${d.won ? 'DUEL WON' : 'DUEL LOST'}</div>
      <div class="tx">${d.won ? `You backed it up. Challenge prize: +${d.win} credits.` : 'They will not let you forget this one.'}</div>`, 8), 250);
    if (typeof gDraw === 'function') gDraw();
  }

  // ---- every frame --------------------------------------------------------------------------
  (function watch() {
    const t = performance.now();
    if (D) {
      if (garage) restore();
      else if (done && D.won === null) settle();
    } else if (offer) {
      if (!garage || run) drop();
      else if (offer.until && (lscr === 'home' || lscr === 'garage')) {
        const left = offer.until - (t - offer.at) / 1000;
        const s = `1 · Race now (${Math.max(1, Math.ceil(left))})`; if (offer.btn.textContent !== s) offer.btn.textContent = s;
        if (left <= 0) go();
      } else if (t - offer.at > 25000) drop();
    } else if (due && t > due) {
      if (!garage || t > due + 20000 || !asked && (t - lastAt < GAP || dueCar === lastCar)) due = 0;
      else if (free() && !call()) due = 0;
    }
    requestAnimationFrame(watch);
  })();

  window.garageCall = { now, get offer() { return offer; }, get duel() { return D; } };
})();
