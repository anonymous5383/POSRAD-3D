import zlib,struct,numpy as np
from pathlib import Path
d=Path(__file__).resolve().parents[1]/"src/assets/radiographs"
b=zlib.decompress((d/'knee.bin').read_bytes());p=8;chunks=[]
for i in range(struct.unpack_from('<I',b,4)[0]):
 n,v,f=struct.unpack_from('<HII',b,p);p+=10
 label=b[p:p+n];p+=n
 a=np.frombuffer(b[p:p+6*v],'<i2').reshape(-1,3);p+=6*v
 t=np.frombuffer(b[p:p+6*f],'<u2').reshape(-1,3);p+=6*f
 for s in [1,-1]:
  x=a.copy();x[:,0]=(x[:,0]-750)*s
  l=label if s==1 else label.replace(b'Right',b'Left')
  chunks.append(struct.pack('<HII',len(l),v,f)+l+x.tobytes()+(t if s==1 else t[:,::-1]).tobytes())
(d/'knees.bin').write_bytes(zlib.compress(b'PR03'+struct.pack('<I',len(chunks))+b''.join(chunks),9))
