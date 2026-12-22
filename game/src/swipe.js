// Finger scrolling for every list in the game. The browser's own scrolling can't be used: the page turns itself on
// its side when the phone is upright (the browser then expects the swipe along the wrong axis), and a swipe that
// starts on a button is ignored. So the browser's is switched off and each list follows the finger here.
(() => {
  const css = document.createElement('style'); css.textContent = '#stage,#stage *{touch-action:none!important;-webkit-tap-highlight-color:transparent}#stage button:active{filter:brightness(1.4) contrast(1.05)}'; document.head.appendChild(css);
  const stage = document.getElementById('stage'), START = 9; let s = null, glide = 0, eat = 0;
  const local = (e) => stage.classList.contains('rot') ? [e.clientY, -e.clientX] : [e.clientX, e.clientY];   // page to stage axes
  const roll = (el, h) => { const c = getComputedStyle(el); return h ? /auto|scroll/.test(c.overflowX) && el.scrollWidth > el.clientWidth + 2 : /auto|scroll/.test(c.overflowY) && el.scrollHeight > el.clientHeight + 2; };
  const find = (el, h) => { for (; el && el !== stage; el = el.parentElement) if (roll(el, h)) return el; return null; };
  const move = (o, d) => { if (o.h) o.el.scrollLeft -= d; else o.el.scrollTop -= d; };
  addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(glide); if (e.pointerType !== 'touch' || (s && !e.isPrimary)) return; s = null;
    if (!stage.contains(e.target) || e.target.closest('input,select,textarea,[data-k]')) return;
    const [a, b] = local(e); s = { id: e.pointerId, t: e.target, a, b, el: null, h: false, at: 0, v: 0, tm: e.timeStamp };
  }, true);
  addEventListener('pointermove', (e) => {
    if (!s || e.pointerId !== s.id) return; const [a, b] = local(e), da = a - s.a, db = b - s.b;
    if (!s.el) {
      if (Math.hypot(da, db) < START) return; s.h = Math.abs(da) > Math.abs(db); s.el = find(s.t, s.h);
      if (!s.el) { s = null; return; } s.at = s.h ? a : b; s.tm = e.timeStamp; return;
    }
    const p = s.h ? a : b, d = p - s.at, dt = Math.max(1, e.timeStamp - s.tm); move(s, d); s.v = s.v * .4 + d / dt * .6; s.at = p; s.tm = e.timeStamp;
  }, true);
  const up = (e) => {
    if (!s || e.pointerId !== s.id) return; const o = s; s = null; if (!o.el) return;
    eat = performance.now() + 350;                                       // the tap that ends a swipe is not a press
    let v = e.timeStamp - o.tm > 80 ? 0 : o.v, last = performance.now(), rest = 0;
    const go = (now) => { const dt = Math.min(40, now - last); last = now; rest += v * dt; const w = Math.trunc(rest); rest -= w; if (w) move(o, w); v *= Math.exp(-dt / 260); if (Math.abs(v) > .03) glide = requestAnimationFrame(go); };
    if (Math.abs(v) > .05) glide = requestAnimationFrame(go);
  };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('click', (e) => { if (performance.now() < eat) { eat = 0; e.stopPropagation(); e.preventDefault(); } }, true);
})();
