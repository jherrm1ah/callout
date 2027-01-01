// Private matches over WebSocket (/race). One player creates a room and gets a
// six-character code, friends join with it, the host starts, and the server
// relays each car's position to the others. The server is a relay and a
// referee for the room: it hands out codes, keeps the player list, picks a
// common start time and records finishing times. Driving runs in each game.
//
// Messages, JSON, client to server:
//   hello {name, car, av?, lk?}       who you are (first message)
//   create {mode, map, v}        new room (v: the version of the tracks, GHOST.V in shared/ghost.js; everybody in a room needs the same roads); mode 'versus', 'team', 'battle' (Stadium Battle), 'teambattle' (Stadium Battle, humans and AI allies against the rivals) 'gunrace' (a race with guns, players only), 'cashrun' (players only, most money banked wins) or 'chase' (Police Chase: one runs, the others drive the police cars, and it is somebody else's turn to run next time)
//   join {code, v}               join a room
//   set {mode?, map?, runner?}   host changes the room; runner: the player who runs in the next chase
//   start {}                     host starts a race (two or more players)
//   s {d, ai?}                   your car state, relayed to the others
//   fin {time, place, score?}    you crossed the line, your place in the field, and in a Cash Run the money you banked. In a chase only the runner sends it: score 1 for getting away, 0 for caught
//   e {d}                        a Stadium Battle, Gun Race, Cash Run or Police Chase event, relayed to the others
//   near {on}                    host: let people on the same WiFi or hotspot see and join this room (off until asked)
//   nearby {}                    which such rooms are there? Answer: nearby {list}
//   find {modes, map, arena, v, me}   a match with strangers, in whichever of these modes fills first. me is what shared/fair.js needs to know. Sent again every few seconds while
//                                waiting, because the search gets wider the longer it takes. go {} when the countdown has run out
//                                Riftfall ('riftfall' alone, 'riftsquad' in squads of four) is looked for by itself: up to 100 in one lobby, which leaves after 10 to 30 seconds
//                                with whoever is there (shared/fair.js RIFT). The game fills the other places with AI rivals.
//                                Gun Race 20 ('gungrid') too: up to 20 on one grid, off after 20 to 30 seconds (shared/fair.js GRID). Its host's phone drives the rivals in the other places.
//                                There s carries lists of plain numbers (d the player's car, ai the rivals), and everybody gets them together ten times a second:
//                                S {l: [[id, d]], ai}. An e with d.to goes to that player only, or to the host when it is a rival ('b3').
//   r {d}                        Riftfall: from the player whose phone leads the match to everybody, from anybody else to that player only
//   q {d}                        Riftfall: to one's own squad (a mark on the map, a bit of voice)
//   pass {}                      Riftfall and Gun Race 20: the leader puts the game away, somebody else has to lead
//   quiet {}                     Riftfall and Gun Race 20: nothing heard from the leader; if that is so, the one who asks leads from now on
//   create {party: 1, v}         Riftfall: a squad of up to four that only its secret code opens (an invite link). kick {id}: its host sends somebody away, who cannot come
//                                back. start {}: its host takes the squad into the public lobby; from then on the code is worth nothing. go {now: 1}: its host does not want to
//                                wait for more players. A squad keeps its own four places: nobody else is ever put into them. Whoever was sent away hears kicked {}.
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
const { ipOf } = require('./ip');
const { MemoryStore } = require('./store');
const FAIR = require('../shared/fair'), AV = require('../shared/avatars'), SUITS = require('../shared/suits');

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const MODES = ['versus', 'team', 'battle', 'teambattle', 'gunrace', 'cashrun', 'chase'];
const RIFTS = ['riftfall', 'riftsquad'], isRift = (r) => RIFTS.includes(r.mode), HUSH = 2500, BIG = 'gungrid', isBig = (r) => r.mode === BIG, LOBBY = [...RIFTS, BIG];      // HUSH: a leader who says nothing for this long can be replaced
const ROOM_TTL = 2 * 3600;
const QUICK = ['versus', 'gunrace', 'battle'];             // what strangers can play
const SEEN = 10000;                                       // nobody has asked for this long: they stopped looking

