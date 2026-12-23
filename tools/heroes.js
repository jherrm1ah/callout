// The pictures behind the loading screens: game/assets/load-*.jpg, one car each, plus the line-up.
//   node build.js && node tools/shots.js heroes
const fs = require('fs'), path = require('path'); const W = 1280, H = 592, RED = '#d6201f', INK = '#0f1012', PALE = '#e9eaeb', GRAPH = '#1d1f23';
const dots = (c, s, r) => `background-image:radial-gradient(${c} ${r}px,transparent ${r + .6}px);background-size:${s}px ${s}px;`;
const slab = (c, l, w, k = -18, extra = '') => `<i style="position:absolute;top:-10%;bottom:-10%;left:${l}%;width:${w}%;background:${c};transform:skewX(${k}deg);${extra}"></i>`;
const word = (t, c, size, x, y, extra = '') => `<b style="position:absolute;left:${x}px;top:${y}px;font:italic 900 ${size}px/.8 'Inter Display',Inter,sans-serif;letter-spacing:-.045em;color:${c};white-space:nowrap;${extra}">${t}</b>`;
const small = (t, c, x, y, extra = '') => `<b style="position:absolute;left:${x}px;top:${y}px;font:800 15px/1.3 Inter,sans-serif;letter-spacing:.34em;color:${c};white-space:nowrap;${extra}">${t}</b>`;
const pic = (d, x, y, w, extra = '') => `<img src="${d}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;${extra}">`;
const HERO = {
  razor: { car: 'razor', skin: 'shatter', a: .74, h: .62, d: 6.1, fov: 30, aim: [0, .62, 0], roll: -.05, html: (p) => slab(RED, 58, 60) + slab(INK, 53, 2.2) + `<i style="position:absolute;inset:0 0 0 60%;${dots('#0003', 13, 3)}-webkit-mask:linear-gradient(90deg,#0000,#000)"></i>` + word('RAZOR', INK, 330, 36, 64) + small('V12 WEDGE', RED, 60, 44) + pic(p, 40, 0, 1330), bg: PALE },
  fiend: { car: 'fiend', skin: 'hotrod', a: -.62, h: .55, d: 6.4, fov: 30, aim: [0, .66, 0], roll: .04, html: (p) => slab('#b3110f', -12, 46) + `<i style="position:absolute;inset:0 55% 0 0;${dots('#0004', 13, 3.4)}-webkit-mask:linear-gradient(270deg,#0000,#000)"></i>` + word('FIEND', INK, 360, 214, 60) + small('DRAG MUSCLE', '#fff', 238, 42) + pic(p, -80, 2, 1330), bg: RED },
  vanta: { car: 'vanta', skin: 'tiger', a: .58, h: .5, d: 6.2, fov: 30, aim: [0, .62, 0], roll: 0, html: (p) => `<i style="position:absolute;left:400px;top:-70px;width:640px;height:640px;border-radius:50%;border:34px solid ${RED};box-sizing:border-box"></i>` + slab('#ffffff0a', 12, 9) + slab('#ffffff0a', 26, 3) + word('VANTA', '#fff', 350, 90, 74) + small('HYBRID HYPERCAR', '#fff', 116, 46) + pic(p, 0, 0, 1330), bg: GRAPH },
  veyronis: { car: 'veyronis', skin: 'kintsugi', a: -.7, h: .7, d: 6.5, fov: 30, aim: [0, .62, 0], roll: 0, html: (p) => slab('#d99a2b', -8, 30) + slab(INK, 21, 1.6) + word('VEYRONIS', INK, 236, 48, 104) + small('HYPERCAR', INK, 72, 72) + pic(p, -10, 0, 1320), bg: '#efe9dc' },
  kestrel: { car: 'kestrel', skin: 'trackday', a: 2.5, h: .8, d: 6.6, fov: 30, aim: [0, .68, 0], roll: 0, html: (p) => slab(RED, 40, 80) + slab('#fff', 36, 1.4) + `<i style="position:absolute;inset:0 0 0 45%;${dots('#0002', 13, 3)}-webkit-mask:linear-gradient(90deg,#0000,#000)"></i>` + word('KESTREL', '#fff', 268, 58, 72) + small('REAR ENGINE', '#fff', 84, 42) + pic(p, -10, -6, 1300), bg: GRAPH },
};
const LINE = [['mantis', 'nightcamo', .42], ['razor', 'redline', .2], ['brute', 'dazzle', -.2], ['auron', 'carbon', -.42], ['vanta', 'stealth', 0]];
module.exports = async ({ br, shot, out, arg }) => {
  const pg = await br.newPage({ viewport: { width: W, height: H } }), data = (b) => 'data:image/png;base64,' + b.toString('base64');
  const save = async (name, bg, html) => { await pg.setContent(`<body style="margin:0;width:${W}px;height:${H}px;background:${bg};overflow:hidden;position:relative">${html}</body>`); await pg.waitForTimeout(150); const f = path.join(out, `load-${name}.jpg`); await pg.screenshot({ path: f, type: 'jpeg', quality: 74 }); console.log(name, (fs.statSync(f).size / 1e3 | 0) + ' KB'); };
  for (const [name, q] of Object.entries(HERO)) if (!arg.length || arg.includes(name)) { const { html, bg, ...o } = q; await save(name, bg, html(data(await shot({ w: 1700, ht: 790, ...o })))); }
  if (!arg.length || arg.includes('lineup')) {
    const p = []; for (const [car, skin, a] of LINE) p.push(data(await shot({ car, skin, a, h: .62, d: 7, fov: 27, aim: [0, .62, 0], w: 1100, ht: 700, turn: 0 })));
    await save('lineup', RED, slab(INK, -14, 46) + slab('#fff', 33, 1.2) + `<i style="position:absolute;inset:0 0 0 50%;${dots('#0002', 13, 3)}-webkit-mask:linear-gradient(90deg,#0000,#000)"></i>` + word("WHO'S CALLING?", '#fff', 139, 60, 56, 'word-spacing:.06em') + [[0, -120, 112, 700], [3, 700, 112, 700], [1, 60, 116, 800], [2, 440, 116, 800], [4, 190, 92, 900]].map(([i, x, y, w]) => pic(p[i], x, y, w)).join(''));
  }
};
