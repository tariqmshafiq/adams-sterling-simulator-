/* ================= OPEN-WORLD EXTRAS: things to do outside ================= */
// a soccer ball and pop-up goal on the lawn, litter to pick up and bin, photo spots with a real snapshot,
// skipping stones and feeding the ducks at the creek, a stray masjid cat, holding the door for the uncles
const EXTRA={ball:null,cat:null,litter:[],bins:[],goal:null};
function dyn(o,gx,gz){const a=Object.assign({r:1.8,inn:0,f:0,icon:'\u2022'},o);Object.defineProperty(a,'x',{get:gx});Object.defineProperty(a,'z',{get:gz});ACTS.push(a);return a}
function buildExtras(){
  // --- soccer ball and a pop-up goal on the lawn west of the playground ---
  {const home=[-57,-40];const c=cvs(128,64),g=c.getContext('2d');g.fillStyle='#f4f4f0';g.fillRect(0,0,128,64);g.fillStyle='#222';for(let i=0;i<10;i++){const x=(i*29)%128,y=(i*17)%64;g.beginPath();for(let k=0;k<5;k++){const a=k/5*Math.PI*2;g.lineTo(x+Math.cos(a)*7,y+Math.sin(a)*7)}g.fill()}
    const m=new T.Mesh(new T.SphereGeometry(.11,16,12),new T.MeshLambertMaterial({map:ctex(c)}));m.castShadow=true;world.add(m);
    EXTRA.ball={m,x:home[0],z:home[1],vx:0,vz:0,home};
    const gx=-63.5,gz=-33.5,ga=.6;EXTRA.goal={x:gx,z:gz,a:ga};const gy=terr(gx,gz),gm=M('#f2f2f2'),net=new T.MeshBasicMaterial({color:'#ddd',wireframe:true,transparent:true,opacity:.5});
    const G=new T.Group();G.position.set(gx,gy,gz);G.rotation.y=ga;world.add(G);
    for(const s of [-1,1]){const p=new T.Mesh(new T.CylinderGeometry(.03,.03,1.1,6),gm);p.position.set(s*1.1,.55,0);G.add(p)}
    const top=new T.Mesh(new T.CylinderGeometry(.03,.03,2.2,6),gm);top.rotation.z=Math.PI/2;top.position.y=1.1;G.add(top);
    const nt=new T.Mesh(new T.BoxGeometry(2.2,1.1,.9,6,4,3),net);nt.position.set(0,.55,-.45);G.add(nt);
    dyn({name:'Soccer ball',r:1.4,verb:()=>'kick the ball',icon:'O',fn:()=>{const b=EXTRA.ball,ry=me.g.rotation.y,p=me.g.position;
      // aim roughly at the goal if facing it, otherwise straight ahead
      const tx=EXTRA.goal.x-b.x,tz=EXTRA.goal.z-b.z,L=Math.hypot(tx,tz),fx=Math.sin(ry),fz=Math.cos(ry);const aim=(fx*tx+fz*tz)/L>.8;
      const dx=aim?tx/L:fx,dz=aim?tz/L:fz,pw=aim?Math.min(11,4+L*.55):8;b.vx=dx*pw;b.vz=dz*pw;setAnim(me,'Run')}},()=>EXTRA.ball.x,()=>EXTRA.ball.z)}
  // --- litter around the lots and the pavilion, and the bins it goes in ---
  {const r=seeded(91),S_=GEO.stalls;const cupM=M('#f4f1ea'),wrapM=M('#d63a2f'),canM=M('#9aa4ad');
    for(let i=0;i<14;i++){let x,z;if(i<11){const s=S_[Math.floor(r()*S_.length)];x=s[0]-Math.sin(s[2])*3.6+(r()-.5)*1.5;z=s[1]-Math.cos(s[2])*3.6+(r()-.5)*1.5}else{const q=obbW(PAV,(r()-.5)*PAV.l*.8,(r()<.5?-1:1)*(PAV.w/2+1.5));x=q[0];z=q[1]}
      const k=i%3,geo=k==0?new T.CylinderGeometry(.045,.035,.11,8):k==1?new T.BoxGeometry(.16,.015,.1):new T.CylinderGeometry(.033,.033,.12,8);const m=new T.Mesh(geo,k==0?cupM:k==1?wrapM:canM);
      if(k!=1){m.rotation.z=Math.PI/2;m.rotation.y=r()*6}m.position.set(x,th(x,z)+(k==1?.01:.04),z);world.add(m);const it={m,x,z,i};EXTRA.litter.push(it);
      dyn({name:'Litter',r:1.2,icon:'L',cond:()=>!(st.litterGone||[]).includes(i),verb:()=>'pick up the trash',fn:()=>{st.litterGone=(st.litterGone||[]).concat(i);st.litter=(st.litter||0)+1;
        say([['',pick(['You grab the '+['cup','wrapper','can'][k]+'. Cleanliness is half of faith.','Into the bag it goes. An uncle nods at you from his car.','Got it. Somebody\u2019s going to step on fewer things today.'])]])}},()=>x,()=>z)}
    const binM=M('#2f5a3e'),lidM=M('#1f3a2a');
    for(const [x,z] of [[27.4,-19.6],[-30.2,-70],[-43,-52],[29.6,1.5]]){const y=th(x,z);const b=new T.Mesh(new T.CylinderGeometry(.32,.28,.9,12),binM);b.position.set(x,y+.45,z);b.castShadow=true;world.add(b);const l=new T.Mesh(new T.CylinderGeometry(.35,.35,.08,12),lidM);l.position.set(x,y+.94,z);world.add(l);obs(x,z,0,.33,.33);EXTRA.bins.push([x,z])}
    for(const s of GEO.sheds)EXTRA.bins.push([s.x,s.z]);
    EXTRA.bins.forEach(([x,z])=>act({inn:0,x,z,r:2.6,icon:'T',name:'Trash can',cond:()=>(st.litter||0)>0,verb:()=>'toss '+st.litter+' piece'+(st.litter>1?'s':'')+' of trash',fn:()=>{const n=st.litter;st.binned=(st.binned||0)+n;st.litter=0;
      if(st.binned>=EXTRA.litter.length)banner('Grounds spotless','Every piece of litter picked up. JazakAllahu khayran.',3800);else say([['','Clunk. '+n+' more piece'+(n>1?'s':'')+' off the ground. '+(EXTRA.litter.length-st.binned)+' to go, if you\u2019re counting.']])}}))}
  // --- photo spots: frame a shot and keep it ---
  {const spots=[[29.5,-2.5,'The front of the masjid'],[30,6,'Old main entrance and the lawn'],[-20,-36,'The accessible ramp and terrace']];
    const pv=obbW(PAV,PAV.l/2+6,0);spots.push([pv[0],pv[1],'The pavilion']);
    if(TRAIL)spots.push([TRAIL[2]+(TRAIL[0]-TRAIL[2])*.12,TRAIL[3]+(TRAIL[1]-TRAIL[3])*.12,'The creek']);
    for(const [x,z,n] of spots)act({inn:0,x,z,r:2.4,icon:'C',name:'Photo spot',verb:()=>'take a photo of '+n.toLowerCase(),fn:()=>snap(n)});
    dyn({name:'Deer',r:9,icon:'C',cond:()=>{const d=FAUNA.find(a=>a.kind=='deer'&&a.g.visible);return !!d},verb:()=>'quietly photograph the deer',fn:()=>snap('Deer at the woods\u2019 edge')},()=>{const d=FAUNA.find(a=>a.kind=='deer');return d?d.g.position.x:1e9},()=>{const d=FAUNA.find(a=>a.kind=='deer');return d?d.g.position.z:1e9})}
  // --- the creek: skip stones, feed the ducks ---
  if(TRAIL){const x=TRAIL[2]+(TRAIL[0]-TRAIL[2])*.03,z=TRAIL[3]+(TRAIL[1]-TRAIL[3])*.03;
    act({inn:0,x,z,r:2.4,icon:'~',name:'Flat stones',verb:()=>'skip a stone',fn:()=>{const n=Math.random()<.2?0:1+Math.floor(Math.random()*Math.random()*8);st.skipBest=Math.max(st.skipBest||0,n);
      say([['',n==0?'Plunk. Straight to the bottom. The ducks look unimpressed.':n+' skip'+(n>1?'s':'')+'! '+(n>=st.skipBest&&n>3?'A new personal best.':'Your best today is '+st.skipBest+'.')]])}})}
  dyn({name:'Ducks',r:5,icon:'D',verb:()=>'toss the ducks some oats',fn:()=>{const p=me.g.position;for(const a of FAUNA)if(a.kind=='duck'){a.lure=[p.x,p.z];a.lureT=14}
    say([['','You sprinkle a handful of oats on the water (never bread, ducks shouldn\u2019t eat it). Three heads turn at once.']])}},
    ()=>{const d=FAUNA.find(a=>a.kind=='duck');return d?d.x:1e9},()=>{const d=FAUNA.find(a=>a.kind=='duck');return d?d.z:1e9});
  // --- the masjid cat, who lives by the dumpster corral and judges everyone ---
  {const s=GEO.sheds[1]||GEO.sheds[0];const hx=s.x+3,hz=s.z+2;const fur=M('#c9772f'),wh=M('#f1e6d6'),G=new T.Group();
    const body=new T.Mesh(new T.SphereGeometry(.13,10,8),fur);body.scale.set(1,.85,2);body.position.y=.2;G.add(body);
    const belly=new T.Mesh(new T.SphereGeometry(.1,8,6),wh);belly.scale.set(1,.7,1.7);belly.position.set(0,.16,.02);G.add(belly);
    const head=new T.Mesh(new T.SphereGeometry(.1,10,8),fur);head.position.set(0,.33,.27);G.add(head);
    for(const sx of [-1,1]){const e=new T.Mesh(new T.ConeGeometry(.04,.08,4),fur);e.position.set(sx*.055,.44,.27);G.add(e);const ey=new T.Mesh(new T.SphereGeometry(.014,6,4),M('#3a7a2a'));ey.position.set(sx*.04,.35,.36);G.add(ey)}
    const legs=[];for(const [lx,lz] of [[-.07,.15],[.07,.15],[-.07,-.15],[.07,-.15]]){const l=new T.Mesh(new T.CylinderGeometry(.025,.022,.16,6),fur);l.position.set(lx,.08,lz);G.add(l);legs.push(l)}
    const tail=new T.Mesh(new T.CylinderGeometry(.02,.03,.36,6),fur);tail.position.set(0,.32,-.32);tail.rotation.x=-.7;G.add(tail);
    G.traverse(o=>{if(o.isMesh)o.castShadow=true});G.position.set(hx,th(hx,hz),hz);world.add(G);
    EXTRA.cat={g:G,legs,tail,x:hx,z:hz,tx:hx,tz:hz,hx,hz,wait:2,follow:0,ph:0};
    dyn({name:'Cat',r:1.6,icon:'c',verb:()=>st.catName?'pet '+st.catName:'pet the cat',fn:()=>{const c=EXTRA.cat;c.follow=25;c.wait=0;st.catPets=(st.catPets||0)+1;if(!st.catName&&st.catPets>=2)st.catName=pick(['Barakah','Simba','Zaytoun','Kunafa','Mishmish']);
      say([['',st.catPets==1?'The orange cat sniffs your hand, decides you pass inspection and leans in. Purring like a small engine.':st.catName?st.catName+' headbutts your shin and trots after you. Apparently you\u2019re friends now.':'The cat flops over in the sun. You have been chosen.']])}},()=>EXTRA.cat.x,()=>EXTRA.cat.z)}
  // --- hold the door at the main entrance ---
  act({inn:0,x:FP.x1+2.2,z:EXTDOORS[0][1]+2.6,r:1.6,icon:'+',name:'Main doors',verb:()=>'hold the door for people',fn:()=>{st.doors=(st.doors||0)+1;say([['',pick(['An uncle with a cane: "JazakAllah khair, beta. May Allah make it easy for you."','A mom pushing a stroller mouths "thank you" and a toddler waves at you.','Three aunties in a row. One of them pinches your cheek. Worth it.','A grandfather shakes your hand on the way in. His hand is warm and very strong.'])]])}});
}
let snapEl=null;
function snap(title){R.render(S,cam);let url='';try{url=R.domElement.toDataURL('image/jpeg',.72)}catch(e){}
  st.photos=(st.photos||0)+1;
  if(!snapEl){snapEl=document.createElement('div');snapEl.style.cssText='position:fixed;left:50%;top:44%;transform:translate(-50%,-50%) rotate(-3deg);background:#fbfaf6;padding:10px 10px 34px;box-shadow:0 12px 40px rgba(0,0,0,.5);z-index:9999;transition:opacity .5s,transform .5s;pointer-events:none;font:600 14px Archivo,sans-serif;color:#333;text-align:center';document.body.appendChild(snapEl)}
  snapEl.innerHTML=(url?`<img src="${url}" style="display:block;width:min(62vw,420px);height:auto">`:'<div style="width:300px;height:180px;background:#ccc"></div>')+`<div style="margin-top:8px">${title} \u00b7 photo ${st.photos}</div>`;
  snapEl.style.opacity=1;const fl=document.createElement('div');fl.style.cssText='position:fixed;inset:0;background:#fff;z-index:9998;opacity:.9;transition:opacity .4s;pointer-events:none';document.body.appendChild(fl);requestAnimationFrame(()=>{fl.style.opacity=0});setTimeout(()=>fl.remove(),500);
  clearTimeout(snap.t);snap.t=setTimeout(()=>{snapEl.style.opacity=0},2600)}
