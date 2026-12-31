// The Ten Star badge: for whoever took a Police Chase to ten stars and still got away. It is kept with the chase's own record (apex-chase),
// so it stays with the account. Shown beside the name on Home, in the Vault under Avatars and on the Missions page. Exposes window.BADGE.
(() => {
  if (!window.police || !window.MODES) return;
  const st = police.st, star = (x, y, r, k = .42) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ');
  let n = 0;
  /** The badge, w pixels wide. on: won, otherwise as a dark shape. */
  function svg(w, on = has()) {
    const id = 'bdg' + n++, ring = Array.from({ length: 10 }, (_, i) => { const a = (-162 + i * 36) * Math.PI / 180; return `<polygon points="${star(50 + Math.cos(a) * 31, 52 + Math.sin(a) * 31, 4.6)}"/>`; }).join('');
    return `<svg width="${w}" height="${Math.round(w * 1.16)}" viewBox="0 0 100 116" aria-hidden="true" style="flex:none;display:block;${on ? 'filter:drop-shadow(0 1px 3px #000a)' : 'filter:grayscale(1) brightness(.5)'}"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".3" stop-color="#e0ab3e"/><stop offset=".55" stop-color="#8a5a14"/><stop offset=".78" stop-color="#f6cf6c"/><stop offset="1" stop-color="#a8701c"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d0f12"/><stop offset=".5" stop-color="#12141c"/><stop offset="1" stop-color="#123a9a"/></linearGradient><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#f0c052"/><stop offset="1" stop-color="#b67a1e"/></linearGradient></defs>
<path d="M50 1 62 9 84 8 94 26 92 62C90 86 72 104 50 115 28 104 10 86 8 62L6 26 16 8 38 9Z" fill="url(#${id}a)"/><path d="M50 8 61 15 80 14.500 88 28 86.500 61C85 82 69 98 50 108 31 98 15 82 13.500 61L12 28 20 14.500 39 15Z" fill="url(#${id}b)" stroke="#0009" stroke-width="1.500"/><g fill="#ffd97a">${ring}</g><polygon points="${star(50, 53, 23, .47)}" fill="url(#${id}c)" stroke="#5c3a08" stroke-width="1.200" stroke-linejoin="round"/><text x="50" y="59.500" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-style="italic" font-size="17" fill="#2a1a04">10</text></svg>`;
  }
  const has = () => st.tens > 0, when = () => st.tenAt ? new Date(st.tenAt).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  /** One line about it for the Vault. */
  const line = () => `<div style="display:flex;align-items:center;gap:9px;margin-left:auto;text-align:left">${svg(38)}<div style="line-height:1.25"><b style="font-size:13px">Ten Star</b><br><span style="opacity:.8">${has() ? `${when()}${st.tens > 1 ? `, ${st.tens} times` : ''}` : 'Not won yet'}</span></div></div>`;
  function draw() { if (garage) gDraw(); }
  const g0 = gDraw; gDraw = function () { const r = g0.apply(this, arguments), p = document.getElementById('pfp'); if (p && has()) { const b = document.createElement('span'); b.innerHTML = svg(27); b.style.cssText = 'margin-left:2px'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Ten Star badge'); p.parentElement.appendChild(b); } return r; };
  window.BADGE = { svg, has, when, line, draw };
})();
