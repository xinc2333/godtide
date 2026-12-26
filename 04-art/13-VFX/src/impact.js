import { striker } from './strikes.js';
import {glyphImage} from '../../../07-ux/20-UI/src/glyphs.js';
import { budgets,pool } from './pool.js';
import { Engine } from '../../../01-foundation/01-Core/src/engine.js';
import { TideHeart } from './heart.js';

export function trailSurface(canvas){
 const methods=new WeakMap();
 return new Proxy(canvas,{
  get(target,key){
   const value=Reflect.get(target,key,target);
   if(typeof value!=='function')return value;
   if(!methods.has(value))methods.set(value,value.bind(target));
   return methods.get(value);
  },
  set(target,key,value){
   if(key==='fillStyle'&&value==='#fe480b')value='#fe480bc7';
   return Reflect.set(target,key,value,target);
  }
 });
}

function createImpacts(context){
const {sin,cos,atan2,hypot,PI:pi,max,min}=Math,TAU=pi*2;
const {K,rng,g,clamp,glow,flame=glow,polygon,ring,gold,blue,white,scarlet,red,ink,streak,corona,line}=context;
const sparks=pool(520),fx=pool(192);
const limits=()=>budgets[context.settings?.quality]||budgets.high;
function clear(){sparks.clear();fx.clear()}
function prismBeam(start,end,spread,returning){
 const dx=end.x-start.x,dy=end.y-start.y,length=hypot(dx,dy);
 g.save();g.translate(start.x,start.y);g.rotate(atan2(dy,dx));
 g.beginPath();g.moveTo(0,0);g.lineTo(length,0);
 g.strokeStyle='#002238ce';g.lineWidth=returning?16:12;g.stroke();
 g.strokeStyle='#4ef2ff';g.lineWidth=returning?11:8;g.stroke();
 g.strokeStyle='#ffffff';g.lineWidth=returning?5:3;g.stroke();
 if(length>96){
  g.translate(length*(.38+.22*spread),0);
  polygon([-9,-12,12,0,-9,12,-3,0],returning?'#ffda69':'#e8ffff','#003449',2.5);
 }
 g.restore();
}
function prismStrike(origin,mirror,hit,age){
 const progress=clamp(age/.42),spread=context.settings.flashes===false?.45:Math.sqrt(progress);
 const width=28+spread*22,flare=36-9*spread;
 g.save();g.lineJoin='round';
 g.globalAlpha*=clamp((1-progress)*3.2);
 if(origin){
  const dx=hit.x-mirror.x,dy=hit.y-mirror.y,length=max(1,hypot(dx,dy));
  const separation=((origin.y-hit.y)*dx-(origin.x-hit.x)*dy)/length;
  const offset=clamp(1-Math.abs(separation)/54)*(separation<0?-17:17);
  prismBeam(origin,{x:mirror.x-dy*offset/length,y:mirror.y+dx*offset/length},spread,false);
  ring(origin.x,origin.y,10,'#ffb638',5);ring(origin.x,origin.y,6,'#fffce2',7);
 }
 prismBeam(mirror,hit,spread,true);
 g.save();g.translate(mirror.x,mirror.y);
 glow(0,0,62,'#4ef2ff',.95);
 ring(0,0,26,'#074274',7);ring(0,0,26,'#66faff',3);
 polygon([-flare,0,-6,-6,0,-flare,6,-6,flare,0,6,6,0,flare,-6,6],'#ffffff','#ffbf42',3);g.restore();
 g.translate(hit.x,hit.y);
 ring(0,0,width,'#061f38',10);ring(0,0,width,'#4ef2ff',6);ring(0,0,width-6,'#ffda69',3);
 for(let index=0;index<8;index++){
  g.rotate(pi/4);
  const reach=width+11+(index%2?14:25)*(1-spread);
  polygon([width-3,-4,reach,0,width-3,4],'#fffce2','#ffbb43',2);
 }
 ring(0,0,10,'#4ef2ff',5);ring(0,0,5,'#ffffff',8);g.restore();
}
// The bow storm. Falling shafts and their marks share one layout, so every bolt that is
// seen coming down lands where its spark appears, on the tick that deals the damage.
const shafts=13,fallTime=.17;
function landing(x,y,r,index){
 const turn=index*2.39996+x*.037+y*.051,reach=r*.9*Math.sqrt((index+.6)/shafts);
 return [x+cos(turn)*reach,(y+sin(turn)*reach)*K,.2+.05*((index*7)%5)/4];
}
function rainfall(hazard){
 if(hazard.delay<=0||hazard.delay>fallTime)return;
 g.save();g.globalCompositeOperation='lighter';
 for(let index=0;index<shafts;index++){
  const [px,py,lean]=landing(hazard.x,hazard.y,hazard.r,index);
  const height=hazard.delay/fallTime*(760+90*(index%3)),length=150+34*(index%4),w=index%3?2.6:3.8;
  const tx=px+lean*height,ty=py-height,ex=tx+lean*length,ey=ty-length;
  g.globalAlpha=.38;polygon([tx,ty,tx-w*2.6,ty-24,ex,ey,tx+w*2.6,ty-24],'#2aa9ff');
  g.globalAlpha=.95;polygon([tx,ty,tx-w,ty-17,ex,ey,tx+w,ty-17],index%3?'#a8f2ff':'#ffffff');
 }
 g.restore();
}
function enqueue(type,life,x,y,a,r,c,attrs){
 fx.cap(limits().effects);
 const item=fx.take();
 if(!item)return;
 item.delay=0;item.type=type;item.x=x;item.y=y;item.a=a;item.r=r;item.c=c;item.life=item.max=life;
 if(attrs)Object.assign(item,attrs);
}
function impact(e,socket){
 let {type:k,x,y,a=0,r=75,color:c}=e;c=c||gold;
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 y*=K;
 const add=(type,life,attrs)=>enqueue(type,life,x,y,a,r,c,attrs);
 if(e.surface){
  const point=e.surface;
  x=point.x;y=point.y*K-(point.lift??context.active.p.y*K-context.binds.chest[1]);
  a=atan2(point.ny*K,point.nx);
 }
 switch(k){
  case 'shutter':case 'flowCatch':case 'jetSpray':case 'jetHit':
   burst(x,y,12,'#b8ffff',198);break;
  case 'arcDrop':burst(x,y,24,'#ffa44c',346);context.shake=max(context.shake,3.6);break;
  case 'damageBreakdown':
   if(e.absorbed)burst(x,y,e.broken?24:7,blue,e.broken?419:281,a,1.2);
   if(e.broken){
    add('shards',.35,{c:'#7bf5ff',r:92});add('ring',.32,{r:119,c:blue});
    context.shake=max(context.shake,4);
   }
   break;
  case 'gateFinish':{
   const core=context.binds.core;
   if(core){add('release',e.manual?.91:.65,{x:core[0],y:core[1]});burst(...core,34,gold,482)}
   context.shake=4;context.pushX=cos(a)*4;context.pushY=sin(a)*4*K;break;
  }
  case 'windup':context.act=.2;break;
  case 'gleam':add('spark',.21,{y:y-62,a:0,r:72});break;
  case 'shellBreak':
   add('shards',.43,{r:114,c:'#ffcf6e'});add('cross',.18,{c:'#89faff',r:77});
   burst(x,y,28,'#ffc661',486,a,.56);
   context.shake=max(context.shake,6.1);context.focus=max(context.focus,.59);break;
  case 'clash':
   add('clash',.29,{c:gold});add('parry',.34,{c:'#ffb340',r:310});burst(x,y,26,'#ffe0a0',560);
   enqueue('shock',.36,context.active.p.x,context.active.p.y*K,a,150,'#ffb340');
   context.shake=max(context.shake,5.2);context.focus=max(context.focus,.59);break;
  case 'reprise':
   if(e.surface)burst(x,y,30,c,516,a,1.44);
   context.shake=max(context.shake,5.2);context.focus=max(context.focus,.59);break;
  case 'drawReady':
   // The lock is a beat of its own: one bright ring at the weapon, felt before it is read.
   enqueue('spell',.3,socket[2],socket[3],a,96,['#ff9a3c','#6fe6ff','#c79bff'][context.active.weapon]);burst(socket[2],socket[3],14,'#fff1d0',300);break;
  case 'drawCut':burst(socket[2],socket[3],17,c,414,a,.61);context.focus=max(context.focus,.36);break;
  case 'counter':case 'crumple':case 'alloy':context.shake=max(context.shake,3);break;
  case 'glass':if(!e.absorbed)burst(x,y,10,c,253);break;
  case 'slash':case 'heavy':context.act=.21;break;
  case 'molten':add('ring',.31);break;
  case 'thunder':add('bolt',.19,{u:x+31,v:y-366,y:y-27});break;
  case 'winter':case 'starfall':add('tile',.8,{sheet:k==='winter'?1:0});add('flare',.46);context.focus=.7;break;
  case 'armorGate':case 'fury':
   add('flare',.48,{r:158,c:gold});burst(x,y-62,29,gold,316);break;
  case 'shot':{
   context.act=.098;
   const finisher=e.combo===3,kick=finisher?3.6:2.55;
   if(context.settings?.shake!==false){
    context.pushX-=cos(a)*kick;context.pushY-=sin(a)*kick*K;
    context.shake=max(context.shake,finisher?3.2:2.4);
   }
   const portX=socket[2]-38*cos(a),portY=socket[3]-38*sin(a)*K;
   add('casing',.34,{x:portX,y:portY});
   add('muzzle',.1,{x:socket[2],y:socket[3],a:atan2(sin(a)*K,cos(a)),r:finisher?78:58,c:finisher?'#ffb62b':'#22eaff'});
   burst(portX,portY,3,'#ffb62b',164,a+pi*.61,.32);
   burst(socket[2],socket[3],6,finisher?'#ffb62b':'#92faff',326,a,.44,true);break;
  }
  case 'cast':
   context.act=.098;add('spell',.24,{x:socket[2],y:socket[3],r:62,c:'#b98bff'});
   burst(socket[2],socket[3],8,'#d9c2ff',240);break;
  case 'fieldStrike':
   if(e.art==='rain'){
    add('volley',.42,{r:e.r||248,c:'#63e4ff'});
    context.shake=max(context.shake,3.2);context.pressure=max(context.pressure,.3);
   }
   if(e.art?.[0]==='R'){
    add('nova',.46,{r:(e.r||110)*1.02,c:'#a970ff'});burst(x,y-14,20,'#cfaeff',430);
    context.shake=max(context.shake,3.4);context.pressure=max(context.pressure,.4);
   }
   break;
  case 'kill':case 'elite':
   // The body buckles first, then the furnace lets go under it.
   if(e.sluice&&!e.crown){
    const push=e.push??a,armoured=!!e.shellMax,reach=(e.kind===1?84:armoured?56:72)*(e.force||1);
    enqueue('blast',armoured?.98:.86,x+cos(push)*reach,y+sin(push)*reach*K,push,armoured?1.28:e.kind===1?.8:1,'#ff7a1f',{delay:e.kind===1?.17:.27});
    burst(x,y-48,16,'#ffb45a',330,push,.9);
   }
   break;
  case 'ult':{
   const arm=e.arm??context.active.weapon;
   if(arm!==1)add('signature',arm===0?.864:1.12,{sx:e.sx,sy:e.sy,origin:socket.slice(2,4),arm});
   context.act=.27;context.shake=max(context.shake,arm===1?8:14);context.flash=arm===1?.09:.126;
   burst(socket[2],socket[3],arm===0?38:24,c,355);
   context.focus=.81;break
  }
  case 'skill':case 'phase':case 'boss':
   context.act=.22;context.shake=max(context.shake,k==='skill'?6:12);context.flash=k==='skill'?.11:.29;
   if(k==='skill'&&e.arm===0)add('fault',.5,{len:410});
   else if(k!=='skill'||e.arm==null)add('flare',.44,{r:max(r,127)});
   burst(e.arm!=null?socket[2]:x,e.arm!=null?socket[3]:y-19,k==='skill'?30:90,c,544);context.focus=.5;break;
  case 'perfect':
   add('ripple',.62,{r:228,c:'#6fe6ff'});burst(x,y-40,26,'#c9f8ff',470);
   context.pressure=max(context.pressure,.5);context.focus=max(context.focus,.42);break;
  case 'meteor':case 'hail':
   context.shake=max(context.shake,6.7);add('detonate',.61,{ice:k==='hail'});burst(x,y,24,c,350);break;
  case 'fault':
   context.shake=max(context.shake,8.4);add('fault',.66,{len:e.len});break;
  case 'dash':
   burst(x,y-4,9,'#9befff',300,(e.a??a)+pi,.7,true);add('kick',.3,{a:e.a??a,r:64});break;
  case 'hurt':{
   if(!e.surface){y-=74;a+=pi}
   context.hurt=.52;context.shake=max(context.shake,7);
   context.pushX=-1.6*cos(a);context.pushY=-1.6*sin(a)*K;
   add('ring',.25,{r:90,c:red});burst(x,y,16,red,406,a,1.22);break;
  }
  case 'hit':{
   if(!e.surface)y-=e.contactHeight||68;
   const power=!e.plate&&(e.crit||e.heavy||e.ultimate);
   if(e.arm===1&&(e.primary||e.bolt)){
    const heading=e.surface?.angle??e.a??0,dx=cos(heading),dy=sin(heading);
    const travel=e.surface?2*max(0,(e.x-x)*dx+(e.y-e.surface.y)*dy):0;
    const tint=e.plate||power?'#ffb62b':'#22eaff';
    if(context.settings?.shake!==false){
     const kick=power?2.8:1.7;
     context.shake=max(context.shake,power?5:e.plate?2.7:3.15);
     context.pressure=max(context.pressure,power?.68:e.plate?.32:.41);
     if(kick>hypot(context.pushX,context.pushY)){context.pushX=dx*kick;context.pushY=dy*kick*K}
    }
    add('pierce',power?.15:.12,{a:atan2(dy*K,dx),r:power?58:38,c:tint});
    add('slice',power?.17:.12,{a:atan2(dy*K,dx),r:power?92:58,c:tint,plate:true});
    if(!e.plate)chips(x+dx*travel,y+dy*travel*K,power?6:3,heading,power?1.2:.9);
    burst(x,y,5,'#ffc25e',269,heading+pi,1.04,true);
    burst(x+dx*travel,y+dy*travel*K,power?15:11,tint,power?730:627,heading,.5,true);
    break;
   }
   context.shake=max(context.shake,power?5:e.plate?1.2:1.7);
   if(e.primary){
    const impulse=e.ultimate?3.6:e.heavy?2.8:e.crit?2.5:1.4;
    if(impulse>hypot(context.pushX,context.pushY)){context.pushX=cos(a)*impulse;context.pushY=sin(a)*impulse*K}
    context.pressure=max(context.pressure,e.plate?.24:e.heavy?.98:e.crit?.68:.43);
    if(e.plate)c='#ffd47d';
   }
   const tint=e.plate?'#adcfdd':power?'#ffb331':e.arm===1?blue:e.arm===2?'#cc92ff':c;
   if(power)add('cross',.16,{r:e.ultimate?72:56,c:tint});
   if(e.primary){
    side=-side;
    add('slice',power?.2:.15,{a:atan2(sin(a)*K,cos(a))+side*(e.plate?1.2:.82),r:e.plate?52:power?118:82,c:tint,plate:e.plate});
    if(!e.plate)chips(x,y,power?9:5,a,power?1.35:1);
    if(power)enqueue('shock',.34,x,e.y*K,a,e.ultimate?168:128,tint);
   }
   burst(x,y,e.plate?6:power?17:e.primary?7:3,tint,e.plate?247:power?441:298,a,e.surface?.56:1.14);
   break
  }
  case 'chain':add('bolt',.185,{u:e.targetX,v:e.targetY*K-32,y:y-32});break;
  case 'vow':
   add('flare',.77,{r:179});burst(x,y-55,61,gold,399);context.shake=max(context.shake,6);break;
  case 'chip':burst(x,y-38,11,c,184);add('spark',.14,{y:y-36,r:31});break;
  case 'rupture':context.shake=max(context.shake,8);burst(x,y-31,72,c,421);add('detonate',.53,{ice:e.kind!==1});add('ring',.459);break;
  case 'shrine':case 'level':case 'win':add('flare',.79,{r:215});burst(x,y,55,gold,332);break;
  case 'death':
   context.hurt=.7;context.shake=max(context.shake,8);
   add('ring',.42,{r:245,c:red});add('ring',.26,{r:143,c:'#ffc7a6'});
   burst(x,y-71,38,red,482);break;
  case 'boom':case 'slam':
   // The machines crack the deck themselves, in their own paint.
   if(k==='slam'){const by=striker(context.active,e);if(by?.paint){if(!by.afar)break;c=by.paint.main}}
   context.shake=max(context.shake,5);burst(x,y,18,c,269);add('ring',.415);break;
  case 'spawn':burst(x,y,9,gold,127,-pi/2,.84);break
 }
}
function awaken(index,rank){
 const tint=Engine.data.builds[index].color;
 if(context.settings?.cinematics)context.focus=rank===9?1.6:.93;
 enqueue('awaken',.884,0,0,index,rank===9?175:rank===6?129:108,tint,{rank});
}
function effects(dt,p){
 fx.cap(limits().effects);
 for(let index=fx.count-1;index>=0;index--){
  const o=fx.items[index];
  if(o.delay>0){
   if((o.delay-=dt)>0)continue;
   if(o.type==='blast')ignite(o);
  }
  if((o.life-=dt)<=0){fx.erase(index);continue}
  let {x,y,c,a,r,type}=o,u=1-o.life/o.max,k=1-u;
  g.save();g.globalAlpha=clamp(k*2.5);
  if(type==='signature')context.signs.draw(o,u,context.t,context.quality);
  else if(type==='tile'){
   context.disasters.tile(o.sheet,u,x,y-34,170)
  }else if(type==='awaken'){
   const chest=context.binds.chest,fade=sin(pi*u),radius=r*(.48+.56*fade);
   const badge=glyphImage('school-'+a,168,c);if(badge.complete){g.globalAlpha=.8*fade;g.drawImage(badge,chest[0]-42,chest[1]-42,84,84)}
   g.globalAlpha=.86*fade;ring(p.x,p.y*K,radius,c,2.1,radius*K);
   for(let index=0;index<o.rank;index++){
    const angle=TAU*index/o.rank+u*1.47;
    ring(p.x,p.y*K,radius*.89,c,3,radius*K*.89,angle,angle+.35);
    const tx=p.x+cos(angle)*radius,ty=p.y*K+sin(angle)*radius*K;
    line(tx,ty,tx,ty-54*fade,c,2);line(tx,ty,tx,ty-23*fade,white,2);
   }
  }
  else if(type==='detonate')context.disasters.detonate(x,y,r,u,o.ice,context.quality);
  else if(type==='fault')context.disasters.fracture(x,y,a,o.len,u,context.quality);
  else if(type==='clash'){
   const radius=34+53*(1-k*k),soft=context.settings?.flashes===false;
   g.translate(x,y);g.rotate(a);g.globalAlpha*=soft?.57:.91;
   ring(0,0,radius,'#ff982b',6);ring(0,0,radius+1,white,2.5);
   for(let ray=0;ray<8;ray++){
    g.rotate(pi/4);
    const end=radius+5+(ray%2?13:32)*k;
    polygon([radius,-3,end,0,radius,3],white,c,1.5);
   }
  }else if(type==='casing'){
   g.translate(x-(sin(a)*52+cos(a)*16)*u,y+(cos(a)*36-78)*u+111*u*u);
   g.rotate(a+u*13);g.lineCap='butt';
   line(-4,0,4,0,'#071925',4.4);line(-3.5,0,3.5,0,'#ff9d27',2.7);line(-3,-.65,2,-.65,'#fff7c0',1);
  }else if(type==='pierce'){
   const span=r*(.58+.42*k);
   g.translate(x,y);g.rotate(a);
   g.globalAlpha*=context.settings?.flashes===false?.35:k;
   const cross=[-span*.62,0,-2,-2,0,-span*.75,2,-2,span,0,2,2,0,span*.75,-2,2];
   g.lineJoin='round';polygon(cross,null,'#071925',3.7);polygon(cross,'#ffffff',c,1.6);
   line(2,0,span*1.48,0,'#ffffff',1.2);
  }else if(type==='cross'){
   const span=r*(.45+.55*k);
   g.translate(x,y);g.rotate(a+.36);
   g.globalAlpha=context.settings?.flashes===false?.28*sin(pi*u):clamp(2*k);
   polygon([-span,0,-7,-5,0,-span*.74,5,-6,span,0,6,5,0,span*.74,-5,6],white,c,2.5);
  }else if(type==='shards'){
   g.translate(x,y+54*u*u);g.rotate(a);
   for(let shard=0;shard<9;shard++){
    const offset=(shard-4)*.51,distance=(1-k*k)*r*(1+(shard%3)*.26);
    g.save();g.rotate(offset);g.translate(distance,0);g.rotate(shard+u*5);
    polygon([-7,-6,13,-3,4,6,-6,4],shard%2?c:'#344a59',white,1.7);g.restore();
   }
  }
  else if(type==='muzzle'){
   const flash=k*k,soft=context.settings?.flashes===false?.4:1;
   g.translate(x,y);g.rotate(a);g.globalCompositeOperation='lighter';
   flame(r*.2,0,r*1.05,c,.8*flash*soft,r*.62);
   g.globalAlpha=soft*min(1,k*1.6);
   polygon([-6,0,r*.14,-7*k,r*(1.05+.4*u),0,r*.14,7*k],c);polygon([-3,0,r*.1,-3*k,r*.8,0,r*.1,3*k],'#ffffff');
   for(const s of [-1,1]){polygon([0,0,r*.1,s*3,-r*.05,s*r*.52*k,-r*.06,s*2],c);polygon([4,0,r*.26,s*r*.3*k,r*.14,0],'#ffffff')}
  }else if(type==='spell'){
   g.translate(x,y);g.globalCompositeOperation='lighter';
   flame(0,0,r*(1-.3*u),c,.8*k);flame(0,0,r*.3,'#e9fbff',.95*k);
   ring(0,0,r*(.22+.6*u),'#7ff5ff',3.4*k);ring(0,0,r*(.3+.74*u),c,2.2*k,r*(.3+.74*u)*.42,u*2);
  }else if(type==='nova'){
   const open=1-k*k*k,radius=r*(.35+.65*open),core=max(0,1-u*4);
   g.translate(x,y);g.globalCompositeOperation='lighter';
   flame(0,0,radius*1.15,c,.6*k,radius*.8);flame(0,-26,46*core+18*k,'#e8fbff',.9*core+.3*k,96*core+40*k);
   ring(0,0,radius,c,9*k*k+1,radius*K);ring(0,0,radius*.97,'#f2e6ff',2.4*k+.5,radius*K*.97);
   for(let ray=0;ray<14;ray++){
    const turn=ray*TAU/14+o.a+.13*sin(ray*7),inner=radius*(.34+.42*open),outer=radius*(.86+.2*((ray*5)%3)/2),w=3.6*k;
    const ux=cos(turn),uy=sin(turn)*K;
    g.globalAlpha=k*(.45+.4*(ray%2));
    polygon([ux*inner-uy*w,uy*inner+ux*w,ux*outer,uy*outer,ux*inner+uy*w,uy*inner-ux*w],ray%3?c:'#8ff6ff');
   }
  }else if(type==='blast'){
   const size=o.r,calm=context.underFire?.55:1,soft=context.settings?.flashes===false?.5:1,open=1-(1-min(1,u*2.6))**3;
   g.translate(x,y);
   // Scorch and shock hug the deck; fire and smoke lift away from it.
   g.globalAlpha=.5*k*calm;flame(0,0,84*size,'#05070b',.8,84*size*K,'source-over');
   g.globalAlpha=calm*max(0,1-u*2.4);g.globalCompositeOperation='lighter';
   ring(0,0,46+158*size*open,'#ff9a3c',1+13*k*k*k,(46+158*size*open)*K);ring(0,0,44+156*size*open,'#fff0cf',2.4*k,(44+156*size*open)*K);
   g.globalCompositeOperation='source-over';
   if(context.quality)for(let puff=0;puff<7;puff++){
    const turn=puff*2.4+o.a,far=(20+36*((puff*3)%5)/4)*size*open,rise=(26+60*u)*(.7+.12*puff);
    g.globalAlpha=calm*.62*min(1,u*7)*k**1.3;
    flame(cos(turn)*far,sin(turn)*far*.5-rise,(30+30*u+4*puff)*size,puff%2?'#1c222b':'#2a2527',.8,undefined,'source-over');
   }
   g.globalAlpha=calm*soft;g.globalCompositeOperation='lighter';
   const fire=max(0,1-u*1.75),flash=max(0,1-u*7);
   if(flash){flame(0,-46,210*size,'#ff9a3c',.9*flash);flame(0,-46,84*size,'#fff3d6',flash)}
   if(fire)for(let lobe=0;lobe<6;lobe++){
    const turn=lobe*1.047+o.a,far=(12+44*open)*size*(.7+.3*(lobe%2)),heat=fire-.12*(lobe%3);
    if(heat<=0)continue;
    flame(cos(turn)*far,sin(turn)*far*.62-40-34*u,(66-13*(lobe%3))*size*(.55+.6*open),heat>.7?'#ffdf9c':heat>.38?'#ff7d1c':'#c2310e',.35+.65*heat);
   }
   if(u<.3)for(let ray=0;ray<11;ray++){
    const turn=ray*.571+o.a*2,fade=1-u/.3,inner=30*size*open,outer=(70+74*((ray*7)%5)/4)*size*open+18,ux=cos(turn),uy=sin(turn)*.72;
    g.globalAlpha=calm*soft*fade;
    polygon([ux*inner-uy*3,uy*inner-42+ux*3,ux*outer,uy*outer-42,ux*inner+uy*3,uy*inner-42-ux*3],ray%3?'#ffb04a':'#fff6e0');
   }
  }
  else if(type==='volley'){
   // Where each bolt went in: a spark, a splash on the plates, a shaft that cools.
   const soft=context.settings?.flashes===false?.45:1;
   flame(x,y,r*.95,'#1fa9e8',.5*k*k*soft,r*.62);
   g.globalCompositeOperation='lighter';
   for(let index=0;index<shafts;index++){
    const [px,py,lean]=landing(x,y/K,r,index),shaft=54*k+10;
    g.globalAlpha=k;polygon([px-2.2*k,py,px+lean*shaft,py-shaft,px+2.2*k,py],index%3?'#7fe9ff':'#ffffff');
    if(u<.5){
     const open=u*2,fade=1-open,size=9+25*open;
     ring(px,py,size,'#bdf6ff',2.6*fade,size*K);
     g.globalAlpha=fade*soft;polygon([px-17*fade,py,px,py-3.4*fade,px+17*fade,py,px,py+3.4*fade],'#ffffff');
    }
   }
  }
  else if(type==='ripple'){
   // A cold breath across the whole deck, then one ring leaving the courier's feet.
   const soft=context.settings?.flashes===false?.3:1,open=1-k**3,radius=r*(.2+.8*open);
   flame(x,y-30,720,'#0d6fb0',.55*k*k*soft);
   g.translate(x,y);g.scale(1,K);g.globalCompositeOperation='lighter';
   g.globalAlpha=k*k;ring(0,0,radius,c,16*k*k+1);ring(0,0,radius*.985,'#f1feff',3*k+.5);
   g.globalAlpha=.7*k;ring(0,0,radius*.62,c,2.4*k);
   for(let tick=0;tick<24;tick++){
    const turn=tick*TAU/24+u*.5,long=tick%6===0;
    line(cos(turn)*radius*(long?.74:.86),sin(turn)*radius*(long?.74:.86),cos(turn)*radius*.94,sin(turn)*radius*.94,long?'#ffffff':c,long?3.4*k:1.7*k);
   }
  }else if(type==='parry'){
   const soft=context.settings?.flashes===false?.35:1,span=r*(.5+.7*(1-k*k*k)),thin=k*k;
   flame(x,y,r*.75,c,.95*thin*soft);flame(x,y,r*.22,'#fffaf0',thin*soft);
   g.translate(x,y);g.rotate(.42);g.globalCompositeOperation='lighter';g.globalAlpha=soft;
   for(let arm=0;arm<4;arm++){
    const reach=span*(arm%2?.55:1.05),w=(arm%2?7:12)*thin;
    polygon([0,-w,reach,0,0,w],c);polygon([0,-w*.4,reach*.86,0,0,w*.4],'#fffdf5');g.rotate(pi/2);
   }
  }
  else if(type==='slice'){
   // The cut itself: one lens of light along the edge, longer than the target is
   // wide for two frames, then only its bright spine.
   const soft=context.settings?.flashes===false?.45:1,open=min(1,u*5),thin=(1-u)**1.8,span=r*(.55+.6*open+.25*u);
   g.translate(x,y);g.rotate(a);g.globalCompositeOperation='lighter';
   flame(0,0,r*(o.plate?.9:1.15),c,.72*thin*soft);
   g.globalAlpha=.8*thin*soft;polygon([-span,0,-span*.2,-9*thin,span*1.08,0,-span*.2,9*thin],c);
   g.globalAlpha=soft;polygon([-span*.9,0,-span*.12,-3.6*thin,span,0,-span*.12,3.6*thin],'#fffdf4');
   if(!o.plate){g.rotate(1.35);g.globalAlpha=.7*thin*soft;polygon([-span*.34,0,0,-2.4*thin,span*.38,0,0,2.4*thin],'#fffdf4')}
  }else if(type==='chip'){
   const time=u*o.max;
   g.translate(x+o.vx*time,y+o.vy*time+620*time*time);g.rotate(o.spin*time*9+a);
   g.globalAlpha=min(1,k*3);
   const s=o.size;polygon([-s,-s*.5,s*.9,-s*.25,s*.35,s*.7],o.hot&&u<.55?'#ff9a3c':'#54697a','#0b1622',1);
  }else if(type==='shock'||type==='kick'){
   const grow=1-k*k*k,radius=max(1,r*(.25+.75*grow)),low=type==='kick';
   g.translate(x,y);g.scale(1,K);g.globalCompositeOperation='lighter';
   g.globalAlpha=(low?.55:.5)*k*k;ring(0,0,radius,c,low?5*k+1:15*k*k+1);
   g.globalAlpha=k*k;ring(0,0,radius*1.01,low?'#dffbff':'#fff1d2',2.2*k+.4);
   if(!low)for(let ray=0;ray<9;ray++){
    const turn=ray*TAU/9+a,inner=radius*(.72+.1*(ray%3)),outer=radius*(1.04+.12*(ray%2));
    line(cos(turn)*inner,sin(turn)*inner,cos(turn)*outer,sin(turn)*outer,'#ffd79a',1.8*k);
   }
  }
  else if(type==='spark'){
   glow(x,y,r*1.06,c,.42);streak(x,y,r*1.33,a,c,.74,2);streak(x,y,r*.64,a+1.56,white,.62,1.3)
  }else if(type==='bolt')bolt(x,y,o.u,o.v,c);
  else if(type==='flare'||type==='ring'){
   const radius=max(1,r*(1-k*k*k));
   g.globalAlpha=clamp(k*1.48);ring(x,y,radius,c,1+k*4,radius*K);
   glow(x,y,radius*1.38,c,k*(type==='ring'?.17:.49),radius*.86);
   if(type==='flare'){
    corona(x,y,radius*.85,c,u*1.3,K,36);
    glow(x,y-182,97*k,c,.7*k,423);glow(x,y-104,21*k,white,.62*k,374);
    streak(x,y-37,452*k,0,gold,.87,4);
    for(let j=0;j<8;j++){let l=TAU*j/8;glow(x+cos(l)*radius*.8,y+sin(l)*radius*.8*K-76,21*k,c,.88,196)}
   }
  }else if(type==='release'){
   g.globalCompositeOperation='lighter';
   const a=sin(pi*clamp(u*1.28)),nth=context.quality?36:15;
   glow(x,y-238,74*a,c,.98,611);glow(x,y-236,22*a,white,.91,607);
   for(let j=0;j<nth;j++){
    let q=(u*1.46+j*.341)%1;
    let x1=x+cos(j*8.24+3*u)*136*(1-.78*q),y1=y-33-q*q*692;
    glow(x1,y1,10*(1-q),j%3?c:white,.75,38*(1-q))
   }
   corona(x,y-16,38+331*u,c,1.6*u,K,48);
   TideHeart.flight(g,o,u,context.binds.chest,glow,streak,ring,context.quality)
  }
  g.restore()
 }
}
let side=1;
function ignite(o){
 const size=o.r;
 burst(o.x,o.y-42,Math.round(30*size),'#ff9a3c',560*size);
 chips(o.x,o.y-46,Math.round(12*size),-pi*.5,1.25);chips(o.x,o.y-40,6,o.a,1.1);
 context.shake=max(context.shake,4.6*size);context.pressure=max(context.pressure,.46*size);
}
// Plate fragments. Dark steel with a hot edge, so they read against both floor and fire.
function chips(x,y,n,heading,power){
 for(let index=0;index<n*limits().effects/192;index++){
  const angle=heading+rng(-.85,.85),speed=rng(120,390)*power;
  enqueue('chip',rng(.3,.58),x,y,rng(0,TAU),0,white,{vx:cos(angle)*speed,vy:sin(angle)*speed*K-rng(90,260),spin:rng(-2,2),size:rng(2.6,6.2),hot:index%2===0});
 }
}
function burst(x,y,n,c=gold,p=280,dir=0,cone=pi,directed=false){
 const limit=limits().sparks;sparks.cap(limit);
 for(let index=0;index<n*limit/520&&sparks.count<limit;index++){
  const angle=dir+rng(-cone,cone),speed=rng(directed?.55:.12,1.32)*p,particle=sparks.take();
  particle.x=x;particle.y=y;particle.vx=cos(angle)*speed;
  particle.vy=directed?sin(angle)*speed*K:sin(angle)*speed*.6-rng(20,128);
  particle.c=index%4?c:white;particle.life=particle.max=directed?rng(.1,.23):rng(.13,.55);particle.size=rng(.72,directed?1.8:2.5);
 }
}
function particlePass(dt,underFire=false){
 sparks.cap(limits().sparks);
 g.save();g.globalCompositeOperation='lighter';g.lineCap='butt';
 for(let index=sparks.count-1;index>=0;index--){
  const p=sparks.items[index];p.life-=dt;if(p.life<=0){sparks.erase(index);continue}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=456*dt;
  g.globalAlpha=min(1,p.life*5)*(underFire?.48:1);line(p.x,p.y,p.x-p.vx*.029,p.y-p.vy*.029,p.c,p.size);
  if(!underFire&&p.size>1.88)glow(p.x,p.y,7*p.size,p.c,.35,4*p.size)
 }g.restore()
}
function bolt(x,y,u,v,c){
 g.save();g.globalCompositeOperation='lighter';
 const n=max(3,Math.ceil(hypot(x-u,y-v)/19)),q=[[x,y]];
 for(let i=1;i<n;i++)q.push([x+(u-x)*i/n+rng(-10,10),y+(v-y)*i/n+rng(-10,10)]);q.push([u,v]);
 g.beginPath();g.moveTo(x,y);for(let i=1;i<q.length;i++)g.lineTo(...q[i]);
 for(let [w,col] of [[12,c+'43'],[5,c+'96'],[2,white]]){g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 glow(u,v,48,c);g.restore()
}
return {impact,prismStrike,awaken,effects,rainfall,burst,particlePass,bolt,clear,sparks,fx}
}

export { createImpacts };
