// The old city of Riftfall at street level: shop fronts with their signs, awnings, fire escapes, what stands on the roofs,
// street lamps that still burn, traffic lights, litter, and the parked cars. riftmap.js calls it while it draws the island;
// what can be hit (the posts) is in shared/riftworld.js, everything here is only looks.
// Exposes window.OLDCITY {shops(K), lit(K, list), tower(b, ctx), street(ctx), car(ctx), PUDDLE}.
(() => {
  if (!window.THREE || !window.RIFTWORLD) return;
  const X = THREE, WD = RIFTWORLD, PI = Math.PI, { hash } = WD, box = (a, h, b, x = 0, y = 0, z = 0) => new X.BoxGeometry(a, h, b).translate(x, y + h / 2, z), cyl = (r0, r1, h, x = 0, y = 0, z = 0, n = 10) => new X.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z);
  const less = () => typeof gfx !== 'undefined' && gfx < 1;

  // ------------------------------------------------------------------ shop fronts: eight, 12 m wide and 4.2 m high each
  const SHOPS = [['NIGHT OWL DINER', '#7a1f1c', '#ffb36b', 1], ['', '#5c5a57', '', 0], ['CITY MOTORS', '#23384f', '#9fd4ff', 1], ['', '#6b5b49', '', 0], ['VOLT ELECTRIC', '#1d1f24', '#ff5a4a', 1], ['CORNER MARKET', '#2e4a35', '', 0], ['HOTEL MERIDIAN', '#3c2d3d', '#ffd9a0', 1], ['PAWN & LOAN', '#4b3a24', '', 0]];
  /** The pictures: what is seen, and what gives light. Four across, two down. */
  function shops(K) {
    const S = less() ? .5 : 1, w = 512, h = 512, draw = (glow) => K.pic(2048 * S, 1024 * S, (g) => {
      const R2 = WD.dice(61), v = (a, b) => a + R2() * (b - a); g.scale(S, S); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024);
      const rect = (c, x, y, a, b) => { if (glow) return; g.fillStyle = c; g.fillRect(x, y, a, b); };
      SHOPS.forEach(([name, col, light, on], k) => {
        g.save(); g.translate(k % 4 * w, (k >> 2) * h); g.beginPath(); g.rect(0, 0, w, h); g.clip();
        rect(['#7d7263', '#6a6764', '#77716b', '#8a7a66'][k % 4], 0, 0, w, h); if (!glow) for (let q = 0; q < 1400; q++) rect(R2() < .5 ? `rgba(20,15,10,${v(.03, .12)})` : `rgba(255,240,215,${v(.02, .08)})`, R2() * w, R2() * h, v(1, 6), v(1, 7)); else for (let q = 0; q < 1400; q++) { R2(); R2(); R2(); R2(); R2(); R2(); }
        if (!glow) { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; for (let y = 0; y < h; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
        // sign board
        rect('rgba(0,0,0,.45)', 14, 52, w - 28, 92); rect(col, 18, 46, w - 36, 88); rect('rgba(255,255,255,.14)', 18, 46, w - 36, 3); rect('rgba(0,0,0,.35)', 18, 128, w - 36, 6);
        if (name) { g.font = '900 46px Inter,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (!glow) { g.fillStyle = on ? light : 'rgba(236,226,204,.72)'; g.fillText(name, w / 2, 92, w - 70); } else if (on) { g.shadowColor = light; g.shadowBlur = 26; g.fillStyle = light; g.fillText(name, w / 2, 92, w - 70); g.shadowBlur = 0; } }
        const glass = (x, y, a, b, warm) => { if (glow) { if (!warm) return; const q = g.createLinearGradient(0, y, 0, y + b); q.addColorStop(0, warm); q.addColorStop(1, 'rgba(30,14,6,1)'); g.globalAlpha = .75; g.fillStyle = q; g.fillRect(x, y, a, b); g.globalAlpha = 1; g.fillStyle = '#000'; for (let m = 0; m < a / 44; m++) { const t = 30 + hash(m, k) * 70; g.fillRect(x + m * 44 + 8, y + b - t, 24 + hash(k, m) * 10, t); } return; }
          rect('#15171a', x - 7, y - 7, a + 14, b + 14); const q = g.createLinearGradient(x, y, x + a, y + b); q.addColorStop(0, '#2b3138'); q.addColorStop(.45, '#14171b'); q.addColorStop(.5, '#3a4149'); q.addColorStop(.6, '#171a1f'); q.addColorStop(1, '#0c0d10'); g.fillStyle = q; g.fillRect(x, y, a, b); if (warm) rect('rgba(255,170,90,.3)', x, y, a, b); rect('rgba(255,255,255,.1)', x, y, a, 3); };
        const door = (x, a) => { rect('#101114', x - 6, 196, a + 12, 316); rect('#2c2622', x, 202, a, 310); rect('#0d0f12', x + 10, 214, a - 20, 180); rect('#b9a37a', x + a - 18, 372, 6, 34); };
        const shut = (x, a, tag) => { rect('#141416', x - 6, 170, a + 12, 342); for (let y = 176; y < 512; y += 11) { rect('#80827f', x, y, a, 7); rect('#4a4c4b', x, y + 7, a, 4); } if (!glow) { for (let q = 0; q < 40; q++) rect(`rgba(96,48,20,${v(.12, .4)})`, x + R2() * a, 176 + R2() * 330, v(2, 9), v(8, 46)); if (tag) { g.save(); g.translate(x + a / 2, 372); g.rotate(-.07); g.font = 'italic 900 92px Inter,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#17181b'; g.strokeText(tag, 0, 0, a - 30); g.fillStyle = k % 3 ? '#c3241d' : '#d6d2c6'; g.fillText(tag, 0, 0, a - 30); g.restore(); } } };
        const planks = (x, a) => { glass(x, 176, a, 256, ''); if (!glow) for (let q = 0; q < 5; q++) { g.save(); g.translate(x + a / 2, 206 + q * 50); g.rotate(v(-.07, .07)); g.fillStyle = ['#7b5e3f', '#6b5138', '#8a6b48'][q % 3]; g.fillRect(-a / 2 - 10, -17, a + 20, 34); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-a / 2 - 10, 13, a + 20, 4); g.restore(); } };
        if (k === 0) { glass(28, 176, 280, 230, light); door(338, 120); } else if (k === 1) { shut(30, 214, 'RIFT'); shut(270, 214, ''); } else if (k === 2) { glass(26, 170, 222, 270, light); glass(262, 170, 222, 270, light); } else if (k === 3) { door(202, 108); planks(36, 134); planks(342, 134); }
        else if (k === 4) { door(26, 104); glass(158, 176, 326, 240, '#ffe0bd'); } else if (k === 5) { planks(30, 262); shut(330, 152, 'K6'); } else if (k === 6) { glass(28, 176, 126, 262, light); glass(358, 176, 126, 262, light); glass(182, 176, 148, 336, light); if (!glow) rect('#0f1012', 253, 176, 6, 336); } else { shut(28, 300, 'NO WAY'); door(362, 116); }
        if (!glow) { const q = g.createLinearGradient(0, 400, 0, 512); q.addColorStop(0, 'rgba(20,14,9,0)'); q.addColorStop(1, 'rgba(20,14,9,.7)'); g.fillStyle = q; g.fillRect(0, 380, w, 132); } g.restore();
      });
    }); const map = draw(false), glow = draw(true); map.anisotropy = 8; return { map, glow };
  }
  /** Rooms with somebody's light still on, as a picture of light to go with the picture of the walls. */
  const lit = (K, list) => K.pic(512, 256, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.scale(.5, .5); list.forEach(([x, y, a, b], k) => { if (hash(k, 5) > .3) return; const q = g.createLinearGradient(0, y, 0, y + b), c = hash(k, 9); q.addColorStop(0, c < .7 ? '#ffc98a' : '#cfe0ff'); q.addColorStop(1, c < .7 ? '#8a4a1e' : '#4d5f86'); g.fillStyle = q; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x + a / 2 - 1.5, y, 3, b); if (hash(k, 2) < .5) g.fillRect(x, y, a * .32, b); }); }, true);

  // ------------------------------------------------------------------ one building: the ground floor and what hangs on it
  /** @param b the building @param c {f shop faces, add(geo, colour), neon(geo, colour), y1 top of the main part} */
  function tower(b, c) {
    const { x, z, a, y } = b, d = b.b, R = (k) => hash(Math.round(x * 5) + k * 17, Math.round(z * 5) + k * 3), top = c.y1 - y, few = less(); let n = 0;
    [[-a, d, 1, 0, 2 * a], [a, d, 0, -1, 2 * d], [a, -d, -1, 0, 2 * a], [-a, -d, 0, 1, 2 * d]].forEach(([ox, oz, ex, ez, len], side) => {
      // out of the wall is (-ez, ex)
      const m = Math.max(1, Math.round(len / 12)), s = len / m, nx = -ez, nz = ex, turn = Math.atan2(nx, nz), on = (g, u, h, out) => g.rotateY(turn).translate(ox + ex * u + nx * out, h, oz + ez * u + nz * out);
      for (let k = 0; k < m; k++) {
        const q = Math.floor(R(n * 7 + 2) * 8) % 8, u0 = q % 4 / 4, v0 = q < 4 ? .5 : 0, mid = s * (k + .5); c.f.quad([x + ox + ex * s * k, y - .02, z + oz + ez * s * k], [ex * s, 0, ez * s], [0, 4.22, 0], u0 + .002, v0 + .002, u0 + .248, v0 + .498, 1); n++;
        if (q !== 2 && q !== 3 && R(n * 5 + 40) < .55) { const col = ['#8f2a22', '#2c4a5c', '#8a6b2f', '#3c5a40'][Math.floor(R(n + 60) * 4) % 4], W = s * .74; c.add(on(box(W, .07, 1.5).rotateX(.32), mid, 2.95, .72), col); c.add(on(box(W, .24, .04), mid, 2.5, 1.42), '#d9d0bd'); }
        if (SHOPS[q][3] && R(n * 3 + 80) < .5) { c.add(on(box(.18, 3, 1), mid + s * .4, 4.7, .62), '#1a1b1f'); c.neon(on(box(.22, 2.7, .09), mid + s * .4, 4.85, .2), SHOPS[q][2]); c.neon(on(box(.22, 2.7, .09), mid + s * .4, 4.85, 1.04), SHOPS[q][2]); }
      }
      if (few) return;
      // Balconies: a slab, its rail and the sheet or bars in front, under the windows of brick and plaster houses.
      if (b.v === 0 || b.v === 2) for (let k = 0; k < m * 2; k++) { if (R(side * 11 + k + 200) > .3) continue; const f = 1 + Math.floor(R(side * 7 + k + 220) * Math.max(1, top / 3.2 - 2)), u = s / 4 * (.5 + Math.floor(R(k + side * 5 + 240) * m * 4)), h = 4.24 + f * 3.2, bar = R(k + 260) < .5; if (f * 3.2 + 6 > top) continue; c.add(on(box(2.3, .16, 1.15), u, h, .57), '#8d877b'); c.add(on(box(2.3, .07, .07), u, h + 1, 1.1), '#2f3133'); for (const e of [-1.12, 1.12]) c.add(on(box(.06, 1, 1.1), u + e, h + .1, .57), bar ? '#2f3133' : '#77746c'); if (bar) for (let j = -3; j < 4; j++) c.add(on(box(.05, .9, .05), u + j * .32, h + .12, 1.1), '#2f3133'); else c.add(on(box(2.24, .78, .05), u, h + .14, 1.1), ['#8c8576', '#6b7a74', '#96553f'][Math.floor(R(k + 280) * 3) % 3]); }
      for (let k = 0; k < 4; k++) if (R(side * 9 + k + 100) < .55) { const f = 1 + Math.floor(R(side * 5 + k + 120) * Math.max(1, top / 3.2 - 2)); if (f * 3.2 + 6 < top) c.add(on(box(.95, .6, .55), (Math.floor(R(k + side * 3 + 140) * len / 3) + .5) * 3, 4.3 + f * 3.2 + .1, .28), '#a7a49c'); }
      if (side === Math.floor(R(7) * 4) && top > 15) { const fl = Math.min(7, Math.floor((top - 5.5) / 3.2)), u = len * (.3 + .4 * R(8)), C = '#2c2a2b'; for (let k = 0; k < fl; k++) { const h = 5 + k * 3.2; c.add(on(box(4.4, .08, 1.15), u, h, .6), C); c.add(on(box(4.4, .06, .05), u, h + 1, 1.15), C); for (const e of [-2.17, 2.17]) c.add(on(box(.05, 1, 1.1), u + e, h, .6), '#3a3738'); if (k < fl - 1) c.add(on(box(.62, .07, 4.1).rotateX(k % 2 ? .9 : -.9).rotateY(PI / 2), u, h + 1.6, .72), C); } }
    });
    const R0 = c.top; if (few) return;
    if (R(21) < .6) c.add(box(3.4, 2.5, 3, -a * .3, R0, -d * .25), '#7c7266'); if (R(22) < .7) { c.add(box(2.4, 1.3, 1.7, a * .35, R0 + .1, d * .3), '#9a9a96'); c.add(cyl(.55, .55, .12, a * .35, R0 + 1.4, d * .3), '#2a2b2d'); }
    if (R(23) < .4) { for (const e of [-1, 1]) for (const q of [-1, 1]) c.add(box(.16, 2.4, .16, a * .1 + e, R0, -d * .5 + q), '#3a3330'); c.add(cyl(1.5, 1.5, 2.6, a * .1, R0 + 2.4, -d * .5, 12), '#6a4b33'); c.add(new X.ConeGeometry(1.7, 1, 12).translate(a * .1, R0 + 5.5, -d * .5), '#3f3632'); }
  }

  // ------------------------------------------------------------------ the streets
  function street({ K, w, flock, model, hazy, push }) {
    const paint = () => hazy(new X.MeshLambertMaterial({ vertexColors: true }), 'lumps'), P = w.props;
    const post = [[cyl(.13, .09, 7.4, 0, 0, 0, 8), '#33353a'], [cyl(.24, .2, .7, 0, 0, 0, 8), '#26272b'], [box(.09, .09, 2.3, 0, 7.3, 1.05), '#33353a'], [box(.34, .13, .95, 0, 7.18, 2.1), '#26272b']];
    push(flock(P.street, model(post), paint(), 300, () => {}));
    const L = (P.street || []).filter((q) => q.v); if (L.length) {
      const spot = K.pic(128, 128, (g, W) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffff'); q.addColorStop(.25, '#8c8c8c'); q.addColorStop(.6, '#262626'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, W, W); });
      const glow = (o) => new X.MeshBasicMaterial(Object.assign({ map: spot, blending: X.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: X.DoubleSide }, o)), halo = [0, PI / 2].map((t) => new X.PlaneGeometry(2.2, 2.2).rotateY(t).translate(0, 7.15, 2.1));
      push(flock(L, new X.PlaneGeometry(15, 15).rotateX(-PI / 2).translate(0, .07, 2.6), glow({ color: 0x6b4522, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 200, () => {})); push(flock(L, X.BufferGeometryUtils.mergeBufferGeometries(halo), glow({ color: 0xffc489 }), 300, () => {}));
      push(flock(L, box(.26, .04, .8, 0, 7.13, 2.1), new X.MeshBasicMaterial({ color: 0xffe2bd, fog: false }), 300, () => {})); }
    const sig = [[cyl(.14, .11, 6.4, 0, 0, 0, 8), '#3a3b3e'], [box(.12, .12, 6.6, 0, 6.1, 3.2), '#3a3b3e']]; for (const z of [3.6, 6.2]) { sig.push([box(.42, 1.2, .3, 0, 5, z), '#15161a']); [['#5a1713', 5.86], ['#5c4312', 5.5], ['#123f22', 5.12]].forEach(([c, y]) => { for (const s of [-1, 1]) sig.push([new X.CylinderGeometry(.12, .12, .05, 10).rotateX(PI / 2).translate(0, y + .1, z + s * .17), c]); }); } push(flock(P.signal, model(sig), paint(), 260, () => {}));
    if (less() || !WD.CITY) return; const paper = [], C = WD.CITY; for (let k = 0; k < 1500; k++) { const s = hash(k, 1) < .5, q = WD.STREET(Math.floor(hash(k, 2) * 9) - 4), e = hash(k, 5) < .5 ? -1 : 1, off = e * (9.2 + hash(k, 3) * 3.6), t = 16 + (hash(k, 4) * 2 - 1) * C, x = s ? q + off : t, z = s ? t : q + off; if (Math.abs(x - 16) > C || Math.abs(z - 16) > C || w.decks.some((d) => WD.inDeck(d, x, z, 1))) continue; paper.push({ x, y: w.height(x, z) + .05, z, ry: hash(k, 6) * 6.3, s: .22 + hash(k, 7) * .4, v: k % 5 }); }
    push(flock(paper, new X.PlaneGeometry(1, .72).rotateX(-PI / 2), hazy(new X.MeshLambertMaterial({ side: X.DoubleSide }), 'plain'), 70, (o, q) => o.scale.setScalar(q.s), (q) => ['#b9b2a4', '#8f8878', '#6e4f35', '#7b6a4e', '#a5402f'][q.v]));
  }
  /** A car somebody left: a proper outline from the side, glass, wheels, lights. */
  function car() {
    const side = (pts, wide, x0 = 0) => { const s = new X.Shape(); pts.forEach(([a, b], k) => k ? s.lineTo(a, b) : s.moveTo(a, b)); return new X.ExtrudeGeometry(s, { depth: wide, bevelEnabled: false }).translate(0, 0, -wide / 2).rotateY(-PI / 2).translate(x0, 0, 0); };
    const P = [[side([[-2.2, .34], [2.15, .3], [2.22, .62], [2.05, .8], [1.05, .93], [-1.6, .98], [-2.2, .92]], 1.8), '#9c9ea2'], [side([[1.02, .92], [.28, 1.4], [-1.02, 1.43], [-1.74, .97]], 1.52), '#14171b'], [side([[.3, 1.38], [.24, 1.45], [-1, 1.49], [-1.08, 1.41]], 1.5), '#9c9ea2'], [box(1.84, .16, .24, 0, .32, 2.16), '#2a2b2e'], [box(1.84, .18, .22, 0, .34, -2.18), '#2a2b2e'], [box(1.2, .14, .04, 0, .56, 2.21), '#17181a']];
    for (const s of [-1, 1]) { P.push([box(.36, .13, .06, s * .66, .62, 2.17), '#c9ced2'], [box(.4, .13, .05, s * .64, .72, -2.2), '#6e1512'], [box(.2, .12, .1, s * .95, .98, .72), '#3a3b3e'], [box(.02, .5, .02, s * .91, .42, .5), '#33353a'], [box(.02, .5, .02, s * .91, .42, -.55), '#33353a']); for (const t of [[.92, .32], [-.38, .06]]) P.push([box(.07, .5, .08).rotateX(t[0] > 0 ? .98 : 0).translate(s * .75, 1.02 + (t[0] > 0 ? .02 : 0), t[0] > 0 ? .64 : t[0]), '#9c9ea2']); for (const z of [-1.38, 1.36]) P.push([new X.CylinderGeometry(.34, .34, .24, 11).rotateZ(PI / 2).translate(s * .86, .33, z), '#171718'], [new X.CylinderGeometry(.19, .19, .26, 6, 1, true).rotateZ(PI / 2).translate(s * .865, .33, z), '#7a7c80'], [new X.CircleGeometry(.19, 6).rotateY(s * PI / 2).translate(s * .996, .33, z), '#7a7c80']); }
    return P.map(([g, c]) => { for (const k in g.attributes) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.clearGroups(); return [g, c]; });
  }
  // Rain that stayed in the low places: the evening sky lies in it, more so the flatter you look at it.
  const PUDDLE = `{float q=texture2D(uT,vW.xz*.0290+vec2(.61,.17)).a+.09*(texture2D(uT,vW.xz*.17).r-.5);vec3 E=cameraPosition-vW;float D=length(E);E/=max(D,.01);float wet=smoothstep(.635-.075*uWet,.65-.075*uWet,q)*(1.-smoothstep(60.,170.,D)),damp=smoothstep(.57-.09*uWet,.65-.09*uWet,q)*(1.-smoothstep(60.,170.,D)),f=.04+.9*pow(1.-clamp(E.y,0.,1.),4.);float az=atan(E.x,E.z)*5.,roof=.1+.13*fract(sin(floor(az)*41.7)*53.1);vec3 sky=mix(fogColor*.92,fogColor*vec3(.42,.52,.72),clamp(E.y*2.,0.,1.));sky=mix(vec3(.085,.075,.08),sky,smoothstep(roof-.015,roof+.015,E.y+.004*sin(vW.x*3.+vW.z*2.)));gl_FragColor.rgb*=1.-.38*damp;gl_FragColor.rgb=mix(gl_FragColor.rgb,sky,max(wet*f*.85,uWet*(.1+.5*pow(1.-clamp(E.y,0.,1.),3.))*(.55+.9*(q-.4))));}\n`;
  window.OLDCITY = { shops, lit, tower, street, car, PUDDLE };
})();
