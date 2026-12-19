exec(open('gen2.py').read().replace("('u',-27,18.3,76.6,82.1,+1)","('u',-27,18.3,76.2,81.7,+1)").replace("('v',-63,76.5,-41.7,-36.2,-1)","('v',-63,76.5,-40.5,-35.0,-1)").replace("('u',-24.8,40,-57.5,-52.0,-1),('u',-24.8,40,-52.0,-46.5,+1)","('u',-24.8,-2.2,-57.5,-52.0,-1),('u',-24.8,-2.2,-52.0,-46.5,+1)").replace("('u',-35,4,-68.8,-63.3,-1)","('u',-34,6,-68.8,-63.3,-1)").replace("('u',42.5,166,70.4,75.9,+1)","('u',42.5,166,70.1,75.6,+1)").replace("('u',51,166,33.7,39.2,-1),('u',51,166,39.2,44.7,+1)","('u',51,166,34.6,40.1,-1),('u',51,166,40.1,45.6,+1)").replace("('u',76,133,21.3,26.8,-1)","('u',76,133,22.4,27.9,-1)").replace("('v',-9,20,44.9,50.4,-1)","('v',-1,20,44.9,50.4,-1)").replace("('v',-7,20,57.7,63.2,-1),('v',-7,20,63.2,68.7,+1)","('v',-1,20,57.7,63.2,-1),('v',-1,20,63.2,68.7,+1)").replace(",(-30,-22,-62,-41)",""))
from scipy.interpolate import griddata
CH_W=-28.3; CH_E=27.5   # keep  CH_W <= u <= CH_E  (u = lot-frame coordinate along Sugarland Rd)
def uof(x,z): return x*U[0]+z*U[1]
FPc=FP.intersection(Polygon([L2G(CH_W,-400),L2G(CH_E,-400),L2G(CH_E,400),L2G(CH_W,400)]))
RING=holes[3]
from scipy.ndimage import gaussian_filter
FT=0.3048; DATUM=264.5
# ---------- terrain ----------
STEP=2.0
nx=int((X1-X0)/STEP)+1; nz=int((Z1-Z0)/STEP)+1
gxs=np.linspace(X0,X1,nx); gzs=np.linspace(Z0,Z1,nz)
GX,GZ=np.meshgrid(gxs,gzs)   # [iz,ix]
pts=[];vals=[]
for el,pth in CONTOURS:
  ls=LineString(Gl(pth));n=max(2,int(ls.length/1.5))
  for i in range(n+1):
    q=ls.interpolate(i/n,normalized=True);pts.append((q.x,q.y));vals.append((el-DATUM)*FT)
pts=np.array(pts);vals=np.array(vals)
H=griddata(pts,vals,(GX,GZ),method='linear')
Hn=griddata(pts,vals,(GX,GZ),method='nearest')
H=np.where(np.isnan(H),Hn,H)
H=gaussian_filter(H,1.3)
def dist_field(geom):
  from shapely import vectorized  # noqa
  return None
from shapely.prepared import prep
from shapely import distance as sdist, points as spoints
P=spoints(GX.ravel(),GZ.ravel())
def dfield(geom): return np.asarray(sdist(P,geom)).reshape(GX.shape)
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# road corridor: flat across, smooth along
rd=dfield(road)
prof=[]
for i in range(0,int(road.length),4):
  q=road.interpolate(i);ix=int((q.x-X0)/STEP);iz=int((q.y-Z0)/STEP)
  if 0<=ix<nx and 0<=iz<nz: prof.append((i,H[iz,ix]))
  else: prof.append((i,None))
known=[(s,h) for s,h in prof if h is not None]
def proh(s):
  # nearest known, smoothed over 40 m window
  w=[(h,1/(1+abs(s-s2)/10)) for s2,h in known if abs(s-s2)<40]
  if not w: return min(known,key=lambda t:abs(t[0]-s))[1]
  return sum(h*k for h,k in w)/sum(k for h,k in w)
from shapely.ops import nearest_points
RS=np.zeros_like(H)
flat=GX.ravel();flz=GZ.ravel();rdf=rd.ravel();out=H.ravel().copy()
for i in np.where(rdf<16)[0]:
  s=road.project(Point(flat[i],flz[i]));RS.ravel()[i]=proh(s)
