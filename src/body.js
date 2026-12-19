{
const $=id=>document.getElementById(id);
const T=THREE;
const touch=matchMedia('(pointer:coarse)').matches;
if(touch)document.body.classList.add('touch');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const DBG=/[?&]dbg/.test(location.search)?(window.__dbg={}):null;

/* ================= WORLD DATA ================= */
// The world is aligned to the masjid's walls (from the county building footprint): +x points NNW toward Sugarland Rd and the west lot, +z points ENE toward the qibla.
// Rooms come from the public ADAMS facility map (pixel coordinates), scaled so the gym is a full high-school court.
// Three levels, floor to floor LV metres: lower (school, walk-out to the west lot), main (entrance, gym, prayer hall, Qahwa), upper.
const LV=4.4;
const K=.062,CX=604,CY=531;
const gx=py=>(py-CY)*K, gz=px=>(CX-px)*K;
const FP={x0:gx(140),x1:gx(922),z0:gz(974),z1:gz(234)};
// The real building (county footprint) has two chamfered corners where the plan rectangle would run into the drive aisles.
const CHU=[-.82307,.56795],CHW=-28.3,CHE=27.5,uCh=(x,z)=>x*CHU[0]+z*CHU[1];
// the old entrance wing on the front face counts as inside (main level only; the outer wall closes it off elsewhere)
const inWing=(x,z)=>x>=24.2&&x<28.75&&z>.6&&z<14.3&&inPoly(x,z,GEO.bldx[0]);
const inFP=(x,z)=>(x>FP.x0&&x<FP.x1&&z>FP.z0&&z<FP.z1&&uCh(x,z)>CHW&&uCh(x,z)<CHE)||inWing(x,z);
// chamfer corner points: west chamfer between the +x and -z faces, east chamfer between the -x and +z faces
const CHP={w:[[FP.x1,(CHW-FP.x1*CHU[0])/CHU[1]],[(CHW-FP.z0*CHU[1])/CHU[0],FP.z0]],e:[[FP.x0,(CHE-FP.x0*CHU[0])/CHU[1]],[(CHE-FP.z1*CHU[1])/CHU[0],FP.z1]]};
const FPOLY=[[FP.x1,FP.z1],CHP.w[0],CHP.w[1],[FP.x0,FP.z0],CHP.e[0],CHP.e[1]];
// clip an axis-aligned span (orientation o: 'h' = along x at z=c, 'v' = along z at x=c) to the chamfered footprint
function clipSpan(o,c,a,b){const u=t=>o=='h'?uCh(t,c):uCh(c,t);let lo=Math.min(a,b),hi=Math.max(a,b);
  for(const [lim,keepAbove] of [[CHW,1],[CHE,0]]){const ua=u(lo),ub=u(hi);if(ua===ub){if(keepAbove?ua<=lim:ua>=lim)return null;continue}
    const t=lo+(lim-ua)/(ub-ua)*(hi-lo);const incr=ub>ua;if(keepAbove?incr:!incr)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(hi-lo<.02)return null}
  return [lo,hi]}
function clipRect(x0,x1,z0,z1){let P=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  for(const [lim,keepAbove] of [[CHW,1],[CHE,0]]){const ins=q=>keepAbove?uCh(q[0],q[1])>=lim:uCh(q[0],q[1])<=lim;const out=[];
    for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=ins(a),ib=ins(b);if(ia)out.push(a);if(ia!=ib){const ua=uCh(a[0],a[1]),ub=uCh(b[0],b[1]),t=(lim-ua)/(ub-ua);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}P=out;if(P.length<3)return null}
  return P}
const FLOORS=[-1,0,1];
const FLOORNAME={'-1':'Lower level','0':'Main level','1':'Upper level'};
const SHIFT={'-1':-20,'0':0,'1':0};
// [floor, name, px0, px1, py0, py1, kind, doors [px,py,widthPx,locked]]
const RP=[
 [0,"Brothers' restroom & wudu",346,396,200,262,'wet',[[371,262,40]]],
 [0,'Kitchen',398,460,200,262,'kitchen',[[429,262,40]]],
 [0,'Qahwa Cafe',463,596,200,262,'cafe',[[530,262,90]]],
 [0,"Sisters' restroom & wudu",645,695,200,262,'wet',[[670,262,36,1]]],
 [0,'Engineering room',732,782,200,262,'store',[[757,262,30,1]]],
 [0,'Main prayer hall',258,545,281,798,'carpet',[[300,281,50],[461,281,60],[520,798,70],[420,798,70],[545,500,70]]],
 [0,'Gym',549,782,281,735,'gym',[[665,281,80],[782,700,50],[600,735,60],[549,500,70]]],
 [0,'Youth room',871,964,284,437,'lounge',[[871,360,40]]],
 [0,'Qurtuba room',871,964,446,546,'carpet2',[[871,496,40]]],
 [0,'Operations breakroom',871,964,556,618,'office',[[871,587,30,1]]],
 [0,'Security office',871,964,655,700,'office',[[871,680,34,1]]],
 [0,'Old lobby',379,691,801,886,'tile',[[520,801,70],[420,801,70],[691,850,56],[448,886,44]]],
 [1,"Imam's office",234,330,200,262,'office',[[282,262,30]]],
 [1,'Board room',345,500,200,262,'office',[[420,262,40]]],
 [1,'Administration',505,610,200,262,'office',[[560,262,36]]],
 [1,"Sisters' restroom",645,695,200,262,'wet',[[670,262,30,1]]],
 [1,"Brothers' restroom & wudu",700,782,200,262,'wet',[[741,262,30]]],
 [1,'Balcony',427,538,283,579,'carpet',[[480,283,50]]],
 [1,'Library',427,538,579,767,'lib',[[480,767,46]]],
 [1,'Old musalla',871,964,284,618,'carpet',[[871,330,40],[871,570,40]]],
 [1,'Conference room',871,964,655,700,'office',[[871,680,34]]],
 [-1,'Classroom 1',404,488,220,297,'class',[[446,297,30]]],
 [-1,'Classroom 2',488,596,220,297,'class',[[542,297,30]]],
 [-1,'Classroom 3',596,703,220,297,'class',[[650,297,30]]],
 [-1,'Classroom 4',822,932,206,383,'class',[[822,300,30]]],
 [-1,'Classroom 5',427,595,384,552,'class',[[511,384,30]]],
 [-1,'Classroom 6',595,763,384,552,'class',[[679,384,30]]],
 [-1,'Classroom 7',763,932,384,552,'class',[[792,384,30]]],
 [-1,'Community hall',427,763,552,720,'hall',[[427,660,50],[740,720,50],[520,720,50]]],
 [-1,'Classroom 8',763,932,552,720,'class',[[860,720,30]]],
 [-1,'Classroom 9',273,391,333,480,'class',[[391,406,30]]],
 [-1,'Classroom 10',273,391,480,627,'class',[[391,553,30]]],
 [-1,'Classroom 11',273,391,627,773,'class',[[391,700,30]]],
 [-1,"School boys' restroom",543,593,323,381,'wet',[[568,323,26]]],
 [-1,"School girls' restroom",651,701,323,381,'wet',[[676,323,26,1]]],
 [-1,'Engineering room',878,972,670,705,'store',[[878,690,26,1]]],
 [-1,'Multipurpose room',380,709,860,918,'hall',[[545,860,80]]],
 [-1,'Kitchen',714,764,869,927,'kitchen',[[739,869,30]]],
 [-1,'Janitor room',768,818,869,927,'store',[[793,869,26,1]]],
 [-1,"Sisters' restroom",822,870,869,927,'wet',[[846,869,26,1]]],
 [-1,'Server room',236,263,822,940,'store',[[249,822,20,1]]],
 [-1,'Storage room',269,319,860,940,'store',[[294,860,30,1]]],
 [-1,"Brothers' restroom",324,374,860,940,'wet',[[349,860,30]]],
];
const ROOMS=RP.map(r=>{const s=SHIFT[r[0]];return {f:r[0],n:r[1],x0:gx(r[4]+s),x1:gx(r[5]+s),z0:gz(r[3]),z1:gz(r[2]),k:r[6],d:r[7].map(d=>({x:gx(d[1]+s),z:gz(d[0]),w:d[2]*K,lock:!!d[3]}))}});
const RM=(n,f=0)=>{const r=ROOMS.find(q=>q.n==n&&q.f==f);return Object.assign({cx:(r.x0+r.x1)/2,cz:(r.z0+r.z1)/2,w:r.x1-r.x0,d:r.z1-r.z0},r)};
const P=(px,py,f=0)=>[gx(py+SHIFT[f]),gz(px)];
const FD=[17.7,-10.8];
const EXTDOORS=[[...P(778,922),120*K,0,'Main entrance'],[...P(974,245),50*K,0,'Accessible entrance (ramp)'],[...P(759,140),76*K,-1,'Basement entrance (school)'],[28.68,9.7,50*K,0,'Old main entrance'],[FP.x1,9.7,50*K,0,'']];
// open-to-below areas on the upper level: the gym (double height) and the atrium over the lobby and main prayer area
const VOIDS=[{n:'Open to the gym below',x0:gx(281),x1:gx(735),z0:gz(782),z1:gz(538)},{n:'Open to the lobby below',x0:gx(801),x1:FP.x1-.3,z0:gz(840),z1:gz(379)},{n:'Open to the musalla below',x0:gx(283),x1:gx(767),z0:gz(427),z1:gz(258)}];
// stair cores: switchback stairs, two flights per level
const CORES=[
 {n:'East stairs',ax:'x',a0:12.6,rl:3.6,ll:2.2,s1:[-22.6,-19.85],s2:[-19.65,-16.9],f0:-1,f1:1},
 {n:'West stairs',ax:'z',a0:6.7,rl:4.2,ll:2.4,s1:[-24.0,-22.45],s2:[-22.25,-20.7],f0:-1,f1:1},
 {n:'South stairs',ax:'x',a0:16.6,rl:4.0,ll:2.6,s1:[14.3,18.3],s2:[18.6,22.6],f0:0,f1:1}];
CORES.forEach(c=>{c.aE=c.a0+c.rl+c.ll;c.cLo=c.s1[0];c.cHi=c.s2[1]});
const crect=(c,a0,a1,b0,b1)=>c.ax=='x'?{x0:a0,x1:a1,z0:b0,z1:b1}:{x0:b0,x1:b1,z0:a0,z1:a1};
const ELEV={'-1':[P(850,800,-1)],'0':[P(618,245),P(888,632)],'1':[P(618,245),P(888,632)]};

/*@W1@*/

/* ================= RENDERER ================= */
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,touch?1.5:2));
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene();
const DAY=new T.Color('#b9d0e2'),DUSK=new T.Color('#e8a06a'),NIGHT=new T.Color('#0d1424');
S.background=DAY.clone();S.fog=new T.Fog(DAY.clone(),90,240);
const cam=new T.PerspectiveCamera(55,1,.3,500);
const hemi=new T.HemisphereLight('#f1f6ff','#6f6a4e',.68);S.add(hemi);
const sun=new T.DirectionalLight('#fff1d6',.85);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:220});sun.shadow.bias=-.0006;
S.add(sun,sun.target);
const indoorLight=new T.PointLight('#fff4e0',0,40);S.add(indoorLight);
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();

const MC={};const M=c=>MC[c]||(MC[c]=new T.MeshLambertMaterial({color:c}));
const BG=new T.BoxGeometry(1,1,1);
function box(w,h,d,c,x,y,z,p,sh){const m=new T.Mesh(BG,typeof c=='string'?M(c):c);m.scale.set(w,h,d);m.position.set(x,y,z);if(sh){m.castShadow=true;m.receiveShadow=true}p.add(m);return m}
const SOL={out:[],stair:[],'-1':[],'0':[],'1':[]};
const sol=(k,x0,x1,z0,z1)=>SOL[k].push([Math.min(x0,x1),Math.max(x0,x1),Math.min(z0,z1),Math.max(z0,z1)]);
const solC=(k,x,z,hw,hd)=>sol(k,x-hw,x+hw,z-hd,z+hd);
const solR=(k,r)=>sol(k,r.x0,r.x1,r.z0,r.z1);
const world=new T.Group(),ext=new T.Group(),FG={};
S.add(world,ext);for(const f of FLOORS){FG[f]=new T.Group();FG[f].position.y=f*LV;S.add(FG[f])}

function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=R.capabilities.getMaxAnisotropy();return t}
function label(text,bg='#111',fg='#fff',s=1){
  const c=document.createElement('canvas'),g=c.getContext('2d');const F='700 42px Archivo,sans-serif';g.font=F;
  const w=Math.ceil(g.measureText(text).width)+40;c.width=w;c.height=64;g.font=F;
  g.fillStyle=bg;g.beginPath();g.roundRect?g.roundRect(0,0,w,64,14):g.rect(0,0,w,64);g.fill();
  g.fillStyle=fg;g.textBaseline='middle';g.fillText(text,20,34);
  const t=new T.CanvasTexture(c);
  const sp=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:true,transparent:true}));
  sp.scale.set(w/64*.9*s,.9*s,1);sp.renderOrder=20;return sp;
}
function decal(text,x,z,p,size=1.4,col='rgba(0,0,0,.26)',rot=0){
  const t=tex(512,96,(g,w,h)=>{g.font='800 50px Archivo,sans-serif';g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2)});
  const m=new T.Mesh(new T.PlaneGeometry(size*5.33,size),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  m.rotation.set(-Math.PI/2,0,rot);m.position.set(x,.04,z);p.add(m);return m}

/*@WORLD@*/

/* ================= ASSETS: Quaternius people, Kenney cars ================= */
const ASSET={men:[],women:[],cars:[],ok:false};
const SKMAT=new T.MeshLambertMaterial({vertexColors:true,skinning:true});
const skins=['#c69a6d','#8b5e3c','#6b4a33','#d1a57a','#a97c50','#7a5233','#e0b48a'];
const SHIRTS=['#e6e2d6','#5a6b7a','#2b2f3a','#4a5a3a','#7a3b2a','#c9c1b0','#3a5a86','#f1efe8','#6b4a6b','#2f6656'];
const PANTS=['#2b2f3a','#3d3d3d','#5a4a3a','#1f2a3a','#6b6355'];
const WOM=['#4a3a5a','#2f4a3a','#5a3a3a','#333','#6a3d7a','#1f4e6b','#7a5a3c'];
function colorFor(n,kind,v,o){const r=(a,i=0)=>a[(v*7+i*3)%a.length];n=(n||'').toLowerCase();
  if(n.includes('skin'))return o.skin||r(skins);if(n.includes('eye'))return '#111';if(n.includes('hair'))return '#1b1412';
  if(n.includes('shoe'))return '#1f1b18';if(n.includes('sock'))return '#ddd';if(n.includes('tie'))return '#7a2f3a';
  if(kind=='woman')return o.shirt||r(WOM,n.includes('pant')?2:0);
  if(n.includes('pant')||n.includes('trouser'))return o.pants||r(PANTS);
  if(n.includes('suit')||n.includes('jacket'))return o.shirt||r(['#2b2f3a','#3d3d3d','#3a3a4a']);
  return o.shirt||r(SHIRTS)}
