// Private matches over WebSocket (/race). One player creates a room and gets a
// six-character code, friends join with it, the host starts, and the server
// relays each car's position to the others. The server is a relay and a
// referee for the room: it hands out codes, keeps the player list, picks a
// common start time and records finishing times. Driving runs in each game.
//
// Messages, JSON, client to server:
//   hello {name, car}            who you are (first message)
//   create {mode, map, v}        new room (v: the version of the tracks, GHOST.V in shared/ghost.js; everybody in a room needs the same roads); mode 'versus', 'team', 'battle' (Stadium Battle), 'teambattle' (Stadium Battle, humans and AI allies against the rivals) 'gunrace' (a race with guns, players only), 'cashrun' (players only, most money banked wins) or 'chase' (Police Chase: one runs, the others drive the police cars, and it is somebody else's turn to run next time)
//   join {code, v}               join a room
//   set {mode?, map?, runner?}   host changes the room; runner: the player who runs in the next chase
//   start {}                     host starts a race (two or more players)
//   s {d, ai?}                   your car state, relayed to the others
//   fin {time, place, score?}    you crossed the line, your place in the field, and in a Cash Run the money you banked. In a chase only the runner sends it: score 1 for getting away, 0 for caught
//   e {d}                        a Stadium Battle, Gun Race, Cash Run or Police Chase event, relayed to the others
//   near {on}                    host: let people on the same WiFi or hotspot see and join this room (off until asked)
//   nearby {}                    which such rooms are there? Answer: nearby {list}
//   ping {c}                     clock sync
//   leave {}
//   resume {id, key, code, round, open}   take your seat back on a new connection
// Server to client: hello {id, key}, room, start, s {id, d, ai?}, e {id, d}, fin {id, time}, result, left {id},
//   pong {c, s}, error {error}, move {} (open a new connection and resume), resumed {ok}
//
// Rooms live in the shared store and messages between instances go over one channel per room, so players in
// the same match may be connected to different instances. Players on the same instance reach each other
// directly, and car positions only go over the channel when somebody in the room is elsewhere.
//
// A dropped connection keeps its seat for a while (short in a race, longer in the lobby, where people leave
// the page to send the code), so a phone that loses signal comes back to the same match.
const { WebSocketServer } = require('ws');
const crypto = require('crypto');
const { MemoryStore } = require('./store');

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const MODES = ['versus', 'team', 'battle', 'teambattle', 'gunrace', 'cashrun', 'chase'];
const ROOM_TTL = 2 * 3600;

function cleanName(s) {
  const n = String(s || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12);
  return n || 'DRIVER';
}
const cleanCar = (s) => String(s || 'concept').replace(/[^\w-]/g, '').slice(0, 24) || 'concept';
const cleanRep = (n) => Number.isFinite(n) ? Math.max(40, Math.min(100, Math.round(n))) : undefined;   // shown to friends only, never trusted
const cleanScore = (n) => Math.max(0, Math.min(100000, Math.round(Number(n)) || 0));
const cleanMode = (m) => MODES.includes(m) ? m : 'versus';
const cleanMap = (m) => Math.max(0, Math.min(20, m | 0));
const cleanV = (v) => Math.max(1, Math.min(999, v | 0));                       // games from before there was a number are version 1
const sameRoads = (r, v) => { if ((r.v || 1) !== cleanV(v)) throw err(409, (r.v || 1) > cleanV(v) ? 'The tracks are new since your version. Update the game to join this match.' : 'This match runs on an older version of the game. Your friend has to update first.'); };
const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
// People on one WiFi or hotspot reach us from the same public address (IPv6: the same /64).
const netOf = (ip) => { const s = String(ip || '').toLowerCase().replace(/^::ffff:(?=\d+\.)/, ''); if (!s.includes(':')) return s; const [a, b] = s.split('::'), h = a ? a.split(':') : [], t = b ? b.split(':') : []; if (b !== undefined) while (h.length + t.length < 8) h.push('0'); return h.concat(t).slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':'); };
const nearKey = (ip) => 'near:' + crypto.createHash('sha256').update(netOf(ip)).digest('hex').slice(0, 24);
const err = (status, msg) => Object.assign(new Error(msg), { status });
const racing = (room) => !!(room.race && !room.race.over);

