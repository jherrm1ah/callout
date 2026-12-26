// The two files of the game that are different in the app: app.js (what a web view lacks, and the match server) and the
// page that loads it. Used by prepare.js for the APK and by build.js for the update that the app fetches by itself.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const put = (t, k, v) => { if (!t.includes(k)) throw new Error('missing: ' + k); return t.split(k).join(v); };
// n: goes up with every release. native: the oldest app (its versionCode) whose Java side this game can run on.
const version = JSON.parse(src('android/version.json'));
module.exports = (html, site = process.env.APEX_SITE || 'https://callout-iodf.vercel.app') => {
  const wrap = (key, file) => `'${key}': function (module, require) {\n${src(file)}\n},`, at = html.indexOf('<script>'); if (at < 0) throw new Error('index.html has changed shape');
  return { app: put(put(put(src('android/web/app.js'), '/*@SERVER@*/', wrap('./match', 'server/match.js') + wrap('./store', 'server/store.js') + wrap('./ip', 'server/ip.js') + wrap('../shared/fair', 'shared/fair.js') + wrap('./level', 'shared/level.js') + wrap('../shared/avatars', 'shared/avatars.js') + wrap('../shared/suits', 'shared/suits.js')), '@SITE@', site), "'@VERSION@'", JSON.stringify({ n: version.n, name: version.name })), page: html.slice(0, at) + '<script src="app.js"></script>\n' + html.slice(at) };
};
module.exports.version = version;
