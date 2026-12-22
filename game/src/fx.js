/* Photographic post-processing: bloom, speed blur, colour grade per time of day, vignette and film grain.
   Runs after the main game script and uses its globals: R (renderer), S (scene), cam, v (speed, m/s),
   tm (0 day, 1 dusk, 2 night), gfx (0 low, 1 medium, 2 high), garage, run, done.
   On by default at Graphics: High with WebGL2. smooth.js turns it off when the device cannot keep up.
   ?fx=1 / ?fx=0 in the URL forces it on or off (and disables the automatic switch-off). */
(function () {
  const X = THREE;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, val) => { try { localStorage.setItem(k, val); } catch (e) {} }
  };
  const forced = new URLSearchParams(location.search).get('fx');
  const FX = { user: forced != null ? forced !== '0' : store.get('apex-fx') !== '0', forced: forced != null, slow: false };
  const gl2 = R.capabilities.isWebGL2;

  // ---- render targets ----------------------------------------------------------------
  const size = new X.Vector2();
  let main = null, a = null, b = null;
  function alloc(w, h) {
    for (const t of [main, a, b]) if (t) t.dispose();
    const half = { type: X.HalfFloatType, format: X.RGBAFormat };
    main = new X.WebGLMultisampleRenderTarget(w, h, Object.assign({ depthBuffer: true }, half));
    main.samples = 4;
    // Write display-ready sRGB, exactly as to the screen: the game's custom shaders (sky, crowd) already do,
    // so converting afterwards would apply gamma to them twice.
    main.texture.encoding = X.sRGBEncoding;
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2);
    a = new X.WebGLRenderTarget(bw, bh, Object.assign({ depthBuffer: false }, half));
    b = new X.WebGLRenderTarget(bw, bh, Object.assign({ depthBuffer: false }, half));
  }

  // ---- full-screen passes -------------------------------------------------------------
  const qs = new X.Scene(), qc = new X.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new X.Mesh(new X.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (fs, uniforms) => new X.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  function pass(m, target) { quad.material = m; const z = R.lazy; R.lazy = false; R.setRenderTarget(target); R.render(qs, qc); R.lazy = z; }

  // bright parts of the frame, downsampled 4x with a 4-tap box so thin highlights don't flicker
  const bright = mat(`uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 vUv;
    void main(){vec3 c=(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+
      texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,1.)).rgb)*.25;
      float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.4,l),1.);}`,
    { t: { value: null }, px: { value: new X.Vector2() }, th: { value: .8 } });
  // separable Gaussian, 5 taps with linear sampling
  const blur = mat(`uniform sampler2D t;uniform vec2 d;varying vec2 vUv;
    void main(){vec3 c=texture2D(t,vUv).rgb*.2270270;
      c+=(texture2D(t,vUv+d*1.3846154).rgb+texture2D(t,vUv-d*1.3846154).rgb)*.3162162;
      c+=(texture2D(t,vUv+d*3.2307692).rgb+texture2D(t,vUv-d*3.2307692).rgb)*.0702703;
      gl_FragColor=vec4(c,1.);}`,
    { t: { value: null }, d: { value: new X.Vector2() } });
  const comp = mat(`uniform sampler2D t,bl;uniform float bs,spd,vig,grain,seed,sat,con;uniform vec3 lift,gain;uniform vec2 ctr;
    varying vec2 vUv;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 dv=vUv-ctr;float r=length(dv*vec2(1.6,1.));
      vec3 c=texture2D(t,vUv).rgb;
      if(spd>.0005){float s=spd*smoothstep(.15,.75,r);vec3 acc=c;
        for(int i=1;i<8;i++)acc+=texture2D(t,vUv-dv*s*float(i)/7.).rgb;c=acc/8.;}
      c+=texture2D(bl,vUv).rgb*bs;
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,sat);
      c=c*gain+lift*(1.-clamp(c,0.,1.));
      c=(c-.5)*con+.5;
      c*=1.-vig*smoothstep(.45,1.15,r);
      c+=(hash(vUv*977.+seed)-.5)*grain;
      gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
    { t: { value: null }, bl: { value: null }, bs: { value: .4 }, spd: { value: 0 }, vig: { value: .25 }, grain: { value: .025 },
      seed: { value: 0 }, sat: { value: 1 }, con: { value: 1 }, lift: { value: new X.Vector3() }, gain: { value: new X.Vector3(1, 1, 1) },
      ctr: { value: new X.Vector2(.5, .55) } });

  // Looks per time of day. th: bloom threshold, bs: bloom strength, lift: shadow tint, gain: highlight tint.
  // Bloom thresholds sit near 1.0: lit surfaces (even snow) stay below it, while light sources
  // drawn without tone mapping (lamps, screens, trails, fireworks) go above it and glow.
  const LOOK = [
    { th: .97, bs: .3, sat: 1.1, con: 1.1, vig: .3, lift: [0, .006, .016], gain: [1.02, 1, .97] },     // day: crisp, a little warm
    { th: .93, bs: .5, sat: 1.16, con: 1.14, vig: .4, lift: [0, .02, .045], gain: [1.1, .99, .88] },   // dusk: golden highlights, teal shadows
    { th: .82, bs: .9, sat: 1.0, con: 1.14, vig: .45, lift: [0, .01, .04], gain: [.95, 1, 1.1] }       // night: cool, lights glow
  ];
  const GARAGE = { th: .95, bs: .45, sat: 1.02, con: 1.1, vig: .4, lift: [0, 0, .01], gain: [1, 1, 1] };

  // ---- frame ------------------------------------------------------------------------------
  let slowFor = 0, lastT = performance.now(), blurAmt = 0;
  const active = () => FX.user && gl2 && gfx === 2 && !FX.slow;

  window.fxRender = function () {
    const now = performance.now(), dt = Math.min(.25, (now - lastT) / 1000); lastT = now;
    if (!active()) return false;
    // Automatic switch-off: below ~22 fps for 4 s while racing.
    if (!FX.forced && !window.smooth && run && !done) {    // smooth.js steps the quality down instead
      slowFor = dt > .045 ? slowFor + dt : Math.max(0, slowFor - dt * 2);
      if (slowFor > 4) { FX.slow = true; label(); return false; }
    }
    R.getDrawingBufferSize(size);
    if (!main || main.width !== size.x || main.height !== size.y) alloc(size.x, size.y);

    R.setRenderTarget(main); R.render(S, cam);

    const L = garage ? GARAGE : LOOK[tm] || LOOK[0];
    bright.uniforms.t.value = main.texture; bright.uniforms.th.value = L.th;
    bright.uniforms.px.value.set(1 / size.x, 1 / size.y);
    pass(bright, a);
    for (let i = 0; i < 2; i++) {          // two rounds, the second wider, for a soft glow with a tight core
      const k = 1 + i * 1.5;
      blur.uniforms.t.value = a.texture; blur.uniforms.d.value.set(k / a.width, 0); pass(blur, b);
      blur.uniforms.t.value = b.texture; blur.uniforms.d.value.set(0, k / a.height); pass(blur, a);
    }

    // Speed blur grows from 110 km/h; eased so it doesn't pop.
    const kmh = typeof v === 'number' ? Math.abs(v) * 3.6 : 0;
    const want = garage || !run ? 0 : Math.max(0, Math.min(1, (kmh - 110) / 220)) * .05;
    blurAmt += (want - blurAmt) * Math.min(1, dt * 4);
    const u = comp.uniforms;
    u.t.value = main.texture; u.bl.value = a.texture;
    u.bs.value = L.bs; u.sat.value = L.sat; u.con.value = L.con; u.vig.value = L.vig;
    u.lift.value.fromArray(L.lift); u.gain.value.fromArray(L.gain);
    u.spd.value = blurAmt; u.seed.value = (now % 1000) / 1000;
    u.ctr.value.set(.5, typeof inside !== 'undefined' && inside ? .5 : .56);
    pass(comp, null);
    return true;
  };

  // ---- menu toggle ------------------------------------------------------------------------
  const btn = document.createElement('button');
  btn.style.cssText = 'padding:10px 18px;border-radius:8px;margin:10px 6px 0';
  btn.onclick = () => { FX.user = !FX.user; FX.slow = false; slowFor = 0; store.set('apex-fx', FX.user ? '1' : '0'); label(); };
  function label() {
    btn.textContent = 'Effects: ' + (!gl2 ? 'Unsupported' : !FX.user ? 'Off' : FX.slow ? 'Auto (off for speed)' : gfx !== 2 ? 'On at High' : 'On');
  }
  const m = document.getElementById('m'); if (m) m.appendChild(btn);
  label(); setInterval(label, 1000);
  FX.uniforms = comp.uniforms; FX.looks = LOOK;   // for tuning from the console
  window.fx = FX;
})();
