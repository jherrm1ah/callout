// The banner behind the player's name: three of the owner's twenty (tools/banners.py), free, drawn at random the first time and
// kept from then on with the account (apex-banner). They are chosen from in the Vault, under Avatars; whoever won the Ten Star badge has
// that banner too (game/src/badge.js). Exposes window.BANNER.
(() => {
  if (!window.PICS || !PICS.banners) return;
  const BASE = 'e6f0fa e3f0e0 fdece2 f0e5f5 feefcf fbeae9 def0ee eae6e2 d8e4f5 e2e9d9 fae9e1 ebe6f1 e7efe7 e0e9f0 faeae8 f7f2d8 d6e3eb fae5d9 deefeb f0e5f2'.split(' '), N = BASE.length, HAND = 3;
  /** {got: the three that were drawn, sel: the one in use or 'ten', ten: the Ten Star banner has been put up once} */
  const st = (() => { let s = null; try { s = JSON.parse(load('apex-banner')); } catch (e) {} const ok = (n) => Number.isInteger(n) && n >= 0 && n < N, got = [...new Set(s && Array.isArray(s.got) ? s.got.filter(ok) : [])].slice(0, HAND); while (got.length < HAND) { const n = Math.random() * N | 0; if (!got.includes(n)) got.push(n); } return { got, sel: s && (s.sel === 'ten' || got.includes(s.sel)) ? s.sel : got[0], ten: s && s.ten ? 1 : 0 }; })(), keep = () => save('apex-banner', JSON.stringify(st)); keep();
  /** Is the Ten Star banner up? It goes up by itself when it is won; after that the player chooses. */
  const won = () => !!window.BADGE && BADGE.has(), ten = () => { if (!won()) return false; if (!st.ten) { st.ten = 1; st.sel = 'ten'; keep(); } return st.sel === 'ten'; };
  const mine = () => st.got.includes(st.sel) ? st.sel : st.got[0], list = () => won() ? ['ten', ...st.got] : st.got.slice(), now = () => ten() ? 'ten' : mine();
  function wear(k) { if (!list().includes(k)) return false; st.sel = k; keep(); return true; }
  /** The picture at the right end, its own colour for the rest. It fills whatever holds it. */
  const plate = (i) => `<span aria-hidden="true" style="position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:7px;background:#${BASE[i]};box-shadow:0 1px 5px #0007"><i style="position:absolute;right:0;top:0;bottom:0;aspect-ratio:3;background:url(${PICS.banners}) ${i % 4 * 100 / 3}% ${(i >> 2) * 25}%/400% 500%;-webkit-mask:linear-gradient(90deg,#0000,#000 35%);mask:linear-gradient(90deg,#0000,#000 35%)"></i></span>`;
  const g0 = gDraw; gDraw = function () {
    const r = g0.apply(this, arguments), p = document.getElementById('pfp'); if (!p || ten()) return r;
    const q = p.parentElement, t = p.nextElementSibling; q.style.cssText += ';position:relative;isolation:isolate;margin:-2px 0 -2px -8px;padding:2px 62px 2px 8px;color:#15171c'; q.insertAdjacentHTML('afterbegin', plate(mine())); p.style.borderRadius = '7px';
    if (t) { if (t.children[1]) t.children[1].style.cssText += ';opacity:.85;font-weight:600'; if (t.children[2]) t.children[2].style.filter = 'invert(1)'; } return r;
  };
  window.BANNER = { N, st, mine, now, list, wear, ten, plate };
})();
