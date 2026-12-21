// Private matches over WebSocket (/race). One player creates a room and gets a
// six-character code, friends join with it, the host starts, and the server
// relays each car's position to the others. The server is a relay and a
// referee for the room: it hands out codes, keeps the player list, picks a
// common start time and records finishing times. Driving runs in each game.
//
// Messages, JSON, client to server:
//   hello {name, car}            who you are (first message)
//   create {mode, map}           new room; mode 'versus', 'team', 'battle' (Stadium Battle) or 'teambattle' (Stadium Battle, humans and AI allies against the rivals)
//   join {code}                  join a room
//   set {mode?, map?}            host changes the room
//   start {}                     host starts a race (two or more players)
//   s {d, ai?}                   your car state, relayed to the others
//   fin {time, place}            you crossed the line, and your place in the field
//   e {d}                        a Stadium Battle event or car state, relayed to the others
//   ping {c}                     clock sync
//   leave {}
// Server to client: room, start, s {id, d, ai?}, e {id, d}, fin {id, time}, result, left {id}, pong {c, s}, error {error}
//
// Rooms live in this process. To run several instances, route /race by code
// to one instance (sticky routing) or move the relay onto Redis pub/sub.
const { WebSocketServer } = require('ws');
const crypto = require('crypto');

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const MODES = ['versus', 'team', 'battle', 'teambattle'];

function cleanName(s) {
  const n = String(s || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12);
  return n || 'DRIVER';
}
const cleanCar = (s) => String(s || 'concept').replace(/[^\w-]/g, '').slice(0, 24) || 'concept';

class Rooms {
  constructor({ maxRooms = 5000, maxPlayers = 4, idleMs = 30 * 60 * 1000, startDelayMs = 4000, now = () => Date.now() } = {}) {
    Object.assign(this, { maxRooms, maxPlayers, idleMs, startDelayMs, now });
    this.rooms = new Map();
  }
  code() {
    for (let k = 0; k < 50; k++) {
      let c = ''; const b = crypto.randomBytes(6);
      for (const x of b) c += CHARS[x % CHARS.length];
      if (!this.rooms.has(c)) return c;
    }
    throw Object.assign(new Error('no codes left'), { status: 503 });
  }
  create(p, { mode, map }) {
    if (this.rooms.size >= this.maxRooms) throw Object.assign(new Error('Too many matches right now. Try again soon.'), { status: 503 });
    const room = { code: this.code(), mode: MODES.includes(mode) ? mode : 'versus', map: Math.max(0, Math.min(20, map | 0)),
      players: [], host: p.id, race: null, round: 0, touched: this.now() };
    this.rooms.set(room.code, room);
    this.add(room, p);
    return room;
  }
  join(p, code) {
    const room = this.rooms.get(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (!room) throw Object.assign(new Error('No match with that code. Check it and try again.'), { status: 404 });
    if (room.players.length >= this.maxPlayers) throw Object.assign(new Error('That match is full.'), { status: 409 });
    if (room.race && !room.race.over) throw Object.assign(new Error('That match is racing. Join when the race ends.'), { status: 409 });
    this.add(room, p);
    return room;
  }
  add(room, p) { if (p.room) this.leave(p); room.players.push(p); p.room = room; room.touched = this.now(); }
  leave(p) {
    const room = p.room; if (!room) return null;
    room.players = room.players.filter((x) => x !== p); p.room = null;
    if (!room.players.length) { this.rooms.delete(room.code); return null; }
    if (room.host === p.id) room.host = room.players[0].id;
    if (room.race && !room.race.over) this.settle(room);
    return room;
  }
  start(p) {
    const room = p.room;
    if (!room || room.host !== p.id) throw Object.assign(new Error('Only the host can start.'), { status: 403 });
    if (room.players.length < 2) throw Object.assign(new Error('Waiting for a friend to join.'), { status: 409 });
    room.round++;
    room.race = { at: this.now() + this.startDelayMs, times: {}, over: false, order: room.players.map((x) => x.id) };
    room.touched = this.now();
    return room.race;
  }
  finish(p, time) {
    const room = p.room; if (!room || !room.race || room.race.over) return null;
    const t = Number(time);
    if (!(t > 0 && t < 3600)) return null;
    if (room.race.times[p.id] == null) room.race.times[p.id] = t;
    return this.settle(room);
  }
  // A race ends when every player still in the room has finished.
  settle(room) {
    const r = room.race;
    if (!room.players.every((x) => r.times[x.id] != null)) return null;
    r.over = true;
    return this.result(room);
  }
  result(room) {
    const r = room.race;
    const order = Object.entries(r.times).sort((a, b) => a[1] - b[1]).map(([id, time]) => ({ id, time }));
    return { round: room.round, mode: room.mode, order };
  }
  sweep() {
    const cut = this.now() - this.idleMs;
    for (const [code, room] of this.rooms) if (room.touched < cut) { for (const p of room.players) p.room = null; this.rooms.delete(code); }
  }
  view(room) {
    return { code: room.code, mode: room.mode, map: room.map, host: room.host, round: room.round,
      racing: !!(room.race && !room.race.over),
      players: room.players.map((x) => ({ id: x.id, name: x.name, car: x.car })) };
  }
}

function attachMatches(server, { log = console, metrics, rooms = new Rooms(), maxCreatePerMin = 6 } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  const createdBy = new Map(); // ip -> [timestamps]
  const sweep = setInterval(() => { rooms.sweep(); createdBy.clear(); }, 60 * 1000); sweep.unref();
  server.on('close', () => clearInterval(sweep));

  server.on('upgrade', (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname !== '/race') return;
    wss.handleUpgrade(req, socket, head, (ws) => session(ws, req));
  });

