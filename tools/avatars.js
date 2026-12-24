// The avatar pictures: game/assets/avatars.jpg, six across, in the order of shared/avatars.js. Every one is one of the game's
// own drivers with another face, hair, suit or helmet, in front of a coloured wall. node build.js && node tools/shots.js avatars
const fs = require('fs'), path = require('path'), { LIST, ACROSS } = require('../shared/avatars'); const N = 144;
const suit = (a, b, c, d = c) => ({ suit: { a, b, c, d, no: '' } }), hair = (kind, c, top, side) => ({ hair: { kind, c, top, side } });
// id: [whose build, what is different about them, the wall (middle, edge), {turn, helmet: [level, shell, glow], rank}]
const HOW = {
  ace: ['ace', {}, ['#5a6270', '#1c2027']], nova: ['nova', {}, ['#5d6b60', '#1b241e']], blaze: ['blaze', {}, ['#8a2a20', '#2a0d0a']], yuki: ['yuki', {}, ['#8b8578', '#29261f']], bear: ['bear', {}, ['#59614e', '#1c2017']], zuri: ['zuri', {}, ['#a07c1c', '#2d230a']],
  rookie: ['ace', { skin: 0xd9a27e, lip: 0xa8625a, ...hair('crop', 0x6b4526, .012, .005), stub: .15, iris: 0x4a6a4a, ...suit(0xc3241d, 0x16171a, 0xffffff) }, ['#9aa0a8', '#33373d'], { turn: -1 }],
  sade: ['zuri', { skin: 0x4a2a1c, lip: 0x7a2f2c, ...hair('buzz', 0x0c0908, .003, .0018), ...suit(0xe9ebee, 0x17181b, 0xd6201f) }, ['#a32a22', '#300c0a']],
  milo: ['bear', { skin: 0xc48a64, lip: 0x8f5248, ...hair('curl', 0x20140d, .014, .004), beard: .004, stub: .5, browC: 0x20140d, iris: 0x3b2415, ...suit(0x24272c, 0x101113, 0xe9ebee) }, ['#707780', '#22252a'], { turn: -1 }],
  ines: ['nova', { skin: 0xc58f6c, lip: 0xa8463f, ...hair('tail', 0x1a0f0a, .007, .004), browC: 0x1a0f0a, iris: 0x3a2314, ...suit(0xd6201f, 0x141518, 0xffffff) }, ['#c9c4ba', '#4d4a44']],
  tariq: ['blaze', { skin: 0x7d4d33, lip: 0x6d3b32, ...hair('crop', 0x0d0a08, .010, .003), beard: .010, ...suit(0x3a3f33, 0x15160f, 0xe9ebee) }, ['#6d7460', '#20231b'], { turn: -1 }],
  june: ['yuki', { skin: 0xd49a78, lip: 0xb0504c, ...hair('bun', 0x4a2613, .007, .005), browC: 0x3a1e10, iris: 0x5a7a52, ...suit(0x17181b, 0x0d0e10, 0xffffff) }, ['#8d9299', '#2c2f34'], { turn: -1 }],
  mercer: ['nova', { skin: 0xd8a585, lip: 0x9c3f3c, ...hair('tail', 0x120d0b, .006, .004), browC: 0x120d0b, iris: 0x3f7a55, ...suit(0xc9a227, 0x15161a, 0x15161a) }, ['#c9a227', '#3a2d08'], { turn: -1 }],
  brandt: ['ace', { skin: 0xe0b090, lip: 0xa8665e, ...hair('crop', 0xcaa565, .012, .004), browC: 0x8a6a3c, stub: .25, iris: 0x4a7c9c, ...suit(0xd9dce0, 0x202226, 0x202226) }, ['#7f8791', '#24272c']],
  cole: ['zuri', { skin: 0x9a6444, lip: 0x8f3a34, ...hair('puff', 0x3a1c10, .005, .004), browC: 0x2a150c, iris: 0x4b2d17, ...suit(0xb3150f, 0xe9ebee, 0xe9ebee) }, ['#b3241c', '#380b08'], { turn: -1 }],
  harlow: ['bear', { skin: 0xd6a282, lip: 0xa0605a, ...hair('crop', 0x8d9095, .011, .004), beard: .006, browC: 0x6a6c70, iris: 0x5b7f8c, ...suit(0xe9ebee, 0x2b2e33, 0x3d6b4b) }, ['#4f6e58', '#17211a']],
  rourke: ['blaze', { skin: 0xb77a55, lip: 0x8a4c42, ...hair('buzz', 0x4d2410, .003, .002), beard: .009, browC: 0x4d2410, iris: 0x6b7a4a, ...suit(0x101113, 0x2a2c30, 0xe0451c) }, ['#b4481c', '#351206'], { turn: -1 }],
  kane: ['ace', { skin: 0xcaa088, lip: 0x7f4c48, ...hair('buzz', 0xd9dbde, .0035, .002), browC: 0x55575b, stub: .7, brow: 1.3, iris: 0x9aa7b0, ...suit(0x0b0b0d, 0x0b0b0d, 0xc3241d) }, ['#8f1410', '#120304']],
  dawn: ['yuki', { skin: 0xe6b793, ...hair('bun', 0xe9dcc0, .007, .005), browC: 0x8a7650, iris: 0x7a5a2a, ...suit(0xffffff, 0xf0b429, 0xf0b429) }, ['#ffd27a', '#8a3d10'], { turn: -1 }],
  whiteout: ['ace', suit(0xf4f5f7, 0xc9cdd3, 0x17181b), ['#ffffff', '#8c949e'], { helmet: [2, 0xf7f8fa, 0xffffff] }],
  ember: ['zuri', { skin: 0x5a3322, ...hair('puff', 0xb3260e, .005, .004), browC: 0x5a160a, iris: 0xb06a1a, ...suit(0x17181b, 0x0c0d0f, 0xff5a1c) }, ['#e8551a', '#3d0c04']],
  jumper: ['bear', suit(0x23261b, 0x5a6245, 0xe8d3a0), ['#7c8a5e', '#22281a'], { helmet: [1, 0x5a6245, 0xffb03a], turn: -1 }],
  ironside: ['blaze', suit(0x141518, 0x7a7f87, 0xff5a2a), ['#5a4a42', '#17110e'], { helmet: [3, 0x6d7178, 0xff4a1c] }],
  nightowl: ['nova', suit(0x08090c, 0x24304e, 0xffd77a), ['#2b3346', '#07080c'], { helmet: [3, 0x12141a, 0xffd77a], turn: -1 }],
  striker: ['ace', suit(0xaab4c0, 0x2b323b, 0xffffff), ['#a9b9c9', '#26303b'], { helmet: [2, 0xc4ccd6, 0xbfe6ff], rank: 1 }],
  hunter: ['zuri', suit(0xb07a18, 0x2a1c06, 0xffe08a), ['#e0aa3a', '#3d2706'], { helmet: [2, 0xd19a26, 0xffc04a], rank: 2, turn: -1 }],
  vanguard: ['bear', suit(0x04181d, 0x0f7f90, 0xb4f6fb), ['#1b9aab', '#03191f'], { helmet: [3, 0x0d4f5c, 0x5ff2ff], rank: 3 }],
  phantom: ['nova', suit(0xe6d6ff, 0x4a1f86, 0xe050f0), ['#a06ae0', '#210a44'], { helmet: [3, 0xe9ddff, 0xf07aff], rank: 4, turn: -1 }],
  sovereign: ['blaze', suit(0x130d42, 0x3a2ab8, 0xefc452), ['#4a35d8', '#0b0730'], { helmet: [3, 0x2f22a4, 0xffd873], rank: 5 }],
  ascendant: ['ace', suit(0x07030f, 0x4a1f86, 0xefc452), ['#6b2fae', '#050109'], { helmet: [3, 0x160a2a, 0xffc93a], rank: 6, turn: -1 }],
};
module.exports = async ({ pg, br, out, arg }) => {
  await pg.addScriptTag({ path: path.join(__dirname, '../game/src/riftrank.js') }); const cells = [];
  for (const { id } of LIST) { const [base, look, wall, o = {}] = HOW[id]; if (arg.length && !arg.includes(id)) { cells.push(null); continue; }
    cells.push([wall, o.rank, await pg.evaluate(([base, look, wall, o]) => {
      const T = THREE, W = 432, k = o.turn || 1; if (!window.AVR) { const c = document.createElement('canvas'); AVR = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); AVR.outputEncoding = T.sRGBEncoding; AVR.toneMapping = T.ACESFilmicToneMapping; AVR.toneMappingExposure = .7; const B = new T.Scene(), box = (col, q, sx, sy, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(sx, sy), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(q), side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); B.add(m); }; B.background = new T.Color(0x15171a); box(0xffffff, 2, 5, 5, -4, 4, 5); box(0xffffff, 1.4, 3, 7, 6, 1, 1); box(0xffffff, 2.4, 6, 2, 0, 6, -4); window.AVE = new T.PMREMGenerator(AVR).fromScene(B, .03).texture; }
      AVR.setPixelRatio(1); AVR.setSize(W, W, false); AVR.setClearColor(0, 0); const s = new T.Scene(); s.environment = AVE; const L = (c, i, x, y, z) => { const l = new T.DirectionalLight(c, i); l.position.set(x * k, y, z); s.add(l); }; L(0xfff1e2, 1.55, 2.2, 2.4, 2.4); L(new T.Color(wall[0]).lerp(new T.Color(0xffffff), .35), 2.3, -2.6, 1.8, -2.2); L(0xffffff, .22, -2, .4, 2.4);
      const f = DRIVERS.figure(base, look), e = f.J.eyeL.clone().add(f.J.eyeR).multiplyScalar(.5), g = f.g; s.add(g); if (o.helmet) { const D = DRIVERS.of(base), h = DRIVERS.buildHelmet(Object.assign({}, D, look), o.helmet[0], o.helmet[1], '#' + o.helmet[2].toString(16).padStart(6, '0')); g.traverse((m) => { if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); if (m.name === 'eye' || m.geometry.boundingBox.min.y > e.y - .5 && m.geometry.boundingBox.max.y > e.y + .06) m.visible = false; } }); h.position.set(0, e.y, e.z - .09); s.add(h); window.AVH = h; }
      const C = new T.PerspectiveCamera(22, 1, .02, 20), d = o.helmet ? 1.02 : .8; C.position.set(e.x + (o.helmet ? .34 : .24) * k, e.y - .01, e.z + d); C.lookAt(e.x + (o.helmet ? 0 : -.005 * k), e.y - (o.helmet ? .012 : .012), e.z - .08); for (let i = 0; i < 3; i++) AVR.render(s, C); return AVR.domElement.toDataURL('image/png');
    }, [base, Object.assign({ x: 1 }, look), wall, o])]); }
  const art = await pg.evaluate(() => [0, 1, 2, 3, 4, 5, 6].map((i) => RIFTRANK.emblem(i, '120%'))), rows = Math.ceil(LIST.length / ACROSS), p2 = await br.newPage({ viewport: { width: N * ACROSS, height: N * rows } });
  await p2.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${ACROSS},${N}px);background:#222">${cells.map((c) => c ? `<div style="width:${N}px;height:${N}px;position:relative;overflow:hidden;background:radial-gradient(85% 85% at 50% 38%,${c[0][0]},${c[0][1]})">${c[1] ? `<div style="position:absolute;left:-10%;top:-16%;width:120%;opacity:.42">${art[c[1]]}</div>` : ''}<img src="${c[2]}" style="position:absolute;inset:0;width:100%;height:100%"></div>` : `<div style="height:${N}px"></div>`).join('')}</body>`);
  await p2.waitForTimeout(250); const f = path.join(out, 'avatars.jpg'); await p2.screenshot({ path: f, type: 'jpeg', quality: 82 }); console.log('avatars', (fs.statSync(f).size / 1e3 | 0) + ' KB');
};
