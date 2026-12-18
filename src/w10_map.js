/* ================= SKY ================= */
let skyMesh=null,starPts=null;
function buildSky(){const g=new T.SphereGeometry(420,32,16);const col=new Float32Array(g.attributes.position.count*3);g.setAttribute('color',new T.BufferAttribute(col,3));
  skyMesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));skyMesh.renderOrder=-10;S.add(skyMesh);
  const r=seeded(3),sp=[];for(let i=0;i<500;i++){const a=r()*6.283,e=.15+r()*1.35;sp.push(Math.cos(a)*Math.cos(e)*400,Math.sin(e)*400,Math.sin(a)*Math.cos(e)*400)}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));starPts=new T.Points(sg,new T.PointsMaterial({color:'#fff',size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:0}));S.add(starPts)}
const _sc=new T.Color(),_sh=new T.Color();
function paintSky(top,hor){const g=skyMesh.geometry,p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const t=clamp(p.getY(i)/420,0,1);_sc.copy(hor).lerp(top,Math.pow(t,.55));c.setXYZ(i,_sc.r,_sc.g,_sc.b)}c.needsUpdate=true}

/* ================= MAP: a top-down render of the world, north up like a satellite view ================= */
const satImg=document.createElement('canvas');
const MAPROT=-Math.PI/2-Math.atan2(NORTH[1],NORTH[0]),MRc=Math.cos(MAPROT),MRs=Math.sin(MAPROT);
function renderSatellite(){const pxm=touch?2.4:3.2,w=Math.round(WW*pxm),h=Math.round(WH*pxm);satImg.width=w;satImg.height=h;
  try{const rt=new T.WebGLRenderTarget(w,h);const oc=new T.OrthographicCamera(-WW/2,WW/2,WH/2,-WH/2,1,600);oc.position.set(WX0+WW/2,300,WZ0+WH/2);oc.up.set(0,0,-1);oc.lookAt(WX0+WW/2,0,WZ0+WH/2);
    const hidden=[];S.traverse(o=>{if((o.isSprite||o===skyMesh||o===starPts||o===wpm)&&o.visible){hidden.push(o);o.visible=false}});for(const f of FLOORS)FG[f].visible=false;ext.visible=true;
    const fog=S.fog;S.fog=null;const sc=sun.shadow.camera,old=[sc.left,sc.right,sc.top,sc.bottom,sc.far];const sp=sun.position.clone(),stp=sun.target.position.clone();
    sun.position.set(WX0+WW/2-60,220,WZ0+WH/2+90);sun.target.position.set(WX0+WW/2,0,WZ0+WH/2);sun.intensity=.85;hemi.intensity=.68;Object.assign(sc,{left:-240,right:240,top:240,bottom:-240,far:520});sc.updateProjectionMatrix();sun.target.updateMatrixWorld();
    R.setRenderTarget(rt);R.render(S,oc);R.setRenderTarget(null);const buf=new Uint8Array(w*h*4);R.readRenderTargetPixels(rt,0,0,w,h,buf);rt.dispose();
    Object.assign(sc,{left:old[0],right:old[1],top:old[2],bottom:old[3],far:old[4]});sc.updateProjectionMatrix();sun.position.copy(sp);sun.target.position.copy(stp);S.fog=fog;hidden.forEach(o=>o.visible=true);
    const g=satImg.getContext('2d'),id=g.createImageData(w,h);for(let y=0;y<h;y++)id.data.set(buf.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);g.putImageData(id,0,0)}
  catch(e){console.warn('satellite render failed',e);satImg.getContext('2d').drawImage(paintGround(),0,0,w,h)}}
function mapXY(x,z){const W=mc.clientWidth,H=mc.clientHeight,dx=(x-view.x)*view.s,dz=(z-view.z)*view.s;return [W/2+dx*MRc-dz*MRs,H/2+dx*MRs+dz*MRc]}
function mapInv(px,py){const W=mc.clientWidth,H=mc.clientHeight,a=px-W/2,b=py-H/2;return [view.x+(a*MRc+b*MRs)/view.s,view.z+(-a*MRs+b*MRc)/view.s]}
