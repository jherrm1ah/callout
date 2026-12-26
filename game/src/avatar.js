// Avatars: the picture that stands for you and for every rival, in place of initials. The cards are in shared/avatars.js.
// Some are free, some come with a driver, your level, the career, rewards or a Riftfall rank, and some are in the Market. Exposes window.AVATAR.
(() => {
  const D = window.AVATARDATA; if (!D || !window.DRIVERS || !window.MODES || !window.PICS) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = (() => { try { const s = JSON.parse(load('apex-avatar') || '{}') || {}; return { sel: D.clean(s.sel) || '', got: Array.isArray(s.got) ? s.got.filter((k) => D.clean(k)) : [] }; } catch (e) { return { sel: '', got: [] }; } })(), keep = () => save('apex-avatar', JSON.stringify(st));
  /** The highest Riftfall rank this player has ever had, 0 to 6. */
  const top = () => { try { const r = JSON.parse(load('apex-rift') || '{}') || {}; return RIFTSIM.tier(Math.max(+r.top || 0, +r.pts || 0)).i; } catch (e) { return 0; } };
  const beaten = () => { try { return Math.min(6, Math.max(0, (JSON.parse(load('apex-career') || '{}') || {}).c | 0)); } catch (e) { return 0; } };
  const own = (id) => D.has(id, { drivers: DRIVERS.me.own, got: st.got, level: window.LEVEL ? LEVEL.n : 1, career: beaten(), rank: top() });
  /** The one you show: the one you chose, otherwise the eagle. */
  const mine = () => st.sel && own(st.sel) ? st.sel : 'eagle';
  const css = (id) => { const a = D.of(id) || D.of('eagle'); return `background:#2b2d31 url(${PICS.avatars[a.sheet]}) ${D.place(a)}`; };
  /** A round picture, n pixels wide. more: extra style. */
  const img = (id, n = 32, more = '') => `<span class="ava" style="width:${n}px;height:${n}px;${css(id)};${more}" aria-hidden="true"></span>`;
  /** For a name: a rival's own face, or a steady one for everybody else. known: the avatar a real player chose. */
  const who = (name, known) => D.clean(known) || D.face(name);
  function give(id) { if (!D.of(id) || st.got.includes(id)) return false; st.got.push(id); keep(); return true; }
  const price = (id) => MARKETDATA.AVATARS[id];
  /** Buys one. Returns 0, how much is missing, or -1 when there is nothing to buy. */
  function buy(id) { const p = price(id); if (!p || own(id)) return -1; const lack = p[0] - WALLET.have(p[1]); if (lack > 0) return lack; if (!WALLET.take(p[1], p[0], 'avatar-' + id)) return -1; give(id); return 0; }
  function wear(id) { if (!own(id)) return false; st.sel = id; keep(); if (window.privateMatch && privateMatch.state.ws) privateMatch.hello(); return true; }

  const pg = MODES.page(), sheet = document.createElement('style'); sheet.textContent = `.ava{display:inline-block;flex:none;border-radius:50%;vertical-align:middle}
.avp>div{width:min(820px,calc(100% - 16px));background:#17181a;padding:10px 14px}.avp h2{margin:0;font:italic 900 22px/1 Inter,system-ui,sans-serif}.avp .hd{display:flex;align-items:center;gap:12px;margin-bottom:9px}.avp .hd>div{flex:1;min-width:0;font-size:12px}.avp .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));grid-auto-rows:min-content;gap:8px;align-items:start}
.avp .c{position:relative;inset:auto;display:block;overflow:hidden;height:0;padding:0 0 calc(100% - 4px)!important;box-sizing:content-box;width:calc(100% - 4px);min-height:0!important;border-radius:10px;border:2px solid #ffffff26;color:#fff}.avp .c.on{border-color:#fff}.avp .c b{color:#fff;position:absolute;left:0;right:0;bottom:0;padding:14px 5px 4px;font:800 11px/1.1 Inter,system-ui,sans-serif;background:linear-gradient(#0000,#000d);text-align:center}.avp .c.no{filter:grayscale(.75) brightness(.6)}.avp .c u{position:absolute;left:5px;top:5px;text-decoration:none;font:800 10px Inter,system-ui,sans-serif;background:#fff;color:#121314;border-radius:5px;padding:2px 6px}.avp .c em{position:absolute;right:3px;top:3px;line-height:0}
.avp h3{grid-column:1/-1;margin:8px 0 0;font:italic 900 14px Inter,system-ui,sans-serif}.avp [role=status]{min-height:17px;font-size:12.5px;font-weight:700;margin-top:3px}`; document.head.appendChild(sheet); pg.el.classList.add('avp');
  const CARDS = ['HARLOW', 'COLE', 'BRANDT', 'MERCER', 'ROURKE', 'KANE'], RANKS = () => window.RIFTSIM ? RIFTSIM.RANKS : [], how = (a) => a.kind === 'driver' ? `Comes with ${a.name}, in the Market under Riftborn.` : a.kind === 'level' ? `Yours at level ${a.from}. You are level ${window.LEVEL ? LEVEL.n : 1}.` : a.kind === 'career' ? `Yours when you beat ${CARDS[a.from - 1]} under Rivals, in the Arena.` : a.kind === 'rank' ? `Yours when you reach ${RANKS()[a.from]} in ranked Riftfall.` : a.kind === 'gift' ? `From: ${a.from}.` : '';
  const worth = (id) => MARKETDATA.worth(...price(id));
  function open(note) {
    const now = mine(), group = (t, k) => `<h3>${t}</h3>${D.LIST.filter((a) => k.includes(a.kind)).sort((a, b) => (+a.from || 0) - (+b.from || 0) || a.kind === 'shop' && worth(a.id) - worth(b.id)).map((a) => { const has = own(a.id); return `<button class="c${a.id === now ? ' on' : ''}${has ? '' : ' no'}" data-av="${a.id}" style="${css(a.id)}" aria-label="${esc(a.name)}${a.id === now ? ', yours now' : has ? '' : ', locked'}">${a.id === now ? '<u>Yours now</u>' : ''}${a.kind === 'shop' && !has ? `<u>${WALLET.cost(...price(a.id)).replace(' COINS', '')}</u>` : ''}${a.kind === 'rank' && window.RIFTRANK ? `<em>${RIFTRANK.emblem(a.from, 26)}</em>` : ''}<b>${esc(a.name)}</b></button>`; }).join('')}`, el = pg.el.querySelector('.g'), at = el && pg.el.style.display !== 'none' ? el.parentElement.scrollTop : 0;
    pg.open(`<div class="hd">${img(now, 50, 'border:2px solid #fff')}<div><h2>AVATAR</h2><span role="status" style="display:block">${note || 'Tap one to use it. Friends and rivals see it too.'}</span></div><button data-x>Close</button></div><div class="g">${group('Yours from the start', ['free'])}${group('Your level', ['level'])}${group('Rivals', ['career'])}${group('Rewards', ['gift'])}${group('Riftfall ranks', ['rank'])}${group('In the Market', ['shop'])}${group('Your Riftborn', ['driver'])}</div>`); const e2 = pg.el.querySelector('.g'); if (e2) e2.parentElement.scrollTop = at;
  }
  pg.el.addEventListener('click', (e) => { const b = e.target.closest('[data-av]'); if (!b) return; const a = D.of(b.dataset.av); if (wear(a.id)) { try { VAULT.clunk(); } catch (x) {} gDraw(); open(`${esc(a.name)} is your avatar now.`); } else if (a.kind === 'shop') { pg.shut(); VAULT.open(a.id, 'Avatars'); } else open(how(a)); });
  window.AVATAR = { D, css, img, who, mine, own, give, wear, buy, price, open, get st() { return st; } };
})();
