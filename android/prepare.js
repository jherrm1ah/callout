// Copies the built game into the app: node build.js && node android/prepare.js [folder]
const fs = require('fs'), path = require('path'), pages = require('./pages');
const dist = path.join(__dirname, '../dist'), out = process.argv[2] || path.join(__dirname, 'app/src/main/assets/www');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); fs.cpSync(path.join(dist, 'a'), path.join(out, 'a'), { recursive: true });
const { app, page } = pages(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'));
fs.writeFileSync(path.join(out, 'app.js'), app); fs.writeFileSync(path.join(out, 'index.html'), page);
console.log('app files in', out);
