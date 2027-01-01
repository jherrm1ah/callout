// The radio of Last Protocol: Command and one of the squad, at the moments that matter. Spoken lines of our own, made into radio by tools/radio.py (radio.bin).
// One at a time, the pressing ones first; a line that had to wait too long is dropped. Nothing is written on the screen. Obeys the announcer switch and its loudness in the settings. Exposes window.RADIO.
(() => {
  // rank: who goes before whom. rest: seconds until the same line may come again. mate: spoken by one of the squad, so only when there is one.
  const LINES = {
    gear: { rank: 3 }, point: { rank: 6 }, start: { rank: 3 }, next: { rank: 3, rest: 20 }, last: { rank: 3 }, exit: { rank: 5 }, warn: { rank: 5 }, won: { rank: 9 }, lost: { rank: 9 }, data: { rank: 2 },
    contact: { rank: 2, rest: 75, mate: true }, fire: { rank: 2, rest: 60, mate: true }, down: { rank: 4, rest: 15, mate: true }, bomb: { rank: 4, rest: 25, mate: true }, boom: { rank: 2, rest: 40, mate: true },
  };
  const LATE = 6, tape = {}; let asked = false, queue = [], now = null, said = {}, M0 = null, seen = {};
  const on = () => typeof A !== 'undefined' && A && typeof snd !== 'undefined' && snd && A.state === 'running' && !(typeof VS !== 'undefined' && (!VS.an || VS.av <= 0));
  /** Fetches the lines and makes them ready to play. */
  function ready() {
    if (asked || typeof A === 'undefined' || !A) return; asked = true;
    ASSETS.get('radio').then((b) => { const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const k in H) { const [at, len] = H[k]; A.decodeAudioData(b.slice(4 + n + at, 4 + n + at + len), (q) => { tape[k] = q; }, () => {}); } }).catch(() => { asked = false; });
  }
  function hush(quick = .05) { if (!now) return; const n = now; now = null; try { n.g.gain.setTargetAtTime(0, A.currentTime, quick); n.s.stop(A.currentTime + quick * 5); } catch (e) {} }
  function play(k) {
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = tape[k]; g.gain.value = .95 * (typeof VS !== 'undefined' ? VS.av : .9); s.connect(g); g.connect(snd.out); s.start(); now = { k, s, g, rank: LINES[k].rank, end: A.currentTime + s.buffer.duration + .25 };
  }
  /** Wants a line said. Returns whether it is going to be. mates: whether somebody of the squad is still there to say it. */
  function say(k, mates = true) {
    const L = LINES[k], t = performance.now() / 1000; if (!L || L.mate && !mates || said[k] && (!L.rest || t - said[k] < L.rest)) return false; said[k] = t; if (L.rank > 8) { queue = []; hush(); } queue.push({ k, t }); queue.sort((a, b) => LINES[b.k].rank - LINES[a.k].rank || a.t - b.t); return true;
  }
  /** What the rules report (the events of shared/protocol.js, and somebody down). */
  function told(e, M, me) {
    const mates = M.cars.some((c) => c !== me && c.team === me.team && c.state === 'live'), Q = M.raid;
    if (e.t === 'down') { const c = M.by.get(e.id); if (c && c !== me && c.team === me.team) say('down', mates); return; }
    if (e.k === 'done') { const n = Q.tasks.filter((t) => t.done).length; if (n < Q.tasks.length) say(n === 2 && Q.tasks.length === 3 ? 'last' : 'next'); } else if (e.k === 'exit') { say('exit'); if (Q.bombs && Q.bombs.length) say('bomb', mates); } else if (e.k === 'boom' || e.k === 'warn' || e.k === 'data' || e.k === 'point') say(e.k, mates);
  }
  /** Each picture: the next line when the last one is over, and what nobody reports: that there is time to get ready on the way in, that we are down on the ground, and that they have seen us. */
  function tick(M, me) {
    if (M !== M0) { hush(); M0 = M; queue = []; said = {}; seen = { t: 0 }; } ready(); const t = performance.now() / 1000;
    if (!M.over && t - seen.t > .5) {
      seen.t = t; const Y = M.raid && M.raid.ride; if (Y && Y.phase === 'come' && Y.w > 2.5 && !Y.fast && !seen.gear && me.human) { seen.gear = true; say('gear'); } if (me.state === 'live' && !me.air && !seen.start) { seen.start = true; say('start'); }
      if (me.state === 'live') { const mates = M.cars.some((c) => c !== me && c.team === me.team && c.state === 'live'), foe = M.cars.some((c) => c.sentry && c.state === 'live' && c.ai.foe && c.ai.foe.team === me.team && Math.hypot(c.x - me.x, c.z - me.z) < 130); if (foe) { if (!seen.foe) say(seen.met ? 'fire' : 'contact', mates) && (seen.met = true); seen.foe = true; seen.calm = t; } else if (t - (seen.calm || 0) > 12) seen.foe = false; }
    }
    if (!on()) { if (now) hush(); queue = queue.filter((q) => t - q.t < LATE); return; }
    if (now && A.currentTime > now.end) now = null;
    if (now) return; for (;;) { const q = queue.shift(); if (!q) return; if (tape[q.k] && (t - q.t < LATE || LINES[q.k].rank > 4)) return play(q.k); }
  }
  function stop() { hush(); queue = []; M0 = null; }
  window.RADIO = { LINES, say, told, tick, stop, ready, tape, get now() { return now && now.k; }, get queue() { return queue.map((q) => q.k); } };
})();
