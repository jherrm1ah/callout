// What the game says to the player: who sits in the other cars is never a topic.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
test('nothing on the screen speaks of bots', () => {
  const dir = path.join(__dirname, '../game/src'), bad = [];
  for (const f of fs.readdirSync(dir).filter((q) => /\.(js|html)$/.test(q))) { const s = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); for (const m of s.matchAll(/>BOTS?<|\b(?:a|against|and|no|the) bots?\b(?! [=:])|\bBots\b|\$\{[^}]*\} (?:bots?|BOTS?)\b|Play now|AI (?:rivals?|drivers?|players?)/g)) bad.push(`${f}: ${s.slice(Math.max(0, m.index - 40), m.index + 40)}`); }
  assert.deepEqual(bad, []);
});
