import '@gt/indicators';
import { Features } from '../../../01-foundation/01-Core/src/features.js';
import { Launcher } from '../../10-Character/src/launcher.js';
import { basinMaterial } from '../../../03-world/07-Environment/src/basin-materials.js';
import { bounds, wetSection, Channel } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';

import * as ActorRenderer from './actor-renderer.js';

// Surface queries are in simulation coordinates, before the ground projection.
// Use the same wet-section and bridge constants as the movement/charge tests.
export function surfaceAt(x,y,run){
 const state=run?.levelState;
 if(!state?.id)return run?.practice||run?.zone>1?'dry':'water';
 const edge=bounds(state);
 if(Math.abs(x)>edge.x||Math.abs(y)>edge.y)return 'dry';
 if(state.id==='B4')return wetSection({x,y})?'water':'dry';
 if(state.id==='B5')return 'dry';
 if(state.id==='B1')return Math.abs(x)<Channel?'water':'dry';
 if(state.id==='A4')return y>=-139?'water':'dry';
 if(state.id==='A1'&&Math.hypot(Math.abs(x)-Lockworks.x,y)<=Lockworks.radius)return 'dry';
 return state.pool===2||state.id==='A6'||state.id==='A1'?'water':'dry';
}
const steelRim=Object.freeze({color:'#8bb6ca',strength:.36});
const bossRim=Object.freeze({color:'#a5e1fc',strength:.68});
const pilotRim=Object.freeze({color:'#fff0cb',strength:.51});
export function rimFor(actorKind){
 if(actorKind==='boss'||actorKind==='seraph'||actorKind?.crown||actorKind===4)return bossRim;
 if(actorKind==='hero'||actorKind==='pilot'||actorKind==='player'||actorKind==='courier')return pilotRim;
 return steelRim;
}
// The caller has already translated to the wave centre and clipped the sluice.
// x is the leading contact edge. Forecast hatching stays in front of it.
export function crestLip(g,x,halfWidth,minY,maxY,dir,progress,quality=true,flashes=true){
 const top=Math.max(-halfWidth,minY),bottom=Math.min(halfWidth,maxY),height=bottom-top;
 if(!(height>0))return;
 const u=Math.max(0,Math.min(1,progress)),live=u>=1;
 g.save();g.translate(x,0);g.scale(dir<0?-1:1,1);
 g.beginPath();g.rect(-212,top,1720,height);g.clip();
 const side=g.createLinearGradient(0,0,850,0);
 side.addColorStop(0,live?'#fc772843':'#ff842431');
 side.addColorStop(.18,'#ed742a1e');side.addColorStop(1,'#cb632c08');
 g.fillStyle=side;g.fillRect(0,top,1508,height);
 for(const level of [top,bottom-9]){
  g.fillStyle='#351e24ac';g.fillRect(0,level,1508,9);
  g.beginPath();
  for(let p=0;p<1508;p+=38){
   g.moveTo(p,level+8);g.lineTo(p+10,level);g.lineTo(p+32,level);g.lineTo(p+22,level+8);g.closePath();
  }
  g.fillStyle=live?'#ffac53b5':'#ed8f43a0';g.fill();
 }
 // All animation is a function of the simulation, with no independent wall clock.
 const motion=flashes?u:0;
 if(live){
  const wash=basinMaterial('crestFoam',quality);
  g.drawImage(wash,-183,top,184,height);
 }else{
  g.fillStyle='#102731';g.fillRect(-26,top,30,height);
  g.fillStyle='#526979';g.fillRect(-24,top,6,height);
  g.fillStyle='#101920';g.fillRect(-14,top,12,height);
  g.fillStyle='#ff862f';g.fillRect(-13,bottom-height*u,9,height*u);
  for(let y=bottom-7;y>top;y-=21){
   g.fillStyle=y>=bottom-height*u?'#ffe7a6':'#414450';
   g.fillRect(-13,y,8,3);
  }
 }
 const body=g.createLinearGradient(-8,0,66,0);
 body.addColorStop(0,'#fb8c3570');body.addColorStop(.45,'#ff8f3825');body.addColorStop(1,'#ff8f3800');
 g.fillStyle=body;g.fillRect(-8,top,74,height);
 g.fillStyle='#321a1d';g.fillRect(-5,top,11,height);
 g.fillStyle=live?'#ff6923':'#ec9047';g.fillRect(-3,top,7,height);
 g.fillStyle='#fff1b9';g.fillRect(-1,live?top:bottom-u*height,2.6,live?height:u*height);
 if(quality){
  g.beginPath();
  for(let j=0;j<height/16;j++){
   const y=top+11+j*16,spread=5+8*Math.sin(j*5.73+motion*4);
   g.moveTo(9,y-5);g.lineTo(10+spread,y);g.lineTo(9,y+3);g.lineTo(11,y);g.closePath();
  }
  g.fillStyle=live?'#f2fffeac':'#ffc57258';g.fill();
 }
 g.restore();
}

