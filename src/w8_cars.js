/* ================= CARS: parked by stall, circling the lots, through-traffic on Sugarland Rd ================= */
const roadCars=[],lotCars=[];let mom=null;
const CARCOL=['#e9e9e9','#1f2125','#8f969c','#3a5a86','#9c2a2a','#d8d2c4'];
// US paint mix: white, black, grey and silver dominate, then blue and red
const PAINT=[['#ecebe6',24],['#1b1c1f',21],['#6d7176',17],['#b8bcc0',15],['#2c3e63',9],['#8e1d1d',8],['#c9bfa8',3],['#3d4a3a',2],['#5a3b2a',1]];
function paint(r){let t=r()*100;for(const [c,w] of PAINT){if((t-=w)<0)return c}return '#ecebe6'}
const CARS_OK=()=>ASSET.cars.filter((c,i)=>i!=5);
function car(k){let g;if(ASSET.cars.length){const L=CARS_OK();const c=L[(k!=null?k:Math.floor(Math.random()*L.length))%L.length];const m=c.neutral?c.neutral.clone():c.mat;if(c.neutral)m.color.set(paint(Math.random));g=new T.Mesh(c.geo,m);g.castShadow=true}
  else{g=new T.Group();box(1.8,.9,4.2,pick(CARCOL),0,.75,0,g,1);box(1.6,.72,2.2,'#24323b',0,1.55,-.2,g,1)}
  g.rotation.order='YXZ';world.add(g);return g}
function mkPath(P,closed){const seg=[];let L=0;const n=closed?P.length:P.length-1;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%P.length];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push({a,b,l,s:L});L+=l}return {seg,L,closed}}
function onPath(pa,s){if(pa.closed)s=((s%pa.L)+pa.L)%pa.L;else s=clamp(s,0,pa.L);let g=pa.seg[pa.seg.length-1];for(const q of pa.seg)if(s<q.s+q.l){g=q;break}
  const t=g.l?(s-g.s)/g.l:0;return {x:g.a[0]+(g.b[0]-g.a[0])*t,z:g.a[1]+(g.b[1]-g.a[1])*t,a:Math.atan2(g.b[0]-g.a[0],g.b[1]-g.a[1])}}
