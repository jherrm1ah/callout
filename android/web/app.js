// Loaded first inside the Android app only (android/prepare.js puts it there). Gives the page what an app's web view
// lacks (a voice, sharing, saving pictures) and matches over WiFi with no internet: the host's phone runs the same
// match code as the server (server/match.js), and the native side only carries lines of text between phones.
// Exposes window.APEXAPP.
(() => {
  const N = window.ApexNative; if (!N) return;
  const SITE = '@SITE@';
  const socks = new Map(), seats = new Map(), voices = new Map(); let ids = 0;

  // ---- what a socket looks like to match.js on the page's side ------------------------------------------
  class Sock {
    constructor() { this.readyState = 0; this.id = ++ids; this.onopen = this.onclose = this.onmessage = this.onerror = null; }
    opened() { if (this.readyState !== 0) return; this.readyState = 1; if (this.onopen) this.onopen({}); }
    got(d) { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: d }); }
    gone(code) { if (this.readyState === 3) return; const early = this.readyState === 0; this.readyState = 3; socks.delete(this.id); if (early && this.onerror) this.onerror({}); if (this.onclose) this.onclose({ code }); }
  }
  /** To another phone. */
  class Far extends Sock {
    constructor(t) { super(); socks.set(this.id, this); N.connect(this.id, t.ip, t.port); }
    send(s) { if (this.readyState === 1) N.send(this.id, s); }
    close() { if (this.readyState === 3) return; if (this.readyState === 1) N.send(this.id, '{"t":"bye"}'); N.close(this.id); this.gone(1000); }
  }
  /** To the match running in this very page. */
  class Near extends Sock {
    constructor() { super(); this.seat = null; setTimeout(() => { if (this.readyState !== 0) return; this.seat = sit((s) => setTimeout(() => this.got(s), 0), (c) => this.gone(c)); this.opened(); }, 0); }
    send(s) { if (this.readyState === 1) { const q = this.seat; setTimeout(() => q.emit('message', s), 0); } }
    close() { if (this.readyState === 3) return; if (this.seat) this.seat.shut(1000); this.gone(1000); }
  }

  // ---- the match server, in this page --------------------------------------------------------------------
  let upgrade = null;
  function boot() {
    if (upgrade) return;
    const hex = (n) => ({ toString: () => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join(''), [Symbol.iterator]: () => crypto.getRandomValues(new Uint8Array(n))[Symbol.iterator]() });
    const mods = { ws: { WebSocketServer: class { handleUpgrade(req, s, head, cb) { cb(s); } } }, crypto: { randomBytes: hex } };
    const need = (f) => mods[f] || (mods[f] = (() => { const m = { exports: {} }; SRC[f](m, need); return m.exports; })());
    const { attachMatches } = need('./match'), { MemoryStore } = need('./store');
    attachMatches({ on: (ev, f) => { if (ev === 'upgrade') upgrade = f; } }, { store: new MemoryStore(), log: { error: (...a) => console.warn(...a) }, maxCreatePerMin: 1000 });
  }
  /** A new player at this phone's table: out(text) reaches them. */
  function sit(out, end) {
    boot(); const on = {}; const s = { OPEN: 1, readyState: 1, on: (e, f) => { on[e] = f; }, send: out, emit: (e, d) => { if (s.readyState === 1 && on[e]) on[e](d); }, close: (c) => { s.shut(c); end(c); }, shut: (c) => { if (s.readyState !== 1) return; s.readyState = 3; if (on.close) on.close(c); } };
    upgrade({ url: '/race', headers: {}, socket: {} }, s, null); return s;
  }

  // ---- news from the native side ---------------------------------------------------------------------------
  const found = new Map();
  function on(type, id, d) {
    const s = socks.get(id), q = seats.get(id);
    switch (type) {
      case 'open': if (s) s.opened(); break;
      case 'msg': if (s) s.got(d); break;
      case 'close': if (s) s.gone(1006); break;
      case 'join': seats.set(id, sit((t) => N.sendTo(id, t), () => { seats.delete(id); N.drop(id); })); break;
      case 'said': if (q) { if (d === '{"t":"bye"}') { seats.delete(id); q.shut(1000); } else q.emit('message', d); } break;
      case 'left': if (q) { seats.delete(id); q.shut(1006); } break;
      case 'found': try { const r = JSON.parse(d); found.set(r.ip + ':' + r.port, Object.assign(r, { at: Date.now() })); list(); } catch (e) {} break;
      case 'update': case 'update-none': case 'updating': case 'updated': case 'update-failed': if (APP.onUpdate) APP.onUpdate(type, id, d); break;
      case 'said-it': { const u = voices.get(id); if (u) { voices.delete(id); if (u.onend) u.onend({}); } break; }
      case 'voices': try { VO = JSON.parse(d); } catch (e) {} if (synth.onvoiceschanged) synth.onvoiceschanged({}); break;
    }
  }
  function list() {
    const now = Date.now(); for (const [k, r] of found) if (now - r.at > 7000) found.delete(k);
    const seen = new Set(); if (APP.onList) APP.onList([...found.values()].filter((r) => !seen.has(r.code) && seen.add(r.code)).filter((r) => !r.racing && r.n < 4).map(({ ip, port, code, name, mode, map, n }) => ({ ip, port, code: String(code), name: String(name).slice(0, 12), mode, map: map | 0, n: n | 0 })));
  }

  // ---- voice, sharing, pictures ------------------------------------------------------------------------------
  let VO = [];
  const synth = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => VO, addEventListener(e, f) { if (e === 'voiceschanged') this.onvoiceschanged = f; }, removeEventListener() {}, resume() {}, pause() {},
    speak(u) { const id = ++ids; voices.set(id, u); N.speak(id, String(u.text), u.voice ? u.voice.name : '', u.rate || 1, u.pitch == null ? 1 : u.pitch, u.volume == null ? 1 : u.volume); },
    cancel() { const l = [...voices.values()]; voices.clear(); N.hush(); for (const u of l) if (u.onend) u.onend({}); } };
  const put = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); } catch (e) {} };
  put(window, 'speechSynthesis', synth); put(window, 'SpeechSynthesisUtterance', function (t) { this.text = t || ''; this.rate = this.pitch = this.volume = 1; this.voice = null; });
  const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  put(navigator, 'canShare', () => true);
  put(navigator, 'share', async (o) => { const text = [o.text, o.url].filter(Boolean).join(' '); if (o.files && o.files[0]) N.picture(await b64(o.files[0]), text, true); else N.share(text); });
  put(navigator, 'clipboard', { writeText: async (t) => { N.copy(String(t)); } });

  const APP = window.APEXAPP = {
    site: SITE + '/', version: '@VERSION@', onUpdate: null, lan: true, target: null, onList: null, on,
    /** What match.js uses in place of new WebSocket(). */
    socket() { return !APP.lan ? new WebSocket(SITE.replace(/^http/, 'ws') + '/race') : APP.target ? new Far(APP.target) : new Near(); },
    /** The room changed: tell phones that look for one, or stop answering them. */
    room(r) { if (!APP.lan || APP.target) return N.unhost(); if (!r) return seats.size ? 0 : N.unhost(); const h = r.players.find((p) => p.id === r.host) || r.players[0]; N.host(JSON.stringify({ code: r.code, name: h.name, mode: r.mode, map: r.map, n: r.players.length, racing: r.racing })); },
    scan() { N.scan(); list(); },
    save: async (blob) => N.picture(await b64(blob), '', false),
    look() { N.look(SITE); }, update() { N.update(SITE); }, fine() { N.fine(); }, restart() { N.restart(); },
    /** Android's back button. True when the game used it. */
    back() { try { return !!polish.back(); } catch (e) { return false; } },
  };
  const SRC = { /*@SERVER@*/ };
})();
