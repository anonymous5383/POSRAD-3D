"""Build small anatomical teaching anatomy parts from the CC BY 4.0 BodyParts3D PART-OF zip.
BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.
https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
Modified structures are centred, oriented, cropped, smoothed and combined with synthetic shells.
Usage: python tools/anatomy parts.py /path/to/partof_BP3D_4.0_obj_99.zip
"""
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
import re, sys, zlib, zipfile, struct

src=zipfile.ZipFile(sys.argv[1])
out=Path(__file__).resolve().parents[1]/'src/assets/radiographs'
out.mkdir(exist_ok=True)
db={}
for path in src.namelist():
    if path.endswith('.obj'):
        with src.open(path) as f:
            name=re.search(r'English name : (.*)', f.read(800).decode('utf8')).group(1).strip()
        db[Path(path).stem[2:]]=(path,name)

def add(name,v,f,kind='bone',group='main',smooth=False):
    if region=='curve':
        # Illustrative coronal displacement in centimetres, without measured pathology.
        v=v.copy()
        v[:,0]+=np.interp(v[:,1],[-35,-19,-11,-3,11,22,29],[0,0,1.7,0,-2.6,-1,0])
    if region=='feet':
        # Mirrored teaching comparison, without deformation or measured loading.
        v=v.copy()
        v[:,0]=v[:,0]*mirror-6*mirror
    a,b,c=v[f].transpose(1,0,2)
    if np.sum(np.cross(b-a,c-a)*a)<0: f=f[:,::-1]
    # Edge midpoint subdivision and light smoothing preserve original joint spaces.
    if smooth:
        edges=np.vstack((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]))
        uniq,idx=np.unique(np.sort(edges,axis=1),axis=0,return_inverse=True)
        ab,bc,ca=(idx+len(v)).reshape(3,-1)
        a,b,c=f.T
        f=np.vstack([np.array(t).T for t in [(a,ab,ca),(b,bc,ab),(c,ca,bc),(ab,bc,ca)]])
        v=np.vstack((v,v[uniq].mean(axis=1)))
        for strength in [.56,.18]:
            nei=np.vstack((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]))
            n=np.maximum(1,np.bincount(nei[:,0],minlength=len(v)))
            mean=np.stack([np.bincount(nei[:,0],weights=col[nei[:,1]],minlength=len(v))/n for col in v.T],axis=1)
            v=v*(1-strength)+mean*strength
    assert len(v)<65535 and np.max(abs(v))<320
    label=(name+'|'+kind+'|'+group).encode()
    chunks.append(struct.pack('<HII',len(label),len(v),len(f))+label+np.rint(v*100).astype('<i2').tobytes()+f.astype('<u2').tobytes())

def body(i,kind='bone',group='main',smooth=False):
    path,name=db[str(i)]
    a=src.read(path).decode()
    raw=np.fromstring(' '.join(re.findall('^v (.+)$',a,re.M)),sep=' ').reshape(-1,3)
    f=np.array([line.split() for line in re.findall('^f (.+)$',re.sub(r'//\d+','',a),re.M)],int)-1
    # Weld coincident OBJ seam vertices before subdividing so rays cannot leak.
    raw,indices=np.unique(raw,axis=0,return_inverse=True)
    f=indices.reshape(-1)[f]
    v=(raw[:,[0,2,1]]-centre)*[.1,.1,-.1]
    if region=='sacral' and i==3393:
        # The source has a continuous taper. Shorten it only in the comparison
        # model to leave space for the illustrative coccygeal segments.
        v[:,1]=np.where(v[:,1]<2,2+(v[:,1]-2)*.14,v[:,1])
    if region in lower:
        # Remove the resting toe-out about the ankle so the central ray of the
        # foot runs along local +Z. Preserve the joints in one shared frame.
        a=np.radians(21)
        v=v@np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
    if region=='arm':
        # Align the extended limb around the mid-elbow and reduce resting flexion.
        v[:,0]-=v[:,1]*.152
        v[:,2]+=np.minimum(0,v[:,1])*.202
    if region=='wrist':
        # Rotate the relaxed forearm and hand so that the palm rests on the cassette.
        v[:,1:]*=-1
        v[:,0]+=v[:,1]*.16
        v[:,2]+=v[:,1]*.22
        v[:,2]+=np.maximum(0,v[:,1]-6)*.38
    if region in ('knee','femur'):
        v[:,0]-=v[:,1]*.015
    add(name,v,f,kind,group,smooth)

