// Stadium Battle: six cars in one of five arenas (arenas.js), three minutes, most knockouts wins.
//
// Strategy comes from three layers:
//  - Every car has a roof gun that aims by itself at whoever is in front (gun.js) and can run
//    out of bullets. Mystery crates hold bullets and one weapon at a time (missiles, mines,
//    shield, shockwave); the green ARMOUR crates always give armour back, so the map is a fight over crate spawns.
//  - Every car has its own special skill that charges over time and faster when
//    you deal or take damage: Car Concept turns into a walking Titan mech,
//    Veyronis calls swords down from the sky, Auron rams in flames, B8 Velocita
//    calls lightning, B8 Black opens a black hole and B8 Zero fires an EMP.
//  - Pillars give cover from missiles and boost pads let you escape or ram.
//
// The arena is built away from the circuits. While a battle runs, the car's own
// engine, gearbox and tyre model still drive it (drive()), but the track's
// walls and steering assist are replaced by the arena's, and the five rivals
// become fighters driven by the AI here (or by friends in a private match).
(() => {
  if (typeof step !== 'function' || typeof ALL === 'undefined' || typeof drive !== 'function') return;
  const X = THREE;
  const g = (k, d) => { try { const r = eval(k); return r === undefined ? d : r; } catch (e) { return d; } };
  const AX = 0, AZ = -6000, RW = window.ARENAS.RW, CR = 1.55, MATCH = 180, PI = Math.PI;
  const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // The arena being fought in (arenas.js). Its shapes are measured from the middle of the floor.
  const AS = window.ARENAS; let MAP = AS.LIST[0];
  const lx = (q) => q - AX, lz = (q) => q - AZ;
  const PADS = [], CRATES = [];
  const pickMap = (k) => AS.LIST[Math.abs(k | 0) % AS.LIST.length];
  const savedMap = () => { try { return Math.max(0, AS.LIST.findIndex((m) => m.id === localStorage.getItem('apex-arena'))); } catch (e) { return 0; } };

  const SK = {
    concept: { n: 'TITAN FORM', d: 'Transform into a walking mech: heavy armour, arm cannons, ground stomp.', col: '#f1f2f4' },
    veyronis: { n: 'SKY BLADES', d: 'Seven swords fall from the sky onto your target.', col: '#5fd4ff' },
    auron: { n: 'INFERNO RAM', d: 'A blazing charge. Rams hit twice as hard and mines cannot touch you.', col: '#ff5a1c' },
    b8v: { n: 'THUNDERSTORM', d: 'Lightning strikes the three closest rivals and stuns them.', col: '#dfe8ff' },
    b8k: { n: 'GRAVITY WELL', d: 'A black hole that drags rivals in and crushes them.', col: '#ffb56a' },
    fiend: { n: 'GROUND ZERO', d: 'Launches on its back wheels, then slams down and splits the floor open ahead.', col: '#ff3b2a' },
    vanta: { n: 'PHASE STRIKE', d: 'Vanishes, then reappears behind its target with a blast.', col: '#f2f4f6' },
    razor: { n: 'LANCE', d: 'A beam from the nose that burns every rival in its path.', col: '#ff2038' },
    mantis: { n: 'SWARM', d: 'Launches a swarm of small homing missiles.', col: '#ffd23a' },
    brute: { n: 'IRON HEART', d: 'Repairs the car and throws back everyone close to it.', col: '#7be3a2' },
    kestrel: { n: 'SLOW MOTION', d: 'Time slows for every rival nearby, and their missiles fall. Not for you.', col: '#6fb8ff' },
    grudge: { n: 'HARPOON', d: 'Fires a hook on a chain into a rival, then drags them back to you.', col: '#d8b46a' },
    anvil: { n: 'SENTRY', d: 'A gun on legs that shoots the closest rival.', col: '#c9d2d8' },
    mastodon: { n: 'BARRAGE', d: 'Calls mortar shells down around a rival. The rings show where they land.', col: '#ff8a3a' },
    outrider: { n: 'TAIL GUN', d: 'The gun on the bed wakes up and shoots the closest rival while you drive.', col: '#e8c98a' },
    b8z: { n: 'EMP OVERLOAD', d: 'A pulse that shorts every rival nearby: no weapons, no skills, no speed.', col: '#38f2c8' },
  };
  // What the Vault's Skill upgrade adds to each car's skill, per level (0 to 3); every level also charges 15% faster.
  const SKUP = {
    grudge: (l) => `the hook hits for ${18 + 3 * l} and holds for ${(.8 + .15 * l).toFixed(1)} s`, anvil: (l) => `the sentry stands for ${9 + 1.5 * l} s`, mastodon: (l) => `${7 + l} shells fall`, outrider: (l) => `the gun fires for ${7 + l} s`,
    vanta: (l) => `the blast hits for ${24 + 4 * l}`, razor: (l) => `the beam burns for ${(1.6 + .25 * l).toFixed(2)} s`, mantis: (l) => `${5 + l} missiles launch`,
    brute: (l) => `repairs ${30 + 6 * l} health`, kestrel: (l) => `lasts ${(4 + .5 * l).toFixed(1)} s`,
    fiend: (l) => `the crack runs ${40 + 6 * l} m and hits for ${28 + 3 * l}`,
    concept: (l) => `Titan Form lasts ${8 + l} s`, veyronis: (l) => `${7 + l} swords fall`, auron: (l) => `Inferno Ram lasts ${(4.5 + .7 * l).toFixed(1)} s`,
    b8v: (l) => `lightning hits for ${22 + 3 * l}`, b8k: (l) => `the black hole lasts ${(4.6 + .6 * l).toFixed(1)} s`, b8z: (l) => `the pulse reaches ${26 + 2 * l} m and jams for ${(5 + .6 * l).toFixed(1)} s`,
  };
  window.skillUp = { name: () => SK[window.ARMS.skill()].n, note: (l) => `${SK[window.ARMS.skill()].n} level ${l}: ${SKUP[window.ARMS.skill()](l)}, charges ${15 * l}% faster in Stadium Battle` };
  // Arena gear: bought with coins on the Gear up screen, kept per car (in its saved config), three levels each.
  const GEAR = {
    shield: { n: 'SHIELD DEFENCE', col: '#5fb8ff', d: 'A shield that switches on by itself when you drop below 35 health, once per life.', fx: (l) => l ? `${1 + l} s emergency shield` : 'No shield' },
    armour: { n: 'ARMOUR PLATING', col: '#d1d2d4', d: 'Steel plates. Every hit hurts less.', fx: (l) => l ? `${8 * l}% less damage taken` : 'Stock body' },
    ram: { n: 'RAM BARS', col: '#ff5a1c', d: 'A reinforced nose for driving into people.', fx: (l) => l ? `${15 * l}% more ram damage` : 'Stock bumper' },
    rack: { n: 'WEAPON RACK', col: '#ffd23a', d: 'A bigger drum for your weapon, and missiles, every life.', fx: (l) => ['Start with a small drum', 'Start with a big drum', 'Big drum and 2 missiles', 'Big drum and 3 missiles'][l] },
  };
  const GCOST = [1000, 2000, 3500], SCOST = [1500, 3000, 5000];
  const gearOf = () => { const q = (g('cfg', {}) || {}).gear || {}, o = {}; for (const k in GEAR) o[k] = lvl(q[k]); return o; };
  // Every new life starts with the rack's weapon and a fresh emergency shield.
  const armUp = (f) => { const r = f.gear ? f.gear.rack : 0; f.autoSh = !!(f.gear && f.gear.shield); f.rds = f.net ? 999 : Math.max(f.rds | 0, r ? 100 : 40); f.gunT = 0; if (f.net) return; if (!f.w) { if (r > 1) { f.w = 'missile'; f.ammo = r; } else idleW(f); } };
  // Between special weapons a car goes back to its gun, for as long as there are bullets.
  const MAXR = 150, idleW = (f) => { f.w = f.rds >= window.ARMS.weapon(f.gun).use ? 'gun' : null; f.ammo = f.w ? 1 : 0; };
  // Rivals gear up as well: about as much as you have (in a private match, the same everywhere: one of each kind by slot),
  // spent the way each car likes to fight.
  const TASTE = { b8k: ['armour', 'ram', 'shield', 'rack'], auron: ['ram', 'ram', 'armour', 'rack'], b8v: ['rack', 'armour', 'shield', 'ram'], veyronis: ['rack', 'shield', 'armour', 'ram'], b8z: ['shield', 'rack', 'armour', 'ram'], concept: ['armour', 'rack', 'ram', 'shield'], fiend: ['ram', 'armour', 'rack', 'shield'], vanta: ['rack', 'ram', 'shield', 'armour'], razor: ['ram', 'rack', 'armour', 'shield'], mantis: ['rack', 'shield', 'armour', 'ram'], brute: ['armour', 'ram', 'shield', 'rack'], kestrel: ['shield', 'ram', 'rack', 'armour'], grudge: ['ram', 'armour', 'rack', 'shield'], anvil: ['armour', 'rack', 'shield', 'ram'], mastodon: ['armour', 'shield', 'rack', 'ram'], outrider: ['rack', 'ram', 'armour', 'shield'] };
  function rivalGear(f) {
    const o = { shield: 0, armour: 0, ram: 0, rack: 0 }, t = TASTE[f.car] || TASTE.concept, own = gearOf(), mine = own.shield + own.armour + own.ram + own.rack;
    let pts = AR.net ? 2 : Math.max(0, Math.min(12, mine + (f.i % 3) - 1)); for (let k = 0; pts > 0 && k < 40; k++) { const q = t[k % 4]; if (o[q] < 3) { o[q]++; pts--; } } return o;
  }
  // Put the gear on the car as real parts.
  const wear = (f) => { if (window.GEARKIT) window.GEARKIT.fit(f.g, f.car, f.gear); f.rig = window.GUN.fit(f.g, f.car, f.gear, f.gun); };
  // What each car carries on its roof and which skill it has: yours from the Vault, a friend's from their phone, and the
  // rivals each their own, the way they like to fight.
  const ROOF = { concept: 'hammer', veyronis: 'needle', auron: 'furnace', b8v: 'cutter', b8k: 'tandem', b8z: 'cutter', fiend: 'hammer', vanta: 'needle', razor: 'rattler', mantis: 'hornets', brute: 'outlaws', kestrel: 'rattler', grudge: 'longhorn', anvil: 'cutter', mastodon: 'warden', outrider: 'longhorn' };
  function arm(f) { const L = f.net ? (f.b.look || {}) : null, A1 = window.ARMS; f.gun = f.me ? A1.gun() : L ? L.gun || 'rattler' : ROOF[f.car] || 'rattler'; f.skl = f.me ? A1.skill() : L ? L.skl || f.car : f.car; if (!SK[f.skl]) f.skl = 'concept'; }
  const lvl = (n) => clamp(n | 0, 0, 3), chg = (f) => 1 + .15 * (f.slv || 0);
  // Two teammates' skills within COMBO_MS of each other set off a combined strike, named for the pair.
  const COMBO_MS = 4000, REVIVE_T = 2, REVIVE_R = 6.5;
  const COMBO = {
    'concept+veyronis': 'KNIGHT TITAN', 'auron+concept': 'MOLTEN COLOSSUS', 'b8v+concept': 'STORM TITAN', 'b8k+concept': 'DARK COLOSSUS', 'b8z+concept': 'OVERCLOCK',
    'auron+veyronis': 'FLAMING BLADES', 'b8v+veyronis': 'THUNDER BLADES', 'b8k+veyronis': 'BLADE VORTEX', 'b8z+veyronis': 'STATIC EDGE',
    'auron+b8v': 'FIRESTORM', 'auron+b8k': 'SUPERNOVA', 'auron+b8z': 'BURNOUT', 'b8k+b8v': 'DARK STORM', 'b8v+b8z': 'BLACKOUT', 'b8k+b8z': 'DEAD STAR',
    'concept+fiend': 'EARTHBREAKER', 'fiend+veyronis': 'BLADE CANYON', 'auron+fiend': 'ERUPTION', 'b8v+fiend': 'STORMQUAKE', 'b8k+fiend': 'ABYSS', 'b8z+fiend': 'AFTERSHOCK',
  };
  // Pairs without a name of their own take a word from each car.
  const WORD = { concept: ['TITAN', 'COLOSSUS'], veyronis: ['BLADE', 'EDGE'], auron: ['MOLTEN', 'INFERNO'], b8v: ['STORM', 'THUNDER'], b8k: ['DARK', 'VORTEX'], b8z: ['STATIC', 'BLACKOUT'], fiend: ['SEISMIC', 'QUAKE'], vanta: ['PHANTOM', 'PHASE'], razor: ['CRIMSON', 'LANCE'], mantis: ['HORNET', 'SWARM'], brute: ['IRON', 'HAMMER'], kestrel: ['FROZEN', 'HOUR'], grudge: ['CHAINED', 'HOOK'], anvil: ['STEEL', 'SENTRY'], mastodon: ['SIEGE', 'BARRAGE'], outrider: ['DESERT', 'TAILGUN'] };
  const pairName = (a, b) => { const [p, q] = [a, b].sort(); return WORD[p] && WORD[q] ? `${WORD[p][0]} ${WORD[q][1]}` : 'TEAM STRIKE'; };
  const comboName = (a, b) => a === b ? 'DOUBLE ' + (SK[a] || SK.concept).n : COMBO[[a, b].sort().join('+')] || pairName(a, b);
  const WP = {
    missile: { n: 'MISSILES', a: 2, col: '#ff5d3a' }, gun: { n: 'MACHINE GUN', a: 1, col: '#ffd23a' }, mines: { n: 'MINES', a: 3, col: '#ff3a6a' },
    shield: { n: 'SHIELD', a: 1, col: '#5fb8ff' }, shock: { n: 'SHOCKWAVE', a: 1, col: '#ff5a4a' },
  };
  const RV = window.CALLOUT_RIVALS;

  const AR = { on: false, built: false, t: MATCH, count: 0, over: false, F: [], proj: [], mines: [], fx: [], swords: [], wells: [], combos: [], feed: [], keep: null, net: null };
  window.arena = AR;

  // ------------------------------------------------------------------ textures and helpers
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return t; };
  const armourFace = (c) => { const r = c.createLinearGradient(0, 0, 128, 128); r.addColorStop(0, '#2fbf62'); r.addColorStop(1, '#0f6b38'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#eafff0'; c.lineWidth = 8; c.strokeRect(7, 7, 114, 114); c.fillStyle = '#fff'; c.fillRect(54, 20, 20, 60); c.fillRect(34, 40, 60, 20); c.font = '900 22px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('ARMOUR', 64, 108, 100); };
  const std = (o) => new X.MeshStandardMaterial(Object.assign({ roughness: .8 }, o));
  const glow = (c) => new X.MeshBasicMaterial({ color: c, toneMapped: false });
  const radial = (stops) => cv(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([a, b]) => r.addColorStop(a, b)); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
  let G0 = null; // arena group
  // Phones and the lower graphics settings light the arena with the sun and sky alone, as a race is lit. A lamp is worked
  // out for every pixel of the screen, and four of them were most of what the arena cost.
  const plainLight = () => g('touch', false) || g('gfx', 1) < 2;
  function light() {
    const few = plainLight(); AR.lamps.forEach((l) => { l.color.set(MAP.lamp); l.visible = !few; }); AR.flash.visible = AR.fill.visible = !few;
    if (few) { sun.color.set(MAP.lamp); sun.intensity = MAP.tm === 2 ? 2.1 : 2; hemi.intensity = MAP.tm === 2 ? .95 : .7; }
  }
  // The floor's grain: slabs with worn joints, repeated every eight metres, so speed can be seen on a wide floor. The same picture, much larger, makes worn and clean patches.
  function slabs(m) {
    const N = 512, R = Math.random, t = cv(N, N, (c) => { c.fillStyle = '#bdbcba'; c.fillRect(0, 0, N, N); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = 172 + R() * 30 | 0; c.fillStyle = `rgb(${q},${q},${q - 2})`; c.fillRect(x * 256, y * 256, 256, 256); }
      for (let i = 0; i < 26000; i++) { const q = 110 + R() * 140 | 0; c.fillStyle = `rgba(${q},${q},${q},.38)`; c.fillRect(R() * N, R() * N, 1 + R() * 1.6, 1 + R() * 1.6); } for (let i = 0; i < 26; i++) { const x = R() * N, y = R() * N, r = 14 + R() * 60, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(46,44,42,${.08 + R() * .2})`); g.addColorStop(1, 'rgba(46,44,42,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      c.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = 40 + R() * 430, y = 40 + R() * 430, a = R() * 7; c.strokeStyle = 'rgba(34,33,32,.55)'; c.lineWidth = .8 + R(); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (R() - .5) * 1.1; x += Math.cos(a) * 7; y += Math.sin(a) * 7; c.lineTo(x, y); } c.stroke(); }
      for (const k of [0, 256]) { c.fillStyle = 'rgba(30,30,31,.8)'; c.fillRect(0, k, N, 3); c.fillRect(k, 0, 3, N); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(0, k + 3, N, 1.5); c.fillRect(k + 3, 0, 1.5, N); } });
    t.wrapS = t.wrapT = X.RepeatWrapping; t.anisotropy = 8; AR.slab = { value: 1 };
    m.onBeforeCompile = (sh) => { sh.uniforms.uSlab = { value: t }; sh.uniforms.uSlabK = AR.slab; sh.fragmentShader = 'uniform sampler2D uSlab;uniform float uSlabK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nvec2 sv=vUv*${((RW + 1) / 8).toFixed(2)};float sl=texture2D(uSlab,sv).r,sw=texture2D(uSlab,sv*.137+.31).r;diffuseColor.rgb*=mix(1.,sl*(.62+sw*1.05),uSlabK);diffuseColor.rgb/=.94+diffuseColor.rgb*.44;   // bright paint stays under white in the lamps`); };
    return m;
  }

  function build() {
    if (AR.built) return; AR.built = true;
    const grp = new X.Group(); grp.visible = false; S.add(grp); G0 = grp;
    // Floor and barrier: each arena paints its own (useMap).
    const floor = new X.Mesh(new X.CircleGeometry(RW + 1, 96), slabs(std({ roughness: .75, metalness: .05, color: 0xb0b0b0, envMapIntensity: .35 }))); floor.rotation.x = -PI / 2; floor.position.set(AX, .03, AZ); floor.receiveShadow = true; floor.renderOrder = 2; grp.add(floor); AR.floor = floor;   // drawn after whatever stands on it: hidden floor costs nothing
    const wall = new X.Mesh(new X.CylinderGeometry(RW + .6, RW + .6, 2.2, 128, 1, true), std({ side: X.BackSide, roughness: .7 })); wall.position.set(AX, 1.1, AZ); grp.add(wall); AR.wall = wall; wall.renderOrder = 1;
    // The catch fence: steel mesh between posts that lean in at the top, and two cables.
    { const net = cv(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(176,182,190,.95)'; c.lineWidth = 3; for (let k = 0; k <= 128; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 128); c.moveTo(0, k); c.lineTo(128, k); c.stroke(); } }); net.wrapS = net.wrapT = X.RepeatWrapping; net.repeat.set(Math.round(2 * PI * RW / 1.6), 2.4); const r0 = RW + .85, mesh = new X.Mesh(new X.LatheGeometry([[r0, 2.2], [r0, 5.2], [r0 - .7, 6.1]].map((p) => new X.Vector2(...p)), 128), new X.MeshBasicMaterial({ map: net, color: 0x7c828a, transparent: true, opacity: .42, side: X.DoubleSide, depthWrite: false })); mesh.position.set(AX, 0, AZ); grp.add(mesh);
      const n = 72, steel = std({ color: 0x8d939b, metalness: .7, roughness: .4 }), post = X.BufferGeometryUtils.mergeBufferGeometries([new X.CylinderGeometry(.07, .07, 3.1, 6).translate(0, 3.7, 0), new X.CylinderGeometry(.06, .06, 1.2, 6).translate(0, .57, 0).rotateX(-.66).translate(0, 5.2, 0)]), im = new X.InstancedMesh(post, steel, n), o = new X.Object3D(); for (let k = 0; k < n; k++) { const a = k / n * 2 * PI; o.position.set(AX + Math.sin(a) * r0, 0, AZ + Math.cos(a) * r0); o.rotation.y = a; o.updateMatrix(); im.setMatrixAt(k, o.matrix); } im.frustumCulled = false; grp.add(im); for (const [r, y] of [[r0, 5.2], [r0 - .7, 6.1]]) { const c = new X.Mesh(new X.TorusGeometry(r, .035, 4, 128).rotateX(PI / 2), steel); c.position.set(AX, y, AZ); grp.add(c); } }
    // The stands, roof and light rig (bowl.js).
    const mast = std({ color: 0x8c9096, metalness: .7, roughness: .4 }); AR.bowl = window.BOWL.build({ X, cv, std, glow, radial }, grp, AX, AZ, RW, g('touch', false));
    for (let k = 0; k < 4; k++) { const a = k / 4 * 2 * PI + PI / 4, l = new X.SpotLight(0xfff1d6, 1.3, 400, .66, .6, 1.2); l.position.set(AX + Math.sin(a) * (RW + 15), 48, AZ + Math.cos(a) * (RW + 15)); l.target.position.set(AX - Math.sin(a) * 10, 0, AZ - Math.cos(a) * 10); grp.add(l); grp.add(l.target); (AR.lamps = AR.lamps || []).push(l); }
    const fill = AR.fill = new X.HemisphereLight(0xd7e2ff, 0x3a3430, .28); grp.add(fill);
    // Jumbotron over the centre.
    AR.scr = document.createElement('canvas'); AR.scr.width = 512; AR.scr.height = 288; AR.scrT = new X.CanvasTexture(AR.scr); AR.scrT.encoding = X.sRGBEncoding;
    const jt = new X.Group(); jt.position.set(AX, 25, AZ); jt.scale.setScalar(1.5);
    const frame = std({ color: 0x15171b, metalness: .6, roughness: .4 }), face = new X.MeshBasicMaterial({ map: AR.scrT, toneMapped: false });
    { const G = [], box = (w, h, d, x, y, z, ry = 0) => G.push(new X.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z)); box(15.4, 9.2, 15.4, 0, 0, 0); for (let k = 0; k < 4; k++) { const a = k * PI / 2, s = Math.sin(a), c = Math.cos(a), at = (w, h, d, x, y, z) => box(w, h, d, x * c + z * s, y, -x * s + z * c, a); at(15.9, .42, .55, 0, 4.42, 7.85); at(15.9, .42, .55, 0, -4.42, 7.85); at(.6, 9.2, .6, 7.85, 0, 7.85); at(12, .5, .5, 0, 5.6, 6.2); for (const x of [-5, 0, 5]) at(.22, 1.3, .22, x, 5.0, 6.2); for (let i = 0; i < 6; i++) at(.9, .62, .8, i % 2 ? 7.0 : -7.0, -5.4 - (i >> 1) * .66, 7.0 - (i >> 1) * .22); }
      G.push(new X.CylinderGeometry(9.2, 10.6, 1.2, 8, 1).rotateY(PI / 8).translate(0, 5.0, 0), new X.CylinderGeometry(6.2, 5.6, .4, 32).translate(0, -7.1, 0)); for (let k = 0; k < 4; k++) G.push(new X.CylinderGeometry(.08, .08, 2.6, 6).translate(Math.sin(k * PI / 2 + PI / 4) * 5.4, -5.8, Math.cos(k * PI / 2 + PI / 4) * 5.4)); jt.add(new X.Mesh(X.BufferGeometryUtils.mergeBufferGeometries(G.map((q) => q.toNonIndexed ? q.toNonIndexed() : q)), frame)); }
    { const tx = cv(1024, 64, (c) => { c.fillStyle = '#0e0f11'; c.fillRect(0, 0, 1024, 64); c.font = 'italic 900 44px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#e8e9ec' : '#f2c832'; c.fillText(i % 2 ? 'STADIUM' : 'RIFT3', 128 + i * 256, 34); } c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 64; y += 4) c.fillRect(0, y, 1024, 1); }); tx.wrapS = X.RepeatWrapping; tx.repeat.set(3, 1); const o = new X.Mesh(new X.CylinderGeometry(6.4, 6.4, 1.3, 48, 1, true), new X.MeshBasicMaterial({ map: tx, side: X.DoubleSide, toneMapped: false, color: 0xd0d3d8 })); o.position.y = -6.3; jt.add(o); }
    for (let k = 0; k < 4; k++) { const p = new X.Mesh(new X.PlaneGeometry(15, 8.44), face); const a = k * PI / 2; p.position.set(Math.sin(a) * 7.85, 0, Math.cos(a) * 7.85); p.rotation.y = a; jt.add(p); }
    for (const [a, b] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { const c = new X.Mesh(new X.CylinderGeometry(.06, .06, 12, 4), mast); c.position.set(a, 11, b); jt.add(c); }
    grp.add(jt); AR.jt = jt;
    // Mystery crates.
    const crT = cv(128, 128, (c) => { const r = c.createLinearGradient(0, 0, 128, 128); r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#d2d3d5'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#202123'; c.lineWidth = 9; c.strokeRect(7, 7, 114, 114); c.fillStyle = '#202123'; c.font = '900 84px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('?', 64, 96); });
    // Two crates in every arena always hold armour: a green plate with a cross and the word on it.
    const arT = cv(128, 128, armourFace); AR.crM = [new X.MeshBasicMaterial({ map: crT, toneMapped: false }), new X.MeshBasicMaterial({ map: arT, toneMapped: false })];
    const crM = AR.crM[0], crG = new X.BoxGeometry(2.3, 2.3, 2.3), postT = cv(8, 64, (c) => { const q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = q; c.fillRect(2, 0, 4, 64); });
    const haloT = radial([[0, 'rgba(215,232,255,.6)'], [1, 'rgba(150,190,255,0)']]);
    AR.boxes = Array.from({ length: Math.max(...AS.LIST.map((m) => m.crates.length)) }, () => { const m = new X.Mesh(crG, crM); m.visible = false; const s = new X.Sprite(new X.SpriteMaterial({ map: haloT, blending: X.AdditiveBlending, depthWrite: false })); s.scale.setScalar(6.5); m.add(s);
      // A thin post of light, so a crate can be found from across the floor.
      const p = new X.Sprite(new X.SpriteMaterial({ map: postT, blending: X.AdditiveBlending, depthWrite: false, fog: false })); p.center.set(.5, 0); p.scale.set(1.3, 13, 1); m.add(p); grp.add(m); return m; });
    // Effect pools.
    AR.fireT = radial([[0, 'rgba(255,250,220,1)'], [.25, 'rgba(255,190,70,.95)'], [.6, 'rgba(255,80,20,.55)'], [1, 'rgba(120,20,0,0)']]);
    AR.smokeT = radial([[0, 'rgba(70,70,72,.75)'], [1, 'rgba(40,40,40,0)']]);
    AR.glowT = radial([[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
    AR.flash = new X.PointLight(0xffa860, 0, 40, 2); grp.add(AR.flash);
    AR.pool = []; for (let k = 0; k < 40; k++) { const s = new X.Sprite(new X.SpriteMaterial({ map: AR.fireT, blending: X.AdditiveBlending, depthWrite: false, transparent: true })); s.visible = false; grp.add(s); AR.pool.push({ s, t: 0, life: 1, kind: 'fire' }); }
    AR.tracers = []; for (let k = 0; k < 24; k++) { const geo = new X.BufferGeometry(); geo.setAttribute('position', new X.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)); const l = new X.Line(geo, new X.LineBasicMaterial({ color: 0xffe08a, transparent: true, toneMapped: false })); l.visible = false; l.frustumCulled = false; grp.add(l); AR.tracers.push({ l, t: 0 }); }
    AR.missileG = new X.CylinderGeometry(.13, .13, 1.3, 8); AR.missileG.rotateX(PI / 2); AR.missileM = std({ color: 0xdedede, metalness: .6, roughness: .3 });
    AR.mineG = new X.CylinderGeometry(.55, .65, .22, 14); AR.mineM = std({ color: 0x24262b, metalness: .5 }); AR.mineL = glow(0xff2030);
    AR.shieldM = new X.MeshBasicMaterial({ color: 0x5fb8ff, transparent: true, opacity: .22, depthWrite: false, blending: X.AdditiveBlending, toneMapped: false });
    AR.shieldG = new X.SphereGeometry(2.9, 24, 16);
  }

  // Swap in an arena: its scenery is built the first time it is used.
  const made = {}, kit = { X, cv, std, glow, radial };
  function useMap(m) {
    MAP = m; AR.map = m;
    const q = made[m.id] = made[m.id] || Object.assign(AS.scene(m, kit), { floor: AS.floor(m, kit), wall: AS.barrier(m, kit) });
    if (!q.grp.parent) { q.grp.position.set(AX, 0, AZ); G0.add(q.grp); }
    for (const k in made) made[k].grp.visible = made[k] === q; AR.scene = q;
    const f = AR.floor.material, w = AR.wall.material; f.map = q.floor; w.map = q.wall; f.roughness = m.ice ? .16 : m.wx ? .3 : .75; f.metalness = m.ice ? .1 : .05; f.envMapIntensity = m.ice ? .7 : m.wx ? .8 : .35; f.needsUpdate = w.needsUpdate = true;
    AR.slab.value = m.ice ? .3 : 1; const few = plainLight(); AR.lamps.forEach((l) => { l.color.set(m.lamp); l.visible = !few; }); AR.flash.visible = AR.fill.visible = !few;
    if (!q.ready) { q.ready = true; warm(); }
    PADS.splice(0, PADS.length, ...m.pads.map((o) => ({ x: AX + o.x, z: AZ + o.z, h: o.h })));
    AR.boxes.forEach((b) => { b.visible = false; });
    CRATES.splice(0, CRATES.length, ...m.crates.map(([a, b], k) => { const mesh = AR.boxes[k]; mesh.position.set(AX + a, 1.8, AZ + b); const arm = (m.armour || [5, 7]).includes(k); mesh.material = AR.crM[arm ? 1 : 0]; for (const q of mesh.children) q.material.color.setHex(arm ? 0x5dff8a : 0xffffff); return { x: AX + a, z: AZ + b, on: true, t: 0, mesh, arm }; }));
  }

  // Build the shaders for the skills now, while the gates are shut, so none is built in the middle of the fight.
  let warmed = null;
  function warm() {
    if (warmed) return; if (!AR.wave) AR.wave = window.SHOCK.system(G0); warmed = new X.Group(); const vis = G0.visible; G0.visible = true;
    try {
      warmed.add(mechKit(), swordMesh(), new X.Mesh(AR.missileG, AR.missileM), new X.Mesh(AR.mineG, AR.mineM), new X.Mesh(AR.mineG, AR.mineL), new X.Mesh(AR.shieldG, AR.shieldM));
      warmed.add(new X.Mesh(AR.mineG, new X.MeshBasicMaterial({ transparent: true, toneMapped: false, blending: X.AdditiveBlending, side: X.DoubleSide })), new X.Mesh(AR.mineG, new X.MeshBasicMaterial({ transparent: true, toneMapped: false })));
      G0.add(warmed); R.compile(S, cam);
    } catch (e) { console.warn('warm', e); }
    G0.remove(warmed); G0.visible = vis;
  }

  // ------------------------------------------------------------------ sound
  function sfx(kind, x, z, vol = 1) {
    const A = g('A'), sn = g('snd'); if (!A || !sn || A.state !== 'running') return;
    const t = A.currentTime, out = A.createGain(), pan = A.createPanner();
    Object.assign(pan, { panningModel: g('touch', false) || (window.GUN.MAKE[kind] && kind !== 'servo' || kind === 'gun') ? 'equalpower' : 'HRTF', distanceModel: 'inverse', refDistance: 8, rolloffFactor: 1.2, maxDistance: 400 });
    if (pan.positionX) { pan.positionX.value = x; pan.positionY.value = 1; pan.positionZ.value = z; } else pan.setPosition(x, 1, z);
    out.connect(pan); pan.connect(sn.out);
    const nb = AR.nb || (AR.nb = (() => { const b = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })());
    const noise = (f, type, dur, gain, q = 1) => { const n = A.createBufferSource(); n.buffer = nb; const fl = A.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = A.createGain(); gg.gain.setValueAtTime(gain * vol, t); gg.gain.exponentialRampToValueAtTime(.001, t + dur); n.connect(fl); fl.connect(gg); gg.connect(out); n.start(t); n.stop(t + dur + .05); return fl; };
    const tone = (type, f0, f1, dur, gain) => { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const gg = A.createGain(); gg.gain.setValueAtTime(gain * vol, t); gg.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + dur + .05); };
    if (window.GUN.MAKE[kind] && kind !== 'servo' || kind === 'gun') return void window.GUN.play(A, out, kind === 'gun' ? 'shot' : kind, vol);
    switch (kind) {
      case 'boom': noise(900, 'lowpass', 1.4, 1.4).frequency.exponentialRampToValueAtTime(120, t + 1); tone('sine', 90, 30, .8, .9); break;
      case 'big': noise(700, 'lowpass', 2.2, 1.8).frequency.exponentialRampToValueAtTime(80, t + 1.6); tone('sine', 70, 25, 1.4, 1.2); break;
      case 'launch': noise(2500, 'bandpass', .7, .7, 2).frequency.exponentialRampToValueAtTime(600, t + .6); break;
      case 'hit': noise(4000, 'highpass', .08, .5); break;
      case 'crash': noise(1800, 'bandpass', .35, 1.1, .8); tone('triangle', 240, 80, .2, .4); break;
      case 'pickup': tone('sine', 660, 1320, .18, .35); tone('sine', 990, 1980, .22, .2); break;
      case 'mine': tone('square', 1200, 1200, .06, .15); break;
      case 'shield': tone('sine', 300, 900, .5, .4); break;
      case 'shock': tone('sine', 140, 40, .7, 1); noise(500, 'lowpass', .7, .8); break;
      case 'clang': tone('triangle', 1650, 1500, .9, .4); tone('sine', 2480, 2300, .7, .25); noise(5000, 'highpass', .15, .5); break;
      case 'whoosh': noise(1200, 'bandpass', .6, .5, 3).frequency.exponentialRampToValueAtTime(300, t + .55); break;
      case 'thunder': noise(5000, 'highpass', .15, 1.2); noise(400, 'lowpass', 2.2, 1.3).frequency.exponentialRampToValueAtTime(60, t + 2); break;
      case 'servo': tone('sawtooth', 120, 520, .7, .25); tone('square', 60, 220, .7, .12); noise(1500, 'bandpass', .9, .3, 4); break;
      case 'stomp': tone('sine', 70, 28, .6, 1.2); noise(300, 'lowpass', .5, .9); break;
      case 'emp': tone('sine', 1800, 60, 1, .5); tone('sawtooth', 900, 40, .8, .2); break;
      case 'well': tone('sine', 50, 35, 4, .8); tone('sawtooth', 100, 55, 4, .12); break;
      case 'fire': noise(700, 'lowpass', 1.2, 1.1).frequency.exponentialRampToValueAtTime(200, t + 1); break;
      case 'ko': tone('square', 220, 110, .5, .15); break;
    }
  }

  // ------------------------------------------------------------------ effects
  function puff(x, y, z, size, life, kind = 'fire') {
    const p = AR.pool.find((p) => !p.s.visible) || AR.pool[(AR.pi = ((AR.pi || 0) + 1) % AR.pool.length)];
    p.s.material.map = kind === 'smoke' ? AR.smokeT : kind === 'glow' ? AR.glowT : AR.fireT;
    p.s.material.blending = kind === 'smoke' ? X.NormalBlending : X.AdditiveBlending;
    p.s.material.color.set(kind === 'glow' ? (p.col || 0xffffff) : 0xffffff);
    p.s.position.set(x, y, z); p.s.visible = true; p.t = 0; p.life = life; p.size = size; p.kind = kind; p.vy = kind === 'smoke' ? 2.2 : 0; return p;
  }
  function explode(x, z, size = 1, kind = 'boom') {
    const few = g('touch', false) ? 1 : 0; for (let k = few; k < 4; k++) puff(x + (Math.random() - .5) * 2 * size, .8 + Math.random() * size, z + (Math.random() - .5) * 2 * size, 5 * size, .55 + Math.random() * .2);
    for (let k = few; k < 3; k++) puff(x + (Math.random() - .5) * 2, 1, z + (Math.random() - .5) * 2, 6 * size, 1.6 + Math.random() * .6, 'smoke');
    AR.flash.position.set(x, 3, z); AR.flash.intensity = 6 * size; AR.flash.color.set(0xffa860);
    sfx(kind, x, z, size);
    const me = AR.F[0], d = Math.hypot(me.x - x, me.z - z); if (d < 30) shake = Math.max(g('shake', 0), (1 - d / 30) * .5 * size);
    try { const sp = g('sparks', []); for (let k = 0; k < 8; k++) { const s = sp[(AR.si = ((AR.si || 0) + 1) % sp.length)]; s.position.set(x, 1, z); s.userData = { x: (Math.random() - .5) * 18, y: 4 + Math.random() * 8, z: (Math.random() - .5) * 18, t: .7 }; } } catch (e) {}
  }
  function tracer(ax, az, bx, bz) {
    const t = AR.tracers.find((t) => !t.l.visible) || AR.tracers[0];
    const a = t.l.geometry.attributes.position; a.setXYZ(0, ax, 1.1, az); a.setXYZ(1, bx, 1.1, bz); a.needsUpdate = true; t.l.visible = true; t.t = .06;
  }
  function fxTick(dt) {
    for (const p of AR.pool) {
      if (!p.s.visible) continue; p.t += dt; const u = p.t / p.life; if (u >= 1) { p.s.visible = false; continue; }
      p.s.scale.setScalar(p.size * (p.kind === 'smoke' ? .5 + u : .3 + .7 * Math.sqrt(u))); p.s.material.opacity = p.kind === 'smoke' ? .7 * (1 - u) : 1 - u * u; p.s.position.y += (p.vy || 0) * dt;
    }
    for (const t of AR.tracers) if (t.l.visible && (t.t -= dt) <= 0) t.l.visible = false;
    AR.flash.intensity *= Math.exp(-7 * dt);
  }

  // ------------------------------------------------------------------ fighters
  const spawnAt = (k) => { const p = MAP.spawns[k % 6]; return { x: AX + p.x, z: AZ + p.z, h: p.h }; };
  function carOf(b) { if (b.car) return b.car; const n = (g('names', [])[ALL.indexOf(b)] || '').toUpperCase(); return RV.who(n).car || ['b8k', 'auron', 'b8v', 'veyronis', 'b8z'][ALL.indexOf(b) % 5]; }
  function makeFighters() {
    const nm = g('names', []), me = { i: 0, me: true, name: 'YOU', car: g('curCar', 'concept'), g: g('car'), b: null };
    const F = [me]; ALL.forEach((b, k) => F.push({ i: k + 1, me: false, name: (nm[k] || b.name || 'RIVAL ' + (k + 1)), car: carOf(b), g: b.g, b, ai: !b.net, net: !!b.net }));
    // The same grid slot for each car in every game: humans in room order, then the AI by slot.
    const slot = (f, k) => { if (!AR.net || !AR.net.members) return k; const key = f.me ? AR.net.myKey : (f.b.net || ''); const h = AR.net.members.indexOf(key); return h >= 0 ? h : k; };
    F.forEach((f, k) => { const s = spawnAt(slot(f, k)); Object.assign(f, { x: s.x, z: s.z, h: s.h, v: 0, kx: 0, kz: 0, hp: 100, alive: true, rt: 0, inv: 2, w: null, ammo: 0, gunT: 0, gunCd: 0, sk: .25, titan: 0, inferno: 0, shield: 0, emp: 0, slow: 0, stun: 0, ko: 0, deaths: 0, dmg: 0, revs: 0, revT: 0, skAt: 0, slv: f.me ? lvl((g('UP', {}) || {}).skill) : 0, last: null, padCd: 0, lift: 0, ai: f.ai ? { re: 0, goal: null, tgt: null, fd: .3 + Math.random() * .4, top: 34 + Math.random() * 5, ski: 0 } : null }); });
    F.forEach((f) => { arm(f); f.gear = f.me ? gearOf() : f.net ? (f.b.look || {}).gear || null : rivalGear(f); f.rds = 0; armUp(f); wear(f); if (f.rig) f.rig.up = -.4; });
    F.forEach((f) => { f.key = f.me ? (AR.net ? AR.net.myKey : 'me') : (f.b.net || 'ai' + (f.i - 1)); });
    // Team battle: the humans, topped up to three with AI allies (the same AI in every game), against the rest.
    if (AR.team) {
      const hum = F.filter((f) => f.me || f.net), need = Math.max(0, 3 - hum.length);
      F.forEach((f) => { f.side = f.me || f.net ? 'H' : 'R'; });
      F.filter((f) => f.ai).slice(0, need).forEach((f) => { f.side = 'H'; f.ally = true; });
      // Each team starts on its own half: humans in room order, then the AI by slot.
      const order = (f) => f.me || f.net ? (AR.net && AR.net.members ? AR.net.members.indexOf(f.me ? AR.net.myKey : f.b.net) : 0) : 10 + f.i;
      for (const sd of ['H', 'R']) F.filter((f) => f.side === sd).sort((a, b) => order(a) - order(b)).forEach((f, j) => { const s0 = spawnAt((sd === 'H' ? 0 : 3) + j % 3), o = j >= 3 ? 6 : 0; Object.assign(f, { x: s0.x - Math.sin(s0.h) * o, z: s0.z - Math.cos(s0.h) * o, h: s0.h }); });
    } else F.forEach((f) => { f.side = null; f.ally = false; });
    AR.F = F;
  }
  const mate = (a, b) => !!(AR.team && a && b && a !== b && a.side && a.side === b.side);
  const enemies = (f) => AR.F.filter((o) => o !== f && o.alive && !mate(o, f));
  const bear = (f) => f.me && window.DRIVERS && window.DRIVERS.perk('bear') ? 1.15 : 1;
  const teamKO = (sd) => AR.F.reduce((n, f) => n + (f.side === sd ? f.ko : 0), 0);
  const teamDeaths = (sd) => AR.F.reduce((n, f) => n + (f.side === sd ? f.deaths : 0), 0);
  // In a private match each game drives its own car and the host drives the AI cars.
  const owns = (f) => !AR.net || f.me || (!!f.ai && AR.net.isHost());
  const isHost = () => !AR.net || AR.net.isHost();
  const PACE = .62;   // how hard every hit lands: a car should last long enough to turn round and fight back
  function damage(f, amt, by, why, remote) {
    if (!f.alive || f.inv > 0 || amt <= 0 || AR.over || mate(f, by)) return 0;
    // A hit counts on the attacker's game only (the victim's game for the walls), which tells the victim's game.
    if (AR.net && !remote) {
      if (by ? !owns(by) : !owns(f)) return 0;
      if (!owns(f)) { if (f.shield > 0 || f.inv > 0) return 0; AR.net.send({ k: 'dmg', to: f.i, by: by ? by.i : -1, a: +amt.toFixed(1), w: why || '' }); if (by) { by.dmg += amt * (f.titan > 0 ? .4 : 1); by.sk = Math.min(1, by.sk + amt / 130 * chg(by)); } return amt; }
    }
    if (f.shield > 0) { f.shield = Math.max(0, f.shield - amt / 25); puff(f.x, 1.2, f.z, 4, .25, 'glow'); sfx('hit', f.x, f.z, .6); return 0; }
    amt *= PACE; if (f.titan > 0) amt *= .4;
    if (f.me && by && by !== f && !by.net) amt *= easy().harm;
    if (f.gear) amt *= 1 - .08 * f.gear.armour;
    if (f.me && window.DRIVERS && window.DRIVERS.perk('blaze')) amt *= .9;
    // In a private match each game only applies damage to the cars it drives.
    f.hp -= amt; f.sk = Math.min(1, f.sk + amt / 220 * chg(f));
    if (by && by !== f) { f.last = { by, t: performance.now(), why }; if (!remote || !AR.net) { by.dmg += amt; by.sk = Math.min(1, by.sk + amt / 130 * chg(by)); } }
    if (f.me) { shake = Math.max(g('shake', 0), Math.min(.5, amt / 40)); flashHud(); }
    if (f.hp <= 0) knockout(f);
    else if (f.autoSh && f.hp < 35) { f.autoSh = false; f.shield = Math.max(f.shield, 1 + f.gear.shield); sfx('emp', f.x, f.z, .6); if (f.me) banner('SHIELD UP', '#5fb8ff', 'Shield defence'); }
    return amt;
  }
  // In a team battle a wreck stays put for longer, so a teammate can get to it.
  const wreckT = () => AR.team ? 8 : 3.5;
  function knockout(f, remoteBy) {
    f.hp = 0; f.alive = false; f.rt = wreckT(); f.revT = 0; f.deaths++; f.titan = 0; f.inferno = 0; f.shield = 0; f.w = null; f.burn = null;
    const recent = f.last && performance.now() - f.last.t < 6000 ? f.last.by : null, by = remoteBy !== undefined ? remoteBy : recent;
    if (by && by !== f) by.ko++;
    // A duel from a phone call: knocking out your caller within 20 seconds counts double.
    if (!AR.net && by && by !== f && (by.me || f.me) && by.duel > performance.now() && f.duel > performance.now()) { by.ko++; by.duel = f.duel = 0; feed(`${by.name} wins the duel: double knockout`, '#ffd23a'); if (by.me) banner('DUEL WON', '#ffd23a', 'Knockout counts double'); }
    explode(f.x, f.z, 1.6, 'big'); if (by && by.me && by !== f && window.MODES) MODES.count('wreck'); const fin = !!(window.FINISH && by && by !== f && FINISH.at(by.g || car, f.x, 0, f.z)), own = fin && by.me && FINISH.card(by.g || car, f.name, 'KNOCKOUT'); if (AR.bowl) { AR.bowl.pop(.8); AR.bowl.ribbon(by && by !== f ? `KNOCKOUT|${by.name}|KNOCKOUT|${by.name}` : 'KNOCKOUT|WRECKED'); clearTimeout(AR.ribT); AR.ribT = setTimeout(() => AR.bowl.ribbon('RIFT3|VIRT TECHNOLOGIES|STADIUM BATTLE|MAKE SOME NOISE'), 5000); } g('cheer', 0); try { cheer = 1; } catch (e) {}
    const how = f.last && f.last.why ? f.last.why : 'a wreck';
    feed(by && by !== f ? `${by.name} wrecked ${f.name}` : `${f.name} wrecked`, by && by.me ? '#ffd23a' : f.me || (AR.team && f.side === 'H') ? '#ff5d5d' : AR.team && by && by.side === 'H' ? '#7dff9a' : '#fff');
    if (f.me) { banner('WRECKED', '#ff4a3a', AR.team ? '' : 'Back in 3'); say(by && by !== f ? 'ar_dead_by' : AR.team ? 'ar_dead_team' : 'ar_dead', 3, { a: by ? by.name : '' }); if (by && by.ai) phoneLater(by, 'wrecked', 2.2); }
    else if (by && by.me && f.ai && Math.random() < .45) phoneLater(f, 'revenge', 4.5);
    else if (by && by.me) { if (!own) banner('KNOCKOUT', '#ffd23a', f.name); say('ar_ko_me', 3, { a: f.name, w: how }); }
    else if (by) say('ar_ko', 1, { a: by.name, b: f.name });
    if (AR.net && owns(f)) AR.net.send({ k: 'ko', f: f.i, by: by ? by.i : -1 });
  }
  function respawn(f) {
    // Spawn where the rivals are not.
    let best = 0, bd = -1; for (let k = 0; k < 6; k++) { const s = spawnAt(k); const d = Math.min(...enemies(f).map((o) => Math.hypot(o.x - s.x, o.z - s.z)), 999); if (d > bd) { bd = d; best = k; } }
    const s = spawnAt(best); f.mv = null; Object.assign(f, { x: s.x, z: s.z, h: s.h, v: 0, kx: 0, kz: 0, hp: 100, alive: true, inv: 2.2, last: null, emp: 0, slow: 0, stun: 0, revT: 0 }); still(f); CRASH.repair(f.g); armUp(f);
    if (f.me) { x = f.x; z = f.z; h = va = f.h; v = 0; window._cy = f.h; banner('', ''); }
  }

  // Team battle: stop next to a wrecked teammate for two seconds and they are back where they fell, on half health.
  const reviver = (f) => { let best = null, bd = REVIVE_R; for (const o of AR.F) { if (!o.alive || !mate(o, f) || o.stun > 0 || Math.abs(o.v) > 6) continue; const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; best = o; } } return best; };
  function reviveTick(dt) {
    if (!AR.team || AR.over || AR.count > 0) return;
    for (const f of AR.F) {
      if (f.alive || f.gone) continue;
      const by = f.revBy = reviver(f);
      f.revT = by ? Math.min(REVIVE_T, f.revT + dt) : Math.max(0, f.revT - dt * 2);
      if (Math.random() < dt * 9) puff(f.x + Math.random() - .5, 1.2, f.z + Math.random() - .5, 2.5, 1, 'smoke');
      if (by && f.revT >= REVIVE_T && owns(f)) { if (AR.net) AR.net.send({ k: 'rev', f: f.i, by: by.i }); revive(f, by); }
    }
  }
  function revive(f, by) {
    Object.assign(f, { alive: true, hp: 50, inv: 1.5, revT: 0, revBy: null, v: 0, kx: 0, kz: 0, last: null, emp: 0, slow: 0, stun: 0, koSeen: false });
    armUp(f); if (f.st) { f.st.alive = true; f.st.hp = 50; }
    if (by) by.revs++;
    ring(f.x, f.z, 7, 0x4dff88, .5); puff(f.x, 1.2, f.z, 8, .5, 'glow'); sfx('servo', f.x, f.z, 1);
    feed(`${by ? by.name : 'A teammate'} revived ${f.name}`, '#4dff88');
    if (f.me) { v = 0; banner('REVIVED', '#4dff88', by ? `by ${by.name}` : ''); }
    else if (by && by.me) { banner('TEAMMATE REVIVED', '#4dff88', f.name); say('ar_rev_me', 2, { a: f.name }); }
  }

  // ------------------------------------------------------------------ weapons
  function nearestAhead(f, range, cone) {
    let best = null, bs = 1e9;
    for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d > range) continue; const a = Math.abs(ang(Math.atan2(dx, dz) - f.h)); if (a > cone) continue; const s = d * (1 + a * 1.5); if (s < bs) { bs = s; best = o; } }
    return best;
  }
  const blocked = (ax, az, bx, bz) => AS.blocked(MAP, lx(ax), lz(az), lx(bx), lz(bz));
  function fire(f, remote) {
    if (!f.alive || !f.w || f.emp > 0 || AR.count > 0 || AR.over) return;
    const w = f.w;
    if (AR.net && !remote && owns(f)) AR.net.send({ k: 'fire', f: f.i, w, t: (nearestAhead(f, 100, .9) || {}).i, l: f.ai ? 1 : 0 });
    if (w === 'missile') {
      const tg = remote && remote.t != null ? AR.F[remote.t] : nearestAhead(f, 100, .9);
      const m = new X.Mesh(AR.missileG, AR.missileM); G0.add(m);
      AR.proj.push({ m, o: f, x: f.x + Math.sin(f.h) * 2.5, z: f.z + Math.cos(f.h) * 2.5, h: f.h, sp: 60, tg, life: 3 });
      sfx('launch', f.x, f.z); f.ammo--;
    } else if (w === 'gun') { if (f.rds < (f.rig ? f.rig.arm.use : 1)) return; f.gunT = f.ai || (remote && remote.long) ? .85 : .34; }
    else if (w === 'mines') {
      const m = new X.Mesh(AR.mineG, AR.mineM); const l = new X.Mesh(AR.bulb = AR.bulb || new X.SphereGeometry(.12, 8, 6), AR.mineL); l.position.y = .2; m.add(l);
      const mx = f.x - Math.sin(f.h) * 3, mz = f.z - Math.cos(f.h) * 3; m.position.set(mx, .12, mz); G0.add(m);
      AR.mines.push({ m, l, o: f, x: mx, z: mz, arm: .7, t: 0 }); sfx('mine', mx, mz); f.ammo--;
    } else if (w === 'shield') { f.shield = 6; f.ammo--; sfx('shield', f.x, f.z); }
    else if (w === 'shock') {
      f.ammo--; sfx('shock', f.x, f.z); wave(f, 16);
      for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d < 16) { damage(o, 20 * (1 - d / 24), f, 'the shockwave'); knock(o, dx / (d || 1) * 22, dz / (d || 1) * 22); } }
    }
    if (f.ammo <= 0 && w !== 'gun') idleW(f);
  }
  function knock(f, kx, kz) { if (f.titan > 0) { kx *= .35; kz *= .35; } f.kx += kx; f.kz += kz; }
  // The shockwave's picture (shock.js): every car it will throw lights up and sheds sparks as the front gets to it.
  function wave(f, r) {
    if (!AR.wave) return; const me = AR.F[0], d = Math.hypot(me.x - f.x, me.z - f.z);
    AR.wave.go(f.x, f.z, r, enemies(f).filter((o) => o.alive && !o.gone && Math.hypot(o.x - f.x, o.z - f.z) < r), (o) => { puff(o.x, 1 + o.lift, o.z, 5, .28, 'glow'); if (o.me) shake = Math.max(g('shake', 0), .5); });
    AR.flash.position.set(f.x, 2.4, f.z); AR.flash.color.set(0xff6a50); AR.flash.intensity = 7; if (d < 40) shake = Math.max(g('shake', 0), .3 * (1 - d / 40));
  }
  const rings = [];
  const ringG = new X.TorusGeometry(1, .18, 6, 40);
  function ring(x0, z0, r, col, dur) { const m = new X.Mesh(ringG, new X.MeshBasicMaterial({ color: col, transparent: true, toneMapped: false, blending: X.AdditiveBlending, depthWrite: false })); m.rotation.x = PI / 2; m.position.set(x0, .6, z0); G0.add(m); rings.push({ m, r, t: 0, d: dur }); }
  // ---- the gun: it aims by itself at whoever is in front, and lets go once they leave the view
  const off = (f, o) => Math.abs(ang(Math.atan2(o.x - f.x, o.z - f.z) - f.h)), gap = (f, o) => Math.hypot(o.x - f.x, o.z - f.z);
  const inView = (f, o, cone, far) => o.alive && !o.gone && gap(f, o) < far && off(f, o) < cone && !blocked(f.x, f.z, o.x, o.z);
  const HURT = 1.8, WHY = { rattler: 'the machine gun', hammer: 'the autocannon', breaker: 'the scatter gun', furnace: 'the flames', cutter: 'the laser', hornets: 'a rocket', needle: 'the railgun', longhorn: 'the heavy machine gun', tandem: 'the twin guns', warden: 'the turret', outlaws: 'the bonnet guns' };     // one bullet's harm
  /** A shot has reached a car: harm, a shove along the way it came, and fire if it burns. */
  function struck(o, b, k = 1) {
    const w = b.arm, by = b.o; damage(o, HURT * b.d * k, by, WHY[w.id]); if (w.push) { const l = Math.hypot(b.vx, b.vz) || 1; knock(o, b.vx / l * w.push * k, b.vz / l * w.push * k); }
    if (w.burn && o.shield <= 0 && o.inv <= 0) o.burn = { t: w.burn, by, n: 0 };
  }
  function gunsTick(dt) {
    const GU = window.GUN, sys = AR.sys || (AR.sys = GU.system(G0)), me = AR.F[0]; let heard = 0;
    for (const f of AR.F) {
      const r = f.rig; if (!r) continue; const w = r.arm, armed = f.w === 'gun' && f.rds >= w.use && f.alive && f.emp <= 0, far = Math.min(90, w.reach + 8);
      if (r.lock && !(armed && inView(f, r.lock, .78, far))) r.lock = null;
      r.scan = (r.scan || 0) - dt;
      if (armed && r.scan <= 0) {
        r.scan = .12; let best = null, bs = 1e9;
        for (const o of enemies(f)) if (inView(f, o, f.ai ? .5 : .62, Math.min(f.ai ? 70 : 84, far - 2))) { const s = gap(f, o) * (1 + 1.4 * off(f, o)) * (o === r.lock ? .75 : 1); if (s < bs) { bs = s; best = o; } }
        if (best !== r.lock && (best || !r.lock)) { r.lock = best; if (f.me && best) GU.own('empty', .22, 1.7); }
      }
      if (f.me && K.fire && armed && f.gunT <= .02 && AR.count <= 0 && !AR.over) fire(f);
      const firing = f.gunT > 0 && armed && r.up >= 1, vx = Math.sin(f.h) * f.v, vz = Math.cos(f.h) * f.v; let yaw = 0, pit = 0;
      if (r.lock) { const o = r.lock, q = GU.lead(f.x, f.z, o.x, o.z, Math.sin(o.h) * o.v - vx, Math.cos(o.h) * o.v - vz, 120 * w.speed); yaw = ang(Math.atan2(q[0] - f.x, q[1] - f.z) - f.h); pit = Math.atan2(.75 + o.lift - (r.y + .37), Math.max(4, gap(f, o) - 1)); }
      GU.aim(r, yaw, pit, dt, firing); f.gunT = Math.max(0, f.gunT - dt); r.cd -= dt;
      if (!firing || r.cd > 0 || w.kind === 'rail' && r.lock && Math.abs(ang(yaw - r.yaw)) > .05) continue;
      r.cd = w.cd; if (!f.net) f.rds -= w.use;
      sys.shoot(r, { x: f.x, y: .02 + f.lift, z: f.z, h: f.h, vx, vz }, f, { speed: 120, spread: f.ai ? .045 : .013, at: r.lock });
      if (f.me) { GU.own(w.snd, w.kind === 'beam' ? .34 : .5); shake = Math.max(g('shake', 0), w.kind === 'beam' || w.kind === 'flame' ? .02 : w.cd > .5 ? .16 : w.cd > .2 ? .09 : .045); } else if (heard++ < 2 && gap(f, me) < 90) sfx(w.snd, f.x, f.z, w.kind === 'beam' ? .4 : .55);
      if (f.rds < w.use) { f.rds = 0; f.gunT = 0; idleW(f); if (f.me) { GU.own('empty', .8); banner(w.unit === 'bullets' ? 'OUT OF BULLETS' : 'EMPTY', '#ff6a5a', 'Grab a crate'); } }
    }
    sys.tick(dt, (b, x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-6, wide = b.k === 'flame' ? .8 : 0; let hit = null, hu = 2;
      for (const o of enemies(b.o)) {
        if (!o.alive || o.gone) continue; const u = clamp(((o.x - x0) * dx + (o.z - z0) * dz) / L, 0, 1), d = Math.hypot(o.x - x0 - dx * u, o.z - z0 - dz * u);
        if (d >= (o.titan > 0 ? 2 : 1.35) + wide || b.y >= 2.6 + o.lift * 2) continue;
        if (b.hits && b.arm.pierce) { if (!b.hits.includes(o)) { b.hits.push(o); b.vx = b.ux; b.vz = b.uz; sys.burst(o.x, 1 + o.lift, o.z, .5); sfx('clang', o.x, o.z, .8); struck(o, b); } } else if (u < hu) { hu = u; hit = o; }
      }
      if (hit) { const px = x0 + dx * hu, pz = z0 + dz * hu; b.u = hu; if (b.k !== 'flame') sys.spark(px, clamp(b.y, .4, 1.6 + hit.lift), pz, b.k === 'shell' ? 1.6 : .9); if (b.k === 'rocket') { b.x = px; b.z = pz; b.on = hit; return true; } if (b.k !== 'flame' && b.k !== 'beam' && Math.random() < .35) sfx(Math.random() < .5 ? 'ping' : 'thud', px, pz, .5); struck(hit, b); return true; }
      if (Math.hypot(x1 - AX, z1 - AZ) > RW + .4 || (b.y < 3 && blocked(x0, z0, x1, z1))) { if (b.k !== 'flame') { sys.spark(x0, Math.max(.3, b.y), z0, .7); if (Math.random() < .2) sfx('ping', x0, z0, .5); } b.x = x0; b.z = z0; b.u = 0; return true; }
      return b.y < .03;
    }, (b, px, py, pz) => {                                                  // a rocket went off: the car it hit, and less for those around it
      sfx('blast', px, pz, .8); const me = AR.F[0], d0 = Math.hypot(me.x - px, me.z - pz); if (d0 < 22) shake = Math.max(g('shake', 0), .22 * (1 - d0 / 22));
      for (const o of enemies(b.o)) { const d = Math.hypot(o.x - px, o.z - pz); if (o === b.on) struck(o, b); else if (d < b.arm.blast) struck(o, b, .6 * (1 - d / b.arm.blast)); }
    });
    for (const f of AR.F) if (f.burn) {                                       // still on fire
      const q = f.burn; q.t -= dt; if (!f.alive || q.t <= 0) { f.burn = null; continue; } if (Math.random() < dt * 26) { const a = Math.random() * 6.3; sys.puff('fire', f.x + Math.sin(a) * .9, .7 + f.lift + Math.random() * .5, f.z + Math.cos(a) * 1.5, 0, 2.2, 0, .5, 1.3, .45); }
      q.n += dt; if (q.n >= .4) { q.n -= .4; damage(f, HURT * .7, q.by, WHY.furnace); }
    }
  }
  /** What the drum holds, counted the way that weapon counts. */
  const left = (f, n = f.rds) => { const w = window.ARMS.weapon(f.gun); return w.unit === 'fuel' || w.unit === 'charge' ? Math.round(n) : window.ARMDATA.shots(w, n); };
  // FIRE pressed: with the gun it keeps shooting for as long as it is held.
  function trigger() { const me = AR.F[0]; if (!me) return; if (!me.w && me.alive && AR.count <= 0) window.GUN.own('empty', .7); fire(me); }
  function weaponsTick(dt) {
    cracksTick(dt); beamsTick(dt); warTick(dt); if (AR.wave) AR.wave.tick(dt);
    gunsTick(dt);
    for (let i = AR.proj.length - 1; i >= 0; i--) {
      const p = AR.proj[i]; p.life -= dt;
      if (p.tg && p.tg.alive) { const want = Math.atan2(p.tg.x - p.x, p.tg.z - p.z); p.h += clamp(ang(want - p.h), -2.4 * dt, 2.4 * dt); }
      p.x += Math.sin(p.h) * p.sp * dt; p.z += Math.cos(p.h) * p.sp * dt; p.m.position.set(p.x, 1.1, p.z); p.m.rotation.y = p.h;
      if (Math.random() < .7) puff(p.x - Math.sin(p.h), 1.1, p.z - Math.cos(p.h), 1.1, .25);
      let hit = null; for (const o of AR.F) if (o !== p.o && o.alive && !mate(o, p.o) && Math.hypot(o.x - p.x, o.z - p.z) < 2.2) { hit = o; break; }
      const wallHit = Math.hypot(p.x - AX, p.z - AZ) > RW - .5 || AS.inside(MAP, lx(p.x), lz(p.z), .2);
      if (hit || wallHit || p.life <= 0) {
        explode(p.x, p.z, .9);
        for (const o of AR.F) { if (!o.alive) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (o === hit) { damage(o, p.dm || 30, p.o, 'a missile'); const kk = p.dm ? 5 : 16; knock(o, Math.sin(p.h) * kk, Math.cos(p.h) * kk); } else if (d < 6 && o !== p.o) damage(o, (p.dm ? 3 : 12) * (1 - d / 6), p.o, 'a missile'); }
        G0.remove(p.m); AR.proj.splice(i, 1);
      }
    }
    for (let i = AR.mines.length - 1; i >= 0; i--) {
      const m = AR.mines[i]; m.arm -= dt; m.t += dt; m.l.visible = (m.t * 3 % 1) < .5;
      if (m.arm > 0) continue;
      const o = AR.F.find((o) => o.alive && o.inferno <= 0 && !mate(o, m.o) && Math.hypot(o.x - m.x, o.z - m.z) < 2.3 && (o !== m.o || m.t > 2.5));
      if (o || m.t > 40) { explode(m.x, m.z, .9); if (o) { damage(o, 26, m.o, 'a mine'); knock(o, 0, 0); o.v *= .3; if (o.me) v *= .3; } G0.remove(m.m); AR.mines.splice(i, 1); }
    }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const u = r.t / r.d; r.m.scale.setScalar(.5 + u * r.r); r.m.material.opacity = 1 - u; if (u >= 1) { G0.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); } }
  }

  // ------------------------------------------------------------------ special skills
  function skill(f, remote) {
    if (!f.alive || f.sk < 1 || f.emp > 0 || AR.count > 0 || AR.over) return;
    f.sk = 0; f.skAt = performance.now(); if (remote) f.slv = lvl(remote.lv); const S0 = SK[f.skl];
    if (AR.net && !remote && owns(f)) AR.net.send({ k: 'skill', f: f.i, s: f.skl, lv: f.slv, t: (pickTarget(f, 110) || {}).i });
    if (f.me) banner(S0.n, S0.col, S0.d); else say('ar_skill', 1, { a: f.name, s: S0.n.toLowerCase() });
    if (f.me) say('ar_skill_me', 2, { s: S0.n.toLowerCase() });
    feed(`${f.name}: ${S0.n}`, S0.col);
    const tg = remote && remote.t != null ? AR.F[remote.t] : pickTarget(f, 110);
    switch (f.skl) {
      case 'veyronis': blades(f, tg); break;
      case 'auron': f.inferno = 4.5 + .7 * f.slv; sfx('fire', f.x, f.z, 1.2); break;
      case 'b8v': thunder(f); break;
      case 'b8k': well(f); break;
      case 'b8z': emp(f); break;
      case 'fiend': quake(f); break;
      case 'vanta': blink(f, tg); break;
      case 'razor': lance(f); break;
      case 'mantis': swarm(f); break;
      case 'brute': heart(f); break;
      case 'kestrel': slowmo(f); break;
      case 'grudge': harpoon(f, tg); break;
      case 'anvil': sentry(f); break;
      case 'mastodon': barrage(f, tg); break;
      case 'outrider': tailgun(f); break;
      default: titan(f);
    }
    if (AR.team && isHost()) tryCombo(f);
  }
  // Combos. The host sees every skill, so it alone decides on a combo and tells the other games;
  // the damage counts on the game of whoever fired second.
  const comboMate = (f) => { const now = performance.now(); return AR.F.filter((o) => mate(o, f) && o.skAt && now - o.skAt < COMBO_MS).sort((a, b) => b.skAt - a.skAt)[0]; };
  function tryCombo(f) {
    const p = comboMate(f); if (!p) return;
    const tg = pickTarget(f, 110) || pickTarget(p, 110), cx = tg ? tg.x : f.x + Math.sin(f.h) * 25, cz = tg ? tg.z : f.z + Math.cos(f.h) * 25;
    if (AR.net) AR.net.send({ k: 'combo', f: f.i, by: p.i, x: +cx.toFixed(1), z: +cz.toFixed(1) });
    combo(f, p, cx, cz);
  }
  function combo(f, p, cx, cz) {
    f.skAt = p.skAt = 0;
    const n = comboName(f.skl, p.skl), cols = [f, p].map((o) => new X.Color(SK[o.skl].col)), grp = new X.Group(); grp.position.set(cx, .15, cz);
    cols.forEach((c, k) => { const m = new X.Mesh(new X.TorusGeometry(14 - k * 3, .22, 8, 64), new X.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = PI / 2; grp.add(m); });
    const beam = new X.Mesh(new X.CylinderGeometry(1, 3.5, 60, 20, 1, true), new X.MeshBasicMaterial({ color: cols[0].clone().lerp(cols[1], .5), transparent: true, opacity: 0, side: X.DoubleSide, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); beam.position.y = 30; grp.add(beam);
    G0.add(grp); AR.combos.push({ f, x: cx, z: cz, grp, beam, cars: [f.skl, p.skl], n, t: 0, hit: false, dot: 0 });
    sfx('whoosh', cx, cz, 1.3); feed(`${p.name} + ${f.name}: ${n}`, f.side === 'H' ? '#4dff88' : '#ff6a4a');
    if (f.me || p.me) { banner(n, '#4dff88', `Combo with ${(f.me ? p : f).name}`); say('ar_combo_me', 3, { a: (f.me ? p : f).name, n: n.toLowerCase() }); }
    else say('ar_combo', 2, { a: p.name, b: f.name, n: n.toLowerCase() });
  }
  // A telegraphed blast; each skill in the pair adds its own effect, and a double adds it twice.
  function combosTick(dt) {
    for (let i = AR.combos.length - 1; i >= 0; i--) {
      const c = AR.combos[i], has = (k) => c.cars.filter((q) => q === k).length, burn = has('auron'); c.t += dt;
      const near = (r) => enemies(c.f).map((o) => [o, Math.hypot(o.x - c.x, o.z - c.z)]).filter((a) => a[1] < r);
      if (!c.hit) {
        c.grp.children[0].scale.setScalar(1 + .06 * Math.sin(c.t * 24)); c.beam.material.opacity = Math.min(.5, c.t * .5);
        if (has('b8k')) for (const [o, d] of near(24)) { const pull = 50 * has('b8k') * dt; o.kx += (c.x - o.x) / (d || 1) * pull; o.kz += (c.z - o.z) / (d || 1) * pull; }
        if (c.t < .9) continue;
        c.hit = true; explode(c.x, c.z, 2, 'big'); ring(c.x, c.z, 16, 0xffffff, .5); try { cheer = 1; } catch (e) {}
        if (has('b8v')) { sfx('thunder', c.x, c.z, 1.2); for (let k = 0; k < 4; k++) bolt(c.x + (Math.random() - .5) * 14, c.z + (Math.random() - .5) * 14); }
        if (has('veyronis')) { sfx('clang', c.x, c.z, 1.3); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI, m = swordMesh(); m.position.set(c.x + Math.sin(a) * 8, 1.2, c.z + Math.cos(a) * 8); m.rotation.set(PI, a, 0); if (m.trail) m.trail.visible = false; G0.add(m); AR.swords.push({ s: m, o: c.f, x: m.position.x, z: m.position.z, y: .2, d: 0, stuck: 0, hit: true }); } }
        if (has('fiend')) { sfx('stomp', c.x, c.z, 1.4); for (let k = 0; k < 6; k++) crack(c.x, c.z, k * PI / 3, 16); }
        for (const [o, d] of near(14)) {
          const kn = has('concept') * 16 + 10; damage(o, (26 + 10 * has('veyronis') + 5 * has('concept')) * (1 - d / 28), c.f, c.n);
          if (!has('b8k')) knock(o, (o.x - c.x) / (d || 1) * kn, (o.z - c.z) / (d || 1) * kn);
          if (has('b8v')) o.stun = Math.max(o.stun, 1.1 * has('b8v')); if (has('fiend')) o.stun = Math.max(o.stun, .9 * has('fiend')); if (has('kestrel')) o.slow = Math.max(o.slow, 3 * has('kestrel')); if (has('grudge')) o.stun = Math.max(o.stun, .8 * has('grudge')); if (has('vanta')) o.stun = Math.max(o.stun, .6); if (has('b8z')) { o.emp = Math.max(o.emp, 3 * has('b8z')); o.slow = Math.max(o.slow, 2); o.gunT = 0; }
        }
      }
      c.beam.material.opacity = Math.max(0, .9 - (c.t - .9) * 2); c.grp.children[1].visible = false;
      if (burn && c.t < 3.6) {
        if (Math.random() < dt * 30) puff(c.x + (Math.random() - .5) * 16, .8, c.z + (Math.random() - .5) * 16, 4, .5);
        c.dot += dt; if (c.dot >= .5) { c.dot -= .5; for (const [o] of near(10)) damage(o, 4 * burn, c.f, c.n); }
      } else if (c.t > 1.5) { G0.remove(c.grp); AR.combos.splice(i, 1); }
    }
  }
  function pickTarget(f, range, busy) { let best = null, bs = 1e9; for (const o of enemies(f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d > range) continue; const s = d - (100 - o.hp) * .3 - o.ko * 4 + Math.abs(ang(Math.atan2(o.x - f.x, o.z - f.z) - f.h)) * 6 + (busy ? busy(o) : 0); if (s < bs) { bs = s; best = o; } } return best; }

  // Titan: the car unfolds into a walking mech.
  function mechKit() {
    const k = new X.Group(), metal = std({ color: 0x2c3038, metalness: .7, roughness: .4, envMapIntensity: .35 }), lit = glow(0xff9a2e), dark = std({ color: 0x121317, metalness: .5, roughness: .55, envMapIntensity: .3 });
    k.legs = [];
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const hip = new X.Group(); hip.position.set(sx * .95, 0, sz * 1.35);
      const thigh = new X.Mesh(new X.BoxGeometry(.36, 1.1, .42), metal); thigh.position.y = -.55; hip.add(thigh);
      const knee = new X.Group(); knee.position.y = -1.1; hip.add(knee);
      const shin = new X.Mesh(new X.BoxGeometry(.3, 1.05, .34), dark); shin.position.y = -.52; knee.add(shin);
      const kl = new X.Mesh(new X.BoxGeometry(.32, .08, .1), lit); kl.position.set(0, -.15, .2); knee.add(kl);
      const foot = new X.Mesh(new X.BoxGeometry(.55, .14, .8), metal); foot.position.y = -1.05; knee.add(foot);
      k.add(hip); k.legs.push({ hip, knee, ph: (sx * sz > 0 ? 0 : PI) });
    }
    k.arms = [];
    for (const sx of [-1, 1]) {
      const sh = new X.Group(); sh.position.set(sx * 1.25, .95, .2);
      const pad = new X.Mesh(new X.BoxGeometry(.55, .45, .8), metal); sh.add(pad);
      const can = new X.Mesh(new X.CylinderGeometry(.13, .16, 1.6, 10), dark); can.rotation.x = PI / 2; can.position.set(0, -.1, .8); sh.add(can);
      const mz = new X.Mesh(new X.CylinderGeometry(.08, .08, .05, 8), lit); mz.rotation.x = PI / 2; mz.position.set(0, -.1, 1.62); sh.add(mz);
      k.add(sh); k.arms.push(sh);
    }
    const visor = new X.Mesh(new X.BoxGeometry(1.1, .1, .1), lit); visor.position.set(0, 1.25, 1.1); k.add(visor);
    return k;
  }
  // The Fiend's skill: a wheelie, a slam, and a crack that races away from the nose.
  function quake(f) {
    f.whl = .62; sfx('servo', f.x, f.z, .9); sfx('fire', f.x, f.z, .8); if (f.me) v = Math.max(v, 24); else f.v = Math.max(f.v, 24);
    setTimeout(() => {
      if (!AR.on || !f.alive) return; const L = 40 + 6 * f.slv, hh = f.h, sx = f.x + Math.sin(hh) * 2.5, sz = f.z + Math.cos(hh) * 2.5; sfx('stomp', sx, sz, 1.5); ring(sx, sz, 9, 0xff3b2a, .35); crack(sx, sz, hh, L); if (f.me) shake = Math.max(g('shake', 0), .5);
      for (const o of enemies(f)) { const dx = o.x - sx, dz = o.z - sz, u = dx * Math.sin(hh) + dz * Math.cos(hh), w = Math.abs(dx * Math.cos(hh) - dz * Math.sin(hh)); if (u > -3 && u < L && w < 4.6) { damage(o, 28 + 3 * f.slv, f, 'Ground Zero'); knock(o, Math.sin(hh) * 14, Math.cos(hh) * 14); o.stun = Math.max(o.stun, .9); } }
    }, 620);
  }
  // Vanta: gone, then behind the target.
  function blink(f, tg) {
    sfx('whoosh', f.x, f.z, 1.2); puff(f.x, 1, f.z, 7, .5, 'glow'); ring(f.x, f.z, 5, 0xf2f4f6, .3);
    if (tg && owns(f)) { let nx = tg.x - Math.sin(tg.h) * 6, nz = tg.z - Math.cos(tg.h) * 6; { const q = AS.clear(MAP, lx(nx), lz(nz), 2.6); nx = AX + q[0]; nz = AZ + q[1]; }
      const hh = Math.atan2(tg.x - nx, tg.z - nz); f.x = nx; f.z = nz; f.h = hh; f.kx = f.kz = 0; f.inv = Math.max(f.inv, .5); if (f.me) { x = nx; z = nz; h = va = hh; v = Math.max(v, 16); window._cy = hh; } else f.v = Math.max(f.v, 16); }
    setTimeout(() => { if (!AR.on || !f.alive) return; sfx('shock', f.x, f.z); puff(f.x, 1, f.z, 8, .4, 'glow'); wave(f, 10); for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d < 10) { damage(o, 24 + 4 * f.slv, f, 'Phase Strike'); knock(o, dx / (d || 1) * 13, dz / (d || 1) * 13); } } }, 260);
  }
  // Razor: a beam that follows the nose.
  const beams = [];
  function lance(f) {
    const mk = (r, c, o) => { const m = new X.Mesh(new X.CylinderGeometry(r, r, 55, 12, 1, true).rotateX(PI / 2).translate(0, 0, 29.5), new X.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); m.frustumCulled = false; return m; };
    const g1 = new X.Group(); g1.add(mk(.09, 0xffffff, 1), mk(.26, 0xff2038, .55), mk(.7, 0xff2038, .16)); G0.add(g1); beams.push({ f, g: g1, t: 1.6 + .25 * f.slv, d: 0 }); sfx('fire', f.x, f.z, 1);
  }
  function beamsTick(dt) { for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i], f = b.f; b.t -= dt; b.d -= dt; b.g.position.set(f.x, .75, f.z); b.g.rotation.y = f.h; const w = .85 + .3 * Math.random(); b.g.scale.set(w, w, 1);
    if (b.d <= 0 && f.alive) { b.d = .2; for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, u = dx * Math.sin(f.h) + dz * Math.cos(f.h), q = Math.abs(dx * Math.cos(f.h) - dz * Math.sin(f.h)); if (u > 0 && u < 55 && q < 1.9 && !blocked(f.x, f.z, o.x, o.z)) { damage(o, 5, f, 'the Lance'); puff(o.x, 1, o.z, 2.5, .2); } } }
    if (b.t <= 0 || !f.alive) { G0.remove(b.g); b.g.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); beams.splice(i, 1); } } }
  // Mantis: small missiles shared out among the nearest rivals.
  function swarm(f) {
    const near = enemies(f).filter((o) => o.alive).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z)).slice(0, 3), close = near.filter((o) => Math.hypot(o.x - f.x, o.z - f.z) < 45), T = close.length ? close : near.slice(0, 1), n = 5 + f.slv;
    for (let k = 0; k < n; k++) { const a = f.h + (k / (n - 1) - .5) * 1.1, m = new X.Mesh(AR.missileG, AR.missileM); m.scale.setScalar(.6); G0.add(m); AR.proj.push({ m, o: f, x: f.x + Math.sin(a) * 2.6, z: f.z + Math.cos(a) * 2.6, h: a, sp: 40 + k * 1.5, tg: T[k % (T.length || 1)], life: 3, dm: 9 }); } sfx('launch', f.x, f.z, 1.2);
  }
  // Brute: repairs itself and clears the space around it.
  function heart(f) {
    if (owns(f)) f.hp = Math.min(100, f.hp + 30 + 6 * f.slv); f.slow = f.stun = 0; sfx('shield', f.x, f.z, 1); sfx('stomp', f.x, f.z, .8); ring(f.x, f.z, 13, 0x7be3a2, .45); puff(f.x, 1.2, f.z, 6, .5, 'glow');
    for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d < 13) { damage(o, 10, f, 'Iron Heart'); knock(o, dx / (d || 1) * 20, dz / (d || 1) * 20); } }
  }
  // Kestrel: rivals crawl, and what they have fired drops.
  function slowmo(f) {
    sfx('emp', f.x, f.z, 1); ring(f.x, f.z, 45, 0x6fb8ff, .9); const T = 4 + .5 * f.slv;
    for (const o of enemies(f)) if (Math.hypot(o.x - f.x, o.z - f.z) < 45) { o.slow = Math.max(o.slow, T); o.gunT = 0; if (o.me) v *= .5; else o.v *= .5; }
    for (let i = AR.proj.length - 1; i >= 0; i--) { const p = AR.proj[i]; if (p.o !== f && !mate(p.o, f)) { puff(p.x, 1, p.z, 2, .3); G0.remove(p.m); AR.proj.splice(i, 1); } }
  }
  // Grudge: a hook on a chain. Out, into the rival, and back with them.
  const WAR = { hooks: [], guns: [], shells: [] }; let warG = null;
  const warKit = () => warG || (warG = { steel: std({ color: 0x23272a, metalness: .8, roughness: .45 }), dark: std({ color: 0x090a0b, metalness: .5, roughness: .6 }), link: new X.TorusGeometry(.13, .04, 5, 10).scale(1, 1.5, 1), head: new X.ConeGeometry(.17, .62, 6).rotateX(PI / 2), barb: new X.BoxGeometry(.05, .05, .38), box: new X.BoxGeometry(1, 1, 1), rod: new X.CylinderGeometry(1, 1, 1, 8), shell: new X.CylinderGeometry(.01, .16, .9, 8), warn: new X.RingGeometry(.86, 1, 32).rotateX(-PI / 2) });
  function harpoon(f, tg) {
    const k = warKit(), d = tg ? Math.hypot(tg.x - f.x, tg.z - f.z) : 99, on = tg && d < 50 && Math.abs(ang(Math.atan2(tg.x - f.x, tg.z - f.z) - f.h)) < 1.2 && !blocked(f.x, f.z, tg.x, tg.z) ? tg : null, g1 = new X.Group(), hd = new X.Group(), chain = new X.InstancedMesh(k.link, k.steel, 64);
    hd.add(new X.Mesh(k.head, k.steel)); for (const s of [-1, 1]) { const b = new X.Mesh(k.barb, k.steel); b.position.set(s * .15, 0, -.18); b.rotation.y = s * -.6; hd.add(b); } chain.frustumCulled = false; chain.count = 0; g1.add(hd, chain); G0.add(g1);
    WAR.hooks.push({ f, tg: on, g: g1, hd, chain, x: f.x, z: f.z, h: on ? Math.atan2(on.x - f.x, on.z - f.z) : f.h, t: 0, got: false, back: false }); sfx('launch', f.x, f.z, 1.1); sfx('clang', f.x, f.z, .7);
  }
  // Anvil: a gun on three legs, set down beside the car (behind it, it would stand in front of the camera).
  function sentry(f) {
    const k = warKit(), q = AS.clear(MAP, lx(f.x - Math.cos(f.h) * 4.6 + Math.sin(f.h) * 2), lz(f.z + Math.sin(f.h) * 4.6 + Math.cos(f.h) * 2), 1.6), g1 = new X.Group(), hd = new X.Group(), put = (p, g2, m, sx, sy, sz, px, py, pz, rx = 0, ry = 0, rz = 0) => { const o = new X.Mesh(g2, m); o.scale.set(sx, sy, sz); o.position.set(px, py, pz); o.rotation.set(rx, ry, rz); p.add(o); return o; };
    for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI, l = new X.Group(); l.rotation.y = a; g1.add(l); put(l, k.box, k.steel, .11, .95, .11, 0, .42, .42, -.75); put(l, k.box, k.dark, .30, .06, .34, 0, .05, .78); } put(g1, k.rod, k.dark, .20, .34, .20, 0, .82, 0);
    hd.position.y = 1.18; g1.add(hd); put(hd, k.box, k.steel, .56, .40, .74, 0, 0, -.05); put(hd, k.box, k.dark, .16, .30, .42, .37, -.02, -.05); for (const s of [-1, 1]) { put(hd, k.rod, k.dark, .055, 1.0, .055, s * .13, .02, .75, PI / 2); put(hd, k.rod, k.steel, .08, .16, .08, s * .13, .02, 1.2, PI / 2); } const eye1 = put(hd, k.box, glow(0xff3020), .22, .06, .02, 0, .13, .33); eye1.castShadow = false;
    g1.position.set(AX + q[0], 0, AZ + q[1]); G0.add(g1); WAR.guns.push({ f, g: g1, hd, x: g1.position.x, z: g1.position.z, t: 9 + 1.5 * f.slv, d: .8, a: f.h }); sfx('servo', f.x, f.z, 1); sfx('clang', f.x, f.z, .8); puff(g1.position.x, .4, g1.position.z, 3, .7, 'smoke');
  }
  // Outrider: the gun on its own bed. The same gun as the sentry's, but it rides along and has less to say.
  function tailgun(f) {
    const k = warKit(), g1 = new X.Group(), hd = new X.Group(), put = (g2, m, sx, sy, sz, px, py, pz, rx = 0) => { const o = new X.Mesh(g2, m); o.scale.set(sx, sy, sz); o.position.set(px, py, pz); o.rotation.x = rx; hd.add(o); return o; };
    hd.position.y = 2.22; hd.scale.setScalar(.82); g1.add(hd); put(k.box, k.steel, .34, .28, .62, 0, 0, -.05); put(k.box, k.dark, .15, .24, .32, .25, -.02, -.05); put(k.box, k.dark, .10, .5, .10, 0, -.32, 0); for (const s of [-1, 1]) { put(k.rod, k.dark, .045, .9, .045, s * .08, .02, .68, PI / 2); put(k.rod, k.steel, .065, .14, .065, s * .08, .02, 1.1, PI / 2); } for (const s of [-1, 1]) put(k.box, k.steel, .30, .46, .03, s * .24, .04, .30);
    G0.add(g1); WAR.guns.push({ f, ride: 1, g: g1, hd, x: f.x, z: f.z, t: 7 + f.slv, d: .5, a: f.h + PI }); sfx('servo', f.x, f.z, 1); sfx('clang', f.x, f.z, .6);
  }
  // Mastodon: shells on a circle that closes round where the rival is going. A ring on the floor for each, so they can be dodged.
  function barrage(f, tg) {
    const k = warKit(), cx = tg ? tg.x + Math.sin(tg.h) * tg.v * .8 : f.x + Math.sin(f.h) * 28, cz = tg ? tg.z + Math.cos(tg.h) * tg.v * .8 : f.z + Math.cos(f.h) * 28, n = 7 + f.slv; for (let i = 0; i < 3; i++) setTimeout(() => { if (AR.on) { sfx('launch', f.x, f.z, 1.2); puff(f.x, 2, f.z, 2.5, .5, 'smoke'); } }, i * 170);
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 3.4 + 1.5 * Math.sqrt(i) : 0, px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r, s = new X.Mesh(k.shell, k.dark), w = new X.Mesh(k.warn, new X.MeshBasicMaterial({ color: 0xff5a1c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); s.visible = false; s.rotation.x = PI; w.position.set(px, .09, pz); w.scale.setScalar(4); G0.add(s, w); WAR.shells.push({ f, s, w, x: px, z: pz, t: 1.0 + i * .17 }); }
  }
  const dropShell = (e) => { G0.remove(e.s); G0.remove(e.w); e.w.material.dispose(); }, dropHook = (e) => { G0.remove(e.g); if (e.chain.dispose) e.chain.dispose(); };
  function warClear() { WAR.hooks.forEach(dropHook); WAR.guns.forEach((e) => G0.remove(e.g)); WAR.shells.forEach(dropShell); WAR.hooks.length = WAR.guns.length = WAR.shells.length = 0; }
  const q1 = new X.Object3D();
  function warTick(dt) {
    for (let i = WAR.hooks.length - 1; i >= 0; i--) {
      const e = WAR.hooks[i], f = e.f, o = e.tg; e.t += dt; let end = !f.alive || e.t > 3;
      if (!e.got && !e.back) {
        if (o) e.h = Math.atan2(o.x - e.x, o.z - e.z); e.x += Math.sin(e.h) * 78 * dt; e.z += Math.cos(e.h) * 78 * dt;
        if (o && Math.hypot(o.x - e.x, o.z - e.z) < 2.6) { e.got = true; e.t = 0; sfx('clang', o.x, o.z, 1.4); puff(o.x, 1, o.z, 3, .25, 'glow'); damage(o, 18 + 3 * f.slv, f, 'the Harpoon'); if (o.me) shake = Math.max(g('shake', 0), .4); } else if (Math.hypot(e.x - f.x, e.z - f.z) > 50) e.back = true;
      } else if (e.got) {
        const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || 1, hold = .8 + .15 * f.slv; e.x = o.x; e.z = o.z;
        if (!o.alive || e.t > hold + .5 || d < 6.5) { if (o.alive) o.stun = Math.max(o.stun, .5); e.got = false; e.back = true; } else if (!(o.shield > 0) && !(o.titan > 0)) { const pull = 95 * dt; knock(o, dx / d * pull, dz / d * pull); o.slow = Math.max(o.slow, .3); }
      } else { const dx = f.x - e.x, dz = f.z - e.z, d = Math.hypot(dx, dz) || 1; e.h = Math.atan2(-dx, -dz); if (d < 4) end = true; e.x += dx / d * 95 * dt; e.z += dz / d * 95 * dt; }
      if (end) { dropHook(e); WAR.hooks.splice(i, 1); continue; }
      const sx = f.x + Math.sin(f.h) * 2.2, sz = f.z + Math.cos(f.h) * 2.2, L = Math.hypot(e.x - sx, e.z - sz), n = Math.min(64, Math.ceil(L / .34) + 1), yw = Math.atan2(e.x - sx, e.z - sz), sag = e.got ? 0 : .25; e.hd.position.set(e.x, .95, e.z); e.hd.rotation.y = e.h;
      for (let j = 0; j < n; j++) { const u = n < 2 ? 0 : j / (n - 1); q1.position.set(sx + (e.x - sx) * u, .9 - sag * Math.sin(u * PI), sz + (e.z - sz) * u); q1.rotation.set(PI / 2, 0, 0); q1.rotation.order = 'YXZ'; q1.rotation.y = yw; q1.rotation.z = j % 2 ? PI / 2 : 0; const w = Math.max(1, L / 64 / .34); q1.scale.set(1, w, 1); q1.updateMatrix(); e.chain.setMatrixAt(j, q1.matrix); } e.chain.count = n; e.chain.instanceMatrix.needsUpdate = true;
    }
    for (let i = WAR.guns.length - 1; i >= 0; i--) {
      const e = WAR.guns[i], f = e.f; e.t -= dt; e.d -= dt; if (e.ride) { e.x = f.x - Math.sin(f.h) * 1.76; e.z = f.z - Math.cos(f.h) * 1.76; e.g.position.set(e.x, f.y || 0, e.z); } if (e.t <= 0 || (e.ride && !f.alive)) { if (!e.ride) explode(e.x, e.z, .5); G0.remove(e.g); WAR.guns.splice(i, 1); continue; }
      let o = null, b = 38; for (const p of enemies(f)) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < b && !blocked(e.x, e.z, p.x, p.z)) { b = d; o = p; } }
      if (o) e.a += clamp(ang(Math.atan2(o.x - e.x, o.z - e.z) - e.a), -5 * dt, 5 * dt); else e.a += dt * .8; e.hd.rotation.y = e.a; e.hd.position.z = 0;
      if (o && e.d <= 0 && Math.abs(ang(Math.atan2(o.x - e.x, o.z - e.z) - e.a)) < .12) { e.d = .36; const s = Math.sin(e.a), c = Math.cos(e.a); tracer(e.x + s * 1.2, e.z + c * 1.2, o.x, o.z); puff(e.x + s * 1.4, e.ride ? 2.3 : 1.2, e.z + c * 1.4, .9, .08); sfx('gun', e.x, e.z, .6); damage(o, 3, f, e.ride ? 'the Tail Gun' : 'the Sentry'); }
    }
    for (let i = WAR.shells.length - 1; i >= 0; i--) {
      const e = WAR.shells[i]; e.t -= dt; e.w.material.opacity = e.t < 1 ? .35 + .5 * ((e.t * 6 | 0) % 2) : 0; if (e.t < .8) { e.s.visible = true; e.s.position.set(e.x, .5 + e.t * 75, e.z); }
      if (e.t <= 0) { explode(e.x, e.z, .95); for (const o of enemies(e.f)) { const dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz); if (d < 4.2) { damage(o, 17 * (1 - d / 9), e.f, 'the Barrage'); knock(o, dx / (d || 1) * 7, dz / (d || 1) * 7); } } dropShell(e); WAR.shells.splice(i, 1); }
    }
  }
  const cracks = [];
  function crack(x0, z0, hh, L) {
    const n = Math.round(L / .8), P = [], c = Math.cos(hh), s = Math.sin(hh); let off = 0; for (let i = 0; i <= n; i++) { off = off * .86 + (Math.random() - .5) * 1.1; P.push([i / n * L, off, (1 - i / n) * .55 + .10, Math.random(), Math.random()]); }
    // A torn, dark fissure with a molten core; side cracks fork off it.
    const strip = (k, y, col, add) => { const pos = [], idx = []; const seg = (a, b, wa, wb) => { const o = pos.length / 3; for (const [q, w] of [[a, wa], [b, wb]]) for (const e of [-1, 1]) { const v = q[1] + e * w * k; pos.push(x0 + s * q[0] + c * v, y, z0 + c * q[0] - s * v); } idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }; P.forEach((q, i) => { const w = q[2] * (.45 + .9 * q[3]), p = P[i - 1]; if (!i) return; seg(p, q, p[2] * (.45 + .9 * p[3]), w); const d = q[3] < .5 ? 1 : -1, l = q[4] > .55 ? 1 + 2.4 * q[4] * q[2] : 0; seg(q, [q[0] + l * .7, q[1] + d * l], l ? .13 : 0, 0); });
      const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.setDrawRange(0, 0); const m = new X.Mesh(G, new X.MeshBasicMaterial({ color: col, transparent: true, side: X.DoubleSide, toneMapped: !add, depthWrite: false })); m.frustumCulled = false; m.renderOrder = add ? 3 : 2; G0.add(m); m.n = idx.length; return m; };
    const m0 = strip(1, .06, 0x0b0706, false), m = strip(.34, .075, 0xff5a1c, true); cracks.push({ m, m0, t: 0, n: m.n, x0, z0, s, c, L, e: 0 });
  }
  function cracksTick(dt) { for (let i = cracks.length - 1; i >= 0; i--) { const k = cracks[i]; k.t += dt; const u = Math.min(1, k.t / .35); k.m.geometry.setDrawRange(0, Math.floor(u * k.n / 6) * 6); k.m0.geometry.setDrawRange(0, Math.floor(u * k.n / 6) * 6); while (k.e < u * k.L) { puff(k.x0 + k.s * k.e, .8, k.z0 + k.c * k.e, 3, .5); if (k.e % 9 < 3) puff(k.x0 + k.s * k.e, .6, k.z0 + k.c * k.e, 5, .7, 'smoke'); k.e += 3; } k.m0.material.opacity = k.m.material.opacity = Math.max(0, 1 - Math.max(0, k.t - 1.4) / 1.4); k.m.material.color.setRGB(1, .35 * Math.max(.1, 1 - k.t * .4), .1 * Math.max(0, 1 - k.t)); if (k.t > 2.8) { for (const o of [k.m, k.m0]) { G0.remove(o); o.geometry.dispose(); o.material.dispose(); } cracks.splice(i, 1); } } }
  function titan(f) { f.titan = 8 + f.slv; f.cannon = 1; sfx('servo', f.x, f.z, 1.2); if (!f.kit) { f.kit = mechKit(); f.g.add(f.kit); } f.kit.visible = true; setTimeout(() => { if (f.titan > 0) stomp(f); }, 650); }
  function stomp(f) { sfx('stomp', f.x, f.z, 1.3); wave(f, 12); for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d < 12) { damage(o, 16 * (1 - d / 18), f, 'the Titan stomp'); knock(o, dx / (d || 1) * 18, dz / (d || 1) * 18); } } puff(f.x, .5, f.z, 9, .6, 'smoke'); }
  function liftModel(f, hgt) {
    for (const c of f.g.children) { if (c === f.kit || c.userData.arShield) continue; if (c.userData.by == null) c.userData.by = c.position.y; c.position.y = c.userData.by + hgt; }
  }
  function titanTick(f, dt) {
    f.whl = Math.max(0, (f.whl || 0) - dt); f.pit = f.whl ? .40 * Math.sin(PI * Math.pow(1 - f.whl / .62, 1.6)) : 0;
    const target = f.titan > 0 ? 2.1 : 0; f.lift += (target - f.lift) * Math.min(1, dt * 5); if (Math.abs(f.lift) < .005 && !f.titan) f.lift = 0;
    if (!f.kit) return; f.kit.visible = f.lift > .05; if (!f.kit.visible) { liftModel(f, 0); for (const w of (f.me ? g('wheels', []) : f.b.ws || [])) w.visible = true; return; }
    liftModel(f, f.lift); f.kit.position.y = f.lift + .35; const u = f.lift / 2.1;
    f.walk = (f.walk || 0) + dt * (2 + Math.abs(f.v) * .35);
    for (const L of f.kit.legs) { const s = Math.sin(f.walk + L.ph); L.hip.rotation.x = (-.6 + s * .55 * Math.min(1, Math.abs(f.v) / 6)) * u + (1 - u) * -1.5; L.knee.rotation.x = (1.1 + Math.max(0, s) * .5) * u + (1 - u) * 2.6; L.hip.scale.setScalar(.35 + .65 * u); }
    for (const a of f.kit.arms) a.scale.setScalar(.3 + .7 * u);
    for (const w of (f.me ? g('wheels', []) : f.b.ws || [])) w.visible = f.lift < .5;
    if (f.titan > 0) {
      f.titan -= dt; f.cannon -= dt;
      if (f.cannon <= 0) { f.cannon = .5; const tg = nearestAhead(f, 50, .7); if (tg && !blocked(f.x, f.z, tg.x, tg.z)) { for (const s of [-1, 1]) tracer(f.x + Math.cos(f.h) * s * 1.25, f.z - Math.sin(f.h) * s * 1.25, tg.x, tg.z); damage(tg, 7, f, 'the Titan cannons'); puff(tg.x, 1.4, tg.z, 2.5, .2); sfx('gun', f.x, f.z, 1); } }
      if (f.titan <= 0) { stomp(f); sfx('servo', f.x, f.z, .8); }
    }
  }
  // Sky Blades.
  let swordG = null;
  function swordMesh() {
    if (!swordG) { swordG = { blade: new X.BoxGeometry(.09, 3.4, .42), guard: new X.BoxGeometry(1.3, .16, .24), grip: new X.CylinderGeometry(.08, .08, .8, 8), pom: new X.SphereGeometry(.15, 10, 8), bm: new X.MeshStandardMaterial({ color: 0xcfe8ff, emissive: 0x2aa8ff, emissiveIntensity: 1.6, metalness: .9, roughness: .15 }), gm: std({ color: 0xd8a326, metalness: .9, roughness: .3 }), trail: new X.MeshBasicMaterial({ color: 0x5fd4ff, transparent: true, opacity: .35, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false }) }; }
    const s = new X.Group(), b = new X.Mesh(swordG.blade, swordG.bm); b.position.y = 0; s.add(b);
    const gd = new X.Mesh(swordG.guard, swordG.gm); gd.position.y = 1.78; s.add(gd); const gr = new X.Mesh(swordG.grip, swordG.gm); gr.position.y = 2.25; s.add(gr); const pm = new X.Mesh(swordG.pom, swordG.gm); pm.position.y = 2.7; s.add(pm);
    const tr = new X.Mesh(new X.PlaneGeometry(.5, 14), swordG.trail); tr.position.y = 9; s.add(tr); s.trail = tr; return s;
  }
  function blades(f, tg) {
    const cx = tg ? tg.x + Math.sin(tg.h) * tg.v * .9 : f.x + Math.sin(f.h) * 25, cz = tg ? tg.z + Math.cos(tg.h) * tg.v * .9 : f.z + Math.cos(f.h) * 25;
    sfx('whoosh', cx, cz, 1.2);
    const nS = 7 + f.slv; for (let k = 0; k < nS; k++) {
      const a = k / (nS - 1) * 2 * PI, r = k === 0 ? 0 : 4.2, s = swordMesh(); s.position.set(cx + Math.sin(a) * r, 48, cz + Math.cos(a) * r); s.rotation.set(PI, a, (Math.random() - .5) * .2); s.visible = false; G0.add(s);
      AR.swords.push({ s, o: f, x: s.position.x, z: s.position.z, y: 48, d: k === 0 ? .55 : .1 + k * .12, stuck: 0, hit: false });
    }
  }
  function swordsTick(dt) {
    for (let i = AR.swords.length - 1; i >= 0; i--) {
      const w = AR.swords[i];
      if (w.d > 0) { w.d -= dt; continue; }
      w.s.visible = true;
      if (!w.hit) {
        w.y -= 70 * dt; w.s.position.y = w.y + 1.7;
        if (w.y <= .2) {
          w.hit = true; w.y = .2; w.s.position.y = 1.2; w.s.trail.visible = false; sfx('clang', w.x, w.z, 1.2);
          puff(w.x, .6, w.z, 5, .35, 'glow'); puff(w.x, .3, w.z, 5, 1.2, 'smoke'); ring(w.x, w.z, 3.5, 0x5fd4ff, .3);
          for (const o of enemies(w.o)) { const d = Math.hypot(o.x - w.x, o.z - w.z); if (d < 3.4) { damage(o, 15, w.o, 'the Sky Blades'); o.v *= .5; if (o.me) v *= .5; } }
          const me = AR.F[0]; if (Math.hypot(me.x - w.x, me.z - w.z) < 25) shake = Math.max(g('shake', 0), .2);
        }
      } else { w.stuck += dt; if (w.stuck > 1.6) { w.s.scale.setScalar(Math.max(.01, 1 - (w.stuck - 1.6) * 3)); if (w.stuck > 2) { G0.remove(w.s); AR.swords.splice(i, 1); } } }
    }
  }
  // Thunderstorm.
  function bolt(x0, z0) {
    const pts = []; let px = x0, pz = z0; for (let k = 0; k <= 14; k++) { const y = 60 - k * 60 / 14; pts.push(new X.Vector3(px, y, pz)); px = x0 + (Math.random() - .5) * 3.5 * (k < 14 ? 1 : 0); pz = z0 + (Math.random() - .5) * 3.5 * (k < 14 ? 1 : 0); }
    const geo = new X.BufferGeometry().setFromPoints(pts), l = new X.Line(geo, new X.LineBasicMaterial({ color: 0xe8e2ff, toneMapped: false, transparent: true })); l.frustumCulled = false; G0.add(l);
    const core = new X.Mesh(new X.CylinderGeometry(.25, .25, 60, 6), new X.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: .45, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); core.position.set(x0, 30, z0); G0.add(core);
    AR.fx.push({ t: 0, d: .35, upd: (u) => { l.material.opacity = (1 - u) * (Math.random() < .5 ? 1 : .3); core.material.opacity = .45 * (1 - u); }, end: () => { G0.remove(l); G0.remove(core); geo.dispose(); l.material.dispose(); core.geometry.dispose(); core.material.dispose(); } });
    AR.flash.position.set(x0, 8, z0); AR.flash.color.set(0xdfe8ff); AR.flash.intensity = 9;
  }
  function thunder(f) {
    const ts = enemies(f).map((o) => [o, Math.hypot(o.x - f.x, o.z - f.z)]).filter((a) => a[1] < 90).sort((a, b) => a[1] - b[1]).slice(0, 3);
    ts.forEach(([o], k) => setTimeout(() => { if (!o.alive) return; bolt(o.x, o.z); sfx('thunder', o.x, o.z, 1.2); damage(o, 22 + 3 * f.slv, f, 'lightning'); o.stun = 1.1; puff(o.x, 1, o.z, 6, .4, 'glow'); }, 180 + k * 260));
    if (!ts.length) { bolt(f.x + Math.sin(f.h) * 20, f.z + Math.cos(f.h) * 20); sfx('thunder', f.x, f.z); }
  }
  // Gravity well.
  function well(f) {
    const tx = f.x + Math.sin(f.h) * 20, tz = f.z + Math.cos(f.h) * 20;
    const grp = new X.Group(); grp.position.set(f.x, 1.6, f.z);
    const core = new X.Mesh(new X.SphereGeometry(1.5, 20, 14), new X.MeshBasicMaterial({ color: 0x000000 })); grp.add(core);
    const rg = new X.Mesh(new X.TorusGeometry(2.6, .35, 10, 48), new X.MeshBasicMaterial({ color: 0xffb56a, transparent: true, opacity: .8, blending: X.AdditiveBlending, toneMapped: false, depthWrite: false })); rg.rotation.x = PI / 2.3; grp.add(rg);
    const halo = new X.Sprite(new X.SpriteMaterial({ map: AR.glowT, color: 0xff8a3c, blending: X.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(12); grp.add(halo);
    G0.add(grp); sfx('well', tx, tz, 1);
    AR.wells.push({ grp, rg, o: f, x: f.x, z: f.z, tx, tz, t: 0, d: 4.6 + .6 * f.slv, dot: 0 });
  }
  function wellsTick(dt) {
    for (let i = AR.wells.length - 1; i >= 0; i--) {
      const w = AR.wells[i]; w.t += dt; const u = Math.min(1, w.t / .5);
      w.x += (w.tx - w.x) * u * .25; w.z += (w.tz - w.z) * u * .25; w.grp.position.set(w.x, 1.6 + Math.sin(w.t * 6) * .2, w.z); w.rg.rotation.z += dt * 6; w.grp.scale.setScalar(w.t > w.d - .4 ? Math.max(.01, (w.d - w.t) / .4) : Math.min(1, w.t * 3));
      // Damage lands four times a second, so in a private match it is a few messages and not one a frame.
      w.dot += dt; const bite = w.dot >= .25; if (bite) w.dot -= .25;
      if (w.t > .5) for (const o of enemies(w.o)) {
        const dx = w.x - o.x, dz = w.z - o.z, d = Math.hypot(dx, dz); if (d > 24) continue;
        const pull = 16 * (1 - d / 26) * dt; o.kx += dx / (d || 1) * pull * 3; o.kz += dz / (d || 1) * pull * 3;
        if (d < 6 && bite) damage(o, 2.75, w.o, 'the black hole');
      }
      if (w.t >= w.d) { G0.remove(w.grp); AR.wells.splice(i, 1); explode(w.x, w.z, .7); }
    }
  }
  // EMP.
  function emp(f) { const R1 = 26 + 2 * f.slv; sfx('emp', f.x, f.z, 1.2); ring(f.x, f.z, R1, 0x38f2c8, .6); puff(f.x, 1.5, f.z, 14, .4, 'glow'); for (const o of enemies(f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < R1) { damage(o, 12, f, 'the EMP'); o.emp = 5 + .6 * f.slv; o.slow = 2.2; o.gunT = 0; } } }

  // ------------------------------------------------------------------ AI
  /** How good the rivals are: it follows the player's level, and stays even when friends are in the arena. */
  const easy = () => window.LEVEL && !AR.net ? LEVEL.hard() : window.LEVELDATA.EVEN;
  function aiTick(f, dt) {
    const t = f.ai; t.re -= dt; t.fd -= dt;
    if (t.re <= 0) {
      const wit = f.ally ? 1 : easy().think; t.re = (.35 + Math.random() * .3) * wit;
      const hurt = f.hp < 45, near = (q) => CRATES.filter((c) => c.on && q(c)).map((c) => [c, Math.hypot(c.x - f.x, c.z - f.z)]).sort((a, b) => a[1] - b[1])[0];
      const plate = hurt && near((c) => c.arm), fix = plate && plate[1] < 110, crate = fix ? plate : near((c) => !c.arm);   // badly hit: go for armour first
      t.tgt = pickTarget(f, 400, (o) => 55 * AR.F.reduce((n, q) => n + (q !== f && q.alive && q.ai && q.ai.tgt === o ? 1 : 0), 0));   // rather someone nobody else is after
      if (f.last && f.last.by.alive && performance.now() - f.last.t < 3000 && Math.random() < .6) t.tgt = f.last.by;   // turn on whoever hit you
      if (t.hunt > performance.now() && AR.F[0].alive && !mate(f, AR.F[0])) t.tgt = AR.F[0];   // after a phone call, it's personal
      if ((!f.w || f.w === 'gun' && f.rds < 25 || hurt) && crate && (fix || crate[1] < (f.w ? 38 : 100)) && !(t.hunt > performance.now() && f.sk >= 1)) t.goal = { x: crate[0].x, z: crate[0].z, c: 1 };
      else if (t.tgt) { const o = t.tgt, lead = f.w === 'mines' ? -1 : Math.min(1, Math.hypot(o.x - f.x, o.z - f.z) / 40); t.goal = { x: o.x + Math.sin(o.h) * o.v * lead * .8, z: o.z + Math.cos(o.h) * o.v * lead * .8 }; }
      else t.goal = { x: AX, z: AZ };
      // Go and pick up a wrecked teammate if there is time, and nobody else on the team is closer.
      t.rev = null;
      if (AR.team && f.hp > 25) for (const o of AR.F) {
        if (o.alive || o.gone || !mate(o, f)) continue; const d = Math.hypot(o.x - f.x, o.z - f.z);
        if (d > 75 || (o.rt < d / 18 + 1 && d > REVIVE_R) || AR.F.some((q) => q !== f && q.alive && mate(q, f) && Math.hypot(q.x - o.x, q.z - o.z) < (q.ai ? d : REVIVE_R))) continue;
        t.rev = o; t.goal = { x: o.x, z: o.z }; break;
      }
    }
    if (t.rev && t.rev.alive) { t.rev = null; t.re = 0; }
    // Round the walls and pools: the route is worked out again each time the goal is.
    if (t.goal !== t.for) { t.for = t.goal; t.wayT = 0; } t.wayT -= dt;
    if (t.wayT <= 0) { t.wayT = .3; const q = AS.way(MAP, lx(f.x), lz(f.z), lx(t.goal.x), lz(t.goal.z)); t.via = { x: AX + q[0], z: AZ + q[1] }; }
    let want = Math.atan2(t.via.x - f.x, t.via.z - f.z);
    // Stay off the wall, out of the pillars and out of the metal.
    const rc = Math.hypot(f.x - AX, f.z - AZ), dv = Math.hypot(t.via.x - f.x, t.via.z - f.z); if (rc > RW - MAP.edge[0]) { const toC = Math.atan2(AX - f.x, AZ - f.z); want = toC + clamp(ang(want - toC), -MAP.edge[1], MAP.edge[1]); }
    for (const o of MAP.solids) { const q = AS.near(o, lx(f.x), lz(f.z)), long = o.x1 !== o.x2 || o.z1 !== o.z2; if (q.d < o.r + (long ? 5 : 7.6) && q.d < dv) { const a = ang(Math.atan2(AX + q.x - f.x, AZ + q.z - f.z) - f.h); if (Math.abs(a) < .7) want = f.h - Math.sign(long ? -ang(want - f.h) || a || 1 : a || 1) * .9; } }
    { const o = AS.pool(MAP, lx(f.x), lz(f.z), 1); if (o) want = Math.atan2(lx(f.x) - o.x, lz(f.z) - o.z); }
    // Nose against something and going nowhere: back out and try again.
    t.stk = Math.abs(f.v) > 9 && Math.hypot(f.x - (t.px || 0), f.z - (t.pz || 0)) < Math.abs(f.v) * dt * .35 ? (t.stk || 0) + dt : Math.max(0, (t.stk || 0) - dt * 2); t.px = f.x; t.pz = f.z;
    if (t.stk > .5) { t.stk = 0; t.back = .7; } if (t.back > 0) { t.back -= dt; f.v = -9; f.h += clamp(ang(want - f.h), -2 * dt, 2 * dt); return; }
    const dh = ang(want - f.h), rate = (MAP.ice ? 2.1 : 2.5) * (f.titan > 0 ? .75 : 1);
    if (f.stun > 0) return;
    f.h += clamp(dh, -rate * dt, rate * dt);
    let top = t.top * (Math.abs(dh) > 1.3 ? .45 : 1) * (f.slow > 0 ? .5 : 1) * (f.titan > 0 ? .7 : 1); if (f.inferno > 0) top = 52;
    if (t.rev) top = Math.min(top, Math.sqrt(36 * Math.max(0, Math.hypot(t.rev.x - f.x, t.rev.z - f.z) - 3.5)));   // brake to a stop beside the wreck
    f.v += clamp(top - f.v, -22 * dt, 13 * dt);
    // Weapons and skill.
    if (t.fd > 0 || f.emp > 0) return;
    const tg = t.tgt; const d = tg ? Math.hypot(tg.x - f.x, tg.z - f.z) : 999, a = tg ? Math.abs(ang(Math.atan2(tg.x - f.x, tg.z - f.z) - f.h)) : 9;
    let act = false;
    if (f.w === 'missile' && tg && d < 80 && a < .5 && !blocked(f.x, f.z, tg.x, tg.z)) { fire(f); act = true; }
    else if (f.w === 'gun' && f.gunT <= 0 && f.rig && f.rig.lock && Math.hypot(f.rig.lock.x - f.x, f.rig.lock.z - f.z) < f.rig.arm.near && performance.now() > (t.gunAt || 0)) { t.gunAt = performance.now() + (1500 + Math.random() * 1500) * (f.ally ? 1 : easy().think); fire(f); act = true; }
    else if (f.w === 'mines' && tg && d < 25 && a > 2.3) { fire(f); act = true; }
    else if (f.w === 'shield' && (f.hp < 55 && tg && d < 20 || AR.proj.some((p) => p.tg === f && Math.hypot(p.x - f.x, p.z - f.z) < 15))) { fire(f); act = true; }
    else if (f.w === 'shock' && enemies(f).some((o) => Math.hypot(o.x - f.x, o.z - f.z) < 10)) { fire(f); act = true; }
    if (f.sk >= 1) {
      const n12 = enemies(f).filter((o) => Math.hypot(o.x - f.x, o.z - f.z) < 22).length;
      const go = { concept: n12 >= 1, veyronis: tg && d < 70, auron: tg && d < 40 && a < .3, b8v: enemies(f).some((o) => Math.hypot(o.x - f.x, o.z - f.z) < 80), b8k: tg && d < 30 && a < .4, b8z: n12 >= 2 || (n12 >= 1 && f.hp < 50), fiend: tg && d < 38 && a < .22, vanta: tg && d < 60, razor: tg && d < 40 && a < .18, mantis: tg && d < 60, brute: f.hp < 55, kestrel: n12 >= 1, grudge: tg && d > 8 && d < 42 && a < .5, anvil: tg && d < 34, mastodon: tg && d < 90, outrider: tg && d < 40 }[f.skl];
      // AI allies wait up to eight seconds for a human teammate whose skill is nearly ready, then follow it up for the combo.
      const human = f.ally ? AR.F.filter((o) => (o.me || o.net) && o.alive && !o.gone) : [], cue = human.some((o) => o.skAt && performance.now() - o.skAt < COMBO_MS - 500);
      t.hold = human.some((o) => o.sk > .7) ? (t.hold || performance.now()) : 0;
      const wait = !cue && t.hold && performance.now() - t.hold < 8000;
      if (cue ? !!pickTarget(f, 70) : go && !wait) { skill(f); t.hold = 0; act = true; }
    }
    if (act) t.fd = (.5 + Math.random() * .8) * (f.ally ? 1 : easy().think);
  }

  // ------------------------------------------------------------------ the frame
  function playerPhysics(dt) {
    const me = AR.F[0];
    if (!me.alive || me.stun > 0 || AR.count > 0 || AR.over) { v *= Math.exp(-2.5 * dt); x += Math.sin(va) * v * dt; z += Math.cos(va) * v * dt; steer = 0; return; }
    const boost = K.nitro && nitro > 0 && v > 5; nitro = Math.max(0, Math.min(1, nitro + (boost ? -.35 : .05) * dt));
    drive(dt, boost);
    const capV = me.inferno > 0 ? 62 : me.titan > 0 ? 26 : me.slow > 0 ? 20 : boost ? 58 : 47;
    if (me.inferno > 0 && v < capV) v += 30 * dt;
    if (v > capV) v -= (v - capV) * Math.min(1, 3 * dt);
    { const c = window.CONTROLS, w = c ? c.steer() : (K.left ? 1 : 0) - (K.right ? 1 : 0); steer += (w - steer) * Math.min(1, dt * 8 * (c ? c.rate() : 1)); }
    const ice = MAP.ice, sp = Math.abs(v), drift = K.drift && v > 10, latMax = (ice ? 1.5 : 1.9) * tyreGrip() * (9.81 + DF() * v * v / CAR.mass);
    const capY = (drift ? latMax * 1.5 : latMax) / Math.max(sp, 1), want = steer * Math.min(sp / 5, 1) * (drift ? 2.3 : 1.9), yaw = clamp(want, -capY, capY);
    h += yaw * Math.sign(v) * dt;
    let slip = ang(h - va); slip -= slip * Math.min(1, (drift ? 1.7 : 7) * (ice ? .3 : 1) * tyreGrip() * dt); slip = clamp(slip, ice ? -.9 : -.7, ice ? .9 : .7); va = h - slip; v -= v * Math.abs(slip) * (ice ? .15 : drift ? .2 : .45) * dt;
    latA = yaw * sp; slide = Math.abs(slip);
    roll += rv * dt; rv += ((latA * .0046 - roll) * 85 - rv * 10) * dt; pitch += pv * dt; pv += ((-ax * .0042 - pitch) * 80 - pv * 9.5) * dt;
    x += Math.sin(va) * v * dt; z += Math.cos(va) * v * dt;
    if (slide > .12 && sp > 8) try { mark(); } catch (e) {}
  }
  function collide(f, dt) {
    // Arena wall.
    const dx = f.x - AX, dz = f.z - AZ, r = Math.hypot(dx, dz), lim = RW - CR;
    if (r > lim) {
      const nx = dx / r, nz = dz / r, into = Math.max(0, Math.sin(f.h) * nx + Math.cos(f.h) * nz) * f.v;
      f.x = AX + nx * lim; f.z = AZ + nz * lim; f.kx -= nx * Math.max(0, f.kx * nx + f.kz * nz) * 1.6; f.kz -= nz * Math.max(0, f.kx * nx + f.kz * nz) * 1.6;
      if (into > (f.me ? 1 : 6)) { slam(f, nx, nz, into, AX + nx * RW, AZ + nz * RW, .55); if (into > 14) { damage(f, (into - 14) * .5, null, 'the wall'); } }
      if (!f.me) f.h = ang(f.h + clamp(ang(Math.atan2(-nx, -nz) - f.h), -1, 1) * Math.min(1, dt * 4));
    }
    for (const o of MAP.solids) {
      const q = AS.near(o, lx(f.x), lz(f.z)), m = o.r + CR; if (q.d >= m) continue;
      const nx = q.d > .01 ? (lx(f.x) - q.x) / q.d : 1, nz = q.d > .01 ? (lz(f.z) - q.z) / q.d : 0, into = -(Math.sin(f.h) * nx + Math.cos(f.h) * nz) * f.v;
      f.x = AX + q.x + nx * m; f.z = AZ + q.z + nz * m; { const k = Math.min(0, f.kx * nx + f.kz * nz) * 1.6; f.kx -= nx * k; f.kz -= nz * k; }
      if (into > (f.me ? 1 : 6)) { slam(f, -nx, -nz, into, AX + q.x + nx * o.r, AZ + q.z + nz * o.r, .4); if (into > 14) { damage(f, (into - 14) * .5, null, { pillar: 'a pillar', box: 'a container', crucible: 'a crucible', ice: 'the ice', berg: 'the ice' }[o.k] || 'a wall'); } }
    }
    // Molten metal burns and drags; an Inferno car drives straight over it.
    if (MAP.pools.length && f.alive && !(f.inferno > 0) && AS.pool(MAP, lx(f.x), lz(f.z))) {
      f.v *= Math.exp(-1.1 * dt); f.burn = (f.burn || 0) + dt; if (Math.random() < dt * 25) puff(f.x + (Math.random() - .5) * 2, .8, f.z + (Math.random() - .5) * 2, 2.4, .4);
      if (f.burn > .25) { f.burn = 0; if (owns(f)) { const own = f.last; damage(f, 5, null, 'the molten metal'); if (own && !f.alive) own.why = 'the molten metal'; } sfx('hit', f.x, f.z, .5); if (f.me && !(performance.now() - (AR.hotT || 0) < 2500)) { AR.hotT = performance.now(); if (f.alive) banner('MOLTEN METAL', '#ff7a1a', ''); } }
    } else f.burn = 0;
  }
  // A push on a car: along its nose it gains or loses speed, sideways it slides, and it turns, leans and hops.
  function bump(f, dx, dz, dw) {
    const s = Math.sin(f.h), o = Math.cos(f.h), m = f.titan > 0 ? .35 : 1, al = (dx * s + dz * o) * m, si = (dx * o - dz * s) * m, dv = Math.hypot(al, si);
    f.v = Math.max(-14, f.v + al); f.kx += o * si; f.kz -= s * si; f.cw = clamp((f.cw || 0) + dw * m, f.me ? -2.6 : -5, f.me ? 2.6 : 5); if (dv > 7) f.jv = Math.max(f.jv || 0, Math.min(3.6, (dv - 4) * .34));
    if (f.me) { rv += clamp(si * .1, -1.1, 1.1); pv -= clamp(al * .07, -.8, .8); shake = Math.max(shake, clamp(dv * .06, 0, .85)); if (dv > 5 && !(window.CONTROLS && CONTROLS.cfg.rumble === false)) try { navigator.vibrate && navigator.vibrate(Math.min(120, dv * 9)); } catch (e) {} } else { f.tv = (f.tv || 0) + clamp(si * .16, -2.4, 2.4); f.qv = (f.qv || 0) - clamp(al * .1, -1.6, 1.6); }
  }
  /** The turning, leaning and hopping a push left behind. */
  function sway(f, dt) {
    if (f.cw) { if (owns(f)) f.h += f.cw * dt; f.cw *= Math.exp(-2.6 * dt); if (Math.abs(f.cw) < .03) f.cw = 0; }
    if (f.jv || f.jy) { f.jv -= 11 * dt; f.jy = (f.jy || 0) + f.jv * dt; if (f.jy <= 0) { if (f.jv < -2.4) sfx('thud', f.x, f.z, .8); f.jy = f.jv = 0; } }
    if (f.tl || f.tv || f.ql || f.qv) { f.tl = (f.tl || 0) + (f.tv || 0) * dt; f.tv = (f.tv || 0) + (-f.tl * 95 - (f.tv || 0) * 9) * dt; f.ql = (f.ql || 0) + (f.qv || 0) * dt; f.qv = (f.qv || 0) + (-f.ql * 95 - (f.qv || 0) * 9) * dt; }
  }
  const still = (f) => { f.cw = f.jv = f.jy = f.tl = f.tv = f.ql = f.qv = 0; }, wsOf = (f) => f.me ? wheels : (f.b && f.b.ws) || [];
  const bodyOf = (f) => { const a = f.me ? va : f.h; return { x: f.x, z: f.z, h: f.h, vx: Math.sin(a) * f.v + f.kx, vz: Math.cos(a) * f.v + f.kz, w: f.cw || 0, m: CRASH.mass(f.car) * (f.titan > 0 ? 3 : 1) }; };
  // Into something that does not move. (nx, nz) points into it.
  function slam(f, nx, nz, into, px, pz, was) {
    if (f.me) { bump(f, -nx * into * 1.15, -nz * into * 1.15, clamp(ang(Math.atan2(-nx, -nz) - f.h), -1, 1) * into * .035); } else f.v *= was;
    const k = CRASH.force(into); if (into < 9 || !CRASH.once(f, 300)) return; CRASH.fx(px, .7, pz, -nx, -nz, k, 0, 0, CRASH.hue(f)); if (!(f.titan > 0)) CRASH.dentAt(f.g, wsOf(f), f.x, f.z, f.h, { x: px, z: pz }, -nx, -nz, k);
  }
  function carCarTick() {
    const F = AR.F.filter((f) => f.alive);
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j]; if (Math.hypot(b.x - a.x, b.z - a.z) > 7) continue; const p = bodyOf(a), q = bodyOf(b), c = CRASH.touch(p, q, a.titan > 0 || b.titan > 0 ? 1.25 : 1); if (!c) continue;
      const nx = c.nx, nz = c.nz, sa = q.m / (p.m + q.m); a.x -= nx * c.pen * sa; a.z -= nz * c.pen * sa; b.x += nx * c.pen * (1 - sa); b.z += nz * c.pen * (1 - sa);
      const va_ = Math.sin(a.h) * a.v * nx + Math.cos(a.h) * a.v * nz, vb_ = -(Math.sin(b.h) * b.v * nx + Math.cos(b.h) * b.v * nz), close = va_ + vb_, p0 = [p.vx, p.vz, p.w], q0 = [q.vx, q.vz, q.w], hard = CRASH.solve(p, q, c);
      if (hard) { bump(a, p.vx - p0[0], p.vz - p0[1], p.w - p0[2]); bump(b, q.vx - q0[0], q.vz - q0[1], q.w - q0[2]); }
      if (close < 5) continue;
      const now = performance.now(); if (a.ramT && now - a.ramT < 350 && a.ramW === b) continue; a.ramT = now; a.ramW = b;
      // Whoever drives into whom deals the damage; inferno doubles it.
      const toB = Math.max(0, va_ - 4) * .8 * (a.inferno > 0 ? 2 : 1) * (1 + .15 * (a.gear ? a.gear.ram : 0)) * bear(a), toA = Math.max(0, vb_ - 4) * .8 * (b.inferno > 0 ? 2 : 1) * (1 + .15 * (b.gear ? b.gear.ram : 0)) * bear(b);
      damage(b, toB, a, a.inferno > 0 ? 'an inferno ram' : 'a ram'); damage(a, toA, b, b.inferno > 0 ? 'an inferno ram' : 'a ram');
      if (a.inferno > 0) knock(b, nx * 8, nz * 8); if (b.inferno > 0) knock(a, -nx * 8, -nz * 8);
      const k = CRASH.force(close); CRASH.fx(c.x, .7, c.z, nx, nz, k, (p.vx + q.vx) / 2, (p.vz + q.vz) / 2, CRASH.hue(b)); if (!(a.titan > 0)) CRASH.dentAt(a.g, wsOf(a), a.x, a.z, a.h, c, -nx, -nz, k); if (!(b.titan > 0)) CRASH.dentAt(b.g, wsOf(b), b.x, b.z, b.h, c, nx, nz, k);
    }
  }
  function cratesTick(dt) {
    const t = performance.now() / 1000;
    for (const c of CRATES) {
      if (!c.on) { c.t -= dt; c.mesh.visible = false; if (c.t <= 0 && isHost()) { c.on = true; if (AR.net) AR.net.send({ k: 'crate', c: CRATES.indexOf(c), on: 1 }); } continue; }
      c.mesh.visible = true; c.mesh.rotation.y = t * 1.6; c.mesh.position.y = 1.8 + Math.sin(t * 2.4 + c.x) * .25;
      for (const f of AR.F) {
        if (!f.alive || Math.hypot(f.x - c.x, f.z - c.z) > 3.4) continue;
        if (!owns(f) || (c.arm && f.hp >= 100)) continue;   // nothing to mend: leave the armour for later
        take(f, c, c.arm ? 'repair' : null); break;
      }
    }
  }
  function take(f, c, w) {
    c.on = false; c.t = 7;
    if (!w) { const r = Math.random(); w = f.hp < 50 && r < .3 ? 'repair' : r < .3 ? 'missile' : r < .56 ? 'gun' : r < .7 ? 'mines' : r < .84 ? 'shield' : r < .95 || f.hp >= 100 ? 'shock' : 'repair'; }
    if (AR.net && owns(f)) AR.net.send({ k: 'take', f: f.i, c: CRATES.indexOf(c), w });
    sfx('pickup', c.x, c.z, f.me ? 1 : .5);
    if (w === 'repair') { const was = f.hp; f.hp = Math.min(100, f.hp + 50); CRASH.repair(f.g); if (f.me) { banner(`+${Math.round(f.hp - was)} ARMOUR`, '#6dff8a', f.hp >= 100 ? 'Fully armoured' : `${Math.round(f.hp)}%`); window.GUN.own('clamp', .7); } puff(f.x, 1.2, f.z, 5, .5, 'glow'); return; }
    f.rds = Math.min(MAXR, (f.rds | 0) + (w === 'gun' ? 60 : 20)); if (f.me) window.GUN.own('load', .5);
    if (w === 'gun') { if (!f.w || f.w === 'gun') idleW(f); if (f.me) banner(`+${left(f, 60)} ${ARMS.weapon(f.gun).unit.toUpperCase()}`, WP.gun.col, `${left(f)} on board`); return; }
    f.w = w; f.ammo = WP[w].a; f.gunT = 0; if (f.me) banner(WP[w].n, WP[w].col, g('touch', false) ? 'Tap FIRE' : w === 'shield' || w === 'shock' ? 'Press F to use' : 'Press F to fire');
  }
  function padsTick(dt) {
    for (const f of AR.F) {
      f.padCd -= dt; if (!f.alive || f.padCd > 0) continue;
      for (const p of PADS) if (Math.hypot(f.x - p.x, f.z - p.z) < 4.5) { f.padCd = 1.2; if (f.me) { v = Math.min(60, Math.max(v, 0) + 16); nitro = Math.min(1, nitro + .2); } else f.v = Math.min(52, f.v + 16); sfx('launch', f.x, f.z, .6); puff(f.x, 1, f.z, 4, .3, 'glow'); }
    }
  }
  function arenaStep(dt) {
    const me = AR.F[0];
    if (AR.count > 0) { const c0 = Math.ceil(AR.count); AR.count -= dt; const c1 = Math.ceil(AR.count); if (c1 !== c0) { if (c1 > 0) { banner(String(c1), '#fff'); sfx('mine', me.x, me.z, 2); } else { AR.bowl.pop(1.5); banner('FIGHT', '#fff', ''); sfx('boom', AX, AZ, .5); say('ar_go', 4, { a: MAP.n.toLowerCase().replace(/(^| )\w/g, (q) => q.toUpperCase()) }); try { cheer = 1; } catch (e) {} } } }
    else if (!AR.over) {
      const t0 = AR.t; AR.t -= dt;
      if (t0 > 60 && AR.t <= 60) { say('ar_minute', 3); banner('ONE MINUTE', '#ffd23a'); }
      if (t0 > 10 && AR.t <= 10) say('ar_ten', 3);
      if (AR.t <= 0) { AR.t = 0; finish(); }
    }
    // Player.
    me.x = x; me.z = z; me.h = h; me.v = v;
    playerPhysics(dt); if (me.cw && me.alive) h += me.cw * dt;
    me.x = x + me.kx * dt; me.z = z + me.kz * dt; me.h = h; me.v = v;
    // Everyone else.
    for (const f of AR.F) {
      f.inv = Math.max(0, f.inv - dt); f.shield = Math.max(0, f.shield - dt); f.emp = Math.max(0, f.emp - dt); f.slow = Math.max(0, f.slow - dt); f.stun = Math.max(0, f.stun - dt); f.inferno = Math.max(0, f.inferno - dt);
      if (!f.alive) { f.rt -= dt; f.v *= Math.exp(-3 * dt); if (f.rt <= 0 && !(f.revT > 0) && !AR.over && owns(f)) respawn(f); }
      else if (AR.count <= 0 && !AR.over) f.sk = Math.min(1, f.sk + dt / 30 * chg(f));
      if (!f.me) {
        if (!owns(f)) netFollow(f, dt);
        else if (f.ai && f.alive && AR.count <= 0 && !AR.over) aiTick(f, dt);
        else f.v *= Math.exp(-2 * dt);
        if (owns(f)) { const a = MAP.ice ? f.mv = f.mv == null ? f.h : f.mv + ang(f.h - f.mv) * Math.min(1, dt * 3) : f.h; f.x += Math.sin(a) * f.v * dt + f.kx * dt; f.z += Math.cos(a) * f.v * dt + f.kz * dt; }
      }
      f.kx *= Math.exp(-3.2 * dt); f.kz *= Math.exp(-3.2 * dt);
      if (f.inferno > 0 && Math.random() < .8) puff(f.x - Math.sin(f.h) * 2, .9 + Math.random() * .6, f.z - Math.cos(f.h) * 2, 2.5 + Math.random() * 1.5, .35);
      titanTick(f, dt);
    }
    for (const f of AR.F) if (f.alive) collide(f, dt);
    carCarTick(); for (const f of AR.F) if (!f.me || !f.alive) sway(f, dt); else { const h0 = f.h; sway(f, dt); f.h = h0; } v = me.v; reviveTick(dt);
    padsTick(dt); cratesTick(dt); weaponsTick(dt); swordsTick(dt); wellsTick(dt); combosTick(dt);
    for (let i = AR.fx.length - 1; i >= 0; i--) { const e = AR.fx[i]; e.t += dt; e.upd(Math.min(1, e.t / e.d)); if (e.t >= e.d) { e.end(); AR.fx.splice(i, 1); } }
    fxTick(dt);
    // Write the player back and pose the rest.
    x = me.x; z = me.z; prog = 0; idx = 0; count = 0;
    for (const f of AR.F) {
      if (f.me) continue; const b = f.b; b.v = f.v; b.p = -1000 - f.i * 100;
      const dead = !f.alive && (f.gone || (!AR.team && f.rt < 2.6));
      b.g.position.set(f.x, dead ? -60 : (!f.alive ? .4 : .02) + (f.jy || 0), f.z); b.g.rotation.set((f.ql || 0) - (f.pit || 0), f.h, (!f.alive ? .5 : 0) + clamp(f.tl || 0, -.5, .5), 'YXZ'); if (f.pit) b.g.position.y += Math.sin(f.pit) * 1.42;
      for (const w of b.ws || []) w.rotation.x += f.v * dt / (w.userData.r || .36);
    }
    shields(); discs();
    if (AR.net) netSend();
  }
  // A ring of colour on the floor under every car: white for you, blue for your team, red for the rest.
  function discs() {
    let m = AR.disc; if (!m) { m = AR.disc = new X.InstancedMesh(new X.RingGeometry(2.7, 2.95, 40).rotateX(-PI / 2), new X.MeshBasicMaterial({ transparent: true, opacity: .6, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 6); m.frustumCulled = false; G0.add(m); const w = new X.Color(); for (let k = 0; k < 6; k++) m.setColorAt(k, w); }
    const q = AR.mx || (AR.mx = new X.Matrix4()), c = AR.cx || (AR.cx = new X.Color()); let n = 0;
    for (const f of AR.F) { if (!f.alive || f.gone || n >= 6) continue; q.makeTranslation(f.x, .09, f.z); m.setMatrixAt(n, q); m.setColorAt(n++, c.set(f.me ? '#ffffff' : mate(f, AR.F[0]) ? '#3ddc6a' : '#ff2a1a')); }
    m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }
  function shields() {
    { const k = car.children.find((c) => c.name === 'gearkit'); if (k) k.visible = !g('inside', false); }
    for (const f of AR.F) if (f.rig) f.rig.g.visible = !(f.titan > 0) && f.lift < .3 && !(f.me && g('inside', false));
    for (const f of AR.F) {
      if (!f.sh) { f.sh = new X.Mesh(AR.shieldG, AR.shieldM); f.sh.userData.arShield = true; f.sh.position.y = 1; f.g.add(f.sh); }
      f.sh.visible = f.shield > 0 || (!f.me && f.inv > 0 && f.alive && (performance.now() / 120 | 0) % 2 === 0);
      f.sh.scale.setScalar(f.titan > 0 ? 1.4 : 1); f.sh.position.y = 1 + f.lift;
      f.sh.material = f.shield > 0 ? AR.shieldM : (AR.invM || (AR.invM = new X.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .12, depthWrite: false, blending: X.AdditiveBlending, toneMapped: false })));
    }
  }

  // ------------------------------------------------------------------ HUD
  const css = document.createElement('style');
  css.textContent = `#arh{position:absolute;inset:0;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#fff;display:none;z-index:6}
#arh .top{position:absolute;top:calc(8px + var(--t,0px));left:50%;transform:translateX(-50%);text-align:center}
#arh .clock{font:900 34px/1 Inter,system-ui,sans-serif;letter-spacing:1px;text-shadow:0 2px 8px #000a}
#arh .lbl{font-size:11px;letter-spacing:3px;opacity:.75}
#arh .board{position:absolute;top:calc(8px + var(--t,0px));right:calc(10px + var(--r,0px));background:rgba(var(--cr),var(--ca));color:var(--ct);border:1px solid var(--cl);border-radius:2px;padding:6px 8px;min-width:190px;font-size:12px}
#arh .board div{display:flex;justify-content:space-between;gap:10px;padding:2px 4px}
#arh .board .score{font-size:14px;letter-spacing:1px;padding:2px 4px 6px;border-bottom:1px solid var(--cl);margin-bottom:4px}
#arh .board .me{background:var(--ac);color:#121314}
body.arena-on #coCard{top:calc(290px + var(--t,0px))!important}
/* Phones: a small score card, and during a call only its score line, so the call fits above the buttons. */
#arh.tch .board{min-width:0;width:176px;box-sizing:border-box;padding:4px 6px;font-size:10px;line-height:1.25;border-radius:2px}#arh.tch .board div{padding:1px 4px}#arh.tch .board .hd{display:none!important}
#arh.tch .board .score{font-size:10.5px;letter-spacing:0;gap:6px;padding:1px 4px 3px;margin-bottom:2px;white-space:nowrap}#arh.tch .feed{top:calc(130px + var(--t,0px));font-size:10px;max-width:210px;line-height:1.3}
body.arena-tch.arena-call #arh .board>:not(.score):not(.me){display:none!important}body.arena-tch.arena-call #arh .board.tm .me{display:none!important}body.arena-tch.arena-call #arh .board .score{border:0;margin:0;padding:1px 4px}body.arena-tch.arena-call #arh .feed{display:none}body.arena-on.arena-tch #vsub{top:calc(66px + var(--t,0px))!important;bottom:auto!important;font-size:12px!important;max-width:46%}
body.arena-on.arena-tch #coCard{top:calc(38px + var(--t,0px))!important;right:calc(10px + var(--r,0px));width:236px;box-sizing:border-box;padding:7px 10px;border-radius:10px;max-height:162px;overflow:hidden}
body.arena-on.arena-tch #coCard .who{font-size:13px}body.arena-on.arena-tch #coCard .ico{font-size:15px}body.arena-on.arena-tch #coCard .st{font-size:10px;margin-top:0}body.arena-on.arena-tch #coCard .ln{font-size:11.5px;margin-top:4px;line-height:1.25}body.arena-on.arena-tch #coCard .tr{margin-top:4px;max-height:44px}
body.arena-on.arena-tch #coCard .ch{margin-top:6px}body.arena-on.arena-tch #coCard .ch button{padding:9px 6px;font-size:12px}body.arena-on.arena-tch #coCard .ttl{font-size:16px;margin-top:2px}body.arena-on.arena-tch #coCard .tx{font-size:11px;margin-top:2px;line-height:1.25}
#arh .feed{position:absolute;top:calc(196px + var(--t,0px));right:calc(10px + var(--r,0px));text-align:right;font-size:12px;font-weight:700;text-shadow:0 1px 4px #000}
#arh .me-box{position:absolute;left:calc(14px + var(--l,0px));bottom:calc(16px + var(--b,0px));width:300px}
#arh .hp{height:10px;background:#16181b8c;overflow:hidden}
#arh .hp i{display:block;height:100%;background:#fff;transition:width .15s}
#arh .slot{display:flex;gap:8px;margin-top:8px}
#arh .card{flex:1;background:rgba(var(--cr),var(--ca));border:1px solid var(--cl);border-radius:2px;padding:7px 9px;font-size:11px;position:relative;overflow:hidden}
#arh .skl b,#arh .card span{color:var(--ct)}#arh .card b{display:block;font-size:14px;letter-spacing:.5px}
#arh .card .fill{position:absolute;left:0;bottom:0;height:4px;background:currentColor}
#arh .card.ready{box-shadow:0 0 0 2px currentColor,0 0 14px currentColor;animation:arp 1s infinite alternate}
@keyframes arp{to{opacity:.72}}
#arh .ban{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);text-align:center;transition:opacity .3s}
#arh .ban b{display:block;font:900 64px/1 Inter,system-ui,sans-serif;font-style:italic;letter-spacing:2px;text-shadow:0 4px 20px #000c}
#arh .ban small{font-size:15px;font-weight:600;text-shadow:0 2px 8px #000}
#arh .hurt{position:absolute;inset:0;will-change:opacity;background:radial-gradient(ellipse at center,#f000 52%,#f00c 105%);opacity:0;transition:opacity .3s}
#arh canvas{position:absolute;left:calc(14px + var(--l,0px));bottom:calc(132px + var(--b,0px));width:140px;height:140px}
#arh .tb{position:absolute;right:calc(240px + var(--r,0px));bottom:calc(30px + var(--b,0px));display:flex;gap:12px;pointer-events:auto}
#arh .tb button{width:74px;height:74px;border-radius:50%;border:1.5px solid #ffffff52;background:#4a4d5280;color:#fff;font-weight:800;font-size:13px}
#arh .tags>div{position:absolute;left:0;top:0;will-change:transform}#arh .tag>div{transform:translate(-50%,-100%) scale(var(--nz));transform-origin:50% 100%}#arh .tag small{font-weight:600;opacity:.75;font-size:9px}#arh .tag.al{color:#7dff9a}#arh .tag.en{color:#ffb39f}#arh .tag.sm>div{font-size:9.5px}#arh .tag.sm i{width:36px;height:4px}
#arh .arw b{position:absolute;left:-11px;top:-11px;width:0;height:0;border:11px solid #0000;border-top:0;border-bottom:18px solid #ff4a3a;filter:drop-shadow(0 0 2px #000)}#arh .arw.hot b{border-bottom-color:#ff2a1a;animation:arw .35s infinite alternate}@keyframes arw{to{opacity:.35}}
#arh .tag{background:none;padding:0;border-radius:0;font-size:11px;font-weight:700;text-align:center;text-shadow:0 1px 3px #000;white-space:nowrap}
#arh .tag i{display:block;width:54px;height:5px;margin:2px auto 0;background:#0009;border-radius:3px;overflow:hidden}
#arh .tag i u{display:block;height:100%;background:#ff4a3a}
#arh .tag.rv{color:#4dff88;font-size:13px}#arh .tag.rv i{width:96px;height:7px}
#arres{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:radial-gradient(#121314cc,#08090af2);z-index:30;font-family:Inter,system-ui,sans-serif;color:#fff;overflow:auto;touch-action:pan-y}#arres .p{margin:auto}#arres.low{line-height:1.25}#arres.low .p{padding:0 8px}#arres.low .p>div{font-size:12px!important}#arres.low .p>div:first-child{display:none}#arres.low .p>.sc{font-size:18px!important;margin:0!important}#arres.low h2{font-size:22px!important;margin:0 0 2px!important}#arres.low table{margin:4px auto!important}#arres.low td,#arres.low th{padding-top:3px!important;padding-bottom:3px!important;font-size:12px}#arres.low button{padding-top:9px!important;padding-bottom:9px!important;margin-top:2px!important}
#arres .p{min-width:min(560px,92vw);text-align:center}
#arres h2{font:900 46px/1.05 Inter,system-ui,sans-serif;font-style:italic;margin:0 0 6px}
#arres table{width:100%;border-collapse:collapse;margin:16px 0;font-size:14px}
#arres td,#arres th{padding:7px 10px;text-align:left}#arres th{font-size:11px;letter-spacing:2px;opacity:.6}
#arres tr.me{background:#ffffff2e}
#arres button,#arintro button{padding:12px 22px;border-radius:10px;border:0;margin:6px;font-weight:800;font-size:14px;cursor:pointer}
#arintro{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#08090aee;z-index:30;font-family:Inter,system-ui,sans-serif;color:#fff;overflow:auto}
#arintro .p{max-width:760px;padding:20px}
#arintro h2{font:900 44px/1 Inter,system-ui,sans-serif;font-style:italic;margin:0}
#arintro .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:16px 0}
#arintro .grid div{background:#121314;border:1px solid #fff2;border-radius:10px;padding:10px;font-size:12px;line-height:1.4}
#arintro .grid b{display:block;font-size:14px;margin-bottom:3px}
#arintro .grid .mine{outline:2px solid #fff}
#arintro.gear{justify-content:flex-end;background:linear-gradient(90deg,#08090a00 30%,#08090af2 58%)}#arintro.gear .p{width:min(560px,56vw);margin:auto 0 auto auto}#arintro{z-index:47}#arintro .p{margin:auto}
#arintro .lo{display:flex;gap:10px;align-items:flex-start;margin:10px 0 0;font-size:12.5px}#arintro .lo>b{width:52px;padding-top:8px}#arintro .lo>div{flex:1;display:flex;flex-wrap:wrap;gap:6px}#arintro .lo button{margin:0;padding:7px 11px;font-size:12.5px;min-height:34px;background:#fff1;color:#fff;border:1px solid #fff3;border-radius:8px;font-weight:700}#arintro .lo .on{background:#fff;color:#121314}#arintro .lo .more{background:none;border-style:dashed;opacity:.85}#arintro .gears{margin:14px 0 8px}#arintro .gr{display:flex;align-items:center;gap:12px;background:#121314;border:1px solid #fff2;border-radius:10px;padding:9px 12px;margin:7px 0;font-size:12.5px;line-height:1.45}
#arintro .gr b{display:block;font-size:14px}#arintro .pips i{display:inline-block;width:16px;height:5px;border-radius:2px;margin-left:4px;vertical-align:middle}
#arintro .foot{position:sticky;bottom:0;padding:6px 0 8px;background:linear-gradient(#08090a00,#08090a 30%)}
#arintro .gr button{margin:0;min-width:84px;background:#d6201f;color:#fff}#arintro .gr button:disabled{background:#fff2;color:#fff8;cursor:default}
#arintro{touch-action:pan-x pan-y}#arintro:not(.gear) .p{box-sizing:border-box;width:min(760px,100%)}#arh.tch .tb{right:calc(158px + var(--r,0px));bottom:calc(14px + var(--b,0px));flex-direction:column;gap:8px}#arh.tch .tb button{width:66px;height:66px}#arh.tch .me-box{left:calc(188px + var(--l,0px));right:calc(240px + var(--r,0px));bottom:calc(8px + var(--b,0px));width:auto;max-width:300px;margin:0 auto}#arh.tch .hp{height:6px}#arh.tch .slot{margin-top:5px;gap:6px}#arh.tch .card{padding:4px 8px 6px;font-size:9px;border-radius:2px}#arh.tch .card b{font-size:12px;white-space:nowrap}#arh.tch kbd{display:none}body.arena-on.arena-tch #gauge,body.arena-on.arena-tch #spd{display:none!important}#arintro .maps{display:flex;gap:8px;overflow-x:auto;margin:10px 0 6px;padding-bottom:4px}#arintro .maps button{flex:0 0 auto;width:206px;margin:0;padding:8px;display:flex;gap:9px;align-items:center;text-align:left;background:#121314;border:2px solid #fff2;color:#fff;font-size:10.5px;line-height:1.35;font-weight:500}#arintro .maps button.on{border-color:#fff;background:#292a2d}#arintro .maps canvas{width:72px;height:72px;flex:none}#arintro .maps b{display:block;font-size:13px;font-style:italic;font-weight:900}#arintro .maps i{display:block;font-style:normal;font-weight:800;font-size:9px;letter-spacing:1.2px;margin:1px 0 3px}#arintro kbd{background:#fff2;border-radius:4px;padding:1px 6px;font-weight:700}`;
  document.head.appendChild(css); try { vsub.id = 'vsub'; } catch (e) {}
  const hudEl = document.createElement('div'); hudEl.id = 'arh';
  hudEl.innerHTML = `<div class="hurt"></div><div class="tags"></div><canvas width="300" height="300"></canvas><div class="top"><div class="lbl">STADIUM BATTLE</div><div class="clock">3:00</div></div><div class="board"></div><div class="feed"></div>
<div class="ban"><b></b><small></small></div>
<div class="me-box"><div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin-bottom:3px"><span class="nm">YOU</span><span class="hpn">100</span></div><div class="hp"><i style="width:100%"></i></div>
<div class="slot"><div class="card wpn"><span style="opacity:.7">WEAPON <kbd data-kf>F</kbd></span><b>-</b></div><div class="card skl"><span style="opacity:.7">SKILL <kbd>E</kbd></span><b class="sn">-</b><div class="fill"></div></div></div></div>
<div class="tb"><button data-a="fire">FIRE</button><button data-a="skill">SKILL</button></div>`;
  const resEl = document.createElement('div'); resEl.id = 'arres';
  const introEl = document.createElement('div'); introEl.id = 'arintro';
  const mount = () => { const st = document.getElementById('stage') || document.body; if (!hudEl.parentNode) { st.appendChild(hudEl); st.appendChild(resEl); st.appendChild(introEl); hudEl.classList.toggle('tch', g('touch', false)); } };
  const $h = (s) => hudEl.querySelector(s);
  let banT = 0;
  function banner(t, col, sub) { const b = $h('.ban'); b.querySelector('b').textContent = t; b.querySelector('b').style.color = col || '#fff'; b.querySelector('small').textContent = sub || ''; b._css = b._css || {}; b._css.opacity = b.style.opacity = t ? '1' : '0'; banT = performance.now() + 1800; }
  function flashHud() { const e = $h('.hurt'); e.style.transition = 'none'; e.style.opacity = .55; requestAnimationFrame(() => { e.style.transition = 'opacity .5s'; e.style.opacity = 0; }); }
  function feed(t, col) { AR.feed.unshift({ t, col, at: performance.now() }); AR.feed.length = Math.min(AR.feed.length, 5); }
  hudEl.querySelectorAll('.tb button').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); if (!AR.on) return; if (b.dataset.a === 'fire') { K.fire = true; trigger(); } else skill(AR.F[0]); }; if (b.dataset.a === 'fire') b.onpointerup = b.onpointercancel = b.onpointerleave = () => { K.fire = false; }; });
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const standings = () => AR.F.slice().sort((a, b) => b.ko - a.ko || a.deaths - b.deaths || b.dmg - a.dmg);
  let hudN = 0, hudW = 0, hudH = 0; addEventListener('resize', () => { hudW = 0; });
  // The page is laid out again after every write, so only what has changed since the last frame is written.
  const wrote = new Map(), hudAt = {}, H$ = (q) => hudAt[q] || (hudAt[q] = $h(q));
  const text = (e, t) => { if (wrote.get(e) !== t) { wrote.set(e, t); e.textContent = t; } }, html = (e, t) => { if (wrote.get(e) !== t) { wrote.set(e, t); e.innerHTML = t; } };
  const css1 = (e, k, q) => { const m = e._css || (e._css = {}); if (m[k] !== q) { m[k] = q; e.style[k] = q; } };
  // Labels that follow something on screen stay in the page and are only moved.
  const pins = new Map(); let pinT = 0;
  function pin(id, cls, h, px, py, op = 1) { let e = pins.get(id); if (!e) { e = document.createElement('div'); H$('.tags').appendChild(e); pins.set(id, e); } if (e._cls !== cls) e.className = e._cls = cls; html(e, h); css1(e, 'display', ''); css1(e, 'opacity', String(op)); css1(e, 'transform', `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`); e._t = pinT; }
  function hudTick() {
    const me = AR.F[0]; if (!me) return; pinT++;
    if (!hudW || hudN % 90 === 0) { hudW = hudEl.clientWidth; hudH = hudEl.clientHeight; }
    if (performance.now() > banT) css1(H$('.ban'), 'opacity', '0');
    text(H$('.clock'), fmt(AR.t)); css1(H$('.clock'), 'color', AR.t < 30 && AR.count <= 0 ? '#ff5a3a' : '#fff');
    css1(H$('.hp i'), 'width', Math.max(0, Math.ceil(me.hp)) + '%'); text(H$('.hpn'), me.alive ? Math.ceil(me.hp) + ' HP' : me.revBy ? `${me.revBy.name} IS REVIVING YOU` : 'WRECKED ' + Math.max(0, me.rt).toFixed(1));
    const wc = H$('.wpn'), w = me.w ? WP[me.w] : null; text(H$('.wpn b'), me.emp > 0 ? 'JAMMED' : me.w === 'gun' ? `${ARMS.weapon(me.gun).name.toUpperCase()} ${left(me)}` : w ? w.n + (me.ammo > 1 ? ' x' + me.ammo : '') : 'NO BULLETS'); css1(wc, 'color', me.w === 'gun' ? me.rds <= 15 ? '#d8372a' : 'var(--ct)' : w ? 'var(--ct)' : '#d8372a');
    const sk = SK[me.skl], sc = H$('.skl'); css1(sc, 'color', sk.col); css1(H$('.skl .fill'), 'width', Math.round(me.sk * 100) + '%'); sc.classList.toggle('ready', me.sk >= 1 && me.emp <= 0);
    const cm = AR.team && me.alive && me.sk >= 1 && me.emp <= 0 ? comboMate(me) : null; html(H$('.skl span'), cm ? `<b style="color:var(--cg);font-size:11px;animation:arp .4s infinite alternate">COMBO NOW <kbd>${window.CONTROLS ? window.CONTROLS.label('skill') : 'E'}</kbd></b>` : `SKILL <kbd>${window.CONTROLS ? window.CONTROLS.label('skill') : 'E'}</kbd>`); text(H$('.skl .sn'), cm ? comboName(me.skl, cm.skl) : sk.n);
    if ((hudN++ % 6) === 0) {
      const cc = document.getElementById('coCard'); document.body.classList.toggle('arena-call', !!cc && cc.style.display !== 'none' && cc.style.display !== ''); H$('.board').classList.toggle('tm', !!AR.team);
      html(H$('.board'), AR.team
        ? `<div class="score"><b style="color:var(--cg)">YOUR TEAM</b><b><span style="color:var(--cg)">${teamKO('H')}</span> – <span style="color:#d8372a">${teamKO('R')}</span></b><b style="color:#d8372a">RIVALS</b></div><div class="hd" style="opacity:.6;font-size:10px;letter-spacing:2px"><span>RIFTBORN</span><span>KO · WRECKED</span></div>` + ['H', 'R'].map((sd) => standings().filter((f) => f.side === sd).map((f) => `<div class="${f.me ? 'me' : ''}"><span><i style="display:inline-block;width:7px;height:7px;border-radius:2px;margin-right:6px;background:${sd === 'H' ? 'var(--cg)' : '#d8372a'}"></i>${f.name}</span><span><b>${f.ko}</b> · ${f.deaths}</span></div>`).join('')).join('<div style="height:4px"></div>')
        : '<div class="hd" style="opacity:.6;font-size:10px;letter-spacing:2px"><span>RIFTBORN</span><span>KO · WRECKED</span></div>' + standings().map((f, i) => `<div class="${f.me ? 'me' : ''}"><span>${i + 1}. ${f.name}</span><span><b>${f.ko}</b> · ${f.deaths}</span></div>`).join(''));
      html(H$('.feed'), AR.feed.filter((e) => performance.now() - e.at < 6000).map((e) => `<div style="color:${e.col}">${e.t}</div>`).join(''));
      jumbotron();
    }
    // Health tags over the rivals.
    const W = hudW, H = hudH, put = [], away = [];
    for (const f of AR.F) { if (f.me || !f.alive) continue; const d = Math.hypot(f.x - me.x, f.z - me.z); v3.set(f.x, 2.6 + f.lift, f.z).project(cam); if (v3.z > 1 || Math.abs(v3.x) > 1) { if (!mate(f, me)) away.push([d, f]); if (v3.z > 1 || Math.abs(v3.x) > 1.1) continue; } const al = mate(f, me), tx = (v3.x + 1) / 2 * W; let ty = (1 - v3.y) / 2 * H; for (let k = 0; k < 6; k++) { const q = put.find((o) => Math.abs(o[0] - tx) < 74 && Math.abs(o[1] - ty) < 23); if (!q) break; ty = q[1] - 24; } put.push([tx, ty]); pin('t' + f.i, 'tag' + (al ? ' al' : AR.team ? ' en' : '') + (d > 90 ? ' sm' : ''), `<div>${al ? '◆ ' : ''}${f.name}${f.titan > 0 ? ' · TITAN' : ''} <small>${Math.round(d / 5) * 5} m</small><i><u style="width:${Math.ceil(f.hp / 4) * 4}%;background:${f.hp > 50 ? '#4dff88' : f.hp > 25 ? '#ffcf3a' : '#ff4a3a'}"></u></i></div>`, tx, ty, d > 90 ? .75 : 1); }
    // The two nearest rivals that are out of sight: which way to turn, on a ring round the middle of the screen.
    if (me.alive && !AR.over) away.sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([d, f], k) => { if (d > 110) return; const a = ang(Math.atan2(f.x - me.x, f.z - me.z) - me.h), rr = Math.min(W, H) * .3; pin('a' + k, 'arw' + (d < 35 ? ' hot' : ''), `<b style="transform:rotate(${Math.round(-a * 57.3 / 4) * 4}deg)"></b>`, W / 2 - Math.sin(a) * rr * 1.35, H * .46 - Math.cos(a) * rr * .8, d < 35 ? 1 : .7); });
    // Wrecked teammates: where they are, and how far along the revive is.
    if (AR.team && me.alive) for (const f of AR.F) { if (f.alive || f.gone || !mate(f, me)) continue; v3.set(f.x, 2.4, f.z).project(cam); if (v3.z > 1 || Math.abs(v3.x) > 1.1) continue; const on = f.revBy === me; pin('r' + f.i, 'tag rv', `<div>${on ? 'REVIVING' : f.revT > 0 ? 'BEING REVIVED' : 'STOP HERE TO REVIVE'} ${f.name}<i><u style="width:${Math.round(f.revT / REVIVE_T * 100)}%;background:#4dff88"></u></i></div>`, (v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H); }
    if (me.alive && me.w === 'gun' && me.rig && me.rig.lock) { const o = me.rig.lock; v3.set(o.x, .8 + o.lift, o.z).project(cam); if (v3.z < 1) pin('lock', 'lk', window.GUN.mark(0, 0, Math.round(gap(me, o)), me.gunT > 0), (v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H); }
    for (const e of pins.values()) if (e._t !== pinT) css1(e, 'display', 'none');
    if (hudN % 3 === 0) radar();
    try { for (const t of g('tags', [])) t.style.display = 'none'; } catch (e) {}
  }
  const v3 = new X.Vector3(), radarBg = document.createElement('canvas');
  function radar() {
    const c = radar.c || (radar.c = $h('canvas').getContext('2d')), S0 = 300 / (RW * 2 + 8), m = (px, pz) => [150 - (px - AX) * S0, 150 - (pz - AZ) * S0];
    if (radarBg.map !== MAP) { radarBg.map = MAP; radarBg.width = radarBg.height = 300; AS.plan(radarBg.getContext('2d'), MAP, 300); }
    c.clearRect(0, 0, 300, 300); c.drawImage(radarBg, 0, 0);
    for (const k of CRATES) if (k.on) { const [a, b] = m(k.x, k.z); c.fillStyle = k.arm ? '#4dff88' : '#fff'; c.fillRect(a - 6, b - 6, 12, 12); }
    for (const f of AR.F) { if (!f.alive) { if (!f.gone && mate(f, AR.F[0])) { const [a, b] = m(f.x, f.z); c.fillStyle = '#4dff88'; c.fillRect(a - 3, b - 10, 6, 20); c.fillRect(a - 10, b - 3, 20, 6); } continue; } const [a, b] = m(f.x, f.z); c.save(); c.translate(a, b); c.rotate(-f.h + PI); c.fillStyle = f.me ? '#ffd23a' : mate(f, AR.F[0]) ? '#7dff9a' : '#ff4a3a'; c.beginPath(); c.moveTo(0, 12); c.lineTo(8, -8); c.lineTo(-8, -8); c.fill(); c.restore(); }
  }
  // Repainted and sent to the graphics chip only when a score has changed or the clock has moved on two seconds.
  function jumbotron() {
    const k = (AR.t / 2 | 0) + MAP.id + AR.F.map((f) => f.ko).join(); if (k === AR.scrK) return; AR.scrK = k;
    const c = AR.scr.getContext('2d'); c.fillStyle = '#070809'; c.fillRect(0, 0, 512, 288);
    c.fillStyle = '#fff'; c.font = '900 30px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(MAP.n, 256, 40);
    c.fillStyle = '#fff'; c.font = '900 54px Inter,system-ui,sans-serif'; c.fillText(fmt(AR.t), 256, 98);
    c.font = '700 22px Inter,system-ui,sans-serif'; c.textAlign = 'left';
    if (AR.team) { c.textAlign = 'center'; c.font = '900 40px Inter,system-ui,sans-serif'; c.fillStyle = '#7dff9a'; c.fillText(String(teamKO('H')), 150, 180); c.fillStyle = '#ff6a4a'; c.fillText(String(teamKO('R')), 362, 180); c.font = '700 20px Inter,system-ui,sans-serif'; c.fillStyle = '#e5e6e8'; c.fillText('HOME', 150, 214); c.fillText('RIVALS', 362, 214); c.fillText('TEAM KNOCKOUTS', 256, 250); AR.scrT.needsUpdate = true; return; }
    standings().slice(0, 6).forEach((f, i) => { const y = 132 + i * 25; c.fillStyle = f.me ? '#ffd23a' : '#e5e6e8'; c.fillText(`${i + 1}  ${f.name}`, 70, y); c.textAlign = 'right'; c.fillText(`${f.ko} KO`, 440, y); c.textAlign = 'left'; });
    AR.scrT.needsUpdate = true;
  }

  // ------------------------------------------------------------------ announcer
  const LINES = {
    ar_team: ['Team battle! Blue against red. Look after your teammates.', 'Two teams, one arena. Most knockouts as a team wins!'],
    ar_team_win: ['Your team wins the battle!', 'Victory for the home team!'],
    ar_team_lose: ['The rivals take it as a team. Better luck next time.'],
    ar_go: ['Welcome to {a}! Six cars, three minutes. Fight!', '{a}. The gates are open. Let the battle begin!'],
    ar_ko_me: ['You wreck {a}! Knockout!', 'Down goes {a}! What a hit!', 'Knockout! {a} is out of the fight.'],
    ar_ko: ['{a} takes out {b}!', '{b} is wrecked by {a}!'],
    ar_dead: ['You are wrecked! Back in three.', 'You are out! Hang on, you will be back.'],
    ar_dead_team: ['You are wrecked! A teammate can bring you back.'],
    ar_rev_me: ['You bring {a} back into the fight!', '{a} is back, thanks to you!'],
    ar_combo_me: ['{n}! You and {a} combine!', 'What a combo with {a}: {n}!'],
    ar_combo: ['{a} and {b} combine: {n}!'],
    ar_dead_by: ['{a} wrecks you! Get your revenge.', 'You are wrecked by {a}!'],
    ar_skill: ['{a} unleashes {s}!', 'Watch out, {a} uses {s}!'],
    ar_skill_me: ['You unleash {s}!', '{s}! The crowd is on its feet!'],
    ar_minute: ['One minute left in the arena!'],
    ar_ten: ['Ten seconds! Last chance for a knockout!'],
    ar_win: ['You are the champion of the arena!', 'Victory! You own this arena!'],
    ar_lose: ['{a} wins the battle. You finish {p}.'],
  };
  try { for (const q in LN) if (LN[q].ann) Object.assign(LN[q].ann, LINES); Object.assign(CD, { ar_ko: 4, ar_skill: 6, ar_ko_me: 1, ar_dead: 2, ar_dead_by: 2 }); } catch (e) {}
  const say = (cat, prio, vars) => { try { vsay('ann', cat, prio, vars); } catch (e) {} };

  // ------------------------------------------------------------------ enter, leave, finish
  // While the player reads the menu: build the arena, its shaders and the gun sounds, so the gates open at once.
  let prepped = '';
  function prep() {
    const k = savedMap(); if (AR.on || prepped === 'm' + k) return; prepped = 'm' + k;
    setTimeout(() => { if (AR.on) return; build(); setTimeout(() => { if (AR.on) return; useMap(pickMap(k)); if (window.smooth && smooth.arena) smooth.arena(G0); try { audio(); } catch (e) {} window.GUN.ready(); }, 60); }, 120);
  }
  function intro() {
    prep(); mount(); const have = window.ARMS.skill(), CNn = g('CN', {});
    introEl.innerHTML = `<div class="p"><div style="letter-spacing:4px;font-size:12px;opacity:.6">EVENT</div><h2>STADIUM BATTLE</h2>
<div class="maps">${AS.LIST.map((m, k) => `<button data-map="${k}" class="${k === savedMap() ? 'on' : ''}"><canvas width="180" height="180"></canvas><span><b>${m.n}</b><i style="color:${m.col}">${m.tag}</i>${m.d}</span></button>`).join('')}</div>
<button style="background:#fff;color:#121314" data-go>Free for all</button><button style="background:#1f9d55;color:#fff" data-team>Team battle 3 v 3</button><button style="background:#fff2;color:#fff" data-x>Back</button>
<p style="opacity:.85;line-height:1.5">Six cars. Three minutes. Most knockouts wins. Grab the <b>mystery crates</b> for weapons and the green <b>armour crates</b> when you are hit, use the walls for cover, hit the <b style="color:#ffc21a">boost pads</b> to ram. Your special skill charges as you fight.</p>
<p style="font-size:13px;opacity:.85">${window.CONTROLS && !(typeof touch !== 'undefined' && touch) ? [['up', 'gas'], ['down', 'brake'], ['left', 'left'], ['right', 'right'], ['nitro', 'nitro'], ['drift', 'handbrake'], ['fire', 'fire weapon'], ['skill', 'special skill']].map(([a, n]) => `<kbd>${window.CONTROLS.label(a)}</kbd> ${n}`).join(' · ') : ''}</p>
<div class="grid">${Object.entries(SK).map(([k, s]) => `<div class="${k === have ? 'mine' : ''}"><b style="color:${s.col}">${s.n}</b><span style="opacity:.6">${CNn[k] || k}${k === have ? ` · on your car · level ${lvl((g('UP', {}) || {}).skill)}/3` : window.ARMS.own(k) ? ' · yours' : ''}</span><br>${s.d}</div>`).join('')}</div>
<p style="font-size:11px;opacity:.55">In a team battle, stop next to a wrecked teammate for two seconds to revive them, and use your skill within four seconds of a teammate's for a combo. Weapons and skills are sold in the Market; put them on your car in the Vault. Play with friends: Private match, mode Battle or Team battle.</p></div>`;
    introEl.style.display = 'flex'; introEl.scrollTop = 0;
    introEl.querySelectorAll('[data-map]').forEach((b) => {
      const k = +b.dataset.map; AS.plan(b.querySelector('canvas').getContext('2d'), AS.LIST[k], 180);
      b.onclick = () => { try { localStorage.setItem('apex-arena', AS.LIST[k].id); } catch (e) {} prep(); introEl.querySelectorAll('[data-map]').forEach((q) => q.classList.toggle('on', q === b)); };
    });
    introEl.querySelector('[data-go]').onclick = () => { gearUp({ team: false }); };
    introEl.querySelector('[data-team]').onclick = () => { gearUp({ team: true }); };
    introEl.querySelector('[data-x]').onclick = () => { introEl.style.display = 'none'; };
  }
  // Gear up: spend coins on the car before it goes in. Opens before every solo battle, after a result
  // (Battle again), and from the lobby of a private battle (opts.lobby: buy, then back to the lobby).
  function gearUp(opts = {}, again) {
    mount(); const id = g('curCar', 'concept'), A1 = window.ARMS; let msg = '';
    // What you own, to choose from; the rest is in the Market (not from a lobby: that would leave your friends waiting).
    const choose = (n, all, on, tag) => { const L = all.filter(A1.own); return `<div class="lo"><b>${n}</b><div>${L.map((k) => `<button data-use="${k}" class="${k === on ? 'on' : ''}">${window.VAULT.name(k)}</button>`).join('')}${opts.lobby || L.length === all.length ? '' : `<button data-shop="${tag}" class="more">+ ${all.length - L.length} in the Market</button>`}</div></div>`; };
    const draw = () => {
      const sk = A1.skill(), S0 = SK[sk];
      const own = gearOf(), UPs = g('UP', {}), money = g('credits', 0), sl = lvl(UPs.skill);
      const row = (k, n, col, d, now, next, l, cost) => `<div class="gr"><div style="flex:1"><b style="color:${col}">${n} <span class="pips">${[1, 2, 3].map((q) => `<i style="background:${q <= l ? col : '#fff2'}"></i>`).join('')}</span></b><span style="opacity:.65">${d}</span><br>${now}${next ? ` <span style="color:#4dff88">→ ${next}</span>` : ''}</div><button data-buy="${k}" ${l >= 3 || money < cost ? 'disabled' : ''}>${l >= 3 ? 'MAX' : cost.toLocaleString('en-US')}</button></div>`;
      const top0 = introEl.scrollTop; introEl.innerHTML = `<div class="p" style="box-sizing:border-box"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px"><div><div style="letter-spacing:4px;font-size:12px;opacity:.6">${opts.lobby ? 'PRIVATE BATTLE' : opts.team ? 'TEAM BATTLE' : 'STADIUM BATTLE'}</div><h2>GEAR UP</h2><div style="opacity:.75;font-size:13px;margin-top:4px">${(g('CN', {}) || {})[id] || id} · gear stays on this car for every battle</div></div><div style="text-align:right"><div style="font-size:11px;letter-spacing:2px;opacity:.6">COINS</div><b style="font-size:26px">${money.toLocaleString('en-US')}</b></div></div>
${choose('Weapon', A1.W.map((w) => w.id), A1.gun(), 'Weapons')}${choose('Skill', Object.keys(SK), sk, 'Skills')}
<div class="gears">${Object.entries(GEAR).map(([k, q]) => row(k, q.n, q.col, q.d, q.fx(own[k]), own[k] < 3 ? q.fx(own[k] + 1) : '', own[k], GCOST[own[k]])).join('')}${row('skill', 'SKILL: ' + S0.n, S0.col, `Stronger, and charges 15% faster per level.`, SKUP[sk](sl), sl < 3 ? SKUP[sk](sl + 1) : '', sl, SCOST[sl])}</div>
<div class="foot"><div style="min-height:18px;font-size:13px;color:#4dff88">${msg}</div>
<button style="background:#fff;color:#121314" data-in>${opts.lobby ? 'Done' : 'Enter the arena'}</button>${opts.lobby ? '' : '<button style="background:#fff2;color:#fff" data-x>Back</button>'}</div></div>`;
      introEl.scrollTop = top0;
      introEl.querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => { if (buyGear(b.dataset.buy)) { msg = `${b.dataset.buy === 'skill' ? SK[A1.skill()].n : GEAR[b.dataset.buy].n} ${b.dataset.buy === 'skill' ? 'upgraded' : 'mounted'}`; mountGear(b.dataset.buy); } draw(); }; });
      introEl.querySelectorAll('[data-use]').forEach((b) => { b.onclick = () => { const k = b.dataset.use; A1.use(k); msg = `${window.VAULT.name(k)} fitted`; if (A1.isGun(k)) { window.GUN.fit(car, id, gearOf(), k); window.GUN.own('clamp', .5); } else if (window.GEARKIT) window.GEARKIT.sound('skill', 1, 1); draw(); }; });
      introEl.querySelectorAll('[data-shop]').forEach((b) => { b.onclick = () => { introEl.style.display = 'none'; gearView(false); if (AR.on) leave(true); window.VAULT.open('', b.dataset.shop); }; });
      introEl.querySelector('[data-in]').onclick = () => { introEl.style.display = 'none'; gearView(false); if (!opts.lobby) COVER.start('Stadium Battle', () => enter({ team: opts.team })); };
      const bx = introEl.querySelector('[data-x]'); if (bx) bx.onclick = () => { gearView(false); if (again) introEl.style.display = 'none'; else intro(); };
    };
    draw(); introEl.style.display = 'flex'; gearView(true);
  }
  // The new part flies on and locks, with the mounting sound for its kind.
  function mountGear(k) {
    const GK = window.GEARKIT, id = g('curCar', 'concept'); if (!GK) { try { snd.thud(.3); } catch (e) {} return; }
    if (k === 'skill') { GK.sound('skill', lvl(UP.skill), 1); return; }
    GK.fit(car, id, gearOf()); window.GUN.fit(car, id, gearOf(), window.ARMS.gun()); const n = GK.mount(car, k); GK.sound(k, gearOf()[k], n);
  }
  // While the screen is open the car stands beside the panel, wearing its gear.
  let shift0 = false;
  function gearView(on) {
    if (on === shift0) return; shift0 = on; const GU0 = g('GU'), pm = document.getElementById('pm');
    introEl.classList.toggle('gear', on); if (GU0) GU0.style.visibility = on ? 'hidden' : ''; if (pm) pm.style.visibility = on ? 'hidden' : '';
    if (on) { const W = R.domElement.clientWidth, H = R.domElement.clientHeight; cam.setViewOffset(W, H, W * .21, H * .02, W, H); if (window.GEARKIT) window.GEARKIT.fit(car, g('curCar', 'concept'), gearOf()); window.GUN.fit(car, g('curCar', 'concept'), gearOf(), window.ARMS.gun()); try { audio(); } catch (e) {} window.GUN.ready(); }
    else { if (!AR.on) window.GUN.remove(car); cam.clearViewOffset(); if (window.GEARKIT && !AR.on) window.GEARKIT.remove(car); }
  }
  function buyGear(k) {
    const sk = k === 'skill', l = sk ? lvl(UP.skill) : gearOf()[k]; if (l == null || l >= 3) return false;
    const cost = (sk ? SCOST : GCOST)[l]; if (credits < cost) return false;
    WALLET.take('coins', cost, 'gear ' + k); if (sk) UP.skill = l + 1; else cfg.gear = Object.assign(gearOf(), { [k]: l + 1 });
    store(); if (garage) { try { show(); } catch (e) {} try { gDraw(); } catch (e) {} }
    return true;
  }
  function enter(opts = {}) {
    build(); mount(); introEl.style.display = 'none';
    if (AR.on) leave(true);
    if (window.LEVEL) LEVEL.field(true, !opts.net);
    try { audio(); } catch (e) {}
    const ring = []; const RR = RW * .7; for (let k = 0; k <= N; k++) { const a = k / N * 2 * PI; ring.push(new X.Vector3(AX + Math.sin(a) * RR, 0, AZ + Math.cos(a) * RR)); }
    const tans = ring.map((p, k) => { const a = k / N * 2 * PI; return new X.Vector3(Math.cos(a), 0, -Math.sin(a)); });
    AR.keep = { P: P.slice(), D: D.slice(), len, tm, assist, bots: bots.slice(), MM: Object.assign({}, window.MM), wx: g('wx', 0), mapVis: g('map2') ? map2.style.display : '', fogNear: S.fog.near, fogFar: S.fog.far };
    P.length = 0; D.length = 0; P.push(...ring); D.push(...tans); len = 2 * PI * RR; assist = false;
    bots.splice(0, bots.length, ...ALL); ALL.forEach((b) => { b.g.visible = true; });
    AR.mapI = opts.map != null ? opts.map : savedMap(); useMap(pickMap(AR.mapI));
    tm = MAP.tm; wx = MAP.wx || 0; try { setTime(); } catch (e) {}
    G0.visible = true; AR.on = true; AR.over = false; AR.t = opts.t || MATCH; AR.count = opts.count != null ? opts.count : 3.5; AR.feed = [];
    AR.net = opts.net || null; AR.team = !!(opts.team || (AR.net && AR.net.team)); AR.opts = opts;
    if (AR.net) { const raw = AR.net.raw; AR.net.send = (d) => raw(out(d)); }
    for (const c of CRATES) { c.on = true; c.t = 0; }
    makeFighters(); if (window.FINISH) FINISH.warm([...MYTHIC.fitted.keys()]);
    calls = 0; callT = -1e9; clearTimeout(callTimer); callTimer = 0;
    const me = AR.F[0]; x = me.x; z = me.z; h = va = me.h; v = 0; G = 0; nitro = 1; idx = 0; prog = 0; done = false; count = 0; first = true; window._cy = me.h; time = 0;
    try { track = null; } catch (e) {}
    garage = false; try { ui(); } catch (e) {}
    $('m').style.display = 'none'; hudEl.style.display = 'block'; resEl.style.display = 'none';
    for (const e of [g('hud'), g('map2'), g('board2')]) if (e && e.style) e.style.visibility = 'hidden';
    S.fog.near = RW * 1.6; S.fog.far = 1100; light();
    { const c = window.CONTROLS, f = hudEl.querySelector('[data-kf]'); if (c && f) f.textContent = c.label('fire'); }
    { const t = g('touch', false); hudEl.querySelector('.tb').style.display = t ? 'flex' : 'none'; hudEl.classList.toggle('tch', t); document.body.classList.toggle('arena-tch', t); }
    document.body.classList.add('arena-on');
    window.GUN.ready(); setTimeout(() => { if (AR.on) window.GUN.deploy(); }, 700);
    run = true; banner(AR.team ? 'TEAM BATTLE' : MAP.n, AR.team ? '#7dff9a' : '#fff', AR.team ? `${AR.F.filter((f) => f.side === 'H').length} v ${AR.F.filter((f) => f.side === 'R').length} · no friendly fire` : SK[me.skl].n + ' charges as you fight');
    if (AR.team) setTimeout(() => say('ar_team', 3), 600);
  }
  function leave(quiet) {
    if (!AR.on) return; AR.on = false; G0.visible = false; document.body.classList.remove('arena-on', 'arena-call'); clearTimeout(callTimer); callTimer = 0; hudEl.style.display = 'none'; resEl.style.display = 'none';
    for (const f of AR.F) { if (window.GEARKIT) window.GEARKIT.remove(f.g); window.GUN.remove(f.g); f.rig = null; } if (AR.sys) AR.sys.clear(); if (AR.wave) AR.wave.clear(); K.fire = false;
    for (const f of AR.F) { for (const w of (f.me ? g('wheels', []) : (f.b && f.b.ws) || [])) w.visible = true; if (f.kit) { f.g.remove(f.kit); f.kit = null; } liftModel(f, 0); if (f.sh) { f.g.remove(f.sh); f.sh = null; } if (f.b) f.b.g.rotation.set(0, 0, 0); }
    for (const p of AR.proj) G0.remove(p.m); for (const m of AR.mines) G0.remove(m.m); for (const s of AR.swords) G0.remove(s.s); for (const w of AR.wells) G0.remove(w.grp); for (const e of AR.fx) e.end(); for (const r of rings) G0.remove(r.m);
    AR.proj = []; AR.mines = []; AR.swords = []; AR.wells = []; AR.fx = []; rings.length = 0; for (const c of AR.combos) G0.remove(c.grp); AR.combos = []; warClear();
    const k = AR.keep; if (k) { P.length = 0; D.length = 0; P.push(...k.P); D.push(...k.D); len = k.len; tm = k.tm; wx = k.wx; assist = k.assist; Object.assign(window.MM, k.MM); S.fog.near = k.fogNear; S.fog.far = k.fogFar; }
    for (const e of [g('hud'), g('map2'), g('board2')]) if (e && e.style) e.style.visibility = '';
    try { track = null; } catch (e) {}
    try { setTime(); } catch (e) {}
    const n = AR.net; AR.net = null; if (n && n.left) n.left();
    try { setMode(duel); } catch (e) { try { reset(); } catch (e2) {} }
    if (!quiet) { run = false; garage = true; try { lscr = 'home'; tab = 'Studio'; show(); ui(); } catch (e) {} }
  }
  /** The result on a low screen: everything closer together, so that the buttons are on it. */
  function fit() { resEl.classList.remove('low'); const p = resEl.firstElementChild; if (p && p.offsetHeight > resEl.clientHeight - 8) resEl.classList.add('low'); resEl.scrollTop = 0; }
  function finish() {
    if (AR.over) return; AR.over = true;
    if (AR.team) return finishTeam();
    const st = standings(), place = st.indexOf(AR.F[0]) + 1, won = [900, 700, 550, 400, 300, 200][place - 1] || 0;
    WALLET.give('coins', won, 'arena'); if (window.MYTHIC) MYTHIC.win(st[0].g || car);
    if (window.LEVEL) LEVEL.earn({ rivals: st.length - 1, place, ko: AR.F[0].ko }); if (window.MODES) MODES.count('arena', { place, ko: AR.F[0].ko, won: place === 1 });
    if (place === 1) say('ar_win', 4); else say('ar_lose', 4, { a: st[0].name, p: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][place - 1] });
    try { cheer = 1; } catch (e) {}
    setTimeout(() => {
      resEl.innerHTML = `<div class="p"><div style="letter-spacing:4px;font-size:12px;opacity:.6">STADIUM BATTLE · RESULT</div><h2 style="color:${place === 1 ? '#ffd23a' : '#fff'}">${place === 1 ? 'ARENA CHAMPION' : `${st[0].name} WINS`}</h2>
<div style="opacity:.8">You finished ${place} of ${st.length} · +${won} coins</div>
<table><tr><th>#</th><th>RIFTBORN</th><th>SKILL</th><th>KO</th><th>WRECKED</th><th>DAMAGE</th></tr>${st.map((f, i) => `<tr class="${f.me ? 'me' : ''}"><td>${i + 1}</td><td><b>${f.name}</b></td><td style="color:${SK[f.skl].col}">${SK[f.skl].n}</td><td><b>${f.ko}</b></td><td>${f.deaths}</td><td>${Math.round(f.dmg)}</td></tr>`).join('')}</table>
${AR.net ? '' : '<button style="background:#fff;color:#121314" data-again>Battle again</button>'}<button style="background:#fff2;color:#fff" data-out>Back to garage</button></div>`;
      resEl.style.display = 'flex'; fit();
      const a = resEl.querySelector('[data-again]'); if (a) a.onclick = () => gearUp({ team: false }, true);
      resEl.querySelector('[data-out]').onclick = () => leave();
      if (AR.net && AR.net.result) AR.net.result(st, place);
    }, 2600);
  }

  function finishTeam() {
    const st = standings(), me = AR.F[0], h = teamKO('H'), r = teamKO('R');
    // More team knockouts wins; level on knockouts, fewer wrecks wins; level on both, a draw.
    const res = h !== r ? (h > r ? 1 : -1) : teamDeaths('H') !== teamDeaths('R') ? (teamDeaths('H') < teamDeaths('R') ? 1 : -1) : 0;
    const won = Math.min(950, (res > 0 ? 600 : res === 0 ? 350 : 200) + me.ko * 40 + me.revs * 30);
    WALLET.give('coins', won, 'arena'); if (window.MYTHIC && res) for (const f of st) if ((f.side === 'H') === (res > 0)) MYTHIC.win(f.g || car);
    if (window.LEVEL) LEVEL.earn({ rivals: 3, place: res > 0 ? 1 : res === 0 ? 2 : 3, ko: me.ko }); if (window.MODES) MODES.count('arena', { place: res > 0 ? 1 : res === 0 ? 2 : 3, ko: me.ko, won: res > 0, team: true });
    say(res > 0 ? 'ar_team_win' : 'ar_team_lose', 4);
    try { cheer = 1; } catch (e) {}
    const row = (f) => `<tr class="${f.me ? 'me' : ''}"><td><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${f.side === 'H' ? '#7dff9a' : '#ff6a4a'}"></i></td><td><b>${f.name}</b></td><td style="color:${SK[f.skl].col}">${SK[f.skl].n}</td><td><b>${f.ko}</b></td><td>${f.deaths}</td><td>${f.revs}</td><td>${Math.round(f.dmg)}</td></tr>`;
    const mvp = st.filter((f) => f.side === 'H')[0];
    setTimeout(() => {
      resEl.innerHTML = `<div class="p"><div style="letter-spacing:4px;font-size:12px;opacity:.6">TEAM BATTLE · RESULT</div><h2 style="color:${res > 0 ? '#7dff9a' : res < 0 ? '#ff6a4a' : '#fff'}">${res > 0 ? 'TEAM VICTORY' : res < 0 ? 'RIVALS WIN' : 'DRAW'}</h2>
<div class="sc" style="font:900 30px Inter,system-ui,sans-serif;margin:4px 0"><span style="color:#7dff9a">${h}</span> <span style="opacity:.5">–</span> <span style="color:#ff6a4a">${r}</span></div>
<div style="opacity:.8">${h === r ? `Level on knockouts: ${teamDeaths('H')} wrecks to ${teamDeaths('R')}. ` : ''}Team MVP: ${mvp ? (mvp.me ? 'you' : mvp.name) : '-'} · +${won} coins</div>
<table><tr><th></th><th>RIFTBORN</th><th>SKILL</th><th>KO</th><th>WRECKED</th><th>REVIVES</th><th>DAMAGE</th></tr>${st.filter((f) => f.side === 'H').map(row).join('')}<tr><td colspan="7" style="height:6px"></td></tr>${st.filter((f) => f.side === 'R').map(row).join('')}</table>
${AR.net ? '' : '<button style="background:#fff;color:#121314" data-again>Battle again</button>'}<button style="background:#fff2;color:#fff" data-out>Back to garage</button></div>`;
      resEl.style.display = 'flex'; fit();
      const a = resEl.querySelector('[data-again]'); if (a) a.onclick = () => gearUp({ team: true }, true);
      resEl.querySelector('[data-out]').onclick = () => leave();
      if (AR.net && AR.net.result) AR.net.result(st, res > 0 ? 1 : 2, { team: true, res, h, r });
    }, 2600);
  }

  // ------------------------------------------------------------------ rival phone calls
  // A rival who wrecks you rings to rub it in; one you wreck may ring back for revenge. Each call
  // carries a claim (my skill is charged, I'm coming for you): call the bluff with 1, or bring it with 2.
  // With a verified number and Twilio on the server, it rings your real phone.
  const CALL_GAP = 30, CALL_MAX = 3;
  let callT = -1e9, calls = 0, callTimer = 0;
  function phoneLater(r, context, delay) {
    const co = window.callout; if (!co || !co.arenaCall || calls >= CALL_MAX || AR.over) return;
    const now = performance.now(); if (now - callT < CALL_GAP * 1000 || callTimer) return;
    if (!RV.FIVE.includes(r.name)) return;
    callT = now; calls++;
    callTimer = setTimeout(() => { callTimer = 0; if (!AR.on || AR.over) return; if (!placeCall(r, context)) { calls--; callT = -1e9; } }, delay * 1000);
  }
  function placeCall(r, context) {
    const me = AR.F[0];
    return window.callout.arenaCall(r.name, context, {
      state: () => { const st = standings(); return { place: st.indexOf(me) + 1, rivalPlace: st.indexOf(r) + 1, ko: me.ko, rivalKo: r.ko, hp: Math.max(0, me.hp), gap: Math.round(Math.hypot(r.x - me.x, r.z - me.z)), speed: Math.round(Math.abs(v) * 3.6) }; },
      outcome: (o) => callOutcome(r, o),
    });
  }
  function callOutcome(r, o) {
    const me = AR.F[0], hunt = (sec) => { if (r.ai) { r.ai.hunt = performance.now() + sec * 1000; r.ai.re = 0; } };
    switch (o.key) {
      case 'busted': me.sk = 1; r.sk = 0; r.slow = 3.5; feed(`You busted ${r.name}'s bluff`, '#52d273'); break;
      case 'burned': r.sk = 1; hunt(15); feed(`${r.name} is hunting you`, '#ff5a4a'); break;
      case 'duel': me.sk = 1; r.sk = 1; hunt(20); r.duel = me.duel = performance.now() + 20000; feed(`DUEL: you vs ${r.name}`, '#ffd23a'); break;
      case 'fooled': r.sk = Math.min(1, r.sk + .5); hunt(8); feed(`${r.name} fooled you`, '#ffb02e'); break;
      default: hunt(10); feed(`${r.name} is coming for you`, '#a3a4a6');
    }
    banner(o.title, { busted: '#52d273', burned: '#ff5a4a', duel: '#ffd23a', fooled: '#ffb02e' }[o.key] || '#a3a4a6', ({ busted: 'Full skill charge for you', burned: `${r.name} hunts you down`, duel: `Settle it: you vs ${r.name}`, fooled: `${r.name} charges up` })[o.key] || `${r.name} is coming for you`);
  }

  // ------------------------------------------------------------------ private match
  let sendT = 0;
  const byKey = (k) => AR.F.find((f) => f.key === k);
  function netSend() {
    const now = performance.now(); if (now - sendT < 66) return; sendT = now;
    const a = AR.F.filter((f) => owns(f) && !f.gone).map((f) => [f.key, +f.x.toFixed(2), +f.z.toFixed(2), +f.h.toFixed(3), +f.v.toFixed(2), Math.max(0, Math.round(f.hp)), f.alive ? 1 : 0, Math.round(f.dmg), (f.titan > 0 ? 1 : 0) | (f.inferno > 0 ? 2 : 0) | (f.shield > 0 ? 4 : 0), f.w || '', +f.sk.toFixed(2)]);
    AR.net.raw({ k: 'st', a, t: +AR.t.toFixed(2) });
  }
  // Everything that names a fighter travels as its key, since slots differ between games.
  const KEYS = ['f', 'to', 'by', 't'];
  const out = (d) => { const o = Object.assign({}, d); for (const k of KEYS) if (typeof o[k] === 'number') o[k] = o[k] >= 0 && AR.F[o[k]] ? AR.F[o[k]].key : null; return o; };
  function onNet(d) {
    if (!AR.on || !d) return;
    if (d.k === 'st') {
      for (const r of d.a || []) { const f = byKey(r[0]); if (!f || owns(f)) continue; f.st = { x: r[1], z: r[2], h: r[3], v: r[4], hp: r[5], alive: !!r[6], dmg: r[7], fl: r[8], w: r[9] || null, sk: r[10], t: performance.now() }; }
      return;
    }
    const f = byKey(d.f), tg = d.t != null ? byKey(d.t) : null;
    switch (d.k) {
      case 'fire': if (f && !owns(f)) { if (f.w !== d.w) { f.w = d.w; f.ammo = (WP[d.w] || {}).a || 1; } f.ammo = Math.max(1, f.ammo); if (d.w === 'gun') f.rds = 999; fire(f, { t: tg ? tg.i : null, long: d.l }); } break;
      case 'skill': if (f && !owns(f)) { f.sk = 1; if (SK[d.s]) f.skl = d.s; skill(f, { t: tg ? tg.i : null, lv: d.lv }); } break;
      case 'dmg': { const v0 = byKey(d.to), by = byKey(d.by); if (v0 && owns(v0)) damage(v0, +d.a || 0, by, d.w, true); break; }
      case 'rev': if (f && !owns(f)) revive(f, byKey(d.by)); break;
      case 'combo': { const p = byKey(d.by); if (AR.team && f && p && !isHost() && isFinite(d.x) && isFinite(d.z)) combo(f, p, +d.x, +d.z); break; }
      case 'ko': if (f && !owns(f)) { if (f.st) f.st.alive = false; if (f.alive) { f.last = null; knockout(f, d.by ? byKey(d.by) : null); } else { const by = d.by ? byKey(d.by) : null; if (by && by !== f) by.ko++; f.deaths++; } f.koSeen = true; } break;
      case 'take': { const c = CRATES[d.c]; if (c) { c.on = false; c.t = 7; } if (f && !owns(f) && d.w !== 'repair') { f.w = d.w; f.ammo = (WP[d.w] || {}).a || 1; } break; }
      case 'crate': { const c = CRATES[d.c]; if (c && !isHost()) c.on = !!d.on; break; }
      case 'gone': { const f2 = byKey(d.key); if (f2) { f2.gone = true; f2.alive = false; f2.rt = 1e9; f2.hp = 0; } break; }
    }
  }
  function netFollow(f, dt) {
    const st = f.st; if (!st || f.gone) return;
    const age = Math.min(.35, (performance.now() - st.t) / 1000), tx = st.x + Math.sin(st.h) * st.v * age, tz = st.z + Math.cos(st.h) * st.v * age;
    if (Math.hypot(tx - f.x, tz - f.z) > 12) { f.x = tx; f.z = tz; } else { const k = Math.min(1, dt * 10); f.x += (tx - f.x) * k; f.z += (tz - f.z) * k; }
    f.h += ang(st.h - f.h) * Math.min(1, dt * 10); f.v = st.v; f.dmg = st.dmg; f.sk = st.sk;
    if (st.w !== f.w && !(f.gunT > 0)) { f.w = st.w; if (f.w && f.ammo <= 0) f.ammo = 1; }
    if (st.fl & 1) { if (f.titan <= 0) { f.titan = .3; if (!f.kit) { f.kit = mechKit(); f.g.add(f.kit); } } else f.titan = Math.max(f.titan, .3); }
    if (st.fl & 2) f.inferno = Math.max(f.inferno, .3);
    if (st.fl & 4) f.shield = Math.max(f.shield, .3);
    if (st.alive && !f.alive) { f.alive = true; f.inv = 2; f.revT = 0; f.koSeen = false; f.x = tx; f.z = tz; }
    else if (!st.alive && f.alive && !f.koSeen) { f.alive = false; f.rt = wreckT(); f.revT = 0; explode(f.x, f.z, 1.2, 'big'); }
    if (f.alive) f.hp = st.hp;
  }
  AR.onNet = onNet;

  // ------------------------------------------------------------------ hooks
  const origStep = step;
  step = function (dt) { if (!AR.on) return origStep.apply(this, arguments); try { arenaStep(dt); } catch (e) { if (!window.__arErr) { window.__arErr = e; console.warn('arena', e); } } };
  if (typeof setTime === 'function') { const st = setTime; setTime = function () { st.apply(this, arguments); if (AR.on) light(); }; }
  const origLoop = loop;
  loop = function () { const r = origLoop.apply(this, arguments); if (AR.on) { try { hudTick(); if (AR.jt) AR.jt.rotation.y += .003; const n = performance.now() / 1000; if (AR.bowl) AR.bowl.tick(n, Math.min(.05, n - (AR.tkT || n))); if (AR.scene) AR.scene.tick(n, Math.min(.05, n - (AR.tkT || n))); AR.tkT = n; } catch (e) { if (!window.__arHud) { window.__arHud = e; console.warn('arena hud', e); } } } return r; };
  // Raise and pull back the camera while the player's car stands up as a Titan (runs just before the frame renders).
  if (typeof rainTick === 'function') {
    const rt = rainTick;
    rainTick = function () {
      const r = rt.apply(this, arguments);
      try {
        const me = AR.on && AR.F[0];
        if (me && me.jy) car.position.y += me.jy;
        if (me && me.pit && !g('inside', false)) { car.rotation.x -= me.pit; car.position.y += Math.sin(me.pit) * 1.42; }
        // Higher and further back than in a race: an arena has to be read, not followed.
        if (me && !g('inside', false)) {
          const c = window._cy || h, out = Math.hypot(cam.position.x - AX, cam.position.z - AZ); cam.position.x -= Math.sin(c) * 2.6; cam.position.z -= Math.cos(c) * 2.6; cam.position.y += 1.9;
          const q = Math.hypot(cam.position.x - AX, cam.position.z - AZ), M = RW - .4; if (q > M && out < q) { cam.position.x = AX + (cam.position.x - AX) * M / q; cam.position.z = AZ + (cam.position.z - AZ) * M / q; }
          cam.lookAt(x + Math.sin(c) * 9, 1.1, z + Math.cos(c) * 9);
        }
        if (me && me.lift > .05 && !g('inside', false)) {
          const c = window._cy || h, L = me.lift;
          cam.position.x -= Math.sin(c) * L * 1.6; cam.position.z -= Math.cos(c) * L * 1.6; cam.position.y += L * 1.5;
          cam.lookAt(x + Math.sin(c) * 6, L + 1.2, z + Math.cos(c) * 6);
        }
      } catch (e) {}
      return r;
    };
  }
  addEventListener('keydown', (e) => {
    if (!AR.on || e.repeat) return; const k = e.key.toLowerCase();
    if (k === 'f') { trigger(); e.preventDefault(); } else if (k === 'e') { skill(AR.F[0]); e.preventDefault(); }
  });
  // Menu entries: this one, and the card on the Events screen.
  window.arenaIntro = intro; window.arenaMount = mount;
  try { const b = btn('Stadium Battle', $('m'), () => intro()); b.classList.add('gbk'); b.style.background = '#fff'; b.style.color = '#121314'; b.style.fontWeight = '800'; } catch (e) {}
  if (/[?&]arena\b/.test(location.search)) { const t = setInterval(() => { if (!$('go').disabled) { clearInterval(t); intro(); } }, 300); }

  Object.assign(AR, { ROOF, SKUP, GEAR, GCOST, gearOf, enter, leave, intro, fire, skill, damage, knockout, respawn, take, finish, gearUp, buyGear, mountGear, rivalGear, regear: (b) => { const f = AR.F.find((q) => q.b === b); if (f) { f.gear = (b.look || {}).gear || null; f.car = (b.look || {}).car || f.car; arm(f); wear(f); } }, comboName, SK, WP, CRATES, center: { x: AX, z: AZ }, standings });
})();
