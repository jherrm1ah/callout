// Which cars the player owns. Complete cars are paid with gems; three are there from the start (prices: shared/market.js).
// A car that is not owned can be looked at in the garage and in the Market, and goes back the moment you leave: it never
// gets onto a track. Whoever played before cars were sold keeps every one of them. Exposes window.CARSHOP.
(() => {
  const M = window.MARKETDATA, KEY = 'apex-cars'; if (!M || !window.WALLET) return;
  const read = () => { try { return JSON.parse(load(KEY) || 'null'); } catch (e) { return null; } }, played = () => (prof && prof.races > 0) || !!load('apex-sel') || !!load('apex-level');
  let list = M.cars(read(), played()), back = '', busy = false; const keep = () => save(KEY, JSON.stringify(list)); keep();
  const own = (id) => list.includes(id), price = (id) => M.CARS[id] || 0;
  const swap = (id) => { if (id === curCar) return; if (window.SKINS) SKINS.look(null); swapCar(id); if (garage && window.GARAGE) GARAGE.stop(); };
  /** Shows a car, without it being chosen. */
  function look(id) { if (busy || id === curCar) return; const b = back || curCar; back = id === b ? '' : b; swap(id); save('apex-sel', b); }
  /** The player's own car comes back. */
  function home() { if (busy || !back) return; busy = true; const b = back; back = ''; try { swap(b); } finally { busy = false; } }
  /** This is the car from now on. */
  function drive(id) { if (!own(id)) return false; back = ''; swap(id); save('apex-sel', id); return true; }
  /** Buys it. -1: nothing to buy, 0: done, else the gems that are missing. */
  function buy(id) { const p = price(id); if (own(id) || !(id in M.CARS) || M.WON[id]) return -1; if (WALLET.gems < p) return p - WALLET.gems; if (!WALLET.take('gems', p, 'car ' + id)) return -1; list = M.cars([...list, id]); keep(); drive(id); return 0; }
  /** A car that was won: it joins the others, and the player stays in the one they have. */
  function add(id) { if (own(id) || !(id in M.CARS)) return; list = M.cars([...list, id]); keep(); }
  const s0 = startRace; startRace = function () { home(); return s0.apply(this, arguments); };
  window.CARSHOP = { own, price, look, home, drive, buy, add, won: (id) => M.WON[id] || 0, get looking() { return !!back; }, get list() { return list.slice(); },
    /** The cars in the order of a shelf: yours first, then the others from cheap to dear. */
    shelf: () => CARS.slice().sort((a, b) => own(b.id) - own(a.id) || price(a.id) - price(b.id)) };
})();