  function session(ws, req) {
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
    const p = { id: crypto.randomBytes(4).toString('hex'), name: 'DRIVER', car: 'concept', room: null, ws };
    let budget = 40, last = Date.now();
    metrics && metrics.inc('match_connections');
    const send = (m) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m)); };
    const toRoom = (room, m, except) => { const s = JSON.stringify(m); for (const x of room.players) if (x !== except && x.ws.readyState === x.ws.OPEN) x.ws.send(s); };
    const roomMsg = (room) => toRoom(room, { t: 'room', room: rooms.view(room) });
    const fail = (e) => send({ t: 'error', error: e.status && e.status < 500 ? e.message : 'Something went wrong.' });

    ws.on('message', (buf) => {
      // Token bucket: about 30 messages a second, bursts of 40.
      const now = Date.now(); budget = Math.min(40, budget + (now - last) * .03); last = now;
      if (budget < 1) return; budget--;
      let m; try { m = JSON.parse(buf); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      try {
        switch (m.t) {
          case 'hello': p.name = cleanName(m.name); p.car = cleanCar(m.car); send({ t: 'hello', id: p.id }); if (p.room) roomMsg(p.room); break;
          case 'create': {
            const ts = (createdBy.get(ip) || []).filter((t) => now - t < 60000);
            if (ts.length >= maxCreatePerMin) throw Object.assign(new Error('Too many matches created. Wait a minute.'), { status: 429 });
            ts.push(now); createdBy.set(ip, ts);
            const old = p.room; const room = rooms.create(p, m); if (old && old !== room && old.players.length) roomMsg(old);
            metrics && metrics.inc('match_rooms_created', { mode: room.mode });
            roomMsg(room); break;
          }
          case 'join': { const old = p.room; const room = rooms.join(p, m.code); if (old && old !== room && old.players.length) roomMsg(old); metrics && metrics.inc('match_joins'); roomMsg(room); break; }
          case 'set': {
            const room = p.room; if (!room || room.host !== p.id || (room.race && !room.race.over)) break;
            if (MODES.includes(m.mode)) room.mode = m.mode;
            if (m.map != null) room.map = Math.max(0, Math.min(20, m.map | 0));
            if (m.car != null) p.car = cleanCar(m.car);
            roomMsg(room); break;
          }
          case 'car': if (p.room) { p.car = cleanCar(m.car); roomMsg(p.room); } break;
          case 'start': {
            const race = rooms.start(p), room = p.room;
            metrics && metrics.inc('match_races', { mode: room.mode, players: room.players.length });
            toRoom(room, { t: 'start', at: race.at, now: Date.now(), round: room.round, room: rooms.view(room) });
            break;
          }
          case 's': if (p.room && p.room.race) toRoom(p.room, { t: 's', id: p.id, d: m.d, ai: p.room.host === p.id ? m.ai : undefined }, p); break;
          case 'e': if (p.room && p.room.race && !p.room.race.over && m.d && typeof m.d === 'object') toRoom(p.room, { t: 'e', id: p.id, d: m.d }, p); break;
          case 'fin': { const room = p.room; if (!room) break; toRoom(room, { t: 'fin', id: p.id, time: Number(m.time) || 0, place: Math.max(0, Math.min(99, m.place | 0)) }, p); const r = rooms.finish(p, m.time); if (r) { room.race.sent = true; toRoom(room, { t: 'result', result: r }); } break; }
          case 'ping': send({ t: 'pong', c: m.c, s: Date.now() }); break;
          case 'leave': { const room = rooms.leave(p); if (room) { toRoom(room, { t: 'left', id: p.id }); roomMsg(room); } send({ t: 'room', room: null }); break; }
        }
      } catch (e) { if (!e.status) log.error('[match]', e); fail(e); }
    });
    ws.on('close', () => {
      const r = rooms.leave(p);
      if (!r) return;
      toRoom(r, { t: 'left', id: p.id }); roomMsg(r);
      // The one who left may have been the last car still running.
      if (r.race && r.race.over && !r.race.sent) { r.race.sent = true; toRoom(r, { t: 'result', result: rooms.result(r) }); }
    });
    ws.on('error', () => {});
  }
  return { rooms, wss };
}

module.exports = { attachMatches, Rooms, cleanName, CHARS };