function variantGeo(proto,v,o={}){const geo=proto.geo,n=geo.attributes.position.count,col=new Float32Array(n*3),src=proto.mid;
  const pal=proto.names.map(nm=>new T.Color(colorFor(nm,proto.kind,v,o)));
  for(let i=0;i<n;i++){const c=pal[src[i]]||pal[0];col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  const g2=new T.BufferGeometry();for(const k in geo.attributes)if(k!='color')g2.setAttribute(k,geo.attributes[k]);if(geo.index)g2.setIndex(geo.index);
  g2.setAttribute('color',new T.BufferAttribute(col,3));g2.boundingSphere=geo.boundingSphere;return g2}
const V3=(x,y,z)=>new T.Vector3(x,y,z).normalize();
const POSEDEF={
 qiyam:[['UpperArmL','LowerArmL',V3(0,-1,.35)],['UpperArmR','LowerArmR',V3(0,-1,.35)],['LowerArmL','PalmL',V3(-.8,.35,.5)],['LowerArmR','PalmR',V3(.8,.35,.5)]],
 ruku:[['Abdomen','Torso',V3(0,.1,1)],['Torso','Neck',V3(0,0,1)],['Neck','Head',V3(0,-.2,1)],['UpperArmL','LowerArmL',V3(0,-.6,.8)],['UpperArmR','LowerArmR',V3(0,-.6,.8)],['LowerArmL','PalmL',V3(0,-.75,.6)],['LowerArmR','PalmR',V3(0,-.75,.6)]],
 sujud:[['UpperLegL','LowerLegL',V3(.05,-.6,.8)],['UpperLegR','LowerLegR',V3(-.05,-.6,.8)],['LowerLegL','LowerLegL_end',V3(0,-.1,-1)],['LowerLegR','LowerLegR_end',V3(0,-.1,-1)],['Abdomen','Torso',V3(0,-.3,.95)],['Torso','Neck',V3(0,-.55,.85)],['Neck','Head',V3(0,-.85,.5)],['UpperArmL','LowerArmL',V3(.15,-.8,.55)],['UpperArmR','LowerArmR',V3(-.15,-.8,.55)],['LowerArmL','PalmL',V3(0,-.25,1)],['LowerArmR','PalmR',V3(0,-.25,1)]],
 sit:[['UpperLegL','LowerLegL',V3(.08,-.1,1)],['UpperLegR','LowerLegR',V3(-.08,-.1,1)],['LowerLegL','LowerLegL_end',V3(0,-.05,-1)],['LowerLegR','LowerLegR_end',V3(0,-.05,-1)],['UpperArmL','LowerArmL',V3(0,-1,.15)],['UpperArmR','LowerArmR',V3(0,-1,.15)],['LowerArmL','PalmL',V3(0,-.55,.85)],['LowerArmR','PalmR',V3(0,-.55,.85)]],
 dua:[['UpperLegL','LowerLegL',V3(.08,-.1,1)],['UpperLegR','LowerLegR',V3(-.08,-.1,1)],['LowerLegL','LowerLegL_end',V3(0,-.05,-1)],['LowerLegR','LowerLegR_end',V3(0,-.05,-1)],['UpperArmL','LowerArmL',V3(0,-1,.4)],['UpperArmR','LowerArmR',V3(0,-1,.4)],['LowerArmL','PalmL',V3(-.1,.7,.7)],['LowerArmR','PalmR',V3(.1,.7,.7)]],
 read:[['UpperLegL','LowerLegL',V3(.08,-.1,1)],['UpperLegR','LowerLegR',V3(-.08,-.1,1)],['LowerLegL','LowerLegL_end',V3(0,-.05,-1)],['LowerLegR','LowerLegR_end',V3(0,-.05,-1)],['Neck','Head',V3(0,.5,.85)],['UpperArmL','LowerArmL',V3(-.1,-.9,.45)],['UpperArmR','LowerArmR',V3(.1,-.9,.45)],['LowerArmL','PalmL',V3(-.3,.2,.9)],['LowerArmR','PalmR',V3(.3,.2,.9)]],
 wudu:[['Abdomen','Torso',V3(0,.85,.5)],['UpperArmL','LowerArmL',V3(0,-.5,.85)],['UpperArmR','LowerArmR',V3(0,-.5,.85)],['LowerArmL','PalmL',V3(-.4,0,.9)],['LowerArmR','PalmR',V3(.4,0,.9)]],
};
const _a=new T.Vector3(),_b=new T.Vector3(),_qa=new T.Quaternion(),_qb=new T.Quaternion();
function aimBones(root,B,defs,kneel){
  for(const [b,c,dir] of defs){const bone=B[b],ch=B[c];if(!bone||!ch)continue;root.updateMatrixWorld(true);bone.getWorldPosition(_a);ch.getWorldPosition(_b);
    const cur=_b.sub(_a).normalize();const q=new T.Quaternion().setFromUnitVectors(cur,dir);bone.getWorldQuaternion(_qa);_qa.premultiply(q);bone.parent.getWorldQuaternion(_qb);bone.quaternion.copy(_qb.invert().multiply(_qa))}
  root.updateMatrixWorld(true);
  if(kneel)for(const s of ['L','R']){const f=B['Foot'+s],e=B['LowerLeg'+s+'_end'];if(!f||!e)continue;e.getWorldPosition(_a);f.position.copy(f.parent.worldToLocal(_a.clone()));root.updateMatrixWorld(true);
    f.getWorldPosition(_a);B['Foot'+s+'_end'].getWorldPosition(_b);const cur=_b.sub(_a).normalize();const q=new T.Quaternion().setFromUnitVectors(cur,V3(0,-.3,-1));f.getWorldQuaternion(_qa);_qa.premultiply(q);f.parent.getWorldQuaternion(_qb);f.quaternion.copy(_qb.invert().multiply(_qa));root.updateMatrixWorld(true)}
  let mn=1e9;for(const n of ['LowerLegL','LowerLegR','LowerLegL_end','LowerLegR_end','FootL','FootR','FootL_end','FootR_end','Head','PalmL','PalmR'])if(B[n]){B[n].getWorldPosition(_a);mn=Math.min(mn,_a.y)}return -mn+.04}
function setupProto(g,kind,name){
  const scene=g.scene;let sk=null;scene.traverse(o=>{if(o.isSkinnedMesh&&!sk)sk=o});if(!sk)return null;
  const geo=sk.geometry,ca=geo.attributes.color;if(!ca)return null;
  const mid=new Uint8Array(ca.count);for(let i=0;i<ca.count;i++)mid[i]=Math.min(15,Math.floor(ca.getX(i)*16));
  const proto={scene,kind,name,anims:g.animations,names:sk.userData.matNames||['Skin'],geo,mid,variants:[],pose:{},rest:{},acc:{}};
  for(let v=0;v<6;v++)proto.variants.push(variantGeo(proto,v));
  scene.updateMatrixWorld(true);const B={};scene.traverse(o=>{if(o.name)B[o.name]=o});
  for(const n in B)proto.rest[n]={q:B[n].quaternion.clone(),p:B[n].position.clone()};
  // accessory frames (bone-local) computed at rest
  const head=B.Head.getWorldPosition(new T.Vector3()),top=(B.Head_end||B.Head).getWorldPosition(new T.Vector3()),hips=B.Hips.getWorldPosition(new T.Vector3());
  const frame=(bone,pos,sc)=>{const m=new T.Matrix4().compose(pos,new T.Quaternion(),new T.Vector3(sc,sc,sc));return {bone,m:B[bone].matrixWorld.clone().invert().multiply(m)}};
  const hc=head.clone().lerp(top,.5);proto.headR=Math.max(.09,head.distanceTo(top)*.62);
  proto.acc.kufi=frame('Head',new T.Vector3(hc.x,hc.y+proto.headR*.35,hc.z-.005),1);
  proto.acc.hijab=frame('Head',new T.Vector3(hc.x,hc.y,hc.z-.01),1);
  proto.acc.hips=frame('Hips',new T.Vector3(hips.x,0,hips.z),1);
  {const sb=['Torso','Spine2','Spine1','Spine'].find(n=>B[n])||null;if(sb){const c=B[sb].getWorldPosition(new T.Vector3());proto.acc.back=frame(sb,new T.Vector3(c.x,c.y-.02,c.z-.17),1)}}
  proto.hipsY=hips.y;
  // prayer poses, aimed once on a spare copy
  for(const k in POSEDEF){const c=T.SkeletonUtils.clone(scene);const CB={};c.traverse(o=>{if(o.name)CB[o.name]=o});
    const y=aimBones(c,CB,POSEDEF[k],/sujud|sit|dua|read/.test(k));const rec={q:{},p:{},y};
    for(const n in CB){if(!proto.rest[n])continue;if(!CB[n].quaternion.equals(proto.rest[n].q))rec.q[n]=CB[n].quaternion.clone();if(!CB[n].position.equals(proto.rest[n].p))rec.p[n]=CB[n].position.clone()}
    proto.pose[k]=rec}
  return proto}
const ACCMAT={};const AM=c=>ACCMAT[c]||(ACCMAT[c]=new T.MeshLambertMaterial({color:c}));
let kufiG,hijabG,drapeG,abayaG,thobeG,packG,strapG;
function accGeos(){kufiG=new T.SphereGeometry(1,14,6,0,Math.PI*2,0,Math.PI/2);
  hijabG=new T.SphereGeometry(1,16,12,Math.PI*.62,Math.PI*1.76,0,Math.PI*.78);
  drapeG=new T.CylinderGeometry(.15,.27,.32,14,1,true);drapeG.translate(0,-.1,0);
  abayaG=new T.CylinderGeometry(.2,.34,1.3,14);thobeG=new T.CylinderGeometry(.19,.3,1.2,14);
  packG=mergeGeos([new T.BoxGeometry(.3,.4,.15).translate(0,0,-.01),new T.BoxGeometry(.24,.17,.07).translate(0,-.08,-.11),new T.CylinderGeometry(.075,.075,.3,10,1,false,0,Math.PI).rotateZ(Math.PI/2).translate(0,.2,-.01)]);
  strapG=mergeGeos([new T.BoxGeometry(.045,.36,.03).translate(-.1,.0,.27),new T.BoxGeometry(.045,.36,.03).translate(.1,.0,.27)])}
function attach(p,spec,geo,color,local){const bone=p.B[spec.bone];if(!bone)return;const m=new T.Mesh(geo,AM(color));m.matrixAutoUpdate=false;m.matrix.copy(spec.m).multiply(local||new T.Matrix4());bone.add(m);return m}
const loader=()=>new T.GLTFLoader();
function loadAssets(prog){
  const files=[['man','man1'],['man','man2'],['man','man3'],['woman','woman1'],['woman','woman2']].map(([k,n])=>({k,n,u:`assets/${n}.json`})).concat(['sedan','suv','hatchback-sports','van','suv-luxury','taxi'].map(n=>({k:'car',n,u:`assets/car-${n}.json`})));
  let done=0;const tick=()=>{done++;prog(done/files.length)};
  return Promise.all(files.map(f=>new Promise(res=>{try{loader().load(f.u,g=>{try{if(f.k=='car'){const c=setupCar(g);if(c)ASSET.cars.push(c)}else{const p=setupProto(g,f.k,f.n);if(p)(f.k=='man'?ASSET.men:ASSET.women).push(p)}}catch(e){console.warn(e)}tick();res()},undefined,()=>{tick();res()})}catch(e){tick();res()}})))
    .then(()=>{ASSET.ok=ASSET.men.length>0&&ASSET.women.length>0;if(ASSET.ok)accGeos()})}
let _carEnv=null;function carEnv(){if(_carEnv)return _carEnv;const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#9cc0e0');gr.addColorStop(.48,'#eef3f6');gr.addColorStop(.52,'#55554a');gr.addColorStop(1,'#2a2a24');g.fillStyle=gr;g.fillRect(0,0,256,128);
  g.fillStyle='rgba(40,44,40,.8)';for(let x=0;x<256;x+=2){const h=3+Math.abs(Math.sin(x*.09)*6+Math.sin(x*.31)*3);g.fillRect(x,64-h,2,h)}_carEnv=new T.CanvasTexture(c);_carEnv.mapping=T.EquirectangularReflectionMapping;return _carEnv}
function setupCar(g){const geos=[];let mat=null;g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{if(o.isMesh){const gg=o.geometry.clone();gg.applyMatrix4(o.matrixWorld);for(const k of Object.keys(gg.attributes))if(!['position','normal','uv'].includes(k))gg.deleteAttribute(k);if(!gg.index)gg.setIndex([...Array(gg.attributes.position.count).keys()]);geos.push(gg);if(!mat)mat=o.material}});
  if(!geos.length)return null;const geo=T.BufferGeometryUtils.mergeBufferGeometries(geos,false);if(!geo)return null;
  geo.computeBoundingBox();const b=geo.boundingBox,sx=b.max.x-b.min.x,sz=b.max.z-b.min.z;if(sx>sz)geo.rotateY(Math.PI/2);
  geo.computeBoundingBox();const b2=geo.boundingBox,len=b2.max.z-b2.min.z,s=4.5/len;geo.translate(-(b2.min.x+b2.max.x)/2,-b2.min.y,-(b2.min.z+b2.max.z)/2);geo.scale(s*.72,s*.66,s);geo.computeVertexNormals();
  const m=new T.MeshLambertMaterial({map:mat&&mat.map||null,color:mat&&!mat.map?mat.color:0xffffff});if(m.map)m.map.encoding=T.LinearEncoding;
  // a neutral copy of the colour atlas, so each car can be painted a real-world colour (white, black, grey, silver...)
  let neutral=null;try{const im=m.map&&m.map.image;if(im&&im.width){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height);
    for(let i=0;i<d.data.length;i+=4){const r=d.data[i],gg=d.data[i+1],b=d.data[i+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),sat=mx?(mx-mn)/mx:0;const l=.3*r+.59*gg+.11*b;const v=sat>.35&&mx>90?235:l;d.data[i]=d.data[i+1]=d.data[i+2]=v}
    g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.flipY=m.map.flipY;t.magFilter=m.map.magFilter;t.minFilter=m.map.minFilter;t.encoding=T.LinearEncoding;
    // glossy clear-coat look: Phong highlights plus a faint sky reflection
    neutral=new T.MeshPhongMaterial({map:t,specular:'#6d6d6d',shininess:90,envMap:carEnv(),reflectivity:.16,combine:T.MixOperation})}}catch(e){}
  return {geo,mat:m,neutral}}

/* ================= ACTIVITIES ================= */
const ACTS=[];
const act=o=>{ACTS.push(Object.assign({r:1.8,inn:1,f:0,icon:'\u2022'},o));return o};

/* ================= BUILD ================= */
let built=false;
const NPCS=[],CONG=[],LAMPS=[],STAIRSEG=[];
let me,bike;const CAMN={};const LINT={'-1':[],'0':[],'1':[]};
function build(){
const fw=FP.x1-FP.x0,fd=FP.z1-FP.z0;
const tm=(n,f)=>{const t=performance.now();f();if(DBG)console.log('ms '+n+' '+(performance.now()-t).toFixed(0))};
tm('textures',makeTextures);
tm('ground',buildGround);
const edges=[['h',FP.z1,FP.x0,FP.x1,1],['h',FP.z0,FP.x0,FP.x1,-1],['v',FP.x0,FP.z0,FP.z1,-1],['v',FP.x1,FP.z0,FP.z1,1]];
const doorGaps=(o,c,list)=>list.filter(d=>o=='h'?Math.abs(d[1]-c)<.05:Math.abs(d[0]-c)<.05).map(d=>{const m=o=='h'?d[0]:d[1];return [m-d[2]/2,m+d[2]/2,d[3]]}).sort((p,q)=>p[0]-q[0]);
tm('masjid',buildMasjidExterior);

// --- interiors, one group per level ---
const wallI='#efe6d1';
// interior finishes, mapped in world space so tiles and planks keep a real-world size in every room
const FIN=(()=>{const sp=(g,w,h,n,a,d=1.5)=>{for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a})`;g.fillRect(Math.random()*w,Math.random()*h,d,d)}};
  const rep=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;return t};
  const tile=(base,grout,n,vr,gw=2)=>rep(tex(256,256,(g,w,h)=>{const s_=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=(Math.random()-.5)*vr;g.fillStyle=base;g.fillRect(i*s_,j*s_,s_,s_);g.fillStyle=v>0?`rgba(255,255,255,${v})`:`rgba(0,0,0,${-v})`;g.fillRect(i*s_,j*s_,s_,s_)}sp(g,w,h,2600,.045);g.strokeStyle=grout;g.lineWidth=gw;for(let k=0;k<=n;k++){g.beginPath();g.moveTo(k*s_,0);g.lineTo(k*s_,h);g.moveTo(0,k*s_);g.lineTo(w,k*s_);g.stroke()}}));
  const plank=(base,n)=>rep(tex(256,256,(g,w,h)=>{const s_=h/n;for(let j=0;j<n;j++){const off=(j*97)%w;for(const [x0,x1] of [[off-w,off],[off,off+w]]){const v=(Math.random()-.5)*.2;g.fillStyle=base;g.fillRect(x0,j*s_,x1-x0,s_);g.fillStyle=v>0?`rgba(255,220,170,${v})`:`rgba(40,20,0,${-v})`;g.fillRect(x0,j*s_,x1-x0,s_);g.fillStyle='rgba(30,15,5,.5)';g.fillRect(x0,j*s_,1.5,s_)}
    for(let k=0;k<12;k++){g.strokeStyle=`rgba(60,30,10,${.05+Math.random()*.09})`;g.beginPath();const y=j*s_+Math.random()*s_;g.moveTo(0,y);g.bezierCurveTo(w/3,y+3,w*2/3,y-3,w,y);g.stroke()}g.fillStyle='rgba(30,15,5,.45)';g.fillRect(0,j*s_,w,1.2)}}));
  const ctile=base=>rep(tex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);sp(g,w,h,11000,.07,1.2);for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'rgba(255,255,255,.04)':'rgba(0,0,0,.04)';g.fillRect(i*128,j*128,128,128)}g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128)}));
  const conc=rep(tex(256,256,(g,w,h)=>{g.fillStyle='#9d9a93';g.fillRect(0,0,w,h);sp(g,w,h,7000,.05,2);for(let i=0;i<30;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.04})`;g.beginPath();g.arc(Math.random()*w,Math.random()*h,10+Math.random()*30,0,7);g.fill()}}));
  const wallT=rep(tex(256,512,(g,w,h)=>{g.fillStyle='#f1e9d6';g.fillRect(0,0,w,h);sp(g,w,h,9000,.022,1.3);const gr=g.createLinearGradient(0,h*.72,0,h);gr.addColorStop(0,'rgba(120,100,70,0)');gr.addColorStop(1,'rgba(120,100,70,.16)');g.fillStyle=gr;g.fillRect(0,h*.72,w,h*.28);
    for(let i=0;i<26;i++){g.strokeStyle=`rgba(90,80,60,${.03+Math.random()*.05})`;g.beginPath();const x=Math.random()*w,y=h-Math.random()*h*.2;g.moveTo(x,y);g.lineTo(x+10+Math.random()*30,y+(Math.random()-.5)*4);g.stroke()}g.fillStyle='rgba(255,255,255,.06)';g.fillRect(0,0,w,h*.06)}));
  const woodT=rep(tex(128,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.strokeStyle=`rgba(0,0,0,${.05+Math.random()*.16})`;g.lineWidth=.6+Math.random()*1.6;g.beginPath();const x=Math.random()*w;g.moveTo(x,0);g.bezierCurveTo(x+6,h/3,x-6,h*2/3,x+(Math.random()-.5)*8,h);g.stroke()}}));
  const wm=(t,s_)=>worldUVMat(t,1/s_,1/s_,'#b4b1a9');
  const wall=worldUVMat(wallT,1/2.2,1/LV);MC['#efe6d1']=MC['#e4d8bd']=wall;
  for(const c of ['#6b4a33','#5b3b26','#4a3020','#a9865c','#8a6a48'])MC[c]=new T.MeshLambertMaterial({color:c,map:woodT});
  return {slab:wm(tile('#ddd6c7','#b3ac9d',2,.05),1.22),tile:wm(tile('#d9d2c2','#aaa394',2,.07),1.22),wet:wm(tile('#bccbd0','#8c999e',4,.09),1.2),kitchen:wm(tile('#a9624c','#6e3f31',4,.12,3),.8),cafe:wm(plank('#8f6240',6),1.3),class:wm(tile('#d8d1bd','#c3bca8',4,.11,1),1.22),
    office:wm(ctile('#7c8088'),1),lounge:wm(ctile('#5e5370'),1),store:wm(conc,3),hall:wm(tile('#d2c8b1','#b9af97',4,.13,1),1.22),lib:wm(ctile('#8c6f52'),1)}})();
const carpetT=tex(256,168,(g,w,h)=>{g.fillStyle='#1b5644';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.05)';g.fillRect(Math.random()*w,Math.random()*h,2,1)}
  g.fillStyle='#c9a64a';g.fillRect(0,h-7,w,5);g.fillStyle='#8a2f3a';g.fillRect(0,h-2,w,2);
  for(let k=0;k<2;k++){const x0=k*128+12,x1=k*128+116,cx=(x0+x1)/2;g.strokeStyle='#c9a64a';g.lineWidth=3;g.fillStyle='#226a52';
    g.beginPath();g.moveTo(x0,10);g.lineTo(x1,10);g.lineTo(x1,h-52);g.quadraticCurveTo(x1,h-22,cx,h-14);g.quadraticCurveTo(x0,h-22,x0,h-52);g.closePath();g.fill();g.stroke();
    g.strokeStyle='rgba(201,166,74,.55)';g.lineWidth=1.5;g.beginPath();g.moveTo(x0+10,18);g.lineTo(x1-10,18);g.lineTo(x1-10,h-56);g.quadraticCurveTo(x1-10,h-32,cx,h-26);g.quadraticCurveTo(x0+10,h-32,x0+10,h-56);g.closePath();g.stroke();
    g.fillStyle='rgba(201,166,74,.6)';for(let j=0;j<3;j++){g.beginPath();g.arc(cx,48+j*28,5,0,7);g.fill()}}});
