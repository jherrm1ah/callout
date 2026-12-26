// The player's level: points for every event, kept on this device, and the rivals that follow it (shared/level.js).
// Exposes window.LEVEL {n, xp, add, hard}. hard() is the game as it always was while friends are in the race.
(() => {
  const D = window.LEVELDATA; if (!D || typeof load !== 'function') return;
  const st = (() => { try { const s = JSON.parse(load('apex-level') || 'null'); if (s && Number.isFinite(s.xp)) return { xp: Math.max(0, s.xp | 0) }; } catch (e) {} return { xp: D.start(prof.races, prof.wins) }; })();
  const keep = () => save('apex-level', JSON.stringify(st)), up = [], got = [], friends = () => !!(window.privateMatch && (privateMatch.state.active || privateMatch.state.battle));
  const top = D.hard(D.TOP); let was = -1, H = D.EVEN, last = null;
  /** How the rivals are right now: {pace, harm, think}. */
  function hard() { if (window.MODES && MODES.on && MODES.on.hardest) return top; if (friends() || window.DEMO) return D.EVEN; if (was !== st.xp) { was = st.xp; H = D.hard(D.level(st.xp).n); } return above || H; }
  /** Called when a circuit race, a gun race or an arena begins. A setup far above the player's level sometimes brings rivals from
      a higher one (shared/fair.js), and the game says so. Career, bosses and the other events keep the rivals they were made with. */
  let above = null;
  function field(guns, plain = true) {
    above = null; if (!plain || friends() || window.DEMO || !window.FAIRDATA || !window.QUICK) return 0; const r = QUICK.rate(guns), s = FAIRDATA.seek(r, Math.random()), n = Math.min(D.TOP, Math.round(s.at)); if (!s.up || n <= r.lvl + 1) return 0;
    above = D.hard(n); setTimeout(() => { if (above && window.MODES) MODES.toast(`Strong setup: these rivals are from level ${n}`, 3800); }, 1200); return n;
  }
  const first = startRace; startRace = function () { const guns = document.body.classList.contains('gun-race'); field(guns, guns || !(window.MODES && MODES.on) && !(typeof duel !== 'undefined' && duel)); return first.apply(this, arguments); };
  /** Adds points. Says what changed: {got, from, to}. */
  function add(n) { n = Math.max(0, Math.round(n) || 0); const a = D.level(st.xp).n; st.xp += n; const b = D.level(st.xp).n; keep(); last = { got: n, from: a, to: b, t: Date.now() }; for (const f of got) try { f(n); } catch (e) { console.warn('points', e); } if (b > a) for (const f of up) try { f(b, a); } catch (e) { console.warn('level', e); } return last; }
  window.LEVEL = { D, add, hard, field, up, got, st, earn: (i) => add(D.earn(i)), get n() { return D.level(st.xp).n; }, get xp() { return st.xp; }, get now() { return D.level(st.xp); }, get name() { return D.name(D.level(st.xp).n); }, get last() { return last; } };
  if (window.MODES) MODES.ears.push((w, i) => { if (w === 'finish') LEVEL.earn(i); });
  up.push((n, a) => {
    const card = window.AVATARDATA && AVATARDATA.LIST.filter((c) => c.kind === 'level' && c.from > a && c.from <= n).pop();
    let g = 0; if (window.WALLET && window.MARKETDATA) for (let k = a + 1; k <= n; k++) g += WALLET.give('gems', MARKETDATA.levelGems(k), 'level', 'level-' + k);
    if (window.MODES) setTimeout(() => MODES.toast(`Level ${n}: ${D.name(n)}. ${g ? `+${g} gems, and the` : 'The'} rivals step up with you.${card ? ` New avatar: ${card.name}.` : ''}`, 4600), 900);
  });
})();
