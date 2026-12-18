/* ================= PROCEDURAL TEXTURES ================= */
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ctex(c,rep){const t=new T.CanvasTexture(c);t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}return t}
function noiseCanvas(w,h,base,amp,seed,blur){const c=cvs(w,h),g=c.getContext('2d'),id=g.createImageData(w,h),r=seeded(seed||3);
  // value noise, two octaves, tileable
  const oct=(cell)=>{const gw=Math.ceil(w/cell),gh=Math.ceil(h/cell),v=new Float32Array(gw*gh);for(let i=0;i<v.length;i++)v[i]=r();
    return (x,y)=>{const fx=x/cell,fy=y/cell,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;const s=t=>t*t*(3-2*t);const a=v[(iy%gh)*gw+(ix%gw)],b=v[(iy%gh)*gw+((ix+1)%gw)],c2=v[((iy+1)%gh)*gw+(ix%gw)],d=v[((iy+1)%gh)*gw+((ix+1)%gw)];return (a*(1-s(tx))+b*s(tx))*(1-s(ty))+(c2*(1-s(tx))+d*s(tx))*s(ty)}};
  const o1=oct(w/8),o2=oct(w/32);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=(o1(x,y)*.55+o2(x,y)*.3+r()*.15-.5)*amp;const i=(y*w+x)*4;id.data[i]=clamp(base[0]+n,0,255);id.data[i+1]=clamp(base[1]+n,0,255);id.data[i+2]=clamp(base[2]+n*.9,0,255);id.data[i+3]=255}
  g.putImageData(id,0,0);return c}
