// The look of the lobby's cards and panels: charcoal, a soft edge of light, and a glow in the colour of what is chosen.
// The room itself, the light under the car and the colour of the moment (--mood on the lobby, "r,g,b") are the garage's (garage.js).
// A card may carry a colour of its own: --c, also "r,g,b". Runs after everything that brings styles for the lobby.
(() => {
  if (!window.GARAGE || typeof GU === 'undefined') return;
  const css = document.createElement('style'); css.textContent = `
#gu{--mood:217,74,56;--edge:168,173,181;--b0:var(--b)}#gu>*{--b:calc(var(--b0) + 6px)}
#gu::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(75% 85% at 50% 52%,#0000 58%,#0a040478 100%),radial-gradient(42% 60% at 0 100%,rgba(217,74,56,.16),#0000 100%),radial-gradient(38% 56% at 100% 0,rgba(190,40,36,.14),#0000 100%),radial-gradient(38% 46% at 100% 100%,rgba(236,100,60,.08),#0000 100%)}
#gu .sk{border-radius:4px;background-color:#17191d;box-shadow:inset 0 0 0 1px rgba(var(--c,var(--edge)),.34),0 6px 16px -8px #000}
#gu .sk>div:first-child{filter:brightness(1) saturate(.92)}
#gu .sk::before{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;background:linear-gradient(180deg,#1c0c0a33,#0000 45%),radial-gradient(85% 60% at 50% 108%,rgba(var(--c,var(--edge)),.30),#0000 100%);box-shadow:inset 0 0 0 1px rgba(var(--c,var(--edge)),.34),inset 0 0 14px -2px rgba(var(--c,var(--edge)),.26)}
#gu .sk>b,#gu .sk>u,#gu .sk>span,#gu .sk>i,#gu .sk>.dot{z-index:2}#gu .sk>i{opacity:.7;box-shadow:0 0 8px 1px currentColor}
#gu .sk.on{outline:0;box-shadow:0 0 0 1.5px #d3d7dd,0 0 16px 1px rgba(var(--c,var(--mood)),.42)}
#gu .sk.on>div:first-child{filter:brightness(1.16) saturate(1)}
#gu .sk.on::before{background:radial-gradient(95% 75% at 50% 108%,rgba(var(--c,var(--mood)),.42),#0000 100%);box-shadow:inset 0 0 0 1px #ffffff5c,inset 0 0 18px -1px rgba(var(--c,var(--mood)),.5)}
#gu .vstg,#gu .mpn,#gu .vstrip,#gu [data-strip]{--lit:radial-gradient(70% 80% at 50% 46%,#8f949c,#474b53 58%,#1d2025)!important}
#gu .vc{background:linear-gradient(90deg,#131519db,#1d2025c4);border-left-color:rgba(var(--edge),.26);color:#eceef1}
#gu .vc.on{color:#fff;border-left-color:#d3d7dd;background:linear-gradient(90deg,#686d76,#34383f 78%);box-shadow:inset 0 0 0 1px #a8adb566,0 4px 14px -4px #000c}
#gu [data-side]{background:linear-gradient(165deg,#23262ce6,#131519eb)!important;border-color:rgba(var(--edge),.24)!important;box-shadow:inset 0 0 26px -10px rgba(var(--mood),.4),0 12px 30px -14px #000}
#gu [data-mode]{border-color:rgba(var(--edge),.28)!important;box-shadow:inset 0 0 18px -5px rgba(var(--edge),.32),0 10px 24px -12px #000}
#gu [data-lk][data-face]{background:rgba(var(--edge),.42)!important}#gu [data-lk][data-face]>span>span{filter:brightness(.95) saturate(.92)}#gu [data-lk][data-face][aria-pressed=true]{background:#d3d7dd!important}#gu [data-lk][data-face][aria-pressed=true]>span>span{filter:none}
#gu [data-lk][data-face]>span::after{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 16px rgba(var(--edge),.25)}#gu [data-lk][data-face][aria-pressed=true]>span::after{box-shadow:inset 0 0 20px rgba(var(--mood),.65)}
#gu [data-pick]{outline:0!important;border-color:rgba(var(--c,var(--edge)),.36)!important;box-shadow:inset 0 0 0 1px rgba(var(--c,var(--edge)),.36),inset 0 -14px 22px -14px rgba(var(--c,var(--edge)),.55)!important;--lit:radial-gradient(70% 80% at 50% 46%,#8f949c,#474b53 58%,#1d2025)}#gu [data-pick=on]{border-color:#d3d7dd!important;box-shadow:0 0 0 1.5px #d3d7dd,0 0 16px 1px rgba(var(--c,var(--mood)),.42),inset 0 0 18px -2px rgba(var(--c,var(--mood)),.5)!important}#gu [data-pick].lit{animation:moodIn .4s ease-out}
/* Buttons: tactical black for what one came to do, gunmetal for the rest, a thin edge of steel, square corners. The colours stand on the buttons themselves all over the lobby; here they are read and dressed. */
#gu{--b1:linear-gradient(180deg,#2a2d33,#17191d 46%,#0f1114);--b2:linear-gradient(180deg,#444951,#34383f 46%,#292c32);--st:inset 0 0 0 1px #a8adb5a6,inset 0 1px 0 1px #ffffff1f}
#gu button:not(.cta):not(.vbuy):not(.sk):not([data-face]):not([data-pick]):not([data-tab]):is([style*="rgb(214, 32, 31)"],[style*="background: rgb(255, 255, 255)"]),#mis .tx button,#mis .ld button,#mis .mc:not(.ok):not(.wk) .tx button{background:var(--b1)!important;color:#fff!important;border:0!important;border-radius:4px!important;box-shadow:var(--st),0 6px 16px -8px #000}
#gu button:not(.cta):not(.vbuy):not(.sk):not([data-face]):not([data-pick]):not([data-tab]):is([style*="rgb(44, 122, 75)"],[style*="rgb(31, 157, 85)"],[style*="rgb(91, 92, 99)"],[style*="rgb(52, 54, 58)"],[style*="rgb(27, 28, 31)"],[style*="rgba(18, 19, 20, 0.8)"],[style*="rgb(233, 236, 240)"],[style*="rgb(42, 45, 51)"]){background:var(--b2)!important;color:#fff!important;border:0!important;border-radius:4px!important;box-shadow:var(--st)}
#gu .cta,#gu .vbuy,#gu .mbuy{isolation:isolate;position:relative;background:linear-gradient(180deg,#d3d7dd,#a8adb5 40%,#6d727a)!important;color:#fff!important;border-radius:0!important;box-shadow:none!important}
#gu .cta::before,#gu .vbuy::before,#gu .mbuy::before{content:"";position:absolute;inset:1.5px;z-index:-1;clip-path:inherit;background:var(--b1)}#gu .vbuy:disabled::before,#gu .mbuy:disabled::before,#gu .mbuy.w::before,#gu .vbuy[style*="rgb(74, 76, 84)"]::before{background:var(--b2)}#gu .cta::before{inset:2px}#gu .vbuy:disabled{color:#e3e6ea!important}#gu [data-side] .vbuy{clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}
#gu [data-side],#gu [data-mode],#mis .mc,#mis .all,#mis .wt{border-radius:5px!important}#gu .vc{border-radius:0 4px 4px 0}#mis .tb button,#gu [data-tab]{border-radius:4px!important}
#mis .tb button{background:#1d2025;border-color:rgba(168,173,181,.26)}#mis .tb button.on,#gu [data-tab=on]{color:#fff!important;border-color:#a8adb5!important;background:linear-gradient(180deg,#686d76,#3d424a)!important;box-shadow:0 4px 12px -5px #000c}
#mis .mc{background:#17191d;border-color:rgba(168,173,181,.28);box-shadow:inset 0 0 20px -6px rgba(217,74,56,.4),0 10px 24px -12px #000}#mis .pic{background-color:#1d2025;filter:brightness(1.05)}#mis .pic:after{background:linear-gradient(180deg,#17191d00 52%,#17191d 100%)}#mis .mc.ok .pic{filter:grayscale(.8) brightness(.6)}#mis .all{background:#17191d;border-color:rgba(168,173,181,.24)}#mis .wt{background:#131519;border-color:rgba(168,173,181,.26)}
#gu .sk.lit{animation:moodUp .42s ease-out}#gu .sk.lit::before{animation:moodIn .55s ease-out}#gu .sk.dim::before{animation:moodOut .4s ease-out}#gu .vc.lit,#gu [data-lk][data-face].lit{animation:moodUp .42s ease-out}
@keyframes moodUp{from{box-shadow:0 0 0 1px rgba(var(--edge),.3),0 0 0 0 rgba(var(--mood),0)}}@keyframes moodIn{from{opacity:.15}}@keyframes moodOut{from{background:radial-gradient(95% 75% at 50% 108%,rgba(var(--c,var(--mood)),.42),#0000 100%);box-shadow:inset 0 0 0 1px #ffffff5c,inset 0 0 18px -1px rgba(var(--c,var(--mood)),.5)}}
@media (prefers-reduced-motion:reduce){#gu .lit,#gu .lit::before,#gu .dim::before{animation:none}}`; document.head.appendChild(css);

  // The lobby is drawn anew at every tap. The card that has just been chosen comes up, the one before it goes down; the others stay as they are.
  const id = (e) => Object.values(e.dataset)[0] || '', had = {}, g0 = gDraw;
  gDraw = function () {
    GARAGE.tone(''); const r = g0.apply(this, arguments);
    for (const [k, on] of [['.sk', '.sk.on'], ['.vc', '.vc.on'], ['[data-face]', '[data-face][aria-pressed=true]'], ['[data-pick]', '[data-pick=on]']]) { const e = GU.querySelector(on), now = e ? id(e) : '', was = had[k]; had[k] = now; if (!e || !was || was === now) continue; e.classList.add('lit'); if (k === '.sk') for (const q of GU.querySelectorAll(k)) if (id(q) === was) q.classList.add('dim'); }
    return r;
  };
})();
