// Police Chase: two laps of the city through traffic with patrol cars on your tail. A dispatcher keeps ringing you
// about a spike strip ahead and says which side is safe. Sometimes that is a lie. The strip lies flat, so by the time
// you see it, it is too late: listen, decide, pick a side. Every escape raises your wanted level.
(() => {
  if (!window.MODES || !window.highway || !window.callout || !window.LOOKS) return;
  const X = THREE, CO = window.callout, T = highway.kit, NAME = 'DISPATCH', MAP = 3, TRAFFIC = 16, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // The tell, like every rival has one: a lie comes with care for you.
  const TRUE_ = ['Spike strip coming up on your {s}. Keep {o}.', 'We have spikes across the {s} side. Use the {o}.', 'Driver, the {s} half of the road is closed ahead. Stay {o}.'];
  const LIE = ['Spike strip coming up on your {s}. For your own safety, keep {o}.', 'We have spikes across the {s} side. Use the {o}, for your own safety.', 'Driver, for your own safety, stay {o}. The {s} half is closed ahead.'];
  const st = (() => { try { const s = JSON.parse(load('apex-chase') || '{}'); return { level: clamp(s.level | 0, 1, 5), escapes: Math.max(0, s.escapes | 0) }; } catch (e) { return { level: 1, escapes: 0 }; } })();
  let M = null, cops = [], strips = [], siren = null;

  // ------------------------------------------------------------------ patrol cars
  let kitMesh = null;
  const CAR = 'brute';                          // a muscle car in police colours
  function build() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '900 56px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 128, 35);
    const h2 = document.createElement('canvas'); h2.width = h2.height = 64; const q = h2.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff90'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.fillRect(0, 0, 64, 64);
    kitMesh = { text: new X.MeshStandardMaterial({ map: new X.CanvasTexture(c), transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0x222222 }), base: new X.MeshStandardMaterial({ color: 0x0b0d10, roughness: .4 }), halo: new X.CanvasTexture(h2), spare: [] };
  }
  /** Find the skin of the car from outside: how far a ray from (x, y, z) along dir gets. */
  const probe = (g, from, dir) => { const r = new X.Raycaster(from, dir, 0, 6), h2 = r.intersectObject(g, true).filter((q) => q.object.isMesh && q.object.visible)[0]; return h2 ? h2.point : null; };
  function patrol() {
    if (!kitMesh) build(); const K = kitMesh; if (K.spare.length) { const o = K.spare.pop(); S.add(o.g); return o; }
    const b = { g: new X.Group(), ws: [], skin: null }, g = b.g; LOOKS.dress(b, CAR, LOOKS.clean({ car: CAR, Paint: 4, Finish: 0, Rims: 0, Tint: 1, Glow: 0, plate: 'POLICE' })); g.updateMatrixWorld(true);
    const add = (geo, m, px, py, pz, ry = 0) => { const o = new X.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.y = ry; g.add(o); return o; }, top = probe(g, new X.Vector3(.1, 4, -.35), new X.Vector3(0, -1, 0)), y = top ? top.y : 1.35;
    for (const s of [-1, 1]) { const w = probe(g, new X.Vector3(s * 3, .72, -.1), new X.Vector3(-s, 0, 0)); add(new X.PlaneGeometry(1.25, .31), K.text, s * ((w ? Math.abs(w.x) : .95) + .02), .72, -.1, s * Math.PI / 2); }
    add(new X.BoxGeometry(1.16, .05, .24), K.base, 0, y + .04, -.35); const bar = [-1, 1].map((s) => { const m = new X.MeshBasicMaterial({ color: 0 }); add(new X.BoxGeometry(.5, .1, .2), m, s * .3, y + .11, -.35); const h = new X.Sprite(new X.SpriteMaterial({ map: K.halo, color: s > 0 ? 0x2a5cff : 0xff2a1c, blending: X.AdditiveBlending, depthWrite: false, transparent: true })); h.position.set(s * .3, y + .16, -.35); h.scale.setScalar(2.2); g.add(h); return [m, h, s > 0 ? 0x4d7bff : 0xff4534]; });
    g.rotation.order = 'YXZ'; S.add(g); return { g, bar, ws: b.ws };
  }
  function place(c) {
    const p = L0 + c.p, i = wrap(p), j = wrap(p + 1), f = p - Math.floor(p), dx = D[i].x, dz = D[i].z;
    c.g.position.set(P[i].x + (P[j].x - P[i].x) * f + dz * c.off, P[i].y + (P[j].y - P[i].y) * f, P[i].z + (P[j].z - P[i].z) * f - dx * c.off); c.g.rotation.set(-Math.atan((P[j].y - P[i].y) * N / len), Math.atan2(dx, dz) + Math.atan2(c.vy, Math.max(8, c.v)), 0);
    const t = performance.now() / 85 + c.k * 3 | 0; c.bar.forEach(([m, h, col], s) => { const on = (t >> 2) % 2 === s && t % 2 === 0; m.color.setHex(on ? col : 0x120606); h.visible = on; });
  }
  function chase(dt, me, off, m) {
    const cars = T.cars; M.near = 1e9; let close = 0;
    for (const c of cops) {
      let gap = (me - c.p) * m; if (gap > 170) { c.p = me + (230 + c.k * 40) / m; c.v = 24; c.off = T.LANES[Math.random() * 4 | 0]; gap = (me - c.p) * m; }      // lost: another unit joins from ahead
      const i = wrap(L0 + c.p), bend = 1 - Math.min((1 - D[i].dot(D[wrap(i + 30)])) * .7, .32), ram = (time + c.k * 2.7) % 8 < 2.2, slot = ram ? 0 : 7 + c.k * 7;
      let want = gap < 0 ? Math.min(26, v) : Math.min(v + clamp((gap - slot) * .35, -6, 11), Math.max(48 + 2 * st.level, v + 5)) * bend, to = c.k === 0 ? off : clamp(off + (c.k % 2 ? 3 : -3), -8.6, 8.6); if (gap < -60) to = c.off;
      for (const o of cars) if (o.on) { const d = (o.p - c.p) * m; if (d > -3 && d < 30 && Math.abs(o.off - c.off) < 2.5) { const s = o.off > 5 ? -1 : o.off < -5 ? 1 : c.off >= o.off ? 1 : -1; to = o.off + s * 3; if (d < 9) want = Math.min(want, o.v); } }
      for (const o of cops) if (o !== c && Math.abs(o.p - c.p) * m < 5.5 && Math.abs(o.off - c.off) < 2.4) to += (c.k > o.k ? 1 : -1) * 2.4;
      c.v += clamp(want - c.v, -14 * dt, 10 * dt); c.p += c.v * dt / m; c.vy += clamp(clamp((clamp(to, -9, 9) - c.off) * 1.8, -4.5, 4.5) - c.vy, -14 * dt, 14 * dt); c.off += c.vy * dt; c.cool -= dt;
      gap = (me - c.p) * m; const side = off - c.off, d = Math.hypot(gap, side); M.near = Math.min(M.near, d); if (d < 12) close++;
      if (Math.abs(gap) < 4.55 && Math.abs(side) < 1.9) {
        if (Math.abs(side) > 1.1) { const s = Math.sign(side), w = wrap(idx); x += D[w].z * s * .12; z -= D[w].x * s * .12; c.off -= s * .12; } else if (gap > 0) { c.v = Math.min(c.v, v - 1); c.p = me - 4.6 / m; } else { v = Math.min(v, Math.max(0, c.v)); c.p = me + 4.6 / m; }
        if (c.cool < 0) { c.cool = 2; v *= .93; h += (Math.random() - .5) * .07; M.bust += .06; carT = performance.now(); shake = Math.max(shake, .35); try { if (snd) snd.thud(.7); } catch (e) {} MODES.say('Rammed', '', '#ff7a6a', 700); }
      }
      place(c); for (const w of c.ws) w.rotation.x += c.v * dt / .36;
    }
    M.bust = clamp(M.bust + (close && v < 23 ? .2 + .13 * close : -.06) * dt, 0, 1);
  }

  // ------------------------------------------------------------------ spike strips and the voice on the phone
  let steel = null;
  function lay(at) {
    const side = Math.random() < .5 ? 1 : -1, g = new X.Group(), i = wrap(L0 + at); if (!steel) steel = [new X.MeshStandardMaterial({ color: 0x15171b, roughness: .8 }), new X.MeshStandardMaterial({ color: 0xb9bec6, metalness: .8, roughness: .3 }), new X.BoxGeometry(9.6, .035, .62), new X.ConeGeometry(.035, .13, 5)];
    const b = new X.Mesh(steel[2], steel[0]); b.position.y = .06; g.add(b); const n = new X.InstancedMesh(steel[3], steel[1], 90), o = new X.Object3D(); for (let k = 0; k < 90; k++) { o.position.set(-4.7 + (k % 45) * .2136, .13, k < 45 ? -.14 : .14); o.updateMatrix(); n.setMatrixAt(k, o.matrix); } g.add(n);
    g.position.set(P[i].x + D[i].z * side * 5.3, P[i].y, P[i].z - D[i].x * side * 5.3); g.rotation.y = Math.atan2(D[i].x, D[i].z); S.add(g); return { at, side, g, lie: Math.random() < .5, called: false, done: false };
  }
  const say = (s) => { const left = (s.side > 0) !== s.lie, L = (s.lie ? LIE : TRUE_), t = L[Math.random() * L.length | 0]; return t.replace('{s}', left ? 'left' : 'right').replace('{o}', left ? 'right' : 'left'); };
  function phone(s) {
    s.called = true; s.line = say(s); CO.showCard('', `${CO.who({ rival: NAME }, 'Police radio')}<div class="tx" style="font-size:16px">“${CO.esc(s.line)}”</div><div class="rec">Believe it, or take the other side?</div>`, 9); if (CO.mode() !== 'off') CO.speak(s.line, NAME);
  }
  function cross(s, off) {
    s.done = true; const hit = s.side * off > 0, trusted = hit === s.lie, key = s.lie ? (hit ? 'fooled' : 'busted') : hit ? 'burned' : ''; CO.card.style.display = 'none';
    if (key) CO.state.hist = CO.state.hist.concat([{ rival: NAME, choice: trusted ? 'accept' : 'bluff', outcome: key, at: Date.now() }]).slice(-60); if (!hit) MODES.count('read');
    if (hit) { M.flat = 5; M.spiked++; v *= .72; carT = performance.now(); shake = Math.max(shake, .8); try { if (snd) snd.thud(1); } catch (e) {} MODES.say(s.lie ? 'They lied to you' : 'They were telling the truth', 'Tyres hit. Hold it straight', '#ff7a6a', 2200); }
    else { nitro = Math.min(1, nitro + .5); MODES.say(s.lie ? 'You read the lie' : 'Good call', '+ nitro', '#6dff8a', 1800); }
  }

  // ------------------------------------------------------------------ siren
  function wail() {
    if (siren || typeof snd === 'undefined' || !snd || !A) return; const o = A.createOscillator(), l = A.createOscillator(), lg = A.createGain(), f = A.createBiquadFilter(), g = A.createGain();
    o.type = 'sawtooth'; o.frequency.value = 900; l.type = 'triangle'; l.frequency.value = .32; lg.gain.value = 420; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .9; g.gain.value = 0; l.connect(lg); lg.connect(o.frequency); o.connect(f); f.connect(g); g.connect(snd.out); o.start(); l.start(); siren = { o, l, g };
  }
  const hush = () => { if (siren) { try { siren.o.stop(); siren.l.stop(); siren.g.disconnect(); } catch (e) {} siren = null; } };
  const clear = () => { for (const c of cops) { S.remove(c.g); kitMesh.spare.push({ g: c.g, bar: c.bar, ws: c.ws }); } for (const s of strips) { S.remove(s.g); } cops = []; strips = []; };

  const DEF = {
    id: 'police', name: 'Police Chase', laps: 2, map: MAP, bots: [], quiet: true,
    begin() { T.open(); },
    reset() {
      clear(); M = { bust: 0, near: 99, flat: 0, spiked: 0, passes: 0, busted: false, said: false }; T.fill(TRAFFIC); const m = T.m1(), n = Math.min(4, 1 + Math.ceil(st.level / 2));
      cops = Array.from({ length: n }, (_, k) => Object.assign({ k, p: prog - (24 + k * 9) / m, off: k % 2 ? 4 : -4, v: 0, vy: 0, cool: 3 }, patrol())); cops.forEach(place);
      const total = 2 * len, c = 3 + (st.level > 2 ? 1 : 0); strips = Array.from({ length: c }, (_, k) => lay((total * (k + .75) / (c + .35)) / m));
    },
    tick(dt) {
      if (M.busted) return; const m = T.m1(), me = T.fr(), off = T.side();
      T.roll(dt, { near() { M.passes++; nitro = Math.min(1, nitro + .06); MODES.say('Near miss', '', '#fff', 600); }, crash(head) { if (head) M.bust += .05; } });
      chase(dt, me, off, m); if (M.flat > 0) { M.flat -= dt; if (v > 36) v -= 16 * dt; h += Math.sin(time * 21) * .0035; }
      for (const s of strips) { const d = (s.at - me) * m; if (!s.called && d < Math.max(260, v * 6.5) && d > 60) phone(s); if (!s.done && d <= 0) cross(s, off); }
      if (!M.said && time > .4) { M.said = true; MODES.say('Lose the police', 'Two laps to the city limit. Never slow down', '#fff', 3200); }
      wail(); if (siren) siren.g.gain.setTargetAtTime(.16 * clamp(1 - M.near / 130, .06, 1), A.currentTime, .15);
      MODES.strip([[Math.max(0, (2 * N - me) * m / 1000).toFixed(1), 'KM TO GO'], [Math.round(M.near) + ' m', 'POLICE', M.near < 14 ? '#ff7a6a' : ''], [Math.round(M.bust * 100) + '%', 'BUSTED', M.bust > .5 ? '#ff7a6a' : ''], ['★'.repeat(st.level), 'WANTED', '#ffd27a']]);
      if (M.bust >= 1) { M.busted = true; MODES.finish(); }
    },
    end() { hush(); clear(); T.close(); M = null; },
    hud: () => 'POLICE CHASE', sub: () => `Wanted level ${st.level}  ·  ${Math.max(0, (2 * N - prog) * T.m1() / 1000).toFixed(1)} km to go`,
    info: () => ({ won: !M.busted, escaped: !M.busted, level: M.level }), extras: () => cops.map((c) => c.g),
    pay() {
      hush(); CO.card.style.display = 'none'; M.level = st.level; if (M.busted) return 300 + Math.round(1200 * clamp(prog / (2 * N), 0, 1));
      const n = 1800 + st.level * 700 + (M.spiked ? 0 : 500); st.escapes++; st.level = Math.min(5, st.level + 1); save('apex-chase', JSON.stringify(st)); return n;
    },
    result() {
      const read = strips.filter((s) => s.done).length - M.spiked;
      return { badge: M.busted ? 'BUSTED' : 'FREE', title: M.busted ? 'They got you' : 'You got away', sub: M.busted ? 'Keep your speed up: they only catch slow cars' : st.level > M.level ? `Wanted level is now ${st.level}` : 'Highest wanted level beaten', line: M.busted ? `Busted at wanted level ${M.level}` : `Escaped at wanted level ${M.level}`,
        rows: [['·', 'Dispatcher calls read right', `${read} of ${strips.filter((s) => s.done).length}`], ['·', 'Near misses', M.passes], ['·', 'Escapes so far', st.escapes]] };
    },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && siren) siren.g.gain.value = 0; });
  MODES.extra.push(() => ['Police Chase', 'Lose the patrol cars. The dispatcher rings about spikes ahead. Is it true?', `WANTED LEVEL ${'★'.repeat(st.level)}`, () => MODES.start(DEF)]);
  window.police = { start: () => MODES.start(DEF), get state() { return M; }, get cops() { return cops; }, get strips() { return strips; }, st, TRUE_, LIE };
})();
