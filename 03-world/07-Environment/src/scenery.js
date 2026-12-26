/* Draws the place around the fight in the language of the cover: a bold inked sea below, the baked
   set, the light and marks of this one room, lamps and weather. Pictures are made once; every
   frame only moves them. */
import {expose,surface,later,settle,chance,isSoft,K} from './kiln.js';
import {builders,VIEW} from './sets.js';
import {bounds} from './pool-geometry.js';
const {sin,cos,PI,min,max,abs,ceil,floor,hypot}=Math,TAU=PI*2,sides=[-1,1];
const DRESS={x:-930,y:-420,w:1860,h:830},TILE={w:1500,h:1500*K};
const rgb=(hex,a=1)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).concat(a);
// Colour script. sea: trough, deep, body, light, foam. shade multiplies the unlit floor, light is what falls on it.
const acts=[
 {sea:['#04222a','#084a50','#10807a','#2fb3a3','#ffefcd'],wave:[5,2,1.7],drift:[-13,17],foam:'#f6e7c4',air:['#d8602c','#7a2c1c'],solid:[-800,-300,800,300],hull:[-816,-318,816,340],
  lamp:'#ff8a38',core:'#ffd08a',shade:'#54709c',dim:'#34486a',light:'#ffb070',pool:['#07151b','#ff6a2c','#ffd9a0'],sun:[452,-398,172,'#ff3a1c','#ff7a2a'],mist:'#ff9a5a',edge:['#020a12','#1a0a08']},
 {sea:['#030b1e','#071f49','#0c3f74','#1a7ba3','#c4f4f6'],wave:[4,1,.8],drift:[-6,7],foam:'#a9e6ee',air:['#0b3a6a','#04122a'],solid:[-690,-1056,690,340],hull:null,
  lamp:'#2f8dff',core:'#a9e8ff',shade:'#446f9c',dim:'#27456e',light:'#8fe4ff',pool:['#030d1c','#1fb4f0','#c4f6ff'],sun:null,mist:'#5fb8ff',edge:['#010512','#02102a']},
 {sea:['#05070f','#0c1526','#182b45','#3b5470','#d8cfd6'],wave:[4,2,1.35],drift:[-30,30],foam:'#d8cfd6',air:['#a3140c','#2a0508'],solid:[-690,-380,690,380],hull:null,
  lamp:'#ff6420',core:'#ffc08a',shade:'#484e66',dim:'#282c3d',light:'#ff8a4a',pool:['#08080e','#e8321a','#ffb060'],sun:[0,-660,455,'#f01c12','#ff4a1e'],mist:'#ff4a2a',edge:['#080204','#1a0304']}
];
export const actOf=run=>run.rogue?.act??(run.levelState?.pool===2?run.levelState.id==='B7'?2:1:0);
const sheet=(w,h,draw)=>{const c=document.createElement('canvas');c.width=ceil(w);c.height=ceil(h);draw?.(c.getContext('2d'),c);return c};

