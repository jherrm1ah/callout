// The pictures on the car cards of the Vault and the Market: game/assets/cars.jpg, five across, in the order of
// CARS in shared/market.js. node build.js && node tools/shots.js cars
const fs = require('fs'), path = require('path'), ids = Object.keys(require('../shared/market').CARS); const W = 288, H = 150, N = 5;
module.exports = async ({ br, shot, out }) => {
  const BIG = { mastodon: 1.32, outrider: 1.3, anvil: 1.16, grudge: 1.06, veyronis: 1.04 }, cells = []; for (const car of ids) cells.push('data:image/png;base64,' + (await shot({ car, a: .86, h: 1.25, d: 7.1 * (BIG[car] || 1), fov: 22, aim: [0, .56 * (BIG[car] || 1), 0], w: W * 2.5, ht: H * 2.5, turn: 0, shadow: .8 })).toString('base64'));
  const rows = Math.ceil(ids.length / N), pg = await br.newPage({ viewport: { width: W * N, height: H * rows } });
  await pg.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${N},${W}px);background:#24262a">${cells.map((c) => `<div style="width:${W}px;height:${H}px;background:radial-gradient(80% 90% at 55% 45%,#8b8f96,#43464c 60%,#24262a);overflow:hidden"><img src="${c}" style="width:${W}px;height:${H}px;display:block"></div>`).join('')}</body>`);
  await pg.waitForTimeout(200); const f = path.join(out, 'cars.jpg'); await pg.screenshot({ path: f, type: 'jpeg', quality: 78 }); console.log('cars', (fs.statSync(f).size / 1e3 | 0) + ' KB');
};
