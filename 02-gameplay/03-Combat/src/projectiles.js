import { Tune } from '../../06-Balance/src/balance.js';
import { TAU, abs, angle, at, atan2, cl, cos, cyan, dist, event, gold, hypot, max, min, move, red, sin } from '../../../01-foundation/01-Core/src/primitives.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { Enc, switchTools } from '../../../01-foundation/01-Core/src/systems.js';
import { chain, hit, hurt, nova } from './damage.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';
import { redirect } from './interactions.js';
import { boltContact, castContact } from './branches.js';
import { feedback } from './sequence.js';
import { resolveWarning } from '../../04-EnemyAI/src/counters.js';
import { contact } from './contact.js';
import { terrainShot, conducts, steamHit } from '../../../03-world/09-Mechanism/src/pool-mechanisms.js';
import { blocked } from '../../../03-world/07-Environment/src/pool-geometry.js';

function shoot(r,q,a,spd,rad,amount,hostile,color,kind='bolt',pierce=1){
 r.shots.push({source:hostile?q.id||0:0,x:q.x,y:q.y,vx:cos(a)*spd,vy:sin(a)*spd,r:rad,amount,hostile,color,kind,pierce,ids:[],life:hostile?6:2.85})
}
function fireBolt(r,angle,spd,rad,power){
 const tip=Launcher.position(r,r.p.strike);
 shoot(r,tip,angle,spd,rad,power,false,cyan,'bolt',3);
 const s=r.shots.at(-1);
 s.lift=tip.lift;s.breech=[r.p.x,r.p.y];s.range=0;
 if(r.fight)event(r,'boltStart',tip,{a:angle});
}
function hazardSector(r,q,shape,a,inner,radius){
 const p=r.p||{x:0,y:0},dx=(q?.x||0)-p.x,dy=(q?.y||0)-p.y,d=Math.hypot(dx,dy);
 if(shape==='ring'){
  if(d<=Math.max(0,(inner||0)-p.r*.47))return 'ring-inner';
  if(d<=radius+p.r*.47)return 'ring-outer';
  return 'center';
 }
 if(d<p.r*.9)return 'center';
 if(Math.abs(dx)>=Math.abs(dy))return dx<0?'left':'right';
 return dy<0?'north':'south';
}
function danger(r,q,shape,radius,delay,dmg,a=0,len=0,inner=0,source=0,meta=null){
 delay=max(delay,.5);
 const room=r.room;
 const motif=meta?.motif||(source?'enemy':'hazard');
 const sector=meta?.sector||hazardSector(r,q,shape,a,inner,radius);
 let h={x:q.x,y:q.y,shape,r:radius,delay,total:delay,damage:dmg,life:.21,hostile:true,color:"#ff2e4d",a,len,inner,source,room,motif,sector,done:false};
 r.hazards.push(h);
 const fields={room,motif,shape,sector,r:radius,delay,a,len,inner,source};
 event(r,'warn',q,fields);
 event(r,'threatWarning',q,fields,'#ff2e4d');return h
}
function contains(h,p){
 if(h.conductive)return conducts(h,p);
 const d=dist(h,p);if(h.shape==='circle')return d<=h.r+p.r*.47;
 if(h.shape==='ring')return d>=h.inner-p.r*.47&&d<h.r+p.r*.47;
 const x=p.x-h.x,y=p.y-h.y,u=cos(h.a),v=sin(h.a);
 if(h.travel)return abs(x*u+y*v-h.front)<=h.span+p.r*.5&&abs(y*u-x*v)<=h.r+p.r*.5;
 return x*u+y*v>=-p.r*.3&&x*u+y*v<=h.len+p.r*.3&&abs(y*u-x*v)<=h.r+p.r*.5
}
function field(r,q,radius,damage,color,delay=0,secondary=false,stun=0,art=''){
 r.hazards.push({x:q.x,y:q.y,shape:'circle',r:radius,delay,total:delay,damage,life:.18,hostile:false,color,a:0,len:0,inner:0,done:false,secondary,stun,art})
}
function target(r,far=false){
 return r.enemies.filter(o=>!o.dead&&!o.bound).sort((a,b)=>(dist(a,r.p)-dist(b,r.p))*(far?-1:1))[0]
}
function projectiles(r,dt){
 const p=r.p;
 for(let s of r.shots){
  if(r.fight&&redirect(r,s))continue;
  if(s.track){
   const o=r.enemies.find(e=>e.id===s.track&&!e.bound&&!e.dead)||target(r);
   if(o){
    const a=angle(s,o),cur=atan2(s.vy,s.vx);
    const h=cur+cl(atan2(sin(a-cur),cos(a-cur)),dt*(s.guided?8.75:4.6));
    const speed=r.fight&&s.lift!=null?hypot(s.vx,s.vy):s.guided?814:492;
    s.vx=speed*cos(h);s.vy=speed*sin(h)
   }
  }
  let previous=null;
  if(!s.breech){
   previous={x:s.x,y:s.y};
   s.x+=s.vx*dt;s.y+=s.vy*dt;
   if(s.lift!=null)s.range+=hypot(s.vx,s.vy)*dt;
   s.life-=dt
  }
  if(r.levelState?.id&&terrainShot(r,s,previous))continue;
  if(r.props.length&&Enc.impact(r,s,dt)){s.life=0;continue}
  if(s.hostile){
   const range=dist(s,p);
   if(range<s.r+p.r&&r.dome<=0){
    {hurt(r,s.amount,s,previous);s.life=0}
   }
   if(r.dome>0&&range<163){
    const v=target(r),a=v?angle(s,v):atan2(-s.vy,-s.vx);
    Object.assign(s,{life:2.1,vx:cos(a)*744,vy:sin(a)*744,hostile:false,color:gold,kind:'bolt',secondary:true,amount:s.amount*7});
    event(r,'glass',s,{},gold)
   }
  }else for(let o of r.enemies){
   if(o.dead||o.bound||o.spawn>.23||s.ids.includes(o.id)||!Launcher.touches(s,o,r.fight?previous:null))continue;
   if(r.fight){if(s.ignite)o.burn=3;boltContact(r,s,o)}
   hit(r,o,s.amount,s.color,!s.secondary&&s.kind!=='wave',undefined,s,r.p,previous);s.ids.push(o.id);
   if(s.split>0){
    const targets=r.enemies.filter(v=>!v.bound&&v!==o&&!v.dead&&dist(o,v)<473).sort((x,y)=>dist(o,x)-dist(o,y)).slice(0,s.split);
    for(let q of targets){
     shoot(r,o,angle(o,q),701,8,Tune.runeHit[3],false,cyan,'bolt',1);
     let v=r.shots.at(-1);v.track=q.id;v.ids.push(o.id);v.guided=v.secondary=true
     if(r.fight){v.origin=contact(o,r.p,s,previous);event(r,'split',o,{surface:v.origin,a:angle(o,q),targetX:q.x,targetY:q.y})}
    }s.split=0
   }
   if(--s.pierce===0){s.life=0;break}
  }
  if(s.breech)delete s.breech
 }
 r.shots=r.shots.filter(s=>s.life>0&&(r.fight?abs(s.x)<1650&&abs(s.y)<1150:abs(s.x)<940&&abs(s.y)<710));
 for(let h of r.hazards){
  if(h.delay>0)h.delay-=dt;
  if(h.cable&&!h.done)Lockworks.lock(r,h,switchTools);
  if(h.delay>0)continue;
  h.life-=dt;
  if(h.travel){
   h.front=h.len*(1-max(0,h.life)/h.travel);
   if(!h.done){h.done=true;event(r,'surge',h,{},cyan)}
   if(r.fight&&p.dashing>0){
    const along=(p.x-h.x)*cos(h.a)+(p.y-h.y)*sin(h.a)-h.front;
    if(h.enter==null)h.enter=along;
    if(h.enter*along<0&&abs(h.enter-along)>2*h.span&&abs(cos(p.dashAngle-h.a))>.65&&!h.gap){
     h.gap={x:p.x,y:p.y};feedback(r,57,'穿浪 · 缺口');
    }
   }else if(r.fight)h.enter=null;
   if(!h.touched&&contains(h,p)&&(!h.gap||dist(h.gap,p)>88)){
    h.touched=true;if(h.serial)for(const other of r.hazards)if(other.crest&&other.serial===h.serial)other.touched=true;
    hurt(r,h.damage,h)
   }
   continue
  }
  if(h.persistent&&h.done&&contains(h,p))hurt(r,h.damage,h);
  if(!h.done){
   h.done=true;
   if(h.hostile){
    let owner=h.source&&r.enemies.find(o=>o.id===h.source);
    if(h.source&&(!owner||owner.dead||owner.stun||owner.freeze)){h.life=0;continue}
    if(h.rocket){
     const from=at(owner,h.a,Math.min(53,dist(owner,p)*.45));
     from.id=owner.id;shoot(r,from,h.a,owner.rage?642:542,11,21,true,red,'fire');
     r.shots[r.shots.length-1].rocket=true;
     if(r.fight)r.shots.at(-1).wing=h.wing;
     if(Math.abs(h.a-owner.a)<.012)event(r,'wingFire',owner,{a:h.a},'#ff7840');
     continue
    }
    if(h.steam)steamHit(r,h,contains);
    if(owner&&r.levelState?.id&&blocked(r.levelState,owner,p))continue;
    if(r.fight)resolveWarning(r,h,owner,contains(h,p));
    if(contains(h,p)&&!h.grounded)hurt(r,h.damage,h);
    if(h.molten)event(r,'fault',h,{r:h.r,len:h.len,a:h.a},'#ff5f22');
    if(h.cable){if(r.status==='play')Lockworks.detonate(r,h,switchTools)}
    else if(h.motif==='meteor')event(r,'meteor',h,{r:h.r},red);
    else if(h.motif==='ice'&&h.shape==='circle')event(r,'hail',h,{r:h.r},cyan);
    else if(h.shape==='circle'&&h.r>94)event(r,'slam',h,{r:h.r},red);
   }else{
    if(r.fight&&(h.art||h.castId))event(r,'fieldStrike',h,{art:h.art||'R04',r:h.r});
    if(r.fight&&h.castId)castContact(r,h);
    if(r.fight&&h.art==='rain')r.fight.damageType='ult';
    nova(r,h,h.r,h.damage,h.color,h.stun||0,0,!h.secondary);
    if(r.fight)r.fight.damageType=null;
   }
  }
 }
 r.hazards=r.hazards.filter(h=>h.life>0);
 for(let cmd of r.orders){
  if(cmd.type==='gravity'){
   cmd.t-=dt;
   for(let o of r.enemies)if(!o.boss&&!o.seal&&dist(cmd,o)<285)move(o,angle(o,cmd),min(dist(o,cmd),dt*348));
  }else if((cmd.time-=dt)<=0){
   if(cmd.type==='tempest'){chain(r,p,99);continue}
   const o=r.enemies.find(u=>u.id===cmd.id);if(!o)continue;
   for(let j=0;j<cmd.n;j++)shoot(r,o,cmd.a+TAU*j/cmd.n,201,10,17,true,cyan,'fire')
  }
 }
 r.orders=r.orders.filter(c=>c.type==='gravity'?c.t>0:c.time>0)
}

export { shoot, fireBolt, danger, contains, field, target, projectiles };
