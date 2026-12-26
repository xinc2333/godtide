import { PI, angle, at, atan2, bound, cos, cyan, dist, event, gold, hypot, max, min, mint, move, red, round, violet } from '../../../01-foundation/01-Core/src/primitives.js';
import { charge, hit, hurt, nova, perish, shield } from './damage.js';
import { contains, field, fireBolt, shoot, target } from './projectiles.js';
import { Tune, Extended, Strike } from '../../06-Balance/src/balance.js';
import { Enc } from '../../../01-foundation/01-Core/src/systems.js';
import { Tides } from '../../05-Progression/src/tides.js';
import { Boons } from '../../05-Progression/src/rogue-boons.js';
import { specialMods } from '../../05-Progression/src/run.js';
import { play, point } from './sequence.js';
import { contact, slideMove } from './contact.js';
import { finalStage } from '../../../03-world/08-Level/src/progress.js';
import { blocked } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { attackBranch, attachBolt, chargeBranch, counterBranch, executeBranch, skillBranch } from './branches.js';

function shatter(r,o,count,force=false,surface=null){
 if(!o?.shell||o.dead)return;
 if(r.fight)surface??=contact(o,r.p);
 o.shell=max(0,o.shell-count);
 if(o.shell>0){event(r,'chip',o,{r:56},gold);if(!force)return}
 o.stun=o.shell?.74:1.68;o.open=o.shell?.64:2.24;o.exposed=o.open;
 o.poiseMax=184;o.stagger=0;o.staggerWait=o.open;o.wind=o.attack=o.rush=0;
 r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done);
 event(r,o.shell?'crumple':'shellBreak',o,{r:135,id:o.id},gold);
 if(surface)r.events.at(-1).surface=surface;
 if(!o.shell){charge(r,10);r.tide.breaks++;if(r.fight)r.fight.broken={id:o.id,frame:r.fight.frame}}
}
function clashTarget(r,limit){
 let next=null;
 for(const h of r.hazards){
  if(!h.hostile||h.done||!h.source||!h.gold||h.delay>limit||h.delay<=0||!contains(h,r.p))continue;
  const o=r.enemies.find(x=>x.id===h.source);
  if(!o||o.dead||o.freeze||o.stun||r.levelState?.id&&blocked(r.levelState,o,r.p))continue;
  if(!next||next.h.delay>h.delay)next={o,h}
 }
 return next
}
function riposte(r,p,o,parry){
 const a=angle(p,o),w=r.weapon,sx=p.x,sy=p.y;
 p.clash=p.reprise=p.holdTime=p.drawReady=0;p.rushStrike=false;p.inv=max(p.inv,.46);
 p.attack=p.attackTime=.38;p.strike=a;p.recovery=.23;p.action='special';p.combo=3;p.pose=parry?'guard':'counter';
 if(r.fight){counterBranch(r,o,parry);r.fight.damageType=parry?'parry':'follow'}
 if(w===0)move(p,a,max(0,min(340,dist(p,o)-72)));
 if(parry){p.cd=0;charge(r,17);r.parries++;r.meta.totalParries++;p.reprise=1.45;p.marked=o.id}
 else{p.cd=max(0,p.cd-1.5);charge(r,8)}
 shatter(r,o,parry?2:1,true);
 if(!o.boss&&!o.lord&&!o.seal){
  o.stun=max(o.stun,.98);o.wind=o.rush=0;
  r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done)
 }
 event(r,parry?'clash':'reprise',o,{a,sx,sy,r:183},parry?gold:cyan);
 if(r.fight)Object.assign(r.events.at(-1),{id:o.id,surface:contact(o,p)});
 nova(r,o,179,parry?153:222,parry?gold:cyan,.54,0,true)
 if(r.fight)r.fight.damageType=null;
}
const ringRadius=214;
function chargeLane(run,heading){
 const bolt=run.weapon===1;
 return {...run.p,a:heading,shape:'line',r:bolt?68:119,len:bolt?(run.fight?1950:917):322};
}
function drawAttack(r,q,a){
 const p=r.p,w=r.weapon,c=[cyan,gold,violet][w];
 const chargeCost=r.fight?0:Strike.chargeCost;
 p.ult-=chargeCost;p.holdTime=p.drawReady=0;p.action='special';p.pose='release';p.combo=3;p.strike=a;
 p.rushStrike=false;p.attack=p.attackTime=.39;p.recovery=.28;p.poise=.27;
 const lane=chargeLane(r,a),inside=o=>w===2?dist(q,o)<=ringRadius+o.r:contains(lane,o);
 if(r.fight){
  const id=chargeBranch(r,q,a,inside);
  p.pending={kind:'charge',ticks:6,q,a,id};return;
 }
 resolveCharge(r,q,a,inside,c,lane)
}
function resolveCharge(r,q,a,inside,c,lane){
 const p=r.p,w=r.weapon;
 if(w===1&&r.fight){p.boltReleasedAt=r.time;p.boltImpulse=1.48}
 event(r,'drawCut',w===2?q:p,{a,arm:w,r:w===2?ringRadius:lane.len},c);
 Enc.smash(r,inside,216);
 for(const o of r.enemies)if(!o.dead&&!o.bound&&o.spawn<=.23&&inside(o)){
  shatter(r,o,1,true);
  hit(r,o,Strike.chargeDamage[w],c,true)
 }
 if(w===2&&p.motion?.id!==60)r.orders.push({team:'hero',type:'gravity',x:q.x,y:q.y,t:.96});
 if(w===0)move(p,a,83)
}
// Impact is resolved on the contact key. A dodge or skill before that key cancels the attack.
function bladeContact(r,p,a){
 const heavy=p.combo===3,radius=heavy?186:156,g=r.runes;
 if(!r.practice||r.trial)move(p,a,(heavy?18:12)*(p.rushStrike?2:1));
 if(p.rushStrike)event(r,'rushStrike',p,{a,r:radius},cyan);
 if(heavy&&g[0])for(let j=0;j<g[0];j++)shoot(r,p,a+(j-(g[0]-1)/2)*.341,624,32,Tune.runeHit[0],false,gold,'wave',15);
 event(r,heavy?'heavy':'slash',p,{a,r:radius},heavy?'#ff8730':gold);
 if(r.rogue)Boons.swing(r,a);
 const inArc=v=>dist(v,p)<=radius+v.r&&(heavy||cos(angle(p,v)-a)>.137);
 Enc.smash(r,inArc,heavy?172:92);
 for(const o of r.enemies)if(inArc(o)){
  if(heavy&&o.spawn<=.23&&!o.bound)p.poise=.76;
  hit(r,o,Strike.strike[p.combo-1]*(p.rushStrike?1.45:1))
 }
}
function vulnerable(r){
 if(finalStage(r))return r.enemies.find(o=>o.crown&&(!r.levelState?.id||o.phase===2)&&!o.dead&&!o.shell&&o.hp>0&&o.hp<=Strike.execute*o.max&&dist(o,r.p)<=Strike.executeDistance)
}
function controls(r,s,dt){
 const p=r.p,b=r.b,g=r.runes,wasDashing=p.dashing>0;
 for(const k of ['cd','dash','attack','inv','reset','recovery','dashing'])p[k]=max(0,p[k]-dt);
 if(p.poise>0)p.poise=max(0,p.poise-dt);
 if(p.flinch>0)p.flinch=max(0,p.flinch-dt);
 let q=bound({x:s.ax??p.x,y:s.ay??p.y}),a=p.a=angle(p,q),w=r.weapon;
 const state=r.fight;
 const live=state&&r.mode==='extended'&&s.liveIntent===true;
 const movePlayer=live&&r.levelState?.id?(actor,heading,distance)=>{
  const delta={x:cos(heading)*distance,y:Math.sin(heading)*distance};
  const end=slideMove(actor,delta,actor.r,r.levelState,r.props,actor.dashing>0);
  actor.x=end.x;actor.y=end.y;
  for(const normal of end.normals){
   const inward=Math.min(0,(actor.vx||0)*normal.x+(actor.vy||0)*normal.y);
   actor.vx-=inward*normal.x;actor.vy-=inward*normal.y;
  }
 }:move;
 const liveMatch=live&&s.special&&clashTarget(r,Strike.parry);
 const held=!!s.held&&(!r.practice||r.trial);
 const carryCharge=live&&held&&p.drawReady&&s.dash&&p.dash<=0&&!wasDashing;
 if(live&&(s.dash&&p.dash<=0||s.ult&&p.ult>=100||s.special&&(liveMatch||vulnerable(r)||p.cd<=0||p.reprise>dt||state.push))){
  p.pending=null;p.edge=0;
  if(!carryCharge){state.hold=0;p.holdTime=p.drawReady=0}
 }
 const pending=state&&p.pending&&!--p.pending.ticks?p.pending:null;
 if(pending){p.pending=null;q=pending.q;a=pending.a}
 let d=hypot(s.x||0,s.y||0),heading=d?atan2(s.y||0,s.x||0):a;
 const chargeCost=r.fight?0:Strike.chargeCost;
 const defer=live&&!held&&p.drawReady&&(s.healed||p.dashing>0&&!s.dash&&!s.special&&!s.ult);
 const release=!defer&&!held&&p.drawReady&&p.ult>=chargeCost&&!s.special&&!s.dash&&!s.ult;
 if(p.reprise>0&&!r.enemies.some(x=>!x.dead&&!x.bound&&x.spawn<=.23&&dist(p,x)<600))p.reprise=0;
 p.reprise=max(0,(p.reprise||0)-dt);
 const chargeTime=state?Extended.chargeTime:Strike.chargeTime;
 const holdLimit=state?Extended.chargeFullFrames/60:chargeTime+.02;
 const charging=held&&(!s.dash||carryCharge)&&!s.ult&&!s.special;
 if(!defer)p.holdTime=charging?min(holdLimit,(p.holdTime||0)+dt):0;
 p.drawReady=+(p.holdTime>=chargeTime&&p.ult>=chargeCost);
 if(state){
  state.hold=charging?min(Extended.chargeFullFrames,state.hold+1):release||defer?state.hold:0;
  p.slow=!!(held&&p.holdTime>Extended.chargeSlowTime&&r.enemies.some(enemy=>!enemy.dead&&dist(enemy,p)<(w===2?ringRadius+p.r+enemy.r:180)));
  if(p.drawReady&&p.motion.id!==22+18*w&&(!live||!s.dash&&!p.dashing)){
   play(p,22+18*w,64,0,true);
   if(!live||!wasDashing)event(r,'drawReady',p,live&&w===1?{arm:w}:undefined)
  }
 }
 const match=liveMatch||clashTarget(r,Strike.parry);
 if(match&&!p.clash)event(r,'gleam',match.o,{id:match.o.id},gold);
 p.clash=match?match.h.delay:0;
 const final=s.special&&!match&&!s.dash&&!s.ult&&vulnerable(r);
 if(final){
  if(state)executeBranch(r,final);
  p.strike=angle(p,final);p.attack=p.recovery=p.edge=p.dashing=0;
  final.judged=true;final.hp=0;perish(r,final);return
 }
 if(s.dash||release||s.ult&&p.ult>=100||s.special&&(match||p.reprise||p.cd<=0||state?.push))p.edge=0;
 if(s.special&&!s.dash&&!s.ult&&match){
  riposte(r,p,match.o,true);return
 }
 if(s.special&&!s.dash&&!s.ult&&(p.reprise>0||state?.push)){
  const src=r.enemies.find(o=>o.id===p.marked&&!o.dead&&dist(p,o)<=585)||target(r);
  if(src&&!src.dead&&dist(p,src)<600&&src.spawn<=.23&&!src.bound){riposte(r,p,src,false);return}
 }
 if(s.dash&&p.dash<=0){
  if(state){
   state.dodge={...point(p),frame:state.frame,side:state.direction==='side'};
   play(p,state.direction==='back'?12:state.direction==='side'?13:11,10,4);
  }
  p.dashAge=0;p.attack=0;p.dashing=.158;p.evaded=false;p.dashAngle=heading;p.dash=p.dashMax;p.inv=max(.28,p.inv);p.recovery=0;
  const incoming=clashTarget(r,Strike.dodge);
  if(incoming)hurt(r,0,incoming.h);
  event(r,'dash',p,{r:162,a:heading},cyan);
  if(r.rogue)Boons.dash(r,heading);
  if(w===2&&g[2])field(r,p,193,117*g[2],violet,.51,true,0,state?'R08':'');
  if(b[6])nova(r,p,167,b[6],cyan,0,1.55);
  if(r.sets[4]>=3)shield(r,r.mode==='extended'?Extended.resonance.dashShield:5);
  if(b[21])for(let k=0;k<8;k++)shoot(r,p,a+k*PI/4,571,9,b[21],false,mint,'star',3)
 }
 p.moving=!!d;p.stride=heading;
 if(p.dashing>0){Tides.dash(p,dt,movePlayer);return}
 p.rushWindow=wasDashing?.2:max(0,(p.rushWindow||0)-dt);
 if(wasDashing&&r.rogue)Boons.land(r);
 if(wasDashing&&w===0&&g[2]){
  nova(r,p,177,84*g[2],red);event(r,'heavy',p,{a:p.dashAngle,r:177},red)
 }
 Tides.travel(r,s,dt,d,heading,movePlayer,event);
 if(pending?.kind==='charge'){
  const lane=chargeLane(r,a);
  state.damageType='charge';
  resolveCharge(r,q,a,enemy=>w===2?dist(q,enemy)<=ringRadius+enemy.r:contains(lane,enemy),[cyan,gold,violet][w],lane);
  state.damageType=null;return;
 }
 if(release){drawAttack(r,q,a);return}
 if(pending?.kind==='ult'||s.ult&&p.ult>=100){
  p.rushStrike=false;
  const sx=p.x,sy=p.y;
  if(!pending){
   p.ult=0;p.pose=null;p.action='ult';p.attack=p.attackTime=.55;p.strike=a;p.inv=max(1,p.inv);p.recovery=.27;
   if(state){play(p,31+18*w,33,9);p.pending={kind:'ult',ticks:9,q,a};return}
  }
  if(state)state.damageType='ult';
  if(w===0){p.x=q.x;p.y=q.y;nova(r,p,287,Strike.ultimate[0],gold,1,0,true)}
  if(w===1)for(let j=0;j<9;j++)field(r,at(q,j*2.4,37),248,Strike.ultimate[1],cyan,.14+.176*j,false,0,'rain');
  if(w===2)nova(r,p,2090,Strike.ultimate[2],violet,1.4,0,true);
  if(state)state.damageType=null;
  if(r.rogue)Boons.ultimate(r);
  event(r,'ult',w===1?q:p,{a,r:294,sx,sy,arm:w},[gold,cyan,violet][w]);return
 }
 if(pending?.kind==='skill'||s.special&&p.cd<=0){
  p.rushStrike=false;
  if(!pending){
   p.cd=p.cdMax;p.pose=null;p.action='special';p.attack=p.attackTime=.33;p.strike=a;p.recovery=.21;
   if(state){
    if(skillBranch(r,q,a))return;
    p.pending={kind:'skill',ticks:5,q,a};return;
   }
  }
  if(w===0){
   const h={x:p.x,y:p.y,a,len:410,shape:'line',r:83,life:.32,total:0,delay:0,hostile:false,color:gold,done:true};r.hazards.push(h);
   Enc.smash(r,v=>contains(h,v),Strike.special[0]);
   for(const o of r.enemies)if(contains(h,o)){o.stun=o.boss||o.shell?0:o.lord?.29:1.05;hit(r,o,Strike.special[0])}
   if(g[1])for(let j=0;j<g[1]+1;j++)field(r,at(p,a,94+j*93),139,Tune.runeHit[1],gold,.182+.124*j,true,.42,state?'S07':'')
  }
  if(w===1){
   if(state){p.boltReleasedAt=r.time;p.boltImpulse=1.34}
   const mark=g[1]&&r.enemies.filter(e=>!e.bound&&!e.dead).sort((x,y)=>dist(x,q)-dist(y,q))[0];
   for(let j=-5;j<=5;j++){
    fireBolt(r,a+j*.108,state?1850:931,9,Strike.special[1]);
    if(state)r.shots.at(-1).fan=true;
    if(mark&&Math.abs(j)<=[-1,1,3,5][g[1]]){let s=r.shots.at(-1);s.track=mark.id;s.guided=true}
   }
  }
  if(w===2){
   if(state){state.well=++state.serial;state.wellAge=0;r.orders=r.orders.filter(order=>!order.fieldId)}
   for(let k=0;k<8;k++){
    field(r,q,192,Strike.special[2]*(r.rogue?Boons.well(r):1),violet,.075+.285*k,false,0,'sink');
    if(state)r.hazards.at(-1).wellId=state.well;
   }
   r.orders.push({team:'hero',type:'gravity',x:q.x,y:q.y,t:2.31});
   if(state)r.orders.at(-1).fieldId=state.well;
   if(g[1])field(r,q,261,244*g[1],violet,2.32,true,1.24,state?'R07':'')}
  event(r,'skill',w===2?q:p,{a,r:w===2?193:127,arm:w,sx:p.x,sy:p.y},[gold,cyan,violet][w]);specialMods(r,q);return
 }
 if(p.edge>0&&!--p.edge){
  if(state){state.contacts=0;state.contactId=state.bladeId}
  bladeContact(r,p,p.strike);
  if(state)state.contactId=0;
  return
 }
 if(!s.fire||p.recovery>0||p.edge>0||state&&(p.drawReady||state.reload))return;
 p.rushStrike=w===0&&p.rushWindow>0;p.rushWindow=0;
 p.pose=null;p.action='attack';p.combo=p.reset>0?p.combo%3+1:1;p.reset=.92;
 p.recovery=(w===0?Strike.recovery[p.combo-1]:w===1?.139:.412)*100/p.haste;p.attack=p.attackTime=min(.27,p.recovery);p.strike=a;
 if(r.sets[0]>=9)shoot(r,p,a,733,39,108,false,red,'wave',16);
 if(w===0){
  if(r.sluice||r.trial){
   const ticks=p.rushStrike?2:Strike.contactFrames[p.combo-1];
   p.attack=p.attackTime=p.recovery;
   p.edge=Math.max(2,round(ticks*100/p.haste));
   p.contact=p.edge/60;
   if(state)state.bladeId=attackBranch(r,q,a);
   event(r,'windup',p,{a,combo:p.combo,rush:p.rushStrike})
  }else{p.contact=0;bladeContact(r,p,a)}
 }else{
  if(state){
   const id=attackBranch(r,q,a);a=p.strike;
   if(w===1){p.motion.contact=0;releaseBolt(r,a,q,id);return}
  }
  releaseBolt(r,a,q,p.motion?.id);
 }
}
function releaseBolt(r,a,q,id){
 const p=r.p,g=r.runes;
 if(r.weapon===1){
  p.boltReleasedAt=r.time;p.boltImpulse=p.combo===3?1.19:1;
  fireBolt(r,a,r.fight?2100:997,7,Strike.bolt);
  r.shots.at(-1).combo=p.combo;
  if(g[0])r.shots.at(-1).split=g[0];
  if(r.fight)attachBolt(r,r.shots.at(-1),id);
  event(r,'shot',p,{a,ammo:r.fight?.ammo,combo:p.combo},cyan);
  if(g[2]&&++r.volleys%(7-g[2])===0){
   const h={x:p.x,y:p.y,a,len:r.fight?2000:1810,r:31,shape:'line',art:'beam',life:.2,total:0,delay:0,hostile:false,color:cyan,done:true};
   r.hazards.push(h);
   Enc.smash(r,v=>contains(h,v),Tune.runeHit[5]);
   for(let o of r.enemies)if(contains(h,o)&&(!r.levelState?.id||!blocked(r.levelState,p,o)))hit(r,o,Tune.runeHit[5],cyan,false,true);
   event(r,'beam',p,r.fight?{a,len:h.len}:{a},cyan)
  }
 }else{
  if(r.rogue)Boons.cast(r);
  event(r,'cast',q,{a},violet);field(r,q,119,Strike.ring,violet,.15);
  if(r.fight)Object.assign(r.hazards.at(-1),{castId:id,third:p.combo===3});
  if(g[0])field(r,q,143,6+36*g[0],violet,.443,true,0,r.fight?'R06':'')
 }
}

export { shatter, clashTarget, riposte, drawAttack, bladeContact, vulnerable, controls };
