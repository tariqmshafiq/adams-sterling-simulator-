exec(open('gen3.py').read())
R1=lambda v:round(float(v),1); R2=lambda v:round(float(v),2)
def ring(poly): return [[R1(x),R1(z)] for x,z in list(poly.exterior.coords)[:-1]]
def obb(poly):
  r=poly.minimum_rotated_rectangle;c=list(r.exterior.coords)[:4]
  e1=(c[1][0]-c[0][0],c[1][1]-c[0][1]);e2=(c[2][0]-c[1][0],c[2][1]-c[1][1])
  L1=math.hypot(*e1);L2=math.hypot(*e2)
  if L1<L2: e1,e2,L1,L2=e2,e1,L2,L1
  return {'x':R2(r.centroid.x),'z':R2(r.centroid.y),'l':R2(L1),'w':R2(L2),'a':R2(math.atan2(e1[0],e1[1]))}
out={}
out['bounds']=[X0,Z0,X1-X0,Z1-Z0]
out['north']=[R2(NORTH[0]),R2(NORTH[1])]
out['U']=[round(U[0],5),round(U[1],5)];out['V']=[round(V[0],5),round(V[1],5)]
out['pave']=[ring(pave)]+[[[R1(x),R1(z)] for x,z in list(h.coords)[:-1]] for h in pave.interiors]
out['islands']=[ring(h) for h in holes]
out['bld']=ring(bld)
P_OBB=obb(pav);out['pav']=P_OBB
out['sheds']=[obb(Polygon(Gl(s))) for s in SHEDS]
# playground next to the pavilion, same orientation, east of it behind the back-lot fence
pc=L2G(6.5,-76.5);out['play']={'x':R2(pc[0]),'z':R2(pc[1]),'l':16,'w':12,'a':P_OBB['a']}
pgpoly=affinity.rotate(sbox(-8,-6,8,6),-math.degrees(P_OBB['a'])+90,origin=(0,0))
pgpoly=affinity.translate(pgpoly,pc[0],pc[1])
FT_KIND={'213564':'rail','232735':'rail','242078':'chain','222483':'chain','222613':'chain','239123':'chain'}
out['fences']=[{'k':FT_KIND.get(k,'wood'),'p':[[R1(x),R1(z)] for x,z in Gl(v)]} for k,v in FENCES.items()]
out['walks']=[[[R1(x),R1(z)] for x,z in Gl(s)] for s in SIDEWALKS]
out['road']=[[R1(x),R1(z)] for x,z in road_pts]
out['lander']=[[R1(x),R1(z)] for x,z in land_pts]
out['water']={k:v for k,v in water.items()}
# ---- stalls with ADA marking ----
def nearest(cands,pt,n):
  return sorted(cands,key=lambda s:(s['x']-pt[0])**2+(s['z']-pt[1])**2)[:n]
for s in nearest(stalls,(30,-10.8),4): s['ada']=1
for s in nearest(stalls,(-17.7,-30),2): s['ada']=1
out['stalls']=[[s['x'],s['z'],s['a'],s.get('ada',0)] for s in stalls]
out['lines']=[[R2(a[0]),R2(a[1]),R2(b[0]),R2(b[1])] for a,b in lines]
# ---- lamps (lot frame) ----
LAMPS=[(-26,64.2,2),(-26.3,46.5,2),(23.6,63.7,2),(23.5,46,2),(115.5,57.4,2),(125.3,56.9,2),(158.4,57.1,2),(-27,-51.6,2),
 (-39.2,-37.6,1),(-39.2,20,1),(-41.3,58,1),(-41.6,-58,1),(65,78.6,1),(95.6,74,1),(150,77.8,1),(178,72,1),
 (100,21.2,1),(130,25,1),(38.7,-15,2),(38.7,15,2),(38.7,45,2),(76.4,10,1),(76.4,30,1),(-15,-70.4,1),(12,-64.5,1),(40,-44,1),
 (-29,-40.5,1),(-29,30,1),(27.2,-40.5,1),(27.2,30,1),(160,42,1)]
