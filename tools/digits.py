"""Rearticulate the included BodyParts3D wrist bones in centimetres.
BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.
Run after anatomy_parts.py. These simplified joint spaces and tissue profiles are synthetic.
"""
import numpy as np
import struct, zlib
from pathlib import Path
from scipy.spatial.transform import Rotation
root=Path(__file__).resolve().parents[1]/'src/assets/radiographs'
data=zlib.decompress((root/'wrist.bin').read_bytes())
parts={}
p=8
while p<len(data):
    l,n,t=struct.unpack_from('<HII',data,p)
    p+=10
    name,kind,group=data[p:p+l].decode().split('|')
    p+=l
    v=np.frombuffer(data,'<i2',3*n,p).reshape(-1,3)/100
    p+=6*n
    parts[name]=(v,data[p:p+6*t])
    p+=6*t
def write(key,items):
    blocks=[]
    for name,(v,f) in items.items():
        tag=(name+'|'+('skin' if name.startswith('Soft') or name=='Forearm' else 'bone')+'|main').encode()
        blocks.append(struct.pack('<HII',len(tag),len(v),len(f)//6)+tag+np.rint(100*v).astype('<i2').tobytes()+f)
    (root/(key+'.bin')).write_bytes(zlib.compress(b'PR03'+struct.pack('<I',len(blocks))+b''.join(blocks),9))
def rotate(v,axis,angle):
    return Rotation.from_euler(axis,angle,degrees=True).apply(v)
def shaft(name,start,end,twist=0):
    v,f=parts[name]
    v=v-v.mean(0)
    axis=np.linalg.svd(v,full_matrices=False)[2][0]
    if axis[1]<0:axis=-axis
    r,_=Rotation.align_vectors([0,1,0],axis)
    v=rotate(r.apply(v),'y',twist)
    v[:,1]=start+.055+(end-start-.11)*(v[:,1]-v[:,1].min())/np.ptp(v[:,1])
    return v,f
def shell(profile):
    y,x,a,b=np.array(profile).T
    theta=np.arange(32)*np.pi/16
    v=np.stack([x[:,None]+a[:,None]*np.cos(theta),y[:,None]+0*theta,b[:,None]*np.sin(theta)],axis=-1).reshape(-1,3)
    f=[]
    for j in range(len(y)-1):
        for k in range(32):
            i=32*j+k
            h=32*j+(k+1)%32
            f.extend([(i,i+32,h),(h,i+32,h+32)])
    return v,np.array(f,'<u2').tobytes()
digits=['thumb','index','middle','ring','little']
for i,d in enumerate(digits):
    items={}
    mc='Right '+['first','second','third','fourth','fifth'][i]+' metacarpal bone'
    # The joint of interest is the origin for every isolated digit.
    cuts=[[-4.5,0,3,5.4],[-10.4,-4,0,2.3,4.2],[-10.8,-4.4,0,2.8,4.8],[-10,-4.1,0,2.6,4.5],[-8.7,-3.3,0,1.8,3.5]][i]
    names=[mc]+[s+' phalanx of right '+d+(' finger' if i else '') for s in (['Proximal','Middle','Distal'] if i else ['Proximal','Distal'])]
    for name,start,end in zip(names,cuts,cuts[1:]):
        items[name]=shaft(name,start,end,85 if not i else 0)
    if not i:
        v,f=parts['Right trapezium']
        items['Right trapezium']=(v-v.mean(0)+[0,-5.35,0],f)
    a=cuts[0] if i else -6.4
    b=cuts[-1]
    items['Soft '+d]=shell([(a-.5,0,0,0),(a,0,1.3,1.2),(cuts[1],0,1.15,1.05),(b-1,0,.88,.79),(b+.1,0,.72,.64),(b+.5,0,.45,.43),(b+.62,0,0,0)])
    write(d,items)
for fan in [False,True]:
    items={k:v for k,v in parts.items() if 'phalanx' not in k and k!='Palm'}
    items['Soft palm']=shell([(-1,0,0,0),(0,0,3,1.8),(3,-.4,4.1,1.9),(6,-.2,4.6,1.45),(7,0,4,1),(8,0,0,0)])
    for i,d in enumerate(digits[1:]):
        origin=np.array([[-2.55,7.15,.46],[-.45,7.15,.22],[1.4,6.8,.05],[3,6.1,-.5]][i])
        joints=[[0,4,6.3,8.2],[0,4.4,7.2,9.2],[0,4.1,6.7,8.6],[0,3.3,5.1,6.8]][i]
        def pose(v):
            return rotate(v,'x',[32,10,-10,-31][i]) if fan else rotate(v,'z',[6,1,-4,-11][i])
        for s,start,end in zip(['Proximal','Middle','Distal'],joints,joints[1:]):
            k=s+' phalanx of right '+d+' finger'
            v,f=shaft(k,start,end)
            items[k]=(pose(v)+origin,f)
        b=joints[-1]
        v,f=shell([(-1,0,0,0),(0,0,1,1),(b-1,0,.84,.76),(b+.1,0,.7,.63),(b+.6,0,0,0)])
        items['Soft '+d]=(pose(v)+origin,f)
    for k in ['Proximal phalanx of right thumb','Distal phalanx of right thumb']:
        items[k]=parts[k]
    v,f=shell([(-.6,0,0,0),(0,0,1.35,1.3),(3,0,1.1,1),(5.6,0,.83,.82),(6.3,0,0,0)])
    items['Soft thumb']=(rotate(v,'z',18)+[-3.9,1.9,-2.1],f)
    write('fan' if fan else 'hand',items)
