// Rewards. A reward is {coins}, {gems}, {skin}, {gun}, {skill}, {racer}, {av} (an avatar card), {suit} (one of the player's own race suits) or {mythic} or {car}: this is the one place that hands them
// over, names them and draws them, for the season, the offers and the daily spin. Exposes window.GIFT.
(() => {
  if (!window.WALLET || !window.MARKETDATA || !window.SKINS || !window.ARMS || !window.MYTHIC || !window.DRIVERS || !window.VAULT || !window.SUITS || !window.CARSHOP) return;
  const M = window.MARKETDATA, W = window.WALLET, me = () => DRIVERS.me, KIND = { car: 'Car', av: 'Avatar', suit: 'Race suit', skin: 'Skin', gun: 'Weapon', skill: 'Skill', racer: 'Riftborn' }, kind = (r) => ['car', 'av', 'suit', 'skin', 'gun', 'skill', 'racer'].find((k) => r[k]);
  const has = (r) => r.car ? CARSHOP.own(r.car) : r.suit ? SUITS.own(SUITS.nth(r.suit).id) : r.av ? AVATAR.st.got.includes(r.av) : r.skin ? SKINS.own(r.skin) : r.gun ? ARMS.own(r.gun) : r.skill ? ARMS.own(r.skill) : r.racer ? me().own.includes(r.racer) : false;
  const name = (r) => r.coins ? `${r.coins.toLocaleString()} coins` : r.gems ? `${r.gems} gems` : r.mythic ? (r.mythic > 1 ? `${r.mythic} Mythic cores` : 'Mythic core') : r.car ? CN[r.car] : r.suit ? `${SUITS.nth(r.suit).name} suit` : r.av ? `${AVATARDATA.of(r.av).name} avatar` : r.skin === 1 ? 'A skin' : r.skin ? SKINS.of(r.skin).name : r.racer ? DRIVERS.of(r.racer).name : VAULT.name(r.gun || r.skill);
  const value = (r) => r.coins ? r.coins : r.car ? M.worth(M.CARS[r.car], 'gems') : r.skin ? SKINS.of(r.skin).price ? M.worth(SKINS.of(r.skin).price, SKINS.of(r.skin).cur) : M.INSTEAD.skin : r.racer ? M.worth(DRIVERS.of(r.racer).price, DRIVERS.of(r.racer).cur) : r.gun || r.skill ? M.worth(ARMS.price(r.gun || r.skill), ARMS.cur(r.gun || r.skill)) : 0;
  /** Hands it over and says what it was. once: given a single time under this name, null after that. Something already owned becomes coins. */
  function give(r, why, once) {
    if (once && W.st.once.includes(once)) return null; const k = kind(r);
    if (r.coins || r.gems) { W.give(r.gems ? 'gems' : 'coins', r.gems || r.coins, why, once); return `+${name(r)}`; }
    if (r.mythic) { W.give('coins', 0, why, once); MYTHIC.cores(r.mythic); return name(r); }
    if (has(r)) { W.give('coins', M.INSTEAD[k], why, once); return `+${M.INSTEAD[k]} coins (you had ${name(r)})`; }
    W.give('coins', 0, why, once); if (r.car) { CARSHOP.add(r.car); return `${name(r)}, in your Vault`; } if (r.av) { AVATAR.give(r.av); return name(r); } if (r.suit) { SUITS.give(SUITS.nth(r.suit).id); return `${name(r)}, in Riftborn`; } if (r.skin) SKINS.add(r.skin); else if (r.racer) { me().own.push(r.racer); DRIVERS.save(); } else ARMS.add(r.gun || r.skill); return `${name(r)}, in your Vault`;
  }
  const CORE = (n) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true"><path d="M12 1.500 21 6.700v10.600L12 22.500 3 17.300V6.700z" fill="#3a2a08" stroke="#ffcf5a" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 5.500l1.700 4.200 4.300 2.300-4.300 2.300L12 18.500l-1.700-4.200L6 12l4.300-2.300z" fill="#ffcf5a"/></svg>`;
  const big = (svg, n) => svg.replace(/width="13" height="13"/, `width="${n}" height="${n}"`);
  /** Its picture, to lie at the top of a box that is as wide as you like. */
  function pic(r, n = 30) {
    const mid = (h) => `<div style="position:absolute;left:0;right:0;top:12%;text-align:center;line-height:0">${h}</div>`;
    if (r.coins) return mid(`<span style="color:#ffd77a">${big(W.COIN, n)}</span>`); if (r.gems) return mid(big(W.GEM, n)); if (r.mythic) return mid(CORE(n + 6));
    if (r.car) return `<div style="position:absolute;left:0;right:0;top:0;aspect-ratio:48/25;background:${VAULT.carPic(r.car)}"></div>`;
    if (r.suit) return `<div style="position:absolute;left:0;right:0;top:0;aspect-ratio:100/72;overflow:hidden">${SUITS.top(SUITS.nth(r.suit).id)}</div>`;
    if (r.av) return `<div style="position:absolute;left:50%;top:5px;width:${Math.round(n * 1.4)}px;aspect-ratio:1;transform:translateX(-50%);border-radius:9px;${AVATAR.css(r.av)}"></div>`;
    if (r.skin === 1) return mid('<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M3 15l2-5 4-2h6l4 3 2 1v3zM7 16.500a1.800 1.800 0 1 0 0-.1M17 16.500a1.800 1.800 0 1 0 0-.1" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/></svg>');
    if (r.skin) return VAULT.pic(r.skin); if (r.gun) return `<div style="position:absolute;left:0;right:0;top:0;aspect-ratio:48/25;background:${VAULT.gunPic(r.gun)}"></div>`;
    if (r.skill) return mid(VAULT.icon(r.skill, n + 4)); const f = window.LOCKER && LOCKER.FACES[r.racer]; return f ? `<div style="position:absolute;inset:0;background:url(${f}) center 18%/72% auto no-repeat"></div>` : '';
  }
  window.GIFT = { give, name, pic, has, value, kind: (r) => KIND[kind(r)] || '', CORE };
})();
