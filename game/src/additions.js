/* =====================================================================
   APEX RUN - additions bundle (B8 cars, 3D cockpit, nitro flames)
   Paste this whole file into the main game <script>, immediately BEFORE
   the line:  function swapCar(

   Also make these small edits elsewhere in the same script:
   1. In the render loop, replace
        if(wheel)wheel.quaternion.setFromAxisAngle(axis,-steer*1.5);
      with
        if(wheel){wheel.quaternion.setFromAxisAngle(axis,-steer*1.5);handsUpdate()}
   2. Replace  visor.style.display=inside?'block':'none';
      with     visor.style.display='none';
   3. Replace  $('spd').style.display=inside?'none':'';
      with     $('spd').style.display=(inside&&curCar!='concept')?'none':'';
   4. In swapCar, replace
        id=='concept'?ORIG:id=='auron'?buildAuron():buildVey()
      with
        id=='concept'?ORIG:id=='auron'?buildAuron():B8[id]?B8[id]():buildVey()
   5. In the CARS array remove  lock:1,  from b8v, b8k, b8z (they are playable now).
   6. Add b8v / b8k / b8z to the CN (names) and BASE (mass/torque) tables, e.g.
        b8v:{m:1500,t:680}, b8k:{m:1700,t:600}, b8z:{m:1450,t:620}
   6b. In the render loop, replace  rainTick(dt);R.render(S,cam);
       with  rainTick(dt);R.render(S,cam);if(window.mirrorOverlay)mirrorOverlay();
   6c. In swapCar, wrap the default-paint line for veyronis/auron:
       if(!(window.CONCB&&CONCB[id])){ ...the two Object.assign(cfg,{Paint:..}) defaults... }
   6d. Right after the line  ORIG=snapCar();  add  if(window.reskinBots)reskinBots();  (dresses the rivals in the six bodies)
   8. MAPS (needed by the map system in this file):
      a. change  const curve=new T.CatmullRomCurve3(  to  let curve=new T.CatmullRomCurve3(
         and     const len=curve.getLength();  to  let len=curve.getLength();
      b. before  const roadM=strip(  add  const _MA=S.children.length;
      c. before  let L0=0;for(let i=1;i<N;i++)if(P[i].x**2  add
         S.children.slice(_MA).forEach(o=>o.userData.map0=1);
      d. in function merge(), after  const n=new T.Mesh(g,mat);  add
         if(list.some(o=>o.userData&&o.userData.map0))n.userData.map0=1;
      e. replace  const mx=p=>110-(p.x+160)*.5,mz=p=>110-(p.z-75)*.29;  with
         window.MM={x0:-160,sx:.5,z0:75,sz:.29};const mx=p=>110-(p.x-MM.x0)*MM.sx,mz=p=>110-(p.z-MM.z0)*MM.sz;
      f. right after  ORIG=snapCar();if(window.reskinBots)reskinBots();  add  if(window.mapInit)mapInit();
   7. In the car-cycle map add: auron:'b8v', b8v:'b8k', b8k:'b8z', b8z:'concept'
   Needs three.js r128 with BufferGeometryUtils loaded (already in the game).
   Car Concept model: CC BY 4.0, Eric Chadwick, Darmstadt Graphics Group.
   ===================================================================== */
(function(){
const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function soft(m,wide){if(!m)return;let g=m.geometry;g.deleteAttribute('normal');g.deleteAttribute('uv');g=THREE.BufferGeometryUtils.mergeVertices(g,.012);const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);a.setX(i,x*(1-.2*sm((y-.45)/.55))*(1-.17*Math.pow(Math.min(1,Math.abs(z)/2.2),2.4)))}g.computeVertexNormals();m.geometry=g}
const prof=[[.25,-.15],[.33,-.15],[.355,-.125],[.368,-.07],[.368,.07],[.355,.125],[.33,.15],[.25,.15],[.25,-.15]].map(([r,h])=>new THREE.Vector2(r,h));
const tyreG=new THREE.LatheGeometry(prof,28).rotateZ(Math.PI/2),discM=new THREE.MeshStandardMaterial({color:0x8a8d92,metalness:.9,roughness:.35});
function fix(P,ns){const b=P.m.children[0];if(b&&b.material){b.material.clearcoatRoughness=.03;b.material.envMapIntensity=1.4}if(!ns){soft(b);soft(P.g[0])}
for(const p of P.w){const sx=Math.sign(p.position.x),rim=p.children[p.children.length-1].material;p.children[0].geometry=tyreG;
const d=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.025,28).rotateZ(Math.PI/2),discM);d.position.x=-sx*.05;p.add(d);
const l=new THREE.Mesh(new THREE.TorusGeometry(.255,.02,8,28).rotateY(Math.PI/2),rim);l.position.x=sx*.15;p.add(l)}
const cb=P.m.children[1]&&P.m.children[1].material;if(!ns)for(const s of[-1,1]){const mr=new THREE.Mesh(new THREE.BoxGeometry(.14,.08,.22),b.material.clone());mr.material.metalness=.3;mr.position.set(s*.8,.82,.55);mr.castShadow=true;mr.rotation.y=s*.25;P.m.add(mr)}
return P}
const _V=buildVey,_A=buildAuron;let _conc=null;
const KEYS={
b8v:{c:0xf2c200,cal:0xf2c200,body:[[2.3,.45,.13,.2,0],[2.1,.74,.14,.3,.06],[1.7,.93,.16,.78,.2],[1.2,1,.17,.86,.24],[.5,1,.18,.76,.12],[-.4,1,.19,.8,.04],[-1.2,1.02,.2,.9,0],[-1.9,.9,.22,.84,0],[-2.3,.7,.25,.72,0]],cab:[[1.05,.72,.5,.64],[.5,.74,.5,.88],[-.3,.74,.5,.98],[-1,.72,.5,.95],[-1.6,.6,.5,.8]]},
b8k:{c:0x17181b,cal:0xc01818,body:[[2.3,.6,.15,.3,0],[2,.85,.16,.62,.06],[1.5,.98,.17,.84,.1],[.8,1,.18,.86,.07],[0,1,.19,.8,0],[-.9,1,.2,.86,0],[-1.6,1.06,.22,.9,0],[-2.1,1,.24,.84,0],[-2.3,.86,.27,.74,0]],cab:[[.7,.74,.5,.7],[.1,.74,.5,.98],[-.6,.72,.5,1.04],[-1.15,.64,.5,.92],[-1.5,.46,.5,.78]]},
b8z:{c:0xf4f4f2,cal:0x222222,body:[[2.3,.5,.14,.22,0],[2.1,.78,.15,.34,.08],[1.6,.95,.17,.82,.2],[1.1,1,.18,.88,.22],[.4,1,.19,.78,.1],[-.5,1,.2,.82,0],[-1.4,1,.21,.9,0],[-2,.9,.23,.84,0],[-2.3,.65,.26,.7,0]],cab:[[1,.72,.5,.64],[.3,.74,.5,.94],[-.6,.74,.5,.98],[-1.2,.7,.5,.9],[-1.7,.58,.5,.76]]}};
function cr(a,b,c,d,t){return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
function loft(keys,n,K,M,arch){const L=keys.length,st=[];for(let k=0;k<=K;k++){const u=k/K*(L-1),i=Math.min(L-2,Math.floor(u)),t=u-i,r=[];for(let c=0;c<keys[0].length;c++){const g=j=>keys[Math.max(0,Math.min(L-1,j))][c];r.push(cr(g(i-1),g(i),g(i+1),g(i+2),t))}st.push(r)}
const pos=[],idx=[],e=2/n;for(const r of st){const [z,hw,yb,yt,crw]=Array.isArray(r)&&r.length==5?r:[r[0],r[1],r[2],r[3],0],ym=(yb+yt)/2,hh=(yt-yb)/2;for(let j=0;j<M;j++){const a=j/M*Math.PI*2,c=Math.cos(a),s=Math.sin(a);let x=hw*Math.sign(c)*Math.pow(Math.abs(c),e),y=ym+hh*Math.sign(s)*Math.pow(Math.abs(s),e);const sv=(y-ym)/hh;if(sv>0){x*=1-.2*Math.pow(sv,1.6);y-=crw*(1-(x/hw)*(x/hw))*sv}else x*=1-.05*-sv;
if(arch)for(const zw of[1.38,-1.38]){const d=Math.abs(z-zw);if(d<.5&&Math.abs(x)>.5*hw){const ay=.37+Math.sqrt(.25-d*d);if(y<ay)y=ay}}pos.push(x,y,z)}}
for(let k=0;k<K;k++)for(let j=0;j<M;j++){const a=k*M+j,b=k*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,c,b,b,c,d)}
for(const [k,f] of[[0,0],[K,1]]){const ci=pos.length/3,r=st[k];pos.push(0,(r[2]+r[3])/2,r[0]);for(let j=0;j<M;j++){const a=k*M+j,b=k*M+(j+1)%M;f?idx.push(a,b,ci):idx.push(b,a,ci)}}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.userData.st=st;return g}
function concWheels(P){if(typeof ORIG=='undefined'||!ORIG||!ORIG.w)return;for(const p of P.w){const src=ORIG.w.find(o=>Math.sign(o.position.x)==Math.sign(p.position.x)&&Math.sign(o.position.z)==Math.sign(p.position.z));if(!src)continue;while(p.children.length)p.remove(p.children[0]);for(const c of src.children)p.add(c.clone())}}

