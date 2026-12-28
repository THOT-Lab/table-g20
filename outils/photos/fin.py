# Met chaque dirigeant à la même échelle (1 px = 1/900 m, yeux au même point), complète les épaules coupées, fabrique le dos et le relief.
import numpy as np, sys, subprocess, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
W,H,EX,EY,PX=640,800,320,232,900
D={}
def s(i,src,**k): D[i]=dict(src=src,**k)
for i in 'cn tr fr ua eg us'.split(): s(i,'dec',g=1.36)
s('br','dec',g=1.34,mir='R',ax=4,gar=22,eff=[[(478,0),(476,285),(448,302),(560,348),(630,400),(700,520),(760,520),(760,0)],[(0,0),(760,0),(760,126),(0,126)]])
s('ca','dec',g=1.34,mir='L',gar=14,pts=(382,232,340)); s('qa','dec',g=1.34,mir='L',bas=520)
s('ar','dec',g=1.34,mir='L',bas=530); s('fi','dec',g=1.34,mir='L',bas=555);
s('kz','dec',g=1.3,eff=[[(436,0),(436,128),(496,165),(498,235),(468,322),(473,383),(560,425),(662,481),(692,700),(692,920),(760,920),(760,0)],[(0,0),(250,0),(268,325),(303,328),(316,404),(200,462),(0,462)]]); s('eu','brut'); s('gb','brut',mir='R',g=1.08,ax=-8); s('kr','brut',mir='R',ax=0,haut=-55); s('sg','brut',mir='L',ax=-27,gar=24,eff=[[(262,392),(318,392),(345,440),(362,505),(262,525)]])
for i in 'am au az de es id ie in it jp ke mx ng nl no pl ru uz vn'.split(): s(i,'dp')
s('ae','dp',voile=1); s('sa','dp',voile=1,eff=[[(0,0),(500,0),(500,36),(0,36)],[(134,0),(190,37),(161,63),(161,95),(155,143),(145,208),(142,305),(90,305),(90,0)]])
D['az']['pose']=1; D['au']['pose']=1
for i in 'eu it jp mx in ua ng'.split(): D[i]['nu']=1
D['it']['long']=.13; D['eu']['long']=.03; D['jp']['long']=.03; D['ar']['long']=.03
def load(i,c):
    im=Image.open(f'libre/{c["src"]}/{i}.png').convert('RGBA')
    if c.get('eff'):
        a=im.getchannel('A'); d=ImageDraw.Draw(a)
        for p in c['eff']: d.polygon(p,fill=0)
        im.putalpha(a)
    return im
