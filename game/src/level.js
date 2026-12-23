// The player's level: points for every event, kept on this device, and the rivals that follow it (shared/level.js).
// Exposes window.LEVEL {n, xp, add, hard}. hard() is the game as it always was while friends are in the race.
(() => {
  const D = window.LEVELDATA; if (!D || typeof load !== 'function') return;
  const st = (() => { try { const s = JSON.parse(load('apex-level') || 'null'); if (s && Number.isFinite(s.xp)) return { xp: Math.max(0, s.xp | 0) }; } catch (e) {} return { xp: D.start(prof.races, prof.wins) }; })();
  const keep = () => save('apex-level', JSON.stringify(st)), up = [], got = [], friends = () => !!(window.privateMatch && (privateMatch.state.active || privateMatch.state.battle));
  let was = -1, H = D.EVEN, last = null;
  /** How the rivals are right now: {pace, harm, think}. */
  function hard() { if (friends() || window.DEMO) return D.EVEN; if (was !== st.xp) { was = st.xp; H = D.hard(D.level(st.xp).n); } return H; }
  /** Adds points. Says what changed: {got, from, to}. */
  function add(n) { n = Math.max(0, Math.round(n) || 0); const a = D.level(st.xp).n; st.xp += n; const b = D.level(st.xp).n; keep(); last = { got: n, from: a, to: b, t: Date.now() }; for (const f of got) try { f(n); } catch (e) { console.warn('points', e); } if (b > a) for (const f of up) try { f(b, a); } catch (e) { console.warn('level', e); } return last; }
  window.LEVEL = { D, add, hard, up, got, st, earn: (i) => add(D.earn(i)), get n() { return D.level(st.xp).n; }, get xp() { return st.xp; }, get now() { return D.level(st.xp); }, get name() { return D.name(D.level(st.xp).n); }, get last() { return last; } };
  if (window.MODES) MODES.ears.push((w, i) => { if (w === 'finish') LEVEL.earn(i); });
  up.push((n, a) => {
    let g = 0; if (window.WALLET && window.MARKETDATA) for (let k = a + 1; k <= n; k++) g += WALLET.give('gems', MARKETDATA.levelGems(k), 'level', 'level-' + k);
    if (window.MODES) setTimeout(() => MODES.toast(`Level ${n}: ${D.name(n)}. ${g ? `+${g} gems, and the` : 'The'} rivals step up with you.`, 4200), 900);
  });
})();
