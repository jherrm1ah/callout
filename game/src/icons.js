// The signs on the round buttons of Riftfall, drawn here as plain shapes in the colour of the text around them. Exposes window.ICONS(name, size).
(() => {
  const turn = (s) => s + `<g transform="rotate(180 24 24)">${s}</g>`, both = (s) => s + `<g transform="matrix(-1 0 0 1 48 0)">${s}</g>`, line = (w, s) => `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;
  const box = '<path d="M33 14.500V14a6 6 0 0 0-6-6H13a6 6 0 0 0-6 6v20a6 6 0 0 0 6 6h14a6 6 0 0 0 6-6v-.500" fill="none" stroke="currentColor" stroke-width="4.500"/>', dart = '<path d="M0-12 4-4V7L8 12H-8L-4 7V-4Z"/>';
  const S = {
    // a horned helmet: brow, horns and nose guard in one, and two cheek plates
    bulwark: '<path d="M24 12 17 14C12 14 8 11 7 3 1 11 3 19 11 22L20 26 22 31V38L24 42 26 38V31L28 26 37 22C45 19 47 11 41 3 40 11 36 14 31 14Z"/>' + both('<path d="M9 25 16 28.500V33L21 46 12 40 9 34Z"/>'),
    aim: `<g fill="none" stroke="currentColor" stroke-width="3.400"><circle cx="24" cy="24" r="16" stroke-dasharray="20.130 5" stroke-dashoffset="-2.500"/><circle cx="24" cy="24" r="9.500" stroke-dasharray="9.920 5" stroke-dashoffset="-2.500"/><path d="M24 2v14M24 32v14M2 24h14M32 24h14"/></g><circle cx="24" cy="24" r="2.800"/>`,
    reload: turn('<path d="M6 19.500C12 7 22 6 29.500 12L33 15 36.500 9.500 43 28.500 25.500 29.500 28.800 23.800 24.500 20C18.500 14.500 12 14 6 19.500Z"/>'),
    swap: turn(line(5, '<path d="M6 21v-1a7 7 0 0 1 7-7h18"/>') + '<path d="M31 5.500 43 13 31 20.500Z" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round"/>'),
    fire: '<g transform="rotate(-38 24 24)"><path d="M0 16.500h3.500v15H0zM5.500 17.500H25v13H5.500zM26.500 17.800 31 20v8l-4.500 2.200zM33 19.800h3c6 0 11 2.400 13 4.200-2 1.800-7 4.200-13 4.200h-3z"/><path d="M8 21h14.500" stroke="#0007" stroke-width="2"/></g>',
    slash: '<path d="M44 4C40 20 29 32 15 37L11 33C24 27 35 17 44 4Z"/>' + line(4, '<path d="M9 29 19 39M11.500 36.500 5 43"/>'),
    med: '<path d="M15 11V8.500A4.500 4.500 0 0 1 19.500 4h9A4.500 4.500 0 0 1 33 8.500V11H29V8H19v3ZM10 12.500H38V43H10ZM21 19v6h-6v6h6v6h6v-6h6v-6h-6v-6Z" fill-rule="evenodd"/>' + both('<path d="M7.500 12.500H7a6 6 0 0 0-6 6V37a6 6 0 0 0 6 6h.500Z"/>'),
    card: '<path d="M14 3H34a5 5 0 0 1 5 5V40a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM24 11 13 23.500h6.500V36h9V23.500H35Z" fill-rule="evenodd"/>',
    exit: box + '<path d="M18 20h15v-6.500L46 24 33 34.500V28H18Z"/>',
    enter: `<g transform="matrix(-1 0 0 1 48 0)">${box}</g><path d="M2 20h15v-6.500L30 24 17 34.500V28H2Z"/>`,
    ping: '<path d="M24 3a15 15 0 0 1 15 15c0 10-10 18-15 27C19 36 9 28 9 18A15 15 0 0 1 24 3Zm0 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z" fill-rule="evenodd"/>',
    mic: '<rect x="17" y="3" width="14" height="25" rx="7"/>' + line(4, '<path d="M10 21v1a14 14 0 0 0 28 0v-1M24 36v8M16 44h16"/>'),
    surge: '<path d="M4 8h9l12 16-12 16H4l12-16ZM22 8h9l12 16-12 16h-9l12-16Z"/>',
    shock: '<circle cx="24" cy="24" r="4.500"/>' + turn(line(4, '<path d="M15.500 17a11 11 0 0 1 17 0M8 11a20.500 20.500 0 0 1 32 0"/>')),
    emp: '<path d="M27 9 14 26.500h8.500L20 39 34 21h-8.500Z"/>' + turn(line(3.600, '<path d="M6 29A19 19 0 0 1 29 5.700"/>')),
    scan: line(3.600, '<path d="M40.500 14A19 19 0 1 1 34 7.700M31.500 17.500A10 10 0 1 1 28 14.800"/><path d="M24 24 38 8"/>') + '<circle cx="24" cy="24" r="3.200"/><circle cx="17" cy="31" r="2.600"/>',
    // the pedals: three arrows up, a brake disc with its caliper, and a steering wheel thrown both ways for the drift
    gas: [0, 13, 26].map((y) => `<path d="M24 ${y + 2} 41 ${y + 13}V${y + 21}L24 ${y + 10} 7 ${y + 21}V${y + 13}Z"/>`).join(''),
    brake: '<path d="M23 5A20 20 0 1 0 43 25H36.500A3 3 0 0 1 33.600 22.600 11 11 0 0 0 25.400 14.400 3 3 0 0 1 23 11.500ZM23 15.500A9.500 9.500 0 1 1 23 34.500 9.500 9.500 0 0 1 23 15.500ZM12.800 13.300A2 2 0 1 1 12.800 17.300 2 2 0 0 1 12.800 13.300ZM8.300 23A2 2 0 1 1 8.300 27 2 2 0 0 1 8.300 23ZM12.800 32.700A2 2 0 1 1 12.800 36.700 2 2 0 0 1 12.800 32.700ZM23 37.200A2 2 0 1 1 23 41.200 2 2 0 0 1 23 37.200ZM33.200 32.700A2 2 0 1 1 33.200 36.700 2 2 0 0 1 33.200 32.700Z" fill-rule="evenodd"/><circle cx="23" cy="25" r="5.500"/><path d="M27 2.500A1.500 1.500 0 0 1 28.700 1 21.500 21.500 0 0 1 47 19.300 1.500 1.500 0 0 1 45.500 21H38.200A15 15 0 0 0 27 9.800Z"/>',
    drift: line(4.600, '<circle cx="24" cy="26" r="13.500"/>') + '<circle cx="24" cy="26" r="4.600"/><g fill="none" stroke="currentColor"><path d="M12 24.500 24 26 36 24.500M24 27V38" stroke-width="4"/><path d="M5 17A21 21 0 0 1 18 5.500M43 17A21 21 0 0 0 30 5.500" stroke-width="3.600"/></g><path d="M1 14.500 10.500 17.500 3 24.500ZM47 14.500 37.500 17.500 45 24.500Z"/>',
    // a nitro bottle with its valve and two bands, fire coming out of it; it leans away from the bullet, which sits beside it
    nitro: '<g transform="rotate(-32 24 24) translate(2.600 1.300) scale(.9)"><path d="M20 0H28V3.500H26V6H22V3.500H20ZM24 7C30 7 33 10.500 33 15V17H15V15C15 10.500 18 7 24 7ZM15 19.500H33V29H15ZM15 31.500H33V33H15Z"/><path d="M16 35.500H32C34 41 29 43 28.500 49 26.500 47.500 25.800 46 25.500 44 24.500 47 23.500 49.500 21 52 21 46 14 42 16 35.500Z"/></g>',
    // somebody in the air, one knee up
    jump: '<circle cx="21" cy="6.500" r="5"/><path d="M17 12.500 27 11.500C30 12 31 14 30.500 17L29 27 18.500 27.500 17.500 20Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' + line(4.600, '<path d="M28.500 13.500 36 18.500 38.500 11.500M18.500 14.500 11.500 20.500 15.500 26"/>') + line(6, '<path d="M21 27 13.500 31 19.500 36.500"/>') + line(4.800, '<path d="M19.500 36.500 17.500 38.500M27 28 30.500 35.500 28.500 43.500 30 45.500"/>'),
    // somebody down on one knee
    crouch: '<circle cx="28.500" cy="9.500" r="5"/><path d="M24 15.500 33.500 15.500 37.500 29 27 31Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M1.500 14.500H12V12.500H22.500L29 15V20L22.500 19.500 20.500 24.500H17L17.500 19H12V17.500H1.500Z"/>' + line(4.200, '<path d="M32 18.500 27 24 20 21"/>') + line(5.600, '<path d="M29 30.500 17.500 29.500 16 42M35 30 40 38.500"/>') + line(4.800, '<path d="M16 43.500H10.500M40 39 30 43.500H42"/>'),
    swarm: `<g transform="translate(24 16)">${dart}</g><g transform="translate(11 32) scale(.86)">${dart}</g><g transform="translate(37 32) scale(.86)">${dart}</g>`,
  };
  window.ICONS = (n, size = 30) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" style="display:block;margin:0 auto">${S[n] || ''}</svg>`; window.ICONS.names = Object.keys(S);
  // The pedals on a touch screen. Nobody needs them on foot: there is a stick then (controls.js).
  const css = document.createElement('style'); css.textContent = '#cr button svg{pointer-events:none;filter:drop-shadow(0 1px 3px #000c)}#cr button i.w{display:none;font-style:inherit;pointer-events:none}'; document.head.appendChild(css);
  for (const [k, n] of [['up', 'gas'], ['down', 'brake'], ['drift', 'drift'], ['nitro', 'nitro']]) { const b = document.querySelector(`#cr [data-k=${k}]`); if (!b) continue; const w = b.textContent; b.setAttribute('aria-label', w); b.innerHTML = `<i class="w">${w}</i>${window.ICONS(n, 38)}`; }
})();