function cleanName(s) {
  const n = String(s || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12);
  return n || 'RIFTBORN';
}
const cleanCar = (s) => String(s || 'concept').replace(/[^\w-]/g, '').slice(0, 24) || 'concept';
const cleanRep = (n) => Number.isFinite(n) ? Math.max(40, Math.min(100, Math.round(n))) : undefined;   // shown to friends only, never trusted
const cleanScore = (n) => Math.max(0, Math.min(100000, Math.round(Number(n)) || 0));
const cleanMode = (m, quick) => MODES.includes(m) || quick && LOBBY.includes(m) ? m : 'versus';
const cleanMap = (m) => Math.max(0, Math.min(20, m | 0));
const cleanV = (v) => Math.max(1, Math.min(999, v | 0));                       // games from before there was a number are version 1
const sameRoads = (r, v) => { if ((r.v || 1) !== cleanV(v)) throw err(409, (r.v || 1) > cleanV(v) ? 'The tracks are new since your version. Update the game to join this match.' : 'This match runs on an older version of the game. Your friend has to update first.'); };
const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
// People on one WiFi or hotspot reach us from the same public address (IPv6: the same /64).
const netOf = (ip) => { const s = String(ip || '').toLowerCase().replace(/^::ffff:(?=\d+\.)/, ''); if (!s.includes(':')) return s; const [a, b] = s.split('::'), h = a ? a.split(':') : [], t = b ? b.split(':') : []; if (b !== undefined) while (h.length + t.length < 8) h.push('0'); return h.concat(t).slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':'); };
const nearKey = (ip) => 'near:' + crypto.createHash('sha256').update(netOf(ip)).digest('hex').slice(0, 24);
const err = (status, msg) => Object.assign(new Error(msg), { status });
const home = (r, p) => r.race && r.race.times[p.id] != null ? 1 : 0;
const numbers = (a, most) => Array.isArray(a) && a.length <= most && a.every((n) => Number.isFinite(n));
const racing = (room) => !!(room.race && !room.race.over);

