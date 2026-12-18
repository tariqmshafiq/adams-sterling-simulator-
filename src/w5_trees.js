/* ================= TREES: bare winter hardwoods and evergreens of the Loudoun piedmont =================
   0 tulip poplar, 1 oak (keeps brown leaves in winter), 2 red maple, 3 sycamore, 4 Virginia pine,
   5 eastern red cedar, 6 American holly, 7 dogwood, 8 Callery pear (parking islands), 9 Leyland cypress */
const SPEC=[
 {n:'Tulip poplar',h:24,r:.36,cb:11,cw:9,ch:13,limbs:9,up:.95,crown:'pop',bark:'bark'},
 {n:'Oak',h:17,r:.42,cb:4.5,cw:15,ch:12,limbs:8,up:.55,crown:'oak',bark:'bark'},
 {n:'Red maple',h:14,r:.26,cb:3.5,cw:9,ch:10,limbs:8,up:.8,crown:'map',bark:'bark'},
 {n:'Sycamore',h:21,r:.46,cb:5,cw:14,ch:14,limbs:8,up:.6,crown:'syc',bark:'barkSy'},
 {n:'Virginia pine',h:13,r:.22,ever:'pine'},
 {n:'Eastern red cedar',h:9,r:.18,ever:'cedar'},
 {n:'American holly',h:7.5,r:.16,ever:'holly'},
 {n:'Dogwood',h:6,r:.13,cb:1.6,cw:6.5,ch:4.6,limbs:6,up:.35,crown:'dog',bark:'bark'},
 {n:'Callery pear',h:10,r:.2,cb:2.2,cw:5.5,ch:8,limbs:9,up:1.15,crown:'pear',bark:'bark'},
 {n:'Leyland cypress',h:11,r:.2,ever:'cypress'}];
function limb(list,x0,y0,z0,x1,y1,z1,r0,r1){const L=Math.hypot(x1-x0,y1-y0,z1-z0);const g=new T.CylinderGeometry(r1,r0,L,6,1,true);g.translate(0,L/2,0);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3((x1-x0)/L,(y1-y0)/L,(z1-z0)/L));g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));g.translate(x0,y0,z0);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*L/2);list.push(g)}
function barkGeo(sp,seed){const r=seeded(seed),L=[];const H=sp.h;
  // trunk with a slight lean, then limbs that fork once
  const lean=[(r()-.5)*.6,(r()-.5)*.6];const top=[lean[0],H*.92,lean[1]];
  limb(L,0,-.3,0,lean[0]*.5,sp.cb+(H-sp.cb)*.45,lean[1]*.5,sp.r,sp.r*.55);limb(L,lean[0]*.5,sp.cb+(H-sp.cb)*.45,lean[1]*.5,top[0],top[1],top[2],sp.r*.55,sp.r*.12);
  for(let i=0;i<sp.limbs;i++){const t=i/sp.limbs,y=sp.cb+(H*.85-sp.cb)*t*(.8+r()*.3),a=i*2.4+r()*.6;const len=(sp.cw*.5)*(1-t*.45)*(.75+r()*.4);
    const dx=Math.cos(a),dz=Math.sin(a),rise=len*sp.up*(.6+r()*.5);const bx=lean[0]*y/H,bz=lean[1]*y/H;
    const mx=bx+dx*len*.55,my=y+rise*.6,mz=bz+dz*len*.55,ex=bx+dx*len,ey=y+rise,ez=bz+dz*len;const rr=sp.r*(.42-t*.22);
    limb(L,bx,y,bz,mx,my,mz,rr,rr*.6);limb(L,mx,my,mz,ex,ey,ez,rr*.6,rr*.2);
    for(let k=0;k<2;k++){const a2=a+(k?.7:-.7)+(r()-.5)*.4,l2=len*.45;limb(L,mx,my,mz,mx+Math.cos(a2)*l2,my+l2*sp.up*.8,mz+Math.sin(a2)*l2,rr*.35,rr*.08)}}
  return mergeGeos(L)}
function crownGeo(sp){const L=[];const cy=sp.cb+sp.ch*.5+ (sp.h-sp.cb-sp.ch)*.6;
  for(let i=0;i<3;i++){const g=new T.PlaneGeometry(sp.cw,sp.ch);g.translate(0,cy,0);g.rotateY(i*Math.PI/3);L.push(g)}
  const t=new T.PlaneGeometry(sp.cw*.8,sp.cw*.8);t.rotateX(-Math.PI/2);t.translate(0,cy+sp.ch*.05,0);
  // top card uses the lower half of the uv range trick: separate mesh instead
  return {side:mergeGeos(L),top:t}}
