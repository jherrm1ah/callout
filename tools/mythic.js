// The pictures of the Mythic skins in the Vault and the Market: game/assets/mythic.jpg, one skin a row, one level a column.
// node build.js && node tools/shots.js mythic
const fs = require('fs'), path = require('path'), { LIST, MAX } = require('../shared/mythic'); const W = 288, H = 150, CAR = { wyrm: 'fiend', tempest: 'vanta', ronin: 'razor' };
module.exports = async ({ br, shot, out, arg }) => {
  const cells = [], big = arg[0] === 'big', w = big ? 640 : W, h = big ? 360 : H; for (const m of LIST) for (let l = 1; l <= MAX; l++) for (const back of big ? [0, 1] : [0]) { if (arg[1] && arg[1] !== m.id || arg[2] && +arg[2] !== l) continue; cells.push('data:image/png;base64,' + (await shot({ car: arg[3] || CAR[m.id], skin: m.id, lvl: l, a: back ? 2.45 : l > 2 ? 2.3 : .86, h: 1.5, d: back || l > 3 ? 8.6 : 7.1, fov: 23, aim: [0, l > 3 ? .74 : .56, 0], w: w * 1.6, ht: h * 1.6, turn: 0, shadow: .8, ...(big && !back ? { a: .8 } : {}) })).toString('base64')); }
  const n = big ? 2 : MAX, rows = Math.ceil(cells.length / n), pg = await br.newPage({ viewport: { width: w * n, height: h * rows } });
  await pg.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${n},${w}px);background:#24262a">${cells.map((c) => `<div style="width:${w}px;height:${h}px;background:radial-gradient(80% 90% at 55% 45%,#8b8f96,#43464c 60%,#24262a);overflow:hidden"><img src="${c}" style="width:${w}px;height:${h}px;display:block"></div>`).join('')}</body>`);
  await pg.waitForTimeout(200); const f = path.join(out, big ? `my_${arg[1] || 'all'}${arg[2] || ''}.jpg` : 'mythic.jpg'); await pg.screenshot({ path: f, type: 'jpeg', quality: 80 }); console.log(f, (fs.statSync(f).size / 1e3 | 0) + ' KB');
};
