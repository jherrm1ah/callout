// The wallet: every coin and gem that comes in or goes out passes through here, with the reason. One place, so that a
// server can take over the counting without the rest of the game noticing. Exposes window.WALLET.
(() => {
  if (typeof load !== 'function' || typeof save !== 'function') return;
  const whole = (n) => Math.max(0, Math.floor(Number(n) || 0)), ears = [];
  const st = (() => { let s = {}; try { s = JSON.parse(load('apex-wallet') || '{}') || {}; } catch (e) {} return { g: whole(s.g), once: Array.isArray(s.once) ? s.once.filter((k) => typeof k === 'string') : [], log: Array.isArray(s.log) ? s.log.slice(-80) : [] }; })();
  const keep = () => { save('apex-credits', credits); save('apex-wallet', JSON.stringify(st)); };
  const have = (cur) => cur === 'gems' ? st.g : credits;
  function move(cur, n, why) { if (cur === 'gems') st.g += n; else credits += n; st.log.push([Date.now(), cur === 'gems' ? 'g' : 'c', n, String(why || '').slice(0, 40)]); if (st.log.length > 80) st.log.splice(0, st.log.length - 80); keep(); for (const f of ears) try { f(cur, n, why); } catch (e) {} }
  /** Puts coins or gems in. once: a name for things that are given a single time; giving them again does nothing. */
  function give(cur, n, why, once) { n = whole(n); if (once) { if (st.once.includes(once)) return 0; st.once.push(once); } if (n) move(cur, n, why); else if (once) keep(); return n; }
  /** Takes them out, or says no when there is not enough. */
  function take(cur, n, why) { n = whole(n); if (have(cur) < n) return false; if (n) move(cur, -n, why); return true; }
  const COIN = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" style="vertical-align:-2px"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.4 5.9a3 3 0 1 0 0 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const GEM = '<svg class="gm" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" style="vertical-align:-2px"><path d="M4.4 2.2h7.2L15 6.4 8 14.4 1 6.4z" fill="#d6201f"/><path d="M4.4 2.2 6 6.4h4l1.6-4.2M1 6.4h14M6 6.4l2 8 2-8" fill="none" stroke="#fff" stroke-width=".9" stroke-linejoin="round"/></svg>';
  window.WALLET = { give, take, have, ears, st, COIN, GEM, icon: (cur) => cur === 'gems' ? GEM : COIN, get coins() { return credits; }, get gems() { return st.g; }, get log() { return st.log; } };
  give('gems', 30, 'welcome', 'welcome');
})();
