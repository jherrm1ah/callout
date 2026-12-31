// The banner behind the player's name: three of the owner's twenty (tools/banners.py), free, drawn at random the first time and
// kept from then on with the account (apex-banner). More are for sale for gems. They are chosen from in the Vault, under Avatars; whoever won the Ten Star badge has
// that banner too (game/src/badge.js). Exposes window.BANNER.
(() => {
  if (!window.PICS || !PICS.banners) return;
  // The plain twenty, then the four sheets of premium ones (tools/banners-premium.py), twenty each: the colour of every one.
  const BASE = ('e6f0fa e3f0e0 fdece2 f0e5f5 feefcf fbeae9 def0ee eae6e2 d8e4f5 e2e9d9 fae9e1 ebe6f1 e7efe7 e0e9f0 faeae8 f7f2d8 d6e3eb fae5d9 deefeb f0e5f2'
    + ' fcf4f6 d5b8ed def0ea fdd4e1 e7c9f3 e8f1f0 fcd3e0 b6b9e7 fcebf0 e2f0ed d2abe2 fce6f0 dff1ed decaf4 fbf7f9 d4e1e9 fbd4e3 d1b6e8 dff0ec edd6ed'
    + ' e11e24 0c75db fae01a 66269d 0aae74 d25d17 0b9296 1f1f1f 24a5e4 132e5c f64297 8ad231 ffa313 4a2bc2 cb1734 00dbee ece5d5 4d596f 2f793c 046cdb'
    + ' faf6f2 4e423e 595b6b fbe1e1 c09e8d 29356d 88644b 543c87 f9f4f0 364a76 363734 376063 b4b6e9 af5240 975a57 315880 927a71 3a4853 fbf7f2 160b3f'
    + ' 97373a bceae8 e5d5a9 be8ef0 f2f5f7 e44e50 cfdbc9 c2c5ca cd5b5d 71bfe0 ebddb5 776ee6 f9f8f8 92e9e6 ea7b6a c4ccd8 4ea8e5 eed594 f24d49 78ddcf').split(' '), N = BASE.length, HAND = 3, SHEET = [PICS.banners, ...(PICS.banners2 || [])], FREE = [...Array(20).keys()], PRICE = 40;
  const NAMES = (`Blue Drift|Green Peak|Coral Sun|Lilac Line|Amber Point|Red Ring|Aqua Loop|Sand Peaks|Blue Scatter|Olive Peak|Coral Orbit|Violet Prism|Teal Turn|Steel Point|Pink Loop|Yellow Sun|Twin Rings|Copper Point|Mint Rise|Purple Grid|`
    + `Rosewater||Cat Nap|Rose Beret|Neon Heart|Clover Captain|Cherry Wink|Moonbraid|Sand Signal|Snow Hood|Dusk Petals|Pink Static|Ink Ribbon|Soft Crown|Ash Cat|Purple Veil|Sweetheart||Cloud Nine|Silver Scope|`
    + `|Frostbound||Night Witch|||Tide Mirror||Pink Wings|Sea Dragon|Rose Crystal|Green Flame||Amethyst|Red Phoenix|Riptide|||||`
    + `White Noise|Front Line|Dead City||Last Ronin|Blue Streak|Dust Runner||Long Walk||Night Patrol|Two Ghosts|Flower Song|Red Mountain|Red Shift|Northern Lights|Stillness|Iron Mule|Fresh Air|Neon Rider|`
    + `Blood Sun|Cold Steel|Shrine Guard|Violet Storm|White Shadow|Red Duel|Morning Watch|Behind the Blade|Red Dusk|Sky Cutter|Gold Halo|Moon Reaper|Crimson Scarf|Jade Stance|Fire Gate|Iron Samurai|Blue Summit|Golden Strike|Red General|Jade Arc`).split('|'), name = (n) => NAMES[n] || '';
  /** Taken out again by the owner, counted from 1 on the premium sheets; their places in the pictures are empty. */
  const OUT = [2, 18, 21, 23, 25, 26, 28, 33, 37, 38, 39, 40, 44, 48, 50].map((n) => n + 19);
  const free = (n) => FREE.includes(n), ok = (n) => Number.isInteger(n) && n >= 0 && n < N && !OUT.includes(n);
  /** {got: the three that were drawn, own: those that were bought, sel: the one in use or 'ten', ten: the Ten Star banner has been put up once} */
  const st = (() => { let s = null; try { s = JSON.parse(load('apex-banner')); } catch (e) {} const only = (L, f) => [...new Set(Array.isArray(L) ? L.filter((n) => ok(n) && f(n)) : [])], got = only(s && s.got, free).slice(0, HAND), own = only(s && s.own, (n) => !free(n)); while (got.length < HAND) { const n = FREE[Math.random() * FREE.length | 0]; if (!got.includes(n)) got.push(n); } return { got, own, sel: s && (s.sel === 'ten' || got.includes(s.sel) || own.includes(s.sel)) ? s.sel : got[0], ten: s && s.ten ? 1 : 0 }; })(), keep = () => save('apex-banner', JSON.stringify(st)); keep();
  /** Is the Ten Star banner up? It goes up by itself when it is won; after that the player chooses. */
  const won = () => !!window.BADGE && BADGE.has(), ten = () => { if (!won()) return false; if (!st.ten) { st.ten = 1; st.sel = 'ten'; keep(); } return st.sel === 'ten'; };
  const mine = () => st.got.includes(st.sel) || st.own.includes(st.sel) ? st.sel : st.got[0], list = () => [...(won() ? ['ten'] : []), ...st.own, ...st.got], shop = () => BASE.map((_, i) => i).filter((i) => ok(i) && !free(i) && !st.own.includes(i)), now = () => ten() ? 'ten' : mine();
  function wear(k) { if (!list().includes(k)) return false; st.sel = k; keep(); return true; }
  /** Buys one for gems. Returns 0, how many are missing, or -1 when there is nothing to buy. */
  function buy(k) { if (!shop().includes(k)) return -1; const lack = PRICE - WALLET.have('gems'); if (lack > 0) return lack; if (!WALLET.take('gems', PRICE, 'banner-' + k)) return -1; st.own.push(k); st.sel = k; keep(); return 0; }
  /** Is dark writing easier to read on it than white? */
  const pale = (i) => { const [r, g, b] = [0, 2, 4].map((k) => { const v = parseInt(BASE[i].substr(k, 2), 16) / 255; return v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), l = .2126 * r + .7152 * g + .0722 * b; return l > .24; };
  /** The picture at the right end, its own colour for the rest. It fills whatever holds it. */
  const plate = (i) => `<span aria-hidden="true" style="position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:7px;background:#${BASE[i]};box-shadow:0 1px 5px #0007"><i style="position:absolute;right:0;top:0;bottom:0;aspect-ratio:3;background:url(${SHEET[i / 20 | 0]}) ${i % 4 * 100 / 3}% ${(i % 20 >> 2) * 25}%/400% 500%;-webkit-mask:linear-gradient(90deg,#0000,#000 35%);mask:linear-gradient(90deg,#0000,#000 35%)"></i></span>`;
  const g0 = gDraw; gDraw = function () {
    const r = g0.apply(this, arguments), p = document.getElementById('pfp'); if (!p || ten()) return r;
    // A slim dark plate: the picture square at the left, the player's banner behind a slanted cut at the right, the level along the bottom edge.
    const q = p.parentElement, t = p.nextElementSibling, n = mine(), lv = window.LEVEL ? LEVEL.n : 0; q.id = 'nmp';
    q.insertAdjacentHTML('afterbegin', `<span class="np" aria-hidden="true"><i style="background:linear-gradient(90deg,#17191dd9,#17191d59 55%,#17191d26),url(${SHEET[n / 20 | 0]}) ${n % 4 * 100 / 3}% ${(n % 20 >> 2) * 25}%/400% 500%,#${BASE[n]}"></i><u></u></span>`); if (lv) p.innerHTML = `<em>${lv}</em>`;
    if (t && t.children[1]) t.children[1].textContent = `${prof.races} RACES  ·  ${prof.wins} WINS${window.REP ? '  ·  REP ' + REP.v : ''}`; if (t && t.children[2]) t.children[2].className = 'lv'; return r;
  };
  const css = document.createElement('style'); css.textContent = `#nmp{position:relative;isolation:isolate;gap:10px!important;height:42px;margin:0 0 0 -4px;padding:0 128px 0 0;color:#fff}#nmp .np{position:absolute;inset:0;z-index:-1;overflow:hidden;clip-path:polygon(0 0,100% 0,calc(100% - 15px) 100%,0 100%);background:linear-gradient(90deg,#17191df5,#22252bf5)}#nmp .np i{position:absolute;right:0;top:0;bottom:0;width:126px;clip-path:polygon(34px 0,100% 0,100% 100%,18px 100%)}#nmp .np u{position:absolute;right:93px;top:0;bottom:0;width:17px;transform:skewX(-20.5deg);background:linear-gradient(90deg,#D94A38 0 5px,#0000 5px 8px,#a8adb5 8px 10px,#0000 10px 13px,#D94A38 13px)}
#nmp #pfp{flex:0 0 auto;width:42px!important;height:42px!important;border-radius:0!important;border:0!important;box-shadow:2px 0 0 #a8adb5;position:relative}#nmp #pfp em{position:absolute;right:0;bottom:0;min-width:15px;padding:1px 3px;box-sizing:border-box;background:#17191de6;color:#fff;font:italic 900 11px/13px Inter,system-ui,sans-serif;text-align:center}#nmp>div>div:first-child{font:800 15px/1.1 Inter,system-ui,sans-serif!important;white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis}#nmp>div>div:nth-child(2){font:600 9.5px/1.2 Inter,system-ui,sans-serif!important;opacity:.8!important;margin-top:3px;white-space:pre}#nmp .lv{position:absolute;left:44px;right:15px;bottom:0;margin:0!important;border-radius:0!important;height:2px!important}`; document.head.appendChild(css);
  window.BANNER = { N, FREE, PRICE, name, st, shop, buy, pale, mine, now, list, wear, ten, plate };
})();
