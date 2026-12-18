/* ================= WILDLIFE of a Loudoun woodland edge in December =================
   white-tailed deer in the woods, eastern gray squirrels, American crows, Canada geese,
   northern cardinals in the shrubs, mallards on the creek, a red-tailed hawk overhead,
   cottontails and a red fox at dusk. */
const FAUNA=[];
function inForest(x,z){for(const f of GEO.forest)if(inPoly(x,z,f))return true;return false}
function nearPoint(x,z,r,test,rnd){for(let i=0;i<60;i++){const a=rnd()*6.283,d=rnd()*r,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(px>WX0+3&&px<WX0+WW-3&&pz>WZ0+3&&pz<WZ0+WH-3&&test(px,pz))return [px,pz]}return [x,z]}
function part(g,geo,c,x,y,z){const m=new T.Mesh(geo,M(c));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m}
function leg(g,c,x,y,z,len,w){const p=new T.Group();p.position.set(x,y,z);g.add(p);const m=new T.Mesh(new T.BoxGeometry(w,len,w).translate(0,-len/2,0),M(c));m.castShadow=true;p.add(m);return p}
function mkDeer(){const g=new T.Group(),c='#7d6a58';const b=part(g,new T.SphereGeometry(.5,10,8).scale(.75,.78,1.55),c,0,1.05,0);part(g,new T.SphereGeometry(.38,8,6).scale(.8,.5,1.6),'#cdbfae',0,.86,0);
  const neck=new T.Group();neck.position.set(0,1.25,.62);g.add(neck);part(neck,new T.BoxGeometry(.22,.62,.26).translate(0,.25,.08).rotateX(.5),c,0,0,0);const head=part(neck,new T.BoxGeometry(.2,.22,.42).translate(0,0,.12),'#6e5d4d',0,.55,.32);
  part(neck,new T.BoxGeometry(.05,.18,.12),'#5d4d40',.12,.7,.22);part(neck,new T.BoxGeometry(.05,.18,.12),'#5d4d40',-.12,.7,.22);part(neck,new T.BoxGeometry(.08,.07,.08),'#1d1d1d',0,.52,.56);
  part(g,new T.BoxGeometry(.16,.24,.08),'#f4f1ea',0,1.12,-.78);
  const L=[[.17,.95,.5],[-.17,.95,.5],[.17,.95,-.5],[-.17,.95,-.5]].map(([x,y,z])=>leg(g,'#6e5d4d',x,y,z,.95,.09));return {g,neck,L,h:0}}
function mkSquirrel(){const g=new T.Group(),c='#8b8680';part(g,new T.SphereGeometry(.09,8,6).scale(1,1,1.6),c,0,.1,0);part(g,new T.SphereGeometry(.06,8,6),c,0,.16,.13);
  const tail=new T.Group();tail.position.set(0,.12,-.13);g.add(tail);part(tail,new T.SphereGeometry(.07,8,6).scale(.9,2.2,.9),'#a19b94',0,.12,-.04).rotation.x=-.3;return {g,tail,L:[]}}
function mkBird(c,size,beak){const g=new T.Group();part(g,new T.SphereGeometry(.1,8,6).scale(1,.95,1.8),c,0,.12,0);part(g,new T.SphereGeometry(.07,8,6),c,0,.2,.15);part(g,new T.ConeGeometry(.025,.07,6).rotateX(Math.PI/2),beak,0,.19,.24);
  const wings=[-1,1].map(s=>{const w=new T.Group();w.position.set(s*.07,.15,0);g.add(w);part(w,new T.BoxGeometry(.32,.015,.16).translate(s*.16,0,0),c,0,0,0);return w});part(g,new T.BoxGeometry(.08,.02,.16),c,0,.13,-.22);g.scale.setScalar(size);return {g,wings,L:[]}}
function mkGoose(){const g=new T.Group();part(g,new T.SphereGeometry(.2,10,8).scale(1,.85,1.9),'#7e715f',0,.38,0);part(g,new T.SphereGeometry(.12,8,6).scale(1,.8,1.4),'#ece6da',0,.3,.18);
  const neck=new T.Group();neck.position.set(0,.45,.3);g.add(neck);part(neck,new T.CylinderGeometry(.045,.055,.42,6).translate(0,.2,0).rotateX(.25),'#1c1c1c',0,0,0);part(neck,new T.SphereGeometry(.07,8,6).scale(1,1,1.5),'#1c1c1c',0,.42,.12);part(neck,new T.BoxGeometry(.1,.06,.06),'#f4f1ea',0,.41,.1);
  part(neck,new T.ConeGeometry(.03,.09,6).rotateX(Math.PI/2),'#222',0,.41,.24);part(g,new T.BoxGeometry(.18,.06,.14),'#1c1c1c',0,.4,-.4);const L=[[.07,.22,0],[-.07,.22,0]].map(([x,y,z])=>leg(g,'#333',x,y,z,.22,.035));return {g,neck,L}}
