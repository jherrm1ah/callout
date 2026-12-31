// The Avatars page of the Vault: a dark stage instead of the garage. The card that was tapped last stands large in the middle under a
// light in the colour of its rarity; all the others are down the right side. Avatars are in avatar.js, banners in banner.js and badge.js.
// Exposes window.CARDPAGE.
(() => {
  const V = window.AVATAR, N = window.BANNER; if (!V || !N) return;
  const F = 'Inter,system-ui,sans-serif', A = 'pointer-events:auto;', GOLD = '#f0c264';
  let face = '', pick = null, msg = '', sure = '', shown = '';
  /** What kind of card it is, in a word, and its colour. */
  const KIND = { free: ['STARTER', '#c3cad6'], level: ['LEVEL', '#58b6ff'], career: ['RIVAL', '#ff5d4f'], gift: ['REWARD', '#5fd39a'], rank: ['RANKED', '#b58cff'], shop: ['COLLECTION', '#8fa3bd'], premium: ['PREMIUM', GOLD], ten: ['TEN STAR', GOLD] };
  const LOCK = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 7h9v7h-9zM5.5 7V4.8a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const css = document.createElement('style'); css.textContent = `.cpt{pointer-events:auto;position:relative;padding:0;overflow:hidden;border:0;border-radius:5px;background:#17191d;color:#fff;box-shadow:inset 0 0 0 1px #ffffff24}.cpt>i{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 1px var(--a),inset 0 -14px 14px -10px var(--a);border-radius:5px}.cpt>i:after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--k)}.cpt.on{outline:2px solid #fff;outline-offset:1px;z-index:1}.cpt u{position:absolute;right:3px;top:3px;display:grid;place-items:center;width:18px;height:18px;border-radius:4px;background:#0b0c0ed0}.cpt em{position:absolute;left:0;top:0;padding:2px 6px;background:#d6201f;color:#fff;font:900 9px/1.3 ${F};letter-spacing:.06em}
.cph{position:relative;overflow:hidden;flex:none;box-shadow:0 0 0 2px var(--k),0 0 0 5px #0a0b0d,0 0 0 6px var(--a),0 14px 44px -6px var(--a)}.cph:after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,#fff0 42%,#ffffff70 50%,#fff0 58%) 160% 0/260% 100% no-repeat;pointer-events:none}.cph.new{animation:cpin .28s cubic-bezier(.2,.9,.3,1)}.cph.new:after{animation:cpsh .75s .12s ease-out}@keyframes cpin{from{transform:scale(.9);opacity:.2}}@keyframes cpsh{to{background-position:-60% 0}}@media (prefers-reduced-motion:reduce){.cph.new,.cph.new:after{animation:none}}`; document.head.appendChild(css);

  const tint = (e, k) => { e.style.setProperty('--k', k); e.style.setProperty('--a', k + '8c'); };
  const nmB = (k) => k === 'ten' ? 'Ten Star' : N.name(k);
  function draw(GU, E, c) {
    const go = () => gDraw(), now = face ? N.now() : V.mine(), at = pick === null || !face && !V.D.of(pick) ? now : pick, won = BADGE.has();
    const kindOf = (k) => face ? k === 'ten' ? 'ten' : N.FREE.includes(k) ? 'free' : 'premium' : V.premium(k) ? 'premium' : V.D.of(k).kind, own = (k) => face ? N.list().includes(k) : V.own(k), [word, tone] = KIND[kindOf(at)], has = own(at);
    // The stage: the garage goes dark, and the light takes the colour of the card.
    const bg = E('div', `position:absolute;inset:0;background:radial-gradient(42% 62% at 40% 46%,${tone}38,#0000 72%),linear-gradient(115deg,#0000 38%,#ffffff08 38.2% 46%,#0000 46.2% 51%,#ffffff06 51.2% 54%,#0000 54.2%),linear-gradient(#0c0d10fa,#08090bfd)`); bg.dataset.stage = ''; GU.insertBefore(bg, GU.firstChild);

    // ---- the one that was tapped
    const W = 'min(312px,38%)', H = E('div', `position:absolute;left:${c.LEFT};right:calc(28px + var(--r) + ${W});top:calc(56px + var(--t));bottom:calc(54px + var(--b));display:flex;flex-direction:${face ? 'column' : 'row'};align-items:${face ? 'flex-start' : 'center'};justify-content:center;gap:${face ? 'min(20px,4vh)' : 'min(24px,2.6vw)'};text-align:left`, null, GU);
    const h = E('div', face ? 'width:min(100%,430px);height:min(124px,30vh);border-radius:4px;isolation:isolate' : 'width:min(168px,40vh,19vw);aspect-ratio:1;border-radius:6px', null, H); h.className = 'cph' + (shown === face + at ? '' : ' new'); shown = face + at; tint(h, tone); h.dataset.hero = at;
    if (face) { // as others see it: with your picture and your name on it
      const dark = at !== 'ten' && N.pale(at); h.innerHTML = at === 'ten' ? BADGE.plate(won) : N.plate(at); if (at === 'ten') { h.querySelector('svg').setAttribute('width', '350'); const b = E('span', 'position:absolute;right:20px;top:50%;transform:translateY(-52%)', null, h); b.innerHTML = BADGE.svg(66, won); }
      const r = E('div', `position:absolute;left:16px;top:0;bottom:0;display:flex;align-items:center;gap:12px;color:${dark ? '#15171c' : '#fff'}`, null, h); E('span', `width:min(60px,17vh);aspect-ratio:1;border-radius:6px;box-shadow:0 0 0 2px #fff,0 4px 12px -2px #0009;${V.css(V.mine())}`, null, r); const t = E('div', 'line-height:1.15', null, r); E('div', `font:900 min(18px,2.4vw)/1.1 ${F}`, load('apex-name') || (window.DRIVERS ? DRIVERS.cur.name.toUpperCase() : 'RIFTBORN'), t); E('div', `font:700 11px ${F};margin-top:4px;opacity:.85`, `LEVEL ${window.LEVEL ? LEVEL.n : 1}`, t);
    } else h.style.cssText += V.css(at);
    const a = face ? null : V.D.of(at), t = E('div', 'min-width:0;flex:0 1 auto;max-width:100%', null, H); E('div', `display:inline-block;padding:3px 9px 3px 8px;background:${tone};color:#0c0d10;font:900 10.5px/1.25 ${F};letter-spacing:.12em;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%)`, a && a.kind === 'level' ? `LEVEL ${a.from}` : word, t);
    E('div', `font:italic 900 min(36px,4.1vw,10vh)/1 ${F};letter-spacing:-.01em;margin:7px 0 0;text-transform:uppercase;text-shadow:0 2px 18px #000`, face ? nmB(at) : a.name, t);
    const say = msg || (at === now || has ? '' : face ? at === 'ten' ? 'Reach ten stars in Police Chase and get away.' : '' : a.kind === 'shop' ? '' : V.how(a)); if (say) E('div', `font:500 12.5px/1.35 ${F};opacity:.9;margin-top:7px;max-width:280px`, say, t).setAttribute('role', 'status');
    const price = has ? null : face ? at === 'ten' ? null : [N.PRICE, 'gems'] : V.price(at);
    if (price) {
      const [p, cur] = price, b = E('button', A + `margin-top:12px;width:auto;min-width:150px;min-height:42px;padding:0 20px;border-radius:0;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);font:italic 900 15px ${F}`, '', t); b.className = 'vbuy r'; b.dataset[face ? 'bbuy' : 'abuy'] = at; if (WALLET.have(cur) < p) b.style.background = '#4a4c54'; b.innerHTML = `${sure === at ? 'TAP AGAIN' : 'BUY'} &nbsp;${c.big(p, cur)}`;
      b.onclick = () => { try { audio(); } catch (e) {} if (cur === 'gems' && WALLET.gems >= p && sure !== at) { sure = at; return go(); } sure = ''; const lack = face ? N.buy(at) : V.buy(at); if (lack < 0) return; if (lack) msg = WALLET.short(lack, cur); else { if (!face) V.wear(at); shown = ''; c.clunk(); } go(); };
    } else if (at === now) E('div', `margin-top:9px;font:800 11.5px ${F};letter-spacing:.1em;color:${tone}`, 'EQUIPPED', t);

    // ---- all of them
    const P0 = E('div', A + `position:absolute;right:calc(12px + var(--r));top:calc(56px + var(--t));bottom:calc(50px + var(--b));width:${W};box-sizing:border-box;display:flex;flex-direction:column`, null, GU), g = E('div', 'display:flex;gap:18px;padding:0 2px 6px;border-bottom:1px solid #ffffff1f', null, P0);
    for (const [k, n] of [['', 'AVATARS'], ['b', 'BANNERS']]) { const b = E('button', A + `position:relative;height:30px;padding:0;border:0;background:none;color:#fff;font:italic 900 14px ${F};letter-spacing:.05em;opacity:${k === face ? 1 : .6}`, n, g); if (k === face) E('i', 'position:absolute;left:0;right:0;bottom:-7px;height:3px;background:#d6201f', null, b); b.dataset.face = k || 'a'; b.setAttribute('aria-pressed', k === face); b.onclick = () => { face = k; pick = null; msg = ''; sure = ''; go(); }; }
    const P = E('div', 'touch-action:pan-y;flex:1 1 0;min-height:0;overflow-y:auto;padding:2px 4px 12px 3px', null, P0); P.dataset.keep = face ? 'Banners' : 'Avatars';
    const L0 = face ? [['Yours', won ? N.list() : [...N.list(), 'ten']], ['Premium', N.shop()]] : V.groups();
    for (const [title, L] of L0) {
      if (!L.length) continue; const ids = L.map((q) => face ? q : q.id), k0 = KIND[title === 'Yours' ? 'free' : kindOf(ids[0])][1], hd = E('div', `display:flex;align-items:center;gap:7px;font:900 11px ${F};letter-spacing:.1em;text-transform:uppercase;margin:12px 0 7px`, null, P); E('i', `width:3px;height:12px;background:${k0}`, null, hd); E('span', '', title, hd); if (!face) E('span', 'opacity:.6;font-weight:700;letter-spacing:0', `${ids.filter(own).length} / ${ids.length}`, hd);
      const G = E('div', `display:grid;grid-template-columns:${face ? '1fr' : 'repeat(4,1fr)'};gap:${face ? 8 : 7}px`, null, P);
      for (const k of ids) {
        const mine = own(k), b = E('button', face ? 'isolation:isolate;height:56px' : `width:100%;aspect-ratio:1;${V.css(k)}`, null, G); b.className = 'cpt' + (k === at ? ' on' : ''); tint(b, KIND[kindOf(k)][1]); if (face) b.innerHTML = k === 'ten' ? BADGE.plate(won) : N.plate(k); b.dataset[face ? 'ban' : 'av'] = k; E('i', '', null, b); if (face && k === 'ten') E('span', 'position:absolute;right:16px;top:7px', null, b).innerHTML = BADGE.svg(36, won);
        if (!mine && kindOf(k) !== 'premium' && kindOf(k) !== 'shop') { b.insertAdjacentHTML('beforeend', '<span style="position:absolute;inset:0;background:#0a0b0d70"></span>'); E('u', '', null, b).innerHTML = LOCK; } if (k === now) { E('em', '', 'ON', b); b.setAttribute('aria-current', 'true'); }
        b.setAttribute('aria-label', (face ? nmB(k) : V.D.of(k).name) + (k === now ? ', yours now' : mine ? '' : price || kindOf(k) === 'premium' || kindOf(k) === 'shop' ? ', for sale' : ', locked'));
        b.onclick = () => { pick = k; msg = ''; sure = ''; if (mine && k !== now) { if (face) N.wear(k); else V.wear(k); c.clunk(); } go(); };
      }
    }
  }
  window.CARDPAGE = { draw, open(id) { face = ''; pick = id || null; msg = ''; sure = ''; }, leave() { pick = null; msg = ''; sure = ''; shown = ''; } };
})();
