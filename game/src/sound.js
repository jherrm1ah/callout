// Keeps the sound on. Phones take it away from a page for a moment (a notification, a call, the phone's own voice, headphones
// going in or out) and do not always give it back: the game used to stay silent until something else happened to ask.
// Now it asks by itself, within half a second. Exposes window.SOUND {rest, wanted, back}.
(() => {
  if (typeof audio !== 'function') return;
  const menu = () => { const m = document.getElementById('m'); return !!m && m.style.display !== 'none'; };
  /** Is there anything to hear? On the page, and in a race, in the garage, or in whatever plays while the menu is away. */
  const wanted = () => !document.hidden && (run || garage || !!(window.RIFTFALL && RIFTFALL.on) || !menu());
  /** Lets the sound rest after a while, but only if the player is still in the menu by then. */
  function rest(ms) { setTimeout(() => { if (A && !wanted()) A.suspend(); }, ms); }
  let seen = null, at = -1, same = 0, busy = 0, back = 0;
  function look() {
    if (!A) return; if (seen !== A) { seen = A; at = -1; A.addEventListener('statechange', () => setTimeout(look, 60)); }
    if (!wanted()) { at = -1; same = 0; return; } const now = performance.now(); if (now < busy) return;
    if (A.state !== 'running') { if (A.state === 'closed') return; busy = now + 400; back++; const p = A.resume(); if (p && p.catch) p.catch(() => {}); return; }
    // Some phones say the sound is running while it stands still, after headphones or a call. Off and on again wakes it.
    same = A.currentTime === at ? same + 1 : 0; at = A.currentTime; if (same >= 3) { same = 0; back++; busy = now + 1500; const a = A; a.suspend().then(() => a.resume()).catch(() => {}); }
  }
  setInterval(look, 500); document.addEventListener('visibilitychange', () => setTimeout(look, 100)); addEventListener('focus', look); addEventListener('pageshow', look);
  window.SOUND = { rest, wanted, get back() { return back; } };
})();