const TX={};
function makeTextures(){
  // fine grain multiplier for the ground, ~2 m tile
  TX.detail=ctex(noiseCanvas(256,256,[128,128,128],90,11),true);
  // brick, running bond, 4 courses per ~0.27 m; texture covers 2.4 m x 1.6 m
  TX.brick=ctex((()=>{const c=cvs(512,512),g=c.getContext('2d');g.fillStyle='#a59378';g.fillRect(0,0,512,512);const r=seeded(5);
    const bh=512/24,bw=512/9;for(let row=0;row<24;row++){const off=row%2?bw/2:0;for(let k=-1;k<10;k++){const x=k*bw+off,y=row*bh;const t=r();g.fillStyle=`rgb(${190+t*30-(row%8==7?45:0)},${158+t*26-(row%8==7?40:0)},${120+t*22-(row%8==7?35:0)})`;g.fillRect(x+2,y+2,bw-4,bh-4);
      g.fillStyle='rgba(0,0,0,.06)';g.fillRect(x+2,y+bh-6,bw-4,4)}}return c})(),true);
  TX.precast=ctex(noiseCanvas(128,128,[214,206,190],26,8),true);
  TX.roof=ctex((()=>{const c=noiseCanvas(256,256,[178,180,178],30,9),g=c.getContext('2d');g.strokeStyle='rgba(90,90,90,.35)';g.lineWidth=2;for(let x=0;x<256;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,256);g.stroke()}return c})(),true);
  TX.metalRoof=ctex((()=>{const c=cvs(128,128),g=c.getContext('2d');g.fillStyle='#7a2d22';g.fillRect(0,0,128,128);for(let x=0;x<128;x+=16){g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x,0,2,128);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+2,0,2,128)}return c})(),true);
  TX.shingle=ctex((()=>{const c=noiseCanvas(128,128,[70,70,74],40,12),g=c.getContext('2d');g.strokeStyle='rgba(0,0,0,.35)';for(let y=0;y<128;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();for(let x=(y/16)%2*8;x<128;x+=16){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+16);g.stroke()}}return c})(),true);
  TX.siding=ctex((()=>{const c=cvs(256,256),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=11){g.fillStyle='rgba(0,0,0,.13)';g.fillRect(0,y,256,2)}
    // a window every 3 m bay, sill height ~1 m; texture = 3 m x 3 m
    g.fillStyle='#2b3540';g.fillRect(80,60,96,110);g.fillStyle='#eae6dc';g.fillRect(72,52,8,126);g.fillRect(176,52,8,126);g.fillRect(72,170,112,8);g.fillRect(124,60,4,110);g.fillRect(80,112,96,4);return c})(),true);
  TX.wood=ctex((()=>{const c=noiseCanvas(128,128,[150,118,82],40,14),g=c.getContext('2d');for(let x=0;x<128;x+=14){g.fillStyle='rgba(60,40,20,.45)';g.fillRect(x,0,2,128)}return c})(),true);
  TX.chain=ctex((()=>{const c=cvs(64,64),g=c.getContext('2d');g.strokeStyle='rgba(40,46,44,1)';g.lineWidth=2.2;for(let k=-64;k<128;k+=16){g.beginPath();g.moveTo(k,0);g.lineTo(k+64,64);g.stroke();g.beginPath();g.moveTo(k+64,0);g.lineTo(k,64);g.stroke()}return c})(),true);
  TX.picket=ctex((()=>{const c=cvs(64,128),g=c.getContext('2d');g.fillStyle='#1d1f21';for(let x=4;x<64;x+=16)g.fillRect(x,0,4,128);g.fillRect(0,8,64,5);g.fillRect(0,110,64,5);return c})(),true);
  TX.pool=ctex((()=>{const c=cvs(128,128),g=c.getContext('2d');const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,228,170,.85)');gr.addColorStop(.45,'rgba(255,214,150,.35)');gr.addColorStop(1,'rgba(255,200,130,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return c})());
  TX.arrow=ctex((()=>{const c=cvs(64,128),g=c.getContext('2d');g.fillStyle='rgba(240,240,232,.92)';g.beginPath();g.moveTo(32,6);g.lineTo(58,46);g.lineTo(40,46);g.lineTo(40,122);g.lineTo(24,122);g.lineTo(24,46);g.lineTo(6,46);g.closePath();g.fill();return c})());
  TX.zebra=ctex((()=>{const c=cvs(64,64),g=c.getContext('2d');g.fillStyle='rgba(240,240,232,.92)';for(let x=0;x<64;x+=32)g.fillRect(x+4,0,20,64);return c})(),true);
  TX.ada=ctex((()=>{const c=cvs(128,128),g=c.getContext('2d');g.fillStyle='#2b5fb4';g.fillRect(0,0,128,128);g.fillStyle='#fff';g.font='800 100px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('\u267F',64,70);return c})());
  TX.stop=ctex((()=>{const c=cvs(256,64),g=c.getContext('2d');g.fillStyle='rgba(240,240,232,.92)';g.font='900 58px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',128,34);return c})());
  TX.road=ctex((()=>{const c=cvs(256,256),g=c.getContext('2d');const id=noiseCanvas(256,256,[58,60,64],26,21);g.drawImage(id,0,0);
    const m=x=>x/13.5*256;g.fillStyle='rgba(236,236,228,.9)';g.fillRect(m(1.1),0,m(.15),256);g.fillRect(m(12.25),0,m(.15),256);
    g.fillStyle='rgba(226,186,60,.92)';g.fillRect(m(4.75),0,m(.12),256);g.fillRect(m(8.63),0,m(.12),256);for(let y=0;y<256;y+=256)for(const x of [4.98,8.4]){g.fillRect(m(x),y,m(.12),64)}
    g.fillStyle='rgba(0,0,0,.12)';for(const x of [2.2,3.6,9.7,11.1])g.fillRect(m(x),0,m(.7),256);return c})(),true);
  TX.road2=ctex((()=>{const c=cvs(128,256),g=c.getContext('2d');g.drawImage(noiseCanvas(128,256,[60,62,66],24,22),0,0);const m=x=>x/9*128;g.fillStyle='rgba(236,236,228,.9)';g.fillRect(m(.5),0,m(.12),256);g.fillRect(m(8.38),0,m(.12),256);g.fillStyle='rgba(226,186,60,.92)';g.fillRect(m(4.35),0,m(.1),256);g.fillRect(m(4.55),0,m(.1),256);return c})(),true);
  TX.water=ctex((()=>{const w=128,c=cvs(w,w),g=c.getContext('2d'),id=g.createImageData(w,w),r=seeded(31);const hgt=new Float32Array(w*w);
    for(let k=0;k<40;k++){const cx=r()*w,cy=r()*w,rad=4+r()*14,a=r()*.6+.2;for(let y=0;y<w;y++)for(let x=0;x<w;x++){let dx=Math.abs(x-cx),dy=Math.abs(y-cy);dx=Math.min(dx,w-dx);dy=Math.min(dy,w-dy);const d=Math.hypot(dx,dy)/rad;if(d<1)hgt[y*w+x]+=Math.cos(d*Math.PI*2)*a*(1-d)}}
    for(let y=0;y<w;y++)for(let x=0;x<w;x++){const hx=hgt[y*w+(x+1)%w]-hgt[y*w+(x+w-1)%w],hy=hgt[((y+1)%w)*w+x]-hgt[((y+w-1)%w)*w+x];const i=(y*w+x)*4;id.data[i]=128-hx*60;id.data[i+1]=128-hy*60;id.data[i+2]=255;id.data[i+3]=255}g.putImageData(id,0,0);return c})(),true);
  TX.bark=ctex(noiseCanvas(64,128,[110,98,86],70,17),true);
  TX.barkSy=ctex((()=>{const c=noiseCanvas(64,128,[214,212,204],26,18),g=c.getContext('2d'),r=seeded(4);for(let i=0;i<70;i++){g.fillStyle=`rgba(${150+r()*40},${146+r()*34},${128+r()*26},.45)`;g.beginPath();g.ellipse(r()*64,r()*128,2+r()*4,2+r()*5,r()*3,0,7);g.fill()}return c})(),true);
  TX.mulch=ctex(noiseCanvas(128,128,[104,72,50],70,19),true);
  TX.leaves=ctex(noiseCanvas(128,128,[112,92,64],80,23),true);
  TX.signADAMS=ctex((()=>{const c=cvs(1024,160),g=c.getContext('2d');g.fillStyle='#e7dcc2';g.font='600 104px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ADAMS CENTER',512,86);return c})());
  TX.monument=ctex((()=>{const c=cvs(1024,320),g=c.getContext('2d');g.fillStyle='#2f4a40';g.fillRect(0,0,1024,320);g.strokeStyle='#c9b27a';g.lineWidth=8;g.strokeRect(18,18,988,284);g.fillStyle='#efe6cf';g.font='600 120px Georgia,serif';g.textAlign='center';g.fillText('ADAMS Center',512,150);g.font='600 56px Archivo,sans-serif';g.fillStyle='#d9c690';g.fillText('46903 SUGARLAND RD',512,250);return c})());
  // winter crowns: side and top views of bare branching, drawn as fine twigs
  const twig=(kind)=>{const r=seeded({pop:3,oak:5,map:7,syc:9,dog:13,pear:15}[kind]);const side=cvs(256,256),top=cvs(256,256);
    const col={pop:'72,64,56',oak:'64,56,50',map:'92,62,56',syc:'150,140,126',dog:'80,72,66',pear:'70,62,58'}[kind];
    const leaf=kind=='oak'?.55:kind=='pear'?.3:0,lc=kind=='oak'?['#8a5a2e','#9b6a38','#7a4e2a']:['#6e2a2a','#8a3a30'];
    const br=(g,x,y,a,len,w,d)=>{const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;g.strokeStyle=`rgba(${col},${Math.min(1,.5+w*.25)})`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+x2)/2+(r()-.5)*len*.3,(y+y2)/2+(r()-.5)*len*.3,x2,y2);g.stroke();
      if(d<=0){if(leaf&&r()<leaf){g.fillStyle=lc[(r()*lc.length)|0];g.beginPath();g.ellipse(x2,y2,2.4,1.5,r()*3,0,7);g.fill()}if(kind=='map'&&r()<.5){g.fillStyle='#9a3030';g.fillRect(x2-1,y2-1,2,2)}return}
      const n=r()<.35?3:2;for(let i=0;i<n;i++)br(g,x2,y2,a+(i-(n-1)/2)*(kind=='pear'?.32:.55)+(r()-.5)*.5,len*(.7+r()*.12),w*.68,d-1)};
    let g=side.getContext('2d');g.lineCap='round';const stems=kind=='pear'?7:kind=='pop'?6:8;
    for(let i=0;i<stems;i++){const a=-Math.PI/2+(i/(stems-1)-.5)*(kind=='pear'?1.1:kind=='oak'?2.4:1.8);br(g,128+(r()-.5)*30,250,a,kind=='oak'?44:52,2.6,6)}
    g=top.getContext('2d');g.lineCap='round';for(let i=0;i<10;i++){const a=i/10*Math.PI*2+r()*.3;br(g,128,128,a,40,2.4,6)}
    return [ctex(side),ctex(top)]};
  TX.crown={};for(const k of ['pop','oak','map','syc','dog','pear'])TX.crown[k]=twig(k);
  TX.farTree=ctex((()=>{const c=cvs(128,128),g=c.getContext('2d'),r=seeded(41);g.lineCap='round';const br=(x,y,a,len,w,d)=>{const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;g.strokeStyle=`rgba(70,64,58,${.4+w*.2})`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();if(d>0)for(let i=0;i<2;i++)br(x2,y2,a+(i-.5)*.7+(r()-.5)*.4,len*.72,w*.7,d-1)};
    br(64,128,-Math.PI/2,34,3,7);return c})());
}
