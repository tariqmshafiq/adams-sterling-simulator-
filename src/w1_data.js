/* ================= SITE DATA (Loudoun County / Loudoun Water public GIS) =================
   Pavement and islands, building footprints, fences, sidewalks, forest edge, streams and 4 ft contours
   are digitized from county aerial imagery. Projected into the game frame: +x points NNW (bearing 334),
   +z points ENE (bearing 64, close to the qibla), aligned with the masjid's walls. */
const GEO=__GEO__;
const NORTH=GEO.north;
const [WX0,WZ0,WW,WH]=GEO.bounds;
const LU=GEO.U,LVV=GEO.V;
const L2G=(u,v)=>[u*LU[0]+v*LVV[0],u*LU[1]+v*LVV[1]];
const HG=GEO.hgrid,HGH=Float32Array.from(HG.h,v=>v/100);
function terr(x,z){const fx=clamp((x-HG.x0)/HG.step,0,HG.nx-1.0001),fz=clamp((z-HG.z0)/HG.step,0,HG.nz-1.0001);const ix=fx|0,iz=fz|0,tx=fx-ix,tz=fz-iz,i=iz*HG.nx+ix;
  return (HGH[i]*(1-tx)+HGH[i+1]*tx)*(1-tz)+(HGH[i+HG.nx]*(1-tx)+HGH[i+HG.nx+1]*tx)*tz}
const obbL=(o,x,z)=>{const s=Math.sin(o.a),c=Math.cos(o.a),dx=x-o.x,dz=z-o.z;return [dx*s+dz*c,dx*c-dz*s]};
const obbW=(o,l,w)=>{const s=Math.sin(o.a),c=Math.cos(o.a);return [o.x+l*s+w*c,o.z+l*c-w*s]};
const PAV=GEO.pav,PLAY=GEO.play;
let PAVY=0;
function th(x,z){if(inFP(x,z))return -LV-.4;
  const [l,w]=obbL(PAV,x,z);if(Math.abs(l)<PAV.l/2&&Math.abs(w)<PAV.w/2)return PAVY;
  if(x>-32&&x<-24.24&&z>-16&&z<-2)return -LV;
  // accessible ramp beside the terrace: level landing at the top, 1:20 down to the back lot
  if(x>-8.25&&x<9.2&&z>-31.72&&z<-29.5){if(x<=-4)return 0;const lo=terr(9.3,-30.6);return lo*(x+4)/13.2}
  if(x>-38&&x<=-32&&z>-12&&z<-6){const t=(x+32)/-6;return -LV*(1-t)+terr(-38.05,z)*t}
  return terr(x,z)}
function inPoly(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(((a[1]>z)!=(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))c=!c}return c}
// oriented obstacles {x,z,a,hl,hw}: OBS outside, OBSI per indoor level; solid polygons (building wings) outside
const OBS=[],SOLP=[],OBSI={'-1':[],'0':[],'1':[]};
const obs=(x,z,a,hl,hw,list=OBS)=>{const o={x,z,a,hl,hw};list.push(o);return o};
function collideOB(p,list,r){for(const o of list){const dx=p.x-o.x,dz=p.z-o.z;if(Math.abs(dx)>o.hl+o.hw+r||Math.abs(dz)>o.hl+o.hw+r)continue;
    const s=Math.sin(o.a),c=Math.cos(o.a);let l=dx*s+dz*c,w=dx*c-dz*s;const pl=o.hl+r-Math.abs(l),pw=o.hw+r-Math.abs(w);
    if(pl>0&&pw>0){if(pl<pw)l=Math.sign(l)*(o.hl+r);else w=Math.sign(w)*(o.hw+r);p.x=o.x+s*l+c*w;p.z=o.z+c*l-s*w}}}
