/* ================= GROUND: terrain mesh painted from the GIS layers ================= */
const GS=4; // texture pixels per metre
function paintGround(){
  const W=Math.round(WW*GS),H=Math.round(WH*GS);const c=noiseCanvas(W,H,[124,124,90],44,2);const g=c.getContext('2d');
  const X=x=>(x-WX0)*GS,Z=z=>(z-WZ0)*GS;const r=seeded(77);
  const path=(P,close=true)=>{g.beginPath();P.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));if(close)g.closePath()};
  const pat=(cv)=>g.createPattern(cv,'repeat');
  // lawn tint: mottled dormant grass
  g.globalAlpha=.5;for(let i=0;i<2600;i++){g.fillStyle=r()<.5?'#8f8a64':'#6c7350';const x=r()*W,y=r()*H,rr=6+r()*40;g.beginPath();g.ellipse(x,y,rr,rr*(.5+r()*.5),r()*3,0,7);g.fill()}g.globalAlpha=1;
  // woods: leaf litter, soft edge
  const litter=pat(noiseCanvas(256,256,[104,86,62],70,4));
  for(const f of GEO.forest){g.save();path(f);g.lineJoin='round';g.strokeStyle='rgba(98,82,60,.35)';g.lineWidth=40;g.stroke();g.lineWidth=20;g.strokeStyle='rgba(98,82,60,.45)';g.stroke();g.fillStyle=litter;g.fill();g.restore()}
  g.globalAlpha=.35;for(let i=0;i<1800;i++){const x=r()*W,y=r()*H;g.fillStyle=r()<.5?'#4f4230':'#7d6a4c';g.beginPath();g.arc(x,y,2+r()*9,0,7);g.fill()}g.globalAlpha=1;
  // creek banks and bed
  for(const k in GEO.water){const w=GEO.water[k];if(w.length<2)continue;const mw=k=='main'?1:.55;
    g.lineJoin=g.lineCap='round';path(w,false);g.strokeStyle='rgba(84,74,56,.75)';g.lineWidth=9*GS*mw;g.stroke();g.strokeStyle='#5a5444';g.lineWidth=5.5*GS*mw;g.stroke();g.strokeStyle='#4a463c';g.lineWidth=3.6*GS*mw;g.stroke()}
  // road shoulders and driveway aprons
  g.lineJoin=g.lineCap='round';path(GEO.road,false);g.strokeStyle='#76736a';g.lineWidth=16*GS;g.stroke();path(GEO.lander,false);g.lineWidth=11*GS;g.stroke();
  // masjid grounds, painted before the pavement so the aisles that run right up to the walls stay asphalt
  const mul0=pat(noiseCanvas(128,128,[96,66,46],60,7));path(FPOLY);g.fillStyle=mul0;g.fill();g.lineJoin='miter';g.strokeStyle=mul0;g.lineWidth=5.2*GS;g.stroke();
  const pav0=pat((()=>{const cc=noiseCanvas(64,64,[188,176,160],30,8),gg=cc.getContext('2d');gg.strokeStyle='rgba(90,90,90,.35)';for(let k=0;k<64;k+=8){gg.beginPath();gg.moveTo(k,0);gg.lineTo(k,64);gg.stroke();gg.beginPath();gg.moveTo(0,k);gg.lineTo(64,k);gg.stroke()}return cc})());
  const conc0=pat(noiseCanvas(64,64,[196,191,180],24,9));
  path(GEO.plaza);g.fillStyle=pav0;g.fill();path(GEO.terrace);g.fillStyle=conc0;g.fill();
  
  // pavement
  const asph=pat(noiseCanvas(256,256,[66,68,72],34,6));
  g.save();g.beginPath();for(const ring of GEO.pave){ring.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath()}
  g.fillStyle=asph;g.fill('evenodd');g.clip('evenodd');
  // older, lighter sealcoat in the east lot; patches, cracks, tire wear, oil spots
  {const [a,b]=L2G(110,45);g.fillStyle='rgba(150,150,146,.16)';g.beginPath();g.ellipse(X(a),Z(b),95*GS,40*GS,Math.atan2(LU[1],LU[0]),0,7);g.fill()}
  for(let i=0;i<70;i++){const s=GEO.stalls[(r()*GEO.stalls.length)|0];g.fillStyle=r()<.5?'rgba(30,30,32,.35)':'rgba(120,120,118,.22)';g.save();g.translate(X(s[0]),Z(s[1]));g.rotate(-s[2]);g.fillRect(-(3+r()*5)*GS,-(2+r()*4)*GS,(6+r()*10)*GS,(4+r()*8)*GS);g.restore()}
  g.strokeStyle='rgba(18,18,20,.55)';g.lineWidth=1.3;for(let i=0;i<420;i++){const s=GEO.stalls[(r()*GEO.stalls.length)|0];let x=X(s[0]+(r()-.5)*30),y=Z(s[1]+(r()-.5)*30);g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*28;y+=(r()-.5)*28;g.lineTo(x,y)}g.stroke()}
  for(const lp of GEO.loops){g.lineCap='round';for(const off of [-2.4,-.8,.8,2.4]){g.beginPath();lp.concat([lp[0]]).forEach((q,i,arr)=>{const b=arr[Math.min(i+1,arr.length-1)],a=arr[Math.max(i-1,0)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;const px=q[0]-dz/L*off,pz=q[1]+dx/L*off;i?g.lineTo(X(px),Z(pz)):g.moveTo(X(px),Z(pz))});g.strokeStyle='rgba(20,20,22,.10)';g.lineWidth=.5*GS;g.stroke()}}
  for(const s of GEO.stalls){const gr=g.createRadialGradient(0,0,0,0,0,1.1*GS);gr.addColorStop(0,'rgba(15,15,15,.32)');gr.addColorStop(1,'rgba(15,15,15,0)');g.save();g.translate(X(s[0]+Math.sin(s[2])*1.1),Z(s[1]+Math.cos(s[2])*1.1));g.scale(1,.7);g.fillStyle=gr;g.beginPath();g.arc(0,0,1.1*GS,0,7);g.fill();g.restore()}
  g.restore();
  // islands: mulch for small ones, grass with mulch rings for the big ones
  const mul=pat(noiseCanvas(128,128,[96,66,46],60,7));
  GEO.islands.forEach((isl,i)=>{if(i==3)return;let a=0;for(let k=0,j=isl.length-1;k<isl.length;j=k++)a+=(isl[j][0]+isl[k][0])*(isl[j][1]-isl[k][1]);a=Math.abs(a/2);if(a<90){path(isl);g.fillStyle=mul;g.fill()}});
  const conc=conc0;
  // sidewalks
  g.lineJoin='round';g.lineCap='butt';for(const w of GEO.walks){path(w,false);g.strokeStyle='#8f8a7e';g.lineWidth=1.9*GS;g.stroke();g.strokeStyle=conc;g.lineWidth=1.6*GS;g.stroke()}
  // playground wood chips and the trail kids have worn into the woods toward the creek
  {g.save();g.translate(X(PLAY.x),Z(PLAY.z));g.rotate(-(PLAY.a-Math.PI/2));g.fillStyle=pat(noiseCanvas(64,64,[140,104,70],70,10));g.fillRect(-PLAY.l/2*GS,-PLAY.w/2*GS,PLAY.l*GS,PLAY.w*GS);g.restore()}
  {const w=GEO.water.main;let best=null,bd=1e9;for(const q of w){const d=Math.hypot(q[0]-PLAY.x,q[1]-PLAY.z);if(d<bd){bd=d;best=q}}
    g.strokeStyle='rgba(92,76,56,.8)';g.lineWidth=1.1*GS;g.lineCap='round';g.beginPath();g.moveTo(X(PLAY.x),Z(PLAY.z));let x=PLAY.x,z=PLAY.z;const n=14;for(let i=1;i<=n;i++){x=PLAY.x+(best[0]-PLAY.x)*i/n+Math.sin(i*1.7)*2.2;z=PLAY.z+(best[1]-PLAY.z)*i/n+Math.cos(i*1.3)*2.2;g.lineTo(X(x),Z(z))}g.stroke();TRAIL=[PLAY.x,PLAY.z,best[0],best[1]]}
  // pavilion pad
  {g.save();g.translate(X(PAV.x),Z(PAV.z));g.rotate(-(PAV.a-Math.PI/2));g.fillStyle=conc;g.fillRect(-(PAV.l/2+1.5)*GS,-(PAV.w/2+1.5)*GS,(PAV.l+3)*GS,(PAV.w+3)*GS);g.restore()}
  // house driveways (short concrete aprons toward the nearest road) are left as lawn; the GIS has none
  return c}
