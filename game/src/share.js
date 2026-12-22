// The picture after a race: your car as it stands on the track, the result, and what happened on the phone.
// Made here on the device; it goes nowhere unless you share or save it.
(() => {
  if (!window.MODES || !window.callout) return;
  const CO = window.callout, W = 1080, H = 1350, pg = MODES.page(); let t0 = Date.now(), url = '';
  const reset0 = reset; reset = function () { t0 = Date.now(); return reset0.apply(this, arguments); };
  const SAY = { busted: (n) => `I called ${n}'s bluff`, duel: (n) => `${n} dared me. I said bring it`, burned: (n) => `I called ${n} a liar. I was wrong`, fooled: (n) => `${n} fooled me on the phone`, missed: (n) => `I let ${n} ring out` }, RANK = ['busted', 'duel', 'burned', 'fooled', 'missed'];
  const call = () => { const h = CO.state.hist.filter((c) => c.at >= t0 && SAY[c.outcome]).sort((a, b) => RANK.indexOf(a.outcome) - RANK.indexOf(b.outcome))[0]; return h ? SAY[h.outcome](h.rival) : ''; };
  const NTH = ['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
  function draw(res, place, laps) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), gl = R.domElement;
    // Take the shot with the car in the middle, then put the camera back.
    const cp = cam.position.clone(), cq = cam.quaternion.clone(), was = [cam.aspect, cam.fov, R.getPixelRatio()], sz = R.getSize(new THREE.Vector2()), a = car.rotation.y + .62, p = car.position, hid = [];
    cam.position.set(p.x + Math.sin(a) * 6.2, p.y + 1.35, p.z + Math.cos(a) * 6.2); cam.lookAt(p.x, p.y + .62, p.z); cam.updateMatrixWorld(); for (const b of bots) if (b.g.visible && b.g.position.distanceToSquared(cam.position) < 60) { b.g.visible = false; hid.push(b); }
    try { R.setPixelRatio(1); R.setSize(W, 860, false); cam.aspect = W / 860; cam.fov = 44; cam.updateProjectionMatrix(); R.render(S, cam); g.drawImage(gl, 0, 150, W, 860); } catch (e) { console.warn('picture', e); }
    R.setPixelRatio(was[2]); R.setSize(sz.x, sz.y, false); cam.aspect = was[0]; cam.fov = was[1]; cam.updateProjectionMatrix(); cam.position.copy(cp); cam.quaternion.copy(cq); cam.updateMatrixWorld(); hid.forEach((b) => { b.g.visible = true; });
    const fade = (y0, y1, a0, a1) => { const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, `rgba(8,13,22,${a0})`); f.addColorStop(1, `rgba(8,13,22,${a1})`); g.fillStyle = f; g.fillRect(0, y0, W, y1 - y0); };
    g.fillStyle = '#080d16'; g.fillRect(0, 0, W, 150); g.fillRect(0, 1008, W, H - 1008); fade(149, 330, 1, 0); fade(760, 1010, 0, 1);
    const F = (w, s, i) => `${i ? 'italic ' : ''}${w} ${s}px Inter,system-ui,sans-serif`, fit = (t, w, s, i, x0, y0, max) => { g.font = F(w, s, i); while (g.measureText(t).width > max && s > 20) g.font = F(w, s -= 3, i); g.fillText(t, x0, y0); };
    g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = F(900, 54, 1); g.fillText('APEX RUN', 60, 100); g.textAlign = 'right'; g.font = F(700, 28); g.fillStyle = '#ffffffb0'; g.fillText(((MODES.on && MODES.on.name) || (duel ? 'Two-Car Duel' : 'Circuit Race')).toUpperCase(), W - 60, 96); g.textAlign = 'left';
    const big = res && res.badge || NTH[place] || 'P' + place, says = call(), track = (MAPS[MODES.mapNow()] || MAPS[0]).n;
    g.fillStyle = '#fff'; fit(big, 900, 190, 1, 56, 1010, 620); g.textAlign = 'right'; g.font = F(900, 46, 1); g.fillText(CN[curCar].toUpperCase(), W - 60, 950); g.font = F(600, 32); g.fillStyle = '#ffffffc0'; g.fillText(track, W - 60, 1000); g.textAlign = 'left';
    const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`, info = res && res.line || `Time ${clock(time)}` + (laps && laps.length > 1 ? `   Best lap ${clock(Math.min(...laps))}` : '');
    g.fillStyle = '#4dd8ff'; g.fillRect(60, 1046, 90, 8); g.fillStyle = '#fff'; if (says) { fit(says, 900, 62, 1, 60, 1140, W - 120); g.fillStyle = '#ffffffc0'; fit(info, 600, 36, 0, 60, 1200, W - 120); } else fit(info, 900, 54, 1, 60, 1140, W - 120);
    g.fillStyle = '#ffffff90'; g.font = F(600, 30); g.fillText('Your rival calls you. Call their bluff.', 60, 1290); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(location.host, W - 60, 1290); return { c, says: says || info };
  }
  function open(res, place, laps) {
    const { c, says } = draw(res, place, laps); c.toBlob((blob) => {
      if (!blob) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); const file = new File([blob], 'apex-run.jpg', { type: 'image/jpeg' }), can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      pg.open(`<div style="display:flex;gap:14px;align-items:center"><img src="${url}" alt="Your race picture" style="height:min(300px,72vh);max-width:55%;object-fit:contain;border-radius:8px;flex:none"><div style="flex:1;display:flex;flex-direction:column;gap:8px"><b style="font-size:17px">Your picture</b><p style="margin:0">${can ? 'Post it, or keep it on your phone.' : 'Save it, then post it anywhere.'}</p>${can ? '<button class="on" data-go>Share</button>' : ''}<button data-save${can ? '' : ' class="on"'}>Save</button><button data-x>Close</button></div></div>`);
      const s = pg.el.querySelector('[data-go]'); if (s) s.onclick = () => navigator.share({ files: [file], text: `${says}. Apex Run, ${window.APEXAPP ? APEXAPP.site : location.origin}` }).catch(() => {});
      pg.el.querySelector('[data-save]').onclick = () => { if (window.APEXAPP) return APEXAPP.save(blob); const l = document.createElement('a'); l.href = url; l.download = 'apex-run.jpg'; l.click(); };
    }, 'image/jpeg', .9);
  }
  window.SHARE = { open, draw, call };
})();