lamps=[]
for u,v,h in LAMPS:
  x,z=L2G(u,v);q=Point(x,z)
  # head(s) aim into the pavement: find direction to nearest paved point 6 m away
  best=None
  for k in range(16):
    a=k/16*2*math.pi;t=Point(x+6*math.sin(a),z+6*math.cos(a))
    d=pave.distance(t)
    if best is None or d<best[0]: best=(d,a)
  lamps.append([R1(x),R1(z),h,R2(best[1])])
out['lamps']=lamps
# ---- AI loops (lot frame, lane keeps right automatically in JS) ----
def path(pts): return [[R1(c) for c in L2G(u,v)] for u,v in pts]
out['loops']=[
 path([(-31.5,37.5),(-31.5,73),(29,73),(29,37.5)]),
 path([(-31.8,37.5),(-31.8,-60.4),(12,-60.4),(16,-43.2),(30.1,-43.2),(30.1,37.5)]),
 path([(48,66.6),(163,66.6),(163,48.8),(48,48.8)]),
 path([(54,-4.5),(54,31.2),(72.3,31.2),(72.3,-4.5)]),
]
out['mom']=path([(-31.5,2),(-31.5,73),(-30.6,84),(-30.6,97)])
out['drives']=[path([(-30.5,82),(-30.5,99)]),path([(29,76),(29,99)]),path([(120.7,70),(120.7,99)])]
# arrows along loops every ~28 m
arrows=[]
for lp in out['loops']:
  for i in range(len(lp)):
    a=lp[i];b=lp[(i+1)%len(lp)];L=math.hypot(b[0]-a[0],b[1]-a[1]);ang=math.atan2(b[0]-a[0],b[1]-a[1])
    for t in np.arange(10,L-6,28):
      arrows.append([R1(a[0]+(b[0]-a[0])*t/L),R1(a[1]+(b[1]-a[1])*t/L),R2(ang)])
out['arrows']=arrows
def seg(u0,v0,u1,v1,w):
  a=L2G(u0,v0);b=L2G(u1,v1);return [R1((a[0]+b[0])/2),R1((a[1]+b[1])/2),R1(math.hypot(b[0]-a[0],b[1]-a[1])),w,R2(math.atan2(b[0]-a[0],b[1]-a[1]))]
out['xwalks']=[seg(-35,5,-26.6,5,3.2),seg(-35,22,-23.2,22,3),seg(27.6,-18,32.5,-18,3),seg(-12,29.4,-12,41,3),seg(-6,-46.5,-6,-35.6,3)]
out['bumps']=[seg(-35,-12,-23.6,-12,.6),seg(-35,14,-23.2,14,.6),seg(25.7,52,32.5,52,.6)]
out['stopbars']=[seg(-34,86,-27,86,.45),seg(24,86,34,86,.45),seg(116.5,85,125.6,85,.45)]
# ---- forest polygon ----
run6=[(-77.37965,39.00454),(-77.37975,39.00462),(-77.3799,39.00468),(-77.37999,39.00461),(-77.38038,39.00464),(-77.38061,39.00454),(-77.38087,39.00461),(-77.381,39.0046),(-77.38123,39.00462),(-77.38149,39.00568)]
fpoly=Polygon(Gl(FOREST_N+FOREST_S+run6)).buffer(0)
fpoly=fpoly.intersection(BOUNDS.buffer(-1))
house_polys=[]
HOUSES_LL=json.load(open('houses.json'))
for h in HOUSES_LL:
  hp=Polygon(Gl(h))
  if hp.intersects(BOUNDS) and hp.area>8: house_polys.append(hp)