function everGeo(kind,seed){const r=seeded(seed),L=[];const col=new T.Color();
  const add=(g,c)=>{colorize(g,col.set(c));L.push(g)};
  if(kind=='pine'){add(new T.CylinderGeometry(.08,.22,12.4,6).translate(.3,6.2,0),'#5b4a3c');
    // Virginia pine: an untidy crown of needle clumps at the ends of short crooked branches
    for(let i=0;i<10;i++){const y=5+i*.75+r()*.6,a=i*2.4+r()*.8,d=.9+r()*1.6*(1-i/14);const bx=Math.cos(a)*d,bz=Math.sin(a)*d;
      const br=new T.CylinderGeometry(.03,.06,d,4);br.translate(0,d/2,0);br.rotateZ(-Math.PI/2+.25);br.rotateY(-a);br.translate(.3,y-.2,0);add(br,'#5b4a3c');
      const g=new T.IcosahedronGeometry(.75+r()*.55,1);g.scale(1.3,.62,1.3);g.translate(.3+bx,y,bz);add(g,['#2f4a2a','#3a5530','#2a4226'][i%3])}
    const top=new T.IcosahedronGeometry(.8,1);top.scale(1,.8,1);top.translate(.3,12.6,0);add(top,'#33502e')}
  else if(kind=='cedar'){add(new T.CylinderGeometry(.08,.18,2,6).translate(0,1,0),'#5b4436');for(let i=0;i<5;i++){const g=new T.ConeGeometry(1.5-i*.22,3.2,10,2);g.translate((r()-.5)*.2,1.8+i*1.5,(r()-.5)*.2);add(g,['#3c4a2c','#46502e','#3a462a'][i%3])}}
  else if(kind=='cypress'){add(new T.CylinderGeometry(.1,.2,2,6).translate(0,1,0),'#5b4436');for(let i=0;i<5;i++){const g=new T.ConeGeometry(2.1-i*.3,3.6,11,2);g.translate(0,1.6+i*1.9,0);add(g,['#2c4a33','#33543a'][i%2])}}
  else{add(new T.CylinderGeometry(.08,.16,1.2,6).translate(0,.6,0),'#6b6258');for(let i=0;i<4;i++){const g=new T.ConeGeometry(2.4-i*.5,2.8,11,2);g.translate(0,1.6+i*1.45,0);add(g,['#1e3a28','#24432e'][i%2])}
    for(let i=0;i<26;i++){const y=1+r()*5.5,rad=(2.3-(y-1)*.36)*.95,a=r()*6.28;const g=new T.BoxGeometry(.12,.12,.12);g.translate(Math.cos(a)*rad,y,Math.sin(a)*rad);add(g,'#b3261e')}}
  const m=mergeGeos(L).toNonIndexed();const pa=m.attributes.position;const nz=(x,y,z)=>Math.sin(x*3.1+z*1.7)*Math.cos(y*2.3+x*.9)+Math.sin(z*2.7-y*1.3)*.5;
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const rr=Math.hypot(x,z);if(rr<.3)continue;const k=1+nz(x,y,z)*.16;pa.setXYZ(i,x*k,y+nz(z,x,y)*.18,z*k)}m.computeVertexNormals();return m}
function buildTrees(){
  const byS=SPEC.map(()=>[]);for(const t of GEO.trees)if(!inFP(t[0],t[1]))byS[t[2]].push(t);
  const q=new T.Object3D(),barkM={bark:new T.MeshLambertMaterial({map:TX.bark,color:'#9a8a7a'}),barkSy:new T.MeshLambertMaterial({map:TX.barkSy})};
  byS.forEach((list,si)=>{if(!list.length)return;const sp=SPEC[si];const items=list.map(t=>({x:t[0],z:t[1],t}));
    const place=(q,it)=>{const t=it.t;q.position.set(t[0],terr(t[0],t[1]),t[1]);q.rotation.set(0,t[4],0);q.scale.setScalar(t[3])};
    if(sp.ever)chunked(everGeo(sp.ever,si*7+3),new T.MeshLambertMaterial({vertexColors:true}),items,place,100,{castShadow:true,receiveShadow:true});
    else{const vars=[barkGeo(sp,si*13+1),barkGeo(sp,si*13+5)];vars.forEach((g,vi)=>{const sub=items.filter((t,i)=>i%2==vi);if(sub.length)chunked(g,barkM[sp.bark],sub,place,100,{castShadow:true})});
      const cg=crownGeo(sp);const [st,tt]=TX.crown[sp.crown];
      chunked(cg.side,new T.MeshLambertMaterial({map:st,transparent:true,depthWrite:false,alphaTest:.02,side:T.DoubleSide}),items,place,100,{renderOrder:2});
      chunked(cg.top,new T.MeshLambertMaterial({map:tt,transparent:true,depthWrite:false,alphaTest:.02,side:T.FrontSide}),items,place,100,{renderOrder:2})}
    for(const t of list)solC('out',t[0],t[1],sp.r*t[3]+.12,sp.r*t[3]+.12)});
  // shrubs: boxwood, holly, mulched island hedges
  const shG=[(()=>{const g=new T.IcosahedronGeometry(.62,1);g.scale(1,.75,1);g.translate(0,.42,0);return colorize(g,'#2d4a2c')})(),(()=>{const g=new T.ConeGeometry(.65,1.5,8);g.translate(0,.75,0);return colorize(g.toNonIndexed(),'#22402a')})(),(()=>{const g=new T.IcosahedronGeometry(.5,1);g.scale(1.4,.6,1);g.translate(0,.3,0);return colorize(g,'#3d5a33')})()];
  shG.forEach((g,k)=>{g.computeVertexNormals();const list=GEO.shrubs.filter(s=>s[2]==k&&!inFP(s[0],s[1]));if(!list.length)return;const im=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),list.length);
    list.forEach((s,i)=>{q.position.set(s[0],terr(s[0],s[1]),s[1]);q.rotation.set(0,i,0);q.scale.setScalar(s[3]);q.updateMatrix();im.setMatrixAt(i,q.matrix)});im.castShadow=true;im.receiveShadow=true;world.add(im)});
  // distant tree line beyond the playable area, so the woods and neighbourhoods continue
  {const r=seeded(91),n=900,far=new T.InstancedMesh(new T.PlaneGeometry(10,16).translate(0,8,0),new T.MeshLambertMaterial({map:TX.farTree,transparent:true,depthWrite:false,alphaTest:.02,side:T.DoubleSide,color:'#bbb'}),n*2);
    let k=0;for(let i=0;i<n;i++){const a=r()*6.283,d=1+r()*.9;let x=WX0+WW/2+Math.cos(a)*(WW*.5+12+r()*160),z=WZ0+WH/2+Math.sin(a)*(WH*.5+12+r()*160);
      if(x>WX0-4&&x<WX0+WW+4&&z>WZ0-4&&z<WZ0+WH+4)continue;const s=.8+r()*.9,y=terr(clamp(x,WX0,WX0+WW),clamp(z,WZ0,WZ0+WH))-.4;
      for(const ry of [0,Math.PI/2]){q.position.set(x,y,z);q.rotation.set(0,ry+r(),0);q.scale.set(s,s*(.8+r()*.4),s);q.updateMatrix();far.setMatrixAt(k++,q.matrix)}}
    far.count=k;far.renderOrder=1;world.add(far)}
}
/* ================= CREEK: water, stones, fallen logs ================= */
let waterMat=null;
function buildCreek(){
  waterMat=new T.MeshPhongMaterial({color:'#3f4c3c',specular:'#9fb0b8',shininess:70,normalMap:TX.water,normalScale:new T.Vector2(.6,.6),transparent:true,opacity:.86});
  TX.water.repeat.set(1,1);const r=seeded(51);const rocks=[],logs=[];
  for(const k in GEO.water){const w=GEO.water[k];if(w.length<2)continue;const wid=k=='main'?3.1:1.5;const pos=[],uv=[],idx=[];let acc=0;
    for(let i=0;i<w.length;i++){const a=w[Math.max(0,i-1)],b=w[Math.min(w.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;const nx=-dz/L,nz=dx/L;const ww=wid*(.8+.4*Math.sin(i*.7));
      if(i)acc+=Math.hypot(w[i][0]-w[i-1][0],w[i][1]-w[i-1][1]);for(const s of [-1,1]){pos.push(w[i][0]+nx*ww/2*s,w[i][2],w[i][1]+nz*ww/2*s);uv.push(s<0?0:ww/4,acc/4)}
      if(r()<.45)for(let j=0;j<2;j++){const s=r()<.5?-1:1,o=ww/2+r()*1.4;rocks.push([w[i][0]+nx*o*s+(r()-.5),w[i][2],w[i][1]+nz*o*s+(r()-.5),.2+r()*.45])}}
    for(let i=0;i<w.length-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,waterMat);m.receiveShadow=true;m.renderOrder=3;world.add(m)}
  const rg=new T.DodecahedronGeometry(1,0);const im=new T.InstancedMesh(rg,new T.MeshLambertMaterial({color:'#fff'}),rocks.length);const q=new T.Object3D(),c=new T.Color();
  rocks.forEach((p,i)=>{q.position.set(p[0],p[1]-.05,p[2]);q.rotation.set(r()*3,r()*3,r()*3);q.scale.set(p[3]*1.3,p[3]*.7,p[3]);q.updateMatrix();im.setMatrixAt(i,q.matrix);im.setColorAt(i,c.set(r()<.3?'#6f7660':'#8a867b').multiplyScalar(.85+r()*.3))});im.castShadow=true;im.receiveShadow=true;world.add(im);
  // a few fallen trunks in the woods
  for(const f of GEO.forest){if(f.length<8)continue;for(let i=0;i<10;i++){const p=f[(r()*f.length)|0];const x=p[0]+(r()-.5)*40,z=p[1]+(r()-.5)*40;if(!inPoly(x,z,f))continue;const a=r()*6.28,len=4+r()*6;
    const g=new T.CylinderGeometry(.22,.3,len,7);g.rotateZ(Math.PI/2);g.rotateY(a);g.translate(x,terr(x,z)+.2,z);bpush('logs',new T.MeshLambertMaterial({map:TX.bark,color:'#7a6c5e'}),g)}}
}
