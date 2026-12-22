// Copies the built game into the app: node build.js && node android/prepare.js [folder]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.argv[2] || path.join(__dirname, 'app/src/main/assets/www'), site = process.env.APEX_SITE || 'https://callout-iodf.vercel.app';
const src = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const put = (t, k, v) => { if (!t.includes(k)) throw new Error('missing: ' + k); return t.split(k).join(v); };
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(root, 'dist'), out, { recursive: true });
const wrap = (n) => `'./${n}': function (module, require) {\n${src(`server/${n}.js`)}\n},`;
fs.writeFileSync(path.join(out, 'app.js'), put(put(src('android/web/app.js'), '/*@SERVER@*/', wrap('match') + wrap('store')), '@SITE@', site));
const html = src('dist/index.html'), at = html.indexOf('<script>'); if (at < 0) throw new Error('index.html has changed shape');
fs.writeFileSync(path.join(out, 'index.html'), html.slice(0, at) + '<script src="app.js"></script>\n' + html.slice(at));
console.log('app files in', out);
