/* ================= ROAD, FENCES, PAVILION, PLAYGROUND, NEIGHBOURS ================= */
function ribbon(pts,width,map,vrep,lift,key){const out=[];let acc=0;const P=[];
  // resample every 3 m
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/3));for(let k=0;k<n;k++)P.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}P.push(pts[pts.length-1]);
  const pos=[],uv=[],idx=[];for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L;if(i)acc+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
    for(const s of [-1,1]){const x=P[i][0]+nx*width/2*s,z=P[i][1]+nz*width/2*s;pos.push(x,terr(x,z)+lift,z);uv.push(s<0?0:1,acc/vrep)}}
  for(let i=0;i<P.length-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.receiveShadow=true;world.add(m);return P}
const ROADP={};let poleLights=[],roadPools=null;
function buildRoad(){
  ROADP.sug=ribbon(GEO.road,13.5,TX.road,12,.06);ROADP.lan=ribbon(GEO.lander,9,TX.road2,12,.045);
  // wooden utility poles on the masjid side with cobra-head street lights and sagging wires
  const P=ROADP.sug;let acc=0,last=-99,poles=[];
  for(let i=1;i<P.length;i++){acc+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(acc-last<48)continue;last=acc;const a=P[i-1],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    const nx=dz/L,nz=-dx/L;const x=b[0]+nx*9.6,z=b[1]+nz*9.6;if(x<WX0+3||x>WX0+WW-3||z<WZ0+3||z>WZ0+WH-3)continue;const y=terr(x,z);
    bbox('upole',M('#6b5640'),.3,11.5,.3,x,y+5.75,z);bbox('upole',M('#6b5640'),.14,.14,2.4,x,y+10.6,z,Math.atan2(dx,dz)+Math.PI/2);
    const arm=new T.CylinderGeometry(.05,.05,2.6,6);arm.rotateZ(Math.PI/2);arm.rotateY(Math.atan2(-nx,-nz)-Math.PI/2);arm.translate(x-nx*1.3,y+8.6,z-nz*1.3);bpush('upole',M('#6b5640'),arm);
    bbox('cobra',M('#8e9296'),.35,.18,.75,x-nx*2.6,y+8.5,z-nz*2.6,Math.atan2(-nx,-nz));poleLights.push([x-nx*2.6,z-nz*2.6]);
    solC('out',x,z,.2,.2);poles.push([x,y+10.6,z,Math.atan2(dx,dz)+Math.PI/2])}
  const wp=[];for(let i=0;i<poles.length-1;i++){const a=poles[i],b=poles[i+1];for(const o of [-1,0,1]){const ox=Math.sin(a[3])*o*1.05,oz=Math.cos(a[3])*o*1.05;for(let k=0;k<12;k++){const t0=k/12,t1=(k+1)/12;
    const s=t=>[a[0]+(b[0]-a[0])*t+ox,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*1.1,a[2]+(b[2]-a[2])*t+oz];wp.push(...s(t0),...s(t1))}}}
  const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wp,3));world.add(new T.LineSegments(wg,new T.LineBasicMaterial({color:'#222'})));
  roadPools=new T.InstancedMesh(new T.PlaneGeometry(24,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:TX.pool,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,color:'#ffd9a0'}),Math.max(1,poleLights.length));
  const q=new T.Object3D();poleLights.forEach(([x,z],i)=>{q.position.set(x,terr(x,z)+.09,z);q.updateMatrix();roadPools.setMatrixAt(i,q.matrix)});roadPools.count=poleLights.length;roadPools.visible=false;roadPools.renderOrder=5;world.add(roadPools);
}
function buildFences(){
  const chainM=new T.MeshLambertMaterial({map:TX.chain,transparent:true,alphaTest:.3,side:T.DoubleSide,depthWrite:true,color:'#3a4a3e'});
  const pickM=new T.MeshLambertMaterial({map:TX.picket,transparent:true,alphaTest:.3,side:T.DoubleSide});
  const woodM=new T.MeshLambertMaterial({map:TX.wood});
  const panels={chain:[],rail:[]};
  for(const f of GEO.fences){const H=f.k=='rail'?1.25:1.85;for(let i=0;i<f.p.length-1;i++){const a=f.p[i],b=f.p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.2)continue;const n=Math.max(1,Math.ceil(L/(f.k=='wood'?2.4:3)));const ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
      obs((a[0]+b[0])/2,(a[1]+b[1])/2,ang,L/2,.12);
      for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,y=terr(x,z);
        if(f.k=='wood')bbox('fpostW',woodM,.11,H+.1,.11,x,y+(H+.1)/2-.05,z,ang);else{const g=new T.CylinderGeometry(.03,.03,H+.15,6);g.translate(x,y+(H+.15)/2-.05,z);bpush('fpost',M('#2e3430'),g)}
        if(k<n){const x2=a[0]+(b[0]-a[0])*(k+1)/n,z2=a[1]+(b[1]-a[1])*(k+1)/n,y2=terr(x2,z2),sl=Math.hypot(x2-x,z2-z);
          if(f.k=='wood'){const g=new T.BoxGeometry(.04,H,sl);const pa=g.attributes.position;for(let v=0;v<pa.count;v++){const t=pa.getZ(v)/sl+.5;pa.setY(v,pa.getY(v)+H/2+(y*(1-t)+y2*t))}
              const uv=g.attributes.uv;for(let v=0;v<uv.count;v++)uv.setXY(v,uv.getX(v)*sl/1.2,uv.getY(v));g.rotateY(ang);g.translate((x+x2)/2,0,(z+z2)/2);bpush('fwood',woodM,g)}
          else{const pos=[x,y,z,x2,y2,z2,x2,y2+H,z2,x,y+H,z],uv=[0,0,sl/(f.k=='chain'?.6:.25),0,sl/(f.k=='chain'?.6:.25),f.k=='chain'?H/.6:1,0,f.k=='chain'?H/.6:1];
            const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();panels[f.k].push(g);
            if(f.k=='chain')bseg('frail',M('#2e3430'),x,z,x2,z2,.05,.05,(y+y2)/2+H-.03)}}}}}
  for(const k in panels)if(panels[k].length){const m=new T.Mesh(mergeGeos(panels[k]),k=='chain'?chainM:pickM);m.castShadow=false;world.add(m)}
}
function hipRoof(L,W,h,over){// ridge along local x
  const l=L/2+over,w=W/2+over,r=Math.max(0,l-w);const v=[[-l,0,-w],[l,0,-w],[l,0,w],[-l,0,w],[-r,h,0],[r,h,0]];const f=[[0,4,5,1],[1,5,2],[2,5,4,3],[3,4,0]];
  const pos=[],uv=[];const tri=(a,b,c)=>{for(const i of [a,b,c]){pos.push(...v[i]);uv.push(v[i][0]/2,v[i][2]/2+v[i][1]/2)}};
  for(const q of f){if(q.length==4){tri(q[0],q[1],q[2]);tri(q[0],q[2],q[3])}else tri(q[0],q[1],q[2])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  // faces were wound for -y; flip if needed
  const n=g.attributes.normal;if(n.getY(0)<0){const p=g.attributes.position.array;for(let i=0;i<p.length;i+=9){for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t}}g.attributes.position.needsUpdate=true;g.computeVertexNormals()}
  return g}
