// The faces among the avatar pictures: game/assets/avatars-people.webp, six across, in the order of the people sheet in
// shared/avatars.js. The first row is the six drivers, the second the six rivals: a driver's build with a face, hair and suit
// of their own. The rivals' hair is only needed here:
//   python3 tools/drivers/real.py <makehuman data> <core assets> --more <folder>/people
//   node build.js && node tools/shots.js avatars [out folder] <folder>
const fs = require('fs'), path = require('path'), { SHEETS, ACROSS: { people: ACROSS } } = require('../shared/avatars'); const N = 144;
const suit = (a, b, c, d = c) => ({ suit: { a, b, c, d, no: '' } }), hair = (c) => ({ hair: { kind: 'crop', c, top: .01, side: .004 } });
// id: [whose build, what is different about them, the wall (middle, edge), which way they look]
const HOW = {
  ace: ['ace', {}, ['#5a6270', '#1c2027']], nova: ['nova', {}, ['#5d6b60', '#1b241e']], blaze: ['blaze', {}, ['#8a2a20', '#2a0d0a']], yuki: ['yuki', {}, ['#8b8578', '#29261f'], -1], bear: ['bear', {}, ['#59614e', '#1c2017']], zuri: ['zuri', {}, ['#a07c1c', '#2d230a'], -1],
  mercer: ['nova', { real: 'mercer', skin: 0xd8a585, lip: 0x9c3f3c, ...hair(0x120d0b), browC: 0x120d0b, iris: 0x3f7a55, ...suit(0xc9a227, 0x15161a, 0x15161a) }, ['#c9a227', '#3a2d08'], -1],
  brandt: ['ace', { real: 'brandt', skinOf: 'bear', skin: 0xe0b090, lip: 0xa8665e, ...hair(0xcaa565), browC: 0x6a4c28, stub: .3, iris: 0x4a7c9c, ...suit(0xd9dce0, 0x202226, 0x202226) }, ['#7f8791', '#24272c']],
  cole: ['zuri', { real: 'cole', skin: 0x9a6444, lip: 0x8f3a34, ...hair(0x3a1c10), browC: 0x2a150c, iris: 0x4b2d17, ...suit(0xb3150f, 0xe9ebee, 0xe9ebee) }, ['#b3241c', '#380b08'], -1],
  harlow: ['bear', { real: 'harlow', skin: 0xd6a282, lip: 0xa0605a, ...hair(0x9a9da2), beard: .006, browC: 0x5a5c60, iris: 0x5b7f8c, ...suit(0xe9ebee, 0x2b2e33, 0x3d6b4b) }, ['#4f6e58', '#17211a']],
  rourke: ['blaze', { real: 'rourke', skinOf: 'ace', tint: .8, skin: 0xb77a55, lip: 0x8a4c42, ...hair(0x4d2410), beard: .009, browC: 0x3a1a0c, iris: 0x6b7a4a, ...suit(0x101113, 0x2a2c30, 0xe0451c) }, ['#b4481c', '#351206'], -1],
  kane: ['ace', { real: 'kane', skinOf: 'bear', skin: 0xcaa088, lip: 0x7f4c48, ...hair(0xb9bbbe), scalp: .85, browC: 0x3a3b3e, beard: 0, stub: .8, brow: 1.3, iris: 0x9aa7b0, ...suit(0x0b0b0d, 0x0b0b0d, 0xc3241d) }, ['#8f1410', '#120304']],
};
module.exports = async ({ pg, br, out, arg }) => {
  const dir = arg[0], more = JSON.parse(fs.readFileSync(path.join(dir, 'people.json'))), pics = {}; for (const f of fs.readdirSync(dir)) if (f.endsWith('.webp')) pics[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64');
  await pg.evaluate(async ([m, p, b]) => { await PEOPLE.get(); window.requestAnimationFrame = () => 0; Object.assign(PEOPLE.more, p, { cast: m.cast, bin: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer }); }, [more, pics, fs.readFileSync(path.join(dir, 'people')).toString('base64')]);
  const cells = [], ids = SHEETS.people.map((a) => a[0]);
  for (const id of ids) { const [base, look, wall, k = 1] = HOW[id];
    await pg.evaluate(([base, look]) => { window.AVF = DRIVERS.figure(base, look); }, [base, Object.assign({ x: 1 }, look)]); await pg.waitForFunction(() => PEOPLE.ready, null, { timeout: 20000 });
    cells.push([wall, await pg.evaluate(([wall, k]) => {
      const T = THREE, W = 432; if (!window.AVR) { const c = document.createElement('canvas'); AVR = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); AVR.outputEncoding = T.sRGBEncoding; AVR.toneMapping = T.ACESFilmicToneMapping; AVR.toneMappingExposure = .82; const B = new T.Scene(), box = (col, q, sx, sy, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(sx, sy), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(q), side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); B.add(m); }; B.background = new T.Color(0x15171a); box(0xffffff, 2, 5, 5, -4, 4, 5); box(0xffffff, 1.4, 3, 7, 6, 1, 1); box(0xffffff, 2.4, 6, 2, 0, 6, -4); window.AVE = new T.PMREMGenerator(AVR).fromScene(B, .03).texture; }
      AVR.setPixelRatio(1); AVR.setSize(W, W, false); AVR.setClearColor(0, 0); const s = new T.Scene(); s.environment = AVE; const L = (c, i, x, y, z) => { const l = new T.DirectionalLight(c, i); l.position.set(x * k, y, z); s.add(l); }; L(0xfff1e2, 1.55, 2.2, 2.4, 2.4); L(new T.Color(wall[0]).lerp(new T.Color(0xffffff), .35), 1.8, -2.6, 1.8, -2.2); L(0xffffff, .3, -2, .4, 2.4);
      const f = AVF, e = f.J.eyeL.clone().add(f.J.eyeR).multiplyScalar(.5); s.add(f.g); const C = new T.PerspectiveCamera(22, 1, .02, 20); C.position.set(e.x + .24 * k, e.y - .01, e.z + .86); C.lookAt(e.x - .005 * k, e.y - .006, e.z - .08); for (let i = 0; i < 3; i++) AVR.render(s, C); return AVR.domElement.toDataURL('image/png');
    }, [wall, k])]); }
  const p2 = await br.newPage({ viewport: { width: N * ACROSS, height: N * Math.ceil(ids.length / ACROSS) } });
  await p2.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${ACROSS},${N}px);background:#222">${cells.map((c) => `<div style="width:${N}px;height:${N}px;position:relative;overflow:hidden;background:radial-gradient(85% 85% at 50% 38%,${c[0][0]},${c[0][1]})"><img src="${c[1]}" style="position:absolute;inset:0;width:100%;height:100%"></div>`).join('')}</body>`);
  await p2.waitForTimeout(250); const png = (await p2.screenshot({ type: 'png' })).toString('base64');
  const webp = await p2.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .84).split(',')[1]; }, png);
  const f = path.join(out, 'avatars-people.webp'); fs.writeFileSync(f, Buffer.from(webp, 'base64')); console.log('avatars', (fs.statSync(f).size / 1e3 | 0) + ' KB');
};