noforest=unary_union([pave.buffer(2.5),Polygon(pave.exterior).buffer(1.5),pav.buffer(7),pgpoly.buffer(4),bld.buffer(4),FPc.buffer(4)]+[h.buffer(7) for h in house_polys]+[road.buffer(12)])
fpoly=fpoly.difference(noforest)
out['forest']=[ring(p) for p in (fpoly.geoms if hasattr(fpoly,'geoms') else [fpoly]) if p.area>40]
# ---- trees ----
creekU=unary_union(list(creeks.values()))
trees=[]
def far_from(x,z,d):
  for t in trees:
    if (t[0]-x)**2+(t[1]-z)**2<d*d: return False
  return True
def place(poly,mind,n_try,chooser):
  minx,minz,maxx,maxz=poly.bounds;pp=prep(poly)
  for _ in range(n_try):
    x=random.uniform(minx,maxx);z=random.uniform(minz,maxz)
    if not pp.contains(Point(x,z)): continue
    if not far_from(x,z,mind): continue
    sp=chooser(x,z)
    if sp is None: continue
    trees.append([R1(x),R1(z),sp,R2(random.uniform(.8,1.2)),R2(random.uniform(0,6.28))])
# species: 0 tulip poplar,1 oak,2 red maple,3 sycamore,4 Virginia pine,5 red cedar,6 holly,7 dogwood,8 Callery pear,9 Leyland cypress
edge=Polygon(pave.exterior).buffer(14)
def forest_sp(x,z):
  dc=creekU.distance(Point(x,z))
  if dc<2.8: return None
  r=random.random()
  if dc<12: return 3 if r<.45 else (2 if r<.7 else (0 if r<.85 else 1))
  if edge.contains(Point(x,z)) and r<.25: return 5 if r<.12 else 4
  return 0 if r<.32 else 1 if r<.58 else 2 if r<.72 else 4 if r<.8 else 6 if r<.88 else 7
for p in (fpoly.geoms if hasattr(fpoly,'geoms') else [fpoly]):
  place(p,5.2,int(p.area/6),forest_sp)
nf=len(trees)
# strips of trees along the road and between lots (Loudoun forest layer)
for s in STRIPS:
  sp_=Polygon(Gl(s)).buffer(1).difference(pave.buffer(1.2))
  place(sp_,4,400,lambda x,z:random.choice([2,2,9,9,4,0,8]))
# end islands and the long island
for i,h in enumerate(holes):
  if i==3: continue
  c=h.centroid;a=h.area
  if a<25: continue
  if i==4:
    for t in np.arange(8,math.hypot(h.bounds[2]-h.bounds[0],h.bounds[3]-h.bounds[1])-6,9):
      x,z=L2G(38.7,-25.7+t)
      if all((x-l[0])**2+(z-l[1])**2>9 for l in lamps): trees.append([R1(x),R1(z),random.choice([8,2,1]),R2(random.uniform(.85,1.1)),R2(random.uniform(0,6.28))])
  else:
    u,v=G2L(c.x,c.y);x,z=L2G(u,v+3.2)
    trees.append([R1(x),R1(z),random.choice([8,2,2]),R2(random.uniform(.75,.95)),R2(random.uniform(0,6.28))])
# building grounds: ornamental trees at corners of the landscaped ring
ringpoly=holes[3].difference(FPc.buffer(5)).difference(bld.buffer(4))
for (x,z,sp) in [(31,-27,7),(31,26,8),(-31,27,7),(-30,-27,6),(10,30,1),(-10,-31,7),(30,8,6),(-30,10,8)]:
  if ringpoly.buffer(-1).contains(Point(x,z)): trees.append([x,z,sp,1.0,R2(random.uniform(0,6.28))])