const carpet2=tex(64,64,(g,w,h)=>{g.fillStyle='#7a2f3a';g.fillRect(0,0,w,h);g.fillStyle='#c9a64a';g.fillRect(0,0,w,3);g.fillStyle='#8a3b45';for(let x=0;x<w;x+=16)g.fillRect(x,8,8,h-12)});
const kinds={tile:'#d6d0c3',wet:'#b8c8ce',kitchen:'#cfd3d6',cafe:'#9b6c45',class:'#c8c1ae',office:'#a6a294',lounge:'#6b5a7c',store:'#9a958c',hall:'#bdb3a0',lib:'#8c6c4b'};
for(const f of FLOORS){
  const G=FG[f],rooms=ROOMS.filter(r=>r.f==f),doors=rooms.flatMap(r=>r.d);
  // floor slab with openings for stair cores and double-height spaces
  const sh=new T.Shape(FPOLY.map(q=>new T.Vector2(q[0],-q[1])));
  const holes=[];for(const c of CORES)if(f>c.f0&&f<=c.f1)holes.push(crect(c,c.a0,c.aE,c.cLo,c.cHi));if(f==1)holes.push(...VOIDS);
  for(const r of holes){const hp=new T.Path();hp.moveTo(r.x0,-r.z0);hp.lineTo(r.x0,-r.z1);hp.lineTo(r.x1,-r.z1);hp.lineTo(r.x1,-r.z0);hp.lineTo(r.x0,-r.z0);sh.holes.push(hp)}
  const slab=new T.Mesh(new T.ShapeGeometry(sh),FIN.slab);slab.rotation.x=-Math.PI/2;slab.position.y=.01;slab.receiveShadow=true;G.add(slab);
  if(f==1)for(const v of VOIDS){solR(1,{x0:v.x0-.05,x1:v.x1+.05,z0:v.z0-.05,z1:v.z1+.05});
    const rl=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0);const m=box(x1==x0?.08:L,1,z1==z0?.08:L,'#b9a27a',(x0+x1)/2,.5,(z0+z1)/2,G);box(x1==x0?.14:L,.08,z1==z0?.14:L,'#6b4a33',(x0+x1)/2,1.04,(z0+z1)/2,G);return m};
    rl(v.x0,v.z0,v.x1,v.z0);rl(v.x0,v.z1,v.x1,v.z1);rl(v.x0,v.z0,v.x0,v.z1);rl(v.x1,v.z0,v.x1,v.z1);
}
  if(f==1){const gv=VOIDS[0];sol(1,gv.x0,gv.x1,gv.z1,gz(538)+.05)}
  // outer walls inside, with this level's entrances
  for(const [o,c,a,b] of edges){const gaps=doorGaps(o,c,EXTDOORS.filter(d=>d[3]==f));let cur=a;const pcs=[];for(const [g1,g2] of gaps){pcs.push([cur,g1]);cur=g2;const cs=clipSpan(o,c,g1,g2);if(cs){const L=cs[1]-cs[0],m=(cs[0]+cs[1])/2;if(o=='h'){box(L,.85,.3,'#e4d8bd',m,3.625,c,G);LINT[f].push([cs[0],cs[1],c-.2,c+.2])}else{box(.3,.85,L,'#e4d8bd',c,3.625,m,G);LINT[f].push([c-.2,c+.2,cs[0],cs[1]])}}}pcs.push([cur,b]);
    for(const [q1,q2] of pcs){const cs=clipSpan(o,c,q1,q2);if(!cs)continue;const [p1,p2]=cs;const L=p2-p1,m=(p1+p2)/2;if(L<.05)continue;
      if(o=='h'){box(L,4.05,.3,'#e4d8bd',m,2.025,c,G);sol(f,p1,p2,c-.2,c+.2)}else{box(.3,4.05,L,'#e4d8bd',c,2.025,m,G);sol(f,c-.2,c+.2,p1,p2)}}}
  for(const k of ['w','e']){const [a,b]=CHP[k];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[0]-a[0],b[1]-a[1]);const m=new T.Mesh(BG,M('#e4d8bd'));m.scale.set(.3,4.05,L);m.rotation.y=ang;m.position.set((a[0]+b[0])/2,2.025,(a[1]+b[1])/2);G.add(m);obs((a[0]+b[0])/2,(a[1]+b[1])/2,ang,L/2,.2,OBSI[f])}
  if(f==0){const W=GEO.bldx[0],dz=9.7,hw=1.6;
    const sh=new T.Shape(W.map(q=>new T.Vector2(q[0],-q[1])));const fl=new T.Mesh(new T.ShapeGeometry(sh),FIN.tile);fl.rotation.x=-Math.PI/2;fl.position.y=.015;G.add(fl);
    const ch=new T.Shape(W.map(q=>new T.Vector2(q[0],q[1])));const cg=new T.ShapeGeometry(ch);cg.rotateX(Math.PI/2);const cm=new T.Mesh(cg,M('#f2f0ea'));cm.position.y=LV-.3;G.add(cm);
    const seg=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az);if(L<.05)return;const a=Math.atan2(bx-ax,bz-az),m=new T.Mesh(BG,M('#efe6d1'));m.scale.set(.3,4.05,L);m.rotation.y=a;m.position.set((ax+bx)/2,2.025,(az+bz)/2);G.add(m);obs((ax+bx)/2,(az+bz)/2,a,L/2,.18,OBSI[0])};
    for(let i=0;i<W.length;i++){const a=W[i],b=W[(i+1)%W.length];if(Math.abs(a[0]-FP.x1)<.15&&Math.abs(b[0]-FP.x1)<.15)continue;
      if(Math.abs(a[0]-b[0])<.3&&a[0]>28){const z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);seg(a[0]-.15,z0,a[0]-.15,dz-hw);seg(a[0]-.15,dz+hw,a[0]-.15,z1);box(.3,.85,hw*2,'#efe6d1',a[0]-.15,3.625,dz,G);LINT[0].push([a[0]-.3,a[0],dz-hw,dz+hw])}else seg(a[0],a[1],b[0],b[1])}}
  for(const r of rooms){
    const w=r.x1-r.x0,d=r.z1-r.z0,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;
    let mat;
    if(r.k=='carpet'||r.k=='carpet2'){const t=(r.k=='carpet'?carpetT:carpet2).clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;if(r.k=='carpet')t.repeat.set(w/1.9,d/1.25);else t.repeat.set(w/2,d/1.3);mat=new T.MeshLambertMaterial({map:t})}
    else if(r.k=='gym')mat=new T.MeshLambertMaterial({map:tex(600,320,(g,W,Hh)=>{g.fillStyle='#c98f53';g.fillRect(0,0,W,Hh);g.strokeStyle='rgba(120,70,30,.35)';for(let y=0;y<Hh;y+=6){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
      g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(14,14,W-28,Hh-28);g.beginPath();g.moveTo(W/2,14);g.lineTo(W/2,Hh-14);g.stroke();g.beginPath();g.arc(W/2,Hh/2,36,0,7);g.stroke();
      g.fillStyle='rgba(47,102,86,.6)';g.fillRect(14,Hh/2-48,96,96);g.fillRect(W-110,Hh/2-48,96,96);g.strokeRect(14,Hh/2-48,96,96);g.strokeRect(W-110,Hh/2-48,96,96)})});
    else mat=FIN[r.k]||M(kinds[r.k]||'#ccc');
    const cr=clipRect(r.x0,r.x1,r.z0,r.z1);if(!cr)continue;
    if(cr.length==4&&cr.every(q=>[r.x0,r.x1].includes(q[0])&&[r.z0,r.z1].includes(q[1]))){const fl=new T.Mesh(new T.PlaneGeometry(w,d),mat);fl.rotation.x=-Math.PI/2;fl.position.set(cx,.02,cz);G.add(fl)}
    else{const g=new T.ShapeGeometry(new T.Shape(cr.map(q=>new T.Vector2(q[0],-q[1]))));const uv=g.attributes.uv,pa=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(pa.getX(i)-r.x0)/w,(pa.getY(i)+r.z1)/d);g.rotateX(-Math.PI/2);const fl=new T.Mesh(g,mat);fl.position.y=.02;G.add(fl)}
    const E=[['h',r.z0,r.x0,r.x1],['h',r.z1,r.x0,r.x1],['v',r.x0,r.z0,r.z1],['v',r.x1,r.z0,r.z1]];
    const wh=r.n=='Gym'?LV+1:4.05;
    for(const [o,c,a,b] of E){if(r.n=='Balcony'&&o=='h'&&c==r.z1)continue;
      const gaps=doors.filter(dd=>o=='h'?Math.abs(dd.z-c)<.05&&dd.x>a&&dd.x<b:Math.abs(dd.x-c)<.05&&dd.z>a&&dd.z<b).map(dd=>[(o=='h'?dd.x:dd.z)-dd.w/2,(o=='h'?dd.x:dd.z)+dd.w/2,dd.lock]).sort((p,q)=>p[0]-q[0]);
      let cur=a;const pcs=[];for(const [g1,g2,lk] of gaps){pcs.push([cur,g1]);if(lk)pcs.push([g1,g2,1]);else{const cs=clipSpan(o,c,g1,g2);if(cs){const L=cs[1]-cs[0],m=(cs[0]+cs[1])/2,lh=wh-2.75;if(o=='h'){box(L,lh,.3,wallI,m,2.75+lh/2,c,G);LINT[f].push([cs[0],cs[1],c-.15,c+.15])}else{box(.3,lh,L,wallI,c,2.75+lh/2,m,G);LINT[f].push([c-.15,c+.15,cs[0],cs[1]])}if(o=='h')box(L+.2,.08,.34,'#2f6656',m,2.75,c,G);else box(.34,.08,L+.2,'#2f6656',c,2.75,m,G)}}cur=g2}pcs.push([cur,b]);
      for(const [q1,q2,lk] of pcs){const cs=clipSpan(o,c,q1,q2);if(!cs)continue;const [p1,p2]=cs;if(p2-p1<.05)continue;const L=p2-p1,m=(p1+p2)/2;const col=lk?'#6b4a33':wallI,h=lk?2.6:wh;
        if(o=='h'){box(L,h,lk?.12:.3,col,m,h/2,c,G);if(!lk)box(L,.3,.32,'#2f6656',m,.15,c,G);sol(f,p1,p2,c-.15,c+.15)}
        else{box(lk?.12:.3,h,L,col,c,h/2,m,G);if(!lk)box(.32,.3,L,'#2f6656',c,.15,m,G);sol(f,c-.15,c+.15,p1,p2)}
        if(lk&&r.d.some(dd=>Math.abs((o=='h'?dd.x:dd.z)-m)<.05)){const l=label(/restroom|wudu/.test(r.n)?r.n.replace(' & wudu',''):/Qur'an class/.test(r.n)?"Sisters' class in session":'Staff only','#6b4a33','#fff',.5);l.position.set(o=='h'?m:c,2.9,o=='h'?c:m);G.add(l)}}
    }
  }
}
// --- ceilings: tiled drop ceiling with light panels at 4.1 m, above the interior follow camera ---
{const ct=tex(128,128,(g,w,h)=>{g.fillStyle='#f2f0ea';g.fillRect(0,0,w,h);for(let i=0;i<700;i++){g.fillStyle=`rgba(110,105,95,${(Math.random()*.14).toFixed(3)})`;g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}g.strokeStyle='#c9c6be';g.lineWidth=3;for(let k=0;k<=2;k++){g.beginPath();g.moveTo(k*64,0);g.lineTo(k*64,h);g.stroke();g.beginPath();g.moveTo(0,k*64);g.lineTo(w,k*64);g.stroke()}});
  ct.wrapS=ct.wrapT=T.RepeatWrapping;ct.repeat.set(1/1.2,1/1.2);
  const cm=new T.MeshLambertMaterial({map:ct,emissive:'#5a5750'}),panelM=new T.MeshBasicMaterial({color:'#fffaf0'}),pg=new T.PlaneGeometry(1.15,.56);pg.rotateX(Math.PI/2);
  const CH=LV-.3,HIGH=2*LV-.3,inR=(x,z,r,m=0)=>x>r.x0-m&&x<r.x1+m&&z>r.z0-m&&z<r.z1+m;
  for(const f of FLOORS){const sh=new T.Shape(FPOLY.map(q=>new T.Vector2(q[0],q[1])));const holes=[];
    for(const c of CORES)if(f>=c.f0&&f<c.f1)holes.push(crect(c,c.a0,c.aE,c.cLo,c.cHi));
    if(f>=0)holes.push(...VOIDS);
    for(const r of holes){const hp=new T.Path();hp.moveTo(r.x0,r.z0);hp.lineTo(r.x1,r.z0);hp.lineTo(r.x1,r.z1);hp.lineTo(r.x0,r.z1);hp.lineTo(r.x0,r.z0);sh.holes.push(hp)}
    const g=new T.ShapeGeometry(sh);g.rotateX(Math.PI/2);const m=new T.Mesh(g,cm);m.position.y=CH;FG[f].add(m);
    const pts=[];for(let x=FP.x0+1.5;x<FP.x1-1;x+=3.3)for(let z=FP.z0+1.5;z<FP.z1-1;z+=3.3)if(inFP(x,z)&&uCh(x,z)>CHW+1&&uCh(x,z)<CHE-1&&!holes.some(r=>inR(x,z,r,.8))&&!CORES.some(c=>inR(x,z,crect(c,c.a0,c.aE,c.cLo,c.cHi),.8)))pts.push([x,z]);
    const im=new T.InstancedMesh(pg,panelM,pts.length);const mm=new T.Matrix4();pts.forEach(([x,z],i)=>{mm.makeTranslation(x,CH-.012,z);im.setMatrixAt(i,mm)});FG[f].add(im)}
  // double-height spaces: a high ceiling and a fascia where the upper floor stops
  for(const v of VOIDS){const w=v.x1-v.x0,d=v.z1-v.z0,g=new T.PlaneGeometry(w,d);g.rotateX(Math.PI/2);const m=new T.Mesh(g,cm);m.position.set((v.x0+v.x1)/2,HIGH,(v.z0+v.z1)/2);FG[0].add(m);
    const fh=LV+.03-CH,fy=CH+fh/2;box(w,fh,.2,wallI,(v.x0+v.x1)/2,fy,v.z0,FG[0]);box(w,fh,.2,wallI,(v.x0+v.x1)/2,fy,v.z1,FG[0]);box(.2,fh,d,wallI,v.x0,fy,(v.z0+v.z1)/2,FG[0]);box(.2,fh,d,wallI,v.x1,fy,(v.z0+v.z1)/2,FG[0]);
    for(let x=v.x0+2;x<v.x1-1;x+=4)for(let z=v.z0+2;z<v.z1-1;z+=4){const pl=new T.Mesh(new T.CylinderGeometry(.35,.22,.25,12),panelM);pl.position.set(x,HIGH-1.4,z);FG[0].add(pl);box(.02,1.15,.02,'#333',x,HIGH-.6,z,FG[0])}}
}
// --- stairwell shafts: with the floor above hidden, the hole in the ceiling over each stair needs its own inward-facing walls and a cap
{const sm=new T.MeshLambertMaterial({color:'#ddd3bd',emissive:'#4d483f'}),cm2=new T.MeshLambertMaterial({color:'#efece6',emissive:'#55524b'});
  for(const c of CORES)for(let f=c.f0;f<c.f1;f++){const r=crect(c,c.a0,c.aE,c.cLo,c.cHi),o=.03,y0=LV-.3,y1=(c.f1-f)*LV+LV-.3,h=y1-y0,ym=(y0+y1)/2;
    const pl=(w,x,z,a)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),sm);m.position.set(x,ym,z);m.rotation.y=a;FG[f].add(m)};
    pl(r.z1-r.z0+2*o,r.x0-o,(r.z0+r.z1)/2,Math.PI/2);pl(r.z1-r.z0+2*o,r.x1+o,(r.z0+r.z1)/2,-Math.PI/2);pl(r.x1-r.x0+2*o,(r.x0+r.x1)/2,r.z0-o,0);pl(r.x1-r.x0+2*o,(r.x0+r.x1)/2,r.z1+o,Math.PI);
    const cg=new T.PlaneGeometry(r.x1-r.x0+2*o,r.z1-r.z0+2*o);cg.rotateX(Math.PI/2);const cap=new T.Mesh(cg,cm2);cap.position.set((r.x0+r.x1)/2,y1+.02,(r.z0+r.z1)/2);FG[f].add(cap)}}
// --- stair cores ---
for(const c of CORES){
  const mid=(c.s1[1]+c.s2[0])/2;
  const wallsFor=k=>{const ax=c.ax;
    const side=(cross)=>ax=='x'?[c.a0,c.aE,cross-.12,cross+.12]:[cross-.12,cross+.12,c.a0,c.aE];
    const end=ax=='x'?[c.aE,c.aE+.25,c.cLo-.12,c.cHi+.12]:[c.cLo-.12,c.cHi+.12,c.aE,c.aE+.25];
    const rail=ax=='x'?[c.a0,c.a0+c.rl,mid-.06,mid+.06]:[mid-.06,mid+.06,c.a0,c.a0+c.rl];
    for(const r of [side(c.cLo-.12),side(c.cHi+.12),end,rail])sol(k,r[0],r[1],r[2],r[3])};
  wallsFor('stair');
  for(let f=c.f0;f<=c.f1;f++){const G=FG[f];wallsFor(f);
    solR(f,crect(c,c.a0+c.rl,c.aE,c.cLo,c.cHi));
    if(f==c.f1)solR(f,crect(c,c.a0,c.a0+c.rl,c.s1[0],c.s1[1]));
    if(f==c.f0)solR(f,crect(c,c.a0,c.a0+c.rl,c.s2[0],c.s2[1]));
    // walls of the core on this level
    const wl=(a0,a1,b0,b1,h,col)=>{const r=crect(c,a0,a1,b0,b1);box(r.x1-r.x0,h,r.z1-r.z0,col,(r.x0+r.x1)/2,h/2,(r.z0+r.z1)/2,G)};
    wl(c.a0,c.aE,c.cLo-.24,c.cLo,3.4,'#e4d8bd');wl(c.a0,c.aE,c.cHi,c.cHi+.24,3.4,'#e4d8bd');wl(c.aE,c.aE+.25,c.cLo-.24,c.cHi+.24,3.4,'#e4d8bd');
    const lab=label(c.n+(f<c.f1?' \u25B2':'')+(f>c.f0?' \u25BC':''),'#2f6656','#fff',.6);const lp=crect(c,c.a0-.6,c.a0-.6,mid,mid);lp.x0;lab.position.set(c.ax=='x'?c.a0-.4:mid,2.9,c.ax=='x'?mid:c.a0-.4);G.add(lab);
    if(f<c.f1){const base=f*LV,hv=LV/2,len=Math.hypot(c.rl,hv),ang=Math.atan2(hv,c.rl);
      const ramp=(b0,b1,up)=>{const r=crect(c,c.a0,c.a0+c.rl,b0,b1);const w=b1-b0;const m=new T.Mesh(BG,M('#b9b2a4'));
        if(c.ax=='x'){m.scale.set(len,.22,w);m.rotation.z=up?ang:-ang}else{m.scale.set(w,.22,len);m.rotation.x=up?-ang:ang}
        m.position.set((r.x0+r.x1)/2,(up?hv/2:hv*1.5)-.1,(r.z0+r.z1)/2);G.add(m);
        for(let i=0;i<8;i++){const t=(i+.5)/8,a=c.a0+t*c.rl,yy=up?t*hv:hv+(1-t)*hv;const s=crect(c,a-.04,a+.04,b0,b1);box(s.x1-s.x0+.001,.03,s.z1-s.z0+.001,'#8a8378',(s.x0+s.x1)/2,yy+.02,(s.z0+s.z1)/2,G)}};
      ramp(c.s1[0],c.s1[1],true);ramp(c.s2[0],c.s2[1],false);
      const ld=crect(c,c.a0+c.rl,c.aE,c.cLo,c.cHi);box(ld.x1-ld.x0,.25,ld.z1-ld.z0,'#b9b2a4',(ld.x0+ld.x1)/2,hv-.12,(ld.z0+ld.z1)/2,G);
      const rr=crect(c,c.a0,c.a0+c.rl,mid-.05,mid+.05);box(rr.x1-rr.x0,1,rr.z1-rr.z0,'#6b4a33',(rr.x0+rr.x1)/2,hv+.5,(rr.z0+rr.z1)/2,G);
      // walkable surfaces in world space
      const A0=c.a0,RL=c.rl,ax=c.ax,u=(x,z)=>ax=='x'?x:z;
      STAIRSEG.push(Object.assign(crect(c,c.a0,c.a0+c.rl,c.s1[0],c.s1[1]),{y:(x,z)=>base+clamp((u(x,z)-A0)/RL,0,1)*hv}));
      STAIRSEG.push(Object.assign(crect(c,c.a0,c.a0+c.rl,c.s2[0],c.s2[1]),{y:(x,z)=>base+hv+clamp((A0+RL-u(x,z))/RL,0,1)*hv}));
      STAIRSEG.push(Object.assign(crect(c,c.a0+c.rl-.05,c.aE,c.cLo,c.cHi),{y:()=>base+hv}))}
    else{const hr=crect(c,c.a0,c.a0+c.rl,c.s1[0],c.s1[1]);box(c.ax=='x'?.08:hr.x1-hr.x0,1,c.ax=='x'?hr.z1-hr.z0:.08,'#6b4a33',c.ax=='x'?c.a0+.05:(hr.x0+hr.x1)/2,.5,c.ax=='x'?(hr.z0+hr.z1)/2:c.a0+.05,G)}
  }
}
for(const f of FLOORS)CAMN[f]=SOL[f].length;
furnish();
for(const f of FLOORS)for(const [x,z] of ELEV[f]){const G=FG[f];box(.15,2.6,2.2,'#9aa4ad',x,1.3,z,G);box(.17,2.3,.05,'#333',x,1.2,z,G);const l=label('Elevator','#4b6a8a','#fff',.6);l.position.set(x,2.9,z);G.add(l)}

// --- outdoors, from the county GIS ---
tm('lots',buildLots);tm('fences',buildFences);tm('road',buildRoad);tm('trees',buildTrees);tm('creek',buildCreek);tm('pavilion',buildPavilion);tm('play',buildPlayground);tm('houses',buildHouses);tm('flush',()=>flushBat(world));
tm('cars',buildCars);
// bike
bike=new T.Group();for(const z of [-.55,.55]){const w=new T.Mesh(new T.TorusGeometry(.36,.05,6,14),M('#111'));w.rotation.y=Math.PI/2;w.position.set(0,.4,z);bike.add(w)}
box(.08,.08,1.1,'#d23a2a',0,.75,0,bike);box(.08,.5,.08,'#d23a2a',0,.6,-.35,bike);box(.5,.06,.06,'#222',0,1,.45,bike);box(.22,.08,.35,'#222',0,.92,-.35,bike);
bike.position.set(30.5,terr(30.5,1.4),1.4);world.add(bike);
const bkl=label('Your bike','#d23a2a','#fff',.6);bkl.position.y=1.9;bike.add(bkl);bike.userData.l=bkl;

