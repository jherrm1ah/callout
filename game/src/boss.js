// The boss. Beat each of the five rivals once in a duel and OMEN's card unlocks: one on one, three laps, and OMEN
// rings you first, then again, then again. Quicker than anyone, and the hardest to read (shared/rivals.js).
(() => {
  if (!window.MODES || !window.callout || !window.LOOKS || !window.CARLAB) return;
  const CO = window.callout, FIVE = ['NEONDAY', 'FRACTAL', 'KADA', 'ORBIT', 'VOLT'], NAME = 'OMEN', TOP = 48.5;
  const book = () => { try { return JSON.parse(load('apex-duels') || '{}') || {}; } catch (e) { return {}; } }, left = () => { const b = book(); return FIVE.filter((n) => !(b[n] && b[n].w > 0 || window.CAREER && CAREER.beat(n))); };
  const rec = (() => { try { const r = JSON.parse(load('apex-boss') || '{}'); return { w: r.w | 0, l: r.l | 0 }; } catch (e) { return { w: 0, l: 0 }; } })();
  let calls = 0;
  const DEF = {
    id: 'boss', name: 'Boss: OMEN', laps: 3, duel: true, bots: [0], callAt: 9,
    begin() { const b = ALL[0]; names[0] = NAME; b.car = 'vanta'; LOOKS.dress(b, 'vanta', LOOKS.clean({ car: 'vanta', Paint: 4, Finish: 2, Rims: 0, Calipers: 0, Tint: 2, Glow: 6, plate: NAME })); },
    reset() { calls = 0; bots[0].top = TOP; },
    tick() {
      const S2 = CO.state, b = bots[0], gap = (b.p - prog) * len / N; if (calls < 1 && S2.fired) calls = 1;
      b.gr = S2.fx ? 0 : Math.max(-3, Math.min(8, (-gap - 8) * .09));       // hunts you down when you lead, eases off far ahead: a call can always decide it
      if (calls === 1 && lapN === 2 && S2.first && !S2.active && time - S2.first.at > 14) { calls = 2; CO.fire(1); }
    },
    end() { const b = ALL[0]; delete b.car; b.gr = 0; b.skin = null; reskinBots(); },
    sub: () => `Lap ${Math.min(lapN, LAPS)} of ${LAPS}  ·  OMEN is ${bots[0].p > prog ? 'ahead' : 'behind you'}`,
    pay(won, place) { const first = place === 1 && !rec.w; if (place === 1) rec.w++; else rec.l++; save('apex-boss', JSON.stringify(rec)); setTimeout(() => CO.speak(place === 1 ? 'I did not see that coming. Nobody has done that before.' : 'You were good. You were not good enough.', NAME), 900); DEF.first = first; return place === 1 ? (first ? 10000 : 4000) : 800; },
    result: (place) => ({ title: place === 1 ? (DEF.first ? 'OMEN is beaten' : 'OMEN beaten again') : 'OMEN wins', sub: place === 1 && DEF.first ? 'First win: 10,000 credits. All six rivals have lost to you.' : `You ${rec.w}, OMEN ${rec.l}`, line: place === 1 ? 'I beat OMEN' : 'OMEN got me this time' }),
  };
  MODES.extra.push(() => { const l = left(), open = !l.length; return ['Boss: OMEN', open ? (rec.w ? `You ${rec.w}, OMEN ${rec.l}. Again?` : 'OMEN rings first, lies better and drives harder.') : `Beat ${l.length === 5 ? 'all five rivals' : l.join(', ')} in a duel to unlock.`, open ? '1 VS 1  |  UP TO +10,000' : `${5 - l.length} OF 5 BEATEN`, open ? () => MODES.start(DEF) : null]; });
  window.boss = { start: (map) => !left().length && MODES.start(map == null ? DEF : Object.assign({}, DEF, { map })), left, rec, DEF };
})();
