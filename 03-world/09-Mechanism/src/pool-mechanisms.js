import { angle, dist, event, PI } from '../../../01-foundation/01-Core/src/primitives.js';
import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';
import { hit, hurt } from '../../../02-gameplay/03-Combat/src/damage.js';
import { shatter } from '../../../02-gameplay/03-Combat/src/weapons.js';
import { danger } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { segment, stagger } from '../../../02-gameplay/03-Combat/src/sequence.js';
import { Buoys, Posts, Valves, Locks, Bridge, board, bounds, constrain, blocked, wetSection } from '../../07-Environment/src/pool-geometry.js';
import { basin } from './basin.js';
import { openingSchedule, sealWindup } from '../../../02-gameplay/04-EnemyAI/src/opening.js';

const terrain=Extended.terrain;
const center={x:0,y:0};
export function setupTerrain(run){
 const state=run.levelState;
 state.mechanism={serial:0,contact:0,axis:0,lock:0,expires:0,gap:0,next:1};
 if(state.id==='B7')state.mechanism.opening=0;
 run.props=[];run.well=null;
 if(state.id==='A2'||state.id==='B6'){
  const latch=state.id==='B6';
  for(const sign of [-1,1])run.props.push({x:sign*(latch?342:207),y:sign*(latch?195:116),r:47,hp:87,max:87,flash:0,type:0,latch});
 }
 if(state.id==='A5'||state.id==='B4')run.well={x:0,y:266,r:82,type:state.id==='A5'?0:1,progress:0,life:13};
}
function cancel(run,kind){
 run.hazards=run.hazards.filter(item=>!item[kind]);event(run,'withdraw',run.p,{kind});
}
export function divert(run,prop){
 const state=run.levelState,device=state.mechanism;
 device.gap=prop.y;device.next=state.ticks+1;
 cancel(run,'crest');event(run,'shutter',prop,{side:Math.sign(prop.x)});
}
function crest(run,upper){
 const state=run.levelState,device=state.mechanism,edge=bounds(state);
 const side=run.p.x>=0?-1:1;
 const sections=upper?[[-139,edge.y,side]]:[[-edge.y,device.gap-89,side],[device.gap+89,edge.y,-side]];
 const serial=++device.serial;
 for(const [top,bottom,direction] of sections){
  const wave=danger(run,{x:edge.x*direction,y:(top+bottom)/2},'line',(bottom-top)/2,1.28,terrain.crest,direction<0?0:PI,2*edge.x);
  Object.assign(wave,{travel:2.35,span:36,front:0,motif:'tide',life:2.35,crest:true,serial});
 }
 event(run,'bell',center);
}
function contact(run,pads){
 const device=run.levelState.mechanism;
 const pad=pads.findIndex(point=>dist(run.p,point)<=72)+1;
 const pressed=device.contact!==pad;device.contact=pad;
 return pressed?pad:0;
}
function jet(run){
 const device=run.levelState.mechanism,horizontal=device.axis;
 const steam=danger(run,horizontal?{x:-720,y:0}:{x:0,y:-400},'line',94,1.34,terrain.steam,horizontal?0:PI/2,horizontal?1440:800);
 steam.steam=true;steam.serial=++device.serial;steam.life=.51;
}
export function terrainTick(run,dt){
 const state=run.levelState,{id,ticks,mechanism:device}=state;
 if(run.well)basin(run,dt);
 if(id==='A3'||id==='B4'){
  if(ticks>=device.next){
   const arc=danger(run,run.p,'circle',152,1.96,terrain.shock);
   Object.assign(arc,{cable:true,life:.36,fixed:false,conductive:id==='B4'});
   device.next=ticks+312;event(run,'arcTrack',run.p,{},'#ff9949');
  }
 }else if(id==='A4'||id==='B6'){
  if(ticks>=device.next){crest(run,id==='A4');device.next=ticks+312}
 }else if(id==='A6'){
  if(contact(run,Valves)){
   device.axis=1-device.axis;device.next=ticks;cancel(run,'steam');event(run,'shutter',run.p,{side:device.axis?1:-1});
  }
  if(ticks>=device.next){jet(run);device.next=ticks+192}
 }else if(id==='A7'&&device.lock!==3){
  if(ticks>=device.expires)device.lock=0;
  const pad=contact(run,Locks);
  if(pad){
   device.lock|=pad;device.expires=ticks+254;event(run,'shutter',run.p,{side:pad===1?-1:1});
   if(device.lock===3)for(const enemy of run.enemies)if(enemy.shellMax){
    enemy.a=angle(run.p,enemy);enemy.sealed=true;shatter(run,enemy,1,true);enemy.exposed=3.5;
   }
  }
 }else if(id==='B5'){
  const platform=board(state);
  if(platform.age===90){
   event(run,'bell',center);
   if(Math.sign(run.p.x*run.p.y)===platform.sign&&Math.min(Math.abs(run.p.x),Math.abs(run.p.y))>Bridge)hurt(run,terrain.sink,center);
  }
 }else if(id==='B7'){
  const boss=Extended.boss;
  const start=openingSchedule(run);
  if(ticks>=start&&(ticks-start)%boss.sealInterval===0&&(state.phase===1||state.phaseTicks>130)&&!run.hazards.some(item=>item.crest)){
   const seal=danger(run,run.p,'circle',boss.sealRadius,sealWindup,36);
   seal.seal=true;seal.serial=++device.serial;
  }
  if(state.phase!==2)return;
  state.phaseTicks++;
  const ready=Math.ceil(60*Extended.boss.inner)+Extended.boss.shrinkWarning;
  if(state.phaseTicks>=ready&&ticks>=device.next){
   device.gap=device.serial%2?134:-134;crest(run,false);device.next=ticks+Extended.boss.crestInterval;
  }
 }
}
export function terrainMove(run,dt,previous){
 const state=run.levelState;
 for(const actor of [run.p,...run.enemies]){
  if(actor.dead)continue;
  if(state.id==='B3'&&!state.open&&state.ticks%145<106&&!actor.dashing&&!actor.spawn){
   const range=Math.hypot(actor.x,actor.y);
   if(range<420&&range>10&&!Posts.some(post=>segment(center,actor,post,39))){
    const step=terrain.suction*dt/range;actor.x-=actor.x*step;actor.y-=actor.y*step;
   }
  }
  constrain(state,actor,previous?.get(actor));
 }
}
export function terrainShot(run,shot,previous){
 const state=run.levelState;
 const from=shot.breech?{x:shot.breech[0],y:shot.breech[1]}:previous||shot;
 if(blocked(state,from,shot,shot.r)){
  shot.life=0;event(run,'glass',shot,{},'#b197ff');return true;
 }
 if(state.id==='B2'&&shot.hostile&&!shot.reflected)for(const buoy of Buoys){
  if(!segment(from,shot,buoy,39+shot.r))continue;
  const normal=angle(buoy,shot),nx=Math.cos(normal),ny=Math.sin(normal),dot=nx*shot.vx+ny*shot.vy;
  if(dot>=0)continue;
  Object.assign(shot,{vx:shot.vx-2*dot*nx,vy:shot.vy-2*dot*ny,reflected:true,hostile:false,secondary:true,kind:'bolt',amount:shot.amount*7,color:'#ffe391'});
  event(run,'glass',shot,{},shot.color);break;
 }
 return false;
}
export function conducts(hazard,actor){
 return !!wetSection(actor)&&wetSection(actor)===wetSection(hazard);
}
export function steamHit(run,hazard,inside){
 for(const enemy of run.enemies){
  if(enemy.dead||enemy.spawn>.23||!inside(hazard,enemy))continue;
  stagger(run,enemy,.96);hit(run,enemy,123,'#ffb561',false,false,null,hazard);
 }
 event(run,'surge',hazard,{},'#ffbe81');
}