def shell(name,profile,kind='skin',group='main',detail=40):
    # Horizontal ellipse contours define synthetic tissue around the actual bones.
    values=np.array(profile)
    ys=np.linspace(values[0,0],values[-1,0],detail)
    cx,cz,rx,rz=PchipInterpolator(values[:,0],values[:,1:])(ys).T
    phi=np.arange(48)*2*np.pi/48
    v=np.stack([cx[:,None]+rx[:,None]*np.cos(phi),ys[:,None]+np.zeros_like(phi),cz[:,None]+rz[:,None]*np.sin(phi)],axis=-1).reshape(-1,3)
    f=[]
    for j in range(detail-1):
        for u in range(48):
            i=j*48+u;k=j*48+(u+1)%48
            f.extend([(i,i+48,k),(k,i+48,k+48)])
    for j in [0,detail-1]:
        index=len(v);v=np.vstack((v,[cx[j],ys[j],cz[j]]))
        for u in range(48):
            face=(index,j*48+u,j*48+(u+1)%48)
            f.append(face if j==0 else face[::-1])
    if region in lower and group=='foot':
        v=v[:,[0,2,1]]
    add(name,v,np.array(f),kind,group)

def oval(name,x,y,z,a,b,c,kind):
    shell(name,[(y+b*np.sin(t),x,z,max(.001,a*np.cos(t)),max(.001,c*np.cos(t))) for t in np.linspace(-np.pi/2,np.pi/2,21)],kind)

lower=['foot','feet','leg']+['toe'+str(i) for i in range(1,6)]
# Index each toe from metatarsal to tip, including the two-bone hallux.
rays=[[3351,3310,3192],[3353,3319,3300,3189],[3355,3320,3301,3190],
      [3357,3321,3302,3191],[3359,3324,3305,3195]]
