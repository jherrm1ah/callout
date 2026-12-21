// Engine voices. Each car gets its own engine character, built in Web Audio
// around the recorded engine loop: cylinder count sets the firing note, an EQ
// and drive stage set the exhaust tone, and turbo, supercharger or electric
// motor layers sit on top. Upgrades change the voice: engine stages open up
// the exhaust (more bass, drive and overrun crackle), nitro stages make the
// turbo louder, transmission stages add ignition-cut pops on upshifts and
// straight-cut gear whine, and weight stages strip sound deadening.
(() => {
  if (typeof audio !== 'function' || typeof sound !== 'function') return;
  const g = (k, d) => { try { const r = eval(k); return r === undefined ? d : r; } catch (e) { return d; } };

  const VOICES = {
    concept:  { label: 'Twin-turbo V6 hybrid', cyl: 6,  idle: .62, span: 1.08, low: 3, pf: 450, pg: 3,  hi: 1,  synth: .10, turbo: .6, sc: 0,  burble: 0,  crackle: .3, ev: .25 },
    veyronis: { label: 'Quad-turbo W16',       cyl: 16, idle: .50, span: .88,  low: 6, pf: 260, pg: 4,  hi: -2, synth: .07, turbo: 1,  sc: 0,  burble: 0,  crackle: .1 },
    auron:    { label: 'Naturally aspirated V10', cyl: 10, idle: .72, span: 1.38, low: 0, pf: 950, pg: 6, hi: 4, synth: .13, turbo: 0, sc: 0, burble: 0, crackle: .35 },
    b8v:      { label: 'Cross-plane V8',       cyl: 8,  idle: .54, span: 1.0,  low: 8, pf: 300, pg: 5,  hi: 0,  synth: .16, turbo: 0,  sc: 0,  burble: 1,  crackle: .6 },
    b8k:      { label: 'Supercharged V8',      cyl: 8,  idle: .52, span: 1.02, low: 7, pf: 340, pg: 4,  hi: 1,  synth: .14, turbo: 0,  sc: .9, burble: .6, crackle: .4 },
    b8z:      { label: 'Dual electric motors', electric: true },
  };
  const FALLBACK = ['concept', 'auron', 'b8v', 'veyronis'];
  const STAGES = ['Stock exhaust', 'Stage 1 exhaust', 'Stage 2 exhaust and intake', 'Stage 3 straight pipes'];
  const EV_STAGES = ['Stock inverter', 'Stage 1 inverter', 'Stage 2 inverter', 'Stage 3 race inverter'];
  function voiceFor(id) {
    if (VOICES[id]) return VOICES[id];
    let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return VOICES[FALLBACK[Math.abs(h) % FALLBACK.length]];
  }

  let V = null; // the audio graph, built on first use
  function build() {
    const A = g('A'), snd = g('snd'); if (!A || !snd) return null;
    const gain = (v, to) => { const n = A.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const filt = (type, f, q, to, db) => { const n = A.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (db != null) n.gain.value = db; if (to) n.connect(to); return n; };
    const osc = (type, f, to) => { const o = A.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
    const nb = A.createBuffer(1, A.sampleRate, A.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    const comp = A.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; comp.connect(snd.out);
    const cabin = filt('lowpass', 20000, .5, comp);          // muffles the exterior note in cockpit view
    const master = gain(0, cabin);
    const shaper = A.createWaveShaper(); shaper.oversample = '2x'; shaper.connect(master);
    const high = filt('highshelf', 3000, .7, shaper, 0), peak = filt('peaking', 400, 1.2, high, 0), low = filt('lowshelf', 140, .7, peak, 0);
    const bus = gain(1, low);

    const clipG = gain(0, bus);
    const synthLP = filt('lowpass', 800, 1.5, null), am = gain(.75, synthLP), synthG = gain(0, bus);
    synthLP.connect(synthG);
    const fire = osc('sawtooth', 60, am), fire2 = osc('square', 120, am);
    const lfoG = gain(0); lfoG.connect(am.gain); const lfo = osc('sine', 30, lfoG);

    const turboBP = filt('bandpass', 3000, 8, null), turboG = gain(0, master); turboBP.connect(turboG);
    const turbo = osc('sine', 3000, turboBP);
    const scG = gain(0, bus), sc = osc('triangle', 800, scG);
    const evG = gain(0, master), ev1 = osc('sine', 300, evG), ev2 = osc('sine', 450, gain(.35, evG)), ev3 = osc('sawtooth', 9000, filt('bandpass', 9000, 20, gain(.05, evG)));
    const whineG = gain(0, master), whine = osc('sine', 600, whineG);
    const mechG = gain(0, master); { const n = A.createBufferSource(); n.buffer = nb; n.loop = true; n.connect(filt('bandpass', 2800, 1.2, mechG)); n.start(); }
    const popBus = filt('bandpass', 1100, 1.4, master);

    return { A, gain, filt, nb, comp, cabin, master, shaper, high, peak, low, bus, clipG, synthLP, am, synthG, fire, fire2, lfo, lfoG,
      turbo, turboBP, turboG, sc, scG, ev1, ev2, ev3, evG, whine, whineG, mechG, popBus, clip: null, drive: -1, key: '' };
  }

  function curve(k) {
    const n = 1024, c = new Float32Array(n), d = Math.tanh(k);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / d; }
    return c;
  }

  function pop(amount, len) {
    const { A, nb, popBus } = V, t = A.currentTime, s = A.createBufferSource(), e = A.createGain();
    s.buffer = nb; s.playbackRate.value = .6 + Math.random() * .8;
    e.gain.setValueAtTime(amount, t); e.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(e); e.connect(popBus); popBus.frequency.setValueAtTime(700 + Math.random() * 1600, t);
    s.start(t, Math.random() * .8); s.stop(t + len + .02);
  }
  function blowOff(amount) {
    const { A, nb, master } = V, t = A.currentTime, s = A.createBufferSource(), e = A.createGain(), f = A.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 1800; s.buffer = nb; s.loop = true;
    e.gain.setValueAtTime(amount, t); e.gain.exponentialRampToValueAtTime(.001, t + .45);
    s.connect(f); f.connect(e); e.connect(master); s.start(t); s.stop(t + .5);
  }

  // Toast for car swaps and upgrades, so the player knows the sound changed.
  const toast = document.createElement('div');
  toast.style.cssText = 'position:absolute;left:50%;top:18%;transform:translateX(-50%);padding:10px 18px;border-radius:10px;background:#0b1220d8;color:#eef2f7;font:600 14px Inter,system-ui,sans-serif;letter-spacing:.02em;pointer-events:none;opacity:0;transition:opacity .4s;z-index:40;text-align:center';
  (document.getElementById('stage') || document.body).appendChild(toast);
  let toastT = 0;
  function say(html) { toast.innerHTML = html; toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => toast.style.opacity = 0, 2600); }

  let spool = 0, prevThr = false, prevGear = 0, cut = 0, blip = 0, lastKey = '', lastUp = '';
  function stageLine(p, up) { return (p.electric ? EV_STAGES : STAGES)[up.engine | 0]; }

  function drive() {
    const A = g('A'); if (!A || A.state !== 'running') return;
    if (!V) { V = build(); if (!V) return; const eg = g('engG'), sg = g('snd'); try { if (eg) eg.disconnect(); if (sg && sg.eg) sg.eg.disconnect(); } catch (e) {} }
    const eg = g('engG'); if (eg && !V.cut1) { try { eg.disconnect(); } catch (e) {} V.cut1 = true; }
    const clips = g('clips', {});
    if (!V.clip && clips.engine) { const s = A.createBufferSource(); s.buffer = clips.engine; s.loop = true; s.connect(V.clipG); s.start(); V.clip = s; }

    const id = g('curCar', 'concept'), p = voiceFor(id), UP = g('UP', {});
    const e = (UP.engine || 0) / 3, n = (UP.nitro || 0) / 3, tr = (UP.transmission || 0) / 3, w = (UP.weight || 0) / 3;
    const key = id + ':' + (UP.engine | 0) + (UP.nitro | 0) + (UP.transmission | 0) + (UP.weight | 0);
    const garage = g('garage', false), inside = g('inside', false), run = g('run', false), K = g('K', {});

    // Voice changed: new car or a bought upgrade.
    if (key !== V.key) {
      const first = !V.key, sameCar = V.key.split(':')[0] === id; V.key = key;
      const k = 1.1 + (p.electric ? 0 : (p.synth || .1) * 4 + e * 2.4);
      if (Math.abs(k - V.drive) > .01) { V.shaper.curve = curve(k); V.drive = k; }
      if (!first) {
        const name = (g('CN', {})[id]) || id;
        say(sameCar ? `<b>${name}</b><br><small>${stageLine(p, UP)} · sound upgraded</small>` : `<b>${name}</b><br><small>${p.label} · ${stageLine(p, UP)}</small>`);
        if (garage) blip = 1;
      }
    }

    const t = A.currentTime, set = (prm, val, tc = .05) => prm.setTargetAtTime(val, t, tc);
    let rpm, thr;
    if (garage) {
      blip = Math.max(0, blip - 1 / 60 * 1.4);
      const on = g('engineOn', false);
      rpm = Math.max(on ? g('rev', 0) : 0, blip > 0 ? Math.sin(Math.min(1, blip) * Math.PI) * .75 : 0);
      thr = g('revHeld', false) || blip > .5;
      set(V.master.gain, on || blip > 0 ? .55 + e * .2 : 0, .08);
    } else {
      rpm = Math.max(0, Math.min(1, (g('RPM', 1000) - 1000) / 7000));
      thr = !!K.up && run;
      set(V.master.gain, run ? .55 + e * .25 + w * .1 : 0, .1);
    }
    set(V.cabin.frequency, inside && !garage ? 1700 + w * 2500 : 20000, .1);

    // Gear changes: ignition cut on upshifts, louder with transmission stages.
    const gear = g('G', 0);
    if (!garage && gear > prevGear && thr && rpm > .45) { cut = .09 - tr * .04; if (!p.electric && tr > 0) pop(.25 + tr * .5, .06); }
    prevGear = gear; cut = Math.max(0, cut - 1 / 60);
    const cutF = cut > 0 ? .25 : 1;

    if (p.electric) {
      set(V.clipG.gain, 0); set(V.synthG.gain, 0); set(V.turboG.gain, 0); set(V.scG.gain, 0); set(V.lfoG.gain, 0);
      const f = 180 + rpm * (3600 + e * 1800);
      set(V.ev1.frequency, f, .03); set(V.ev2.frequency, f * 1.5, .03); set(V.ev3.frequency, 7000 + e * 4000 + rpm * 2000, .03);
      set(V.evG.gain, (.1 + rpm * .35 + (thr ? .12 : 0)) * (1 + e * .8), .05);
      for (const f of [V.low, V.peak, V.high]) set(f.gain, 0);
    } else {
      set(V.evG.gain, (p.ev || 0) * (thr ? .08 + rpm * .12 : .02) * (1 + e));
      set(V.ev1.frequency, 400 + rpm * 2600, .03); set(V.ev2.frequency, (400 + rpm * 2600) * 1.5, .03);
      if (V.clip) set(V.clip.playbackRate, p.idle + rpm * p.span, .04);
      set(V.clipG.gain, (thr ? 1 : .55) * cutF, .03);
      const rpmAbs = 1000 + rpm * 7000, fireF = rpmAbs * p.cyl / 120;
      set(V.fire.frequency, fireF, .03); set(V.fire2.frequency, fireF * 2.006, .03);
      set(V.synthLP.frequency, 300 + rpm * 1800 + (thr ? 600 : 0) + e * 800, .05);
      set(V.synthG.gain, (p.synth + e * .07) * (thr ? 1 : .5) * cutF, .03);
      // Cross-plane burble: uneven firing heard as amplitude wobble at half the firing rate.
      set(V.lfo.frequency, fireF / 2 * (1 + (Math.random() - .5) * .04), .02);
      set(V.lfoG.gain, p.burble * (.35 + e * .2) * (1 - rpm * .6), .05);
      set(V.low.gain, p.low + e * 6, .2); set(V.peak.frequency, p.pf, .2); set(V.peak.gain, p.pg + e * 2, .2); set(V.high.gain, p.hi + e * 2, .2);
      // Turbo: spools with throttle and revs, whistles, and dumps on lift.
      const target = thr ? Math.min(1, rpm * 1.4) : 0;
      spool += (target - spool) * (thr ? .035 : .12);
      if (p.turbo && prevThr && !thr && spool > .45) blowOff((.12 + n * .25) * p.turbo);
      set(V.turbo.frequency, 1600 + spool * 6200, .05);
      set(V.turboG.gain, p.turbo * spool * (.05 + n * .08 + e * .03), .05);
      set(V.sc.frequency, 300 + rpm * 2800, .03);
      set(V.scG.gain, p.sc * (.03 + rpm * .07) * (1 + e * .7 + n * .4) * (thr ? 1 : .4), .04);
      // Overrun crackle off throttle at high revs; more with exhaust stages.
      const cr = p.crackle * (.2 + e * 1.4);
      if (!thr && rpm > .35 && Math.random() < cr * .12) pop(.15 + Math.random() * (.2 + e * .5), .03 + Math.random() * .05);
    }
    prevThr = thr;

    // Straight-cut gear whine from stage 2 transmission; mechanical noise as deadening comes out.
    const sp = Math.abs(g('v', 0));
    set(V.whine.frequency, 200 + sp * (18 + gear * 2), .05);
    set(V.whineG.gain, garage ? 0 : Math.max(0, tr - .4) * .05 * Math.min(1, sp / 20), .1);
    set(V.mechG.gain, w * .03 * (.3 + rpm), .1);
  }

  const orig = sound;
  sound = function () { orig.apply(this, arguments); try { drive(); } catch (err) { if (!window.__engErr) { window.__engErr = err; console.warn('engine voice', err); } } };

  window.engineVoice = { VOICES, voiceFor, get graph() { return V; }, say };
})();
