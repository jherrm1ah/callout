// The weapons and skills from the Market: what the weapons look like, what you own, what is on each car, and how a
// weapon shows itself in the garage (it comes up out of the roof, and you can fire it).
// Exposes window.ARMS {W, SKILLS, weapon, own, gun, skill, price, buy, use, show, hide, test}.
(() => {
  if (typeof THREE === 'undefined' || !window.GUN || !window.ARMDATA) return;
  const X = THREE, D = window.ARMDATA, G = window.GUN, { box, cyl, drum, puck, rod, UP } = G.build, PI = Math.PI;

  // ------------------------------------------------------------------ models
  const ring = (R, r, x, y, z, n = 20) => new X.TorusGeometry(R, r, 6, n).translate(x, y, z), ball = (r, x, y, z) => new X.SphereGeometry(r, 16, 12).translate(x, y, z);
  /** The fork every weapon sits in: the turning plate, two arms, their bearings and the rams that lift it. */
  const fork = () => { const L = [[puck(.17, .17, .05, 0, .185, 0), 'dark']]; for (const s of [-1, 1]) L.push([box(.035, .24, .26, s * .165, .3, -.02), 'gun'], [drum(.055, .03, s * .19, .36, 0), 'steel'], [drum(.02, .045, s * .2, .36, 0, 6), 'dark'], [rod(s * .12, .2, -.2, s * .1, .33, .12, .016), 'steel'], [rod(s * .12, .2, -.2, s * .11, .265, -.04, .027), 'dark']); return L; };
  const M = G.MODELS;
  // Two long barrels that kick back in turn, in sprung sleeves, with a belt box on either side.
  M.hammer = () => {
    const h = fork(); h.push([box(.29, .2, .54, 0, UP, -.05), 'gun'], [box(.23, .045, .46, 0, UP + .12, -.05), 'dark'], [box(.05, .06, .3, 0, UP + .16, -.03), 'gun'], [box(.31, .05, .06, 0, UP + .02, .2), 'steel'], [box(.25, .16, .05, 0, UP, -.34), 'dark']);
    for (const s of [-1, 1]) {
      h.push([cyl(.054, .062, .32, s * .082, UP, .36, 18), 'gun'], [cyl(.064, .064, .035, s * .082, UP, .24, 18), 'steel'], [cyl(.06, .06, .03, s * .082, UP, .51, 18), 'dark']);
      h.push([box(.14, .25, .34, s * .3, UP - .02, -.08), 'gun'], [box(.146, .05, .345, s * .3, UP + .08, -.08), 'white'], [box(.146, .03, .35, s * .3, UP - .09, -.08), 'dark'], [box(.03, .03, .1, s * .3, UP + .125, -.08), 'steel'], [box(.012, .11, .2, s * .372, UP - .01, -.08), 'red']);
      for (let k = 0; k < 4; k++) h.push([box(.07, .024, .09, s * (.23 - k * .026), UP + .085 + k * .012, .02), k % 2 ? 'dark' : 'brass']);
    }
    const b = [[cyl(.031, .036, .84, 0, 0, .43, 14), 'blue'], [cyl(.04, .04, .05, 0, 0, .64, 14), 'steel'], [box(.1, .072, .16, 0, 0, .9), 'dark'], [box(.104, .02, .035, 0, 0, .87), 'steel'], [box(.104, .02, .035, 0, 0, .93), 'steel'], [cyl(.022, .022, .004, 0, 0, .982, 12), 'black']];
    for (let k = 0; k < 8; k++) b.push([ring(.041, .0075, 0, 0, .25 + k * .035, 14), 'steel']);
    return { head: h, bars: [[b, -.082, UP, .3], [b, .082, UP, .3]], muz: 1.3 };
  };
  // Four wide bores in a square and a drum of fat shells behind them.
  M.breaker = () => {
    const h = fork(); h.push([cyl(.165, .185, .3, 0, UP, .1, 6), 'gun'], [cyl(.19, .19, .035, 0, UP, .24, 6), 'white'], [cyl(.19, .19, .03, 0, UP, -.06, 6), 'dark'], [cyl(.155, .155, .2, 0, UP, -.2, 24), 'steel'], [cyl(.165, .165, .03, 0, UP, -.31, 24), 'dark'], [cyl(.04, .04, .06, 0, UP, -.35, 12), 'steel']);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI, x = Math.sin(a) * .105, y = Math.cos(a) * .105; h.push([cyl(.036, .036, .02, x, UP + y, -.332, 14), 'brass'], [cyl(.012, .012, .006, x, UP + y, -.344, 8), 'dark'], [cyl(.03, .03, .205, Math.sin(a + .52) * .15, UP + Math.cos(a + .52) * .15, -.2, 10), 'dark']); }
    h.push([box(.2, .025, .42, 0, UP + .19, .3), 'dark']); for (let k = 0; k < 5; k++) h.push([box(.13, .028, .028, 0, UP + .191, .16 + k * .07), 'steel']);
    for (const s of [-1, 1]) h.push([box(.03, .16, .3, s * .195, UP, .06), 'white'], [box(.034, .03, .3, s * .196, UP - .03, .06), 'red']);
    const b = []; for (const x of [-.068, .068]) for (const y of [-.068, .068]) b.push([cyl(.056, .06, .5, x, y, .25, 18), 'blue'], [cyl(.066, .058, .07, x, y, .5, 18), 'dark'], [cyl(.047, .047, .004, x, y, .537, 16), 'black']); b.push([box(.25, .25, .04, 0, 0, .3), 'gun'], [box(.03, .03, .46, 0, 0, .25), 'dark']);
    return { head: h, bars: [[b, 0, UP, .24]], muz: .84 };
  };
  // Tanks of fuel at the back, hoses to the front, and a wide burnt nozzle with a small flame waiting in it.
  M.furnace = () => {
    const h = fork(); h.push([box(.2, .18, .42, 0, UP, -.02), 'gun'], [box(.16, .04, .36, 0, UP + .11, -.02), 'dark'], [box(.1, .07, .12, 0, UP + .15, -.1), 'gun'], [cyl(.026, .026, .03, 0, UP + .2, -.1, 12), 'steel']);
    for (const s of [-1, 1]) {
      h.push([cyl(.105, .105, .36, s * .29, UP + .02, -.14, 22), 'red'], [ball(.105, s * .29, UP + .02, .04), 'red'], [ball(.105, s * .29, UP + .02, -.32), 'red'], [cyl(.108, .108, .05, s * .29, UP + .02, -.05, 22), 'white'], [cyl(.108, .108, .05, s * .29, UP + .02, -.23, 22), 'white'], [cyl(.03, .03, .05, s * .29, UP + .02, .16, 10), 'steel'], [box(.12, .035, .05, s * .2, UP - .06, -.05), 'dark'], [box(.12, .035, .05, s * .2, UP - .06, -.23), 'dark']);
      h.push([rod(s * .29, UP + .02, .17, s * .2, UP - .05, .3, .018), 'dark'], [rod(s * .2, UP - .05, .3, s * .075, UP - .03, .36, .018), 'dark']);
    }
    h.push([cyl(.06, .07, .3, 0, UP, .33, 18), 'steel']); for (let k = 0; k < 5; k++) h.push([ring(.078, .011, 0, UP, .24 + k * .05, 18), 'dark']);
    const b = [[cyl(.05, .05, .2, 0, 0, .1, 18), 'dark'], [cyl(.1, .055, .16, 0, 0, .26, 20), 'blue'], [ring(.1, .012, 0, 0, .34, 22), 'steel'], [cyl(.088, .088, .004, 0, 0, .335, 18), 'black'], [rod(.0, -.11, .02, 0, -.12, .32, .013), 'steel'], [cyl(.022, .018, .05, 0, -.12, .34, 10), 'dark']];
    return { head: h, bars: [[b, 0, UP, .44]], muz: .84, lit: [[new X.ConeGeometry(.02, .1, 8).rotateX(PI / 2).translate(0, UP - .12, .86), 'amber'], [ball(.016, 0, UP - .12, .82), 'pale']] };
  };
  // A white drum with cooling plates, a deep red lens, and a ring held out in front that draws the light together.
  M.cutter = () => {
    const h = fork(), lit = []; h.push([cyl(.125, .145, .42, 0, UP, -.04, 28), 'white'], [cyl(.15, .15, .05, 0, UP, -.26, 28), 'dark'], [cyl(.1, .13, .06, 0, UP, -.31, 24), 'gun'], [cyl(.105, .135, .16, 0, UP, .25, 28), 'gun'], [cyl(.112, .112, .035, 0, UP, .345, 28), 'steel']);
    for (let k = 0; k < 6; k++) h.push([ring(.148, .012, 0, UP, -.18 + k * .058, 26), 'dark']);
    for (let k = 0; k < 3; k++) { const a = k / 3 * 2 * PI, x = Math.sin(a), y = Math.cos(a); h.push([rod(x * .1, UP + y * .1, .33, x * .085, UP + y * .085, .66, .013), 'steel']); }
    h.push([ring(.088, .016, 0, UP, .66, 26), 'gun'], [ring(.066, .007, 0, UP, .66, 22), 'steel']);
    for (const s of [-1, 1]) { h.push([box(.12, .2, .32, s * .27, UP - .02, -.1), 'gun'], [box(.126, .03, .325, s * .27, UP + .07, -.1), 'white'], [rod(s * .24, UP + .06, .06, s * .11, UP + .05, .2, .015), 'dark']); for (let k = 0; k < 3; k++) lit.push([box(.006, .1, .05, s * .332, UP - .02, -.19 + k * .09), 'hot']); }
    lit.push([cyl(.082, .082, .012, 0, UP, .362, 24), 'hot'], [ball(.035, 0, UP, .37), 'pale'], [ring(.077, .005, 0, UP, .66, 24), 'hot']);
    return { head: h, bars: [], lit, muz: .68 };
  };
  // Two boxes of six tubes each, a sight in the middle, and the noses of the rockets waiting in the dark.
  M.hornets = () => {
    const h = fork(); h.push([box(.2, .16, .34, 0, UP, -.02), 'gun'], [box(.12, .1, .16, 0, UP + .15, .04), 'dark'], [cyl(.034, .034, .02, .025, UP + .16, .125, 16), 'lens'], [cyl(.016, .016, .02, -.035, UP + .16, .125, 12), 'red'], [box(.5, .05, .07, 0, UP, -.08), 'steel']);
    for (const s of [-1, 1]) {
      const X0 = s * .3; h.push([box(.26, .02, .56, X0, UP + .2, .02), 'white'], [box(.26, .02, .56, X0, UP - .2, .02), 'white'], [box(.02, .4, .56, X0 - .125, UP, .02), 'white'], [box(.02, .4, .56, X0 + .125, UP, .02), 'white'], [box(.24, .38, .5, X0, UP, .0), 'dark'], [box(.27, .05, .03, X0, UP + .1, -.27), 'steel'], [box(.27, .05, .03, X0, UP - .1, -.27), 'steel'], [box(.012, .06, .5, X0 + s * .138, UP + .1, .02), 'red']);
      for (const x of [-.058, .058]) for (const y of [-.125, 0, .125]) h.push([ring(.049, .009, X0 + x, UP + y, .262, 18), 'steel'], [cyl(.045, .045, .006, X0 + x, UP + y, .254, 16), 'black'], [new X.ConeGeometry(.032, .07, 12).rotateX(PI / 2).translate(X0 + x, UP + y, .275), 'red']);
    }
    return { head: h, bars: [], muz: .5, mx: .3 };
  };
  // Two rails with light between them, held apart by ribs, and a bank of cells that fills up again after every shot.
  M.needle = () => {
    const h = fork(), lit = []; h.push([box(.22, .2, .5, 0, UP, -.06), 'gun'], [box(.12, .05, .42, 0, UP + .125, -.06), 'white'], [box(.26, .1, .1, 0, UP, -.34), 'dark'], [box(.24, .22, .05, 0, UP, .2), 'steel']);
    for (let k = 0; k < 6; k++) h.push([box(.25, .15, .012, 0, UP, -.27 + k * .035), 'dark']);
    for (const s of [-1, 1]) { h.push([box(.02, .15, .34, s * .125, UP, .02), 'white']); for (let k = 0; k < 3; k++) { const z = -.2 + k * .15; h.push([cyl(.045, .045, .11, s * .235, UP + .06, z, 16), 'gun'], [cyl(.049, .049, .02, s * .235, UP + .06, z - .05, 16), 'steel']); lit.push([cyl(.0475, .0475, .022, s * .235, UP + .06, z + .015, 16), 'hot']); } h.push([box(.05, .025, .42, s * .235, UP, -.05), 'dark'], [box(.05, .03, .1, s * .17, UP, -.05), 'steel']); }
    const b = [[box(.035, .13, 1.1, -.058, 0, .55), 'gun'], [box(.035, .13, 1.1, .058, 0, .55), 'gun'], [box(.01, .05, 1.08, -.08, 0, .54), 'steel'], [box(.01, .05, 1.08, .08, 0, .54), 'steel']];
    for (let k = 0; k < 6; k++) { const z = .08 + k * .19; for (const y of [-.082, .082]) b.push([box(.17, .03, .035, 0, y, z), k === 5 ? 'white' : 'dark']); for (const x of [-.088, .088]) b.push([box(.018, .19, .035, x, 0, z), k === 5 ? 'white' : 'dark']); }
    lit.push([box(.026, .022, 1.06, 0, UP, .76), 'hot'], [box(.01, .03, 1.0, 0, UP, .74), 'pale']);
    return { head: h, bars: [[b, 0, UP, .22]], lit, muz: 1.4 };
  };

  // ------------------------------------------------------------------ what you own, and what is on this car
  const st = D.clean((() => { try { return JSON.parse(load('apex-arms') || '{}'); } catch (e) { return {}; } })()), keep = () => save('apex-arms', JSON.stringify(st));
  const isGun = (id) => D.isWeapon(id), own = (id) => isGun(id) ? st.w.includes(id) : id === curCar || st.s.includes(id);
  const gun = () => own(cfg.gun) && isGun(cfg.gun) ? cfg.gun : 'rattler', skill = () => D.isSkill(cfg.skl) && own(cfg.skl) ? cfg.skl : D.isSkill(curCar) ? curCar : 'concept';
  const price = (id) => isGun(id) ? D.weapon(id).price : D.SKILLS[id];
  /** Puts something you own on the car you are in. */
  function use(id) { if (!own(id)) return false; if (isGun(id)) cfg.gun = id; else if (id === curCar) delete cfg.skl; else cfg.skl = id; st.fresh = st.fresh.filter((q) => q !== id); keep(); store(); return true; }
  /** Buys and fits. 0: done. More: that many coins short. -1: nothing to buy. */
  /** Puts it in the Vault without fitting it. */
  function add(id) { if (!isGun(id) && !D.isSkill(id) || own(id)) return false; (isGun(id) ? st.w : st.s).push(id); st.fresh.push(id); keep(); return true; }
  function buy(id) { if (!isGun(id) && !D.isSkill(id) || own(id)) return -1; const p = price(id), cur = D.cur(id); if (WALLET.have(cur) < p) return p - WALLET.have(cur); WALLET.take(cur, p, 'arms ' + id); (isGun(id) ? st.w : st.s).push(id); use(id); return 0; }

  // ------------------------------------------------------------------ in the garage: up out of the roof, and firing at the far wall
  let rig = null, sys = null, on = '', of = '', fire = 0; const root = new X.Group(); root.userData.garage = 1; S.add(root);
  function show(id, again) {
    if (!garage) return; if (!again && on === id && of === curCar && rig && rig.g.parent === car) return; const w = D.weapon(id), was = on; on = w.id; of = curCar; fire = 0;
    rig = G.fit(car, curCar, null, w.id); rig.up = again ? 1 : 0; if (was !== on || !was) { G.own('servo', .3, 1.15); setTimeout(() => { if (on === w.id) G.own('clamp', .32); }, 900); }
  }
  function hide() { if (!on) return; on = ''; fire = 0; rig = null; G.remove(car); if (sys) sys.clear(); }
  const test = () => { if (!rig || !on) return; try { audio(); } catch (e) {} if (!sys) sys = G.system(root); fire = D.weapon(on).cd > .5 ? 1.7 : 1.25; };
  const gc = garageCam;
  garageCam = function (dt) {
    const r = gc.apply(this, arguments); if (!rig) return r; const w = rig.arm, go = fire > 0 && rig.up >= 1; if (go) fire -= dt; rig.cd -= dt;
    G.aim(rig, Math.sin(performance.now() / 1900) * .1 * (go ? .3 : 1), 0, dt, go); const a = car.rotation.y, at = { x: car.position.x, y: car.position.y, z: car.position.z, h: a, vx: 0, vz: 0 };
    if (go && rig.cd <= 0) { rig.cd = w.cd; sys.shoot(rig, at, null, { speed: 60, spread: .01 }); G.own(w.snd, w.kind === 'beam' ? .3 : .42); if (w.push && window.CRASH) idle = 0; }
    if (sys) sys.tick(dt, (b, x0, z0, x1, z1) => { const f = (x1 - at.x) * Math.sin(a) + (z1 - at.z) * Math.cos(a); if (f < 7.5 && b.y > at.y + .03) return false; b.u = .5; if (b.k !== 'flame' && b.k !== 'rocket') sys.spark(x1, Math.max(at.y + .1, b.y), z1, b.k === 'rail' ? 2.2 : .8); return true; }, () => G.own('blast', .5));
    return r;
  };
  setInterval(() => { if (on && (!garage || !/^(garage|market)$/.test(lscr))) { if (garage || !window.arena || !arena.on) hide(); else { on = ''; rig = null; } } }, 300);

  window.ARMS = { D, W: D.WEAPONS, SKILLS: D.SKILLS, weapon: D.weapon, isGun, own, gun, skill, price, cur: D.cur, buy, add, use, show, hide, test, st, seen(id) { if (st.fresh.includes(id)) { st.fresh = st.fresh.filter((q) => q !== id); keep(); } }, get shown() { return on; }, get rig() { return rig; }, get sys() { return sys; } };
})();