let _pp=null;
function extrasUpdate(dt){const p=me.g.position;
  // ball: nudge when walked into, roll with friction, score in the goal
  const b=EXTRA.ball;if(b){const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);
    if(_pp&&d<.55&&d>.01){const vx=(p.x-_pp[0])/dt,vz=(p.z-_pp[1])/dt,sp=Math.hypot(vx,vz);if(sp>.5){b.vx=dx/d*sp*1.4+vx*.3;b.vz=dz/d*sp*1.4+vz*.3}}
    const sp=Math.hypot(b.vx,b.vz);if(sp>.01){const nx=b.x+b.vx*dt,nz=b.z+b.vz*dt;const slope=th(nx,nz)-th(b.x,b.z);
      if(Math.abs(slope)>.25||Math.hypot(nx-b.home[0],nz-b.home[1])>30){b.vx*=-.5;b.vz*=-.5}else{b.x=nx;b.z=nz}
      const k=Math.exp(-1.1*dt);b.vx*=k;b.vz*=k;const ax=new T.Vector3(b.vz,0,-b.vx).normalize();b.m.rotateOnWorldAxis(ax,sp*dt/.11)}
    b.m.position.set(b.x,th(b.x,b.z)+.11,b.z);
    const g=EXTRA.goal,s=Math.sin(g.a),c=Math.cos(g.a),lx=(b.x-g.x)*c-(b.z-g.z)*s,lz=(b.x-g.x)*s+(b.z-g.z)*c;
    if(!b.scored&&Math.abs(lx)<1.05&&lz<0&&lz>-.8){b.scored=1;st.goals=(st.goals||0)+1;b.vx*=.1;b.vz*=.1;banner('GOAL!',st.goals>1?st.goals+' today. The playground kids are chanting your name.':'Top corner. A kid on the swings goes wild.',2200);setTimeout(()=>{b.x=b.home[0];b.z=b.home[1];b.vx=b.vz=0;b.scored=0},2400)}}
  _pp=[p.x,p.z];
  // litter state follows the save
  const gone=st.litterGone||[];for(const it of EXTRA.litter)it.m.visible=!gone.includes(it.i);
  // cat: wanders near home, or trots after you for a while once petted
  const c=EXTRA.cat;if(c){c.follow=Math.max(0,c.follow-dt);c.wait-=dt;
    if(c.follow>0&&!inside()){const d=Math.hypot(p.x-c.x,p.z-c.z);if(d>1.4){c.tx=p.x-Math.sin(me.g.rotation.y)*1.1;c.tz=p.z-Math.cos(me.g.rotation.y)*1.1}else{c.tx=c.x;c.tz=c.z}}
    else if(c.wait<=0&&Math.hypot(c.tx-c.x,c.tz-c.z)<.2){c.tx=c.hx+(Math.random()-.5)*10;c.tz=c.hz+(Math.random()-.5)*8;c.wait=3+Math.random()*6}
    const d=Math.hypot(c.tx-c.x,c.tz-c.z),spd=c.follow>0?2.4:.7;let mv=0;
    if(d>.15&&(c.wait<=0||c.follow>0)){const v=Math.min(d,spd*dt);c.x+=(c.tx-c.x)/d*v;c.z+=(c.tz-c.z)/d*v;c.g.rotation.y=Math.atan2(c.tx-c.x,c.tz-c.z);mv=1}
    c.ph+=dt*(mv?spd*7:1.5);c.legs.forEach((l,i)=>l.rotation.x=mv?Math.sin(c.ph+(i%2?0:Math.PI)+(i>1?Math.PI/2:0))*.6:0);c.tail.rotation.z=Math.sin(c.ph*.4)*.4;
    c.g.position.set(c.x,th(c.x,c.z),c.z)}}
