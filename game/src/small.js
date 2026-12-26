// On a phone the garage pages are drawn a size smaller, all of them alike, so the car has the screen and not the cards.
// The layer the pages live on is made bigger by as much as it is shrunk, so every page still reaches the edges. Bigger
// screens (tablets, computers) are left as they are.
(() => {
  if (typeof GU === 'undefined') return; GU.id = 'gu'; const Z = .87, env = (s) => `calc(env(safe-area-inset-${s},0px)/${Z})`;
  const css = document.createElement('style'); css.textContent = `@media (max-height:520px),(max-width:520px){#gu{right:auto!important;bottom:auto!important;width:${100 / Z}%;height:${100 / Z}%;scale:${Z};transform-origin:0 0;--l:${env('left')};--r:${env('right')};--t:${env('top')};--b:${env('bottom')}}#stage.rot #gu{--l:${env('top')};--r:${env('bottom')};--b:${env('left')};--t:${env('right')}}}`;
  document.head.appendChild(css);
})();
