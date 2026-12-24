// The wallet: every coin and gem that comes in or goes out passes through here, with the reason. One place, so that a
// server can take over the counting without the rest of the game noticing. Exposes window.WALLET.
(() => {
  if (typeof load !== 'function' || typeof save !== 'function') return;
  const whole = (n) => Math.max(0, Math.floor(Number(n) || 0)), ears = [];
  const st = (() => { let s = {}; try { s = JSON.parse(load('apex-wallet') || '{}') || {}; } catch (e) {} return { g: whole(s.g), once: Array.isArray(s.once) ? s.once.filter((k) => typeof k === 'string') : [], log: Array.isArray(s.log) ? s.log.slice(-80) : [], p: Array.isArray(s.p) ? s.p : null }; })(); // p: moves the server has not booked yet; null while there is no account
  const keep = () => { save('apex-credits', credits); save('apex-wallet', JSON.stringify(st)); };
  const have = (cur) => cur === 'gems' ? st.g : credits;
  function move(cur, n, why, once) { if (st.p) st.p.push([once || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10), cur === 'gems' ? 'gems' : 'coins', n, String(why || 'play').slice(0, 60)]); if (cur === 'gems') st.g += n; else credits += n; st.log.push([Date.now(), cur === 'gems' ? 'g' : 'c', n, String(why || '').slice(0, 40)]); if (st.log.length > 80) st.log.splice(0, st.log.length - 80); keep(); for (const f of ears) try { f(cur, n, why); } catch (e) {} }
  /** Puts coins or gems in. once: a name for things that are given a single time; giving them again does nothing. */
  function give(cur, n, why, once) { n = whole(n); if (once) { if (st.once.includes(once)) return 0; st.once.push(once); } if (n) move(cur, n, why, once); else if (once) keep(); return n; }
  /** Takes them out, or says no when there is not enough. */
  function take(cur, n, why) { n = whole(n); if (have(cur) < n) return false; if (n) move(cur, -n, why); return true; }
  /** The account (cloud.js): start or stop noting moves for it, and take over its count once it has booked some. */
  const track = (on) => { st.p = on ? st.p || [] : null; keep(); };
  function settle(done, coins, gems) { st.p = (st.p || []).filter((m) => !done.has(m[0])); credits = coins; st.g = gems; for (const m of st.p) if (m[1] === 'gems') st.g = Math.max(0, st.g + m[2]); else credits = Math.max(0, credits + m[2]); keep(); }
  const COIN = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" style="vertical-align:-2px"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.4 5.9a3 3 0 1 0 0 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const GEM = '<svg class="gm" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" style="vertical-align:-2px"><path d="M4.4 2.2h7.2L15 6.4 8 14.4 1 6.4z" fill="#d6201f"/><path d="M4.4 2.2 6 6.4h4l1.6-4.2M1 6.4h14M6 6.4l2 8 2-8" fill="none" stroke="#fff" stroke-width=".9" stroke-linejoin="round"/></svg>';
  /** A price as it stands on a button, and what to say when there is not enough. */
  const cost = (n, cur) => cur === 'gems' ? `<span style="display:inline-flex;align-items:center;gap:5px;vertical-align:middle">${GEM}${n.toLocaleString()}</span>` : `${n.toLocaleString()} COINS`, short = (n, cur) => cur === 'gems' ? `You need ${n.toLocaleString()} more gems. New levels, the season, events and the daily spin give them.` : `You need ${n.toLocaleString()} more coins. A race win pays up to 990.`;
  window.WALLET = { cost, short, give, take, have, track, settle, ears, st, COIN, GEM, icon: (cur) => cur === 'gems' ? GEM : COIN, get coins() { return credits; }, get gems() { return st.g; }, get log() { return st.log; } };
  give('gems', 30, 'welcome', 'welcome');
})();
