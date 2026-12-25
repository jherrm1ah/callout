// The entrance of a driver: they run up, jump on the car, land on the roof, the bonnet or the boot and sit there, while the
// car goes down on its springs and hops to the beat. Plays when a driver is hired, and from the Drivers screen at any time.
// Uses RIG (body and bones) and the garage's stage. Exposes window.HOP {play(id, spot, hired), stop(), on, spot, pose}.
(() => {
  if (typeof garageCam !== 'function' || !window.RIG) return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, D = DRIVERS, me = D.me, sm = D.sm, Y = 200, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const SPOTS = [['roof', 'Roof'], ['hood', 'Bonnet'], ['boot', 'Boot']];
  // What each driver does once they sit: their own way of saying hello.
  const WAY = { ace: 'wave', nova: 'lean', blaze: 'arms', yuki: 'peace', bear: 'arms', zuri: 'point' };
  const RUN = .95, FLY = .78, LAND = RUN + FLY, BEAT = .52, PARTY = 7;
  const scene = S; let A = null, last = null, ui = null;

  // ------------------------------------------------------------------ where one can sit on this car
  const rc = new X.Raycaster(), o3 = new V3(), down = new V3(0, -1, 0);
  /** Height of the car's skin above the garage floor. Wings, weapons and Mythic parts are not for sitting on. */
  function skinOf() {
    const L = [], no = (o) => { for (; o && o !== car; o = o.parent) if (/^(aero|aeroRoot|man|mythshow|gunrig)$/.test(o.name) || o.userData.man || o.userData.keep || o.userData.gun) return true; return false; };
    bodyM.traverse((o) => { if (o.isMesh && o.visible && !no(o) && !/Interior|Mirror|Wiper/.test(o.name)) L.push(o); }); car.updateMatrixWorld(true); const memo = new Map();
    return (x, z) => { const k = Math.round(x * 50) + ',' + Math.round(z * 50); if (memo.has(k)) return memo.get(k); o3.set(x, 4, z).applyMatrix4(car.matrixWorld); rc.set(o3, down); const h = rc.intersectObjects(L, false)[0], y = h ? h.point.y - car.position.y : 0; memo.set(k, y); return y; };
  }
  function seat(spot) {
    const top = skinOf(), both = (z) => Math.max(top(.14, z), top(-.14, z)); let zr = 0, best = 0, nose = 0, tail = 0; for (let z = -2.6; z < 2.6; z += .05) { const y = both(z); if (y > best && Math.abs(z) < 1.3) { best = y; zr = z; } if (y > .35) { nose = z; if (!tail) tail = z; } }
    if (spot === 'roof') { let z = zr; while (z < zr + .9 && both(z + .05) > best - .035) z += .05; z -= .08; const f = z + .66; return { x: 0, y: both(z), z, yaw: 0, feet: [f, Math.max(.2, both(f)) + .085], top }; }
    const s = spot === 'hood' ? 1 : -1, end = s > 0 ? nose : -tail, deck = both(s * (end - .5)); let e = end; while (e > end - .5 && both(s * e) < deck * .72) e -= .02;
    // The knees go just over the edge, the seat is a thigh's length behind them, and the shins hang down in front of it.
    const kn = both(s * (e - .05)) + .085, th = .405; let z = e - .3; for (let i = 0; i < 4; i++) { const dy = both(s * z) + .118 - kn; z = e + .05 - Math.sqrt(Math.max(.05, th * th - dy * dy)); }
    let out = e + .05; for (let q = e; q < end + .02; q += .02) if (both(s * q) > kn - .38) out = q + .05; return { x: 0, y: both(s * z), z: s * z, yaw: s > 0 ? 0 : PI, feet: [s * Math.max(out, e + .12), clamp(kn - .40, .10, .7)], top, edge: e };
  }

  // ------------------------------------------------------------------ the moves, each a pose in the driver's own space
  const HIP = (r) => r.rest.hips.y, copy = (p) => JSON.parse(JSON.stringify(p));
  function blend(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const n in a) o[n] = a[n].map((v, i) => mix(v, (b[n] || a[n])[i], k)); return o; }
  function runs(r, t) {
    const w = t * 2 * PI / .56, H = HIP(r), leg = (p) => { const c = Math.cos(p), s = Math.sin(p); return [.44 * c - .04, r.rest.foL.y + Math.max(0, -s) * .36 + (c < 0 ? -c * .10 : 0)]; }, L = leg(w), R = leg(w + PI), a = Math.sin(w), up = Math.abs(Math.cos(w)) * .05;
    return { hips: [0, H - .07 + up, 0], turn: [.20, a * .10, 0], chest: [.10, -a * .26, 0], head: [-.18, a * .14, 0], foL: [.09, L[1], L[0]], foR: [-.09, R[1], R[0]], knL: [.1, .2, 1], knR: [-.1, .2, 1], fL: [clamp(-L[0] * 1.1, -.4, .9), 0, 0], fR: [clamp(-R[0] * 1.1, -.4, .9), 0, 0],
      haL: [.25, H + .22 - Math.cos(w) * .10, .16 - Math.cos(w) * .30], haR: [-.25, H + .22 + Math.cos(w) * .10, .16 + Math.cos(w) * .30], elL: [.4, -.5, -1], elR: [-.4, -.5, -1] };
  }
  function flies(r, k) {
    const H = HIP(r), t = Math.sin(clamp(k, 0, 1) * PI); return { hips: [0, H, 0], turn: [.25 * t - .1 * k, 0, 0], chest: [.12 * t, 0, 0], head: [.05, 0, 0], foL: [.15, H - mix(.86, .42, t), mix(-.1, .34, sm(0, .6, k)) + .1 * k], foR: [-.13, H - mix(.86, .50, t), mix(.2, .28, k) + .12 * k], knL: [.2, .3, 1], knR: [-.2, .3, 1], fL: [.3, 0, 0], fR: [.4, 0, 0],
      haL: [mix(.3, .62, t), H + mix(.3, .74, t), .12], haR: [-mix(.3, .60, t), H + mix(.3, .82, t), .06], elL: [.6, -.6, -.3], elR: [-.6, -.6, -.3] };
  }
  /** Sitting. `S` where, `t` since landing. The car moves under them, so feet and hands are given on its skin. */
  function sits(r, S, t, way) {
    const H = HIP(r), rel = (x, y, z) => [x, y - (S.y + .118) + H, (z - S.z) * (S.yaw ? -1 : 1)], q = S.yaw ? -1 : 1, fz = S.feet[0], fy = S.feet[1], hang = !/roof/.test(A.spot), sw = hang ? Math.sin(t * 2.3) * .05 : 0, br = Math.sin(t * 1.7) * .012;
    const p = { hips: [0, H, 0], turn: [-.16, 0, 0], chest: [.10 + br, 0, 0], head: [.02, Math.sin(t * .55) * .22, 0], foL: rel(.17, fy + (hang ? sw * .3 : 0), fz + sw * q), foR: rel(-.17, fy - (hang ? sw * .3 : 0), fz - sw * q), knL: [.28, 1, .25], knR: [-.28, 1, .25], fL: [hang ? .35 : .42, .18, 0], fR: [hang ? .35 : .42, -.18, 0] };
    const pad = (s, dz) => { const x = s * .33, z = S.z + dz * q, y = Math.max(S.top(x * q, z), S.y - .16); return rel(x, y + .075, z); };
    p.haL = pad(1, -.13); p.haR = pad(-1, -.13); p.elL = [.7, .1, -1]; p.elR = [-.7, .1, -1]; const rest = copy(p);
    // The party: a fist goes up with every hop of the car.
    const beat = t / BEAT, hop = Math.pow(Math.abs(Math.sin(beat * PI)), .8), par = copy(rest); par.haR = [-.24, H + .66 + hop * .34, .14]; par.elR = [-.8, -.3, .2]; par.turn = [-.10, 0, Math.sin(beat * PI) * .05]; par.chest = [.05 - hop * .08, .22, 0]; par.head = [.14 - hop * .22, -.12, 0];
    const own = copy(rest), wv = Math.sin(t * 7);
    if (way === 'wave') { own.haR = [-.34 + wv * .09, H + .86, .16]; own.elR = [-1, -.35, .1]; own.head = [0, -.10, .08]; }
    else if (way === 'arms') { own.haL = [-.10, H + .36, .235]; own.haR = [.09, H + .30, .25]; own.elL = [1, -.75, .1]; own.elR = [-1, -.75, .1]; own.chest = [-.02 + br, 0, 0]; own.head = [.06, Math.sin(t * .6) * .28, 0]; }
    else if (way === 'lean') { own.turn = [-.34, 0, 0]; own.haL = pad(1, -.30); own.haR = pad(-1, -.30); own.head = [.18, .30 + Math.sin(t * .5) * .1, .05]; }
    else if (way === 'peace') { own.haL = [.44, H + .66 + wv * .012, .20]; own.elL = [.8, -.7, -.2]; own.head = [.02, .12, -.16]; own.turn = [-.12, 0, .04]; }
    else { own.haR = [-.16, H + .46 + Math.sin(t * 3) * .02, .62]; own.elR = [-.8, -.7, .1]; own.head = [.02, -.08, 0]; own.chest = [.02, .16, 0]; }
    const c = t % PARTY, k = t < PARTY ? sm(.45, .75, t) * (1 - sm(3.9, 4.3, t)) : sm(0, .4, c) * (1 - sm(1.9, 2.3, c)); A.party = k; return blend(k > 0 ? blend(own, par, k) : own, rest, 1 - sm(.15, .5, t));
  }

  // ------------------------------------------------------------------ the show
  const free = () => { if (!last) return; if (last.r.g.parent) last.r.g.parent.remove(last.r.g); last.r.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); last = null; };
  function body(id) { const k = id + (window.SUITS ? SUITS.key : ''); if (last && last.id === k) return last.r; free(); const g = new X.Group(); g.userData.garage = 1; g.rotation.order = 'YXZ'; last = { id: k, r: RIG.make(D.figure(id, { hop: 1 }), g) }; return last.r; }
  const spotOf = () => SPOTS.some((s) => s[0] === me.seat) ? me.seat : 'roof';
  function play(id, spot, hired) {
    if (!garage || !bodyM || typeof car === 'undefined') return false; try { audio(); } catch (e) {} if (window.GARAGE && GARAGE.stop) GARAGE.stop(); if (window.ARMS) ARMS.hide(); if (spot) { me.seat = spot; D.save(); }
    const S0 = A ? A.base : { y: bodyM.position.y }, s = spotOf(); if (A) level(); const r = body(id || me.sel), S = seat(s), q = s === 'boot' ? -1 : 1;
    // They come from the side the camera sees, and take off a good step before the car.
    const from = s === 'roof' ? [[3.4, 1.9], [1.62, .55]] : [[2.5, q * 4.3], [.55, S.feet[0] + q * .72]];
    A = { id: id || me.sel, r, S, spot: s, from, t: 0, base: S0, v: 0, y: 0, pv: 0, p: 0, rv: 0, ro: 0, hit: false, hired: !!hired || !!(A && A.hired), cam: null, beat: -1, way: WAY[id || me.sel] || 'wave', q }; if (!r.g.parent) scene.add(r.g); show(); return true;
  }
  const inCar = (on) => { if (bodyM) for (const o of bodyM.children) if (o.userData.man) o.visible = on && !bodyM.userData.rin; };                // nobody sits at the wheel meanwhile
  const level = () => { if (A && bodyM) { bodyM.position.y = A.base.y; bodyM.rotation.set(0, 0, 0); } };
  function stop() { if (!A) return; level(); inCar(true); if (A.r.g.parent) A.r.g.parent.remove(A.r.g); A = null; show(); }
  const thud = (v) => { try { const g = window.GUN; if (g && g.own) { g.own('clamp', .30 * v); } if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} };

  function tick(dt) {
    const a = A, r = a.r, S = a.S; a.t += dt; const t = a.t, g = r.g, H = HIP(r), [p0, p1] = a.from;
    // The springs: two of them, one for the height and one for the nose, and one for the roll.
    for (let k = 0; k < 4; k++) { const h = dt / 4; a.v += (-a.y * 210 - a.v * 7.5) * h; a.y += a.v * h; a.pv += (-a.p * 190 - a.pv * 7) * h; a.p += a.pv * h; a.rv += (-a.ro * 200 - a.rv * 7) * h; a.ro += a.rv * h; }
    a.y = clamp(a.y, -.085, .16); a.p = clamp(a.p, -.09, .09); a.ro = clamp(a.ro, -.06, .06);
    if (!a.hit && t >= LAND) { a.hit = true; a.v = -1.35; a.pv = (S.z > .4 ? .62 : S.z < -.4 ? -.62 : .05); a.rv = -.35; thud(1); }
    const since = t - LAND; if (a.hit && a.party > .5) { const n = Math.floor(since / BEAT); if (n !== a.beat) { a.beat = n; a.v = 1.75; a.pv += (n % 2 ? .75 : -.75); a.rv += (n % 4 < 2 ? .22 : -.22); if (n % 2 === 0) thud(.35); } }
    bodyM.position.y = a.base.y + a.y; bodyM.rotation.x = a.p; bodyM.rotation.z = a.ro;
    let P;
    if (t < RUN) { const k = t / RUN, e = k * k * .35 + k * .65; g.position.set(mix(p0[0], p1[0], e), Y, mix(p0[1], p1[1], e)); g.rotation.set(0, Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), 0); P = runs(r, t); const c = sm(.86, 1, k); P.hips[1] -= .10 * c; }
    else if (t < LAND) {
      const k = (t - RUN) / FLY, y0 = 0, y1 = S.y + .118 - H, up = .62 + Math.max(0, S.y - .7) * .5, y = mix(y0, y1, k) + 4 * up * k * (1 - k) * (1 - .25 * k), yaw0 = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); let d = S.yaw - yaw0; if (d < -PI) d += 2 * PI; if (d > PI) d -= 2 * PI;
      g.position.set(mix(p1[0], S.x, sm(0, 1, k) * .5 + k * .5), Y + y, mix(p1[1], S.z, sm(0, 1, k) * .4 + k * .6)); g.rotation.set(0, yaw0 + d * sm(.05, .85, k), 0);
      P = blend(runs(r, RUN), flies(r, k), sm(0, .22, k)); if (k > .72) P = blend(P, sits(r, S, 0, a.way), sm(.72, 1, k));
    } else { g.position.set(S.x, Y + S.y + .118 - H + a.y - S.z * Math.sin(a.p), S.z); g.rotation.set(S.yaw ? -a.p : a.p, S.yaw, S.yaw ? -a.ro : a.ro); P = sits(r, S, since, a.way); const sq = Math.exp(-since * 6) * Math.sin(Math.min(since * 14, PI)) * .5; P.chest = [P.chest[0] + sq * .8, P.chest[1], P.chest[2]]; P.head = [P.head[0] + sq * .5, P.head[1], P.head[2]]; }
    RIG.solve(r, P); inCar(false);
  }
  function shot(dt) {
    const a = A, S = a.S, t = a.t, k = sm(RUN * .6, LAND + .5, t), back = a.q < 0, tall = cam.aspect < 1, slow = Math.sin(Math.max(0, t - LAND) * .16) * .28, base = a.spot === 'roof' ? .62 : back ? PI - .62 : .58, an = base + slow + (1 - k) * .16;
    const R0 = mix(8.2, a.spot === 'roof' ? 5.6 : 4.9, k) * (tall ? 1.35 : 1), T = [mix(.9, S.x, k), Y + mix(.95, S.y + .30, k), mix(back ? -1.6 : 1.4, S.z * .82, k)], C = [T[0] + Math.sin(an) * R0, Y + mix(1.25, S.y + .55, k), T[2] + Math.cos(an) * R0];
    const w = tall ? 0 : .62 * k, cs = Math.cos(an) * w, sn = Math.sin(an) * w; C[0] -= cs; T[0] -= cs; C[2] += sn; T[2] += sn; const n = [...C, ...T]; if (!a.cam) a.cam = n; const f = 1 - Math.exp(-dt * 6); a.cam = a.cam.map((v, i) => v + (n[i] - v) * f); const c = a.cam, sh = a.hit ? Math.exp(-(t - LAND) * 7) * .035 : 0;
    cam.position.set(clamp(c[0], -10, 10), c[1] + Math.sin(t * 60) * sh, clamp(c[2], -8.5, 8.5)); cam.lookAt(c[3], c[4] + Math.sin(t * 47) * sh, c[5]); cam.fov = 38; cam.near = .05; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
  }
  const gc = garageCam;
  garageCam = function (dt) { const v = gc.apply(this, arguments); if (!A) return v; if (!garage || view2 === 4) { stop(); return v; } idle = 0; if (window.LOCKER) LOCKER.stage.visible = false; try { tick(Math.min(dt, .05)); shot(dt); } catch (e) { console.warn('hop', e); stop(); } return v; };
  setInterval(() => { if (A && !garage) stop(); }, 400);

  // ------------------------------------------------------------------ what is on the screen meanwhile
  const css = document.createElement('style'); css.textContent = `
#hop{position:absolute;inset:0;pointer-events:none;color:#fff;font-family:Inter,system-ui,sans-serif;display:none;z-index:6;text-shadow:0 1px 8px #000a}
#hop.on{display:block}
#hop::before,#hop::after{content:'';position:absolute;left:0;right:0;height:9%;background:linear-gradient(#0c0d0e,#0c0d0e00)}#hop::after{bottom:0;top:auto;height:30%;background:linear-gradient(#0c0d0e00,#0c0d0ee0)}
#hop .n{position:absolute;left:calc(22px + var(--l,0px));bottom:calc(64px + var(--b,0px));z-index:1;max-width:46%}
#hop .n small{display:block;font-size:11px;font-weight:800;letter-spacing:.14em}
#hop .n b{display:block;font-size:min(9vmin,40px);line-height:1;font-weight:900;font-style:italic;text-transform:uppercase;margin:3px 0 5px}
#hop .n i{font-size:13px;font-style:normal;opacity:.95}
#hop .n small.h{display:inline-block;background:#d6201f;padding:3px 8px;border-radius:4px;letter-spacing:.08em;margin-bottom:4px}
#hop .r{position:absolute;left:calc(22px + var(--l,0px));right:calc(18px + var(--r,0px));bottom:calc(14px + var(--b,0px));z-index:1;display:flex;gap:8px;align-items:center}
#hop button{pointer-events:auto;font:800 13px Inter,system-ui,sans-serif;min-height:40px;padding:0 16px;border-radius:9px;border:1px solid #ffffff40;background:#1b1c1fe0;color:#fff}
#hop button.on{background:#fff;color:#121314;border-color:#fff}#hop button.go{background:#d6201f;border-color:#d6201f;margin-left:auto;min-width:104px}`; document.head.append(css);
  function show() {
    if (!ui) { ui = document.createElement('div'); ui.id = 'hop'; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-label', 'Riftborn'); $('stage').append(ui); }
    const on = !!A; ui.classList.toggle('on', on); GU.style.visibility = on ? 'hidden' : ''; if (!on) { ui.innerHTML = ''; return; }
    const d = D.of(A.id); ui.innerHTML = `<div class="n">${A.hired ? '<small class="h">NEW ON YOUR TEAM</small>' : ''}<small>${d.tag.toUpperCase()}</small><b>${d.full}</b><i>${d.line}</i></div><div class="r" role="group" aria-label="Where they sit">${SPOTS.map(([k, n]) => `<button data-spot="${k}" class="${k === A.spot ? 'on' : ''}" aria-pressed="${k === A.spot}">${n}</button>`).join('')}<button class="go" data-k="done">Done</button></div>`;
    for (const b of ui.querySelectorAll('[data-spot]')) b.onclick = () => { const h = A && A.hired, i = A && A.id; play(i, b.dataset.spot, h); }; ui.querySelector('[data-k=done]').onclick = () => { stop(); gDraw(); };
  }
  addEventListener('keydown', (e) => { if (!A) return; if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); stop(); gDraw(); } }, true);
  window.HOP = { play, stop, SPOTS, get on() { return !!A; }, get spot() { return spotOf(); }, get state() { return A; } };
})();
