import numpy as np
from PIL import Image
from scipy import ndimage as nd
L='libre/'
def im(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
def sauve(a,n,q=84): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save('mursout/'+n+'.webp',quality=q,method=5,exact=True)
import os; os.makedirs('mursout',exist_ok=True)
def ech(a,X,Y): return np.stack([nd.map_coordinates(a[...,j],[Y,X],order=1,mode='nearest') for j in range(a.shape[2])],-1)
# --- mur du pays hôte : grande photo frontale au centre, vue large sur les côtés (unités : largeur 1900)
b1=im(L+'cm/55707553497.jpg'); b3=im(L+'cm/55707635092.jpg'); f1=8192/1900; f3=2048/1900
R=2.3; X0,X1,Y0,Y1=-606,2606,410,964; W=int((X1-X0)*R); H=int((Y1-Y0)*R)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); ux=X0+xx/R; uy=Y0+yy/R
b1s=nd.gaussian_filter(b1,(.8,.8,0))
A=ech(b1s,np.clip(ux,0,1899)*f1,uy*f1)
B=ech(b3,(808.5+(ux-627)*.4995)*f3,(303+(uy-405)*.4895)*f3)
rec=(ux>40)&(ux<440)&(uy>480)&(uy<680); g=A[rec].mean(0)/B[rec].mean(0); sd=A[rec].std(0)/B[rec].std(0); print('gain',g)
B=np.clip(B*g,0,1); w=np.clip(np.minimum((ux-6)/40,(1894-ux)/40),0,1)[...,None]
M=np.clip((A*w+B*(1-w))*np.array([1.05,1.01,.945]),0,1)
c=[0,int(606*R),int((606+1900)*R),W]
for k in range(3): sauve(M[:,c[k]:c[k+1]],'hote-%d'%k); print(c[k+1]-c[k],H)
# --- rideau répété
r=b1s[int(480*f1):int(688*f1),int(20*f1):int(440*f1)]; r=np.asarray(Image.fromarray((r*255).astype(np.uint8)).resize((1024,512),Image.LANCZOS))/255.
bas=nd.gaussian_filter(r,(200,200,0),mode='nearest'); r=np.clip(r/bas*bas.mean((0,1)),0,1); r=np.clip(r*np.array([1.2,1.13,1.02]),0,1); sauve(r,'rideau',80)
# --- tribune de la presse (Département d'État, domaine public), agrandie et bordée
p=b4=im(L+'cm/55707635082.jpg'); Z=3; x0,x1,y0,y1=2,664,112,306
yy,xx=np.mgrid[0:(y1-y0)*Z,0:(x1-x0)*Z].astype(np.float32); q=ech(nd.gaussian_filter(p,(.55,.55,0)),x0+xx/Z,y0+yy/Z)
q=np.clip(q+.55*(q-nd.gaussian_filter(q,(3.2,3.2,0))),0,1); q=np.clip(q*np.array([1.1,1.1,1.08]),0,1)
haut=np.interp(x0+xx[0]/Z,[0,150,300,450,560,664],[117.5,124,130,134.5,137,137.5]); al=np.clip((y0+yy/Z-haut[None])*1.4,0,1)
g=int(7*Z); q[:,:g]=q[:,-g:][:,::-1]; sauve(np.dstack([q,al]),'presse',86); print('presse',q.shape)
# --- noyer du tablier, à la verticale
q=b1[5010:5400,6900:8100]; bas=nd.gaussian_filter(q,(120,120,0),mode='nearest'); q=np.clip(q/bas*bas.mean((0,1)),0,1); sauve(np.asarray(Image.fromarray((q*255).astype(np.uint8)).resize((1024,512),Image.LANCZOS))/255.,'noyer',82)
# --- pilier
b2=im(L+'cm/55710644320.jpg'); f2=7527/1900; q=b2[int(190*f2):int(1000*f2),int(1592*f2):int(1826*f2)]; sauve(np.asarray(Image.fromarray((q*255).astype(np.uint8)).resize((384,1024),Image.LANCZOS))/255.,'pilier',84)