me=makePerson({proto:0,shirt:'#34506e',pants:'#2e3a52',skin:'#a97c50',kufi:'#f4f1e8',thobe:0,shadow:1,pack:'#b8432f'});S.add(me.g);
me.cup=new T.Group();box(.09,.13,.09,'#fff',0,0,0,me.cup);box(.1,.03,.1,'#6b4a33',0,.06,0,me.cup);me.cup.visible=false;
if(me.B&&me.B.PalmR){const s=me.B.PalmR.getWorldScale(new T.Vector3());me.cup.scale.set(1/s.x,1/s.y,1/s.z);me.B.PalmR.add(me.cup)}else S.add(me.cup);
tm('people',()=>{people();congregation()});tm('fauna',buildFauna);tm('extras',buildExtras);
for(const f of FLOORS){const L=[];FG[f].traverse(o=>{if(o.isSprite)L.push(o)});FG[f].userData.labels=L}
tm('sky',buildSky);lighting();tm('satellite',renderSatellite);
built=true;
}
/* ================= FURNITURE + ACTIVITIES ================= */
const shoeC=['#222','#eee','#7a3','#a33','#36c','#555','#c96','#fff'];
function furnish(){
 const fb=(f,w,h,d,c,x,y,z,s=1)=>{const m=box(w,h,d,c,x,y,z,FG[f]);if(s)solC(f,x,z,w/2,d/2);return m};
 const racks=(f,x,z,len,alongX)=>{fb(f,alongX?len:.7,1.6,alongX?.7:len,'#7a4f2e',x,.8,z);const n=Math.floor(len/.7);for(let i=0;i<n*2;i++){const k=i%n,up=i>=n;const o=-len/2+.35+k*.7;box(.45,.22,.3,shoeC[i%8],alongX?x+o:x,up?1.15:.5,alongX?z:z+o,FG[f])}};
 const shoeAct=(f,x,z,name,hide)=>act({f,x,z,name,verb:()=>st.shoes?'take off your shoes':'put your shoes on',fn:shoes,icon:'S',hide});
 /* ---------- MAIN LEVEL ---------- */
 // lobby: shoe racks either side of the main entrance, front desk, sadaqah box, flyers
 racks(0,20,-16.2,4.2,true);racks(0,23.1,-5.85,2,true);
 const rl=label('Shoe racks','#7a4f2e','#fff',.55);rl.position.set(20,2.4,-16);FG[0].add(rl);
 shoeAct(0,20,-15.1,'Shoe racks (main entrance)');shoeAct(0,23.1,-7,'Shoe racks (main entrance)',1);
 // front desk: straight ahead of the main doors, under the double-height lobby, with a hanging sign
 const [dx,dz]=FD;
 fb(0,.9,1.1,4.6,'#4a3020',dx,.55,dz);box(.93,.12,4.63,'#2f6656',dx,.82,dz,FG[0]);box(1.15,.06,4.85,'#ece4d0',dx+.1,1.13,dz,FG[0]);
 for(const s_ of [-1,1]){fb(0,1.7,1.1,.5,'#4a3020',dx-.65,.55,dz+s_*2.55);box(1.72,.05,.52,'#ece4d0',dx-.65,1.11,dz+s_*2.55,FG[0])}
 for(const s_ of [-.9,.9]){box(.03,.26,.42,'#2a2d30',dx-.3,1.42,dz+s_,FG[0]);box(.04,.16,.04,'#555',dx-.32,1.21,dz+s_,FG[0])}box(.2,.05,.3,'#222',dx-.1,1.17,dz,FG[0]);
 {const v=new T.Mesh(new T.CylinderGeometry(.09,.07,.28,10),M('#d8d2c4'));v.position.set(dx+.25,1.3,dz+1.8);FG[0].add(v);for(let i=0;i<5;i++){const fl=new T.Mesh(new T.SphereGeometry(.07,6,4),M(['#e85b8a','#f5c518','#fff'][i%3]));fl.position.set(dx+.25+Math.cos(i)*.08,1.5+(i%2)*.06,dz+1.8+Math.sin(i)*.08);FG[0].add(fl)}}
 {const sg=new T.Mesh(new T.PlaneGeometry(4,.9),new T.MeshBasicMaterial({side:T.DoubleSide,map:tex(640,144,(g,w,h)=>{g.fillStyle='#1d4a3a';g.fillRect(0,0,w,h);g.strokeStyle='#c9a64a';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#fff';g.font='800 54px Archivo';g.textAlign='center';g.fillText('FRONT DESK',w/2,72);g.fillStyle='#c9a64a';g.font='600 28px Archivo';g.fillText('Welcome · Assalamu alaikum',w/2,116)})}));
  sg.rotation.y=Math.PI/2;sg.position.set(dx+.02,4.7,dz);FG[0].add(sg);const sb=sg.clone();sb.rotation.y=-Math.PI/2;sb.position.x=dx-.02;FG[0].add(sb);box(.03,.94,4.04,'#1d4a3a',dx,4.7,dz,FG[0]);for(const s_ of [-1.8,1.8])box(.02,3.4,.02,'#333',dx,6.85,dz+s_,FG[0])}
 act({x:dx+1.1,z:dz-.9,r:1.3,name:'Visitor sign-in',verb:()=>'sign the visitor book',fn:()=>{st.signed=1;say([['','You sign the tablet: name, time in, "here for Jumu’ah and Qahwa." A badge sticker prints with a cheerful buzz.']])},icon:'i'});
 act({x:dx+1.1,z:dz+.9,r:1.3,name:'Volunteer sign-up',verb:()=>'sign up to volunteer',fn:()=>say([['Br. Idris',pick(['Parking duty on Friday? You’d be a hero. Orange vest is in the closet.','Saturday food pantry, nine to noon. Bring a friend.','We need ushers for Eid prayer. Smile, point, repeat.'])],['','Your name goes on the clipboard. Hasanat incoming.']]),icon:'+'});
 // entrance rug, vending machine and a giving kiosk along the old-entrance corridor
 {const rug=new T.Mesh(new T.PlaneGeometry(3.2,6.6),new T.MeshLambertMaterial({map:tex(64,128,(g,w,h)=>{g.fillStyle='#2b2b2b';g.fillRect(0,0,w,h);g.strokeStyle='#7a2f3a';g.lineWidth=4;g.strokeRect(5,5,w-10,h-10)})}));rug.rotation.x=-Math.PI/2;rug.position.set(22.3,.03,-10.8);FG[0].add(rug)}
 fb(0,.85,1.9,1,'#9e1b1b',23.75,.95,-2.4);box(.02,1.1,.7,'#1a1a1a',23.31,1.2,-2.45,FG[0]);box(.02,.3,.7,'#e8e8e8',23.31,1.85,-2.4,FG[0]);
 act({x:22.8,z:-2.4,r:1.3,name:'Vending machine',verb:()=>'buy a drink ($1)',fn:()=>{if(st.money<1)return say([['','Out of cash. The machine hums at you, unbothered.']]);st.money--;st.cup='Cold water';say([['','Clunk. A bottle of water rolls out. Ice cold, Alhamdulillah.']])},icon:'$'});
 fb(0,.4,1.4,.7,'#2f6656',23.9,.7,1.2);box(.02,.6,.5,'#123',23.69,1.15,1.2,FG[0]);
 act({x:23,z:1.2,r:1.2,name:'Giving kiosk',verb:()=>'tap $1 for the building fund',fn:()=>{if(st.money<1)return say([['','No money left. You tap the screen anyway and read the progress bar: the new parking lot is 64% funded.']]);st.money--;st.sadaqah=(st.sadaqah||0)+1;say([['','Tap. "JazakAllahu khayran!" flashes on screen. The building fund bar ticks up a pixel.']])},icon:'$'});
 fb(0,.7,1,.7,'#2f6656',19.2,.5,-6.3);act({x:19.2,z:-7.3,name:'Sadaqah box',verb:()=>'give $1 in sadaqah',fn:()=>{if(st.money<1)return say([['','Your pockets are empty. The intention counts too.']]);st.money--;st.sadaqah=(st.sadaqah||0)+1;say([['','You slip a dollar into the sadaqah box. Sadaqah keeps the doors open.']])},icon:'$'});
 box(.05,1.6,2.6,'#7a6a50',FP.x1-.2,1.9,-5.5,FG[0]);for(let i=0;i<5;i++)box(.06,.5,.4,['#f5c518','#fff','#4aa3ff','#e85bd8','#5fbf5f'][i],FP.x1-.25,1.6+(i%2)*.6,-6.5+i*.5,FG[0]);
 act({x:FP.x1-1.1,z:-5.5,name:'Bulletin board',verb:()=>'read the flyers',fn:flyers,icon:'i'});
 fb(0,.9,.9,.9,'#3a6ea5',dx-1.4,.45,dz-3.6);act({x:dx-1.4,z:dz-2.5,name:'Lost and found',verb:()=>'dig through lost and found',fn:()=>say([['',pick(['One small sock with dinosaurs on it.','A kufi, a water bottle and somebody\u2019s calculator.','A pink scarf, folded neatly with a note: "Found in gym."','Three umbrellas. It hasn\u2019t rained in a week.','A Hot Wheels car. You leave it for its owner.'])]]),icon:'?'});
 fb(0,.5,1,.6,'#b0b8bf',13.2,.5,-13.6);act({x:13.6,z:-12.8,name:'Water fountain',verb:()=>'drink some water',fn:()=>say([['','Cold and refreshing. Bismillah.']]),icon:'~',hide:1});
 // main prayer hall: the big open room. Mihrab centred on the qibla wall (+z, toward Makkah), minbar to its right,
 // a wood wainscot and a geometric frieze along the qibla wall, Qur'an shelves on the side walls, chairs for elders, pendant rings
 const mpa=RM('Main prayer hall');const mx=mpa.cx,qz=mpa.z1;
 {const fr=tex(512,64,(g,w,h)=>{g.fillStyle='#1d4a3a';g.fillRect(0,0,w,h);g.strokeStyle='#c9a64a';g.lineWidth=2;for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x,32);g.lineTo(x+16,8);g.lineTo(x+32,32);g.lineTo(x+16,56);g.closePath();g.stroke();g.beginPath();g.arc(x+16,32,6,0,7);g.stroke()}g.fillStyle='#c9a64a';g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3)});fr.wrapS=T.RepeatWrapping;fr.repeat.set(mpa.w/4,1);
  const fz=new T.Mesh(new T.PlaneGeometry(mpa.w-.4,.55),new T.MeshLambertMaterial({map:fr}));fz.rotation.y=Math.PI;fz.position.set(mx,3.05,qz-.17);FG[0].add(fz)}
 box(mpa.w-.4,1.1,.06,'#6b4a33',mx,.55,qz-.17,FG[0]);box(mpa.w-.4,.06,.1,'#c9a64a',mx,1.12,qz-.18,FG[0]);
 box(3.6,3.9,.34,'#d8c49a',mx,1.95,qz-.2,FG[0]);box(2.5,2.9,.36,'#1d4a3a',mx,1.45,qz-.22,FG[0]);
 {const arc=new T.Mesh(new T.CylinderGeometry(1.25,1.25,.37,24,1,false,0,Math.PI),M('#1d4a3a'));arc.rotation.set(Math.PI/2,0,Math.PI/2);arc.position.set(mx,2.9,qz-.22);FG[0].add(arc);
  const rim=new T.Mesh(new T.TorusGeometry(1.32,.07,6,28,Math.PI),M('#c9a64a'));rim.position.set(mx,2.9,qz-.4);FG[0].add(rim);
  for(const sx of [-1,1])box(.14,2.9,.1,'#c9a64a',mx+sx*1.32,1.45,qz-.4,FG[0])}
 const mbx=mx-2.9;for(let i=0;i<6;i++)box(1,.3+i*.3,1,'#6b4a33',mbx,(.3+i*.3)/2,qz-.6-i*.32,FG[0]);
 box(.06,1,2.2,'#c9a64a',mbx-.52,1.7,qz-1.4,FG[0]);box(.06,1,2.2,'#c9a64a',mbx+.52,1.7,qz-1.4,FG[0]);box(1.1,.6,.9,'#5b3b26',mbx,2.1,qz-2.3,FG[0]);solC(0,mbx,qz-1.4,.6,1.2);
 // prayer-times board and two speakers
 {const pt=new T.Mesh(new T.PlaneGeometry(2.4,1.3),new T.MeshBasicMaterial({map:tex(480,260,(g,w,h)=>{g.fillStyle='#0d1a16';g.fillRect(0,0,w,h);g.fillStyle='#c9a64a';g.font='700 26px Archivo';g.fillText('PRAYER TIMES',20,38);g.font='600 24px Archivo';
   [['Fajr','6:05'],['Dhuhr','12:15'],['Asr','3:05'],['Maghrib','4:57'],['Isha','6:30'],["Jumu'ah","11:00 · 12:30 · 2:00"]].forEach(([a,b],k)=>{g.fillStyle='#e8e2d0';g.fillText(a,20,78+k*31);g.fillStyle='#7fe0b0';g.fillText(b,170,78+k*31)})})}));
  pt.rotation.y=Math.PI;pt.position.set(mx+5.2,2.2,qz-.2);FG[0].add(pt);act({x:mx+5.2,z:qz-1.4,r:1.6,name:'Prayer times board',verb:()=>'check the prayer times',fn:()=>say([['','Fajr 6:05, Dhuhr 12:15, Asr 3:05, Maghrib 4:57, Isha 6:30. Three Jumu\u2019ah shifts on Fridays: 11, 12:30 and 2.']]),icon:'i'})}
 for(const sx of [-1,1])box(.4,.6,.3,'#2a2a2a',mx+sx*9,3.2,qz-.3,FG[0]);
 // shelves of mushaf along both side walls
 for(const [x,sgn] of [[mpa.x0+.35,1],[mpa.x1-.35,-1]])for(const zc of [mpa.cz-3,mpa.cz+3]){fb(0,.5,1.8,3,'#5b3b26',x,.9,zc);for(let i=0;i<12;i++)box(.22,.32,.2,['#1d4a3a','#7a2f3a','#2b3a5a','#6b4a33'][i%4],x+sgn*.05,.55+(i%3)*.5,zc-1.2+(i>>2)*.8,FG[0])}
 act({x:mpa.x0+1.4,z:mpa.cz+3,name:'Qur\u2019an shelf',verb:()=>'sit and read Qur\u2019an',fn:()=>sitRead('You open to Surah Al-Kahf. It\u2019s Friday, after all. You read until the words settle your heart.'),icon:'Q'});
 // chairs for elders along the back, a low movable barrier for the sisters' section on Jumu'ah
 for(let i=0;i<10;i++)fb(0,.55,.9,.55,'#8a8a8a',mpa.x0+2+i*.75,.45,mpa.z0+.5);
 for(let i=0;i<7;i++){const x=mpa.x0+2.5+i*((mpa.w-5)/6);fb(0,3.4,1.05,.08,new T.MeshLambertMaterial({color:'#8a6a48'}),x,.52,mpa.z0+4.5);box(3.4,.05,.12,'#c9a64a',x,1.06,mpa.z0+4.5,FG[0])}
 // pendant rings
 for(let i=0;i<3;i++){const x=mpa.x0+mpa.w*(i+1)/4;const ring=new T.Mesh(new T.TorusGeometry(1.1,.06,6,28),new T.MeshBasicMaterial({color:'#fff2cf'}));ring.rotation.x=Math.PI/2;ring.position.set(x,3.35,mpa.cz+1);FG[0].add(ring);
   const brass=new T.Mesh(new T.TorusGeometry(1.16,.03,4,28),M('#b08a3a'));brass.rotation.x=Math.PI/2;brass.position.set(x,3.38,mpa.cz+1);FG[0].add(brass);for(let k=0;k<3;k++){const a=k*2.09;box(.015,5.1,.015,'#333',x+Math.cos(a)*1.1,5.95,mpa.cz+1+Math.sin(a)*1.1,FG[0])}}
 act({x:mpa.cx,z:mpa.cz+2,r:5,name:'Main prayer hall',verb:prayVerb('main'),fn:()=>prayHere('main'),icon:'P'});
 {const um=RM('Old musalla',1);act({f:1,x:um.x0+3.2,z:um.z0+2.2,r:2.2,name:'Qur\u2019an circle',verb:()=>'listen to the kids recite',fn:()=>sitRead('A dozen kids rock gently over their rehal stands, reciting Surah Al-Mulk together. The teacher corrects one makhraj, then smiles.'),icon:'Q'});
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)fb(1,.5,.3,.4,'#6b4a33',um.x0+2+i*1.3,.15,um.z0+1.6+j*1.4)}
 // old entrance vestibule (the front wing): a community photo wall, a bench and a shoe rack by the door
 {const pw=new T.Mesh(new T.PlaneGeometry(3.4,1.5),new T.MeshLambertMaterial({map:tex(512,224,(g,w,h)=>{g.fillStyle='#5b3b26';g.fillRect(0,0,w,h);const r=seeded(5);for(let i=0;i<10;i++){const x=14+(i%5)*99,y=14+Math.floor(i/5)*104;g.fillStyle='#f4efe4';g.fillRect(x,y,88,92);
   const gr=g.createLinearGradient(x,y,x,y+70);gr.addColorStop(0,`hsl(${30+r()*30},${15+r()*20}%,${55+r()*20}%)`);gr.addColorStop(1,`hsl(${20+r()*40},20%,${30+r()*20}%)`);g.fillStyle=gr;g.fillRect(x+6,y+6,76,66);g.fillStyle='rgba(40,30,20,.55)';for(let k=0;k<4;k++){g.beginPath();g.arc(x+16+k*18,y+52,6,0,7);g.fill();g.fillRect(x+11+k*18,y+57,10,15)}}})}));
  pw.rotation.y=Math.PI;pw.position.set(26.4,1.8,14.05);FG[0].add(pw);act({x:26.4,z:12.9,r:1.6,name:'Community photo wall',verb:()=>'look at the old photos',fn:()=>sitRead(pick(['Faded snapshots: a fundraising dinner with folding tables, a groundbreaking with shovels, kids in kufis who are now the uncles in the parking lot.','A photo of the very first Eid prayer in this building. The carpet was brown back then. Everybody is smiling anyway.','Volunteers in matching shirts after a food drive, boxes stacked to the ceiling behind them.'])),icon:'i'})}
 fb(0,.5,.45,2.4,'#6b4a33',24.75,.23,7.4);racks(0,27.95,6.3,1.4,false);shoeAct(0,27,6.3,'Shoe rack (old main entrance)',1);
 // hall foyer: benches, shoe cubbies on both walls, a coat rack
 const hf=RM('Old lobby');racks(0,hf.x0+.6,hf.cz-3,3.4,false);racks(0,hf.x0+.6,hf.cz+5.4,2.6,false);shoeAct(0,hf.x0+1.5,hf.cz-3,'Shoe cubbies (prayer hall)');
 fb(0,.45,.45,3,'#6b4a33',hf.x1-.5,.23,hf.cz+1);
 // old lobby: bulletin board, a welcome table with a donation box, and two planters
 {const bb=new T.Mesh(new T.PlaneGeometry(3,1.5),new T.MeshLambertMaterial({map:tex(384,192,(g,w,h)=>{g.fillStyle='#a8825a';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(60,40,20,${Math.random()*.25})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}const r=seeded(11);
   for(let i=0;i<11;i++){const x=10+(i%6)*62+r()*8,y=10+Math.floor(i/6)*90+r()*10;g.save();g.translate(x+26,y+36);g.rotate((r()-.5)*.12);g.fillStyle=['#fff','#fdf3c4','#d9ecff','#e3f5d8','#ffe0e0'][i%5];g.fillRect(-26,-36,52,72);g.fillStyle='#2f6656';g.fillRect(-21,-30,42,9);g.fillStyle='rgba(0,0,0,.35)';for(let k=0;k<6;k++)g.fillRect(-21,-14+k*8,30+r()*12,2);g.fillStyle='#c0392b';g.beginPath();g.arc(0,-33,2.5,0,7);g.fill();g.restore()}g.strokeStyle='#5b3b26';g.lineWidth=8;g.strokeRect(0,0,w,h)})}));
  bb.rotation.y=Math.PI;bb.position.set(hf.cx,1.75,hf.z1-.17);FG[0].add(bb);act({x:hf.cx,z:hf.z1-1.3,r:1.6,name:'Bulletin board',verb:()=>'read the flyers',fn:()=>say([['',pick(['Weekend school registration, a blood drive, a hiking trip for the youth, and a hand-written note: "Found: one grey kufi."','Tutoring on Tuesdays. Food pantry on Saturdays. Someone is selling a minivan.','Janazah guidelines, a seerah class, and a sign-up sheet for iftar hosting with only two slots left.'])]]),icon:'i'});
  fb(0,.6,.8,1.6,'#5b3b26',hf.x1-.5,.4,hf.cz-3.4);box(.34,.3,.34,'#2f6656',hf.x1-.5,.95,hf.cz-3.4,FG[0]);box(.2,.02,.04,'#111',hf.x1-.5,1.11,hf.cz-3.4,FG[0]);
  for(const z of [hf.z0+.6,hf.z1-.6]){const pot=new T.Mesh(new T.CylinderGeometry(.26,.2,.5,12),M('#7a4a34'));pot.position.set(hf.x1-.5,.25,z);FG[0].add(pot);for(let k=0;k<7;k++){const lf=new T.Mesh(new T.ConeGeometry(.09,.9,5),M('#2f7a45'));lf.position.set(hf.x1-.5+Math.cos(k)*.12,.9,z+Math.sin(k)*.12);lf.rotation.set(Math.sin(k)*.5,0,Math.cos(k)*.5);FG[0].add(lf)}}}for(let i=0;i<5;i++)box(.06,1.6,.06,'#333',hf.x1-.4,1.4,hf.cz-1.5+i*.5,FG[0]);
 // gym: hoops at both ends, rolled rugs for Jumu'ah overflow
 const gy=RM('Gym');
 for(const x of [gy.x0+.5,gy.x1-.5]){const s=x<0?1:-1;box(.2,4.4,.2,'#777',x,2.2,gy.cz,FG[0]);box(.12,1.2,1.8,'#fff',x+s*.4,3.7,gy.cz,FG[0]);const rr=new T.Mesh(new T.TorusGeometry(.32,.04,6,14),M('#e25b26'));rr.rotation.x=Math.PI/2;rr.position.set(x+s*.85,3.1,gy.cz);FG[0].add(rr)}
 for(let i=0;i<6;i++){const rug=new T.Mesh(new T.CylinderGeometry(.25,.25,3,10),M(i%2?'#1d5b47':'#7a2f3a'));rug.rotation.z=Math.PI/2;rug.position.set(gy.x0+3+i*3.6,.25,gy.z0+.5);FG[0].add(rug)}
 sol(0,gy.x0+1.4,gy.x0+22.6,gy.z0+.2,gy.z0+.8);
 act({x:gy.x1-4,z:gy.cz,r:2.5,name:'Gym hoops',verb:()=>'shoot hoops',fn:hoops,icon:'B'});
 act({x:gy.cx,z:gy.cz,r:4,name:'Gym (Jumu\u2019ah overflow)',verb:prayVerb('gym'),fn:()=>prayHere('gym'),icon:'P',cond:()=>curEvent()&&curEvent().gym});
 // Qahwa Cafe: counter along the back wall, bar ledge with stools
 const qc=RM('Qahwa Cafe');
 fb(0,.8,1.1,qc.d-1.6,'#2b2b2b',qc.x0+1.2,.55,qc.cz);box(1,.1,qc.d-1.4,'#b98a5a',qc.x0+1.2,1.12,qc.cz,FG[0]);
 box(.5,.6,.7,'#c0c0c0',qc.x0+1.2,1.45,qc.cz-2.4,FG[0]);box(.45,.45,.5,'#c0392b',qc.x0+1.2,1.38,qc.cz+2.6,FG[0]);
 const menu=new T.Mesh(new T.PlaneGeometry(4.6,2),new T.MeshBasicMaterial({map:tex(600,260,(g,w,h)=>{g.fillStyle='#1c1c1c';g.fillRect(0,0,w,h);g.fillStyle='#f5c518';g.font='800 46px Archivo';g.fillText('QAHWA',24,56);g.fillStyle='#fff';g.font='600 26px Archivo';
   ['Coffee $3.00','Chai latte $3.75','Matcha latte $4.00','Candy cane cocoa $3.25','Cortado $3.50','Hot chocolate $2.50'].forEach((t,i)=>g.fillText(t,24+(i>2?290:0),104+(i%3)*44));g.font='600 22px Archivo';g.fillStyle='#bbb';g.fillText('Part cafe. Part youth center.',300,56)})}));
 menu.position.set(qc.x0+.18,2.3,qc.cz);menu.rotation.y=Math.PI/2;FG[0].add(menu);
 fb(0,.45,1.05,qc.d-1.4,'#b98a5a',qc.x1-.4,.52,qc.cz);
 act({x:qc.x0+2.4,z:qc.cz,r:1.4,name:'Qahwa counter',verb:()=>'order at Qahwa',fn:qahwaMenu,icon:'C'});
 // kitchen
 const kt=RM('Kitchen');fb(0,.8,1,kt.d-1,'#b0b8bf',kt.x0+.6,.5,kt.cz);box(.7,.1,1.4,'#222',kt.x0+.6,1.05,kt.cz-.6,FG[0]);for(let i=0;i<2;i++){const pot=new T.Mesh(new T.CylinderGeometry(.22,.2,.28,10),M('#888'));pot.position.set(kt.x0+.6,1.24,kt.cz-.9+i*.6);FG[0].add(pot)}
 act({x:kt.x0+2,z:kt.cz,name:'Kitchen',verb:()=>'ask for a samosa',fn:()=>say([['Aunty Rukhsana',pick(['Take two, beta, you\u2019re too thin.','Fresh from the fryer. Careful, it\u2019s hot!','These are for the potluck... okay, one. One!'])],['','Best samosa in Loudoun County. No contest.']]),icon:'K'});
 // brothers' restroom & wudu
 const wuduRoom=(f,r)=>{fb(f,.6,.45,r.d-1.2,'#8fa3aa',r.x0+.4,.22,r.cz);for(let i=0;i<3;i++){const t=new T.Mesh(new T.CylinderGeometry(.04,.04,.25,6),M('#ddd'));t.rotation.z=Math.PI/2;t.position.set(r.x0+.2,1.1,r.z0+.8+i*.9);FG[f].add(t)}
   act({f,x:r.cx+.5,z:r.cz,r:1.5,name:'Wudu area'+(f?' (upper)':f<0?' (lower)':''),verb:()=>st.wudu?'make fresh wudu':'make wudu',fn:wudu,icon:'W',hide:f!=0})};
 wuduRoom(0,RM("Brothers' restroom & wudu"));wuduRoom(1,RM("Brothers' restroom & wudu",1));wuduRoom(-1,RM("Brothers' restroom",-1));
 // youth room, Qurtuba room
 const yr=RM('Youth room');fb(0,2.7,.76,1.5,'#1f5e8a',yr.cx,.38,yr.cz);box(.05,.15,1.5,'#fff',yr.cx,.83,yr.cz,FG[0]);fb(0,yr.w-1,.8,1,'#7a3b2a',yr.cx,.4,yr.z0+.6);box(3,1.7,.1,'#111',yr.cx,2,yr.z1-.15,FG[0]);
 act({x:yr.cx-1.8,z:yr.cz+1.4,name:'Ping-pong table',verb:()=>'play ping-pong',fn:pingpong,icon:'Y'});
 const qr=RM('Qurtuba room');for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const cu=new T.Mesh(new T.CylinderGeometry(.35,.35,.15,10),M('#c9a64a'));cu.position.set(qr.cx+Math.cos(a)*2.2,.08,qr.cz+Math.sin(a)*1.8);FG[0].add(cu)}
 box(.08,1.4,2.6,'#fafafa',qr.x1-.15,1.6,qr.cz,FG[0]);
 act({x:qr.cx,z:qr.cz,r:2.2,name:'Qurtuba halaqa',verb:()=>'join the halaqa',fn:halaqa,icon:'H'});
 /* ---------- UPPER LEVEL ---------- */
 const um=RM('Old musalla',1),ux=um.cx;
 box(2.4,3.1,.3,'#d4b25a',ux,1.55,um.z1-.2,FG[1]);box(1.7,2.3,.32,'#1d4a3a',ux,1.2,um.z1-.22,FG[1]);
 fb(1,.5,1.8,3,'#5b3b26',um.x0+.4,.9,um.cz);
 act({f:1,x:ux,z:um.cz,r:3,name:'Old musalla',verb:prayVerb('up'),fn:()=>prayHere('up'),icon:'P'});
 const lb=RM('Library',1);for(let i=0;i<4;i++)fb(1,.6,2.1,2.6,'#6b4a33',lb.x0+1.4+i*2.2,1.05,lb.cz-1.7);
 for(let i=0;i<4;i++)for(let j=0;j<12;j++)box(.65,.28,.45,['#b33','#36a','#2a7','#ca3'][(i+j)%4],lb.x0+1.4+i*2.2,.45+(j%4)*.48,lb.cz-2.6+(j>>2)*.9,FG[1]);
 fb(1,3.4,.75,1.4,'#a9865c',lb.cx,.37,lb.cz+2.2);fb(1,1,1,2.6,'#5b3b26',lb.x1-1.2,.5,lb.cz+1);
 act({f:1,x:lb.cx,z:lb.cz+1,name:'Library',verb:()=>'pick a book and read',fn:()=>sitRead(pick(['A seerah for young readers. You get to the hijrah and lose track of time.','"Reclaim Your Heart." Somebody has underlined half of it.','A thick book on the history of Andalusia. The maps are the best part.'])),icon:'L'});
 const br=RM('Board room',1);fb(1,1.2,.75,br.d-2.4,'#6b4a33',br.cx,.37,br.cz);act({f:1,x:br.cx+1.4,z:br.cz,name:'Board room',verb:()=>'listen in on the meeting',fn:()=>say([['Uncle Faisal','...so the parking committee recommends a THIRD Jumu\u2019ah shift.'],['Aunty Samira','And who will stand in the lot in the rain? You?']]),icon:'i'});
 const io=RM("Imam's office",1);fb(1,1,.8,2,'#5b3b26',io.x0+1.6,.4,io.cz-.6);fb(1,3,1.8,.4,'#5b3b26',io.cx,.9,io.z0+.3);
 const adm=RM('Administration',1);fb(1,1,.8,1.8,'#d9d4c8',adm.x0+1.2,.4,adm.cz-1.3);fb(1,1,.8,1.8,'#d9d4c8',adm.x0+1.2,.4,adm.cz+1.6);
 // balcony over the musalla: rows of chairs, open rail toward the qibla wall
 {const bl=RM('Balcony',1);for(let r_=0;r_<2;r_++)for(let i=0;i<9;i++){const x=bl.x0+1.5+i*1.9,z=bl.z0+1.3+r_*1.6;box(.5,.06,.5,'#3d4a57',x,.46,z,FG[1]);box(.5,.5,.06,'#3d4a57',x,.72,z-.24,FG[1]);for(const [ax,az] of [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]])box(.03,.44,.03,'#777',x+ax,.22,z+az,FG[1])}
  act({f:1,x:bl.cx,z:bl.z1-1.1,r:5,name:'Balcony',verb:()=>'look out over the musalla',fn:()=>say([['','The whole hall opens below: the rows, the mihrab, the long green carpet.']]),icon:'~',hide:1})}
 const cr=RM('Conference room',1);fb(1,1.4,.75,cr.d-2,'#6b4a33',cr.cx,.37,cr.cz);
 act({f:1,x:0,z:gz(782)-.9,r:3,name:'Gym gallery',verb:()=>'watch the pickup game',fn:()=>say([['','From up here the court looks tiny. Someone below sinks a three and the whole gallery cheers.']]),icon:'B'});
 act({f:1,x:gx(801)-1.1,z:2,r:2.6,name:'Atrium railing',verb:()=>'look down at the lobby',fn:()=>say([['','Down below, the front desk, a line at the shoe racks and kids sliding on their socks. The noise rises all the way up here.']]),icon:'~',hide:1});
 /* ---------- LOWER LEVEL ---------- */
 for(const r of ROOMS.filter(r=>r.f==-1&&r.k=='class')){const nc=Math.max(1,Math.floor((r.w-2)/2.6)),nr=Math.max(1,Math.floor((r.d-2.5)/2.4));
   for(let i=0;i<nc;i++)for(let j=0;j<nr;j++)fb(-1,1.1,.72,.8,'#d9d4c8',r.x0+1.6+i*2.6,.36,r.z0+2+j*2.4);
   if(r.w>r.d)box(.08,1.3,Math.min(3.6,r.d-1),'#fafafa',r.x1-.2,1.6,r.cz,FG[-1]);else box(Math.min(3.6,r.w-1),1.3,.08,'#fafafa',r.cx,1.6,r.z1-.2,FG[-1])}
 const ch=RM('Community hall',-1);
 for(const cx_ of [ch.x0+2.4,ch.x0+5.6])for(let i=0;i<4;i++){const tz=ch.z0+2.6+i*4;const t=new T.Mesh(new T.CylinderGeometry(.9,.9,.05,20),M('#f4f1ea'));t.position.set(cx_,.76,tz);FG[-1].add(t);box(.1,.74,.1,'#555',cx_,.37,tz,FG[-1]);solC(-1,cx_,tz,.7,.7);
   for(let k=0;k<6;k++){const a=k/6*6.283,x=cx_+Math.cos(a)*1.25,z=tz+Math.sin(a)*1.25;box(.42,.05,.42,'#8a2f3a',x,.46,z,FG[-1]);box(.42,.45,.05,'#8a2f3a',x+Math.cos(a)*.2,.7,z+Math.sin(a)*.2,FG[-1]).rotation.y=Math.PI/2-a}}
 fb(-1,ch.w-3,.35,2.6,'#6b4a33',ch.cx,.175,ch.z1-1.6);fb(-1,.6,1.1,.5,'#5b3b26',ch.cx-2,.9,ch.z1-2.2,0);box(3.2,1.8,.08,'#fafafa',ch.cx,2.4,ch.z1-.2,FG[-1]);
 fb(-1,.9,.9,ch.d-3,'#c9b68f',ch.x1-.7,.45,ch.cz);for(let i=0;i<6;i++){const tray=new T.Mesh(new T.CylinderGeometry(.3,.3,.12,12),M(['#c0392b','#e2a33a','#7a5a3c','#2e8b57'][i%4]));tray.position.set(ch.x1-.7,.98,ch.z0+3+i*2.8);FG[-1].add(tray)}
 act({f:-1,x:ch.x1-2,z:ch.cz,r:2.2,name:'Community hall potluck',verb:()=>'grab a plate',fn:()=>say([['Aunty Nadia','Biryani, kabsa, jollof, mac and cheese. Take some of everything.'],['','Your plate is now structurally unsound. Alhamdulillah.']]),icon:'F'});
 const lc=RM('Classroom 6',-1);act({f:-1,x:lc.cx,z:lc.cz,r:2.6,name:'RHA classroom',verb:()=>'peek into class',fn:()=>say([['Sr. Huda','...and that is why we say Bismillah before we begin. Who can tell me another time we say it?'],['A kid','Before we eat!'],['Another kid','Before we shoot free throws!']]),icon:'R'});
 const lk=RM('Kitchen',-1);fb(-1,.8,1,lk.w-.6,'#b0b8bf',lk.cx,.5,lk.z0+.6);
 const sdz=EXTDOORS[2][1];racks(-1,FP.x0+.6,sdz+4.2,3.2,false);shoeAct(-1,FP.x0+1.6,sdz+4.2,'Shoe racks (school entrance)');
 racks(0,-21.6,FP.z0+.6,2.6,true);shoeAct(0,-21.6,FP.z0+1.6,'Shoe racks (accessible entrance)',1);
 // outdoor activities
 {const q=obbW(PAV,-PAV.l/2+2.7,0);act({inn:0,x:q[0],z:q[1],name:'Pavilion grill',verb:()=>'grab something off the grill',fn:()=>say([['Br. Hamid',pick(['Chicken tikka skewers, last batch. Bismillah.','Halal burgers, made with love. Ketchup is on the table.','We\u2019re testing the grill for the Eid festival. You\u2019re the taste tester.'])]]),icon:'G'})}
 {const q=obbW(PLAY,4.5,1.2);act({inn:0,x:q[0],z:q[1],r:2,name:'Swings',verb:()=>'swing for a bit',fn:()=>say([['','You swing until your stomach drops. Some things you never outgrow.']]),icon:'~'})}
 if(TRAIL){act({inn:0,x:TRAIL[2]+(TRAIL[0]-TRAIL[2])*.06,z:TRAIL[3]+(TRAIL[1]-TRAIL[3])*.06,r:2.6,name:'Creek bank',verb:()=>'sit by the creek',fn:()=>sitRead(pick(['Water slides over the stones. Somewhere upstream a woodpecker is working on a dead tulip poplar.','The creek is low and clear in December. A leaf turns circles in an eddy, then lets go.','You can still hear the lot from here, faintly. The trees win.'])),icon:'~'})}
 act({inn:0,x:28.6,z:-18,r:1.8,name:'Bench by the main entrance',verb:()=>'sit and people-watch',fn:()=>sitRead(pick(['An uncle reverses into a spot in one smooth move. Nobody claps, but you want to.','Two aunties hug in the doorway like they have not seen each other since last Friday. They have not.','A kid sprints past with one shoe on. His father follows, holding the other.'])),icon:'~'});
 // elevators
 for(const f of FLOORS)ELEV[f].forEach(([x,z],i)=>act({f,x:x+1,z,r:1.4,name:'Elevator',verb:()=>'take the elevator',fn:()=>elevator(f,i),icon:'E',hide:1}));
}

