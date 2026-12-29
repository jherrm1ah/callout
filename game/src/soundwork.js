// Works out the game's own sounds on a thread of their own, so that the picture never waits for one: a single gunshot
// takes a phone a tenth of a second, a wave of the sea much longer.
// A workshop is a function that needs nothing from outside itself and gives {make(kind, rate) -> Float32Array}.
// Exposes window.SOUNDWORK {add(name, workshop), ask(name, kind, rate, done(samples or null)), busy}.
(() => {
  const shops = new Map(), waiting = new Map(), line = []; let worker = null, dead = typeof Worker === 'undefined' || typeof Blob === 'undefined' || !window.URL || !URL.createObjectURL, n = 0, slow = false;
  /** Runs inside the thread. */
  const inside = () => { const shops = {}; onmessage = (e) => { const [id, name, a, b] = e.data; if (id === 0) { shops[name] = (0, eval)('(' + a + ')')(); return; } let d = null; try { d = shops[name].make(a, b); } catch (x) {} if (d) postMessage([id, d], [d.buffer]); else postMessage([id, null]); }; };
  function thread() {
    if (worker || dead) return worker;
    try { const u = URL.createObjectURL(new Blob(['(' + inside + ')()'], { type: 'text/javascript' })); worker = new Worker(u); worker.onmessage = (e) => { const w = waiting.get(e.data[0]); waiting.delete(e.data[0]); if (w) w.done(e.data[1]); }; worker.onerror = () => lost(); for (const [k, f] of shops) worker.postMessage([0, k, String(f)]); } catch (e) { lost(); }
    return worker;
  }
  /** No thread to be had here: one sound after another, with room to breathe between them. */
  function lost() { dead = true; try { if (worker) worker.terminate(); } catch (e) {} worker = null; for (const w of waiting.values()) line.push(w); waiting.clear(); crawl(); }
  const here = new Map(), local = (k) => here.get(k) || here.set(k, shops.get(k)()).get(k);
  function crawl() { if (slow || !line.length) return; slow = true; setTimeout(() => { slow = false; const w = line.shift(); let d = null; try { d = local(w.name).make(w.kind, w.rate); } catch (e) {} w.done(d); crawl(); }, 60); }
  function add(name, f) { shops.set(name, f); if (worker) worker.postMessage([0, name, String(f)]); }
  function ask(name, kind, rate, done) { const w = { name, kind, rate, done }, t = thread(); if (!t) { line.push(w); return crawl(); } waiting.set(++n, w); t.postMessage([n, name, kind, rate]); }
  window.SOUNDWORK = { add, ask, get busy() { return waiting.size + line.length; }, get threaded() { return !!worker; } };
})();