let TRAIL=null;
function detailMat(map,rep){const m=new T.MeshLambertMaterial({map});m.onBeforeCompile=sh=>{sh.uniforms.dMap={value:TX.detail};sh.uniforms.dRep={value:rep};
  sh.fragmentShader='uniform sampler2D dMap;uniform vec2 dRep;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=texture2D(dMap,vUv*dRep).r*1.6+.2;')};return m}
function buildGround(){
  const nx=HG.nx,nz=HG.nz;const geo=new T.PlaneGeometry(WW,WH,nx-1,nz-1);geo.rotateX(-Math.PI/2);geo.translate(WX0+WW/2,0,WZ0+WH/2);
  const pa=geo.attributes.position;for(let i=0;i<pa.count;i++){pa.setY(i,HGH[i])}geo.computeVertexNormals();
  // cut the sunken school court and its ramp out of the terrain; they are built as walls and slabs
  {const ix=geo.index.array,keep=[];const pp=geo.attributes.position;for(let i=0;i<ix.length;i+=3){let cx=0,cz=0;for(let k=0;k<3;k++){cx+=pp.getX(ix[i+k]);cz+=pp.getZ(ix[i+k])}cx/=3;cz/=3;
    if((cx>-32&&cx<-24&&cz>-16&&cz<-2)||(cx>-38&&cx<-32&&cz>-12&&cz<-6))continue;let nin=0;for(let k=0;k<3;k++)if(inFP(pp.getX(ix[i+k]),pp.getZ(ix[i+k])))nin++;if(nin==3)continue;keep.push(ix[i],ix[i+1],ix[i+2])}geo.setIndex(keep)}
  const gt=ctex(paintGround());gt.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  const site=new T.Mesh(geo,detailMat(gt,new T.Vector2(WW/2.2,WH/2.2)));site.receiveShadow=true;world.add(site);
  // surrounding land: a ring that starts exactly on the playable edge and fades outward, coloured from the edge of the painted ground
  {const gc=site.material.map.image.getContext('2d');const cx=WX0+WW/2,cz=WZ0+WH/2,per=[];
    for(let x=WX0;x<WX0+WW;x+=4)per.push([x,WZ0]);for(let z=WZ0;z<WZ0+WH;z+=4)per.push([WX0+WW,z]);for(let x=WX0+WW;x>WX0;x-=4)per.push([x,WZ0+WH]);for(let z=WZ0+WH;z>WZ0;z-=4)per.push([WX0,z]);
    const rings=[0,8,22,50,110,240,520],pos=[],col=[],idx=[],N=per.length,c=new T.Color(),far=new T.Color('#6f6a50');
    per.forEach(([x,z])=>{const dx=x-cx,dz=z-cz,L=Math.hypot(dx,dz),ex=dx/L,ez=dz/L;const px=clamp(Math.round((x-WX0)*GS),1,gc.canvas.width-2),pz=clamp(Math.round((z-WZ0)*GS),1,gc.canvas.height-2);const d=gc.getImageData(px-1,pz-1,3,3).data;let r=0,g=0,b=0;for(let k=0;k<9;k++){r+=d[k*4];g+=d[k*4+1];b+=d[k*4+2]}
      const base=new T.Color(r/2295,g/2295,b/2295);const y0=terr(clamp(x,WX0,WX0+WW),clamp(z,WZ0,WZ0+WH));
      rings.forEach((s,k)=>{pos.push(x+ex*s,y0-(k?.25:0)-s*.012,z+ez*s);c.copy(base).lerp(far,Math.min(1,s/200));col.push(c.r,c.g,c.b)})});
    const R_=rings.length;for(let i=0;i<N;i++){const j=(i+1)%N;for(let k=0;k<R_-1;k++){const a=i*R_+k,b=j*R_+k;idx.push(a,b,a+1,b,b+1,a+1)}}
    const og=new T.BufferGeometry();og.setAttribute('position',new T.Float32BufferAttribute(pos,3));og.setAttribute('color',new T.Float32BufferAttribute(col,3));og.setIndex(idx);og.computeVertexNormals();
    if(og.attributes.normal.getY(0)<0){const ix=og.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}og.computeVertexNormals()}
    const om=new T.MeshLambertMaterial({vertexColors:true});const outer=new T.Mesh(og,om);outer.receiveShadow=true;world.add(outer)}
}
