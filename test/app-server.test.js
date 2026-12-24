const test = require('node:test'), assert = require('node:assert');
test('the app carries every file its own match server asks for', () => {
  const { app } = require('../android/pages.js')('<html><script></script></html>'), have = new Set([...app.matchAll(/'([^']+)': function \(module, require\)/g)].map((m) => m[1])), given = ['ws', 'crypto', 'redis'];
  assert.ok(have.has('./match')); for (const m of app.matchAll(/\brequire\('([^']+)'\)/g)) assert.ok(have.has(m[1]) || given.includes(m[1]), `${m[1]} is missing from android/pages.js`);
});