/** Room records. Every change is one atomic update, so any instance can make it. Each raises room.ver. */
class Rooms {
  constructor({ store = new MemoryStore(), maxPlayers = 4, startDelayMs = 4000, cityMs = 3500, raceGraceMs = 15000, lobbyGraceMs = 90000, now = () => Date.now() } = {}) {
    Object.assign(this, { store, maxPlayers, startDelayMs, cityMs, raceGraceMs, lobbyGraceMs, now });
  }
  code() { let c = ''; for (const x of crypto.randomBytes(6)) c += CHARS[x % CHARS.length]; return c; }
  key(code) { return 'match:' + code; }
  get(code) { return this.store.get(this.key(code)); }
  /** fn(room, out) changes the room in place. Resolves { room, out }; room is null when it is gone. */
  async change(code, fn) {
    let out;
    const room = await this.store.update(this.key(code), ROOM_TTL, (r) => {
      out = {}; if (!r) return null;
      fn(r, out); r.ver++;
      return r.players.length ? r : null;
    });
    return { room, out: out || {} };
  }
  seat(p) { return { id: p.id, key: p.key, sid: p.sid, inst: p.inst, name: p.name, car: p.car, rep: p.rep, off: 0 }; }
  async create(p, { mode, map, v }) {
    for (let k = 0; k < 8; k++) {
      const code = this.code(); let taken = false;
      const room = await this.store.upsert(this.key(code), ROOM_TTL, (r) => {
        taken = !!r; if (r) return r;
        return { code, ver: 1, v: cleanV(v), mode: cleanMode(mode), map: cleanMap(map), players: [this.seat(p)], host: p.id, race: null, round: 0 };
      });
      if (!taken) return room;
    }
    throw err(503, 'Too many matches right now. Try again soon.');
  }
  async join(p, code, v) {
    const { room } = await this.change(code, (r, out) => {
      this.drop(r, out, (x) => this.expired(r, x));
      if (!r.players.length) return;
      if (r.players.some((x) => x.id === p.id)) return;
      sameRoads(r, v);
      if (r.players.length >= this.maxPlayers) throw err(409, 'That match is full.');
      if (racing(r)) throw err(409, 'That match is racing. Join when the race ends.');
      r.players.push(this.seat(p));
    });
    if (!room) throw err(404, 'No match with that code. Check it and try again.');
    return room;
  }
  /** Give the seat to a new connection. Null when the seat is gone or the key is wrong. */
  async resume(p, code) {
    let ok = false;
    const { room, out } = await this.change(code, (r) => {
      const x = r.players.find((q) => q.id === p.id && q.key === p.key); ok = !!x;
      if (x) { x.sid = p.sid; x.inst = p.inst; x.off = 0; }
    });
    return ok ? { room, out } : null;
  }
  expired(r, x) { return !!x.off && this.now() - x.off > (racing(r) ? this.raceGraceMs : this.lobbyGraceMs); }
  drop(r, out, test) {
    out.left = r.players.filter(test).map((x) => x.id);
    if (!out.left.length) return;
    r.players = r.players.filter((x) => !out.left.includes(x.id));
    if (!r.players.length) return;
    if (!r.players.some((x) => x.id === r.host)) r.host = (r.players.find((x) => !x.off) || r.players[0]).id;
    this.settle(r, out);           // the one who left may have been the last car still running
  }
  leave(code, id, sid) { return this.change(code, (r, out) => this.drop(r, out, (x) => x.id === id && x.sid === sid)); }
  expire(code) { return this.change(code, (r, out) => this.drop(r, out, (x) => this.expired(r, x))); }
  /** Mark connections lost: [[id, sid]]. A seat already taken over by a newer connection is left alone. */
  away(code, list) {
    return this.change(code, (r, out) => {
      for (const [id, sid] of list) { const x = r.players.find((q) => q.id === id && q.sid === sid); if (x && !x.off) { x.off = this.now(); out.away = true; } }
    });
  }
  edit(code, p, m) {
    return this.change(code, (r, out) => {
      const x = r.players.find((q) => q.id === p.id); if (!x) return;
      if (m.name != null) { x.name = p.name; x.rep = p.rep; out.ok = true; }
      if (m.car != null) { x.car = p.car; out.ok = true; }
      if (r.host === p.id && !racing(r)) {
        if (MODES.includes(m.mode)) { r.mode = m.mode; out.ok = true; }
        if (m.map != null) { r.map = cleanMap(m.map); out.ok = true; }
        if (m.runner != null && r.players.some((q) => q.id === m.runner)) { r.runner = m.runner; out.ok = true; }
      }
    });
  }
  /** The host opens the room to their own network, or closes it again. */
  async setNear(p, code, ip, on) {
    const key = nearKey(ip);
    const c = await this.change(code, (r, out) => { if (r.host !== p.id) throw err(403, 'Only the host can do that.'); r.near = on ? key : null; out.ok = true; });
    if (on && c.room) await this.store.upsert(key, ROOM_TTL, (l) => [code, ...(l || []).filter((x) => x !== code)].slice(0, 6));
    return c;
  }
  /** Open rooms on this network that still have a place. */
  async nearby(ip) {
    const key = nearKey(ip), codes = (await this.store.get(key)) || [], list = [];
    for (const r of await Promise.all(codes.map((c) => this.get(c)))) {
      if (!r || r.near !== key || racing(r) || r.players.length >= this.maxPlayers) continue;
      const host = r.players.find((x) => x.id === r.host); if (!host || host.off) continue;
      list.push({ code: r.code, name: host.name, mode: r.mode, map: r.map, n: r.players.length });
    }
    return list;
  }
  async start(p, code) {
    const { room } = await this.change(code, (r) => {
      if (r.host !== p.id) throw err(403, 'Only the host can start.');
      if (racing(r) && this.now() - r.race.at < 3000) throw err(409, 'The race is already starting.');
      if (r.players.filter((x) => !x.off).length < 2) throw err(409, 'Waiting for a friend to join.');
      r.players = r.players.filter((x) => !x.off);
      r.round++;
      r.race = { at: this.now() + this.startDelayMs, times: {}, over: false };
      if (r.mode === 'chase') { r.race.at += this.cityMs; r.race.runner = this.runner(r); }      // the city takes a moment to build
    });
    if (!room) throw err(403, 'Only the host can start.');
    return room;
  }
  /** Who runs in the next chase: the one whose turn it is, or the host. */
  runner(r) { return r.players.some((x) => x.id === r.runner) ? r.runner : r.host; }
  finish(code, id, time, score) {
    const t = Number(time);
    return this.change(code, (r, out) => {
      if (!racing(r) || !(t > 0 && t < 3600) || !r.players.some((x) => x.id === id) || (r.race.runner && r.race.runner !== id)) return;
      if (r.race.times[id] == null) { r.race.times[id] = t; if (r.mode === 'cashrun' || r.mode === 'chase') (r.race.scores = r.race.scores || {})[id] = cleanScore(score); }
      this.settle(r, out);
    });
  }
  // A race ends when every player still in the room has finished, a chase when the runner has or is gone. Only the change that ends it carries the result.
  settle(r, out) {
    const ran = racing(r) && r.race.runner; if (!racing(r)) return;
    if (ran ? r.race.times[ran] == null && r.players.some((x) => x.id === ran) : !r.players.every((x) => r.race.times[x.id] != null)) return;
    r.race.over = true; out.result = this.result(r);
    if (ran) { const i = r.players.findIndex((x) => x.id === ran); r.runner = r.players[(i + 1) % r.players.length].id; }      // everybody gets a turn
  }
  result(r) {
    const s = r.mode === 'cashrun' && r.race.scores, order = Object.entries(r.race.times).sort((a, b) => (s ? (s[b[0]] || 0) - (s[a[0]] || 0) : 0) || a[1] - b[1]).map(([id, time]) => (s ? { id, time, score: s[id] || 0 } : { id, time }));
    if (r.race.runner) return { round: r.round, mode: r.mode, runner: r.race.runner, free: (r.race.scores || {})[r.race.runner] > 0, order };
    return { round: r.round, mode: r.mode, order };
  }
  view(r) {
    return { code: r.code, v: r.v || 1, mode: r.mode, map: r.map, host: r.host, round: r.round, racing: racing(r), near: !!r.near, runner: r.mode === 'chase' ? this.runner(r) : undefined,
      players: r.players.map((x) => ({ id: x.id, name: x.name, car: x.car, rep: x.rep, off: x.off ? true : undefined })) };
  }
}