function collideOut(p,r){collideOB(p,OBS,r);
  for(const P of SOLP){if(p.x<P.b[0]-r||p.x>P.b[1]+r||p.z<P.b[2]-r||p.z>P.b[3]+r)continue;
    const ins=inPoly(p.x,p.z,P.p);let best=null,bd=1e9;
    for(let i=0,j=P.p.length-1;i<P.p.length;j=i++){const a=P.p[j],b=P.p[i];const ex=b[0]-a[0],ez=b[1]-a[1],L=ex*ex+ez*ez||1;const t=clamp(((p.x-a[0])*ex+(p.z-a[1])*ez)/L,0,1);const qx=a[0]+ex*t,qz=a[1]+ez*t,d=Math.hypot(p.x-qx,p.z-qz);if(d<bd){bd=d;best=[qx,qz]}}
    if(ins){const dx=best[0]-p.x,dz=best[1]-p.z,d=Math.hypot(dx,dz)||1;p.x=best[0]+dx/d*r;p.z=best[1]+dz/d*r}
    else if(bd<r){const dx=p.x-best[0],dz=p.z-best[1],d=bd||1;p.x=best[0]+dx/d*r;p.z=best[1]+dz/d*r}}}
const solPoly=P=>{const xs=P.map(q=>q[0]),zs=P.map(q=>q[1]);SOLP.push({p:P,b:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]})};
// named places for the zone banner and the map
const ZONES=GEO.zones.map(z=>{const xs=z.p.map(q=>q[0]),zs=z.p.map(q=>q[1]);let cx=0,cz=0;for(const q of z.p){cx+=q[0];cz+=q[1]}return {n:z.n,p:z.p,x:cx/z.p.length,z:cz/z.p.length}});
ZONES.find(z=>z.n=='Pavilion')&&Object.assign(ZONES.find(z=>z.n=='Pavilion'),{x:PAV.x,z:PAV.z});
ZONES.find(z=>z.n=='Playground')&&Object.assign(ZONES.find(z=>z.n=='Playground'),{x:PLAY.x,z:PLAY.z});
{const cz=ZONES.find(z=>z.n=='Creek');if(cz){const w=GEO.water.main[Math.floor(GEO.water.main.length*.45)];cz.x=w[0];cz.z=w[1]}}
{const wz=ZONES.find(z=>z.n=='Woods');if(wz){const w=GEO.water.main[Math.floor(GEO.water.main.length*.6)];const p=L2G(0,0);wz.x=w[0]*.6+PAV.x*.4;wz.z=w[1]*.6+PAV.z*.4}}
{const r=ZONES.find(z=>z.n=='Sugarland Rd');if(r){const q=GEO.road[4];r.x=q[0];r.z=q[1]}}
{const r=ZONES.find(z=>z.n=='Front lawn');if(r){const q=L2G(70,86);r.x=q[0];r.z=q[1]}}
function zoneAt(x,z){for(const zz of ZONES)if(inPoly(x,z,zz.p))return zz.n;return null}

/* ---------- small geometry helpers ---------- */
function mergeGeos(list){let nv=0,ni=0;const hasUV=list.every(g=>g.attributes.uv),hasC=list.some(g=>g.attributes.color);
  for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=hasUV?new Float32Array(nv*2):null,col=hasC?new Float32Array(nv*3):null,idx=new (nv>65535?Uint32Array:Uint16Array)(ni);
  let vo=0,io=0;for(const g of list){const n=g.attributes.position.count;pos.set(g.attributes.position.array,vo*3);if(!g.attributes.normal)g.computeVertexNormals();nor.set(g.attributes.normal.array,vo*3);if(uv)uv.set(g.attributes.uv.array,vo*2);
    if(col){if(g.attributes.color)col.set(g.attributes.color.array,vo*3);else col.fill(1,vo*3,(vo+n)*3)}
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)idx[io+i]=a[i]+vo;io+=a.length}else{for(let i=0;i<n;i++)idx[io+i]=vo+i;io+=n}vo+=n}
  const m=new T.BufferGeometry();m.setAttribute('position',new T.BufferAttribute(pos,3));m.setAttribute('normal',new T.BufferAttribute(nor,3));if(uv)m.setAttribute('uv',new T.BufferAttribute(uv,2));if(col)m.setAttribute('color',new T.BufferAttribute(col,3));m.setIndex(new T.BufferAttribute(idx,1));return m}