// The world canvas owns composition. WebGL draws just the courier into a transparent layer.
function Ink({g,K,glow,ring,line,polygon}){
 const {sin,cos,PI,min,max}=Math,tau=2*PI,warn='#ff2e4d',paper='#fff9ee';
 const clamp=x=>min(1,max(0,x));
 const empty=()=>{};
 const {foot,marker,ward}=(Features.ui?window.GodtideIndicators:null)?.({g,K,glow,ring,line,polygon})??{foot:empty,marker:empty,ward:empty};
 let model=null,surface=null,richWater=true;
 function init(){
  model=ActorRenderer.create(Launcher);if(!model)throw Error("需要 WebGL 2");
 }
 function sample(run){return model.solveFrame(run.p,run.weapon,run.time,Launcher.scale(run),run.practice&&!run.trial)}
 function target(enemy,time){return model.target(enemy,time)}
 function frame(p,w,t,z,opt,r,cast){
  surface=null;
  const rank=max(...r.sets),id=r.sets.indexOf(rank);
  const hue=rank>=3?[[1,.57,.2],[.56,.96,1],[.81,.68,1],[.95,.67,1],[1,.84,.49],[.4,1,.83]][id]:[1,.8,.47];
  const candidates=r.room===1&&r.sluice?(cast||r.enemies):r.enemies;
  const selected=candidates?.filter(o=>o.sluice||!o.seal)||[];
  const liveEnemies=selected.length?selected:null;
  const renderScale=Launcher.scale(r);
  surface=model.render(p,w,t,renderScale,hue,rank,liveEnemies,r.practice&&!r.trial);
    return surface
 }
 const ghosts=[];
 let previousDash=-1;
 function pilot(p,x,y){
  if(!surface)return false;
  const s=surface;
  if(p.dashing>0){
   if(p.dashAge<previousDash)for(const ghost of ghosts)ghost.valid=false;
   for(const ghost of ghosts){
    if(!ghost.valid||p.dashAge===ghost.age)continue;
    g.save();g.globalAlpha=.23*clamp(1-(p.dashAge-ghost.age)/.125);
    g.drawImage(ghost.image,ghost.x,ghost.y,ghost.size,ghost.size);g.restore();
   }
   if(previousDash<0||Math.abs(p.dashAge-previousDash)>.029){
    const ghost=ghosts.length<3?{image:document.createElement('canvas')}:ghosts.shift();
    if(!ghost.context){ghost.image.width=ghost.image.height=256;ghost.context=ghost.image.getContext('2d')}
    ghost.context.clearRect(0,0,256,256);ghost.context.drawImage(s.canvas,0,0,768,768,0,0,256,256);
    ghost.x=x+s.x;ghost.y=y+s.y;ghost.size=s.size;ghost.age=p.dashAge;ghost.valid=true;
    ghosts.push(ghost);previousDash=p.dashAge;
   }
  }else if(previousDash>=0){previousDash=-1;for(const ghost of ghosts)ghost.valid=false}
  g.drawImage(s.canvas,0,0,768,768,x+s.x,y+s.y,s.size,s.size);
  if(p.drawReady&&s.q){
   const [x0,y0,x1,y1]=s.q;
   const vx=x1-x0,vy=y1-y0;
   for(let j=0;j<3;j++){
    const u=(.28+j*.29+.068*sin(p.attack*18+j));
    glow(x0+u*vx,y0+u*vy,21,'#48fff5',.34)
   }
   glow(x1,y1,29,'#81fff4',.48);
   polygon([x1-18,y1,x1-3,y1-2,x1,y1-9,x1+2,y1-2,x1+17,y1,x1+2,y1+2,x1,y1+10,x1-2,y1+2],paper)
  }
  return true
 }
 function has(o){return surface?.mobs?.has(o)}
 let veil;
 function drone(o,x,y,reflection=false,p=null){
  const s=surface?.mobs?.get(o);if(!s)return;
  g.save();g.translate(x,y);
  if(reflection){g.scale(1,-.51);g.globalAlpha*=.13}
  const {sx,sy,k,tile,base,center}=s;
  glow(center[0],center[1],o.crown?101:43,'#ff3416',reflection?.15:.36);
  let src=surface.canvas,u=sx,v=sy;
  // Lower opacity only across the player's body. A wing or a raised hammer
  // should not turn the entire opponent translucent on a depth-order change.
  if(p){
   if(!veil){
    veil=document.createElement('canvas');veil.width=veil.height=768
   }
   const ctx=veil.getContext('2d');
   ctx.clearRect(0,0,tile,tile);
   ctx.drawImage(src,sx,sy,tile,tile,0,0,tile,tile);
   ctx.save();ctx.globalCompositeOperation='destination-out';
   ctx.translate(tile*.5+(p.x-x)/k,base+(p.y*K-y-64)/k);
   ctx.scale(1/k,1.53/k);
   const mask=ctx.createRadialGradient(0,0,33,0,0,87);
   mask.addColorStop(0,'rgba(0,0,0,.86)');mask.addColorStop(.54,'rgba(0,0,0,.65)');mask.addColorStop(1,'transparent');
   ctx.fillStyle=mask;ctx.fillRect(-88,-88,176,176);ctx.restore();
   src=veil;u=v=0
  }
  const draw=()=>g.drawImage(src,u,v,tile,tile,-tile*.5*k,-base*k,tile*k,tile*k);
  draw();
  if(!reflection&&!o.crown&&o.flash>.026){
   g.globalCompositeOperation='lighter';g.globalAlpha*=.38*clamp((o.flash-.026)*30);draw()
  }
  g.restore()
 }
 // The north lamps and radial floor inlay are registered to the room's painted perspective.
 let dockCache=null;
 function ensureDockCache(){
  if(dockCache)return dockCache;
  const veil=g.createLinearGradient(0,-354,0,366);
  veil.addColorStop(0,'#15364905');veil.addColorStop(.36,'#2b61621a');veil.addColorStop(1,'#00132187');
  const fog=g.createLinearGradient(-416,-375,-79,286);
  fog.addColorStop(0,'#b8dbf01b');fog.addColorStop(1,'#8cbbe200');
  const paths=[-1,1].map(s=>{
   const x=231*s,p=g.createLinearGradient(x,-377,x,32);
   p.addColorStop(0,'#ffba5d55');p.addColorStop(.41,'#ffb05113');p.addColorStop(1,'#ffb05100');
   return p
  });
  return dockCache={veil,fog,paths}
 }
 function dock(t,r,quality){
  richWater=quality;
  g.save();
  const dc=ensureDockCache();
  const downstream=r.levelState?.pool===2;
  polygon([-829,-356,829,-356,1060,358,-1060,358],dc.veil);
  for(let k=0;k<2;k++){
   const s=k?1:-1;
   const x=231*s;
   glow(x,-502,109,downstream?'#56adca':'#ff8125',downstream?.25:.52,119);
   g.save();g.globalCompositeOperation='screen';
   if(downstream)g.globalAlpha*=.16;
   polygon([x-9,-370,x+12,-370,x+83+41*s,36,x-79+41*s,36],dc.paths[k]);
   if(quality){
    g.beginPath();
    for(let j=0;j<24;j++){
     const y=-366+(j*73)%401,drift=sin(t*3+j*2)*9,w=4+9*sin(j*5.24)+6*Math.abs(cos(j*2.2));
     const cx=x+(y+366)*s*.1+drift;
     g.moveTo(cx-w,y);g.lineTo(cx+w,y-1)
    }
    g.strokeStyle='#ffa94830';g.lineWidth=1.3;g.stroke()
   }
   g.restore();
   g.save();g.translate(s*738,-17);g.transform(1,0,s*.29,1,0,0);
   for(const x of [-14,14])line(x,-314,x,327,'#acb7a13d',2);
   for(let i=-9;i<=9;i++)polygon([-11,i*33,11,i*33-12,11,i*33+4,-11,i*33+16],i%3===0?'#e3ac5353':'#e7bc7032');
   g.restore()
  }
  if(downstream){g.restore();return}
  g.save();g.translate(0,-12);g.scale(1,.685);
  for(let i=0;i<7;i++){
   const a=i*tau/7+.04;
   ring(0,0,272,'#0b18268a',7,272,a,a+.8);
   ring(0,0,272,i<r.wave?'#47efcf8f':'#8a8f763e',2.2,272,a,a+.8);
   const x=272*cos(a-.046),y=272*sin(a-.046);
   polygon([x-5,y,x,y-5,x+5,y,x,y+5],i<r.wave?'#81fddc':'#ac9c72')
  }
  g.restore();
  if(quality){
   g.globalCompositeOperation='screen';
   for(const [x,w] of [[-64,167],[129,9],[155,32],[318,4]]){
    polygon([x-628,-391,x+w-628,-391,x+w+37,332,x-14,333],dc.fog)
   }
   for(let i=0;i<36;i++){
    const base=i*237.37,x=(base%1579)-799,y=(base*7%673)-348;
    const u=(t*.73+i*.119)%1;
    g.globalAlpha=.18*sin(u*PI);
    ring(x,y,5+u*28,'#9ac4e2',1.28,1+u*8,0,4.9);
    line(x-5,y-1,x+8,y-1,'#badedc',1.25)
   }
  }
  g.restore()
 }
 function wave(h,t){
  const d=h.a>1?-1:1,u=clamp(1-h.delay/h.total),x=h.x+d*h.front;
  g.save();g.translate(x,h.y*K);g.scale(d,h.r*K/420);
  if(h.delay>0){
   for(let i=-4;i<=4;i++)for(let j=0;j<3;j++){
    const s=71+j*116+u*139,y=i*85;
    polygon([s,y-17,s+13,y-17,s+33,y,s+13,y+17,s,y+17,s+19,y],j===0?'#ff526a92':'#ff526a45')
   }
   line(41,-410,41,410,'#ff4055',6)
  }else{
   g.drawImage(basinMaterial('crestFoam',richWater),h.span-212,-420,212,840);
   line(h.span,-420,h.span,420,'#390d27',11);line(h.span,-420,h.span,420,warn,7);line(h.span,-420,h.span,420,'#ffecdd',2)
  }
  g.restore()
 }
 function zone(h,t){
  if(h.crest){wave(h,t);return}
  if(h.lead&&h.delay>h.lead)return;
  const r=h.r,l=h.len||0,low=h.inner||0,u=h.delay>0?clamp(1-h.delay/(h.lead||h.total)):1;
  const pulse=.5+.5*sin(t*15+u*4),rect=h.shape==='line';
  const disaster=!!h.motif||!!h.travel||!!h.art||h.captain!=null||!!h.boss||(!h.source&&(rect&&l>700||!rect&&(low>0||r>180)));
  const edge=disaster?'#ff9d1c':warn,edgeBright=disaster?'#ffd257':paper;
  const deep=disaster?'#57240f':'#230e19';
  g.save();g.translate(h.x,h.y*K);g.scale(1,K);g.rotate(h.a||0);
  function shape(outside,inside=0){
   g.beginPath();
   if(rect)g.rect(0,-outside,l,2*outside);
   else{g.arc(0,0,outside,0,tau);if(inside){g.moveTo(inside,0);g.arc(0,0,inside,0,tau,true)}}
  }
  if(!h.hostile){
   g.globalCompositeOperation='lighter';g.globalAlpha=.31;
   g.setLineDash([21,9,3,6]);g.lineDashOffset=-t*67;g.lineWidth=2.3;g.strokeStyle=h.color;shape(r);g.stroke();
   if(!rect)ring(0,0,r*.83,h.color,1.4);
   else line(0,0,l,0,h.color,5);
   g.restore();return
  }
  shape(r,low);g.fillStyle=disaster?'#7a350d6b':'#6b001d57';g.fill('evenodd');g.strokeStyle=deep;g.lineWidth=8;g.stroke();
  g.save();g.clip('evenodd');
  const k=low+(r-low)*(1-u);
  g.fillStyle=disaster?(u===1?'#ffb52f8c':'#c864176f'):(u===1?'#ff34548a':'#ff17495f');
  if(rect){
   g.fillRect(0,-r,l,r-k);g.fillRect(0,k,l,r-k);
   for(let i=0;i<l;i+=84){
    const x=(i+t*112)%l;
    for(const j of [-1,1])polygon([x,j*(r-4),x+14,j*(r-4),x+25,j*(r-14),x+11,j*(r-14)],disaster?'#ffd257':'#ff6385')
   }
   if(disaster){
    // Amber stripes occupy the active bands and leave the centre gap legible.
    const band=max(0,r-k);
    g.save();g.globalAlpha=.24+.54*u;
    for(let i=-72;i<l+72;i+=72){
     const x=(i+t*94)%72;
     for(const s of [-1,1])if(band>1)line(x,s*k,x+28,s*r,'#ffd257',2.4+1.6*u)
    }
    g.restore()
   }
   if(h.travel&&h.delay<=0)g.fillStyle=disaster?'#ffe7a1':paper,g.fillRect(h.front-h.span,-r,h.span*2,2*r);
   else if(k>0)for(const s of [-1,1])line(0,k*s,l,k*s,disaster?'#ffcf78':'#ff8390',1.4)
   if(disaster){
    // The inner edge travels from the outside border to the centre as u rises.
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.28+.62*u;
    for(const s of [-1,1])line(0,k*s,l,k*s,edgeBright,1.8+u*3.2);
    if(u>.78){
     const flare=clamp((u-.78)/.22);
     g.globalAlpha=.55+.4*flare;line(0,0,l,0,'#fff8d6',2+3*flare)
    }
    g.restore()
   }
  }else{
   shape(r,k);g.fill('evenodd');
   ring(0,0,r-9,edge,6,r-9);
   for(let i=0;i<12;i++){
    const a=tau*i/12+.11*t;
    ring(0,0,r-9,disaster?'#9b4c12':'#780027',7,r-9,a,a+.104)
   }
   if(disaster){
    // Solid inner and dashed outer boundaries expose the safe side of rings.
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.22+.62*u;
    g.setLineDash([24,11]);g.lineDashOffset=-t*48;ring(0,0,r-12,edgeBright,1.7+u*2.2,r-12);g.setLineDash([]);
    if(k>0){
     ring(0,0,k,edgeBright,2.1+u*2.4,k);
     ring(0,0,k+Math.max(3,6*(1-u)),edgeBright,.9,k+Math.max(3,6*(1-u)))
    }else ring(0,0,r*.12,'#fff8d6',1.5+u*2,r*.12);
    for(let i=0;i<12;i++){
     const a=tau*i/12+.11*t;
     ring(0,0,r-18,'#ffd257',2.2,r-18,a,a+.045)
    }
    g.restore()
   }else if(k>0)ring(0,0,k,'#ff979e',1.9,k)
  }
  g.restore();shape(r,low);g.strokeStyle=edge;g.lineWidth=5;g.stroke();
  g.strokeStyle=u>.85?edgeBright:(disaster?'#ffcf78':'#ffbfcd');g.lineWidth=1+.9*pulse;g.stroke();
  g.restore()
 }
 function shot(s,t,z,x,y){
  const a=Math.atan2(s.vy*K,s.vx),r=max(s.r,10/z);
  g.save();g.translate(x,y);g.rotate(a);
  if(s.rocket){
   glow(-r,0,6*r,'#ff502a',.53);
   polygon([-r,-r*.61,-r*7.1,0,-r,r*.61],'#ff5212');
   polygon([-r,-r*.32,-r*4.83,0,-r,r*.32],'#ffe89e');
   polygon([-1.76*r,-r*.67,.59*r,-.67*r,1.43*r,0,.59*r,.67*r,-1.76*r,.67*r],'#111927');
   line(-1.8*r,0,r,0,'#ff5440',.52*r);line(-r*1.74,-.76*r,r*.62,-.76*r,'#fff6cd',2.31);
   g.restore();return
  }
  glow(0,0,r*3,warn,.35);
  polygon([-r*.2,-r*.88,-r*5.2,0,-r*.2,r*.88],warn);
  polygon([-r*.5,-r*.4,-r*3.7,0,-r*.5,r*.4],'#ff97ae');
  g.beginPath();g.arc(0,0,r,0,tau);g.fillStyle='#bb002f';g.fill();
  g.strokeStyle='#280c1c';g.lineWidth=5;g.stroke();
  g.lineWidth=2.8;g.strokeStyle=paper;g.stroke();ring(0,0,r*.58,warn,3.5);
  g.restore()
 }
 return {init,sample,target,frame,pilot,foot,drone,has,locate:o=>surface?.mobs?.get(o),dock,ward,marker,zone,shot,crestLip,surfaceAt,rimFor,renderer:()=>surface?'three-cel':'idle'}
}

export { Ink };
