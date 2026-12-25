// Riftfall with real people: finds the lobby on the server (server/match.js), counts down with everybody in it, and then
// carries the match between the phones (shared/riftnet.js). One phone leads; when its player leaves or puts the game away,
// the server names another one and it goes on there. Without a line the match goes on alone, with AI in the other cars.
// Exposes window.RIFTLINE {party, find, start, now, leave, heard, lost, say, room, net, seats, playing, online}.
(() => {
  const PM = window.privateMatch, NET = window.RIFTNET; if (!PM || !NET) return;
  const M = PM.state, V = 500 + 4;                                             // V: only games with the same rules play together
  let job = null, net = null, seats = [], poll = 0, asked = 0, told = 0, lan = false, game = null, crew = null;      // crew: {on(room), fail(why)}, while a squad of friends waits
  const rift = (r) => !!r && /^rift/.test(r.mode || ''), off = () => { clearInterval(poll); poll = 0; };
  const restore = () => { if (lan) { lan = false; PM.redial(true); } };
  function end(got) { const j = job; job = null; off(); if (j) j.ok(got); }
  const online = () => { if (PM.lan()) { lan = true; PM.redial(false); } };
  /** This phone, for the host of a squad who sent somebody away. A made-up number that says nothing about who it is. */
  const dev = () => { try { let d = localStorage.getItem('apex-dev'); if (!/^[a-z0-9]{12,24}$/.test(d || '')) { d = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36) + (b >> 4).toString(16)).join(''); localStorage.setItem('apex-dev', d); } return d; } catch (e) { return ''; } };
  /** A squad of friends: with a code into theirs, without one a new one. on(room): something moved; room.quick: the host has started. fail(why): it is over, or it never began. */
  function party(code, on, fail) {
    now(); leaveParty(); const c = crew = { on, fail }; if (typeof WebSocket === 'undefined' || navigator.onLine === false) return over('No internet right now.'); online();
    const slow = setTimeout(() => { if (crew === c && !M.room) over('The server is not answering. Try again.'); }, 9000);
    PM.connect().then(() => { if (crew !== c) return clearTimeout(slow); PM.send(Object.assign({ t: 'hello', dev: dev() }, PM.me())); PM.send(code ? { t: 'join', code, v: V } : { t: 'create', party: 1, v: V }); }).catch(() => { clearTimeout(slow); if (crew === c) over('The server is not answering. Try again.'); });
  }
  function over(why) { const c = crew; crew = null; if (M.room && rift(M.room)) drop(); else restore(); if (c) c.fail(why); }
  function leaveParty() { if (!crew) return; crew = null; if (M.room) drop(); else { PM.send({ t: 'leave' }); restore(); } }
  /** Looks for a lobby. on(room, seconds left) is called whenever something moves. Resolves with what the server says at the start, or with null and why in RIFTLINE.why. */
  function find(mode, on) {
    now(); R.why = ''; return new Promise((ok) => {
      const j = job = { ok, on, mode, from: Date.now() }; if (typeof WebSocket === 'undefined' || navigator.onLine === false) { R.why = 'offline'; return end(null); } online();
      const ask = () => PM.send({ t: 'find', modes: [mode], v: V, me: window.QUICK ? QUICK.me() : { lvl: 1 } }), fail = (why) => { if (job !== j) return; R.why = why; drop(); end(null); }; j.fail = fail; const slow = setTimeout(() => { if (!M.room) fail('offline'); }, 8000);
      PM.connect().then(() => { if (job !== j) return clearTimeout(slow); PM.hello(); ask(); let k = 0; poll = setInterval(() => {
        const r = M.room, t = Date.now(); if (rift(r) && r.quick && r.quick.go) { const left = r.quick.go - M.offset - t, i = Math.max(0, r.players.findIndex((p) => p.id === M.id)); if (left < -300 * i && t - told > 1200) { told = t; PM.send({ t: 'go' }); } if (left < -15000) return fail('offline'); on(r, Math.max(0, Math.ceil(left / 1000))); } else on(null, 0); if (++k % 12 === 0 && !(r && r.round)) ask();
      }, 250); }).catch(() => { clearTimeout(slow); fail('offline'); });
    });
  }
  function drop() { if (M.room && rift(M.room)) PM.send({ t: 'leave' }); M.room = null; M.unsent = []; restore(); }
  /** Stop looking, and leave whatever there is. */
  function now() { if (job) { drop(); end(null); } }
  /** The match begins. sim: this phone's copy. on: {gone(i), lead(yes), alone()}. */
  function start(sim, m, on) { seats = m.seats; game = on; asked = 0; net = NET.join(sim, { me: seats.indexOf(M.id), host: !M.room || M.room.host === M.id, send: (d) => PM.send({ t: 'r', d }) }); room(M.room); return net; }
  function room(r) {
    M.room = r; if (!net) return; if (!r) return alone(); for (const [i, id] of seats.entries()) if (id && id !== M.id && !r.players.some((p) => p.id === id)) gone(i);
    const me = r.host === M.id; if (me && !net.host) { net.lead(); game.lead(true); } else if (!me && net.host) { net.follow(); game.lead(false); }
  }
  const out = new Set(); function gone(i) { if (i < 0 || out.has(i)) return; out.add(i); net.gone(i); game.gone(i); }
  function alone() { if (!net) return; const n = net, g = game; net = null; seats = []; out.clear(); n.alone(); g.alone(); restore(); }
  /** Out of the match for good. */
  function leave() { if (net) { net.flush(); net = null; } seats = []; out.clear(); game = null; if (window.RIFTVOICE) RIFTVOICE.stop(); if (M.room && rift(M.room)) drop(); else restore(); }
  /** Everything match.js hears first comes through here. True: it was ours. */
  function heard(m) {
    if (crew && !job && !net) {
      if (m.t === 'room' && (!m.room || rift(m.room))) { if (!m.room) return true; M.room = m.room; const c = crew; if (m.room.quick) crew = null; c.on(m.room); return true; }
      if (m.t === 'kicked') { M.room = null; over('The host removed you from the squad.'); return true; } if (m.t === 'error') { over(m.error); return true; } if (m.t === 'left') return true;
    }
    if (!job && !net && !(m.room && rift(m.room))) return false; const i = m.id ? seats.indexOf(m.id) : -1; switch (m.t) {
      case 'room': if (m.room && !rift(m.room)) { if (job) { PM.send({ t: 'leave' }); job.fail('old'); return true; } return false; } if (!job && !net) { if (m.room) PM.send({ t: 'leave' }); return true; } if (!m.room && job && !M.room) return true; room(m.room); return true;      // an older server does not know Riftfall
      case 'start': if (!m.seats) return false; M.room = m.room; if (job) end(m); return true;
      case 'r': if (net && i >= 0) net.hear(i, m.d, !!M.room && m.id === M.room.host); return true;
      case 'q': if (window.RIFTVOICE && i >= 0) RIFTVOICE.heard(i, m.d); return true;
      case 'left': if (net) gone(i); return true;
      case 'error': if (job) { job.fail('offline'); return true; } return !!net;
      case 's': case 'e': case 'fin': case 'result': return !!(job || net);
    } return false;
  }
  /** The line is gone for good. True: it was ours. */
  function lost() { if (crew) { M.room = null; over('Connection lost.'); return true; } if (job) { M.room = null; R.why = 'offline'; end(null); restore(); return true; } if (!net) return false; M.room = null; alone(); return true; }
  // Nothing from the leader for a while: the server finds out whether that is so, and then this phone leads.
  setInterval(() => { if (net && !net.host && net.quiet > 2.6 && Date.now() - asked > 1500 && M.ws && M.ws.readyState === 1 && !document.hidden) { asked = Date.now(); PM.send({ t: 'quiet' }); } }, 300);
  const R = window.RIFTLINE = { party, leaveParty, get crew() { return !!crew; }, begin: () => PM.send({ t: 'start' }), kick: (id) => PM.send({ t: 'kick', id }), hurry: () => PM.send({ t: 'go', now: 1 }), find, now, start, leave, heard, lost, why: '', say: (d) => { if (net) PM.send({ t: 'q', d }); }, pass: () => { if (!net || !net.host || !R.others) return false; PM.send({ t: 'pass' }); net.follow(); game.lead(false); return true; }, get net() { return net; }, get seats() { return seats; }, get playing() { return !!net; }, get others() { return net ? seats.filter((id, i) => id && id !== M.id && !out.has(i)).length : 0; } };
})();