def faire(i):
    c=D[i]; im=load(i,c)
    if c.get('pts'): ex,ey,cy=c['pts']
    else:
        r=subprocess.run(['outils/vis',f'libre/{c["src"]}/{i}.png'],capture_output=True,text=True).stdout.split(); ex,ey,cy=int(r[3]),int(r[4]),int(r[6])
    k=.118*PX/(cy-ey)
    A=np.asarray(im).astype(np.float32)/255; hh,ww=A.shape[:2]
    # premultiplié puis rééchantillonnage
    P=np.dstack([A[...,:3]*A[...,3:],A[...,3]]); 
    if k<1: P=nd.gaussian_filter(P,(.45/k-.2 if k<.9 else 0,)*2+(0,))
    yy,xx=np.mgrid[0:H,0:W]; sx=(xx-EX)/k+ex; sy=(yy-EY)/k+ey
    q=np.stack([nd.map_coordinates(P[...,j],[sy,sx],order=1,mode='constant') for j in range(4)],-1)
    al=q[...,3]; rgb=q[...,:3]/np.maximum(al,1e-3)[...,None]
    x0=EX+(0-ex)*k; x1=EX+(ww-1-ex)*k; y1=EY+(hh-1-ey)*k
    al=np.clip((al-.4)/.4,0,1); al=al*al*(3-2*al)
    lab,n=nd.label(al>.3)
    if n: l=lab[EY+25,EX] or np.argmax(np.bincount(lab.ravel())[1:])+1; al*=nd.binary_dilation(lab==l,iterations=2)
    chin=EY+int(.118*PX)
    # moitié masquée : on reprend l'autre côté de la veste
    if c.get('mir'):
        ax=EX+c.get('ax',0); d=xx-ax; mauvais=d>0 if c['mir']=='L' else d<0
        t=np.clip((np.abs(d)-c.get('gar',42))/14,0,1)*np.clip((yy-chin-14-c.get('haut',0))/12,0,1)*mauvais
        mx=np.clip(2*ax-xx,0,W-1); r2=rgb[yy,mx]; a2=al[yy,mx]
        rgb=rgb*(1-t[...,None])+r2*t[...,None]; al=al*(1-t)+a2*t
    # épaules coupées par le cadre : la veste se prolonge
    for cote in (0,1):
        b=x0 if cote==0 else x1; inn=int(np.ceil(b))+3 if cote==0 else int(b)-3
        if c.get('mir') or not (4<inn<W-4): continue
        lig=np.where(al[chin:min(H,int(y1)-2),inn]>.6)[0]
        while i=='es' and len(lig)<24 and abs(inn-EX)>45: inn+=2 if cote==0 else -2; lig=np.where(al[chin:min(H,int(y1)-2),inn]>.6)[0]
        if len(lig)<8: continue
        y0=chin+lig[0]; dist=(inn-xx) if cote==0 else (xx-inn)
        manque=max(26,int(.25*PX)-abs(inn-EX)); hs=min(150,max(46,manque*1.15)); u=np.clip(dist/manque,0,1)
        bord=y0+.22*np.clip(dist,0,manque)+hs*(1-np.sqrt(np.maximum(0,1-u*u))); dans=(dist>0)&(dist<manque)&(yy>=bord)
        fin=min(H,int(y1))-3; col=rgb[y0+6:fin,inn-3:inn+4].mean(1); col=np.median(col,0)*.75+nd.gaussian_filter1d(col,18,axis=0,mode='nearest')*.25
        bande=np.vstack([np.repeat(col[:1],y0+6,0),col]+([np.repeat(col[-1:],H-fin,0)] if H>fin else []))[:H]
        gr=nd.gaussian_filter(np.random.RandomState(5).randn(H,W),1.1)*.09
        plein=bande[:,None]*(1-.34*u**2.2+gr)[...,None]; f=np.clip((dist+14)/16,0,1)*(yy>=bord)
        rgb=np.where((dist>-14)[...,None]&(yy>=y0+4)[...,None],rgb*(1-f[...,None])+plein*f[...,None],np.where(dans[...,None],plein,rgb)); al=np.where(dans,np.clip(yy-bord,0,1),al)
        out=(dist>=manque); al=np.where(out,0,al)
    # bas manquant : on prolonge vers le bas
    b=min(int(y1)-4,c.get('bas',H)+0)
    if b<H-2:
        if c.get('pose'): al[b:]=0
        else:
            l=nd.gaussian_filter1d(rgb[b-10:b].mean(0),1.5,axis=0); gr=nd.gaussian_filter(np.random.RandomState(6).randn(H-b,W),1.1)*.09
            neuf=l[None]*(1-.18*np.linspace(0,1,H-b)[:,None]+gr)[...,None]; garde=(al[b:]>.5)&(al[b-1][None]<.5)&(c.get('bas') is None)
            rgb[b:]=np.where(garde[...,None],rgb[b:],neuf); al[b:]=np.where(garde,al[b:],al[b-1][None])
    # franges : couleur de l'intérieur jusque dans le vide
    dur=nd.binary_erosion(al>.9,iterations=3); ind=nd.distance_transform_edt(~dur,return_distances=False,return_indices=True)
    pl=rgb[ind[0],ind[1]]; w=nd.gaussian_filter(dur.astype(np.float32),1)[...,None]; rgb=rgb*w+pl*(1-w)
    al=np.clip((nd.gaussian_filter(al,.8)-.3)/.6,0,1)
    g=c.get('g',1); rgb=np.clip(rgb,0,1)**(1/g)
    av=np.dstack([rgb,al])
    # relief : gonflement régulier de la silhouette
    q8=8; m=(al[q8//2::q8,q8//2::q8]>.4); u=np.zeros(m.shape); h2=(q8/PX)**2
    for _ in range(2600):
        p=np.pad(u,1); p[-1]=p[-2]; u=np.where(m,(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:]+h2)/4,0)
    z=np.sqrt(4*u); z=.135*np.tanh(z/.135)
    Yg,Xg=np.mgrid[0:m.shape[0],0:m.shape[1]]*q8+q8//2; z=z+.016*np.exp(-((Xg-EX)/13)**2-((Yg-EY-42)/24)**2)*m
    bord_=nd.distance_transform_edt(np.pad(al>.5,((0,1),(0,0)),constant_values=True))[:-1][q8//2::q8,q8//2::q8]; f_=np.clip((bord_-9)/24,0,1); z=z*f_*(2-f_)
    # dos : cheveux, nuque, col, veste
    tete=np.where((al>.5)[:EY].any(1))[0][0]
    voile=c.get('voile'); dos=np.zeros_like(rgb); bosse=np.random.RandomState(3)
    h0,h1=tete+8,tete+34
    fond=np.asarray(rgb); 
    for y in range(H):
        l=al[y]>.5
        if not l.any(): dos[y]=fond[y]; continue
        dos[y]=fond[min(max(y,h0),h1) if y<h1 else h0+8+int(abs(((y-h1)*.35)%36-18))]
    haut=np.median(fond[h0+4:h1,EX-22:EX+22].reshape(-1,3),0); haut=haut*.68+haut.mean()*.32 if i not in ('ke','ng','ua') else haut*.55; dos=(dos*.22+haut*.78)*.8
    rs=np.random.RandomState(3); grain=nd.gaussian_filter(rs.randn(H,W),(9,1.1)); grain/=grain.std(); dos*=(1+.075*grain)[...,None]
    peau=np.median(fond[EY+28:EY+52,EX-40:EX+40].reshape(-1,3),0); peau=(peau*.8+peau.mean()*.2)*.7
    lg=c.get('long',0)*PX; nuque=chin-34+lg; col=chin+14+lg*.8; l_=np.where(al[chin-6]>.5)[0]; l_=l_[np.abs(l_-EX)<110]; CX=int(l_.mean()) if len(l_) and lg<60 else EX; dx=np.abs(xx-CX)
    zone=fond[chin+110:chin+230,EX-190:EX+190][al[chin+110:chin+230,EX-190:EX+190]>.9]; lum=zone.sum(1); vm=np.median(zone[(lum<=np.percentile(lum,60))] if lum.mean()<1.5 else zone,0)
    pli=nd.gaussian_filter(rs.randn(H,W),(60,16)); pli/=pli.std(); fin_=nd.gaussian_filter(rs.randn(H,W),1.)*.12
    if i=='sa': vm=np.array([.11,.09,.09])
    ves=vm*(1.06-.4*np.clip(dx/235,0,1)**2+.07*pli+fin_-.22*np.exp(-((xx-CX)/1.8)**2)*(yy>chin+60))[...,None]
    if not voile:
        cote=np.clip((dx-62)/6,0,1)*(yy>chin-6)*(lg<60)
        a=np.clip((yy-nuque)/10,0,1)[...,None]*(lg<60); b=np.clip((yy-col)/2,0,1)[...,None]*(0 if c.get('nu') else 1); e=np.clip(np.maximum((yy-col-13)/2,cote),0,1)[...,None]
        dos=dos*(1-a)+peau*a; dos=dos*(1-b)+np.array([.74,.74,.76])*b; dos=dos*(1-e)+ves*e
    else:
        t=np.array([.93,.9,.87]) if i=='ae' else np.array([.93,.87,.87])*(1-.55*((np.sin(xx/2.6)*np.sin(yy/2.6)>.25)[...,None])*np.array([.2,1,1]))
        dos=t*(1+.05*pli)[...,None]*np.ones((H,W,1)); e=np.clip((yy-chin-95+.0*dx)/4,0,1)[...,None]; dos=dos*(1-e)+ves*e
        ag=((yy>tete+26)&(yy<tete+58))[...,None]; dos=np.where(ag,.09,dos)
    om=np.clip(nd.distance_transform_edt(np.pad(al>.5,((0,1),(0,0)),constant_values=True))[:-1]/62,0,1); om=.5+.5*np.sqrt(1-(1-om)**2); ov=1-.35*np.exp(-((yy-nuque-6)/13.)**2)*(yy>nuque-4)*(0 if voile or c.get('long',0)>.1 else 1); dos=dos*(om*ov)[...,None]
    dos=nd.gaussian_filter(dos,(1.8,1.8,0)); dos=np.clip(dos,0,1)
    ar=np.dstack([dos,al])
    f=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    f(av).save(f'libre/fin/{i}.webp',quality=86,exact=True,method=5); f(ar).resize((320,400),Image.LANCZOS).save(f'libre/fin/{i}-dos.webp',quality=80,exact=True)
    pm=np.dstack([dos*al[...,None],al]); pm=nd.gaussian_filter(pm,(4.2,4.2,0),mode='nearest')[2::4,2::4]; fl=np.dstack([pm[...,:3]/np.maximum(pm[...,3:],.004),pm[...,3]]); f(fl).save(f'libre/fin/{i}-flou.webp',quality=82,exact=True)
    f(z/.2).save(f'libre/fin/{i}-z.png'); f(av).save(f'libre/fin/{i}.png'); f(ar).save(f'libre/fin/{i}-dos.png')
    return i,round(k,2)
if __name__=='__main__':
    L=sys.argv[1:] or list(D)
    with ProcessPoolExecutor(8) as p: print(list(p.map(faire,L)))
