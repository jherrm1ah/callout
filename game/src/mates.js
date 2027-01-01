// Three friends the game plays itself: they stand in the friends list, come to the lobby when they are invited, stand there in a row with you
// while their car is parked behind (lobby.js), and drive with you in Last Protocol. Their skin is only shown to somebody who has it too;
// everybody else sees the car in its plain paint. Exposes window.MATES {list(), of(id), call(id), send(id), here(), state(id), look(c)}.
(() => {
  if (!window.LOOKS || typeof gDraw !== 'function') return;
  // drv: which driver, hex: the plain paint, hue: the colour under their name.
  const CREW = [
    { id: 'mate-daniel', hue: '#5fb06a', name: 'DANIEL', av: 'gizmo', rank: 2, drv: 'bear', car: 'b8k', skin: 'tiger', hex: 0x3d4650 },
    { id: 'mate-sarah', hue: '#f0c02e', name: 'SARAH', av: 'spark', rank: 1, drv: 'zuri', car: 'razor', skin: 'hotrod', hex: 0xd9dde2 },
    { id: 'mate-michael', hue: '#e2493a', name: 'MICHAEL', av: 'goggles', rank: 3, drv: 'blaze', car: 'grudge', skin: 'nightcamo', hex: 0x8c1f1a },
  ];
  const st = new Map(), of = (id) => CREW.find((c) => c.id === id) || null, has = (c) => !!(c.skin && window.SKINS && SKINS.own(c.skin));
  const look = (c) => LOOKS.clean(Object.assign({ car: c.car, Paint: LOOKS.CUSTOM, hex: c.hex, plate: c.name }, has(c) ? { Skin: c.skin } : {}));

  // ---- coming and going
  const note = () => { if (window.FRIENDS && FRIENDS.redraw) FRIENDS.redraw(); };
  /** Invited: a moment to answer, then they are there. */
  function call(id) { const c = of(id); if (!c || st.has(id)) return false; const s = { c, k: 'asked' }; st.set(id, s); if (window.RIFTFALL && !RIFTFALL.squad) RIFTFALL.pick(4); note(); setTimeout(() => { if (st.get(id) !== s) return; s.k = 'here'; note(); if (garage && typeof gDraw === 'function' && lscr === 'home') gDraw(); }, 900 + Math.random() * 900); return true; }
  function send(id) { const s = st.get(id); if (!s) return; st.delete(id); note(); if (garage && lscr === 'home') gDraw(); }

  const list = () => CREW.map((c) => ({ id: c.id, name: c.name, av: c.av, rank: c.rank, on: true, mate: true, doing: st.has(c.id) && st.get(c.id).k === 'here' ? 'squad' : 'home' }));
  window.MATES = { CREW, list, of, call, send, look, has, state: (id) => (st.get(id) || {}).k || '', here: () => CREW.filter((c) => (st.get(c.id) || {}).k === 'here') };
})();