const BEAT = 5000;            // how often an instance looks after the rooms it has players in
const SILENT = 20000;         // no word from another instance's player for this long: their instance is gone

function attachMatches(server, { store = new MemoryStore(), log = console, metrics, rooms = new Rooms({ store }), maxCreatePerMin = 6, maxCreatePerHour = 5000, maxSocketMs = 0 } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  const inst = crypto.randomBytes(6).toString('hex');
  const hubs = new Map();     // code -> { room, conns: Map(player id -> session), heard: Map(player id -> time) }
  let closing = false;
  const quietly = (p) => Promise.resolve(p).catch((e) => log.error('[match]', e.message));

  // ---- one hub per room with players here --------------------------------------------------
  async function hubFor(code) {
    let h = hubs.get(code);
    if (!h) {
      h = { code, room: null, conns: new Map(), heard: new Map(), holds: 0 };
      hubs.set(code, h);
      h.ready = store.subscribe('match:' + code, (b) => { if (b.i !== inst) deliver(h, b); });
    }
    h.holds++;
    try { h.off = await h.ready; } catch (e) { hubs.delete(code); throw e; }
    return h;
  }
  function release(h) {
    h.holds--;
    if (h.holds > 0 || h.conns.size || hubs.get(h.code) !== h) return;
    hubs.delete(h.code); if (h.off) quietly(h.off());
  }
  const raw = (ws, s) => { if (ws.readyState === ws.OPEN) ws.send(s); };
  /** b: { i: instance, x: skip this player, ms: messages, room: the record after the change, hb: ids alive } */
  function deliver(h, b) {
    const now = Date.now();
    if (b.hb) { for (const id of b.hb) h.heard.set(id, now); return; }
    let ms = b.ms || [];
    if (b.room) {
      // Two instances may publish out of order: an older record never replaces a newer one.
      if (!h.room || b.room.ver >= h.room.ver) h.room = b.room; else ms = ms.filter((m) => m.t !== 'room');
    }
    for (const m of ms) {
      const s = JSON.stringify(m);
      for (const [id, c] of h.conns) if (id !== b.x) raw(c.ws, s);
    }
    if (b.from) h.heard.set(b.from, now);
  }
  const elsewhere = (h) => !!h.room && h.room.players.some((x) => x.inst !== inst);
  /** Tell the room, here and on other instances. */
  function tell(h, ms, { room, except } = {}) {
    const b = { i: inst, x: except, ms, room };
    const others = room ? (h.room && elsewhere(h)) || room.players.some((x) => x.inst !== inst) : elsewhere(h);
    deliver(h, b);
    if (others) return quietly(store.publish('match:' + h.code, b));
  }
  const roomMsg = (room) => ({ t: 'room', room: rooms.view(room) });
  /** Announce a change: who left, the new room, and the result if the change ended the race. */
  function announce(h, { room, out }) {
    if (!room) return;
    const ms = (out.left || []).map((id) => ({ t: 'left', id }));
    ms.push(roomMsg(room)); if (out.result) ms.push({ t: 'result', result: out.result });
    return tell(h, ms, { room });
  }

  // Look after rooms: free seats whose time ran out, and notice instances that vanished without a word.
  const beat = setInterval(() => {
    const now = Date.now();
    for (const h of hubs.values()) {
      const r = h.room; if (!r || !h.conns.size) continue;
      if (elsewhere(h)) quietly(store.publish('match:' + h.code, { i: inst, hb: [...h.conns.keys()] }));
      const silent = r.players.filter((x) => {
        if (x.inst === inst || x.off) return false;
        if (!h.heard.has(x.id)) h.heard.set(x.id, now);
        return now - h.heard.get(x.id) > SILENT;
      });
      if (silent.length) quietly(rooms.away(h.code, silent.map((x) => [x.id, x.sid])).then((c) => { if (c.out.away) return announce(h, c); }));
      if (r.players.some((x) => rooms.expired(r, x))) quietly(rooms.expire(h.code).then((c) => { if ((c.out.left || []).length) return announce(h, c); }));
    }
  }, Math.min(BEAT, rooms.raceGraceMs / 2)); if (beat.unref) beat.unref();
  server.on('close', () => { closing = true; clearInterval(beat); });
  /** Before this instance stops: send every game to another one. */
  function drain() { closing = true; for (const h of hubs.values()) for (const c of h.conns.values()) raw(c.ws, '{"t":"move"}'); }

  server.on('upgrade', (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname !== '/race') return;
    wss.handleUpgrade(req, socket, head, (ws) => session(ws, req));
  });

  // ---- one connection ----------------------------------------------------------------------
  function session(ws, req) {
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
    const rnd = (n) => crypto.randomBytes(n).toString('hex');
    const p = { id: rnd(4), key: rnd(12), sid: rnd(6), inst, name: 'DRIVER', car: 'concept', ws, hub: null };
    let budget = 40, last = Date.now(), queue = Promise.resolve(), waiting = 0;
    metrics && metrics.inc('match_connections');
    const send = (m) => raw(ws, JSON.stringify(m));
    const mine = () => p.hub && p.hub.conns.get(p.id) === p;
    const mover = maxSocketMs ? setTimeout(() => send({ t: 'move' }), maxSocketMs) : null;

    function enter(h) { h.conns.set(p.id, p); p.hub = h; }
    /** Give up the current seat. The hub is let go once nobody here needs it. */
    async function exit() {
      const h = p.hub; if (!h) return;
      p.hub = null; if (h.conns.get(p.id) === p) h.conns.delete(p.id);
      try { await announce(h, await rooms.leave(h.code, p.id, p.sid)); } finally { release(h); }
    }

    async function control(m) {
      const h = p.hub;
      switch (m.t) {
        case 'hello': {
          p.name = cleanName(m.name); p.car = cleanCar(m.car); if (m.rep != null) p.rep = cleanRep(m.rep); send({ t: 'hello', id: p.id, key: p.key });
          if (h) await announce(h, await rooms.edit(h.code, p, { name: 1, car: 1 }));
          break;
        }
        case 'create': {
          if (await store.incr('rl:match:' + ip, 60) > maxCreatePerMin) throw err(429, 'Too many matches created. Wait a minute.');
          if (await store.incr('rl:matches', 3600) > maxCreatePerHour) throw err(429, 'Too many matches right now. Try again soon.');
          await exit();
          const room = await rooms.create(p, m), n = await hubFor(room.code); enter(n);
          metrics && metrics.inc('match_rooms_created', { mode: room.mode });
          tell(n, [roomMsg(room)], { room }); break;
        }
        case 'join': {
          const code = cleanCode(m.code); if (h && h.code === code) { send(roomMsg(h.room)); break; }
          if (!code) throw err(404, 'No match with that code. Check it and try again.');
          const n = await hubFor(code);                  // listen first, so nothing said after we join is missed
          try {
            const seat = await rooms.join(p, code, m.v);
            await exit(); enter(n);
            metrics && metrics.inc('match_joins');
            await tell(n, [roomMsg(seat)], { room: seat });
          } catch (e) { if (p.hub !== n) release(n); throw e; }
          break;
        }
        case 'resume': {
          const code = cleanCode(m.code), no = () => send({ t: 'resumed', ok: false });
          if (h || !code || !/^[0-9a-f]{8}$/.test(m.id) || typeof m.key !== 'string') { no(); break; }
          const was = [p.id, p.key]; p.id = m.id; p.key = m.key;
          const n = await hubFor(code);
          const got = await rooms.resume(p, code).catch((e) => { release(n); throw e; });
          if (!got) { [p.id, p.key] = was; release(n); no(); break; }
          const room = got.room, seat = room.players.find((x) => x.id === p.id), old = n.conns.get(p.id);
          p.name = seat.name; p.car = seat.car; p.rep = seat.rep; enter(n);
          if (old) { old.hub = null; release(n); old.ws.close(4000, 'moved'); }
          send({ t: 'resumed', ok: true, id: p.id });
          await tell(n, [roomMsg(room)], { room });
          // Catch up on what was said while they were away.
          if (racing(room) && room.round > (m.round | 0)) send(startMsg(room));
          else if (room.race && room.race.over && m.open) send({ t: 'result', result: rooms.result(room) });
          break;
        }
        case 'set': if (h) { if (m.car != null) p.car = cleanCar(m.car); const c = await rooms.edit(h.code, p, { mode: m.mode, map: m.map, car: m.car, runner: m.runner }); if (c.out.ok) await announce(h, c); } break;
        case 'car': if (h) { p.car = cleanCar(m.car); await announce(h, await rooms.edit(h.code, p, { car: 1 })); } break;
        case 'start': {
          if (!h) throw err(403, 'Only the host can start.');
          const room = await rooms.start(p, h.code);
          metrics && metrics.inc('match_races', { mode: room.mode, players: room.players.length });
          await tell(h, [startMsg(room)], { room }); break;
        }
        case 'fin': {
          if (!h) break;
          await tell(h, [{ t: 'fin', id: p.id, time: Number(m.time) || 0, place: Math.max(0, Math.min(99, m.place | 0)), score: m.score == null ? undefined : cleanScore(m.score) }], { except: p.id });
          const c = await rooms.finish(h.code, p.id, m.time, m.score);
          if (c.room && c.out.result) await tell(h, [...(c.room.mode === 'chase' ? [roomMsg(c.room)] : []), { t: 'result', result: c.out.result }], { room: c.room });      // a chase: also who runs next
          break;
        }
        case 'near': if (h) { const c = await rooms.setNear(p, h.code, ip, !!m.on); if (c.out.ok) await announce(h, c); } break;
        case 'nearby': send({ t: 'nearby', list: await rooms.nearby(ip) }); break;
        case 'leave': await exit(); send({ t: 'room', room: null }); break;
      }
    }
    const startMsg = (room) => ({ t: 'start', at: room.race.at, now: Date.now(), round: room.round, runner: room.race.runner, room: rooms.view(room) });

    ws.on('message', (buf) => {
      // Token bucket: about 30 messages a second, bursts of 40.
      const now = Date.now(); budget = Math.min(40, budget + (now - last) * .03); last = now;
      if (budget < 1) return; budget--;
      let m; try { m = JSON.parse(buf); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      // The fast path never waits on the store: positions and events go straight out.
      const h = mine() ? p.hub : null, r = h && h.room;
      if (m.t === 'ping') return send({ t: 'pong', c: m.c, s: now });
      if (m.t === 's') { if (r && r.race) tell(h, [{ t: 's', id: p.id, d: m.d, ai: r.host === p.id ? m.ai : undefined }], { except: p.id }); return; }
      if (m.t === 'e') { if (r && racing(r) && m.d && typeof m.d === 'object') tell(h, [{ t: 'e', id: p.id, d: m.d }], { except: p.id }); return; }
      // Everything else changes the room: one at a time, in the order it was sent.
      if (waiting >= 40) return; waiting++;
      queue = queue.then(() => control(m)).catch((e) => {
        if (!e.status) log.error('[match]', e);
        send({ t: 'error', error: e.status ? e.message : 'Something went wrong.' });
      }).finally(() => { waiting--; });
    });
    ws.on('close', (code) => {
      clearTimeout(mover);
      // Closing the page is leaving. Anything else (lost signal, a time limit, this instance stopping) keeps the seat for a while.
      const left = !closing && (code === 1000 || code === 1001 || code === 1005);
      queue = queue.then(async () => {
        const h = p.hub; if (!h || h.conns.get(p.id) !== p) return;
        if (left) return exit();
        h.conns.delete(p.id); p.hub = null;
        try { const c = await rooms.away(h.code, [[p.id, p.sid]]); if (c.out.away) await announce(h, c); } finally { release(h); }
      }).catch((e) => log.error('[match]', e.message));
    });
    ws.on('error', () => {});
  }
  return { rooms, wss, drain, hubs };
}

module.exports = { attachMatches, Rooms, cleanName, netOf, CHARS };
