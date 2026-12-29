// The headlights. For the player's own car one lamp stands in for the pair, dipped so that it lights the road and not the buildings; the
// shader (index.html) gives it the shape of two beams with a flat top. It follows the car itself, so it is right in a jump, in a loop and in a
// replay. Every other car shows its lamps too: they shine at whoever is in front of them, light the road ahead, and stand in the air in
// rain and mist. All of that is one draw. The player sets how strong it is in Settings.
//   LAMPS.set(100)   in per cent, 0 to 200, kept on the device
(function () {
  'use strict';
  const X = THREE, HIGH = 1.6, NOSE = 1.9, DIP = .38, MAX = 200, MANY = 24, FAR = 260;
  // Day, dusk, night, and the weather of Riftfall. [how strong the beam is, how bright the lamps look, how much it shows in the air]
  const TIME = [[0, .30, 0], [.45, .8, .05], [1, 1, .14]], SKY = { rain: [.55, .95, .30], mist: [.45, .95, .42], sunset: [.5, .85, .06] };
  const fw = new X.Vector3(), up = new X.Vector3();
  let k = 100; { const s = load('apex-lamps'), n = +s; if (s !== null && s !== '' && n >= 0 && n <= MAX) k = n; }
  beam.color.set(0xfff6e8); beam.angle = .98; beam.penumbra = 1; beam.distance = 150; beam.decay = 1.45;
  const rift = () => window.RIFTFALL && RIFTFALL.on && RIFTFALL.state, now = () => { const G = rift(); return G && G.sky && SKY[G.sky.name] || TIME[tm] || TIME[0]; };
  // The arenas have floodlights of their own.
  const power = (n) => 5 * k / 100 * n[0] * (window.arena && window.arena.on && !rift() ? .35 : 1);

  // Four pieces to a car: a glare for each lamp, the light on the road, and the light in the air.
  let mesh = null, at = null, how = null; const U = { near: { value: 100 }, far: { value: 500 } };
  function make() {
    const q = [], g = new X.InstancedBufferGeometry(); for (let kind = 0; kind < 4; kind++) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) q.push(a, b, kind);
    g.setAttribute('position', new X.Float32BufferAttribute(q, 3)); at = new X.InstancedBufferAttribute(new Float32Array(MANY * 3), 3); how = new X.InstancedBufferAttribute(new Float32Array(MANY * 3), 3); g.setAttribute('at', at); g.setAttribute('how', how);
    const m = new X.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: X.AdditiveBlending, side: X.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: `attribute vec3 at,how;uniform float near,far;varying vec3 p;varying float s;
      void main(){mat4 M=modelMatrix*instanceMatrix;p=position;float k=position.z;vec3 q;vec4 v;
        if(k<1.5){vec3 c=(M*vec4((k<.5?-1.:1.)*at.x,at.y,at.z+.05,1.)).xyz,to=cameraPosition-c;float d=length(to),f=dot(to/d,normalize(M[2].xyz));s=how.x*smoothstep(-.05,.8,f)*(1.-smoothstep(near,far,d));
          v=viewMatrix*vec4(c,1.);v.xy+=position.xy*(.30+.55*how.x*smoothstep(.3,1.,f)+d*.011);}
        else if(k<2.5){float u=position.y*.5+.5;q=vec3(position.x*(1.6+u*5.),.09,at.z+.5+u*19.);v=viewMatrix*M*vec4(q,1.);s=how.y*(1.-smoothstep(near,far,-v.z));}
        else{float u=position.y*.5+.5;q=vec3(position.x*(.95+u*2.9),at.y-u*.42,at.z+u*11.);v=viewMatrix*M*vec4(q,1.);s=how.z*(1.-smoothstep(near,far,-v.z));}
        if(s<.004)v=vec4(0.,0.,9.,1.);gl_Position=projectionMatrix*v;
        if(k<1.5&&s>=.004){float d=length(v.xyz);vec4 n=projectionMatrix*vec4(v.xyz*(1.-min(1.3,d*.4)/d),1.);gl_Position.z=n.z/n.w*gl_Position.w;}}`, fragmentShader: `varying vec3 p;varying float s;
      void main(){float a;vec3 c=vec3(1.,.965,.90);float u=p.y*.5+.5;
        if(p.z<1.5){float r=length(p.xy),e=1.-smoothstep(.75,1.,r);a=(exp(-r*r*70.)*1.5+exp(-r*r*14.)*.42+exp(-r*3.6)*.20+exp(-p.y*p.y*900.-abs(p.x)*4.5)*.35)*e;c=mix(vec3(.80,.90,1.),vec3(1.),exp(-r*r*40.));}
        else if(p.z<2.5){float w=1.6+u*5.,x=p.x*w,z=.5+u*19.,b=z*.24+.26;vec2 t=vec2(x-.68,x+.68)/b;a=(exp(-t.x*t.x)+exp(-t.y*t.y))*smoothstep(0.,.10,u)*pow(1.-u,1.5)*.62*(1.-smoothstep(.7,1.,abs(p.x)));}
        else{float w=.95+u*2.9,x=p.x*w,b=.13+u*1.0;vec2 t=vec2(x-.68-u*.25,x+.68+u*.25)/b;a=(exp(-t.x*t.x)+exp(-t.y*t.y))*pow(1.-u,1.8)*(1.-smoothstep(.75,1.,abs(p.x)));}
        gl_FragColor=vec4(c*a*s,1.);}` });
    mesh = new X.InstancedMesh(g, m, MANY); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.castShadow = mesh.receiveShadow = false; mesh.count = 0; mesh.name = 'lamps'; S.add(mesh);
  }
  const FALL = [.68, .66, 1.8], lampsOf = (g) => { for (const o of g.children) if (o.visible && o.userData.lamps) return o.userData.lamps; return FALL; };
  function others() {
    if (!mesh) make(); if (!mesh.parent) S.add(mesh); const n = now(), G = rift(), q = Math.min(1.5, k / 100); let i = 0;
    const put = (g, own) => {
      if (i >= MANY || !g.visible || g.userData.dark || q <= 0) return; if (!own && g.position.distanceToSquared(cam.position) > FAR * FAR) return; g.updateMatrixWorld(); mesh.setMatrixAt(i, g.matrixWorld); const a = lampsOf(g); at.setXYZ(i, a[0], a[1], a[2]);
      // The ground of Riftfall takes a lamp only at its corners, so there the player's own light is laid on it as well.
      how.setXYZ(i, n[1] * q, n[0] * q * (own ? G ? .30 : 0 : .24), n[2] * q * (own ? .75 : 1)); i++;
    };
    if (drives(G)) put(car, true); for (const b of bots) put(b.g, false);
    mesh.count = i; mesh.visible = i > 0; if (i) { mesh.instanceMatrix.needsUpdate = at.needsUpdate = how.needsUpdate = true; U.near.value = Math.min(FAR * .6, S.fog ? S.fog.far * .3 : 150); U.far.value = Math.min(FAR, S.fog ? S.fog.far * .8 : 400); }
  }
  /** In Riftfall the car stands dark while its driver is out of it. */
  const drives = (G) => !G || !G.me || !(G.me.foot > 0) && G.me.state !== 'out' && G.me.state !== 'down';
  window.LAMPS = {
    get value() { return k; },
    set(n) { k = Math.max(0, Math.min(MAX, Math.round(+n) || 0)); save('apex-lamps', k); },
    /** Once a frame, after everything that moves the car. Riftfall puts the car on its ground later than the races do, and calls this again. */
    frame() {
      if (garage) { if (mesh) mesh.visible = false; return; } const G = rift(); beam.intensity = car.visible && drives(G) ? power(now()) : 0; fw.set(0, 0, 1).applyQuaternion(car.quaternion); up.set(0, 1, 0).applyQuaternion(car.quaternion);
      beam.position.copy(car.position).addScaledVector(fw, NOSE).addScaledVector(up, HIGH);
      beam.target.position.copy(beam.position).addScaledVector(fw, 10).addScaledVector(up, -10 * Math.tan(DIP)); others();
    },
  };
})();
