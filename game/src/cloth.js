// How clothes bend. Bones that share a point of the cloth are blended as turns, not as sums, so that an elbow, a knee or a hip keeps its thickness when it
// closes (dual quaternions); and where a joint closes, the cloth on its inner side is pressed into folds that fan out from the crease and go again when it opens.
// Used by the suits (drivers.js), what is worn over them (kit.js) and the outfits (armour.js).
// Exposes window.CLOTH {uniforms(), bend(shader), VARY, FOLD, joints(mesh, uniforms, list), noise(x, y, z)}.
(() => {
  if (typeof THREE === 'undefined') return;
  const X = THREE, V3 = X.Vector3, N = 6, v = () => new V3();
  const uniforms = () => ({ uJc: { value: Array.from({ length: N }, () => new X.Vector4(0, 0, 0, 0)) }, uJd: { value: Array.from({ length: N }, () => new X.Vector3(0, 1, 0)) }, uJi: { value: Array.from({ length: N }, () => new X.Vector4(0, 0, 1, 0)) }, uPuff: { value: 1 }, uWave: { value: new X.Vector4(0, 0, 0, 99) } });
  // vFo: along the limb and round it (1: the inner side of the bend), both seen from the joint in thicknesses of the limb; how far it is closed; where on the cloth.
  const VARY = 'varying vec4 vFo;varying vec3 vRp;';
  const HEAD = `${VARY}uniform vec4 uJc[${N}];uniform vec3 uJd[${N}];uniform vec4 uJi[${N}];uniform float uPuff;uniform vec4 uWave;
// A cape (bones from uWave.w on): waves run down it, x: the time, y: how high (in the model's own units), z: where it is fastened. Gives how far it stands out and how steeply.
vec2 waveAt(vec3 p){float d=max(0.,uWave.z-p.y),k=smoothstep(.02,.45,d)*uWave.y,a=d*17.-uWave.x+sin(p.z*11.+uWave.x*.37)*1.3;return vec2(sin(a)*k+sin(a*1.9+p.z*23.)*k*.35,(cos(a)*17.+cos(a*1.9+p.z*23.)*11.)*k);}
vec4 clothAt(vec3 p,out float thick){vec4 f=vec4(0.,0.,0.,1.);thick=0.;for(int i=0;i<${N};i++){float a=uJi[i].w,q=uJc[i].w;if(a<.02)continue;vec3 d=(p-uJc[i].xyz)*q;float t=dot(d,uJd[i]);d-=uJd[i]*t;float r=length(d),k=a*exp(-.32*t*t)*(1.-smoothstep(1.35,1.75,r));if(k>f.z){f=vec4(t,dot(d,uJi[i].xyz)/max(r,.01),k,q);thick=1./q;}}return f;}
vec4 qOf(mat3 m){float w=.5*sqrt(max(.002,1.+m[0][0]+m[1][1]+m[2][2]));return vec4(vec3(m[1][2]-m[2][1],m[2][0]-m[0][2],m[0][1]-m[1][0])/(4.*w),w);}
void joinIn(mat4 A,mat4 B,float w,float s,inout vec4 q,inout vec4 e){if(w<.004)return;mat3 R=mat3(A);mat3 r=mat3(B[0].xyz*R,B[1].xyz*R,B[2].xyz*R);r[0]*=s;r[1]*=s;r[2]*=s;vec4 c=qOf(r);vec3 t=((B[3].xyz-A[3].xyz)*R)*s;q+=c*w;e+=.5*w*vec4(c.w*t+cross(t,c.xyz),-dot(t,c.xyz));}
vec3 qTurn(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
`;
  // All in the figure's own space: a body made wider than it is tall would shear the turns.
  const NORMAL = `#ifdef USE_SKINNING
 if(skinIndex.x>uWave.w-.5)objectNormal=normalize(objectNormal+vec3(0.,waveAt(position).y*objectNormal.x,0.));mat4 mA=bindMatrixInverse*boneMatX*bindMatrix,mB=mA,mC=mA,mD=mA;vec4 dqR=vec4(0.,0.,0.,skinWeight.x),dqT=vec4(0.);{float s0=1./max(1e-8,dot(mA[0].xyz,mA[0].xyz));
 if(skinWeight.y>.004){mB=bindMatrixInverse*boneMatY*bindMatrix;joinIn(mA,mB,skinWeight.y,s0,dqR,dqT);}if(skinWeight.z>.004){mC=bindMatrixInverse*boneMatZ*bindMatrix;joinIn(mA,mC,skinWeight.z,s0,dqR,dqT);}if(skinWeight.w>.004){mD=bindMatrixInverse*boneMatW*bindMatrix;joinIn(mA,mD,skinWeight.w,s0,dqR,dqT);}float n=1./length(dqR);dqR*=n;dqT*=n;}
 vec3 dqM=2.*(dqR.w*dqT.xyz-dqT.w*dqR.xyz+cross(dqR.xyz,dqT.xyz));
 objectNormal=mat3(mA)*qTurn(dqR,objectNormal);
#endif`;
  // The sum of the bones is kept to a fifth: turns alone stand out a little too far on the outer side.
  const PLACE = `#ifdef USE_SKINNING
 {vec4 p=vec4(transformed,1.);vec4 a=mA*vec4(qTurn(dqR,p.xyz)+dqM,1.),b=(mA*p*skinWeight.x+mB*p*skinWeight.y+mC*p*skinWeight.z+mD*p*skinWeight.w)/max(.001,dot(skinWeight,vec4(1.)));transformed=mix(b.xyz,a.xyz,.8);}
#endif`;
  /** Puts both into the vertex half of a standard material. */
  function bend(sh) {
    sh.vertexShader = HEAD + sh.vertexShader.replace('#include <skinnormal_vertex>', NORMAL).replace('#include <skinning_vertex>', PLACE)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp=position;{float th;vFo=clothAt(position,th);float s=smoothstep(-.1,1.,vFo.y);transformed+=normal*(uPuff*th*vFo.z*s*(.045+.055*cos(vFo.x*5.2)));}\n#ifdef USE_SKINNING\nif(skinIndex.x>uWave.w-.5)transformed.x+=waveAt(position).x;\n#endif\n');
  }
  // The folds themselves, for the fragment half: how high the cloth stands (m) and, in y, how deep in a fold this point lies.
  const FOLD = `float cH(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 clothFold(vec4 f,vec3 p){if(f.z<.03)return vec2(0.);float s=smoothstep(-.45,.8,f.y),n=cN(p*f.w*1.6),a=atan(f.x,.28+1.5*(1.-s))*(8.+2.*n)+n*3.,w=.5+.5*sin(a);w=w*w*(3.-2.*w);float k=f.z*s*(.55+.7*cN(p*f.w*.9+7.));return vec2(w*k*.0052,(1.-w)*k);}
`;
  /**
   * Which joints of a skinned mesh fold it. list: [bone above or null, the joint's own bone, the bone below it, how thick the limb is there in lengths of the bone].
   * Without a bone above the limb is folded when it leaves straight down (a hip). Looked at every time the mesh is drawn.
   */
  function joints(mesh, U, list) {
    const S = mesh.skeleton, m = new X.Matrix4(), home = mesh.bindMatrix.clone().invert(), at = (b) => { const i = S.bones.indexOf(b); return i < 0 ? null : v().setFromMatrixPosition(m.copy(S.boneInverses[i]).invert()).applyMatrix4(home); }, L = [];
    list.slice(0, N).forEach(([up, b, down, f], i) => { const p = at(b), q = at(down), o = up && at(up); if (!p || !q) return; const d = q.clone().sub(p), l = d.length(), a = o ? p.clone().sub(o).normalize() : new V3(0, -1, 0); d.normalize(); U.uJc.value[i].set(p.x, p.y, p.z, 1 / (l * f)); U.uJd.value[i].copy(d).add(a).normalize(); if (!o) U.uJd.value[i].copy(d); L.push({ b, a, d, i }); });
    const w = v(); const look = () => { for (const { b, a, d, i } of L) { w.copy(d).applyQuaternion(b.quaternion); const c = Math.max(-1, Math.min(1, w.dot(a))), k = Math.min(1, Math.max(0, Math.acos(c) - .12) / 1.75); w.sub(a); const l = w.length() || 1; U.uJi.value[i].set(w.x / l, w.y / l, w.z / l, k); } };
    look(); mesh.onBeforeRender = look; return look;
  }
  // Smooth noise from 0 to 1, for what is shaped here and not on the graphics chip.
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, e = (t) => t * t * (3 - 2 * t), l = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = e(x - i), b = e(y - j), c = e(z - k); return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c); };
  window.CLOTH = { uniforms, bend, VARY, FOLD, joints, noise };
})();
