// The small things a season gives to wear: badges, frames, wheel finishes, underglow, decals, nitro flames, emotes, car entrances and engine
// sounds (the list is in shared/pass.js). This file keeps what the player has and what is on, draws it, and puts it on the car. None of it
// changes how anything drives or shoots. Exposes window.FLAIR.
(() => {
  if (!window.PASSDATA || !window.LOOKS || typeof load !== 'function' || typeof gDraw !== 'function') return;
  const P = window.PASSDATA, X = THREE, KIND = Object.keys(P.KINDS);
  const st = (() => { let s = {}; try { s = JSON.parse(load('apex-flair') || '{}') || {}; } catch (e) {} const own = Array.isArray(s.own) ? [...new Set(s.own)].filter((i) => P.of(i)) : [], on = {}; for (const k of KIND) if (s.on && own.includes(s.on[k]) && P.of(s.on[k]).kind === k) on[k] = s.on[k]; return { own, on }; })(), keep = () => save('apex-flair', JSON.stringify(st));
  let trying = null; const has = (id) => st.own.includes(id);
  /** What is worn of one kind (or only looked at just now), or null. */
  const on = (k) => trying && trying.kind === k ? trying : P.of(st.on[k]);
  const CAR = { rim: 'Rims', glow: 'Glow', decal: 1 }, redo = (k) => { if (!CAR[k] || typeof bodyM === 'undefined' || !bodyM) return; if (k === 'decal') stick(bodyM, car, on('decal')); else apply(CAR[k]); };
  function give(id) { const q = P.of(id); if (!q || has(id)) return false; st.own.push(id); keep(); return true; }
  function wear(id) { const q = P.of(id); if (!q || !has(id)) return false; st.on[q.kind] = id; keep(); redo(q.kind); return true; }
  function off(k) { if (!st.on[k]) return; delete st.on[k]; keep(); redo(k); }
  /** Only to see it, before it is owned. Null: back to what is worn. */
  function look(id) { const q = id ? P.of(id) : null, was = trying; if (q === was) return; trying = q; if (was) redo(was.kind); if (q) redo(q.kind); }

  // ---- on the car
  /** The finish of the wheels, on one material of them. Without one it gets back what it had. */
  function rim(m, q) { const d = m.userData; if (!d.r0) d.r0 = [m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : 0, m.emissiveIntensity]; if (!q) { if (d.fin) { [m.roughness, m.metalness] = d.r0; if (m.emissive) { m.emissive.setHex(d.r0[2]); m.emissiveIntensity = d.r0[3]; } d.fin = 0; m.needsUpdate = true; } return; } d.fin = 1; m.map = null; m.color.setHex(q.col); m.roughness = q.rough; m.metalness = q.metal; if (m.emissive) { m.emissive.setHex(q.lit ? q.col : 0); m.emissiveIntensity = q.lit ? q.lit * .14 : 1; } m.needsUpdate = true; }

  // A season's mark as a path in a box of 48 (season.js draws the same ones in their frame).
  const MARK = ['M24 30V18M17 28a9 9 0 0 1 0-8M31 20a9 9 0 0 1 0 8M12.500 31a15 15 0 0 1 0-14M35.500 17a15 15 0 0 1 0 14', 'M24 12v24M13.600 18l20.800 12M34.400 18L13.600 30M20.500 14l3.500 3.500 3.500-3.500M20.500 34l3.500-3.500 3.500 3.500', 'M20 13l-6 22M28 13l6 22M18.500 19h11M17 25h14M15.300 31h17.400', 'M13 30c5-5 9 0 12-2s6-4 10-1M17 23a7 7 0 0 1 14 0M24 11.500v2M14 16l1.500 1.500M34 16l-1.500 1.500M16 35h16', 'M11.500 24c6-9 19-9 25 0-6 9-19 9-25 0zM24 18.500v11', 'M24 14v20M24 20l-13 5 13 1M24 20l13 5-13 1M20 34h8'], markOf = (n) => MARK[(Math.max(1, n) - 1) % MARK.length];
  /** The mark of season n on a shield. gilt: struck in gold. */
  function mark(n, px = 50, gilt) { const h = window.MARKETDATA ? MARKETDATA.theme(n).hue : '#fff', id = 'gm' + (gilt ? 'g' : n); return `<svg class="em" viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${(gilt ? ['#fff3c9', '#d6a23c', '#7a4f14', '#f0cd78'] : ['#33373d', '#1b1d21', '#0d0e10', '#24272c']).map((c, i) => `<stop offset="${i / 3}" stop-color="${c}"/>`).join('')}</linearGradient></defs><path d="M9 4h30l5 6v19L24 46 4 29V10z" fill="${gilt ? '#3a2608' : '#08090a'}"/><path d="M10 6h28l4 5v17L24 43 6 28V11z" fill="url(#${id})" stroke="${gilt ? '#fbe6a8' : h}" stroke-width="${gilt ? 1 : 1.8}" stroke-linejoin="round"/>${gilt ? '<path d="M13 9.500h22l3.500 4v13L24 38.500 9.500 26.500v-13z" fill="#1a1410" stroke="#7a4f14" stroke-width="1"/>' : ''}<g transform="translate(24 23) scale(${gilt ? .62 : .78}) translate(-24 -24)"><path d="${markOf(n)}" fill="none" stroke="${gilt ? '#f6d98c' : '#f2f3f4'}" stroke-width="${gilt ? 3.2 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`; }

  const art = new Map();
  /** A decal: the mark, the name cut like a stencil, and the number of the season. */
  function sheet(q) {
    if (art.has(q.id)) return art.get(q.id); const c = document.createElement('canvas'); c.width = 768; c.height = 256; const g = c.getContext('2d'), T = q.name.toUpperCase(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#f1f2f3';
    g.save(); g.translate(112, 128); g.scale(4.4, 4.4); g.translate(-24, -24); g.lineWidth = 2.7; g.stroke(new Path2D(markOf(q.n))); g.restore(); g.fillStyle = q.hue; g.fillRect(216, 46, 9, 164); g.fillStyle = '#f1f2f3'; let s = 104; do { g.font = `italic 900 ${s -= 4}px Inter,system-ui,sans-serif`; } while (g.measureText(T).width > 505); g.textBaseline = 'alphabetic'; g.fillText(T, 248, 150); g.fillRect(250, 168, 300, 7); g.font = '800 36px Inter,system-ui,sans-serif'; g.fillText(`SEASON ${q.n}  /  RIFT3`, 250, 210);
    // Paint that has been outside: small chips, and the bridges of the stencil.
    g.globalCompositeOperation = 'destination-out'; let h = 7 + q.n * 31; const r = () => (h = h * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { g.globalAlpha = .4 + r() * .6; g.beginPath(); g.ellipse(r() * 768, r() * 256, 1 + r() * 4 * r(), 1 + r() * 2, r() * 3, 0, 7); g.fill(); } const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; art.set(q.id, t); return t;
  }
  const rc = new X.Raycaster(), o0 = new X.Vector3(), d0 = new X.Vector3();
  /** Lays a decal on both doors of a car: a net of points is pressed against its side, and the picture goes on that. root: the car's own space, x across and z ahead. */
  function stick(m, root, q) {
    const old = m.userData.dec; if (old && old.id === (q ? q.id : '')) return; if (!q) { if (old) { old.g.visible = false; old.id = ''; } return; }
    let g = old && old.g; if (!g) {
      const NX = 13, NY = 6, hits = []; root.updateMatrixWorld(true); const solid = []; m.traverse((o) => { if (o.isMesh && o.visible && o.material && !o.material.transparent && !o.userData.add && /^Paint/.test(o.material.name || '')) solid.push(o); }); if (!solid.length) return;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const z = .62 - i / (NX - 1) * 1.32, y = .80 - j / (NY - 1) * .44; o0.set(2.4, y, z); root.localToWorld(o0); d0.set(-1, 0, 0).transformDirection(root.matrixWorld); rc.set(o0, d0); rc.far = 2.1; const h = rc.intersectObjects(solid, false)[0]; hits.push(h ? root.worldToLocal(h.point.clone()) : null); }
      g = new X.Group(); g.name = 'decal'; const inv = m.matrixWorld.clone().invert(); for (const s of [1, -1]) {
        const pos = [], uv = [], ix = []; hits.forEach((p, k) => { const i = k % NX, j = Math.floor(k / NX), w = p ? root.localToWorld(new X.Vector3(s * (p.x + .0065), p.y, p.z)).applyMatrix4(inv) : o0.set(0, 0, 0); pos.push(w.x, w.y, w.z); uv.push(s > 0 ? i / (NX - 1) : 1 - i / (NX - 1), 1 - j / (NY - 1)); });
        for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, L = [a, a + 1, a + NX, a + NX + 1]; if (L.some((k) => !hits[k])) continue; const xs = L.map((k) => hits[k].x); if (Math.max(...xs) - Math.min(...xs) > .07) continue; if (s > 0) ix.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); else ix.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX); }
        const geo = new X.BufferGeometry(); geo.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); const me = new X.Mesh(geo, new X.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); me.material.name = 'Decal'; me.userData.add = true; me.castShadow = false; me.renderOrder = 1; g.add(me);
      } m.add(g); m.userData.dec = { g, id: '' };
    }
    const D = m.userData.dec; D.id = q.id; g.visible = true; for (const me of g.children) { me.material.map = sheet(q); me.material.needsUpdate = true; }
  }
  const swap0 = swapCar; swapCar = function () { const r = swap0.apply(this, arguments); try { redo('decal'); } catch (e) { console.warn('decal', e); } return r; };

  // ---- over the network: only what shows on a car
  const NET = ['rim', 'glow', 'decal'], share = () => { const o = {}; for (const k of NET) { const q = P.of(st.on[k]); if (q) o[k] = q.id; } return Object.keys(o).length ? o : undefined; }, clean = (d) => { const o = {}; if (d && typeof d === 'object') for (const k of NET) { const q = typeof d[k] === 'string' && P.of(d[k]); if (q && q.kind === k) o[k] = q.id; } return o; };

  // ---- pictures
  const css = document.createElement('style'); css.textContent = `.frm{position:absolute;inset:-3px;padding:3px;box-sizing:border-box;pointer-events:none;border-radius:inherit;background:linear-gradient(115deg,var(--f1),var(--f2) 26%,var(--f3) 50%,var(--f1) 74%,var(--f2));background-size:300% 300%;background-position:20% 20%;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}.frm.mv{animation:frm 4.5s linear infinite}@keyframes frm{from{background-position:0 0}to{background-position:150% 150%}}@media (prefers-reduced-motion:reduce){.frm.mv{animation:none}}.frw{position:relative;display:inline-block;line-height:0}.frw .frm{inset:-5%;padding:5%}#nmp .bdg{display:inline-block;line-height:0;vertical-align:-3px;margin-left:5px}`; document.head.appendChild(css);
  const dark = (h) => '#' + new X.Color(h).multiplyScalar(.28).getHexString();
  /** The frame around a picture; whatever holds it needs a position of its own. */
  const frame = (q) => `<i class="frm${q.moves ? ' mv' : ''}" aria-hidden="true" style="--f1:${dark(q.hue)};--f2:${q.hue};--f3:${q.two}"></i>`;
  const hex = (n) => '#' + n.toString(16).padStart(6, '0'), svg = (px, body, box = '0 0 48 48') => `<svg viewBox="${box}" width="${px}" height="${px}" aria-hidden="true">${body}</svg>`;
  // For the picture of an emote: the arm that moves, what shows its way, and how far the head leans.
  const ARMS2 = { salute: ['M30 24l11-3-12-10', 'M35 7l4-3M38 11l5-1'], fist: ['M30 24l8-5V7', 'M32 4l-2-2M44 4l2-2M45 9h3'], nod: ['M30 24l6 9-6 6', 'M33 6v10M30 13l3 3 3-3'], halt: ['M30 25l10-2V12', 'M35 7h10M46 12v6'], wave: ['M30 24l11-2 1-12', 'M35 8c2-3 5-4 9-3M46 8l1 3'], raise: ['M30 24l9 7-7 7', 'M7 32V6M4 9l3-3 3 3'], chest: ['M30 24l8 8-14 0', 'M17 26l-3-2M17 32h-4'], rest: ['M30 24l10 7-8 7', 'M6 42l-3 3M3 38H0', 1], shake: ['M30 24l6 9-6 6', 'M13 8l-4 3 4 3M31 8l4 3-4 3'], sweep: ['M30 24l6 6 9-2', 'M36 20c4-2 7-1 9 2'], watch: ['M30 24l11-4-14-9', 'M38 7l6-4M40 11h6'], forward: ['M30 24l14-4', 'M39 12l6 3M38 28l6-2'] };
  const DRAW = {
    badge: (q, n) => mark(q.n, n, q.gilt), frame: (q, n) => `<span class="frw" style="width:${n * .8}px;height:${n * .8}px;margin:${n * .1}px;${window.AVATAR ? AVATAR.css(AVATAR.mine()) : ''}">${frame(q)}</span>`,
    rim: (q, n) => { const c = hex(q.col), l = '#' + new X.Color(q.col).lerp(new X.Color(0xffffff), .45).getHexString(), d = dark(c); return svg(n, `<circle cx="24" cy="24" r="22" fill="#0b0c0e"/><circle cx="24" cy="24" r="17.500" fill="#1a1c20" stroke="${c}" stroke-width="2"/>${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36} 24 24)" d="M22.600 21 21.300 8h5.400l-1.300 13z" fill="${i % 2 ? c : l}"/><path transform="rotate(${i * 36} 24 24)" d="M24 21V8h2.700l-1.300 13z" fill="${d}" opacity=".55"/>`).join('')}<circle cx="24" cy="24" r="4.200" fill="${c}" stroke="${d}"/>${q.lit ? `<circle cx="24" cy="24" r="17.500" fill="none" stroke="${l}" stroke-width=".8"/>` : ''}`); },
    glow: (q, n) => svg(n, `<defs><radialGradient id="g${q.id}"><stop offset="0" stop-color="${q.hue}"/><stop offset=".55" stop-color="${q.hue}" stop-opacity=".5"/><stop offset="1" stop-color="${q.hue}" stop-opacity="0"/></radialGradient></defs><ellipse cx="24" cy="33" rx="24" ry="10" fill="url(#g${q.id})"/><path d="M5 31.500l1.500-5 9-2.500 6-5h11l7 5 4 2.500 1 5z" fill="#0c0d0f" stroke="${q.hue}" stroke-width=".8"/><circle cx="14" cy="31.500" r="3.600" fill="#16181b"/><circle cx="35" cy="31.500" r="3.600" fill="#16181b"/>`),
    decal: (q, n) => svg(n, `<g transform="translate(24 17) scale(.72) translate(-24 -24)"><path d="${markOf(q.n)}" fill="none" stroke="#f1f2f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g><text x="24" y="42" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-style="italic" font-weight="900" font-size="8.500" fill="#f1f2f3" textLength="${Math.min(44, q.name.length * 5.600)}" lengthAdjust="spacingAndGlyphs">${q.name.toUpperCase()}</text>`),
    flame: (q, n) => svg(n, `<defs>${q.cols.map((c, i) => `<linearGradient id="l${q.id}${i}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${hex(c)}"/><stop offset="1" stop-color="${hex(c)}" stop-opacity="0"/></linearGradient>`).join('')}</defs><path d="M42 15C30 14 14 19 2 24c12 5 28 10 40 9z" fill="url(#l${q.id}0)"/><path d="M42 18C32 17.500 19 21 9 24c10 3 23 6.500 33 6z" fill="url(#l${q.id}1)"/><path d="M42 21c-7 0-14 1.500-21 3 7 1.500 14 3 21 3z" fill="url(#l${q.id}2)"/><path d="M41 13h4v22h-4z" fill="#565b62"/><path d="M41 13h1.500v22H41z" fill="#a7adb5"/>`),
    emote: (q, n) => { const A = ARMS2[q.move] || ARMS2.nod; return svg(n, `<circle cx="${22 + (A[2] || 0)}" cy="11.500" r="5.500" fill="#e8eaec"/><path d="M12 43V29c0-6 3.500-9 10-9s10 3 10 9v14z" fill="#e8eaec"/><path d="M14.500 24L8 33l6 6" stroke="#aeb4bb" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/><path d="${A[0]}" stroke="#0f1113" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/><path d="${A[0]}" stroke="#e8eaec" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/><path d="${A[1]}" stroke="${q.hue}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`); },
    entry: (q, n) => svg(n, `<path d="M4 41V9l20-4 20 4v32" fill="#131518" stroke="#9aa0a8" stroke-width="1.800" stroke-linejoin="round"/><path d="M7 14h34M7 19h34" stroke="#4b5057" stroke-width="1.600"/><path d="M10 38l1.500-7 4-5.500h17l4 5.500L38 38z" fill="#0a0b0d" stroke="#d9dce0" stroke-width="1.300"/><path d="M12.500 32.500h6M29.500 32.500h6" stroke="${q.hue}" stroke-width="2.600" stroke-linecap="round"/>`),
    sound: (q, n) => svg(n, `<path d="${Array.from({ length: 15 }, (_, i) => { const h = [3, 6, 10, 5, 13, 17, 8, 15, 19, 9, 14, 7, 11, 5, 3][i]; return `M${4 + i * 2.860} ${24 - h}v${h * 2}`; }).join('')}" stroke="${q.hue}" stroke-width="1.700" stroke-linecap="round"/>`),
  };
  const pic = (id, n = 30) => { const q = P.of(id); return q ? DRAW[q.kind](q, n) : ''; };

  // ---- on Home: the frame round the picture, the badge behind the name
  const g0 = gDraw; gDraw = function () {
    const r = g0.apply(this, arguments), p = document.getElementById('pfp'); if (!p) return r; const f = P.of(st.on.frame), b = P.of(st.on.badge), t = p.nextElementSibling; if (f) { if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; p.insertAdjacentHTML('beforeend', frame(f)); }
    if (b && t && t.children[0]) t.children[0].insertAdjacentHTML('beforeend', `<span class="bdg" title="${b.name}">${mark(b.n, 17, b.gilt)}</span>`); return r;
  };

  // ---- a tap on your own driver in the lobby: the emote that is on
  let at = null; const V = new X.Vector3(), tap = (e) => {
    const g = window.LOBBY && LOBBY.me, q = on('emote'); if (!g || !q || !garage || lscr !== 'home' || !g.userData.act) return; const lies = document.getElementById('stage').classList.contains('rot'), W = R.domElement.clientWidth, H = R.domElement.clientHeight, x = lies ? e.clientY : e.clientX, y = lies ? H - e.clientX : e.clientY;
    const to = (h) => { V.set(0, h, 0).applyMatrix4(g.matrixWorld).project(cam); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; }, a = to(0), b = to(g.userData.y || 1.8), w = Math.abs(a[1] - b[1]) * .24; if (y < a[1] && y > b[1] && Math.abs(x - (a[0] + b[0]) / 2) < w) g.userData.act(q.move);
  };
  R.domElement.addEventListener('pointerdown', (e) => { at = [e.clientX, e.clientY, performance.now()]; }); R.domElement.addEventListener('pointerup', (e) => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) < 9 && performance.now() - at[2] < 400) tap(e); at = null; });

  window.FLAIR = { P, st, has, give, wear, off, on, look, rim, stick, share, clean, pic, frame, mark, get trying() { return trying; }, of: P.of, grade: (id) => P.GRADE[P.of(id).grade], tap };
  setTimeout(() => { for (const k in CAR) if (st.on[k]) try { redo(k); } catch (e) { console.warn('flair', e); } }, 0);
})();
