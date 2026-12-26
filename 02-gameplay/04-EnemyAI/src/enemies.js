import { PI, R, TAU, angle, at, bound, cyan, dist, event, hypot, max, min, move, pick, red, round, violet } from '../../../01-foundation/01-Core/src/primitives.js';
import { danger, shoot } from '../../03-Combat/src/projectiles.js';
import { hit } from '../../03-Combat/src/damage.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { animateEnemy, play } from '../../03-Combat/src/sequence.js';
import { afterRush, prepareEnemy, releaseEnemy, startPattern } from './counters.js';
import { canWindUp } from './opening.js';
import { Boons } from '../../05-Progression/src/rogue-boons.js';
import { Extended } from '../../06-Balance/src/balance.js';
import { stageOf } from '../../../03-world/08-Level/src/progress.js';
import { speedFactor } from '../../../03-world/07-Environment/src/pool-geometry.js';

function spawn(r,kind,pos,elite=false){
 const boss=false,lv=r.room-1,d=r.difficulty;
 const base=[207,126,180][kind];
 const hp=round(base*(boss?1:1+.172*lv+.009*lv*lv)*(elite?3.7:1)*(1+d*.29));
 const o=bound({id:r.uid++,kind,x:pos.x,y:pos.y,a:angle(pos,r.p),r:[23,17,18][kind]*(elite?1.35:1),hp,max:hp,elite,boss,phase:1,
  burn:0,chill:0,stun:0,flash:0,spawn:boss?1.45:.71,wind:0,attack:0,moving:false,combo:0,mark:0,freeze:0,heat:0,
  cd:boss?.75:.28+R(r)*.73,speed:[80,145,78][kind]*(1+.067*d+.018*lv)*(elite?1.17:1),rush:0,exposed:0,ward:0});
 if(elite){o.sigil=pick(r,['焰心','追猎','冰魄']);o.sigilTime=3.4;if(o.sigil==='追猎')o.speed*=1.31}
 r.enemies.push(o);event(r,'spawn',o);return o
}
function distant(r,a,range=560){
 let q=bound(at(r.p,a,range));
 for(let j=0;dist(q,r.p)<280&&j<6;j++)q=bound(at(r.p,a+j*1.07,range));
 return q
}
function gateAI(r,o,dt,reserve){
 const p=r.p,k=o.kind,l=dist(o,p),a=angle(o,p),s=o.id%2?1:-1;
 if(o.rush>0){o.rush-=dt;move(o,o.a,dt*1250*speedFactor(r.levelState,o,o.a));o.moving=true;if(r.fight)afterRush(r,o);return}
 if(o.wind>0||o.attack>0)return;
 if(!o.locked&&!o.bite)o.a=a;
 if(r.fight){
  if(startPattern(r,o,l,reserve))return;
  if(l>(k===2?244:o.crown?230:k===1?219:131)||k===2){
   const turn=k===2?(l<248?PI:l<484?s*1.23:.15):k===1&&l>295?s*.39:0;
   if(k===2&&turn===PI&&o.noEscape){o.noEscape=false;o.cd=max(o.cd,.63);o.stun=.43;return}
   move(o,a+turn,dt*o.speed*(o.chill?.58:1)*speedFactor(r.levelState,o,a+turn));o.moving=true;
  }
  return;
 }
 // Lock the three missile lanes once. Strafe across them or close in and interrupt.
 if(o.crown&&o.cd<=0&&o.volley%3===0&&reserve(o)){
  const wind=o.rage?.86:1.08;
  o.volley++;o.wind=o.windMax=wind;o.cd=wind+(o.rage?.79:1.04);o.strikeType=4;
  for(const j of [-1,0,1]){
   const lane=danger(r,o,'line',35,wind,0,a+j*.233,1058,0,o.id);
   lane.rocket=true;lane.gold=true;lane.life=.09
  }
  event(r,'wingLock',o,{a},'#ff5b25');return
 }
 const reach=k===0?(o.crown?324:195):k===1?400:895;
 if(l>reach||o.cd>0||!reserve(o)){
  if(l>reach*.68||k===2){
   const turn=k===2?(l<248?PI:l<484?s*1.23:.15):k===1&&l>295?s*.39:0;
   move(o,a+turn,dt*o.speed*(o.chill?.58:1));o.moving=true
  }
  return
 }
 const w=k===0?(o.crown?.95:.83):k===1?.65:.94;
 o.volley++;o.wind=o.windMax=w;o.cd=w+[1.18,1.23,2.32][k];o.strikeType=k;
 const lead=bound({x:p.x+(p.vx||0)*(k===1?.33:.47),y:p.y+(p.vy||0)*(k===1?.33:.47)});
 if(k===0){
  if(o.crown&&o.volley%3===2){
   const h=danger(r,o,'line',81,w,37,a,543,0,o.id);
   h.gold=true;h.molten=true;o.strikeType=5;event(r,'cleaver',o,{a},'#ff4b17');return
  }
  const full=o.crown;
  const center=full?o:at(o,a,min(l,99));
  const h=danger(r,center,'circle',full?352:o.crown?235:172,w,o.crown?43:25,0,0,0,o.id);
  h.gold=true;o.strikeType=full?3:0
 }else if(k===1){
  o.a=angle(o,lead);
  danger(r,o,'line',66,w,19,o.a,445,0,o.id).gold=true
 }else{
  danger(r,lead,'circle',153,w,20,0,0,0,o.id).lantern=true
 }
}
function monsters(r,dt){
 // Reserve a lane for the full wind-up. Existing attacks count before new contenders.
 const budget=r.levelState?.id?[Extended.limits[stageOf(r)-1],1]:[3,1,4],lane=o=>o.elite?1:r.levelState?.id?0:o.kind===2?2:0;
 for(const o of r.enemies)if(!o.dead&&!o.boss&&(o.wind>0||o.attack>0||o.rush>0))budget[lane(o)]--;
 function reserve(o){const k=lane(o);if(budget[k]<=0||!canWindUp(r,o))return false;budget[k]--;return true}
 const p=r.p,d=r.difficulty;
 for(let o of r.enemies){
  if(o.dead)continue;
  if(r.fight){
   animateEnemy(o);
   if(o.bells&&--o.bells===103)play(o,103,51,47);
  }
  if(o.sluice){
   // Smooth the stop without continuing to advance the planted leg.
   o.step=min(1,max(0,(o.step||0)+(o.moving?dt*9:-dt*7)));
  }
  if(o.recoil>0)o.recoil=max(0,o.recoil-dt);
  if(o.crown&&r.levelState?.id==='B7'){
   if(o.resist>0){o.resist--;o.freeze=o.stun=0}
   else if(o.freeze>0||o.stun>0){o.resist=216;o.stun=Math.min(.48,Math.max(o.stun,o.freeze));o.freeze=0;o.cd=Math.max(.53,o.cd)}
  }
  if(o.sluice&&o.wind>0&&(o.freeze>0||o.stun>0)){
   o.wind=0;r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done)
  }
  if(o.knock>0){move(o,o.pushAngle,o.knock*dt);o.knock=o.knock>4?o.knock*.85:0}
  let winding=o.wind>0,k=o.kind;
  if(!o.sluice&&o.moving&&!o.stun&&!o.freeze)o.gait=((o.gait||0)+dt*o.speed/(k===1?84:77))%1;
  if(o.castTime>0)o.castTime-=dt;
  for(let f of ['freeze','chill','burn','stun','flash','spawn','wind','attack','cd','exposed','ward'])o[f]=max(0,o[f]-dt);
  if(o.burn>0&&(o.heat-=dt)<=0){o.heat=.5;hit(r,o,max(4,r.b[0]*.5)*(r.rogue?Boons.burn(r):1),red,false)}
  o.moving=false;
  if(r.fight&&o.sluice&&prepareEnemy(r,o,dt))continue;
  if(o.dead||o.training||o.seal||o.bound||o.spawn||o.stun||o.freeze||o.ward)continue;
  if(o.sluice){
   if(r.fight&&winding&&!o.wind)releaseEnemy(r,o);
   else if(winding&&!o.wind){
    o.attack=k===0?.51:.36;
    if(k===1){o.rush=.33;o.exposed=1.1}
    if(k===2)for(const turn of [-.25,0,.25])shoot(r,o,o.a+turn,368,12,15,true,red,'fire')
   }
   const x0=o.x,y0=o.y;
   gateAI(r,o,dt,reserve);
   if(o.moving){
    const dx=o.x-x0,dy=o.y-y0;
    o.gait=((o.gait||0)+hypot(dx,dy)/Launcher.fit(o).stride)%1;
    o.travel=Math.atan2(dy,dx)
   }
   continue
  }
  if(o.elite&&(o.sigilTime-=dt)<=0){
   o.sigilTime=6.85;
    if(o.sigil==='焰心')danger(r,o,'ring',240,1.24,17,0,0,96,o.id);
    if(o.sigil==='追猎')danger(r,p,'circle',103,1.17,18,0,0,0,o.id);
   if(o.sigil==='冰魄')for(let n=0;n<10;n++)shoot(r,o,n*TAU/10,164,10,10,true,cyan,'fire')
  }
  if(winding&&!o.wind){
   o.attack=o.boss?.53:.286;
   if(k===1){o.rush=.18;o.exposed=1.64}
   if(k===2){
    const count=o.elite?3:1;
    for(let i=0;i<count;i++)shoot(r,o,o.a+((i-(count-1)/2)*.23),252+d*22,10,11,true,red,'fire')
   }
  }
  if(o.rush>0){o.rush-=dt;move(o,o.a,dt*(1151));o.moving=true;continue}
  if(o.wind||o.attack)continue;
  let a=o.a=angle(o,p),l=dist(o,p),v=o.speed*dt*(o.chill?.58:1);
  const range=[80,221,554][k];
  if(l>range||o.cd>0){
   let flee=(k===2)&&l<236;
   if(l>range*.68||flee){
    let walk=a+(flee?PI:l<range&&k>1?1.1:0);
    move(o,walk,v);o.moving=true
   }
   continue
  }
  let wind=[.57,.55,.53][k]*(1-.065*d)*(o.elite?.9:1);
  if(!reserve(o))continue;
  wind=max(wind,.5);
  let n=round([12,10,11][k]*(o.elite?1.45:1));
  o.wind=o.windMax=wind;o.cd=wind+([1.12,1.54,2.06][k]*(1-.08*d))/3;
  if(k===0)danger(r,at(o,a,54),'circle',75,wind,n,0,0,0,o.id).gold=true;
  if(k===1)danger(r,o,'line',32,wind,n,a,225,0,o.id).gold=true;
 }
 // Let a dash or a hound's charge cross. Keep ordinary steps outside the
 // chassis. A braced attacker keeps its floor telegraph in place.
 if(r.sluice&&p.dashing<=0){
  for(const o of r.enemies){
   if(o.dead||!o.sluice||o.rush>0||o.spawn>.22)continue;
   const fit=Launcher.fit(o),d=dist(o,p),gap=fit.stance+28-d;
   if(gap<=0)continue;
   const a=angle(o,p),braced=o.wind>0||o.attack>0||o.crown;
   const lift=min(gap,max(fit.hit+24-d,min(gap*dt*24,9)));
   const split=braced?1:.45;
   move(p,a,lift*split);
   if(!braced)move(o,a+PI,lift*(1-split))
  }
 }
 // A light separation impulse keeps a readable lane around each enemy.
 for(let i=0;i<r.enemies.length;i++){
  const a=r.enemies[i];if(a.dead||a.rush||a.wind)continue;
  for(let j=i+1;j<r.enemies.length;j++){
   const b=r.enemies[j],d=dist(a,b);
   const width=a.sluice&&b.sluice?Launcher.fit(a).stance+Launcher.fit(b).stance:a.r+b.r;
   const push=(width+5-d)*dt*(a.sluice?8:4);
   if(push<=0||b.dead)continue;
   const v=angle(a,b);
   if(!a.boss&&!a.seal)move(a,v,-push);
   if(!b.boss&&!b.seal&&!b.wind)move(b,v,push)
  }
 }
}

export { spawn, distant, gateAI, monsters };
