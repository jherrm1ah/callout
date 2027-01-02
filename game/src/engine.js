// Engine voices. Each car gets its own engine character: loops worked out from the
// way its cylinders fire (shared/growl.js), with the recorded engine far behind them: cylinder count sets the firing note, an EQ
// and drive stage set the exhaust tone, and turbo, supercharger or electric
// motor layers sit on top. Upgrades change the voice: engine stages open up
// the exhaust (more bass, drive and overrun crackle), nitro stages make the
// turbo louder, transmission stages add ignition-cut pops on upshifts and
// straight-cut gear whine, and weight stages strip sound deadening.
(() => {
  let out = null, loud = 1; try { const n = localStorage.getItem('apex-engvol'); if (n !== null && n >= 0 && n <= 150) loud = n / 100; } catch (e) {}
  if (typeof audio !== 'function' || typeof sound !== 'function') return;
  const g = (k, d) => { try { const r = eval(k); return r === undefined ? d : r; } catch (e) { return d; } };

  const VOICES = {
    concept:  { label: 'Twin-turbo V6 hybrid', cyl: 6,  idle: .62, span: 1.08, low: 3, pf: 450, pg: 3,  hi: 1,  synth: .10, turbo: .6, sc: 0,  burble: 0,  crackle: .3, ev: .25 },
    veyronis: { label: 'Quad-turbo W16',       cyl: 16, idle: .50, span: .88,  low: 6, pf: 260, pg: 4,  hi: -2, synth: .07, turbo: 1,  sc: 0,  burble: 0,  crackle: .1 },
    auron:    { label: 'Naturally aspirated V10', cyl: 10, idle: .72, span: 1.38, low: 0, pf: 950, pg: 6, hi: 4, synth: .13, turbo: 0, sc: 0, burble: 0, crackle: .35 },
    b8v:      { label: 'Cross-plane V8',       cyl: 8,  idle: .54, span: 1.0,  low: 8, pf: 300, pg: 5,  hi: 0,  synth: .16, turbo: 0,  sc: 0,  burble: 1,  crackle: .6 },
    b8k:      { label: 'Supercharged V8',      cyl: 8,  idle: .52, span: 1.02, low: 7, pf: 340, pg: 4,  hi: 1,  synth: .14, turbo: 0,  sc: .9, burble: .6, crackle: .4 },
    fiend:    { label: 'Supercharged big-block V8', cyl: 8, idle: .44, span: .90, low: 10, pf: 260, pg: 6, hi: -1, synth: .17, turbo: 0, sc: 1.25, burble: 1.3, crackle: .75 },
    vanta:    { label: 'Twin-turbo V8 hybrid', cyl: 8, idle: .60, span: 1.10, low: 4, pf: 420, pg: 4, hi: 1, synth: .10, turbo: .8, sc: 0, burble: .1, crackle: .5, ev: .35 },
    razor:    { label: 'Naturally aspirated V12 hybrid', cyl: 12, idle: .66, span: 1.26, low: 2, pf: 620, pg: 6, hi: 4, synth: .16, turbo: 0, sc: 0, burble: 0, crackle: .9, ev: .15 },
    mantis:   { label: 'Twin-turbo flat-plane V8', cyl: 8, idle: .58, span: 1.12, low: 3, pf: 480, pg: 5, hi: 2, synth: .12, turbo: .9, sc: 0, burble: 0, crackle: .7 },
    brute:    { label: 'Supercharged V8', cyl: 8, idle: .47, span: .94, low: 8, pf: 300, pg: 5, hi: 0, synth: .13, turbo: 0, sc: 1.0, burble: 1.1, crackle: .6 },
    kestrel:  { label: 'High-revving flat six', cyl: 6, idle: .64, span: 1.22, low: 3, pf: 540, pg: 6, hi: 3, synth: .14, turbo: 0, sc: 0, burble: .25, crackle: .6 },
    grudge:   { label: 'Supercharged off-road V8', cyl: 8, idle: .42, span: .88, low: 10, pf: 240, pg: 6, hi: -2, synth: .16, turbo: 0, sc: .8, burble: 1.4, crackle: .9 },
    anvil:    { label: 'Twin-turbo diesel V8', cyl: 8, idle: .36, span: .66, low: 11, pf: 200, pg: 6, hi: -5, synth: .12, turbo: 1.15, sc: 0, burble: .5, crackle: .1 },
    mastodon: { label: 'Turbo diesel straight six', cyl: 6, idle: .30, span: .56, low: 12, pf: 160, pg: 7, hi: -6, synth: .12, turbo: 1.3, sc: 0, burble: .3, crackle: 0 },
    outrider: { label: 'Turbo diesel V8', cyl: 8, idle: .40, span: .78, low: 10, pf: 220, pg: 6, hi: -3, synth: .13, turbo: 1.0, sc: 0, burble: .9, crackle: .4 },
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

    const comp = A.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = .004;
    const stop = A.createDynamicsCompressor(); stop.threshold.value = -5; stop.ratio.value = 20; stop.knee.value = 3; stop.attack.value = .001; stop.release.value = .09; comp.connect(stop); stop.connect(out = gain(.56 * loud, snd.out)); // a backfire on top of a full-throttle engine never overloads the speaker, and the guns stay above it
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

    // The engine itself: one pair of ears for the throttle (open, it barks; shut, it mutters), fed by the loops of the car one sits in.
    const growlLP = filt('lowpass', 3000, .6, bus), deep = filt('lowshelf', 170, .7, growlLP), growlG = gain(0, deep); deep.gain.value = 7;
    // Tyres that give way: two notes of rubber that never quite hold still, and the rumble under them.
    const tyreG = gain(0, comp), sq1 = filt('bandpass', 820, 11, gain(1.5, tyreG)), sq2 = filt('bandpass', 1240, 14, gain(.9, tyreG)), rubG = gain(0, comp), rub = filt('lowpass', 240, .8, rubG);
    { const n = A.createBufferSource(); n.buffer = nb; n.loop = true; for (const q of [sq1, sq2, rub]) n.connect(q); n.start(); }
    return { A, gain, filt, nb, growlLP, growlG, tyreG, sq1, sq2, rubG, loops: null, comp, cabin, master, shaper, high, peak, low, bus, clipG, synthLP, am, synthG, fire, fire2, lfo, lfoG,
      turbo, turboBP, turboG, sc, scG, ev1, ev2, ev3, evG, whine, whineG, mechG, popBus, clip: null, drive: -1, key: '' };
  }

  // ---- the loops. They are worked out once for each engine, one at a time between two frames, and kept.
  const bank = new Map(), asked = new Set();
  function loop(id, k) {
    const q = (bank.get(id) || bank.set(id, []).get(id)); if (q[k] || asked.has(id + k)) return q[k]; asked.add(id + k);
    setTimeout(() => { try { const o = GROWL.render(id, GROWL.steps(id)[k]), b = V.A.createBuffer(1, o.data.length, o.rate); b.getChannelData(0).set(o.data); b.rpm = o.rpm; q[k] = b; } catch (e) { console.warn('engine loop', e); } }, 30 + 60 * k); return null;
  }
  /** Gives the player's engine the loops of this car; the old ones fade first. */
  function seat(id) {
    const A = V.A, t = A.currentTime, old = V.loops; if (old) { for (const l of old.l) if (l) { l.g.gain.setTargetAtTime(0, t, .04); l.s.stop(t + .3); } } V.loops = { id, l: [null, null, null, null], st: GROWL.steps(id) };
  }
  function growl(id, rpm, thr, cutF, e, tc = .03) {
    const A = V.A, t = A.currentTime; if (!V.loops || V.loops.id !== id) seat(id); const Q = V.loops, E = GROWL.E[id], at = E.lo + (E.top - E.lo) * rpm, m = GROWL.mix(Q.st, at); let ready = 0;
    Q.st.forEach((_, k) => { let l = Q.l[k]; if (!l) { const b = loop(id, k); if (!b) return; l = Q.l[k] = { s: A.createBufferSource(), g: V.gain(0, V.growlG), r: b.rpm }; l.s.buffer = b; l.s.loop = true; l.s.connect(l.g); l.s.start(t, Math.random() * b.duration); } ready++; l.s.playbackRate.setTargetAtTime(at / l.r, t, tc); l.g.gain.setTargetAtTime(m[k], t, .04); });
    V.growlG.gain.setTargetAtTime((thr ? .98 + rpm * .12 : .5 - rpm * .08) * cutF, t, thr ? .035 : .07); V.growlLP.frequency.setTargetAtTime(thr ? 1900 + rpm * 3300 + e * 1600 : 750 + rpm * 1100, t, .06); return ready > 3;
  }
  /** A blow in the chest: shifts, pops and landings are built on it. f0 to f1: how deep it starts and ends. */
  function thump(amt, f0, f1, len, to) { const { A } = V, t = A.currentTime, o = A.createOscillator(), e = A.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(amt, t + .006); e.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(e); e.connect(to || V.master); o.start(t); o.stop(t + len + .02); }
  function burst(amt, f, q, len, to, type = 'bandpass') { const { A, nb } = V, t = A.currentTime, s = A.createBufferSource(), e = A.createGain(); s.buffer = nb; e.gain.setValueAtTime(amt, t); e.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(e); const h = V.filt(type, f, q, to || V.master); e.connect(h); s.start(t, Math.random() * .7); s.stop(t + len + .02); }
  /** The car comes down on its springs. k: 0 (a kerb) to 1 (off a roof): the weight, the tyres, and the steel under it. */
  let landed = -9;
  function land(k) { if (!V || !V.A || V.A.state !== 'running') return; const t = V.A.currentTime; if (t - landed < .18) return; landed = t; k = Math.max(.05, Math.min(1, k)); thump(.35 + .75 * k, 105, 38, .2 + .16 * k, V.comp); burst(.8 * k + .15, 190, .8, .16 + .1 * k, V.comp, 'lowpass'); burst(.9 * k, 410, 5, .1, V.comp); if (k > .3) { burst(.7 * k, 930, 7, .07, V.comp); setTimeout(() => { if (V) { burst(.35 * k, 300, 4, .12, V.comp); thump(.3 * k, 70, 42, .16, V.comp); } }, 150); } if (k > .45) burst(.5 * k, 1050, 3, .22, V.comp); }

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
    s.start(t, Math.random() * .8); s.stop(t + len + .02); if (amount > .2) thump(amount * .8, 150, 62, .07 + len * .5);
  }
  function blowOff(amount, big) {
    const { A, nb, master } = V, t = A.currentTime, s = A.createBufferSource(), e = A.createGain(), f = A.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 1800; s.buffer = nb; s.loop = true;
    e.gain.setValueAtTime(amount, t); e.gain.exponentialRampToValueAtTime(.001, t + .45);
    if (big) { // a big compressor chokes on its own air: the sigh comes in beats that slow down
      const c = A.createGain(), b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(2300, t); b.frequency.exponentialRampToValueAtTime(900, t + .5); b.Q.value = 1.3; f.frequency.value = 500; c.gain.setValueAtTime(0, t); let at = t, gap = .034; for (let i = 0; i < 9; i++) { c.gain.linearRampToValueAtTime(1.7 * (1 - i * .08), at + gap * .35); c.gain.linearRampToValueAtTime(.12, at + gap * .95); at += gap; gap *= 1.16; } c.gain.linearRampToValueAtTime(0, at + .02); s.connect(f); f.connect(b); b.connect(c); c.connect(e); e.gain.cancelScheduledValues(t); e.gain.setValueAtTime(amount * 1.9, t); e.gain.linearRampToValueAtTime(0, at + .03); e.connect(master); s.start(t); s.stop(at + .05); return;
    }
    s.connect(f); f.connect(e); e.connect(master); s.start(t); s.stop(t + .5);
  }

  // Toast for car swaps and upgrades, so the player knows the sound changed.
  const toast = document.createElement('div');
  toast.style.cssText = 'position:absolute;left:50%;top:18%;transform:translateX(-50%);padding:10px 18px;border-radius:10px;background:#121314d8;color:#f2f3f5;font:600 14px Inter,system-ui,sans-serif;letter-spacing:.02em;pointer-events:none;opacity:0;transition:opacity .4s;z-index:40;text-align:center';
  (document.getElementById('stage') || document.body).appendChild(toast);
  let toastT = 0;
  function say(html) { toast.innerHTML = html; toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => toast.style.opacity = 0, 2600); }

  let spool = 0, prevThr = false, prevGear = 0, cut = 0, flare = 0, blip = 0, lastKey = '', lastUp = '';
  function stageLine(p, up) { return (p.electric ? EV_STAGES : STAGES)[up.engine | 0]; }

  function drive() {
    const A = g('A'); if (!A || A.state !== 'running') return;
    if (!V) { V = build(); if (!V) return; const eg = g('engG'), sg = g('snd'); try { if (eg) eg.disconnect(); if (sg && sg.eg) sg.eg.disconnect(); } catch (e) {} }
    const eg = g('engG'); if (eg && !V.cut1) { try { eg.disconnect(); } catch (e) {} V.cut1 = true; }
    const clips = g('clips', {});
    if (!V.clip && clips.engine) { const s = A.createBufferSource(); s.buffer = clips.engine; s.loop = true; s.connect(V.clipG); s.start(); V.clip = s; }

    const fl = window.FLAIR && FLAIR.on('sound'), id = fl && VOICES[fl.voice] ? fl.voice : g('curCar', 'concept'), p = voiceFor(id), UP = g('UP', {});      // a season's engine sound goes on every car
    const e = (UP.engine || 0) / 3, n = (UP.nitro || 0) / 3, tr = (UP.transmission || 0) / 3, w = (UP.weight || 0) / 3;
    const key = id + ':' + (UP.engine | 0) + (UP.nitro | 0) + (UP.transmission | 0) + (UP.weight | 0);
    const garage = g('garage', false), inside = g('inside', false), run = g('run', false), K = g('K', {});

    // Voice changed: new car or a bought upgrade.
    if (key !== V.key) {
      const first = !V.key, sameCar = V.key.split(':')[0] === id; V.key = key;
      const k = 1.1 + (p.electric ? 0 : (p.synth || .1) * 4 + e * 2.4);
      if (Math.abs(k - V.drive) > .01) { V.shaper.curve = curve(k); V.drive = k; }
      if (!first) {
        const name = fl ? fl.name : (g('CN', {})[id]) || id;
        if (sameCar || !(garage && typeof lscr !== 'undefined' && /^(market|garage)$/.test(lscr))) say(sameCar ? `<b>${name}</b><br><small>${stageLine(p, UP)} · sound upgraded</small>` : `<b>${name}</b><br><small>${p.label} · ${stageLine(p, UP)}</small>`);
        if (garage && !(window.GARAGE && GARAGE.playing)) blip = 1;
      }
    }

    const t = A.currentTime, set = (prm, val, tc = .05) => prm.setTargetAtTime(val, t, tc);
    let rpm, thr;
    if (garage) {
      blip = Math.max(0, blip - 1 / 60 * 1.4);
      const gs = window.GARAGE || {}, on = g('engineOn', false) || gs.fire; // the entrance show runs the engine itself
      rpm = Math.max(gs.revs || 0, on ? g('rev', 0) : 0, blip > 0 ? Math.sin(Math.min(1, blip) * Math.PI) * .75 : 0);
      thr = g('revHeld', false) || blip > .5 || gs.revs > .3;
      set(V.master.gain, on || blip > 0 ? .55 + e * .2 : 0, .08);
    } else {
      rpm = Math.max(0, Math.min(1, (g('RPM', 1000) - 1000) / 7000));
      thr = !!K.up && run;
      // On foot the car stands with its engine off, and in a tank one hears the tank.
      const G1 = window.RIFTFALL && RIFTFALL.on && RIFTFALL.state, me = G1 && G1.me, off = !!me && (me.foot > 0 || me.inRig >= 0);
      set(V.master.gain, run && !off ? .55 + e * .25 + w * .1 : 0, .1);
    }
    set(V.cabin.frequency, inside && !garage ? 1700 + w * 2500 : 20000, .1);

    // Gear changes: ignition cut on upshifts, louder with transmission stages.
    const gear = g('G', 0);
    if (!garage && run && gear > prevGear && thr && rpm > .3) { cut = .10 - tr * .045; if (!p.electric) { pop(.24 + e * .15 + tr * .45, .06); thump(.34, 120, 52, .1); burst(.22, 620, 4, .05); } }
    if (!garage && run && gear < prevGear && gear > 0 && !p.electric && Math.abs(g('v', 0)) > 8) { flare = .2; if (p.crackle > .2) setTimeout(() => { if (V) pop(.2 + e * .2, .05); }, 90); burst(.15, 540, 4, .05); }
    prevGear = gear; cut = Math.max(0, cut - 1 / 60); flare = Math.max(0, flare - 1 / 60);
    const cutF = cut > 0 ? .25 : 1;

    if (p.electric) {
      set(V.clipG.gain, 0); set(V.synthG.gain, 0); set(V.turboG.gain, 0); set(V.scG.gain, 0); set(V.lfoG.gain, 0); set(V.growlG.gain, 0);
      const f = 180 + rpm * (3600 + e * 1800);
      set(V.ev1.frequency, f, .03); set(V.ev2.frequency, f * 1.5, .03); set(V.ev3.frequency, 7000 + e * 4000 + rpm * 2000, .03);
      set(V.evG.gain, (.1 + rpm * .35 + (thr ? .12 : 0)) * (1 + e * .8), .05);
      for (const f of [V.low, V.peak, V.high]) set(f.gain, 0);
    } else {
      set(V.evG.gain, (p.ev || 0) * (thr ? .08 + rpm * .12 : .02) * (1 + e));
      set(V.ev1.frequency, 400 + rpm * 2600, .03); set(V.ev2.frequency, (400 + rpm * 2600) * 1.5, .03);
      if (V.clip) set(V.clip.playbackRate, p.idle + rpm * p.span, .04);
      const full = window.GROWL && GROWL.E[id] ? growl(id, Math.min(1, rpm + flare * .5), thr || flare > 0, cutF, e) : false;
      set(V.clipG.gain, (thr ? 1 : .55) * cutF * (full ? .16 : 1), .03);
      const rpmAbs = 1000 + rpm * 7000, fireF = rpmAbs * p.cyl / 120;
      set(V.fire.frequency, fireF, .03); set(V.fire2.frequency, fireF * 2.006, .03);
      set(V.synthLP.frequency, 300 + rpm * 1800 + (thr ? 600 : 0) + e * 800, .05);
      set(V.synthG.gain, (p.synth + e * .07) * (thr ? 1 : .5) * cutF * (full ? .3 : 1), .03);
      // Cross-plane burble: uneven firing heard as amplitude wobble at half the firing rate.
      set(V.lfo.frequency, fireF / 2 * (1 + (Math.random() - .5) * .04), .02);
      set(V.lfoG.gain, p.burble * (.35 + e * .2) * (1 - rpm * .6), .05);
      set(V.low.gain, p.low + e * 6, .2); set(V.peak.frequency, p.pf, .2); set(V.peak.gain, p.pg + e * 2, .2); set(V.high.gain, p.hi + e * 2, .2);
      // Turbo: spools with throttle and revs, whistles, and dumps on lift.
      const target = thr ? Math.min(1, rpm * 1.4) : 0;
      spool += (target - spool) * (thr ? .035 : .12);
      if (p.turbo && prevThr && !thr && spool > .45) blowOff((.20 + n * .25) * p.turbo, p.turbo >= .8);
      set(V.turbo.frequency, 1600 + spool * 6200, .05);
      set(V.turboG.gain, p.turbo * spool * (.065 + n * .08 + e * .03), .05);
      set(V.sc.frequency, 300 + rpm * 2800, .03);
      set(V.scG.gain, p.sc * (.03 + rpm * .07) * (1 + e * .7 + n * .4) * (thr ? 1 : .4), .04);
      // Overrun crackle off throttle at high revs; more with exhaust stages.
      const cr = p.crackle * (.45 + e * 1.3);
      if (!thr && rpm > .35 && Math.random() < cr * .12) pop(.15 + Math.random() * (.2 + e * .5), .03 + Math.random() * .05);
    }
    prevThr = thr;

    // Straight-cut gear whine from stage 2 transmission; mechanical noise as deadening comes out.
    const sp = Math.abs(g('v', 0));
    set(V.whine.frequency, 200 + sp * (18 + gear * 2), .05);
    set(V.whineG.gain, garage ? 0 : Math.max(0, tr - .4) * .05 * Math.min(1, sp / 20), .1);
    set(V.mechG.gain, w * .03 * (.3 + rpm), .1);
    // Tyres: how far the car slides says how loud, how fast it goes how high. On loose ground they only rumble.
    { const R1 = window.RIFTFALL && RIFTFALL.on && RIFTFALL.state, me = R1 && R1.me, gone = !run || garage || !!me && (me.foot > 0 || me.inRig >= 0 || me.air || me.state !== 'live'), hard = !me || !!me.onRoad, sl = gone ? 0 : Math.max(0, Math.min(1, (Math.abs(g('slide', 0)) - .05) * 3.2)) * Math.min(1, sp / 12), wob = Math.sin(t * 9.1) * 22 + Math.sin(t * 23.7) * 14;
      set(V.tyreG.gain, hard ? sl * .42 : sl * .05, .05); set(V.sq1.frequency, 640 + sp * 5.5 + wob, .04); set(V.sq2.frequency, 1010 + sp * 7 - wob * 1.4, .04); set(V.rubG.gain, gone ? 0 : sl * .75 + Math.min(1, sp / 60) ** 2 * .16, .06); { const k = g("snd"); if (k && k.skid) set(k.skid.gain, 0, .03); } }
    rivals(garage, run, inside);
  }

  // Rival engines: each rival car is a positioned sound source with its own
  // engine, distance falloff, Doppler pitch shift as it passes, a tyre and
  // wind rush up close, and lift-off pops when it brakes for a corner.
  const SHIFT = [0, 14, 24, 34, 45, 57, 70, 999]; // m/s at which a rival changes gear
  const rv = new Map();
  let lastT = 0, lp = null;
  const _n = { x: 0, y: 0, z: 0 };

  function rivalVoice(b, idx) {
    const { A, gain, filt, nb } = V;
    const name = (g('names', [])[idx]) || '', p = voiceFor(b.car || window.CALLOUT_RIVALS.who(name).car || FALLBACK[idx % FALLBACK.length]);
    const pan = A.createPanner();
    Object.assign(pan, { panningModel: g('touch', false) ? 'equalpower' : 'HRTF', distanceModel: 'inverse', refDistance: 5, maxDistance: 600, rolloffFactor: 1.4 });
    pan.connect(V.cabin);
    const out = gain(0, pan);
    const r = { key: rivalKey(b, idx), p, name, pan, out, prev: null, vel: { x: 0, y: 0, z: 0 }, dop: 1, sp: 0, thr: true, popT: 0 };
    if (p.electric) {
      r.e1 = A.createOscillator(); r.e1.type = 'sine'; r.e1.connect(gain(.5, out)); r.e1.start();
      r.e2 = A.createOscillator(); r.e2.type = 'triangle'; r.e2.connect(gain(.15, out)); r.e2.start();
    } else {
      const shaper = A.createWaveShaper(); shaper.curve = curve(1.1 + p.synth * 4 + .8); shaper.connect(gain(.8, out));
      const high = filt('highshelf', 3000, .7, shaper, p.hi), peak = filt('peaking', p.pf, 1.2, high, p.pg), low = filt('lowshelf', 140, .7, peak, p.low + 2);
      r.clipG = gain(0, low);
      const clips = g('clips', {});
      r.id = Object.keys(VOICES).find((k) => VOICES[k] === p);
      r.lp = filt('lowpass', 900, 1.2, gain(p.synth * .6, low));
      r.fire = A.createOscillator(); r.fire.type = 'sawtooth'; r.fire.connect(r.lp); r.fire.start();
      r.popBus = filt('bandpass', 1200, 1.3, gain(1, out));
    }
    // Tyre roar and wind as it goes by.
    const rush = A.createBufferSource(); rush.buffer = nb; rush.loop = true;
    r.rushG = gain(0, pan); rush.connect(filt('bandpass', 700, .6, r.rushG)); rush.start(A.currentTime, Math.random()); r.rush = rush;
    return r;
  }

  const rivalKey = (b, idx) => b.car ? 'car:' + b.car : 'name:' + ((g('names', [])[idx]) || idx);
  function dropVoice(r) {
    for (const n of [r.out, r.rushG]) try { n.gain.cancelScheduledValues(0); n.gain.value = 0; n.disconnect(); } catch (e) {}
    for (const o of [r.clip, r.fire, r.e1, r.e2, r.rush]) try { if (o) o.stop(); } catch (e) {}
  }

  function rivalPop(r, amt) {
    const { A, nb } = V, t = A.currentTime, s = A.createBufferSource(), e = A.createGain();
    s.buffer = nb; s.playbackRate.value = .6 + Math.random() * .8;
    e.gain.setValueAtTime(amt, t); e.gain.exponentialRampToValueAtTime(.001, t + .05);
    s.connect(e); e.connect(r.popBus); s.start(t, Math.random() * .8); s.stop(t + .07);
  }

  function rivals(garage, run, inside) {
    const A = V.A, t = A.currentTime, dt = Math.min(.1, Math.max(.001, t - lastT)); lastT = t;
    const bots = g('bots', []), cam = g('cam'), all = g('ALL', null) || bots;
    const live = new Set();
    // Listener follows the camera.
    if (cam) {
      const L = A.listener, pos = cam.position, fw = cam.getWorldDirection(new cam.position.constructor()), up = cam.up;
      const lvx = lp ? (pos.x - lp.x) / dt : 0, lvy = lp ? (pos.y - lp.y) / dt : 0, lvz = lp ? (pos.z - lp.z) / dt : 0;
      lp = { x: pos.x, y: pos.y, z: pos.z, vx: lvx, vy: lvy, vz: lvz };
      if (L.positionX) { L.positionX.setTargetAtTime(pos.x, t, .02); L.positionY.setTargetAtTime(pos.y, t, .02); L.positionZ.setTargetAtTime(pos.z, t, .02);
        L.forwardX.setTargetAtTime(fw.x, t, .02); L.forwardY.setTargetAtTime(fw.y, t, .02); L.forwardZ.setTargetAtTime(fw.z, t, .02);
        L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; }
      else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fw.x, fw.y, fw.z, up.x, up.y, up.z); }
    }
    // In a big field only the nearest are given a voice; a phone cannot sing them all.
    const near = cam && bots.length > 6 ? bots.slice().sort((a, b) => a.g.position.distanceToSquared(cam.position) - b.g.position.distanceToSquared(cam.position)).slice(0, 5) : bots;
    for (const b of near) {
      if (!b || !b.g) continue;
      live.add(b);
      let r = rv.get(b); if (r) r.gone = 0;
      const bi = Math.max(0, all.includes(b) ? all.indexOf(b) : bots.indexOf(b)); // big fields and Riftfall bring cars of their own
      if (r && r.key !== rivalKey(b, bi)) { dropVoice(r); r = null; } // a friend took this car over, or handed it back
      if (!r) { r = rivalVoice(b, bi); rv.set(b, r); }
      const o = b.g.position;
      if (r.prev && dt > 0) { const k = Math.min(1, dt * 8); r.vel.x += ((o.x - r.prev.x) / dt - r.vel.x) * k; r.vel.y += ((o.y - r.prev.y) / dt - r.vel.y) * k; r.vel.z += ((o.z - r.prev.z) / dt - r.vel.z) * k; }
      r.prev = { x: o.x, y: o.y, z: o.z };
      if (r.pan.positionX) { r.pan.positionX.setTargetAtTime(o.x, t, .02); r.pan.positionY.setTargetAtTime(o.y + .5, t, .02); r.pan.positionZ.setTargetAtTime(o.z, t, .02); }
      else r.pan.setPosition(o.x, o.y + .5, o.z);
      const dist = cam ? cam.position.distanceTo(o) : 1e9;
      const audible = run && !garage && b.g.visible !== false && dist < 260;
      // Doppler: pitch rises as it closes in and drops as it pulls away.
      let dop = 1;
      if (cam && lp && dist > .5) {
        _n.x = (cam.position.x - o.x) / dist; _n.y = (cam.position.y - o.y) / dist; _n.z = (cam.position.z - o.z) / dist;
        const vs = r.vel.x * _n.x + r.vel.y * _n.y + r.vel.z * _n.z, vl = -(lp.vx * _n.x + lp.vy * _n.y + lp.vz * _n.z);
        dop = Math.max(.75, Math.min(1.3, (343 + vl) / (343 - vs)));
      }
      r.dop += (dop - r.dop) * Math.min(1, dt * 10);
      // Engine state from its speed: gear bands and throttle from acceleration.
      const sp = Math.abs(b.v || 0), acc = dt > 0 ? (sp - r.sp) / dt : 0; r.sp = sp;
      r.thr = acc > -1.5;
      let gi = 1; while (sp > SHIFT[gi] && gi < SHIFT.length - 1) gi++;
      const band = (sp - SHIFT[gi - 1]) / (SHIFT[gi] - SHIFT[gi - 1]), rpm = r.p.electric ? Math.min(1, sp / 85) : Math.min(1, .3 + band * .65 + (gi === 1 ? 0 : .05));
      r.out.gain.setTargetAtTime(audible ? (r.thr ? .55 : .35) : 0, t, .08);
      r.rushG.gain.setTargetAtTime(audible ? Math.min(.5, sp * sp * .00012) * Math.max(0, 1 - dist / 40) * (inside ? .6 : 1) : 0, t, .08);
      if (r.p.electric) {
        const f = (180 + rpm * 3600) * r.dop;
        r.e1.frequency.setTargetAtTime(f, t, .03); r.e2.frequency.setTargetAtTime(f * 1.5, t, .03);
      } else {
        if (!r.clip) { const b = loop(r.id, 2); if (b) { r.clip = A.createBufferSource(); r.clip.buffer = b; r.clip.loop = true; r.clip.connect(r.clipG); r.clip.start(t, Math.random() * b.duration); } }
        if (r.clip) { const E = GROWL.E[r.id]; r.clip.playbackRate.setTargetAtTime((E.lo + (E.top - E.lo) * rpm) / r.clip.buffer.rpm * r.dop, t, .04); }
        r.clipG.gain.setTargetAtTime(r.thr ? 1.25 : .55, t, .05);
        r.fire.frequency.setTargetAtTime((1000 + rpm * 7000) * r.p.cyl / 120 * r.dop, t, .03);
        r.lp.frequency.setTargetAtTime(300 + rpm * 1600 + (r.thr ? 500 : 0), t, .05);
        if (audible && !r.thr && rpm > .35 && dist < 90 && Math.random() < r.p.crackle * .08) rivalPop(r, .2 + Math.random() * .3);
      }
    }
    // Cars removed from the race (duel mode) fall silent.
    for (const [b, r] of rv) if (!all.includes(b) && !bots.includes(b)) { dropVoice(r); rv.delete(b); } else if (!live.has(b)) { r.gone = (r.gone || 0) + dt; if (bots.length > 6 && r.gone > .4) { dropVoice(r); rv.delete(b); continue; } r.out.gain.setTargetAtTime(0, t, .05); r.rushG.gain.setTargetAtTime(0, t, .05); }
  }

  const orig = sound;
  sound = function () { orig.apply(this, arguments); try { drive(); } catch (err) { if (!window.__engErr) { window.__engErr = err; console.warn('engine voice', err); } } };

  window.engineVoice = { /** One rev in the garage. */ rev() { try { audio(); } catch (e) {} blip = 1; }, /** How loud the engines are, in percent. */ get vol() { return Math.round(loud * 100); }, set vol(n) { loud = Math.max(0, Math.min(1.5, n / 100)); if (out) out.gain.value = .56 * loud; try { localStorage.setItem('apex-engvol', String(Math.round(loud * 100))); } catch (e) {} }, VOICES, voiceFor, get graph() { return V; }, get rivals() { return rv; }, say, land };
})();
