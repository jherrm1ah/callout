// The guide of a player's first Riftfall matches: what to say, and when. It watches the match as plain facts, says one short thing at a time, the
// most pressing first, and never says again what the player has done once. Exposes window.RIFTGUIDE.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RIFTGUIDE = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LONG = 15, REST = 22, TIMES = 3, NICE = 1.1, KNOWS = 3;       // seconds a tip stays, seconds until the same one again, how often at most, seconds of praise, matches after which nobody needs this
  const car = (s) => s.live && !s.foot, m = (d) => d > 20 ? Math.round(d / 10) * 10 + ' m' : Math.max(1, Math.ceil(d)) + ' m';
  /* on: is this the moment. did: has the player done it, was: the facts of a moment ago. say: title and line; k(name) is the key on a keyboard, or nothing on a phone.
     glow: the button that lights up. aim: the thing in the world that is pointed out. must: stays as long as the moment lasts. long: stays longer than the others. */
  const L = [
    { id: 'zone', must: 1, on: (s) => s.live && s.out > 0, did: (s, was) => was.out > 0 && s.live && s.out <= 0, say: () => ['Get inside the ring', 'You lose health out here'], aim: 'zone' },
    { id: 'foot', must: 1, on: (s) => s.live && s.foot > 0 && s.foot < 14, did: (s, was) => was.foot > 0 && car(s), say: (s, k) => ['Back to your car', s.husk < s.reach ? k('door') ? `Press ${k('door')} to get in` : 'Tap the glowing button to get in' : `${m(s.husk)} away. Time is running out`], glow: (s) => s.husk < s.reach && 'door', aim: 'husk' },
    { id: 'drop', must: 1, on: (s) => s.ride && !s.go, did: (s, was) => was.ride && s.live, say: (s, k) => s.open ? ['Drop now', k('drop') ? `Press ${k('drop')} to leave the carrier` : 'Tap DROP to leave the carrier'] : ['Get ready', 'You can drop as soon as the doors open'], glow: (s) => s.open && 'drop' },
    { id: 'heal', on: (s) => car(s) && s.hp < .6 && s.kits > 0 && !s.heal, did: (s) => car(s) && s.heal, say: (s, k) => ['Heal your car', k('kit') ? `Press ${k('kit')} to use a medkit` : 'Tap the medkit'], glow: () => 'kit' },
    { id: 'fire', on: (s) => s.live && s.lock && s.ammo, did: (s) => s.live && s.lock && s.fire, say: (s, k) => ['Hold to fire', k('fire') ? `Hold ${k('fire')}. Your gun follows the rival in the ring` : 'Your gun follows the rival in the ring'], glow: () => 'fire' },
    { id: 'power', on: (s) => car(s) && s.ready && s.foe < 26, did: (s, was) => was.ready && car(s) && !s.ready, say: (s, k) => ['Use your power', k('skill') ? `Press ${k('skill')} while a rival is close` : 'Best when a rival is close'], glow: () => 'skill' },
    { id: 'crate', long: 45, on: (s) => car(s) && !s.crates && s.box < 1e5, did: (s) => s.crates > 0, say: (s) => ['Open a crate', `${m(s.box)} away. Take what you need`], aim: 'box' },
    { id: 'swap', on: (s) => car(s) && s.two && !s.lock, did: (s) => s.swapped, say: (s, k) => ['Two weapons', k('swap') ? `Press ${k('swap')} to change` : 'Tap the second card to change'], glow: () => 'guns' },
    { id: 'out', on: (s) => car(s) && s.crates > 0 && s.foe > 130 && s.slow && !s.out, did: (s) => s.live && s.foot > 0, say: (s, k) => ['You can get out', k('door') ? `Press ${k('door')}. You have ${s.time} seconds on foot` : `You have ${s.time} seconds on foot`], glow: () => 'door' },
  ];
  const IDS = L.map((q) => q.id);
  /** saved: the ids the player knows already. games: how many matches they have played; whoever had many before there was a guide does not get one. */
  function create(saved, games) {
    const known = new Set(Array.isArray(saved) ? saved.filter((id) => IDS.includes(id)) : games >= KNOWS ? IDS : []), st = {}; let now = null, was = null, nice = 0, told = null; for (const q of L) st[q.id] = { t: 0, n: 0, rest: 0 };
    const knows = (id) => { known.add(id); if (now && now.id === id) now = null; };
    /** One step on. Gives what is to be on the screen: {id, title, text, glow, aim}, the same with `nice` when it was just done, or null. */
    function tick(dt, s, key = () => '') {
      const b = was || s; was = s; for (const q of L) { const e = st[q.id]; e.rest = Math.max(0, e.rest - dt); if (known.has(q.id) || !q.did(s, b)) continue; const shown = now && now.id === q.id; knows(q.id); if (shown) { nice = NICE; told = q.id; } }
      const best = L.find((q) => !known.has(q.id) && !st[q.id].rest && q.on(s)) || null; if (now && !now.on(s)) now = null;
      if (best && best !== now && (!now || L.indexOf(best) < L.indexOf(now))) { now = best; st[now.id].t = 0; st[now.id].n++; }
      if (now) { const e = st[now.id]; e.t += dt; if (!now.must && e.t > (now.long || LONG)) { e.rest = REST; if (e.n >= TIMES) known.add(now.id); now = null; } }
      if (nice > 0) { nice -= dt; if (!(now && now.must)) return { id: told, title: 'Nice', text: '', nice: true, glow: '', aim: '' }; nice = 0; }
      if (!now) return null; const [title, text] = now.say(s, key); return { id: now.id, title, text, glow: now.glow && now.glow(s) || '', aim: now.aim || '' };
    }
    return { tick, stop() { IDS.forEach((id) => known.add(id)); now = null; nice = 0; }, get known() { return [...known]; }, get over() { return known.size === IDS.length && !now && nice <= 0; } };
  }
  return { create, IDS, KNOWS, LONG, REST, TIMES };
});
