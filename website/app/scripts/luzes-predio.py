import sys,json
from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage as nd
S=sys.argv[1]
im=Image.open('public/img/rev/investimento.webp').convert('RGB');a=np.asarray(im).astype(float);H,W=a.shape[:2]
r,g,b=a[...,0],a[...,1],a[...,2]
w=np.clip((r-b-6)/34,0,1);w=nd.gaussian_filter(nd.maximum_filter(w,5),1.6)
yy,xx=np.mgrid[:H,:W]
w*=np.clip((1035-yy)/50,0,1)               # luz do jardim fica sempre acesa
w*=~((xx<205)&(yy<1035)&(xx<190))          # tronco à esquerda
lum=(a@[.3,.59,.11])[...,None]
off=a*(1-w[...,None])+w[...,None]*np.clip(lum*.2+7,0,58)*np.array([.86,.96,1.22])
Image.fromarray(off.clip(0,255).astype('uint8')).save('public/img/exp/predio-apagado.webp',quality=84)
m=(r>120)&(r-b>40)&(yy<1010)&(xx>190)
m=nd.binary_closing(m,np.ones((3,27)));m=nd.binary_closing(m,np.ones((9,3)));m=nd.binary_opening(m,np.ones((3,3)))
l,n=nd.label(m);sz=nd.sum(m,l,range(1,n+1));keep=[i+1 for i in range(n) if sz[i]>420]
L=np.zeros_like(l)
for k,i in enumerate(keep):L[l==i]=k+1
f=1.92;linhas=[((443,50),(640,-30)),((443,146),(628,76)),((443,235),(628,168)),((443,325),(628,275)),((443,408),(628,372))]
grupo={}
for k in range(1,len(keep)+1):
    cy,cx=nd.center_of_mass(L==k);cx/=f;cy/=f
    if 441<cx<650:
        z=sum(cy>y0+(y1-y0)*(cx-x0)/(x1-x0) for (x0,y0),(x1,y1) in linhas)
        L[L==k]=grupo.setdefault(z,k)
ids=[i for i in np.unique(L) if i];L=np.searchsorted([0]+ids,L);keep=ids
d,(iy,ix)=nd.distance_transform_edt(L==0,return_indices=True);near=L[iy,ix]
# coluna de janelas à direita: um apartamento por andar
faixa=(xx>657*f)&(xx<738*f)
for k,(t0,t1) in enumerate([(0,52),(52,156),(156,259),(259,362),(362,540)]):near[faixa&(yy>=t0*f)&(yy<t1*f)]=900+k
al=nd.gaussian_filter((w>.03).astype(float),1.5)
ids=[i for i in np.unique(near) if ((near==i)&(al>.02)).sum()>900]
N2=np.zeros_like(near)
for k,i in enumerate(ids):N2[near==i]=k+1
near=N2;keep=ids
cuts=[]
for k in range(1,len(keep)+1):
    q=(near==k)&(al>.02);
    ys,xs=np.where(q);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    A=nd.gaussian_filter(q.astype(float),1.2)*np.clip(al*1.3,0,1)
    c=np.dstack([a,A*255])[y0:y1,x0:x1].clip(0,255).astype('uint8');cuts.append((x0,y0,x1-x0,y1-y0,Image.fromarray(c,'RGBA')))
# folha com todos os recortes
AW=1500;x=y=h=0;pos=[None]*len(cuts)
for k in sorted(range(len(cuts)),key=lambda k:-cuts[k][3]):
    _,_,cw,ch,_=cuts[k]
    if x+cw>AW:x=0;y+=h+2;h=0
    pos[k]=(x,y);x+=cw+2;h=max(h,ch)
AH=y+h;at=Image.new('RGBA',(AW,AH))
for (cx,cy,cw,ch,c),p in zip(cuts,pos):at.paste(c,p)
at.save('public/img/exp/predio-luzes.webp',quality=86)
voce=int(near[int(208*f),int(703*f)])-1
json.dump({"voce":voce,"w":W,"h":H,"aw":int(AW),"ah":int(AH),"luzes":[[int(v) for v in (*c[:4],*p)] for c,p in zip(cuts,pos)]},open('src/data/predio.json','w'))
v=Image.open('public/img/exp/predio-apagado.webp').convert('RGB');dr=ImageDraw.Draw(v)
rec=v.copy()
for (cx,cy,cw,ch,c) in cuts[::2]:rec.paste(c,(int(cx),int(cy)),c)
for k,(cx,cy,cw,ch,c) in enumerate(cuts):dr.rectangle([cx,cy,cx+cw,cy+ch],outline='red');dr.text((cx+cw//2,cy+ch//2),str(k),fill='yellow')
o=Image.new('RGB',(1300,1630));o.paste(v.resize((1300,812)),(0,0));o.paste(rec.resize((1300,812)),(0,816));o.save(S+'/pr.png');print(len(cuts),AW,AH)
