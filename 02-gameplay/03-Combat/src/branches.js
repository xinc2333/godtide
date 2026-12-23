import { angle, at, bound, cos, cyan, dist, event, gold, max, min, move, PI, sin, violet } from '../../../01-foundation/01-Core/src/primitives.js';
import { active, feedback, freeze, play, point, segment, stagger, zone } from './sequence.js';
import { field, fireBolt, shoot } from './projectiles.js';
import { hit, shield, perish } from './damage.js';
import { Extended, Strike } from '../../06-Balance/src/balance.js';

const nearest=(run,origin,except)=>run.enemies.filter(enemy=>active(enemy)&&enemy!==except&&!enemy.crown).sort((left,right)=>dist(left,origin)-dist(right,origin))[0];
const byId=(run,id)=>run.enemies.find(enemy=>active(enemy)&&enemy.id===id);
function takeShot(run,origin,radius){
 const shot=run.shots.find(shot=>shot.hostile&&shot.life>0&&dist(shot,origin)<radius);
 if(shot)shot.life=0;
 return shot;
}
export function executeBranch(run,enemy){
 const state=run.fight,player=run.p,dir=state.direction;
 if(!run.weapon&&dir==='front'){
  let count=0;
  for(const shot of run.shots)if(shot.hostile&&segment(player,enemy,shot,shot.r+42)){shot.life=0;count++}
  if(count){shield(run,5*count);feedback(run,24,'穿核 · 吸收 '+count,enemy)}
 }
 if(run.weapon===1&&dir==='side'){
  const end=at(enemy,angle(player,enemy),1950);
  for(const other of run.enemies)if(other!==enemy&&active(other)&&segment(enemy,end,other,other.r+48)){
   other.hp=0;perish(run,other);state.ammo=min(6,state.ammo+1);feedback(run,35,'贯核 · 返装',other);
  }
 }
 if(run.weapon===2&&dir==='back'&&state.marks.length){
  for(const mark of state.marks)shield(run,12);
  state.marks=[];feedback(run,46,'环蚀 · 收印',enemy);
 }
 play(player,32+run.weapon*18,88,33);
}
export function counterBranch(run,enemy,parry){
 const player=run.p,state=run.fight,dir=state.direction,weapon=run.weapon;
 play(player,27+weapon*18+(parry?0:dir==='back'?2:1),23,parry?2:6);
 freeze(run,run.mode === 'extended'?(parry?5:4):(parry?4:3));
 if(parry){
  state.stored=1;
  if(enemy.pattern==='bar'){
   const other=nearest(run,enemy,enemy);
   if(other&&dist(other,enemy)<265){stagger(run,other,1,78);hit(run,other,75,gold,false);feedback(run,62,'横杆反撞',other)}
  }
  if(enemy.pattern==='pounce2'){enemy.turnAgain=false;feedback(run,65,'截断二扑',enemy)}
  if(enemy.pattern==='clamp'){enemy.jammed=true;play(enemy,96,42,9);feedback(run,71,'夹钳卡死',enemy)}
  if(enemy.pattern==='cleave'){
   enemy.stuck={...point(enemy),end:at(enemy,enemy.a,345),life:60,side:sin(angle(enemy,player)-enemy.a)};
   feedback(run,0,'熔刃嵌地 · 横穿刃背',enemy);
  }
  if(enemy.pattern==='return'&&dir==='back'){
   enemy.noGuard=true;enemy.exposed=2;stagger(run,enemy,1.4,107);feedback(run,78,'柄根反制 · 开核',enemy);
  }
  return;
 }
 if(!weapon&&dir==='front'&&!enemy.shell&&!enemy.crown){
  enemy.air=18;stagger(run,enemy,.72);feedback(run,21,'挑空 · 震落',enemy);
 }else if(!weapon&&(dir==='back'||state.push)){
  state.push=false;
  const other=nearest(run,enemy,enemy);
  const aim=angle(player,enemy),end=at(enemy,aim,185);
  if(other&&segment(enemy,end,other,other.r+enemy.r)){
   move(enemy,aim,max(0,dist(other,enemy)-other.r-enemy.r));stagger(run,other,.85,78);stagger(run,enemy,.85);feedback(run,22,'格推 · 撞停',other);
  }else move(enemy,aim,80);
 }else if(weapon===1&&dir==='front'){
  fireBolt(run,angle(player,enemy),1850,10,65);Object.assign(run.shots.at(-1),{track:enemy.id,guided:true,pin:true});
 }else if(weapon===1&&dir==='back'){
  const shot=takeShot(run,player,485);
  if(shot){state.stolen=shot.amount;feedback(run,33,'抛索 · 夺弹',shot)}
 }else if(weapon===2&&dir==='front'){
  enemy.compress=true;feedback(run,43,'压印 · 预警收缩',enemy);
 }else if(weapon===2&&dir==='back'&&state.stored){
  const aim=angle(player,enemy);
  for(const shot of run.shots)if(shot.hostile&&dist(player,shot)<465&&cos(angle(player,shot)-aim)>.52)shot.life=0;
  for(let index=-2;index<=2;index++)shoot(run,player,aim+.28*index,655,8,28,false,violet,'star');
  state.stored=0;state.satellites=0;feedback(run,44,'还击 · 清弹扇面');
 }
}
export function chargeBranch(run,aim,heading,inside){
 const state=run.fight,player=run.p,dir=state.direction,weapon=run.weapon;
 let id=23+weapon*18;
 if(state.hold>=Extended.chargeFullFrames){
  if(!weapon&&dir==='front'){
   id=24;zone(run,'fault',player,at(player,heading,360),85,34);feedback(run,17,'破堤 · 地裂');
  }else if(!weapon&&dir==='side'){
   id=35;
   for(const shot of run.shots)if(shot.hostile&&dist(player,shot)<248){
    const source=byId(run,shot.source),aim=source?angle(shot,source):Math.atan2(-shot.vy,-shot.vx);
    Object.assign(shot,{hostile:false,secondary:true,vx:cos(aim)*725,vy:sin(aim)*725,color:gold,life:2});
    feedback(run,18,'回旋 · 返弹',shot);
   }
  }else if(weapon===1&&dir==='front'){
   id=42;
   const target=run.enemies.filter(enemy=>active(enemy)&&!enemy.crown&&inside(enemy)).sort((left,right)=>dist(player,left)-dist(player,right))[0];
   if(target){target.tether={...point(target),life:122};feedback(run,29,'钉索 · 固定',target)}
  }else if(weapon===2&&dir==='back'){
   id=60;zone(run,'repel',aim,aim,78,205);feedback(run,40,'反掌 · 排斥',aim);
  }
 }
 for(const prop of run.props)if(prop.hp===prop.max&&inside(prop)){
  zone(run,'ice',prop,at(prop,heading,225),88,24);feedback(run,58,'冰栅 · 截弹',prop);
 }
 state.hold=0;play(player,id,24,6);return id;
}
export function skillBranch(run,aim,heading){
 const state=run.fight,player=run.p;
 const ground=run.hazards.find(item=>item.cable&&item.fixed&&!item.done&&!item.grounded&&dist(aim,item)<item.r);
 play(player,30+18*run.weapon,20,5);
 if(ground){ground.grounded=true;feedback(run,56,'接地 · 免疫雷击',ground);return true}
 if(run.weapon===1&&state.loaded&&state.direction==='side'){
  const center=at(player,heading,98);
  zone(run,'snare',at(center,heading-PI/2,122),at(center,heading+PI/2,122),196,22);
  play(player,53,20,5);state.loaded=0;feedback(run,0,'布索 · 横流可拖网');return true;
 }
 return false;
}
export function attackBranch(run,aim,heading){
 const player=run.p,state=run.fight,weapon=run.weapon,dir=state.direction;
 const previous=state.lastHit&&state.frame-state.lastHit.frame<56?state.lastHit:null;
 const shattered=state.broken&&state.frame-state.broken.frame<65&&byId(run,state.broken.id);
 const dash=state.dodge&&state.frame-state.dodge.frame<=22?state.dodge:null;
 let id=18+18*weapon+player.combo;
 if(shattered&&[dir==='front',dir==='back',dir==='side'][weapon]){
  state.broken=null;id=36+18*weapon;
  if(!weapon){
   if(shattered.crown)move(player,angle(player,shattered),max(0,dist(player,shattered)-123));
   else Object.assign(shattered,bound(at(player,angle(player,shattered),103)));
   feedback(run,23,'碎甲 · 钩拉',shattered);
  }else if(weapon===1){state.piercer=true;feedback(run,34,'回收 · 穿盾弹')}
  else{shattered.sealed=true;feedback(run,45,'封印 · 禁止修复',shattered)}
 }else if(dash){
  state.dodge=null;
  const enemy=byId(run,dash.source);
  if(dash.perfect){
   id=26+18*weapon;
   if(!weapon&&enemy){
    player.strike=angle(player,enemy);stagger(run,enemy,.65);enemy.turnAgain=false;
    run.orders=run.orders.filter(order=>order.id!==enemy.id);feedback(run,20,'回切 · 断招',enemy);
   }else if(weapon===1){
    player.strike=dash.reverse;fireBolt(run,dash.reverse,2200,15,92);run.shots.at(-1).silence=true;
   }else if(weapon===2){
    let count=0;
    for(const shot of run.shots)if(shot.hostile&&dist(shot,player)<=305){shot.life=0;count++}
    if(count){state.satellites=90;state.stored=count;feedback(run,42,'逆旋 · 截获 '+count)}
   }
  }else if(!weapon&&dir==='front'){
   id=25;
   const end=at(player,heading,135);
   const enemy=run.enemies.filter(other=>active(other)&&other.shell&&segment(player,end,other,other.r+25)).sort((left,right)=>dist(player,left)-dist(player,right))[0];
   if(enemy){move(player,heading,max(0,dist(player,enemy)-enemy.r-38));enemy.locked=32;feedback(run,19,'贯斩 · 锁向',enemy)}
   else move(player,heading,86);
  }else if(weapon===1&&dash.side){
   id=43;zone(run,'cross',dash,at(player,heading,385),83,25);zone(run,'cross',player,at(dash,heading,385),83,25);
   feedback(run,30,'侧闪 · 交叉火线');
  }else if(weapon===2&&state.marks.length){
   const mark=state.marks.slice().sort((left,right)=>dist(left,player)-dist(right,player))[0];
   Object.assign(mark,point(player));id=61;feedback(run,41,'拖环 · 移印');
  }
 }else if(state.pressed&&player.combo===2&&previous&&dir==='side'){
  if(!weapon)id=33;
  if(weapon===1){
   const other=nearest(run,previous,byId(run,previous.id));
   if(other&&dist(previous,other)<390){player.strike=angle(player,other);state.guide=other.id;feedback(run,26,'偏射 · 侧敌锁定',other)}
  }
 }else if(state.pressed&&player.combo===3&&dir==='back'&&weapon!==2){
  if(!weapon)id=34;
  else{id=51;move(player,heading,-92);feedback(run,27,'后坐 · 跳射')}
 }else if(weapon===2&&player.combo===3&&state.marks.length===2){
  const [first,last]=state.marks;
  if(dir==='front'&&dist(first,last)>110){
   id=71;zone(run,'bridge',first,last,94,68);feedback(run,37,'双印 · 架桥',first);
  }else if(dir==='back'){
   const left=nearest(run,first),right=nearest(run,last,left);
   if(left&&right&&dist(first,left)<124&&dist(last,right)<124&&dist(left,right)>left.r+right.r&&
    !run.props.some(prop=>prop.hp>0&&(dist(prop,left)<prop.r+right.r||dist(prop,right)<prop.r+left.r))){
    const origin=point(left);Object.assign(left,point(right));Object.assign(right,origin);id=69;feedback(run,38,'双印 · 对调',right);
   }
  }
 }
 if(state.water){shoot(run,player,heading,730,14,69,false,cyan,'wave');state.water=false}
 play(player,id,Math.max(8,Math.round(player.attackTime*60)),!weapon?player.edge:weapon===1?2:9);
 return id;
}
export function attachBolt(run,shot,id){
 const state=run.fight;
 shot.standard=true;shot.clip=id;
 if(state.guide){shot.track=state.guide;shot.guided=true;state.guide=0}
 if(state.piercer&&id!==54){shot.piercer=true;state.piercer=false}
 if(state.stolen){shoot(run,run.p,run.p.strike,880,12,state.stolen*3,false,gold,'wave');state.stolen=0}
 if(!--state.ammo)state.reload=24;
}
export function boltContact(run,shot,enemy){
 if(shot.standard&&shot.ids.length===1){
  const first=shot.first;
  if(first){const line=zone(run,'line',first,enemy,106,14);line.seen.push(shot.ids[0],enemy.id);feedback(run,25,'贯穿 · 牵索',enemy)}
 }
 if(!shot.ids.length)shot.first=point(enemy);
 if(shot.silence){enemy.silent=true;feedback(run,31,'穿芯 · 哑火',enemy)}
 if(shot.pin){enemy.noEscape=true;feedback(run,32,'锁点 · 禁退',enemy)}
}
export function castContact(run,fieldHit){
 const state=run.fight,mark=state.marks.find(mark=>dist(mark,fieldHit)<104);
 if(mark){
  mark.life=120;mark.trap=true;feedback(run,36,'叠印 · 拘束',mark);
 }else{
  if(state.marks.length===2)state.marks.shift();
  state.marks.push({...point(fieldHit),life:120});
 }
 for(const enemy of run.enemies)if(active(enemy)&&dist(enemy,fieldHit)<=fieldHit.r+enemy.r){
  if(fieldHit.third&&enemy.brand>0){
   enemy.brand=0;field(run,fieldHit,119,Strike.ring,violet,.31,true);feedback(run,39,'复印 · 再燃',fieldHit);
  }else enemy.brand=120;
 }
}
