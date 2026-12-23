// The stadium around every arena: two decks of seats with aisles, a ring of lit boxes and an LED ribbon between
// them, the roof with its light rig, camera flashes in the crowd, and flame jets for the start and for knockouts.
// Exposes window.BOWL.build(kit, grp, AX, AZ, RW) -> { tick(t, dt), pop(power), ribbon(text), lite }.
(() => {
  if (typeof THREE === 'undefined') return;
  const PI = Math.PI, SEC = 24;                                              // blocks of seats round the ring
  function build(kit, grp, AX, AZ, RW, phone) {
    const { X, cv, std, glow, radial } = kit, rnd = Math.random, pick = (a) => a[rnd() * a.length | 0], root = new X.Group(), extra = []; root.position.set(AX, 0, AZ); grp.add(root);
    const rows = []; for (let k = 0; k < 7; k++) rows.push([RW + 4 + k * 1.9, 2.4 + k * 1.05]); for (let k = 0; k < 9; k++) rows.push([RW + 20 + k * 1.75, 14.6 + k * 1.35]);
    const R1 = RW + 17.3, Y1 = 9.75, Y2 = 14.6;                                   // the face between the two decks

    // Concrete steps: darker risers, lighter treads.
    const prof = [[RW + 1, 0], [RW + 3.9, 0], [RW + 3.9, 2.4]]; for (const [i, [r, y]] of rows.entries()) { if (i === 7) prof.push([R1, Y1 - 1], [R1, Y1], [R1 + .02, Y2], [RW + 20, Y2]); prof.push([r, y], [r + (i < 7 ? 1.9 : 1.75), y]); } prof.push([RW + 38, 27], [RW + 40, 32], [RW + 40, -1]);
    const G = new X.LatheGeometry(prof.map((p) => new X.Vector2(...p)), 96); { const p = G.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const h = Math.min(1, p.getY(i) / 28), k = .62 - h * .34; c.set([k, k, k * 1.05], i * 3); } G.setAttribute('color', new X.BufferAttribute(c, 3)); }
    { const steps = new X.Mesh(G, std({ color: 0x8b8f98, side: X.DoubleSide, vertexColors: true, envMapIntensity: .25 })); steps.renderOrder = 3; root.add(steps); }     // after the crowd that hides most of it

    // The crowd: seventeen people to ten metres, drawn with faces, hair and arms, on numbered seats.
    const cols = ['#212224', '#343539', '#dcd9d2', '#39485f', '#8f2620', '#5a5e66', '#1f3a6b', '#b7b1a4', '#f0f0ee', '#2e3b33', '#191a1b', '#828385', '#c8a24a', '#56575e', '#6d4b63'], skin = ['#8d5524', '#c68642', '#5c3a21', '#e0ac69', '#f1c27d', '#3f2718'], hair = ['#14100d', '#2a1a10', '#0c0b0d', '#5a3d22', '#8c6a3c', '#777'];
    const people = () => cv(1024, 192, (c, W, H) => {
      for (let i = 0; i < 17; i++) { const x = 30 + i * 60.2; c.fillStyle = '#1d3a5c'; c.beginPath(); c.moveTo(x - 25, H); c.lineTo(x - 24, 112); c.quadraticCurveTo(x, 104, x + 24, 112); c.lineTo(x + 25, H); c.fill(); }
      for (let i = 0; i < 17; i++) {
        if (rnd() < .06) continue; const up = rnd() < .34, x = 30 + i * 60.2 + (rnd() - .5) * 10, y = (up ? 48 : 78) + rnd() * 10, s = .92 + rnd() * .16, sk = pick(skin), sh = pick(cols), body = c.createLinearGradient(x - 26, 0, x + 26, 0);
        c.fillStyle = sh; c.beginPath(); c.moveTo(x - 24 * s, H); c.lineTo(x - 23 * s, y + 38); c.quadraticCurveTo(x - 21 * s, y + 22, x - 7, y + 19); c.lineTo(x + 7, y + 19); c.quadraticCurveTo(x + 21 * s, y + 22, x + 23 * s, y + 38); c.lineTo(x + 24 * s, H); c.fill();
        body.addColorStop(0, 'rgba(0,0,0,.4)'); body.addColorStop(.4, 'rgba(255,255,255,.08)'); body.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = body; c.fill(); if (rnd() < .3) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - 9, y + 38, 18, 5); }
        const arm = (q, h) => { c.lineCap = 'round'; c.strokeStyle = sh; c.lineWidth = 10; c.beginPath(); c.moveTo(x + q * 19 * s, y + 30); c.lineTo(x + q * 26, y + 30 - h * .45); c.stroke(); c.strokeStyle = sk; c.lineWidth = 7; c.beginPath(); c.moveTo(x + q * 26, y + 30 - h * .45); c.lineTo(x + q * (22 + rnd() * 5), y + 30 - h); c.stroke(); };
        if (up && rnd() < .75) { const h = 42 + rnd() * 26; arm(1, h); if (rnd() < .6) arm(-1, h - 6); else if (rnd() < .5) { c.fillStyle = pick(['#fff', '#edeef0', '#c21f2a', '#1d3a5c']); c.fillRect(x + 20, y - h + 6, 26, 17); } }
        c.fillStyle = sk; c.fillRect(x - 5, y + 9, 10, 13); c.beginPath(); c.ellipse(x, y, 10.5 * s, 13 * s, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + 4, y + 3, 7, 11, 0, 0, 7); c.fill();
        c.fillStyle = 'rgba(20,10,8,.75)'; c.fillRect(x - 5.5, y - 1, 3, 2.4); c.fillRect(x + 2.5, y - 1, 3, 2.4); if (up) { c.beginPath(); c.ellipse(x, y + 6.5, 3, 2.4, 0, 0, 7); c.fill(); } else c.fillRect(x - 3, y + 6.5, 6, 1.4);
        const cap = rnd() < .22; c.fillStyle = cap ? pick(['#fff', '#1d3a5c', '#c21f2a', '#161718']) : pick(hair); c.beginPath(); c.ellipse(x, y - 5, 11.5 * s, 10 * s, 0, PI, 7.0 - .7); c.fill(); if (cap) c.fillRect(x - 13, y - 6, 26, 3); else if (rnd() < .35) { c.fillRect(x - 12, y - 6, 4.5, 24); c.fillRect(x + 7.5, y - 6, 4.5, 24); }
      }
    });
    const U = { t: { value: 0 }, joy: { value: 0 }, dim: { value: 1 } };
    const crowd = (map) => { const m = new X.MeshBasicMaterial({ map, transparent: false, alphaTest: .5, color: 0xa3a09c }); m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uT: U.t, uJoy: U.joy });
      // People shift about all the time and jump when there is something to cheer; the upper rows sit in the dark.
      sh.vertexShader = 'uniform float uT,uJoy;varying float vHi;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 ip=instanceMatrix[3];float ph=ip.x*1.7+ip.z*2.3;transformed.y+=(sin(uT*1.7+ph)*.025+uJoy*.26*abs(sin(uT*7.+ph)))*(uv.y+.25);transformed.x+=sin(uT*.9+ph)*.03*uv.y;vHi=ip.y;');
      sh.fragmentShader = 'varying float vHi;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(1.05,.34,smoothstep(3.,25.,vHi))*(.72+.28*smoothstep(0.,.6,vUv.y));'); }; return m; };
    const mats = [0, 1, 2].map(() => crowd(people())), per = mats.map(() => []), lights = [], q = new X.Object3D();
    rows.forEach(([r0, y], k) => { const r = r0 + .75, w = 2 * PI / SEC, gap = 1.5 / r; for (let s = 0; s < SEC; s++) {
      const a0 = s * w + gap / 2, L = (w - gap) * r, n = Math.max(1, Math.round(L / 10)); for (let j = 0; j < n; j++) { const a = a0 + (j + .5) / n * (w - gap); per[(s * 2 + j + k * 5) % 3].push([Math.sin(a) * r, y + .88, Math.cos(a) * r, a + PI, L / n / 10 * (rnd() < .5 ? -1 : 1)]); }
      if (k % 2 === 0) lights.push([Math.sin(s * w) * (r0 + .03), y + .12, Math.cos(s * w) * (r0 + .03), s * w]);
    } });
    const pg = new X.PlaneGeometry(10, 1.88), put = (g, m, L, f) => { const im = new X.InstancedMesh(g, m, L.length); L.forEach((p, i) => { q.position.set(p[0], p[1], p[2]); q.rotation.set(0, p[3], 0); q.scale.set(1, 1, 1); if (f) f(p); q.updateMatrix(); im.setMatrixAt(i, q.matrix); }); im.frustumCulled = false; root.add(im); return im; };   // three.js measures only the first copy, and would hide the rest with it
    mats.forEach((m, i) => { m.side = X.DoubleSide; const im = put(pg, m, per[i], (p) => q.scale.set(p[4], 1, 1)); im.frustumCulled = false; });
    put(new X.BoxGeometry(.9, .06, .05), glow(0xdfe9ff), lights);

    // Boxes behind glass, and the ribbon that runs under them.
    const suite = cv(2048, 128, (c, W, H) => { c.fillStyle = '#111213'; c.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { const x = i * 128, on = rnd() < .85, g = c.createLinearGradient(0, 10, 0, H); g.addColorStop(0, on ? '#ffeccb' : '#2f3033'); g.addColorStop(.35, on ? '#c79f6a' : '#212224'); g.addColorStop(1, on ? '#5a3f28' : '#131415'); c.fillStyle = g; c.fillRect(x + 5, 12, 118, H - 22);
      if (on) { for (const u of [30, 64, 98]) { c.fillStyle = '#fffdf2'; c.fillRect(x + u - 8, 15, 16, 3); } for (let p = 0; p < 5; p++) { const u = x + 16 + rnd() * 96; c.fillStyle = 'rgba(12,12,18,.88)'; c.beginPath(); c.arc(u, 64, 7, 0, 7); c.fill(); c.beginPath(); c.ellipse(u, 98, 12, 27, 0, 0, 7); c.fill(); } }
      c.fillStyle = 'rgba(190,215,255,.13)'; c.beginPath(); c.moveTo(x + 5, 12); c.lineTo(x + 52, 12); c.lineTo(x + 18, H - 10); c.lineTo(x + 5, H - 10); c.fill(); c.fillStyle = '#0c0d0e'; c.fillRect(x + 62, 12, 3, H - 22); } });
    suite.wrapS = X.RepeatWrapping; suite.repeat.set(9, 1); const ring = (r, y, h, m) => { const o = new X.Mesh(new X.CylinderGeometry(r, r, h, 96, 1, true), m); o.position.y = y; root.add(o); return o; };
    ring(R1 - .05, 12.95, 3.1, new X.MeshBasicMaterial({ map: suite, side: X.BackSide }));
    const rc = document.createElement('canvas'); rc.width = 2048; rc.height = 64; const rt = new X.CanvasTexture(rc); rt.encoding = X.sRGBEncoding; rt.wrapS = X.RepeatWrapping; rt.repeat.set(-5, 1); rt.anisotropy = 4;
    const ledM = new X.MeshBasicMaterial({ map: rt, side: X.BackSide, toneMapped: false, color: 0xd8dce4 }); ring(R1 - .3, 10.55, 1.45, ledM); ring(R1 - .28, 11.33, .1, std({ color: 0x2a2e36, side: X.DoubleSide }));
    let said = '';
    function ribbon(text) { if (text === said) return; said = text; const c = rc.getContext('2d'); c.fillStyle = '#151617'; c.fillRect(0, 0, 2048, 64); c.font = 'italic 900 44px Inter,Arial,sans-serif'; c.textBaseline = 'middle'; const L = text.split('|'), n = Math.max(L.length, 4); for (let i = 0; i < n; i++) { const x = i * 2048 / n; if (i % 2) { c.fillStyle = '#f2f3f5'; c.fillRect(x, 0, 2048 / n, 64); } c.fillStyle = i % 2 ? '#151617' : '#fff'; c.textAlign = 'center'; c.fillText(L[i % L.length], x + 1024 / n, 34, 2048 / n - 30); } c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 64; y += 4) c.fillRect(0, y, 2048, 1); rt.needsUpdate = true; }

    // The roof: a deck, radial trusses, an inner light ring and lamp banks.
    const roofM = std({ color: 0x1b1e24, side: X.DoubleSide, metalness: .4, roughness: .6 }), deck = new X.Mesh(new X.RingGeometry(RW + 14, RW + 42, 96, 1), roofM); deck.rotation.x = PI / 2; deck.position.y = 33; root.add(deck);
    const truss = std({ color: 0x9aa1ac, metalness: .6, roughness: .4 }), beams = [], ties = []; for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * 2 * PI; beams.push([Math.sin(a) * (RW + 27), 32.2, Math.cos(a) * (RW + 27), a]); beams.push([Math.sin(a) * (RW + 27), 30.6, Math.cos(a) * (RW + 27), a]); for (let j = 0; j < 7; j++) ties.push([Math.sin(a) * (RW + 16 + j * 3.6), 31.4, Math.cos(a) * (RW + 16 + j * 3.6), a, j % 2 ? 1 : -1]); }
    put(new X.BoxGeometry(.28, .28, 26), truss, beams); put(new X.BoxGeometry(.12, .12, 3.9), truss, ties, (p) => { q.rotation.order = 'YXZ'; q.rotation.set(p[4] * .43, p[3], 0); });
    ring(RW + 14.2, 32, 1.1, glow(0xf4f8ff)).material.side = X.DoubleSide; ring(RW + 14.1, 30.6, .3, truss).material.side = X.DoubleSide;
    const lampT = cv(256, 96, (c) => { c.fillStyle = '#171819'; c.fillRect(0, 0, 256, 96); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const g = c.createRadialGradient(16 + i * 32, 16 + j * 32, 1, 16 + i * 32, 16 + j * 32, 14); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#fff6de'); g.addColorStop(1, '#6a6452'); c.fillStyle = g; c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 13, 0, 7); c.fill(); } });
    const banks = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; banks.push([Math.sin(a) * (RW + 13.6), 29.3, Math.cos(a) * (RW + 13.6), a]); }
    put(new X.BoxGeometry(7, 2.5, .5), new X.MeshBasicMaterial({ map: lampT, toneMapped: false }), banks, (p) => { q.rotation.order = 'YXZ'; q.rotation.set(-.5 + PI, p[3], 0); });
    const halo = new X.SpriteMaterial({ map: radial([[0, 'rgba(255,250,235,.75)'], [.2, 'rgba(255,245,220,.22)'], [1, 'rgba(255,240,210,0)']]), blending: X.AdditiveBlending, depthWrite: false }); for (let k = 0; k < 12; k++) { const s = new X.Sprite(halo); s.position.set(banks[k][0] * .985, 29.3, banks[k][2] * .985); s.scale.set(17, 11, 1); root.add(s); extra.push(s); }
    // Shafts of light from the rig.
    const shaftT = cv(8, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#555'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 8, 128); }), shaftM = new X.MeshBasicMaterial({ map: shaftT, blending: X.AdditiveBlending, transparent: true, opacity: .1, depthWrite: false, side: X.BackSide, fog: false }), shafts = [], sg = new X.ConeGeometry(6.5, 46, 20, 1, true).translate(0, -23, 0);
    for (let k = 0; k < (phone ? 4 : 8); k++) { const a = (k + .5) / (phone ? 4 : 8) * 2 * PI, o = new X.Mesh(sg, shaftM); o.position.set(Math.sin(a) * (RW + 13), 29, Math.cos(a) * (RW + 13)); o.rotation.order = 'YXZ'; root.add(o); shafts.push([o, a, k]); extra.push(o); }

    // Camera flashes: each point fires for a moment at its own time.
    { const n = 420, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const [r, y] = pick(rows), a = rnd() * 7; p.set([Math.sin(a) * (r + .4), y + 1.3 + rnd() * .4, Math.cos(a) * (r + .4)], i * 3); s[i] = rnd() * 100; } const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(p, 3)); g.setAttribute('sd', new X.BufferAttribute(s, 1));
      const m = new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.AdditiveBlending, uniforms: { uT: U.t, uJoy: U.joy }, vertexShader: 'attribute float sd;uniform float uT,uJoy;varying float a;void main(){float c=fract(uT*(.13+uJoy*.5)+sd);a=smoothstep(.985,.99,c)*(1.-smoothstep(.993,1.,c));vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=a>0.?clamp(900./-v.z,3.,26.):0.;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.),a*(exp(-d*d*9.)+.25*exp(-d*d*2.)*(1.-d)));}' }); const o = new X.Points(g, m); o.frustumCulled = false; root.add(o); }

    // Banners from the roof edge.
    const banT = cv(256, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#f6f8fb'); g.addColorStop(1, '#d5d6d8'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(256, 0); c.lineTo(256, 440); c.lineTo(128, 512); c.lineTo(0, 440); c.fill(); c.fillStyle = '#1f2022'; c.fillRect(0, 0, 256, 34); c.fillRect(0, 300, 256, 12); c.textAlign = 'center'; c.font = 'italic 900 84px Inter,Arial,sans-serif'; c.fillText('RIFT', 122, 160); c.fillText('3', 122, 244); c.font = '800 26px Inter,Arial,sans-serif'; c.fillText('STADIUM BATTLE', 128, 360, 220); });
    const bans = []; for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * 2 * PI; bans.push([Math.sin(a) * (RW + 13.8), 26.4, Math.cos(a) * (RW + 13.8), a + PI]); } put(new X.PlaneGeometry(4, 8), new X.MeshBasicMaterial({ map: banT, transparent: true, alphaTest: .5, side: X.DoubleSide, color: 0xb9bdc6 }), bans);

    // Flame jets on the wall.
    const fT = cv(64, 256, (c) => { for (let i = 0; i < 60; i++) { const y = 250 - rnd() * 215, k = (250 - y) / 215, x = 32 + (rnd() - .5) * 20 * (1 - k * .4), r = 5 + 14 * Math.sin(Math.min(1, k * 1.6 + .25) * PI * .75) * (1 - k * .55), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k < .4 ? 'rgba(255,244,214,.95)' : 'rgba(255,170,70,.8)'); g.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } });
    const fM = new X.SpriteMaterial({ map: fT, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false }), jets = []; for (let k = 0; k < 12; k++) { const a = (k + .25) / 12 * 2 * PI, s = new X.Sprite(fM); s.center.set(.5, 0); s.position.set(Math.sin(a) * (RW + 2.2), 2.2, Math.cos(a) * (RW + 2.2)); s.visible = false; root.add(s); jets.push(s); }
    let fire = 0, joy = 0;
    ribbon('RIFT3|VIRT TECHNOLOGIES|STADIUM BATTLE|MAKE SOME NOISE');
    return {
      ribbon, pop(p) { fire = Math.max(fire, .9 * p); joy = Math.max(joy, 2.6 * p); },
      tick(t, dt) {
        const q = window.smooth && smooth.levels[smooth.level], show = !q || q[0] > .8; if (extra[0].visible !== show) extra.forEach((o) => { o.visible = show; });   // a slow phone does without the glow and light shafts
        fire = Math.max(0, fire - dt); joy = Math.max(0, joy - dt); U.t.value = t % 1000; U.joy.value += (Math.min(1, joy) - U.joy.value) * Math.min(1, dt * 5); rt.offset.x = t * .03 % 1;
        for (const [o, a, k] of shafts) o.rotation.set(1.0 + Math.sin(t * .35 + k * 1.9) * .18, a + Math.sin(t * .27 + k) * .4, 0);
        jets.forEach((s, k) => { const on = fire > 0; if (s.visible !== on) s.visible = on; if (on) { const h = Math.min(1, fire * 3) * (17 + 3 * Math.sin(t * 31 + k * 2)); s.scale.set(6.4 + .8 * Math.sin(t * 23 + k), h, 1); } });
      },
    };
  }
  window.BOWL = { build };
})();
