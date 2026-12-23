// The pictures on the weapon cards of the Vault and the Market: game/assets/arms.jpg, four across, in the order of
// shared/arms.js. node build.js && node tools/shots.js arms
const fs = require('fs'), path = require('path'), { WEAPONS } = require('../shared/arms'); const W = 288, H = 150, N = 4;
const LOOK = { rattler: [3.5, .42], hammer: [3.9, .5], breaker: [2.8, .3], furnace: [2.9, .26], cutter: [2.7, .22], hornets: [3.3, .06], needle: [4.1, .56] };      // how far away, and how far ahead of the turret's middle to look
module.exports = async ({ br, shot, out }) => {
  const cells = []; for (const w of WEAPONS) cells.push('data:image/png;base64,' + (await shot({ car: 'mantis', gun: w.id, a: w.id === 'hornets' ? .5 : .95, h: 1.02, d: LOOK[w.id][0], fov: 22, aim: [0, .27, LOOK[w.id][1]], w: W * 2.5, ht: H * 2.5, shadow: .8 })).toString('base64'));
  const rows = Math.ceil(WEAPONS.length / N), pg = await br.newPage({ viewport: { width: W * N, height: H * rows } });
  await pg.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${N},${W}px);background:#24262a">${cells.map((c) => `<div style="width:${W}px;height:${H}px;background:radial-gradient(80% 90% at 55% 45%,#a3a7ae,#5a5d64 60%,#2c2e33);overflow:hidden"><img src="${c}" style="width:${W}px;height:${H}px;display:block"></div>`).join('')}</body>`);
  await pg.waitForTimeout(200); const f = path.join(out, 'arms.jpg'); await pg.screenshot({ path: f, type: 'jpeg', quality: 78 }); console.log('arms', (fs.statSync(f).size / 1e3 | 0) + ' KB');
};
