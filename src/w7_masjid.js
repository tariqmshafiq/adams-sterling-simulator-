/* ================= MASJID EXTERIOR ================= */
function worldUVMat(map,su,sv,color,extra){const m=new T.MeshLambertMaterial(Object.assign({map,color:color||'#fff'},extra||{}));
  m.onBeforeCompile=sh=>{sh.uniforms.wuvS={value:new T.Vector2(su,sv)};
    sh.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vWP=(modelMatrix*vec4(transformed,1.0)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader='uniform vec2 wuvS;varying vec3 vWP;varying vec3 vWN;\n'+sh.fragmentShader.replace('#include <map_fragment>','vec2 wuv=abs(vWN.y)>0.6?vWP.xz:(abs(vWN.x)>abs(vWN.z)?vWP.zy:vWP.xy);\n vec4 texelColor=texture2D(map,wuv*wuvS);\n diffuseColor*=texelColor;')};
  m.customProgramCacheKey=()=>'wuv'+su+sv;return m}
let glassM=null,sconceM=null;
function buildMasjidExterior(){
  const fw=FP.x1-FP.x0,fd=FP.z1-FP.z0;
  const H0=-LV,H1=2*LV+.3;
  const brickM=worldUVMat(TX.brick,1/2.4,1/1.6);const castM=worldUVMat(TX.precast,1/2,1/2,'#e6dcc8');const roofM=worldUVMat(TX.roof,1/8,1/8);
  const env=ctex((()=>{const c=cvs(512,256),g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#5d86b5');gr.addColorStop(.47,'#c9d6df');gr.addColorStop(.5,'#6d6a56');gr.addColorStop(1,'#3b3a30');g.fillStyle=gr;g.fillRect(0,0,512,256);
    g.fillStyle='rgba(60,58,50,.85)';for(let x=0;x<512;x+=3){const h=4+Math.abs(Math.sin(x*.07)*9+Math.sin(x*.23)*5);g.fillRect(x,128-h,3,h)}g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<14;i++){g.beginPath();g.ellipse((i*97)%512,20+(i*37)%70,30+(i%4)*14,6+(i%3)*3,0,0,7);g.fill()}return c})());
  env.mapping=T.EquirectangularReflectionMapping;
  glassM=new T.MeshPhongMaterial({color:'#24323b',specular:'#d8e6ee',shininess:120,emissive:'#000',envMap:env,reflectivity:.55,combine:T.MixOperation});
  const edges=[['h',FP.z1,FP.x0,FP.x1,1],['h',FP.z0,FP.x0,FP.x1,-1],['v',FP.x0,FP.z0,FP.z1,-1],['v',FP.x1,FP.z0,FP.z1,1]];
  const doorGaps=(o,c,list)=>list.filter(d=>o=='h'?Math.abs(d[1]-c)<.05:Math.abs(d[0]-c)<.05).map(d=>{const m=o=='h'?d[0]:d[1];return [m-d[2]/2,m+d[2]/2,d[3]]}).sort((p,q)=>p[0]-q[0]);
  for(const [o,c,a0,b0,out] of edges){const cs=clipSpan(o,c,a0,b0);if(!cs)continue;const [a,b]=cs;
    const pc=(p1,p2,y0,y1,mat)=>{const L=p2-p1,m=(p1+p2)/2;if(L<.05)return;if(o=='h')bbox('shell',mat||brickM,L,y1-y0,.6,m,(y0+y1)/2,c);else bbox('shell',mat||brickM,.6,y1-y0,L,c,(y0+y1)/2,m)};
    for(const f of FLOORS){const y0=f*LV,y1=f==1?H1:(f+1)*LV;const gaps=doorGaps(o,c,EXTDOORS.filter(d=>d[3]==f));let cur=a;
      for(const [g1,g2] of gaps){pc(cur,g1,y0,y1);pc(g1,g2,y0+3.2,y1);cur=g2;
        // glass doors, canopy and a wall light at each entrance
        if(o=='h'){bbox('glass',glassM,g2-g1,3.2,.12,(g1+g2)/2,y0+1.6,c);bbox('cast',castM,g2-g1+.8,.35,1.6,(g1+g2)/2,y0+3.45,c+out*.6)}
        else{bbox('glass',glassM,.12,3.2,g2-g1,c,y0+1.6,(g1+g2)/2);bbox('cast',castM,1.6,.35,g2-g1+.8,c+out*.6,y0+3.45,(g1+g2)/2)}
        for(const s of [g1-.5,g2+.5]){if(o=='h')bbox('sconce',sconceM||(sconceM=new T.MeshBasicMaterial({color:'#9a948a'})),.22,.3,.16,s,y0+2.6,c+out*.38);else bbox('sconce',sconceM,.16,.3,.22,c+out*.38,y0+2.6,s)}}
      pc(cur,b,y0,y1);
      for(let t=a+2.2;t<b-1.6;t+=4.2){if(gaps.some(([g1,g2])=>t>g1-1.2&&t<g2+1.2))continue;const wy=y0+2.2;
        const wx=o=='h'?t:c+out*.33,wz=o=='h'?c+out*.33:t;const gy=terr(o=='h'?t:c+out*2,o=='h'?c+out*2:t);if(f==-1&&gy>wy-1.2)continue;
        if(o=='h'){bbox('glass',glassM,1.6,1.8,.1,wx,wy,wz);bbox('cast',castM,2,.16,.5,wx,wy-1,c+out*.42);bbox('cast',castM,2,.22,.4,wx,wy+1.02,c+out*.36);bbox('mull',M('#3a3f42'),.06,1.8,.14,wx,wy,wz)}
        else{bbox('glass',glassM,.1,1.8,1.6,wx,wy,wz);bbox('cast',castM,.5,.16,2,c+out*.42,wy-1,wz);bbox('cast',castM,.4,.22,2,c+out*.36,wy+1.02,wz);bbox('mull',M('#3a3f42'),.14,1.8,.06,wx,wy,wz)}}
      // precast band at each floor line
      if(o=='h')bbox('cast',castM,b-a+.7,.45,.72,(a+b)/2,y0+.22,c);else bbox('cast',castM,.72,.45,b-a+.7,c,y0+.22,(a+b)/2)}
    if(o=='h')sol('out',a,b,c-.3,c+.3);else sol('out',c-.3,c+.3,a,b)}
  SOL.out.length=0;
  for(const [o,c,a0,b0] of edges){const cs=clipSpan(o,c,a0,b0);if(!cs)continue;const [a,b]=cs;const gaps=doorGaps(o,c,EXTDOORS);let cur=a;const pcs=[];for(const [g1,g2] of gaps){pcs.push([cur,g1]);cur=g2}pcs.push([cur,b]);
    for(const [p1,p2] of pcs){if(o=='h')sol('out',p1,p2,c-.3,c+.3);else sol('out',c-.3,c+.3,p1,p2)}}
  // the two chamfered corners: diagonal walls with windows on every storey
  for(const k of ['w','e']){const [A,B]=CHP[k];const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ang=Math.atan2(B[0]-A[0],B[1]-A[1]);const tx=(B[0]-A[0])/L,tz=(B[1]-A[1])/L;
    // outward normal points away from the plan centre
    let nx=tz,nz=-tx;if(nx*(A[0]+B[0])+nz*(A[1]+B[1])<0){nx=-nx;nz=-nz}
    const mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;
    for(const f of FLOORS){const y0=f*LV,y1=f==1?H1:(f+1)*LV;bbox('shell',brickM,.6,y1-y0,L+.6,mx,(y0+y1)/2,mz,ang);bbox('cast',castM,.72,.45,L+.7,mx,y0+.22,mz,ang);
      for(let t=2.2;t<L-1.6;t+=4.2){const wx=A[0]+tx*t+nx*.33,wz=A[1]+tz*t+nz*.33,wy=y0+2.2;const gy=terr(A[0]+tx*t+nx*2,A[1]+tz*t+nz*2);if(f==-1&&gy>wy-1.2)continue;
        bbox('glass',glassM,.1,1.8,1.6,wx,wy,wz,ang);bbox('cast',castM,.5,.16,2,wx+nx*.09,wy-1,wz+nz*.09,ang);bbox('cast',castM,.4,.22,2,wx+nx*.03,wy+1.02,wz+nz*.03,ang)}}
    obs(mx,mz,ang,L/2+.3,.32)}
  // parapet, roof membrane, rooftop units
  {const shp=new T.Shape(FPOLY.map(q=>new T.Vector2(q[0],-q[1])));const rg=new T.ExtrudeGeometry(shp,{depth:.3,bevelEnabled:false});rg.rotateX(-Math.PI/2);rg.translate(0,H1+.1,0);const rm=new T.Mesh(rg,[roofM,castM]);rm.receiveShadow=true;ext.add(rm);
    for(let i=0;i<FPOLY.length;i++){const a=FPOLY[i],b=FPOLY[(i+1)%FPOLY.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);bbox('cast',castM,.5,.9,L+.5,(a[0]+b[0])/2,H1+.45,(a[1]+b[1])/2,Math.atan2(b[0]-a[0],b[1]-a[1]))}}
  for(const [x,z,w,d] of [[-12,-14,6,4.5],[4,14,5,4],[-16,8,4,6],[8,-19,3,3],[14,-4,3.5,2.4]]){bbox('hvac',M('#a9adb0'),w,1.4,d,x,H1+1.2,z);for(let i=0;i<Math.floor(w/1.6);i++){const g=new T.CylinderGeometry(.5,.5,.08,14);g.translate(x-w/2+.8+i*1.6,H1+1.95,z);bpush('fan',M('#55595c'),g)}}
  // wings where the real footprint reaches past the plan rectangle
  for(const ring of GEO.bldx){const sh=new T.Shape(ring.map(p=>new T.Vector2(p[0],-p[1])));const g=new T.ExtrudeGeometry(sh,{depth:H1+.5-H0+.5,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,H0-.5,0);
    const m=new T.Mesh(g,[roofM,brickM]);m.castShadow=m.receiveShadow=true;ext.add(m);solPoly(ring)}
  // green copper dome on a drum over the main prayer area, crescent finial
  const mp=RM('Main prayer area');const domeM=new T.MeshPhongMaterial({color:'#5d8f74',specular:'#3a5a4a',shininess:30});
  const drum=new T.CylinderGeometry(3.4,3.4,1.2,24);drum.translate(mp.cx,H1+1.2,mp.cz);bpush('cast',castM,drum);
  const dome=new T.Mesh(new T.SphereGeometry(3.3,28,14,0,Math.PI*2,0,Math.PI/2),domeM);dome.position.set(mp.cx,H1+1.8,mp.cz);dome.castShadow=true;ext.add(dome);
  for(let i=0;i<12;i++){const g=new T.TorusGeometry(3.32,.05,4,20,Math.PI/2);g.rotateY(i*Math.PI/6);g.translate(mp.cx,H1+1.8,mp.cz);bpush('rib',M('#c9b46a'),g)}
  {const g=new T.CylinderGeometry(.06,.1,1.4,8);g.translate(mp.cx,H1+5.7,mp.cz);bpush('fin',M('#c9a64a'),g);const c=new T.TorusGeometry(.42,.07,6,18,Math.PI*1.4);c.rotateZ(.95);c.translate(mp.cx,H1+6.75,mp.cz);bpush('fin',M('#c9a64a'),c)}
  // main entrance portico on the west-lot side, signage
  const ed=EXTDOORS[0];
  // cantilevered entrance canopy over the drop-off (the aisle runs right past the door)
  bbox('cast',castM,2.4,.5,9.4,FP.x1+1.2,4.15,ed[1]+.6);bbox('cast',M('#2f5a4b'),2.6,.18,9.6,FP.x1+1.25,4.5,ed[1]+.6);
  for(const dz of [-4,4.4]){bbox('cast',M('#3a3f42'),.08,.08,2.4,FP.x1+1.2,4.6,ed[1]+dz,Math.PI/2);}
  for(let i=0;i<4;i++)bbox('sconce',sconceM,.5,.05,.5,FP.x1+1.2,3.88,ed[1]-3+i*2.2);
  {const s=new T.Mesh(new T.PlaneGeometry(7.2,1.12),new T.MeshLambertMaterial({map:TX.signADAMS,transparent:true}));s.rotation.y=Math.PI/2;s.position.set(FP.x1+.33,H1-.9,ed[1]+5.5);ext.add(s)}
  // accessible entrance landing and the terrace retaining wall with a railing
  const wallM=worldUVMat(TX.precast,1/2,1/2,'#cfc8ba');
  const wall=(x1,z1,x2,z2,inner,ib)=>{const L=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.ceil(L/2));if(L<.05)return;for(let k=0;k<n;k++){const ax=x1+(x2-x1)*k/n,az=z1+(z2-z1)*k/n,bx=x1+(x2-x1)*(k+1)/n,bz=z1+(z2-z1)*(k+1)/n,mx=(ax+bx)/2,mz=(az+bz)/2;
      const nx=-(z2-z1)/L,nz=(x2-x1)/L;const inn=typeof inner=='function'?inner(mx,mz):inner;const h1=ib?terr(mx+nx*1.2*ib,mz+nz*1.2*ib):terr(mx+nx*1.2,mz+nz*1.2),h2=ib?inn:terr(mx-nx*1.2,mz-nz*1.2);const top=Math.max(h1,h2,inn)+.4,bot=Math.min(h1,h2,inn)-.3;if(top-bot<.85)continue;
      bseg('rwall',wallM,ax,az,bx,bz,.35,top-bot,bot);bseg('rail',M('#2f3336'),ax,az,bx,bz,.05,.05,top+.9);const g=new T.CylinderGeometry(.025,.025,.95,6);g.translate(ax,top+.47,az);bpush('rail',M('#2f3336'),g);obs(mx,mz,Math.atan2(bx-ax,bz-az),L/n/2,.22)}};
  // terrace along the south-west face, level with the accessible entrance; the ground falls away toward the back lot
  {const T_=GEO.terrace;for(let i=0;i<T_.length;i++){const a=T_[i],b=T_[(i+1)%T_.length];if(Math.abs(a[1]-FP.z0)<.2&&Math.abs(b[1]-FP.z0)<.2)continue;if(Math.abs(a[0]-FP.x0)<.2&&Math.abs(b[0]-FP.x0)<.2)continue;wall(a[0],a[1],b[0],b[1],0)}}
  // sunken school court on the south-east face, cut into the slope, with a ramp up to the east drive
  const rampY=(x,z)=>th(clamp(x,-37.95,-32.05),clamp(z,-11.95,-6.05));
  wall(-32,-16,-24.6,-16,-LV,-1);wall(-32,-2,-24.6,-2,-LV,1);wall(-32,-16,-32,-12,-LV,1);wall(-32,-6,-32,-2,-LV,1);wall(-38,-12,-32,-12,rampY,-1);wall(-38,-6,-32,-6,rampY,1);
  {const cm=worldUVMat(TX.precast,1/2,1/2,'#c8c1b2');const g=new T.BoxGeometry(7.76,.3,14);g.translate(-28.12,-LV-.15,-9);bpush('court',cm,g);
    const pos=[],uv=[],idx=[];for(let i=0;i<=6;i++){const x=-32-i;for(const z of [-12,-6]){pos.push(x,rampY(x,z)+.02,z);uv.push(z/2,x/2)}}for(let i=0;i<6;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));rg.setIndex(idx);rg.computeVertexNormals();if(rg.attributes.normal.getY(0)<0){rg.setIndex(idx.map((v,k)=>k%3==1?idx[k+1]:k%3==2?idx[k-1]:v));rg.computeVertexNormals()}bpush('court',cm,rg)}
  for(const d of EXTDOORS){const l=label(d[4],'#2f6656','#fff',.7);const ox=Math.abs(d[0]-FP.x0)<.1?-1.4:Math.abs(d[0]-FP.x1)<.1?1.4:0,oz=Math.abs(d[1]-FP.z1)<.1?1.4:Math.abs(d[1]-FP.z0)<.1?-1.4:0;l.position.set(d[0]+ox,d[3]*LV+4.4,d[1]+oz);ext.add(l)}
  flushBat(ext);
}
