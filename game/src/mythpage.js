// The Mythic page in the Market: the skins down the left, the car on a stage of its own in the middle, the name in broken metal,
// and the five levels down the right. A Mythic that was made for one car is shown on that car: the page borrows it, and gives
// the player's own car back on leaving. Called by vault.js. Exposes window.MYTHPAGE.
(() => {
  if (!window.MYTHIC || !window.FORGE || !window.GARAGE || !window.SKINS) return;
  const X = THREE, F = window.FORGE, MY = window.MYTHICDATA, SK = window.SKINS, PI = Math.PI, A = 'pointer-events:auto;', Y = 200;

  // ================================================================ the stage: a dark floor that has cracked, rocks, embers, lamps
  let G = null, HUE = null, FL = null, rock = null, drift = null;
  function build() {
    G = new X.Group(); G.userData.garage = true; G.visible = false; HUE = { value: new X.Vector3(1, .3, .05) }; FL = { value: 0 }; const s = F.stone(), U = { T: F.T, H: HUE, F: FL, M: { value: s.map }, C: { value: s.hot } };
    // Lamps stand on the horizon, every other one in the colour of the skin.
    const LAMPS = 'vec3 lamps(float a,float y){float u=a*2.228,f=fract(u)-.5,i=floor(u);vec3 c=mod(i,2.)<.5?H*1.2+.12:vec3(.8,.88,1.);float d=abs(f)*.45,k=exp(-(d*d+y*y)*9000.)*1.6+exp(-d*13.-abs(y)*260.)*.55+exp(-(d*d+y*y)*160.)*.16;return c*k;}';
    const dome = new X.Mesh(new X.SphereGeometry(24, 40, 24), new X.ShaderMaterial({ uniforms: U, side: X.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float T,F;uniform vec3 H;varying vec3 p;${F.NOISE}${LAMPS}
void main(){vec3 d=normalize(p);float a=atan(d.x,d.z),y=d.y,s=vn(vec2(a*3.+T*.05,y*6.-T*.07))*.6+vn(vec2(a*7.-T*.08,y*13.-T*.12))*.4;
vec3 c=vec3(.006,.007,.010)+H*.30*exp(-max(y,0.)*4.2)*(.25+s*s*1.5)+vec3(.05,.06,.075)*exp(-max(y,0.)*7.)*s;
float b=vn(vec2(a*5.+y*1.4,3.))*vn(vec2(a*13.+y*2.,9.));c+=mix(H,vec3(1.),.6)*b*b*.16*smoothstep(-.05,.5,y)*smoothstep(1.,.35,y);
float r=.035+.085*vn(vec2(a*6.,1.))+.05*vn(vec2(a*21.,5.))+.02*vn(vec2(a*60.,2.)),e=r-y;if(e>0.){vec3 k=vec3(.008,.008,.011)+H*.16*exp(-e*38.)+H*.09*smoothstep(.62,.9,vn(vec2(a*40.,y*60.)))*exp(-y*14.);c=mix(c,k,smoothstep(0.,.004,e));}
c+=lamps(a,y+.012);c+=mix(H,vec3(1.),.5)*F*(.25+.5*s)*smoothstep(-.1,.5,y);gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}` })); dome.position.y = Y + .3; dome.renderOrder = -2; dome.frustumCulled = false; G.add(dome);
    const floor = new X.Mesh(new X.CircleGeometry(23, 64).rotateX(-PI / 2), new X.ShaderMaterial({ uniforms: U, fog: false, toneMapped: false, vertexShader: 'varying vec3 p,v;void main(){p=position;vec4 w=modelViewMatrix*vec4(position,1.);v=(vec4(w.xyz,0.)*viewMatrix).xyz;gl_Position=projectionMatrix*w;}', fragmentShader: `uniform float T,F;uniform vec3 H;uniform sampler2D M,C;varying vec3 p,v;${F.NOISE}${LAMPS}
void main(){float r=length(p.xz),l=texture2D(M,p.xz*.105).r,l2=texture2D(M,p.xz*.37+.2).r,h=texture2D(C,p.xz*.105).r,n=vn(p.xz*.8+T*.2);
float sh=1.-smoothstep(0.,.85,length(max(abs(p.xz)-vec2(.62,1.85),0.)));
vec3 c=vec3(.052,.054,.062)*(l*.95+l2*.4)*(.18+1.5*exp(-r*r*.045));c+=H*h*h*(.95+.35*sin(T*1.7+r))*(.35+n)*(exp(-r*.24)*1.5)*(1.-sh*.6);c+=H*.045*exp(-r*.3)*(.4+l);
c*=1.-.9*sh;vec3 d=normalize(v);d.y=-d.y;float a=atan(d.x,d.z);c+=lamps(a,(d.y-.0)*.10)*(.10+.34*l)*(1.-sh);
c=mix(c,vec3(.006,.007,.01)+H*.09,smoothstep(9.,22.,r));c+=H*F*.12*l;gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}` })); floor.position.y = Y; floor.renderOrder = -1; G.add(floor);
    // Shards that stand round the floor, and stones that hang in the air: all of them further out than the camera ever goes.
    rock = F.rock(0x17161a, [1, .3, .05], 2.6, { metalness: .4, roughness: .55, fog: false, envMapIntensity: .5 }); const r = F.rng(77), air = [new X.Group(), new X.Group()];
    const set = new X.Group(); for (let i = 0; i < 17; i++) { const a = i / 17 * PI * 2 + r() * .3, d = 12.5 + r() * 5, h = 1.8 + r() * r() * 5.6, m = new X.Mesh(F.blade(F.sabre(h, .5 + h * .22, (r() - .5) * .8, [[.3 + r() * .2, .22, 1], [.55 + r() * .2, .16, -1]]), .2 + h * .05, null, .5).rotateZ(PI / 2), rock); m.position.set(Math.sin(a) * d, Y - .15, Math.cos(a) * d); m.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .7); set.add(m); }
    for (let i = 0; i < 16; i++) { const a = r() * PI * 2, d = 11.6 + r() * 5, m = new X.Mesh(F.chip(.16 + r() * r() * .7, i + 60), rock); m.position.set(Math.sin(a) * d, 1.2 + r() * 5, Math.cos(a) * d); m.rotation.set(r() * 6, r() * 6, 0); air[i % 2].add(m); }
    CARLAB.mergeParts(set); G.add(set); air.forEach((g, i) => { CARLAB.mergeParts(g); g.position.y = Y; G.add(g); }); drift = air;
    const n = 90, P = new Float32Array(n * 3), Q = new Float32Array(n); for (let i = 0; i < n; i++) { const a = r() * PI * 2, d = 1.8 + r() * 6; P[i * 3] = Math.sin(a) * d; P[i * 3 + 1] = r() * 5; P[i * 3 + 2] = Math.cos(a) * d; Q[i] = r(); } const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(P, 3)); g.setAttribute('q', new X.BufferAttribute(Q, 1));
    const em = new X.Points(g, new X.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: X.AdditiveBlending, fog: false, toneMapped: false, vertexShader: 'uniform float T;attribute float q;varying float k;void main(){vec3 p=position;float u=fract(p.y*.2+T*(.05+q*.09));p.y=u*5.;p.x+=sin(T*(.6+q)+q*40.)*.35;p.z+=cos(T*(.5+q)+q*17.)*.3;k=(1.-u)*smoothstep(0.,.08,u)*(.6+.4*sin(T*9.*(q+.3)+q*60.));vec4 w=modelViewMatrix*vec4(p,1.);gl_PointSize=(14.+26.*q*q)/max(1.,-w.z);gl_Position=projectionMatrix*w;}', fragmentShader: 'uniform vec3 H;varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d);gl_FragColor=vec4((H*1.2+a*a*.5)*a*k,1.);}' })); em.position.y = Y; em.frustumCulled = false; em.renderOrder = 4; G.add(em); S.add(G);
  }
  let id0 = '', next = 0;
  /** Puts the stage round the car, in the colours of a skin, or takes it away. */
  function stage(id) {
    const m = MY.of(id); if (!m) { if (GARAGE.alt) { GARAGE.alt = null; id0 = ''; } return; } if (!G) build(); if (id0 !== id) { id0 = id; const h = m.hue, k = m.fire === 'storm' ? .5 : 1; HUE.value.set(h[0] * k, h[1] * k, h[2] * k * (m.fire === 'storm' ? 1.25 : 1)); rock.emissive.setRGB(h[0], h[1], h[2]); FL.value = .5; } GARAGE.alt = G;
  }
  GARAGE.altTick = (dt) => { F.tick(dt * .001, 0); const t = F.T.value; drift.forEach((g, i) => { g.rotation.y += dt * (i ? .02 : -.03); g.position.y = Y + .18 * Math.sin(t * .5 + i * 2); }); FL.value = Math.max(0, FL.value - dt * 1.6); if (id0 === 'tempest' && t > next) { next = t + 1.5 + Math.random() * 5; FL.value = .35 + Math.random() * .3; } };

  // ================================================================ the car that is borrowed
  let own = '', leaving = false;
  /** Shows a skin on a car that can wear it. */
  function seat(id) {
    const m = MY.of(id), want = m && m.car || own || curCar; if (want === curCar) { if (own === curCar) own = ''; return; } const back = own || curCar; own = want === back ? '' : back; SK.look(null); swapCar(want); if (own) save('apex-sel', own); GARAGE.stop();
  }
  function giveBack() { const b = own; own = ''; if (!b || b === curCar) return; swapCar(b); if (garage) GARAGE.stop(); }

  // ================================================================ the page
  const css = document.createElement('style'); css.textContent = `.myl{position:relative;display:block;width:100%;flex:none;border:0;border-bottom:2px solid #d6201f;border-radius:0;padding:0;overflow:hidden;background:#15161a;color:#fff;text-align:left;aspect-ratio:48/25}.myl.on{outline:2px solid #fff;outline-offset:-2px;border-bottom-color:#fff}.myl b{position:absolute;left:0;right:0;bottom:0;padding:14px 7px 4px;font:800 12px/1.1 Inter,system-ui,sans-serif;background:linear-gradient(#0000,#000d)}.myl u{position:absolute;right:0;top:0;text-decoration:none;font:800 10px/1 Inter,system-ui,sans-serif;background:#0d0e10e6;padding:4px 6px;display:flex;gap:4px;align-items:center}.myl u.car{right:auto;left:0;background:#d6201f}
.mhex{position:relative;width:46px;height:50px;flex:none;border:0;padding:0;background:#fff4;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);color:#fff}.mhex::before{content:'';position:absolute;inset:2px;background:#1b1c20;clip-path:inherit}.mhex svg{position:absolute;left:11px;top:9px;opacity:.75}.mhex s{position:absolute;left:0;right:0;bottom:5px;text-align:center;text-decoration:none;font:900 10px/1 Inter,system-ui,sans-serif;opacity:.9}.mhex.has{background:#ff6a5e}.mhex.has::before{background:linear-gradient(#e02a28,#8f0d0c)}.mhex.has svg{opacity:1}.mhex.on{background:#fff}.mhex.on::before{inset:3px}
.mrib{display:inline-flex;height:24px;font:800 12px/24px Inter,system-ui,sans-serif;clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%);background:#121314d9}.mrib i{font-style:italic;background:#d6201f;padding:0 14px 0 16px;clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%);letter-spacing:.04em}.mrib span{padding:0 18px 0 8px}
.mttl{font:italic 900 50px/.98 Inter,system-ui,sans-serif;letter-spacing:-.03em;text-transform:uppercase;color:transparent;-webkit-background-clip:text;background-clip:text;background-size:340px 100%;transform:scaleY(1.12);transform-origin:0 0;padding:0 14px 4px 0;white-space:nowrap}
.mbuy{border:0;min-height:44px;padding:0 24px;font:900 15px Inter,system-ui,sans-serif;background:#d6201f;color:#fff;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);white-space:nowrap}.mbuy.w{background:#fff;color:#121314}.mbuy:disabled{background:#34363c;color:#fff}.mbuy .gm path:first-child{fill:#fff}.mbuy .gm path:last-child{stroke:#8f0d0c}@media (max-height:350px){.mhex{width:40px;height:43px}.mhex svg{left:8px;top:6px}.mttl{font-size:40px}}`; document.head.appendChild(css);
  // What each level brings: paint, moving light, rims, body kit, transformation.
  const ICON = ['M12 3c3.500 4.500 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0C6.500 10 8.500 7.500 12 3z', 'M3 9c3-4 6 4 9 0s6 4 9 0M3 15c3-4 6 4 9 0s6 4 9 0', 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 9.500v-6M12 9.500l5.500 8M12 9.500l-5.500 8', 'M3 7h18l-2 3.500H5zM7.500 10.500V17M16.500 10.500V17M5 17h14', 'M12 2.500l2.600 6.300 6.900.5-5.300 4.400 1.700 6.700L12 16.700l-5.900 3.700 1.700-6.700-5.300-4.400 6.900-.5z'].map((d) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`);
  const FILL = {}; /** Broken metal with fire in it, for the name. */
  function fill(m) {
    if (FILL[m.id]) return FILL[m.id]; const c = document.createElement('canvas'), g = c.getContext('2d'), w = 680, h = 124, light = m.fire === 'gold' || m.fire === 'storm', s = F.stone(); c.width = w; c.height = h; const q = g.createLinearGradient(0, 0, 0, h); for (const [at, col] of light ? [[0, '#ffffff'], [.5, '#e9edf2'], [1, m.fire === 'gold' ? '#e2b355' : '#8da2b8']] : [[0, '#f4f2f0'], [.42, '#a9a4a4'], [.46, '#5c5558'], [1, '#2a2427']]) q.addColorStop(at, col); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const t = document.createElement('canvas'), k = t.getContext('2d'); t.width = w; t.height = h; k.drawImage(s.hot.image, 0, 0, 192, 60, 0, 0, w, h); k.globalCompositeOperation = 'multiply'; k.fillStyle = `rgb(${m.hue.map((v) => Math.round(255 * Math.min(1, v * 1.25 + .06))).join()})`; k.fillRect(0, 0, w, h); if (light) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = .9; const z = document.createElement('canvas'), y = z.getContext('2d'); z.width = w; z.height = h; y.filter = 'invert(1)'; y.drawImage(s.hot.image, 0, 0, 192, 60, 0, 0, w, h); g.drawImage(z, 0, 0); g.globalAlpha = 1; } g.globalCompositeOperation = 'lighter'; g.drawImage(t, 0, 0); if (!light) g.drawImage(t, 0, 0); return FILL[m.id] = c.toDataURL('image/png');
  }
  const css3 = (h, a) => `rgba(${h.map((v) => Math.round(255 * v)).join()},${a})`;
  const pic = (id, l) => `<div style="position:absolute;inset:0;background:url(${PICS.mythic}) ${(l - 1) * 25}% ${MY.LIST.findIndex((m) => m.id === id) * 100 / (MY.LIST.length - 1)}% / 500% ${MY.LIST.length * 100}%"></div>`;

  /** Draws the page. c: {GU, E, LEFT, gem, sel, msg, set(id, message), clunk}. */
  function page(c) {
    if (!garage || leaving) return; // the page is drawn once more while it is being left: nothing goes on the car any more
    const { GU, E, gem, set } = c, first = MY.LIST.find((m) => m.car === (own || curCar)), id = MY.of(c.sel) ? c.sel : MY.of(SK.worn()) ? SK.worn() : first ? first.id : MY.LIST[0].id, m = MY.of(id), l = MYTHIC.lv(id), there = MY.fits(id, curCar), at = SK.trying === id || SK.trying == null && SK.worn() === id ? MYTHIC.level(id) : Math.min(MY.MAX, l || MY.MAX), show5 = () => setTimeout(() => { if (lscr === 'market') MYTHIC.enter(car); }, 90), fin = () => setTimeout(() => { if (lscr === 'market' && window.FINISH) FINISH.preview(id); }, 350);
    stage(id); if (!there || !m.car && own || SK.shown() !== id) queueMicrotask(() => { if (!garage || lscr !== 'market' || !GARAGE.alt || id0 !== id) return; seat(id); MYTHIC.look(id, at); if (own || !there) gDraw(); });
    // the list
    const L = E('div', A + `touch-action:pan-y;position:absolute;left:${c.LEFT};top:calc(58px + var(--t));bottom:calc(56px + var(--b));width:150px;overflow-y:auto;display:flex;flex-direction:column;gap:6px`, null, GU); L.dataset.keep = 'Mythic';
    for (const q of MY.LIST) { const n = MYTHIC.lv(q.id), b = E('button', '', null, L); b.className = 'myl sk' + (q.id === id ? ' on' : ''); b.style.cssText = 'height:auto;flex:none'; b.dataset.sk = q.id; b.innerHTML = pic(q.id, n ? MYTHIC.shown(q.id) : MY.MAX); E('b', '', q.name, b); if (q.car) E('u', '', CN[q.car], b).className = 'car'; E('u', '', null, b).innerHTML = n ? `Level ${n}` : gem(MY.COST[0]); b.onclick = () => { if (q.id === id) return; SK.look(null); GARAGE.face(); seat(q.id); MYTHIC.look(q.id, MYTHIC.lv(q.id) ? MYTHIC.shown(q.id) : MY.MAX); set(q.id, ''); if (!MYTHIC.lv(q.id) || MYTHIC.shown(q.id) === MY.MAX) show5(); }; }
    // the name
    const H = E('div', `position:absolute;left:calc(290px + var(--l));top:calc(60px + var(--t));right:calc(80px + var(--r))`, null, GU), rb = E('div', '', null, H); rb.className = 'mrib'; E('i', '', 'MYTHIC', rb); E('span', '', m.car ? `${CN[m.car]} only` : 'Any car', rb);
    const t = E('div', `background-image:url(${fill(m)});filter:drop-shadow(0 0 1px ${css3(m.hue, 1)}) drop-shadow(0 2px 9px ${css3(m.hue, .55)})`, m.name, H); t.className = 'mttl'; t.style.marginTop = '5px';
    { const W = at === 2 ? E('div', 'position:absolute;right:calc(74px + var(--r));top:calc(140px + var(--t));width:208px;text-align:right;text-shadow:0 1px 5px #000,0 0 2px #000;pointer-events:none', null, GU) : E('div', 'max-width:330px;margin-top:8px;text-shadow:0 1px 5px #000,0 0 2px #000', null, H); /* at level 2 the weapon stands where the words would be */ E('div', 'font:800 12px/1.2 Inter,system-ui,sans-serif', `Level ${at}: ${MY.STEPS[at - 1]}`, W); const d = E('div', 'font-size:12px;line-height:1.34;margin-top:2px;opacity:.96', c.msg || m.what[at - 1], W); if (c.msg) d.setAttribute('role', 'status'); }
    // the levels
    const R0 = E('div', A + 'position:absolute;right:calc(14px + var(--r));top:calc(60px + var(--t));bottom:calc(58px + var(--b));display:flex;flex-direction:column;justify-content:space-between;align-items:center', null, GU);
    MY.STEPS.forEach((s, i) => { const has = i < l, q = E('button', '', null, R0); q.className = 'mhex mlv' + (has ? ' has' : '') + (i + 1 === at ? ' on' : ''); q.style.cssText = 'border-radius:0;'; q.dataset.lvl = i + 1; q.setAttribute('aria-label', `Level ${i + 1}: ${s}${has ? '. Open' : `. ${MY.COST[i]} gems`}`); q.innerHTML = ICON[i] + `<s>${i + 1}</s>`; q.onclick = () => { seat(id); MYTHIC.look(id, i + 1); GARAGE.face(i > 1 && i < 4 ? 2.45 : .82); if (i > 3) show5(); if (i === 2) fin(); set(id, ''); }; });
    // Level 2 brings the weapon into it, level 3 the finisher: both are shown here, not only told.
    if (window.ARMS) { if (at === 2) ARMS.show(ARMS.gun()); else ARMS.hide(); }
    // the price
    const cost = MY.next(l), B = E('div', `position:absolute;left:calc(290px + var(--l));right:calc(76px + var(--r));bottom:calc(58px + var(--b));display:flex;justify-content:flex-end;pointer-events:none`, null, GU);
    const row = E('div', 'display:flex;gap:4px;flex:none', null, B), btn = (cls, html, fn) => { const b = E('button', A, null, row); b.className = 'mbuy ' + cls; b.innerHTML = html; if (fn) b.onclick = fn; else b.disabled = true; return b; };
    const open1 = (core) => {
      try { audio(); } catch (e) {} const lack = MYTHIC.buy(id, core); if (lack < 0) return; if (lack) return set(id, `You need ${lack.toLocaleString()} more gems. You get gems for every new level and in the season.`); seat(id); const moved = m.car && own ? own : ''; if (moved) { own = ''; save('apex-sel', curCar); }
      MYTHIC.wear(id); MYTHIC.look(id, l + 1); c.clunk(); FL.value = .8; GARAGE.face(l > 1 && l < 4 ? 2.45 : .82); if (l + 1 === MY.MAX) show5(); if (l + 1 === 3) fin(); set(id, `Level ${l + 1} is open, and on your ${CN[curCar]}. ${m.car ? moved ? `You are in the ${CN[curCar]} now.` : `It was made for this car.` : 'Your other cars can wear it too.'}`);
    };
    if (at === 3 && window.FINISH) { const b = btn('w', 'FINISHER', () => { try { audio(); } catch (e) {} seat(id); MYTHIC.look(id, 3); fin(); }); b.dataset.mfin = id; b.setAttribute('aria-label', 'See its finisher'); }
    if (at === MY.MAX) { const b = btn('w', 'VICTORY', () => { seat(id); MYTHIC.look(id, 5); GARAGE.face(.82); setTimeout(() => { if (lscr === 'market') MYTHIC.win(car); }, 90); }); b.dataset.mshow = id; b.setAttribute('aria-label', 'See its victory show'); }
    if (l && at <= l && (SK.worn() !== id || MYTHIC.shown(id) !== at || own)) { const b = btn('w', 'PUT IT ON', () => { seat(id); if (own) { own = ''; save('apex-sel', curCar); } MYTHIC.wear(id, at); c.clunk(); set(id, `On your ${CN[curCar]} now.`); }); b.dataset.mwear = id; } else if (!cost) btn('w', 'ON YOUR CAR');
    if (cost) { if (MYTHIC.st.cores) btn('w', `CORE (${MYTHIC.st.cores})`, () => open1(true)).dataset.core = id; const b = btn('', `LEVEL ${l + 1} &nbsp;${gem(cost).replace(/var\(--gem[^)]*\)/g, '#fff')}`, () => open1(false)); b.dataset.mbuy = id; if (WALLET.gems < cost) b.style.background = '#5b5c63'; }
  }
  window.MYTHPAGE = { page, pic, stage, fill, get borrowed() { return own; }, leave() { if (leaving) return; leaving = true; try { giveBack(); } finally { leaving = false; stage(''); } } };
})();
