// Rivals remember. What they say about it is in shared/rivals.js (memoryLine); here it changes how they drive:
// every bluff you caught this week makes that rival a little faster against you, and they say so on the grid.
(() => {
  const RV = window.CALLOUT_RIVALS; if (!RV || !RV.heat || !window.callout || !window.MODES) return;
  const STEP = .55, alone = () => !(window.privateMatch && privateMatch.state.active) && !(window.arena && arena.on);
  let told = 0;
  const reset0 = reset; reset = function () {
    const r = reset0.apply(this, arguments);
    ALL.forEach((b, i) => { b.gr = alone() && !b.net && bots.includes(b) && !(MODES.on && MODES.on.id === 'first') ? STEP * RV.heat(names[i], callout.state.hist) : 0; });
    told = 0; return r;
  };
  const race0 = race; race = function () {
    const r = race0.apply(this, arguments);
    if (!told && count <= 0 && time > 3 && !done) {
      told = 1; const i = bots.reduce((a, b, k) => (b.gr || 0) > (a < 0 ? 0 : bots[a].gr) ? k : a, -1);
      if (i >= 0 && !(MODES.on && MODES.on.quiet)) MODES.say(`${names[i]} is after you`, ['', 'You caught them bluffing', 'You caught them bluffing twice', 'You keep catching them bluffing'][Math.round(bots[i].gr / STEP)], '#ff7a6a', 2600);
    }
    return r;
  };
})();
