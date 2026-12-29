// The headlights of every car, close up from the front. node build.js && node tools/shots.js headlamps [out folder] [cars,with,commas]
const fs = require('fs'), path = require('path'), all = Object.keys(require('../shared/market').CARS);
module.exports = async ({ br, shot, out, arg }) => {
  const ids = arg && arg[0] ? arg : all, W = 480, H = 300, cells = []; for (const car of ids) cells.push([car, 'data:image/png;base64,' + (await shot({ car, a: .42, h: 1.15, d: car === 'mastodon' ? 4.6 : 3.4, fov: 22, aim: car === 'mastodon' ? [.5, 1.2, 2.2] : [.42, .62, 1.75], w: W, ht: H, turn: 0, shadow: .8 })).toString('base64')]);
  const n = ids.length > 4 ? 4 : 2, pg = await br.newPage({ viewport: { width: W * n, height: H * Math.ceil(ids.length / n) } }); await pg.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${n},${W}px);background:#24262a;font:700 15px sans-serif;color:#fff">${cells.map(([c, d]) => `<div style="position:relative;width:${W}px;height:${H}px;background:linear-gradient(#5b6068,#2a2c30)"><img src="${d}" style="width:${W}px;height:${H}px;display:block"><b style="position:absolute;left:8px;top:6px">${c}</b></div>`).join('')}</body>`);
  await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(out, 'headlamps.jpg'), type: 'jpeg', quality: 88 });
};