# lawns: frontage strip and open grass (sparse)
lawn=BOUNDS.difference(unary_union([Polygon(pave.exterior).buffer(2),fpoly.buffer(3),road.buffer(10),FPc.buffer(6),bld.buffer(6),pav.buffer(6),pgpoly.buffer(4)]+[h.buffer(5) for h in house_polys]))
place(lawn,13,900,lambda x,z:random.choice([1,1,2,0,8,4,5,9,7]) if random.random()<.85 else None)
print('trees',len(trees),'forest',nf)
out['trees']=trees
# shrubs: foundation plantings along the walls, island hedges
shr=[]
for (x0,z0,x1,z1,face) in [(-22,FP.bounds[3]+1.3,22,FP.bounds[3]+1.3,'z1'),(FP.bounds[2]+1.4,5,FP.bounds[2]+1.4,21,'x1'),(-FP.bounds[2]-1.3,2,-FP.bounds[2]-1.3,21,'x0')]:
  L=math.hypot(x1-x0,z1-z0);n=int(L/1.5)
  for i in range(n+1):
    x=x0+(x1-x0)*i/n;z=z0+(z1-z0)*i/n
    if all(math.hypot(x-d[0],z-d[1])>4 for d in [(24.24,-10.8),(-17.7,-22.94),(-24.24,-9.6)]) and RING.buffer(-.6).contains(Point(x,z)) and not FPc.buffer(.5).contains(Point(x,z)) and not pave.buffer(1).contains(Point(x,z)) and not COURT.buffer(1).contains(Point(x,z)):
      shr.append([R1(x),R1(z),random.choice([0,0,1]),R2(random.uniform(.8,1.2))])
for i,h in enumerate(holes):
  if i in (3,4) or h.area<25: continue
  c=h.centroid;u,v=G2L(c.x,c.y)
  for dv in (-3.5,-2.2):
    x,z=L2G(u,v+dv);shr.append([R1(x),R1(z),2,1.0])
out['shrubs']=shr
# houses
hs=[]
for hp in house_polys:
  o=obb(hp);o['r']=ring(hp);hs.append(o)
out['houses']=hs
# zones
def lr(u0,u1,v0,v1): return Polygon([L2G(u0,v0),L2G(u1,v0),L2G(u1,v1),L2G(u0,v1)])
Z=[('Sugarland Rd',road.buffer(8.5)),('Pavilion',pav.buffer(3)),('Playground',pgpoly.buffer(3)),('Creek',creekU.buffer(7)),
   ('Front lot',lr(-42,34,34,90)),('West lot',lr(-48,-28,-64,34)),('Back lot',lr(-42,46,-70,-39.8)),('East lot',lr(34,200,-20,90)),
   ('Front lawn',lr(-50,200,82,96)),('Woods',fpoly.buffer(2)),('Masjid grounds',holes[3])]
out['zones']=[{'n':n,'p':ring(p if p.geom_type=='Polygon' else max(p.geoms,key=lambda g:g.area))} for n,p in Z]
out['hgrid']={'x0':X0,'z0':Z0,'step':STEP,'nx':nx,'nz':nz,'h':[int(round(v*100)) for v in H.ravel()]}
print('PLAZA',round(PLAZA.area,1),[tuple(round(c,1) for c in p) for p in PLAZA.exterior.coords]);print('TERR',round(TERR.area,1),[tuple(round(c,1) for c in p) for p in TERR.exterior.coords])
json.dump(out,open('geo.json','w'),separators=(',',':'))
import os;print('geo.json',os.path.getsize('geo.json'))
# real footprint beyond the plan rectangle: solid wings so the silhouette matches the aerial
extra=bld.difference(FPc)
ex=[]
for p in (extra.geoms if hasattr(extra,'geoms') else [extra]):
  p=p.simplify(0.15)
  if p.area>3: ex.append(ring(p))
out['bldx']=ex
out['chamf']=[CH_W,CH_E]
out['plaza']=ring(PLAZA)
out['terrace']=ring(TERR)
print('bldx',len(ex),[round(Polygon(e).area) for e in ex])
json.dump(out,open('geo.json','w'),separators=(',',':'))
