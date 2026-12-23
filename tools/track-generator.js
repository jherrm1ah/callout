const THREE=require('../game/vendor/three.min.js');
function run(spec,S0,unk){ // spec segments; unk=[i,j] indices of two straights to solve
 const pts=[];let x=0,z=-S0,h=0,dist=0;const add=()=>pts.push([x,z,dist]);add();
 for(const sg of spec){
  if(sg.s!=null){const n=Math.max(1,Math.round(sg.s/40));for(let k=1;k<=n;k++){x+=Math.sin(h)*sg.s/n;z+=Math.cos(h)*sg.s/n;dist+=sg.s/n;add()}}
  else{const A=sg.a*Math.PI/180,len=Math.abs(A)*sg.r,n=Math.max(3,Math.round(len/12));for(let k=1;k<=n;k++){const hm=h-(A/n)*(k-.5);x+=Math.sin(hm)*len/n;z+=Math.cos(hm)*len/n;dist+=len/n;add()}h-=A}
 }
 return {pts,end:[x,z],h};
}
function solve(spec,S0,iA,iB){
 spec=spec.map(o=>({...o}));
 const r0=run(spec,S0);const gx=0-r0.end[0],gz=-S0-r0.end[1];
 // headings of the two straights
 let h=0;const hd=[];for(const sg of spec){hd.push(h);if(sg.a!=null)h-=sg.a*Math.PI/180}
 const a=[Math.sin(hd[iA]),Math.cos(hd[iA])],b=[Math.sin(hd[iB]),Math.cos(hd[iB])];
 const det=a[0]*b[1]-a[1]*b[0];const ea=(gx*b[1]-gz*b[0])/det,eb=(a[0]*gz-a[1]*gx)/det;
 spec[iA].s+=ea;spec[iB].s+=eb;return spec;
}
function finish(spec,S0,iA,iB,elev,name){
 spec=solve(spec,S0,iA,iB);const r=run(spec,S0);
 const total=r.pts[r.pts.length-1][2];
 const ys=u=>{ // periodic catmull on keys
  const K=elev,n=K.length;let i=0;while(i<n-1&&K[i+1][0]<=u)i++;const k0=K[(i-1+n)%n],k1=K[i],k2=K[(i+1)%n],k3=K[(i+2)%n];
  const span=((k2[0]-k1[0])+1)%1||1,t=((u-k1[0])+1)%1/span;const a=k0[1],b=k1[1],c=k2[1],d=k3[1];
  return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)};
 const P=r.pts.slice(0,-1).map(p=>[+p[0].toFixed(1),+(ys(p[2]/total)).toFixed(2),+p[1].toFixed(1)]);
 // checks
 const curve=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p)),true),N=700,S=[];
 for(let k=0;k<N;k++)S.push(curve.getPointAt(k/N));
 const len=curve.getLength(),arc=len/N*5;let mr=1e9;
 for(let k=0;k<N;k++){const a=curve.getTangentAt(k/N),b=curve.getTangentAt(((k+5)%N)/N);const d=Math.acos(Math.max(-1,Math.min(1,a.x*b.x+a.z*b.z)));if(d>1e-4)mr=Math.min(mr,arc/d)}
 let md=1e9;for(let i=0;i<N;i++)for(let j=i+40;j<N-40+ (i<40?0:0);j++){if(j-i>N-40)continue;const dx=S[i].x-S[j].x,dz=S[i].z-S[j].z;md=Math.min(md,Math.hypot(dx,dz))}
 let ymin=1e9,ymax=-1e9;for(const p of S){ymin=Math.min(ymin,p.y);ymax=Math.max(ymax,p.y)}
 let bx=[1e9,-1e9,1e9,-1e9];for(const p of S){bx[0]=Math.min(bx[0],p.x);bx[1]=Math.max(bx[1],p.x);bx[2]=Math.min(bx[2],p.z);bx[3]=Math.max(bx[3],p.z)}
 console.log(name,'len',Math.round(len),'minR',Math.round(mr),'minSep',Math.round(md),'y',ymin.toFixed(0),ymax.toFixed(0),'box',bx.map(Math.round).join(','),'unk',spec[iA].s.toFixed(0),spec[iB].s.toFixed(0));
 return {name,pts:P,samples:S.map(p=>[p.x,p.z])};
}
module.exports={finish};