wroad=1-sstep(8.5,15,rd)
H=H*(1-wroad)+RS*wroad
# pavement: gentle smoothed surface
pd=dfield(pave.buffer(0).convex_hull.intersection(pave.buffer(6)))
Hs=gaussian_filter(H,4)
wp=1-sstep(0,6,dfield(Polygon(pave.exterior)))
H=H*(1-wp)+Hs*wp
# building grading
inFPb=dfield(FP)
near=1-sstep(2,10,dfield(FPc))
H=np.where(near>0,np.clip(H,-LV+0.5,0.0)*near+H*(1-near),H)
def pad(poly,y,blend):
  global H
  d=dfield(poly);w=1-sstep(0,max(blend,.01),d);H=H*(1-w)+y*w
PLAZA=sbox(24.24,-14.7,31,3).intersection(RING.buffer(.5))
TERR=sbox(-24.24,-29.5,18.6,-22.94).intersection(RING.buffer(-.3))
COURT=sbox(-32,-16,-24.24,-2)
RAMP=sbox(-38,-12,-32,-6)
pad(PLAZA,0.0,6)
pad(TERR,0.0,1.0)
# a level apron all round the masjid so the main floor sits at grade, not in a hollow
APRON=FPc.buffer(4.5).difference(COURT.buffer(2.5)).difference(RAMP.buffer(2.5)).difference(sbox(-19,-33,7,-29.4))
pad(APRON,0.0,7)
# creek channel
for k,ls in creeks.items():
  d=dfield(ls);w=1.7 if k=='main' else 1.0;r=5.0 if k=='main' else 3.2
  H=H-w*np.clip(1-(d/r)**2,0,1)
H=gaussian_filter(H,0.6)
# keep the terrace edge crisp again after smoothing
pad(TERR,0.0,0.01)
# the sunken school court and its ramp are cut out of the terrain mesh in the game and built as geometry
inside=np.vectorize(lambda x,z: FPc.contains(Point(x,z)))(GX,GZ)
H=np.where(inside,-0.2,H)
# inside nodes next to the walls take the height of the ground just outside, so the grass meets the wall instead of dipping under it
_out=~inside;_acc=np.zeros_like(H);_n=np.zeros_like(H)
for dj in (-1,0,1):
  for di in (-1,0,1):
    if di==0 and dj==0:continue
    sh=np.roll(np.roll(H,dj,0),di,1);so=np.roll(np.roll(_out,dj,0),di,1)
    _acc+=np.where(so,sh,0);_n+=so
_edge=inside&(_n>0)
H=np.where(_edge,np.minimum(_acc/np.maximum(_n,1),0.0)-0.02,H)
def hat(x,z):
  fx=(x-X0)/STEP;fz=(z-Z0)/STEP;ix=int(fx);iz=int(fz);tx=fx-ix;tz=fz-iz
  return (H[iz,ix]*(1-tx)+H[iz,ix+1]*tx)*(1-tz)+(H[iz+1,ix]*(1-tx)+H[iz+1,ix+1]*tx)*tz
for nm,(x,z) in [('main',(26,-10.8)),('acc',(-17.7,-24)),('school',(-26,-9.6)),('pav',(pav.centroid.x,pav.centroid.y)),('roadmid',road.interpolate(.5,normalized=True).coords[0]),('front lot',L2G(0,60)),('east lot',L2G(100,50)),('back lot',L2G(-10,-55)),('west lot',L2G(-38,0))]:
  print(nm,round(hat(x,z),2))
# creek water level along each line (monotone downstream)
water={}
for k,ls in creeks.items():
  n=int(ls.length/2);arr=[]
  for i in range(n+1):
    q=ls.interpolate(i*2.0)
    if X0+2<q.x<X1-2 and Z0+2<q.y<Z1-2: arr.append([round(q.x,1),round(q.y,1),hat(q.x,q.y)])
  # downstream = increasing index for main; tributaries flow toward their last point
  raw=[a[2] for a in arr]
  for i,a in enumerate(arr):
    w=raw[max(0,i-3):i+4];sm=sum(w)/len(w);a[2]=round(max(sm+0.32,raw[i]+0.2),2)
  water[k]=arr
print({k:(len(v),v[0][2] if v else None,v[-1][2] if v else None) for k,v in water.items()})
