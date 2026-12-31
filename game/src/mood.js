// The look of the lobby's cards and panels: dark charcoal and navy, a soft edge of light, and a glow in the colour of what is chosen.
// The room itself, the light under the car and the colour of the moment (--mood on the lobby, "r,g,b") are the garage's (garage.js).
// A card may carry a colour of its own: --c, also "r,g,b". Runs after everything that brings styles for the lobby.
(() => {
  if (!window.GARAGE || typeof GU === 'undefined') return;
  const css = document.createElement('style'); css.textContent = `
#gu{--mood:61,134,255;--edge:140,176,240}
#gu::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(75% 85% at 50% 52%,#0000 58%,#04070f78 100%),radial-gradient(42% 60% at 0 100%,rgba(48,104,255,.13),#0000 100%),radial-gradient(38% 56% at 100% 0,rgba(118,72,240,.13),#0000 100%),radial-gradient(38% 46% at 100% 100%,rgba(255,118,40,.08),#0000 100%)}
#gu .sk{border-radius:8px;background-color:#0f141f;box-shadow:inset 0 0 0 1px rgba(var(--c,var(--edge)),.34),0 6px 16px -8px #000}
#gu .sk>div:first-child{filter:brightness(1) saturate(.92)}
#gu .sk::before{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;background:linear-gradient(180deg,#0a122433,#0000 45%),radial-gradient(85% 60% at 50% 108%,rgba(var(--c,var(--edge)),.30),#0000 100%);box-shadow:inset 0 0 0 1px rgba(var(--c,var(--edge)),.34),inset 0 0 14px -2px rgba(var(--c,var(--edge)),.26)}
#gu .sk>b,#gu .sk>u,#gu .sk>span,#gu .sk>i,#gu .sk>.dot{z-index:2}#gu .sk>i{opacity:.7;box-shadow:0 0 8px 1px currentColor}
#gu .sk.on{outline:0;box-shadow:0 0 0 1.5px rgb(var(--c,var(--mood))),0 0 16px 1px rgba(var(--c,var(--mood)),.42)}
#gu .sk.on>div:first-child{filter:brightness(1.16) saturate(1)}
#gu .sk.on::before{background:radial-gradient(95% 75% at 50% 108%,rgba(var(--c,var(--mood)),.42),#0000 100%);box-shadow:inset 0 0 0 1px #ffffff5c,inset 0 0 18px -1px rgba(var(--c,var(--mood)),.5)}
#gu .vstg,#gu .mpn,#gu .vstrip,#gu [data-strip]{--lit:radial-gradient(70% 80% at 50% 46%,#7488ae,#364463 58%,#182136)!important}
#gu .vc{background:linear-gradient(90deg,#0d121ddb,#131a29c4);border-left-color:rgba(var(--edge),.26);color:#dfe7f6}
#gu .vc.on{color:#fff;border-left-color:rgb(var(--mood));background:linear-gradient(90deg,rgba(var(--mood),.46),rgba(var(--mood),.10) 78%),#131a29;box-shadow:inset 0 0 0 1px rgba(var(--mood),.38),0 0 16px -3px rgba(var(--mood),.55)}
#gu [data-side]{background:linear-gradient(165deg,#1b2539e6,#101725eb)!important;border-color:rgba(var(--edge),.24)!important;box-shadow:inset 0 0 26px -10px rgba(var(--mood),.4),0 12px 30px -14px #000}
#gu [data-mode]{border-color:rgba(var(--edge),.28)!important;box-shadow:inset 0 0 18px -5px rgba(var(--edge),.32),0 10px 24px -12px #000}
#gu [data-face]{background:rgba(var(--edge),.42)!important}#gu [data-face]>span>span{filter:brightness(.95) saturate(.92)}#gu [data-face][aria-pressed=true]{background:rgb(var(--mood))!important}#gu [data-face][aria-pressed=true]>span>span{filter:none}
#gu [data-face]>span::after{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 16px rgba(var(--edge),.25)}#gu [data-face][aria-pressed=true]>span::after{box-shadow:inset 0 0 20px rgba(var(--mood),.65)}
#gu [data-pick]{outline:0!important;border-color:rgba(var(--c,var(--edge)),.36)!important;box-shadow:inset 0 0 0 1px rgba(var(--c,var(--edge)),.36),inset 0 -14px 22px -14px rgba(var(--c,var(--edge)),.55)!important;--lit:radial-gradient(70% 80% at 50% 46%,#7488ae,#364463 58%,#182136)}#gu [data-pick=on]{border-color:rgb(var(--c,var(--mood)))!important;box-shadow:0 0 0 1.5px rgb(var(--c,var(--mood))),0 0 16px 1px rgba(var(--c,var(--mood)),.42),inset 0 0 18px -2px rgba(var(--c,var(--mood)),.5)!important}#gu [data-pick].lit{animation:moodIn .4s ease-out}
#mis .tb button{background:#131a29;border-color:rgba(122,160,230,.26)}#mis .tb button.on,#gu [data-tab=on]{color:#fff!important;border-color:rgba(var(--mood,61,134,255),.75)!important;background:linear-gradient(180deg,rgba(var(--mood,61,134,255),.42),rgba(var(--mood,61,134,255),.16)),#131a29!important;box-shadow:0 0 14px -3px rgba(var(--mood,61,134,255),.6)}
#mis .mc{background:#111724;border-color:rgba(122,160,230,.28);box-shadow:inset 0 0 20px -6px rgba(80,130,240,.4),0 10px 24px -12px #000}#mis .pic{background-color:#141b2a;filter:brightness(1.05)}#mis .pic:after{background:linear-gradient(180deg,#11172400 52%,#111724 100%)}#mis .mc.ok .pic{filter:grayscale(.8) brightness(.6)}#mis .all{background:#111724;border-color:rgba(122,160,230,.24)}#mis .wt{background:#0d121c;border-color:rgba(122,160,230,.26)}
#gu .sk.lit{animation:moodUp .42s ease-out}#gu .sk.lit::before{animation:moodIn .55s ease-out}#gu .sk.dim::before{animation:moodOut .4s ease-out}#gu .vc.lit,#gu [data-face].lit{animation:moodUp .42s ease-out}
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