/** Room records. Every change is one atomic update, so any instance can make it. Each raises room.ver. */
class Rooms {
  constructor({ store = new MemoryStore(), maxPlayers = 4, startDelayMs = 4000, cityMs = 3500, raceGraceMs = 15000, lobbyGraceMs = 90000, partyGraceMs = 600000, gridMs = 7000, fillMs = 10000, moreMs = 5000, now = () => Date.now(), roll = Math.random } = {}) {
    Object.assign(this, { store, maxPlayers, startDelayMs, cityMs, raceGraceMs, lobbyGraceMs, partyGraceMs, gridMs, fillMs, moreMs, now, roll });
  }
  /** r.party: 1 while a squad waits for its friends, then the ids of the ones who set out together. */
  cap(r) { return isBig(r) ? FAIR.GRID.max : r.party === 1 ? 4 : isRift(r) ? FAIR.RIFT.max - (r.party ? 4 - r.party.filter((id) => r.players.some((x) => x.id === id)).length : 0) : this.maxPlayers; }
  code(n = 6) { let c = ''; for (const x of crypto.randomBytes(n)) c += CHARS[x % CHARS.length]; return c; }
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
  seat(p) { return { id: p.id, key: p.key, dev: p.dev, fid: p.fid, sid: p.sid, inst: p.inst, name: p.name, car: p.car, av: p.av, lk: p.lk, rep: p.rep, lv: p.fair ? p.fair.lvl : undefined, at: p.fair ? p.fair.at : undefined, md: p.fair ? p.fair.modes : undefined, up: p.fair && p.fair.up || undefined, off: 0 }; }
  async create(p, { mode, map, v, party }, quick) {
    for (let k = 0; k < 8; k++) {
      const code = this.code(party && !quick ? 10 : 6); let taken = false;
      const room = await this.store.upsert(this.key(code), ROOM_TTL, (r) => {
        taken = !!r; if (r) return r;
        return { code, ver: 1, v: cleanV(v), mode: party && !quick ? 'riftsquad' : cleanMode(mode, quick), party: party && !quick ? 1 : undefined, map: cleanMap(map), players: [this.seat(p)], host: p.id, race: null, round: 0, quick: quick ? { since: this.now(), at: p.fair.at, go: quick && LOBBY.includes(mode) ? (mode === BIG ? FAIR.lines : FAIR.leaves)(1, this.now(), this.now()) : 0, modes: p.fair.modes, race: cleanMap(quick.map), arena: cleanMap(quick.arena) } : undefined };
      });
      if (!taken) return room;
    }
    throw err(503, 'Too many matches right now. Try again soon.');
  }
  async join(p, code, v, quick) {
    const { room } = await this.change(code, (r, out) => {
      this.drop(r, out, (x) => this.expired(r, x));
      if (!r.players.length) return;
      if (r.players.some((x) => x.id === p.id)) return;
      if (!quick && isRift(r)) {
        if (r.party !== 1) throw err(409, 'That squad has already left. Ask for a new link.'); if (cleanV(v) < 500) throw err(409, 'That code is for a Riftfall squad. Open the link instead.');
        if (p.dev && (r.out || []).includes(p.dev)) throw err(403, 'You were removed from that squad.'); if (r.players.length >= 4) throw err(409, 'That squad is full.');
      }
      sameRoads(r, v); if (quick && (!r.quick || r.round || (r.quick.go && r.quick.go - this.now() < 700))) throw err(409, 'That match has started.');
      if (quick && !this.settleMode(r, p.fair.modes)) throw err(409, 'That match is something else.');
      if (r.players.length >= this.cap(r)) throw err(409, 'That match is full.');
      if (racing(r)) throw err(409, 'That match is racing. Join when the race ends.');
      r.players.push(this.seat(p)); if (r.quick) r.quick.last = this.now(); this.fill(r);
    });
    if (!room) throw err(404, cleanV(v) >= 500 ? 'That squad is closed. Ask for a new link.' : 'No match with that code. Check it and try again.');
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
  expired(r, x) { return !!x.off && this.now() - x.off > (racing(r) ? this.raceGraceMs : r.party === 1 ? this.partyGraceMs : this.lobbyGraceMs); }
  drop(r, out, test) {
    out.left = r.players.filter(test).map((x) => x.id);
    if (!out.left.length) return;
    r.players = r.players.filter((x) => !out.left.includes(x.id));
    if (!r.players.length) return;
    this.fill(r);
    if (!r.players.some((x) => x.id === r.host)) r.host = (r.players.find((x) => !x.off) || r.players[0]).id;
    if (r.race && r.race.seats) out.lead = r.host;
    this.settle(r, out);           // the one who left may have been the last car still running
  }
  leave(code, id, sid) { return this.change(code, (r, out) => this.drop(r, out, (x) => x.id === id && x.sid === sid)); }
  expire(code) { return this.change(code, (r, out) => this.drop(r, out, (x) => this.expired(r, x))); }
  /** Mark connections lost: [[id, sid]]. A seat already taken over by a newer connection is left alone. */
  away(code, list) {
    return this.change(code, (r, out) => {
      for (const [id, sid] of list) { const x = r.players.find((q) => q.id === id && q.sid === sid); if (x && !x.off) { x.off = this.now(); out.away = true; } }
      if (r.race && r.race.seats && r.players.some((x) => x.id === r.host && x.off)) this.lead(r);        // Riftfall cannot wait for its leader
    });
  }
  /** Somebody else leads the match: the first one who is still there. */
  /** (In Gun Race 20 somebody still on the road, if there is one: a phone that shows its result no longer drives the rivals.) */
  lead(r, id) { const x = id ? r.players.find((q) => q.id === id) : r.players.filter((q) => !q.off && q.id !== r.host).sort((a, b) => home(r, a) - home(r, b))[0]; if (x) r.host = x.id; return !!x; }
  /** Riftfall: `id` takes the lead (or, with no id, the leader gives it away). Only while `from` is still the leader. */
  handOver(code, from, id) { return this.change(code, (r, out) => { if (r.race && r.race.seats && r.host === from && from !== id && this.lead(r, id)) out.ok = true; }); }
  edit(code, p, m) {
    return this.change(code, (r, out) => {
      const x = r.players.find((q) => q.id === p.id); if (!x) return;
      if (m.name != null) { x.name = p.name; x.av = p.av; x.lk = p.lk; x.fid = p.fid; x.rep = p.rep; out.ok = true; }
      if (m.car != null) { x.car = p.car; out.ok = true; }
      if (r.host === p.id && !racing(r) && !r.quick) {
        if (MODES.includes(m.mode)) { r.mode = m.mode; out.ok = true; }
        if (m.map != null) { r.map = cleanMap(m.map); out.ok = true; }
        if (m.runner != null && r.players.some((q) => q.id === m.runner)) { r.runner = m.runner; out.ok = true; }
      }
    });
  }
  /** The host opens the room to their own network, or closes it again. */
  async setNear(p, code, ip, on) {
    const key = nearKey(ip);
    const c = await this.change(code, (r, out) => { if (r.host !== p.id || r.quick) throw err(403, 'Only the host can do that.'); r.near = on ? key : null; out.ok = true; });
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
      if (r.host !== p.id || r.quick) throw err(403, 'Only the host can start.');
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
  // ---- a squad of friends in Riftfall ------------------------------------------------------------------
  /** The host sends somebody away for good. */
  kick(p, code, id) {
    return this.change(code, (r, out) => {
      if (r.host !== p.id || r.party !== 1) throw err(403, 'Only the host can do that.'); const x = r.players.find((q) => q.id === id); if (!x || id === p.id) return;
      if (x.dev) r.out = [...(r.out || []), x.dev].slice(-20); this.drop(r, out, (q) => q === x);
    });
  }
  /** The squad sets out: from now on this is a public lobby that strangers find, with the friends together in the first four places. */
  async setOut(p, code, race) {
    const c = await this.change(code, (r, out) => {
      if (r.host !== p.id || r.party !== 1) throw err(403, 'Only the host can start.'); r.players = r.players.filter((x) => !x.off || x.id === p.id); r.party = r.players.map((x) => x.id); const now = this.now();
      r.quick = { since: now, at: 1, go: this.leaves(r.players.length, now), modes: ['riftsquad'], race: cleanMap(race), arena: 0 }; out.ok = true;
    });
    if (c.room) await this.waiting(c.room.v, c.room); return c;
  }
  /** The host of a squad would rather not wait for more players. Everybody still gets the time to build the island. */
  hurry(p, code) { return this.change(code, (r, out) => { const q = r.quick; if (!q || r.round || q.fast || !Array.isArray(r.party) || r.host !== p.id) return; q.fast = true; q.go = Math.min(q.go, Math.max(this.now() + 3000, q.since + 12000)); out.ok = true; }); }
  /** Who sits where in a match of Riftfall. A place a squad of friends left open stays empty: the games put a rival of their own there. */
  places(r) { const mates = Array.isArray(r.party) ? r.players.filter((x) => r.party.includes(x.id)) : []; if (!mates.length) return r.players; return [...mates, ...Array(4 - mates.length).fill(null), ...r.players.filter((x) => !mates.includes(x))]; }
  // ---- strangers -------------------------------------------------------------------------------------
  /** A public match counts down once two are in it, waits a little more for each one who still comes, and stops when all but one have left. */
  leaves(n, since, last) { return FAIR.leaves(n, since, last || since); }
  fill(r) {
    const q = r.quick; if (!q || r.round || q.fast) return; if (isBig(r)) { q.go = FAIR.lines(r.players.length, q.since, q.last || q.since); return; } if (isRift(r)) { q.go = this.leaves(r.players.length, q.since, q.last); return; } if (r.players.length === 1) q.modes = r.players[0].md || [r.mode]; const n = r.players.length, now = this.now(); q.at = r.players.reduce((a, x) => a + (x.at || 1), 0) / n;
    if (n < 2) q.go = 0; else if (n >= this.maxPlayers) q.go = Math.min(q.go || Infinity, now + this.moreMs); else q.go = Math.max(q.go, now + (q.go ? this.moreMs : this.fillMs));
  }
  /** Somebody new wants to play one of `want`: false when that is not what this match can be. The first one to join decides it, by lot among what both like. */
  settleMode(r, want) {
    const q = r.quick, both = q.modes.filter((m) => want.includes(m)); if (!both.length) return false;
    r.mode = both[Math.min(both.length - 1, Math.floor(this.roll() * both.length))]; q.modes = [r.mode]; r.map = r.mode === 'battle' ? q.arena : q.race; return true;
  }
  /** Who is waiting. room: the caller's own, which goes on the list or stays on it; gone: codes to take off. */
  async waiting(v, room, gone = []) {
    const now = this.now(), k = 'looking:' + cleanV(v), put = room ? { [room.code]: { code: room.code, md: room.quick.modes, at: room.quick.at, since: room.quick.since, seen: now, n: room.players.length } } : {};
    const all = Object.values(await this.store.board(k, 300, { put, drop: gone })), old = all.filter((e) => now - e.seen >= SEEN).map((e) => e.code); if (old.length) await this.store.board(k, 300, { drop: old });
    return all.filter((e) => now - e.seen < SEEN).sort((a, b) => a.seen - b.seen).slice(-300);
  }
  /** Looks for a public match. p.fair: {at: the level to look for, modes: what they would play}. room: the public room p sits in, if any. Resolves to a room to be in, or null to stay.
      Somebody alone moves over to a match that already has two, or to somebody who has waited longer than they have,
      never the other way round, so two people cannot pass each other. */
  async find(p, m, room) {
    const now = this.now(), want = p.fair.modes; if (room && (!room.quick || room.round)) return null;
    if (room && room.players.length > 1 && (room.players.find((x) => !x.off) || p).id !== p.id) return null;      // one of them keeps the match on the list for all
    const L = await this.waiting(m.v, room); if (room && room.players.length > 1) return null; const rift = LOBBY.includes(want[0]), most = want[0] === BIG ? FAIR.GRID.max : rift ? FAIR.RIFT.max : this.maxPlayers;
    const near = L.filter((e) => e.n < most && e.md.some((x) => want.includes(x)) && !(room && e.code === room.code) && (!room || e.n > 1 || e.since < room.quick.since || (e.since === room.quick.since && e.code < room.code)) && (rift || Math.abs(e.at - p.fair.at) <= FAIR.reach((now - e.since) / 1000)))
      .sort((a, b) => rift ? b.n - a.n || a.since - b.since : Math.abs(a.at - p.fair.at) - Math.abs(b.at - p.fair.at)), gone = [];
    for (const e of near.slice(0, 5)) try { const got = await this.join(p, e.code, m.v, true); await this.waiting(m.v, got, room ? [room.code] : []); return got; } catch (x) { if (!x.status) throw x; gone.push(e.code); }
    if (room) { if (gone.length) await this.waiting(m.v, room, gone); return null; }
    const mine = await this.create(p, { mode: want[0], map: want[0] === 'battle' ? m.arena : m.map, v: m.v }, m); await this.waiting(m.v, mine, gone); return mine;
  }
  /** The countdown of a public match has run out: any player's game may say so. out.on: the race starts; out.ok: somebody was lost, back to looking. */
  go(code) {
    return this.change(code, (r, out) => {
      const q = r.quick; if (!q || r.round || !q.go || this.now() < q.go - 400) return; const here = r.players.filter((x) => !x.off);
      if (here.length < 2 && !(here.length && (isRift(r) || isBig(r)))) { if (here.length) { out.left = r.players.filter((x) => x.off).map((x) => x.id); r.players = here; r.host = here[0].id; this.fill(r); out.ok = true; } return; }
      r.players = here; if (!here.some((x) => x.id === r.host)) r.host = here[0].id; r.round = 1; r.race = { at: this.now() + this.startDelayMs + (isBig(r) ? this.gridMs : 0), times: {}, over: false }; out.on = true;
      if (isRift(r) || isBig(r)) Object.assign(r.race, { seats: this.places(r).map((x) => x && x.id), cars: this.places(r).map((x) => !x ? null : x.lk ? [x.name, x.car, x.av || 0, x.lk] : x.av ? [x.name, x.car, x.av] : [x.name, x.car]), seed: Math.floor(this.roll() * 1e9), way: this.roll() });      // everybody builds the same match from these
    });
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
    return { code: r.code, v: r.v || 1, mode: r.mode, map: r.map, host: r.host, round: r.round, racing: racing(r), party: r.party === 1 ? true : r.party, near: !!r.near, runner: r.mode === 'chase' ? this.runner(r) : undefined, quick: r.quick ? { go: r.quick.go, since: r.quick.since, modes: r.quick.modes } : undefined,
      players: r.players.map((x) => ({ id: x.id, name: x.name, car: x.car, av: x.av, rep: x.rep, lv: x.lv, up: x.up, fid: r.party === 1 ? x.fid : undefined, lk: r.party === 1 ? x.lk : undefined, off: x.off ? true : undefined })) };
  }
}

const FLOCK = 100;            // ms between the positions of a full grid
const BUNDLE = 45;            // ms that messages to another instance wait for each other
const BEAT = 5000;            // how often an instance looks after the rooms it has players in
const SILENT = 20000;         // no word from another instance's player for this long: their instance is gone

function attachMatches(server, { store = new MemoryStore(), log = console, metrics, rooms = new Rooms({ store }), maxCreatePerMin = 6, maxCreatePerHour = 5000, maxFindPerMin = 240, maxJoinPerMin = 120, maxSocketMs = 0, trustProxy = 1 } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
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
    if (b.all) { for (const x of b.all) deliver(h, x); return; }
    const now = Date.now(); if (b.only) { const s = JSON.stringify(b.ms[0]), away = b.ms[0].t === 'kicked'; for (const id of b.only) { const c = h.conns.get(id); if (!c) continue; raw(c.ws, s); if (away) { h.conns.delete(id); c.hub = null; release(h); } } return; }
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
    if (b.from) h.heard.set(b.from, now); if (b.said) h.said = [b.said, now];
  }
  const elsewhere = (h) => !!h.room && h.room.players.some((x) => x.inst !== inst);
  // What the players here say to a leader on another instance goes there in bundles: a hundred phones talk ten times a second.
  function bundle(h, b) { if (!h.bag) { h.bag = []; h.bagT = setTimeout(() => ship(h), BUNDLE); } h.bag.push(b); }
  function ship(h) { if (!h.bag) return; const all = h.bag; h.bag = null; clearTimeout(h.bagT); return quietly(store.publish('match:' + h.code, all.length > 1 ? { i: inst, all } : { i: inst, ...all[0] })); }
  /** Tell the room, here and on other instances. */
  function tell(h, ms, { room, except, only, said, soon } = {}) {
    const b = { i: inst, x: except, ms, room, only, said };
    const others = room ? (h.room && elsewhere(h)) || room.players.some((x) => x.inst !== inst) : elsewhere(h);
    deliver(h, b);
    if (!others || only && !room && only.every((id) => h.conns.has(id) && h.room && h.room.players.some((x) => x.id === id && x.inst === inst))) return;      // everybody it is for is here
    if (soon) return bundle(h, { ms, only }); ship(h); return quietly(store.publish('match:' + h.code, b));
  }
  /** A full grid: twenty phones each telling nineteen others would be thousands of messages a second, so the cars of this instance go out together. */
  function flock(h, p, m) {
    const host = h.room.host === p.id; if (!numbers(m.d, 10)) return; if (!h.cars) h.cars = new Map(); h.cars.set(p.id, m.d);
    if (host && Array.isArray(m.ai) && m.ai.length <= FAIR.GRID.max && m.ai.every((a) => numbers(a, 10))) h.ai = m.ai;
    if (!h.carsT) h.carsT = setTimeout(() => { h.carsT = null; const l = [...h.cars], ai = h.ai; h.cars.clear(); h.ai = null; if (hubs.get(h.code) === h && h.room) tell(h, [{ t: 'S', l, ai: ai || undefined }], { said: ai ? h.room.host : undefined }); }, FLOCK);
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
    if (String(req.url).split('?')[0] !== '/race') return;
    wss.handleUpgrade(req, socket, head, (ws) => session(ws, req));
  });

