// The pictures on the weapon cards of the Vault and the Market: game/assets/arms.webp, four across, on nothing, so that a card can be any colour, in the order of
// shared/arms.js. node build.js && node tools/shots.js arms
const fs = require('fs'), path = require('path'), { WEAPONS } = require('../shared/arms'); const W = 288, H = 150, N = 4;
const LOOK = { rattler: [3.5, .42], hammer: [3.9, .5], breaker: [3.25, .3], furnace: [2.9, .26], cutter: [3.15, .22], hornets: [3.3, .06], needle: [4.1, .56], longhorn: [3.9, .42], tandem: [4.1, .36], warden: [4.1, .36], outlaws: [3.9, .3] };      // how far away, and how far ahead of the turret's middle to look
module.exports = async ({ br, shot, out }) => {
  const cells = []; for (const w of WEAPONS) cells.push('data:image/png;base64,' + (await shot({ car: 'mantis', gun: w.id, a: w.id === 'hornets' ? .5 : w.id === 'tandem' ? .8 : w.id === 'outlaws' ? .6 : .95, h: 1.02, d: LOOK[w.id][0] * .76, fov: 22, aim: [0, .27, LOOK[w.id][1]], w: W * 2.5, ht: H * 2.5, shadow: .3 })).toString('base64'));
  const rows = Math.ceil(WEAPONS.length / N), pg = await br.newPage({ viewport: { width: W * N, height: H * rows } });
  await pg.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${N},${W}px);">${cells.map((c) => `<div style="width:${W}px;height:${H}px;overflow:hidden"><img src="${c}" style="width:${W}px;height:${H}px;display:block"></div>`).join('')}</body>`);
  await pg.waitForTimeout(200); const f = path.join(out, 'arms.webp'), png = (await pg.screenshot({ omitBackground: true })).toString('base64');
  fs.writeFileSync(f, Buffer.from((await pg.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86); }, png)).split(',')[1], 'base64')); console.log('arms', (fs.statSync(f).size / 1e3 | 0) + ' KB');
};