export function createScenery({g,glow,dot}){
 const sets=[],seas=[],fallen=[],discs=[],airs=[],surf=[],crowns=[];let density=1.25,room='',place=null,grit=null,puddles=[],calmNow=false;
 function plan(act){
  if(sets[act])return sets[act];
  const model=builders[act](),entry={...model,picture:null};delete entry.S;
  entry.job=later(expose(model.S,VIEW,density,model.mood),picture=>entry.picture=picture);
  return sets[act]=entry;
 }
 function ready(act){const entry=plan(act);if(!entry.picture)settle(entry.job);return entry}
 // A handful of drawings of the same water; the frames melt into one another.
 function tide(act){
  if(seas[act])return seas[act];
  const look=acts[act],n=isSoft()?3:8,colors=look.sea.map(c=>rgb(c));
  return seas[act]=Array.from({length:n},(_,i)=>g.createPattern(surface(3,isSoft()?640:896,[0,0,0,0],[0,0,0,0],3+act*7,{colors,wave:look.wave,phase:i/n}),'repeat'));
 }
 function load(){
  density=isSoft()?.75:max(.95,min(1.5,innerWidth*min(devicePixelRatio||1,1.5)/1536));
  grit=surface(2,512,[1,1,1,1],undefined,7);tide(0);ready(0);
 }
 // The other places are baked while the first one is being played.
 function prepare(){for(let act=1;act<3;act++){tide(act);plan(act)}fallen[0]??=surface(1,512,[.86,.97,1,.85],[.2,.6,.68,.42],4);disc(0);disc(2);skirt(0);crown(0)}

 // ---- drawn once --------------------------------------------------------------------
 // The sun lies on the water: a flat disc cut by the swell.
 function disc(act){
  const [,,r,color,rim]=acts[act].sun,n=chance(5+act);
  return discs[act]??=[0,1,2].map(()=>sheet(r*2,r*2,c=>{
   c.translate(r,r);c.beginPath();c.arc(0,0,r-2,0,TAU);const a=c.createLinearGradient(0,-r,0,r);a.addColorStop(0,color);a.addColorStop(1,rim);c.fillStyle=a;c.fill();
   c.globalCompositeOperation='destination-out';
   for(let i=0;i<11;i++){
    const u=i/10,y=-r*.02+u**1.4*r*.98+(n()-.5)*9,h=2+u*13+n()*5,x=(n()-.5)*r*1.5,w=r*(.22+u*.5+n()*.5);
    c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w*.4,y-h*1.4,x,y-h*.2);c.quadraticCurveTo(x+w*.5,y+h*.6,x+w,y-h*.4);c.quadraticCurveTo(x+w*.4,y+h*1.6,x,y+h);c.quadraticCurveTo(x-w*.5,y+h*.3,x-w,y);c.fill();
   }
  }));
 }
 // Torn foam that follows a straight hull. The first and last pixel meet.
 function skirt(act){
  if(surf[act])return surf[act];
  const n=chance(31+act),W=1024,foam=acts[act].foam,light=acts[act].sea[3];
  return surf[act]=sheet(W,64,c=>{
   const lobes=[];let x=0;while(x<W-26){const w=22+n()*58;lobes.push([x,min(W,x+w),n()]);x+=w}lobes[lobes.length-1][1]=W;
   const band=(deep,color)=>{c.beginPath();c.moveTo(0,0);for(const [a,b,k] of lobes){const d=deep*(.45+k*.75);c.bezierCurveTo(a+(b-a)*.02,d*1.25,a+(b-a)*.98,d*1.25,b,deep*.24)}c.lineTo(W,0);c.fillStyle=color;c.fill()};
   c.globalAlpha=.6;band(40,light);c.globalAlpha=1;band(24,foam);
   c.globalCompositeOperation='destination-out';for(let i=0;i<70;i++){const X=n()*W,Y=5+n()*17,w=5+n()*17;c.beginPath();c.ellipse(X,Y,w,1.4+n()*2.4,.06,0,TAU);c.fill()}
   c.globalCompositeOperation='source-over';c.fillStyle=foam;for(let i=0;i<60;i++){const X=n()*W,Y=18+n()*34;c.globalAlpha=.8;c.fillRect(X,Y,2+n()*5,1.4+n()*1.6)}
  });
 }
 // A breaker that bursts against the wall: a heap of round foam with drops above it.
 function crown(act){
  return crowns[act]??=[0,1].map(k=>{const n=chance(71+act*9+k);return sheet(220,150,c=>{
   c.translate(110,146);const heap=Array.from({length:17},()=>{const u=n()*2-1;return [u*78,-(1-abs(u)**1.5)*(18+n()*66),9+n()*17*(1.1-abs(u)*.7)]});
   for(const [dx,dy,color] of [[-3,7,acts[act].sea[2]],[-1,4,acts[act].sea[3]],[0,0,acts[act].foam]]){c.fillStyle=color;c.beginPath();for(const [x,y,q] of heap){c.moveTo(x+dx+q,y+dy);c.arc(x+dx,y+dy,q,0,TAU)}c.rect(-80+dx,-14+dy,160,18);c.fill()}
   c.fillStyle=acts[act].sea[3];for(let i=0;i<9;i++){const [x,y,q]=heap[i];c.beginPath();c.ellipse(x-2,y+q*.45,q*.6,q*.2,-.2,0,TAU);c.fill()}
   c.fillStyle=acts[act].foam;for(let i=0;i<20;i++){const a=-PI*(.12+.76*n()),d=72+n()*62;c.beginPath();c.arc(cos(a)*d*.95,sin(a)*d,1+n()*3.2,0,TAU);c.fill()}
  })});
 }

 // ---- the light and marks of one room -------------------------------------------------
 // Light is painted small and stretched, so its borders stay soft.
 function lightmap(act,calm,r,area){
  const look=acts[act],q=8,near=(a,b)=>a+(b-a)*r();
  return sheet(area.w/q,area.h/q,c=>{
   c.fillStyle=calm?act===1?'#5a5a78':act===2?'#66505a':'#5c5870':look.shade;c.fillRect(0,0,999,999);c.scale(1/q,1/q);c.translate(-area.x,-area.y);c.scale(1,K);
   const blob=(x,y,a,b,color,k=1)=>{const t=c.createRadialGradient(0,0,0,0,0,1);t.addColorStop(0,color);t.addColorStop(.45,color+'b0');t.addColorStop(1,color+'00');c.save();c.translate(x,y);c.scale(a,b);c.globalAlpha=k;c.fillStyle=t;c.fillRect(-1,-1,2,2);c.restore()};
   // Dark corners frame the fight before any light falls
   for(const s of sides)for(const e of sides)blob(s*760,e*430,520,330,look.dim,.95);
   if(calm){blob(0,-40,560,420,'#ffe0b0');blob(0,-60,300,230,'#fff4dc');for(const s of sides)blob(s*600,-330,260,210,'#ffc88a',.8);return}
   if(act===0){
    // Low sun from the upper right: wide warm bars between long blue shadows
    const bar=(x,w,k)=>{const a=c.createLinearGradient(x-w,0,x+w,0);c.save();c.transform(1,0,-1.31,1,0,0);a.addColorStop(0,'#fff0');a.addColorStop(.16,'#ffe9cf');a.addColorStop(.84,'#ffe9cf');a.addColorStop(1,'#fff0');c.globalAlpha=k;c.fillStyle=a;c.fillRect(x-w,-520,w*2,1040);c.restore()};
    const start=near(-560,-330);let x=start;for(let i=0;i<4;i++){const w=near(56,128);bar(x,w,near(.8,1));if(r()<.6)bar(x+w+near(34,60),near(9,20),.7);x+=w*2+near(150,270)}
    blob(560,-300,460,280,'#ffd9b0',.5);
   }else if(act===1){
    // Lamps from the wall and shafts through the broken roof
    blob(0,-400,330,330,'#d8fbff',1);for(const s of sides){blob(s*239,-250,230,300,'#c4f2ff',.75);blob(s*600,-440,300,200,'#a8dcff',.6);blob(s*600,470,320,170,'#8fc4ff',.55)}
    for(let i=0;i<3;i++){const a=near(110,190);blob(near(-470,470),near(-120,300),a*1.5,a*1.1,'#d9f6ff',near(.7,.95))}
   }else{
    // Rays fan out from the sun behind the throne
    c.save();c.translate(0,-760);const n=9,turn=near(-.05,.05);
    for(let i=0;i<n;i++){const a=PI/2+(i-(n-1)/2)*.235+turn,w=near(.045,.085),t=c.createRadialGradient(0,0,220,0,0,1330);t.addColorStop(0,'#fff');t.addColorStop(.6,'#f2ecffc0');t.addColorStop(1,'#e8dcff10');c.beginPath();c.moveTo(cos(a-w)*200,sin(a-w)*200);c.lineTo(cos(a-w)*1400,sin(a-w)*1400);c.lineTo(cos(a+w)*1400,sin(a+w)*1400);c.lineTo(cos(a+w)*200,sin(a+w)*200);c.fillStyle=t;c.fill()}
    c.restore();blob(0,0,330,260,'#f0e8ff',.35);
   }
  });
 }
 // A light seen in water: whole near its source, then torn into shorter and shorter bars.
 function streak(c,x,y,length,wide,hot,core,r){
  const base=c.globalAlpha,n=16;
  for(const [k,color] of [[1,hot],[.5,core]]){
   c.fillStyle=color;c.beginPath();
   for(let i=0;i<n;i++){
    const u=i/n,h=length/n*(1.02-u*.62),w=wide*k*(1+u*1.5)*(1-u*.35)*(.7+r()*.6),q=x+(r()-.5)*wide*(.2+u*1.3),yy=y+u*length;if(k<1&&u>.62)break;
    c.moveTo(q-w,yy+h*.5);c.quadraticCurveTo(q-w*.3,yy-h*.2,q+w*.2,yy);c.quadraticCurveTo(q+w*.7,yy+h*.1,q+w,yy+h*.4);c.quadraticCurveTo(q+w*.4,yy+h*1.05,q,yy+h);c.quadraticCurveTo(q-w*.6,yy+h,q-w,yy+h*.5);
   }
   const a=c.createLinearGradient(0,y,0,y+length);a.addColorStop(0,color);a.addColorStop(.5,color+'c0');a.addColorStop(1,color+'10');c.fillStyle=a;c.globalAlpha=base*.92;c.fill();
  }
  c.globalAlpha=base;
 }
 function paint(act,id,seed,calm){
  const r=chance(seed||7),near=(a,b)=>a+(b-a)*r(),look=acts[act],ink=(c,w,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.lineWidth=w;c.stroke()};
  const scale=density,canvas=()=>sheet(DRESS.w*scale,DRESS.h*scale,c=>{c.scale(scale,scale);c.translate(-DRESS.x,-DRESS.y);c.scale(1,K)});
  const edge=act?{x:610,y:480}:{x:784,y:438},under=canvas(),u=under.getContext('2d'),over=canvas(),o=over.getContext('2d');
  const inside=(m=60)=>[near(-edge.x+m,edge.x-m),near(-edge.y+m,edge.y-m)];
  u.beginPath();u.rect(-edge.x,-edge.y,edge.x*2,edge.y*2);u.clip();
  // One large sign per room, darker than the floor, so that the plates read as a designed surface
  const flip=r()<.5?-1:1,tone='#0a1016',signal=act===1?'#3fb6c8':act===2?'#c98a3a':'#ff6a2c';
  o.fillStyle=o.strokeStyle=tone;
  if(act===0){
   o.globalAlpha=.62;const x=flip*near(300,430);
   for(let k=0;k<3;k++){const q=x+flip*(k*92-60);o.beginPath();o.moveTo(q-34*flip,-210);o.lineTo(q+66*flip,0);o.lineTo(q-34*flip,210);o.lineTo(q+8*flip,210);o.lineTo(q+108*flip,0);o.lineTo(q+8*flip,-210);o.fill()}
   o.globalAlpha=.6;o.font='900 250px "Arial Black",Arial,sans-serif';o.textAlign='center';o.textBaseline='middle';o.fillText(String(2+floor(r()*88)).padStart(2,'0'),-flip*near(380,470),near(20,110));
   o.globalAlpha=.55;o.lineWidth=15;o.strokeRect(-690,-352,1380,704);
  }else if(act===1){
   o.globalAlpha=.42;o.lineWidth=26;o.beginPath();o.arc(0,0,250,0,TAU);o.stroke();o.lineWidth=7;o.beginPath();o.arc(0,0,292,0,TAU);o.stroke();
   for(let k=0;k<4;k++){o.save();o.rotate(k*PI/2+PI/4);o.beginPath();o.moveTo(300,-34);o.lineTo(372,0);o.lineTo(300,34);o.fill();o.restore()}
   o.font='900 128px "Arial Black",Arial,sans-serif';o.textAlign='center';o.textBaseline='middle';o.globalAlpha=.5;o.fillText('−'+(12+floor(r()*30)),flip*430,near(210,300));
  }
  // Warning paint only where people fight
  if(!calm&&act===0){
   o.globalAlpha=.9;o.fillStyle=signal;
   for(const s of sides)for(const e of sides)for(let k=0;k<5;k++){o.beginPath();o.moveTo(s*(700-k*44),e*412);o.lineTo(s*(724-k*44),e*412);o.lineTo(s*(742-k*44),e*433);o.lineTo(s*(718-k*44),e*433);o.fill();o.beginPath();o.moveTo(s*741,e*(404-k*44));o.lineTo(s*741,e*(380-k*44));o.lineTo(s*776,e*(362-k*44));o.lineTo(s*776,e*(386-k*44));o.fill()}
  }
  // Traffic wears the paint away
  o.save();o.globalCompositeOperation='destination-out';o.scale(2.2,2.2);o.fillStyle=o.createPattern(grit,'repeat');o.globalAlpha=.6;o.fillRect(-900,-600,1800,1200);o.restore();
  u.globalAlpha=act?.8:.85;u.save();u.setTransform(1,0,0,1,0,0);u.drawImage(over,0,0);u.restore();
  // A few long scars and one broken plate
  u.lineCap='round';
  for(let i=0;i<9;i++){const [x,y]=inside(),a=near(-.5,.5),l=near(50,150);u.globalAlpha=.5;u.strokeStyle='#05080c';ink(u,near(1.6,3.4),x,y,x+cos(a)*l,y+sin(a)*l)}
  if(!calm)for(let i=0;i<2;i++){let [x,y]=inside(150),a=near(0,TAU);const p=[x,y];for(let k=0;k<6;k++){a+=near(-.7,.7);x+=cos(a)*near(24,52);y+=sin(a)*near(24,52);p.push(x,y)}u.lineJoin='round';u.globalAlpha=.85;u.strokeStyle='#030508';ink(u,5,...p);if(act===2){u.strokeStyle='#ff5a24';u.globalAlpha=.7;ink(u,1.8,...p)}}
  u.globalAlpha=1;
  return under;
 }
 // Wet things lie over the light of the room, so that they keep their own.
 function mirrors(v,act,calm,r){
  const look=acts[act],near=(a,b)=>a+(b-a)*r(),edge=act?{x:610,y:480}:{x:784,y:438},inside=m=>[near(-edge.x+m,edge.x-m),near(-edge.y+m,edge.y-m)];
  // Standing water: black mirrors that hold the colour of the light behind them
  puddles=[];const [deep,hot,core]=calm?['#0c0d14','#ff8a3a','#ffe2b0']:look.pool;
  for(let i=0;i<(act===2?3:4);i++){
   const [x,y]=inside(190),w=near(70,170),h=w*near(.5,.72),n=11,p=[],twist=near(0,TAU);
   for(let k=0;k<n;k++){const a=k*TAU/n,q=.86+.2*sin(a*2+twist)+near(-.08,.08);p.push([x+cos(a)*w*q,y+sin(a)*h*q])}
   const shape=()=>{v.beginPath();for(let k=0;k<=n;k++){const a=p[k%n],b=p[(k+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];k?v.quadraticCurveTo(...a,...m):v.moveTo(...m)}v.closePath()};
   v.save();shape();v.clip();const body=v.createLinearGradient(0,y-h,0,y+h);body.addColorStop(0,deep);body.addColorStop(1,calm?'#2b2430':look.sea[act?1:0]);v.fillStyle=body;v.globalAlpha=.92;v.fillRect(x-w*1.3,y-h*1.3,w*2.6,h*2.6);
   streak(v,x+near(-.3,.3)*w,y-h*1.1,h*near(1.5,1.9),w*near(.13,.2),hot,core,r);
   v.globalAlpha=.7;v.lineWidth=7;v.strokeStyle='#000';shape();v.stroke();v.translate(0,4);v.globalAlpha=.75;v.lineWidth=2.4;v.strokeStyle=core;v.beginPath();v.ellipse(x,y,w*.93,h*.93,0,.35,PI-.35);v.stroke();v.restore();
   puddles.push([x,y,w,h]);
  }
  // The wet slabs answer every lamp on the wall
  if(act===1&&!calm)for(const [x,y,l,w,k] of [[0,-470,430,40,.62],[-239,-455,330,24,.6],[239,-455,330,24,.6],[-560,-470,230,20,.42],[560,-470,230,20,.42]]){v.save();v.globalAlpha=k;streak(v,x+near(-14,14),y,l*near(.9,1.15),w,hot,core,r);v.restore()}
 }
 // Building, light, decals and the far haze become one picture per room.
 function merge(set,act,calm,dress,r){
  const from=set.picture,look=acts[act],c=place??=document.createElement('canvas'),q=c.getContext('2d');c.width=from.width;c.height=from.height;
  q.drawImage(from,0,0);const k=c.width/VIEW.w;q.setTransform(k,0,0,k,-VIEW.x*k,-VIEW.y*k);
  const area=act===0?{x:-800,y:-456*K,w:1600,h:900*K}:act===1?{x:-620,y:-490*K,w:1240,h:980*K}:{x:-724,y:-588*K,w:1448,h:1176*K};
  q.drawImage(dress,DRESS.x,DRESS.y,DRESS.w,DRESS.h);
  q.globalCompositeOperation='multiply';q.drawImage(lightmap(act,calm,r,area),area.x,area.y,area.w,area.h);q.globalCompositeOperation='source-over';q.save();q.scale(1,K);mirrors(q,act,calm,r);q.restore();
  if(calm){q.globalCompositeOperation='soft-light';q.globalAlpha=.42;q.fillStyle='#ffb067';q.fillRect(area.x,area.y,area.w,area.h);q.globalAlpha=1}
  // Lantern light takes over the hue of the floor and leaves the rim cool
  if(calm){
   const f=q.createRadialGradient(0,-30,60,0,-30,700);f.addColorStop(0,'#d08a4c');f.addColorStop(.55,'#b87848b0');f.addColorStop(1,'#80604800');
   q.globalCompositeOperation='color';q.globalAlpha=act===1?.85:.35;q.fillStyle=f;q.fillRect(-area.w/2,area.y,area.w,area.h);q.globalAlpha=1;
  }
  // Everything around the floor steps back
  q.globalCompositeOperation='source-atop';q.globalAlpha=[.14,.34,.42][act]*(calm?.6:1);q.fillStyle=calm?'#1c1016':'#04070d';q.beginPath();q.rect(VIEW.x,VIEW.y,VIEW.w,VIEW.h);if(act)q.rect(-610,-480*K,1220,960*K);else q.rect(-784,-438*K,1568,876*K);q.fill('evenodd');q.globalAlpha=1;
  if(look.hull){
   // The hull throws its shadow on the water towards the lower left
   const [l,t,w,b]=look.hull;q.globalCompositeOperation='destination-over';q.fillStyle='#02101aa8';q.beginPath();q.moveTo(l,t);q.lineTo(l-58,t+38);q.lineTo(l-58,b+30);q.lineTo(w-58,b+30);q.lineTo(w,b);q.lineTo(w,t);q.fill();
  }
  q.globalCompositeOperation='source-over';
 }

 // ---- every frame -------------------------------------------------------------------
 function water(act,t,cam,rich){
  const look=acts[act],[l,top,r,b]=look.solid,x0=cam.x-cam.w/2-8,y0=cam.y-cam.h/2-8,x1=x0+cam.w+16,y1=y0+cam.h+16;
  const strips=[[x0,y0,x1,min(y1,top)],[x0,max(y0,top),min(x1,l),min(y1,b)],[max(x0,r),max(y0,top),x1,min(y1,b)],[x0,max(y0,b),x1,y1]].filter(s=>s[2]>s[0]&&s[3]>s[1]);
  const frames=tide(act),n=frames.length,at=t*n/9%n,i=floor(at),mix=at-i,size=isSoft()?640:896,sx=TILE.w/size,sy=TILE.h/size,dx=(look.drift[0]*t)%TILE.w,dy=(look.drift[1]*t+5*sin(t*.8))%TILE.h;
  g.save();g.translate(dx,dy);g.scale(sx,sy);
  for(let k=0;k<(rich?2:1);k++){g.globalAlpha=k?mix*mix*(3-2*mix):1;g.fillStyle=frames[(i+k)%n];for(const s of strips)g.fillRect((s[0]-dx)/sx,(s[1]-dy)/sy,(s[2]-s[0])/sx,(s[3]-s[1])/sy)}
  g.restore();
  // The far water sinks into the colour of the air
  const fog=airs[act]??=(()=>{const c=g.createLinearGradient(0,-1000,0,-380);c.addColorStop(0,look.air[1]+'f0');c.addColorStop(.45,look.air[0]+'6c');c.addColorStop(1,look.air[0]+'00');return c})();
  if(y0<-380){g.fillStyle=fog;g.fillRect(x0,y0,x1-x0,min(-380,y1)-y0)}
  if(look.sun){
   const [x,y,q]=look.sun;
   if(y+q>y0&&x-q<x1&&x+q>x0){const f=disc(act),v=t*1.6;g.globalAlpha=.94;g.drawImage(f[floor(v)%3],x-q+sin(t*.9)*3,y-q,q*2,q*2);g.globalAlpha=1}
  }
 }
 // Foam works along the hull and breaks against it here and there.
 function lap(act,t,cam,rich){
  const hull=acts[act].hull;if(!hull)return;
  const [l,top,r,b]=hull,strip=skirt(act),view=[cam.x-cam.w/2,cam.y-cam.h/2,cam.x+cam.w/2,cam.y+cam.h/2];
  const run=(x,y,length,turn,phase)=>{g.save();g.translate(x,y);g.rotate(turn);g.beginPath();g.rect(0,-2,length,70);g.clip();const swell=.86+.24*sin(t*1.3+phase),at=(t*16+phase*200)%1024;g.scale(1,swell);for(let k=-at;k<length;k+=1024)g.drawImage(strip,k,-3);g.restore()};
  if(view[3]>b)run(l,b,r-l,0,0);
  if(view[0]<l)run(l,top,b-top,PI/2,2);
  if(view[2]>r)run(r,b,b-top,-PI/2,4);
  if(!rich)return;
  const art=crown(act);
  for(let i=0;i<4;i++){
   const v=t*.36+i*.25,n=floor(v),u=v-n,q=sin(n*91.7+i*37.1)*.5+.5,rise=sin(min(1,u*2.1)*PI);if(u>.476)continue;
   const spot=i%2?[l+(r-l)*(.06+q*.88),b+20]:i?[l-6,top+80+(b-top)*q*.8]:[r+6,top+80+(b-top)*q*.8],s=.55+.45*q;
   if(spot[0]<view[0]-90||spot[0]>view[2]+90||spot[1]>view[3]+90)continue;
   g.globalAlpha=min(1,rise*1.6);g.drawImage(art[(n+i)&1],spot[0]-110*s,spot[1]-(146*rise*s)+4,220*s,150*rise*s);
  }
  g.globalAlpha=1;
 }
 function wakes(set,act,t,cam){
  const lift=set.water*.7332,foam=acts[act].foam;g.save();g.lineCap='round';g.strokeStyle=foam;
  for(const [x,y,r] of set.feet){
   const sy=y*K-lift;if(abs(x-cam.x)>cam.w/2+r*2||abs(sy-cam.y)>cam.h/2+r*2)continue;
   for(let i=0;i<3;i++){
    const u=(t*.32+i/3+x*.013)%1,s=1.02+u*.5;g.globalAlpha=(1-u)**1.2*(act===1?.5:.85);g.lineWidth=5.6*(1-u)+1;
    g.beginPath();g.ellipse(x+act*5*u,sy+3+u*9,r*s,r*s*K*.86,0,.15+sin(x+i)*.4,PI*.96);g.stroke();
   }
  }
  g.restore();
 }
 function cascades(set,act,t,cam){
  const tile=fallen[0];if(!tile||!set.falls.length)return;
  for(const f of set.falls){
   if(abs(f.x-cam.x)>cam.w/2+f.w||f.bottom<cam.y-cam.h/2)continue;
   const h=f.bottom-f.top;g.save();g.beginPath();g.moveTo(f.x-f.w*.46,f.top);g.lineTo(f.x+f.w*.46,f.top);g.lineTo(f.x+f.w*.56,f.bottom);g.lineTo(f.x-f.w*.56,f.bottom);g.clip();
   for(const [speed,alpha,wide] of [[210,.5,1],[330,.42,.62]]){const y=t*speed%h;g.globalAlpha=alpha*(act?.95:.8);for(const k of [-1,0])g.drawImage(tile,f.x-f.w*.56*wide,f.top+y+k*h,f.w*1.12*wide,h+1)}
   g.restore();glow(f.x,f.bottom,f.w*1.1,act?'#6fd4ff':'#ffd9a8',.34+.05*sin(t*3+f.x),f.w*.42);
   g.save();g.strokeStyle=acts[act].foam;for(let i=0;i<3;i++){const u=(t*.7+i/3)%1;g.globalAlpha=.7*(1-u);g.lineWidth=3*(1-u)+1;g.beginPath();g.ellipse(f.x,f.bottom+4,f.w*(.4+u*.8),f.w*(.16+u*.3),0,0,TAU);g.stroke()}g.restore();
  }
 }
 // `cam` is the visible part of the stage: centre and size in stage units.
 function draw(run,t,cam,rich,lamps){
  const state=run.levelState,act=actOf(run),calm=calmNow=!!state?.calm||!!run.practice,set=ready(act),key=[act,state?.id,state?.layoutSeed,calm].join();
  if(key!==room){room=key;const seed=state?.layoutSeed??run.seed;merge(set,act,calm,paint(act,state?.id,seed,calm),chance((seed||7)^0x5bd1))}
  water(act,t,cam,rich);wakes(set,act,t,cam);lap(act,t,cam,rich);
  g.drawImage(place,VIEW.x,VIEW.y,VIEW.w,VIEW.h);cascades(set,act,t,cam);
  if(rich&&puddles.length){
   g.save();g.strokeStyle=calm?'#ffd9a8':acts[act].foam;g.lineWidth=1.8;
   for(let i=0;i<puddles.length;i++){const [x,y,w,h]=puddles[i],u=(t*.5+i*.37)%1,n=floor(t*.5+i*.37),a=n*2.4+i;for(const e of [0,.22]){const v=u-e;if(v<=0)continue;g.globalAlpha=.6*(1-v)**1.6;g.beginPath();g.ellipse(x+cos(a)*w*.32,(y+sin(a)*h*.28)*K,3+v*30,(3+v*30)*.55,0,0,TAU);g.stroke()}}
   g.restore();
  }
  const look=acts[act],[w,h,anchor]=[2440,1550,.481];
  for(const [px,py] of lamps){const x=w*px-w/2,y=h*py-h*anchor,beat=.5+.06*sin(19*t+px*17);glow(x,y,118,look.lamp,beat);glow(x,y,30,look.core,.66+.14*sin(t*13+px*93))}
  return act;
 }
 // Light and mist that hang above the floor but below the fighters.
 let veil=[];
 function haze(run,act,t,cam,rich,cloud){
  const look=acts[act],calm=calmNow;g.save();g.globalCompositeOperation='screen';
  if(act===1||calm){
   const beams=veil[act*2+calm]??=[[-239,-356],[239,-356]].map(([x,y])=>{const c=g.createLinearGradient(x,y,x,y+430),tone=calm?'#ffb067':look.lamp;c.addColorStop(0,tone+'50');c.addColorStop(.5,tone+'14');c.addColorStop(1,tone+'00');return c});
   beams.forEach((fill,i)=>{const s=i?1:-1;g.globalAlpha=.85+.1*sin(t*2.1+i);g.fillStyle=fill;g.beginPath();g.moveTo(s*239-30,-470);g.lineTo(s*239+30,-470);g.lineTo(s*200+150,60);g.lineTo(s*200-150,60);g.fill()});
  }else if(rich){
   // Warm dust in the low sun, or red heat from behind the throne
   const fill=veil[act*2]??=(()=>{const c=act?g.createLinearGradient(0,-420,0,240):g.createLinearGradient(760,-420,60,120);c.addColorStop(0,look.mist+(act?'3c':'34'));c.addColorStop(1,look.mist+'00');return c})();
   g.globalAlpha=.86+.14*sin(t*.7);g.fillStyle=fill;g.beginPath();if(act){g.moveTo(-190,-420);g.lineTo(190,-420);g.lineTo(560,300);g.lineTo(-560,300)}else{g.moveTo(420,-440);g.lineTo(900,-440);g.lineTo(520,300);g.lineTo(-420,300)}g.fill();
  }
  if(rich)for(let i=0;i<4;i++){
   const speed=act===2?46:17,x=((i*763+t*speed)%2700)-1350,y=(i%2?400:-450)+sin(t*.4+i)*30;g.globalAlpha=act===1?.12:.16;g.drawImage(cloud,x-480,y-171,960,342);
  }
  g.restore();
  if(calm)glow(0,-40,620,'#ff9a4a',.1,350);
  if(act===2){const beat=(t*.11)%1,flash=beat<.02?1-beat/.02:beat>.035&&beat<.05?1-(beat-.035)/.015:0;if(flash)glow(t*.11%2<1?-760:820,-560,900,'#9db8e8',.42*flash,520)}
 }
 // Two blurred black shapes close to the lens. They hang outside the deck and slide faster than it.
 const near=[-1,1].map(s=>()=>sheet(50,74,c=>{
  c.scale(1/6,1/6);c.filter='blur(1.6px)';c.fillStyle=c.strokeStyle='#04070b';c.lineCap='round';
  if(s<0){
   c.lineWidth=34;c.beginPath();c.moveTo(70,30);c.lineTo(58,470);c.stroke();c.lineWidth=12;for(let y=60;y<440;y+=62){c.beginPath();c.moveTo(30,y);c.lineTo(112,y+42);c.stroke()}
   c.lineWidth=20;c.beginPath();c.moveTo(20,40);c.quadraticCurveTo(170,70,236,150);c.stroke();c.lineWidth=9;c.beginPath();c.moveTo(226,140);c.lineTo(222,300);c.stroke();c.lineWidth=22;c.beginPath();c.arc(214,334,28,-1.2,2.7);c.stroke();
  }else{
   c.lineWidth=52;c.beginPath();c.moveTo(262,60);c.quadraticCurveTo(236,240,262,470);c.stroke();c.lineWidth=20;c.beginPath();c.arc(150,196,74,0,TAU);c.stroke();c.lineWidth=13;for(let i=0;i<3;i++){const a=i*PI/3+.4;c.beginPath();c.moveTo(150-cos(a)*70,196-sin(a)*70);c.lineTo(150+cos(a)*70,196+sin(a)*70);c.stroke()}
   c.lineWidth=36;c.beginPath();c.moveTo(150,196);c.lineTo(290,210);c.stroke();
  }
 })),lensArt=[];
 function front(cam,rich){
  if(!rich)return;
  sides.forEach((s,i)=>{const x=(s<0?-1330:970)-cam.x*.34,y=60-cam.y*.34;if(x>cam.x+cam.w/2||x+360<cam.x-cam.w/2)return;g.globalAlpha=.96;g.drawImage(lensArt[i]??=near[i](),x,y,360,532);g.globalAlpha=1});
 }
 // Edge tint of the finished frame, drawn into the vignette of the view.
 function grade(c,act){
  const [cold,warm]=acts[act].edge,a=c.createRadialGradient(.5,.47,.2,.5,.5,.72);a.addColorStop(0,cold+'00');a.addColorStop(.5,cold+'1c');a.addColorStop(1,cold+'c0');c.fillStyle=a;c.fillRect(0,0,1,1);
  const b=c.createLinearGradient(1,0,.45,.6);b.addColorStop(0,warm+'70');b.addColorStop(1,warm+'00');c.fillStyle=b;c.fillRect(0,0,1,1);
 }
 // Sparks, rain or ash of this place: colour, fall speed, sideways speed, stroke.
 const drifts=[['#ff9a4d',-34,-46,3.4],['#a8e4ff',210,-34,9],['#ff5a2a',-52,70,4.2]];
 const weather=act=>calmNow?['#ffc27a',-16,8,1.4]:drifts[act];
 return {load,prepare,draw,haze,front,ready,grade,weather,density:()=>density};
}
