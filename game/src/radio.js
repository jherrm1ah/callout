// Who speaks in a match. Riftfall has its announcer: your kills in a row, how many are left, the zone. Last Protocol has its radio: Command and one of the squad, at the moments that matter. Spoken lines of our own, made into radio by tools/radio.py (radio.bin).
// One at a time, the pressing ones first; a line that had to wait too long is dropped. Nothing is written on the screen. Obeys the announcer switch and its loudness in the settings. Exposes window.RADIO.
(() => {
  // rank: who goes before whom. rest: seconds until the same line may come again. mate: spoken by one of the squad, so only when there is one.
  const LINES = {
    gear: { rank: 3 }, point: { rank: 6 }, start: { rank: 3 }, next: { rank: 3, rest: 20 }, last: { rank: 3 }, exit: { rank: 5 }, warn: { rank: 5 }, won: { rank: 9 }, lost: { rank: 9 }, data: { rank: 2 },
    map: { rank: 3 }, freed: { rank: 3, rest: 20 }, intel: { rank: 3, rest: 20 }, nest: { rank: 3, rest: 20 }, set: { rank: 4, rest: 25 },
    grab: { rank: 8 }, haste: { rank: 8 }, gone: { rank: 7 },
    first: { rank: 5, row: true }, double: { rank: 5, rest: 2, row: true }, triple: { rank: 5, rest: 2, row: true }, four: { rank: 5, rest: 2, row: true }, unstop: { rank: 5, rest: 25, row: true }, one: { rank: 7 }, five: { rank: 6 }, ten: { rank: 6 }, final: { rank: 4 }, zone: { rank: 3, rest: 20 },
    contact: { rank: 2, rest: 75, mate: true }, fire: { rank: 2, rest: 60, mate: true }, down: { rank: 4, rest: 15, mate: true }, bomb: { rank: 4, rest: 25, mate: true }, boom: { rank: 2, rest: 40, mate: true }, dark: { rank: 3, mate: true }, lights: { rank: 4, mate: true }, close: { rank: 6, mate: true },
  };
  const OWN = { rescue: 'freed', search: 'intel', data: 'intel', nest: 'nest' };      // tasks with a word of their own when they are done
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
    const L = LINES[k], t = performance.now() / 1000; if (!L || L.mate && !mates || said[k] && (!L.rest || t - said[k] < L.rest)) return false; said[k] = t; if (L.rank > 8) { queue = []; hush(); } if (L.row) { queue = queue.filter((q) => !LINES[q.k].row); if (now && LINES[now.k].row) hush(); } queue.push({ k, t }); queue.sort((a, b) => LINES[b.k].rank - LINES[a.k].rank || a.t - b.t); return true;
  }
  /** What the rules report (the events of shared/protocol.js, and somebody down). */
  function told(e, M, me) {
    const mates = M.cars.some((c) => c !== me && c.team === me.team && c.state === 'live'), Q = M.raid;
    if (e.t === 'down') { const c = M.by.get(e.id); if (c && c !== me && c.team === me.team) say('down', mates); return; }
    if (e.k === 'power') { seen.lit = say('lights', mates); return; } if (e.k === 'cave') { say('gone'); return; }
    if (e.k === 'done') { if ((Q.tasks[e.i] || {}).k === 'power') { if (!seen.lit) say('next'); return; } const n = Q.tasks.filter((t) => t.done).length; if (n < Q.tasks.length) say(n === Q.tasks.length - 1 ? 'last' : OWN[(Q.tasks[e.i] || {}).k] || 'next'); } else if (e.k === 'exit') { say(Q.tasks.some((t) => t.files) ? 'grab' : 'exit'); if (Q.bombs && Q.bombs.length) say(mates ? 'bomb' : 'set'); } else if (e.k === 'boom' || e.k === 'warn' || e.k === 'data' || e.k === 'point' || e.k === 'map') say(e.k, mates);
  }
  /** Somebody of Riftfall is out of the match. run: how many the player has taken out in a row, when it was the player. The bigger news goes first: one enemy left, then five, then ten. */
  function gone(M, me, mine, run) {
    if (M !== M0 || M.raid || M.over) return; const L = M.cars.filter((c) => c.state !== 'out' && !c.alien), foes = L.filter((c) => c.team !== me.team).length, us = foes < L.length, n = seen.gone = (seen.gone || 0) + 1;
    if (mine) { const k = run > 4 ? 'unstop' : ['', n === 1 ? 'first' : '', 'double', 'triple', 'four'][run || 1]; if (k) say(k); }
    if (foes === 1 && us) { said.ten = said.five = said.ten || 1; say('one'); } else if (L.length <= 5 && foes) { said.ten = said.ten || 1; say('five'); } else if (L.length <= 10 && foes) say('ten');
  }
  /** What the zone of Riftfall does. last: this is the smallest ring there is. */
  function ring(e, M) { if (M !== M0 || M.raid || M.over) return; if (e.k === 'close') say('zone'); else if (e.last) say('final'); }
  /** Each picture: the next line when the last one is over, and what nobody reports: that there is time to get ready on the way in, that we are down on the ground, and that they have seen us. */
  function tick(M, me) {
    if (M !== M0) { hush(); M0 = M; queue = []; said = {}; seen = { t: 0 }; } ready(); const t = performance.now() / 1000;
    if (M.raid && !M.over && t - seen.t > .5) {
      seen.t = t; const Y = M.raid && M.raid.ride; if (Y && Y.phase === 'come' && Y.w > 2.5 && !Y.fast && !seen.gear && me.human) { seen.gear = true; say('gear'); } if (me.state === 'live' && !me.air && !seen.start) { seen.start = true; say('start'); }
      const deep = M.w && M.w.deep; if (deep && me.state === 'live') {      // Deep Station: dark before the power is on, then the last seconds of whoever is still in there
        const Q = M.raid, mates = M.cars.some((c) => c !== me && c.team === me.team && c.state === 'live'), inside = deep.within(me.x, me.y, me.z), left = Q.blast ? Q.blast - M.t : 0;
        if (inside && !seen.dark && Q.tasks.some((k) => k.k === 'power' && !k.done)) { seen.dark = true; say('dark', mates); } if (left > 0) { if (inside) { seen.ran = true; if (left < 21 && !seen.haste) { seen.haste = true; say('haste'); } } else if (seen.ran && !seen.free) { seen.free = true; say('close', mates); } }
      }
      if (me.state === 'live') { const mates = M.cars.some((c) => c !== me && c.team === me.team && c.state === 'live'), foe = M.cars.some((c) => c.sentry && c.state === 'live' && c.ai.foe && c.ai.foe.team === me.team && Math.hypot(c.x - me.x, c.z - me.z) < 130); if (foe) { if (!seen.foe) say(seen.met ? 'fire' : 'contact', mates) && (seen.met = true); seen.foe = true; seen.calm = t; } else if (t - (seen.calm || 0) > 12) seen.foe = false; }
    }
    if (!on()) { if (now) hush(); queue = queue.filter((q) => t - q.t < LATE); return; }
    if (now && A.currentTime > now.end) now = null;
    if (now) return; for (;;) { const q = queue.shift(); if (!q) return; if (tape[q.k] && (t - q.t < LATE || LINES[q.k].rank > 4)) return play(q.k); }
  }
  function stop() { hush(); queue = []; M0 = null; }
  window.RADIO = { LINES, say, told, gone, ring, tick, stop, ready, tape, get now() { return now && now.k; }, get queue() { return queue.map((q) => q.k); } };
})();