/* ================= PEOPLE ================= */
function legacyPerson(o){
  const g=new T.Group(),s=o.kid?.66:1;const model=new T.Group();g.add(model);
  box(.3,.9,.3,o.pants||'#2b2f3a',-.15,.45,0,model);box(.3,.9,.3,o.pants||'#2b2f3a',.15,.45,0,model);
  const body=new T.Mesh(new T.CylinderGeometry(.35,.4,1,10),M(o.shirt||'#888'));body.position.y=1.4;model.add(body);
  const head=new T.Mesh(new T.SphereGeometry(.27,12,10),M(o.hijab||o.skin||'#b98a5e'));head.position.y=2.12;model.add(head);
  g.scale.setScalar(s);if(o.name){const l=label(o.name,o.lc||'#111','#fff',.75/s);l.position.y=2.6;g.add(l)}
  return {g,model,legacy:1,B:{}}}
function makePerson(o){
  if(!ASSET.ok)return legacyPerson(o);
  const list=o.woman?ASSET.women:ASSET.men;const proto=list[(o.proto!=null?o.proto:Math.floor(Math.random()*list.length))%list.length];
  const model=T.SkeletonUtils.clone(proto.scene);
  const geo=(o.shirt||o.skin||o.pants)?variantGeo(proto,0,o):proto.variants[(o.variant!=null?o.variant:Math.floor(Math.random()*6))%6];
  model.traverse(c=>{if(c.isSkinnedMesh){c.geometry=geo;c.material=SKMAT;c.frustumCulled=false;c.castShadow=!!o.shadow}});
  const B={};model.traverse(c=>{if(c.name)B[c.name]=c});
  const g=new T.Group();g.add(model);
  const p={g,model,B,proto,mixer:new T.AnimationMixer(model),acts:{},cur:null,posed:null};
  for(const a of proto.anims)p.acts[a.name]=p.mixer.clipAction(a);
  const hr=proto.headR,sc=(x,y,z)=>new T.Matrix4().makeScale(x,y,z);
  if(o.woman){const hc=o.hijab||pick(['#1f4e6b','#7a3b2a','#222','#b98a5a','#6a3d7a','#2f6656','#e8e2d8','#5a3a3a']);
    attach(p,proto.acc.hijab,hijabG,hc,sc(hr*1.12,hr*1.2,hr*1.12));attach(p,proto.acc.hijab,drapeG,hc,new T.Matrix4().makeTranslation(0,-hr*.95,-.01));
    const ab=o.abaya||pick(['#2b2f3a','#3d3d3d','#4a3a5a','#2f4a3a','#5a3a3a','#1f2a3a','#6b5a4a']);const hm=new T.Matrix4().makeTranslation(0,.06+.65,0);p.garment=attach(p,proto.acc.hips,abayaG,ab,hm)}
  else{if(o.kufi!==null&&(o.kufi||Math.random()<.6))attach(p,proto.acc.kufi,kufiG,o.kufi||pick(['#f4f1e8','#f4f1e8','#222','#7a2f3a']),sc(hr*1.02,hr*.62,hr*1.02));
    if(o.thobe||(o.thobe==null&&Math.random()<.35))p.garment=attach(p,proto.acc.hips,thobeG,o.thobeC||pick(['#f1efe8','#e6e2d6','#c9c1b0','#d8d2c4']),new T.Matrix4().makeTranslation(0,.06+.6,0))}
  if(o.pack&&proto.acc.back){const bp=attach(p,proto.acc.back,packG,o.pack);if(bp)bp.castShadow=true;attach(p,proto.acc.back,strapG,'#222')}
  if(o.kid)g.scale.setScalar(.68);
  if(o.name){const l=label(o.name,o.lc||'#111','#fff',.75/(o.kid?.68:1));l.position.y=2.25;g.add(l);p.lab=l}
  setAnim(p,'Idle');p.mixer.update(Math.random()*3);
  return p}
function resetRest(p){const R=p.proto.rest;for(const n in R){const b=p.B[n];if(b){b.quaternion.copy(R[n].q);b.position.copy(R[n].p)}}}
function applyPose(p,name){if(p.legacy){p.model.position.y=/sit|sujud|dua|read/.test(name)?-.5:0;p.model.rotation.x=name=='ruku'?.6:name=='sujud'?1:0;p.posed=name;return}
  if(p.posed==name)return;p.mixer.stopAllAction();p.cur=null;resetRest(p);if(p.garment)p.garment.visible=!/sit|sujud|dua|read/.test(name);
  if(name!='stand'){const P_=p.proto.pose[name];if(P_){for(const n in P_.q)if(p.B[n])p.B[n].quaternion.copy(P_.q[n]);for(const n in P_.p)if(p.B[n])p.B[n].position.copy(P_.p[n]);p.model.position.y=P_.y}}else p.model.position.y=0;
  p.posed=name}
function setAnim(p,name,ts=1){if(p.legacy){p.model.position.y=0;p.model.rotation.x=0;p.posed=null;return}
  if(p.posed){resetRest(p);p.model.position.y=0;p.posed=null}
  const a=p.acts[name]||p.acts.Idle;if(!a)return;a.timeScale=ts;if(p.cur===name)return;if(p.garment)p.garment.visible=name!='Sitting';
  const prev=p.cur&&p.acts[p.cur];a.reset().fadeIn(prev?.2:0).play();if(prev)prev.fadeOut(.2);p.cur=name}
const UNC=["Wa alaikum salaam, beta!","MashaAllah, you've gotten so tall.","Tell your father I said salaam.","Which college, beta? Engineering, inshaAllah?","Did you find parking? I circled the east lot three times.","Khutbah is soon, don't dawdle.","Is that the Hassan boy? No? Salaam anyway!","Make dua for my knees, beta. These stairs!"];
const AUN=["Wa alaikum salaam! Are you eating enough?","Beta, walk, don't run.","Tell your mother I'm making biryani Sunday.","MashaAllah, coming to Jumu'ah. Good boy.","The potluck is downstairs later, bring your appetite."];
const KID=["Salaam! Wanna see my cartwheel?","Do you have any candy?","My dad's still parking.","I lost a tooth today!","Open gym is at six! You coming?"];
const YOU=["Yo akhi! Qahwa after?","Bro, the lot is insane today.","You coming to the halaqa tonight?","Salaam! You see the game last night?","Ping-pong. Youth room. You and me."];
function npc(o){
  const p=makePerson(o);const n=Object.assign({f:0,inn:0,x:0,z:0,lines:UNC,greeted:false,wander:null,spd:1.2,li:0,ry:null},o,p);
  n.g.position.set(n.x,n.inn?0:th(n.x,n.z),n.z);if(n.ry!=null)n.g.rotation.y=n.ry;n.tx=n.x;n.tz=n.z;(n.inn?FG[n.f]:world).add(n.g);
  if(o.anim)setAnim(n,o.anim);if(o.pose)applyPose(n,o.pose);NPCS.push(n);return n}
