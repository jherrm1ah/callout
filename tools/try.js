// Quick looks while drawing: node tools/shots.js try /tmp/x razor,tiger,maple
const fs = require('fs'), path = require('path');
module.exports = async ({ shot, out, arg }) => { const [car, ...ids] = arg; for (const id of ids) fs.writeFileSync(path.join(out, `try-${car}-${id}.png`), await shot({ car, skin: id === 'none' ? '' : id, w: 1200, ht: 560, a: .82, h: 1.35, d: 7.4, fov: 25 })); };