  // ---- one connection ----------------------------------------------------------------------
  function session(ws, req) {
    const ip = ipOf(req, trustProxy);
    const rnd = (n) => crypto.randomBytes(n).toString('hex');
    const p = { id: rnd(4), key: rnd(12), sid: rnd(6), inst, name: 'RIFTBORN', car: 'concept', ws, hub: null };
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
          p.name = cleanName(m.name); p.car = cleanCar(m.car); p.av = AV.clean(m.av); p.lk = SUITS.look(m.lk); if (typeof m.dev === 'string') p.dev = m.dev.replace(/[^\w]/g, '').slice(0, 24); if (typeof m.fid === 'string') p.fid = m.fid.replace(/[^A-Z0-9]/g, '').slice(0, 8); if (m.rep != null) p.rep = cleanRep(m.rep); send({ t: 'hello', id: p.id, key: p.key });
          if (h) await announce(h, await rooms.edit(h.code, p, { name: 1, car: 1 }));
          break;
        }
        case 'create': {
          if (await store.incr('rl:match:' + ip, 60) > maxCreatePerMin) throw err(429, 'Too many matches created. Wait a minute.');
          if (await store.incr('rl:matches', 3600) > maxCreatePerHour) throw err(429, 'Too many matches right now. Try again soon.');
          await exit(); p.fair = null;
          const room = await rooms.create(p, m), n = await hubFor(room.code); enter(n);
          metrics && metrics.inc('match_rooms_created', { mode: room.mode });
          tell(n, [roomMsg(room)], { room }); break;
        }
        case 'join': {
          const code = cleanCode(m.code); if (h && h.code === code) { send(roomMsg(h.room)); break; }
          if (await store.incr('rl:join:' + ip, 60) > maxJoinPerMin) throw err(429, 'Too many tries. Wait a minute.');
          if (!code) throw err(404, 'No match with that code. Check it and try again.'); p.fair = null;
          const n = await hubFor(code);                  // listen first, so nothing said after we join is missed
          try {
            const seat = await rooms.join(p, code, m.v);
            await exit(); enter(n);
            metrics && metrics.inc('match_joins');
            await tell(n, [roomMsg(seat)], { room: seat });
          } catch (e) { if (p.hub !== n) release(n); throw e; }
          break;
        }
        case 'find': {
          if (await store.incr('rl:find:' + ip, 60) > maxFindPerMin) throw err(429, 'Too many searches from your network. Wait a minute.');
          const q = h && h.room && h.room.quick ? h.room : null, now = q && !q.round ? q : null; if (q && racing(q)) break;      // sent just before the race began
          if (!now || !p.fair) { const rift = Array.isArray(m.modes) && LOBBY.find((x) => m.modes[0] === x), modes = rift ? [rift] : QUICK.filter((x) => Array.isArray(m.modes) && m.modes.includes(x)); if (!modes.length) modes.push('versus'); const r = FAIR.rate(m.me, !modes.includes('versus')); p.fair = Object.assign(FAIR.seek(r, rooms.roll()), { lvl: r.lvl, modes }); if (h && !now) await exit(); }
          const room = await rooms.find(p, m, now); if (!room) break;
          const n = await hubFor(room.code); await exit(); enter(n); const seen = await rooms.get(room.code) || room;      // somebody may have joined before we listened
          metrics && metrics.inc(room.players.length > 1 ? 'match_quick_met' : 'match_quick_waiting', { mode: room.mode });
          await tell(n, [roomMsg(seen)], { room: seen }); break;
        }
        case 'go': { if (!h) break; if (m.now) { const c = await rooms.hurry(p, h.code); if (c.out.ok) await announce(h, c); break; } const c = await rooms.go(h.code); if (c.out.on) { metrics && metrics.inc('match_races', { mode: c.room.mode, players: c.room.players.length }); await tell(h, [startMsg(c.room)], { room: c.room }); } else if (c.out.ok) await announce(h, c); break; }
        case 'resume': {
          const code = cleanCode(m.code), no = () => send({ t: 'resumed', ok: false });
          if (h || !code || !/^[0-9a-f]{8}$/.test(m.id) || typeof m.key !== 'string') { no(); break; }
          const was = [p.id, p.key]; p.id = m.id; p.key = m.key;
          const n = await hubFor(code);
          const got = await rooms.resume(p, code).catch((e) => { release(n); throw e; });
          if (!got) { [p.id, p.key] = was; release(n); no(); break; }
          const room = got.room, seat = room.players.find((x) => x.id === p.id), old = n.conns.get(p.id);
          p.name = seat.name; p.car = seat.car; p.av = seat.av; p.lk = seat.lk; p.rep = seat.rep; enter(n);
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
          if (h.room && h.room.party) { await announce(h, await rooms.setOut(p, h.code, m.map)); break; }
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
        case 'kick': if (h) { const id = String(m.id || ''), c = await rooms.kick(p, h.code, id); if (!(c.out.left || []).includes(id)) break; await tell(h, [{ t: 'kicked' }], { only: [id] }); await announce(h, c); } break;
        case 'near': if (h) { const c = await rooms.setNear(p, h.code, ip, !!m.on); if (c.out.ok) await announce(h, c); } break;
        case 'nearby': send({ t: 'nearby', list: await rooms.nearby(ip) }); break;
        case 'pass': if (h && h.room && h.room.host === p.id) { const c = await rooms.handOver(h.code, p.id); if (c.out.ok) await announce(h, c); } break;
        case 'quiet': {
          const r = h && h.room; if (!r || !r.race || !r.race.seats || r.host === p.id) break; const last = Math.max(r.race.at, h.said && h.said[0] === r.host ? h.said[1] : 0, h.took || 0); if (Date.now() - last < HUSH) break;
          h.took = Date.now(); const c = await rooms.handOver(h.code, r.host, p.id); if (c.out.ok) await announce(h, c); break;
        }
        case 'leave': p.fair = null; await exit(); send({ t: 'room', room: null }); break;
      }
    }
    const startMsg = (room) => ({ t: 'start', at: room.race.at, now: Date.now(), round: room.round, runner: room.race.runner, seats: room.race.seats, cars: room.race.cars, seed: room.race.seed, way: room.race.way, room: rooms.view(room) });

    // Nothing a player sends may stop the server: an error here would otherwise end the process and every match in it.
    ws.on('message', (buf) => { try { receive(buf); } catch (e) { log.error('[match] bad message:', e.message); } });
    function receive(buf) {
      // Token bucket: about 30 messages a second, bursts of 40.
      const now = Date.now(), fast = p.hub && p.hub.room && p.hub.room.race && p.hub.room.race.seats ? .05 : .03; budget = Math.min(40, budget + (now - last) * fast); last = now;      // a voice needs a few more
      if (budget < 1) return; budget--;
      let m; try { m = JSON.parse(buf); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      // The fast path never waits on the store: positions and events go straight out.
      const h = mine() ? p.hub : null, r = h && h.room;
      if (m.t === 'ping') return send({ t: 'pong', c: m.c, s: now });
      if (m.t === 's' && r && isBig(r)) { if (r.race) flock(h, p, m); return; }
      if (m.t === 'e' && r && isBig(r) && m.d && m.d.to != null) { if (r.race && typeof m.d.to === 'string') tell(h, [{ t: 'e', id: p.id, d: m.d }], { only: [/^b\d+$/.test(m.d.to) ? r.host : m.d.to], soon: true }); return; }
      if (m.t === 's') { if (r && r.race) tell(h, [{ t: 's', id: p.id, d: m.d, ai: r.host === p.id ? m.ai : undefined }], { except: p.id }); return; }
      if (m.t === 'e') { if (r && racing(r) && m.d && typeof m.d === 'object') tell(h, [{ t: 'e', id: p.id, d: m.d }], { except: p.id }); return; }
      if (m.t === 'r' || m.t === 'q') {                                // Riftfall
        const T = r && r.race && r.race.seats; if (!T || !m.d || typeof m.d !== 'object') return; const i = T.indexOf(p.id); if (i < 0) return;
        if (m.t === 'q') { if (r.mode !== 'riftsquad') return; const k = i >> 2, only = T.filter((id, j) => id && id !== p.id && j >> 2 === k); if (only.length) tell(h, [{ t: 'q', id: p.id, d: m.d }], { only }); return; }
        if (r.host === p.id) { h.said = [p.id, now]; tell(h, [{ t: 'r', id: p.id, d: m.d, lead: 1 }], { except: p.id, said: p.id }); } else tell(h, [{ t: 'r', id: p.id, d: m.d }], { only: [r.host], soon: true }); return;
      }
      // Everything else changes the room: one at a time, in the order it was sent.
      if (waiting >= 40) return; waiting++;
      queue = queue.then(() => control(m)).catch((e) => {
        if (!e.status) log.error('[match]', e);
        send({ t: 'error', error: e.status ? e.message : 'Something went wrong.' });
      }).finally(() => { waiting--; });
    }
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

module.exports = { attachMatches, Rooms, cleanName, netOf, CHARS, QUICK, RIFTS };
