import {Tiles} from '../../13-VFX/src/tiles.js';
import { beginDisplay,endDisplay,registerImpact,resetImpacts,finishGlint,whiteFlash,presentationAudio,presentThreats,rimPalette } from '../../11-Animation/src/feedback.js';
import {TideHeart} from '../../13-VFX/src/heart.js';
import { Features } from '../../../01-foundation/01-Core/src/features.js';
import { Districts } from '../../../03-world/07-Environment/src/districts.js';
import { Ink } from './ink.js';
import { LockVisual } from '../../../03-world/09-Mechanism/src/lockVisual.js';
import { bridgeRails, clipSafeDeck, gateContact, lowered } from '../../../03-world/09-Mechanism/src/pool-visual.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';
import { bounds, Buoys, Insulation, Valves, wetSection } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { clashTarget } from '../../../02-gameplay/03-Combat/src/weapons.js';
import { contains } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { stopOnEvent } from '../../../02-gameplay/03-Combat/src/interactions.js';
import { Extended, Strike } from '../../../02-gameplay/06-Balance/src/balance.js';
import { LastStrike } from '../../13-VFX/src/finale.js';
import { createImpacts,trailSurface } from '../../13-VFX/src/impact.js';
import { createRelief } from './relief.js';
import { WeaponTrails } from '../../13-VFX/src/trails.js';
import { createStrikes } from '../../13-VFX/src/strikes.js';
import { bindings } from '../../13-VFX/src/bindings.js';
import { drawTemplate } from '../../13-VFX/src/facets.js';
import { budgets,pool } from '../../13-VFX/src/pool.js';
import { City } from '../../../03-world/07-Environment/src/city.js';
import { warm } from '../../../03-world/07-Environment/src/kiln.js';
import { createScenery } from '../../../03-world/07-Environment/src/scenery.js';
import { propArt } from '../../../03-world/09-Mechanism/src/props.js';
import { createRogueStage, prepareRogue } from './rogue-stage.js';
import { Signatures } from '../../13-VFX/src/signatures.js';
import { Cataclysm } from '../../13-VFX/src/cataclysm.js';
import { Launcher } from '../../10-Character/src/launcher.js';
import { screenToWorld, trackCamera, worldToScreen } from '../../14-Camera/src/camera.js';

/* GODTIDE • orthographic stage, lighting, and immediate-mode effects */
const View=(()=>{
'use strict';
const cvs=document.getElementById('world'),g=cvs.getContext('2d',{alpha:false});
const {sin,cos,atan2,PI:pi,hypot,random:rnd,min,max,abs,pow}=Math,TAU=pi*2,K=.68;
let environment=Districts[1];
const art={},stamps={},flares=[],rng=(a,b)=>a+rnd()*(b-a),clamp=(v,a=0,b=1)=>min(b,max(a,v));
const gold='#ffd487',white='#fff5d0',blue='#79ebff',scarlet='#ff821c',red='#ff2e4d';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const numbers=pool(36);
const fractures=new WeakMap();
let hurtAngle=0,hurtDirTimer=0,shieldTimer=0,beatAge=0,deathAge=0,hitStrength=0;
function resetFeedback(){
 resetImpacts();
 numbers.clear();hurtDirTimer=shieldTimer=beatAge=deathAge=hitStrength=0;
 hurt=0;
}
function edgeTexture(color,depth){
 return texture(512,512,context=>{
  const band=512*depth;
  context.translate(256,256);
  const shade=context.createLinearGradient(0,-256,0,-256+band);
  shade.addColorStop(0,color+'e6');shade.addColorStop(.35,color+'75');shade.addColorStop(1,color+'00');
  const corner=context.createRadialGradient(-256,-256,0,-256,-256,band*1.4);
  corner.addColorStop(0,color);corner.addColorStop(1,color+'00');
  for(let side=0;side<4;side++){
   context.fillStyle=shade;context.fillRect(-256,-256,512,band);
   context.fillStyle=corner;context.fillRect(-256,-256,band*1.4,band*1.4);
   context.rotate(pi/2);
  }
 });
}
function edges(run,dt){
 const {p,status}=run,soft=settings.flashes===false;
 const danger=status==='play'&&!run.practice&&p.hp>0&&p.hp<=p.max*.3;
 beatAge+=dt;
 if(!danger&&!hurtDirTimer&&!shieldTimer&&status!=='dead')return;
 g.save();
 if(status==='dead'){
  deathAge+=dt;
  const amount=clamp(deathAge/.19);
  g.globalCompositeOperation='saturation';g.globalAlpha=.84*amount;g.fillStyle='#444';g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';g.globalAlpha=.43*amount;g.fillStyle='#230710';g.fillRect(0,0,W,H);
  g.globalAlpha=.62*amount;g.drawImage(art.hurtVignette,0,0,W,H);
 }
 let pulse=0,impact=0;
 if(danger){
  const beat=sin(pi*clamp(beatAge/.23))**2+.65*sin(pi*clamp((beatAge-.23)/.26))**2;
  const intensity=1-p.hp/(.3*p.max);
  pulse=soft?.08+.04*intensity:min(.24,.075+.06*intensity+beat*(.075+.03*intensity));
 }
 if(hurtDirTimer>0){
  const age=.55-hurtDirTimer;
  impact=soft?.34*sin(pi*age/.55):hitStrength*Math.exp(-age*5.1)*clamp(hurt/.13);
  hurtDirTimer=max(0,hurtDirTimer-dt);
 }
 if(pulse||impact){
  g.globalAlpha=min(.42,pulse+(.42-pulse)*impact);
  g.drawImage(art.lowVignette,0,0,W,H);
 }
 if(shieldTimer>0){
  const fade=shieldTimer/.35,inset=soft?0:(1-fade)*.08;
  g.globalAlpha=soft?.23*sin(pi*fade):.89*fade;
  g.drawImage(art.shieldVignette,0,0,W,H);
  if(!soft){
   g.globalAlpha=.64*fade;g.strokeStyle='#c0ffff';g.lineWidth=4*fade;
   g.strokeRect(W*inset,H*inset,W*(1-2*inset),H*(1-2*inset));
  }
  shieldTimer=max(0,shieldTimer-dt);
 }
 g.restore();
}
function directionArc(player){
 const size=101+(reduced.matches?0:8*clamp((.55-hurtDirTimer)*8));
 g.save();g.translate(player.x,player.y*K-70);g.rotate(hurtAngle);
 g.globalAlpha=clamp(hurtDirTimer*5);g.lineCap='butt';
 ring(0,0,size,'#160f1d',14,size,-.62,.62);ring(0,0,size,'#ff153c',9,size,-.61,.61);
 ring(0,0,size-3,'#ffefdf',2,size,-.54,.54);
 polygon([size-7,-21,size+28,0,size-7,21,size,0],'#ff2648','#220e1c',3);
 polygon([size,-11,size+17,0,size,11,size+4,0],'#fff4e5');g.restore();
}
const typefaces={};
function headLift(enemy,points,fit){
 return max(enemy.crown?fit.head:fit.head*.7,points?.head||fit.head);
}
// A fan of bolts reads as one growing total instead of a wall of small digits.
function tally(event){
 for(let index=0;index<numbers.count;index++){
  const item=numbers.items[index];
  if(!item.damage||item.pop||item.plate!==!!event.plate||event.id==null||item.targetId!==event.id||item.since>.13)continue;
  item.sum+=event.value;item.blows++;item.age=0;
  item.size=(item.plate?20:27)+Math.min(9,item.blows*3);
  item.text=String(item.sum);item.font=typeface(item.size);
  g.font=item.font;item.half=Math.ceil(g.measureText(item.text).width*.5)+5;
  return true;
 }
 return false;
}
const typeface=size=>typefaces[size]??='900 '+size+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif';
function number(event,text,color,size,span=.52,pop=false){
 if(numbers.count===numbers.items.length){
  let oldest=0;
  for(let index=1;index<numbers.count;index++)if(numbers.items[index].age>numbers.items[oldest].age)oldest=index;
  numbers.erase(oldest);
 }
 const item=numbers.take(),enemy=event.id&&active.enemies.find(actor=>actor.id===event.id);
 item.damage=event.type==='hit';item.targetId=event.id;item.originX=event.x;item.originY=event.y;
 item.target=item.damage||event.type==='shellBreak'?enemy:null;
 if(item.target&&event.type==='shellBreak')fractures.set(enemy,active.time);
 const height=item.target?.sluice?headLift(enemy,ink.locate(enemy),Launcher.fit(enemy)):event.id?(event.contactHeight||event.surface?.lift||75)*1.65:142;
 item.age=0;item.span=span;item.pop=pop;item.size=size;item.color=color;item.text=text;
 item.font=typeface(size);item.sum=event.value||0;item.blows=1;item.since=0;item.plate=!!event.plate;
 g.font=item.font;item.half=Math.ceil(g.measureText(text).width*.5)+5;
 item.x=event.x+rng(-13,13);item.y=event.y*K-height-(event.id?32:50);
 item.drift=(item.x<active.p.x?-1:1)*(event.id?rng(7,14):rng(14,31));
}
function bossDamage(targetId,x,y,boss){
 return targetId!=null&&targetId!==0?targetId===boss.id:hypot(x-boss.x,y-boss.y)<(boss.r||84)+45;
}
function shieldedBoss(run,events){
 const boss=events.find(event=>event.type==='bossPhase')||run.enemies.find(enemy=>enemy.crown&&enemy.ward>0);
 if(!boss)return;
 for(let index=numbers.count-1;index>=0;index--){
  const item=numbers.items[index];
  if(item.damage&&bossDamage(item.targetId,item.originX,item.originY,boss))numbers.erase(index);
 }
 return boss;
}
function readFeedback(event,events,ward){
 switch(event.type){
  case 'hit':{
   if(!event.value||ward&&bossDamage(event.id,event.x,event.y,ward))break;
   const power=!event.plate&&(event.crit||event.heavy||event.ultimate);
   if(!power&&tally(event))break;
   number(event,(power?'★':'')+event.value,event.plate?'#a9c5d1':power?'#ffce4c':'#f3fcff',event.plate?20:power?39:27,power?.67:.52,power);
   break;
  }
  case 'shellBreak':
   if(!ward||!bossDamage(event.id,event.x,event.y,ward))number(event,'破甲!','#7effef',33,.71,true);
   break;
  case 'heal':case 'mend':number(event,'+'+Math.round(event.amount??event.value),'#57ffab',31,.69);break;
  case 'barrier':number(event,'+'+Math.round(event.value)+' 盾','#75eeff',28,.68);break;
  case 'hurt':{
   const normal=event.surface;
   hurtAngle=normal?atan2(normal.ny*K,normal.nx):atan2(-sin(event.a)*K,-cos(event.a));
   hurtDirTimer=.55;hitStrength=clamp(.54+event.value/active.p.max*2.8);
   number(event,'−'+Math.round(event.value),'#ff4055',41,.73,true);break;
  }
  case 'damageBreakdown':if(event.broken){shieldTimer=.35;number(event,'破盾!','#a2f8ff',35,.68,true)}break;
  case 'glass':if(event.absorbed&&!events.some(item=>item.type==='damageBreakdown'&&item.broken))number(event,'格挡 −'+Math.round(event.absorbed),blue,25,.57);break;
 }
}
function drawNumbers(dt,frame){
 if(!numbers.count)return;
 g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#061529';
 const occupied=frame?.occupied||[];
 const roof=camY-H*.35/z,floor=camY+H*.32/z,margin=W*.47/z;
 for(let index=numbers.count-1;index>=0;index--){
  const item=numbers.items[index],age=item.age;
  if(age>=item.span){numbers.erase(index);continue}
  item.age+=dt;item.since+=dt;
  const progress=age/item.span,curve=reduced.matches?0:1-(1-progress)**3;
  const scale=item.pop&&!reduced.matches?1+.35*Math.exp(-age*16)*cos(age*26):1;
  const half=item.half*scale,height=item.size*.56*scale+4;
  const drift=item.drift*sin(curve*1.95);
  let anchor=clamp(item.x+drift,camX-margin+half,camX+margin-half);
  let base=clamp(item.y-curve*62,roof+height,floor-height);
  let left=anchor,top=base,placed=false;
  if(item.targetId&&frame){
   const enemy=item.target;
   if(enemy?.sluice){
    const lift=headLift(enemy,ink.locate(enemy),Launcher.fit(enemy));
    item.y=enemy.y*K-lift-(enemy.crown?66:32);
    item.x=enemy.x;
   }
   anchor=item.x+drift;base=item.y-height-curve*18;
   if(enemy?.crown){
    const side=item.x<camX?1:-1;
    anchor+=side*(99+half);base+=36;
   }
   const spot=frame.place(anchor,base,half,height,null,enemy?.crown,true);
   if(!spot.placed||abs(spot.left-anchor)>230||abs(spot.top-base)>175){occupied.pop();continue}
   left=spot.left;top=spot.top;placed=true;
  }
  for(let lane=0;lane<9&&!placed;lane++){
   left=anchor+(lane%2?1:-1)*Math.ceil(lane*.5)*(half*2+6);
   if(abs(left-camX)+half>margin)continue;
   top=base;
   while(top-height>=roof){
    let next=top;
    for(const box of occupied){
     if(left+half<=box.left||left-half>=box.right||top+height<=box.roof||top-height>=box.floor)continue;
     next=min(next,box.roof-height-3);
    }
    if(next===top){placed=true;break}
    top=next;
   }
  }
  if(!placed)continue;
  if(!item.targetId||!frame){
   item.left=left-half;item.right=left+half;item.roof=top-height;item.floor=top+height;occupied.push(item);
  }
  g.save();g.translate(left,top);g.scale(scale,scale);
  g.globalAlpha=clamp((1-progress)*4);g.font=item.font;g.lineWidth=item.size*.21;g.fillStyle=item.color;
  g.strokeText(item.text,0,0);g.fillText(item.text,0,0);g.restore();
 }
 g.restore();
}
let W=0,H=0,camX=0,camY=0,z=1,X=0,Y=0,f=0,t=0,shake=0,flash=0,hurt=0,cut=0,focus=0,act=0,swing=0,dir=0,walk=0,quality=1,settings,level,active,recording=false;
let tail=[],aimId=0,fallen=[],finale=0,warming=0;
let currentSockets=null,captured=null,captureTime=null,combatDt=0;
let lightBudget=96,seraphReserve=0,underFire=false,ambient=1;
const poses=new Map(),ink=Ink({g,K,glow,ring,line,polygon});
if(typeof ink.rimFor==='function')for(const kind of ['hero','boss','guard'])rimPalette[kind]=ink.rimFor(kind);
const scenery=createScenery({g,glow,dot}),lens={x:0,y:0,w:0,h:0};let place=0;
const locks=LockVisual({g,K,line,polygon,glow,ring,streak,clamp});
const route=createRogueStage({g,K,glow,flame,ring,line,polygon,shadow,lift:enemy=>headLift(enemy,ink.locate(enemy),Launcher.fit(enemy))});

const finaleArt=LastStrike({g,K,line,polygon,ring,glow,clamp});
let pushX=0,pushY=0,pressure=0,duel=0;
const {impact,awaken:awakenSigil,effects,rainfall,burst,particlePass,clear:clearImpacts}=createImpacts({art,K,rng,g,clamp,glow,flame,polygon,ring,gold,blue,white,scarlet,red,ink,streak,corona,line,
 get binds(){return binds},
 get shake(){return shake},set shake(value){shake=value},
 get pushX(){return pushX},set pushX(value){pushX=value},
 get pushY(){return pushY},set pushY(value){pushY=value},
 get act(){return act},set act(value){act=value},
 get focus(){return focus},set focus(value){focus=value},
 get active(){return active},
 get flash(){return flash},set flash(value){flash=value},
 get hurt(){return hurt},set hurt(value){hurt=value},
 get pressure(){return pressure},set pressure(value){pressure=value},
 get fallen(){return fallen},
 get finale(){return finale},set finale(value){finale=value},
 get settings(){return settings},
 get quality(){return quality},
 get underFire(){return underFire},
 get signs(){return signs},
 get t(){return t},
 get disasters(){return active?.levelState?.id==='B7'&&active.enemies.some(enemy=>enemy.crown&&!enemy.dead&&enemy.ward>0)?wardEffects:disasters}});
const tracks=WeaponTrails({g:trailSurface(g),K,line,glow,burst});
const strikes=createStrikes({g,K,glow,flame,ring,polygon,line,burst,clamp,shake(value){shake=max(shake,value)}});
function footContact(foot,actor,run){
 const {x,y}=foot;
 const surface=typeof ink.surfaceAt==='function'?ink.surfaceAt(x,y,run):null;
 const wet=surface==null?(run.levelState?.id==='B4'?!!wetSection(foot):run.zone<=1):surface==='water'||surface==='wet'||surface===true;
 const hero=actor===run.p;
 const weight=hero?1:actor.crown?1.15:actor.kind===1?.34:.55;
 if(hero||hypot(x-run.p.x,y-run.p.y)<390)presentationAudio.step?.({x,y,wet,weight,grounded:true});
 if(!wet||!hero)burst(x,y*K,hero?6:4,wet?'#90e8fe':'#d7b28b',wet?80:57,-pi*.5,1.2);
 return wet;
}
const boundArt={g,K,line,polygon,ring,footContact};
const binds=bindings(boundArt,tracks,ink.target);
function awaken(index,rank){binds.awaken(index,rank);awakenSigil(index,rank)}
function texture(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),c);return c}
function dot(color){
 return stamps[color]??=texture(128,128,c=>{const a=c.createRadialGradient(64,64,0,64,64,64);
 for(let [x,opacity] of [[0,'ff'],[.08,'cc'],[.27,'69'],[.56,'21'],[1,'00']])a.addColorStop(x,color+opacity);
 c.fillStyle=a;c.fillRect(0,0,128,128)})
}
// Every large additive glow doubles as a light on nearby actors in the next frame.
let emitting=[],emitted=[];
const pigments=new Map();
function emit(x,y,w,color,a){
 let rgb=pigments.get(color);
 if(!rgb){
  const n=parseInt(color.length<6?color.slice(1).replace(/./g,'$&$&'):color.slice(1,7),16);
  if(Number.isNaN(n))return;
  pigments.set(color,rgb=[(n>>16)/255,(n>>8&255)/255,(n&255)/255]);
 }
 const m=g.getTransform();
 emitting.push({color,x:(m.a*x+m.c*y+m.e-W*.5)/z+camX,y:(m.b*x+m.d*y+m.f-H*.5)/z+camY,radius:w*hypot(m.a,m.b)/z,
  r:rgb[0],g:rgb[1],b:rgb[2],power:a*clamp(w/110)*(settings?.flashes===false?.4:1)});
}
function glow(x,y,w,color,a=1,h=w,blend='lighter'){
 if(w<.05||a<=.001||h<.05||lightBudget<=0)return;
 lightBudget--;
 const prevA=g.globalAlpha,prevOp=g.globalCompositeOperation;
 g.globalAlpha=prevA*clamp(a)*(blend==='lighter'?.84:1);g.globalCompositeOperation=blend;
 if(quality&&w>=54&&a*prevA>.38&&emitting.length<32&&blend==='lighter')emit(x,y,w,color,min(1,a)*prevA);
 g.drawImage(dot(color),x-w,y-h,w*2,h*2);
 g.globalAlpha=prevA;g.globalCompositeOperation=prevOp
}
// Short combat flashes. They last a few frames, so ambient lamps may not starve them.
function flame(...shape){
 const held=lightBudget;lightBudget=1;glow(...shape);lightBudget=held;
}
function streak(x,y,w,a,clr,alpha=1,wide=1){
 g.save();g.translate(x,y);g.rotate(a);glow(0,0,w,clr,alpha,wide*3);glow(0,0,w*.42,white,alpha,wide);g.restore()
}
function line(x,y,u,v,c,b=1){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=b;g.stroke()}
function ring(x,y,w,c,b=1,h=w,a=0,e=TAU){
 if(w<=0||h<=0)return;
 g.beginPath();g.ellipse(x,y,w,h,0,a,e);g.strokeStyle=c;g.lineWidth=b;g.stroke()
}
function polygon(p,c,b,w=1){
 g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();
 if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
}
function corona(x,y,r,clr,spin,aspect=1,n=24){
 g.save();g.translate(x,y);g.scale(1,aspect);g.rotate(spin);
 ring(0,0,r,clr,1.3);ring(0,0,.887*r,clr,.75);ring(0,0,1.15*r,clr,.5);
 for(let i=0;i<n;i++){
  g.rotate(TAU/n);
  if(!(i%3))polygon([0,-r*.82,-.032*r,-r,0,-1.24*r,.032*r,-r],clr);
  else line(0,-r*.94,0,-r*1.08,clr,1)
 }
 g.restore()
}

