// Talking to your squad in Riftfall. The microphone stays off until the player turns it on, and only real players of the same
// squad hear it. Speech goes as 12 kHz sound at four bits a sample (about 8 KB a second, and nothing while nobody talks)
// through the same line as the match. Exposes window.RIFTVOICE {toggle, listen, heard, stop, on, off, talking, pack, unpack}.
(() => {
  const RATE = 12000, SIZE = 1536, STEPS = [7]; while (STEPS.length < 89) STEPS.push(Math.min(32767, Math.floor(STEPS[STEPS.length - 1] * 1.1 + 1))); const MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
  const turn = (st, n) => { const q = STEPS[st.i]; let d = q >> 3; if (n & 4) d += q; if (n & 2) d += q >> 1; if (n & 1) d += q >> 2; st.p = Math.max(-32768, Math.min(32767, st.p + (n & 8 ? -d : d))); st.i = Math.max(0, Math.min(88, st.i + MOVE[n & 7])); return st.p; };
  /** Samples (-1 to 1) to text and back. st: {p, i}, carried from one piece to the next. */
  function pack(f, st) { const at = [st.p, st.i], b = new Uint8Array(f.length >> 1); for (let k = 0; k < f.length; k++) { const d = Math.max(-1, Math.min(1, f[k])) * 32767 - st.p, q = STEPS[st.i]; let e = Math.abs(d), n = d < 0 ? 8 : 0; if (e >= q) { n |= 4; e -= q; } if (e >= q / 2) { n |= 2; e -= q / 2; } if (e >= q / 4) n |= 1; turn(st, n); b[k >> 1] |= k & 1 ? n << 4 : n; } let s = ''; for (const c of b) s += String.fromCharCode(c); return { v: btoa(s), s: at }; }
  function unpack(d) { if (!d || typeof d.v !== 'string' || d.v.length > 4000 || !Array.isArray(d.s)) return null; let s; try { s = atob(d.v); } catch (e) { return null; } const st = { p: Math.max(-32768, Math.min(32767, +d.s[0] || 0)), i: Math.max(0, Math.min(88, d.s[1] | 0)) }, f = new Float32Array(s.length * 2); for (let k = 0; k < s.length; k++) { const c = s.charCodeAt(k); f[k * 2] = turn(st, c & 15) / 32768; f[k * 2 + 1] = turn(st, c >> 4) / 32768; } return f; }

  let mic = null, busy = false, listen = true, turnNo = 0; const next = new Map(), talk = new Map(), now = () => performance.now();
  function stop() { turnNo++; if (mic) { try { mic.node.onaudioprocess = null; mic.node.disconnect(); mic.src.disconnect(); } catch (e) {} for (const t of mic.stream.getTracks()) t.stop(); } mic = null; talk.clear(); next.clear(); }
  /** Turns the microphone on or off. Resolves with '' or with what went wrong. */
  async function toggle() {
    if (mic) { stop(); return ''; } if (busy) return ''; const D = navigator.mediaDevices; if (!D || !D.getUserMedia) return 'This phone gives the game no microphone'; busy = true; const mineNo = turnNo;
    try {
      audio(); const stream = await D.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); if (mineNo !== turnNo) { for (const t of stream.getTracks()) t.stop(); return ''; } // the match ended while the phone was asking
      const src = A.createMediaStreamSource(stream), node = A.createScriptProcessor(2048, 1, 1), hush = A.createGain(), st = { p: 0, i: 0 }; let buf = new Float32Array(SIZE), n = 0, pos = 0, sum = 0, cnt = 0, open = 0; hush.gain.value = 0;
      node.onaudioprocess = (e) => {
        const x = e.inputBuffer.getChannelData(0), k = A.sampleRate / RATE; let p = 0; for (const s of x) p += s * s; if (Math.sqrt(p / x.length) > .011) open = now() + 450; for (const s of x) { sum += s; cnt++; if (++pos >= k) { pos -= k; buf[n++] = sum / cnt; sum = cnt = 0; if (n === SIZE) { n = 0; if (now() < open && window.RIFTLINE) { talk.set(-1, now()); RIFTLINE.say(pack(buf, st)); } } } }
      }; src.connect(node); node.connect(hush); hush.connect(A.destination); mic = { stream, src, node }; return '';
    } catch (e) { return e && e.name === 'NotAllowedError' ? 'The microphone is not allowed. Allow it in the settings of your phone' : 'No microphone found'; } finally { busy = false; }
  }
  /** Something a mate said. i: the number of their car. */
  function heard(i, d) { if (!listen) return; const f = unpack(d); if (!f || !f.length) return; talk.set(i, now()); try { audio(); const b = A.createBuffer(1, f.length, RATE), s = A.createBufferSource(), t = A.currentTime; b.copyToChannel(f, 0); s.buffer = b; s.connect(A.destination); let at = next.get(i) || 0; if (at < t + .02 || at > t + 1.2) at = t + .14; s.start(at); next.set(i, at + b.duration); } catch (e) { /* no sound here */ } }
  window.RIFTVOICE = { toggle, stop, heard, pack, unpack, hear(v) { listen = v; if (!v) talk.clear(); }, get listens() { return listen; }, get on() { return !!mic; }, talking: (i) => now() - (talk.get(i) || -1e9) < 350 };
})();
