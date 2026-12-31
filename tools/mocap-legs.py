"""python3 -I tools/mocap-legs.py <folder with the .bvh files named in G>  ->  the tables LEGS in shared/footwork.js, on standard output

What a foot does over one step, the middle of many steps of real people (see mocap.py for where they come from): only straight steps, from the
moment the foot stands still on the ground to the next. e: how far it swings, -1 where it left the ground and 1 where it comes down; y: how high the
ankle is, on a leg of one; t: how far the toes point down, radians. sy, st: the same two while it stands."""
import sys,os,math,importlib.util,numpy as np
sp=importlib.util.spec_from_file_location('mocap',os.path.join(os.path.dirname(os.path.abspath(__file__)),'mocap.py'));m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
from concurrent.futures import ProcessPoolExecutor
G={'walk':'35_01 35_02 35_03 35_04 35_05 07_01 07_02 07_03 08_01 08_02 08_03','jog':'35_17 35_18 35_19 35_20 35_21 35_22 35_23 35_24 16_35 16_36 16_46 02_03','run':'09_01 09_02 09_03 09_04 09_05 09_06 09_07 09_08 16_55 16_56','back':'69_34 69_35 69_36 69_51 69_52'}
def one(a):
    k,f=a
    try: dt,F=m.read(os.path.join(sys.argv[1],f+'.bvh'))
    except Exception as e: return k,f,str(e),[]
    p0=F[0][0];leg=np.linalg.norm(p0['LeftUpLeg']-p0['LeftLeg'])+np.linalg.norm(p0['LeftLeg']-p0['LeftFoot']);n=len(F);out=[]
    H=np.array([p['Hips'] for p,r in F]);w=max(3,int(.12/dt));ker=np.ones(5)/5
    Hs=np.stack([np.convolve(np.pad(H[:,c],(w,w),'edge'),np.ones(2*w+1)/(2*w+1),'valid') for c in range(3)],1);V=np.gradient(Hs,dt,axis=0)
    fl=min(min(p['LeftToeBase'][1],p['RightToeBase'][1]) for p,r in F)
    for s in('Left','Right'):
        A=np.array([p[s+'Foot'] for p,r in F]);T=np.array([p[s+'ToeBase'] for p,r in F]);tv=np.linalg.norm(np.gradient(T,dt,axis=0)[:,[0,2]],axis=1);sp=np.linalg.norm(V[:,[0,2]],axis=1)
        gl=np.percentile(T[:,1],4);on=(tv<.35*sp+.02*leg)&(T[:,1]<gl+.09*leg);on=np.convolve(on,np.ones(3),'same')>=2
        st=[i for i in range(1,n) if on[i] and not on[i-1]];
        for a0,b0 in zip(st,st[1:]):
            Tm=(b0-a0)*dt
            if not .35<Tm<1.6: continue
            off=next((i for i in range(a0,b0) if not on[i]),None)
            if off is None or off-a0<3 or on[off:b0].any(): continue
            d=H[b0]-H[a0];h=math.hypot(d[0],d[2]);v=h/Tm/leg
            if v<.35: continue
            u=np.array([d[0],d[2]])/h
            face=np.array([0,0.]);Rm=F[(a0+b0)//2][1]['Hips'];face=np.array([Rm[0,2],Rm[2,2]]);face/=np.linalg.norm(face);cs=face@u
            if (k=='back')!=(cs<-.85) or (k!='back' and cs<.85): continue
            # turning strides out
            v1=V[a0,[0,2]];v2=V[b0-1,[0,2]]
            if v1@v2/(np.linalg.norm(v1)*np.linalg.norm(v2)+1e-9)<.97: continue
            e=((A-Hs)[:,[0,2]]@face)/leg;y=(A[:,1]-gl)/leg;t=T-A;pit=np.arctan2(-t[:,1],t[:,[0,2]]@face)
            def rs(q,i,j,N): return np.interp(np.linspace(i,j,N),np.arange(n),q)
            out.append((v,Tm,(off-a0)/(b0-a0),np.r_[rs(e,a0,off,11),rs(e,off,b0,21)],np.r_[rs(y,a0,off,11),rs(y,off,b0,21)],np.r_[rs(pit,a0,off,11),rs(pit,off,b0,21)]))
    return k,f,'',out
if __name__=='__main__':
    J=[(k,f) for k,v in G.items() for f in v.split()]
    A={}
    with ProcessPoolExecutor(4) as ex:
        for k,f,e,o in ex.map(one,J): A.setdefault(k,[]).extend(o); print(f,e,len(o),end='; ')
    print(); np.set_printoptions(precision=3,suppress=True,linewidth=230)
    for k,o in A.items():
        if not o: print(k,'none');continue
        v=np.median([q[0] for q in o]);print('==',k,len(o),'strides v %.2f T %.2f duty %.2f'%(v,np.median([q[1] for q in o]),np.median([q[2] for q in o])))
        E,Y,P=(np.median([q[i] for q in o],0) for i in (3,4,5)); c,h=(E[0]+E[10])/2,(E[0]-E[10])/2; flat=np.median(P[3:7] if k!='back' else P[4:9]); r=lambda a:[round(float(x),2) for x in a]
        print("%s: { e: %s, y: %s, t: %s, sy: %s, st: %s },"%(k,r(((E[11:]-c)/abs(h)*(1 if h>0 else 1))[::2]),r((Y[11:]-Y[:11].min())[::2]),r((P[11:]-flat)[::2]),r((Y[:11]-Y[:11].min())[::2]),r((P[:11]-flat)[::2])))
