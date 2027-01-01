// The radio of Last Protocol: the lines are there, one is said at a time, the pressing ones first, and it never nags.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), bin = fs.readFileSync(path.join(ROOT, 'game/assets/radio.bin')), code = fs.readFileSync(path.join(ROOT, 'game/src/radio.js'), 'utf8');
const n = bin.readUInt32LE(0), head = JSON.parse(bin.subarray(4, 4 + n));
/** The radio with a clock of ours and a loudspeaker that only notes what it was given. */
async function radio(opt = {}) {
  const w = { said: [], t: 0 }, node = () => ({ connect() {}, gain: { value: 0, setTargetAtTime() {} }, start() { w.said.push(this.buffer.k); }, stop() { w.cut = true; } });
  const names = Object.entries(head), A = { state: 'running', get currentTime() { return w.t; }, createBufferSource: node, createGain: node, decodeAudioData(b, ok) { ok({ duration: 4, k: names.find(([, v]) => Buffer.from(b).equals(bin.subarray(4 + n + v[0], 4 + n + v[0] + v[1])))[0] }); } };
  const g = { A, snd: { out: {} }, VS: { an: 1, av: .9, ...opt }, performance: { now: () => w.t * 1000 }, ASSETS: { get: async () => bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length) }, TextDecoder, DataView, Uint8Array, JSON, Math, console }; g.window = g;
  vm.runInNewContext(code, g); w.R = g.RADIO; w.g = g; const me = w.me = { id: 0, team: 0, state: 'truck', x: 0, z: 0 }, mate = w.mate = { id: 1, team: 0, state: 'live', x: 5, z: 5 }, foe = w.foe = { id: 9, team: 1, sentry: true, state: 'live', x: 60, z: 0, ai: { foe: null } };
  w.M = { over: false, cars: [me, mate, foe], by: new Map([[0, me], [1, mate], [9, foe]]), raid: { phase: 'tasks', tasks: [{}, {}, {}] } }; w.go = (s) => { for (let i = 0; i < s * 10; i++) { w.t += .1; w.R.tick(w.M, me); } }; w.go(.2); await new Promise((r) => setImmediate(r)); return w;
}
test('every line has its recording, every recording its line, and the file is whole and small', async () => {
  const w = await radio(); assert.deepStrictEqual(Object.keys(head).sort(), Object.keys(w.R.LINES).sort()); let at = 0; for (const [a, len] of Object.values(head)) { assert.strictEqual(a, at); assert.ok(len > 3500); at += len; } assert.strictEqual(4 + n + at, bin.length); assert.ok(bin.length < 620e3);
  assert.strictEqual(new Set(Object.values(head).map((v) => v[1])).size >= 12, true);
});
test('silent in the lorry, then Command once we are on the ground, and only once', async () => { const w = await radio(); w.go(5); assert.deepStrictEqual(w.said, []); w.me.state = 'live'; w.go(30); assert.deepStrictEqual(w.said, ['start']); });
test('they have seen us: said once, and not again with every sentry that looks', async () => {
  const w = await radio(); w.me.state = 'live'; w.go(8); w.said.length = 0; w.foe.ai.foe = w.me; w.go(30); assert.deepStrictEqual(w.said, ['contact']); w.foe.ai.foe = null; w.go(14); w.foe.ai.foe = w.me; w.go(6); assert.deepStrictEqual(w.said, ['contact', 'fire']);
});
test('alone there is nobody of the squad to hear', async () => { const w = await radio(); w.mate.state = 'out'; w.me.state = 'live'; w.foe.ai.foe = w.me; w.R.told({ t: 'raid', k: 'charge', n: 1, of: 3 }, w.M, w.me); w.go(20); assert.deepStrictEqual(w.said, ['start']); });
test('the targets one after the other, and the last one opens the way out', async () => {
  const w = await radio(), T = w.M.raid.tasks; w.me.state = 'live'; w.go(8); w.said.length = 0; for (let i = 0; i < 3; i++) { T[i].done = true; w.R.told({ t: 'raid', k: 'done', i }, w.M, w.me); if (i === 2) w.R.told({ t: 'raid', k: 'exit' }, w.M, w.me); w.go(8); } assert.ok(w.said.every((k) => ['next', 'last', 'exit'].includes(k))); assert.strictEqual(w.said.length, 3); assert.strictEqual(w.said[2], 'exit');
});
test('one at a time; the pressing one goes first and a stale one is dropped; the end cuts in', async () => {
  const w = await radio(); w.me.state = 'live'; w.go(1); w.R.say('boom'); w.R.say('down'); w.go(1); assert.deepStrictEqual(w.said, ['start']); w.go(4); assert.deepStrictEqual(w.said, ['start', 'down']); w.go(8); assert.deepStrictEqual(w.said, ['start', 'down']); w.R.say('bomb'); w.go(1); w.M.over = true; w.R.say('won'); w.go(.2); assert.strictEqual(w.said.at(-1), 'won'); assert.ok(w.cut);
});
test('the announcer switch silences it, and a new match starts afresh', async () => {
  const q = await radio({ an: 0 }); q.me.state = 'live'; q.go(10); assert.deepStrictEqual(q.said, []); const w = await radio(); w.me.state = 'live'; w.go(8); w.R.stop(); w.M = { ...w.M }; w.go(8); assert.deepStrictEqual(w.said, ['start', 'start']);
});
test('on the way in: time to get ready, then the drop point, each once', async () => {
  const w = await radio(); w.me.human = true; w.M.raid.ride = { phase: 'come', w: 0 }; w.go(1); assert.deepStrictEqual(w.said, []); w.M.raid.ride.w = 3; w.go(8); assert.deepStrictEqual(w.said, ['gear']); w.R.told({ t: 'raid', k: 'point' }, w.M, w.me); w.go(9); assert.deepStrictEqual(w.said, ['gear', 'point']);
});
test('the announcer of Riftfall: kills in a row, how many are left, the zone, and nothing of the other radio', async () => {
  const w = await radio(); w.M = { over: false, by: new Map(), cars: Array.from({ length: 14 }, (_, i) => ({ id: i, team: i, state: 'live', x: 0, z: 0 })) }; const me = w.M.cars[0]; w.go(1); let i = 1; const out = (mine, run) => { w.M.cars[i++].state = 'out'; w.R.gone(w.M, me, mine, run); }; w.go(5); assert.deepStrictEqual(w.said, []);
  out(true, 1); w.go(3); assert.deepStrictEqual(w.said, ['first']); out(true, 2); w.go(.3); out(true, 3); w.go(4); assert.deepStrictEqual(w.said, ['first', 'double', 'triple']); assert.ok(w.cut);
  out(false); w.go(6); assert.strictEqual(w.said.at(-1), 'ten'); out(false); w.go(6); assert.strictEqual(w.said.length, 4); for (let k = 0; k < 4; k++) out(false); w.go(6); assert.strictEqual(w.said.at(-1), 'five'); while (i < 13) out(false); w.go(6); assert.strictEqual(w.said.at(-1), 'one'); assert.strictEqual(w.said.length, 6);
  w.R.ring({ k: 'soon', i: 2 }, w.M); w.go(6); assert.strictEqual(w.said.length, 6); w.R.ring({ k: 'close', i: 2 }, w.M); w.go(6); w.R.ring({ k: 'soon', i: 5, last: true }, w.M); w.go(6); assert.deepStrictEqual(w.said.slice(6), ['zone', 'final']);
});
test('a task has a word of its own, and alone Command says that the bombs are running', async () => {
  const w = await radio(); w.M.raid.tasks = [{ k: 'rescue' }, { k: 'nest' }, { k: 'charges' }, { k: 'clear' }]; w.me.state = 'live'; w.go(8); w.said.length = 0; w.R.told({ t: 'raid', k: 'map' }, w.M, w.me); w.go(6); for (const i of [0, 1, 2]) { w.M.raid.tasks[i].done = true; w.R.told({ t: 'raid', k: 'done', i }, w.M, w.me); w.go(8); } assert.deepStrictEqual(w.said, ['map', 'freed', 'nest', 'last']); w.mate.state = 'out'; w.M.raid.bombs = [{}]; w.R.told({ t: 'raid', k: 'exit' }, w.M, w.me); w.go(12); assert.ok(w.said.includes('set'));
});
test('Blackout: Command sends us out with the files, counts the last seconds for whoever is still inside, and says when it is gone', async () => {
  const w = await radio(), R = w.M.raid; let inside = true; w.M.t = 0; w.M.w = { deep: { within: () => inside } }; R.tasks = [{ k: 'power' }, { k: 'search', files: true }]; w.me.state = 'live'; w.go(8); w.said.length = 0; const go = (s) => { for (let i = 0; i < s; i++) { w.M.t++; w.go(1); } };
  R.tasks[1].done = R.tasks[0].done = true; for (const e of [{ k: 'done', i: 1 }, { k: 'exit' }, { k: 'siren' }]) w.R.told({ t: 'raid', ...e }, w.M, w.me); R.blast = w.M.t + 50; go(25); assert.deepStrictEqual(w.said, ['grab']); go(10); assert.deepStrictEqual(w.said, ['grab', 'haste']); inside = false; go(15); assert.strictEqual(w.said.at(-1), 'close'); R.blast = w.M.t; w.R.told({ t: 'raid', k: 'cave' }, w.M, w.me); go(6); assert.strictEqual(w.said.at(-1), 'gone');
});
test('Blackout: the squad speaks in the dark and when the power is on, and alone Command takes over', async () => {
  for (const mate of [true, false]) { const w = await radio(), R = w.M.raid; w.M.t = 0; w.M.w = { deep: { within: () => true } }; R.tasks = [{ k: 'power' }, { k: 'search', files: true }]; if (!mate) w.mate.state = 'out'; w.me.state = 'live'; w.go(20); R.tasks[0].done = true; for (const k of ['power', 'done']) w.R.told({ t: 'raid', k, i: 0 }, w.M, w.me); w.go(10); assert.deepStrictEqual(w.said, mate ? ['start', 'dark', 'lights'] : ['start', 'next']); }
});
