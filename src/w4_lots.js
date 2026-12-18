/* ================= PARKING LOTS: curbs, paint, signs, light poles ================= */
const NIGHTMATS=[];let lampHeads=null,lampPools=null,lampCones=null;
function buildLots(){
  const curbM=new T.MeshLambertMaterial({vertexColors:true});
  const ringCurb=(ring,col,h=.15)=>{for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[j],b=ring[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const n=Math.max(1,Math.ceil(L/3));
    for(let k=0;k<n;k++){const x1=a[0]+(b[0]-a[0])*k/n,z1=a[1]+(b[1]-a[1])*k/n,x2=a[0]+(b[0]-a[0])*(k+1)/n,z2=a[1]+(b[1]-a[1])*(k+1)/n;if(inFP((x1+x2)/2,(z1+z2)/2)||inFP(x1,z1)||inFP(x2,z2))continue;const y=Math.min(terr(x1,z1),terr(x2,z2));bseg('curb',curbM,x1,z1,x2,z2,.16,h+.12,y-.1,col)}}};
  GEO.pave.forEach((r,i)=>ringCurb(r,i==0?'#b9b4a8':'#bcb7ab'));
  GEO.islands.forEach((r,i)=>{if(i==3)ringCurb(r,'#d1ad3c')});
  // stall striping, draped on the terrain
  const lineG=[];for(const l of GEO.lines)drapeStrip(lineG,l[0],l[1],l[2],l[3],.11,.035,0,1,3);
  const paintM=new T.MeshLambertMaterial({color:'#e9e7df',polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const lm=new T.Mesh(mergeGeos(lineG),paintM);lm.receiveShadow=true;world.add(lm);
  // accessible stalls: blue field with the symbol, sign at the head of the stall
  const adaG=[],adaS=[];for(const s of GEO.stalls){if(!s[3])continue;const fx=Math.sin(s[2]),fz=Math.cos(s[2]);
    drapeStrip(adaG,s[0]-fx*1.2,s[1]-fz*1.2,s[0]+fx*.4,s[1]+fz*.4,1.5,.04,0,1,2);
    const hx=s[0]+fx*2.9,hz=s[1]+fz*2.9;const y=terr(hx,hz);bbox('post',M('#8a8f93'),.06,2.2,.06,hx,y+1.1,hz);bbox('adaSign',new T.MeshLambertMaterial({map:TX.ada}),.32,.42,.03,hx,y+1.9,hz,s[2]+Math.PI)}
  if(adaG.length){const m=new T.Mesh(mergeGeos(adaG),new T.MeshLambertMaterial({map:TX.ada,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.receiveShadow=true;world.add(m)}
  // aisle arrows, crosswalks, stop bars
  const decalM=(map,tr)=>new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  const arG=[];for(const a of GEO.arrows){const fx=Math.sin(a[2]),fz=Math.cos(a[2]);drapeStrip(arG,a[0]-fx*1.6,a[1]-fz*1.6,a[0]+fx*1.6,a[1]+fz*1.6,1.2,.04,0,1,2)}
  world.add(new T.Mesh(mergeGeos(arG),decalM(TX.arrow)));
  const zg=[];for(const c of GEO.xwalks){const fx=Math.sin(c[4]),fz=Math.cos(c[4]);const g=drapeStrip(zg,c[0]-fx*c[2]/2,c[1]-fz*c[2]/2,c[0]+fx*c[2]/2,c[1]+fz*c[2]/2,c[3],.045,0,c[2]/1.6,3);
    const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getY(i),uv.getX(i))}}
  world.add(new T.Mesh(mergeGeos(zg),decalM(TX.zebra)));
  const sg=[],stg=[];for(const c of GEO.stopbars){const fx=Math.sin(c[4]),fz=Math.cos(c[4]);drapeStrip(sg,c[0]-fx*c[2]/2,c[1]-fz*c[2]/2,c[0]+fx*c[2]/2,c[1]+fz*c[2]/2,c[3],.04,0,1,2);
    const nx=-fz,nz=fx;const px=c[0]+nx*-2.2,pz=c[1]+nz*-2.2;const g=drapeStrip(stg,px-fx*2,pz-fz*2,px+fx*2,pz+fz*2,1,.04,0,1,2);
    const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getY(i),1-uv.getX(i))}
    // stop sign on the right of the exit
    const sx=c[0]+fx*(c[2]/2+.9)+nx*-.8,sz=c[1]+fz*(c[2]/2+.9)+nz*-.8,y=terr(sx,sz);bbox('post',M('#8a8f93'),.06,2.3,.06,sx,y+1.15,sz);
    const oct=new T.CylinderGeometry(.38,.38,.04,8);oct.rotateX(Math.PI/2);oct.rotateZ(Math.PI/8);oct.rotateY(Math.atan2(nx,nz)+Math.PI);oct.translate(sx,y+2.2,sz);bpush('stopSign',M('#c02a2a'),oct)}
  world.add(new T.Mesh(mergeGeos(sg),paintM));world.add(new T.Mesh(mergeGeos(stg),decalM(TX.stop)));
  // speed bumps
  for(const c of GEO.bumps){const y=terr(c[0],c[1]);const g=new T.CylinderGeometry(.3,.3,c[2],10,1,false,0,Math.PI);g.rotateZ(Math.PI/2);g.scale(1,.25,1);g.rotateY(c[4]+Math.PI/2);g.translate(c[0],y,c[1]);bpush('bump',M('#d9b43a'),g)}
  // light poles: 9 m bronze poles with LED shoebox heads; light pools at night
  const nL=GEO.lamps.reduce((a,l)=>a+l[2],0);
  const poleG=mergeGeos([(()=>{const g=new T.CylinderGeometry(.36,.42,.75,10);g.translate(0,.37,0);return g})(),(()=>{const g=new T.CylinderGeometry(.075,.11,8.4,8);g.translate(0,.75+4.2,0);return g})()]);
  const poles=new T.InstancedMesh(poleG,new T.MeshLambertMaterial({color:'#4a4038'}),GEO.lamps.length);poles.castShadow=true;
  const armG=new T.BoxGeometry(.08,.08,1.3);armG.translate(0,9.05,.65);const headG=new T.BoxGeometry(.55,.16,.85);headG.translate(0,9.0,1.5);const lensG=new T.BoxGeometry(.48,.02,.74);lensG.translate(0,8.91,1.5);
  const arms=new T.InstancedMesh(mergeGeos([armG,headG]),new T.MeshLambertMaterial({color:'#3f3a34'}),nL);arms.castShadow=true;
  lampHeads=new T.InstancedMesh(lensG,new T.MeshBasicMaterial({color:'#9a9a94'}),nL);
  lampPools=new T.InstancedMesh(new T.PlaneGeometry(22,22).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:TX.pool,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),nL);
  const coneG=new T.ConeGeometry(3.6,8.6,24,1,true);coneG.translate(0,-4.3+8.9,0);
  const coneT=ctex((()=>{const c=cvs(8,128),g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#fff');gr.addColorStop(.5,'#5a5448');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,8,128);return c})());
  lampCones=new T.InstancedMesh(coneG,new T.MeshBasicMaterial({color:'#ffe2a8',map:coneT,transparent:true,opacity:.05,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),nL);
  const q=new T.Object3D();let k=0;
  GEO.lamps.forEach(([x,z,h,a],i)=>{const y=terr(x,z);q.position.set(x,y,z);q.rotation.set(0,a,0);q.scale.set(1,1,1);q.updateMatrix();poles.setMatrixAt(i,q.matrix);solC('out',x,z,.3,.3);
    for(let j=0;j<h;j++){const aa=a+j*Math.PI;q.rotation.set(0,aa,0);q.position.set(x,y,z);q.updateMatrix();arms.setMatrixAt(k,q.matrix);lampHeads.setMatrixAt(k,q.matrix);
      const px=x+Math.sin(aa)*1.5,pz=z+Math.cos(aa)*1.5;q.position.set(px,terr(px,pz)+.06,pz);q.rotation.set(0,0,0);q.updateMatrix();lampPools.setMatrixAt(k,q.matrix);
      q.position.set(px,terr(px,pz)+.1,pz);q.position.y=y;q.updateMatrix();lampCones.setMatrixAt(k,q.matrix);k++}});
  lampPools.visible=lampCones.visible=false;lampPools.renderOrder=lampCones.renderOrder=5;
  world.add(poles,arms,lampHeads,lampPools,lampCones);
  // monument sign by the main driveway, wheel-chair ramp curb cuts are implied by the crosswalks
  {const [x,z]=L2G(14,88.5);const y=terr(x,z);const a=Math.atan2(LVV[0],LVV[1]);bbox('stone',M('#8d8172'),4.6,1.3,.7,x,y+.65,z,a);const p=new T.Mesh(new T.PlaneGeometry(4,1.25),new T.MeshLambertMaterial({map:TX.monument}));
    p.position.set(x+Math.sin(a)*.36,y+1.7,z+Math.cos(a)*.36);p.rotation.y=a;world.add(p);bbox('stone',M('#8d8172'),4.6,.16,.8,x,y+2.4,z,a);
    const p2=p.clone();p2.position.set(x-Math.sin(a)*.36,y+1.7,z-Math.cos(a)*.36);p2.rotation.y=a+Math.PI;world.add(p2);bbox('stone2',M('#5d6b5e'),4.2,1.2,.6,x,y+1.7,z,a);obs(x,z,a+Math.PI/2,2.3,.4)}
  // trash and recycling corral, bike rack, a bench by the main entrance
  for(const s of GEO.sheds){const y=terr(s.x,s.z);const a=s.a;bbox('cmu',M('#9c968a'),s.w,2,s.l,s.x,y+1,s.z,a);obs(s.x,s.z,a,s.l/2,s.w/2);
    bbox('dump',M('#2f5a3e'),Math.min(1.8,s.w-.5),1.4,Math.min(2.2,s.l-.6),s.x,y+2.05,s.z,a)}
  const rack=(x,z,a)=>{const y=terr(x,z);for(let i=0;i<5;i++){const g=new T.TorusGeometry(.42,.035,6,14,Math.PI);g.rotateY(a+Math.PI/2);const o=i*.75-1.5;g.translate(x+Math.sin(a)*o,y,z+Math.cos(a)*o);bpush('rack',M('#7b8288'),g)}obs(x,z,a,1.9,.15)};
  rack(30.5,-.5,0);
  for(const [x,z,a] of [[28.6,-19,0],[-30.5,-12.5,0]]){const y=terr(x,z);bbox('bench',M('#6b4a33'),.45,.06,1.8,x,y+.45,z,a);bbox('bench',M('#6b4a33'),.08,.45,1.8,x+.2,y+.7,z,a);bbox('bench',M('#2a2a2a'),.5,.45,.08,x,y+.22,z-.8,a);bbox('bench',M('#2a2a2a'),.5,.45,.08,x,y+.22,z+.8,a);obs(x,z,a,.9,.3)}
}
