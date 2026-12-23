import { angle, at, cyan, dist, event, gold, max, min, move, red } from '../../../01-foundation/01-Core/src/primitives.js';
import { active, feedback, freeze, play, point, segment, stagger, zone } from './sequence.js';
import { field, shoot, contains } from './projectiles.js';
import { hit, restore } from './damage.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';
import { Tides } from '../../05-Progression/src/tides.js';

function bond(run,number,first,second,origin,name){
 const state=run.fight;
 if(!run.sets[first]||!run.sets[second]||state.links[number]>state.frame)return false;
 state.links[number]=state.frame+180;feedback(run,number,name,origin);return true;
}
export function protect(run,source,absorbed){
 if(!absorbed)return;
 const player=run.p;
 if(source.kind&&bond(run,48,0,4,player,'余烬 · 热墙'))run.fight.wall=120;
 if(!player.shield){
  const next=run.enemies.filter(enemy=>active(enemy)&&!enemy.crown&&enemy.wind>0).sort((left,right)=>dist(player,left)-dist(player,right))[0];
  if(next&&bond(run,51,2,4,next,'断盾 · 延雷')){
   next.wind+=.44;next.windMax+=.44;
   for(const hazard of run.hazards)if(hazard.source===next.id&&!hazard.done){
    hazard.delay+=.44;hazard.total+=.44;event(run,'warn',hazard,{delay:hazard.delay,r:hazard.r});
   }
  }
 }
}
export function dodge(run,source){
 const state=run.fight,player=run.p;
 const start=state.dodge||point(player);
 state.dodge={...start,perfect:true,source:source.source,frame:state.frame,reverse:source.vx!=null?Math.atan2(-source.vy,-source.vx):angle(player,run.enemies.find(enemy=>enemy.id===source.source)||source)};
 play(player,14,12,3);freeze(run,2);
 if(player.shield&&bond(run,54,1,4,start,'霜盾 · 冰棱'))zone(run,'spike',start,start,145,75);
}
export function schoolKill(run,enemy){
 if(run.fight.potion&&bond(run,52,3,5,enemy,'血星 · 拾取回血')){
  zone(run,'heal',enemy,enemy,180,65);run.fight.potion=false;
 }
}
export function stopOnEvent(run,type){
 if(run.mode === 'extended'&&run.fight){
  if(type==='gateFinish')freeze(run,6);
  else if(type==='shellBreak')freeze(run,5);
 }
}
export function impactRules(run,enemy,hitKind,projectile){
 const player=run.p,state=run.fight;
 const id=state.contactId||player.motion?.id;
 state.lastHit={...point(enemy),frame:state.frame,id:enemy.id};
 if(hitKind==='charge'){
  if(enemy.wind>0&&bond(run,47,0,2,enemy,'焦雷 · 回流'))enemy.conductor=enemy.wind;
  if(player.hp<player.max&&bond(run,50,1,3,enemy,'血霜 · 暂存治疗'))state.heal={...point(enemy),radius:218,value:14};
 }
 if(hitKind==='follow'&&bond(run,49,1,5,enemy,'星轨 · 霜锁'))enemy.starLock={...point(enemy),life:136};
 if(hitKind==='ult'&&run.cards.length>=3&&bond(run,53,0,5,enemy,'余烬 · 燃轨'))zone(run,'flame',player,enemy,185,42);
 if(id===33&&!enemy.shell&&!enemy.crown){stagger(run,enemy,1.02,enemy.kind===1?83:enemy.kind===2?90:78);feedback(run,14,'绊扫 · 截冲',enemy)}
 if(id===34&&dist(player,enemy)<=145){enemy.blockNext=true;feedback(run,15,'柄击 · 封招',enemy)}
 if(id===21&&++state.contacts===2){state.push=true;feedback(run,16,'双断 · 格推就绪')}
 if(run.mode === 'extended'){
  if(hitKind==='charge'||hitKind==='ult'||hitKind==='parry'||state.broken?.frame===state.frame)freeze(run,5);
  else if(!run.weapon)freeze(run,player.combo===3||player.rushStrike?4:3);
  else if(run.weapon===1&&projectile?.kind==='bolt'){
   const strong=projectile.combo===3||projectile.piercer;
   if(strong||state.lastStop==null||state.frame-state.lastStop>=6){
    freeze(run,strong?4:2);state.lastStop=state.frame;
   }
  }
  else if(state.lastStop==null||state.frame-state.lastStop>10){freeze(run,3);state.lastStop=state.frame}
 }else if(!run.weapon)freeze(run,player.combo===3?4:2);
 else if(hitKind||state.frame-(state.lastStop||-20)>10){freeze(run,1);state.lastStop=state.frame}
}
export function updateInteractions(run,input){
 const state=run.fight,player=run.p,works=run.works;
 if(state.satellites)state.satellites--;
 if(state.wall)state.wall--;
 if(state.heal&&dist(player,state.heal)>state.heal.radius){restore(run,state.heal.value);state.heal=null}
 if(run.weapon===2&&input.specialHeld&&state.well){
  const well=run.orders.find(order=>order.fieldId===state.well);
  if(well&&++state.wellAge>=12&&state.wellAge<=45){
   const target={x:input.ax??player.x,y:input.ay??player.y};
   move(well,angle(well,target),min(8,dist(target,well)));
   for(const hazard of run.hazards)if(hazard.wellId===state.well&&!hazard.done)Object.assign(hazard,point(well));
   if(state.wellAge===12)play(player,70,34,12);
   if(run.hazards.some(hazard=>hazard.crest&&hazard.delay<=0&&contains(hazard,{...well,r:188}))){
    zone(run,'repel',well,well,24,240);well.t=0;state.well=0;feedback(run,60,'移井 · 借浪排斥',well);
   }
  }
 }
 for(const mark of state.marks){
  mark.life--;
  if(mark.trap){
   const target=run.enemies.find(enemy=>active(enemy)&&dist(enemy,mark)<83);
   if(target){stagger(run,target,.61);mark.trap=false}
  }
 }
 state.marks=state.marks.filter(mark=>mark.life>0);
 for(const enemy of run.enemies){
  if(!active(enemy))continue;
  if(enemy.brand)enemy.brand--;
  if(enemy.air&&!--enemy.air){
   for(const other of run.enemies)if(active(other)&&other!==enemy&&dist(other,enemy)<158)stagger(run,other,.66);
   event(run,'slam',enemy,{r:158});
  }
  if(enemy.tether){
   if(dist(enemy,enemy.tether)>88){Object.assign(enemy,point(enemy.tether));enemy.tether=null}
   else if(!--enemy.tether.life)enemy.tether=null;
  }
  if(enemy.starLock){
   if(dist(enemy,enemy.starLock)>1){Object.assign(enemy,point(enemy.starLock));stagger(run,enemy,.32);enemy.starLock=null}
   else if(!--enemy.starLock.life)enemy.starLock=null;
  }
  if(enemy.conductor){
   if(!enemy.wind||enemy.stun)enemy.conductor=0;
   else if(enemy.wind<.07){hit(run,enemy,87,red,false);enemy.conductor=0}
  }
 }
 for(const region of state.zones){
  region.life--;
  const on=actor=>segment(region,region.end,actor,region.radius+(actor.r||0));
  if(region.kind==='heal'&&on(player)){restore(run,21);region.life=0;event(run,'mend',player,{amount:21})}
  if(region.kind==='flame'&&on(Tides.companion(run))){
   const spirit=Tides.companion(run);shoot(run,spirit,angle(spirit,region.end),689,11,88,false,red,'star');
   Object.assign(run.shots.at(-1),{secondary:true,ignite:true});region.life=0;
  }
  if(region.kind==='snare'&&works?.side&&works.age>=Lockworks.latch&&works.age<Lockworks.travel+Lockworks.latch&&
   on({x:-works.side*Lockworks.front(works),y:0,r:Lockworks.half})){
   region.kind='net';region.direction=works.side>0?Math.PI:0;feedback(run,59,'横流 · 拖网',region);
  }
  for(const enemy of run.enemies){
   if(!active(enemy)||!on(enemy)||region.seen.includes(enemy.id))continue;
   switch(region.kind){
    case 'line':enemy.chill=2;break;
    case 'snare':stagger(run,enemy,1);region.life=0;break;
    case 'net':move(enemy,region.direction,106);break;
    case 'repel':if(!enemy.crown)move(enemy,angle(region,enemy),max(0,region.radius+enemy.r-dist(region,enemy)));continue;
    case 'cross':enemy.silent=true;break;
    case 'fault':stagger(run,enemy,.74);break;
    case 'spike':if(!enemy.rush)continue;stagger(run,enemy,1.13);enemy.exposed=1.5;region.life=0;break;
    default:continue;
   }
   region.seen.push(enemy.id);if(!region.life)break;
  }
 }
 state.zones=state.zones.filter(region=>region.life>0);
}
export function redirect(run,shot){
 const state=run.fight;
 if(shot.life<=0)return true;
 if(shot.hostile&&state.wall&&dist(shot,run.p)<92){state.wall=0;shot.life=0;event(run,'glass',shot,{},gold);return true}
 for(const item of state.zones){
  if(!item.life)continue;
  if(item.kind==='ice'&&shot.hostile&&segment(item,item.end,shot,shot.r+item.radius)){
   shot.life=0;event(run,'chip',shot,{r:28},cyan);return true;
  }
  if(item.kind==='bridge'&&!shot.hostile&&dist(shot,item)<item.radius){
   Object.assign(shot,point(item.end));delete shot.breech;item.life=0;event(run,'cast',shot,{},gold);
  }
 }
 return false;
}
