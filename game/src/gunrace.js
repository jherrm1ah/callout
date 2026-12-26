// Gun Race, three ways. The gun aims by itself, every hit knocks speed off a rival and makes them swerve, and the more
// damage, the slower they drive and the more they smoke. Bullets and armour run out: at every stop on the road one box
// holds bullets and the other armour.
//   1 vs 1        two laps against one rival. Empty armour costs a few seconds, then the car carries on.
//   Hunted        five rivals chase you and shoot. Reach the end of two laps alive and you win. Empty armour is the end.
//   Free for all  six cars, everyone shoots everyone, wrecked cars stay out. First home, or last car running, wins.
//   Friends       two to four players over a private match (match.js): two laps, no rivals. Each phone looks after its
//                 own armour; the one who shoots says who was hit. Empty armour costs a few seconds, first home wins.
//   Gun Race 20   twenty cars, real players and rivals (gungrid.js): the same shooting; that file says who drives what and has
//                 the pick-up spots beside the road. Everybody starts with the machine gun.
// In the last four your gun turns all the way round, so you can shoot at whoever is behind.
// Exposes window.gunRace {pick(), go(rival), hunt(), brawl(), state}.
(() => {
  if (!window.GUN || !window.garageCall || !window.CALLOUT_RIVALS || typeof race !== 'function') return;
  const X = THREE, GU = window.GUN, RV = window.CALLOUT_RIVALS, $e = (t, css, p, h) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (h != null) e.innerHTML = h; if (p) p.appendChild(e); return e; };
  const START = 80, MAXR = 150, BOX = 40, PLATE = 50, HIT = { duel: 4, hunt: 2, all: 2.8, net: 3, grid: 2.4 }, DEAD = 3, LONGER = 5, SAFE = 2.5, SPEED = 160, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const TAKEN = { duel: 2.4, hunt: .75, all: 1.6, grid: 1.1 }, LAPS2 = 2;
  let grid0 = false, G = null, wanted = null, M = null;             // M: the private match, while friends race

  // ------------------------------------------------------------------ what is on the screen
  const st = $('stage'), css = $e('style'); css.textContent = `#grh{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;font-family:Inter,system-ui,sans-serif;color:#fff}
#grh .p{position:absolute;left:calc(50% - 22px);top:calc(74px + var(--t));transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:rgba(var(--cr),var(--ca));color:var(--ct);border:1px solid var(--cl);border-radius:2px;padding:4px 11px;font-size:11px;font-weight:800;white-space:nowrap}
#grh .b{width:60px;height:7px;border-radius:4px;background:var(--cl);overflow:hidden;margin-top:3px}#grh .b i{display:block;height:100%;background:var(--ct)}#grh .r{text-align:right}#grh .r .b i{background:#ff5a4a;margin-left:auto}
body.gun-race.touchui #gauge{right:calc(236px + var(--r));width:112px;height:112px}#grh .n{font-size:17px;font-weight:900;min-width:54px;text-align:center;line-height:1}#grh .n small{display:block;font-size:8px;letter-spacing:1px;opacity:.75;margin-top:2px}
#grh .hx{position:absolute;width:26px;height:26px;margin:-13px;background:linear-gradient(45deg,#0000 46%,#fff 46% 54%,#0000 54%),linear-gradient(-45deg,#0000 46%,#fff 46% 54%,#0000 54%);filter:drop-shadow(0 0 3px #ff3b30)}#grh.hot .r .b{outline:2px solid var(--ct)}#grh .bk{position:absolute;left:41%;bottom:calc(17% + var(--b));transform:translateX(-50%);background:rgba(var(--cr),var(--ca));color:var(--ct);border-radius:2px;padding:4px 11px;font-size:12px;font-weight:800;white-space:nowrap}#grh .bk.on{color:var(--cx)}@media(max-width:700px){body.touchui #grh .bk{bottom:calc(124px + var(--b))}}#grh .m{position:absolute;left:0;right:0;top:30%;text-align:center;font-size:26px;font-weight:900;font-style:italic;text-shadow:0 2px 10px #000;opacity:0;transition:opacity .25s}#grh .m small{display:block;position:static;max-width:none;margin:2px 0 0;text-align:center;font-size:13px;font-style:normal;font-weight:700}
#grh button{position:absolute;right:calc(158px + var(--r));bottom:calc(88px + var(--b));width:66px;height:66px;border-radius:50%;border:1.5px solid #ffffff52;background:#4a4d5280;color:#fff;font-weight:800;font-size:13px;pointer-events:auto;touch-action:none;padding:0;margin:0}#grh button:active{background:#c8321e}`; document.head.appendChild(css);
  const hudE = $e('div', '', st, `<div class="lk"></div><div class="p"><div>YOU<div class="b"><i></i></div></div><div class="n"><b></b><small>BULLETS</small></div><div class="r"><span></span><div class="b"><i></i></div></div><div class="n k"><b></b><small>LEFT</small></div></div><div class="m"></div><button>FIRE</button>`); hudE.id = 'grh';
  const q = (s) => hudE.querySelector(s), bars = hudE.querySelectorAll('.b i'), fb = q('button'); fb.id = 'grFire';
  fb.onpointerdown = (e) => { e.preventDefault(); K.fire = true; tap(); }; fb.onpointerup = fb.onpointercancel = fb.onpointerleave = () => { K.fire = false; };
  let msgT = 0; const msg = (t, sub, col) => { const m = q('.m'); m.innerHTML = `${t}<small>${sub || ''}</small>`; m.style.color = col || '#fff'; m.style.opacity = 1; msgT = performance.now() + 1700; };

  // ------------------------------------------------------------------ getting ready
  const grid = () => !!G && G.mode === 'grid', down = () => grid() ? LONGER : DEAD;
  /** Somebody else's phone looks after this car. */
  const away = (f) => grid() ? !!f.b && !!f.b.afar : !!f.id;
  const carOf = (rival) => RV.who(rival).car || 'concept', roof = (f) => grid0 ? 'rattler' : !f.b ? ARMS.gun() : f.id ? (f.b.look || {}).gun || 'rattler' : FAR[arena.ROOF[f.b.car || carOf(f.name)]] || arena.ROOF[f.b.car || carOf(f.name)] || 'rattler';
  // On the road the gaps are wider than in the arena: short weapons reach further, and rivals leave them at home.
  const FAR = { furnace: 'hammer', breaker: 'hornets' }, more = (w) => w.reach < 45 ? 1.6 : 1;
  function boxes() {
    const grp = new X.Group(), list = [], crate = new X.BoxGeometry(.95, .6, .62), lid = new X.BoxGeometry(1, .08, .67), halo = new X.TorusGeometry(.95, .05, 8, 28).rotateX(Math.PI / 2);
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#3d4738'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#ecedef'; g.font = '900 25px sans-serif'; g.textAlign = 'center'; g.fillText('BULLETS', 64, 34, 116); for (let k = 0; k < 7; k++) { g.fillStyle = '#d8a546'; g.fillRect(20 + k * 13, 50, 7, 20); g.fillStyle = '#b06a35'; g.fillRect(20 + k * 13, 44, 7, 7); }
    const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 80; const g2 = c2.getContext('2d'); g2.fillStyle = '#1f9a4d'; g2.fillRect(0, 0, 128, 80); g2.fillStyle = '#fff'; g2.font = '900 25px sans-serif'; g2.textAlign = 'center'; g2.fillText('ARMOUR', 64, 30, 116); g2.fillRect(58, 38, 12, 36); g2.fillRect(46, 50, 36, 12);
    const m2 = new X.MeshStandardMaterial({ map: new X.CanvasTexture(c2), roughness: .6, metalness: .3 }), w2 = new X.MeshBasicMaterial({ color: 0x4dff88, transparent: true, opacity: .9 });
    const m = new X.MeshStandardMaterial({ map: new X.CanvasTexture(c), roughness: .6, metalness: .3 }), d = new X.MeshStandardMaterial({ color: 0x23291f, roughness: .5, metalness: .6 }), w = new X.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 });
    [.12, .34, .56, .78].forEach((u, k) => { for (const o of [-4.5, 4.5]) {   // the armour changes sides from stop to stop
      const arm = (o > 0) === (k % 2 === 0);
      const i = wrap(L0 + (window.STUNT ? STUNT.free(u) : u) * N), b = new X.Group(), h = new X.Mesh(halo, arm ? w2 : w), up = new X.Group(); up.add(new X.Mesh(crate, arm ? m2 : m)); const l = new X.Mesh(lid, d); l.position.y = .33; up.add(l); up.position.y = .75; h.position.y = .12; b.add(up, h);
      b.position.set(P[i].x + D[i].z * o, P[i].y, P[i].z - D[i].x * o); b.rotation.y = Math.atan2(D[i].x, D[i].z); grp.add(b); list.push({ b, up, t: 0, arm, p: ((i - L0) % N + N) % N, o });
    } });
    S.add(grp); return { grp, list };
  }
  function setup(mode, list, link) { grid0 = mode === 'grid';                                     // list: [[rival, its name], ...]
    const root = new X.Group(); S.add(root); smokes(root);
    const side = (g, id, b, name, fid) => ({ g, b, name, rig: GU.fit(g, id, null, roof({ b, name, id: fid })), hp: 100, burn: 0, rds: mode === 'duel' ? START : 120, dead: 0, safe: 0, out: false, t: 0, rest: 1 + Math.random() * 2, x: 0, y: 0, z: 0, h: 0, v: 0, hit: -1e9, last: -9, run: 0, side: 1, sting: 0, gr: b ? b.gr || 0 : 0 });
    const me = side(car, curCar, null, 'YOU'), foes = list.map(([b, name, id]) => Object.assign(side(b.g, b.car || carOf(name), b, name, id), { id, pend: 0, ny: 0, np: 0, nt: 0 }));
    G = { mode, name: foes[0].name, root, sys: GU.system(root), box: grid0 ? { grp: new X.Group(), list: [] } : boxes(), link, me, foes, F: [me, ...foes], it: foes[0], b: foes[0].b, wrecks: [0, 0], over: 0, seen: foes[0], ring: 0 };
    for (const f of G.F) f.rig.up = -.3; hudE.style.display = 'block'; document.body.classList.add('gun-race'); K.fire = false; if (window.FINISH) FINISH.warm([...MYTHIC.fitted.keys()]); GU.ready(); setTimeout(() => G && GU.deploy(), 600); q('.k').style.display = mode === 'duel' ? 'none' : ''; q('.k small').textContent = mode === 'hunt' ? 'HUNTERS' : mode === 'net' || grid0 ? 'KNOCKOUTS' : 'RIVALS';
    fb.style.display = typeof touch !== 'undefined' && touch ? '' : 'none'; const a = document.querySelector('#arh [data-a=fire]'); if (a) for (const k of ['translate', 'scale', 'opacity']) fb.style[k] = a.style[k];
    const key = fb.style.display ? `Hold ${window.CONTROLS ? window.CONTROLS.label('fire') : 'F'}` : 'Hold FIRE';
    msg(grid0 ? 'GUN RACE 20' : mode === 'duel' || mode === 'net' ? 'GUN RACE' : mode === 'hunt' ? 'HUNTED' : 'FREE FOR ALL', mode === 'duel' ? `${key} to shoot whoever is ahead` : mode === 'hunt' ? `Stay alive for ${LAPS2} laps. ${key} to shoot back` : mode === 'net' ? `First home wins. ${key} to shoot` : grid0 ? 'Drive over the spots beside the road for guns and repairs' : `Everyone is a target. ${key} to shoot`);
  }
  function begin() { if (window.LEVEL) LEVEL.field(true); const name = wanted; wanted = null; setup('duel', [[bots[0], name]]); }
  function end() {
    if (!G) return; for (const f of G.F) { GU.remove(f.g); if (f.b) { f.b.want = null; f.b.gr = 0; } } S.remove(G.root); S.remove(G.box.grp); G.box.grp.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    G = null; K.fire = false; hudE.style.display = 'none'; document.body.classList.remove('gun-race');
  }

  // ------------------------------------------------------------------ smoke from a damaged car
  let cloud = null, next = 0;
  function smokes(root) {
    if (!cloud) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.45, '#ffffffb0'); k.addColorStop(1, '#fff0'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); const m = new X.CanvasTexture(c); cloud = [...Array(28)].map(() => new X.Sprite(new X.SpriteMaterial({ map: m, transparent: true, depthWrite: false, opacity: 0 }))); }
    cloud.forEach((q) => { q.visible = false; root.add(q); });
  }
  function smoke(f, col) { const q = cloud[next++ % cloud.length]; q.visible = true; q.position.set(f.x - Math.sin(f.h) * 1.2 + Math.random() - .5, f.y + 1.1, f.z - Math.cos(f.h) * 1.2 + Math.random() - .5); q.scale.setScalar(.9 + Math.random() * .6); q.material.opacity = .8; q.material.color.setHex(col); }
  const fade = (dt) => { for (const q of cloud) if (q.visible) { q.material.opacity -= dt * .75; q.position.y += dt * 1.5; q.scale.addScalar(dt * 2.4); if (q.material.opacity <= 0) q.visible = false; } };

  // ------------------------------------------------------------------ the fight
  const tap = () => { if (!G || count > 0 || done) return; if (G.me.rds <= 0) GU.own('empty', .7); else G.me.t = Math.max(G.me.t, .34); };
  addEventListener('keydown', (e) => { if (G && run && (e.key === 'f' || e.key === 'F')) tap(); });
  const sees = (a, b, cone, far) => { const d = Math.hypot(b.x - a.x, b.z - a.z); return !b.dead && d < far && Math.abs(b.y - a.y) < 9 && Math.abs(ang(Math.atan2(b.x - a.x, b.z - a.z) - a.h)) < cone; };
  const alive = () => G.foes.filter((f) => !f.out).length, live = (f) => !f.dead && !f.out;
  // ---- friends: what goes over the match and what comes back
  const net = () => !!G && G.mode === 'net', foe = (id) => G.foes.find((f) => f.id === id), r2 = (n) => Math.round(n * 100) / 100;
  function friends(list, match) { end(); M = match; setup('net', list); G.sent = 0; }
  // ---- Gun Race 20: a car on the wire is [how far, across, speed, armour, 1 out of action + 2 firing + 4 home, where the gun points, up or down, which gun]
  const WS = ARMDATA.WEAPONS, byKey = (k) => k === G.link.me ? G.me : G.foes.find((f) => f.id === k);
  function pack(f, p, o, v2, home) { return [r2(p), r2(o), r2(v2), Math.ceil(Math.max(0, f.hp)), (f.dead ? 1 : 0) + (f.firing ? 2 : 0) + (home ? 4 : 0), r2(f.rig.yaw), r2(f.pit || 0), WS.indexOf(f.rig.arm)]; }
  function unpack(k, d) {
    const f = grid() && byKey(k); if (!f || f === G.me) return; f.hp = Math.max(0, Math.min(100, d[3] || 0)); f.dead = d[4] & 1 ? .6 : 0; f.nt = d[4] & 2 ? .4 : 0; f.ny = d[5] || 0; f.np = Math.max(-.6, Math.min(.6, d[6] || 0));
    const w = WS[d[7]]; if (w && w !== f.rig.arm) arm(f, w.id);
  }
  /** Another weapon on the roof, with a full drum. */
  function arm(f, id) { const up = f.rig.up; GU.remove(f.g); f.rig = GU.fit(f.g, f.b ? (f.b.look || {}).car || f.b.car || carOf(f.name) : curCar, null, id); f.rds = MAXR; f.rig.up = f === G.me ? -.1 : up; if (f === G.me) GU.deploy(); }
  /** What somebody finds beside the road: 'repair', 'ammo' or a weapon. */
  function supply(f, k) { if (k === 'repair') f.hp = Math.min(100, f.hp + 60); else if (k === 'ammo') f.rds = MAXR; else arm(f, k); }
  /** A hit that another phone reports. */
  function struck(by, to, n) { if (!grid()) return; const a = byKey(by), f = byKey(to); if (a && f && !away(f) && count <= 0) hurt(f, a, Math.max(0, Math.min(30, +n || 0)), true); }
  /** The phone that looks after `who` says that this player stopped them. */
  function stopped(who) { const f = grid() && byKey(who); if (!f) return; f.hp = 0; f.dead = .6; win1(f, '+30 coins. Go!'); }
  function win1(f, sub) { const fin = window.FINISH && FINISH.at(car, f.x, f.y, f.z); if (window.MODES) MODES.count('wreck'); G.wrecks[0]++; WALLET.give('coins', 30, 'gun'); GU.own('slam', .5); if (!(fin && FINISH.card(car, esc(f.name), sub))) msg(`${esc(f.name)} IS OUT OF ACTION`, sub); }
  /** Adds this car's gun to its position message: armour, out of action, and where the gun points while it fires. */
  function mine(d) { if (!net()) return; const m = G.me; d.a = Math.ceil(m.hp); if (m.dead) d.x = 1; if (m.firing) { d.g = 1; d.y = r2(m.rig.yaw); d.q = r2(m.pit || 0); } }
  function state2(id, d) { const f = net() && foe(id); if (!f) return; f.hp = Math.max(0, Math.min(100, +d.a || 0)); f.dead = d.x ? .6 : 0; f.nt = d.g ? .3 : 0; if (d.g) { f.ny = +d.y || 0; f.np = Math.max(-.6, Math.min(.6, +d.q || 0)); } }
  function heard(id, d) {
    if (!net()) return; const by = foe(id), m = G.me; if (!by) return;
    if (d.k === 'gh' && d.to === M.id) {
      if (!live(m) || m.safe > 0 || done || count > 0) return; const n = Math.max(0, Math.min(18, +d.n || 0)); if (!n) return;
      m.hp -= HIT.net * n; v *= 1 - .012 * n; shake = Math.max(shake, .1); GU.own(Math.random() < .5 ? 'ping' : 'thud', .5); if (m.hp > 0) return;
      m.hp = 0; m.cap = Math.abs(v); m.dead = DEAD; G.wrecks[1]++; GU.own('slam', .8); shake = .6; msg('ENGINE HIT', `${esc(by.name)} got you. Repairing`, '#ff5a4a');
      M.ko.set(id, (M.ko.get(id) || 0) + 1); privateMatch.send({ t: 'e', d: { k: 'gw', by: id } });
    } else if (d.k === 'gw') {                                              // by is out of action: who did it?
      const mineK = d.by === M.id, o = foe(d.by); if (!mineK && !o) return; M.ko.set(d.by, (M.ko.get(d.by) || 0) + 1); by.hp = 0; by.dead = .6;
      const fin = window.FINISH && FINISH.at(mineK ? car : o.g, by.x, by.y, by.z); if (mineK) { if (window.MODES) MODES.count('wreck'); G.wrecks[0]++; WALLET.give('coins', 30, 'gun'); GU.own('slam', .5); if (!(fin && FINISH.card(car, esc(by.name), '+30 coins. Go!'))) msg(`${esc(by.name)} IS OUT OF ACTION`, '+30 coins. Go!'); } else msg(`${esc(by.name)} IS OUT OF ACTION`, `${esc(o.name)} got them`);
    }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, '');
  function regear(b) { const f = (net() || grid()) && G.foes.find((q) => q.b === b); if (!f) return; const up = f.rig.up; GU.remove(f.g); f.rig = GU.fit(f.g, (b.look || {}).car || b.car || 'concept', null, grid() ? f.rig.arm.id : roof(f)); f.rig.up = up; }

  // Measured on the road: what each weapon does in a rival's hands, evened out, so that no rival is harder for what they carry.
  const EVEN = { breaker: .55, hammer: .85, hornets: .75, needle: .7, cutter: 1.3 };
  /** n: how hard, in bullets of the machine gun. */
  function hurt(f, by, n = 1, told) {
    if (grid()) {
      if (!told && away(by) || !live(f)) return; if (away(f)) { G.link.hit(f.id, n, by.id); if (by === G.me) { f.hit = performance.now(); G.seen = f; } return; }      // the phone of whoever shoots says so, the phone of whoever is hit does the sums
      if (told && by !== G.me) { if (f.safe > 0 || done) return; f.hp -= n * HIT.grid * (f === G.me && by.b.bot ? TAKEN.grid * (EVEN[by.rig.arm.id] || 1) * LEVEL.hard().harm / HIT.grid : 1); f.last = time; if (f === G.me) { shake = Math.max(shake, Math.min(.4, .05 + n * .02)); v *= 1 - .008 * Math.min(8, n); } else { f.sting = Math.min(1, f.sting + .14 * Math.min(5, n)); f.side = f.b.off > 0 ? -1 : 1; } if (f.hp > 0) return; f.hp = 0; f.cap = Math.abs(f.v); f.dead = LONGER; G.link.ko(f === G.me ? G.link.me : f.id, by.id); if (f === G.me) { G.wrecks[1]++; GU.own('slam', .8); shake = .6; msg('ENGINE HIT', `${esc(by.name)} got you. Repairing`, '#ff5a4a'); } return; }
    }
    if (G.mode === 'net') { if (f !== G.me && by === G.me && live(f)) { f.pend += n; f.hit = performance.now(); G.seen = f; } return; }     // their phone takes it from here
    if (!live(f) || f.safe > 0 || done) return; const me = f === G.me, mine = by === G.me; f.hp -= n * (me ? TAKEN[G.mode] * (EVEN[by.rig.arm.id] || 1) * (window.LEVEL ? LEVEL.hard().harm : 1) : mine ? HIT[G.mode] : 1.3); if (me) shake = Math.max(shake, Math.min(.4, .05 + n * .02));
    else { f.sting = Math.min(1, f.sting + (mine ? .14 : .05) * Math.min(5, n)); if (mine) { f.hit = performance.now(); G.seen = f; } if (time - f.last > 1.2) { f.run = 0; f.side = f.b.off > 0 ? -1 : 1; } f.last = time; f.run++; if (f.run % 9 === 0) f.side = -f.side; }
    if (f.hp > 0) return; f.hp = 0; f.cap = Math.abs(f.v); f.dead = down(); if (mine && window.MODES) MODES.count('wreck'); if (mine || me) G.wrecks[mine ? 0 : 1]++; f.out = G.mode !== 'duel' && !grid(); const fin = window.FINISH && by && by.g && FINISH.at(by.g, me ? x : f.x, me ? y : f.y, me ? z : f.z);
    if (me) { GU.own('slam', .8); shake = .6; if (f.out) { msg('WRECKED', `${by.name} got you`, '#ff5a4a'); G.over = time + 1.7; } else msg('ENGINE HIT', grid() ? `${esc(by.name)} got you. Repairing` : 'Repairing. Green boxes give armour', '#ff5a4a'); return; }
    if (grid() && !mine) return; const rest = alive(), money = f.out ? 50 : 30; if (mine) { WALLET.give('coins', money, 'gun'); GU.own('slam', .5); const sub = `+${money} coins. ${f.out ? rest ? rest + ' left' : 'That was the last one' : 'Go!'}`; if (!(fin && FINISH.card(car, f.name, sub))) msg(`${f.name} IS OUT${f.out ? '' : ' OF ACTION'}`, sub, '#fff'); } else msg(`${f.name} IS OUT`, `${by.name} got them. ${rest} left`, '#fff');
    if (f.out && !rest) G.over = time + 1.6;
  }
  /** Who a gun holds on to. Rivals look ahead; in the big fights yours looks ahead first and then all round. */
  function target(f) {
    const mine = f === G.me, far = Math.min(mine ? 75 : 55, f.rig.arm.reach * more(f.rig.arm) - 1), wide = (o) => f.rig.lock === o ? .8 : .62; let best = null, bd = 1e9;
    for (const o of G.mode === 'hunt' && !mine ? [G.me] : G.F) { if (o === f || !live(o)) continue; const d = Math.hypot(o.x - f.x, o.z - f.z) - (f.rig.lock === o ? 6 : 0); if (d < bd && sees(f, o, wide(o), far)) { bd = d; best = o; } }
    if (best || !mine || G.mode === 'duel') return best;
    for (const o of G.foes) { if (!live(o)) continue; const d = Math.hypot(o.x - f.x, o.z - f.z) - (f.rig.lock === o ? 6 : 0); if (d < bd && sees(f, o, 4, Math.min(60, far))) { bd = d; best = o; } } return best;
  }
  let sndT = 0;
  /** Somebody else's shot, as loud as it is near. */
  function far2(f) { const d = Math.hypot(G.me.x - f.x, G.me.z - f.z), w = f.rig.arm; if (d > 130 || performance.now() - sndT < 55) return; sndT = performance.now(); GU.own(w.snd, Math.min(.45, 6 / Math.max(8, d)) * (w.kind === 'beam' ? .7 : 1), .94); }
  const ahead = (f) => { let best = null, bd = 90; for (const o of G.F) { if (o === f || !live(o)) continue; const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd && Math.abs(ang(Math.atan2(o.x - f.x, o.z - f.z) - f.h - f.rig.yaw)) < .25) { bd = d; best = o; } } return best; };
  function gun(f, dt) {
    if (away(f)) {                                                              // a friend's gun does what their phone says
      const rig = f.rig, on = f.nt > 0 && live(f); f.nt = Math.max(0, f.nt - dt); GU.aim(rig, on ? f.ny : 0, on ? f.np : 0, dt, on && rig.up >= 1); rig.cd -= dt; if (!on || rig.up < 1 || rig.cd > 0) return;
      rig.cd = rig.arm.cd; G.sys.shoot(rig, { x: f.x, y: f.y, z: f.z, h: f.h, vx: Math.sin(f.h) * f.v, vz: Math.cos(f.h) * f.v }, f, { speed: SPEED, spread: .009, at: ahead(f), far: more(rig.arm) }); far2(f); return;
    }
    const mine = f === G.me, rig = f.rig, w = rig.arm, ok = live(f) && f.rds >= w.use, o = rig.lock = ok ? target(f) : null;
    if (mine) { if (K.fire && ok) f.t = Math.max(f.t, .1); }
    else if (o && o.safe <= 0 && (G.mode === 'duel' || time > 4)) { f.rest -= dt; if (f.rest <= 0) { if (G.mode === 'hunt' && G.foes.filter((q) => q !== f && q.t > 0).length > 1) f.rest = .4; else { f.t = .7 + Math.random() * .5; f.rest = f.t + (1.4 + Math.random() * 1.8) * (window.LEVEL ? LEVEL.hard().think : 1) * (G.mode === 'hunt' ? 2.2 : 1); } } }
    let yaw = 0, pit = 0; const vx = Math.sin(f.h) * f.v, vz = Math.cos(f.h) * f.v;
    if (o) { const p = GU.lead(f.x, f.z, o.x, o.z, Math.sin(o.h) * o.v - vx, Math.cos(o.h) * o.v - vz, SPEED * w.speed); yaw = ang(Math.atan2(p[0] - f.x, p[1] - f.z) - f.h); pit = Math.atan2(o.y + .75 - f.y - rig.y - .37, Math.max(4, Math.hypot(o.x - f.x, o.z - f.z) - 1)); }
    const firing = ok && f.t > 0 && rig.up >= 1 && (G.mode === 'duel' || Math.abs(ang(yaw - rig.yaw)) < .3);
    f.firing = firing; f.pit = pit; GU.aim(rig, yaw, pit, dt, firing); f.t = Math.max(0, f.t - dt); rig.cd -= dt; if (!firing || rig.cd > 0 || w.kind === 'rail' && o && Math.abs(ang(yaw - rig.yaw)) > .04) return;
    rig.cd = w.cd; f.rds = Math.max(0, f.rds - w.use); G.sys.shoot(rig, { x: f.x, y: f.y, z: f.z, h: f.h, vx, vz }, f, { speed: SPEED, spread: mine ? .009 : .035, at: o, far: more(w) });
    if (mine) { GU.own(w.snd, w.kind === 'beam' ? .34 : .5); shake = Math.max(shake, w.kind === 'beam' || w.kind === 'flame' ? .02 : w.cd > .5 ? .14 : w.cd > .2 ? .08 : .04); if (f.rds < w.use) { GU.own('empty', .8); msg(w.unit === 'bullets' ? 'OUT OF BULLETS' : 'EMPTY', grid() ? 'Find a spot beside the road' : 'Drive through a bullet box', '#ff6a5a'); } }
    else far2(f);
  }
  /** A shot arriving: sparks, and a ring of steel if it is about you. */
  function mark(s, o, px, pz) { const close = o === G.me || s.o === G.me; if (s.k === 'flame') return; if (close || near2(o)) G.sys.spark(px, s.y, pz, (s.o === G.me ? 1.7 : .9) * (s.k === 'shell' ? 1.4 : 1)); if (close && s.k !== 'beam' && Math.random() < .4) GU.own(Math.random() < .5 ? 'ping' : 'thud', o === G.me ? .5 : .25); }
  const near2 = (f) => Math.hypot(f.x - G.me.x, f.z - G.me.z) < 130;
  function tick(dt) {
    const me = G.me, i = wrap(idx), go = count <= 0 && !done, m = len / N; me.x = x; me.z = z; me.y = P[i].y; me.h = h; me.v = v;
    for (const f of G.foes) { f.x = f.g.position.x; f.y = f.g.position.y; f.z = f.g.position.z; f.h = f.g.rotation.y; f.v = f.b.v; }
    for (const f of G.F) {
      if (f.home) continue; if (grid() && away(f)) { if (f.dead && near2(f) && Math.random() < dt * 24) smoke(f, 0x101113); continue; }
      if (f.id && !grid()) { const n = M.net.get(f.id); f.out = !n || !!n.gone || M.fins.has(f.id); if (f.dead && near2(f) && Math.random() < dt * 24) smoke(f, 0x101113); continue; }     // gone, or home already
      f.safe = Math.max(0, f.safe - dt); if (!f.dead && !f.out) continue;       // no engine: roll to a crawl, smoking, until it is fixed (or for good)
      const was = f.dead; f.dead = Math.max(0, f.dead - dt); f.cap += ((f.out ? 0 : 4) - f.cap) * Math.min(1, dt * 1.5); if (f === me) v = Math.min(v, f.cap); else f.b.v = Math.min(f.b.v, f.cap);
      if (Math.random() < dt * (f.dead ? 24 : 7) && near2(f)) smoke(f, 0x101113);
      if (was && !f.dead && !f.out) { f.hp = 100; f.safe = SAFE; if (f === me) { GU.own('clamp', .7); msg('REPAIRED', 'Back in it'); } }
    }
    for (const f of G.foes) {
      if (away(f) || f.home) continue; const b = f.b; b.want = null; f.sting = Math.max(0, f.sting - dt * .5); let pace = f.gr;
      if (f.out) { b.want = b.off > 0 ? 9 : -9; b.gr = 0; if (go && f.dead > down() - 1.1) b.g.rotation.y += Math.sin((down() - f.dead) / 1.1 * Math.PI) * .9 * f.side; continue; }
      if (G.mode === 'hunt') {                                             // the pack sits behind you, each at a place of their own, and closes in when you slow down
        const k = G.foes.indexOf(f), gap = (prog - b.p) * m, slot = 11 + k * 6.5; pace = 58 - b.top + (gap > 110 ? 12 : 0); if (go) b.v = Math.min(b.v, Math.max(6, v + Math.max(-9, Math.min(gap > 110 ? 16 : 9, (gap - slot) * .45)))); b.want = Math.max(-8, Math.min(8, (k - 2) * 3.4));
      }
      // Free for all: the field stays together, so there is always somebody to fight. Those in front ease off, those behind push.
      if (G.mode === 'all' && !G.me.out) { const gap = (prog - b.p) * m; pace += gap > 25 ? Math.min(14, (gap - 25) * .2) : gap < -25 ? Math.max(-14, (gap + 25) * .16) : 0; }
      if (grid()) { pace = G.link.pace(b); const o = go && !f.dead ? G.link.want(f) : null; if (o != null) b.want = o; }
      // The rival steers for the box it needs: armour when hurt, bullets otherwise.
      if (go && !f.dead) for (const c of G.box.list) { const ahead = ((c.p - b.p) % N + N) % N * m; if (c.t > 0 || ahead > 70) continue; if (c.arm ? f.hp <= 60 : f.rds < MAXR - BOX && (b.want == null || G.mode === 'hunt' && f.rds < 25 || f.hp > 60 && G.mode !== 'hunt')) b.want = c.o; }
      // Damage shows: a hurt car cannot reach its top speed, it swerves while it is being hit, smokes, and spins when the engine goes.
      b.gr = pace - b.top * (.2 * (1 - f.hp / 100) + .22 * f.sting) * (f.dead ? 0 : 1);
      if (go && !f.dead && time - f.last < .7) b.want = f.side * 5; if (go && f.dead > down() - 1.1) b.g.rotation.y += Math.sin((down() - f.dead) / 1.1 * Math.PI) * .9 * f.side;
    }
    if (go) for (const f of G.F) if (live(f) && f.hp < 70 && Math.random() < dt * (6 + (70 - f.hp) * .3) && near2(f)) smoke(f, f.hp < 30 ? 0x17181a : 0x6d7176);
    fade(dt); for (const f of G.F) if (go) gun(f, dt); else GU.aim(f.rig, 0, 0, dt, false);
    G.sys.tick(dt, (s, x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-6, wide = 1.35 + (s.k === 'flame' ? .8 : 0); let to = null, tu = 2;
      for (const o of G.F) {
        if (o === s.o || G.mode === 'hunt' && o !== me && s.o !== me) continue; const u = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.z - z0) * dz) / L)), d = Math.hypot(o.x - x0 - dx * u, o.z - z0 - dz * u); if (d > wide || Math.abs(s.y - o.y - .8) > 1.6) continue;
        if (s.hits && s.arm.pierce) { if (!s.hits.includes(o)) { s.hits.push(o); mark(s, o, x0 + dx * u, z0 + dz * u); G.sys.burst(o.x, o.y + .8, o.z, .5); hurt(o, s.o, s.d); } } else if (u < tu) { tu = u; to = o; }
      }
      if (!to) return false; const px = x0 + dx * tu, pz = z0 + dz * tu; s.u = tu; if (s.k === 'rocket') { s.x = px; s.z = pz; s.on = to; return true; }
      mark(s, to, px, pz); hurt(to, s.o, s.d); if (s.arm.burn) { to.burn = s.arm.burn; to.by = s.o; } return true;
    }, (s, px, py, pz) => { const d0 = Math.hypot(me.x - px, me.z - pz); if (d0 < 120) GU.own('blast', Math.min(.7, 9 / Math.max(9, d0))); if (d0 < 20) shake = Math.max(shake, .2 * (1 - d0 / 20));
      for (const o of G.F) { if (o === s.o || G.mode === 'hunt' && o !== me && s.o !== me) continue; const d = Math.hypot(o.x - px, o.z - pz); if (o === s.on) hurt(o, s.o, s.d); else if (d < s.arm.blast) hurt(o, s.o, s.d * .6 * (1 - d / s.arm.blast)); } });
    for (const f of G.F) if (f.burn > 0) { f.burn -= dt; if (!live(f)) { f.burn = 0; continue; } f.bt = (f.bt || 0) + dt; if (near2(f) && Math.random() < dt * 26) { const a = Math.random() * 6.3; G.sys.puff('fire', f.x + Math.sin(a) * .9, f.y + .7 + Math.random() * .5, f.z + Math.cos(a) * 1.4, Math.sin(f.h) * f.v * .8, 2, Math.cos(f.h) * f.v * .8, .5, 1.3, .4); } if (f.bt >= .4) { f.bt = 0; hurt(f, f.by, .7); } }
    for (const c of G.box.list) {
      if (c.t > 0) { c.t -= dt; c.b.visible = c.t <= 0; continue; } c.up.rotation.y += dt * 1.6;
      for (const f of G.F) if (!f.out && Math.hypot(f.x - c.b.position.x, f.z - c.b.position.z) < 2.6) {
        if (c.arm && (f.dead || f.hp >= 100)) continue;              // nothing to mend: it stays for later
        c.t = 6; c.b.visible = false; if (f.id) break;
        if (c.arm) { const was = f.hp; f.hp = Math.min(100, f.hp + PLATE); if (f === me) { GU.own('clamp', .7); msg(`+${Math.round(f.hp - was)} ARMOUR`, f.hp >= 100 ? 'Fully armoured' : `${Math.round(f.hp)}%`, '#6dff8a'); } break; }
        f.rds = Math.min(MAXR, f.rds + BOX); if (f === me) { GU.own('load', .7); msg(f.rig.arm.unit === 'bullets' ? `+${BOX} BULLETS` : 'RELOADED', ''); } break; }
    }
    if (G.mode === 'net' && performance.now() - G.sent > 150) { G.sent = performance.now(); for (const f of G.foes) if (f.pend > .05) { privateMatch.send({ t: 'e', d: { k: 'gh', to: f.id, n: r2(Math.min(18, f.pend)) } }); f.pend = 0; } }
    if (G.over && time > G.over && go) { G.over = 0; G.ended = true; MODES.finish(); }
  }

  // ------------------------------------------------------------------ the two big fights
  const place2 = () => G.me.out ? alive() + 1 : 1 + G.foes.filter((f) => !f.out && f.b.p > prog).length, won2 = () => !G.me.out && (G.mode === 'hunt' || place2() === 1);
  const big = (mode) => ({
    id: mode === 'hunt' ? 'gunhunt' : 'gunall', name: mode === 'hunt' ? 'Hunted' : 'Free for All', laps: LAPS2, bots: [0, 1, 2, 3, 4], quiet: true, callAt: 999,
    reset() {
      end(); if (mode === 'hunt') { const m = len / N; bots.forEach((b, k) => { b.p = prog - (20 + k * 8) / m; b.off = k % 2 ? 4 : -4; b.v = 0; pose(b.g, L0 + b.p, b.off); }); }
      setup(mode, bots.map((b, k) => [b, names[k]])); if (mode === 'hunt' && CO && CO.mode() !== 'off') setTimeout(() => G && G.mode === 'hunt' && CO.speak('There are five of us and one of you. Start running.', 'ROURKE'), 900);
    },
    end, sub: () => mode === 'hunt' ? `Stay alive  ·  Lap ${Math.min(lapN, LAPS2)} of ${LAPS2}` : `${alive()} rivals left  ·  Lap ${Math.min(lapN, LAPS2)} of ${LAPS2}`,
    info: () => ({ won: won2(), place: place2(), alive: !G.me.out }),
    pay() { const w = won2(); return mode === 'hunt' ? (w ? 600 + Math.round(G.me.hp * 1.5) : 100 + Math.round(300 * Math.max(0, Math.min(1, prog / (LAPS2 * N))))) : w ? 700 : G.me.out ? 100 : [0, 0, 500, 400, 350, 300, 250][place2()]; },
    result() {
      const w = won2(), p = place2(), out = G.foes.filter((f) => f.out).length, rows = [['·', 'Cars you took out', G.wrecks[0]], ['·', 'Rivals wrecked', `${out} of 5`], ['·', 'Your armour', Math.round(G.me.hp) + '%']];
      if (mode === 'hunt') return { badge: w ? 'ALIVE' : 'WRECKED', title: w ? 'You escaped' : 'They got you', sub: w ? (out === 5 ? 'Nobody left to chase you' : 'Five against one, and you made it') : 'Grab the green boxes and shoot back', line: w ? 'I escaped five hunters' : 'Five hunters were too many', rows };
      return { badge: G.me.out ? 'WRECKED' : 'P' + p, title: w ? (out === 5 ? 'Last car running' : 'You won the fight') : G.me.out ? 'You are out' : 'You survived', sub: w ? 'Six guns, one winner' : G.me.out ? `${alive()} still running` : 'First home wins it', line: w ? 'I won a six-car gun fight' : 'Six cars, six guns', rows };
    },
  });
  const CO = window.callout, busy = () => !garage || run || garageCall.duel || !window.MODES;
  const hunt = () => !busy() && MODES.start(big('hunt')), brawl = () => !busy() && MODES.start(big('all'));
  const race0 = race;
  race = function (dt) { const r = race0.apply(this, arguments); if (G) try { tick(dt); } catch (e) { if (!window.__grErr) { window.__grErr = e; console.warn('gun race', e); } } return r; };
  // Picture and clean-up run every frame, also after the finish.
  const v3 = new X.Vector3();
  (function frame() {
    if (wanted && run && !garage && garageCall.duel) begin();
    if (G) {
      if (garage || (G.mode === 'net' ? !(M.active && M.room && M.room.mode === 'gunrace') : G.mode === 'duel' ? !garageCall.duel : !(window.MODES && MODES.on))) end();
      else {
        const m = G.me, W = st.clientWidth, H = st.clientHeight, show = run && !done; hudE.style.display = show ? 'block' : 'none'; m.rig.g.visible = !inside; const L = m.rig.lock; if (L) G.seen = L; const T = G.seen, now = performance.now();
        if (q('.r span').textContent !== T.name) q('.r span').textContent = T.name; bars[0].style.width = m.hp + '%'; bars[1].style.width = T.hp + '%'; { const w = m.rig.arm, t = w.unit === 'fuel' || w.unit === 'charge' ? Math.round(m.rds) : ARMDATA.shots(w, m.rds), u = w.unit.toUpperCase(); if (q('.n b').textContent !== '' + t) q('.n b').textContent = t; if (q('.n small').textContent !== u) q('.n small').textContent = u; } q('.n').style.color = m.rds <= 15 ? 'var(--cx)' : ''; if (G.mode !== 'duel') q('.k b').textContent = G.mode === 'net' || grid() ? G.wrecks[0] : alive(); if (now > msgT) q('.m').style.opacity = 0;
        const on = (f) => { v3.set(f.x, f.y + .8, f.z).project(cam); return v3.z < 1 && Math.abs(v3.x) < 1.05; }; let l = ''; if (show && L) l = on(L) ? GU.mark((v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, Math.hypot(L.x - m.x, L.z - m.z), m.t > 0) : `<div class="bk${m.t > 0 ? ' on' : ''}">▼ ${L.name} ${Math.round(Math.hypot(L.x - m.x, L.z - m.z))} m</div>`;
        let hot = false; if (show) for (const f of G.foes) if (now - f.hit < 160) { hot = hot || f === T; if (live(f) && on(f)) l += `<div class="hx" style="left:${((v3.x + 1) / 2 * W).toFixed(1)}px;top:${((1 - v3.y) / 2 * H).toFixed(1)}px"></div>`; } hudE.classList.toggle('hot', hot); q('.lk').innerHTML = l;
      }
    }
    requestAnimationFrame(frame);
  })();

  // ------------------------------------------------------------------ choosing who to race
  function go(rival) { if (!garage || run || garageCall.duel) return false; wanted = rival; if (!garageCall.race(rival, { win: 200, pace: 0, label: 'Mode: Gun Race' })) { wanted = null; return false; } return true; }
  const pg = $e('div', 'position:absolute;inset:0;z-index:38;display:none;align-items:center;justify-content:center;background:#0a0b0cd9;pointer-events:auto', st); pg.id = 'grPick'; pg.onclick = (e) => { if (e.target === pg) pg.style.display = 'none'; };
  function pick() {
    if (!garage || run || garageCall.duel) return;
    pg.innerHTML = `<div style="width:min(560px,calc(100% - 28px));max-height:calc(100% - 20px);overflow:auto;touch-action:pan-y;box-sizing:border-box;background:#191a1b;border:1px solid #ffffff22;border-radius:16px;padding:12px 14px">
      <div style="display:flex;align-items:center;justify-content:space-between"><b style="font-size:18px">Gun Race</b><button data-x style="padding:6px 14px;border-radius:8px">Close</button></div>
      <div style="font-size:12px;opacity:.8;margin:2px 0 8px">The gun aims by itself. Every hit slows a car down. Bullets run out: drive through the boxes on the road for more. Green boxes give armour back.</div>
      <div style="display:flex;gap:10px">${[['hunt', 'Hunted', 'Five rivals chase you and shoot. Stay alive for two laps and you win. Your gun can shoot behind you.', 'up to 750'], ['all', 'Free for all', 'Six cars, everyone shoots everyone. A wrecked car is out. First home or last one running wins.', '700']].map(([k, n, t, c]) => `<div style="flex:1;border:1px solid #ffffff22;border-radius:12px;padding:10px 12px;background:#222325;display:flex;flex-direction:column;gap:6px"><b style="font-size:15px">${n}</b><span style="font-size:11.5px;opacity:.85;line-height:1.35;flex:1">${t}</span><span style="font-size:11px;font-weight:700">Win ${c} coins</span><button data-m="${k}" style="padding:9px 18px;border-radius:9px;background:#fff;color:#121314;font-weight:800">Start</button></div>`).join('')}</div>
      <div style="margin:12px 0 4px"><b style="font-size:15px">1 vs 1</b> <span style="font-size:11.5px;opacity:.8">Two laps. Empty armour stops a car for three seconds. Win 700 coins.</span></div>
      ${Object.keys(RV.RIVALS).filter((n) => names.includes(n)).map((n) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid #ffffff14">${window.callout.badge(n)}<span style="flex:1;line-height:1.25"><b>${RV.who(n).name}</b><br><span style="font-size:11px;opacity:.7">${RV.GARAGE[n].car}</span></span><button data-r="${n}" style="padding:9px 18px;border-radius:9px;background:#fff;color:#121314;font-weight:800">Race</button></div>`).join('')}</div>`;
    pg.style.display = 'flex'; pg.querySelector('[data-x]').onclick = () => { pg.style.display = 'none'; };
    pg.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { pg.style.display = 'none'; if (!busy()) COVER.start('Gun Race', b.dataset.m === 'hunt' ? hunt : brawl); }; });
    pg.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { pg.style.display = 'none'; go(b.dataset.r); }; });
  }
  window.gunRace = { grid: (list, link) => { end(); setup('grid', list, link); }, pack, unpack, arm, supply, struck, stopped, msg, friends, mine, state2, heard, regear, pick, go, hunt, brawl, get state() { return G; } };
})();