function people(){
  const [dx,dz]=FD;
  npc({name:'Br. Idris (front desk)',proto:2,thobe:1,kufi:'#f4f1e8',x:dx-1.15,z:dz,ry:Math.PI/2,f:0,inn:1,lines:[
    "Assalamu alaikum! Welcome. Shoe racks are by the door, wudu is in the brothers' restroom on the far side, past Qahwa.",
    "Jumu'ah is at 11, 12:30 and 2 today. Overflow goes in the gym. Sisters pray at the back of the main hall behind the partition, families upstairs.",
    "Main prayer hall is straight through the foyer on your left. Stairs are at both ends of the building and by the hall. Elevators too, if your knees are like mine.",
    "Qahwa is open till ten. Try the candy cane cocoa, it's seasonal.","Lost something? Check the blue bin. Everything ends up there eventually."]});
  const qc=RM('Qahwa Cafe');
  npc({name:'Zayd (Qahwa)',proto:1,shirt:'#1c1c1c',kufi:null,x:qc.x0+.55,z:qc.cz+.8,ry:Math.PI/2,f:0,inn:1,lines:["Salaam! What can I get you?","We had trivia night last week. The uncles team won. Nobody saw it coming.","I volunteer here three nights a week. Best way to see everyone."]});
  npc({name:'Omar',proto:0,shirt:'#e25b26',kufi:'#222',x:qc.x1-.95,z:qc.cz-1.6,ry:Math.PI/2,f:0,inn:1,anim:'Sitting',lc:'#b8860b',lines:["Akhi! Sit, sit. Zayd's making the chai today, it's actually good.","You doing the halaqa tonight? Ustadh Kareem goes deep.","My dad circled the lot for fifteen minutes. FIFTEEN."]});
  npc({name:'Hamza',proto:1,shirt:'#3a3a3a',kufi:null,x:qc.x1-.95,z:qc.cz+1.6,ry:Math.PI/2,f:0,inn:1,anim:'Sitting',lines:YOU});
  const kt=RM('Kitchen');npc({name:'Aunty Rukhsana',woman:1,proto:0,hijab:'#e2a33a',x:kt.x0+1.5,z:kt.cz+.6,ry:-Math.PI/2,f:0,inn:1,lines:["Beta, out of my kitchen unless you're stirring.","Samosas for the potluck. Don't tell anyone I gave you one."]});
  const qr=RM('Qurtuba room');npc({name:'Ustadh Kareem',proto:2,thobe:1,kufi:'#fff',x:qr.cx+2.2,z:qr.cz,ry:-Math.PI/2,f:0,inn:1,pose:'sit',lines:["Salaam! Tonight we're on the Prophet's \uFDFA patience in Ta'if. Come sit.","Knowledge is a light. You don't carry it for yourself only."]});
  for(let i=0;i<4;i++){const a=i/8*Math.PI*2+2.4;const x=qr.cx+Math.cos(a)*2.2,z=qr.cz+Math.sin(a)*1.8;npc({x,z,ry:Math.atan2(qr.cx-x,qr.cz-z),f:0,inn:1,pose:'sit',lines:UNC})}
  const yr=RM('Youth room');npc({name:'Sami',proto:0,shirt:'#6a8f3a',x:yr.cx+1.9,z:yr.cz,ry:-Math.PI/2,f:0,inn:1,lines:YOU});
  npc({name:'Bilal',kid:1,proto:0,shirt:'#f5c518',kufi:null,thobe:0,x:dx+2,z:dz+2,f:0,inn:1,lines:["I can't find my left shoe. Have you seen it? It lights up.","My sister prays at the back of the big hall. She says the partition is for grown-ups only."],wander:[17,23,-15,-7]});
  npc({name:'Aunty Samira',woman:1,proto:1,hijab:'#1f4e6b',x:0,z:-14,f:0,inn:1,lines:AUN,wander:[-14,12,-16.2,-11.8],spd:1,role:'samira'});
  const so=RM('Security office');npc({name:'Br. Marcus (security)',proto:2,shirt:'#222',kufi:null,thobe:0,x:so.cx,z:so.z1+.9,ry:0,f:0,inn:1,lines:["Salaam. Just keeping an eye on things. Have a blessed Jumu'ah.","Parking volunteers are out in the east lot. Wear the orange vest if you're helping."]});
  npc({name:'Coach Yusuf',proto:1,shirt:'#c0392b',kufi:null,thobe:0,x:RM('Gym').cx+6,z:RM('Gym').cz,f:0,inn:1,lines:["Hoops are open till Asr. After that, rugs come out.","Children's open gym is at six. I need volunteers who can survive forty toddlers."]});
  // upper level
  const io=RM("Imam's office",1);npc({name:'The Imam',proto:2,thobe:1,kufi:'#fff',x:io.x0+1.9,z:io.cz,ry:-Math.PI/2,f:1,inn:1,lines:["Assalamu alaikum, my son. Come in, the door is always open.","The masjid is a home. Treat it the way you would want your home treated, and fill it the way you would want your home filled.","Pray, then go and be useful to someone today. That is the whole lesson."]});
  const lb=RM('Library',1);npc({name:'Sr. Layla (library)',woman:1,proto:0,hijab:'#2f6656',x:lb.x1-.6,z:lb.cz+1,ry:-Math.PI/2,f:1,inn:1,lines:["Shh, it's the library. Seerah books are on the left, fiqh on the right.","We just got a new shelf of young adult books. Take one, bring it back."]});
  const adm=RM('Administration',1);npc({name:'Br. Kamal (office)',proto:2,shirt:'#3a5a86',kufi:null,thobe:0,x:adm.x0+2,z:adm.cz-1.3,ry:-Math.PI/2,f:1,inn:1,anim:'Sitting',lines:["Membership forms, marriage appointments, zakat questions: all of it comes through here.","Sorry, the board room is booked until three."]});
  const br=RM('Board room',1);for(let i=0;i<3;i++)npc({x:br.cx+(i%2?1:-1)*1.2,z:br.cz-2+i*2,ry:i%2?-Math.PI/2:Math.PI/2,f:1,inn:1,anim:'Sitting',name:i==0?'Uncle Faisal':null,proto:i,lines:UNC});
  // lower level
  const ch=RM('Community hall',-1);npc({name:'Aunty Nadia',woman:1,proto:1,hijab:'#c9a64a',x:ch.x1-1.6,z:ch.cz-3,ry:Math.PI/2,f:-1,inn:1,lines:["Potluck tables go here. Biryani on the left, desserts far from the kids.","Did your mother send anything? No? Next time, beta."]});
  const c6=RM('Classroom 6',-1);npc({name:'Sr. Huda (RHA)',woman:1,proto:0,hijab:'#d9c6a2',x:c6.x1-1,z:c6.cz,ry:-Math.PI/2,f:-1,inn:1,lines:["Shh, class is in session! Radiant Hearts students, eyes up here.","We do Qur'an, Arabic and the regular subjects too. These kids work hard."]});
  for(let i=0;i<4;i++)npc({kid:1,x:c6.x0+1.6+(i%2)*2.6,z:c6.z0+2+(i>>1)*2.4,ry:Math.PI/2,f:-1,inn:1,anim:'Sitting',lines:KID,thobe:0,kufi:null});
  npc({name:'Br. Jose (facilities)',proto:1,shirt:'#3a5a86',kufi:null,thobe:0,x:gx(760-20)-1.5,z:gz(830),f:-1,inn:1,lines:["Salaam! If a light's out, it's my fault. If the heat's broken, also my fault.","Took my shahada here eleven years ago. Now I fix the boiler. Good trade."]});
  // crowds
  const W={lobby:[19.4,23.3,-14.4,-7.2],hall:[-14,12,-16.2,-11.8],band:[13,16.2,-10,3],wco:[-23.6,-21,-20,5.6],
    upG:[-14,12,-16.2,-11.8],upW:[-23.6,-21,-20,5.6],upS:[-14,13,21.8,22.6],
    lowA:[-13,13,11.3,12.9],lowB:[-15.5,-13.7,-15,10],lowH:[11,19,-13.5,-7],
    outE:[24.7,26.2,-14,2],outN:[-16,8,-28.4,-24.2],court:[-30,-26,-15,-4],
    lotW:{l:[-35,-29,-55,70]},lotF:{l:[-22,18,52.8,58]},lotE:{l:[52,160,64,69.2]},back:{l:[-30,10,-62.5,-58.5]},lawn:{l:[-20,40,84,91]}};
  const rr=z=>z.l?L2G(z.l[0]+Math.random()*(z.l[1]-z.l[0]),z.l[2]+Math.random()*(z.l[3]-z.l[2])):[z[0]+Math.random()*(z[1]-z[0]),z[2]+Math.random()*(z[3]-z[2])];
  const crowd=(n,w,f,inn,base)=>{for(let i=0;i<n;i++){const z=W[w],q=rr(z);npc(Object.assign({x:q[0],z:q[1],wander:z,wfn:()=>rr(z),spd:.9+Math.random()*.6,f,inn,lines:UNC,name:Math.random()<.3?'Uncle':null,shadow:!inn},base||{}))}};
  const aunt=(n,w,f,inn)=>crowd(n,w,f,inn,{woman:1,lines:AUN,name:Math.random()<.4?'Aunty':null});
  const kid=(n,w,f,inn)=>crowd(n,w,f,inn,{kid:1,kufi:null,thobe:0,lines:KID,spd:1.8,name:null});
  crowd(5,'lobby',0,1);crowd(5,'hall',0,1);crowd(2,'band',0,1);aunt(3,'hall',0,1);kid(3,'lobby',0,1);crowd(2,'wco',0,1);
  crowd(3,'upG',1,1);aunt(2,'upS',1,1);kid(2,'upW',1,1);
  kid(6,'lowA',-1,1);kid(3,'lowB',-1,1);aunt(2,'lowH',-1,1);
  crowd(4,'outE',0,0);crowd(3,'outN',0,0);crowd(4,'lotW',0,0);crowd(3,'lotE',0,0);crowd(2,'lotF',0,0);aunt(2,'outE',0,0);aunt(1,'lotW',0,0);crowd(2,'back',0,0);kid(3,'back',0,0);kid(2,'court',0,0);crowd(1,'lawn',0,0);
  const pr=()=>obbW(PLAY,(Math.random()-.5)*PLAY.l*.8,(Math.random()-.5)*PLAY.w*.8);for(let i=0;i<4;i++){const q=pr();npc({kid:1,kufi:null,thobe:0,x:q[0],z:q[1],wander:[0,0,0,0],wfn:pr,spd:1.7,lines:KID})}
  {const g=obbW(PAV,-PAV.l/2+2.6,0);npc({name:'Br. Hamid',x:g[0],z:g[1],ry:PAV.a+Math.PI,anim:'Idle',lines:["Grill's hot! Grab a plate.","This pavilion has seen a hundred Eid festivals. The moon bounce goes right on that grass.","Watch the woods around Maghrib. The deer come right up to the tree line."]})}
  for(const [ti,side] of [[1,1],[1,-1],[3,-1],[4,1]]){const lx=-PAV.l/2+4+ti*(PAV.l-8)/5,lz=(side>0?2.6:-2.6)+(side>0?.62:-.62)*(ti%2?1:-1);const q=obbW(PAV,lx,lz);const tz=side>0?2.6:-2.6;const dir=Math.sign(tz-lz);
    npc({x:q[0],z:q[1],ry:Math.atan2(Math.cos(PAV.a)*dir,-Math.sin(PAV.a)*dir),anim:'Sitting',lines:UNC,woman:ti==3?1:0})}
}

/* ================= CONGREGATION ================= */
const SPOTS={main:[],gym:[],bal:[],up:[]};let imams=[];
function congregation(){
  const mk=(area,list,rows,cols,x0,z0,dx,dz,o,f=0)=>{for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=x0+c*dx,z=z0+r*dz;
    const p=makePerson(Object.assign({},o||{}));p.g.position.set(x,0,z);p.g.rotation.y=0;p.g.visible=false;FG[f].add(p.g);CONG.push({p,area,last:''});list.push([x,z,f])}};
  const mp=RM('Main prayer hall'),gy=RM('Gym'),um=RM('Old musalla',1);
  mk('main',SPOTS.main,4,22,mp.x0+1.8,mp.z1-2.7,(mp.w-3.6)/21,-1.25);
  mk('gym',SPOTS.gym,3,8,gy.x0+2.5,gy.z1-2.2,(gy.w-5)/7,-1.6);
  mk('bal',SPOTS.bal,2,12,mp.x0+3,mp.z0+3.3,(mp.w-6)/11,-1.25,{woman:1});
  mk('up',SPOTS.up,2,10,um.x0+2,um.z1-2.4,(um.w-4)/9,-1.5,{},1);
  for(const [x,z,f] of [[mp.cx,mp.z1-1.3,0],[gy.cx,gy.z1-1.1,0],[um.cx,um.z1-1.2,1]]){const p=makePerson({proto:2,thobe:1,thobeC:'#f1efe8',kufi:'#fff'});p.g.position.set(x,0,z);p.g.rotation.y=0;p.g.visible=false;FG[f].add(p.g);imams.push(p)}
}
// prayer schedule (minutes after midnight), Friday in December, Sterling VA
const EVENTS=[
 {n:"Jumu'ah (1st)",k:'jum',start:11*60,khutbah:14,rak:2,gym:0,bal:1,up:0},
 {n:"Jumu'ah (2nd)",k:'jum',start:12*60+30,khutbah:14,rak:2,gym:1,bal:1,up:1},
 {n:"Jumu'ah (3rd)",k:'jum',start:14*60,khutbah:14,rak:2,gym:1,bal:1,up:1},
 {n:'Asr',k:'asr',start:15*60+5,khutbah:0,rak:4},
 {n:'Maghrib',k:'mag',start:16*60+57,khutbah:0,rak:3},
 {n:'Isha',k:'isha',start:18*60+30,khutbah:0,rak:4}];
const RAKAH=[['qiyam',9],['ruku',4],['stand',2],['sujud',4],['sit',2],['sujud',4]];
function seq(n){const s=[];for(let r=1;r<=n;r++){s.push(...RAKAH);if(r==2&&n>2)s.push(['sit',6]);}s.push(['sit',8],['dua',4]);return s}
const SEQ={2:seq(2),3:seq(3),4:seq(4)};
const seqLen=n=>SEQ[n].reduce((a,b)=>a+b[1],0);
function curEvent(){const m=st.clock/60;return EVENTS.find(e=>m>=e.start-2&&m<e.start+e.khutbah+seqLen(e.rak)*SPEED/60+1)}
function eventPhase(e){const m=st.clock/60;if(m<e.start)return{ph:'gather'};if(m<e.start+e.khutbah)return{ph:'khutbah'};const t=(m-e.start-e.khutbah)*60/SPEED;
  let a=0;for(const [k,d] of SEQ[e.rak]){if(t<a+d)return{ph:'salah',pose:k};a+=d}return{ph:'end'}}
function nextEvent(){const m=st.clock/60;return EVENTS.find(e=>e.start>m-1)}

/* ================= STATE ================= */
const START=12*3600+10*60,SPEED=6;
const fresh=()=>({clock:START,money:15,px:25.6,pz:-12.6,py:0,floor:0,ry:-Math.PI/2,shoes:true,wudu:false,riding:false,bx:30.5,bz:1.4,cup:null,cupT:0});
let st=fresh();
let paused=false,cut=false,playing=false,heat=0,wasInside=false,praying=null,busyAct=null,onStair=false;
const inside=()=>inFP(me.g.position.x,me.g.position.z);

/* ================= UI HELPERS ================= */
let subQ=[],subT=0,subCb=null;
function say(lines,cb){subQ=lines.slice();subCb=cb||null;subT=0;nextSub()}
function nextSub(){if(!subQ.length){$('subs').innerHTML='';const f=subCb;subCb=null;f&&f();return}
  const [w,l]=subQ.shift();$('subs').innerHTML='';if(w){const s=document.createElement('span');s.className='w';s.textContent=w+': ';$('subs').append(s)}$('subs').append(l);subT=Math.max(2.6,l.length*.06)}
$('subs').addEventListener('pointerdown',e=>{if($('subs').textContent){e.stopPropagation();nextSub()}});
let banTm;function banner(t,s,ms=3200){const b=$('banner');b.querySelector('.t').textContent=t;b.querySelector('.s').textContent=s||'';b.classList.add('on');clearTimeout(banTm);banTm=setTimeout(()=>b.classList.remove('on'),ms)}
let zoneTm,lastZone='';function zone(n){if(n==lastZone)return;lastZone=n;const z=$('zone');z.textContent=n;z.classList.add('on');clearTimeout(zoneTm);zoneTm=setTimeout(()=>z.classList.remove('on'),2600)}
function fade(cb){$('fade').classList.add('on');setTimeout(()=>{cb();setTimeout(()=>$('fade').classList.remove('on'),150)},500)}
function setCut(on){cut=on;document.body.classList.toggle('cut',on)}
function fmt(t){const h=Math.floor(t/3600)%24,m=Math.floor(t/60)%60;return `${h>12?h-12:h}:${String(m).padStart(2,'0')}`}
function fmtM(m){return fmt(m*60)}
function save(){try{localStorage.setItem('adams-ow3',JSON.stringify(st))}catch(e){}}
function roomAt(x,z,f){return ROOMS.find(r=>r.f==f&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)}
function zoneName(){const p=me.g.position;if(inside()){if(onStair){const c=CORES.find(c=>{const r=crect(c,c.a0,c.aE,c.cLo,c.cHi);return p.x>=r.x0&&p.x<=r.x1&&p.z>=r.z0&&p.z<=r.z1});return c?c.n:'Stairs'}
  const r=roomAt(p.x,p.z,st.floor);if(r)return r.n;if(st.floor==0){if(p.x>24.24)return 'Old lobby';if(p.x>16.7&&p.z<-5.4)return 'Main lobby'}return FLOORNAME[st.floor]+' hallway'}
  return zoneAt(p.x,p.z)||'ADAMS campus'}

/* ================= ACTIVITY HANDLERS ================= */
function shoes(){st.shoes=!st.shoes;say([['',st.shoes?'Shoes back on. You check twice that they\u2019re actually yours.':'You slide your shoes onto the rack. Socks on the carpet, like it should be.']])}
function wudu(){if(st.shoes){say([['','Shoes off first. The racks are by every entrance.']]);return}
  lock(6,'wudu',()=>{st.wudu=true;say([['','Hands, mouth, nose, face, arms, head, ears, feet. Bismillah. The water is freezing. December in Virginia.']])})}
function prayVerb(area){return ()=>{const e=curEvent();if(e&&(area=='main'||e[area])){const ph=eventPhase(e).ph;return ph=='khutbah'?'sit for the khutbah':ph=='gather'?'find your place in a row':'join the prayer'}return 'pray two rak\u2019ah'}}
function prayHere(area){
  if(st.shoes)return say([['Uncle','Beta! Shoes! Not on the carpet.'],['','(The racks are by every entrance.)']]);
  if(!st.wudu)return say([['','You need wudu first. The wudu area is in the brothers\u2019 restroom, past the Qahwa Cafe.']]);
  const e=curEvent();
  if(e&&(area=='main'||e[area])){const spots=SPOTS[area];const s=spots[spots.length-1-Math.floor(Math.random()*3)];praying={area,ev:e};me.g.position.set(s[0]+.5,me.g.position.y,s[1]-.9);me.g.rotation.y=0;setCut(true);
    const ph=eventPhase(e).ph;say([['',ph=='khutbah'?'You sit, shoulder to shoulder, and listen to the khutbah.':'You fill a gap in the row. Shoulder to shoulder, feet to feet.']]);return}
  praying={area,solo:SEQ[2],t:0};me.g.rotation.y=0;setCut(true);say([['','Two rak\u2019ah. The noise of the hallway fades.']]);
}
function sitRead(text){lock(10,'read',()=>{});say([['',text]])}
function lock(sec,p,cb){busyAct={t:sec,p,cb};setCut(true)}
function hoops(){lock(2.5,'stand',()=>{const made=Math.random()<.55;say([['',made?pick(['Swish. Nothing but net. Nobody saw it.','Bank shot! You call it intentional.']):pick(['Off the rim. Coach Yusuf pretends not to notice.','Airball. A kid in the doorway gasps.'])]])})}
function pingpong(){lock(4,'stand',()=>say([['Sami',pick(['11 to 9. Rematch after Asr.','You let me win. Don\u2019t lie.','Bro, that serve was illegal.'])]]))}
function halaqa(){lock(10,'sit',()=>{});say([['Ustadh Kareem','The Prophet \uFDFA was turned away in Ta\u2019if, and still he made dua for the people there.'],['Ustadh Kareem','Patience is not waiting. Patience is how you behave while you wait.']])}
function flyers(){say([['Flyer','Children\u2019s Open Gym, Fridays at 6 PM. Ages 2 to 12.'],['Flyer','Oceans of Knowledge: family halaqa, Fridays 7 PM.'],['Flyer','Qahwa trivia night. Teams of four. Uncles welcome (they will win).'],['Flyer','Parking volunteers needed for Jumu\u2019ah. Orange vests provided.']])}
function openMenu(title,sub,items,onPick){const m=$('menu');m.innerHTML='';const h=document.createElement('h3');h.className='big';h.textContent=title;const p_=document.createElement('p');p_.textContent=sub;m.append(h,p_);
  items.concat([['Never mind','']]).forEach(([a,b],i)=>{const bt=document.createElement('button');const s1=document.createElement('span');s1.textContent=a;const s2=document.createElement('span');s2.textContent=b;bt.append(s1,s2);bt.onclick=()=>{m.classList.remove('on');paused=false;if(i<items.length)onPick(i)};m.append(bt)});
  m.classList.add('on');paused=true;m.querySelector('button').focus()}
function qahwaMenu(){const items=[['Coffee',3],['Chai latte',3.75],['Matcha latte',4],['Candy cane cocoa',3.25],['Cortado',3.5],['Hot chocolate',2.5]];
  openMenu('Qahwa Cafe',`Part cafe, part youth center. You have $${st.money.toFixed(2)}.`,items.map(([n,p])=>[n,'$'+p.toFixed(2)]),i=>{const [n,p]=items[i];
    if(st.money<p)return say([['Zayd (Qahwa)','Ah, you\u2019re a little short. Next time, inshaAllah.']]);st.money=Math.round((st.money-p)*100)/100;st.cup=n;st.cupT=240;say([['Zayd (Qahwa)',`One ${n.toLowerCase()}. Bismillah, enjoy.`]])})}
function elevator(f,i){const opts=FLOORS.filter(x=>x!=f).sort((a,b)=>b-a);
  openMenu('Elevator',`You're on the ${FLOORNAME[f].toLowerCase()}.`,opts.map(x=>[FLOORNAME[x],x==-1?'Classrooms, community hall':x==0?'Entrance, gym, prayer hall, Qahwa':'Musallah, library, offices']),k=>{const to=opts[k];const L=ELEV[to][Math.min(i,ELEV[to].length-1)];
    fade(()=>{st.floor=to;me.g.position.set(L[0]+1.1,to*LV,L[1]);zone(FLOORNAME[to])})})}

/* ================= INPUT ================= */
const keys={};let lastDrag=-9;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;
  if($('menu').classList.contains('on')){if(k=='escape'){$('menu').classList.remove('on');paused=false}return}
  if(k=='m'||k=='escape'){e.preventDefault();togglePause()}
  if(paused)return;
  if((k==' '||k=='enter')&&$('subs').textContent){e.preventDefault();nextSub()}
  if(k=='e')action();if(k=='f')bikeToggle()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
let yaw=0,pitch=.42,dist=11,tt=0,fpp=.08,fpOn=false,meHead=null;
// one look handler for mouse and touch: first-person look indoors, orbit camera outside
const lookBy=(dx,dy,ks,kp)=>{yaw-=dx*ks;if(fpOn)fpp=clamp(fpp+dy*kp,-1.15,1.25);else pitch=clamp(pitch+dy*kp,.18,1.25);lastDrag=tt};
let md=null;
$('c').addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'){md={x:e.clientX,y:e.clientY};$('c').setPointerCapture(e.pointerId)}});
$('c').addEventListener('pointermove',e=>{if(md&&e.pointerType=='mouse'){lookBy(e.clientX-md.x,e.clientY-md.y,.006,.004);md={x:e.clientX,y:e.clientY}}});
$('c').addEventListener('pointerup',()=>md=null);
let joy={x:0,y:0},jo=null,look=null;const knob=$('knob'),pad=$('pad');
pad.addEventListener('pointerdown',e=>{jo={x:e.clientX,y:e.clientY};pad.setPointerCapture(e.pointerId);knob.style.display='block';knob.style.left=e.clientX-60+'px';knob.style.top=e.clientY-60+'px'});
pad.addEventListener('pointermove',e=>{if(!jo)return;let dx=e.clientX-jo.x,dy=e.clientY-jo.y;const d=Math.hypot(dx,dy),m=50;if(d>m){dx*=m/d;dy*=m/d}joy={x:dx/m,y:dy/m};knob.firstChild.style.transform=`translate(${dx}px,${dy}px)`});
const jend=()=>{jo=null;joy={x:0,y:0};knob.style.display='none';knob.firstChild.style.transform=''};pad.addEventListener('pointerup',jend);pad.addEventListener('pointercancel',jend);
if(touch){$('c').addEventListener('pointerdown',e=>{if(e.pointerType!='mouse')look={x:e.clientX,y:e.clientY,id:e.pointerId}});
  $('c').addEventListener('pointermove',e=>{if(look&&e.pointerId==look.id){lookBy(e.clientX-look.x,e.clientY-look.y,.008,.005);look.x=e.clientX;look.y=e.clientY}});
  $('c').addEventListener('pointerup',()=>look=null)}
let runHeld=false;
$('bRun').addEventListener('pointerdown',e=>{e.preventDefault();runHeld=true});for(const ev of ['pointerup','pointerleave','pointercancel'])$('bRun').addEventListener(ev,()=>runHeld=false);
$('bAct').addEventListener('click',()=>action());$('bBike').addEventListener('click',()=>bikeToggle());$('bMap').addEventListener('click',()=>togglePause());
let ctx=null;
function action(){if(!playing||paused)return;
  if(praying&&praying.solo){praying=null;setCut(false);setAnim(me,'Idle');return}
  if(busyAct){busyAct.t=0;return}
  if(cut)return;
  if($('subs').textContent&&!ctx){nextSub();return}if(ctx)ctx.fn()}
