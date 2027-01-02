// Avatars: the picture that stands for you and for every rival, in place of initials. The cards are in shared/avatars.js.
// Some are free, some come with your level, the career, rewards or a Riftfall rank, and some are bought. They are chosen and bought in the Vault (vault.js). Exposes window.AVATAR.
(() => {
  const D = window.AVATARDATA; if (!D || !window.PICS || !window.MARKETDATA) return;
  const st = (() => { try { const s = JSON.parse(load('apex-avatar') || '{}') || {}; return { v: s.v, sel: D.clean(s.sel) || '', got: Array.isArray(s.got) ? D.renew(s.got, (k) => MARKETDATA.worth(...MARKETDATA.AVATARS[k])) : [] }; } catch (e) { return { sel: '', got: [] }; } })(), keep = () => save('apex-avatar', JSON.stringify(st)); keep();
  /** The highest Riftfall rank this player has ever had, 0 to 5. */
  const top = () => { try { const r = RIFTSIM.renew(JSON.parse(load('apex-rift') || '{}') || {}); return Math.max(r.had | 0, RIFTSIM.tier(Math.max(+r.top || 0, +r.pts || 0)).i); } catch (e) { return 0; } };
  const beaten = () => { try { return Math.min(6, Math.max(0, (JSON.parse(load('apex-career') || '{}') || {}).c | 0)); } catch (e) { return 0; } };
  const own = (id) => D.has(id, { got: st.got, level: window.LEVEL ? LEVEL.n : 1, career: beaten(), rank: top() });
  /** Cards that became premium stay with whoever had earned them. Once for every phone. */
  if (!st.v) { const have = { level: window.LEVEL ? LEVEL.n : 1, career: beaten(), rank: top() }; for (const [id, [k, n]] of Object.entries(D.EARNED)) if (have[k] >= n && !st.got.includes(id)) st.got.push(id); st.v = 1; keep(); }
  /** The one you show: the one you chose, otherwise The Coder. */
  const mine = () => st.sel && own(st.sel) ? st.sel : 'coder';
  const css = (id) => { const a = D.of(id) || D.of('coder'); return `background:#2b2d31 url(${PICS.avatars[a.sheet]}) ${D.place(a)}`; };
  /** A round picture, n pixels wide. more: extra style. */
  const img = (id, n = 32, more = '') => `<span class="ava" style="width:${n}px;height:${n}px;${css(id)};${more}" aria-hidden="true"></span>`;
  /** For a name: a rival's own card, or a steady one for everybody else. known: the avatar a real player chose. */
  const who = (name, known) => D.clean(known) || D.face(name);
  function give(id) { if (!D.of(id) || st.got.includes(id)) return false; st.got.push(id); keep(); return true; }
  const price = (id) => MARKETDATA.AVATARS[id];
  /** Buys one. Returns 0, how much is missing, or -1 when there is nothing to buy. */
  function buy(id) { const p = price(id); if (!p || own(id)) return -1; const lack = p[0] - WALLET.have(p[1]); if (lack > 0) return lack; if (!WALLET.take(p[1], p[0], 'avatar-' + id)) return -1; give(id); return 0; }
  function wear(id) { if (!own(id)) return false; st.sel = id; keep(); if (window.privateMatch && privateMatch.state.ws) privateMatch.hello(); return true; }

  { const c = document.createElement('style'); c.textContent = '.ava{display:inline-block;flex:none;border-radius:50%;vertical-align:middle}'; document.head.appendChild(c); }
  const CARDS = ['HARLOW', 'COLE', 'BRANDT', 'MERCER', 'ROURKE', 'KANE'], RANKS = () => window.RIFTSIM ? RIFTSIM.RANKS : [], how = (a) => a.kind === 'level' ? `Yours at level ${a.from}. You are level ${window.LEVEL ? LEVEL.n : 1}.` : a.kind === 'career' ? `Yours when you beat ${CARDS[a.from - 1]} under Rivals, in the Arena.` : a.kind === 'rank' ? `Yours when you reach ${RANKS()[a.from]} in ranked Riftfall.` : a.kind === 'gift' ? `From: ${a.from}.` : '';
  /** The cards in the order they are shown, under their headings; the fifty characters first, those for sale from the cheapest up. */
  const own50 = (a) => a.sheet === 'shadows' ? 2 : a.sheet === 'legends' ? 1 : 0, premium = (id) => Object.values(MARKETDATA.PREMIUM).some((l) => l.split(' ').includes(id)), groups = () => { const worth = (id) => MARKETDATA.worth(...price(id)); return [['Yours from the start', 'free'], ['Your level', 'level'], ['Rivals', 'career'], ['Rewards', 'gift'], ['Riftfall ranks', 'rank'], ['Premium', 'shop', 1], ['To buy', 'shop', 0]].map(([t, k, p]) => [t, D.LIST.filter((a) => a.kind === k && (k !== 'shop' || premium(a.id) === !!p)).sort((a, b) => (k === 'shop' || k === 'free') && own50(b) - own50(a) || (k === 'shop' ? worth(a.id) - worth(b.id) : (+a.from || 0) - (+b.from || 0)))]); };
  /** They live in the Vault, and nowhere else. */
  const open = () => VAULT.avatars();
  window.AVATAR = { D, css, img, who, mine, own, give, wear, buy, price, how, groups, premium, open, get st() { return st; } };
})();
