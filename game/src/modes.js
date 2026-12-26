// Special races. Each one is a small description: which track, how many laps, who is in it, what to do every frame,
// and what to say at the end. This file starts them, keeps the normal game out of their way and puts everything back
// afterwards. Also holds the first race for new players. The others live in trial.js, highway.js,
// police.js, drag.js, boss.js and career.js.
//   MODES.start({ id, name, laps, map? (a number, or a track of its own), join? (adds cars of its own to the field), bots: [indexes] (none = alone), duel?, quiet?, callAt?, begin(), reset(), tick(dt), end(),
//                 hud(), sub(), pay(won, place), result(place, laps) })
(() => {
  if (typeof setMode !== 'function' || typeof race !== 'function' || !window.callout) return;
  const CO = window.callout; let M = null, keep = null;
  const busy = () => !garage || run || M || (window.garageCall && garageCall.duel) || (window.privateMatch && (privateMatch.state.active || privateMatch.state.battle)) || (window.arena && arena.on);
  const mapNow = () => +(load('apex-map') || 0) || 0;
  /** What the announcer calls the place. */
  const track = () => { const m = M && M.map && typeof M.map === 'object' ? M.map : MAPS[mapNow()]; return !m || !m.n ? 'the circuit' : m.n === 'Coastline' ? 'Coastal Paradise' : m.n; };
  /** For a mode that needs a moment to get ready: the answer turns to no as soon as the player has gone on to something else. */
  const waiting = () => { const at = lscr, open = () => (window.RIFTHUD && RIFTHUD.up) || (window.privateMatch && document.getElementById('pm').style.display === 'flex') || [...document.querySelectorAll('.mpage')].some((e) => e.style.display === 'flex'); let was = open(); return () => { const now = open(); if (was && !now) was = false; return !busy() && lscr === at && (was || !now); }; };

  function start(def) {
    if (busy()) return false; if (CO.state.active || CO.card.style.display !== 'none') CO.hangUp();
    keep = { all: ALL.slice(), names: names.slice(), tops: ALL.map((b) => b.top), duel, label: mb.textContent, laps: LAPS, map: mapNow() };
    if (def.map != null && def.map !== mapNow()) loadMap(def.map);
    if (def.join) def.join(); const all = ALL.slice(), nm = names.slice();
    // Whoever is in this race moves to the front: the game's lists always race the first few.
    const on = (def.bots || []).filter((k) => ALL[k]); const order = on.concat(ALL.map((_, k) => k).filter((k) => !on.includes(k)));
    ALL.splice(0, ALL.length, ...order.map((k) => all[k])); order.forEach((k, i) => { names[i] = nm[k]; });
    M = def; LAPS = def.laps || 2; if (def.traffic) highway.road.open(); if (def.begin) def.begin(); setMode(!!def.duel);
    if (!def.duel) { bots.splice(0, bots.length, ...ALL.slice(0, on.length)); ALL.forEach((b) => { b.g.visible = bots.includes(b); }); tags.forEach((e, i) => { if (i >= bots.length) e.style.display = 'none'; }); }
    if (def.tops) bots.forEach((b, i) => { b.top = def.tops[i] || b.top; });
    mb.textContent = 'Mode: ' + def.name; document.body.classList.toggle('solo', !bots.length); reset(); startRace(); return true;
  }
  function end(stay) {
    const m = M, k = keep; M = keep = null; try { if (m.traffic) highway.road.close(); if (m.end) m.end(); } catch (e) { console.warn('mode end', e); }
    if (k.lent) { LAPS = k.laps; if (m.map && typeof m.map === 'object' && !stay) loadMap(mapNow()); return; }
    LAPS = k.laps; ALL.splice(0, ALL.length, ...k.all); names.splice(0, names.length, ...k.names); setMode(k.duel); ALL.forEach((b, i) => { b.top = k.tops[i]; }); mb.textContent = k.label; document.body.classList.remove('solo');
    if (m.map && typeof m.map === 'object' || mapNow() !== k.map) loadMap(k.map);      // the track you chose yourself, not the one this race was on
  }
  /** A match with friends can run a mode too (duo.js): the race, the strip and the read-outs follow it, the cars stay as the match set them up. Null gives it back; stay: the next race loads its own track. */
  function lend(def, stay) { if (M && keep.lent) end(stay || !!def); if (!def) return; keep = { lent: true, laps: LAPS }; M = def; if (def.begin) def.begin(); }
  /** Finish now, wherever the car is (for races against the clock). */
  function finish() { LAPS = 0; lapN = 0; prog = Math.max(prog, 0); }

  const reset0 = reset; reset = function () { const r = reset0.apply(this, arguments); if (M) { LAPS = M.laps || 2; if (M.traffic) highway.road.reset(M.traffic); if (M.reset) M.reset(); } return r; };
  const race0 = race; race = function (dt) { const r = race0.apply(this, arguments); if (M && M.traffic && count <= 0) highway.road.tick(dt); if (M && M.tick && count <= 0 && !done) M.tick(dt); return r; };
  (function watch() { if (M && garage) end(); requestAnimationFrame(watch); })();

  // ---- small helpers the modes share ---------------------------------------------------------
  const css = document.createElement('style'); css.textContent = `#mhud{position:absolute;left:50%;top:calc(66px + var(--t));transform:translateX(-50%);display:none;align-items:center;gap:14px;padding:5px 14px;border-radius:2px;border:1px solid var(--cl);background:rgba(var(--cr),var(--ca));color:var(--ct);pointer-events:none;white-space:nowrap;font-variant-numeric:tabular-nums;z-index:4;text-align:center}
#mhud div{line-height:1.1}#mhud b{display:block;font-size:19px;font-weight:900;font-style:italic}#mhud small{font-size:9px;letter-spacing:1px;opacity:.75}#mpop{position:absolute;left:50%;top:max(30%,calc(124px + var(--t)));transform:translateX(-50%);text-align:center;font-size:26px;font-weight:900;font-style:italic;text-shadow:0 2px 12px #000;pointer-events:none;opacity:0;transition:opacity .25s;z-index:6;white-space:nowrap}#mpop small{display:block;font-size:13px;font-weight:600;font-style:normal;opacity:.9}
body.res-on #mtoast{bottom:auto!important;top:calc(14px + var(--t));left:auto!important;right:calc(14px + var(--r));transform:none!important;max-width:min(320px,38%);white-space:normal!important}#stage:has(>.mpage[style*="flex"]) #mtoast{bottom:auto!important;top:calc(14px + var(--t))}
body.solo #hPos{display:none!important}#rs .bt button{white-space:nowrap}.mpage{position:absolute;inset:0;z-index:95;display:none;align-items:center;justify-content:center;background:#0a0b0ce0;pointer-events:auto}.mpage>div{width:min(620px,calc(100% - 24px));max-height:calc(100% - 16px);overflow:auto;box-sizing:border-box;background:#191a1b;border:1px solid #fff2;border-radius:16px;padding:12px 14px}
.mpage .top{display:flex;align-items:center;justify-content:space-between;gap:10px}.mpage .top b{font-size:18px}.mpage p{margin:4px 0 8px;font-size:12px;opacity:.8;font-weight:500;line-height:1.4}.mpage .r{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #fff1;font-size:13px}.mpage .r>span{flex:1;line-height:1.25}.mpage .r i{font-style:normal;opacity:.7;font-size:11px}.mpage .r em{font-style:normal;font-variant-numeric:tabular-nums}
.mpage button{padding:8px 14px;border-radius:9px;margin:0}.mpage button.on{background:#fff;color:#121314;border-color:#fff}.mpage .hl{border:1px solid #ffffff77;border-radius:10px;padding:8px 10px;margin:4px 0 8px;background:#ffffff12}.mpage .me{color:#ffd23a}.mpage input{width:130px;box-sizing:border-box;padding:7px 9px;border-radius:8px;border:1px solid #fff3;background:#111213;color:#fff;font:inherit;user-select:text;-webkit-user-select:text}`; document.head.appendChild(css);
  const stage = $('stage'), hudE = document.createElement('div'), pop = document.createElement('div'); hudE.id = 'mhud'; pop.id = 'mpop'; stage.append(hudE, pop);
  let popT = 0, cells = '';
  const say = (t, sub, col, ms) => { pop.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; pop.appendChild(s); } pop.style.color = col || '#fff'; pop.style.opacity = 1; clearTimeout(popT); popT = setTimeout(() => { pop.style.opacity = 0; }, ms || 1500); };
  /** The strip under the race info: [[value, label, colour], ...]. */
  const TONE = { '#ffd27a': 'var(--cy)', '#ffd23a': 'var(--cy)', '#6dff8a': 'var(--cg)', '#4dff88': 'var(--cg)', '#ff8a7a': 'var(--cx)', '#ff7a6a': 'var(--cx)' };      // the card may be white: each colour in the shade that can be read on it
  function strip(list) { const h = (list || []).map(([v, l, c]) => `<div${c ? ` style="color:${TONE[c] || c}"` : ''}><b>${CO.esc(v)}</b><small>${CO.esc(l)}</small></div>`).join(''); if (h !== cells) hudE.innerHTML = cells = h; }
  (function show() { const on = !!M && run && !done && !garage && !!cells ? 'flex' : 'none'; if (hudE.style.display !== on) hudE.style.display = on; if (on === 'none' && !M) cells = ''; requestAnimationFrame(show); })();
  function page() { const d = document.createElement('div'); d.className = 'mpage keep'; stage.appendChild(d); const shut = () => { d.style.display = 'none'; }; d.onclick = (e) => { if (e.target === d || e.target.closest('[data-x]')) shut(); }; return { el: d, shut, open: (html) => { d.innerHTML = `<div>${html}</div>`; d.style.display = 'flex'; } }; }
  /** Send a link: the phone's own share sheet if it has one, else the clipboard. Resolves to what happened. */
  async function send(text, url) {
    if (navigator.share) try { await navigator.share({ title: 'RIFT3', text, url }); return 'Sent'; } catch (e) { if (e.name === 'AbortError') return ''; }
    try { await navigator.clipboard.writeText(text + ' ' + url); return 'Link copied'; } catch (e) { prompt('Copy this link:', url); return ''; }
  }
  const money = (n) => WALLET.give('coins', n, M ? M.id : 'race');

  // ---- the first race: one lap, one rival, and they ring you halfway -------------------------
  const TIPS = () => touch ? [[.6, 'Hold GAS to go', 'Steer with « and »'], [7, 'Tap NITRO on the straights', 'Ease off or brake for the bends']] : [[.6, 'Hold W to go', 'Steer with A and D'], [7, 'Hold Shift for nitro', 'Ease off or brake for the bends']];
  let tip = 0;
  const FIRST = {
    id: 'first', name: 'Quick Race', laps: 1, map: 0, bots: [3], tops: [38],
    reset() { tip = 0; },
    tick() {
      const T = TIPS()[tip]; if (prof.races < 3 && T && time > T[0]) { tip++; say(T[1], T[2], '#fff', 3200); }
      const b = bots[0], gap = (b.p - prog) * len / N; b.gr = Math.max(-9, Math.min(15, -gap * .16));      // stays in sight either way, so the lap is a race
    },
    end() { ALL.forEach((b) => { b.gr = 0; }); },
    pay: (won, place) => place === 1 ? 500 : 250,
    sub: () => 'One lap against HARLOW',
    result: (place) => ({ title: place === 1 ? 'You beat HARLOW' : 'HARLOW got there first' }),
  };
  const fresh = () => prof.races === 0;

  // ---- events page --------------------------------------------------------------------------
  const extra = [];
  /** The tabs of the Events page, and the cards on each in the order they are shown. f == null shows a locked card. */
  const groups = { Races: ['Circuit Race', 'Grand Prix', 'Time Trial', 'Quick Race'], Duels: ['Rivals', 'Call a Rival', 'Drag Race', 'Boss: KANE'], Action: ['Gun Race 20', 'Gun Race', 'Stadium Battle', 'Police Chase', 'Highway Battle'] };
  function cards(base, tab) {
    const all = new Map(base.map((c) => [c[0], c])); all.set('Quick Race', ['Quick Race', 'One lap, one rival, about a minute. The phone rings halfway.', '1 VS 1  |  1 LAP', BASE['Quick Race']]);
    for (const f of extra) { const c = f(); all.set(c[0], c); }
    return groups[tab].filter((n) => all.has(n)).map((n) => all.get(n));
  }

  /** GO buttons: opens an event of the Events page by its name. */
  const BASE = { 'Circuit Race': () => { setMode(false); mb.textContent = 'Mode: Circuit Race'; raceEntry.open(); }, 'Gun Race': () => gunRace.pick(), 'Stadium Battle': () => arenaIntro(), 'Call a Rival': () => garageCall.pick(), 'Quick Race': () => !busy() && COVER.start('Quick Race', () => start(FIRST)) };
  function go(name) { const f = BASE[name] || (extra.map((q) => q()).find((c) => c[0] === name) || [])[3]; if (f) f(); return !!f; }

  const toastE = document.createElement('div'); toastE.className = 'keep'; toastE.id = 'mtoast'; toastE.style.cssText = 'position:absolute;left:50%;bottom:calc(22px + var(--b));transform:translateX(-50%);background:#fff;color:#121314;border-radius:10px;padding:9px 16px;font-weight:800;font-size:13px;z-index:96;display:none;pointer-events:none;white-space:nowrap'; stage.appendChild(toastE);
  let toastT = 0; const toast = (t, ms) => { toastE.style.bottom = garage ? 'calc(58px + var(--b))' : 'calc(22px + var(--b))'; toastE.textContent = t; toastE.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { toastE.style.display = 'none'; }, ms || 2600); };
  // What happened, for whoever keeps score (missions.js, career.js). count('near') while driving; 'finish' once per race.
  const ears = []; const count1 = (what, info) => { for (const f of ears) try { f(what, info || {}); } catch (e) { console.warn('listener', e); } };
  function pay(won, place) {
    const n = M && M.pay ? M.pay(won, place) : won;
    count1('finish', Object.assign({ id: M ? M.id : window.gunRace && document.body.classList.contains('gun-race') ? 'gun' : duel ? 'duel' : 'circuit', place, rivals: bots.length, time, map: mapNow(), won: bots.length > 0 && place === 1 }, M && M.info ? M.info(place) : {})); return n;
  }

  window.MODES = { track, waiting, toast, ears, count: count1, busy, start, lend, finish, cards, go, groups, extra, fresh, say, strip, page, send, money, mapNow, FIRST, first: () => start(FIRST),
    get on() { return M; }, get quiet() { return !!(M && M.quiet); }, get callAt() { return M ? M.callAt : 0; },
    hud: () => M && M.hud ? M.hud() : '', sub: () => M && M.sub ? M.sub() : '', pay, result: (place, laps) => M && M.result ? M.result(place, laps) : null };
})();
