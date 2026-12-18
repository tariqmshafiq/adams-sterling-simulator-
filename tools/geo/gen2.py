exec(open('gen.py').read())
SW,SD=2.75,5.5
pave_in=pave.buffer(-0.25)
# exclusion zones (lot frame u0,u1,v0,v1): driveway throats and the entrance drive through the east-lot double row
EXCL=[(-35,-26,76,96),(17,43,71,96),(116.8,124.6,49,96),(110,131,70,96),(-30,-22,-62,-41)]
excl=unary_union([Polygon([L2G(u0,v0),L2G(u1,v0),L2G(u1,v1),L2G(u0,v1)]) for u0,u1,v0,v1 in EXCL])
# rows: (axis of the row, a0, a1, d0, d1, nose direction along depth +1/-1)
#  axis 'u': stalls side by side along u, depth along v
ROWS=[
 # front lot (between the building and Sugarland Rd)
 ('u',-27,18.3,76.6,82.1,+1),
 ('u',-24.6,21.6,58.7,64.2,-1),('u',-24.6,21.6,64.2,69.7,+1),
 ('u',-24.6,21.6,41.0,46.5,-1),('u',-24.6,21.6,46.5,52.0,+1),
 # west lot, one row along the fence
 ('v',-63,76.5,-41.7,-36.2,-1),
 # back lot
 ('u',-24.8,40,-57.5,-52.0,-1),('u',-24.8,40,-52.0,-46.5,+1),
 ('u',-35,4,-68.8,-63.3,-1),
 # east lot, three aisles parallel to the road
 ('u',42.5,166,70.4,75.9,+1),
 ('u',51,114.2,52.0,57.6,-1),('u',51,114.2,57.6,63.2,+1),
 ('u',126.7,156.8,52.0,57.6,-1),('u',126.7,156.8,57.6,63.2,+1),
 ('u',51,166,33.7,39.2,-1),('u',51,166,39.2,44.7,+1),
 ('u',76,133,21.3,26.8,-1),
 # east-middle lot, rows along v
 ('v',-9,20,44.9,50.4,-1),
 ('v',-7,20,57.7,63.2,-1),('v',-7,20,63.2,68.7,+1),
]
stalls=[];lines=[]
for ax,a0,a1,d0,d1,nose in ROWS:
  n=int((a1-a0)/SW);run=[]
  for k in range(n):
    s0=a0+k*SW;s1=s0+SW
    if ax=='u': poly=Polygon([L2G(s0,d0),L2G(s1,d0),L2G(s1,d1),L2G(s0,d1)])
    else: poly=Polygon([L2G(d0,s0),L2G(d1,s0),L2G(d1,s1),L2G(d0,s1)])
    ok=pave_in.contains(poly.buffer(-0.2)) and not poly.intersects(excl) and not poly.intersects(FP.buffer(1))
    if ok:
      c=poly.centroid
      # nose direction (unit, game frame)
      dv=V if ax=='u' else U
      fx,fz=dv[0]*nose,dv[1]*nose
      stalls.append({'x':round(c.x,2),'z':round(c.y,2),'a':round(math.atan2(fx,fz),3),'row':len(lines)})
      run.append((s0,s1))
    else:
      run.append(None)
  # stripes at stall boundaries where at least one neighbour stall exists
  for k in range(n+1):
    left=run[k-1] if k>0 else None; right=run[k] if k<n else None
    if left or right:
      s=a0+k*SW
      if ax=='u': lines.append((L2G(s,d0),L2G(s,d1)))
      else: lines.append((L2G(d0,s),L2G(d1,s)))
print('stalls',len(stalls),'lines',len(lines))
