// The app only: is there a newer version on the site? A small button in the garage says so, one tap fetches the files that
// changed, and the game starts again with them. When the phone side of the app is too old for it, the button gets the new app.
(() => {
  const APP = window.APEXAPP; if (!APP || !APP.version || typeof GU === 'undefined' || !window.MODES) return;
  const mb = (n) => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB`, esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), pg = MODES.page(), $m = document.getElementById('m');
  let next = null, got = false, busy = false, asked = false, apk = 0, looked = 0;                 // next: the site's list, when it is newer
  const css = document.createElement('style'); css.textContent = `#upd{position:absolute;left:50%;transform:translateX(-50%);top:calc(10px + var(--t,0px));z-index:6;display:none;align-items:center;gap:8px;min-height:44px;padding:0 18px;border:0;border-radius:22px;background:#fff;color:#0a0f18;font:700 14px Inter,system-ui,sans-serif;box-shadow:0 6px 24px #0008}#upd i{width:9px;height:9px;border-radius:50%;background:#1696c9}#upbar{height:8px;border-radius:4px;background:#ffffff26;overflow:hidden;margin:12px 0}#upbar b{display:block;height:100%;width:0;background:#4dd8ff;transition:width .2s}`; document.head.appendChild(css);
  const chip = document.createElement('button'); chip.id = 'upd'; chip.innerHTML = '<i></i>Update available'; chip.onclick = () => got ? APP.restart() : open(); document.getElementById('stage').appendChild(chip);
  const row = document.createElement('button'); row.onclick = () => { if (got) return APP.restart(); if (next) return open(); if (busy) return; asked = true; row.textContent = `Version ${APP.version.name}: looking for a newer one`; look(); }; const label = () => { row.textContent = next ? `Version ${APP.version.name}: ${next.name} is available` : `Version ${APP.version.name}: check for updates`; }; label(); $m.appendChild(row);
  const look = () => { looked = Date.now(); APP.look(); };
  const say = (h) => { const e = pg.el.querySelector('#upsay'); if (e) e.innerHTML = h; };
  function open() {
    const old = next.native > apk, list = (Array.isArray(next.news) ? next.news : []).slice(0, 5).map((t) => `<li>${esc(t)}</li>`).join('');
    pg.open(`<b style="font-size:19px">RIFT3 ${esc(next.name)}</b><ul style="margin:10px 0;padding-left:20px;line-height:1.5">${list}</ul><div id="upsay"><p style="margin:0 0 10px">${old ? 'This one needs the new app. It downloads in your browser; then open the file to install it. Your cars and credits stay.' : `You have ${esc(APP.version.name)}. The game starts again when it is done. Your cars and credits stay.`}</p></div><div style="display:flex;gap:8px"><button class="on" data-go>${old ? 'Download the app' : 'Update now'}</button><button data-x>Later</button></div>`);
    const go = pg.el.querySelector('[data-go]'); go.onclick = () => { if (old) { location.href = APP.site + 'rift3.apk'; return; } if (busy) return; busy = true; go.disabled = true; go.textContent = 'Updating'; say('<p style="margin:0">Getting the new files</p><div id="upbar"><b></b></div>'); APP.update(); };
  }
  APP.onUpdate = (type, id, d) => {
    if (type === 'update') {
      let j = null; try { j = JSON.parse(d); } catch (e) { return; } apk = id; next = j && j.n > APP.version.n && (j.native <= id || j.apk) ? j : null; label();
      if (asked) { asked = false; if (next) open(); else row.textContent = `Version ${APP.version.name}: this is the newest`; }
    } else if (type === 'update-none') { if (asked) { asked = false; row.textContent = `Version ${APP.version.name}: no internet right now`; } }
    else if (type === 'updating') { const b = pg.el.querySelector('#upbar b'); if (b) b.style.width = id + '%'; }
    else if (type === 'updated') { say('<p style="margin:0">Done. Starting again.</p>'); got = true; chip.innerHTML = '<i></i>Restart to update'; setTimeout(() => { if (garage && !run && pg.el.style.display === 'flex') APP.restart(); }, 500); }
    else if (type === 'update-failed') { busy = false; say('<p style="margin:0 0 10px">The update did not come through. Check your connection and try again; you can play on as you are.</p>'); const go = pg.el.querySelector('[data-go]'); if (go) { go.disabled = false; go.textContent = 'Try again'; } }
  };
  const seen = () => next && garage && lscr === 'home' && !(window.MODES.on) && !document.getElementById('ld');
  setInterval(() => { const s = seen() ? 'flex' : 'none'; if (chip.style.display !== s) chip.style.display = s; if (garage && !run && !busy && Date.now() - looked > 30 * 60e3 && looked) look(); }, 400);
  const ready = setInterval(() => { if (document.getElementById('ld')) return; clearInterval(ready); APP.fine(); setTimeout(look, 1500); }, 300);
})();
