// The Ten Star badge: for whoever took a Police Chase to ten stars and still got away. It is kept with the chase's own record (apex-chase),
// so it stays with the account. Won, it is a banner behind the player's name with the medal on it, on Home and in the Vault; the
// Missions page shows the medal. Exposes window.BADGE.
(() => {
  if (!window.police || !window.MODES) return;
  const st = police.st, star = (x, y, r, k = .42) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ');
  let n = 0;
  /** The medal, w pixels wide: a car on its way out from under the searchlights. on: won, otherwise as a dark shape. */
  function svg(w, on = has()) {
    const id = 'bdg' + n++, both = (d) => `<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 100 0)"/>`;
    return `<svg width="${w}" height="${Math.round(w * 1.16)}" viewBox="0 0 100 116" aria-hidden="true" style="flex:none;display:block;${on ? 'filter:drop-shadow(0 1px 3px #000a)' : 'filter:grayscale(1) brightness(.5)'}"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".35" stop-color="#e3ae42"/><stop offset=".6" stop-color="#94621a"/><stop offset=".8" stop-color="#f4cb66"/><stop offset="1" stop-color="#a8701c"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c0508"/><stop offset=".55" stop-color="#6d0d12"/><stop offset="1" stop-color="#c81e20"/></linearGradient><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffb59c"/></linearGradient><linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9c4" stop-opacity=".75"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></linearGradient><clipPath id="${id}e"><path d="M50 9 91 50 50 91 9 50Z"/></clipPath></defs>
<g fill="url(#${id}a)" stroke="#3b2306" stroke-width=".8" stroke-linejoin="round">${both('M2 47 10 55 10 63 46 99 46 107 5 66Z')}${both('M9 74 14 77 40 103 40 109 13 82Z')}<path d="M50 96 58 104 50 114 42 104Z"/></g>
<path d="M50 1 99 50 50 99 1 50Z" fill="url(#${id}a)" stroke="#3b2306" stroke-width=".8"/><path d="M50 7.500 92.500 50 50 92.500 7.500 50Z" fill="url(#${id}b)" stroke="#2a0406" stroke-width="1.600"/>
<g clip-path="url(#${id}e)"><path d="M33 26 9 78 44 78ZM67 26 91 78 56 78Z" fill="url(#${id}d)"/><path d="M8 30H92M8 35H92M8 40H92M8 45H92M8 50H92M8 55H92M8 60H92M8 65H92M8 70H92M8 75H92" stroke="#000" stroke-opacity=".16"/></g>
<g fill="url(#${id}c)"><path d="M37 45Q39 37.500 42.500 36.500 50 35.200 57.500 36.500 61 37.500 63 45L70 49Q74.500 51.500 75 56L75.500 64Q75.500 66 73.500 66H72V70.500Q72 72 70.500 72H64.500Q63 72 63 70.500V66.500H37V70.500Q37 72 35.500 72H29.500Q28 72 28 70.500V66H26.500Q24.500 66 24.500 64L25 56Q25.500 51.500 30 49Z"/><path d="M27 44.500Q27.500 42.500 31 42.500 34 42.700 34.500 44.500L33.500 46.500H29ZM73 44.500Q72.500 42.500 69 42.500 66 42.700 65.500 44.500L66.500 46.500H71Z"/></g>
<g fill="#4a090d"><path d="M40.500 45Q42 40 44 39.300 50 38.300 56 39.300 58 40 59.500 45Q50 43.500 40.500 45Z"/><path d="M28 53.500 40 57 38.500 59.500 29 58ZM72 53.500 60 57 61.500 59.500 71 58Z"/><path d="M41 61H59L61.500 65H38.500Z"/><path d="M44 47.500 42 55M56 47.500 58 55" stroke="#4a090d" stroke-width="1.100"/></g>
<text x="50" y="30" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-style="italic" font-size="15" fill="url(#${id}c)">10</text>
<g fill="#fff0b8" stroke="#4a2a05" stroke-width="1" stroke-linejoin="round"><polygon points="${star(37, 84, 7.200, .45)}"/><polygon points="${star(63, 84, 7.200, .45)}"/><polygon points="${star(50, 93, 8.200, .45)}"/></g></svg>`;
  }
  /** The plate behind the name: dark steel, red slashes, a cut corner. It fills whatever holds it. */
  const plate = (on = true) => `<span aria-hidden="true" style="position:absolute;inset:0;z-index:-1;overflow:hidden;clip-path:polygon(0 0,100% 0,100% calc(100% - 13px),calc(100% - 13px) 100%,0 100%);background:linear-gradient(180deg,#1b2028,#0d1014);${on ? '' : 'filter:grayscale(1) brightness(.75)'}"><svg width="138" height="100%" viewBox="52 0 138 50" preserveAspectRatio="xMaxYMid slice" style="position:absolute;right:0;top:0"><path d="M52 50 102 0H112L62 50Z" fill="#c3222b"/><path d="M72 50 122 0H156L106 50Z" fill="#7d1219"/><path d="M116 50 166 0H190V50Z" fill="#c3222b"/><path d="M116 50 166 0H171L121 50Z" fill="#ff5a4d"/><path d="M0 14H60M14 19H52" stroke="#ffffff1c"/></svg><i style="position:absolute;left:0;top:0;bottom:0;width:3px;background:#e3ae42"></i><i style="position:absolute;left:0;right:13px;bottom:0;height:2px;background:linear-gradient(90deg,#e3ae42,#ffe9a8 60%,#e3ae42)"></i></span>`;
  const has = () => st.tens > 0, when = () => st.tenAt ? new Date(st.tenAt).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  /** The badge by itself, for the Vault while it is still to be won. */
  const line = () => `<div style="position:relative;isolation:isolate;display:flex;align-items:center;gap:52px;width:max-content;height:50px;padding:0 9px 0 13px;box-sizing:border-box;text-align:left">${plate(has())}<div style="line-height:1.25;min-width:112px"><b style="font:italic 900 15px Inter,system-ui,sans-serif">TEN STAR</b><br><span style="font-size:11px;opacity:.85">${has() ? `${when()}${st.tens > 1 ? `, ${st.tens} times` : ''}` : 'Not won yet'}</span></div>${svg(38)}</div>`;
  function draw() { if (garage) gDraw(); }
  const g0 = gDraw; gDraw = function () {
    const r = g0.apply(this, arguments), p = document.getElementById('pfp'); if (!p || !has() || window.BANNER && !BANNER.ten()) return r;
    const q = p.parentElement, b = document.createElement('span'); q.style.cssText += ';position:relative;isolation:isolate;margin:-2px 0 -2px -8px;padding:2px 9px 2px 10px'; q.insertAdjacentHTML('afterbegin', plate()); p.style.borderRadius = '7px';
    b.innerHTML = svg(31); b.style.cssText = 'margin-left:62px'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Ten Star badge'); q.appendChild(b); return r;
  };
  window.BADGE = { svg, plate, has, when, line, draw };
})();
