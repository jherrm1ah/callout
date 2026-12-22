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
for (const s of ['engine', 'gear', 'bang', 'wind', 'gravel']) files[s] = [A(s + '.wav'), 0];
const manifest = {}; for (const k in files) manifest[k] = [emit(k, 'bin', files[k][0], true), files[k][0].length, 1, files[k][1]];

const put = (text, map) => { for (const [k, v] of Object.entries(map)) { if (!text.includes(k)) throw new Error('placeholder missing: ' + k); text = text.split(k).join(v); } return text; };
const faces = {}; for (const [k, v] of Object.entries(JSON.parse(A('driver-faces.json')))) faces[k] = emit('face-' + k, 'jpg', Buffer.from(v.split(',').pop(), 'base64'));

let html = src('game/src/index.html');
const m = /<script>\n([\s\S]*?)<\/script>\s*/.exec(html); if (!m || !html.includes('<!--@CALLOUT@-->')) throw new Error('index.html has changed shape');
const images = {}; for (const f of ['grass', 'water', 'b8v', 'b8k', 'b8z']) images[`@${f}.jpg@`] = emit(f, 'jpg', A(f + '.jpg'));
const main = put(m[1], images);
const parts = ['shared/rivals.js', 'shared/ghost.js', 'shared/daily.js', ...['callout', 'fx', 'entry', 'cars', 'looks', 'gear', 'gun', 'drivers', 'circuit', 'real', 'engine', 'commentary', 'rep', 'match', 'railyard', 'racecraft', 'arenas', 'bowl', 'stadium', 'controls', 'cockpit', 'garage', 'marshal', 'locker', 'garagecall', 'gunrace', 'smooth', 'polish', 'swipe', 'modes', 'grudge', 'trial', 'highway', 'boss', 'police', 'drag', 'career', 'missions', 'replay', 'share'].map((f) => `game/src/${f}.js`)];
const scripts = [
  emit('three', 'js', ['three.min.js', 'GLTFLoader.js', 'BufferGeometryUtils.js'].map((f) => src('game/vendor/' + f)).join('\n;\n')),
  emit('main', 'js', main),
  emit('game', 'js', `window.DRV={index:${A('drivers.json')},faces:${JSON.stringify(faces)}};\n` + parts.map((f) => `// ${f}\n${src(f)}`).join('\n;\n')),
];
const loader = put(src('game/src/loader.js'), { "'@MANIFEST@'": JSON.stringify(manifest) }); if (/<\/script/i.test(loader)) throw new Error('loader.js contains </script');
html = html.replace(m[0], '').replace('<!--@CALLOUT@-->', '').replace('<!--@LOADER@-->', () => `<script>\n${loader}</script>\n` + scripts.map((f) => `<script defer src="${f}"></script>`).join('\n'))
  .replace('<!--@LOADING@-->', () => src('game/src/loading.html'));
fs.writeFileSync(path.join(OUT, 'index.html'), html);

const zip = (f) => gz(fs.readFileSync(path.join(OUT, f))).length, first = zip('index.html') + scripts.reduce((s, f) => s + zip(f), 0) + sizes.car + sizes.sky + sizes.drivers + A('grass.jpg').length + A('water.jpg').length;
console.log(`dist/index.html ${(html.length / 1e3).toFixed(0)} KB; first visit downloads about ${(first / 1e6).toFixed(2)} MB`, sizes);