function colorize(g,c){const cc=c.isColor?c:new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=cc.r;a[i*3+1]=cc.g;a[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const BAT={};
function bpush(key,mat,geo,o){const b=BAT[key]||(BAT[key]={mat,list:[],o:o||{}});b.list.push(geo);return geo}
function bbox(key,mat,w,h,d,x,y,z,ry,col){const g=new T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);if(col)colorize(g,col);return bpush(key,mat,g)}
function bseg(key,mat,x1,z1,x2,z2,w,h,y0,col){const L=Math.hypot(x2-x1,z2-z1);if(L<.01)return;const g=new T.BoxGeometry(w,h,L);g.rotateY(Math.atan2(x2-x1,z2-z1));g.translate((x1+x2)/2,y0+h/2,(z1+z2)/2);if(col)colorize(g,col);return bpush(key,mat,g)}
function flushBat(parent){for(const k in BAT){const b=BAT[k];const m=new T.Mesh(mergeGeos(b.list),b.mat);m.castShadow=b.o.cast!==false;m.receiveShadow=b.o.recv!==false;if(b.o.order)m.renderOrder=b.o.order;parent.add(m);delete BAT[k]}}
// draped quad strip between two points, following the terrain
function drapeStrip(list,x1,z1,x2,z2,w,lift,u0=0,u1=1,seg){const L=Math.hypot(x2-x1,z2-z1);const n=seg||Math.max(1,Math.ceil(L/2.5));const nx=-(z2-z1)/L*w/2,nz=(x2-x1)/L*w/2;
  const pos=[],uv=[],idx=[];for(let i=0;i<=n;i++){const t=i/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;for(const s of [-1,1]){const px=x+nx*s,pz=z+nz*s;pos.push(px,terr(px,pz)+lift,pz);uv.push(s<0?0:1,u0+(u1-u0)*t)}}
  for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();list.push(g);return g}
function seeded(s){return ()=>(s=(s*16807)%2147483647)/2147483647}
// instanced meshes split into spatial chunks with real bounding spheres, so the camera and the sun's shadow
// camera skip whole chunks (three r128 never culls an InstancedMesh on its own)
function chunked(geo,mat,items,setM,cell,o){const cells=new Map();for(const it of items){const k=Math.floor(it.x/cell)+','+Math.floor(it.z/cell);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(it)}
  if(!geo.boundingSphere)geo.computeBoundingSphere();const gr=geo.boundingSphere.radius+geo.boundingSphere.center.length();const out=[];const q=new T.Object3D();q.rotation.order='YXZ';
  for(const list of cells.values()){const g=new T.BufferGeometry();if(geo.index)g.setIndex(geo.index);for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);
    const im=new T.InstancedMesh(g,mat,list.length);let cx=0,cy=0,cz=0,ms=1;const P=[];
    list.forEach((it,i)=>{q.position.set(0,0,0);q.rotation.set(0,0,0);q.scale.set(1,1,1);setM(q,it,i,im);q.updateMatrix();im.setMatrixAt(i,q.matrix);P.push(q.position.clone());ms=Math.max(ms,q.scale.x,q.scale.y,q.scale.z);cx+=q.position.x;cy+=q.position.y;cz+=q.position.z});
    const c=new T.Vector3(cx/list.length,cy/list.length,cz/list.length);let R=0;for(const p of P)R=Math.max(R,p.distanceTo(c));
    g.boundingSphere=new T.Sphere(c,R+gr*ms);im.frustumCulled=true;if(o){const {lod,...rest}=o;Object.assign(im,rest)}world.add(im);out.push(im);
    if(o&&o.lod){const lg=new T.BufferGeometry();lg.setIndex(o.lod.geo.index);for(const n in o.lod.geo.attributes)lg.setAttribute(n,o.lod.geo.attributes[n]);lg.boundingSphere=g.boundingSphere.clone();
      const lo=new T.InstancedMesh(lg,o.lod.mat,list.length);for(let i=0;i<list.length;i++){im.getMatrixAt(i,_lm);lo.setMatrixAt(i,_lm);if(im.instanceColor){im.getColorAt(i,_lc);lo.setColorAt(i,_lc)}}lo.frustumCulled=true;lo.castShadow=true;lo.visible=false;world.add(lo);LODS.push({hi:im,lo,c,d:o.lod.dist})}}
  return out}
const LODS=[],_lm=new T.Matrix4(),_lc=new T.Color();
function updateLods(){const cp=cam.position;for(const L of LODS){const far=L.c.distanceTo(cp)>L.d;L.hi.visible=!far;L.lo.visible=far}}
