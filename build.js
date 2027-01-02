// Builds dist/: a small index.html that shows the loading screen at once, and dist/a/ with everything else.
// Files in dist/a carry a hash of their content in the name, so browsers keep them for good and a new
// release only downloads what changed.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { packGlb, packHdr, gz } = require('./game/pack');
const at = (...p) => path.join(__dirname, ...p), A = (f) => fs.readFileSync(at('game/assets', f)), src = (f) => fs.readFileSync(at(f), 'utf8');
const OUT = at('dist'), sizes = {};
fs.rmSync(path.join(OUT, 'a'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'a'), { recursive: true });

function emit(name, ext, body, packed) {
  const f = `a/${name}.${crypto.createHash('sha256').update(body).digest('hex').slice(0, 10)}.${ext}`;
  fs.writeFileSync(path.join(OUT, f), body); if (!packed) return f;
  const z = gz(body); fs.writeFileSync(path.join(OUT, f + 'z'), z); sizes[name] = z.length;    // browsers that cannot unzip take the plain one
  return f + 'z';                                      // .binz: a plain name, so no host unzips it on the way
}

// name: [body, wait for it on the loading screen]
const files = { car: [packGlb(A('car.glb')), 1], sky: [packHdr(A('sky.hdr')), 1], drivers: [A('drivers.bin'), 1] };
files.people = [A('people.bin'), 0];
for (const s of ['engine', 'gear', 'bang', 'wind', 'gravel']) files[s] = [A(s + '.wav'), 0];
files.radio = [A('radio.bin'), 0];                    // what is said on the radio in Last Protocol
files.aliens = [A('aliens.bin'), 0];                  // the five aliens of Last Protocol (tools/aliens.js)
files.sounds = [A('sounds.bin'), 0];                  // roof guns, boots, clicks, aliens, the siren of the zone (tools/sounds.py)
for (const k of ['theme2', 'theme3', 'theme4']) if (fs.existsSync(at('game/assets/' + k + '.bin'))) files[k] = [A(k + '.bin'), 0];   // the music of the lobby: one made with ElevenLabs, and two beats by the owner of the game; how often each is heard: SONGS in tunes.js
files.shots = [A('shots.bin'), 0];                    // recorded guns, for whoever is on foot in Riftfall
const manifest = {}; for (const k in files) manifest[k] = [emit(k, 'bin', files[k][0], true), files[k][0].length, 1, files[k][1]];

const put = (text, map) => { for (const [k, v] of Object.entries(map)) { if (!text.includes(k)) throw new Error('placeholder missing: ' + k); text = text.split(k).join(v); } return text; };
const faces = {}; for (const [k, v] of Object.entries(JSON.parse(A('driver-faces.json')))) faces[k] = emit('face-' + k, 'jpg', Buffer.from(v.split(',').pop(), 'base64'));

const people = JSON.parse(A('people.json')); people.tex = {}; for (const f of fs.readdirSync(at('game/assets')).filter((f) => /^(skin|hair|brow).*\.webp$/.test(f)).sort()) people.tex[f.slice(0, -5)] = emit(f.slice(0, -5), 'webp', A(f));

const guns = {}; for (const f of fs.readdirSync(at('game/assets/guns')).filter((f) => f.endsWith('.glb')).sort()) guns[f.slice(0, -4)] = emit('gun-' + f.slice(0, -4), 'gunz', gz(packGlb(A('guns/' + f))));   // the realistic guns, each fetched when it is looked at or carried
const show = {}; for (const f of fs.readdirSync(at('game/assets/show')).filter((f) => f.endsWith('.glb')).sort()) show[f.slice(0, -4)] = emit('show-' + f.slice(0, -4), 'gunz', gz(packGlb(A('show/' + f))));   // what stands on display in the lobby
const armour = {}; for (const f of fs.readdirSync(at('game/assets/armour')).filter((f) => f.endsWith('.glb')).sort()) armour[f.slice(0, -4)] = emit('armour-' + f.slice(0, -4), 'bin', A('armour/' + f));   // one model per outfit, fetched when it is worn
const suits = {}; for (const k of ['race', 'outfit']) { suits[k] = fs.readdirSync(at('game/assets/suits')).filter((f) => f.startsWith(k + '-')).sort().map((_, i) => emit(`${k}-${i}`, 'webp', A(`suits/${k}-${String(i).padStart(2, '0')}.webp`))); suits[k + 'Menu'] = emit('suits-' + k, 'webp', A(`suits-${k}.webp`)); }

