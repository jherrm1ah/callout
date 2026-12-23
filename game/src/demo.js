// The link for judges and friends in a hurry: /?demo. No garage and nothing to learn first. One tap, which is also what
// lets a browser play sound, then a one-lap race whose rival rings about ten seconds after the lights go out.
(() => {
  if (!window.MODES || !MODES.FIRST || !/[?&]demo\b/.test(location.search)) return;
  const CO = window.callout, real = () => CO.mode() === 'phone', css = document.createElement('style');
  css.textContent = `#demo{position:absolute;inset:0;z-index:97;display:flex;flex-direction:column;justify-content:flex-end;box-sizing:border-box;padding:0 calc(34px + var(--r,0px)) calc(26px + var(--b)) calc(34px + var(--l));background:linear-gradient(#0a0b0c00 18%,#0a0b0cd8 62%,#0a0b0cf5);cursor:pointer;transition:opacity .3s}
#demo h2{margin:0;font-size:clamp(30px,6.4vw,58px);line-height:.98;font-weight:900;font-style:italic;letter-spacing:-.5px;max-width:15em;text-align:left}#demo h2 em{color:#ff5348}#demo p{margin:10px 0 16px;font-size:clamp(13px,1.7vw,17px);font-weight:500;line-height:1.4;max-width:40em;opacity:.88;text-align:left}
#demo .go{align-self:flex-start;padding:15px 34px;border-radius:12px;border:0;background:#fff;color:#121314;font:900 italic 21px Inter,system-ui,sans-serif;animation:demo-p 1.3s ease-in-out infinite}#demo.off{opacity:0;pointer-events:none}@keyframes demo-p{50%{box-shadow:0 0 0 10px #ffffff2e}}`; document.head.appendChild(css);
  const keys = () => touch ? 'Hold GAS, steer with « and », tap NITRO on the straights.' : 'W A S D to drive, Shift for nitro, 1 or 2 to answer the call.';
  let tip = 0; const TIPS = () => touch ? [[.5, 'Hold GAS to go', 'Steer with « and »'], [5.5, 'Tap NITRO on the straights', '']] : [[.5, 'Hold W to go', 'Steer with A and D'], [5.5, 'Hold Shift for nitro', '']];
  const last = () => CO.state.hist[CO.state.hist.length - 1];
  const SAID = { busted: (n) => `${n} was bluffing and you called it.`, duel: (n) => `You told ${n} to bring it.`, burned: (n) => `${n} was telling the truth. You called it a bluff.`, fooled: (n) => `${n} was bluffing and you believed it.` };
  let t0 = 0;
  const DEMO = Object.assign({}, MODES.FIRST, {
    id: 'demo', name: 'Demo Race', callAt: 9,
    reset() { tip = 0; t0 = Date.now(); },
    tick() {
      const T = TIPS()[tip]; if (T && time > T[0]) { tip++; MODES.say(T[1], T[2], '#fff', 2800); }
      const b = bots[0], gap = (b.p - prog) * len / N; b.gr = Math.max(-12, Math.min(15, -gap * .16));          // always in sight, so the call is about a car you can see
    },
    sub: () => 'One lap against HARLOW. Listen for the phone.',
    result(place) {
      const c = last(), said = c && c.at >= t0 && SAID[c.outcome] ? SAID[c.outcome](c.rival) + ' ' : '';
      return { title: place === 1 ? 'You beat HARLOW' : 'HARLOW got there first', sub: said + (real() ? 'That call was your real phone.' : CO.state.server === 'twilio' ? 'Rivals can ring your real phone too: Settings, Rival calls.' : ''),
        buttons: [['See the whole game', () => { const g = [...document.querySelectorAll('#rs .bt button')].find((b) => b.textContent === 'Garage'); if (g) g.click(); }]] };
    },
  });
  const el = document.createElement('div'); el.id = 'demo'; el.className = 'keep'; el.innerHTML = `<h2>Your rival is about to <em>call you.</em></h2><p>Mid-race the phone rings. They will tell you something. Decide if it is a bluff, and be right. ${CO.esc(keys())}</p><button class="go">Tap to race</button>`;
  $('stage').appendChild(el); const seen = GU.style.visibility; GU.style.visibility = 'hidden';
  function go(e) { e.stopPropagation(); e.preventDefault(); if (el.className.includes('off')) return; if ($('go').disabled || !garage) return; CO.hangUp(); if (!MODES.start(DEMO)) return; GU.style.visibility = seen; el.classList.add('off'); setTimeout(() => el.remove(), 350); removeEventListener('keydown', key, true); }
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); else e.stopPropagation(); };
  el.onclick = go; for (const k of ['pointerdown', 'pointerup', 'touchstart']) el.addEventListener(k, (e) => e.stopPropagation(), { passive: true }); addEventListener('keydown', key, true);
  window.DEMO = DEMO;
})();
