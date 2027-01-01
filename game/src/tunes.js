// What the lobby sounds like, and the warning of the zone. The music is several pieces, shuffled (SONGS); the clicks are small
// mechanical ones (tools/sounds.py). The lobby has a sound of its own, apart from the one of the races: that one sleeps in the menu.
// Exposes window.TUNES {vol, set(0..100), click(kind), win(shout), playing} and window.ALARM {zone(e, match, view), tick(match, view, dt), stop()}.
(() => {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC || typeof ASSETS === 'undefined') return;
  // The pieces: how many of them go into the bag (the more, the oftener it is heard), where it begins and how long it plays. One that is not in the build is left out.
  const SONGS = { theme: { n: 1, from: .25, long: 72 }, theme2: { n: 2, from: .03, long: 89.5 }, theme3: { n: 2, from: .5, long: 54.6 }, theme4: { n: 2, from: .5, long: 53.33, buy: 1 } }, OVER = 2.5, FULL = .5;
  let C = null, out = null, music = null, tune = null, next = null, asked = false, bag = [], was = '',  woken = false, idle = 0, said = 0, vol = 70; const clicks = {};
  try { const n = parseInt(localStorage.getItem('apex-music'), 10); if (n >= 0 && n <= 100) vol = n; } catch (e) {}
  const heard = (what, o) => { if (what === 'finish' && o && o.won) win(); };
  const quiet = () => typeof muted !== 'undefined' && muted, shown = (e) => !!e && e.style.display !== 'none' && e.getClientRects().length > 0, menu = () => shown(document.getElementById('m')) || typeof GU !== 'undefined' && shown(GU);
  const lobby = () => !document.hidden && menu() && !(typeof run !== 'undefined' && run) && !(window.RIFTFALL && RIFTFALL.on);
  function wake() {
    woken = true; if (!C) { try { C = new AC({ sampleRate: 32000 }); } catch (e) { try { C = new AC(); } catch (q) { return; } } out = C.createGain(); out.connect(C.destination); music = C.createGain(); music.gain.value = 0; music.connect(out); load(); } if (C.state !== 'running') { const p = C.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  const decode = (b) => new Promise((ok, no) => { const p = C.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(() => {}); });
  /** The clicks out of sounds.bin: length, names, then the recordings. */
  function load() { ASSETS.get('sounds').then((b) => { const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const k of ['tap', 'page', 'back', 'pick', 'deny', 'go', 'win', 'won']) for (const [at, len] of H[k] || []) decode(b.slice(4 + n + at, 4 + n + at + len)).then((q) => { clicks[k] = q; }, () => {}); }).catch(() => {}); }
  const LOUD = { tap: .5, page: .5, back: .5, pick: .6, deny: .5, go: .85, win: .9, won: .75 };
  function click(k = 'tap') { const now = performance.now(); if (now - said < 70 || quiet()) return; said = now; if (!C) return; idle = 0; if (C.state !== 'running') C.resume(); const b = clicks[k] || clicks.tap; if (!b) return; const s = C.createBufferSource(), g = C.createGain(); s.buffer = b; s.playbackRate.value = k === 'go' ? 1 : .97 + Math.random() * .06; g.gain.value = LOUD[k] || .5; s.connect(g); g.connect(out); s.start(); }
  /** A match is won, whatever kind it was: the brass, and on its second hit the squad shouts "Riftborn!". shout false: the brass alone, where the radio speaks. */
  let cheered = -1e9; function win(shout = true) {
    const now = performance.now(), b = clicks[shout ? 'win' : 'won']; if (now - cheered < 6000 || quiet() || !C || !b) return false; cheered = now; idle = -6; const go = () => { const s = C.createBufferSource(), g = C.createGain(); s.buffer = b; g.gain.value = LOUD[shout ? 'win' : 'won']; s.connect(g); g.connect(out); s.start(); };
    if (C.state === 'running') go(); else { const p = C.resume(); if (p && p.then) p.then(go, () => {}); else go(); } return true;
  }
  /** What a button is for, by what stands on it. */
  function kind(b) {
    const t = (b.textContent || '').trim(), l = b.getAttribute('aria-label') || ''; if (b.disabled) return 'deny'; if (/^(start|play|go|deploy|find a match|find match|race|fight|enter|launch|ready)\b/i.test(t) && t.length < 26) return 'go';
    if (b.closest('[data-nav]')) return 'page'; if (/^(×|✕|✖|‹|←|back|close|done|cancel|not now|later|no)\b/i.test(t) || /^(×|✕|✖|‹|←)$/.test(t) || /^(close|back)/i.test(l)) return 'back'; if (/^(equip|select|buy|claim|open|use|fit|wear|unlock|upgrade|spin|invite|get)\b/i.test(t)) return 'pick'; return 'tap';
  }
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('button,[role=button],summary'); if (b && lobby()) click(kind(b)); }, true);
  window.UIFX = () => click('tap');
  const listen = () => window.MODES ? MODES.ears.push(heard) : setTimeout(listen, 200); listen();

  // ---- the music: there as long as the lobby is. A bag of pieces is emptied in any order before it is filled again, and the same one twice running only when nothing else is left in it; each goes over into the next.
  // got: the pieces bought in the Market; only: the one that is to play alone, '' for all of them in turn.
  const mine = (() => { try { const q = JSON.parse(localStorage.getItem('apex-songs') || '{}'); return { got: Array.isArray(q.got) ? q.got.filter((k) => SONGS[k]) : [], only: SONGS[q.only] ? q.only : '' }; } catch (e) { return { got: [], only: '' }; } })(), keep = () => { try { localStorage.setItem('apex-songs', JSON.stringify(mine)); } catch (e) {} };
  const there = (k) => !!SONGS[k] && (!ASSETS.has || ASSETS.has(k)), got = (k) => !SONGS[k].buy || mine.got.includes(k), songs = () => { const L = Object.keys(SONGS).filter((k) => there(k) && got(k)); return L.includes(mine.only) ? [mine.only] : L; };
  /** Plays this one next, and soon: to hear it before buying, or because it was just chosen. */
  function hear(k) { if (!there(k) || !C) return; if (tune && tune.k === k) return; asked = true; next = null; const p = ++turn; ASSETS.get(k).then((b) => decode(b.slice(0))).then((b) => { if (p !== turn) return; next = { k, b }; asked = false; was = k; if (tune) hurry(OVER); }, () => { if (p === turn) asked = false; }); }
  let turn = 0; function hurry(s = 8) { if (!tune) return; const t = C.currentTime; tune.end = t + s; tune.g.gain.cancelScheduledValues(t); tune.g.gain.setValueAtTime(1, t + s - OVER); tune.g.gain.linearRampToValueAtTime(0, t + s); }
  function only(k) { mine.only = k && there(k) && got(k) ? k : ''; bag = []; keep(); if (mine.only) hear(mine.only); }
  function give(k) { if (!SONGS[k] || mine.got.includes(k)) return; mine.got.push(k); bag = []; keep(); }
  function draw() { if (!bag.length) for (const k of songs()) for (let i = 0; i < SONGS[k].n; i++) bag.push(k); const L = bag.filter((k) => k !== was), from = L.length ? L : bag, k = from[Math.random() * from.length | 0]; if (k) { bag.splice(bag.indexOf(k), 1); was = k; } return k; }
  /** Fetches the piece that comes next; only that one and the one that plays are ever in memory. */
  function fetchNext() { if (next || asked) return; const k = draw(), p = ++turn; if (!k) return; asked = true; ASSETS.get(k).then((b) => decode(b.slice(0))).then((b) => { if (p !== turn) return; next = { k, b }; asked = false; }, () => setTimeout(() => { if (p === turn) asked = false; }, 5000)); }
  function play() {
    if (!C || C.state !== 'running') return; const now = C.currentTime; if (tune && tune.end - now > OVER) { if (tune.end - now < 20) fetchNext(); return; } if (!next) { fetchNext(); if (!tune || now < tune.end) return; tune = null; return; }
    const S = SONGS[next.k], s = C.createBufferSource(), g = C.createGain(), long = Math.min(S.long, next.b.duration - S.from), old = tune; s.buffer = next.b; s.connect(g); g.connect(music); g.gain.setValueAtTime(old ? 0 : 1, now); if (old) g.gain.linearRampToValueAtTime(1, now + OVER * .6);
    g.gain.setValueAtTime(1, now + long - OVER); g.gain.linearRampToValueAtTime(0, now + long); s.start(now, S.from, long); tune = { k: next.k, s, g, end: now + long }; next = null;
  }
  function stop() { if (!tune) return; try { tune.s.stop(); tune.g.disconnect(); } catch (e) {} tune = null; }
  /** The match is about to begin: the music ends now, and stays away until the lobby is back. */
  let held = 0; function hush() { held = performance.now(); look(); }
  function look() {
    if (!C || !woken) return; if (held && (window.RIFTFALL && RIFTFALL.on || performance.now() - held > 20000)) held = 0; const on = lobby() && !held && !quiet() && vol > 0; if (on) { idle = 0; if (C.state !== 'running') C.resume(); play(); } else idle += .25;
    music.gain.setTargetAtTime(on ? FULL * (vol / 100) ** 1.5 : 0, C.currentTime, on ? .9 : .35);
    // Away for good: a match needs the memory more than the lobby does.
    if (!on && idle > 3) { stop(); if (C.state === 'running') C.suspend(); if (idle > 12 && window.RIFTFALL && RIFTFALL.on) next = null; }
  }
  setInterval(look, 250); document.addEventListener('visibilitychange', () => { if (document.hidden && C) { if (C.state === 'running') C.suspend(); } else if (woken) look(); });
  window.TUNES = { hush, SONGS, songs, draw, click, win, kind, lobby, get vol() { return vol; }, set(n) { vol = Math.max(0, Math.min(100, Math.round(n))); try { localStorage.setItem('apex-music', vol); } catch (e) {} look(); }, get cheering() { return performance.now() - cheered < 6000; }, get loud() { return music ? music.gain.value : 0; }, get playing() { return !!tune; }, get song() { return tune ? tune.k : ''; }, get left() { return tune ? tune.end - C.currentTime : 0; }, hurry, there, got, hear, give, only, get alone() { return mine.only; }, get ready() { return !!(tune || next); }, get clicks() { return Object.keys(clicks); } };

  // ---- the zone: a siren over the whole land when it begins to close, a beat for the last ten seconds before, and one underfoot for whoever stands outside
  let left = 99, beat = 0; const own = (k, v, r) => { if (window.GUN) GUN.own(k, v, r); };
  window.ALARM = {
    zone(e, M, c) { if (!c) return; if (e.k === 'close') { own('siren', .6); own('wall', .8); left = 99; } else if (e.i > 0) own('wall', .55, 1.25); },
    tick(M, c, dt) {
      const Z = M && M.zone; if (!Z || Z.i < 0 || !c || M.over || c.state !== 'live') return; if (Z.still && Z.t <= 10) { const n = Math.ceil(Z.t); if (n !== left && n > 0) { left = n; own('pulse', n < 4 ? .8 : .5, n < 4 ? 1.25 : 1); } } else left = 99;
      if (!M.outside(c)) { beat = 0; return; } if ((beat -= dt) <= 0) { beat = c.hp < c.max * .4 ? .62 : .95; own('pulse', .95, .85); }
    },
    stop() { left = 99; beat = 0; },
  };
})();
