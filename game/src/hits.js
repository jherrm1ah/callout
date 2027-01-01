// What a hit feels like in Riftfall: a number over whoever you hit that climbs while you keep hitting, a mark on the spot, a tick in the ear,
// a buzz in the hand, and a banner when somebody goes down. Damage itself is not touched. Exposes window.HITS.
(() => {
  if (!window.RIFTHUD || !window.GUN) return;
  const H = window.RIFTHUD, GU = window.GUN, HOLD = 950, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = document.createElement('style'); css.textContent = `
#hits{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden;font:900 italic 24px/1 Inter,system-ui,sans-serif;color:#fff}#hits .n{position:absolute;left:0;top:0;opacity:0;transition:opacity .18s;font-variant-numeric:tabular-nums}#hits .n b{display:block;transform:translate(18px,-50%);text-shadow:0 0 2px #000,0 1px 3px #000,0 2px 8px #000a}#hits .n.on{opacity:1}#hits .ar{color:#8fd0ff}#hits .big{color:#ffd23a;font-size:33px}#hits .dn{color:#ff9a4a}
#hits .x{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px;opacity:0}#hits .x svg{display:block;filter:drop-shadow(0 0 2px #000)}
#hits .k{position:absolute;left:50%;top:calc(19% + var(--t));opacity:0;text-align:center;white-space:nowrap;padding:9px 74px 11px;margin:0;transform:translateX(-50%);background:linear-gradient(90deg,#12131400,#121314e0 22% 78%,#12131400);transition:opacity .25s}#hits .k.soft{background:linear-gradient(90deg,#12131400,#121314d0 22% 78%,#12131400)}#hits .k.low{top:calc(94px + var(--t));padding:3px 60px 5px}#hits .k.low b{font-size:23px}#hits .k.low i{margin-top:1px;font-size:12px}#hits .k.low u{font-size:13px;margin-bottom:1px}#hits .k.on{opacity:1}#hits .k b{display:block;font-size:clamp(25px,8vmin,40px);letter-spacing:1px;text-shadow:0 2px 10px #0008}#hits .k i{display:block;margin-top:4px;font:700 13px/1.2 Inter,system-ui,sans-serif}#hits .k u{display:block;text-decoration:none;font-size:16px;color:#ffd23a;margin-bottom:3px}#hits .k u:empty{display:none}`; document.head.append(css);
  const root = document.createElement('div'); root.id = 'hits'; root.style.display = 'none'; document.getElementById('stage').append(root);
  const add = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; root.append(e); return e; };
  const pool = Array.from({ length: 5 }, () => ({ e: add('n', '<b></b>'), c: null, sum: 0, t: 0 })), x = add('x', '<svg viewBox="0 0 34 34" width="34" height="34" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M4 4l8 8M30 4l-8 8M4 30l8-8M30 30l-8-8"/></svg>'), k = add('k', '<u></u><b></b><i></i>'); k.setAttribute('role', 'status');
  let mark = null, markT = 0, tickT = 0, whackT = 0, buzzT = 0, kT = 0, run = 0, runT = -1e9;
  const wants = () => !window.CONTROLS || CONTROLS.cfg.rumble !== false;
  /** A buzz. Small ones keep their distance, so that a machine gun does not hum in the hand; a big one always comes through. */
  function buzz(p, big) { const n = performance.now(); if (!wants() || !navigator.vibrate || !big && n - buzzT < 110) return; buzzT = n + (big ? 250 : 0); try { navigator.vibrate(p); } catch (e) {} }
  const pop = (e, a, ms) => { if (!calm && e.animate) e.animate([{ transform: `translate(18px,-50%) scale(${a})` }, { transform: 'translate(18px,-50%) scale(1)' }], { duration: ms, easing: 'ease-out' }); };
  /** You hit c for n. armour: the armour took most of it; down: it was on the ground already; broke: that was the last of its armour. */
  function hit(c, n, { armour, down, broke } = {}) {
    const now = performance.now(); let q = pool.find((p) => p.c === c && now - p.t < HOLD); if (!q) { q = pool.reduce((a, b) => a.t < b.t ? a : b); q.c = c; q.sum = 0; } q.sum += n; q.t = now; const b = q.e.firstChild; b.textContent = Math.max(1, Math.round(q.sum)); q.e.className = 'n on ' + (down ? 'dn' : n >= 18 ? 'big' : armour ? 'ar' : ''); pop(b, Math.min(1.9, 1.2 + n * .025), 160);
    mark = c; markT = now; x.style.color = down ? '#ff9a4a' : armour ? '#8fd0ff' : '#fff';
    if (broke) { GU.own('shatter', .55); buzz([25, 30, 25], true); } else { if (now - tickT > 65) { tickT = now; GU.own('tick', Math.min(.5, .22 + n * .012), armour ? 1.35 : 1); } buzz(Math.round(Math.min(38, 9 + n))); }
    if (now - whackT > 60) { whackT = now; GU.own('whack', Math.min(.62, .24 + n * .016), armour ? 1.25 : down ? .8 : 1); }
  }
  /** Somebody went down by your hand. dead: out of the match. plain: a Mythic car shows a card of its own, so the banner stays away. */
  function kill(c, dead, left, plain) {
    const now = performance.now(); mark = c; markT = now + 220; x.style.color = '#ff3b2c'; if (dead) { run = now - runT < 14000 ? run + 1 : 1; runT = now; }
    GU.own('kill', dead ? .8 : .5, dead ? 1 + Math.min(4, run - 1) * .06 : .84); buzz(dead ? [45, 45, 110] : 55, true); if (plain || c.alien) return;
    const [u, b, i] = k.children; u.textContent = dead && run > 1 ? ['DOUBLE', 'TRIPLE', 'FOUR IN A ROW', 'UNSTOPPABLE'][Math.min(3, run - 2)] : ''; b.textContent = dead ? 'ELIMINATED' : 'KNOCKED DOWN'; i.textContent = c.name + (dead ? `${left ? `  ·  ${left} left` : ''}` : ''); const w = H.el.querySelector('.warn'); k.className = 'k on' + (dead ? '' : ' soft') + (w && w.style.display === 'block' ? ' low' : ''); kT = now + (dead ? 2000 : 1400);
    if (!calm && k.animate) k.animate([{ transform: 'translateX(-50%) scale(1.7)', opacity: 0 }, { transform: 'translateX(-50%) scale(.96)', opacity: 1, offset: .7 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }
  /** Every picture. at(car, up): where that is on the glass, or null. */
  function frame(at) {
    const now = performance.now(), put = (e, p) => { e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; };
    for (const q of pool) { if (!q.c) continue; const p = now - q.t < HOLD && at(q.c, 1.3); if (p) put(q.e, p); else if (q.e.classList.contains('on')) q.e.classList.remove('on'); if (now - q.t > HOLD + 250) q.c = null; }
    const u = Math.max(0, 1 - Math.max(0, now - markT) / 230), p = u > 0 && mark && at(mark, .8); x.style.opacity = p ? u : 0; if (p) x.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) scale(${(markT > now ? 1.5 : 1 + .3 * u).toFixed(2)})`; else if (u <= 0) mark = null;
    if (kT && now > kT) { kT = 0; k.classList.remove('on'); }
  }
  function show(v) { root.style.display = v ? 'block' : 'none'; for (const q of pool) { q.c = null; q.t = 0; q.e.className = 'n'; } mark = null; x.style.opacity = 0; k.className = 'k'; kT = run = 0; runT = -1e9; }
  window.HITS = { hit, kill, frame, show, buzz, get busy() { return kT > 0; }, get run() { return run; } };
})();