function pose(c,x,z,a){const y=terr(x,z),f=terr(x+Math.sin(a)*1.8,z+Math.cos(a)*1.8),b=terr(x-Math.sin(a)*1.8,z-Math.cos(a)*1.8);c.position.set(x,y,z);c.rotation.set(-Math.atan2(f-b,3.6),a,0)}
function buildCars(){
  const r=seeded(17);const parked=[];
  GEO.stalls.forEach(s=>{if(s[3]?r()<.5:r()<.07)return;const back=r()<.2;const a=s[2]+(back?Math.PI:0)+(r()-.5)*.07;const d=(r()-.5)*.3;parked.push({x:s[0]+Math.sin(s[2])*d,z:s[1]+Math.cos(s[2])*d,a})});
  const put=(q,p)=>{const y=terr(p.x,p.z),f=terr(p.x+Math.sin(p.a)*1.8,p.z+Math.cos(p.a)*1.8),b=terr(p.x-Math.sin(p.a)*1.8,p.z-Math.cos(p.a)*1.8);q.position.set(p.x,y,p.z);q.rotation.set(-Math.atan2(f-b,3.6),p.a,0)};
  const col=new T.Color();
  if(ASSET.cars.length){const L=CARS_OK(),n=L.length,per=L.map(()=>[]);parked.forEach((p,i)=>{p.c=paint(r);per[(i*7+3)%n].push(p)});
    // far chunks swap to a 24-triangle stand-in in the same paint colour
    const lowG=mergeGeos([colorize(new T.BoxGeometry(1.85,.78,4.4).translate(0,.62,0),'#ffffff'),colorize(new T.BoxGeometry(1.6,.58,2.3).translate(0,1.28,-.25),'#2a2e33')]),lowM=new T.MeshLambertMaterial({vertexColors:true});
    // soft contact shadows under every parked car, so they sit on the asphalt
    {const sc=document.createElement('canvas');sc.width=64;sc.height=128;const g=sc.getContext('2d');const gr=g.createRadialGradient(32,64,8,32,64,60);gr.addColorStop(0,'rgba(0,0,0,.62)');gr.addColorStop(.6,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.save();g.scale(1,2);g.beginPath();g.arc(32,32,31,0,7);g.restore();g.fill();
      const sg=new T.PlaneGeometry(2.5,5.2);sg.rotateX(-Math.PI/2);const sm=new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
      chunked(sg,sm,parked,(q,p)=>{q.position.set(p.x,terr(p.x,p.z)+.035,p.z);q.rotation.set(0,p.a,0)},40)}
    per.forEach((list,k)=>{const c=L[k];chunked(c.geo,c.neutral||c.mat,list,(q,p,i,im)=>{put(q,p);if(c.neutral)im.setColorAt(i,col.set(p.c))},40,{castShadow:true,receiveShadow:true,lod:{geo:lowG,mat:lowM,dist:62}})})}
  else{const gB=new T.BoxGeometry(1.8,1.3,4.2);gB.translate(0,.85,0);chunked(gB,new T.MeshLambertMaterial(),parked,(q,p,i,im)=>{put(q,p);im.setColorAt(i,col.set(CARCOL[i%CARCOL.length]))},55)}
  for(const p of parked)obs(p.x,p.z,p.a,2.25,.95);
  // drivers circling for a spot, keeping right
  GEO.loops.forEach((lp,i)=>{const pa=mkPath(lp,true);const n=[2,3,2,1][i]||1;for(let k=0;k<n;k++)lotCars.push({c:car(),pa,s:pa.L*k/n+r()*8,v:0,cruise:2.6+r()*1.4,off:1.55,o:obs(0,0,0,2.25,.95)})});
  // Sugarland Rd, both directions
  const rp=mkPath(ROADP.sug,false);for(let i=0;i<6;i++)roadCars.push({c:car(),pa:rp,s:r()*rp.L,dir:i%2?1:-1,v:12,cruise:11+r()*3,off:3.45,o:obs(0,0,0,2.25,.95)});
  const lp_=mkPath(ROADP.lan,false);roadCars.push({c:car(),pa:lp_,s:r()*lp_.L,dir:1,v:9,cruise:9,off:2.2,o:obs(0,0,0,2.25,.95)});
  // Mom drops you at the main entrance, then leaves by the west driveway and turns onto Sugarland Rd
  {const P=GEO.mom.slice();const end=P[P.length-1];let best=0,bd=1e9;ROADP.sug.forEach((q,i)=>{const d=Math.hypot(q[0]-end[0],q[1]-end[1]);if(d<bd){bd=d;best=i}});
    const off=3.45;
    // right-hand lane for travel along increasing index
    const lane=ROADP.sug.slice(best+1).map((q,i,arr)=>{const a=arr[Math.max(0,i-1)],b=arr[Math.min(arr.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,ang=Math.atan2(dx,dz);return [q[0]-Math.cos(ang)*off,q[1]+Math.sin(ang)*off]});
    mom={c:car(2),pa:mkPath(P.concat(lane),false),s:0,v:0,cruise:6,hold:4,off:0,o:obs(0,0,0,2.25,.95)};const p=onPath(mom.pa,0);pose(mom.c,p.x,p.z,p.a);mom.c.visible=false}
}
function driveCar(k,dt,dir=1,p){
  // brake for the player in front
  const q=onPath(k.pa,k.s),a=dir>0?q.a:q.a+Math.PI;const ox=-Math.cos(a)*k.off,oz=Math.sin(a)*k.off;const x=q.x+ox,z=q.z+oz;
  let tgt=k.cruise;if(p){const dx=p.x-x,dz=p.z-z,fw=dx*Math.sin(a)+dz*Math.cos(a),lat=Math.abs(dx*Math.cos(a)-dz*Math.sin(a));if(fw>0&&fw<9&&lat<1.7)tgt=0;else if(fw>0&&fw<16&&lat<2)tgt=Math.min(tgt,2)}
  k.v+=clamp(tgt-k.v,-6*dt,2.2*dt);k.s+=k.v*dt*dir;pose(k.c,x,z,a);k.o.x=x;k.o.z=z;k.o.a=a;return q}
function updateCars(dt){const p=me.g.position,pp=inside()?null:p;
  for(const k of lotCars)driveCar(k,dt,1,pp);
  for(const k of roadCars){driveCar(k,dt,k.dir,pp);if(k.pa.closed)continue;if(k.s>k.pa.L-2)k.s=2;if(k.s<2)k.s=k.pa.L-2}
  if(mom&&mom.c.visible&&playing&&!paused){if(mom.hold>0){mom.hold-=dt;driveCar(Object.assign(mom,{cruise:0}),dt,1,null)}else{mom.cruise=mom.s>mom.pa.L*.25?12:5;driveCar(mom,dt,1,pp);if(mom.s>=mom.pa.L-1){mom.c.visible=false;mom.o.x=1e5}}}}