window.CONCB={};
function conc(q){const X=THREE,m=ORIG.m.clone(true),W=ORIG.w.map(w=>w.clone(true)),st=ORIG.s.clone(true),mc=new Map(),cm=x=>{if(!mc.has(x))mc.set(x,x.clone());return mc.get(x)};
for(const r of[m,...W,st])r.traverse(o=>{if(o.isMesh&&o.material){o.material=Array.isArray(o.material)?o.material.map(cm):cm(o.material);o.castShadow=true}});
const hx=c=>new X.Color(c);for(const [mt] of mc.entries()){}
for(const mt of mc.values()){const n=mt.name||'';if(/^Paint 1/.test(n)&&q.c!=null){mt.color.set(q.c);mt.normalMap=null;mt.metalness=q.met!=null?q.met:.5;mt.roughness=q.rou!=null?q.rou:.2;mt.clearcoat=q.cc!=null?q.cc:1;mt.clearcoatRoughness=q.ccr!=null?q.ccr:.03;if(q.env!=null)mt.envMapIntensity=q.env;mt.needsUpdate=true}else if(/^Paint 2/.test(n)&&q.c2!=null)mt.color.set(q.c2);else if(/^Rim/.test(n)&&q.rim!=null){mt.color.set(q.rim);if(mt.metalness!=null)mt.metalness=.6}else if(n=='Brake'&&q.cal!=null)mt.color.set(q.cal);else if(q.int&&/^Interior [13]/.test(n))mt.color.set(q.int);else if(q.int2&&(n=='Interior 2'||n=='Dashboard'))mt.color.set(q.int2)}
const nr=new X.Group();let E=ORIG.e.clone();
{m.updateMatrixWorld(true);const inv=new X.Matrix4().copy(m.matrixWorld).invert(),ms=[];m.traverse(o=>{if(o.isMesh)ms.push(o)});
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},d=q.d||{};
const df=v=>{const t=(v.y-.26)/1.09,wc=sm(-1.4,-.7,v.z)*(1-sm(.6,1.1,v.z)),kz=sm(1.1,2.25,v.z),kr=sm(-1.4,-2.25,v.z),hz=sm(-1.9,-1.3,v.z)*(1-sm(-1.3,-.7,v.z));
v.y-=(d.roof||0)*wc*Math.pow(Math.max(0,t-.4)/.6,1.5)+(d.nose||0)*kz*t+(d.tail||0)*kr*t;v.x*=(1-(d.noseW||0)*kz-(d.tailW||0)*kr)*(1+(d.rw||0)*hz);return v};
for(const o of ms){const ge=o.geometry.clone();ge.applyMatrix4(new X.Matrix4().multiplyMatrices(inv,o.matrixWorld));const a=ge.attributes.position,v=new X.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);df(v);a.setXYZ(i,v.x,v.y,v.z)}if(a.data)a.data.needsUpdate=true;else a.needsUpdate=true;ge.computeBoundingSphere();ge.computeBoundingBox();o.geometry=ge;o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);o.updateMatrix();nr.add(o)}
E=df(E.clone())}
const g=[];nr.traverse(o=>{if(o.isMesh&&o.material.transparent)g.push(o)});
st.userData={};for(const c of[...st.children])if(c.type=='Group'&&!c.children.some(x=>x.isMesh&&x.geometry&&x.geometry.type!='BufferGeometry'&&false)&&c.children.length>=0&&c.children.every(x=>x.type=='Group'))st.remove(c);
const P={m:nr,w:W,g,b:[...mc.values()].filter(x=>x.name=='Brakelight'),s:st,e:E};
const cb=new X.MeshStandardMaterial({color:0x08080a,roughness:.35,metalness:.55}),add=(ge,mt,x,y,z,ry=0)=>{const o=new X.Mesh(ge,mt);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=true;o.userData.add=1;nr.add(o);return o},Bx=X.BoxGeometry;
nr.updateMatrixWorld(true);const rc=new X.Raycaster(),hits=(o,d)=>{rc.set(o,d);return rc.intersectObjects(nr.children,true).filter(t=>t.object.material&&!t.object.material.transparent&&!t.object.userData.add)};
const sx=(y,z)=>{const h=hits(new X.Vector3(3,y,z),new X.Vector3(-1,0,0));return h.length?h[0].point.x:1.05},deck=(x,z)=>{const h=hits(new X.Vector3(x,4,z),new X.Vector3(0,-1,0));return h.length?h[0].point.y:1.0};
const tex=(kind,col)=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.clearRect(0,0,256,256);g.fillStyle=col||'#050506';g.strokeStyle='#2c2f36';g.lineWidth=3;
if(kind=='intake'){g.beginPath();g.moveTo(10,200);g.lineTo(40,40);g.lineTo(230,22);g.lineTo(246,200);g.lineTo(150,246);g.closePath();g.fill();for(let k=0;k<9;k++){g.beginPath();g.moveTo(40+k*4,62+k*17);g.lineTo(232,40+k*18);g.stroke()}}
else if(kind=='solid'){g.beginPath();g.moveTo(24,6);g.lineTo(232,6);g.lineTo(250,250);g.lineTo(6,250);g.closePath();g.fill()}
else if(kind=='blades'){g.beginPath();g.moveTo(20,6);g.lineTo(236,6);g.lineTo(250,250);g.lineTo(6,250);g.closePath();g.fill();g.globalCompositeOperation='destination-out';for(const sg of[-1,1]){g.beginPath();g.moveTo(128+sg*26,40);g.lineTo(128+sg*80,40);g.lineTo(128+sg*104,200);g.lineTo(128+sg*52,200);g.closePath();g.fill()}g.globalCompositeOperation='source-over'}
else if(kind=='stripe'){for(const sg of[-1,1])g.fillRect(128+sg*30-12,0,24,256)}
else if(kind=='hex'){g.beginPath();g.moveTo(30,8);g.lineTo(226,8);g.lineTo(246,248);g.lineTo(10,248);g.closePath();g.fill();for(let r=0;r<11;r++)for(let c2=0;c2<8;c2++){const x=c2*30+(r%2?15:0)+22,y=r*22+16;g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;g.lineTo(x+Math.cos(a)*11,y+Math.sin(a)*11)}g.closePath();g.stroke()}}
else if(kind=='slash'){g.beginPath();g.moveTo(30,250);g.lineTo(95,8);g.lineTo(215,8);g.lineTo(190,250);g.closePath();g.fill();for(let k=1;k<12;k++){g.beginPath();g.moveTo(40+k*2,k*20);g.lineTo(200,k*20);g.stroke()}}
else{g.beginPath();g.moveTo(8,40);g.lineTo(248,8);g.lineTo(248,216);g.lineTo(8,248);g.closePath();g.fill();for(let k=1;k<7;k++){g.beginPath();g.moveTo(14,40+k*30);g.lineTo(242,16+k*30);g.stroke()}}
const t=new X.CanvasTexture(c);t.encoding=X.sRGBEncoding;return new X.MeshStandardMaterial({map:t,transparent:true,alphaTest:.5,roughness:.45,metalness:.3,side:X.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})};
const decalTop=(x0,x1,z0,z1,kind,col)=>{const nx=18,nz=26,pos=[],uv=[],idx=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;rc.set(new X.Vector3(x,4,z),new X.Vector3(0,-1,0));const h=rc.intersectObjects(nr.children,true).filter(t=>t.object.material&&!t.object.userData.add&&!/^(Interior|Dashboard|Floormat|Panel|Mechanical|Hardware|License)/.test(t.object.material.name||''));pos.push(x,(h.length?h[0].point.y:1)+.005,z);uv.push(i/nx,j/nz)}
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}const g=new X.BufferGeometry();g.setAttribute('position',new X.Float32BufferAttribute(pos,3));g.setAttribute('uv',new X.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new X.Mesh(g,tex(kind,col));o.userData.add=1;o.userData.roof=z1<.9;nr.add(o)};
const decal=(sg,z0,z1,y0,y1,kind)=>{const nz=22,ny=16,pos=[],uv=[],idx=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nz;i++){const z=z0+(z1-z0)*i/nz,y=y0+(y1-y0)*j/ny,h=hits(new X.Vector3(3*sg,y,z),new X.Vector3(-sg,0,0)),x=h.length?h[0].point.x*sg:1.05;pos.push(sg*(x+.004),y,z);uv.push(i/nz,j/ny)}
for(let j=0;j<ny;j++)for(let i=0;i<nz;i++){const a=j*(nz+1)+i;idx.push(a,a+1,a+nz+1,a+1,a+nz+2,a+nz+1)}const g=new X.BufferGeometry();g.setAttribute('position',new X.Float32BufferAttribute(pos,3));g.setAttribute('uv',new X.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new X.Mesh(g,tex(kind));o.userData.add=1;nr.add(o)};
const wing=(span,hOff,wz)=>{const wy=deck(0,wz+.2)+hOff,sh=new X.Shape();[[.24,0],[.02,.03],[-.2,.012],[-.22,.05],[-.02,.085],[.24,.058]].forEach(([u,y],i)=>i?sh.lineTo(u,y):sh.moveTo(u,y));
const wg=new X.ExtrudeGeometry(sh,{depth:span,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2});wg.translate(0,0,-span/2);wg.rotateY(Math.PI/2);add(wg,cb,0,wy,wz);
for(const s of[-1,1]){add(new Bx(.012,.2,.5),cb,s*(span/2+.012),wy+.03,wz);const px=s*.42,a=new X.Vector3(px,deck(px,-1.95)-.03,-1.95),b=new X.Vector3(px,wy,wz),m2=new X.Vector3(px,(a.y+b.y)/2+.03,-2.12);add(new X.TubeGeometry(new X.CatmullRomCurve3([a,m2,b]),16,.017,8,false),cb,0,0,0)}};
for(const w of W){const sc=w.position.z>0?(q.ws?q.ws[0]:1):(q.ws?q.ws[1]:1);w.scale.set(w.position.z>0?.385:1,sc,sc);w.position.x=Math.sign(w.position.x)*(w.position.z<0?.88:.9);if(q.cover){const cv=new X.Mesh(new X.CylinderGeometry(.41,.41,.03,40).rotateZ(Math.PI/2),new X.MeshStandardMaterial({color:q.cover,roughness:.35,metalness:.6,envMapIntensity:.25}));cv.position.x=Math.sign(w.position.x)*(w.position.z>0?.3:.1);w.add(cv)}}
if(q.build)q.build({add,cb,Bx,X,sx,decal,decalTop,deck,wing});return P}
window.B8={};const CQ={
b8v:{d:{roof:.07,nose:.12,noseW:.07,tail:.04,tailW:.03,rw:.06},ws:[1,1.07],c:0xf2c200,c2:0x0b0b0d,rim:0x0c0c0e,cal:0xf2c200,int:0x141417,int2:0x101012,build:H=>{
for(const s of[-1,1]){H.decal(s,-1.7,-.45,.5,1.12,'intake');H.decal(s,.55,1.15,.62,.82,'gill')}H.decalTop(-.62,.62,.9,1.95,'blades');H.wing(1.95,.46,-2.2)}},
b8z:{d:{roof:.03,nose:.08,noseW:.05,tail:.12,tailW:.08,rw:.02},ws:[1.03,1.03],cover:0x0a0a0c,c:0xf4f4f2,c2:0x0b0b0d,rim:0x0b0b0d,cal:0x2a2c31,int:0xe9e9e6,int2:0x15161a,build:H=>{
for(const s of[-1,1])H.decal(s,-1.5,-.8,.45,1.12,'slash');H.decalTop(-.74,.74,-1.3,.6,'solid');H.decalTop(-.62,.62,1.0,1.9,'solid')}},
b8k:{d:{roof:-.03,nose:.07,tail:.02,rw:.05},ws:[1,1],c:0x030304,c2:0x0e0e10,rim:0x0a0a0b,cal:0xb01818,int:0x2a1d17,int2:0x15110f,met:.15,rou:.38,cc:.6,ccr:.12,env:.45,build:H=>{
const {add,cb,Bx,X}=H;H.wing(1.9,.4,-2.2);for(const s of[-1,1])H.decal(s,.5,1.1,.66,.86,'gill');H.decalTop(-.34,.34,1.1,1.85,'hex');
for(let i=0;i<9;i++)add(new Bx(.012,.09,.26),cb,(i-4)*.14,.35,-2.18);
const ch=new X.MeshStandardMaterial({color:0x8d9097,metalness:1,roughness:.25});for(const x of[-.3,-.15,.15,.3]){add(new X.CylinderGeometry(.05,.05,.22,16).rotateX(Math.PI/2),ch,x,.42,-2.3);add(new X.CylinderGeometry(.037,.037,.225,16).rotateX(Math.PI/2),new X.MeshStandardMaterial({color:0x120805,emissive:0xff5a10,emissiveIntensity:.5}),x,.42,-2.3)}
add(new Bx(1.1,.26,.05),cb,0,.5,2.2);const ln=new X.MeshStandardMaterial({color:0xfff6e0,emissive:0xfff0c0,emissiveIntensity:.5});for(const s of[-1,1]){add(new X.CylinderGeometry(.15,.15,.06,24).rotateX(Math.PI/2),ln,s*.78,.72,1.95);add(new X.TorusGeometry(.16,.02,10,28),new X.MeshStandardMaterial({color:0xc9ccd2,metalness:1,roughness:.2}),s*.78,.72,1.97)}}},
veyronis:{d:{roof:.05,nose:.1,noseW:.04,tail:.1,tailW:.05,rw:.1},ws:[1,1.1],c:0x7a2cff,c2:0xe8c060,rim:0x8a5a20,cal:0xe8c060,int:0x1d1530,int2:0x120d1e,met:.7,rou:.18,build:H=>{
const {add,cb,Bx,X,deck}=H;H.decalTop(-.5,.5,-1.2,.6,'stripe','#e8c060');H.wing(1.7,.14,-2.15);const y=deck(0,-1.55);add(new Bx(.025,.34,1.0),cb,0,y+.16,-1.55);for(const s of[-1,1])H.decal(s,.5,1.1,.6,.84,'gill')}},
auron:{d:{roof:0,nose:.05,noseW:.03,tail:0,tailW:0,rw:.03},ws:[1.05,1.05],c:0xd93a06,c2:0x101010,rim:0x1a1a1c,cal:0xff6a00,int:0x241913,int2:0x130d09,build:H=>{
const {add,cb,Bx,deck}=H;H.decalTop(-.72,.72,-1.3,.55,'solid');H.wing(1.7,.3,-2.18);const y=deck(0,-.3);add(new Bx(.3,.1,.34),cb,0,y+.03,-.3);for(const s of[-1,1])H.decal(s,-1.6,-.9,.5,1.0,'intake')}}};
for(const k in KEYS)B8[k]=()=>{if(CQ[k]&&typeof ORIG!='undefined'&&ORIG&&ORIG.m){CONCB[k]=1;return conc(CQ[k])}CONCB[k]=0;const q=KEYS[k],P=_A(),M=THREE.Mesh,Bx=THREE.BoxGeometry,pm=P.m.children[0].material,gm=P.g[0].material,dk=P.m.children[2].material.clone(),m=new THREE.Group();
pm.color.setHex(q.c);pm.metalness=.5;pm.roughness=.2;pm.side=THREE.DoubleSide;gm.color.setHex(0x06080c);gm.opacity=.85;gm.side=THREE.DoubleSide;dk.color.setHex(0x0a0a0c);dk.side=THREE.DoubleSide;
const bg=loft(q.body.map(r=>r.slice()),k=='b8k'?3:4,70,44,true),body=new M(bg,pm);body.castShadow=true;m.add(body);
const cab=new M(loft(q.cab,2.4,36,32,false),gm);m.add(cab);
const ct=z=>{let b=null;for(const r of bg.userData.st)if(!b||Math.abs(r[0]-z)<Math.abs(b[0]-z))b=r;return b[3]-b[4]};
const add=(g,mt,x,y,z,ry=0,rz=0)=>{const o=new M(g,mt);o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.castShadow=true;m.add(o);return o};
const led=new THREE.MeshBasicMaterial({color:0xeaf4ff}),tlm=P.b[0];
add(new Bx(1.8,.03,.55),dk,0,.1,2.02);add(new Bx(.8,.13,.05),dk,0,.27,2.24);add(new Bx(1.5,.07,.5),dk,0,.15,-2.1);
for(const s of[-1,1]){const wl=add(new THREE.CylinderGeometry(.46,.46,.36,28,1,true),new THREE.MeshBasicMaterial({color:0x040405,side:THREE.DoubleSide}),s*.8,.37,1.38);wl.rotation.z=Math.PI/2;const w2=wl.clone();w2.position.z=-1.38;m.add(w2);
add(new Bx(.05,.27,.12),dk,s*.95,.5,.1);add(new Bx(.14,.07,.2),pm,s*.78,.86,.58,s*.3);}
if(k=='b8k'){for(const s of[-1,1]){const rg=add(new THREE.TorusGeometry(.13,.018,8,24),new THREE.MeshStandardMaterial({color:0xc9ccd2,metalness:1,roughness:.2}),s*.62,.62,1.78);add(new THREE.CircleGeometry(.12,24),led,s*.62,.62,1.785);for(const [a,b] of[[.4,.03]])0;
0}add(new Bx(.8,.22,.04),dk,0,.42,2.2);}
else{for(const s of[-1,1]){add(new Bx(.55,.035,.05),led,s*.52,.38,1.98,s*.28,-s*.12);add(new Bx(.3,.18,.04),dk,s*.7,.34,1.95,s*.35);}
for(const s of[-1,1])add(new Bx(.5,.28,.04),dk,s*.9,.54,-.85,0);add(new Bx(k=='b8z'?.8:.5,.015,.9),dk,0,ct(.9)+.012,.9);add(new Bx(1.3,.04,.05),tlm,0,.56,-2.2);}
if(k=='b8v'){for(const s of[-1,1])add(new Bx(.04,.32,.34),dk,s*.95,1.02,-2.1);add(new Bx(1.95,.045,.4),dk,0,1.14,-2.15);for(const s of[-1,1])add(new Bx(.05,.22,.1),dk,s*.5,.98,-2.1)}


if(k!='b8k'){const hz=z=>{let b=null;for(const r of bg.userData.st)if(!b||Math.abs(r[0]-z)<Math.abs(b[0]-z))b=r;return b},cf=new THREE.MeshStandardMaterial({color:0x08080a,roughness:.35,metalness:.5});
for(const s of[-1,1]){add(new Bx(.09,.5,1.0),cf,s*hz(-.85)[1],.58,-.85);add(new Bx(.1,.07,2.3),cf,s*(hz(0)[1]-.02),.19,.05);add(new Bx(.07,.2,.6),cf,s*(hz(1.5)[1]-.01),.45,1.5,s*.12);add(new Bx(.55,.05,.45),cf,s*.55,.12,2.02);add(new Bx(.2,.1,.5),cf,s*.85,.2,-2.0)}
add(new Bx(1.25,.15,.07),cf,0,.27,2.2)}
if(k=='b8k'){const X=THREE,cb=new X.MeshStandardMaterial({color:0x08080a,roughness:.32,metalness:.55}),ch=new X.MeshStandardMaterial({color:0x8d9097,metalness:1,roughness:.25});
const vc=document.createElement('canvas');vc.width=vc.height=256;const vg=vc.getContext('2d');vg.fillStyle='#040405';vg.fillRect(0,0,256,256);vg.strokeStyle='#3b3e46';vg.lineWidth=3;for(let r=0;r<11;r++)for(let c=0;c<9;c++){const x=c*30+(r%2?15:0)+6,y=r*26+12;vg.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;vg.lineTo(x+Math.cos(a)*14,y+Math.sin(a)*14)}vg.closePath();vg.stroke()}
const vt=new X.CanvasTexture(vc);vt.encoding=X.sRGBEncoding;const vm=new X.MeshStandardMaterial({map:vt,roughness:.5,metalness:.4});
const dy=ct(-1.85);add(new Bx(.74,.03,.66),cb,0,dy+.005,-1.85);const vp=add(new X.PlaneGeometry(.62,.54).rotateX(-Math.PI/2),vm,0,dy+.024,-1.85);
for(const sx of[-1,1]){add(new Bx(.05,.045,.7),pm,sx*.4,dy+.02,-1.85);add(new Bx(.03,.035,.66),cb,sx*.36,dy+.03,-1.85)}
for(let i=0;i<5;i++)add(new Bx(.62,.012,.014),cb,0,dy+.032,-1.62-i*.1);
const wy=1.16,wz=-2.22,sh=new X.Shape();[[.2,.0],[.0,.03],[-.18,.012],[-.2,.045],[-.02,.075],[.2,.05]].forEach(([u,y],i)=>i?sh.lineTo(u,y):sh.moveTo(u,y));const wg=new X.ExtrudeGeometry(sh,{depth:1.9,bevelEnabled:false});wg.translate(0,0,-.95);wg.rotateY(Math.PI/2);add(wg,cb,0,wy,wz);
for(const sx of[-1,1]){add(new Bx(.03,.2,.5),cb,sx*.95,wy+.04,wz);const A=new X.Vector3(sx*.42,dy,-1.98),B=new X.Vector3(sx*.42,wy-.01,wz),d=B.clone().sub(A),pl=add(new X.CylinderGeometry(.018,.026,d.length(),10),cb,0,0,0);pl.position.copy(A).addScaledVector(d,.5);pl.quaternion.setFromUnitVectors(new X.Vector3(0,1,0),d.normalize())}
add(new Bx(1.8,.012,.05),cb,0,wy+.07,wz-.19);
tlm.color.setHex(0x7a0a05);tlm.emissive.setHex(0xff1005);const tl2=new X.MeshStandardMaterial({color:0x2a0000,emissive:0xff1c10,emissiveIntensity:.9,roughness:.3});for(const sx of[-1,1]){add(new Bx(.38,.05,.04),tl2,sx*.58,.56,-2.285,sx*.08);add(new Bx(.34,.016,.042),tlm,sx*.58,.6,-2.29,sx*.08);add(new Bx(.22,.04,.04),tl2,sx*.8,.52,-2.2,sx*.9)}
add(new Bx(1.45,.17,.09),cb,0,.3,-2.27);add(new Bx(1.5,.05,.55),cb,0,.13,-2.05);
for(let i=0;i<9;i++)add(new Bx(.014,.15,.34),cb,(i-4)*.13,.17,-2.12);
const pc=document.createElement('canvas');pc.width=256;pc.height=84;const pg=pc.getContext('2d');pg.fillStyle='#f2c200';pg.fillRect(0,0,256,84);pg.fillStyle='#111';pg.font='bold 52px sans-serif';pg.textAlign='center';pg.textBaseline='middle';pg.fillText('B8 BLACK',128,44);const pt=new X.CanvasTexture(pc);pt.encoding=X.sRGBEncoding;add(new Bx(.34,.112,.012),new X.MeshStandardMaterial({map:pt,roughness:.5}),0,.43,-2.33);
for(const x of[-.3,-.15,.15,.3]){add(new X.CylinderGeometry(.046,.046,.2,16).rotateX(Math.PI/2),ch,x,.27,-2.3);add(new X.CylinderGeometry(.034,.034,.205,16).rotateX(Math.PI/2),new X.MeshStandardMaterial({color:0x120805,emissive:0xff5a10,emissiveIntensity:.5}),x,.27,-2.3)}}
P.m=m;P.g=[cab];
for(const p of P.w){p.position.x=Math.sign(p.position.x)*.88;p.children[1].material=p.children[1].material.clone();p.children[1].material.color.setHex(q.cal)}
{const R=fix(P,1);concWheels(R);return R}};
buildVey=()=>{if(typeof ORIG!='undefined'&&ORIG&&ORIG.m){CONCB.veyronis=1;return conc(CQ.veyronis)}CONCB.veyronis=0;return fix(_V())};buildAuron=()=>{if(typeof ORIG!='undefined'&&ORIG&&ORIG.m){CONCB.auron=1;return conc(CQ.auron)}CONCB.auron=0;return fix(_A())};
window.reskinBots=()=>{const ids=['b8k','veyronis','b8z','auron','b8v'];bots.forEach((b,n)=>{const P=conc(CQ[ids[n%ids.length]]);while(b.g.children.length)b.g.remove(b.g.children[0]);b.g.add(P.m);b.ws=[];for(const w of P.w){b.g.add(w);b.ws.push(w)}b.g.traverse(o=>{if(o.isMesh)o.castShadow=false});slim(b.g)})};
})();