function bikeToggle(){if(!playing||paused||cut)return;const p=me.g.position;
  if(st.riding){st.riding=false;world.add(bike);bike.position.set(p.x+.9,th(p.x+.9,p.z),p.z);bike.rotation.y=me.g.rotation.y;bike.userData.l.visible=true;me.model.position.y=0;setAnim(me,'Idle');return}
  if(!inside()&&Math.hypot(p.x-bike.position.x,p.z-bike.position.z)<2.6){st.riding=true;me.g.add(bike);bike.position.set(0,0,0);bike.rotation.y=0;bike.userData.l.visible=false}}

/* ================= PAUSE MAP ================= */
let mapF=0,view={x:10,z:-10,s:3};
function togglePause(){if(!playing||cut||$('menu').classList.contains('on'))return;paused=!paused;$('pause').classList.toggle('on',paused);document.body.classList.toggle('menu',paused);if(paused){mapF=inside()?st.floor:0;const p=me.g.position;view.x=p.x;view.z=p.z;view.s=inside()?7:2.6;showTab('map');buildFloors();drawMap();legend();about()}}
$('resume').addEventListener('click',togglePause);
document.querySelectorAll('.tab[data-p]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.p)));
function showTab(p){document.querySelectorAll('.tab[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p==p));$('mapPane').style.display=p=='map'?'flex':'none';$('guidePane').style.display=p=='guide'?'block':'none';if(p=='map')requestAnimationFrame(drawMap)}
function buildFloors(){$('floors').innerHTML=[[1,'Upper'],[0,'Main + outside'],[-1,'Lower']].map(([f,n])=>`<button class="tab ${f==mapF?'on':''}" data-f="${f}">${n}</button>`).join('');
  $('floors').querySelectorAll('button').forEach(b=>b.onclick=()=>{mapF=+b.dataset.f;buildFloors();drawMap();legend()})}
const mc=$('map');
const RCOL={carpet:'#2e6a52',carpet2:'#7a2f3a',cafe:'#9b6c45',gym:'#c98f53',wet:'#9fb6bd',lounge:'#6b5a7c',kitchen:'#b9c0c6',class:'#e2dccb',office:'#8f8a7e',store:'#77736b',hall:'#d4c7ae',lib:'#8c6c4b'};
// floor plan in world units (call inside a transformed context); px = screen pixels per metre
function drawRooms(g,f,px){const lw=v=>v/px,poly=()=>{g.beginPath();FPOLY.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()};
  g.save();poly();g.fillStyle=f==-1?'#c9b48c':f==0?'#d9c9a2':'#d4c4a0';g.fill();g.clip();
  if(f==1)for(const v of VOIDS){g.fillStyle='rgba(30,30,30,.55)';g.fillRect(v.x0,v.z0,v.x1-v.x0,v.z1-v.z0)}
  for(const r of ROOMS.filter(r=>r.f==f)){g.fillStyle=RCOL[r.k]||'#ccc';g.fillRect(r.x0,r.z0,r.x1-r.x0,r.z1-r.z0);g.strokeStyle='#1d1d1d';g.lineWidth=lw(Math.max(1,px*.22));g.strokeRect(r.x0,r.z0,r.x1-r.x0,r.z1-r.z0);
    for(const d of r.d){const hz=Math.abs(d.z-r.z0)<.05||Math.abs(d.z-r.z1)<.05;g.fillStyle=d.lock?'#6b4a33':'#fff';if(hz)g.fillRect(d.x-d.w/2,d.z-.35,d.w,.7);else g.fillRect(d.x-.35,d.z-d.w/2,.7,d.w)}}
  for(const c of CORES){if(f<c.f0||f>c.f1)continue;const r=crect(c,c.a0,c.aE,c.cLo,c.cHi);g.fillStyle='#2f6656';g.fillRect(r.x0,r.z0,r.x1-r.x0,r.z1-r.z0);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=lw(1);
    for(let a=c.a0;a<c.a0+c.rl;a+=.5){const q=crect(c,a,a,c.cLo,c.cHi);g.beginPath();g.moveTo(q.x0,q.z0);g.lineTo(q.x1,q.z1);g.stroke()}}
  for(const [x,z] of ELEV[f]){g.fillStyle='#4b6a8a';g.fillRect(x-1.1,z-1.1,2.2,2.2)}
  g.restore();poly();g.strokeStyle='#1d1d1d';g.lineWidth=lw(Math.max(1.5,px*.35));g.stroke();
  for(const d of EXTDOORS){if(d[3]!=f||!d[4])continue;const hz=Math.abs(d[1]-FP.z0)<.1||Math.abs(d[1]-FP.z1)<.1;g.fillStyle='#f5c518';if(hz)g.fillRect(d[0]-d[2]/2,d[1]-.5,d[2],1);else g.fillRect(d[0]-.5,d[1]-d[2]/2,1,d[2])}}
function wtext(g,t,x,y,fs,col='#fff'){g.font=`800 ${fs}px Archivo,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.75)';g.fillText(t,x+1,y+1);g.fillStyle=col;g.fillText(t,x,y)}
function roomLabels(g,f,XY,px){for(const r of ROOMS.filter(r=>r.f==f)){const fs=clamp(px*1,9,15);if(Math.min(r.x1-r.x0,r.z1-r.z0)*px<fs*2.2)continue;const [x,y]=XY((r.x0+r.x1)/2,(r.z0+r.z1)/2);
  const words=r.n.split(' ');const lines=[];let cur='';const W=Math.max(r.x1-r.x0,r.z1-r.z0)*px*.9;g.font=`800 ${fs}px Archivo`;for(const wd of words){if(g.measureText(cur+' '+wd).width>W&&cur){lines.push(cur);cur=wd}else cur=cur?cur+' '+wd:wd}lines.push(cur);
  lines.forEach((t,i)=>wtext(g,t,x,y+(i-(lines.length-1)/2)*fs*1.1,fs))}
  for(const c of CORES){if(f<c.f0||f>c.f1)continue;const r=crect(c,c.a0,c.aE,c.cLo,c.cHi);const [x,y]=XY((r.x0+r.x1)/2,(r.z0+r.z1)/2);wtext(g,'Stairs',x,y,clamp(px,9,13))}
  if(f==1)for(const v of VOIDS){const [x,y]=XY((v.x0+v.x1)/2,(v.z0+v.z1)/2);wtext(g,v.n,x,y,clamp(px,9,13),'#ddd')}}
const CL={wp:'#e85bd8',P:'#5fbf5f',C:'#c98f53',W:'#4aa3ff',S:'#7a4f2e',E:'#4b6a8a',def:'#f5c518'};
function blip(g,x,y,c,r,letter){g.fillStyle=c;g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();if(letter){g.fillStyle='#000';g.font=`800 ${r*1.15}px Archivo`;g.textAlign='center';g.textBaseline='middle';g.fillText(letter,x,y+1)}}
function arrow(g,x,y,a,r){g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-r);g.lineTo(r*.75,r*.8);g.lineTo(0,r*.35);g.lineTo(-r*.75,r*.8);g.closePath();g.fill();g.stroke();g.restore()}
function northArrow(g,x,y,a){g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-16);g.lineTo(7,6);g.lineTo(0,2);g.lineTo(-7,6);g.closePath();g.fill();g.stroke();g.font='800 14px Archivo';g.textAlign='center';g.fillText('N',0,20);g.restore()}
// screen angle of a world heading on the north-up map
const mapAng=ry=>Math.atan2(Math.sin(ry)*MRc+Math.cos(ry)*-MRs,-(Math.sin(ry)*MRs+Math.cos(ry)*MRc))*-1;
function drawMap(){
  const W=mc.clientWidth,H=mc.clientHeight;if(!W)return;const dpr=Math.min(devicePixelRatio,2);mc.width=W*dpr;mc.height=H*dpr;const g=mc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#3c4430';g.fillRect(0,0,W,H);const s=view.s;
  g.save();g.translate(W/2,H/2);g.rotate(MAPROT);g.scale(s,s);g.translate(-view.x,-view.z);
  g.imageSmoothingEnabled=true;g.drawImage(satImg,WX0,WZ0,WW,WH);
  if(mapF!=0){g.fillStyle='rgba(20,22,18,.45)';g.fillRect(WX0,WZ0,WW,WH)}
  drawRooms(g,mapF,s);g.restore();
  roomLabels(g,mapF,mapXY,s);
  if(mapF==0)for(const z of ZONES){if(z.n=='Masjid grounds')continue;const [x,y]=mapXY(z.x,z.z);wtext(g,z.n,x,y,clamp(s*4,11,18))}
  g.font=`700 ${clamp(s*1.3,9,14)}px Archivo`;for(const d of EXTDOORS){if(d[3]!=mapF||!d[4])continue;const ox=Math.abs(d[0]-FP.x1)<.1?4.5:Math.abs(d[0]-FP.x0)<.1?-4.5:0,oz=Math.abs(d[1]-FP.z0)<.1?-2.5:0;const [x,y]=mapXY(d[0]+ox,d[1]+oz);wtext(g,d[4],x,y,clamp(s*1.3,9,14),'#f5c518')}
  for(const a of ACTS){if(a.hide||(a.inn?a.f!=mapF:mapF!=0))continue;const [x,y]=mapXY(a.x,a.z);blip(g,x,y,CL[a.icon]||CL.def,Math.max(6,Math.min(9,s*1.2)),a.icon)}
  if(st.wp){const [x,y]=mapXY(st.wp.x,st.wp.z);g.globalAlpha=(st.wp.inn?st.wp.f==mapF:mapF==0)?1:.4;blip(g,x,y,CL.wp,9,'');g.globalAlpha=1}
  const p=me.g.position,on=inside()?st.floor==mapF:mapF==0;const [x,y]=mapXY(p.x,p.z);g.globalAlpha=on?1:.45;
  const fx=Math.sin(me.g.rotation.y),fz=Math.cos(me.g.rotation.y);arrow(g,x,y,Math.atan2(fx*MRc-fz*MRs,-(fx*MRs+fz*MRc)),11);g.globalAlpha=1;
  northArrow(g,W-40,H-48,0);
}
let mdrag=null,pinch=null;const ptrs=new Map();
mc.addEventListener('pointerdown',e=>{mc.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});mdrag={x:e.clientX,y:e.clientY,moved:0};if(ptrs.size==2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:view.s}}});
mc.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptrs.size==2){const [a,b]=[...ptrs.values()];view.s=clamp(pinch.s*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,1,16);mdrag.moved=99;drawMap();return}
  if(mdrag){const dx=e.clientX-mdrag.x,dy=e.clientY-mdrag.y;mdrag.moved+=Math.abs(dx)+Math.abs(dy);view.x-=(dx*MRc+dy*MRs)/view.s;view.z-=(-dx*MRs+dy*MRc)/view.s;mdrag.x=e.clientX;mdrag.y=e.clientY;drawMap()}});
mc.addEventListener('pointerup',e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(mdrag&&mdrag.moved<8){const r=mc.getBoundingClientRect();const [x,z]=mapInv(e.clientX-r.left,e.clientY-r.top);
  setWP(x,z,mapF,mapF!=0||inFP(x,z)?1:0)}mdrag=null});
mc.addEventListener('wheel',e=>{e.preventDefault();view.s=clamp(view.s*(e.deltaY<0?1.15:.87),1,16);drawMap()},{passive:false});
$('zin').onclick=()=>{view.s=clamp(view.s*1.3,1,16);drawMap()};$('zout').onclick=()=>{view.s=clamp(view.s/1.3,1,16);drawMap()};$('zme').onclick=()=>{const p=me.g.position;view.x=p.x;view.z=p.z;mapF=inside()?st.floor:0;buildFloors();drawMap();legend()};
function setWP(x,z,f,inn){st.wp=(st.wp&&Math.hypot(st.wp.x-x,st.wp.z-z)<3&&st.wp.f==f)?null:{x,z,f,inn};drawMap();legend()}
function legend(){
  const rooms=ROOMS.filter(r=>r.f==mapF).map(r=>({n:r.n,x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2,f:mapF,inn:1,lock:r.d.every(d=>d.lock),k:r.k}));
  const places=mapF==0?ZONES.filter(z=>z.n!='Masjid grounds').map(z=>({n:z.n,x:z.x,z:z.z,f:0,inn:0})):[];
  const stairs=CORES.filter(c=>mapF>=c.f0&&mapF<=c.f1).map(c=>{const r=crect(c,c.a0,c.aE,c.cLo,c.cHi);return {n:c.n,x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2,f:mapF,inn:1}});
  const btn=(o,i,k,c)=>`<button data-${k}="${i}"><span class="dot" style="background:${c}"></span>${o.n||o.name}${o.lock?' <small>(staff only)</small>':''}</button>`;
  $('legend').innerHTML=(st.wp?'<button data-c="1"><span class="dot" style="background:#e85bd8"></span>Clear waypoint</button>':'')+
   (places.length?`<h3>Outside</h3>${places.map((r,i)=>btn(r,i,'o','#7c8a55')).join('')}`:'')+`<h3>${FLOORNAME[mapF]}</h3>${rooms.map((r,i)=>btn(r,i,'r',RCOL[r.k])).join('')}${stairs.map((r,i)=>btn(r,i,'s','#2f6656')).join('')}`;
  $('legend').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.c){st.wp=null;drawMap();legend();return}
    const t=b.dataset.r!=null?rooms[+b.dataset.r]:b.dataset.s!=null?stairs[+b.dataset.s]:places[+b.dataset.o];
    view.x=t.x;view.z=t.z;st.wp={x:t.x,z:t.z,f:t.f,inn:t.inn};drawMap();legend()});
}
function about(){
  $('guidePane').innerHTML=`<h3 class="big">About this map</h3>
  <p class="note">The grounds follow Loudoun County's public GIS, which is digitized from aerial imagery: the paved lots and every curbed island, the masjid and pavilion footprints, fences, sidewalks, the forest edge, the creek and its branches, neighbouring houses and 4-foot contours for the terrain. Parking stalls are laid out from the island positions, because striping is not in the county data. Trees and wildlife are species of the Loudoun piedmont in December: tulip poplar, oaks holding their brown leaves, red maple, sycamore along the creek, Virginia pine, eastern red cedar, American holly and dogwood; white-tailed deer, gray squirrels, crows, Canada geese, cardinals, mallards and a red-tailed hawk, with cottontails and a fox at dusk.</p>
  <p class="note">Inside, the main and lower levels follow the public ADAMS facility map, scaled so the gym is a full high-school court; the upper level is reconstructed from published descriptions. The building's two chamfered corners follow the county footprint. Prayers face the qibla, east-northeast. Times are representative, not official. People by Quaternius and cars by Kenney, both CC0. Unofficial fan project, not affiliated with the ADAMS Center.</p>
  <p class="note">Levels: classrooms and the community hall downstairs; the musalla, gym, Qahwa Cafe, kitchen and both lobbies on the main level; offices, the library, the balcony over the musalla and the old musalla upstairs.</p>
  <p class="note">Ways in: the main entrance under the tall glass bay on the front lot, the old main entrance through the front wing, the accessible ramp from the back lot up to the terrace, and the basement school entrance off the sunken court. The main prayer hall runs almost the full width of the main level, as the ADAMS site and news coverage describe a large multipurpose hall; there is no dome, matching public listings.</p>
  <p class="note">Things to do outside: kick the soccer ball into the pop-up goal by the playground, pick up litter and bin it, take photos at the photo spots (or of the deer), skip stones and feed the ducks at the creek, make friends with the masjid cat by the dumpster corral, and hold the door for people at the main entrance.</p>
  <p><button class="tab" id="newg">Restart the day</button></p>`;
  $('newg').onclick=()=>{try{localStorage.removeItem('adams-ow3')}catch(e){}location.reload()}}

/* ================= RADAR ================= */
const rc=$('radar'),rg=rc.getContext('2d');
function drawRadar(){
  const W=200,p=me.g.position,pin=inside(),s=pin?5:2.2;rg.clearRect(0,0,W,W);rg.save();rg.beginPath();rg.arc(100,100,100,0,7);rg.clip();
  rg.fillStyle='#3c4430';rg.fillRect(0,0,W,W);rg.save();rg.translate(100,100);rg.rotate(yaw);rg.scale(s,s);rg.translate(-p.x,-p.z);
  rg.drawImage(satImg,WX0,WZ0,WW,WH);if(pin){rg.fillStyle='rgba(20,22,18,.35)';rg.fillRect(p.x-60,p.z-60,120,120);drawRooms(rg,st.floor,s)}rg.restore();
  arrow(rg,100,100,yaw-me.g.rotation.y+Math.PI,9);rg.restore();
  const rot=(dx,dz)=>[dx*Math.cos(yaw)-dz*Math.sin(yaw),dx*Math.sin(yaw)+dz*Math.cos(yaw)];
  const fl=pin?st.floor:0;
  for(const a of ACTS){if(a.hide||(a.inn?!(pin&&a.f==fl):pin))continue;const [u,v]=rot((a.x-p.x)*s,(a.z-p.z)*s);if(Math.hypot(u,v)>88)continue;blip(rg,100+u,100+v,CL[a.icon]||CL.def,6,a.icon)}
  const ev=curEvent();if(ev){const mp=RM('Main prayer hall');let [u,v]=rot((mp.cx-p.x)*s,(mp.cz-p.z)*s);const d=Math.hypot(u,v);if(d>86){u*=86/d;v*=86/d}blip(rg,100+u,100+v,'#5fbf5f',8,'P')}
  if(st.wp){let [u,v]=rot((st.wp.x-p.x)*s,(st.wp.z-p.z)*s);const d=Math.hypot(u,v);if(d>86){u*=86/d;v*=86/d}blip(rg,100+u,100+v,CL.wp,7,'');
    if(st.wp.inn&&(!pin||st.wp.f!=st.floor)){rg.fillStyle='#fff';rg.font='800 11px Archivo';rg.textAlign='center';rg.fillText(st.wp.f>fl?'\u25B2':st.wp.f<fl?'\u25BC':'',100+u+10,100+v-8)}}
  const [nx,ny]=rot(NORTH[0]*88,NORTH[1]*88);rg.fillStyle='#000';rg.beginPath();rg.arc(100+nx,100+ny,9,0,7);rg.fill();rg.fillStyle='#fff';rg.font='800 12px Archivo';rg.textAlign='center';rg.textBaseline='middle';rg.fillText('N',100+nx,100+ny+1);
}

/* ================= LOOP ================= */
const clk=new T.Clock();
const wpm=new T.Group();{const b=new T.Mesh(new T.CylinderGeometry(1,1,10,20,1,true),new T.MeshBasicMaterial({color:'#e85bd8',transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}));b.position.y=5;wpm.add(b);wpm.userData.b=b}S.add(wpm);
function collide(p,list,r){for(let it=0;it<2;it++)for(const [a,b,c,d] of list){if(p.x>a-r&&p.x<b+r&&p.z>c-r&&p.z<d+r){
  const o=[p.x-(a-r),(b+r)-p.x,p.z-(c-r),(d+r)-p.z],m=Math.min(...o);
  if(m==o[0])p.x=a-r;else if(m==o[1])p.x=b+r;else if(m==o[2])p.z=c-r;else p.z=d+r}}
  p.x=clamp(p.x,WX0+2,WX0+WW-2);p.z=clamp(p.z,WZ0+2,WZ0+WH-2)}
function stairY(x,z,y){let best=null,bd=1.15;for(const s of STAIRSEG){if(x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1){const sy=s.y(x,z),d=Math.abs(sy-y);if(d<bd){bd=d;best=sy}}}return best}
let lastEvKey='';
const SKYT=new T.Color('#6f9bc9'),SKYH=new T.Color('#c9d6df'),DUSKT=new T.Color('#4a5a86'),DUSKH=new T.Color('#f0a46a'),NIGHTT=new T.Color('#05070f'),NIGHTH=new T.Color('#1a2234');
let lastLight=-1;
function lighting(){const h=st.clock/3600;const dusk=clamp((h-16.25)/.6,0,1),night=clamp((h-16.95)/.6,0,1);
  const c=DAY.clone().lerp(DUSK,dusk*(1-night)).lerp(NIGHT,night);S.background.copy(c);
  const top=SKYT.clone().lerp(DUSKT,dusk).lerp(NIGHTT,night),hor=SKYH.clone().lerp(DUSKH,dusk*(1-night)).lerp(NIGHTH,night);S.fog.color.copy(hor);
  sun.intensity=.85*(1-night)*(1-dusk*.45);hemi.intensity=.7-.42*night;sun.color.set(dusk>0&&night<1?'#ffb27a':'#fff1d6');hemi.color.set(night>.5?'#9fb0d8':'#f1f6ff');
  const key=Math.round(h*30);if(key==lastLight||!skyMesh)return;lastLight=key;paintSky(top,hor);starPts.material.opacity=night*.9;
  const lit=clamp((h-16.6)/.5,0,1);if(lampHeads){lampHeads.material.color.set(lit>.3?'#fff4d6':'#9a9a94');lampPools.visible=lampCones.visible=lit>.05;lampPools.material.opacity=lit*.85;lampCones.material.opacity=lit*.07;if(roadPools){roadPools.visible=lit>.05;roadPools.material.opacity=lit*.7}}
  if(glassM)glassM.emissive.set('#ffd49a').multiplyScalar(lit*.38);if(sconceM)sconceM.color.set(lit>.3?'#fff0c8':'#9a948a');
  for(const n of NIGHTMATS){if(n.emis){n.m.emissive=n.m.emissive||new T.Color();n.m.emissive.set('#000')}else n.m.color.set(lit>.3?n.night:n.day)}
  S.fog.near=night>.5?60:90;S.fog.far=night>.5?180:260}
function step(){
  const dt=Math.min(clk.getDelta(),.05);tt+=dt;
  if(!built){requestAnimationFrame(step);return}
  const p=me.g.position;
  if($('subs').textContent){subT-=dt;if(subT<=0)nextSub()}
  let moving=0,spd=0;
  const ins0=inside();
  if(playing&&!paused){
    st.clock+=dt*SPEED;
    if(st.cup){st.cupT-=dt;if(st.cupT<=0)st.cup=null}
    const ev=curEvent(),key=ev?ev.n:'';
    if(key&&key!=lastEvKey){lastEvKey=key;
      say([['',ev.k=='jum'?'The hallways fill up. Uncles hurry from the lot, kids get shushed, rugs roll out across the gym.':'The adhan rises through the building: Allahu akbar, Allahu akbar.']])}
    if(!key)lastEvKey='';
    const ph=ev?eventPhase(ev):null;
    for(const c of CONG){const on=!!(ev&&ph.ph!='end'&&(c.area=='main'||ev[c.area])&&(ev.k=='jum'||c.area!='main'||CONG.indexOf(c)%3==0));c.p.g.visible=on;
      if(on){const k=ph.ph=='salah'?ph.pose:ph.ph=='khutbah'?'sit':'stand';if(c.last!=k){applyPose(c.p,k);c.last=k}}}
    imams.forEach((im,i)=>{const on=!!(ev&&ph.ph!='end'&&(i==0||(i==1&&ev.gym)||(i==2&&ev.up)));im.g.visible=on;if(on){if(ph.ph=='khutbah'){applyPose(im,'stand');im.g.rotation.y=Math.PI}else{im.g.rotation.y=0;applyPose(im,ph.ph=='salah'?ph.pose:'stand')}}});
    if(praying&&!praying.solo){if(!ev||ph.ph=='end'){praying=null;setCut(false);setAnim(me,'Idle');say([['','Assalamu alaikum wa rahmatullah. Handshakes all around. Somebody\u2019s uncle squeezes your shoulder.']])}else applyPose(me,ph.ph=='salah'?ph.pose:'sit')}
    if(praying&&praying.solo){praying.t+=dt;let a=0,k='dua';for(const [kk,d] of praying.solo){if(praying.t<a+d){k=kk;break}a+=d}applyPose(me,k);if(praying.t>a){praying=null;setCut(false);setAnim(me,'Idle');say([['','You finish with a quiet dua. It\u2019s the calmest you\u2019ve felt all week.']])}}
    if(busyAct){busyAct.t-=dt;applyPose(me,busyAct.p);if(busyAct.t<=0){const cb=busyAct.cb;busyAct=null;setCut(false);setAnim(me,'Idle');cb&&cb()}}
    if(!cut){
    let ix=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
    let iy=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y;
    const l=Math.hypot(ix,iy);
    const run=keys.shift||runHeld||(touch&&l>.95&&!ins0);
    if(l>.12){ix/=Math.max(1,l);iy/=Math.max(1,l);
      const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
      const dx=fx*iy+rx*ix,dz=fz*iy+rz*ix;spd=st.riding?(run?15:11):(run?7.5:4.2);
      const ox=p.x,oz=p.z;p.x+=dx*spd*dt;p.z+=dz*spd*dt;
      const inNow=inFP(p.x,p.z);
      if(st.riding&&inNow){p.x=ox;p.z=oz;help('Bikes stay outside. Press <kbd>F</kbd> to get off.')}
      else{if(inNow&&!wasInside){st.floor=clamp(Math.round(p.y/LV),-1,1);onStair=false}
        const rr=st.riding?.55:.34;collide(p,inNow?(onStair?SOL.stair:SOL[st.floor]):SOL.out,rr);if(inNow){if(!onStair)collideOB(p,OBSI[st.floor],rr)}else collideOut(p,rr)}
      const want=Math.atan2(dx,dz);let d=want-me.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));me.g.rotation.y+=d*Math.min(1,dt*12);
      moving=1;if(tt-lastDrag>1.2&&!inside()){let dy=Math.atan2(-dx,-dz)-yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));yaw+=dy*dt*(st.riding?1.6:.9)}
    }
    // height: stairs, floors, or the sloping ground outside
    if(inFP(p.x,p.z)){const sy=stairY(p.x,p.z,p.y);if(sy!==null){p.y=sy;onStair=true;const fl=Math.round(p.y/LV);if(Math.abs(p.y-fl*LV)<.05)st.floor=fl}else{onStair=false;st.floor=clamp(Math.round(p.y/LV),-1,1);p.y=st.floor*LV}}
    else{onStair=false;st.floor=0;p.y=th(p.x,p.z)}
    const ins=inside(),rm=ins&&!onStair&&roomAt(p.x,p.z,st.floor);
    if(ins&&moving&&run)heat+=dt*(rm&&rm.k.startsWith('carpet')?1.3:.6);else heat=Math.max(0,heat-dt*.35);
    if(rm&&rm.k.startsWith('carpet')&&st.shoes&&moving){heat+=dt*1.2;if(!st.shoeWarn){st.shoeWarn=1;say([['Uncle','Beta! SHOES! This is the prayer carpet!']])}}else if(!rm||!rm.k.startsWith('carpet'))st.shoeWarn=0;
    if(heat>=3){heat=0;$('flash').classList.add('on');setTimeout(()=>$('flash').classList.remove('on'),400);st.clock+=120;
      say([['Aunty Samira','BETA! We WALK in the masjid. And shoes go on the RACK. Come, let me tell you about my nephew who ran...'],['','(Two minutes later.)']])}
    if(!ins&&!st.shoes&&!st.socksWarn){st.socksWarn=1;say([['','You\u2019re outside in your socks. Your shoes are still on the rack.']])}
    if(ins)st.socksWarn=0;
    if(st.wp&&(st.wp.inn?ins&&st.floor==st.wp.f:!ins)&&Math.hypot(p.x-st.wp.x,p.z-st.wp.z)<2.5){st.wp=null;banner('You\u2019re here','',1400)}
    ctx=null;const fl=ins?st.floor:0;
    if(!ctx&&!onStair){let best=null,bd=9;for(const a of ACTS){const ok=a.inn?(ins&&a.f==fl):!ins;if(!ok||(a.cond&&!a.cond()))continue;const d=Math.hypot(p.x-a.x,p.z-a.z);if(d<a.r&&d<bd){bd=d;best=a}}
      if(best)ctx={t:best.verb(),fn:best.fn}}
    if(!ctx&&!ins&&!st.riding&&Math.hypot(p.x-bike.position.x,p.z-bike.position.z)<2.6)ctx={t:'ride your bike',fn:bikeToggle};
    if(!ctx&&st.riding)ctx={t:'get off the bike',fn:bikeToggle};
    if(!ctx&&!onStair){let best=null,bd=2.3;for(const n of NPCS){if(!n.g.visible)continue;const ok=n.inn?(ins&&n.f==fl):!ins;if(!ok)continue;const d=Math.hypot(n.g.position.x-p.x,n.g.position.z-p.z);if(d<bd){bd=d;best=n}}
      if(best)ctx={t:(best.name&&!/^(Uncle|Aunty)$/.test(best.name)?'talk to ':'say salaam to ')+(best.name||'them'),fn:()=>talk(best),npc:best}}
    help(ctx?`Press <kbd>E</kbd> to ${ctx.t}.`:onStair?'Keep walking to go up or down the stairs.':null);
    const at=ctx?(/^say salaam/.test(ctx.t)?'Salaam':ctx.t.split(' ')[0].replace(/^(\w)/,c=>c.toUpperCase())):'Action';if($('bAct').textContent!=at)$('bAct').textContent=at;
    if(st.riding){setAnim(me,'Sitting');me.model.position.y=-.08}
    else if(moving)setAnim(me,run?'Run':'Walk',run?1.1:spd/2.6);else setAnim(me,'Idle');
    zone(zoneName());
    }else{help(praying&&praying.solo?'Press <kbd>E</kbd> to stop.':busyAct?'Press <kbd>E</kbd> to finish.':null)}
  }
  if(me.cup)me.cup.visible=!!st.cup&&!praying&&!busyAct;
  wasInside=inside();
  const ins=inside(),fl=st.floor,dl=ins?Math.floor((p.y+.6)/LV):0;
  ext.visible=!ins;for(const f of FLOORS){FG[f].visible=ins&&(f<=dl||(f==1&&dl==0));if(FG[f].userData.lv!==(f==dl)){FG[f].userData.lv=(f==dl);for(const l of FG[f].userData.labels)l.visible=f==dl}}
  // first person: signs and labels right in front of your face would fill the screen, so close ones drop out
  if(ins&&FG[dl]){for(const l of FG[dl].userData.labels)if(l.parent===FG[dl])l.visible=!fpOn||Math.abs(l.position.x-cam.position.x)+Math.abs(l.position.z-cam.position.z)>6}
  indoorLight.intensity=ins?.35:0;indoorLight.position.set(p.x,p.y+3.4,p.z);
  // npc AI and animation (only near the player); name tags fade out when the camera is right on top of them
  for(const n of NPCS)if(n.lab){const w=n.g.position;n.lab.visible=false&&(!n.inn||n.f==dl)&&Math.abs(w.x-cam.position.x)+Math.abs(w.z-cam.position.z)>4.5}
  for(const n of NPCS){const g=n.g;
    const wp=g.getWorldPosition(_a),near=Math.abs(wp.x-p.x)+Math.abs(wp.z-p.z)<70&&(n.inn?ins&&n.f<=dl:true);
    if(n.wander&&!n.talkT){const d=Math.hypot(n.tx-g.position.x,n.tz-g.position.z);
      if(d<.3||n.wait>0){n.wait=(n.wait||0)-dt;if(near)setAnim(n,n.anim||'Idle');if(n.wait<=0&&d<.3){const w=n.wander;const q=n.wfn?n.wfn():[w[0]+Math.random()*(w[1]-w[0]),w[2]+Math.random()*(w[3]-w[2])];n.tx=q[0];n.tz=q[1];n.wait=1+Math.random()*4}}
      else{const v=n.spd*dt;g.position.x+=(n.tx-g.position.x)/d*v;g.position.z+=(n.tz-g.position.z)/d*v;g.rotation.y=Math.atan2(n.tx-g.position.x,n.tz-g.position.z);if(!n.inn)g.position.y=th(g.position.x,g.position.z);if(near)setAnim(n,'Walk',n.spd/1.6)}}
    else if(!n.pose&&!n.anim&&n.ry==null){const dx=p.x-wp.x,dz=p.z-wp.z;if(dx*dx+dz*dz<40)g.rotation.y=Math.atan2(dx,dz)}
    if(n.talkT){n.talkT-=dt;const dx=p.x-wp.x,dz=p.z-wp.z;if(!n.pose&&n.anim!='Sitting'){g.rotation.y=Math.atan2(dx,dz);setAnim(n,'Idle')}if(n.talkT<=0)n.talkT=0}
    if(near&&n.mixer&&!n.posed)n.mixer.update(dt)}
  if(me.mixer&&!me.posed)me.mixer.update(dt);
  // cars
  if(!paused){updateCars(dt);faunaUpdate(dt);extrasUpdate(dt);if(waterMat){TX.water.offset.y-=dt*.05;TX.water.offset.x=Math.sin(tt*.3)*.05}SWINGS.forEach((s,i)=>s.rotation.x=Math.sin(tt*1.3+i*1.7)*(.08+.05*i))}
  wpm.visible=!!st.wp&&(st.wp.inn?ins&&fl==st.wp.f:!ins);if(st.wp)wpm.position.set(st.wp.x,st.wp.inn?st.wp.f*LV:th(st.wp.x,st.wp.z),st.wp.z);wpm.userData.b.scale.y=st.wp&&st.wp.inn?.3:1;wpm.userData.b.position.y=st.wp&&st.wp.inn?1.5:5;
  lighting();
  // camera: first person whenever you're inside the masjid, GTA follow camera outside
  const wantFP=ins&&!st.riding;
  {const fv=wantFP?(cam.aspect<1?84:68):55;if(cam.fov!=fv){cam.fov=fv;cam.updateProjectionMatrix()}}
  if(wantFP!=fpOn){fpOn=wantFP;cam.near=fpOn?.05:.3;cam.far=fpOn?220:500;cam.updateProjectionMatrix();me.g.visible=!fpOn;$('reticle').classList.toggle('on',fpOn);if(fpOn)fpp=.08}
  if(fpOn){if(!meHead)meHead=me.g.getObjectByName('Head')||null;
    let ex=p.x,ey=p.y+1.58,ez=p.z;if(meHead&&me.g.children.length){me.g.updateMatrixWorld(true);const h=meHead.getWorldPosition(new T.Vector3());ex=h.x;ey=h.y+.06;ez=h.z}
    let ly=yaw,lp=fpp;if(praying){ly=me.g.rotation.y+Math.PI;lp=.35}else me.g.rotation.y=yaw+Math.PI;
    const fx=-Math.sin(ly),fz=-Math.cos(ly);ex+=fx*.12;ez+=fz*.12;
    const k=Math.min(1,dt*22);cam.position.x+=(ex-cam.position.x)*k;cam.position.y+=(ey-cam.position.y)*k;cam.position.z+=(ez-cam.position.z)*k;
    cam.lookAt(cam.position.x+fx*Math.cos(lp),cam.position.y-Math.sin(lp),cam.position.z+fz*Math.cos(lp))}
  else if(praying&&!praying.solo){cam.position.lerp(new T.Vector3(p.x+2,p.y+4.5,p.z+6),Math.min(1,dt*3));cam.lookAt(p.x,p.y+1,p.z-1)}
  else{const tp=ins?Math.min(1.05,pitch+.08):Math.min(1.42,pitch),td=(ins?6.2:dist)+(st.riding?2:0);
    let tx=p.x+Math.sin(yaw)*td*Math.cos(tp),ty=p.y+1.3+td*Math.sin(tp),tz=p.z+Math.cos(yaw)*td*Math.cos(tp);
    // keep the camera out of the masjid walls and above the ground, like a GTA follow cam
    if(!ins){const hy=p.y+1.3;for(let k=1;k<=14;k++){const t=k/14,x=p.x+(tx-p.x)*t,y=hy+(ty-hy)*t,z=p.z+(tz-p.z)*t;if(inFP(x,z)&&y<2*LV+1.3){const t2=Math.max(.12,(k-1.5)/14);tx=p.x+(tx-p.x)*t2;ty=hy+(ty-hy)*t2;tz=p.z+(tz-p.z)*t2;break}}ty=Math.max(ty,terr(tx,tz)+.6)}
    else{const base=dl*LV,hy=p.y+1.3,inV=(x,z)=>dl==0&&VOIDS.some(v=>x>v.x0&&x<v.x1&&z>v.z0&&z<v.z1);
      const walls=SOL[dl]||[],nw=CAMN[dl]||0,hit=(x,z)=>{if(!inFP(x,z))return true;for(let i=0;i<nw;i++){const b=walls[i];if((b[1]-b[0]<.5||b[3]-b[2]<.5)&&x>b[0]-.12&&x<b[1]+.12&&z>b[2]-.12&&z<b[3]+.12)return true}return false};
      const cap=base+(inV(tx,tz)&&inV(p.x,p.z)?2*LV-.8:LV-.62);ty=Math.min(ty,Math.max(cap,hy+.35));const LN=LINT[dl]||[];
      for(let k=1;k<=18;k++){const t=k/18,x=p.x+(tx-p.x)*t,z=p.z+(tz-p.z)*t,y=hy+(ty-hy)*t-base;if(hit(x,z)||(y>-9&&LN.some(b=>x>b[0]-.1&&x<b[1]+.1&&z>b[2]-.1&&z<b[3]+.1))){const t2=Math.max(.1,(k-1.6)/18);tx=p.x+(tx-p.x)*t2;ty=hy+(ty-hy)*t2;tz=p.z+(tz-p.z)*t2;break}}
      {const hd=Math.hypot(tx-p.x,tz-p.z);if(hd<2.4)ty=Math.max(ty,Math.min(Math.max(cap,hy+.35),hy+.5+(2.4-hd)*1.1))}}
    const k=Math.min(1,dt*8);cam.position.x+=(tx-cam.position.x)*k;cam.position.y+=(ty-cam.position.y)*k;cam.position.z+=(tz-cam.position.z)*k;cam.lookAt(p.x,p.y+1.3,p.z)}
  sun.position.set(p.x-30,p.y+70,p.z+40);sun.target.position.set(p.x,p.y,p.z);
  $('time').textContent=fmt(st.clock);
  const ce=curEvent();$('next').textContent=ce?`${ce.n} in progress`:'';
  {const mt='$'+st.money.toFixed(2),me_=$('money');if(me_.textContent!=mt){if(me_.dataset.i){me_.classList.add('on');clearTimeout(me_._t);me_._t=setTimeout(()=>me_.classList.remove('on'),3500)}me_.dataset.i=1;me_.textContent=mt}}
  $('status').textContent=[st.shoes?'':'Socks only',st.cup?st.cup:'',st.litter?'Trash bag: '+st.litter:'',st.photos?'Photos: '+st.photos:''].filter(Boolean).join(' · ');
  const sN=Math.floor(heat);$('stars').innerHTML=heat>.15?'<b>'+'\u2605'.repeat(sN)+'</b>'+'\u2606'.repeat(5-sN)+'<small>Aunty alert</small>':'';
  $('floorTag').textContent=ins?(onStair?'Stairs':FLOORNAME[fl]):'Outside';
  drawRadar();
  if(DBG&&DBG.view){cam.position.set(...DBG.view.p);cam.lookAt(...DBG.view.t)}
  if(skyMesh){skyMesh.position.copy(cam.position);starPts.position.copy(cam.position)}
  updateLods();
  R.render(S,cam);requestAnimationFrame(step);
}
function talk(n){n.talkT=4;const l=n.lines[n.li%n.lines.length];n.li++;say([[n.name||(n.lines===AUN?'Aunty':n.lines===KID?'Kid':'Uncle'),l]]);n.greeted=true}
let helpHTML='';function help(h){if(h===helpHTML)return;helpHTML=h;const e=$('help');if(h){e.innerHTML=touch?h.replace(/Press <kbd>E<\/kbd> to (\w)/,(m,c)=>c.toUpperCase()).replace(/Press <kbd>F<\/kbd> to/,'Tap Bike to'):h;e.classList.add('on')}else e.classList.remove('on')}
setInterval(()=>{if(playing&&!cut&&built){st.px=me.g.position.x;st.pz=me.g.position.z;st.py=me.g.position.y;st.ry=me.g.rotation.y;st.bx=bike.parent===world?bike.position.x:st.px;st.bz=bike.parent===world?bike.position.z:st.pz;save()}},4000);

/* ================= BOOT ================= */
function apply(d){
  st=Object.assign(fresh(),d);const y=inFP(st.px,st.pz)?st.floor*LV:th(st.px,st.pz);me.g.position.set(st.px,y,st.pz);me.g.rotation.y=st.ry||0;yaw=me.g.rotation.y+Math.PI;
  wasInside=inside();if(!wasInside)st.floor=0;onStair=false;
  if(st.riding){me.g.add(bike);bike.position.set(0,0,0);bike.rotation.y=0;bike.userData.l.visible=false}else{world.add(bike);bike.position.set(st.bx,th(st.bx,st.bz),st.bz)}
  if(mom){mom.c.visible=false;mom.o.x=1e5}lastEvKey=curEvent()?curEvent().n:'';
}
me={g:new T.Group(),B:{},legacy:1,model:new T.Group()};
let saved=null;try{saved=JSON.parse(localStorage.getItem('adams-ow3'))}catch(e){}
const hot=window.claude?.hot;
let bootData=null,ready=false;
function boot(d){bootData=d&&d.clock!=null?d:null;
  const lp=$('load');$('play').disabled=true;
  const run=()=>{try{build()}catch(e){console.error('BUILD '+e.stack);lp.textContent='Build error: '+e.message;return}ready=true;$('play').disabled=false;
    lp.textContent=ASSET.ok?'Ready.':'Ready (simple models: the 3D people could not load).';
    if(bootData){apply(bootData);$('start').classList.add('off');document.body.classList.remove('menu');playing=true}else{apply({});if(saved&&saved.clock!=null)$('cont').hidden=false}
    hot?.snapshot?.(()=>{if(built){st.px=me.g.position.x;st.pz=me.g.position.z;st.py=me.g.position.y;st.ry=me.g.rotation.y}return JSON.parse(JSON.stringify(st))});
    if(DBG)Object.assign(DBG,{onStair:()=>onStair,paintGround,HGH,me,st:()=>st,cam,S,R,T,sat:satImg,terr,th,L2G,GEO,PAV,PLAY,FAUNA,setYaw:v=>{yaw=v},setPitch:v=>{pitch=v},setFpp:v=>{fpp=v},setDist:v=>{dist=v},render:()=>R.render(S,cam),lighting:()=>{lastLight=-1;lighting()},cars:()=>({lot:lotCars,road:roadCars,mom})});
    step()};
  if(!T.GLTFLoader||!T.SkeletonUtils||!T.BufferGeometryUtils){lp.textContent='Loading simple models\u2026';run();return}
  loadAssets(f=>{lp.textContent=`Loading people and cars\u2026 ${Math.round(f*100)}%`}).then(run,run)}
$('play').addEventListener('click',()=>{if(!ready)return;apply({});$('start').classList.add('off');document.body.classList.remove('menu');playing=true;if(mom){mom.s=0;mom.v=0;mom.hold=5;mom.c.visible=true}
  setTimeout(()=>say([['Mom','Call me when you want a ride home. Love you, habibi.']]),1200)});
$('cont').addEventListener('click',()=>{if(!ready)return;apply(saved);$('start').classList.add('off');document.body.classList.remove('menu');playing=true});
const go=()=>hot?.ready?hot.ready(boot):boot(hot?.data??null);
Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]).then(go);
}