let html = src('game/src/index.html');
const m = /<script>\n([\s\S]*?)<\/script>\s*/.exec(html); if (!m || !html.includes('<!--@CALLOUT@-->')) throw new Error('index.html has changed shape');
const images = {}; for (const f of ['b8v', 'b8k', 'b8z']) images[`@${f}.jpg@`] = emit(f, 'jpg', A(f + '.jpg'));
const main = put(m[1], images);
const parts = ['shared/rivals.js', 'shared/ghost.js', 'shared/daily.js', 'shared/skins.js', 'shared/contact.js', 'shared/arms.js', 'shared/level.js', 'shared/fair.js', 'shared/market.js', 'shared/pass.js', 'shared/event.js', 'shared/mythic.js', 'shared/flight.js', 'shared/wade.js', 'shared/riftworld.js', 'shared/station.js', 'shared/harrow.js', 'shared/hands.js', 'shared/riftpool.js', 'shared/riftcards.js', 'shared/riftloot.js', 'shared/riftguide.js', 'shared/footwork.js', 'shared/carbody.js', 'shared/growl.js', 'shared/swarm.js', 'shared/guards.js', 'shared/protocol.js', 'shared/riftsim.js', 'shared/riftnet.js', 'shared/avatars.js', 'shared/suits.js', 'shared/parts.js', ...['tracks', 'wallet', 'sound', 'callout', 'fx', 'entry', 'stance', 'cars', 'warcars', 'looks', 'skins', 'passskins', 'gear', 'soundwork', 'gun', 'impact', 'shock', 'locks', 'people', 'suits', 'cloth', 'drivers', 'grip', 'circuit', 'real', 'engine', 'commentary', 'rep', 'match', 'railyard', 'desert', 'valley', 'coast', 'redwood', 'port', 'racecraft', 'arenas', 'bowl', 'stadium', 'controls', 'settings', 'cockpit', 'garage', 'arms', 'forge', 'carshop', 'mythic', 'signature', 'warkit', 'mythpage', 'finish', 'vault', 'standing', 'rig', 'kit', 'blades', 'armory', 'hands', 'gunwork', 'parts', 'irons', 'showpiece', 'scope', 'hero', 'armour', 'concept', 'marshal', 'locker', 'garagecall', 'gunrace', 'cashrun', 'smooth', 'lamps', 'polish', 'small', 'swipe', 'modes', 'level', 'quick', 'grudge', 'ring', 'stunts', 'trial', 'loft', 'street', 'highway', 'boss', 'nightcity', 'chopper', 'chasekit', 'police', 'badge', 'banner', 'duo', 'drag', 'career', 'missions', 'challenges', 'avatar', 'cardpage', 'welcome', 'flair', 'gifts', 'season', 'offers', 'event', 'hop', 'cloud', 'grandprix', 'oldcity', 'aircraft', 'bridges', 'drylands', 'skyrock', 'deepstation', 'riftmap', 'riftpads', 'riftgate', 'riftcarrier', 'relics', 'skydrop', 'riftskill', 'rifttank', 'riftrank', 'icons', 'rifthud', 'hits', 'riftcoach', 'trunkbox', 'loadout', 'launcher', 'carvest', 'crash', 'riftline', 'riftvoice', 'rifthear', 'frontline', 'invasion', 'warzone', 'halls', 'tankers', 'skylifter', 'lander', 'strongholds', 'heartland', 'yards', 'wading', 'raidview', 'radio', 'droids', 'beasts', 'riftfall', 'gungrid', 'deploy', 'mates', 'friends', 'replay', 'share', 'demo', 'cover', 'update', 'plates', 'mood', 'lobby', 'tunes'].map((f) => `game/src/${f}.js`)];
// three.js stops the page to wait for each shader. Here it asks the graphics chip for all of them and goes on:
// while R.lazy is set, a thing whose shader is not ready yet is left out of the picture for those frames.
const three = (() => {
  let t = src('game/vendor/three.min.js'); const swap = (a, b) => { if (t.split(a).length !== 2) throw new Error('three.min.js has changed: ' + a); t = t.replace(a, () => b); };
  swap('const p=h.getUniforms(),m=Cr.seqWithValue(p.seq,u);return i.currentProgram=h,i.uniformsList=m,h}', 'return i.currentProgram=h,i.uniformsList=null,h}');
  swap('const y=p.getUniforms(),x=c.uniforms;', 'if(f.lazy&&!p.ready())return null;const y=p.getUniforms(),x=c.uniforms;c.uniformsList||(c.uniformsList=Cr.seqWithValue(y.seq,x));');
  swap('o=It(t,e,i,r);q.setMaterial(i,a);', 'o=It(t,e,i,r);if(null===o)return;q.setMaterial(i,a);');
  swap('return a.deleteShader(S),a.deleteShader(T),this.getUniforms=', 'const born=performance.now();let set=!1,seen=-1;return a.deleteShader(S),a.deleteShader(T),this.ready=function(){if(set)return!0;if(void 0===t.par&&(t.par=!!a.getExtension("KHR_parallel_shader_compile")),!t.par||performance.now()-born>6e3)return set=!0;const e=t.info.render.frame;return e!==seen&&(seen=e,set=!!a.getProgramParameter(x,37297)),set},this.getUniforms=');
  return t;
})();
// A picture of every mode (made by tools/shots.js modes), by the name its card has.
const modes = Object.fromEntries(Object.entries({ Riftfall: 'riftfall', 'Last Protocol': 'protocol', 'Gun Race 20': 'gungrid', 'Gun Race': 'gun', 'Stadium Battle': 'stadium', 'Police Chase': 'police', 'Highway Battle': 'highway', Rivals: 'career', 'Circuit Race': 'circuit', 'Grand Prix': 'grandprix', 'Time Trial': 'trial', 'Quick Race': 'quick', 'Find a Match': 'match', 'Call a Rival': 'call', 'Drag Race': 'drag', 'Boss: KANE': 'kane' }).map(([n, f]) => [n, emit('mode-' + f, 'jpg', A(`mode-${f}.jpg`))]));
const scripts = [
  emit('three', 'js', [three, ...['GLTFLoader.js', 'BufferGeometryUtils.js'].map((f) => src('game/vendor/' + f))].join('\n;\n')),
  emit('main', 'js', main),
  emit('game', 'js', `window.DRV={index:${A('drivers.json')},people:${JSON.stringify(people)},faces:${JSON.stringify(faces)},suits:${A('suits.json')}};window.PICS={banners:'${emit('banners', 'webp', A('banners.webp'))}',spin:${JSON.stringify(['wheel', 'disc', 'fast'].map((k) => emit('spin-' + k, 'webp', A(`spin-${k}.webp`))))},banners2:${JSON.stringify(['soft', 'chibi', 'mixed', 'samurai'].map((k) => emit('banners-' + k, 'webp', A(`banners-${k}.webp`))))},modes:${JSON.stringify(modes)},boarding:${JSON.stringify(emit('boarding', 'jpg', A('boarding.jpg')))},film:${JSON.stringify(emit('boarding', 'mp4', A('boarding.mp4')))},suits:${JSON.stringify(suits)},armour:${JSON.stringify(armour)},guns:${JSON.stringify(guns)},show:${JSON.stringify(show)},land:${JSON.stringify({ ground: emit('land-ground', 'jpg', A('land-ground.jpg')), trees: emit('land-trees', 'webp', A('land-trees.webp')), plants: emit('land-plants', 'webp', A('land-plants.webp')), fronts: emit('city-fronts', 'jpg', A('city-fronts.jpg')), skin: emit('city-skin', 'jpg', A('city-skin.jpg')) })},water:'${emit('water', 'jpg', A('water.jpg'))}',skins:'${emit('skins', 'jpg', A('skins.jpg'))}',cars:'${emit('cars', 'jpg', A('cars.jpg'))}',avatars:{icons:'${emit('avatars-icons', 'webp', A('avatars-icons.webp'))}',helmets:'${emit('avatars-helmets', 'webp', A('avatars-helmets.webp'))}',market:'${emit('avatars-market', 'webp', A('avatars-market.webp'))}',hoods:'${emit('avatars-hoods', 'webp', A('avatars-hoods.webp'))}',legends:'${emit('avatars-legends', 'webp', A('avatars-legends.webp'))}',shadows:'${emit('avatars-shadows', 'webp', A('avatars-shadows.webp'))}'},arms:'${emit('arms', 'webp', A('arms.webp'))}',hands:'${emit('hands', 'webp', A('hands.webp'))}',parts:'${emit('parts', 'jpg', A('parts.jpg'))}',mythic:'${emit('mythic', 'jpg', A('mythic.jpg'))}',event:{${['drop', 'iron', 'night'].map((k) => `${k}:'${emit('event-' + k, 'jpg', A(`event-${k}.jpg`))}'`).join()}}};\n` + parts.map((f) => `// ${f}\n${src(f)}`).join('\n;\n')),
];
// The game's own letters: Barlow Condensed (SIL Open Font License, game/assets/type/OFL.txt). Without them every phone shows its own. The styles
// all ask for Inter, so these files answer to that name; each weight is one step lighter than the one asked for.
const type = Object.fromEntries(['500-normal', '600-normal', '700-normal', '600-italic', '700-italic'].map((k) => [k, emit('type-' + k, 'woff2', A(`type/${k}.woff2`))]));
const face = (k, from, to) => `@font-face{font-family:Inter;font-style:${k.slice(4)};font-weight:${from} ${to};size-adjust:118%;ascent-override:82%;descent-override:20%;line-gap-override:0%;font-display:swap;src:url(${type[k]}) format("woff2")}`;
const TYPE = ['600-normal', '700-italic'].map((k) => `<link rel="preload" href="${type[k]}" as="font" type="font/woff2" crossorigin>`).join('') + `<style>${face('500-normal', 100, 699)}${face('600-normal', 700, 899)}${face('700-normal', 900, 1000)}${face('600-italic', 100, 899)}${face('700-italic', 900, 1000)}button,input,select,textarea{font-family:inherit}</style>`;
// The loading screens (made by tools/shots.js). A visit shows one of them; the next one is fetched while the game is played.
const SHOTS = ['chase', 'sky', 'gate', 'cargo', 'duel', 'riftfall'].map((n) => emit('load-' + n, 'webp', A(`load-${n}.webp`)));
const loader = put(src('game/src/loader.js'), { "'@MANIFEST@'": JSON.stringify(manifest), "'@SHOTS@'": JSON.stringify(SHOTS) }); if (/<\/script/i.test(loader)) throw new Error('loader.js contains </script');
html = html.replace(m[0], '').replace('<!--@CALLOUT@-->', '').replace('<!--@LOADER@-->', () => `<script>\n${loader}</script>\n` + scripts.map((f) => `<script defer src="${f}"></script>`).join('\n'))
  .replace('<!--@LOADING@-->', () => src('game/src/loading.html')).replace('<style>', () => TYPE + '<style>');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// What the Android app needs to bring itself up to date: every file with its size and checksum, and the two that are its own.