/* ===== Apex Run: 3D cockpit system (per-car interiors, live digital cluster, steering wheel + hands) ===== */
(function(){
const T=THREE,V3=T.Vector3,PI=Math.PI;
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;t.encoding=T.sRGBEncoding;return t};
const leaT=tex(cvs(128,128,(g,w,h)=>{g.fillStyle='#8c8c8c';g.fillRect(0,0,w,h);for(let i=0;i<3500;i++){const v=110+Math.random()*60|0;g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(Math.random()*w,Math.random()*h,2,2)}}),4,4);
const carT=tex(cvs(64,64,g=>{for(let y=0;y<64;y+=8)for(let x=0;x<64;x+=8){const a=((x+y)/8)%2;g.fillStyle=a?'#30323a':'#15161a';g.fillRect(x,y,8,8);g.fillStyle=a?'#454955':'#24262c';g.fillRect(x,y+(a?0:4),8,2)}}),5,5);
const ST={
b8v:{lea:0x18191c,seat:0x1a1b1e,tr:0xf2c200,sc:0x0d0d0f,wh:'race',cl:'race'},
b8k:{lea:0x2a1d17,seat:0x33201a,tr:0xb01818,sc:0x16110e,wh:'round',cl:'dial'},
b8z:{lea:0x1d1e21,seat:0xe9e9e6,tr:0xa4aab2,sc:0x1a1b1e,wh:'flat',cl:'tech'},
veyronis:{lea:0x17112a,seat:0x1d1530,tr:0x8a3cff,sc:0x0d0a18,wh:'race',cl:'tech'},
auron:{lea:0x241913,seat:0x2b1b12,tr:0xff6a00,sc:0x130d09,wh:'flat',cl:'race'}};
const S=(o)=>new T.MeshStandardMaterial(o);
function mats(s){return{lea:S({color:s.lea,map:leaT,roughness:.6,metalness:.05}),seat:S({color:s.seat,map:leaT,roughness:.55}),alc:S({color:s.sc,roughness:.95}),car:S({color:0xffffff,map:carT,roughness:.3,metalness:.45}),met:S({color:0xc4c8cf,metalness:.95,roughness:.28}),trim:S({color:s.tr,roughness:.5}),blk:S({color:0x060607,roughness:.4,metalness:.3})}}
/* digital clusters */
function drawCl(kind,g,w,h,d,tr){g.fillStyle='#04060a';g.fillRect(0,0,w,h);const f=Math.min(1,d.rpm/8000),ac='#'+tr.toString(16).padStart(6,'0');g.textAlign='center';g.textBaseline='middle';
if(kind=='race'){for(let i=0;i<18;i++){const on=i/18<f,c=i<10?'#2be06a':i<15?'#ffb020':'#ff3030';g.fillStyle=on&&(f<.93||(d.t|0)%2)?c:'#1a1d24';g.fillRect(24+i*26,14,22,16)}
g.fillStyle='#fff';g.font='bold 120px sans-serif';g.fillText(d.gear,w*.5,h*.6);g.font='bold 78px sans-serif';g.textAlign='right';g.fillText(d.sp,w*.28,h*.55);g.font='22px sans-serif';g.fillStyle=ac;g.fillText('km/h',w*.28,h*.8);
g.fillStyle='#1a1d24';g.fillRect(w*.8,50,16,h-70);g.fillStyle='#35c8ff';g.fillRect(w*.8,50+(h-70)*(1-d.nit),16,(h-70)*d.nit);g.font='20px sans-serif';g.textAlign='center';g.fillStyle='#9aa';g.fillText('N2O',w*.8+8,h-12);g.fillStyle=d.tmp>105?'#ff5a3a':'#cfd';g.font='26px sans-serif';g.fillText(d.tmp+'\u00b0C',w*.9,h*.45)}
else if(kind=='tech'){g.lineWidth=16;g.strokeStyle='#1a1d24';g.beginPath();g.arc(w*.5,h*.62,h*.5,PI*.8,PI*2.2);g.stroke();g.strokeStyle=f>.9?'#ff3030':ac;g.beginPath();g.arc(w*.5,h*.62,h*.5,PI*.8,PI*(.8+1.4*f));g.stroke();
g.fillStyle='#fff';g.font='bold 100px sans-serif';g.fillText(d.sp,w*.5,h*.55);g.font='24px sans-serif';g.fillStyle=ac;g.fillText('km/h',w*.5,h*.8);g.font='bold 54px sans-serif';g.fillStyle='#fff';g.textAlign='left';g.fillText(d.gear,18,h*.2);g.font='20px sans-serif';g.fillStyle='#9aa';g.fillText('GEAR',18,h*.38);
g.textAlign='right';g.fillStyle=d.tmp>105?'#ff5a3a':'#cfd';g.font='26px sans-serif';g.fillText(d.tmp+'\u00b0C',w-18,h*.2);g.fillStyle='#1a1d24';g.fillRect(w-120,h*.82,100,10);g.fillStyle='#35c8ff';g.fillRect(w-120,h*.82,100*d.nit,10)}
else{for(const [cx,val,max,lab] of[[w*.24,Math.min(d.sp,320)/320,0,'km/h'],[w*.76,f,0,'x1000 rpm']]){g.strokeStyle='#c9ccd2';g.lineWidth=5;g.beginPath();g.arc(cx,h*.52,h*.42,0,PI*2);g.stroke();g.lineWidth=2;for(let i=0;i<=20;i++){const a=PI*(.75+1.5*i/20);g.beginPath();g.moveTo(cx+Math.cos(a)*h*.36,h*.52+Math.sin(a)*h*.36);g.lineTo(cx+Math.cos(a)*h*(i%5?.39:.33),h*.52+Math.sin(a)*h*(i%5?.39:.33));g.stroke()}
const a=PI*(.75+1.5*val);g.strokeStyle='#e02020';g.lineWidth=5;g.beginPath();g.moveTo(cx,h*.52);g.lineTo(cx+Math.cos(a)*h*.34,h*.52+Math.sin(a)*h*.34);g.stroke();g.fillStyle='#8a8d94';g.beginPath();g.arc(cx,h*.52,8,0,PI*2);g.fill();g.fillStyle='#9aa';g.font='18px sans-serif';g.fillText(lab,cx,h*.82)}
g.fillStyle='#fff';g.font='bold 64px sans-serif';g.fillText(d.gear,w*.5,h*.36);g.font='bold 34px sans-serif';g.fillText(d.sp,w*.5,h*.62);g.font='16px sans-serif';g.fillStyle='#9aa';g.fillText('km/h',w*.5,h*.78)}}
function basis(){const F=new T.Group(),bx=new V3(1,0,0),bz=axis.clone(),by=bz.clone().cross(bx).normalize();F.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(bx,by,bz));return F}
const R=.165;
function wheelModel(s,M){const F=basis(),kind=s.wh,n={round:2,flat:2.4,race:3}[kind],pts=[];
for(let i=0;i<56;i++){const a=i/56*PI*2,c=Math.cos(a),sn=Math.sin(a);let x=R*Math.sign(c)*Math.pow(Math.abs(c),2/n),y=R*(kind=='race'?.88:1)*Math.sign(sn)*Math.pow(Math.abs(sn),2/n);if(kind=='flat'&&y<-.76*R)y=-.76*R;pts.push(new V3(x,y,0))}
const add=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);F.add(o);return o};
add(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),80,.0175,10,true),kind=='race'?M.alc:M.lea);
add(new T.BoxGeometry(.008,.034,.02),M.trim,0,R*(kind=='race'?.88:1),0);
add(new T.CylinderGeometry(.046,.05,.034,24).rotateX(PI/2),M.met,0,0,0);
add(new T.BoxGeometry(.15,.088,.014),M.car,0,0,-.022);add(new T.BoxGeometry(.15,.008,.016),M.trim,0,.044,-.023);
const bc=[0x2c2f36,0x2c2f36,0x2c2f36,0x2c2f36];[[-.05,.012],[-.05,-.018],[.05,.012],[.05,-.018]].forEach(([x,y],i)=>add(new T.CylinderGeometry(.009,.009,.01,12).rotateX(PI/2),S({color:bc[i],roughness:.4,emissive:0x000000,emissiveIntensity:0}),x,y,-.03));
add(new T.CylinderGeometry(.014,.014,.01,16).rotateX(PI/2),M.met,0,-.004,-.03);
for(const sx of[-1,1])add(new T.BoxGeometry(R-.05,.022,.012),M.met,sx*(.05+(R-.05)/2),0,0);
if(kind!='race')add(new T.BoxGeometry(.022,R-.06,.012),M.met,0,-(.05+(R-.06)/2),0);
F.userData.leds=[];if(kind=='race'||kind=='flat')for(let i=0;i<7;i++){const c=i<3?0x30e060:i<5?0xffb020:0xff3030,m=S({color:0x15161a,emissive:c,emissiveIntensity:0});F.userData.leds.push(m);add(new T.BoxGeometry(.012,.005,.005),m,(i-3)*.016,.056,-.025)}
return F}
const glv=S({color:0x121215,roughness:.7}),cuf=S({color:0x9a9ca2,roughness:.8}),slv=S({color:0x18191d,roughness:.85}),stp=S({color:0xd8261c,roughness:.5});
const Mx=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o},Cy=(r,l)=>new T.CylinderGeometry(r,r,l,10);
function hand(deg){const H=new T.Group(),a=deg*PI/180;H.position.set(Math.cos(a)*R,Math.sin(a)*R,0);H.rotation.z=a;
H.add(Mx(new T.BoxGeometry(.034,.088,.07),glv,.034,0,-.03),Mx(new T.BoxGeometry(.004,.058,.04),stp,.0525,0,-.03),Mx(Cy(.0365,.045).rotateX(PI/2),cuf,.036,0,-.088));
for(let i=0;i<4;i++){const y=(i-1.5)*.0225;H.add(Mx(Cy(.0108,.078).rotateZ(PI/2),glv,0,y,-.026),Mx(new T.SphereGeometry(.0108,12,8),glv,-.039,y,-.026),Mx(Cy(.0105,.03).rotateX(PI/2),glv,-.039,y,-.011))}
H.add(Mx(Cy(.0118,.055).rotateZ(PI/2),glv,.004,.058,.026),Mx(new T.SphereGeometry(.0118,12,8),glv,-.0235,.058,.026));
const W=new T.Object3D();W.position.set(.036,0,-.115);H.add(W);H.userData.W=W;return H}
const fa=[0,1].map(()=>{const o=new T.Mesh(new T.CylinderGeometry(.03,.042,1,14),slv);o.frustumCulled=false;car.add(o);return o});
/* body shell cut-away while in cockpit view */
function cutaway(m){if(m.userData.cp)return;m.userData.cp=1;m.onBeforeCompile=sh=>{sh.uniforms.uCp={value:0};m.userData.u=sh.uniforms.uCp;
sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vCz;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCz=position.z;');
sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCp;varying float vCz;').replace('void main() {','void main() {\nif(uCp>.5&&vCz<.93&&vCz>-1.3)discard;')};m.needsUpdate=true}
function buildInt(id){const s=ST[id],M=mats(s),g=new T.Group(),ex=.3,cl=document.createElement('canvas');cl.width=512;cl.height=192;
const box=(w,h,d,m,x,y,z,rx=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.x=rx;g.add(o);return o};
const rod=(a,b,r,m)=>{const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize());g.add(o);return o};
const ext=(pts,w,bv,m,x=0)=>{const sh=new T.Shape();pts.forEach(([u,y],i)=>i?sh.lineTo(u,y):sh.moveTo(u,y));const ge=new T.ExtrudeGeometry(sh,{depth:w,bevelEnabled:bv>0,bevelThickness:bv,bevelSize:bv,bevelSegments:2});ge.translate(0,0,-w/2);ge.rotateY(-PI/2);const o=new T.Mesh(ge,m);o.position.x=x;g.add(o);return o};

ext([[1,.55],[1,.7],[.82,.74],[.66,.745],[.5,.72],[.46,.6],[.55,.45],[.95,.45]],1.5,.025,M.lea);
box(1.46,.05,.5,M.car,0,.69,.9,-.14);
ext([[.74,.72],[.73,.805],[.62,.82],[.5,.785],[.5,.72]],.5,.012,M.lea,ex);
box(.48,.2,.02,M.blk,ex,.79,.745);
const csc=Mx(new T.PlaneGeometry(.42,.157),new T.MeshBasicMaterial({map:(()=>{const t=new T.CanvasTexture(cl);t.encoding=T.sRGBEncoding;return t})()}),ex,.79,.488);csc.lookAt(ex,.96,0);g.add(csc);
const dsp=Mx(new T.PlaneGeometry(.25,.14),new T.MeshBasicMaterial({color:0x0a0e14}),0,.745,.5);dsp.lookAt(0,.96,.2);g.add(dsp);box(.29,.18,.02,M.blk,0,.745,.53).lookAt(0,.9,.1);
for(const x of[-.55,.55])box(.09,.05,.02,M.blk,x,.735,.55).lookAt(x,.9,.1),rod([x-.045,.735,.545],[x+.045,.735,.545],.004,M.met);
for(const sx of[-1,1]){ext([[.9,.3],[.9,.72],[.5,.76],[-.8,.8],[-.88,.3]],.07,.01,M.lea,sx*.775);box(.04,.02,1.7,M.car,sx*.745,.79,.05);box(.1,.05,.55,M.lea,sx*.7,.58,-.1);box(.03,.035,.2,M.met,sx*.738,.66,.3);
rod([sx*.76,.73,.95],[sx*.63,1.03,.12],.02,M.blk);rod([sx*.77,.74,-.55],[sx*.62,1.03,-.5],.04,M.blk);rod([sx*.62,1.03,.12],[sx*.6,1.03,-.9],.03,M.blk);
box(.18,.04,.5,M.alc,sx*.0+0,.3,0);}
rod([-.64,1.03,.12],[.64,1.03,.12],.03,M.blk);box(1.3,.025,1.05,M.alc,0,1.045,-.4);box(.22,.05,.03,M.blk,0,.96,.16);rod([0,1.03,.14],[0,.985,.16],.01,M.met);
box(1.5,.02,2.1,M.alc,0,.3,-.1);box(1.46,.65,.04,M.alc,0,.62,-1.05);
ext([[.5,.3],[.5,.5],[.3,.56],[-.9,.58],[-.9,.3]],.2,.015,M.lea,0);box(.17,.012,1.0,M.car,0,.585,-.2);rod([0,.585,.12],[0,.64,.12],.012,M.met);box(.04,.04,.06,M.met,0,.655,.12);
for(let i=0;i<5;i++)box(.016,.016,.016,S({color:0x2c2f36,roughness:.4}),-.06+i*.03,.594,.0);
for(const [x,c] of[[ex,1],[-.3,0]]){box(.52,.12,.52,M.seat,x,.36,-.55);box(.52,.64,.12,M.seat,x,.7,-.82,-.2);for(const sx of[-1,1]){box(.09,.5,.16,M.seat,x+sx*.27,.64,-.76,-.18);box(.09,.12,.5,M.seat,x+sx*.27,.43,-.55)}box(.2,.2,.1,M.seat,x,1.0,-.9);box(.04,.5,.005,M.trim,x,.7,-.755,-.2)}
for(const [dx,w] of[[-.1,.09],[0,.07],[.1,.07]])box(w,.012,.1,M.met,ex+dx,.34,.86,-.5);
for(const sx of[-1,1])box(.05,.1,.008,M.met,ex+sx*.15,.69,.3,.35);box(.1,.07,.18,M.blk,ex,.58,.36);
g.userData={cl,cx:cl.getContext('2d'),tex:csc.material.map,s};
const dc=document.createElement('canvas');dc.width=256;dc.height=140;const dg=dc.getContext('2d');dg.fillStyle='#070b12';dg.fillRect(0,0,256,140);dg.strokeStyle='#'+s.tr.toString(16).padStart(6,'0');dg.lineWidth=4;dg.beginPath();dg.arc(128,60,34,0,PI*2);dg.stroke();dg.fillStyle='#e6e8ee';dg.font='bold 26px sans-serif';dg.textAlign='center';dg.fillText('B8',128,70);dg.font='14px sans-serif';dg.fillStyle='#8a93a3';dg.fillText('DRIVE   AERO   TYRES   MAP',128,122);dsp.material.map=new T.CanvasTexture(dc);dsp.material.map.encoding=T.sRGBEncoding;dsp.material.needsUpdate=true;
g.visible=false;car.add(g);return g}
const INT={};let fr=0,hd=null;
window.handsUpdate=()=>{if(bodyM&&bodyM.userData.rin!==!!inside){bodyM.userData.rin=!!inside;bodyM.children.forEach(o=>{if(o.userData&&o.userData.roof)o.visible=!inside})}nitroFx();mirrorFx(inside&&!(typeof garage!='undefined'&&garage));if(!wheel)return;const id=curCar,s=window.CONCB&&CONCB[id]?null:ST[id],on=inside||(typeof garage!='undefined'&&garage&&typeof view2!='undefined'&&view2==4);
if(s&&!INT[id])INT[id]=buildInt(id);
for(const k in INT)INT[k].visible=on&&k==id;
if(bodyM)bodyM.traverse(o=>{if(o.isMesh&&o.material&&o.material.name=='Paint 1'&&s){cutaway(o.material);if(o.material.userData.u)o.material.userData.u.value=on?1:0}});
if(!wheel.userData.cp){wheel.userData.cp=1;let F;
if(s){while(wheel.children.length)wheel.remove(wheel.children[0]);wheel.position.set(.3,.66,.30);F=wheelModel(s,mats(s))}else{F=basis()}
const H=[];wheel.add(F);wheel.userData.H=H;wheel.userData.F=F}
const H=wheel.userData.H;wheel.userData.F.visible=on;for(const f of fa)f.visible=false;if(!on)return;
if(s)eye.set(.3,.96,-.02);car.updateMatrixWorld(true);
H.forEach((h,i)=>{const p=new V3();h.userData.W.getWorldPosition(p);car.worldToLocal(p);const e=new V3(eye.x+(i?.3:-.3),eye.y-.48,eye.z-.02),d=p.clone().sub(e),len=d.length(),f=fa[i];f.position.copy(e).addScaledVector(d,.5);f.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize());f.scale.set(1,len,1)});
{const L=wheel.userData.F.userData.leds;if(L)L.forEach((m,i)=>m.emissiveIntensity=(i+1)/7<=Math.min(1,RPM/7600)?1.4:0)}
if(s&&INT[id]&&(fr++%4==0)){const u=INT[id].userData;drawCl(s.cl,u.cx,512,192,{sp:Math.round(Math.abs(v)*3.6),gear:v<-.5?'R':G+1,rpm:RPM,nit:Math.max(0,Math.min(1,nitro)),tmp:Math.round(temp),t:performance.now()/120},s.tr);u.tex.needsUpdate=true}};
})();