function mkDuck(){const g=new T.Group();part(g,new T.SphereGeometry(.13,8,6).scale(1,.7,1.7),'#8a7a66',0,.05,0);part(g,new T.SphereGeometry(.075,8,6),'#1f5a3a',0,.15,.18);part(g,new T.BoxGeometry(.05,.02,.08),'#d9b43a',0,.14,.26);part(g,new T.BoxGeometry(.13,.02,.03),'#f4f1ea',0,.12,.11);return {g,L:[]}}
function mkRabbit(){const g=new T.Group(),c='#8a7a68';part(g,new T.SphereGeometry(.11,8,6).scale(1,.9,1.5),c,0,.12,0);part(g,new T.SphereGeometry(.07,8,6),c,0,.2,.14);part(g,new T.BoxGeometry(.03,.13,.05),c,.03,.3,.12);part(g,new T.BoxGeometry(.03,.13,.05),c,-.03,.3,.12);part(g,new T.SphereGeometry(.04,6,4),'#f4f1ea',0,.15,-.17);return {g,L:[]}}
function mkFox(){const g=new T.Group(),c='#b8602e';part(g,new T.SphereGeometry(.2,8,6).scale(.8,.8,2),c,0,.42,0);part(g,new T.SphereGeometry(.12,8,6).scale(1,.9,1.3),c,0,.52,.42);part(g,new T.ConeGeometry(.06,.14,6).rotateX(Math.PI/2),'#f1e6d8',0,.5,.58);
  part(g,new T.ConeGeometry(.04,.1,4),'#2a1a10',.06,.66,.4);part(g,new T.ConeGeometry(.04,.1,4),'#2a1a10',-.06,.66,.4);part(g,new T.SphereGeometry(.09,8,6).scale(1,1,3.4),c,0,.4,-.6).rotation.x=.25;part(g,new T.SphereGeometry(.05,6,4),'#f4f1ea',0,.32,-.9);
  const L=[[.08,.34,.25],[-.08,.34,.25],[.08,.34,-.25],[-.08,.34,-.25]].map(([x,y,z])=>leg(g,'#2a1a10',x,y,z,.34,.05));return {g,L}}
function mkHawk(){const g=new T.Group();part(g,new T.SphereGeometry(.15,8,6).scale(1,.8,2.6),'#6b5038',0,0,0);const wings=[-1,1].map(s=>{const w=new T.Group();w.position.set(s*.1,0,0);g.add(w);part(w,new T.BoxGeometry(.6,.03,.42).translate(s*.3,0,0),'#5e4632',0,0,0);part(w,new T.BoxGeometry(.4,.03,.3).translate(s*.8,0,-.04),'#4f3a2a',0,0,0);return w});
  part(g,new T.BoxGeometry(.24,.02,.28),'#a5543a',0,0,-.48);return {g,wings,L:[]}}
