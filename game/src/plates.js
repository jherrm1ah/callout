// Slanted plates: the row of pages at the bottom with its big start button, the cards of the Arena, and the cards of Missions.
// Every plate is leaned over, and what is on it is leaned back, so that words and pictures stand straight. Exposes window.PLATES {arena(GU, own, fresh)}.
(() => {
  if (typeof GU === 'undefined' || !window.MODES) return;
  const css = document.createElement('style'); css.textContent = `
#gu [data-nav]{align-items:flex-end!important;gap:7px!important;height:calc(70px + var(--b0,0px))!important;padding:0 calc(18px + var(--r)) calc(8px + var(--b0,0px)) calc(16px + var(--l))!important}
#gu .nvb{flex:1 1 auto;min-width:0!important;height:48px!important;padding:0 6px!important;border:0!important;opacity:1!important;color:#d5d9df!important;text-align:center;isolation:isolate;overflow:visible}
#gu .nvb::before,#gu .cta::before{content:"";position:absolute;inset:0;z-index:-1;transform:skewX(-14deg);border-radius:6px;border:1px solid #a8adb566;background:linear-gradient(180deg,#24272dee,#15171bee);box-shadow:inset 0 1px 0 #ffffff14,0 6px 14px -8px #000}
#gu .nvon{color:#fff!important}#gu .nvon::before{border-color:#d3d7dd;background:linear-gradient(180deg,#5a5f68,#30343b);box-shadow:inset 0 1px 0 #ffffff38,0 0 16px -4px rgba(217,74,56,.9)}
#gu .nvb::after{content:"";position:absolute;left:50%;right:auto;bottom:7px;width:16px;height:2px;margin-left:-11px;border-radius:0;background:#a8adb566;box-shadow:none;transform:skewX(-14deg)}#gu .nvon::after{width:34px;height:3px;margin-left:-20px;background:#D94A38;box-shadow:0 0 8px #D94A38}
#gu .nvb i{position:absolute!important;right:-1px;top:-7px;margin:0!important;box-shadow:0 0 0 2px #17191d}
#gu .cta{flex:0 0 auto;width:min(256px,30%)!important;height:62px!important;margin-left:8px!important;font-size:min(25px,2.9vw)!important;background:none!important;clip-path:none!important;isolation:isolate;color:#fff}
#gu .cta::before{border:2px solid #c3c8cf;border-radius:7px;background:linear-gradient(180deg,#33373e,#17191d 48%,#0f1114);box-shadow:inset 0 1px 0 #ffffff33,inset 0 -16px 22px -16px rgba(217,74,56,.9),0 0 22px -6px rgba(217,74,56,.85)}#gu .cta::after{inset:2px;transform:skewX(-14deg);border-radius:5px;clip-path:none;opacity:.55}
#par{position:absolute;left:calc(16px + var(--l));right:calc(14px + var(--r));top:calc(55px + var(--t));height:36px;display:flex;align-items:center;gap:7px;pointer-events:auto}#par>b{font:italic 900 24px/1 Inter,system-ui,sans-serif;margin-right:9px}#par button{min-height:34px;margin:0;white-space:nowrap;font-weight:800!important}#par u{flex:1}
#pac{position:absolute;left:0;right:0;top:calc(98px + var(--t));bottom:calc(60px + var(--b));display:flex;gap:9px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;pointer-events:auto;padding:4px calc(34px + var(--r)) 0 calc(34px + var(--l));scrollbar-width:none}#pac::-webkit-scrollbar{display:none}
.pc{position:relative;flex:0 0 clamp(168px,24vw,270px);height:100%;max-height:430px;cursor:pointer;color:#fff;text-align:center}.pc>div{position:absolute;inset:0 0 17px;transform:skewX(-9deg);overflow:hidden;border-radius:8px;background:#17191d;box-shadow:0 12px 26px -14px #000}.pc>div>i{position:absolute;inset:0 -40px;transform:skewX(9deg);background-size:cover;background-position:62% 50%;filter:brightness(.92)}
.pc>div::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #a8adb573;background:linear-gradient(180deg,#0e0f12e8,#0e0f128f 30%,#0e0f1200 52% 72%,#0e0f12b0)}.pc.on>div::after{box-shadow:inset 0 0 0 2px #dfe3e8,inset 0 0 26px -6px rgba(217,74,56,.9)}.pc.lk>div>i{filter:grayscale(.8) brightness(.5)}
.pc h4{position:absolute;left:10px;right:-6px;top:13px;margin:0;font:italic 900 min(21px,2.4vw)/1.02 Inter,system-ui,sans-serif;text-shadow:0 2px 8px #000}.pc h4::after{content:"";display:block;width:26px;height:2px;margin:6px auto 0;background:#D94A38}.pc small{display:block;margin-top:6px;font:700 10.5px/1.3 Inter,system-ui,sans-serif;font-style:normal;color:#d5d9df;padding:0 12px}
#gu .pc button{position:absolute;left:50%;bottom:0;width:66%;height:40px;margin:0 0 0 calc(-33% - 12px);padding:0;border:0;background:none;color:#fff;font:italic 900 16px Inter,system-ui,sans-serif;letter-spacing:.04em;isolation:isolate}.pc button::before{content:"";position:absolute;inset:0;z-index:-1;transform:skewX(-14deg);border-radius:5px;border:1px solid #a8adb5;background:linear-gradient(180deg,#33373e,#17191d 50%,#0f1114);box-shadow:0 6px 14px -6px #000}.pc.on button::before{border:2px solid #dfe3e8}
#mis .row{gap:0;padding:0 14px}#mis .mc{overflow:visible;background:none!important;border:0!important;box-shadow:none!important;padding:0 5px}#mis .mc::before{content:"";position:absolute;inset:0 5px;transform:skewX(-6deg);border-radius:7px;background:#17191d;box-shadow:inset 0 0 0 1px #a8adb573,0 12px 26px -14px #000}
#mis .mc .pw{position:absolute;inset:1px 6px;transform:skewX(-6deg);overflow:hidden;border-radius:6px}#mis .mc .pw .pic{inset:0 -22px 34%;transform:skewX(6deg)}#mis .mc .tx{padding:10px 21px 12px 15px}#mis .mc .ft span{white-space:nowrap}#mis .mc.wk .ft{font-size:min(12px,1.5vw);gap:4px}
@media (max-width:760px){#par{gap:5px}#par button{padding:6px 9px!important;font-size:11px!important}#par>b{font-size:20px;margin-right:4px}#gu [data-nav]{gap:6px!important}}`; document.head.appendChild(css);

  /** The Arena: what can be played, as a row of tall pictures. The one DEPLOY starts has the bright edge. */
  function arena(GU, own, fresh) {
    const el = (t, p, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; p.appendChild(e); return e; }, box = (id) => { const d = el('div', GU); d.id = id; return d; }, B = 'border:1px solid #fff4;background:#121314cc;border-radius:4px;color:#fff;padding:6px 14px;font-size:12px;';
    const H = box('par'), tab = (n, on, f) => { const b = el('button', H, n); b.style.cssText = B; if (on) b.dataset.tab = 'on'; b.onclick = f; return b; }; el('b', H, 'ARENA');
    for (const n in MODES.groups) tab(n, n === evTab, () => { evTab = n; gDraw(); }); tab('Play with a Friend', false, () => privateMatch.open()); if (window.EVENTS) tab(EVENTS.now.e.name, false, () => EVENTS.open());
    el('u', H); for (const [w, v, k] of [['Time', TM[tm], tb], ['Weather', WX[wx].n, wb]]) { const b = tab(v, false, () => { k.click(); ui(); gDraw(); }); b.setAttribute('aria-label', `${w}: ${v}`); b.title = w; }
    const R = box('pac'); if (fresh) R.className = 'stag'; const now = window.DEPLOY ? DEPLOY.mode : '';
    for (const [n, d, tags, f] of MODES.cards(own, evTab)) {
      const c = el('div', R, null, 'pc' + (n === now ? ' on' : '') + (f ? '' : ' lk')), pic = window.PICS && PICS.modes && PICS.modes[n]; c.dataset.mode = n; const i = el('i', el('div', c)); if (pic) i.style.backgroundImage = `url(${pic})`;
      const t = el('h4', c, n.toUpperCase()), say = d || (tags || '').split(/\s*\|\s*/).join('  ·  '); if (say) el('small', t, say);
      const b = el('button', c, f ? 'START' : 'LOCKED'); b.setAttribute('aria-label', `${f ? 'Start' : 'Locked'}: ${n}`); if (f) c.onclick = f; else b.disabled = true;
    }
  }
  window.PLATES = { arena };
})();
