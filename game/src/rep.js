// Track Rep: how good a driver is to play with, 40 to 100. Matches with real people count, and so does Riftfall. It is light on
// purpose: finishing earns it, walking out costs a little, the first walk-out of a day is only a reminder, a lost
// signal costs nothing, and nothing in the game is ever locked because of it.
(() => {
  const KEY = 'apex-rep', OPEN = 'apex-rep-open', LOW = 40, TOP = 100, START = 80, WIN = 3, QUIT = 5;
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const day = () => new Date().toDateString(), clamp = (n) => Math.max(LOW, Math.min(TOP, Math.round(n)));
  let S = {}; try { S = JSON.parse(get(KEY) || '{}') || {}; } catch (e) {}
  S = { v: Number.isFinite(S.v) ? clamp(S.v) : START, n: S.n | 0, q: S.q | 0, warn: String(S.warn || '') };
  const TIERS = [[90, 'Legend', '#7fe3a0'], [70, 'Solid', '#ffd23a'], [55, 'Shaky', '#ffffff'], [0, 'Bails often', '#ff8a7a']];
  const tier = (v) => TIERS.find((t) => v >= t[0]);
  const save = () => put(KEY, JSON.stringify(S));
  let open = false, note = '';
  const close = () => { open = false; put(OPEN, null); };
  const walkout = () => {
    S.q++;
    if (S.warn !== day()) { S.warn = day(); note = 'You left a match early. The first one today is free.'; }
    else { const was = S.v; S.v = clamp(S.v - QUIT); note = `Track Rep ${S.v} (${S.v - was}): you left a match early.`; }
    save();
  };
  // Shut the game in the middle of a match last time: the same as leaving it.
  if (get(OPEN)) { put(OPEN, null); walkout(); }
  window.REP = {
    LOW, TOP, tier,
    get v() { return S.v; }, get matches() { return S.n; }, get note() { return note; }, get free() { return S.warn !== day(); },      // today's first walk-out costs nothing
    start() { open = true; note = ''; put(OPEN, '1'); },
    finish() { if (!open) return; close(); S.n++; const was = S.v; S.v = clamp(S.v + WIN); note = S.v > was ? `Track Rep ${S.v} (+${S.v - was}): you finished the match.` : `Track Rep ${S.v}: you finished the match.`; save(); },
    leave(alone) { if (!open) return; close(); if (!alone) walkout(); },   // alone: everybody else had already gone
    drop() { if (open) close(); },                                         // lost signal, or the match ended without us
    pill(v) { if (!Number.isFinite(v)) return ''; v = clamp(v); const t = tier(v); return `<span style="font-size:11px;font-weight:700;color:${t[2]};white-space:nowrap">Rep ${v}</span>`; },
  };
})();
