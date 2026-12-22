// Track Rep rules, run in a small stand-in for the browser.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../game/src/rep.js'), 'utf8');
const boot = (disk = {}) => { const window = {}; vm.runInNewContext(src, { window, Date, localStorage: { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } } }); return { R: window.REP, disk }; };
test('finishing raises it, up to the top', () => {
  const { R } = boot(); assert.equal(R.v, 80); R.start(); R.finish(); assert.equal(R.v, 83); R.finish(); assert.equal(R.v, 83);
  for (let i = 0; i < 20; i++) { R.start(); R.finish(); } assert.equal(R.v, 100);
});
test('leaving: first of the day free, then a little, never below the floor', () => {
  const { R } = boot(); R.start(); R.leave(); assert.equal(R.v, 80); R.start(); R.leave(); assert.equal(R.v, 75);
  for (let i = 0; i < 20; i++) { R.start(); R.leave(); } assert.equal(R.v, 40);
});
test('no cost when everybody else left, the signal dropped, or the match was finished', () => {
  const { R } = boot(); R.start(); R.leave(true); R.start(); R.drop(); R.start(); R.finish(); R.leave(); R.leave(); assert.equal(R.v, 83);
  R.start(); R.leave(); assert.equal(R.v, 83);
});
test('closing the game mid-match counts as leaving; damaged data starts fresh', () => {
  const a = boot(); a.R.start(); const b = boot(a.disk); assert.match(b.R.note, /first one today is free/); b.R.start(); assert.equal(boot(a.disk).R.v, 75); assert.equal(boot(a.disk).R.v, 75);
  assert.equal(boot({ 'apex-rep': '{bad' }).R.v, 80); assert.equal(boot({ 'apex-rep': '{"v":999}' }).R.v, 100);
});