/* ===== Nitro flame boost: works on every car; blue flames once the nitro upgrade is bought ===== */
(function(){
const T=THREE,V=T.Vector3;
const gl=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t})();
const am=()=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const cone=(r,h)=>{const ge=new T.ConeGeometry(r,h,14,1,true);ge.translate(0,h/2,0);ge.rotateX(-Math.PI/2);return ge};
const PAL={fire:[0xe02a00,0xff8a14,0xffe9b0,0xff6a20],blue:[0x0a24ff,0x1760ff,0x7fc0ff,0x2470ff]},OP={fire:[.8,.72,.5,.85],blue:[.95,.6,.34,.75]},rc=new T.Raycaster();
function rear(x,y){car.updateMatrixWorld(true);rc.set(car.localToWorld(new V(x,y,-7)),new V(0,0,1).transformDirection(car.matrixWorld));
const h=rc.intersectObjects(bodyM.children,true).filter(t=>t.object.material&&!t.object.userData.add&&!t.object.material.transparent);return h.length?car.worldToLocal(h[0].point.clone()).z:-2.25}
function mk(id){const g=new T.Group(),pts=[];g.userData.f=[];
if(id=='b8k')for(const x of[-.3,-.15,.15,.3])pts.push([x,.42,-2.42]);else for(const x of[-.4,.4])pts.push([x,.5,rear(x,.5)-.03]);
for(const [x,y,z] of pts){const f=new T.Group();f.position.set(x,y,z);const o=new T.Mesh(cone(.1,1.9),am()),m=new T.Mesh(cone(.062,1.3),am()),c=new T.Mesh(cone(.028,.55),am()),s=new T.Sprite(new T.SpriteMaterial({map:gl,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
f.add(o,m,c,s);f.userData.p=[o,m,c,s];g.add(f);g.userData.f.push(f)}g.visible=false;g.userData.tier='';car.add(g);return g}
const FX={};let k=0,t0=performance.now();
window.nitroFx=()=>{const now=performance.now(),dt=Math.min(.05,(now-t0)/1000);t0=now;const on=!!(K.nitro&&nitro>0);k+=((on?1:0)-k)*Math.min(1,dt*(on?14:6));
const key=curCar+'|'+(bodyM?bodyM.uuid:'');if(!FX[key]&&bodyM){for(const q in FX){car.remove(FX[q]);delete FX[q]}FX[key]=mk(curCar)}
const g=FX[key];if(!g)return;g.visible=k>.03;if(k<.03)return;
const tier=UP.nitro>0?'blue':'fire';if(g.userData.tier!=tier){g.userData.tier=tier;for(const f of g.userData.f){const p=f.userData.p,c=PAL[tier];for(let i=0;i<3;i++)p[i].material.color.setHex(c[i]);p[3].material.color.setHex(c[3])}}
const ps=Math.min(2,.9+.22*UP.nitro),R=Math.random;for(const f of g.userData.f){const p=f.userData.p,a=.8+R()*.4;p[0].scale.set(a,a,k*ps*(.8+R()*.5));p[1].scale.set(a,a,k*ps*(.75+R()*.5));p[2].scale.set(a,a,k*ps*(.7+R()*.6));
const s=(.35+R()*.15)*(.5+k)*ps;p[3].scale.set(s,s,1);p[3].position.z=.05;p.forEach((m,i)=>{m.material.opacity=Math.min(1,k*1.1)*OP[g.userData.tier][i]})}};
})();

/* ===== Working side mirrors: live rear-view images shown as mirror inserts at the screen edges (cockpit view only) ===== */
(function(){
const T=THREE,V=T.Vector3,W=320,H=180,rts=[0,1].map(()=>{const r=new T.WebGLRenderTarget(W,H);r.texture.encoding=T.sRGBEncoding;r.texture.wrapS=T.RepeatWrapping;r.texture.repeat.x=-1;r.texture.offset.x=1;return r});
const mc=new T.PerspectiveCamera(52,W/H,.12,600),sc2=new T.Scene(),oc=new T.OrthographicCamera(-1,1,1,-1,0,1),bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0x0b0e14})),
mp=[0,1].map(i=>new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:rts[i].texture,toneMapped:false})));
sc2.add(bg,mp[0],mp[1]);let on=false,fr=0;
window.mirrorFx=o=>{on=o;if(!o||!bodyM)return;let M=bodyM.userData.mir;
if(!M){M=[null,null];bodyM.updateMatrixWorld(true);bodyM.traverse(x=>{if(x.isMesh&&x.material&&/Mirror/.test(x.material.name||'')){const p=bodyM.worldToLocal(new T.Box3().setFromObject(x).getCenter(new V));M[p.x>0?0:1]=p}});M[0]=M[0]||new V(.98,1.05,.12);M[1]=M[1]||new V(-.98,1.05,.12);bodyM.userData.mir=M}
const i=fr++%2,p=M[i],sg=i?-1:1,wt=bodyM.localToWorld(p.clone().add(new V(sg*.4,-.04,-1).normalize().multiplyScalar(20)));mc.position.copy(bodyM.localToWorld(p.clone()));mc.lookAt(wt);
const old=R.getRenderTarget(),au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(rts[i]);R.render(S,mc);R.setRenderTarget(old);R.shadowMap.autoUpdate=au};
window.mirrorOverlay=()=>{if(!on)return;const sz=R.getSize(new T.Vector2()),w=sz.x*.17,h=w*H/W,y=sz.y*.43,ac=R.autoClear;R.autoClear=false;R.setScissorTest(true);
[[sz.x*.012,0],[sz.x*.988-w,1]].forEach(([x,i])=>{bg.visible=true;mp[0].visible=mp[1].visible=false;R.setViewport(x-3,y-3,w+6,h+6);R.setScissor(x-3,y-3,w+6,h+6);R.clearDepth();R.render(sc2,oc);
bg.visible=false;mp[i].visible=true;R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);R.render(sc2,oc)});
R.setScissorTest(false);R.setViewport(0,0,sz.x,sz.y);R.autoClear=ac};
})();