function spawn(kind,mk,x,z,o){const a=Object.assign(mk(),{kind,x,z,hx:x,hz:z,tx:x,tz:z,y:0,ry:Math.random()*6.28,st:'idle',t:Math.random()*4,ph:Math.random()*6},o||{});a.g.position.set(x,terr(x,z),z);world.add(a.g);FAUNA.push(a);return a}
function buildFauna(){
  const r=seeded(99);
  // deer: a small herd bedded in the woods between the playground and the creek
  const tm=TRAIL?[(TRAIL[0]+TRAIL[2])/2,(TRAIL[1]+TRAIL[3])/2]:[PAV.x,PAV.z];
  for(let i=0;i<4;i++){const [x,z]=nearPoint(tm[0],tm[1],22,inForest,r);spawn('deer',mkDeer,x,z,{scale:i==3?.85:1,home:[tm[0],tm[1]],R:34})}
  // gray squirrels around the trees on the masjid grounds and islands
  const near=GEO.trees.filter(t=>!SPEC[t[2]].ever&&Math.hypot(t[0],t[1])<95&&!inForest(t[0],t[1]));
  for(let i=0;i<9;i++){const t=near[(r()*near.length)|0]||[30,30];const [x,z]=nearPoint(t[0],t[1],5,()=>true,r);spawn('squirrel',mkSquirrel,x,z,{tree:t,R:8})}
  // crows on the back lot and the front lawn; geese on the grass by the playground
  const spots=[L2G(10,-62),L2G(70,86),L2G(-10,62)];for(let i=0;i<7;i++){const s=spots[0];const [x,z]=nearPoint(s[0],s[1],7,()=>true,r);spawn('crow',()=>mkBird('#161616',1.7,'#111'),x,z,{spots,si:0,R:7})}
  {const gp=obbW(PLAY,-2,PLAY.w/2+6);for(let i=0;i<6;i++){const [x,z]=nearPoint(gp[0],gp[1],6,(x,z)=>!inForest(x,z),r);spawn('goose',mkGoose,x,z,{home:gp,R:10})}}
  // cardinals in the foundation shrubs
  for(let i=0;i<4;i++){const s=GEO.shrubs[(r()*GEO.shrubs.length)|0];spawn('cardinal',()=>mkBird(i%2?'#b3261e':'#9a7a5a',.75,'#e0702a'),s[0],s[1],{shrub:s,R:3})}
  // mallards on the creek
  const w=GEO.water.main;for(let i=0;i<3;i++){const k=Math.floor(w.length*(.35+i*.04));spawn('duck',mkDuck,w[k][0],w[k][1],{wi:k,dir:i%2?1:-1})}
  spawn('hawk',mkHawk,0,0,{R:70});
  for(let i=0;i<2;i++){const q=obbW(PLAY,3+i*6,PLAY.w/2+8);spawn('rabbit',mkRabbit,q[0],q[1],{home:q,R:9,dusk:1})}
  {const [x,z]=nearPoint(tm[0],tm[1],10,inForest,r);spawn('fox',mkFox,x,z,{home:tm,R:40,dusk:2})}
}
function faunaUpdate(dt){const p=me.g.position,ins=inside(),h=st.clock/3600;
  for(const a of FAUNA){const g=a.g;const dP=Math.hypot(p.x-a.x,p.z-a.z);const far=dP>150;
    const show=!(a.dusk==1&&h<15.8)&&!(a.dusk==2&&h<16.6);g.visible=show&&!far;if(!g.visible)continue;a.t-=dt;a.ph+=dt;
    const flee=!ins&&dP<({deer:st.riding?30:22,squirrel:5,crow:8,goose:6,cardinal:3.5,rabbit:9,fox:16}[a.kind]||0);
    let spd=0;
    if(a.kind=='hawk'){a.ph+=dt*.08;a.x=Math.cos(a.ph*.25)*a.R+10;a.z=Math.sin(a.ph*.25)*a.R+20;a.y=48+Math.sin(a.ph)*3;g.position.set(a.x,a.y,a.z);g.rotation.set(0,-a.ph*.25,Math.PI*.12);a.wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*(.05+Math.sin(a.ph*3)*.04));continue}
    if(a.kind=='duck'){const w=GEO.water.main;let sp=.12;if(a.lureT>0){a.lureT-=dt;let bk=a.wi,bd=1e9;for(let k=0;k<w.length;k+=2){const d=Math.hypot(w[k][0]-a.lure[0],w[k][1]-a.lure[1]);if(d<bd){bd=d;bk=k}}const df=bk-a.wi;a.dir=df>0?1:-1;sp=Math.abs(df)<1.2?0:.6}a.wi+=a.dir*dt*sp;if(a.wi<w.length*.2||a.wi>w.length*.8)a.dir*=-1;const i=clamp(Math.floor(a.wi),0,w.length-2),t=a.wi-i;a.x=w[i][0]+(w[i+1][0]-w[i][0])*t+Math.sin(a.ph*.3)*.6;a.z=w[i][1]+(w[i+1][1]-w[i][1])*t;
      g.position.set(a.x,w[i][2]+.02+Math.sin(a.ph*2)*.01,a.z);g.rotation.y=Math.atan2(w[i+1][0]-w[i][0],w[i+1][1]-w[i][1])*(a.dir>0?1:-1)+(a.dir>0?0:Math.PI);continue}
    if(a.kind=='crow'&&(a.st=='fly'||flee&&a.st!='fly')){if(a.st!='fly'){a.st='fly';a.t=7+Math.random()*3;a.si=(a.si+1+(Math.random()*2|0))%a.spots.length;a.fx=a.x;a.fz=a.z;a.y=0;for(const c of FAUNA)if(c.kind=='crow'&&c!==a&&Math.hypot(c.x-a.x,c.z-a.z)<14&&c.st!='fly'){c.st='fly';c.t=a.t+Math.random();c.si=a.si;c.fx=c.x;c.fz=c.z;c.y=0}}
      const s=a.spots[a.si];const k=clamp(1-a.t/8,0,1);const cx=a.fx+(s[0]-a.fx)*k,cz=a.fz+(s[1]-a.fz)*k;const ang=a.ph*1.3+FAUNA.indexOf(a);const nx=cx+Math.cos(ang)*4*(1-k),nz=cz+Math.sin(ang)*4*(1-k);
      const ny=terr(nx,nz)+Math.sin(k*Math.PI)*16+(k<1?.4:0);g.rotation.y=Math.atan2(nx-a.x,nz-a.z);a.x=nx;a.z=nz;g.position.set(nx,ny,nz);a.wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*Math.sin(a.ph*16)*.8);
      if(a.t<=0){a.st='idle';a.t=2;a.wings.forEach(w=>w.rotation.z=0)}continue}
    if(a.kind=='squirrel'&&(a.st=='climb'||flee&&a.st!='climb')){if(a.st!='climb'){a.st='climb';a.t=7;a.y=0}const t=a.tree;const d=Math.hypot(t[0]-a.x,t[1]-a.z);
      if(d>.45){a.x+=(t[0]+.4-a.x)*Math.min(1,dt*6);a.z+=(t[1]-a.z)*Math.min(1,dt*6);g.rotation.set(0,Math.atan2(t[0]-a.x,t[1]-a.z),0)}else{a.y=Math.min(4.5,a.y+dt*3);g.rotation.set(-Math.PI/2,0,0)}
      if(a.t<=0){a.y=Math.max(0,a.y-dt*2.5);if(a.y<=0){a.st='idle';g.rotation.set(0,a.ry,0)}}g.position.set(a.x,terr(a.x,a.z)+a.y,a.z);continue}
    if(flee&&a.st!='flee'){a.st='flee';a.t={deer:4.5,goose:3,cardinal:1,rabbit:2.5,fox:3}[a.kind]||2;const ax=a.x-p.x,az=a.z-p.z,d=Math.hypot(ax,az)||1;
      let tx=a.x+ax/d*20,tz=a.z+az/d*20;if(a.kind=='deer'||a.kind=='fox'||a.kind=='rabbit'){const q=nearPoint(tx,tz,12,inForest,Math.random);tx=q[0];tz=q[1]}if(a.kind=='cardinal'){const s=GEO.shrubs[(Math.random()*GEO.shrubs.length)|0];if(Math.hypot(s[0]-a.x,s[1]-a.z)<30){tx=s[0];tz=s[1]}}a.tx=tx;a.tz=tz}
    if(a.st=='flee'&&a.t<=0)a.st='idle';
    if(a.st=='idle'&&a.t<=0){a.st=Math.random()<.55?'walk':'idle';a.t=2+Math.random()*5;if(a.st=='walk'){const c=a.home||(a.tree?[a.tree[0],a.tree[1]]:a.shrub?[a.shrub[0],a.shrub[1]]:a.spots?a.spots[a.si]:[a.hx,a.hz]);
      const q=nearPoint(c[0],c[1],a.R,(x,z)=>a.kind=='deer'||a.kind=='fox'?inForest(x,z):a.kind=='goose'||a.kind=='rabbit'?!inForest(x,z):true,Math.random);a.tx=q[0];a.tz=q[1]}}
    const dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);
    if((a.st=='walk'||a.st=='flee')&&d>.3){spd={deer:a.st=='flee'?7.5:.7,goose:a.st=='flee'?1.6:.45,squirrel:1.8,crow:.6,cardinal:a.st=='flee'?6:.4,rabbit:a.st=='flee'?5:.5,fox:a.st=='flee'?6:1.4}[a.kind]||.5;
      a.x+=dx/d*spd*dt;a.z+=dz/d*spd*dt;let dr=Math.atan2(dx,dz)-a.ry;dr=Math.atan2(Math.sin(dr),Math.cos(dr));a.ry+=dr*Math.min(1,dt*6)}else if(a.st=='walk'){a.st='idle';a.t=1+Math.random()*5}
    const hop=(a.kind=='squirrel'||a.kind=='rabbit'||a.kind=='crow'||a.kind=='cardinal')&&spd?Math.abs(Math.sin(a.ph*(a.kind=='crow'?7:10)))*(a.kind=='crow'?.06:.1):0;
    const bound=a.kind=='deer'&&a.st=='flee'?Math.abs(Math.sin(a.ph*5))*.5:0;
    let y=terr(a.x,a.z)+hop+bound;if(a.kind=='cardinal'){y+=a.st=='flee'?1.2:.55+(Math.sin(a.ph*.7)>.6?.15:0)}
    g.position.set(a.x,y,a.z);g.rotation.y=a.ry;if(a.scale)g.scale.setScalar(a.scale);
    if(a.L.length)a.L.forEach((l,i)=>l.rotation.x=spd?Math.sin(a.ph*(spd>3?11:6)+(i%2?Math.PI:0)+(i>1?.8:0))*(spd>3?.9:.35):0);
    if(a.neck){const graze=a.st=='idle'&&Math.sin(a.ph*.4+a.hx)>-.2;a.neck.rotation.x+=((graze?(a.kind=='deer'?1.25:.9):a.st=='flee'?-.25:0)-a.neck.rotation.x)*Math.min(1,dt*3)}
    if(a.tail)a.tail.rotation.x=-.3+Math.sin(a.ph*3)*.15}}
