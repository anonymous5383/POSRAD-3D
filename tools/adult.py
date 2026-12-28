"""Optional build tool. Run python tools/patient.py /path/to/base.obj with NumPy.
Source: MakeHuman hm08, CC0 (see README). Synthetic shapes only, no clinical landmarks.
Decimetres in authoring space. The glTF origin is on the floor.
"""

import hashlib, json, struct, sys
from pathlib import Path
import numpy as np
from collections import defaultdict

path = Path(sys.argv[1])
assert (
    hashlib.sha256(path.read_bytes()).hexdigest()
    == "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c"
)
v = []
groups = defaultdict(list)
for line in path.read_text().splitlines():
    p = line.split()
    if not p:
        continue
    if p[0] == "v":
        v.append(list(map(float, p[1:])))
    if p[0] == "g":
        group = p[1]
    if p[0] == "f":
        groups[group].append([int(s.split("/")[0]) - 1 for s in p[1:]])
v = np.array(v)
f = np.array(groups["body"])
from scipy.spatial.transform import Rotation
from scipy.sparse import csr_matrix
ids,q=np.unique(f,return_inverse=True)
q=q.reshape(-1,4)
p=v[ids].copy()
x,y,z=p.T.copy()
s=np.sign(x)
a=abs(x)
p[:,0]=a
# Spread influence along mesh edges, never across the armpit gap.
i=q.flatten(); j=np.roll(q,1,axis=1).flatten()
A=csr_matrix((np.ones(len(i)),(i,j)),shape=(len(p),len(p)))
A=A+A.T
def smooth(w,n):
 for _ in range(n): w=.35*w+.65*(A@w)/np.asarray(A.sum(1))
 return w
arm=(a>np.maximum(1.85,1.88+(4.95-y)*.39))&(y>1)
leg=(y<.32)&~arm
idx=np.select([arm&(y<1.99),arm&(y<2.42),arm&(y<3.37),arm&(y<3.58),arm,leg&(y<-7.65),leg&(y<-7.34),leg&(y<-3.69),leg,y>6.15,y>5.53,y>2.72,y>1.75],[9,8,7,6,5,13,12,11,10,4,3,2,1],0)
w=smooth(np.eye(14)[idx],7)
w/=w.sum(1)[:,None]
body=p.copy()
body[:,1]+=8.1676
body[:,2]-=.42*np.clip((y-5.55)/.5,0,1)+.1
body[:,2]+=.24*np.exp(-((a-.74)**2+(y-4.39)**2)/.27)*np.clip(z,0,1)
body[:,1]*=17/16.6589
def segment(start,end,target,length):
 d=np.subtract(end,start)
 r=Rotation.align_vectors([[0,-1,0]],[d/np.linalg.norm(d)])[0]
 b=r.apply(p-start)
 b[:,1]*=length/np.linalg.norm(d)
 return b+target
upper=segment([1.68,5.25,.15],[3.13,3.49,.13],[1.84,13.7,0],2.85)
lower=segment([3.13,3.49,.13],[4.31,2.45,1.76],[2.12,10.85,0],2.52)
upper[:,0]+=(13.7-upper[:,1])*.098
lower[:,0]+=(10.85-lower[:,1])*.036
thigh=segment([1.1,.49,.12],[1.58,-3.69,.32],[1.02,8.83,0],4.21)
shin=segment([1.58,-3.69,.32],[2.2,-7.45,-.01],[1.02,4.62,0],3.89)
foot=p-[1.18,-8.1676,0]
xyz=sum(m*w[:,k,None] for k,m in enumerate([body]*5+[upper,lower,lower,lower,lower,thigh,shin,foot,foot]))
# Preserve upper-arm volume after lowering the arms.
xyz[:,0]+=w[:,5]*(xyz[:,0]-2)*.21
xyz[:,2]+=w[:,5]*xyz[:,2]*.16
xyz[:,0]*=s
xyz/=10
names=['pelvis','lumbar','thoracic','cervical','head','shoulder','elbow','forearm','wrist','fingers','hip','knee','ankle','foot']
bones=names[:5]+[n+t for t in ['Left','Right'] for n in names[5:]]
b=np.argsort(-w,axis=1)[:,:4]
weights=np.take_along_axis(w,b,axis=1)
b+=9*((s[:,None]>0)&(b>=5))
# Assign the five digits from the original MakeHuman joint helpers.
digits=[]
for sign,side in [(-1,'Left'),(1,'Right')]:
 distances=[]
 for d in range(1,6):
  points=np.array([v[np.unique(groups[f'joint-l-finger-{d}-{k}'])].mean(0) for k in range(1,5)])
  distances.append(np.linalg.norm(p[:,None]-points[None],axis=2).min(1))
  pivot=xyz[np.linalg.norm(p-points[0],axis=1).argmin()].copy()
  pivot[0]=abs(pivot[0])*sign
  digits.append(pivot.round(5).tolist())
  bones.append('digit'+side+str(d))
 closest=np.argmin(distances,axis=0)
 mask=(np.min(distances,axis=0)<.23)&(s==sign)&(y<2.42)
 b[mask,0]=len(bones)-5+closest[mask]
 weights[mask]=[1,0,0,0]
out=dict(digits=digits,names=bones,p=xyz.round(5).flatten().tolist(),i=np.vstack([q[:,[0,1,2]],q[:,[2,3,0]]]).flatten().tolist(),b=b.flatten().tolist(),w=(weights/weights.sum(1)[:,None]).round(5).flatten().tolist())
Path('src/scenes/adult.json').write_text(json.dumps(out,separators=(',',':')))
print(xyz.min(0),xyz.max(0))
