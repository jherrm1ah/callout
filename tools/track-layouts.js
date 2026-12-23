// The layouts of the tracks. `node tools/track-layouts.js` checks every track in game/src/tracks.js, `node tools/track-layouts.js coast`
// prints the points of one layout, to be put into that file. Railyard and Pyramid Run were drawn point by point and only live there.
const fs = require('fs'), path = require('path'), { lap, check } = require('./track-generator');
const s = (n, u) => ({ s: n, u }), a = (g, r) => ({ a: g, r });
const LAYOUT = {
  coast: [[s(380), a(50, 130), s(70), a(-95, 110), s(50), a(45, 140), s(260), a(-40, 150), s(50), a(-75, 75), s(210), a(60, 90), s(60), a(-125, 62), s(180), a(35, 130), s(60), a(-35, 130), s(260, true), a(-50, 110), s(60), a(50, 110), s(60), a(-90, 80), s(160, true), a(-95, 60), s(30), a(5, 300), s(20)], 170, [[0, 0], [.06, 0], [.13, 5], [.2, 11], [.27, 12], [.35, 13], [.42, 20], [.5, 29], [.58, 34], [.68, 26], [.8, 12], [.9, 2], [.96, 0]]],
  mesa: [[s(420), a(-90, 110), s(240), a(45, 140), s(60), a(-45, 140), s(140), a(-90, 100), s(520), a(80, 95), s(150), a(-80, 95), s(400, true), a(-90, 100), s(420, true), a(40, 150), s(80), a(-40, 150), s(240), a(-90, 85), s(130), a(-35, 150), s(50), a(35, 150), s(110)], 210, [[0, 0], [.06, 3], [.12, 9], [.17, 3], [.25, -3], [.33, 8], [.4, 14], [.47, 6], [.55, 9], [.63, 14], [.71, 6], [.79, -2], [.87, 4], [.95, 1]]],
  alpine: [[s(520), a(180, 46), s(440), a(-180, 46), s(440), a(180, 46), s(430), a(-28, 130), s(70), a(28, 130), s(260, true), a(90, 60), s(260, true), a(90, 52), s(230)], 150, [[0, 0], [.07, 4], [.2, 14], [.32, 28], [.42, 42], [.5, 53], [.56, 58], [.66, 50], [.78, 28], [.87, 14], [.95, 3]]],
  tokyo: [[s(340), a(-90, 38), s(120), a(90, 34), s(80), a(-90, 34), s(200), a(-90, 34), s(150), a(60, 34), s(30), a(-60, 34), s(345), a(90, 45), s(180), a(-90, 45), s(330), a(-90, 48), s(420, true), a(45, 60), s(60), a(-45, 60), s(200), a(-90, 45), s(100, true), a(90, 45), s(120), a(-90, 45), s(120)], 170, [[0, 0], [.3, 1], [.6, 0], [.85, 1]]],
  redwood: [[s(300), a(-55, 85), s(70), a(55, 85), s(90), a(70, 80), s(60), a(-100, 62), s(150), a(50, 90), s(60), a(-80, 70), s(120), a(75, 70), s(40), a(-120, 58), s(110), a(-60, 90), s(380, true), a(45, 110), s(70), a(-60, 90), s(60), a(75, 80), s(120), a(-85, 64), s(130), a(-80, 75), s(170, true), a(60, 85), s(50), a(-60, 85), s(90), a(-90, 60), s(60)], 150, [[0, 0], [.06, 3], [.13, 8], [.2, 4], [.27, 12], [.35, 20], [.42, 13], [.5, 16], [.58, 16], [.64, 16], [.72, 9], [.8, 13], [.88, 5], [.95, 1]]],
};
if (process.argv[2]) console.log(JSON.stringify(lap(...LAYOUT[process.argv[2]])));
else {
  const w = {}; new Function('window', 'MAPS', fs.readFileSync(path.join(__dirname, '../game/src/tracks.js'), 'utf8').replace('window.TRACKS =', 'const TRACKS = window.TRACKS ='))(w, [{}, {}, {}, {}, {}]);
  for (const k in w.TRACKS) console.log(k.padEnd(9), JSON.stringify(check(w.TRACKS[k])), LAYOUT[k] ? JSON.stringify(lap(...LAYOUT[k])) === JSON.stringify(w.TRACKS[k]) ? 'as drawn here' : 'DIFFERS from the layout here' : '');
}