for region,centre in [(r,[-80,0,-67]) for r in lower]+[('girdle',[0,1300,-80]),('arm',[-213,1035,-70]),('spine',[0,1100,-80]),('curve',[0,1100,-80]),('head',[0,1400,-80]),('neck',[0,1400,-80]),('infantHip',[0,0,0]),('sacral',[0,800,-80]),('pelvis',[0,800,-80]),('femur',[-76,365,-83]),('knee',[-76,365,-83]),('wrist',[-251,798,-119]),('chest',[0,1200,-102]),('lumbar',[0,945,-91])]:
    chunks=[]
    if len(sys.argv)>2 and region!=sys.argv[2]:continue
    if region in lower:
        for mirror in ([1,-1] if region=='feet' else [1]):
            digit=int(region[-1])-1 if region.startswith('toe') else None
            if digit is None:
                for i in [3308,3360,3364,3370,3373,3377,3385]:body(i,'bone','foot',True)
                shell('Hindfoot and sole',[(-5.4,.5,-4,.1,.1),(-4,.5,-4,2.5,3.5),
                    (-1,.5,-3,3.4,4.8),(3,.6,-3.3,3.8,4.5),(7,0,-4.1,4.4,3.5),
                    (11,0,-5.5,4.85,2.5),(12.5,0,-6,4.4,1.85),(13.4,0,-6,.2,.1)],group='foot')
            else:
                body([3377,3370,3373,3364,3364][digit],'bone','foot',True)
            for k,ids in enumerate(rays):
                if digit is not None and digit!=k:continue
                for i in ids:body(i,'bone','foot',True)
                x,b,tip,r=[(2.65,12,17.7,1.26),(.55,12.4,18.15,.84),(-1,12,17.6,.8),
                    (-2.38,11.35,16.5,.75),(-3.72,10.5,14.82,.72)][k]
                shell('Toe '+str(k+1),[(b-1,x,-6,.05,.05),(b,x,-6.1,r,r),
                    (tip-1,x,-6.55,r*.94,r*.9),(tip,x,-6.55,.05,.05)],group='foot',detail=16)
        if region=='leg':
            for i in [3365,3366,3381,3387]:body(i,'bone','main',True)
            shell('Lower leg',[(-3,0,0,.4,.4),(0,0,0,4.45,3.6),(6,0,0,3.75,3.8),
                (16,0,-1,5.3,5.4),(25,0,-.7,6,6.3),(33,0,1,5.7,5.6),
                (38,0,1,5.7,5.9),(47,0,1,6.7,7)])
    elif region=='girdle':
        # Bilateral structures share a thoracic frame. The arms pivot separately.
        for i,(path,n) in db.items():
            if n in ['Manubrium','Body of sternum','Seventh cervical vertebra'] or re.search(r'^(Right |Left )?(first|second|third|fourth|fifth|sixth|seventh) (rib|thoracic vertebra)$',n,re.I):
                body(i)
            elif n in ['Left scapula','Right scapula','Right clavicle','Left clavicle']:
                body(i,'bone','blade' if n=='Right scapula' else 'main',True)
            elif n in ['Right humerus','Left humerus','Right radius','Right ulna']:
                body(i,'bone','otherArm' if n.startswith('Left') else 'arm' if n.endswith('humerus') else 'distal',True)
        shell('Thorax',[(-22,0,-1,15,10),(-10,0,0,15,11),(-5,0,0,15,10),(0,0,0,15,8),(3,0,0,14,6),(6,0,0,8,5),(9,0,0,6,5)])
        for side in [-1,1]:
            shell('Arm',[(y,x*side,z,w,w) for y,x,z,w in [(-29,21,-1,2.6),(-22,20,-1,3.4),(-10,18,-.5,3.8),(-1,16,0,4.2),(2,16,0,3.5),(4,16,0,.2)]],group='arm' if side<0 else 'otherArm')
    elif region=='arm':
        for i in [3368,3349,3391,3361,3367,3374,3382,3383,3388,3389,3390,3354]:
            body(i,'bone','upper' if i==3368 else 'lower',True)
        shell('Upper arm',[(-2,0,0,.01,.01),(-.3,0,0,3.7,3),(4,0,0,4.3,3.9),(20,0,0,5,5),(31,0,0,4,4)],group='upper')
        shell('Forearm',[(-30,0,0,3.8,1.9),(-24,0,0,3,2.1),(-16,0,0,3.5,3),(-6,0,0,4.4,3.8),(0,0,0,3.6,3),(2,0,0,.01,.01)],group='lower')
    elif region in ('spine','curve'):
        for level,i in enumerate([3157,3159,3162,3165,3168],1):
            body(i,'bone','l'+str(level),True)
        for i in [3152,3288,3393,3365,3259]:body(i,'bone','hips')
        for i,(path,n) in db.items():
            if (n.endswith(' rib') or (n.endswith('thoracic vertebra') and 'disk' not in n) or i in ['3172','3170','3178','3290','3153','3237','3362','3279','3384']):
                body(i,'bone','thorax',n.endswith('vertebra'))
        shell('Torso',[(y,0,z,w,h) for y,z,w,h in [(-36,-2,12,8),(-28,-1,17,11),(-16,0,15,11),(-7,1,14,11),(6,1,15,11),(15,1,16,11),(22,0,17,9),(27,-1,8,6),(33,-1,5,6)]])
        for side in [-1,1]:
            shell('Thigh',[(y,x*side,0,r,r) for y,x,r in [(-74,8,5),(-55,9,7),(-40,11,8),(-33,11,8),(-29,10,6),(-26,9,1)]],group='hips')
    elif region=='head':
        # Keep the skull meshes in the same frame as the cervical model.
        for i,(path,name) in db.items():
            if i in [str(n) for n in [3200,3269,3274,3281,3287,3289,3309,3375,3380,3386,3392,3394]] or name.lower() in ['right nasal bone','left nasal bone','ethmoid bone','vomer']:
                body(i)
        shell('Head',[(2,0,6,2,2),(5,0,3,5.3,7.2),(8,0,1,7,9.6),(13,0,0,8,11),(18,0,0,8,10.5),(22,0,0,6.2,7),(24,0,0,.3,.4)])
        # Illustrative air spaces reveal projection relationships.
        for side in [-1,1]:
            oval('Maxillary sinus',side*2.65,9.65,6.6,1.38,1.7,1.6,'air')
            oval('Frontal sinus',side*1.05,15.1,7.95,.87,1.18,.55,'air')
            oval('Ethmoid region',side*.78,12.3,5.7,.57,.8,1.15,'air')
            oval('Sphenoid sinus',side*.64,10.9,2.65,.65,.73,1.24,'air')
    elif region=='neck':
        # Each vertebra has a local pivot in the linked motion comparison.
        for level,i in enumerate([3176,3177,3161,3164,3167,3170,3172],1):
            body(i,'bone','c'+str(level),True)
        for i in [3158,3160,3163,3166,3228,3229,3334,3336]:body(i)
        for i in [3200,3269,3274,3281,3287,3309,3375,3380,3386,3392,3394]:body(i,'bone','head')
        body(3289,'bone','jaw')
        for side,clav,scap,arm in [(-1,3362,3384,3368),(1,3237,3279,3262)]:
            name='near' if side<0 else 'far'
            body(clav,'bone',name)
            body(scap,'bone',name)
            body(arm,'bone',name+'Arm')
            shell('Upper arm',[(y,x*side,0,r,r) for y,x,r in [(-36,21,4),(-13,19,5),(-8,18,4),(-5,17,.2)]],group=name+'Arm')
        shell('Upper thorax',[(-21,0,0,16,11),(-10,0,-1,16,9),(-6,0,-2,14,7),(-3,0,-2,7,6),(0,0,-2,5,5)])
        shell('Neck',[(-4,0,-1,6,6),(2,0,-1,5.4,6),(8,0,0,6,7)],group='c4')
        shell('Head',[(3,0,6,3,3),(7,0,2,6,9),(12,0,0,8,11),(18,0,0,8,10),(22,0,0,6,7),(24,0,0,.2,.2)],group='head')
    elif region=='infantHip':
        # Construct unfused pelvic ossification centres in centimetres.
        # Bilateral femoral head cartilage is represented by a gap in the film.
        for side,group in [(-1,'right'),(1,'left')]:
            for name,x,y,z,w,h,r in [
                ('Ilium',2.8,2.2,-.1,1.55,1.68,.67),
                ('Ischium',2.25,-.95,-.48,.66,.88,.45),
                ('Pubis',1.33,-.52,.51,.75,.36,.4),
                ('Femoral head centre',3.12,.02,.05,.28,.25,.28),
            ]:
                shell(name+' '+group,[(y+h*np.sin(t),x*side,z,max(.01,w*np.cos(t)),max(.01,r*np.cos(t))) for t in np.linspace(-np.pi/2,np.pi/2,17)],'bone',group if name.startswith('Femoral') else 'main')
            shell('Femoral shaft '+group,[(-8,3.85*side,0,.32,.33),(-6,3.8*side,0,.49,.5),(-2,3.8*side,0,.56,.56),(-.91,3.54*side,0,.71,.59),(-.57,3.45*side,0,.32,.3)],'bone',group)
        oval('Sacrum',0,2,-1.15,.94,1.45,.48,'bone')
        shell('Pelvic soft tissue',[(-3,0,0,4,2),(-1,0,0,5.1,2.65),(1,0,0,5.4,2.8),(4,0,0,5.2,2.7),(6,0,0,4.4,2.5)])
    elif region in ('pelvis','sacral'):
        # One frame for both acetabula, with independently moving femora.
        for i in [3152,3288,3393,3168]:body(i,'bone','hips',True)
        if region=='sacral':
            # Synthetic teaching geometry only. Segment number and shape vary.
            for j,(y,z,w,h,r) in enumerate([(1,-6.8,.91,.52,.61),(.04,-6.41,.7,.46,.48),(-.74,-5.92,.53,.37,.37),(-1.32,-5.42,.37,.29,.32)],1):
                shell('Schematic coccyx '+str(j),[
                    (y+t*h,0,z-t*h*.48,w*f,r*f)
                    for t,f in [(-.94,.41 if j==4 else .72),(-.72,.86),(0,1),(.78,1.04),(.94,.92)]
                ],'bone',detail=10)
        shell('Pelvis',[(-5,0,-1,6,4),(-2,0,-1,14,9),(4,0,-1,17,11),(13,0,-1,16,11),(22,0,-1,15,10)],group='hips')
        for side,i,group in [(-1,3365,'right'),(1,3259,'left')]:
            body(i,'bone',group,True)
            shell('Thigh',[(y,x*side,0,r,r) for y,x,r in [(-44,8,5),(-25,9,7),(-10,11,8),(-3,11,8),(1,10,6),(4,9,1)]],group=group)
    elif region in ('knee','femur'):
        for i in [3365,3366,3381,3387]:body(i,'bone','leg' if i in (3366,3387) else 'patella' if i==3381 else 'main',True)
        if region=='femur':
            body(3152,'bone','hips')
        shell('Thigh', [(-3,0,0,.1,.1),(-2,0,0,4,4),(0,0,-.1,5.4,5.2),(3,0,0,5.9,5.8),(7,0,-.2,5.8,6),(14,-.6,-.3,6.7,7.4),(25,-1,0,8.2,9.1),(35,-1,0,9,10)]+([(42,-2,0,10,10),(48,0,0,12,11),(57,0,0,12,10)] if region=='femur' else []))
        shell('Calf',[(-34,-2,0,4,4),(-18,-1,-1,5.6,6.2),(-12,-.5,-1.5,6,6.8),(-6,0,-.9,5.6,5.8),(-2,0,-.35,5.4,5.1),(0,0,-.3,5.3,5.1),(2,0,0,4.1,4.1),(3,0,0,.1,.1)],group='leg')
    elif region=='wrist':
        for i,(path,n) in db.items():
            if i in '3349 3361 3367 3374 3382 3383 3388 3389 3390 3391'.split() or ('Right' in n and 'metacarpal bone' in n) or ('phalanx of right' in n and ('finger' in n or 'thumb' in n)):
                body(i,'bone','hand' if i not in ('3349','3391') else 'main',True)
        shell('Forearm',[(-24,1,-1,4.7,4.6),(-12,.3,.1,3.9,3.35),(-4,.4,0,3.15,2.3),(-1,.1,0,3.05,1.95),(1,.15,0,3.5,1.85),(2,0,0,.1,.1)])
        shell('Palm',[(-1,0,0,.1,.1),(0,0,0,3,1.8),(2,-.35,0,4.35,2.1),(5,-.6,.15,4.7,1.94),(8,0,.15,4.2,1.65),(10,0,0,3.8,1.2),(13,0,0,1,.4)],group='hand')
    else:
        for i,(path,n) in db.items():
            if n.endswith(' rib') or (n.endswith(' vertebra') and 'disk' not in n and 'cervical' not in n) or i in ['3152','3288','3393','3178','3290','3153','3237','3362','3279','3384','3368','3262','3172','3170']:
                if region=='lumbar' and int(i) not in [3152,3288,3393,3154,3155,3156,3157,3159,3162,3165,3168,3225,3226,3227,3330,3331,3332]:continue
                if region=='chest' and int(i) in [3152,3288,3393,3162,3165,3168]:continue
                body(i,'bone','shoulder' if 'scapula' in n else 'main')
        if region=='chest':
            shell('Thorax',[(-32,0,.3,14,11),(-15,0,.8,15.1,11.9),(0,0,.5,15.8,12.3),(7,0,0,16.8,11.6),(12,0,-.4,20.3,9.6),(14,0,-.8,17.8,8.2),(15,0,-1.2,12,7.7),(17,0,-1,7.4,6.8),(22,0,0,6.4,6.2),(29,0,0,7.4,7.5)])
            for s in [-1,1]:
                adj=-1.2 if s>0 else 0
                shell('Left lung' if s>0 else 'Right lung',[(y+adj,x*s,z,w,h) for y,x,z,w,h in [(-12,9,-5,.12,.3),(-10,8.4,-4,2.7,3.7),(-8,7.65,-1.5,4.1,6.3),(-5,7,0,5.4,8.3),(-1,7.2,.2,5.5,8.4),(3,7.1,.1,5.1,7.9),(8,6,-.2,4.6,6.8),(12,5.65,-.5,3.65,5.2),(14,5.3,-.75,2.7,3.6),(15.6,5,-.9,.08,.1)]],'air','lungs')
                oval('Hilar shadow',s*3.45,2+s,-.4,1.3,2.6,1.7,'organ')
            oval('Cardiac silhouette',2.2,-1.85,3.7,6.75,6.5,5.2,'heart')
            for i,(path,n) in db.items():
                if i in ['1931','3411','3413','2541','2450','2966','2924','3019'] or ((('bronchial tree' in n or 'segmental vein' in n or 'segmental artery' in n) and 2440<=int(i.rstrip('M'))<=3077)):
                    body(i,'airway' if i in ['2541','2450'] else 'vessel')
        else:
            shell('Abdomen',[(-30,0,0,17,10),(-10,0,.3,16.8,11.4),(0,0,1,14.6,11.1),(10,0,1.55,14.6,11.45),(25,0,.8,16,12),(35,0,.3,16,11.7)])
            for i in [3145,3147,3659]:body(i,'organ')
            for s in [-1,1]:
                oval('Psoas',s*5,2,-3,2.6,11,2.8,'organ')
                oval('Bowel gas',s*8,1+s*5,3,1.3,4.2,1.8,'gas')
    raw=b'PR03'+struct.pack('<I',len(chunks))+b''.join(chunks)
    data=zlib.compress(raw,9)
    (out/(region+'.bin')).write_bytes(data)
    print(region,len(chunks),len(raw),len(data))