const pages = require('./android/pages'), V = pages.version, own = pages(html), apk = at('android/release/rift3.apk'), sum = (b) => crypto.createHash('sha256').update(b).digest('hex');
fs.rmSync(path.join(OUT, 'app'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'app'));
const mine = [['app.js', `app/app.${V.n}.js`, own.app], ['index.html', `app/page.${V.n}.txt`, own.page]].map(([n, f, t]) => { const b = Buffer.from(t); fs.writeFileSync(path.join(OUT, f), b); return [n, f, b.length, sum(b)]; });
fs.rmSync(path.join(OUT, 'rift3.apk'), { force: true }); if (fs.existsSync(apk)) fs.copyFileSync(apk, path.join(OUT, 'rift3.apk'));
fs.writeFileSync(path.join(OUT, 'app.json'), JSON.stringify({ ...V, apk: fs.existsSync(apk), files: mine.concat(fs.readdirSync(path.join(OUT, 'a')).sort().map((f) => { const b = fs.readFileSync(path.join(OUT, 'a', f)); return ['a/' + f, 'a/' + f, b.length, sum(b)]; })) }));

const zip = (f) => gz(fs.readFileSync(path.join(OUT, f))).length, first = zip('index.html') + scripts.reduce((s, f) => s + zip(f), 0) + sizes.car + sizes.sky + sizes.drivers + A('load-chase.webp').length;
console.log(`dist/index.html ${(html.length / 1e3).toFixed(0)} KB; first visit downloads about ${(first / 1e6).toFixed(2)} MB`, sizes);