function place(geo,o,y){geo.rotateY(o.a-Math.PI/2);geo.translate(o.x,y,o.z);return geo}
function buildPavilion(){
  const o=PAV,y0=terr(o.x,o.z);PAVY=y0+.2;const L=o.l,W=o.w;const P=(lx,lz)=>obbW(o,lx,lz);
  const slab=new T.BoxGeometry(L,1.2,W);bpush('pslab',new T.MeshLambertMaterial({map:TX.precast}),place(slab,o,PAVY-.6));
  const postM=new T.MeshLambertMaterial({map:TX.wood,color:'#b08a60'});const nP=Math.round(L/4);
  for(let i=0;i<=nP;i++)for(const s of [-1,1]){const lx=-L/2+.4+i*(L-.8)/nP,lz=s*(W/2-.4);const [x,z]=P(lx,lz);bbox('ppost',postM,.32,3.1,.32,x,PAVY+1.55,z,o.a);solC('out',x,z,.2,.2)}
  for(const s of [-1,1]){const [x,z]=P(0,s*(W/2-.4));bbox('pbeam',postM,.25,.4,L,x,PAVY+3.25,z,o.a)}
  for(let i=0;i<=nP;i++){const [x,z]=P(-L/2+.4+i*(L-.8)/nP,0);bbox('pbeam',postM,.2,.3,W,x,PAVY+3.3,z,o.a+Math.PI/2)}
  const roof=hipRoof(L,W,3.2,.7);const rm=new T.Mesh(place(roof,o,PAVY+3.4),new T.MeshLambertMaterial({map:TX.metalRoof,side:T.DoubleSide}));rm.castShadow=true;rm.receiveShadow=true;world.add(rm);
  {const [x,z]=P(0,0);const cup=hipRoof(2.2,2.2,1.1,.25);world.add(Object.assign(new T.Mesh(place(cup,o,PAVY+6.55),M('#7a2c20')),{castShadow:true}));bbox('pcup',M('#efe6d4'),1.6,.9,1.6,x,PAVY+6.2,z,o.a)}
  // picnic tables in two rows, a brick grill station, charcoal grills, bins, a fountain, string lights
  const tM=new T.MeshLambertMaterial({map:TX.wood,color:'#9c7a52'});
  for(let i=0;i<6;i++)for(const s of [-1,1]){const lx=-L/2+4+i*(L-8)/5,lz=s*2.6;const [x,z]=P(lx,lz);const a=o.a+Math.PI/2;
    bbox('ptab',tM,.8,.06,2.4,x,PAVY+.76,z,a);for(const d of [-.62,.62]){const [sx,sz]=[x+Math.cos(a)*d*0+Math.sin(o.a)*0,z];const [bx,bz]=obbW(o,lx,lz+d);bbox('ptab',tM,.28,.05,2.4,bx,PAVY+.45,bz,a)}
    bbox('ptabl',M('#3b3b3b'),.06,.75,1.9,x,PAVY+.38,z,a);obs(x,z,o.a,.75,1.25)}
  {const [x,z]=P(-L/2+1.2,0);bbox('pgrill',M('#8a4a36'),1.4,.95,3,x,PAVY+.47,z,o.a+Math.PI/2);bbox('pgrill',M('#2a2a2a'),1.2,.08,2.6,x,PAVY+.98,z,o.a+Math.PI/2);obs(x,z,o.a+Math.PI/2,1.5,.7);GRILL=[x,z]}
  for(const s of [-1,1]){const [x,z]=P(L/2+1.6,s*3);const y=terr(x,z);const g=new T.CylinderGeometry(.04,.04,1,6);g.translate(x,y+.5,z);bpush('cgrill',M('#2a2a2a'),g);bbox('cgrill',M('#2a2a2a'),.6,.25,.4,x,y+1.1,z,o.a)}
  for(const [lx,lz] of [[-L/2-1,W/2+.6],[L/2+.8,-W/2-.6],[0,W/2+.7]]){const [x,z]=P(lx,lz);const y=terr(x,z);const g=new T.CylinderGeometry(.32,.3,.95,10);g.translate(x,y+.47,z);bpush('bin',M('#3f5f4a'),g);solC('out',x,z,.3,.3)}
  const lights=[];for(const s of [-1,1])for(let i=0;i<=24;i++){const lx=-L/2+.4+i*(L-.8)/24,sag=Math.sin(((i%(24/nP*1))/(24/nP))*Math.PI)*.25;const [x,z]=P(lx,s*(W/2-.6));lights.push([x,PAVY+3.0-sag,z])}
  const lg=new T.InstancedMesh(new T.SphereGeometry(.05,6,4),new T.MeshBasicMaterial({color:'#fff1c4'}),lights.length);const q=new T.Object3D();lights.forEach((p,i)=>{q.position.set(...p);q.updateMatrix();lg.setMatrixAt(i,q.matrix)});world.add(lg);NIGHTMATS.push({m:lg.material,day:'#bdb6a0',night:'#fff1c4'});
}
let GRILL=[0,0],SWINGS=[];
function buildPlayground(){
  const o=PLAY,y0=terr(o.x,o.z);const P=(lx,lz)=>obbW(o,lx,lz);const tim=new T.MeshLambertMaterial({map:TX.wood,color:'#8a6a48'});
  for(const [lx,lz,l,w] of [[0,-o.w/2,o.l,.25],[0,o.w/2,o.l,.25],[-o.l/2,0,.25,o.w],[o.l/2,0,.25,o.w]]){const [x,z]=P(lx,lz);bbox('ptim',tim,w,.25,l,x,terr(x,z)+.08,z,o.a+Math.PI/2)}
  const G='#2f6b4a',Y='#e2b33a',B='#2f6fb3',Rd='#c0392b';
  // play structure: two decks, roof, slide, climbing wall, bridge
  const deck=(lx,lz,h,s)=>{const [x,z]=P(lx,lz);const y=terr(x,z);for(const [a,b] of [[-s,-s],[-s,s],[s,-s],[s,s]]){const [px,pz]=P(lx+a,lz+b);bbox('pg',M(G),.14,h+1.9,.14,px,y+(h+1.9)/2,pz,o.a)}bbox('pgd',M('#6b5a48'),s*2,.08,s*2,x,y+h,z,o.a);
    for(const sd of [-1,1]){const [rx,rz]=P(lx,lz+sd*s);bbox('pgr',M(G),s*2,.06,.05,rx,y+h+.9,rz,o.a+Math.PI/2)}solC('out',x,z,s*.8,s*.8);return [x,y,z]};
  const d1=deck(-3,-1,1.5,1.1),d2=deck(1.6,-1,1.0,.9);
  {const r=hipRoof(2.6,2.6,1,.15);world.add(Object.assign(new T.Mesh(place(r,o,d1[1]+3.4).translate(...[0,0,0]),M('#2a5a3f')),{castShadow:true}));const rr=world.children[world.children.length-1];rr.position.set(d1[0]-o.x,0,d1[2]-o.z)}
  {const [x,z]=P(-3,1.6);const y=terr(x,z);const g=new T.BoxGeometry(.9,.08,3.4);g.rotateX(-.5);g.rotateY(o.a-Math.PI/2+Math.PI/2);g.translate(x,y+.78,z);bpush('slide',M(Y),g)}
  {const [x,z]=P(-.7,-1);bbox('bridge',M('#6b5a48'),1.2,.06,1.6,x,d2[1]+1.25,z,o.a+Math.PI/2)}
  {const [x,z]=P(1.6,.25);bbox('cwall',M(B),1.6,1.2,.12,x,terr(x,z)+.6,z,o.a+Math.PI/2+Math.PI/2)}
  // swing set
  const sw=P(4.5,2.8);const sy=terr(sw[0],sw[1]);for(const lx of [2.2,6.8]){for(const s of [-1,1]){const [x,z]=P(lx,2.8+s*.9);const g=new T.CylinderGeometry(.05,.05,2.6,6);g.rotateX(s*.33);g.rotateY(o.a-Math.PI/2+Math.PI/2);g.translate(x,sy+1.2,z);bpush('swing',M(G),g)}}
  {const [x,z]=P(4.5,2.8);const g=new T.CylinderGeometry(.06,.06,4.8,8);g.rotateZ(Math.PI/2);g.rotateY(o.a-Math.PI/2);g.translate(x,sy+2.45,z);bpush('swing',M(G),g)}
  for(let i=0;i<3;i++){const [x,z]=P(3.2+i*1.3,2.8);const gr=new T.Group();gr.position.set(x,sy+2.45,z);gr.rotation.y=o.a-Math.PI/2;
    for(const s of [-.22,.22]){const c=box(.02,1.95,.02,'#777',s,-.97,0,gr)}box(.5,.05,.2,['#222',Rd,B][i],0,-1.95,0,gr);world.add(gr);SWINGS.push(gr)}
  solC('out',...P(2.2,2.8),.15,.15);solC('out',...P(6.8,2.8),.15,.15);
  // spring riders and a bench
  for(const [lx,lz,c] of [[5,-3.5,Rd],[6.5,-3.2,Y]]){const [x,z]=P(lx,lz);const y=terr(x,z);const g=new T.CylinderGeometry(.08,.08,.5,6);g.translate(x,y+.25,z);bpush('spring',M('#888'),g);bbox('rider',M(c),.3,.35,.7,x,y+.65,z,o.a)}
  {const [x,z]=P(-6,4.6);const y=terr(x,z);bbox('bench',M('#6b4a33'),.45,.06,1.8,x,y+.45,z,o.a+Math.PI/2);bbox('bench',M('#2a2a2a'),.5,.45,.08,x,y+.22,z,o.a)}
}
function buildHouses(){
  const wallM=new T.MeshLambertMaterial({map:TX.siding,vertexColors:true});const roofM=new T.MeshLambertMaterial({map:TX.shingle,vertexColors:true});
  const r=seeded(61);const walls=[],roofs=[];const cols=['#d8d2c2','#c9c0ae','#b8c2c8','#e4e0d4','#c7b89b','#a9b4a4','#d9cfb8','#9aa8b2'];
  for(const h of GEO.houses){const area=h.l*h.w;if(h.x<WX0-30||h.x>WX0+WW+30||h.z<WZ0-30||h.z>WZ0+WH+30)continue;const shed=area<30;const ht=shed?2.4:(r()<.3?5.6:6.4);
    const ys=h.r.map(p=>terr(clamp(p[0],WX0,WX0+WW),clamp(p[1],WZ0,WZ0+WH)));const y0=Math.min(...ys)-.3,y1=Math.max(...ys);
    const sh=new T.Shape(h.r.map(p=>new T.Vector2(p[0],-p[1])));const g=new T.ExtrudeGeometry(sh,{depth:ht+(y1-y0),bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y0,0);
    // world-space uv: 3 m per window bay horizontally, 3 m per storey
    const pa=g.attributes.position,nn=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const hz=Math.abs(nn.getX(i))>Math.abs(nn.getZ(i));uv.setXY(i,(hz?z:x)/3,(y-y1)/3+.05)}
    colorize(g,cols[(r()*cols.length)|0]);walls.push(g);
    const roof=hipRoof(h.l,h.w,shed?.8:Math.min(3.2,h.w*.38),.35);roof.rotateY(h.a-Math.PI/2);roof.translate(h.x,y1+ht,h.z);colorize(roof,['#c9c9ce','#d8cbbd','#b9bfc4','#e0d2c0','#a8a2a0'][(r()*5)|0]);roofs.push(roof);
    obs(h.x,h.z,h.a,h.l/2,h.w/2)}
  const wm=new T.Mesh(mergeGeos(walls),wallM);wm.castShadow=wm.receiveShadow=true;const rm=new T.Mesh(mergeGeos(roofs),roofM);rm.castShadow=rm.receiveShadow=true;world.add(wm,rm);
  NIGHTMATS.push({m:wallM,emis:1});
}
