// One car from four sides, while drawing it: node tools/shots.js turn /tmp/x grudge,anvil
const fs = require('fs'), path = require('path');
module.exports = async ({ shot, out, arg }) => { for (const id of arg) for (const [n, o] of Object.entries({ a: { a: .75, h: 1.5, d: 8.2 }, b: { a: 3.75, h: 2.1, d: 8.2 }, c: { a: 1.571, h: 1.0, d: 8.6 }, d: { a: 0, h: 1.1, d: 8.0 } })) fs.writeFileSync(path.join(out, `turn-${id}-${n}.png`), await shot({ car: id, skin: '', w: 1000, ht: 560, fov: 25, aim: [0, .8, 0], bg: 0x9aa0a6, ...o })); };