(function(){const d=document.createElement('div');d.textContent='Car Concept model: Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0';d.style.cssText='position:absolute;left:50%;bottom:2px;transform:translateX(-50%);font-size:9px;color:#cfd6e4;opacity:.6;pointer-events:none;z-index:6;white-space:nowrap';$('stage').appendChild(d);setInterval(()=>{d.style.display=(typeof garage!='undefined'&&garage)?'block':'none'},400)})();
/* ===== MAPS: Coastline (original) + Canyon Run, Alpine Pass, Neon Docks ===== */
(function(){
const X=THREE;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const cvt=(w,h,f,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new X.CanvasTexture(c);t.encoding=X.sRGBEncoding;t.wrapS=t.wrapT=X.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t};
const near=(x,z,d)=>{for(let k=0;k<N;k+=5){const dx=P[k].x-x,dz=P[k].z-z;if(dx*dx+dz*dz<d*d)return true}return false};
const place=(n,o0,o1,hf)=>{const out=[];for(let t=0;t<n*8&&out.length<n;t++){const i=(rnd()*N)|0,o=(rnd()<.5?-1:1)*(o0+rnd()*(o1-o0)),x=P[i].x+D[i].z*o,z=P[i].z-D[i].x*o;if(near(x,z,o0-1))continue;out.push({x,z,i,o,y:hf(i,o,x,z)})}return out};
const inst=(geo,mat,arr,fn)=>{const im=new X.InstancedMesh(geo,mat,arr.length),d=new X.Object3D();arr.forEach((a,k)=>{d.position.set(0,0,0);d.rotation.set(0,0,0);d.scale.set(1,1,1);fn(d,a,k);d.updateMatrix();im.setMatrixAt(k,d.matrix)});S.add(im);return im};
const sampleY=()=>{let a=1e9,b=-1e9;for(const p of P){a=Math.min(a,p.y);b=Math.max(b,p.y)}return[a,b]};
function ring(col,snow,hmax,rb){let cx=0,cz=0;for(const p of P){cx+=p.x;cz+=p.z}cx/=P.length;cz/=P.length;const g=new X.CylinderGeometry(rb*.6,rb,150,160,8,true),p=g.attributes.position,cl=[],c=new X.Color();
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),t=(p.getY(i)+75)/150,n=Math.abs(Math.sin(a*11))*.5+Math.abs(Math.sin(a*27+1))*.3+Math.sin(a*61+t*9)*.08,h=t*(hmax*n+hmax*.2),r=rb-t*rb*.3+Math.sin(a*47+t*13)*14;p.setXYZ(i,cx+Math.cos(a)*r,h-10,cz+Math.sin(a)*r);c.set(col);if(snow&&h>hmax*.45)c.lerp(new X.Color(0xf4f8ff),Math.min(1,(h-hmax*.45)/(hmax*.2)));else c.multiplyScalar(.7+n*.5);cl.push(c.r,c.g,c.b)}
g.setAttribute('color',new X.Float32BufferAttribute(cl,3));g.computeVertexNormals();S.add(new X.Mesh(g,new X.MeshLambertMaterial({vertexColors:true,side:X.DoubleSide})))}
function common(d){const[ymin]=sampleY();
strip([-7,7],i=>P[i].y,M({map:asphalt(),roughness:d.rough||.7,metalness:d.metal||0}),14);
for(const o of[-7.9,7])strip([o,o+.9],i=>P[i].y+.03,M({map:kt}),5);
const gm=M({map:cvt(256,256,d.gtex,6,1),color:d.gcol||0xffffff});strip([7,10,16,25,40,60,90,130],d.hf,gm,24);strip([-130,-90,-60,-40,-25,-16,-10,-7],d.hf,gm,24);
const gp=new X.Mesh(new X.PlaneGeometry(6000,6000),M({color:d.plane,roughness:1}));gp.rotation.x=-Math.PI/2;gp.position.y=ymin+d.planeY;S.add(gp);
for(const o of[-8.6,8.6]){const m=strip([o,o],i=>P[i].y,steel),a=m.geometry.attributes.position;for(let i=0;i<=N;i++){a.setY(i*2,P[i].y+.55);a.setY(i*2+1,P[i].y+.9)}m.geometry.computeVertexNormals();
const posts=new X.InstancedMesh(new X.BoxGeometry(.12,.75,.12),steel,N/3|0),q=new X.Object3D();for(let k=0;k<(N/3|0);k++){const i=k*3;q.position.set(P[i].x+D[i].z*o,P[i].y+.35,P[i].z-D[i].x*o);q.updateMatrix();posts.setMatrixAt(k,q.matrix)}S.add(posts)}
for(const x of[-9.5,9.5])box(.6,9,.6,steel,x,4.5,0);box(20,.5,.8,steel,0,9.2,0);stand(1,6,10,100);stand(-1,4,30,70);
if(d.ring)ring(d.ring[0],d.ring[1],d.ring[2],d.ring[3])}
const tx={
sand:(g,w,h)=>{g.fillStyle='#d3a266';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=150+Math.random()*70|0;g.fillStyle=`rgba(${v},${v-35},${v-85},.45)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle='rgba(120,70,30,.18)';for(let y=0;y<h;y+=14){g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(w/2,y+8,w,y);g.stroke()}},
snow:(g,w,h)=>{g.fillStyle='#eef3f8';g.fillRect(0,0,w,h);for(let i=0;i<4000;i++){const v=205+Math.random()*50|0;g.fillStyle=`rgba(${v-10},${v},${v+5},.6)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}},
grass:(g,w,h)=>{g.fillStyle='#4b7a3b';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=70+Math.random()*60|0;g.fillStyle=`rgba(${v-20},${v+40},${v-30},.5)`;g.fillRect(Math.random()*w,Math.random()*h,2,3)}},
city:(g,w,h)=>{g.fillStyle='#23262f';g.fillRect(0,0,w,h);for(let i=0;i<4000;i++){const v=30+Math.random()*30|0;g.fillStyle=`rgb(${v},${v},${v+6})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle='#3a3f4c';g.lineWidth=2;for(let k=0;k<=w;k+=64){g.beginPath();g.moveTo(k,0);g.lineTo(k,h);g.stroke();g.beginPath();g.moveTo(0,k);g.lineTo(w,k);g.stroke()}}};
const plantTex=(draw)=>cvt(256,256,draw);
const cactus=()=>plantTex(g=>{g.fillStyle='#3f7d3a';const r=(x,y,w,h)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,w/2):g.rect(x,y,w,h);g.fill()};r(113,60,30,196);r(60,120,24,70);r(60,172,70,18);r(172,90,24,80);r(130,150,66,18);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(122,70,4,180)});
const pine=(snow=true)=>plantTex(g=>{g.fillStyle='#3a2a1c';g.fillRect(120,200,16,56);for(let k=0;k<5;k++){const y=20+k*40,w=34+k*20;g.fillStyle=`hsl(${135+k*2},${34}%,${15+k*2}%)`;g.beginPath();g.moveTo(128,y);g.lineTo(128+w,y+58);g.lineTo(128-w,y+58);g.closePath();g.fill();if(snow){g.fillStyle='rgba(240,246,252,.75)';g.beginPath();g.moveTo(128,y);g.lineTo(128+w*.55,y+30);g.lineTo(128-w*.55,y+30);g.closePath();g.fill()}}});
const wins=()=>cvt(128,256,(g,w,h)=>{g.fillStyle='#10131c';g.fillRect(0,0,w,h);for(let y=6;y<h-4;y+=14)for(let x=6;x<w-4;x+=14){const r=Math.random();g.fillStyle=r<.45?'#0b0e16':r<.75?'#ffd68a':r<.9?'#9fd8ff':'#ff8fd0';g.fillRect(x,y,8,9)}},1,1);
const DEFS=[{n:'Coastline',tm:null},
{n:'Mesa Speedway',tm:0,len:'',fog:[0xe8cfa6,0xd98f5a,0x2a1d1a],pts:[[0,0,-210],[0,0.1,-171.8],[0,0.39,-133.6],[0,0.82,-95.5],[0,1.37,-57.3],[0,1.99,-19.1],[0,2.67,19.1],[0,3.42,57.3],[0,4.47,95.5],[0,5.69,133.6],[0,6.91,171.8],[0,7.99,210],[0.7,8.27,222.3],[2.8,8.52,234.5],[6.2,8.72,246.3],[10.9,8.87,257.8],[16.9,8.97,268.6],[24,9,278.6],[32.2,8.95,287.8],[41.4,8.8,296],[51.5,8.57,303.2],[62.3,8.26,309.2],[73.7,7.89,313.9],[85.6,7.47,317.3],[97.7,7,319.4],[110.1,6.51,320.1],[150.1,4.8,320.1],[190.1,3.22,320.1],[230.1,2.4,320.1],[270.1,1.55,320.1],[310.1,0.61,320.1],[350.1,-0.33,320.1],[362.3,-0.62,320.6],[374.4,-0.9,322.2],[386.3,-1.16,324.8],[398,-1.42,328.5],[409.2,-1.67,333.2],[420.1,-1.9,338.8],[430.4,-2.12,345.4],[440.1,-2.32,352.8],[449.1,-2.5,361.1],[470.3,-2.86,382.3],[491.5,-3.06,403.5],[500.5,-3.09,411.8],[510.2,-3.09,419.2],[520.5,-3.06,425.8],[531.4,-2.98,431.4],[542.6,-2.8,436.1],[554.3,-2.53,439.7],[566.2,-2.19,442.4],[578.3,-1.77,444],[590.5,-1.29,444.5],[625.5,0.35,444.5],[660.5,2.26,444.5],[695.5,4.24,444.5],[730.5,6.1,444.5],[742.6,6.68,443.8],[754.5,7.22,441.6],[766,7.7,438],[777,8.13,433.1],[787.4,8.56,426.8],[796.9,8.98,419.4],[805.4,9.41,410.8],[812.9,9.84,401.3],[819.1,10.27,391],[824.1,10.69,379.9],[827.7,11.09,368.4],[829.9,11.49,356.5],[830.6,11.86,344.5],[830.6,12.95,304.5],[830.6,13.71,264.5],[830.6,14.02,224.5],[830.6,13.75,184.5],[830.6,12.88,144.5],[830.6,11.56,104.5],[830.6,9.98,64.5],[830.6,8.32,24.5],[830.6,6.75,-15.5],[830.6,5.58,-55.5],[830.6,4.56,-95.5],[830.6,3.43,-135.5],[830.6,2.27,-175.5],[830.6,1.13,-215.5],[830.6,0.07,-255.5],[830.6,-0.83,-295.5],[829.9,-1.06,-307.6],[827.7,-1.27,-319.5],[824.1,-1.46,-331],[819.1,-1.63,-342],[812.9,-1.76,-352.4],[805.4,-1.87,-361.9],[796.9,-1.95,-370.4],[787.4,-1.99,-377.9],[777,-2,-384.1],[766,-1.97,-389.1],[754.5,-1.86,-392.7],[742.6,-1.7,-394.9],[730.5,-1.48,-395.6],[689.9,-0.38,-395.6],[649.2,1.11,-395.6],[608.6,2.76,-395.6],[567.9,4.4,-395.6],[527.3,5.79,-395.6],[486.6,6.75,-395.6],[446,7.11,-395.6],[405.3,7.02,-395.6],[364.7,6.61,-395.6],[324,5.97,-395.6],[283.3,5.19,-395.6],[242.7,4.38,-395.6],[202,3.64,-395.6],[161.4,3.04,-395.6],[120.7,2.56,-395.6],[80.1,2.03,-395.6],[67.6,1.87,-394.6],[55.3,1.71,-391.7],[43.7,1.54,-386.9],[33,1.38,-380.3],[23.5,1.23,-372.1],[15.3,1.08,-362.6],[8.7,0.93,-351.9],[3.9,0.79,-340.3],[1,0.66,-328],[0,0.54,-315.5],[0,0.26,-280.3],[0,0.07,-245.2]],
 build(){const hf=(i,o,x,z)=>{const a=Math.abs(o);return P[i].y-.05+(a>10?Math.pow(Math.min(1,(a-10)/55),1.5)*(34+noise(x,z)*10):0)+(a>10?noise(x*3,z*3)*.3:0)};
 common({gtex:tx.sand,hf,plane:0xc9955a,planeY:-3,ring:[0xb0603a,false,170,760]});
 const rk=M({color:0xa8553a,flatShading:true});inst(new X.DodecahedronGeometry(1,0),rk,place(240,13,125,hf),(d,a)=>{const s=1.2+rnd()*5;d.position.set(a.x,a.y+s*.3,a.z);d.rotation.set(rnd()*3,rnd()*3,rnd()*3);d.scale.set(s,s*(.5+rnd()*.5),s*(.8+rnd()*.4))});
 inst(new X.CylinderGeometry(.8,1.25,1,7),M({color:0xb25a38,flatShading:true}),place(36,70,135,hf),(d,a)=>{const h=18+rnd()*40;d.position.set(a.x,a.y+h/2-2,a.z);d.scale.set(8+rnd()*10,h,8+rnd()*10);d.rotation.y=rnd()*3});
 const cm=new X.MeshLambertMaterial({map:cactus(),alphaTest:.45,side:X.DoubleSide}),cp=place(150,12,45,hf),pg=new X.PlaneGeometry(1,1).translate(0,.5,0);for(const r of[0,1.57])inst(pg,cm,cp,(d,a,k)=>{const h=3+rnd()*3;d.position.set(a.x,a.y-.1,a.z);d.rotation.y=r+k;d.scale.set(h*.7,h,1)})}},
{n:'Alpine Switchbacks',tm:0,fog:[0xd8e6f4,0xb9a8b8,0x101a2a],pts:[[0,0,-150],[0,0.27,-112.5],[0,1.45,-75],[0,3.23,-37.5],[0,4.73,0],[0,6.06,37.5],[0,7.55,75],[0,9.19,112.5],[0,10.93,150],[-2,11.54,162.4],[-7.7,12.16,173.6],[-16.6,12.78,182.5],[-27.8,13.41,188.2],[-40.2,14.06,190.2],[-52.6,14.77,188.2],[-63.8,15.5,182.5],[-72.7,16.26,173.6],[-78.4,17.03,162.4],[-80.3,17.82,150],[-80.3,20.44,110],[-80.3,23.13,70],[-80.3,25.82,30],[-80.3,28.4,-10],[-80.3,30.81,-50],[-80.3,33.25,-90],[-82.3,34.02,-102.4],[-88,34.78,-113.6],[-96.9,35.54,-122.5],[-108.1,36.3,-128.2],[-120.5,37.05,-130.2],[-132.9,37.8,-128.2],[-144.1,38.54,-122.5],[-153,39.28,-113.6],[-158.7,40.01,-102.4],[-160.7,40.72,-90],[-160.7,43.14,-50],[-160.7,45.83,-10],[-160.7,48.48,30],[-160.7,50.93,70],[-160.7,53.05,110],[-160.7,55,150],[-162.6,55.66,162.4],[-168.3,56.29,173.6],[-177.2,56.86,182.5],[-188.4,57.36,188.2],[-200.8,57.78,190.2],[-213.2,58.09,188.2],[-224.4,58.29,182.5],[-233.3,58.35,173.6],[-239,58.27,162.4],[-241,58.02,150],[-241,56.63,108.8],[-241,54.34,67.5],[-241,51.29,26.3],[-241,47.63,-15],[-241,43.78,-56.3],[-241,39.36,-97.5],[-241,34.44,-138.8],[-241,29.43,-180],[-239.5,28.04,-191.7],[-234.9,26.69,-202.6],[-227.8,25.38,-211.9],[-218.4,24.13,-219.1],[-207.5,22.94,-223.6],[-195.9,21.77,-225.1],[-158.2,17.33,-225.1],[-120.5,13.3,-225.1],[-82.8,9.73,-225.1],[-45.1,6.71,-225.1],[-33.4,5.81,-223.6],[-22.6,4.49,-219.1],[-13.2,3.33,-211.9],[-6,2.35,-202.6],[-1.5,1.53,-191.7],[0,0.88,-180]],
 build(){const hf=(i,o,x,z)=>{const a=Math.abs(o),r=Math.pow(Math.min(1,Math.max(0,(a-9)/60)),1.3);return P[i].y-.05+(a>9?(o<0?r*(42+noise(x,z)*8):-r*26+noise(x*2,z*2)*1.2):0)};
 common({gtex:tx.snow,hf,plane:0xdfe8f2,planeY:-45,ring:[0x7c8794,true,260,820]});
 const pm=new X.MeshLambertMaterial({map:pine(),alphaTest:.45,side:X.DoubleSide}),pg=new X.PlaneGeometry(1,1).translate(0,.5,0),pp=place(1000,12,115,hf);for(const r of[0,1.57])inst(pg,pm,pp,(d,a,k)=>{const h=7+rnd()*8;d.position.set(a.x,a.y-.3,a.z);d.rotation.y=r+k;d.scale.set(h*.62,h,1)});
 inst(new X.DodecahedronGeometry(1,0),M({color:0x9aa3ad,flatShading:true}),place(110,12,100,hf),(d,a)=>{const s=1+rnd()*3.5;d.position.set(a.x,a.y+s*.2,a.z);d.rotation.set(rnd()*3,rnd()*3,rnd()*3);d.scale.set(s,s*.6,s)})}},
{n:'Tokyo Streets',tm:2,fog:[0x6a7390,0x4a2f5a,0x0b0a18],rough:.35,metal:.25,pts:[[0,0,-170],[0,0.01,-132.2],[0,0.04,-94.4],[0,0.08,-56.7],[0,0.13,-18.9],[0,0.2,18.9],[0,0.27,56.7],[0,0.36,94.4],[0,0.44,132.2],[0,0.53,170],[1.9,0.55,181.8],[7.3,0.58,192.4],[15.7,0.61,200.9],[26.4,0.63,206.3],[38.2,0.66,208.2],[78.2,0.74,208.2],[118.2,0.82,208.2],[158.2,0.89,208.2],[171.3,0.91,210.8],[182.4,0.92,218.2],[189.8,0.94,229.3],[192.4,0.95,242.4],[192.4,0.99,282.4],[192.4,1,322.4],[195,1,335.5],[202.4,1,346.6],[213.5,0.99,354],[226.6,0.98,356.6],[266.6,0.95,356.6],[306.6,0.9,356.6],[346.6,0.84,356.6],[386.6,0.76,356.6],[426.6,0.68,356.6],[439.7,0.65,354],[450.8,0.62,346.6],[458.2,0.59,335.5],[460.8,0.56,322.4],[460.8,0.48,284.9],[460.8,0.39,247.4],[460.8,0.31,209.9],[460.8,0.23,172.4],[462.9,0.21,160.7],[468.8,0.19,150.4],[477.9,0.17,142.8],[503.9,0.12,127.8],[513,0.1,120.2],[518.9,0.08,109.9],[521,0.07,98.2],[521,0.03,59.9],[521,0.01,21.5],[521,0,-16.8],[521,0.02,-55.1],[521,0.07,-93.5],[521,0.13,-131.8],[521,0.22,-170.1],[521,0.31,-208.5],[521,0.41,-246.8],[518.4,0.45,-259.9],[510.9,0.48,-271],[499.8,0.52,-278.4],[486.7,0.55,-281],[445.6,0.66,-281],[404.5,0.77,-281],[363.3,0.86,-281],[322.2,0.93,-281],[281.1,0.98,-281],[239.9,1,-281],[198.8,0.97,-281],[157.6,0.87,-281],[116.5,0.71,-281],[75.4,0.53,-281],[34.2,0.35,-281],[21.1,0.29,-278.4],[10,0.23,-271],[2.6,0.18,-259.9],[0,0.14,-246.8],[0,0.04,-208.4]],
 build(){const hf=i=>P[i].y-.05;common({gtex:tx.city,hf,plane:0x15171d,planeY:-.35,rough:.35,metal:.25});
 const bt=wins(),bm=new X.MeshStandardMaterial({map:bt,emissiveMap:bt,emissive:0xffffff,emissiveIntensity:.85,roughness:.7}),bp=place(280,30,150,hf);
 inst(new X.BoxGeometry(1,1,1),bm,bp,(d,a)=>{const w=14+rnd()*22,h=22+rnd()*90,dp=14+rnd()*22;d.position.set(a.x,a.y+h/2,a.z);d.scale.set(w,h,dp);d.rotation.y=Math.atan2(D[a.i].x,D[a.i].z)});
 const nc=[0xff2fa8,0x2fe0ff,0xffc82f,0x7a5cff],ns=place(90,24,100,hf);inst(new X.BoxGeometry(1,1,1),new X.MeshBasicMaterial({color:0xffffff}),ns,(d,a,k)=>{d.position.set(a.x,a.y+10+rnd()*40,a.z);d.scale.set(6+rnd()*8,1.4,.4);d.rotation.y=rnd()*6})
 .instanceColor=new X.InstancedBufferAttribute(new Float32Array(ns.length*3).map((_,k)=>{const c=new X.Color(nc[(k/3|0)%4]);return[c.r,c.g,c.b][k%3]}),3);
 const lp=[];for(let i=0;i<N;i+=9)for(const sg of[-1,1])lp.push({i,sg});
 inst(new X.BoxGeometry(.2,7.5,.2),steel,lp,(d,a)=>{d.position.set(P[a.i].x+D[a.i].z*a.sg*9.6,P[a.i].y+3.7,P[a.i].z-D[a.i].x*a.sg*9.6)});
 inst(new X.BoxGeometry(1.6,.25,.5),new X.MeshBasicMaterial({color:0xffd9a0}),lp,(d,a)=>{d.position.set(P[a.i].x+D[a.i].z*a.sg*8.7,P[a.i].y+7.5,P[a.i].z-D[a.i].x*a.sg*8.7);d.rotation.y=Math.atan2(D[a.i].x,D[a.i].z)});
 const ar=[];for(let i=40;i<N;i+=110)ar.push(i);for(const i of ar){const y=Math.atan2(D[i].x,D[i].z);for(const sg of[-1,1]){const m=box(.5,8,.5,steel,P[i].x+D[i].z*sg*9.5,P[i].y+4,P[i].z-D[i].x*sg*9.5);m.rotation.y=y}
 const b=box(20,.7,.7,new X.MeshBasicMaterial({color:i%2?0x2fe0ff:0xff2fa8}),P[i].x,P[i].y+8.6,P[i].z);b.rotation.y=y}}},
{n:'Redwood Rally',tm:0,fog:[0xb3c9ae,0xb89a8a,0x0f1a14],pts:[[0,0,-150],[0,0.64,-112.5],[0,1.9,-75],[0,3.34,-37.5],[0,4.53,0],[0,5.03,37.5],[0,4.66,75],[0,3.67,112.5],[0,2.27,150],[-1.4,1.73,163],[-5.6,1.18,175.4],[-12.4,0.62,186.6],[-21.5,0.06,196.1],[-30.5,-0.47,205.5],[-37.3,-0.99,216.7],[-41.5,-1.46,229.1],[-43,-1.9,242.1],[-43,-2.69,272.1],[-43,-3.08,302.1],[-41.5,-3.1,314.8],[-37.1,-3.03,326.8],[-30.1,-2.79,337.5],[-23,-2.38,348.2],[-18.6,-1.81,360.3],[-17.2,-1.11,373],[-17.2,1.74,413],[-15.9,2.66,424.1],[-12.2,3.6,434.7],[-6.2,4.55,444.2],[1.7,5.51,452.1],[11.2,6.44,458.1],[21.8,7.35,461.8],[32.9,8.22,463.1],[62.9,10.24,463.1],[92.9,11.6,463.1],[105.9,11.92,464.8],[118,12.04,469.8],[128.4,12.01,477.8],[136.4,11.85,488.2],[144.3,11.58,498.5],[154.7,11.21,506.5],[166.8,10.75,511.5],[179.8,10.22,513.2],[219.8,8.27,513.2],[259.8,6.1,513.2],[272.8,5.41,511.5],[284.9,4.74,506.5],[295.3,4.12,498.5],[305.6,3.55,490.6],[317.7,3.05,485.6],[330.7,2.63,483.8],[378.6,1.98,483.8],[426.5,3.04,483.8],[439,3.57,482.2],[450.6,4.18,477.4],[460.5,4.86,469.8],[468.2,5.6,459.8],[473,6.38,448.2],[474.6,7.21,435.7],[474.6,10.6,385.7],[476.1,11.39,373.8],[480.3,12.15,362.6],[487.1,12.87,352.7],[496,13.54,344.7],[505,14.16,336.6],[511.7,14.7,326.7],[516,15.16,315.5],[517.4,15.53,303.6],[517.4,16.01,268.6],[517.4,15.53,233.6],[515.5,15.14,220.6],[510,14.66,208.8],[501.3,14.1,199],[492.6,13.47,189.2],[487,12.79,177.4],[485.1,12.06,164.4],[485.1,9.55,122.4],[485.1,7.11,80.3],[485.1,5.15,38.2],[485.1,4.08,-3.8],[485.1,4.18,-45.9],[485.1,5.26,-87.9],[485.1,6.95,-130],[485.1,8.91,-172],[485.1,10.8,-214.1],[483.5,11.3,-226.5],[478.7,11.75,-238.1],[471,12.15,-248.1],[461.1,12.48,-255.8],[449.5,12.74,-260.6],[437,12.91,-262.2],[407,12.95,-262.2],[377,12.53,-262.2],[365.1,12.26,-263.5],[353.7,11.94,-267.4],[343.4,11.58,-273.6],[334.8,11.17,-281.9],[326.1,10.73,-290.2],[315.9,10.25,-296.4],[304.5,9.75,-300.3],[292.6,9.24,-301.6],[262.6,7.89,-301.6],[232.6,6.53,-301.6],[221,6.02,-300.2],[210.1,5.52,-296.3],[200.3,5.04,-289.9],[190.6,4.59,-283.5],[179.7,4.17,-279.5],[168.1,3.78,-278.1],[128.1,2.72,-278.1],[88.1,1.79,-278.1],[48.1,1.03,-278.1],[35.7,0.83,-276.5],[24.1,0.66,-271.7],[14.1,0.49,-264],[6.4,0.35,-254.1],[1.6,0.23,-242.5],[0,0.13,-230],[0,-0.05,-190]],
 build(){const hf=(i,o,x,z)=>{const a=Math.abs(o);return P[i].y-.05+(a>9?Math.pow(Math.min(1,(a-9)/70),1.4)*(16+noise(x*.6,z*.6)*12):0)+(a>9?noise(x*3,z*3)*.4:0)};
 common({gtex:tx.grass,hf,plane:0x2d4a2a,planeY:-6,ring:[0x2f5a36,false,200,800]});
 const pm=new X.MeshLambertMaterial({map:pine(false),alphaTest:.45,side:X.DoubleSide}),pg=new X.PlaneGeometry(1,1).translate(0,.5,0),pp=place(1400,11,125,hf);for(const r of[0,1.57])inst(pg,pm,pp,(d,a,k)=>{const h=12+rnd()*16;d.position.set(a.x,a.y-.3,a.z);d.rotation.y=r+k;d.scale.set(h*.5,h,1)});
 inst(new X.DodecahedronGeometry(1,0),M({color:0x6b6f66,flatShading:true}),place(90,10,90,hf),(d,a)=>{const s=.8+rnd()*2.6;d.position.set(a.x,a.y+s*.2,a.z);d.rotation.set(rnd()*3,rnd()*3,rnd()*3);d.scale.set(s,s*.6,s)})}}];
let cur=0,objs=[],O=null,btnM=null;window.MM=window.MM||{x0:-160,sx:.5,z0:75,sz:.29};window.MAPTH=null;
function cap(f){const out=[],a=S.add;S.add=function(...q){out.push(...q);return a.apply(S,q)};try{f()}finally{S.add=a}return out}
function init(){if(O)return;O={P:P.map(p=>p.clone()),D:D.map(d=>d.clone()),len,L0,curve,objs:S.children.filter(o=>o.userData&&o.userData.map0)}}
window.loadMap=i=>{init();for(const o of objs){S.remove(o);o.traverse(m=>{if(m.geometry)m.geometry.dispose()})}objs=[];cur=i;const d=DEFS[i];
for(const o of O.objs)o.visible=(i==0)||o===scr||o===line;
if(i==0){P.length=0;D.length=0;O.P.forEach(p=>P.push(p.clone()));O.D.forEach(p=>D.push(p.clone()));len=O.len;L0=O.L0;curve=O.curve;MM.x0=-160;MM.sx=.5;MM.z0=75;MM.sz=.29;window.MAPTH=null;sign('APEX RUN')}
else{seed=7;curve=new X.CatmullRomCurve3(d.pts.map(p=>new X.Vector3(...p)),true);P.length=0;D.length=0;for(let k=0;k<=N;k++){P.push(curve.getPointAt((k%N)/N));D.push(curve.getTangentAt((k%N)/N).setY(0).normalize())}len=curve.getLength();L0=0;for(let k=1;k<N;k++)if(P[k].x**2+P[k].z**2<P[L0].x**2+P[L0].z**2)L0=k;
objs=cap(()=>d.build());let a=1e9,b=-1e9,c=1e9,e=-1e9;for(const p of P){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);e=Math.max(e,p.z)}const sc=Math.min(185/(b-a),185/(e-c));MM.x0=(a+b)/2;MM.z0=(c+e)/2;MM.sx=MM.sz=sc;window.MAPTH=d;sign(d.n.toUpperCase())}
track=null;if(d.tm!=null&&d.tm!==undefined&&i>0){tm=d.tm;tb.textContent='Time: '+TM[tm]}else if(i==0){}
setTime();reset();if(btnM)btnM.textContent='Map: '+d.n;try{localStorage.setItem('apex-map',i)}catch(e){}};
const _st=setTime;setTime=function(){_st();const t=window.MAPTH;if(t&&t.fog)S.fog.color.set(t.fog[tm])};
btnM=btn('Map: Coastline',$('m'),()=>{loadMap((cur+1)%DEFS.length)});btnM.classList.add('gbk');
window.MAPS=DEFS;window.mapInit=()=>{let s=0;try{s=+localStorage.getItem('apex-map')||0}catch(e){}if(s>0&&s<DEFS.length)loadMap(s)};
})();

