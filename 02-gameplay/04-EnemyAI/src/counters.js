import { angle, at, dist, event, max, min, move, PI, red, sin } from '../../../01-foundation/01-Core/src/primitives.js';
import { danger, shoot } from '../../03-Combat/src/projectiles.js';
import { active, facing, feedback, play, point, segment, stagger } from '../../03-Combat/src/sequence.js';
import { hit } from '../../03-Combat/src/damage.js';
import { shatter } from '../../03-Combat/src/weapons.js';
import { Extended } from '../../06-Balance/src/balance.js';

function wind(run,enemy,id,pattern,duration,cooldown){
 if(run.levelState?.id)cooldown=enemy.crown?cooldown+Extended.boss.interval/60:cooldown*Extended.recovery;
 enemy.pattern=pattern;enemy.wind=enemy.windMax=duration;enemy.cd=duration+cooldown;enemy.volley++;
 play(enemy,id,Math.round((duration+.43)*60),Math.round(duration*60));
 event(run,'enemyMove',enemy,{id:enemy.id,clip:id,pattern});
}
function arm(run,enemy,pattern,id,length,width,delay,damage,heading=enemy.a){
 wind(run,enemy,id,pattern,delay,1.19);
 const hazard=danger(run,enemy,'line',width,delay,damage,heading,length,0,enemy.id);
 hazard.gold=true;hazard.pattern=pattern;return hazard;
}
export function intercept(run,enemy,amount,projectile){
 const actor=run.p,front=facing(enemy,actor),side=Math.abs(front)<.56,rear=front<-.36;
 const pattern=enemy.pattern,charged=run.fight.damageType==='charge';
 if(enemy.crown){
  if(enemy.cover&&enemy.cover>0){
   if(rear||charged){enemy.cover=0;enemy.noGuard=true;feedback(run,75,'交翼 · 破盾',enemy)}
   else return projectile?.piercer?amount:0;
  }
  if(enemy.wind&&pattern==='wings'&&side){
   const wing=Math.sign(sin(angle(enemy,actor)-enemy.a));
   const lane=run.hazards.find(item=>item.source===enemy.id&&item.wing===wing&&!item.done);
   if(lane){lane.done=true;lane.life=0;feedback(run,73,'单侧翼口破坏',enemy)}
  }
  if(pattern==='sweep'&&enemy.firstBeam){
   const lane=run.hazards.find(item=>item.source===enemy.id&&item.late&&!item.done);
   if(lane&&enemy.crossed){lane.done=true;lane.life=0;enemy.firstBeam=false;feedback(run,77,'错拍 · 断翼',enemy)}
  }
 }else if(enemy.kind===0&&!enemy.shellMax){
  if(enemy.stuckHammer&&side){enemy.stuckHammer=0;stagger(run,enemy,1.35,78);feedback(run,61,'嵌锤 · 延长失衡',enemy)}
  else if(front>.5){enemy.pressure=(enemy.pressure||0)+1;if(enemy.pressure>=2&&!enemy.braced){enemy.pressure=0;enemy.braced=68;play(enemy,76,68,9)}}
  if(enemy.braced&&front>.4)return amount*.42;
 }else if(enemy.kind===1){
  if(enemy.missed&&side){enemy.missed=0;enemy.turnAgain=false;stagger(run,enemy,.95,83);feedback(run,64,'诱扑 · 翻腹',enemy)}
  else if(rear&&!enemy.wind&&!enemy.rush&&!enemy.stun){enemy.bite=true;enemy.cd=0}
 }else if(enemy.kind===2){
  if(enemy.wind&&pattern==='lamp'&&(charged||dist(actor,enemy)<166||actor.action==='special')){
   enemy.wind=0;stagger(run,enemy,.92,90);hit(run,enemy,89,red,false);feedback(run,67,'断芯 · 反噬',enemy);
  }
  if(enemy.shade){
   if(actor.action==='special'&&dist(actor,enemy)<205){enemy.shade=0;enemy.silent=true;feedback(run,68,'破罩 · 单发',enemy)}
   else if(projectile&&!projectile.piercer)return 0;
  }
 }else if(enemy.shellMax){
  if(enemy.repairing){enemy.repairing=0;enemy.repaired=true;stagger(run,enemy,.74,96);feedback(run,72,'打断 · 修复',enemy)}
  if(enemy.shell&&rear&&!enemy.exposed){enemy.exposed=1.36;play(enemy,95,32,7);feedback(run,70,'肩盾 · 泄压',enemy)}
 }
 return amount;
}
export function prepareEnemy(run,enemy,dt){
 const player=run.p,front=facing(enemy,player);
 if(enemy.locked)enemy.locked--;
 if(enemy.cover)enemy.cover--;
 if(enemy.shade)enemy.shade--;
 if(enemy.stuckHammer)enemy.stuckHammer--;
 if(enemy.stuck){
  const blade=enemy.stuck,side=sin(angle(enemy,player)-enemy.a);
  if(side*blade.side<0&&segment(blade,blade.end,player,68)&&enemy.shell){
   shatter(run,enemy,1,true);feedback(run,74,'横穿刃背 · 拆甲',enemy);enemy.stuck=null;
  }else if(!--blade.life)enemy.stuck=null;
 }
 if(enemy.braced){
  enemy.braced--;
  if(front<-.4){enemy.braced=0;stagger(run,enemy,1.15,78);feedback(run,63,'绕背 · 架锤崩落',enemy)}
  return true;
 }
 if(enemy.repairing){
  if(enemy.sealed||dist(player,enemy.plate)<54){enemy.repairing=0;enemy.repaired=true;stagger(run,enemy,.85,96);feedback(run,72,'护板 · 修复中断',enemy)}
  else if(!--enemy.repairing){enemy.shell=1;enemy.repaired=true;event(run,'chip',enemy,{r:59})}
  return true;
 }
 if(enemy.firstBeam){
  const cross=sin(angle(enemy,player)-enemy.firstBeam.a);
  if(cross*enemy.firstBeam.side<0||player.dashing>0&&Math.abs(cross)*dist(enemy,player)<82)enemy.crossed=true;
 }
 if(enemy.swap){
  const other=run.enemies.find(target=>target.id===enemy.swap&&active(target));
  if(!other||!enemy.wind&&enemy.stun){enemy.swap=0}
  else if(segment(enemy,other,player,38)){
   enemy.swap=0;stagger(run,enemy,.96,90);stagger(run,other,.96);feedback(run,69,'截断 · 换位线',enemy);
  }
 }
 if(enemy.stun||enemy.freeze||enemy.spawn||enemy.wind)return false;
 if(enemy.retreat){enemy.retreat--;move(enemy,enemy.a,-dt*64);enemy.moving=true;return true}
 if(enemy.missed){
  if(!--enemy.missed&&Math.abs(front)<.8&&enemy.turnAgain){
   enemy.turnAgain=false;enemy.a=angle(enemy,player);arm(run,enemy,'pounce2',81,333,55,.54,17);
  }
  return true;
 }
 if(enemy.shellMax&&!enemy.crown&&!enemy.shell&&!enemy.repaired&&!enemy.sealed&&!enemy.attack){
  enemy.plate=at(enemy,enemy.a+PI/2,88);enemy.repairing=59;play(enemy,94,59,41);return true;
 }
 if(enemy.rush>0&&enemy.pattern==='clamp'&&run.props.some(prop=>prop.hp&&dist(enemy,prop)<enemy.r+prop.r+24)){
  shatter(run,enemy,1,true);stagger(run,enemy,1.26,96);feedback(run,71,'夹锤 · 撞障卡死',enemy);return true;
 }
 return false;
}
export function startPattern(run,enemy,distance,reserve){
 const player=run.p,kind=enemy.kind,range=enemy.crown?815:kind===2?895:kind===1?400:enemy.shellMax?348:195;
 if(distance>range||enemy.cd>0||!reserve(enemy))return false;
 if(enemy.blockNext){enemy.blockNext=false;enemy.cd=.72;return true}
 const lead=at(player,Math.atan2(player.vy||0,player.vx||0),min(140,Math.hypot(player.vx||0,player.vy||0)*.34));
 if(enemy.crown){
  const index=enemy.volley%3;
  if(index===0&&!enemy.rage){
   wind(run,enemy,98,'wings',1.08,1.04);enemy.strikeType=4;
   for(const wing of [-1,0,1])Object.assign(danger(run,enemy,'line',35,1.08,0,enemy.a+wing*.233,1058,0,enemy.id),{rocket:true,gold:true,wing,life:.09});
   event(run,'wingLock',enemy,{a:enemy.a},red);
  }else if(index===0){
   wind(run,enemy,105,'sweep',1.38,.75);enemy.firstBeam=null;enemy.crossed=false;
   for(const late of [false,true])Object.assign(danger(run,enemy,'line',53,late?1.38:.69,21,enemy.a+(late?.15:-.15),984,0,enemy.id),{gold:true,sweep:true,late});
  }else if(index===1){
   const lane=arm(run,enemy,enemy.rage?'return':'cleave',enemy.rage?106:99,543,81,.95,37);
   lane.molten=true;enemy.strikeType=5;event(run,'cleaver',enemy,{a:enemy.a},red);
  }else{
   wind(run,enemy,100,'slam',.95,1.35);enemy.strikeType=3;
   const slam=danger(run,enemy,'circle',352,.95,43,0,0,0,enemy.id);
   slam.gold=true;
   if(run.levelState?.id==='B7'){
    const aftershock=danger(run,enemy,'ring',612,1.76,36,0,0,276);
    aftershock.lead=.91;
   }
  }
 }else if(kind===0&&enemy.shellMax){
  if(enemy.volley%2||distance>195)arm(run,enemy,'clamp',93,383,69,.84,27);
  else arm(run,enemy,'shield',92,213,115,.83,25);
 }else if(!kind){
  if(Math.abs(sin(player.stride-enemy.a))>.64&&player.moving)arm(run,enemy,'bar',75,170,138,.74,21);
  else{
   wind(run,enemy,74,'hammer',.83,1.18);
   danger(run,at(enemy,enemy.a,min(distance,99)),'circle',172,.83,25,0,0,0,enemy.id).gold=true;
  }
 }else if(kind===1){
  if(enemy.bite){enemy.bite=false;arm(run,enemy,'bite',82,178,75,.57,16);feedback(run,0,'回咬 · 切向头侧',enemy)}
  else{enemy.a=angle(enemy,lead);arm(run,enemy,'pounce',80,445,66,.65,19)}
 }else{
  const other=run.enemies.find(other=>other!==enemy&&active(other)&&!other.crown&&dist(other,enemy)>175);
  if(enemy.volley%3===2&&other){wind(run,enemy,89,'swap',.89,1.54);enemy.swap=other.id}
  else if(enemy.volley%3===1){wind(run,enemy,88,'shade',.88,1.27);enemy.shade=53}
  else{wind(run,enemy,86,'lamp',.94,2.32);danger(run,lead,'circle',153,.94,20,0,0,0,enemy.id).lantern=true}
 }
 if(enemy.compress){
  const warnings=run.hazards.filter(zone=>zone.source===enemy.id&&!zone.done);
  if(warnings.length){for(const warning of warnings)warning.r*=.62;enemy.compress=false}
 }
 return true;
}
export function releaseEnemy(run,enemy){
 enemy.attack=enemy.kind===0?.51:.36;
 switch(enemy.pattern){
  case 'hammer':enemy.stuckHammer=41;play(enemy,77,42,14);break;
  case 'pounce':case 'pounce2':enemy.rush=enemy.pattern==='pounce'?.33:.25;enemy.exposed=1.1;break;
  case 'clamp':enemy.rush=.28;break;
  case 'bite':if(!run.hazards.some(hazard=>hazard.source===enemy.id&&segment(hazard,at(hazard,hazard.a,hazard.len),run.p,hazard.r))){enemy.locked=49;feedback(run,66,'回咬落空 · 锁向',enemy)}break;
  case 'swap':{
   const other=run.enemies.find(other=>other.id===enemy.swap&&active(other));
   if(other){const first=point(enemy);Object.assign(enemy,point(other));Object.assign(other,first)}
   enemy.swap=0;break;
  }
  case 'shade':case 'lamp':
   play(enemy,87,23,3);
   for(const turn of enemy.silent?[0]:[-.25,0,.25])shoot(run,enemy,enemy.a+turn,368,12,15,true,red,'fire');
   enemy.silent=false;break;
  case 'slam':if(enemy.noGuard)enemy.noGuard=false;else{enemy.cover=63;play(enemy,101,63,9)}break;
 }
}
export function afterRush(run,enemy){
 if(enemy.kind!==1||enemy.rush>0)return;
 event(run,'brake',enemy,{id:enemy.id,a:enemy.a});
 if(!enemy.pounceHit){enemy.missed=25;enemy.turnAgain=enemy.pattern==='pounce'}
 enemy.pounceHit=false;
}
export function resolveWarning(run,hazard,owner,inside){
 if(hazard.sweep&&owner&&!hazard.late)owner.firstBeam={a:hazard.a,side:sin(angle(owner,run.p)-hazard.a)};
 if(hazard.pattern==='pounce'||hazard.pattern==='pounce2')owner.pounceHit=inside&&!run.p.dashing;
 if(hazard.bellPhase){
  const boss=run.enemies.find(enemy=>enemy.crown&&!enemy.dead);
  if(!boss)return;
  if(hazard.bellPhase===1){boss.inside=dist(run.p,hazard)<hazard.inner-run.p.r*.47;play(boss,104,56,52)}
  else if(boss.inside&&!inside){run.p.reprise=1.45;run.p.marked=boss.id;feedback(run,76,'双钟 · 开核追击',boss)}
 }
}
