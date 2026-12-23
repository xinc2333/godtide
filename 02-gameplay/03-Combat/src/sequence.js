import { angle, dist, event, gold, max, min } from '../../../01-foundation/01-Core/src/primitives.js';

export function extend(run){
 run.mode='extended';
 run.fight={frame:0,ammo:6,reload:0,loaded:0,hold:0,marks:[],zones:[],links:{},stop:0,serial:0};
 run.p.motion={id:1,age:0,span:150,loop:true};
}
export function play(actor,id,span,contact=0,loop=false){
 actor.motion={id,age:0,span,contact,loop};
}
export function feedback(run,number,label,point=run.p){
 const state=run.fight;
 state.notice={number,label,until:state.frame+58};
 event(run,'technique',point,{number,label,id:point.id||0},gold);
}
export function freeze(run,frames){
 run.fight.stop=max(run.fight.stop,frames);
}
export function direction(input,aim){
 if(!input.x&&!input.y)return 'neutral';
 const dot=Math.cos(Math.atan2(input.y||0,input.x||0)-aim);
 return dot>=.7?'front':dot<=-.7?'back':'side';
}
export const isPerfectReload=remaining=>remaining>=7&&remaining<=14;
export function advance(run,input){
 const state=run.fight,actor=run.p;
 const live=run.mode==='extended'&&input.liveIntent===true;
 state.frame++;
 if(actor.motion)actor.motion.age++;
 state.stop=0;
 if(state.loaded)state.loaded--;
 if(state.reload){
  if(isPerfectReload(state.reload)&&input.fire&&(live?input.reloadTap:!state.held)){
   state.reload=1;state.ammo=6;actor.reset=.92;
   feedback(run,28,'速装 · 连段保留');play(actor,52,11,4);
   input={...input,fire:false};
  }
  if(!--state.reload){state.ammo=6;state.loaded=12}
 }
 if(!live&&(input.held||input.fire)&&!state.held)state.pressUntil=state.frame+10;
 state.pressed=live?!!input.attackTap:!!input.fire&&state.pressUntil>=state.frame;
 if(state.pressed)state.pressUntil=0;
 state.held=!!input.held;
 state.direction=direction(input,angle(actor,{x:input.ax??actor.x,y:input.ay??actor.y}));
 if(!live&&(input.dash&&actor.dash<=1/60||input.special&&(actor.cd<=1/60||actor.clash||actor.reprise||actor.execute||state.push)||input.ult&&actor.ult>=100)){state.hold=0;actor.pending=null}
 return input;
}
export function locomote(run){
 const player=run.p,state=run.fight,clip=player.motion;
 if(player.drawReady&&clip?.id===22+18*run.weapon){clip.age%=clip.span;return}
 if(clip&&clip.age<clip.span&&!clip.loop)return;
 if(clip?.id===16){play(player,17,19,7);return}
 const sway=Math.abs(Math.cos(player.stride-player.a));
 let id=run.enemies.some(enemy=>!enemy.dead&&dist(player,enemy)<285)?2:1;
 if(player.moving){
  if(player.slow)id=3;
  else if(sway<.36)id=6;
  else if(sway<.85)id=7;
  else id=Math.cos(player.stride-player.a)>0?4:5;
 }
 const moving=!!player.moving,turn=state.lastHeading!=null&&Math.cos(state.lastHeading-player.stride)<-.707;
 if(state.walking!=null&&moving!==state.walking)play(player,moving?8:9,7,3);
 else if(moving&&turn)play(player,10,9,4);
 else if(clip?.id!==id)play(player,id,id===1?150:64,0,true);
 else clip.age%=clip.span;
 state.walking=moving;state.lastHeading=moving?player.stride:null;
}
export function animateEnemy(enemy){
 const base=enemy.crown?97:enemy.kind===1?79:enemy.kind===2?85:enemy.shellMax?91:73;
 const motion=enemy.motion;
 if(motion&&++motion.age<motion.span&&!motion.loop)return;
 if(motion?.id===83){play(enemy,84,28,11);enemy.retreat=28;return}
 if(motion?.id!==base)play(enemy,base,60,0,true);
 else motion.age%=motion.span;
}
export function stagger(run,enemy,duration,id){
 enemy.stun=max(enemy.stun,duration);enemy.wind=enemy.attack=enemy.rush=0;
 run.hazards=run.hazards.filter(zone=>zone.source!==enemy.id||zone.done);
 if(id)play(enemy,id,Math.max(8,Math.round(duration*60)),4);
}
export function segment(from,to,point,radius){
 const dx=to.x-from.x,dy=to.y-from.y;
 const u=min(1,max(0,((point.x-from.x)*dx+(point.y-from.y)*dy)/max(1,dx*dx+dy*dy)));
 return Math.hypot(from.x+u*dx-point.x,from.y+u*dy-point.y)<=radius;
}
export const active=enemy=>!enemy.dead&&!enemy.bound&&enemy.spawn<=.23&&enemy.ward<=0;
export const point=actor=>({x:actor.x,y:actor.y});
export const facing=(enemy,player)=>Math.cos(angle(enemy,player)-enemy.a);
export function zone(run,kind,origin,end,span,radius){
 const item={kind,...point(origin),end:point(end),life:span,radius,seen:[]};
 run.fight.zones.push(item);return item;
}
