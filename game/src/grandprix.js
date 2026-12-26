// Grand Prix: sixteen cars, two laps, on a longer and wider Mesa Speedway. That version of the track belongs to this race
// alone: it is not in MAPS, so the ordinary Mesa stays as it is, and modes.js puts the player's own track back afterwards.
// The ten extra cars are made the first time and kept off the scene between races.
(() => {
  if (!window.MODES || !window.CARLAB || !window.LOOKS || typeof slot !== 'function') return;
  const X = THREE, CARS = 16, LAPS2 = 2;
  // Laid out with tools/track-generator.js: 4.5 km a lap, no bend tighter than 90 m.
  const PTS = [
    [0,0,-270],[0,0.05,-230],[0,0.19,-190],[0,0.41,-150],[0,0.71,-110],[0,1.07,-70],[0,1.49,-30],[0,1.96,10],[0,2.47,50],[0,3.02,90],[0,3.7,130],[0,4.57,170],[0,5.56,210],[0,6.6,250],[0.6,6.91,262],[2.5,7.21,273.9],[5.6,7.51,285.6],[9.9,7.8,296.8],[15.4,8.09,307.5],[22,8.36,317.6],[29.6,8.61,327],[38.1,8.86,335.5],
    [47.4,9.08,343.1],[57.5,9.28,349.6],[68.3,9.47,355.1],[79.5,9.63,359.4],[91.1,9.76,362.5],[103,9.87,364.4],[115.1,9.94,365.1],[155.1,9.97,365.1],[195.1,9.64,365.1],[235.1,9.03,365.1],[275.1,8.2,365.1],[315.1,7.23,365.1],[355.1,6.2,365.1],[366.8,5.89,365.5],[378.5,5.59,366.9],[390.1,5.29,369.2],[401.4,5,372.4],[412.5,4.71,376.5],[423.2,4.44,381.4],[433.4,4.18,387.2],[443.2,3.95,393.7],[452.5,3.77,401],
    [461.1,3.58,409],[482.4,3.03,430.2],[503.6,2.43,451.4],[512.2,2.19,459.4],[521.5,1.93,466.7],[531.3,1.68,473.3],[541.5,1.42,479],[552.2,1.15,483.9],[563.3,0.89,488],[574.6,0.63,491.2],[586.2,0.37,493.5],[597.9,0.11,494.9],[609.7,-0.15,495.4],[644.7,-0.88,495.4],[679.7,-1.55,495.4],[714.7,-2.13,495.4],[749.7,-2.59,495.4],[761.4,-2.71,494.7],[773,-2.82,492.7],[784.4,-2.91,489.5],[795.2,-2.98,485],[805.6,-3.02,479.3],
    [815.2,-3.05,472.4],[824,-3.05,464.6],[831.8,-3.03,455.8],[838.6,-2.99,446.2],[844.3,-2.91,435.9],[848.8,-2.79,425],[852.1,-2.65,413.7],[854.1,-2.47,402.1],[854.7,-2.27,390.3],[854.7,-1.38,349.1],[854.7,-0.25,307.8],[854.7,1.06,266.6],[854.7,2.47,225.3],[854.7,3.91,184.1],[854.7,5.31,142.8],[854.7,6.6,101.6],[854.7,7.71,60.3],[855.5,8,47.9],[858,8.32,35.7],[862,8.64,23.9],[867.5,8.97,12.8],[874.4,9.3,2.4],
    [882.6,9.64,-6.9],[891.9,9.97,-15.1],[902.3,10.31,-22],[913.4,10.65,-27.5],[925.2,10.98,-31.5],[937.4,11.31,-33.9],[949.8,11.64,-34.8],[989.8,12.63,-34.8],[1029.8,13.5,-34.8],[1069.8,14.22,-34.8],[1109.8,14.73,-34.8],[1121.8,14.83,-35.5],[1133.7,14.91,-37.7],[1145.3,14.97,-41.3],[1156.3,15,-46.2],[1166.6,15,-52.5],[1176.1,14.97,-59.9],[1184.7,14.91,-68.5],[1192.1,14.82,-78],[1198.4,14.7,-88.3],[1203.3,14.56,-99.3],[1206.9,14.39,-110.9],
    [1209.1,14.19,-122.8],[1209.8,13.98,-134.8],[1209.8,13.1,-176.1],[1209.8,12.05,-217.3],[1209.8,10.89,-258.6],[1209.8,9.68,-299.8],[1209.8,8.5,-341.1],[1209.8,7.39,-382.3],[1209.8,6.58,-423.6],[1209.8,5.81,-464.8],[1209.2,5.56,-477.1],[1207.1,5.31,-489.3],[1203.7,5.05,-501.2],[1199,4.79,-512.6],[1193,4.52,-523.4],[1185.8,4.25,-533.4],[1177.6,3.97,-542.6],[1168.4,3.69,-550.9],[1158.3,3.41,-558],[1147.5,3.14,-564],[1136.1,2.86,-568.7],[1124.3,2.58,-572.1],
    [1112.1,2.3,-574.2],[1099.8,2.03,-574.9],[1059.8,1.16,-574.9],[1019.8,0.35,-574.9],[979.8,-0.38,-574.9],[939.8,-1,-574.9],[899.8,-1.49,-574.9],[859.8,-1.83,-574.9],[819.8,-1.99,-574.9],[779.8,-1.92,-574.9],[739.8,-1.48,-574.9],[699.8,-0.74,-574.9],[687.4,-0.45,-575.5],[675.2,-0.15,-577.2],[663.2,0.17,-580.1],[651.5,0.51,-584.2],[640.2,0.86,-589.3],[629.5,1.23,-595.5],[619.4,1.6,-602.7],[610,1.99,-610.8],[601.5,2.37,-619.8],[593.9,2.77,-629.5],
    [587.2,3.16,-639.9],[567.4,4.4,-674.1],[547.7,5.56,-708.3],[541,5.9,-718.7],[533.3,6.22,-728.4],[524.8,6.53,-737.4],[515.4,6.81,-745.5],[505.4,7.07,-752.7],[494.6,7.3,-758.9],[483.4,7.51,-764],[471.7,7.69,-768],[459.7,7.83,-771],[447.4,7.94,-772.7],[435.1,8.02,-773.3],[393.8,8.1,-773.3],[352.6,7.95,-773.3],[311.3,7.61,-773.3],[270.1,7.13,-773.3],[228.8,6.54,-773.3],[187.6,5.87,-773.3],[146.3,5.18,-773.3],[105.1,4.5,-773.3],
    [93.3,4.32,-772.7],[81.7,4.13,-770.7],[70.4,3.96,-767.4],[59.5,3.79,-762.9],[49.2,3.63,-757.2],[39.6,3.48,-750.4],[30.8,3.33,-742.5],[22.9,3.2,-733.8],[16.1,3.08,-724.1],[10.4,2.97,-713.8],[5.9,2.87,-703],[2.6,2.76,-691.6],[0.7,2.65,-680],[0,2.54,-668.3],[0,2.17,-628.4],[0,1.81,-588.6],[0,1.45,-548.8],[0,1.12,-509],[0,0.81,-469.1],[0,0.54,-429.3],[0,0.32,-389.5],[0,0.15,-349.7],
    [0,0.04,-309.8]];
  const TRACK = Object.assign({}, MAPS[1], {
    n: 'Mesa Grand', pts: PTS, hw: 14, ring: 1080, many: 380,
    grid: [9.6, 3.2, -3.2, -9.6],                                            // four cars to a row
    sites: [{ k: 'jump', u: .425, o: 10.9, w: 2.8 }, { k: 'jump', u: .72, o: -10.9, w: 2.8 }],
  });
  const EXTRA = [['VOSS', 'fiend', 0xd7263d], ['CALDER', 'razor', 0xf2f4f7], ['OKORO', 'kestrel', 0x2f6f4f], ['REYES', 'mantis', 0x7ed321], ['STRAND', 'brute', 0x22262d], ['IBARRA', 'vanta', 0x8a8f98], ['HOLT', 'grudge', 0x3f4a2c], ['MARLOW', 'anvil', 0x2b2f33], ['FINCH', 'mastodon', 0x5a4f33], ['ASHBY', 'veyronis', 0xf2b705]];
  // Slower cars at the front, quicker ones just ahead of you at the back, and the five you know spread among them.
  const ORDER = [5, 0, 6, 7, 1, 8, 9, 2, 10, 11, 3, 12, 13, 4, 14], TOPS = ORDER.map((_, i) => 48 + i * .7);
  const PAY = [950, 820, 720, 640, 570, 510, 460, 420, 380, 350, 320, 290, 260, 240, 220, 200];
  let made = [], tagE = [], lining = false;
  function make(q) { const [b, e] = body(q); made.push(b); tagE.push(e); }
  /** One more car with its name tag, off the scene. */
  function body([n, id, hex]) {
    const b = { g: new X.Group(), ws: [], top: 45, p: 0, v: 0, off: 0, car: id, extra: true }, e = document.createElement('div'); b.g.rotation.order = 'YXZ';
    LOOKS.dress(b, id, LOOKS.clean({ car: id, Paint: LOOKS.CUSTOM, hex, plate: n })); e.className = 'tag'; e.textContent = n; e.style.display = 'none'; return [b, e];
  }
  const DEF = {
    id: 'grand', name: 'Grand Prix', laps: LAPS2, map: TRACK, bots: ORDER, tops: TOPS,
    join() { made.forEach((b, i) => { S.add(b.g); ALL.push(b); names.push(EXTRA[i][0]); $('stage').appendChild(tagE[i]); tags.push(tagE[i]); }); },
    /** Get away at the front and the quickest come after you; far behind, the leaders ease off a little. There is always somebody to race. */
    tick() {
      const m = len / N; bots.forEach((b, i) => { const back = (prog - b.p) * m, room = 12 + (bots.length - 1 - i) * 22; b.gr = back > room ? Math.min(13, (back - room) * .12) : back < -260 ? Math.max(-4, (back + 260) * .02) : 0; });
    },
    end() { for (const b of ALL) b.gr = 0; for (const b of made) { b.g.visible = false; S.remove(b.g); } for (const e of tagE) { e.style.display = 'none'; e.remove(); } tags.splice(tags.length - made.length, made.length); },
    info: () => ({ map: 1 }),
    pay: (won, place) => PAY[place - 1] || 200,
    sub: () => `Lap ${Math.min(lapN, LAPS)} of ${LAPS}  ·  Position ${rank()} of ${CARS}`,
    result: (place) => ({ title: place === 1 ? 'Grand Prix winner' : place < 4 ? 'On the podium' : place < 9 ? 'A strong finish' : 'Lost in the pack', line: place === 1 ? 'I beat fifteen cars to win the Grand Prix' : `P${place} of ${CARS} in the Grand Prix` }),
  };
  /** Build the ten extra cars a few a frame, with their lighter versions, so the event itself has nothing left to make. Riftfall uses the same ones. */
  function field(progress, done) {
    const jobs = EXTRA.slice(made.length).map((e) => () => make(e)); if (window.smooth && smooth.ready) for (let i = 0; i < CARS - 1; i++) jobs.push(() => smooth.ready(i < 5 ? ALL[i] : made[i - 5]));
    const n = jobs.length; (function next() { if (!jobs.length) return done(); if (progress(1 - jobs.length / n) === false) return; const till = performance.now() + 60; do { try { jobs.shift()(); } catch (e) { console.warn('grand prix', e); } } while (jobs.length && performance.now() < till); requestAnimationFrame(next); })();
  }
  function start() {
    if (lining || MODES.busy()) return; lining = true; const still = MODES.waiting(), w = COVER.wait('Grand Prix');
    field((k) => { if (w.off || !still()) { if (!w.off) COVER.drop(); return lining = false; } w.bar(.06 + k * .6, 'Lining up 16 cars'); }, () => { lining = false; if (w.off) return; if (still()) COVER.start('Grand Prix', () => MODES.start(DEF)); else COVER.drop(); });
  }
  MODES.extra.push(() => ['Grand Prix', 'Start at the back of a full grid on a longer, wider Mesa Speedway.', `${CARS} CARS  |  ${LAPS2} LAPS`, start]);
  window.GRANDPRIX = { start, DEF, TRACK, field, body, get cars() { return made; }, get tags() { return tagE; }, EXTRA, names: EXTRA.map((e) => e[0]) };
})();