const city=City({g,K,shadow,glow,streak,line,dot,clamp});
const signs=Signatures({g,glow,ring,line,polygon,corona,streak,clamp,K});
const disasters=Cataclysm({g,glow,line,ring,polygon,streak,clamp,K});
const wardCrack=Cataclysm({g,K,clamp,glow,line(left,top,end,base,color,width){
 line(left,top,end,base,color,width*.64);
}}).fracture;
const wardEffects={...disasters,fracture(...args){
 g.save();g.globalAlpha*=.52;wardCrack(...args);g.restore();
}};
const sides=[-1,1],navy='#071925',ice='#dff8ff',cyan='#6ee7ff';
function recoveryWell(well){
 const radius=well.r,mint='#28f098';
 g.save();g.translate(well.x,well.y*K);g.globalAlpha*=clamp(well.life);
 for(const lift of [11,0]){
  g.beginPath();g.ellipse(0,lift,radius,radius*K,0,0,TAU);g.fillStyle=lift?'#122b39':'#63838b';g.fill();
  ring(0,lift,radius,navy,4,radius*K);
 }
 ring(0,0,radius,mint,4,radius*K);ring(0,0,radius-6,'#edffee',5,(radius-6)*K,-pi/2,TAU*well.progress-pi/2);
 const pool=radius-13;
 g.beginPath();g.ellipse(0,0,pool,pool*K,0,0,TAU);g.fillStyle='#057962';g.fill();g.strokeStyle=navy;g.lineWidth=5;g.stroke();
 for(let index=0;index<8;index++){
  const angle=index*pi/4;
  ring(0,0,radius-8,navy,6,(radius-8)*K,angle-.05,angle+.05);
  const turn=angle+t*1.6;ring(0,0,pool-5,'#87ffe4',3,(pool-5)*K,turn,turn+.46);
 }
 const lift=clamp(well.y*K-camY-H*.24/z,0,74),columnHeight=115+lift;
 const column=g.createLinearGradient(0,0,0,-columnHeight);
 column.addColorStop(0,'#28f098aa');column.addColorStop(1,'#28f09800');
 g.fillStyle=column;g.fillRect(-41,-columnHeight,82,columnHeight);glow(0,-29-lift,101,mint,.54,119);
 for(let index=0;index<6;index++){
  const rise=(index*.39+t*.62)%1,left=sin(index*8)*52;
  line(left,10-rise*99,left,19-rise*99,'#adffea',3);
 }
 const ripple=pool*(.42+.5*(t%1));ring(0,0,ripple,'#adffeaaf',3,ripple*K);
 g.translate(0,-35-lift+3*sin(t*4));
 const cross=[-10,-30,10,-30,10,-10,30,-10,30,10,10,10,10,30,-10,30,-10,10,-30,10,-30,-10,-10,-10];
 polygon(cross,'#0c9570',navy,6);g.translate(0,-6);polygon(cross,'#edfff7',mint,4);g.restore();
}
function steamJet(hazard){
 const {len,r:radius,done}=hazard,fill=clamp(1-hazard.delay/hazard.total);
 const pressure=done?1:.2+.39*fill,flow=settings.flashes===false?0:t;
 g.save();g.translate(hazard.x,hazard.y*K);g.scale(1,K);g.rotate(hazard.a);
 if(done)g.globalAlpha=clamp(hazard.life*6);
 const heat=g.createLinearGradient(0,-radius,0,radius);
 heat.addColorStop(0,'#ff6a1633');heat.addColorStop(.5,done?'#ffab29d6':'#ce601c59');heat.addColorStop(1,'#ff6a1633');
 g.fillStyle=heat;g.fillRect(0,-radius,len,2*radius);
 for(const side of sides){
  const edge=side*radius,inner=edge*(1-fill);
  g.fillStyle='#ff79432c';g.fillRect(0,inner,len,edge-inner);
  line(0,edge,len,edge,navy,9);line(0,edge,len,edge,done?'#ffefaa':fill>.73?'#ff3850':'#ffaa3b',4);
  line(0,inner,len,inner,'#ffe7a1',2.6);
  g.beginPath();
  for(let along=9;along<len-21;along+=51){g.moveTo(along,edge-side*5);g.lineTo(along+15,edge-side*18)}
  g.strokeStyle='#ffb236';g.lineWidth=5;g.stroke();
 }
 const height=done?137:57+fill*35;
 const plume=g.createLinearGradient(0,0,0,-height);
 plume.addColorStop(0,'#fffdec');plume.addColorStop(.26,'#ffe098f5');plume.addColorStop(.71,'#ffe9c981');plume.addColorStop(1,'#fcffff00');
 for(let along=43;along<len;along+=103){
  const phase=along*.028+flow*5;
  g.save();g.translate(along,0);g.rotate(-hazard.a);g.scale(1,1/K);
  ring(0,0,22,navy,9,7);ring(0,0,22,done?'#fffae7':'#ffca62',3,7);
  g.save();g.globalAlpha*=pressure;
  for(const side of sides){
   const sway=sin(phase+side)*9;
   g.beginPath();g.moveTo(side*12,2);
   g.bezierCurveTo(side*9,-24,side*37+sway,-height*.54,side*44+sway,-height);
   g.lineTo(-side*12,-height);g.lineTo(0,0);g.fillStyle=plume;g.fill();
   const age=(flow*(done?3:1.6)+along*.02+side*.35+1)%1;
   const drift=side*(7+age*15),rise=-age*height;
   if(quality&&side===1)glow(drift,rise,28+age*22,'#ffb53c',.72*(1-age),37);
   g.beginPath();g.ellipse(drift,rise,7+age*15,10+age*14,0,0,TAU);
   g.fillStyle=plume;g.fill();
   line(side*(5+age*7),-age*height*.73,side*(9+age*15),-(.32+age*.68)*height,plume,4);
  }
  line(0,0,0,-height*.8,plume,6);g.restore();g.restore();
 }
 g.beginPath();g.rect(0,-radius,len,radius*2);g.clip();
 const scroll=flow*(done?320:146)%188;
 for(let along=scroll-28;along<len+28;along+=188){
  const point={x:hazard.x+along*cos(hazard.a),y:hazard.y+along*sin(hazard.a)};
  if(active.hazards.some(item=>item.hostile&&!item.steam&&!item.done&&warningDistance(item,point)<35))continue;
  g.save();g.translate(along,0);
  polygon([-18,-20,0,-20,23,0,0,20,-18,20,4,0],'#ffaf2d','#562710',4);
  line(-6,-15,11,0,'#fff5cb',3);line(11,0,-6,15,'#fff5cb',3);g.restore();
 }
 g.restore();
}
function segmentHitsBox(startX,startY,endX,endY,box,padX=0,padY=padX){
 const across=endX-startX,down=endY-startY;
 const dx=startX+endX-box.left-box.right,dy=startY+endY-box.roof-box.floor;
 const width=box.right-box.left+2*padX,height=box.floor-box.roof+2*padY;
 return abs(dx)<=width+abs(across)&&abs(dy)<=height+abs(down)&&abs(dx*down-dy*across)<=height*abs(across)+width*abs(down);
}
function warningOverlaps(run,box){
 for(const hazard of run.hazards){
  if(!hazard.hostile||hazard.done||hazard.crest||hazard.lead&&hazard.delay>hazard.lead)continue;
  const {x,y,a,r,len}=hazard;
  if(hazard.conductive){
   if(wetSection(hazard)&&
      (x<0?box.left<-Insulation:box.right>Insulation)&&
      (y<0?box.roof<-Insulation*K:box.floor>Insulation*K))return true;
   continue;
  }
  if(hazard.shape==='line'){
   if(segmentHitsBox(x,y*K,x+cos(a)*len,(y+sin(a)*len)*K,box,r+5,r*K+5))return true;
  }else if(hazard.shape==='circle'&&hypot(x-clamp(x,box.left,box.right),y-clamp(y*K,box.roof,box.floor)/K)<=r+6)return true;
 }
 return false;
}
function warningDistance(hazard,point){
 if(hazard.conductive){
  if(!wetSection(hazard))return Infinity;
  return hypot(max(0,Insulation-Math.sign(hazard.x)*point.x),max(0,Insulation-Math.sign(hazard.y)*point.y));
 }
 const dx=point.x-hazard.x,dy=point.y-hazard.y;
 if(hazard.shape!=='line')return hypot(dx,dy)-hazard.r;
 const across=cos(hazard.a),down=sin(hazard.a),along=clamp(dx*across+dy*down,0,hazard.len);
 return hypot(dx-along*across,dy-along*down)-hazard.r;
}
function activeBlade(item){
 return item.hostile&&item.shape==='line'&&!item.crest&&!item.rocket&&!item.done&&(!item.lead||item.delay<=item.lead);
}
function deviceLabel(frame,anchor,base,label,width,tint,source,opacity=1,blocked){
 const half=width/2;
 const {left,top,placed}=frame.place(anchor,base,half,16);
 const end=clamp(source.x,left-half+6,left+half-6),height=clamp(source.y,top-11,top+11);
 if(!placed||blocked?.(frame.occupied.at(-1),end,height)){
  frame.occupied.pop();return false;
 }
 g.save();g.globalAlpha*=opacity;
 line(source.x,source.y,end,height,navy,5);line(source.x,source.y,end,height,tint,2);
 ring(source.x,source.y,4,navy,7);ring(source.x,source.y,2.6,tint,5);g.restore();
 frame.labels.push(()=>{
  g.save();g.translate(left,top);g.globalAlpha*=opacity;
  polygon([-half,-14,half-7,-14,half,-7,half,14,-half+7,14,-half,7],'#051a23',tint,2);
  g.font='bold 17px "Segoe UI Symbol","Microsoft YaHei",sans-serif';
  g.fillStyle=tint===gateBrass?'#ffe497':'#eafffb';g.textAlign='center';g.textBaseline='middle';g.fillText(label,0,1);
  g.restore();
 });
 return true;
}
let valveTurn=null;
function valveLinks(run){
 const horizontal=run.levelState.mechanism.axis,flow=settings.flashes===false?0:t;
 for(const point of Valves){
  // A single inward current per pedal, always following the live steam axis.
  const dx=horizontal?Math.sign(point.x)*145:Math.sign(point.x)*50-point.x;
  // Keep the lower inlet above the tactical prompt on short screens.
  const dy=horizontal?-point.y:point.y>0?48:-113;
  const tip=hypot(dx,dy*K),start=82*tip/hypot(dx,dy),mid=(start+tip)*.5;
  g.save();g.translate(point.x,point.y*K);g.rotate(atan2(dy*K,dx));g.lineJoin='round';
  g.setLineDash([16,10]);g.lineDashOffset=-flow*68;
  line(start,0,tip-13,0,'#271904bf',11);
  line(start,0,tip-13,0,'#ffbf29',7);
  line(start,0,tip-13,0,'#fff098',3);
  g.setLineDash([]);
  glow(mid,0,35,'#ffaf18',.82,29);
  polygon([mid-12,-14,mid+14,0,mid-12,14],'#ffbd23',navy,4);
  polygon([mid-7,-7,mid+6,0,mid-7,7],'#fff7b4');
  polygon([tip-19,-11,tip,0,tip-19,11,tip-14,0],'#ffd64b',navy,3.5);
  g.restore();
 }
}
function valveRims(run,foreground=false){
 const {ticks,mechanism:{axis,contact,next}}=run.levelState;
 const flashes=settings.flashes!==false,pulse=flashes?.5+.5*sin(t*6):.5;
 const turn=axis*pi/8+(valveTurn&&flashes?clamp(1-(ticks-valveTurn.tick)/7.2)**2*pi:0);
 for(const [index,point] of Valves.entries()){
  const pressed=contact===index+1,age=valveTurn?.contact===index+1?ticks-valveTurn.tick:Infinity;
  const tint=pressed||age<7.2?'#65fff2':'#ffca32',rim=pressed?74:89+2*pulse;
  if(foreground&&(pressed||!run.enemies.some(enemy=>!enemy.dead&&abs(enemy.x-point.x)<rim+enemy.r&&
   enemy.y>point.y-rim-enemy.r&&enemy.y<point.y+rim+modelSize(enemy)/K)))continue;
  g.save();
  if(foreground){
   // When a mob covers a valve, repeat only the rim and its upright glyph.
   g.beginPath();g.rect(point.x-108,point.y*K-84,216,168);
   g.moveTo(run.p.x+65,run.p.y*K-68);g.ellipse(run.p.x,run.p.y*K-68,65,107,0,0,TAU);
   g.clip('evenodd');g.globalAlpha*=.94;
  }
  g.translate(point.x,point.y*K);g.scale(1,K);g.lineJoin='round';
  if(!foreground){
   if(age<7.2&&flashes){
    g.save();g.globalAlpha*=1-age/7.2;
    ring(0,0,80+age*2.3,'#56fff0',6);g.restore();
   }
   const halo=g.createRadialGradient(0,0,rim-17,0,0,rim+23);
   halo.addColorStop(0,tint+'00');halo.addColorStop(.44,tint+'b0');halo.addColorStop(1,tint+'00');
   ring(0,0,rim+3,halo,40);
   g.beginPath();g.arc(0,0,72,0,TAU);g.fillStyle='#172532';g.fill();
   ring(0,0,70,navy,6);ring(0,0,68,'#a96928',4);
   g.save();g.rotate(turn);
   for(let bolt=0;bolt<12;bolt++){
    const angle=bolt*pi/6;
    ring(0,0,61,bolt%3?'#64727b':tint,7,61,angle+.05,angle+.39);
   }
   g.restore();
   if(pressed){
    const end=TAU*clamp(1-(next-ticks)/192)-pi/2;
    ring(0,0,63,navy,10);ring(0,0,63,'#ffcf62',7,63,-pi/2,end);
    ring(63*cos(end),63*sin(end),4,'#ffffff',4);
   }
  }
  if(!pressed){
   ring(0,0,80,navy,17);
   g.save();
   for(let tick=0;tick<24;tick++){
    polygon([-7,-84,2,-84,7,-75,-2,-75],tick%6?tint:'#fff8ce');
    g.rotate(pi/12);
   }
   g.restore();
  }
  ring(0,0,rim,navy,11);ring(0,0,rim,tint,7+pulse);ring(0,0,rim-1,'#fff6c2',2.5);
  g.translate(0,pressed?-2:-9);
  if(!foreground){
   ring(0,6,46,'#804221',15);ring(0,0,46,navy,14);ring(0,0,46,tint,8);
   ring(0,0,43,'#fff3be',3,43,pi,TAU);
  }
  g.beginPath();g.arc(0,0,40,0,TAU);g.fillStyle=foreground?'#101c2add':'#101c2a';g.fill();
  for(const tip of [-35,-6]){
   polygon([-27,tip+19,0,tip,27,tip+19,27,tip+35,0,tip+16,-27,tip+35],tint,navy,3);
   line(-24,tip+21,0,tip+4,'#fff8ce',3);line(0,tip+4,24,tip+21,'#fff8ce',3);
  }
  g.restore();
 }
}
function nearestDevices(devices,player){
 const distance=point=>(point.x-player.x)**2+(point.y-player.y)**2;
 return [...devices].sort((first,second)=>distance(first)-distance(second));
}
const silver='#dce6ed',prismCyan='#66F0FF',prismWhite='#E8FFFF';
function buoyCrown(buoy,ready){
 g.save();g.translate(buoy.x,buoy.y*K);g.lineJoin='round';
 const trim=ready?silver:'#74879b',edge=ready?prismCyan:'#607e99';
 const base=[-39,-11,-16,-26,16,-26,39,-11,39,11,16,26,-16,26,-39,11];
 polygon(base,'#223b50',navy,5);g.translate(0,-8);polygon(base,'#516979',trim,2);
 for(const side of sides){
  g.save();g.scale(side,1);
  polygon([12,11,34,3,41,-47,27,-39,20,-21],'#30495e',navy,4);
  polygon([26,-9,36,-38,30,-32,21,-8],edge);line(32,0,39,-44,trim,3);g.restore();
 }
 const prism=[-27,-43,-21,-65,8,-77,28,-52,22,-9,0,8,-22,-9];
 polygon(prism,ready?'#328dcc':'#263b50',navy,9);polygon(prism,null,edge,4);
 polygon([-24,-43,-19,-63,7,-73,-6,-10,0,4,-20,-10],ready?'#b1eeff':'#516b81');
 polygon([7,-73,25,-51,20,-11,0,4,-6,-10],ready?'#5bb1df':'#30465c');
 polygon([-21,-36,3,-61,1,-47,-20,-23],ready?ice:'#71899e');line(7,-73,-5,-11,ready?'#ffffff':'#8599aa',3);
 if(ready){
  polygon(prism,null);g.clip();const sweep=(t*54+buoy.y+360)%144-97;
  line(-32,sweep+28,32,sweep-24,'#ffffffa8',7);
 }
 g.restore();
}
let reflectedHit=null;
function prismPoint(enemy){
 const center=ink.locate(enemy)?.center;
 return {x:enemy.x+(center?.[0]||0),y:enemy.y*K+(center?.[1]??-(enemy.contactHeight??Launcher.fit(enemy)?.strike??78))};
}
function prismHit(enemy){
 const point=prismPoint(enemy);
 return {x:(point.x+enemy.x)/2,y:point.y+(enemy.y*K-point.y)*.22};
}
function counterBuoy(run){
 const reflected=reflectedHit&&run.time-reflectedHit.time<.42?reflectedHit:null;
 if(!counterMark?.breakHit||run.time-counterMark.time>=.42)return reflected;
 const source=counterMark.target;
 if(reflected&&reflected.time>=counterMark.time)return {...reflected,source:source===reflected.target?reflected.source:source};
 if(counterMark.echo)return counterMark.echo;
 counterMark.echo={...prismRoute(run,source),time:counterMark.time,origin:counterMark.contact||{x:captured.tip[0],y:captured.tip[1]}};
 return counterMark.echo;
}
function prismRoute(run,source){
 const origin=prismPoint(source);
 const [chestX,chestY]=captured.chest;
 const pilot={left:chestX-33,right:chestX+33,roof:chestY-54,floor:chestY+22};
 let chosen,target,shortest=Infinity;
 for(const buoy of Buoys){
  const height=buoy.y*K-49,distance=hypot(buoy.x-source.x,height-origin.y);
  const score=distance+(distance<110?400:0)+(segmentHitsBox(origin.x,origin.y,buoy.x,height,pilot)?220:0);
  if(score<shortest){chosen=buoy;shortest=score}
 }
 shortest=Infinity;
 for(const enemy of run.enemies){
  if(enemy===source||enemy.dead||enemy.bound||enemy.spawn>.23||enemy.ward>0)continue;
  const point=prismPoint(enemy),distance=hypot(point.x-chosen.x,point.y-chosen.y*K+49);
  const score=distance+(distance<72?240:0)+(hypot(point.x-origin.x,point.y-origin.y)<98?300:0)+
   (segmentHitsBox(point.x,point.y,chosen.x,chosen.y*K-49,pilot)?230:0);
  if(score<shortest){target=enemy;shortest=score}
 }
 return {buoy:chosen,source,target:target||source};
}
function prismArrow(left,top,turn=0){
 g.save();g.translate(left,top);g.rotate(turn);g.lineJoin='round';
 polygon([-16,-16,-2,-16,17,0,-2,16,-16,16,-2,0],'#39efff','#032737',3.5);
 line(-5,-12,10,0,'#ffffff',4);line(10,0,-5,12,'#ffffff',4);g.restore();
}
function prismRay(route,covers,age){
 const {source,target,buoy}=route,hit=prismHit(target),flash=age!=null;
 const mirror={x:buoy.x,y:buoy.y*K-49},origin=source&&source!==target?prismPoint(source):route.origin;
 const path=[origin,mirror,hit];
 const phase=settings.flashes===false?.5:flash?Math.sqrt(clamp(age/.42)):t*.85%1;
 g.save();g.globalAlpha*=flash?clamp((.42-age)*8):1;
 if(flash){
  g.beginPath();g.rect(camX-W/z,camY-H/z,2*W/z,2*H/z);
  g.ellipse(active.p.x,active.p.y*K-78,36,78,0,0,TAU);g.clip('evenodd');
 }
 for(let index=1;index<path.length;index++){
  const start=path[index-1],end=path[index];
  if(!start)continue;
  const dx=end.x-start.x,dy=end.y-start.y,length=hypot(dx,dy);
  covers.push({left:min(start.x,end.x)-14,right:max(start.x,end.x)+14,roof:min(start.y,end.y)-14,floor:max(start.y,end.y)+14});
  g.save();g.translate(start.x,start.y);g.rotate(atan2(dy,dx));
  line(0,0,length,0,'#002335',flash?14:11);line(0,0,length,0,'#25f6ff',flash?9:7);
  if(!flash){g.setLineDash([18,12]);g.lineDashOffset=-phase*60}
  line(0,0,length,0,prismWhite,flash?4:3);
  g.setLineDash([]);
  if(index===2&&length>80)for(const offset of length>300?[.25,.61]:[.41]){
   const tip=length*(offset+.17*phase);
   g.save();g.translate(tip,0);g.scale(.78,.78);prismArrow(0,0);g.restore();
  }
  g.restore();
 }
 if(flash){prismFlare(mirror.x,mirror.y,phase);prismImpact(hit,phase)}
 g.restore();
}
function prismFlare(left,top,phase){
 g.save();g.translate(left,top);g.lineJoin='round';
 glow(0,0,45,prismCyan,.58);
 const radius=30+phase*13;
 ring(0,0,radius,'#00577e',6);ring(0,0,radius,prismCyan,3);
 const facets=[];
 for(let index=0;index<12;index++){
  const turn=index*pi/6,reach=index%2?11:32;
  facets.push(cos(turn)*reach,sin(turn)*reach);
 }
 polygon(facets,prismCyan,'#00577e',4);polygon(facets,null,prismWhite,2);
 polygon([0,-19,10,0,0,19,-10,0],prismWhite);g.restore();
}
function prismImpact(hit,phase,preview=false){
 const radius=34+phase*8;
 g.save();g.translate(hit.x,hit.y);g.lineJoin='round';
 glow(0,0,radius+14,'#2dfaff',preview?.36:.76);
 if(preview)g.setLineDash([radius*pi/5,radius*pi/20]);
 ring(0,0,radius,navy,preview?8:12);ring(0,0,radius,prismCyan,preview?5:8);
 ring(0,0,radius-1.5,prismWhite,preview?2:3);
 g.setLineDash([]);
 const core=preview?26:32;
 polygon([0,-core,5,-5,core,0,5,5,0,core,-5,5,-core,0,-5,-5],'#ffffff','#067e9a',3);
 if(!preview){
  ring(0,0,38+phase*36,'#c6ffffc9',3.5);
  streak(0,0,61,0,prismCyan,.87,4);streak(0,0,52,pi/2,prismWhite,.83,3);
 }
 g.rotate(pi/8);
 const sparks=preview?8:12;
 for(let index=0;index<sparks;index++){
  g.rotate(TAU/sparks);
  const start=radius+4+(preview?0:phase*(index%3)*11);
  const reach=start+(preview?10+8*(index%2):12+(index%2?39:23)*(1-phase));
  const width=preview?3:5;
  polygon([start-3,0,start+5,-width,reach,0,start+5,width],prismWhite,'#09658c',2);
  line(start,0,reach,0,prismCyan,2.5);
 }
 g.restore();
}
function buoyThreat(run,buoy){
 let target,nearest=Infinity,shot,arrival=Infinity,shooter,range=Infinity,charging,reach=Infinity;
 for(const enemy of run.enemies){
  if(enemy.dead||enemy.bound||enemy.spawn>.23||enemy.ward>0)continue;
  const distance=hypot(enemy.x-buoy.x,enemy.y-buoy.y);
  if(distance<nearest){nearest=distance;target=enemy}
  if(enemy.kind===2&&enemy.wind>0&&distance<reach){
   const dx=buoy.x-enemy.x,dy=buoy.y-enemy.y;
   if(dx*cos(enemy.a)+dy*sin(enemy.a)>0&&abs(dx*sin(enemy.a)-dy*cos(enemy.a))<54){charging=enemy;reach=distance}
  }
  if(enemy.kind===2&&distance>108&&distance<range){range=distance;shooter=enemy}
 }
 for(const candidate of run.shots){
  if(!candidate.hostile||candidate.reflected)continue;
  const dx=candidate.x-buoy.x,dy=candidate.y-buoy.y,speed=candidate.vx**2+candidate.vy**2;
  const approach=-(dx*candidate.vx+dy*candidate.vy),radius=39+candidate.r;
  const discriminant=approach**2-speed*(dx*dx+dy*dy-radius**2);
  if(approach<=0||discriminant<0)continue;
  const delay=max(0,(approach-Math.sqrt(discriminant))/speed);
  if(delay>=arrival||delay>candidate.life)continue;
  shot=candidate;arrival=delay;
 }
 return {buoy,source:charging||shooter||target,charging,shot,arrival};
}
function shelterBuoy(run){
 let preferred;
 for(const buoy of nearestDevices(Buoys,run.p)){
  const threat=buoyThreat(run,buoy);
  if(!preferred||threat.arrival<preferred.arrival||!preferred.shot&&!preferred.charging&&threat.charging)preferred=threat;
 }
 return preferred;
}
function buoyShelter({buoy,source,shot}){
 if(!source&&!shot)return;
 const away=shot?atan2(shot.vy,shot.vx):atan2(buoy.y-source.y,buoy.x-source.x);
 const pulse=settings.flashes===false?.5:.5+.5*sin(t*5);
 g.save();g.scale(1,K);
 for(const hazard of active.hazards){
  if(!hazard.hostile||hazard.done||hazard.shape!=='circle')continue;
  g.beginPath();g.rect(-900,-650,1800,1300);g.moveTo(hazard.x+hazard.r+10,hazard.y);
  g.arc(hazard.x,hazard.y,hazard.r+10,0,TAU);g.clip('evenodd');
 }
 g.translate(buoy.x,buoy.y);g.rotate(away);g.lineCap='round';
 glow(94,0,71,'#17ffa2',.28+.15*pulse,88);
 g.beginPath();g.arc(0,0,143,-.63,.63);g.arc(0,0,52,.63,-.63,true);g.closePath();
 g.fillStyle='#05d4899c';g.fill();g.strokeStyle='#003c26';g.lineWidth=10;g.stroke();
 g.strokeStyle='#34ffa1';g.lineWidth=5;g.stroke();
 ring(0,0,143,'#d6ffeb',3,143,-.52,.52);
 g.translate(97,0);g.rotate(-away);g.scale(1,1/K);g.lineJoin='round';
 polygon([-17,-14,0,-19,17,-14,15,6,0,20,-15,6],'#023527','#87ffd1',4);
 line(-8,-2,-2,4,'#edfff3',4);line(-2,4,8,-6,'#edfff3',4);
 g.restore();
}
function reflector({buoy,shot,source,arrival,charging},covers){
 if(!source&&!shot)return;
 const left=shot?shot.x+arrival*shot.vx:buoy.x,top=shot?(shot.y+arrival*shot.vy)*K:buoy.y*K-50;
 const incident=shot?atan2(-shot.vy,-shot.vx):atan2(source.y-buoy.y,source.x-buoy.x);
 const activeRay=shot||charging;
 const normal=atan2(top/K-buoy.y,left-buoy.x),heading=2*normal-incident;
 const dx=shot?cos(heading)*179:source.x-left,dy=shot?sin(heading)*179*K:source.y*K-top-Launcher.fit(source).strike*.52;
 const distance=hypot(dx,dy),length=max(29,distance-25);
 const bend=shot?0:(buoy.x<0?-1:1)*min(26,length*.24);
 const ratio=length/max(distance,1);
 covers.push({left:min(left,left+dx*ratio)-20,right:max(left,left+dx*ratio)+20,roof:min(top,top+dy*ratio)-20,floor:max(top,top+dy*ratio)+20});
 g.save();g.translate(left,top);g.lineJoin='round';
 if(!activeRay)g.globalAlpha*=.9;
 if(shot){
  line(shot.x-left,shot.y*K-top,0,0,'#ff586e',3.8);
  glow(0,0,47,prismCyan,clamp(1-arrival*2));
  streak(0,0,37,incident,prismCyan,clamp(1-arrival*3),2);
 }
 g.rotate(atan2(dy,dx));
 if(activeRay){
  ring(0,0,17,prismCyan,5);ring(0,0,23,prismWhite,3);
 }
 g.beginPath();g.moveTo(0,0);g.lineTo(length*.45,bend);g.lineTo(length-10,0);
 g.strokeStyle=navy;g.lineWidth=activeRay?11:9;g.stroke();
 g.strokeStyle='#4ef2ff';g.lineWidth=activeRay?7:5;g.stroke();
 g.setLineDash([16,12]);g.lineDashOffset=settings.flashes===false?0:-t*82;
 g.strokeStyle=prismWhite;g.lineWidth=3;g.stroke();g.setLineDash([]);
 if(length>103){
  const phase=settings.flashes===false?.5:t*1.1%1;
  prismArrow(length*(.45+.19*phase),bend*(1-.19*phase/.55),atan2(-bend,length*.55));
 }
 prismArrow(length-10,0,atan2(-bend,length*.55));
 g.restore();
 return activeRay;
}
function chargedWater(width,height,section,live,fixed){
 const phase=t*3+section,charge=live&&fixed,sky=charge?'#ffffff':'#7cf4ff';
 g.fillStyle=charge?'#792655da':live?'#513484bd':'#0a3057ba';g.fillRect(0,0,width,height);
 g.fillStyle='#061425ad';g.fillRect(0,0,width,33);g.fillRect(0,0,28,height);
 line(24,30,width,30,'#346582',4);line(24,30,24,height,'#346582',4);
 g.beginPath();
 for(let offset=28;offset<width;offset+=47){g.moveTo(offset,0);g.lineTo(offset,height)}
 for(let row=18;row<height;row+=32){
  g.moveTo(0,row);
  for(let step=1;step<=24;step++)g.lineTo(step*width/24,row+sin(step*1.12+row+phase)*4);
 }
 g.strokeStyle=live?'#a7c4ffa1':'#92c8ff4d';g.lineWidth=1.5;g.stroke();
 const beat=Math.floor(t*(settings.flashes===false?4:9)),rows=live?4:2;
 g.lineJoin='round';g.beginPath();
 for(let row=0;row<rows;row++){
  const seed=row*71+section*13,start=width*(.21+.12*sin(seed+phase*.16));
  const span=width*(.56+.1*cos(seed)),base=height*(row+.5)/rows+16*sin(seed+phase);
  g.moveTo(start,base);
  for(let step=1;step<=14;step++){
   const along=start+step*span/14,lift=sin(step*7.5+seed+beat*1.73)*24;
   g.lineTo(along-span/23,base+lift);g.lineTo(along,base-lift*.55);
   if(step===5||step===10){
    g.lineTo(along+23,base-lift*1.54);g.lineTo(along+17,base-lift*1.3);g.lineTo(along+44,base-lift*1.72);
    g.moveTo(along,base-lift*.55);
   }
  }
 }
 g.strokeStyle='#a87dff4a';g.lineWidth=live?18:12;g.stroke();
 g.strokeStyle=live?'#b468ff':'#926ce4';g.lineWidth=live?10:6;g.stroke();
 g.strokeStyle=sky;g.lineWidth=live?4:2.7;g.stroke();
 if(live){g.strokeStyle=charge?'#ff3850':'#d19bff';g.lineWidth=6;g.strokeRect(4,4,width-8,height-8)}
}
function insulatedDeck(run){
 if(typeof locks.deck==='function')return locks.deck(run,t,quality,settings.flashes!==false);
 const edge=bounds(run.levelState),arc=run.hazards.find(item=>item.conductive),rim=Insulation;
 const activeSection=arc&&wetSection(arc),width=edge.x-rim,height=edge.y-rim;
 g.save();g.scale(1,K);
 for(const side of sides)for(const end of sides){
  const section=side+2*end,live=section===activeSection;
  g.save();g.scale(side,end);g.translate(rim,rim);
  chargedWater(width,height,section,live,arc?.fixed);
  g.translate(width*.78,height*.48);g.scale(side,end/K);
  ring(0,22,32,navy,10,9);ring(0,19,32,live?'#ff3850':'#b468ff',5,9);
  line(0,19,0,-12,navy,11);
  polygon([0,-22,23,18,-23,18],'#101937',live?'#fffaff':'#c099ff',2.7);
  polygon([1,-13,8,-13,2,-2,9,-2,-5,14,-1,3,-8,3],live?'#fffaff':'#88faff');
  g.restore();
 }
 const deck='#28f098';
 g.fillStyle='#00071c87';g.fillRect(-edge.x,rim,edge.x*2,35);g.fillRect(rim,-edge.y,22,edge.y*2);
 g.fillStyle='#142a38';g.fillRect(-edge.x,rim,edge.x*2,17);
 g.fillStyle='#24434a';g.fillRect(-rim,-rim,2*rim,2*rim);
 for(const axis of [0,1]){
  const length=axis?edge.y:edge.x;
  g.save();g.rotate(axis*pi/2);
  for(const side of sides){
   g.save();g.scale(side,1);
   g.fillStyle='#223d45';g.fillRect(rim,-rim,length-rim,2*rim);
   g.save();g.beginPath();g.rect(rim,15-rim,length-rim,rim*2-30);g.clip();g.beginPath();
   for(let left=-rim;left<length;left+=22){
    g.moveTo(left,-rim);g.lineTo(left+2*rim,rim);g.moveTo(left,rim);g.lineTo(left+2*rim,-rim);
   }
   g.strokeStyle='#61848b';g.lineWidth=2;g.stroke();g.restore();
   for(let offset=rim;offset<length-4;offset+=64){
    const panel=min(62,length-offset-2);
    g.fillStyle='#74958e29';g.fillRect(offset,-rim+10,panel,2*rim-20);
    line(offset,-rim+12,offset,rim-12,'#92c4b64d',1.5);
    for(const end of sides)for(let tick=6;tick<panel-5;tick+=12){
     line(offset+tick,end*(rim-19),offset+tick+5,end*(rim-30),'#0b4346ab',4);
    }
   }
   for(const end of sides){
    line(rim,end*(rim-4),length,end*(rim-4),navy,11);
    line(rim-4,end*(rim-4),length,end*(rim-4),deck,7);
    line(rim-4,end*(rim-4),length,end*(rim-4),'#d5ffed',2.3);
    line(rim,end*(rim-13),length,end*(rim-13),'#698193',5);
    for(let start=rim+9;start<length-21;start+=70){
     line(start,end*(rim-6),start+12,end*(rim-18),navy,14);
     line(start,end*(rim-6),start+12,end*(rim-18),'#d0df68',7);
    }
   }
   g.restore();
  }
  g.restore();
 }
 g.restore();
}
function collapsing(state){
 return state.phase===2&&state.phaseTicks>Math.ceil(Extended.boss.inner*60)&&bounds(state).x>480;
}
const gateBrass='#ffd36d';
function gateRims(run,quiet){
 const {x:offset,radius,cooldown,latch,travel,windowEnd}=Lockworks,works=run.works;
 if(!works||run.interlude>0)return;
 if(quiet){
  for(const side of sides)ring(side*offset,0,radius,'rgba(7,19,30,.16)',5,radius*K);
  return false;
 }
 const brass=run.levelState?.id==='B7';
 const ready=!run.execution&&!run.levelState?.transition&&works.age>=cooldown&&run.wave>=1&&run.enemies.some(enemy=>enemy.sluice&&!enemy.dead&&!enemy.bound&&enemy.spawn<=.23&&!(enemy.ward>0));
 for(const side of sides){
  g.save();g.translate(side*offset,0);g.scale(-side,K);
  const receive=works.side===-side&&!works.claimed&&works.age>=latch+travel&&works.age<windowEnd;
  const open=ready&&works.contact!==side;
  if(brass&&run.levelState.phase===1&&open&&!receive)g.globalAlpha*=.75;
  const hue=receive?'#7effc2':open?brass?gateBrass:'#ffca62':'#6c8193';
  const progress=receive?clamp((windowEnd-works.age)/(windowEnd-latch-travel)):clamp(works.age/cooldown);
  ring(0,0,radius,navy,7);ring(0,0,radius,hue,4,radius,-pi/2,TAU*progress-pi/2);
  if(receive)ring(0,0,radius+12+sin(t*8)*7,'#7effc2ac',4);
  g.restore();
 }
 return ready;
}
function gateLabels(frame,run){
 const {x:offset,radius}=Lockworks;
 const brass=run.levelState?.id==='B7';
 const opacity=brass&&run.levelState.phase===1 ? .72 : .95;
 const blocked=box=>warningOverlaps(run,box)||run.shots.some(shot=>{
  if(!shot.hostile)return false;
  const [headX,headY]=tracks.project(shot),angle=atan2(shot.vy*K,shot.vx);
  const size=max(shot.r,10/z),tail=size*(shot.rocket?7.1:5.2);
  return segmentHitsBox(headX-tail*cos(angle),headY-tail*sin(angle),headX+shot.vx*.08,headY+shot.vy*K*.08,box,size*1.5+5);
 });
 for(const side of sides){
  if(run.works.contact===side)continue;
  const left=side*offset,away=run.levelState?.mechanism.gap>0?-1:1;
  const base=away*(radius*K+27);
  if(!brass){deviceLabel(frame,left,base,'踏入开闸',94,'#66fff5',{x:left,y:away*(radius*K+5)});continue}
  const spots=[[0,base],[84,base],[133,22],[132,-42],[72,-base],[0,-base],[144,-base-43],[0,-base-64]];
  const previous=gateSpots.get(side);
  if(previous&&run.time-previous.since<.39)spots.unshift(previous.spot);
  for(const spot of spots){
   const [offsetX,offsetY]=spot;
   const smooth=previous&&frame.flashes&&run.time-previous.time<.1;
   const advance=smooth?clamp((run.time-previous.time)*14):1;
   let placed=false;
   for(let amount=advance;amount<1.2;amount+=.2){
    const shift=max(0,1-amount);
    const anchor=left+side*offsetX,across=anchor+((previous?.left??anchor)-anchor)*shift;
    const top=offsetY+((previous?.top??offsetY)-offsetY)*shift;
    const angle=atan2(top/K,across-left),source={x:left+cos(angle)*radius,y:sin(angle)*radius*K};
    if(!deviceLabel(frame,across,top,'踏入开闸',94,gateBrass,source,opacity,box=>blocked(box)||side*(box.left+box.right)/2<offset-60))continue;
    gateSpots.set(side,{spot,left:across,top,time:run.time,since:spot===previous?.spot?previous.since:run.time});
    placed=true;break;
   }
   if(placed)break;
  }
 }
}
const gateSpots=new Map();
function crestBlocked(run,boss,center,base,half,height){
 const box={left:center-half,right:center+half,roof:base-height,floor:base+height};
 if(boss&&abs(center-boss.x)<260+half&&box.floor>boss.y*K-402&&box.roof<boss.y*K+60)return true;
 if(abs(center-run.p.x)<64+half&&box.floor>run.p.y*K-170&&box.roof<run.p.y*K+47)return true;
 return warningOverlaps(run,box);
}
function crestArrows(run,boss,wave,start,length,front,ceiling,bottom,pulse){
 const left=max(0,front)+19,space=length-left;
 const count=min(3,Math.floor(space/146));
 if(!count||bottom-ceiling<80)return;
 const direction=cos(wave.a),step=space/count;
 const quiet=boss&&run.p.execute===boss.id&&!run.p.clash;
 for(let index=0;index<count;index++){
  search:for(const row of [.5,.24,.76]){
   const top=clamp(ceiling+(bottom-ceiling)*row,ceiling+40,bottom-40);
   for(const fraction of [.5,.17,.83]){
    const across=left+step*index+clamp(step*fraction+5*pulse,69,step-69);
    const center=direction*(start+across),base=(wave.y+top)*K;
    if(crestBlocked(run,boss,center,base,67,26))continue;
    g.save();g.translate(across,top);g.lineJoin='round';
    if(quiet)g.globalAlpha*=.93;
    for(const nose of [-6,30])polygon([nose-26,-24,nose-8,-24,nose+12,0,nose-8,24,nose-26,24,nose-6,0],'#ff8468','#2c0a10',4);
    g.restore();break search;
   }
  }
 }
}
function splitCrest(run,boss){
 const {levelState:state,hazards}=run;
 if(state.phase!==2)return;
 const edge=bounds(state),gap=state.mechanism.gap;
 let activeWave=false,clearance=Infinity,threatened=false;
 g.save();g.scale(1,K);
 for(const wave of hazards){
  if(!wave.crest)continue;
  activeWave=true;clearance=min(clearance,abs(wave.y-gap)-wave.r-run.p.r*.5);
  const direction=cos(wave.a),half=wave.r,front=wave.x+direction*wave.front;
  const along=(run.p.x-wave.x)*direction-wave.front;
  if(!wave.touched&&abs(run.p.y-wave.y)<=half+run.p.r*.5&&along>=-wave.span-run.p.r*.5&&
   (!wave.gap||hypot(wave.gap.x-run.p.x,wave.gap.y-run.p.y)>88))threatened=true;
  const start=max(-edge.x,direction*front),length=edge.x-start;
  if(length<=0)continue;
  g.save();g.scale(direction,1);g.translate(start,wave.y);
  const back=min(145,max(0,start+edge.x));
  g.beginPath();g.rect(-back,-half,length+back,half*2);g.clip();
  if(wave.gap){
   const gapX=direction*wave.gap.x-start,gapY=wave.gap.y-wave.y;
   g.beginPath();g.rect(-back,-half,length+back,half*2);
   g.moveTo(gapX+88,gapY);g.arc(gapX,gapY,88,0,TAU);g.clip('evenodd');
  }
  const waiting=wave.delay>0,advance=waiting?clamp(1-wave.delay/wave.total):1;
  const waveEdge=waiting?33:direction*front-start+wave.span;
  const pulse=settings.flashes===false?0:sin(t*8);
  const bottom=min(half,edge.y-wave.y),ceiling=max(-half,-edge.y-wave.y);
  const tail=waiting?0:-wave.span;
  const danger=g.createLinearGradient(0,ceiling,0,bottom);
  danger.addColorStop(0,'#641a22d9');danger.addColorStop(.5,'#4b171fcc');danger.addColorStop(1,'#641a22d9');
  g.fillStyle=danger;g.fillRect(tail,ceiling,length-tail,bottom-ceiling);
  g.beginPath();
  const drift=settings.flashes===false?0:t*47%74;
  for(let stripe=tail-74+drift;stripe<length+(bottom-ceiling)*.54;stripe+=74){
   g.moveTo(stripe,ceiling);g.lineTo(stripe-(bottom-ceiling)*.54,bottom);
  }
  g.strokeStyle='#ff6a5a12';g.lineWidth=17;g.stroke();
  if(typeof ink.crestLip==='function'){
   g.save();
   ink.crestLip(g,waveEdge,half,max(-half,-edge.y-wave.y),min(half,edge.y-wave.y),1,advance,quality,settings.flashes!==false);
   g.restore();
  }else{
   g.save();g.globalAlpha*=.82;
   const tide=g.createLinearGradient(0,0,length,0);
   tide.addColorStop(0,'#ffbc44e0');tide.addColorStop(.15,'#fc6b18c2');tide.addColorStop(.61,'#d14d1980');tide.addColorStop(1,'#ff963878');
   g.fillStyle=tide;g.fillRect(0,-half,length,half*2);
   const flow=settings.flashes===false?0:t;
   for(let layer=0;layer<2;layer++){
    const spacing=layer?118:176,scroll=flow*(layer?116:68)%spacing;
    g.beginPath();
    for(let start=scroll-2*spacing;start<length+spacing;start+=spacing){
     g.moveTo(start,-half);
     g.bezierCurveTo(start+94,-half*.19,start-122,half*.28,start+31,half);
     g.bezierCurveTo(start-87,half*.18,start+114,-half*.05,start+27,-half);
     g.closePath();
    }
    g.fillStyle=layer?'#ffd46732':'#ff874937';g.fill();
    g.strokeStyle=layer?'#ffeebc56':'#ffbe6649';g.lineWidth=layer?1.6:3;g.stroke();
   }
   g.beginPath();
   for(let row=-half+14;row<half-9;row+=27){
    const drift=sin(row*7+flow*3)*12;
    for(let along=(flow*149+row*17)%231-162;along<length;along+=231){
     g.moveTo(along,row);g.bezierCurveTo(along+59,row+drift,along+90,row-drift,along+152,row+2);
    }
   }
   g.strokeStyle='#ffe3a478';g.lineWidth=2.2;g.stroke();g.restore();
   if(!waiting){
    const trail=g.createLinearGradient(waveEdge-130,0,waveEdge,0);
    trail.addColorStop(0,'#ff761500');trail.addColorStop(.86,'#ffab29b8');trail.addColorStop(1,'#fff2b9');
    g.fillStyle=trail;g.fillRect(waveEdge-130,-half,130,half*2);
   }
   line(waveEdge,-half,waveEdge,half,'#712514',25);
   line(waveEdge,-half,waveEdge,half,'#ff9a21',20);
   line(waveEdge,-half,waveEdge,half,'#ffdf70',13);
   line(waveEdge,-half,waveEdge,half,'#fff6cc',5);
   line(waveEdge,half,waveEdge,half-2*half*advance,'#ffffff',10+1.5*pulse);
   g.beginPath();g.moveTo(waveEdge+12,-half);
   for(let row=-half;row<half;row+=45){
    const swell=19+9*sin(flow*5+row);
    g.quadraticCurveTo(waveEdge+swell,row+21,waveEdge+12,row+45);
   }
   g.strokeStyle='#fff5c3dd';g.lineWidth=3;g.stroke();
  }
  g.beginPath();g.moveTo(waveEdge,ceiling);
  for(let row=ceiling;row<bottom;row+=38){
   g.quadraticCurveTo(waveEdge+9+4*pulse,row+19,waveEdge,row+38);
  }
  g.strokeStyle='#ff7826';g.lineWidth=12;g.stroke();
  g.strokeStyle='#fffdf1';g.lineWidth=5.5;g.stroke();
  crestArrows(run,boss,wave,start,length,waveEdge,ceiling,bottom,pulse);
  g.restore();
 }
 if(collapsing(state)){
  const limit=bounds({...state,phaseTicks:Infinity});
  g.beginPath();g.rect(-edge.x,-edge.y,edge.x*2,edge.y*2);g.rect(-limit.x,-limit.y,2*limit.x,2*limit.y);
  g.fillStyle='#73001c63';g.fill('evenodd');
 }
 if(activeWave){
  const safeWidth=edge.x,halfGap=clearance+run.p.r*.5;
  // An opening in the wave can still contain a seal or a sweeping blade.
  // Knock the overlap out of the green band, not out of the hostile shape.
  for(const hazard of hazards){
   if(!hazard.hostile||hazard.crest||hazard.done||hazard.lead&&hazard.delay>hazard.lead)continue;
   if(hazard.shape==='circle'||hazard.shape==='ring'){
    const pad=run.p.r*.47;
    g.beginPath();g.arc(hazard.x,hazard.y,hazard.r+pad,0,TAU);
    if(hazard.inner>pad){
     g.moveTo(hazard.x+hazard.inner-pad,hazard.y);g.arc(hazard.x,hazard.y,hazard.inner-pad,0,TAU);
    }
   }else if(activeBlade(hazard)){
    g.save();g.translate(hazard.x,hazard.y);g.rotate(hazard.a);
    g.beginPath();g.rect(-15,-hazard.r-15,hazard.len+30,2*hazard.r+30);g.restore();
   }else continue;
   g.rect(-edge.x-24,-edge.y-24,2*edge.x+48,2*edge.y+48);g.clip('evenodd');
  }
  g.translate(0,gap);g.fillStyle='#00cc7066';g.fillRect(-safeWidth,-clearance,safeWidth*2,clearance*2);
  g.lineJoin='round';g.lineCap='round';
  for(const side of sides){
   const border=side*halfGap;
   line(-safeWidth,border,safeWidth,border,'#28ff9470',22);
   line(-safeWidth,border,safeWidth,border,'#063427',15);line(-safeWidth,border,safeWidth,border,'#2bff94',10);
   line(-safeWidth,border,safeWidth,border,'#ccffe4',3);
   for(const end of sides){
    const left=end*(safeWidth-31);
    line(left,border,left,border-side*42,navy,23);line(left,border,left,border-side*40,'#28f098',12);
    line(left,border,left,border-side*19,ice,6);glow(left,border,54,'#74fff2',.78,67);
   }
   const breath=settings.flashes===false?0:6*sin(t*4);
   if(side*(run.p.y-gap)>=clearance)for(let left=-safeWidth+105;left<safeWidth-63;left+=174){
    const height=border-side*(27+breath);
    if(crestBlocked(run,boss,left,(gap+height)*K,27,15))continue;
    g.save();g.translate(left,height);g.scale(1,-side);
    polygon([-24,-9,-9,-9,0,-1,9,-9,24,-9,0,16],'#3aff9e','#052b21',4);
    line(-15,-5,0,9,'#dbffe9',3);line(0,9,15,-5,'#dbffe9',3);g.restore();
   }
  }
 }
 g.restore();
 return threatened&&abs(run.p.y-gap)>=clearance?clearance:0;
}
function crestBadge(frame,run,landing){
 const {arena,occupied}=frame,base=run.levelState.mechanism.gap*K;
 const boss=run.enemies.find(enemy=>enemy.crown&&!enemy.dead);
 const flank=run.p.x<0?1:-1,width=bounds(run.levelState).x;
 const blades=run.hazards.filter(activeBlade);
 let best,score=-Infinity;
 for(const fraction of [.69,.42,.82,.18,.57,.29,0,1])for(const side of [flank,-flank]){
  const compact=fraction===1,half=compact?46:64;
  const center=compact?(side>0?arena.right-half:arena.left+half):side*fraction*width;
  const box={left:center-half,right:center+half,roof:base-22,floor:base+22};
  if(box.left<arena.left||box.right>arena.right||box.roof<arena.roof||box.floor>arena.floor)continue;
  if(landing&&abs(landing.x-center)<half+45||crestBlocked(run,boss,center,base,half,22))continue;
  if(run.hazards.some(item=>item.shape==='ring'&&!item.done&&(!item.lead||item.delay<=item.lead)&&
   contains(item,{x:center,y:base/K,r:half*2})))continue;
  if(occupied.some(item=>box.right>item.left&&box.left<item.right&&box.floor>item.roof&&box.roof<item.floor))continue;
  const point={x:center,y:base/K};
  const space=blades.reduce((distance,blade)=>min(distance,warningDistance(blade,point)),width*2);
  const value=space-(compact?125:0)-abs(fraction-.69)*width*.55;
  if(value>score){score=value;best={box,center,half,compact}}
 }
 if(!best)return;
 const {box,center,half,compact}=best;
 occupied.push(box);
 frame.labels.push(()=>{
   g.save();g.translate(center,base);g.lineJoin='round';
   const rim=half-4;
   polygon([-rim,-18,rim-9,-18,rim,-9,rim,18,-rim+9,18,-rim,9],'#032c21','#50ffad',3);
   if(compact)g.scale(.78,.88);
   for(const row of [-4,5]){
    line(-47,row,-38,row-4,'#70ffba',3);line(-38,row-4,-30,row,'#70ffba',3);line(-30,row,-21,row-4,'#70ffba',3);
   }
   g.font='bold 22px "Microsoft YaHei",sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#defff2';g.fillText('避浪带',15,1);g.restore();
 });
}
function crestLanding(run,clearance){
 const player=run.p,gap=run.levelState.mechanism.gap,sign=Math.sign(gap-player.y);
 const limit=bounds(run.levelState).x-player.r-8,flank=cos(player.a)>0?-1:1;
 const inset=clearance-26,goal={x:player.x,y:gap,r:player.r+22};
 const danger=hazard=>hazard.hostile&&!hazard.crest&&!hazard.done&&(!hazard.lead||hazard.delay<=hazard.lead)&&contains(hazard,goal);
 let nearest=Infinity,landing;
 for(let offset=0;offset<=2*limit+24&&offset<=nearest;offset+=24){
  for(const side of [flank,-flank]){
   if(!offset&&side!==flank)continue;
   goal.x=clamp(player.x+offset*side,-limit,limit);
   const across=goal.x-player.x;
   if(sign<0&&abs(across)<86)continue;
   for(const fraction of [-1,-.5,0,.5,1]){
    goal.y=gap+inset*sign*fraction;
    const distance=hypot(across,goal.y-player.y);
    const vertical=(goal.y-player.y)*K,reach=sign<0?abs(across)-66:across;
    if(distance>=nearest||hypot(reach,vertical)<76||run.hazards.some(danger))continue;
    if(warningOverlaps(run,{left:goal.x-28,right:goal.x+28,roof:goal.y*K-28,floor:goal.y*K+28}))continue;
    if(run.enemies.some(enemy=>!enemy.dead&&hypot(enemy.x-goal.x,enemy.y-goal.y)<enemy.r+player.r))continue;
    nearest=distance;landing={x:goal.x,y:goal.y};
   }
  }
 }
 return landing;
}
function escapeArrows(run,clearance){
 const player=run.p,goal=crestLanding(run,clearance);
 if(!goal)return;
 const across=goal.x-player.x,down=(goal.y-player.y)*K;
 const startX=down<0?Math.sign(across)*66:0;
 const distance=hypot(across-startX,down);
 g.save();clipArena(run.levelState);
 for(const hazard of run.hazards){
  if(!activeBlade(hazard))continue;
  const base=g.getTransform();
  g.beginPath();g.rect(-1200,-1000,2400,2000);
  g.translate(hazard.x,hazard.y*K);g.scale(1,K);g.rotate(hazard.a);
  g.rect(-6,-hazard.r-6,hazard.len+12,2*hazard.r+12);g.setTransform(base);g.clip('evenodd');
 }
 g.translate(player.x+startX,player.y*K);g.rotate(atan2(down,across-startX)-pi/2);
 g.lineCap='butt';g.lineJoin='round';
 const start=down<0?0:min(37,28/z),shaft=distance-43;
 if(shaft>start){
  line(0,start,0,shaft,'#042419',21);line(0,start,0,shaft,'#22fca0',15);
  g.setLineDash([14,11]);g.lineDashOffset=settings.flashes===false?0:-t*70;
  line(0,start,0,shaft,'#e5fff0',5);g.setLineDash([]);
 }
 g.translate(0,distance-26);
 polygon([-25,-30,0,-21,25,-30,0,0],'#42ff9b','#042419',4);
 line(-15,-22,0,-7,'#e1fff1',3);line(0,-7,15,-22,'#e1fff1',3);
 landingRing(0,26,21);
 g.restore();
 return goal;
}
function clipArena(state){
 if(!state?.id)return;
 const edge=bounds(state),inset=state.id==='B7'?0:9;
 const width=edge.x-inset,height=(edge.y-inset)*K;
 g.beginPath();g.rect(-width,-height,2*width,2*height);g.clip();
}
function floorEffects(split,bridge){
 if(!split&&!bridge&&!active.hazards.some(item=>item.cable&&!item.fixed)){binds.draw('floor');return}
 const {items,count}=binds.active;
 for(let index=0;index<count;index++){
  const effect=items[index],{id,layer}=effect.def;
  if(layer!=='floor'||id==='G06'||bridge&&id==='G07'||split&&(id==='G09'||id==='G10'||id==='E14'))continue;
  drawTemplate(boundArt,effect);
 }
}
function cableTimer(hazard){
 const radius=hazard.r,color='#FFE04A',timeLeft=clamp(hazard.delay/hazard.total);
 g.save();g.translate(hazard.x,hazard.y*K);g.scale(1,K);g.rotate(-pi/2);
 g.lineCap='butt';
 const aura=g.createRadialGradient(0,0,radius-8,0,0,radius+30);
 aura.addColorStop(0,'#ffe04a00');aura.addColorStop(.34,'#ffea60bf');aura.addColorStop(1,'#ffe04a00');
 ring(0,0,radius+11,aura,38);
 const segment=TAU/24;
 g.setLineDash([segment*radius*.71,segment*radius*.29]);
 ring(0,0,radius,'#241624',15);ring(0,0,radius,color,10);ring(0,0,radius,'#fff6a4',2.5);g.setLineDash([]);
 for(let index=0;index<48;index++){
  const extent=index%6?10:18;
  line(radius-8,0,radius-8-extent,0,'#261724',7);
  line(radius-8,0,radius-8-extent,0,index/48<timeLeft?color:'#71634a',4);
  g.rotate(segment*.5);
 }
 g.rotate(TAU*timeLeft);
 g.lineJoin='round';
 const ripple=radius-34+(settings.flashes===false?0:3*sin(t*10));
 for(let tooth=0;tooth<4;tooth++){
  const tip=tooth?radius+19:radius+25;
  ring(0,0,ripple,'#291b20b3',5,ripple,-.15,.15);
  ring(0,0,ripple,color,2.8,ripple,-.15,.15);
  ring(0,0,ripple-8,'#ffe04aa8',2,ripple-8,-.09,.09);
  polygon([tip,-12,radius-3,0,tip,12],tooth?color:'#fff9bd','#271827',3);
  g.rotate(pi*.5);
 }
 g.restore();
}
function bossThreat(hazard,boss){
 return boss&&hazard.hostile&&(hazard.source===boss.id||hazard.bellPhase||hazard.shape==='ring');
}
function zone(hazard,boss,state){
 // The inactive bell's aftermath overlaps the next warning for 0.21 s.
 // Once resolved it no longer describes a damage area or a movement cue.
 if(hazard.bellPhase&&hazard.done&&!hazard.persistent)return;
 if(hazard.steam){steamJet(hazard);return}
 // A B4 strike occupies a wet quadrant. A radius would mislabel dry steel.
 if(hazard.conductive)return;
 if(hazard.cable){
  if(hazard.fixed)locks.mark(hazard,t);
  return;
 }
 if(hazard.art==='beam'||hazard.art==='rain'||hazard.art==='sink')return;
 if(state?.id==='B7'&&hazard.crest)return;
 if(hazard.hostile&&!hazard.crest&&!hazard.travel){
  attackWarning(hazard,state?.id==='B4',false,state?.phase>=2||boss?.phase>=2);return
 }
 ink.zone(hazard,t);
}
function shrine(w){
 const x=w.x,y=w.y*K,c=['#91ffc8','#ffde78','#76daff','#ffb74d'][w.type],r=w.r;
 if(active?.levelState?.id==='A5'&&w.type===0)return;
 if(active?.levelState?.id==='B4'&&w.type===1&&!w.progress&&hypot(active.p.x-x,active.p.y-w.y)>=r){
  g.save();g.globalAlpha*=clamp(w.life);g.translate(x,y);g.scale(1,K);
  const socket=[-18,-43,18,-43,43,-18,43,18,18,43,-18,43,-43,18,-43,-18];
  polygon(socket,null,'#123e43cc',8);polygon(socket,null,'#72c2bc73',1.5);
  ring(0,0,31,'#143f43af',3);
  for(const side of sides){
   line(side*9,-19,side*9,19,'#78dfcf7d',2);
   for(const end of sides)ring(side*30,end*30,2,'#83c9bd99',1.5);
  }
  g.restore();return;
 }
 shadow(x,y,r);
 g.save();g.globalAlpha=clamp(w.life);
 glow(x,y,r*1.54,c,.36+.32*w.progress,r*.82);
 glow(x,y-57,24,c,.64,107);
 const v=y-44+4*sin(t*3);
 const icon=propArt(['heal','power','guard','oath'][w.type]),f=icon.view;
 g.drawImage(icon,x+f.x,v+34+f.y,f.w,f.h);
 glow(x,v,46,c,.64);streak(x,v,48,0,c,.82,1)
 g.restore()
}
function reliquary(v){
 if(v.latch)return;
 const x=v.x,y=v.y*K,c=[blue,scarlet,'#46f7ae'][v.type];
 const im=propArt('cistern',v.type?c:undefined),a=148;
 if(v.hp<=0){
  g.save();
  g.globalAlpha=.43;
  shadow(x,y,54);
  for(let j=0;j<8;j++){
   const xx=x+cos(4.7*j)*j*7.1,yy=y+sin(j*3.43)*j*5;
   polygon([xx-7,yy,xx-2,yy-8,xx+5,yy-2,xx+5,yy+4],'#231c1c','#94613e',.88);
   if(j%2===0)glow(xx,yy-2,6,c,.89)
  }
  g.restore();return
 }
 g.save();shadow(x,y+3,62);
 if(quality){
  g.save();g.translate(x,y);g.transform(1,0,.33,-.52,0,0);
  g.globalCompositeOperation='multiply';g.globalAlpha=.47;
  g.drawImage(im,-a/2,-a*.727,a,a);g.restore()
 }
 const pressure=1-v.hp/v.max;
 glow(x,y-7,74,c,.12+.17*pressure,41);
 g.drawImage(im,x-a/2,y-a*.727,a,a);
 if(active?.levelState?.id==='A2'){
  g.save();g.translate(x,y);
  for(const side of sides){
   polygon([side*27,1,side*46,-10,side*41,-49,side*31,-35],'#336d91',navy,3);
   polygon([side*27,1,side*32,-34,side*38,-44,side*37,-10],'#baffff');
  }
  ring(0,-6,39,navy,9,13,0,pi);ring(0,-8,39,'#9adcf5',5,13,0,pi);
  const aim=35+3*sin(t*6);
  g.translate(0,-49);
  for(let corner=0;corner<4;corner++){
   g.rotate(pi/2);g.beginPath();g.moveTo(-12,12-aim);g.lineTo(0,-aim);g.lineTo(12,12-aim);
   g.lineWidth=7;g.strokeStyle=navy;g.stroke();g.lineWidth=4;g.strokeStyle='#ffca62';g.stroke();
  }
  if(pressure>0){
   g.beginPath();g.moveTo(-11,-28);g.lineTo(4,-11);g.lineTo(-5,0);g.lineTo(12,26);
   if(pressure>.4){g.moveTo(-5,0);g.lineTo(-17,5);g.lineTo(-21,17)}
   g.strokeStyle=navy;g.lineWidth=3+pressure*5;g.stroke();g.strokeStyle=ice;g.lineWidth=2;g.stroke();
  }
  g.restore();ring(x,y,v.r,navy,9,v.r*K,0,pi);ring(x,y,v.r,pressure>.6?red:ice,5,v.r*K,0,pi*(1-pressure));
 }
 if(v.flash>0){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=v.flash*4.9;
  g.drawImage(im,x-a/2,y-a*.727,a,a);g.restore()
 }
 const off=v.type===2?63:43;
 glow(x,y-off,34+27*pressure,c,.47+.091*sin(t*3+x));
 if(pressure>0)streak(x,y-off,57+16*pressure,0,c,clamp(.54+sin(8*t)*.37),1.9);
 g.restore()
}
function round(s){
 let [x,y]=tracks.project(s),a=atan2(s.vy*K,s.vx),r=s.r;
 if(s.hostile){
  ink.shot(s,t,z,x,y);
  if(s.rocket)return;
  const radius=max(r,10/z);
  ring(x,y,radius*1.25,'#ff24454a',8/z);
  ring(x,y,radius*1.25,'#ff1444',3.5/z);
  g.beginPath();g.arc(x,y,radius*.49,0,TAU);g.fillStyle='#ffffff';g.fill();return;
 }
 const clr=s.color||blue;
 g.save();g.translate(x,y);g.rotate(a);
 {
  if(s.kind==='wave'){
   g.globalCompositeOperation='lighter';
   glow(-23,0,82,'#fc6616',.71,52);
   for(let j=0;j<6;j++)ring(-r,0,r*1.42-j*3,j>3?'#ff7f22':white,3,r*1.26,-1.31,1.31);
   g.restore();return
  }
  if(s.kind==='bolt'){
   if(s.reflected)prismArrow(-15,0);
   const charged=s.combo===3||s.charged||s.piercer||s.guided||s.track||s.silence;
   const plasma=charged?'#ffb62b':'#22eaff';
   const distance=(s.range??98)*hypot(s.vx,s.vy*K)/max(1,hypot(s.vx,s.vy));
   const tail=min(distance,charged?136:112);
   if(tail>6){
    const light=g.createLinearGradient(-tail,0,-5,0);
    light.addColorStop(0,plasma+'00');light.addColorStop(.68,plasma+'96');light.addColorStop(1,plasma);
    const wide=charged?4.6:3.4;
    g.save();g.globalCompositeOperation='lighter';
    polygon([-tail,0,-9,-wide,-3,0,-9,wide],light);
    polygon([-tail*.72,0,-7,-wide*.4,-2,0,-7,wide*.4],'#ffffff');
    if(tail>32)for(const side of sides)line(-tail*.9,side*1.2,-20,side*(wide+1.6),light,1);
    g.restore();
   }
   glow(-6,0,charged?40:31,plasma,.8,charged?14:10);
   g.lineJoin='round';
   polygon([-9,-2.9,1,-2.6,12,0,1,2.6,-9,2.9],plasma,navy,1);
   polygon([-7,-1.4,1,-1.2,10,0,1,1.2,-7,1.4],'#ffffff');
   line(-6,-2.7,-6,2.7,navy,1);
  }else{
   glow(-r,0,r*6,clr,.97,r*2.2);glow(0,0,r*2.3,white,.8,r*.61);
   corona(0,0,r*1.45,clr,t*10,.8,12)
  }
 }
 g.restore()
}
function shadow(x,y,w){g.drawImage(art.shadow,x-w,y-w*.32,w*2,w*.64)}
const modelSize=o=>Launcher.fit(o).head;
function vectorMob(o,x,y,size){
 const color='#ff8b2c';
 g.save();g.translate(x,y-size*.46);g.rotate((o.moving?.04*sin(t*11+o.id):0)+.08*clamp(o.wind*4));
 g.globalAlpha*=.96;g.strokeStyle='#0b1420';g.lineWidth=Math.max(1,size*.035);g.fillStyle='#111a27';
  g.beginPath();g.ellipse(0,size*.03,size*.27,size*.39,0,0,TAU);g.fill();g.stroke();
  g.fillStyle=color;g.beginPath();g.arc(0,-size*.29,size*.13,0,TAU);g.fill();
  g.fillStyle='#d9f3ff';g.fillRect(-size*.06,-size*.32,size*.12,size*.035);
  line(-size*.14,size*.38,-size*.24,size*.55,'#26384e',Math.max(1,size*.05));
  line(size*.14,size*.38,size*.24,size*.55,'#26384e',Math.max(1,size*.05));
 if(!o.crown&&o.flash>0){g.globalCompositeOperation='lighter';g.globalAlpha*=clamp(o.flash*12);g.fillStyle='#fff6df';g.fillRect(-size*.24,-size*.5,size*.48,size*.72)}
 g.restore();
}
function overloaded(enemy){
 return enemy.crown&&(enemy.phase===2||active.levelState?.phase===2)&&!active.execution;
}
// The north lamps throw every body across the deck towards the camera. The mask is
// small on purpose: scaling it back up is what softens the edge.
let shadeMask;
function castShadow(x,y,source,sx,sy,tile,left,top,size,strength){
 shadeMask??=texture(120,120,()=>{});
 const mask=shadeMask.getContext('2d');
 mask.globalCompositeOperation='copy';mask.drawImage(source,sx,sy,tile,tile,0,0,120,120);
 mask.globalCompositeOperation='source-in';mask.fillStyle='#02050a';mask.fillRect(0,0,120,120);
 g.save();g.translate(x,y);g.transform(1,0,place===0?.62:place===1?-.18:-.1,place===1?-.4:-.36,0,0);
 g.globalAlpha*=strength;g.drawImage(shadeMask,left,top,size,size);g.restore();
}
// Slashes, blasts and spells spill onto the plates as well as onto the actors.
function deckLight(){
 g.save();g.globalCompositeOperation='lighter';
 for(const lamp of emitted){
  if(lamp.power<.24)continue;
  const reach=min(330,lamp.radius*1.9+40);
  g.globalAlpha=min(.34,lamp.power*.3)*(underFire?.45:1);
  g.drawImage(dot(lamp.color),lamp.x-reach,lamp.y+30-reach*.62,reach*2,reach*1.24);
 }
 g.restore();
}
let contourMask;
function actorMask(live,sx,sy,tile){
 contourMask??=texture(384,384,()=>{});
 const mask=contourMask.getContext('2d');
 mask.globalCompositeOperation='copy';
 mask.drawImage(live.canvas,sx,sy,tile,tile,0,0,384,384);
 mask.globalCompositeOperation='source-in';
 return mask;
}
function contourEdge(left,top,size,reach){
 for(const side of sides){
  g.drawImage(contourMask,left+side*reach,top,size,size);
  g.drawImage(contourMask,left,top+side*reach,size,size);
 }
}
function seraphContour(enemy,live){
 const record=live?.mobs.get(enemy);
 if(!record)return;
 const {tile,base,sx,sy,k:scale}=record;
 const size=tile*scale,left=enemy.x-size*.5,top=enemy.y*K-base*scale;
 const mask=actorMask(live,sx,sy,tile);
 const heat=mask.createLinearGradient(0,70,0,290);
 heat.addColorStop(0,'#ff3c24');heat.addColorStop(.45,'#ff8a20');heat.addColorStop(1,'#ff273e');
 mask.fillStyle=heat;mask.fillRect(0,0,384,384);
 const pulse=settings.flashes===false?.55:.5+.5*sin(t*7),reach=3.5+2.5*pulse;
 g.save();g.globalAlpha*=.68+.29*pulse;
 contourEdge(left,top,size,reach);
 g.restore();
}
function seraphLight(enemy){
 const hot=overloaded(enemy);
 const firing=active.hazards.some(item=>item.source===enemy.id&&item.rocket&&!item.done);
 if(!hot&&!firing)return;
 const sockets=ink.locate(enemy);
 if(!sockets?.wings)return;
 lightBudget+=seraphReserve;seraphReserve=0;
 const coreX=enemy.x+sockets.center[0],coreY=enemy.y*K+sockets.center[1];
 if(hot){
  const pulse=settings.flashes===false?.55:.5+.5*sin(t*7);
  if(!enemy.ward){
   glow(coreX,coreY,91+36*pulse,'#ff2e18',.48+.2*pulse);
   glow(coreX,coreY,35+14*pulse,'#ffab24',.7);
  }
  for(const [left,top] of sockets.wings){
   const direction=Math.sign(left-coreX);
   glow(left,top,70+25*pulse,'#ff3718',.65+.34*pulse);
   if(settings.flashes===false)continue;
   g.save();g.translate(left,top);
   for(let index=0;index<(quality?8:4);index++){
    const age=(t*1.7+.381*index+.2*direction+1)%1;
    const across=direction*age*(19+18*sin(index*3.7)),rise=-age*(46+index*6);
    g.globalAlpha=sin(age*pi);
    line(across,rise,across+direction*3,rise-8,index%2?'#ff9b24':'#ffeb96',2.4);
   }
   g.restore();
  }
 }
 if(firing&&!hot&&active.levelState?.id==='B7'){
  g.save();g.lineCap='round';
  g.beginPath();g.rect(camX-W/z,camY-H/z,2*W/z,2*H/z);
  g.ellipse(active.p.x,active.p.y*K-80,40,66,0,0,TAU);g.clip('evenodd');
  for(const hazard of active.hazards){
   if(hazard.source!==enemy.id||!hazard.hostile||!hazard.rocket||hazard.shape!=='line'||hazard.crest||hazard.done)continue;
   const [left,top]=hazard.wing?sockets.wings[hazard.wing<0?0:1]:[coreX,coreY];
   const endX=hazard.x,endY=hazard.y*K;
   line(left,top,endX,endY,'#390923ad',4/z);line(left,top,endX,endY,'#ff7fdde6',1.9/z);
   ring(endX,endY,5,'#ff44b2',4);ring(endX,endY,2,'#fff4fc',4);
  }
  g.restore();
 }
 if(firing)for(const [left,top] of [...sockets.wings,[coreX,coreY]]){
  glow(left,top,51,'#ff106a',.92);
  ring(left,top,15,'#25091a',7);ring(left,top,15,'#ff2a91',4);
  for(const side of sides){
   line(left+7*side,top,left+24*side,top,'#ffd6f0',3);
   line(left,top+7*side,left,top+24*side,'#ffd6f0',3);
  }
  ring(left,top,3,'#ff2fa8',6);
 }
}
function impactRim(enemy,live){
 const record=live?.mobs.get(enemy);
 if(!record||whiteFlash(enemy.id))return;
 const warning=enemy.wind>0&&enemy.wind<=.1;
 const age=counterMark?.target===enemy?active.time-counterMark.time:1;
 if(!warning&&age>=.18)return;
 const [dx,dy]=record.center;
 const amount=warning?1-clamp(enemy.wind/.1):1-clamp(age/.18);
 glow(enemy.x+dx,enemy.y*K+dy,enemy.crown?131:68,warning?'#ff273e':'#ffad4b',settings.flashes===false?.22:.29+.42*amount);
}
function mob(o,cover,live,front){
 let {x,y,kind:k,phase,elite,boss,flash:hit,wind,spawn,attack}=o;y*=K;
 let size=modelSize(o);
 const pup=k===1,air=false,flip=cos(o.a)>0?-1:1,step=sin(t*(pup?21:11)+o.id);
 const lift=air?11+sin(t*3.7+o.id)*6:o.moving?abs(step)*(pup?9:4):1;
 // Resolve the whole body before the .23 s vulnerability window opens.
 const rising=clamp((spawn-.22)/(boss?1.66:o.lord?.94:.49)),pull=clamp(wind*4),slam=clamp(attack*4),side=(cos(o.a)>0?1:-1);
 const firstPhase=o.crown&&!overloaded(o)&&!o.ward&&!active.execution;
 const col=o.crown&&o.ward>0?'#42efd8':firstPhase?'#ff245e':'#ff8b2c';
 shadow(x,y,o.sluice?Launcher.fit(o).shadow:size*.61);
 if(spawn>0){
  const opacity=clamp(spawn*4),spoke=size*(.36+.16*rising);
  glow(x,y,size,gold,.36*opacity,size*.45);
  g.save();g.globalAlpha=opacity*.86;
  if(quality||boss||elite){
   const beam=boss?'#ffe39d':elite?'#ffb45c':'#fcb671';
   for(let j=0;j<5;j++){
    const a=j*TAU/5+o.id*4.1+t*.72;
    const q=x+cos(a)*spoke*.84,v=y+sin(a)*spoke*.84*K;
    const u=(t*.73+j*.43)%1;
    glow(q,v-size*.33,size*.065,beam,.49,size*(.66+.19*sin(a*3)));
    streak(q,v-size*u,6+size*.045,pi/2,beam,sin(u*pi),.85)
   }
  }
  g.restore()
 }
 if(elite||boss){
  if(o.boss&&o.ward>0)glow(x,y,size*.53,col,.44,size*.21);
  glow(x,y-size*.55,size*.8,col,phase===2?.32:.18)
 }
 if(o.freeze>0)glow(x,y-32,size,blue,.55);
 if(o.burn>0)glow(x,y-size*.31,size,scarlet,.68);
 if(o.chill>0)glow(x,y-size*.4,size*.91,blue,.5);
 if(boss&&phase===2)glow(x,y-size*.69,size*.42,col,.26);
 if(ink.has(o)){
  g.save();g.globalAlpha*=1-rising*.93;
  impactRim(o,live,front);
  const hot=overloaded(o)&&!rising;
  if(hot){
   g.save();
   if(cover){
    g.beginPath();g.rect(x-630,y-760,1260,1200);
    g.ellipse(cover.x,cover.y*K-74,57,99,0,0,TAU);g.clip('evenodd');
   }
   seraphContour(o,live);
  }
  ink.drone(o,x,y+size*.28*rising*rising,false,cover);
  if(o.crown&&!rising&&!active.execution)seraphLight(o);
  if(hot)g.restore();
  g.restore()
 }else{
  g.save();g.globalAlpha*=1-rising*.7;
  vectorMob(o,x+side*(slam*7-pull*4),y+size*.088-lift,size);
  if(!o.crown&&(hit>0||o.chill>0)){g.globalCompositeOperation='lighter';g.globalAlpha*=.48;vectorMob(o,x,y+size*.088-lift,size)}
  g.restore()
 }
 // The machines carry their charge on the weapon, where the blow will come from.
 if(o.sluice&&!o.crown)return;
 if(k===0||air||k===2){glow(x,y-size*(air?.61:.51)-lift,size*(wind>0?.53:.228),col,wind>0?(o.crown?.2:boss?.48:.77):.38)}
 if(wind>0){
  let q=y-size*.68-lift;
  glow(x,q,size*.63,red,o.crown?.1:boss?.27:.42);if(!o.crown)streak(x,q,size*.56,0,firstPhase?'#ff2484':'#ff6845',.93,1.24)
 }
}
function heroPose(p,w,dt){
 const moving=p.moving,dash=p.dashing>0;
 const running=!active.practice||active.trial;
 if(moving)walk=(p.strideDistance||0)/(running?156:104);
 const attack=p.attack>0&&!dash,action=w===0?[0,running?6:1,2,3,4,5]:w===1?[7,running?11:8,9,9,9,10]:[12,running?16:13,14,14,14,15];
 const k=dash?5:attack?(p.action==='attack'?1+Math.max(1,p.combo):4):moving?1:0;
 return [action[k],0,0,0]
}
let counterMark=null;
function rememberCounter(run,event,events){
 if(!event.id)return;
 const notice=run.fight?.notice;
 const technique=event.type==='technique'&&event.number&&notice?.number===event.number;
 const counter=event.type==='clash'||event.type==='reprise';
 if(!technique&&!counter&&event.type!=='crumple')return;
 const target=run.enemies.find(enemy=>enemy.id===event.id)||events.find(item=>item.id===event.id&&(item.type==='kill'||item.type==='elite'));
 if(!target?.sluice)return;
 const priority=counter?3:technique?2:1;
 if(counterMark?.until>run.time&&counterMark.priority>priority)return;
 const span=technique?(notice.until-run.fight.frame)/60:counter?.58:.42;
 const breakHit=event.type==='clash'||technique&&event.number===67;
 let action='失衡';
 if(breakHit)action='破招!';
 else if(counter)action='追击';
 else if(technique)action=event.number===73?'断翼':event.label.split(' · ')[0].slice(0,2);
 counterMark={target,time:run.time,until:run.time+span,priority,action,breakHit};
 if(breakHit&&run.levelState?.id==='B2'&&event.surface){
  const {x,y,lift}=event.surface;
  counterMark.contact={x,y:y*K-lift};
 }
}
function syncCounter(run){
 const fight=run.fight;
 if(counterMark&&run.time>=counterMark.until)counterMark=null;
 if(counterMark||fight?.notice?.number!==67||fight.notice.until<=fight.frame)return;
 const target=run.enemies.find(enemy=>enemy.kind===2&&enemy.pattern==='lamp'&&enemy.motion?.id===90);
 if(!target)return;
 const remaining=(fight.notice.until-fight.frame)/60;
 counterMark={target,time:run.time-target.motion.age/60,until:run.time+remaining,priority:2,action:'破招!',breakHit:true};
}
function bellShelter(radius,shielded){
 const safe=radius-active.p.r*.47;
 const field=g.createRadialGradient(0,0,0,0,0,safe);
 field.addColorStop(0,'#00a95f70');field.addColorStop(.76,'#08ce8087');field.addColorStop(1,'#2cff9a9c');
 g.beginPath();g.arc(0,0,safe,0,TAU);g.fillStyle=field;g.fill();
 ring(0,0,safe,'#062e28',13);ring(0,0,safe,'#21ff99',8);ring(0,0,safe-1,'#caffde',3);
 g.save();g.lineJoin='round';g.lineCap='round';
 if(shielded){
  const pulse=settings.flashes===false?.5:.5+.5*sin(t*6);
  for(const side of sides)for(const end of sides){
   g.save();g.rotate((side<0?pi:0)+end*.54);g.translate(safe-21-8*pulse,0);
   polygon([7,-24,-8,-24,-32,0,-8,24,7,24,-16,0],'#44ffae','#063e2c',4);
   line(0,-20,-21,0,'#d4ffe6',3);line(-21,0,0,20,'#d4ffe6',3);g.restore();
  }
  g.restore();return;
 }
 g.beginPath();
 for(let index=0;index<8;index++){
  g.rotate(pi*.25);
  const start=safe-17-4*sin(t*4);
  g.moveTo(start,-14);g.lineTo(start-13,0);g.lineTo(start,14);
 }
 g.strokeStyle='#07372a';g.lineWidth=10;g.stroke();g.strokeStyle='#89ffc1';g.lineWidth=6;g.stroke();g.restore();
}
function bridgeRoute(player,goal,across,enemies,otherWarnings,inside){
 const path=[player];
 if(across&&abs(player.y)>Insulation)path.push({x:clamp(player.x,-45,45),y:0});
 if(!across&&abs(player.x)>Insulation)path.push({x:0,y:clamp(player.y,-45,45)});
 path.push(goal);
 const point={r:player.r};
 let cost=0;
 for(let index=1;index<path.length;index++){
  const start=path[index-1],end=path[index],dx=end.x-start.x,dy=end.y-start.y;
  const length=hypot(dx,dy);
  if(!length)continue;
  for(let distance=0;distance<length;distance+=8){
   point.x=start.x+dx*distance/length;point.y=start.y+dy*distance/length;
   if(wetSection(point)||otherWarnings.some(item=>inside(item,point)))return;
  }
  for(const enemy of enemies){
   const along=((enemy.x-start.x)*dx+(enemy.y-start.y)*dy)/length;
   if(along<=0||along>length)continue;
   const offset=abs((enemy.x-start.x)*dy-(enemy.y-start.y)*dx)/length;
   if(offset<enemy.r+player.r+12)cost+=180;
  }
  cost+=length;
 }
 return {path,cost};
}
function bridgeExit(run,frame,warnings){
 const player=run.p;
 if(wetSection(player)||player.dashing>0)return;
 const edge=bounds(run.levelState);
 const inside=contains;
 const threats=warnings.filter(item=>inside(item,player));
 if(!threats.some(item=>!item.grounded))return;
 const otherWarnings=warnings.filter(item=>!threats.includes(item));
 const enemies=run.enemies.filter(enemy=>!enemy.dead);
 const {arena,occupied}=frame;
 let best,score=Infinity;
 for(const across of [true,false]){
  const limit=across?edge.x:edge.y;
  for(let offset=0;offset<=limit;offset+=25)for(const side of sides){
   if(!offset&&(!across||side<0))continue;
   const goal={x:across?offset*side:0,y:across?0:offset*side,r:player.r};
   const center=goal.x,base=goal.y*K,wall=limit-offset-player.r;
   const box={left:center-35,right:center+35,roof:base-32,floor:base+32};
   if(wall<Insulation||box.left<arena.left||box.right>arena.right||box.roof<arena.roof||box.floor>arena.floor)continue;
   if(occupied.some(item=>box.right>item.left&&box.left<item.right&&box.floor>item.roof&&box.roof<item.floor))continue;
   if(run.well&&abs(center-run.well.x)<run.well.r+55&&abs(base-run.well.y*K+44)<74)continue;
   if(warningOverlaps(run,box)||warnings.some(item=>inside(item,goal))||wetSection(goal))continue;
   let enemyGap=220,warningGap=220,crowd=0;
   for(const enemy of enemies){
    const gap=hypot(goal.x-enemy.x,goal.y-enemy.y)-enemy.r-player.r;
    enemyGap=min(enemyGap,gap);crowd+=max(0,160-gap);
   }
   if(enemyGap<48)continue;
   for(const warning of warnings){
    warningGap=min(warningGap,warningDistance(warning,goal)-player.r*.5);
   }
   if(warningGap<35)continue;
   const route=bridgeRoute(player,goal,across,enemies,otherWarnings,inside);
   if(!route)continue;
   const value=route.cost+.4*crowd;
   if(value>=score)continue;
   const start=route.path.at(-2),dx=center-start.x,dy=base-start.y*K;
   const length=hypot(dx,dy),reach=abs(dx)>abs(dy)?74:40;
   if(length<reach+24)continue;
   const arrowX=center-dx*reach/length,arrowY=base-dy*reach/length;
   const arrow={left:arrowX-28,right:arrowX+28,roof:arrowY-28,floor:arrowY+28};
   if(warningOverlaps(run,arrow))continue;
   score=value;best={center,base,box,angle:atan2(dy,dx),length};
  }
 }
 return best;
}
function landingRing(centerX,centerY,size,hollow=false){
 const radius=size+(settings.flashes===false?0:2*sin(t*8));
 ring(centerX,centerY,radius,'#042419',10);
 ring(centerX,centerY,radius,'#25ff9e',5);
 ring(centerX,centerY,radius-4,'#e1fff1',2);
 if(!hollow){ring(centerX,centerY,3,'#042419',8);ring(centerX,centerY,3,'#84ffd1',5)}
}
function bridgeChevrons(x,y,scale){
 g.save();g.translate(x,y);g.scale(scale,scale);
 for(const tooth of [-12.5,12.5]){
  g.save();g.translate(tooth,0);
  polygon([-17,-23,0,-23,17,0,0,23,-17,23,0,0],'#24ffa0','#031e19',5.5);
  line(-5,-18,9,0,'#edfff4',6);line(9,0,-5,18,'#edfff4',6);g.restore();
 }
 g.restore();
}
function bridgeGuide(run,frame,warnings){
 const exit=bridgeExit(run,frame,warnings);
 if(!exit)return;
 const {center,base,box,angle,length}=exit;
 const pulse=frame.flashes?.5+.5*sin(t*8):.5;
 frame.occupied.push(box);
 const edge=bounds(run.levelState);
 g.save();g.lineJoin='round';g.lineCap='round';
 clipSafeDeck(g,K,edge,warnings);
 // Light only the outward branch selected by the route, clear of every live warning.
 const outward=center*cos(angle)+base*sin(angle)>0;
 if(outward){
  const rail=Insulation-5,end=base?edge.y:edge.x;
  g.save();g.scale(1,K);if(base)g.rotate(pi/2);g.scale(Math.sign(center||base),1);
  g.fillStyle='#00ff881c';g.fillRect(rail,-rail,end-rail,2*rail);
  g.beginPath();
  for(const side of sides){g.moveTo(rail,side*rail);g.lineTo(end,side*rail)}
  g.strokeStyle='#1aff9861';g.lineWidth=26;g.stroke();
  g.strokeStyle='#10ff93';g.lineWidth=10;g.stroke();
  g.strokeStyle='#dcffeb';g.lineWidth=4;g.stroke();g.restore();
 }
 g.translate(center,base);g.rotate(angle);
 // Start the horizontal guide at the first clear section of the exit route.
 // Reversing the safe route also reverses both pairs of chevrons.
 let entrance;
 if(!base&&abs(sin(angle))<.2&&outward){
  search:for(let back=min(length-65,abs(center)-Insulation-26,155);back>=74;back-=8)for(const offset of [0,8,-8,16,-16]){
   const x=center-back*cos(angle)-offset*sin(angle),y=base-back*sin(angle)+offset*cos(angle);
   if(abs(y)+25>Insulation*K)continue;
   const entry={left:x-31,right:x+31,roof:y-25,floor:y+25};
   if(warningOverlaps(run,entry)||frame.occupied.some(item=>entry.right>item.left&&entry.left<item.right&&entry.floor>item.roof&&entry.roof<item.floor))continue;
   frame.occupied.push(entry);entrance={back,offset};break search;
  }
 }
 g.beginPath();g.moveTo(-min(length,185),entrance?.offset||0);
 if(entrance)g.lineTo(-entrance.back,entrance.offset);
 g.lineTo(-29,0);
 g.strokeStyle='#022b20';g.lineWidth=10;g.stroke();
 g.setLineDash([10,11]);g.lineDashOffset=frame.flashes?-t*67:0;
 g.strokeStyle='#87ffcb';g.lineWidth=6;g.stroke();g.setLineDash([]);
 if(entrance)bridgeChevrons(-entrance.back+2*pulse,entrance.offset,.83);
 glow(0,0,96,'#28ffa5',.82+pulse*.18,73);
 bridgeChevrons(2*pulse,0,1);
 g.restore();
}
const bladeShade='rgba(18, 4, 28, 0.72)',bladeViolet='#d34aff';
function bladeStripes(shape,length,radius,front,overlay){
 g.save();g.clip(shape,'evenodd');
 if(!overlay){
  g.fillStyle='#2c0849b5';g.fillRect(0,-radius,length,2*radius);
  g.fillStyle='#9024e267';g.fillRect(0,-front,length,2*front);
  if(front>8&&radius-front>=8)for(const side of sides){
   line(0,side*front,length,side*front,'#e1a2ff9c',2.5);
  }
  g.restore();return;
 }
 g.fillStyle='#ae31ff2b';g.fillRect(0,-radius,length,2*radius);
 line(0,0,length,0,bladeShade,7);
 line(0,0,length,0,bladeViolet,3);
 g.restore();
}
function bladeBorder(length,radius,overlay){
 g.save();g.beginPath();g.rect(0,-radius,length,2*radius);g.resetTransform();
 // Keep the broad shadow below the countdown ticks and the bright edge above them.
 g.strokeStyle=bladeShade;g.lineWidth=overlay?9:17;g.stroke();
 g.strokeStyle=bladeViolet;g.lineWidth=6;g.stroke();
 g.strokeStyle='#f7dbff';g.lineWidth=2;g.stroke();g.restore();
}
function bladeCut(hazard,shape,wave){
 const gap=active.levelState.mechanism.gap,halfGap=abs(wave.y-gap)-wave.r;
 const width=bounds(active.levelState).x;
 g.save();g.scale(1,K);g.beginPath();
 g.rect(-width,gap-halfGap-9,width*2,2*halfGap+18);g.clip();
 g.translate(hazard.x,hazard.y);g.rotate(hazard.a);
 g.lineJoin='round';
 // Match the 15-unit cutout in splitCrest, even across the green rails.
 g.fillStyle='#28043588';g.fill(shape);
 g.strokeStyle=bladeShade;g.lineWidth=30;g.stroke(shape);
 g.restore();
}
function bladeOrigin(boss,hazard){
 const pose=ink.locate(boss);
 if(!pose)return;
 const start=hazard.sweep?pose.wings?.[hazard.late?1:0]:pose.cleaver;
 const [left,top]=start||[boss.x+pose.center[0],boss.y*K+pose.center[1]];
 const endX=hazard.x,endY=hazard.y*K;
 const pulse=settings.flashes===false?.5:.5+.5*sin(t*12);
 g.save();g.lineJoin='round';
 g.beginPath();g.rect(camX-W/z,camY-H/z,2*W/z,2*H/z);
 g.ellipse(active.p.x,active.p.y*K-80,40,66,0,0,TAU);g.clip('evenodd');
 line(left,top,endX,endY,'#27062c',7);line(left,top,endX,endY,'#ce31fe',3);
 ring(endX,endY,7,'#460435',6);ring(endX,endY,7,'#ff71ff',3);
 g.translate(left,top);g.rotate(atan2(endY-top,endX-left));
 glow(0,0,46,'#dd23ff',.45+.25*pulse);
 polygon([-16,-10,22,0,-16,10,-8,0],'#fa3eff','#fff5bc',3);
 g.restore();
}
let firstBlast=Infinity,secondBlast=Infinity,trackingCable;
function rankWarnings(hazards){
 firstBlast=secondBlast=Infinity;
 trackingCable=hazards.find(item=>item.cable&&!item.conductive&&!item.fixed&&!item.done);
 for(const hazard of hazards){
  if(hazard.done||!hazard.hostile||hazard.crest||hazard.travel||hazard.steam||hazard.delay<=0||hazard.lead&&hazard.delay>hazard.lead)continue;
  if(hazard.conductive&&(hazard.grounded||!wetSection(hazard)))continue;
  const ticks=Math.ceil(hazard.delay*60);
  if(ticks<firstBlast){secondBlast=firstBlast;firstBlast=ticks}
  else if(ticks!==firstBlast&&ticks<secondBlast)secondBlast=ticks;
 }
}
const redWash='rgba(255, 46, 77, 0.19)',wingWash='rgba(255, 68, 176, 0.19)';
function warningWash(hazard,secondPhase){
 if(hazard.rocket)return !secondPhase&&active.levelState?.id==='B7'?wingWash:null;
 if(!hazard.bellPhase&&!hazard.inner&&(hazard.shape==='circle'||hazard.shape==='line'&&!secondPhase))return redWash;
}
function warningFields(hazards,secondPhase){
 // Fill each colour once, even where several circles and lanes intersect.
 // The independent per-attack borders and timing marks are drawn afterwards.
 for(const tint of [redWash,wingWash]){
  let started=false;
  for(const hazard of hazards){
   if(!hazard.hostile||hazard.done||hazard.steam||hazard.travel||hazard.crest||hazard.cable||hazard.conductive||
    hazard.lead&&hazard.delay>hazard.lead||warningWash(hazard,secondPhase)!==tint)continue;
   if(!started){g.save();g.scale(1,K);g.beginPath();started=true}
   const {x,y,r,len}=hazard;
   if(hazard.shape==='line'){
    g.save();g.translate(x,y);g.rotate(hazard.a);g.rect(0,-r,len,r*2);g.restore();
   }else{g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}
  }
  if(started){g.fillStyle=tint;g.fill();g.restore()}
 }
}
function attackWarning(hazard,bridge,overlay=false,secondPhase=false){
 if(hazard.lead&&hazard.delay>hazard.lead)return;
 const radius=hazard.r,inner=hazard.inner||0,length=hazard.len;
 const progress=hazard.delay>0?clamp(1-hazard.delay/(hazard.lead||hazard.total||hazard.delay)):1;
 const lane=hazard.shape==='line',rocket=hazard.rocket,hot=!bridge&&!rocket&&!hazard.bellPhase&&hazard.shape!=='ring';
 const wash=warningWash(hazard,secondPhase),wing=wash===wingWash;
 const blade=hot&&lane&&secondPhase;
 const warning=rocket?'#ff258f':'#ff2e4d';
 const highlight=rocket?'#ffe1f6':'#ffcee2',dark='#410d26';
 const front=inner+(radius-inner)*progress;
 const sector=hazard.shape==='sector'||hazard.shape==='fan'||hazard.shape==='cone';
 const half=sector?(hazard.halfAngle??(hazard.arc??pi/2)*.5):pi;
 const shape=new Path2D();
 if(lane)shape.rect(0,-radius,length,2*radius);
 else if(sector){
  shape.arc(0,0,radius,-half,half);
  if(inner)shape.arc(0,0,inner,half,-half,true);else shape.lineTo(0,0);
  shape.closePath();
 }
 else{
  shape.arc(0,0,radius,0,TAU);
  if(inner){shape.moveTo(inner,0);shape.arc(0,0,inner,0,TAU,true)}
 }
 if(blade&&!overlay&&active.levelState?.id==='B7'&&activeBlade(hazard)){
  const wave=active.hazards.find(item=>item.crest);
  if(wave)bladeCut(hazard,shape,wave);
 }
 g.save();g.translate(hazard.x,hazard.y*K);g.scale(1,K);g.rotate(hazard.a||0);
 if(hazard.done)g.globalAlpha*=clamp(hazard.life*6);
 if(overlay&&!blade)g.globalAlpha*=.85;
 if(blade){
  bladeStripes(shape,length,radius,front,overlay);
 }else if(!overlay){
  g.save();
  if(!wash||hazard.done){g.fillStyle=wash||warning+'36';g.fill(shape,'evenodd')}
  g.clip(shape,'evenodd');
  if(!wash){
   g.fillStyle=warning+(rocket?'57':'62');
   if(lane)g.fillRect(0,-front,length,2*front);
   else{g.beginPath();g.arc(0,0,front,0,TAU);g.fill()}
  }
  if(lane&&rocket){
   line(0,0,length,0,'#390b23',9);
   line(0,0,length,0,'#ff249a',6);
   line(0,0,length*progress,0,highlight,2.4);
   for(let along=32+(settings.flashes===false?0:t*120%96);along<length;along+=96){
    polygon([along-15,-14,along+6,0,along-15,14,along-6,0],'#ff48b4','#370a20',2);
   }
  }
  g.restore();
 }
 if(hazard.bellPhase===1){
  ring(0,0,radius,'#4c0b23',11);ring(0,0,radius,'#ff245e',8);ring(0,0,radius,'#ffd6f0',3);
 }else if(blade){
  bladeBorder(length,radius,overlay);
 }else{
  g.strokeStyle=dark;g.lineWidth=bridge?6:wing?8:10;g.stroke(shape);
  g.strokeStyle=warning;g.lineWidth=bridge?3.5:wing?5:6;g.stroke(shape);
  if(!bridge){g.strokeStyle=highlight;g.lineWidth=1.7;g.stroke(shape)}
  g.setLineDash([]);
 }
 if(!overlay&&!hazard.done&&hazard.delay>0){
  const ticks=Math.ceil(hazard.delay*60),first=ticks===firstBlast;
  const close=ticks<=6,bright=first?'#fffbe4':ticks===secondBlast?'#ff93a6':'#ef526e';
  const width=first?close?6:4:2.6;
  g.save();g.lineCap='round';
  if(!first)g.setLineDash([9,7]);
  if(lane){
   for(const sign of sides){
    const across=sign*max(1,radius-5);
    line(0,across,length*progress,across,dark,width+3);
    line(0,across,length*progress,across,bright,width);
   }
  }else if(!hazard.bellPhase){
   const start=sector?-half:-pi*.5,end=start+2*half*progress;
   const track=max(inner+1,radius-6);
   ring(0,0,track,dark,width+3,track,start,end);
   ring(0,0,track,bright,width,track,start,end);
   if(first)ring(track*cos(end),track*sin(end),4.2,bright,5);
  }
  if(first&&close){
   g.setLineDash([]);g.strokeStyle=bright;g.lineWidth=settings.flashes===false?3:3+2*(1-ticks/6);g.stroke(shape);
  }
  g.restore();
 }
 if(blade&&overlay){
  const drift=settings.flashes===false?36:t*105%168;
  g.save();g.lineJoin='round';
  for(let along=31+drift;along<length-20;along+=168){
   const left=hazard.x+along*cos(hazard.a),top=(hazard.y+along*sin(hazard.a))*K;
   if(abs(left-active.p.x)<61&&abs(top-active.p.y*K+58)<96)continue;
   polygon([along-21,-23,along-2,-23,along+22,0,along-2,23,along-21,23,along+3,0],'#de87ff','#250535',5);
  }
  g.restore();
 }
 if(lane&&!wing&&!blade){
  for(const side of sides){
   line(0,side*front,length,side*front,highlight,bridge?2.4:3);
   if(bridge)continue;
   g.beginPath();
   for(let step=9+t*49%61;step<length-15;step+=61){
    g.moveTo(step,side*(radius-5));g.lineTo(step+11,side*(radius-(rocket?13:19)));
   }
   g.strokeStyle=warning;g.lineWidth=3;g.stroke();
  }
 }else if(!lane){
  if(!bridge){
   g.beginPath();
   for(let step=0;step<48;step++){
    const angle=-half+step*half/24,reach=radius-(step%4?12:21);
    g.moveTo((radius-5)*cos(angle),(radius-5)*sin(angle));g.lineTo(reach*cos(angle),reach*sin(angle));
   }
   g.strokeStyle=warning;g.lineWidth=4;g.stroke();
  }
  ring(0,0,front,highlight,bridge?2.6:4,front,-half,half);
  if(hazard.bellPhase){
   const track=radius-28;
   ring(0,0,track,'#431826b0',8);
   ring(0,0,track,'#ff579a',4.5,track,-pi*.5,-pi*.5+TAU*progress);
   const angle=TAU*progress-pi*.5;
   ring(track*cos(angle),track*sin(angle),5,'#fff8d0',5);
  }
  if(hazard.bellPhase===1&&!hazard.done)bellShelter(inner,active.levelState?.id==='B7'&&active.enemies.some(enemy=>enemy.crown&&enemy.ward>0));
  else if(inner&&!hazard.bellPhase)ring(0,0,inner-4,'#fffad9',2.5);
 }
 g.restore();
}
function markerFrame(run,covers){
 const player=run.p,feet=player.y*K,{root,tip,edge,chest}=captured;
 const screen={roof:camY-H*.36/z,floor:camY+H*.327/z,left:camX-W*.48/z,right:camX+W*.48/z};
 const arena={...screen};
 if(run.levelState?.id){
  const limit=bounds(run.levelState);
  arena.left=max(screen.left,-limit.x+15);arena.right=min(screen.right,limit.x-15);
  arena.roof=max(screen.roof,-limit.y*K+14);arena.floor=min(screen.floor,limit.y*K-14);
 }
 const margin=player.shield>0?91:68;
 const occupied=[
  {owner:player,left:min(chest[0],player.x)-margin,right:max(chest[0],player.x)+margin,roof:min(chest[1]-80,feet-169),floor:feet+47},
  {left:min(root[0],tip[0],edge[0])-24,right:max(root[0],tip[0],edge[0])+24,roof:min(root[1],tip[1],edge[1])-24,floor:max(root[1],tip[1],edge[1])+24}
 ];
 for(const enemy of run.enemies){
  if(!enemy.sluice||enemy.dead)continue;
  const fit=Launcher.fit(enemy),points=ink.locate(enemy),center=enemy.x+(points?.center[0]||0);
  const spread=fit.stance*(enemy.crown?1.55:1.4)+8,base=enemy.y*K,head=base-headLift(enemy,points,fit);
   if(!enemy.crown)occupied.push({owner:enemy,left:enemy.x-fit.stance-5,right:enemy.x+fit.stance+5,roof:head-31,floor:head+29});
  occupied.push({owner:enemy,left:min(center,enemy.x)-spread,right:max(center,enemy.x)+spread,roof:head+(enemy.crown?-2:28),floor:base+fit.hit*K+9});
 }
 if(covers){
  occupied.push(...covers);
  for(const buoy of Buoys)occupied.push({left:buoy.x-31,right:buoy.x+31,roof:buoy.y*K-89,floor:buoy.y*K-32});
 }
 if(run.levelState?.id==='A6')for(const valve of Valves)occupied.push({owner:player,left:valve.x-119,right:valve.x+119,roof:valve.y*K-84,floor:valve.y*K+84});
 const frame={player,screen,arena,occupied,labels:[],place,fractures,time:run.time,flashes:settings.flashes!==false};
 function place(anchor,base,half,height,meter,aboveWall=false,floating=false){
  if(meter?.crown)frame.bossMeterIndex=frame.labels.length;
  const view=meter||aboveWall?screen:arena;
  const low=view.left+half,high=view.right-half,roof=view.roof+height,floor=view.floor-height;
  const origin=clamp(anchor,low,high),level=clamp(base,roof,floor);
  let left=origin,top=level,best=Infinity;
  function row(vertical){
   const offset=vertical-level,cost=offset*offset*(offset<0?1:1.3);
   if(cost>=best||vertical<roof||vertical>floor||floating&&offset < -20)return;
   for(const sign of sides){
    let candidate=origin;
    while(candidate>=low&&candidate<=high){
     const score=cost+(candidate-origin)**2;
     if(score>=best)break;
     let next=candidate;
     for(const box of occupied){
      if(meter&&box.owner===meter)continue;
      if(vertical+height<=box.roof||vertical-height>=box.floor||candidate+half<=box.left||candidate-half>=box.right)continue;
      next=sign<0?min(next,box.left-half-1):max(next,box.right+half+1);
     }
     if(next===candidate){left=candidate;top=vertical;best=score;break}
     candidate=next;
    }
   }
  }
  row(level);
  if(best)for(const box of occupied){
   row(box.roof-height-1);row(box.floor+height+1);
  }
  occupied.push({left:left-half-6,right:left+half+6,roof:top-height-5,floor:top+height+5});
  return {left,top,placed:Number.isFinite(best)};
 }
 return frame;
}
function targetMarks(run,gatesReady,covers,echo,bridgeFrame,landing){
 const {p,enemies,fight}=run;
 const incoming=clashTarget(run,Infinity),match=incoming?.h.delay<=Strike.parry;
 let selected,focus;
 if(match){
  selected=incoming.o;focus={match:true,action:'迎击!',key:'special',elapsed:Strike.parry-incoming.h.delay};
 }else if(p.execute){
  selected=enemies.find(enemy=>enemy.id===p.execute&&!enemy.dead&&!enemy.bound&&!enemy.ward);
  focus={match:true,execute:true,action:selected?.crown?'无敌处决!':'处决!',key:'special',elapsed:0};
 }else if(counterMark&&!counterMark.target.ward){
  selected=counterMark.target;focus={...counterMark,age:run.time-counterMark.time};
 }else if(incoming){
  const duration=min(.55,incoming.h.total-Strike.parry),wait=incoming.h.delay-Strike.parry;
  if(wait<=duration){selected=incoming.o;focus={preparing:wait/duration}}
 }else{
  if(p.reprise>0||fight?.push){
   let nearest=600;
   for(const enemy of enemies){
    if(!enemy.sluice||enemy.dead||enemy.bound||enemy.spawn>.23||enemy.ward>0)continue;
    const distance=hypot(enemy.x-p.x,enemy.y-p.y);
    if(enemy.id===p.marked&&distance<=585){selected=enemy;break}
    if(distance<nearest){nearest=distance;selected=enemy}
   }
   focus={action:p.reprise>0?'追击':'格推',key:'special'};
  }else{
   let nearest=Infinity;
   for(const enemy of enemies){
    if(enemy.dead||enemy.bound||enemy.ward>0||enemy.pattern!=='lamp'||!enemy.wind)continue;
    const distance=hypot(enemy.x-p.x,enemy.y-p.y);
    if(distance<nearest){nearest=distance;selected=enemy}
   }
   if(selected)focus={action:'破招',key:'attack'};
  }
 }
 const frame=bridgeFrame||markerFrame(run,covers);
 for(const enemy of enemies){
  if(!enemy.sluice||enemy===selected)continue;
  ink.marker(enemy,t,p.execute===enemy.id,Launcher.fit(enemy),ink.locate(enemy),frame);
 }
 if(selected?.sluice){
  const protectValves=run.levelState?.id==='A6'&&focus?.preparing;
  if(protectValves){
   g.save();g.beginPath();g.rect(camX-W/z,camY-H/z,2*W/z,2*H/z);
   for(const point of Valves){
    const top=(point.y-9)*K;
    g.moveTo(point.x+51,top);g.ellipse(point.x,top,51,51*K,0,0,TAU);
   }
   g.clip('evenodd');
  }
  ink.marker(selected,t,p.execute===selected.id,Launcher.fit(selected),ink.locate(selected),frame,focus);
  if(protectValves)g.restore();
 }
 if(frame.bossMeterIndex!=null)frame.labels.splice(frame.bossMeterIndex,1);
 if(gatesReady)gateLabels(frame,run);
 if(run.levelState?.id==='B7'&&run.hazards.some(hazard=>hazard.crest))crestBadge(frame,run,landing);
 if(echo&&echo.target!==echo.source){
  const hit=prismHit(echo.target),outward=Math.sign(hit.x)||1;
  const origin={x:hit.x+outward*63,y:hit.y-12};
  deviceLabel(frame,hit.x+outward*133,hit.y-35,'折射!',70,'#63faff',origin,clamp((.42-run.time+echo.time)*10),
   (box,end,height)=>hypot(end-origin.x,height-origin.y)>90);
 }
 return frame;
}
function overlapsPilot(enemy,player){
 if(enemy.dead||enemy.spawn>.4||!enemy.sluice&&!enemy.boss&&!enemy.elite)return false;
 const fit=Launcher.fit(enemy),record=ink.locate(enemy);
 const left=enemy.x+(record?.center[0]||0),bottom=enemy.y*K,top=bottom-max(fit.head,record?.head||0);
 const halfWidth=enemy.crown?fit.stance*2.65:fit.stance*1.48;
 const feet=player.y*K,chest=captured.chest;
 return max(chest[0],player.x)+49>left-halfWidth&&min(chest[0],player.x)-49<left+halfWidth&&
  feet+18>top&&chest[1]-61<bottom+fit.hit*K;
}
const pilotWhite='#F4FBFF',footShade='rgba(8, 12, 18, 0.75)';
function pilotAnchor(player){
 const x=player.x,y=player.y*K;
 ring(x,y,54,footShade,10,28);
 ring(x,y,54,pilotWhite,3.8,28);
}
function pilotHeading(player){
 const angle=player.dashing>0?player.dashAngle:player.attack>0?player.strike:player.a;
 const dx=cos(angle),dy=sin(angle);
 g.save();g.translate(player.x+75*dx,player.y*K+46*dy);
 g.rotate(atan2(dy*K,dx));g.lineJoin='round';
 polygon([-9,-11,14,0,-9,11,-5,0],'#ffffff',footShade,4.5);g.restore();
}
function pilotRim(live,player,finish,anchored){
 if(!finish&&!whiteFlash(0)&&(player.inv>0||player.flinch>0)){
  const pulse=settings.flashes===false?.35:.36+.23*cos(t*10*pi);
  glow(player.x,player.y*K-48,85,player.flinch>0?'#ff1747':'#7ce8ff',pulse);
  // Protection is an outline that beats; the courier herself never fades.
  if(!anchored&&player.inv>0&&player.dashing<=0){
   const mask=actorMask(live,0,0,live.tile);
   mask.fillStyle=player.flinch>0?'#ff5a78':'#8ff0ff';mask.fillRect(0,0,384,384);
   g.save();g.globalAlpha*=settings.flashes===false?.7:.62+.38*cos(t*10*pi);
   contourEdge(player.x+live.x,player.y*K+live.y,live.size,2.6);g.restore();
  }
 }
 if(anchored){
  const mask=actorMask(live,0,0,live.tile),left=player.x+live.x,top=player.y*K+live.y;
  mask.fillStyle='#07131d';mask.fillRect(0,0,384,384);
  contourEdge(left,top,live.size,5);
  mask.fillStyle=pilotWhite;mask.fillRect(0,0,384,384);
  contourEdge(left,top,live.size,2.2);
 }
}
function finishImpact(finish){
 const age=finish.t-finish.impact,core=binds.core;
 if(!core||age<0||age>.38)return;
 const strength=1-age/.38,tip=captured.tip;
 const glint=finishGlint();
 if(glint)glow(core[0],core[1],102,'#ffb748',glint*.56);
 const angle=atan2(core[1]-tip[1],core[0]-tip[0]),reach=hypot(core[0]-tip[0],core[1]-tip[1]);
 g.save();g.translate(...core);g.rotate(angle);g.globalAlpha=strength;
 if(finish.manual){
  polygon([-reach,0,-8,-10,112,0,4,10],'#ff7e22');
  line(-reach,0,95,0,'#fff8dd',4);
 }
 ring(0,0,23+113*(1-strength),'#ffae4e',5);
 g.rotate(pi/5);
 polygon([-86,0,-13,-8,0,-81,11,-8,94,0,12,9,0,78,-12,8],'#fffce8','#ff9432',3);
 g.restore();
}
// Holding a strike pulls loose light into the weapon; the tighter it gets, the closer the blow.
function gather(p,run){
 const held=p.holdTime>.1?clamp((run.fight?run.fight.hold/Extended.chargeFullFrames:p.holdTime/Strike.chargeTime)||0):0;
 if(held<.06&&!p.drawReady||!captured?.tip)return;
 const [x0,y0]=captured.root,[x1,y1]=run.weapon===2?captured.edge:captured.tip,x=p.x,y=p.y*K;
 const ready=p.drawReady,h=ready?1:held,tint=['#ff8b2e','#4fdcff','#b27cff'][run.weapon],clock=run.time;
 const beat=ready?.86+.14*sin(clock*26):1;
 g.save();g.globalCompositeOperation='lighter';
 glow(x1,y1,20+46*h*beat,tint,.34+.4*h);glow(x1,y1,9+9*h,'#fffaf0',.75*h*beat);
 for(let i=0;i<14;i++){
  const phase=(clock*(1.5+1.3*h)+i*.61803)%1,turn=i*2.39996,far=(1-phase)**1.5*(74+13*(i%5)),long=9+24*phase*h;
  const ux=cos(turn),uy=sin(turn)*.8,w=(.8+1.7*h)*phase;
  const hx=x1+ux*far,hy=y1+uy*far,tx=x1+ux*(far+long),ty=y1+uy*(far+long);
  g.globalAlpha=min(1,phase*2.4)*(1-phase*.25)*(.35+.65*h);
  polygon([hx,hy,(hx+tx)/2-uy*w,(hy+ty)/2+ux*w,tx,ty,(hx+tx)/2+uy*w,(hy+ty)/2-ux*w],i%4?tint:'#ffffff');
 }
 // The deck ring tightens to the feet and locks when the strike is ready.
 g.globalAlpha=.3+.55*h;const circle=132-70*h;
 for(let i=0;i<4;i++){
  const start=i*pi/2+clock*(ready?0:2.6);
  g.beginPath();g.ellipse(x,y,circle,circle*K,0,start,start+.5+.85*h);g.lineWidth=2.2+2.6*h;g.strokeStyle=tint;g.stroke();
 }
 if(ready){g.globalAlpha=.5*beat;g.lineCap='round';line(x0,y0,x1,y1,tint,9);g.globalAlpha=.9*beat;line(x0,y0,x1,y1,'#fff8e8',2.4)}
 g.restore();
}
function pilgrim(run,live,front,anchored){
 const {p,execution}=run;
 tracks.draw(true,underFire);
 const charge=ink.foot(p,t,run,settings.flashes);
 if(Features.ui&&!execution&&run.status!=='dead')pilotAnchor(p);
 if(live&&(anchored||p.flinch>0||p.inv>0))pilotRim(live,p,execution,anchored);
 g.save();
 ink.pilot(p,p.x,p.y*K);
 g.restore();
 if(!execution&&run.status!=='dead')gather(p,run);
 if(p.poise>0)glow(p.x,p.y*K-31,72,'#ff982b',.24,53);
 if(p.shield>0&&!execution&&Features.ui){
  const bridge=run.levelState?.id==='B4';
  // Danger on the floor speaks first. The HUD already carries the shield amount.
  g.save();if(underFire)g.globalAlpha*=.42;
  ink.ward(p,t,bridge);
  if(run.levelState?.pool===2){
   const amount=clamp(p.shield/Math.round(p.max*.42)),radius=85+sin(t*4)*1.7;
   g.save();g.globalAlpha*=amount*(bridge?.58:1);
   ring(p.x,p.y*K-64,radius,'#e8fcff',1.5,radius,-pi*.5,TAU*amount-pi*.5);g.restore();
  }
  g.restore();
 }
 tracks.draw(false,underFire);
 if(execution)finishImpact(execution);
 return charge;
}
function castMarks(marks){
 for(const mark of marks){
  g.save();g.translate(mark.x,mark.y*K);g.scale(1,K);
  g.globalAlpha=.91*clamp(mark.life/16);
  for(let i=0;i<4;i++){
   g.rotate(pi/2);
   ring(0,0,58,navy,9,58,-.34,.34);
   ring(0,0,58,mark.trap?gold:'#d6a4ff',5,58,-.34,.34);
   if(mark.trap)polygon([47,-8,36,0,47,8],gold,navy,2);
  }
  ring(0,0,45,'#edcaff',2.7,45,-pi/2,TAU*mark.life/120-pi/2);
  g.restore();
 }
}
function combatMarks(run){
 const {fight,p}=run;
 g.save();g.globalAlpha=run.hazards.some(item=>item.crest)?.3:.78;g.lineCap='round';
 for(const zone of fight.zones){
  const color=zone.kind==='flame'?scarlet:zone.kind==='heal'?'#62ffc5':zone.kind==='fault'?gold:blue;
  if(zone.x===zone.end.x&&zone.y===zone.end.y){
   ring(zone.x,zone.y*K,zone.radius,color,2.5,zone.radius*K);glow(zone.x,zone.y*K,38,color,.53);
  }else{
   line(zone.x,zone.y*K,zone.end.x,zone.end.y*K,'#122539',7);
   line(zone.x,zone.y*K,zone.end.x,zone.end.y*K,color,3);
   for(const point of [zone,zone.end])ring(point.x,point.y*K,9,color,3,7);
  }
 }
 for(const enemy of run.enemies){
  const point=enemy.tether||enemy.repairing&&enemy.plate||enemy.stuck?.end||run.enemies.find(other=>other.id===enemy.swap);
  if(point){line(enemy.x,enemy.y*K,point.x,point.y*K,gold,3);ring(point.x,point.y*K,32,gold,3,21)}
  if(enemy.braced||enemy.cover||enemy.shade)ring(enemy.x,enemy.y*K,enemy.r+24,blue,4,(enemy.r+24)*K,enemy.a-1.44,enemy.a+1.44);
 }
 if(fight.satellites)for(let index=0;index<Math.min(9,fight.stored);index++){
  const angle=TAU*index/fight.stored-t*7;
  glow(p.x+cos(angle)*104,p.y*K-68+sin(angle)*67,16,blue,1);
 }
 if(fight.wall)ring(p.x,p.y*K,92,scarlet,4,92*K);
 for(const hazard of run.hazards){
  if(hazard.grounded)ring(hazard.x,hazard.y*K,81,blue,3,81*K);
  if(hazard.gap)ring(hazard.gap.x,hazard.gap.y*K,88,blue,3,88*K);
 }
 g.restore();
}
function capture(run,opt,events=[],step=1/60){
 settings=reduced.matches?{...opt,flashes:false,shake:false}:opt;quality=opt.quality!=='low';
 const p=run.p;
 if(active!==run){clear();active=run;X=run.practice?p.x*.074:p.x*.28;Y=run.practice?-16+p.y*.052:p.y*K*.31-68}
 const scene=run.levelState?.id||run.room;
 environment=Districts[run.room];if(level!==scene){
  city.clear();duel=0;level=scene;cut=run.practice||run.elapsed>.5||run.status!=='play'?0:.73;fallen.length=0;
  if(scene==='B1'){X=0;Y=p.y*K*.28-66;tail=[];pushX=pushY=pressure=0}
  warming=0;tracks.reset();binds.clear();clearImpacts();resetFeedback();gateSpots.clear();counterMark=reflectedHit=valveTurn=null;captureTime=null;combatDt=0;
 }
 const ward=shieldedBoss(run,events);
 if(captureTime===run.time)return;
 captureTime=run.time;combatDt+=step;
 underFire=presentThreats(run);
 for(const event of events){
  if(event.type==='gateFinish'||event.type==='shellBreak')stopOnEvent(run,event.type);
  registerImpact(event,run);
 }
 route.events(run,events);
 captured=ink.sample(run);
 const hero=heroPose(p,run.weapon,step);
 const socket=tracks.update(run,p,hero,step,events,false,captured.points,captured,opt.quality);
 binds.update(run,captured,events,step);
 if(scene==='A6'){
  const {ticks,mechanism:{contact,next}}=run.levelState;
  if(contact&&(events.some(item=>item.type==='shutter')||!valveTurn))valveTurn={contact,tick:next-192};
  if(valveTurn&&!contact&&ticks>=valveTurn.tick+29)valveTurn=null;
 }
 if(scene==='B2')for(const event of events){
  if(event.type!=='hit'||event.color!=='#ffe391'||event.primary)continue;
  const target=run.enemies.find(enemy=>enemy.id===event.id)||event;
  const heading=event.surface?.angle;
  const score=point=>{
   const dx=event.x-point.x,dy=event.y-point.y;
   if(heading==null)return hypot(dx,dy);
   return abs(dx*sin(heading)-dy*cos(heading))+(dx*cos(heading)+dy*sin(heading)<0?1000:0);
  };
  const buoy=Buoys.reduce((best,point)=>score(point)<score(best)?point:best);
  const source=run.enemies.find(enemy=>enemy.id!==target.id&&enemy.kind===2&&!enemy.dead&&!enemy.bound&&enemy.spawn<=.23);
  reflectedHit={buoy,target,source,time:run.time};
 }
 for(const event of events){
  rememberCounter(run,event,events);readFeedback(event,events,ward);
  impact(scene==='B2'&&event.type==='glass'&&event.color==='#ffe391'?{...event,color:prismCyan}:event,socket);
 }
 syncCounter(run);
}
function settleEffects(dt){
 const pool=binds.active;
 for(let index=pool.count-1;index>=0;index--){
  const effect=pool.items[index];
  if(effect.owner||effect.life<=1/60)continue;
  effect.age+=dt;
  if(effect.age>=effect.life)pool.erase(index);
 }
}
const relief=createRelief();
function render(run,dt,opt,events=[]){
 relief.frame(dt,cvs.width);capture(run,opt,events,dt?1/60:0);resize(opt.quality);
 opt=settings;
 const elapsed=combatDt;combatDt=0;
 const dead=run.status==='dead';
 const settling=elapsed===0&&dt>0&&(run.status==='choice'||dead);
 const visualStep=settling?dt:elapsed;
 if(settling&&captured)settleEffects(visualStep);
 const p=run.p;
 lightBudget=(budgets[opt.quality]||budgets.high).lights;
 t+=dt;finale=max(0,finale-dt);act=max(0,act-dt);flash=max(0,flash-dt*1.26);hurt=max(0,hurt-dt);focus=max(0,focus-dt);
 const sequence=finaleArt.cast(run,events,visualStep);
 beginDisplay(opt.flashes!==false);
 [emitted,emitting]=[emitting,emitted];emitting.length=0;
 const live=ink.frame(p,run.weapon,run.time,z,{...opt,quality:relief.density(opt.quality)},run,sequence.all,emitted);
 if(run.sluice&&live)strikes.update(run,ink.locate,Launcher.fit,visualStep,opt);
 presentationAudio.danger?.(!run.practice&&!run.execution&&run.status==='play'&&p.hp>0&&p.hp<=p.max*.3);
 if(elapsed&&live)for(const [enemy,record] of live.mobs){
  if(record.landings)for(const point of record.landings)footContact(point,enemy,run);
 }
 currentSockets=live?{...live.sockets,targets:Array.from(live.mobs,([enemy,record])=>({id:enemy.id,hit:record.hit,normal:record.normal}))}:null;
 pushX*=Math.exp(-18*dt);pushY*=Math.exp(-18*dt);
 shake*=pow(.002,dt);pressure*=Math.exp(-8.6*dt);
 const endTrauma=dead?(reduced.matches?.7:.7*clamp(1-deathAge/.42)):hurt;
 ({X,Y,z,duel,camX,camY}=trackCamera({run,p,dt,opt,W,H,K,focus,hurt:endTrauma,pressure,shake,environment,fallen,finale,t,pushX,pushY,X,Y,z,duel}));
 baseY=Y;baseZoom=z/(opt.shake&&!run.practice?1+.038*pressure**2:1);
 const state=run.levelState,split=state?.id==='B7',boss=run.enemies.find(enemy=>enemy.crown&&!enemy.dead);
 rankWarnings(run.hazards);
 seraphReserve=boss&&!run.execution&&(overloaded(boss)||boss.pattern==='wings')?4:0;
 lightBudget-=seraphReserve;
 if(split&&boss&&!run.execution){
  const edge=bounds(state),mapWidth=environment.size[0];
  const floor=(edge.y+16)*K,roof=min(-floor,boss.y*K-435,p.y*K-190);
  const below=clamp(.36-68/innerHeight,.2,.321),above=clamp(.4-35/innerHeight,.32,.37);
  const kickX=camX-X,kickY=camY-Y;
  const fit=min(W*.96/(2*edge.x),H*(above+below)/(floor-roof));
  z=min(z,fit);baseZoom=min(baseZoom,fit);
  const margin=max(0,min((mapWidth-W/baseZoom)/2-7,W*.49/z-edge.x));
  X=clamp(X,-margin,margin);camX=X+clamp(kickX,-7,7);
  baseY=clamp(baseY,floor-H*below/baseZoom,roof+H*above/baseZoom);
  camY=clamp(Y,floor-H*below/z,roof+H*above/z)+clamp(kickY,-7,7);
 }
 g.setTransform(z,0,0,z,W/2-camX*z,H/2-camY*z);
 if(split&&W/z>environment.size[0]-16){
  const scale=W/z/(environment.size[0]-16);
  g.save();g.scale(scale,scale);stage();g.restore();
 }else stage();
 ink.rich(quality);
 city.floor(run,t,dt,events,X,Y,quality);
 scenery.haze(run,place,t,lens,quality,art.cloud);
 const targetAmbient=underFire?.13:1;
 ambient=dt?targetAmbient+(ambient-targetAmbient)*Math.exp(-dt*(underFire?18:5)):targetAmbient;
 // The room dims while a heavy strike is on its way, so the warning stays the brightest thing on the floor.
 if(ambient<.97){g.globalAlpha=(1-ambient)*.16;g.fillStyle='#04070c';g.fillRect(camX-W/z,camY-H/z,2*W/z,2*H/z);g.globalAlpha=1}
 if(state?.id&&state.id!=='B4')glow(p.x,p.y*K-34,109,'#ffc16b',.15,79);
 if(quality){
  deckLight();
  if(live)castShadow(p.x,p.y*K,live.canvas,0,0,live.tile,live.x,live.y,live.size,.4);
  if(live)for(const [enemy,{sx,sy,tile,base,k}] of live.mobs){
   if(enemy.spawn>.28)continue;
   castShadow(enemy.x,enemy.y*K,live.canvas,sx,sy,tile,-tile*.5*k,-base*k,tile*k,(enemy.crown?.46:.4)*(enemy.opacity??1));
  }
  if(live){
   g.save();g.translate(p.x,p.y*K+2);g.scale(1,-.55);g.globalAlpha=.14;
   g.drawImage(live.canvas,0,0,live.tile,live.tile,live.x,live.y,live.size,live.size);g.restore()
  }
  for(const o of run.enemies)if(ink.has(o)&&o.spawn<.28)ink.drone(o,o.x,o.y*K,true);
 }
 const flooding=split&&run.hazards.some(item=>item.crest);
 const quietGates=split&&(flooding||collapsing(state)||boss?.ward>0||run.hazards.some(item=>item.bellPhase&&!item.done));
 const idleGates=split&&run.works?.age>=Lockworks.cooldown;
 if(run.sluice){
  if(state?.id==='B2'&&!state.open){
   g.save();g.beginPath();g.rect(-1300,-1100,2600,2200);
   for(const buoy of Buoys){
    g.moveTo(buoy.x+44,buoy.y*K+2);g.ellipse(buoy.x,buoy.y*K+2,44,33,0,0,pi);
    g.lineTo(buoy.x-44,buoy.y*K-32);g.lineTo(buoy.x-28,buoy.y*K-85);
    g.lineTo(buoy.x+28,buoy.y*K-85);g.lineTo(buoy.x+44,buoy.y*K-32);g.closePath();
   }
   g.clip('evenodd');locks.water(run,t,quality);g.restore();
  }else{
   locks.water(quietGates||idleGates?{...run,works:null}:run,t,quality);
    if(!flooding&&(quietGates||idleGates&&state.phase===1))for(const side of sides){
     if(!quietGates&&run.works.contact===side)continue;
    g.beginPath();g.ellipse(side*Lockworks.x,-7,Lockworks.radius+2,Lockworks.radius*K+11,0,0,TAU);
     g.fillStyle=quietGates?'#07192be6':'#07192b40';g.fill();
   }
  }
 }
 g.save();clipArena(state);
 const needsEscape=split&&splitCrest(run,boss);
 const bridge=state?.id==='B4';
 const bridgeWarnings=bridge&&run.hazards.filter(item=>item.hostile&&!item.done&&item.delay>0&&(!item.lead||item.delay<=item.lead));
 if(bridge){
  insulatedDeck(run);
  const edge=bounds(state);
  bridgeRails(g,K,edge,bridgeWarnings);
  // Warm, feathered backlight under the character. Telegraphs draw over it.
  glow(p.x,p.y*K-34,96,'#ffbb64',.18,72);
 }
 if(run.well){shrine(run.well);if(run.levelState?.id==='A5'&&run.well.type===0)recoveryWell(run.well)}
 for(let v of run.orders)if(v.type==='gravity')signs.vortex(v,run.time,quality,run.enemies,underFire);
 if(run.fight)castMarks(run.fight.marks);
 for(const hazard of run.hazards)if(!hazard.hostile||hazard.steam)zone(hazard,boss,state);
 warningFields(run.hazards,state?.phase>=2||boss?.phase>=2);
 for(const hazard of run.hazards)if(hazard.hostile&&!hazard.steam&&!(bridge&&hazard.fixed))zone(hazard,boss,state);
 if(run.fight)combatMarks(run);
 floorEffects(split,bridge);strikes.draw('floor');
 route.floor(run,t,dt,opt.flashes);
 if(trackingCable)cableTimer(trackingCable);
 if(bridge){
  for(const hazard of run.hazards)if(hazard.hostile&&hazard.fixed)zone(hazard,boss,state);
 }
 const bridgeFrame=bridge&&!run.execution&&!dead&&markerFrame(run);
 if(bridgeFrame)bridgeGuide(run,bridgeFrame,bridgeWarnings);
 if(state?.id==='A6'&&!state.open){valveLinks(run);valveRims(run)}
 const gatesReady=run.sluice&&!flooding&&(!state||state.id==='A1'&&!state.open||split)&&gateRims(run,quietGates);
 const sunk=lowered(state,t);
 if(state?.id==='B2'&&state.open&&!state.calm&&sunk<1)for(const buoy of Buoys){g.save();g.beginPath();g.rect(buoy.x-60,buoy.y*K-110,120,126);g.clip();g.translate(0,sunk*104);buoyCrown(buoy,false);g.restore()}
 const covers=state?.id==='B2'&&!state.open?[]:null,echo=covers&&counterBuoy(run);
 const lantern=covers&&!echo&&!run.shots.some(shot=>shot.hostile)&&run.enemies.find(enemy=>!enemy.dead&&!enemy.bound&&!enemy.ward&&enemy.pattern==='lamp'&&enemy.wind>0);
 const preview=lantern&&prismRoute(run,lantern);
 const showRoute=preview&&preview.target!==preview.source;
 const shelter=covers&&(echo||(showRoute?preview:shelterBuoy(run)));
 if(shelter)buoyShelter(shelter);
 if(showRoute)prismRay(preview,covers);
 if(covers)for(const buoy of Buoys){
  const ready=buoy===shelter.buoy&&!!(shelter.source||shelter.shot||echo);
  const lit=ready&&(showRoute||!echo&&reflector(shelter,covers));
  buoyCrown(buoy,ready);
  if(lit)prismFlare(buoy.x,buoy.y*K-48,opt.flashes===false?.5:t*1.5%1);
 }
 g.restore();
 if(run.b[20]){for(let i=0;i<3;i++){
   let a=t*3+TAU*i/3;let x=p.x+cos(a)*145,y=p.y*K+sin(a)*145*K-17;
   glow(x,y,33,'#59ffe1',.8);streak(x,y,18,t*2,white,.91,1.8);streak(x,y,15,t*2+pi/2,white,.91,1)
  }}
 if(run.dome>0){
  const a=p.x,b=p.y*K;
  ring(a,b,163,gold,3,163*K);
  g.save();g.globalAlpha=.23;ring(a,b,163,gold,2,171,pi,TAU);g.restore()
 }
 if(run.blades>0)for(let i=0;i<run.blades;i++){
  const a=run.time*2+i*TAU/run.blades,x=p.x+113*cos(a),y=p.y*K+K*113*sin(a)-20;
  g.save();g.translate(x,y);g.rotate(a);
  polygon([16,0,-6,4,-11,0,-6,-4],i%2?'#9bffed':'#49f7c5','#11354c',1.5);g.restore()
 }
 finaleArt.shadows(sequence.extras,ink);
 const list=[...run.enemies,...(sequence.extras||[]),p,...run.props.filter(prop=>!prop.latch).map(v=>({prop:v,y:v.y})),...route.bodies(run,t,dt)];
 const anchored=!run.execution&&!dead&&(split&&boss&&(boss.ward>0||hypot(boss.x-p.x,boss.y-p.y)<235)||
  run.enemies.some(enemy=>overlapsPilot(enemy,p)));
 // Draw the pilot and ice-white foot ring over a crossing blade, even far from its caster.
 // An ultimate is her moment: she stands in front of its light instead of inside it.
 const front=anchored||!!run.execution||!dead&&p.action==='ult'&&p.attack>0||split&&!dead&&state.phase===2&&
  run.hazards.some(item=>activeBlade(item)&&warningDistance(item,p)<74);
 let charge;
 list.sort((a,b)=>a.y-b.y);
 for(let o of list){
  if(o.paint){const veil=p.y<o.y&&abs(p.x-o.x)<o.wide&&(o.y-p.y)*K<150;g.save();if(veil)g.globalAlpha=.5;o.paint();g.restore();continue}
  // Dissolve only front geometry that would cover the player.
  const item=o.prop||o;
  const inFront=o!==p&&item.y>=p.y;
  const cover=!front&&inFront&&o.sluice&&ink.has(o)&&abs(o.x-p.x)<(o.crown?356:222)&&(o.y-p.y)*K<modelSize(o)*1.58+72;
  const hide=!cover&&inFront&&abs(item.x-p.x)<(item.crown?155:item.boss?108:65)&&(item.y-p.y)*K<(item.sluice?modelSize(item):item.boss?234:122);
  if(hide&&!front){g.save();g.globalAlpha=o.crown?.55:.47}
  if(o.fall!=null){
   g.save();g.globalAlpha*=o.opacity;
   if(ink.has(o))ink.drone(o,o.x,o.y*K);
   g.restore();finaleArt.pieces(o,t)
  }
  else if(o.prop)reliquary(o.prop);
  else if(o===p){shadow(p.x,p.y*K,77);if(!front)charge=pilgrim(run,live,false)}else mob(o,cover?p:null,live,front)
  if(hide&&!front)g.restore()
 }

 if(state?.id==='A6'&&!state.open)valveRims(run,true);
 if(boss){
  g.save();clipArena(state);
  for(const hazard of run.hazards)if(bossThreat(hazard,boss)&&!hazard.done&&!hazard.rocket&&hazard.shape==='line')attackWarning(hazard,false,true,state?.phase>=2||boss.phase>=2);
  g.restore();
  if(split&&overloaded(boss))for(const hazard of run.hazards){
   if(hazard.source===boss.id&&activeBlade(hazard))bladeOrigin(boss,hazard);
  }
 }
 for(let h of run.hazards){
  if(h.cable)locks.arc(h,t,opt.flashes);
  if(h.art==='rain'&&!h.done&&!h.hostile)rainfall(h);
 }
 for(let s of run.shots)if(!s.hostile)round(s);
 const breaking=counterMark?.breakHit&&run.time-counterMark.time<.46;
 if(breaking){
  const target=counterMark.target,points=ink.locate(target),fit=Launcher.fit(target);
  g.save();
  for(const [left,top,rx,ry] of [[p.x,p.y*K-74,56,96],[target.x+(points?.center[0]||0),target.y*K+(points?.center[1]??-fit.strike),max(30,fit.stance*.8),max(30,fit.head*.34)]]){
   g.beginPath();g.rect(camX-W/z,camY-H/z,2*W/z,2*H/z);g.ellipse(left,top,rx,ry,0,0,TAU);g.clip('evenodd');
  }
 }
 strikes.draw('air');effects(visualStep,p);binds.draw('air');particlePass(visualStep,underFire);
 if(breaking)g.restore();
 city.air(run,t,dt,quality);route.air(run,t);weather();scenery.front(lens,quality);
 if(front)charge=pilgrim(run,live,true,anchored);
 const landing=needsEscape&&!run.execution&&escapeArrows(run,needsEscape);
 if(showRoute&&!run.execution&&!dead){
  const hit=prismHit(preview.target);
  if(hypot(hit.x-p.x,hit.y-p.y*K+68)>117)prismImpact(hit,opt.flashes===false?.5:.5+.5*sin(t*8),true);
 }
 if(echo&&!run.execution&&!dead)prismRay(echo,covers,run.time-echo.time);
 for(let s of run.shots)if(s.hostile)round(s);
 if(state?.id==='A5'&&!run.execution&&!dead){
  const threatened=run.hazards.some(item=>item.hostile&&!item.done&&item.shape==='circle'&&contains(item,p));
  gateContact(g,K,state,p,t,opt.flashes!==false,threatened);
 }
 if(charge)charge();
 const marks=run.sluice&&!run.execution&&!dead&&targetMarks(run,gatesReady,covers,echo,bridgeFrame,landing);
 if(hurtDirTimer&&!dead)directionArc(p);
 if(Features.ui&&!run.execution&&!dead)pilotHeading(p);
 if(numbers.count&&!run.execution&&!dead)drawNumbers(dt,marks);
 g.setTransform(1,0,0,1,0,0);

 g.drawImage(vignette(place),0,0);
 if(run.levelState?.id==='A7'&&run.levelState.transition){
  const phase=1-run.levelState.transition/72,fall=phase*phase;
  g.save();g.globalAlpha=Math.min(1,phase*2.4);g.fillStyle='#032034';
  g.fillRect(W/2-W*fall,0,2*fall*W,H);
  for(let index=0;index<71;index++){
   const x=W*(.5+sin(index*22.63)*fall),y=H*((index*.41+phase*4)%1);
   line(x,y,x,y+H*.47,index%3?'#19a3d644':'#99e9f387',index%6+2);
  }
  g.restore();
 }else if(run.levelState?.id==='B1'&&run.elapsed<.45){
  g.save();g.globalAlpha=1-run.elapsed/.45;g.fillStyle='#032034';g.fillRect(0,0,W,H);g.restore();
 }
 if(flash>0&&opt.flashes!==false){g.globalAlpha=flash*(underFire?.28:.71);g.fillStyle='#ffeec8';g.fillRect(0,0,W,H);g.globalAlpha=1}
 edges(run,dt);
 if(marks&&(marks.labels.length||marks.executionLabel)){
  g.save();g.setTransform(z,0,0,z,W/2-camX*z,H/2-camY*z);
  for(const drawLabel of marks.labels)drawLabel();
  marks.executionLabel?.();
  g.restore();
 }
 if(cut>0)cut=max(0,cut-dt);
 endDisplay(dt);
}
async function load(report){
 ink.init();
 art.hurtVignette=edgeTexture('#ff0733',.18);
 art.lowVignette=edgeTexture('#cd0025',.125);
 art.shieldVignette=edgeTexture('#54efff',.128);
 const steps=4;let done=0;
 const next=()=>report(++done/(steps+1));
 await warm();next();scenery.load();next();
 await new Promise(rest=>setTimeout(rest));disasters.load();TideHeart.load();next();
 for(const name of ['heal','power','guard','oath','cistern'])propArt(name);next();
 scenery.prepare();prepareRogue();
 art.shadow=texture(192,80,c=>{
  c.scale(1,80/192);let a=c.createRadialGradient(96,96,0,96,96,96);
  a.addColorStop(0,'#060304eb');a.addColorStop(.41,'#08070799');a.addColorStop(1,'#10131000');c.fillStyle=a;c.fillRect(0,0,192,192)
 });
 art.cloud=texture(384,192,c=>{
  c.globalAlpha=.08;for(let i=0;i<65;i++){let x=rng(80,304),y=rng(60,132),r=rng(28,74);c.drawImage(dot('#e3f2ff'),x-r,y-r,r*2,r*2)}
 });
 for(let i=0;i<164;i++)flares.push({x:rnd(),y:rnd(),a:rng(0,TAU),v:rng(.35,1.3),s:rng(.6,2.6)});
 report(1)
}
function resize(q){
 const cap=q==='low'?1120:q==='medium'?1600:relief.level?1920:2560,dpr=min(devicePixelRatio||1,q==='low'?1:q==='medium'?1.25:1.5);
 const ratio=min(dpr,cap/innerWidth,cap*.66/innerHeight);
 let w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
 if(!W||cvs.width!==w||cvs.height!==h){W=cvs.width=w;H=cvs.height=h;frames.length=0}
}
const frames=[];
const vignette=act=>frames[act]??=texture(W,H,c=>{c.scale(W,H);scenery.grade(c,act)});
const project=(x,y)=>worldToScreen(x,y,{camX,camY,z,W,H,K});
const unproject=(x,y)=>screenToWorld(x,y,{camX,camY,z,W,H,K});
const aimBase=(x,y)=>screenToWorld(x,y,{camX:X,camY:baseY,z:baseZoom,W,H,K});
let baseY=0,baseZoom=1;
function aimHit(x,y,run){
 if(!run)return null;
 return visibleTarget(aimBase(x,y),run,0)?.id??null;
}
function aim(x,y,run,assist){
 const q=unproject(x,y);
 if(!assist||!run){aimId=0;return q}
 const target=visibleTarget(q,run,aimId);
 aimId=target?.id||0;
 return target?{ax:target.x,ay:target.y}:q
}
function visibleTarget(q,run,previousId){
 let best=1,target;
 for(const o of run.enemies){
  if(o.hp<=0||o.spawn>.55||o.bound)continue;
  const size=modelSize(o),low=o.kind===1;
  const h=o.sluice?size:size*(low?.55:.83)+(o.kind===4||o.kind===7?16:0);
  const radius=o.sluice?Launcher.fit(o).stance+4:Math.max(o.r+9,size*(o.boss?.265:low?.4:.293));
  const rx=(q.ax-o.x)/radius,ry=((q.ay-o.y)*K+h*.48)/(h*.64+8);
  const score=(rx*rx+ry*ry)*(previousId===o.id?.86:1);
  if(score<best){best=score;target=o}
 }
 return target;
}
function clear(){underFire=presentThreats(null);presentationAudio.danger?.(false);resetImpacts();finaleArt.clear();strikes.clear();duel=0;pressure=0;pushX=pushY=0;tracks.reset();binds.clear();clearImpacts();city.clear();route.clear();warming=finale=aimId=0;fallen.length=tail.length=0;flash=shake=hurt=focus=walk=act=cut=0;active=null;level=null;captureTime=null;combatDt=0}
function stage(){
 lens.x=camX;lens.y=camY;lens.w=W/z;lens.h=H/z;
 place=scenery.draw(active,t,lens,quality,Districts[1].lamps);
}
function weather(){
 const [tone,fall,side,length]=scenery.weather(place),count=quality?72:32,glowCap=quality?14:8,n=hypot(fall,side),ux=side/n*length,uy=fall/n*length;
 g.save();g.globalCompositeOperation='lighter';g.strokeStyle=tone;g.lineCap='round';
 for(let band=0;band<3;band++){
  g.beginPath();g.globalAlpha=.3+.2*band+.12*sin(t*2+band*2);g.lineWidth=1.1+band*.7;
  for(let i=band;i<count;i+=3){
   const p=flares[i],x=(((p.x*2032+t*side*p.v+sin(t+p.a)*12)%2032)+2032)%2032-1016,y=((p.y*1330+t*fall*p.v)%1330+1330)%1330-665;
   g.moveTo(x,y);g.lineTo(x+ux*(.6+p.s*.4),y+uy*(.6+p.s*.4));
   if(i<glowCap)glow(x,y,5*p.s,tone,.6);
  }
  g.stroke();
 }
 g.restore()
}
function ballistics(run){
 const screen=([x,y])=>project(x,y/K),m=tracks.muzzle();
 return {muzzle:run.weapon===1&&m?screen(m):null,bolts:run.shots.filter(s=>s.lift!=null).map(s=>screen(tracks.project(s)))}
}
function heal(event,amount){
 if(event?.type==='mend')binds.process(event,[]);
 number(active.p,'+'+Math.round(amount),'#57ffab',31,.69);
}
return {load,capture,render,unproject,project,aim,aimBase,aimHit,clear,awaken,heal,heartbeat:()=>{beatAge=0},ballistics,sockets:()=>currentSockets,renderer:ink.renderer};
})();

export { View };
