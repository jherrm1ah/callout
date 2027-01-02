// The weapons and skills from the Market: what the weapons look like, what you own, what is on each car, and how a
// weapon shows itself in the garage (it comes up out of the roof, and you can fire it).
// Exposes window.ARMS {W, SKILLS, weapon, own, gun, skill, price, buy, use, show, hide, test}.
(() => {
  if (typeof THREE === 'undefined' || !window.GUN || !window.ARMDATA) return;
  const X = THREE, D = window.ARMDATA, G = window.GUN, B = G.build, { box, cyl, drum, puck, rod, turn, cut, bolt, round, belt, hose, can, fork, UP } = B, PI = Math.PI;

  // ------------------------------------------------------------------ models
  const ring = (R, r, x, y, z, n = 20) => turn([[-r, R - r * .4], [-r, R + r * .55], [-r * .55, R + r], [r * .55, R + r], [r, R + r * .55], [r, R - r * .4]], x, y, z, n), ball = (r, x, y, z) => new X.SphereGeometry(r, B.far ? 8 : 18, B.far ? 6 : 12).translate(x, y, z);
  const side = (s) => s > 0 ? 'x' : '-x', all = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * 2 * PI, k));
  const M = G.MODELS;
  // Two long barrels that kick back in turn, in sprung sleeves, with a can and a belt on either side.
  M.hammer = () => {
    const h = fork(), body = [[-.33, .29], [-.29, .27], [.18, .27], [.24, .3], [.24, .44], [.2, .475], [-.27, .475], [-.33, .44]]; h.push([cut('side', body, .27, 0, [], .012), 'gun'], [cut('side', [[-.26, .472], [.12, .472], [.09, .5], [-.24, .5]], .2), 'dark'], [box(.05, .03, .3, 0, .512, -.06), 'gun'], [cut('front', [[-.15, .29], [.15, .29], [.15, .45], [.13, .47], [-.13, .47], [-.15, .45]], .05, .23), 'steel'], [box(.22, .13, .03, 0, UP, -.345), 'dark']);
    if (!B.far) { for (const z of [-.28, -.15, -.02, .1]) for (const s of [-1, 1]) h.push(...bolt(s * .135, .445, z, side(s), .009)); for (const x of [-.08, .08]) for (const y of [.33, .41]) h.push(...bolt(x, y, -.36, '-z', .01)); h.push([drum(.012, .15, 0, .53, -.2, 12), 'steel'], ...hose([[.06, .33, -.36], [.1, .3, -.4], [.12, .25, -.3], [.1, .2, -.16]], .012)); for (let k = 0; k < 6; k++) h.push([box(.16, .008, .014, 0, .502, -.2 + k * .045, 0, .002), 'gun']); }
    for (const s of [-1, 1]) {
      h.push([turn([[.24, .07], [.26, .07], [.27, .062], [.5, .054], [.51, .06], [.54, .06], [.545, .054], [.545, .04]], s * .082, UP, 0, 26), 'gun'], [ring(.066, .008, s * .082, UP, .3, 26), 'steel']); if (!B.far) for (let k = 0; k < 5; k++) for (let j = 0; j < 6; j++) { const a = j / 6 * 2 * PI + (k % 2) * .52, c = s * .082; h.push([turn([[0, .011], [.0015, .011], [.0015, 0]], 0, 0, 0, 8).rotateX(-PI / 2).translate(0, .059 - k * .0012, 0).rotateZ(-a).translate(c, UP, .33 + k * .036), 'black']); }
      h.push(...can(s * .34, .29, -.09, .16, .25, .36, s), [box(.16, .02, .22, s * .24, .19, -.09), 'gun'], ...belt([[s * .35, .43, -.06], [s * .32, .485, -.06], [s * .25, .5, -.06], [s * .18, .465, -.06], [s * .12, .43, -.06]], .23, .019));
    }
    const b = [[turn([[0, .034], [.24, .034], [.26, .029], [.66, .026], [.67, .031], [.7, .031], [.71, .026], [.78, .026], [.79, .044], [.8, .047], [.96, .047], [.975, .04], [.975, .02], [.9, .019]], 0, 0, 0, 22), 'blue'], [cyl(.0195, .0195, .004, 0, 0, .9, 14), 'black']];
    for (const z of [.83, .87, .91]) for (const s of [-1, 1]) b.push([box(.012, .05, .018, s * .042, 0, z, 0, .002), 'black']); b.push([box(.1, .02, .014, 0, 0, .945, 0, .003), 'dark']); if (!B.far) for (let k = 0; k < 11; k++) b.push([turn([[-.005, .03], [-.004, .043], [.004, .043], [.005, .03]], 0, 0, .27 + k * .026, 18), 'steel']);
    return { head: h, bars: [[b, -.082, UP, .3], [b, .082, UP, .3]], muz: 1.3, top: .497 };
  };
  // Four wide bores in a clamp and a turning magazine of fat shells behind them.
  M.breaker = () => {
    const h = fork(); h.push([turn([[-.34, 0], [-.34, .05], [-.325, .06], [-.325, .15], [-.315, .162], [-.29, .162], [-.29, .148], [-.1, .148], [-.1, .175], [-.085, .185], [-.05, .185], [-.04, .17]], 0, UP, 0, 40), 'steel'], [cut('side', [[-.05, .2], [.2, .2], [.24, .25], [.24, .49], [.2, .53], [.0, .53], [-.05, .49]], .28, 0, [], .014), 'gun'], [cut('front', [[-.155, .24], [-.13, .215], [.13, .215], [.155, .24], [.155, .5], [.13, .525], [-.13, .525], [-.155, .5]], .035, .225), 'dark']);
    all(6, (a) => { const x = Math.sin(a) * .1, y = UP + Math.cos(a) * .1; h.push([turn([[-.352, 0], [-.352, .03], [-.348, .036], [-.338, .036]], x, y, 0, 16), 'brass'], [turn([[-.354, 0], [-.354, .011], [-.35, .012]], x, y, 0, 10), 'copper']); if (!B.far) { const e = a + .52; h.push([rod(Math.sin(e) * .15, UP + Math.cos(e) * .15, -.28, Math.sin(e) * .15, UP + Math.cos(e) * .15, -.1, .012), 'dark'], ...bolt(Math.sin(e) * .115, UP + Math.cos(e) * .115, -.325, '-z', .009)); } });
    h.push([cut('side', [[-.02, .525], [.5, .525], [.52, .535], [.5, .56], [.02, .56], [-.02, .545]], .16, 0, [], .005), 'white'], [box(.1, .02, .3, 0, .565, .05, 0, .004), 'dark']); if (!B.far) for (let k = 0; k < 7; k++) h.push([box(.11, .01, .012, 0, .58, -.07 + k * .04, 0, .002), 'dark'], [box(.09, .006, .02, 0, .562, .26 + k * .032, 0, .002), 'black']);
    for (const s of [-1, 1]) { h.push([cut('side', [[-.02, .26], [.18, .26], [.22, .3], [.22, .45], [.18, .49], [.02, .49], [-.02, .45]], .016, s * .16, B.far ? [] : [[.1, .37, .045]]), 'white'], [drum(.03, .02, s * .148, .37, .1, 18), 'steel']); for (const [z, y] of [[.19, .315], [.19, .435], [.01, .29], [.01, .455]]) h.push(...bolt(s * .168, y, z, side(s), .01)); }
    if (!B.far) h.push(...hose([[-.12, .3, -.05], [-.2, .27, -.14], [-.16, .2, -.17], [-.09, .19, -.1]], .013));
    const b = []; for (const x of [-.068, .068]) for (const y of [-.068, .068]) b.push([turn([[0, .058], [.3, .056], [.31, .05], [.5, .05], [.51, .061], [.56, .061], [.566, .056], [.566, .047], [.46, .046]], x, y, 0, 22), 'blue'], [cyl(.0465, .0465, .004, x, y, .46, 18), 'black'], [turn([[.522, .0615], [.522, .064], [.53, .064], [.53, .0615]], x, y, 0, 20), 'steel']);
    b.push([cut('front', [[-.14, -.12], [-.12, -.14], [.12, -.14], [.14, -.12], [.14, .12], [.12, .14], [-.12, .14], [-.14, .12]], .04, .34, [], .006), 'gun'], [box(.03, .03, .48, 0, 0, .25), 'dark']); if (!B.far) for (const x of [-.115, .115]) for (const y of [-.115, .115]) b.push(...bolt(x, y, .36, 'z', .01));
    return { head: h, bars: [[b, 0, UP, .24]], muz: .84, top: .573 };
  };
  // Tanks of fuel at the back with their straps, gauge and valves, hoses to the front, and a wide burnt nozzle with a small flame waiting in it.
  M.furnace = () => {
    const h = fork(); h.push([cut('side', [[-.24, .29], [.16, .29], [.2, .32], [.2, .43], [.16, .46], [-.2, .46], [-.24, .43]], .2, 0, [], .012), 'gun'], [box(.13, .025, .26, 0, .47, -.02), 'dark']);
    for (const s of [-1, 1]) {
      const x = s * .3, y = .39; h.push([turn([[-.39, 0], [-.388, .04], [-.375, .072], [-.35, .095], [-.32, .104], [.04, .104], [.07, .095], [.095, .072], [.108, .04], [.11, .03], [.14, .03], [.14, 0]], x, y, 0, 30), 'red']);
      for (const z of [-.26, -.02]) h.push([turn([[z - .014, .104], [z - .014, .109], [z + .014, .109], [z + .014, .104]], x, y, 0, 30), 'steel'], [box(.17, .03, .026, s * .2, .33, z, 0, .004), 'dark'], [box(.03, .02, .03, x, y + .115, z, 0, .003), 'steel']);
      h.push([turn([[.13, .02], [.13, .036], [.16, .036], [.16, .02], [.18, .02], [.18, 0]], x, y, 0, 6), 'brass'], ...hose([[x, y, .18], [x * .98, y - .01, .25], [s * .2, y - .06, .3], [s * .1, UP - .03, .34], [s * .07, UP - .01, .39]], .016)); if (!B.far) h.push([turn([[0, .03], [.006, .03], [.006, .022]], 0, 0, 0, 10).rotateX(-PI / 2).translate(x, y + .104, -.14), 'steel'], [box(.06, .006, .012, x, y + .125, -.14, 0, .002), 'dark']);
    }
    h.push([turn([[-.012, 0], [-.012, .034], [0, .036], [.004, .034], [.004, 0]], .06, .4, -.25, 20).rotateY(0), 'steel'], [turn([[-.014, 0], [-.014, .028]], .06, .4, -.25, 20), 'pale']); if (!B.far) { h.push([box(.004, .022, .002, .063, .407, -.265, 0, 0), 'red']); for (const [a, b] of [[-.07, .33], [.07, .33], [-.07, .43]]) h.push(...bolt(a, b, -.24, '-z', .009)); for (const s of [-1, 1]) for (const z of [-.2, .02, .14]) h.push(...bolt(s * .1, .44, z, side(s), .008)); }
    h.push([turn([[.18, .075], [.2, .075], [.21, .062], [.5, .058], [.5, .05]], 0, UP, 0, 24), 'steel']); for (let k = 0; k < 7; k++) h.push([ring(.074, .007, 0, UP, .245 + k * .034, 22), 'dark']);
    const b = [[turn([[0, .05], [.16, .05], [.17, .056], [.19, .056], [.2, .05], [.24, .064], [.34, .102], [.352, .104], [.352, .096], [.24, .05], [.2, .04]], 0, 0, 0, 28), 'blue'], [turn([[.18, 0], [.18, .042]], 0, 0, 0, 20).rotateY(0), 'black'], [turn([[.21, .001], [.215, .02], [.25, .012], [.25, 0]], 0, 0, 0, 12), 'brass'], [rod(.0, -.11, .02, 0, -.12, .32, .011), 'steel'], [turn([[.3, .014], [.31, .022], [.36, .018], [.36, .012], [.33, .012]], 0, -.12, 0, 14), 'dark']]; if (!B.far) for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; b.push([turn([[0, .009], [.002, .009], [.002, 0]], 0, 0, 0, 8).rotateX(-PI / 2).translate(0, .086, .29).rotateZ(-a), 'black']); }
    return { head: h, bars: [[b, 0, UP, .44]], muz: .84, top: .482, lit: [[new X.ConeGeometry(.014, .07, 10).rotateX(PI / 2).translate(0, UP - .12, .85), 'amber'], [ball(.01, 0, UP - .12, .82), 'pale']] };
  };
  // A finned housing with coolant lines, a deep red lens, and a ring held out in front that draws the light together.
  M.cutter = () => {
    const h = fork(), lit = []; h.push([turn([[-.34, 0], [-.34, .07], [-.33, .085], [-.29, .1], [-.28, .128], [-.265, .136], [-.24, .136], [-.235, .122], [.16, .122], [.165, .134], [.19, .134], [.2, .128], [.34, .1], [.345, .108], [.375, .108], [.38, .1], [.38, .084], [.36, .082]], 0, UP, 0, 40), 'white']);
    for (let k = 0; k < (B.far ? 5 : 15); k++) h.push([turn([[-.004, .12], [-.003, .142], [.003, .142], [.004, .12]], 0, UP, -.215 + k * (B.far ? .08 : .0258), 36), 'dark']);
    all(3, (a) => { const x = Math.sin(a), y = Math.cos(a); h.push([rod(x * .104, UP + y * .104, .3, x * .09, UP + y * .09, .67, .009), 'steel'], [turn([[0, .016], [.03, .016], [.034, .012]], x * .103, UP + y * .103, .345, 12), 'dark']); });
    h.push([turn([[.64, .072], [.64, .1], [.646, .106], [.69, .106], [.696, .1], [.696, .08], [.68, .072]], 0, UP, 0, 34), 'gun'], [ring(.07, .005, 0, UP, .665, 26), 'steel'], [cut('side', [[-.2, .49], [.12, .49], [.1, .52], [-.18, .52]], .07), 'dark']); if (!B.far) all(6, (a) => h.push(...bolt(Math.sin(a) * .09, UP + Math.cos(a) * .09, .696, 'z', .007), ...bolt(Math.sin(a) * .062, UP + Math.cos(a) * .062, -.34, '-z', .008)));
    for (const s of [-1, 1]) { h.push([cut('side', [[-.27, .24], [.04, .24], [.07, .27], [.07, .42], [.04, .45], [-.24, .45], [-.27, .42]], .12, s * .28, [], .01), 'gun'], [box(.1, .04, .18, s * .2, .31, -.1), 'dark'], ...hose([[s * .28, .4, .07], [s * .27, .41, .13], [s * .2, .42, .17], [s * .115, .4, .19]], .013), ...hose([[s * .25, .33, .07], [s * .24, .33, .16], [s * .17, .33, .21], [s * .11, .34, .23]], .01, 'copper')); for (let k = 0; k < 4; k++) lit.push([box(.004, .012, .05, s * .342, .41, -.2 + k * .07, 0, 0), 'hot']); if (!B.far) { for (let k = 0; k < 7; k++) h.push([box(.006, .1, .012, s * .342, .32, -.21 + k * .036, 0, .001), 'black']); for (const [z, y] of [[-.24, .27], [-.24, .43], [.04, .27], [.04, .43]]) h.push(...bolt(s * .34, y, z, side(s), .008)); } }
    lit.push([turn([[.362, .08], [.362, 0]], 0, UP, 0, 28), 'hot'], [ball(.022, 0, UP, .364), 'pale'], [turn([[.672, .072], [.678, .072], [.678, .068]], 0, UP, 0, 28), 'hot']);
    return { head: h, bars: [], lit, muz: .7, top: .517 };
  };
  // Two launchers of six tubes each, a targeting box in the middle, and the noses of the rockets waiting in the dark.
  M.hornets = () => {
    const h = fork(); h.push([cut('side', [[-.2, .28], [.16, .28], [.18, .3], [.18, .44], [.14, .46], [-.17, .46], [-.2, .43]], .2, 0, [], .012), 'gun'], [cut('side', [[-.12, .455], [.12, .455], [.14, .475], [.14, .54], [.12, .555], [-.08, .555], [-.12, .52]], .15, 0, [], .01), 'dark'], [turn([[.13, .036], [.165, .036], [.168, .03], [.168, .027], [.15, .027]], .032, .507, 0, 20), 'steel'], [turn([[.152, .027], [.158, .015], [.16, 0]], .032, .507, 0, 18), 'lens'], [turn([[.13, .021], [.155, .021], [.155, .015], [.145, 0]], -.04, .515, 0, 16), 'lens'], [drum(.03, .52, 0, UP, -.06, 20), 'steel']);
    for (const s of [-1, 1]) {
      const c = s * .31, w = .13, e = .02; h.push([cut('front', [[c - w, UP - .19], [c - w + e, UP - .21], [c + w - e, UP - .21], [c + w, UP - .19], [c + w, UP + .19], [c + w - e, UP + .21], [c - w + e, UP + .21], [c - w, UP + .19]], .54, .02, [], .008), 'white'], [cut('front', [[c - w - .006, UP - .195], [c + w + .006, UP - .195], [c + w + .006, UP + .195], [c - w - .006, UP + .195]], .026, .2, [], .004), 'gun'], [cut('front', [[c - w - .006, UP - .195], [c + w + .006, UP - .195], [c + w + .006, UP + .195], [c - w - .006, UP + .195]], .026, -.17, [], .004), 'gun'], [cut('front', [[c - w + .01, UP - .19], [c + w - .01, UP - .19], [c + w - .01, UP + .19], [c - w + .01, UP + .19]], .02, .292, [], .004), 'dark']);
      for (const x of [-.06, .06]) for (const y of [-.125, 0, .125]) { h.push([turn([[.29, .05], [.312, .05], [.318, .047], [.318, .043]], c + x, UP + y, 0, 20), 'steel'], [turn([[.303, .044], [.303, 0]], c + x, UP + y, 0, 18), 'black'], [turn([[.304, .034], [.312, .031], [.335, .018], [.346, .006], [.348, 0]], c + x, UP + y, 0, 16), 'gun'], [turn([[.304, .0365], [.31, .036], [.31, .031]], c + x, UP + y, 0, 16), 'brass'], [turn([[-.258, 0], [-.258, .044], [-.25, .047]], c + x, UP + y, 0, 18), 'black'], [turn([[-.262, .018], [-.262, .03], [-.25, .034]], c + x, UP + y, 0, 14), 'steel']); }
      if (!B.far) { for (const z of [-.17, .2]) for (const y of [-.15, 0, .15]) h.push(...bolt(c + s * (w + .007), UP + y, z, side(s), .009)); for (const y of [-.1, .02]) h.push([cut('side', [[-.12, UP + y], [.15, UP + y], [.15, UP + y + .05], [-.12, UP + y + .05]], .008, c + s * w, [], .003), 'white']); h.push(...hose([[s * .08, .44, -.2], [s * .13, .47, -.24], [s * .19, .42, -.24], [s * .2, .36, -.18]], .012)); }
    }
    return { head: h, bars: [], muz: .5, mx: .31, top: .552 };
  };
  // Two rails with light between them, held apart by clamps, copper windings, and a bank of cells that fills up again after every shot.
  M.needle = () => {
    const h = fork(), lit = []; h.push([cut('side', [[-.36, .29], [-.32, .265], [.17, .265], [.21, .3], [.21, .45], [.17, .48], [-.28, .48], [-.36, .44]], .23, 0, [], .014), 'gun'], [cut('side', [[-.27, .476], [.13, .476], [.1, .505], [-.25, .505]], .13), 'white'], [cut('front', [[-.13, .255], [.13, .255], [.145, .275], [.145, .465], [.13, .485], [-.13, .485], [-.145, .465], [-.145, .275]], .045, .21), 'steel']);
    for (let k = 0; k < (B.far ? 3 : 9); k++) h.push([box(.246, .13, .008, 0, UP, -.31 + k * (B.far ? .07 : .02), 0, .002), 'dark']);
    for (const s of [-1, 1]) { h.push([cut('side', [[-.12, .3], [.17, .3], [.19, .32], [.19, .43], [.16, .455], [-.1, .455], [-.12, .43]], .016, s * .125), 'white']); for (let k = 0; k < 3; k++) { const z = -.2 + k * .15; h.push([turn([[-.062, 0], [-.062, .034], [-.054, .046], [.04, .046], [.048, .036], [.062, .03], [.062, 0]], s * .24, .43, z, 20), 'gun'], [turn([[-.03, .046], [-.03, .05], [-.018, .05], [-.018, .046]], s * .24, .43, z, 20), 'steel']); lit.push([turn([[.008, .0463], [.008, .0478], [.018, .0478], [.018, .0463]], s * .24, .43, z, 20), 'hot']); if (!B.far) h.push(...hose([[s * .24, .39, z], [s * .235, .35, z + .01], [s * .19, .335, z + .02], [s * .12, .34, z + .02]], .009, 'copper')); } h.push([box(.07, .02, .46, s * .24, .375, -.05), 'dark'], [box(.09, .03, .1, s * .17, .36, -.05), 'steel']); for (const [z, y] of [[-.09, .325], [.16, .325], [.16, .43]]) h.push(...bolt(s * .133, y, z, side(s), .009)); }
    if (!B.far) { for (const x of [-.07, .07]) for (const y of [.32, .43]) h.push(...bolt(x, y, -.355, '-z', .011)); h.push(...hose([[0, .3, -.35], [.03, .27, -.4], [.08, .22, -.32], [.09, .19, -.18]], .015)); }
    const b = []; for (const s of [-1, 1]) b.push([cut('side', [[0, -.07], [1.04, -.055], [1.1, -.03], [1.1, .03], [1.04, .055], [0, .07]], .034, s * .055, [], .006), 'gun'], [box(.008, .03, 1.02, s * .076, 0, .53, 0, .002), 'copper']);
    for (let k = 0; k < 6; k++) { const z = .08 + k * .19; b.push([cut('front', [[-.1, -.075], [-.075, -.1], [.075, -.1], [.1, -.075], [.1, .075], [.075, .1], [-.075, .1], [-.1, .075]], .04, z, [[[-.077, -.07], [-.077, .07], [.077, .07], [.077, -.07]]], .005), k === 5 ? 'white' : 'dark']); if (!B.far) for (const s of [-1, 1]) b.push(...bolt(s * .1, 0, z, side(s), .009)); }
    if (!B.far) for (let k = 0; k < 9; k++) b.push([turn([[-.005, .09], [-.004, .1], [.004, .1], [.005, .09]], 0, 0, .125 + k * .0125, 26), 'copper']);
    lit.push([box(.02, .014, 1.04, 0, UP, .75, 0, 0), 'hot'], [box(.007, .02, 1.0, 0, UP, .74, 0, 0), 'pale']);
    return { head: h, bars: [[b, 0, UP, .22]], lit, muz: 1.4, top: .502 };
  };

  // ------------------------------------------------------------------ the heavy machine guns: one gun, three ways to carry it
  const tan = 'tan', slab = (w, h, d, x, y, z, hue, c) => [box(w, h, d, x, y, z, 0, c), hue];
  /** A heavy machine gun, its middle at x, k times as thick: what stays still goes into h, the barrel that kicks comes back. s: the side its handle is on. */
  function heavy(h, x, s, k) {
    const L = [], y = UP, hx = (a, z, r) => [Math.sin(a) * r, y + Math.cos(a) * r, z];
    L.push([cut('side', [[-.46, .285], [.19, .285], [.2, .295], [.2, .43], [-.46, .43]], .096, 0, [], .005), 'blue'], [cut('side', [[-.3, .428], [.185, .428], [.2, .445], [.165, .466], [-.27, .466], [-.3, .45]], .09, 0, [], .006), 'gun'], [drum(.011, .104, 0, .442, .188, 12), 'steel'], slab(.03, .012, .05, 0, .47, -.25, 'dark', .003));
    for (const q of [-1, 1]) { L.push(slab(.007, .112, .62, q * .05, .358, -.13, 'gun', .002), slab(.004, .018, .3, q * .0545, .385, -.25, 'black', 0), slab(.009, .03, .2, q * .0535, .318, -.3, 'blue', .002), slab(.006, .05, .11, q * .054, .345, .12, 'blue', .002)); if (!B.far && (!x || q === s)) for (let n = 0; n < 9; n++) for (const v of [.31, .406]) L.push(...bolt(q * .0535, v, -.42 + n * .07, side(q), .0058)); }
    // the handle that draws the bolt, and the back plate with its buffer and two spade grips
    L.push(slab(.014, .05, .034, s * .062, .372, -.06, 'steel', .003), [drum(.015, .07, s * .1, .385, -.06, 14), 'dark'], [drum(.019, .008, s * .136, .385, -.06, 14), 'gun'], slab(.112, .165, .018, 0, .358, -.468, 'gun', .004), [turn([[-.53, 0], [-.53, .02], [-.522, .027], [-.476, .027]], 0, .345, 0, 20), 'steel'], slab(.03, .05, .008, 0, .405, -.492, 'steel', .002));
    for (const q of [-1, 1]) { for (const v of [.285, .43]) L.push(slab(.024, .012, .1, q * .05, v, -.515, 'gun', .003)); L.push([turn([[-.066, 0], [-.066, .015], [-.058, .0195], [-.02, .021], [.02, .0195], [.058, .0195], [.066, .015], [.066, 0]], 0, 0, 0, 16).rotateX(-PI / 2).translate(q * .05, .3575, -.556), 'dark']); if (!B.far) for (const v of [.325, .345, .365, .385]) L.push([turn([[-.002, .019], [-.002, .0222], [.002, .0222], [.002, .019]], 0, 0, 0, 14).rotateX(-PI / 2).translate(q * .05, v, -.556), 'black']); }
    // the sleeve with its rows of holes, and the blade sight on the front of it
    L.push([turn([[.19, .056], [.232, .056], [.24, .049], [.455, .049], [.47, .043], [.47, .03]], 0, y, 0, 30), 'gun'], [turn([[.2, .057], [.2, .061], [.222, .061], [.222, .057]], 0, y, 0, 30), 'steel'], slab(.008, .03, .018, 0, .436, .215, 'dark', .002), slab(.05, .016, .03, 0, .424, .215, 'gun', .003));
    for (let n = 0; n < 5; n++) for (let j = 0; j < (B.far ? 4 : 6); j++) { const a = j / (B.far ? 4 : 6) * 2 * PI + (n % 2) * .52; L.push([turn([[0, .0135], [.0014, .0135], [.0014, 0]], 0, 0, 0, B.far ? 8 : 12).rotateX(-PI / 2).translate(0, .0485, 0).rotateZ(-a).translate(0, y, .268 + n * .041), 'black']); }
    for (const e of L) h.push([e[0].translate(0, -y, 0).scale(k, k, 1).translate(x, y, 0), e[1]]);
    const b = [[turn([[.05, .034], [.19, .034], [.196, .029], [.26, .029], [.268, .0245], [.9, .0195], [.904, .026], [.91, .028], [.985, .028], [.992, .025], [.992, .0135], [.93, .012]], 0, 0, 0, 24), 'blue'], [cyl(.0125, .0125, .004, 0, 0, .935, 14), 'black']]; if (!B.far) b.push([turn([[.216, .029], [.216, .0325], [.236, .0325], [.236, .029]], 0, 0, 0, 20), 'steel'], ...hose([[.0, .026, .3], [.03, .05, .31], [.045, .055, .38], [.03, .05, .45], [0, .024, .46]], .0055, 'dark'));
    for (const e of b) e[0].scale(k, k, 1); return b;
  }
  const plate = (hue) => [turn([[0, 0], [0, .172], [.012, .18], [.036, .18], [.046, .17], [.046, 0]], 0, 0, 0, 40).rotateX(-PI / 2).translate(0, .16, 0), hue];
  // One gun in a field cradle on a post, a can at its left, the rod that holds its height and the pins on their chains.
  M.longhorn = () => {
    const h = [plate('gun')], k = 1.3, b = heavy(h, 0, -1, k); h.push([turn([[0, .1], [.02, .1], [.03, .07], [.07, .062], [.08, .07], [.1, .07], [.1, 0]], 0, 0, 0, 30).rotateX(-PI / 2).translate(0, .195, 0), 'white'], [cut('side', [[-.3, .222], [.2, .222], [.24, .245], [.24, .27], [-.3, .27]], .14, 0, [], .006), 'white']);
    for (const s of [-1, 1]) { h.push([cut('side', [[-.34, .24], [-.1, .225], [.18, .225], [.27, .3], [.27, .385], [.235, .405], [.2, .385], [.16, .315], [-.3, .3], [-.34, .28]], .016, s * .088, B.far ? [] : [[-.24, .268, .017], [-.15, .264, .02], [-.05, .262, .023], [.06, .266, .025], [.165, .28, .02]], .004), 'white'], [drum(.024, .02, s * .102, .365, .236, 18), 'steel'], ...bolt(s * .098, .278, -.31, side(s), .012)); if (!B.far) h.push(...hose([[s * .104, .35, .236], [s * .118, .29, .215], [s * .112, .245, .17], [s * .1, .262, .12]], .0035, 'steel')); }
    h.push([rod(0, .2, -.15, 0, .262, -.35, .014), 'steel'], [rod(0, .205, -.165, 0, .235, -.265, .023), 'dark'], [drum(.03, .014, 0, .25, -.31, 18), 'gun'], [rod(-.13, .205, -.1, .13, .205, -.1, .009), 'steel']);
    h.push(...can(.275, .32, -.02, .14, .2, .29, 1), slab(.16, .014, .3, .275, .213, -.02, 'white', .003), slab(.014, .05, .3, .352, .235, -.02, 'white', .003), slab(.2, .02, .06, .17, .222, -.02, 'gun', .003), ...belt([[.285, .432, -.02], [.262, .488, -.02], [.2, .503, -.02], [.14, .472, -.02], [.075, .43, -.02]], .2, .0155), slab(.05, .05, .2, .078, .405, -.02, 'gun', .006));
    return { head: h, bars: [[b, 0, UP, .3]], muz: 1.3, top: .496 };
  };
  // Two of them on a ring as wide as the hatch: pierced frame, a can and a long belt on either side, and the wheel that lifts both.
  M.tandem = () => {
    const h = [plate('gun')], k = 1.16, bars = [], R = (a) => turn(a, 0, 0, 0, 56).rotateX(-PI / 2).translate(0, .15, 0); h.push([R([[0, .335], [0, .435], [.008, .442], [.04, .442], [.048, .434], [.048, .345], [.04, .335], [0, .335]]), tan], [R([[-.028, .37], [-.028, .428], [0, .428]]), 'dark']);
    if (!B.far) all(14, (a) => h.push(...bolt(Math.sin(a) * .39, .198, Math.cos(a) * .39, 'y', .009))); for (const s of [-1, 1]) {
      bars.push([heavy(h, s * .096, s, k), s * .096, UP, .3]);
      h.push([cut('side', [[-.38, .19], [.4, .19], [.4, .225], [.14, .275], [-.14, .275], [-.38, .225]], .018, s * .15, B.far ? [] : [[-.29, .213, .014], [-.21, .224, .02], [-.11, .232, .025], [0, .234, .028], [.11, .232, .025], [.21, .222, .02], [.29, .211, .014]], .004), tan], [cut('side', [[-.1, .26], [.14, .26], [.12, .39], [.09, .415], [-.02, .415], [-.06, .39]], .022, s * .198, B.far ? [] : [[.03, .32, .028]], .005), tan], [drum(.034, .022, s * .212, .372, .035, 20), 'steel'], [drum(.018, .03, s * .214, .372, .035, 6), 'dark']);
      if (!B.far) for (const z of [-.34, .34]) h.push(...bolt(s * .16, .208, z, side(s), .01)); h.push(slab(.2, .018, .1, s * .29, .25, 0, tan, .004));
      h.push(...can(s * .4, .36, -.03, .17, .2, .28, s), slab(.19, .014, .31, s * .4, .253, -.03, tan, .003), slab(.012, .15, .31, s * .492, .325, -.03, tan, .003), slab(.19, .15, .012, s * .4, .325, .125, tan, .003), slab(.19, .15, .012, s * .4, .325, -.185, tan, .003)); if (!B.far) { for (const [a, v] of [[.06, .36], [.06, .29], [-.12, .36], [-.12, .29]]) h.push(...bolt(s * .498, v, a, side(s), .008)); for (let n = 0; n < 3; n++) h.push(slab(.003, .007, .15 - n * .03, s * .4995, .348 - n * .018, -.03, 'brass', 0)); }
      h.push(...belt([[s * .4, .47, -.03], [s * .395, .545, -.03], [s * .34, .585, -.03], [s * .27, .565, -.03], [s * .21, .5, -.03], [s * .165, .44, -.03]], .2, .0165), slab(.045, .05, .2, s * .165, .405, -.03, 'gun', .006));
    }
    h.push([cut('front', [[-.21, .44], [.21, .44], [.21, .5], [.17, .52], [-.17, .52], [-.21, .5]], .07, -.36, [], .006), tan], slab(.44, .05, .05, 0, .245, .03, tan, .006), slab(.12, .09, .12, 0, .235, .33, tan, .008), [rod(0, .515, -.36, 0, .6, -.36, .014), 'steel'], [ring(.062, .008, 0, .63, -.36, 30), 'dark'], [drum(.016, .124, 0, .63, -.36, 10).scale(1, .5, .5).translate(0, .315, -.18), 'dark'], slab(.014, .124, .012, 0, .63, -.36, 'dark', .003), [cyl(.02, .02, .03, 0, .63, -.36, 16), 'steel']); if (!B.far) for (const x of [-.17, -.06, .06, .17]) h.push(...bolt(x, .48, -.397, '-z', .01), ...bolt(x * .26, .235 + (Math.abs(x) > .1 ? .025 : -.025), .391, 'z', .009));
    return { head: h, bars, muz: 1.3, top: .478 };
  };
  // One behind two armour plates, aimed from inside the car: its camera and lamp below, the drives behind, and a great box of rounds with a winding wheel.
  M.warden = () => {
    const h = [plate('gun')], k = 1.3, b = heavy(h, 0, -1, k); h.push([cut('side', [[-.3, .2], [.22, .2], [.25, .225], [.25, .262], [-.3, .262]], .2, 0, [], .008), tan], slab(.15, .016, .5, 0, .27, -.03, 'dark', .003));
    for (const s of [-1, 1]) {
      h.push([cut('side', [[-.16, .24], [.16, .24], [.12, .4], [.085, .43], [-.03, .43], [-.07, .4]], .024, s * .105, B.far ? [] : [[.02, .3, .03]], .005), tan], [drum(.042, .03, s * .126, .37, .03, 24), tan], [drum(.022, .04, s * .13, .37, .03, 6), 'dark']);
      const P = [[s * .088, .235], [s * .275, .235], [s * .3, .262], [s * .3, .545], [s * .262, .59], [s * .1, .59], [s * .088, .575]]; h.push([cut('front', s > 0 ? P : P.slice().reverse(), .022, .285, [], .005).translate(-s * .088, 0, -.285).rotateY(s * .2).translate(s * .088, 0, .285), tan], [rod(s * .2, .33, .25, s * .12, .33, .1, .012), 'dark'], [rod(s * .2, .5, .25, s * .12, .4, .09, .01), 'dark']);
      if (!B.far) for (const [x, y] of [[.11, .262], [.19, .262], [.272, .275], [.277, .36], [.277, .45], [.272, .535], [.19, .565], [.11, .565], [.108, .48]]) { const d = x - .088; h.push(...bolt(s * (.088 + d * .98), y, .297 - d * .2, 'z', .0095)); }
    }
    // camera and lamp under the barrel, the drum of the drive on top
    h.push([turn([[.2, 0], [.2, .05], [.21, .058], [.37, .058], [.376, .052], [.376, .046], [.36, .044]], -.02, .265, 0, 26), tan], [turn([[.362, .045], [.37, .028], [.372, 0]], -.02, .265, 0, 24), 'lens'], [turn([[.24, 0], [.24, .024], [.35, .024], [.354, .02]], .06, .24, 0, 18), 'dark'], [turn([[.351, .02], [.351, 0]], .06, .24, 0, 16), 'pale'], [drum(.07, .1, -.185, .47, -.02, 30), tan], [drum(.05, .112, -.185, .47, -.02, 24), 'steel'], slab(.05, .12, .09, -.15, .4, -.02, tan, .006), ...hose([[-.19, .42, -.08], [-.2, .34, -.2], [-.13, .28, -.26], [-.06, .255, -.22]], .012));
    // the box
    const q = .4, w = .17; h.push([cut('side', [[-.4, .12], [-.24, .12], [-.19, .185], [-.04, .185], [.01, .12], [.22, .12], [.24, .14], [.24, .455], [-.4, .455]], w, q, [], .01), tan], slab(w + .016, .026, .4, q, .467, .05, tan, .006), slab(w + .01, .014, .012, q, .46, -.155, 'dark', .002), slab(.12, .03, .3, .27, .235, -.06, tan, .005));
    const at = (g) => g.rotateY(PI / 2).translate(q + w / 2, .235, .12); h.push([at(ring(.062, .008, 0, 0, .022, 30)), tan], [at(cyl(.022, .022, .04, 0, 0, .015, 16)), tan], [at(box(.118, .012, .008, 0, 0, .022, 0, .002)), tan], [at(box(.012, .118, .008, 0, 0, .022, 0, .002)), tan]);
    for (const z of [.17, -.06]) h.push(slab(.012, .075, .03, q + w / 2 + .006, .43, z, 'dark', .003), slab(.02, .02, .036, q + w / 2 + .01, .4, z, 'steel', .003)); if (!B.far) { for (let n = 0; n < 9; n++) h.push(slab(.002, .012, .007, q + w / 2 + .0005, .415, .02 + n * .0125, 'black', 0)); for (const [z, y] of [[-.37, .15], [-.37, .42], [-.27, .15], [.2, .15], [.2, .36]]) h.push(...bolt(q + w / 2, y, z, 'x', .009)); for (const z of [-.3, -.24]) h.push(slab(.003, .2, .012, q + w / 2, .33, z, tan, .001)); }
    h.push(...belt([[q + .01, .44, -.27], [q, .52, -.27], [q - .06, .565, -.25], [q - .15, .56, -.2], [q - .24, .515, -.13], [.14, .465, -.06], [.08, .43, -.02]], .2, .0165), slab(.05, .05, .2, .078, .405, -.02, 'gun', .006));
    return { head: h, bars: [[b, 0, UP, .3]], muz: 1.3, top: .496 };
  };
  // Two light machine guns on the bonnet, one before each end of the windscreen, every one on a post of its own with its belt hanging down on the outside.
  M.outlaws = () => {
    const gun = (s) => {
      const h = [], y = UP; h.push([turn([[0, 0], [0, .1], [.01, .105], [.022, .105], [.03, .06], [.05, .045], [.05, 0]], 0, 0, 0, 30).rotateX(-PI / 2).translate(0, .095, 0), 'gun'], [puck(.03, .03, .78, 0, -.14, 0, 18), 'steel'], [puck(.04, .04, .07, 0, .215, 0, 18), 'dark'], [cut('side', [[-.1, .235], [.16, .235], [.19, .262], [.19, .3], [.15, .3], [.13, .278], [-.07, .278], [-.1, .3], [-.14, .3], [-.14, .262]], .09, 0, [], .005), 'gun'], [drum(.016, .116, 0, .285, .165, 12), 'steel'], [drum(.016, .116, 0, .285, -.115, 12), 'steel']);
      if (!B.far) all(6, (a) => h.push(...bolt(Math.sin(a + .3) * .08, .118, Math.cos(a + .3) * .08, 'y', .009)));
      // body, feed cover with its hinge and ribs, the motor of the trigger where a stock would be
      h.push([cut('side', [[-.27, .302], [.25, .302], [.27, .32], [.27, .41], [-.27, .41], [-.29, .395], [-.29, .318]], .09, 0, [], .006), 'blue'], [cut('side', [[-.17, .408], [.2, .408], [.225, .42], [.19, .452], [-.14, .452], [-.17, .436]], .098, 0, [], .007), 'gun'], [drum(.011, .11, 0, .42, .212, 12), 'steel'], [cut('side', [[-.38, .325], [-.28, .31], [-.28, .405], [-.37, .395], [-.385, .38]], .07, 0, [], .008), 'dark'], slab(.03, .02, .05, 0, .455, -.15, 'dark', .003), slab(.05, .05, .2, s * .068, .385, .05, 'gun', .006), slab(.014, .03, .22, -s * .052, .345, -.08, 'gun', .003), [drum(.009, .05, -s * .07, .36, .06, 12), 'steel'], [drum(.014, .02, -s * .1, .36, .06, 12), 'dark'], ...hose([[0, .33, -.37], [s * .02, .25, -.38], [s * .02, .19, -.26], [0, .18, -.05]], .009));
      for (const q of [-1, 1]) if (!B.far) { for (const [z, v] of [[-.22, .33], [-.22, .385], [-.02, .325], [.12, .325], [.23, .385]]) h.push(...bolt(q * .046, v, z, side(q), .007)); h.push(slab(.004, .02, .26, q * .0465, .356, -.06, 'black', 0)); } if (!B.far) for (let n = 0; n < 5; n++) h.push(slab(.104, .008, .016, 0, .452, -.06 + n * .045, 'dark', .002));
      // the gas tube under the barrel and the pierced shield over it
      h.push([turn([[.26, .02], [.58, .02], [.585, .026], [.62, .026], [.625, .018], [.625, 0]], 0, .315, 0, 16), 'gun'], [turn([[.262, .046], [.3, .046], [.31, .036], [.31, .02]], 0, y, 0, 24), 'steel'], [cut('side', [[.3, .398], [.66, .392], [.67, .4], [.66, .418], [.32, .426]], .062, 0, [], .006), 'dark']); for (let n = 0; n < (B.far ? 3 : 6); n++) { h.push(slab(.04, .004, .03, 0, .4245 - n * .0012, .35 + n * .052, 'black', 0)); if (!B.far) for (const q of [-1, 1]) h.push(slab(.003, .01, .03, q * .0315, .408 - n * .0008, .35 + n * .052, 'black', 0)); }
      // the belt: over the edge, down the side and into a soft box
      h.push(...belt([[s * .07, .39, .05], [s * .12, .418, .05], [s * .165, .395, .05], [s * .182, .34, .05], [s * .184, .27, .05], [s * .184, .2, .05]], .17, .0135), [cut('side', [[-.06, .085], [.16, .085], [.17, .1], [.17, .2], [-.07, .2], [-.07, .1]], .1, s * .19, [], .012), 'white'], slab(.108, .014, .25, s * .19, .2, .05, 'dark', .004), slab(.008, .05, .03, s * .244, .185, .05, 'steel', .002), [rod(s * .05, .25, .02, s * .15, .15, .02, .009), 'steel']); return h;
    };
    const b = [[turn([[0, .026], [.1, .026], [.108, .021], [.56, .0175], [.565, .024], [.58, .024], [.585, .019], [.64, .019], [.645, .025], [.76, .026], [.766, .022], [.766, .013], [.72, .012]], 0, 0, 0, 22), 'blue'], [cyl(.0118, .0118, .004, 0, 0, .722, 12), 'black'], slab(.01, .036, .014, 0, .036, .575, 'dark', .002)]; for (let j = 0; j < (B.far ? 3 : 5); j++) { const a = j / 5 * 2 * PI; b.push([box(.007, .004, .07, 0, .0255, .7, 0, 0).rotateZ(a), 'black']); }
    return { head: gun(1), head2: gun(-1), bars: [[b, 0, UP, .26], [b, 0, UP, .26]], muz: 1.03, top: .455 };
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
  setInterval(() => { if (on && (!garage || !/^(garage|market|season)$/.test(lscr))) { if (garage || !window.arena || !arena.on) hide(); else { on = ''; rig = null; } } }, 300);

  window.ARMS = { D, W: D.WEAPONS, SKILLS: D.SKILLS, weapon: D.weapon, isGun, own, gun, skill, price, cur: D.cur, buy, add, use, show, hide, test, st, seen(id) { if (st.fresh.includes(id)) { st.fresh = st.fresh.filter((q) => q !== id); keep(); } }, get shown() { return on; }, get rig() { return rig; }, get sys() { return sys; } };
})();
