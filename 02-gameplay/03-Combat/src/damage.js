import { PI, R, angle, atan2, bound, cos, cyan, dist, event, floor, gold, max, min, mint, red, round, say, sin, violet } from '../../../01-foundation/01-Core/src/primitives.js';
import { Enc, tideTools } from '../../../01-foundation/01-Core/src/systems.js';
import { finish } from '../../../03-world/08-Level/src/rooms.js';
import { contains, danger, field } from './projectiles.js';
import { shatter } from './weapons.js';
import { Boons } from '../../05-Progression/src/rogue-boons.js';
import { Tides } from '../../05-Progression/src/tides.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { play, freeze } from './sequence.js';
import { dodge, impactRules, protect, schoolKill } from './interactions.js';
import { intercept } from '../../04-EnemyAI/src/counters.js';
import { contact } from './contact.js';
import { Tune, Extended } from '../../06-Balance/src/balance.js';
import { finalStage, stageOf } from '../../../03-world/08-Level/src/progress.js';

function restore(r,n,free=false){if(r.rogue)n=max(1,round(n*Boons.mending(r)));const p=r.p;if(p.hp>=p.max)return;p.hp=min(p.max,p.hp+n);if(n>3)event(r,'mend',p,{amount:n},mint)}
function heal(r){
 if(r.status!=='play'||r.levelState?.transition||r.execution||!r.heals||r.p.hp>=r.p.max)return false;
 r.heals--;restore(r,round(r.p.max*.35*(r.rogue?.relics.includes('flask')?1.5:1)),true);
 if(r.fight){r.fight.potion=true;play(r.p,18,26,10)}
 return true
}
function shield(r,n){
  const old=r.p.shield;
  r.p.shield=min(round(r.p.max*.42),old+n);
  if(r.p.shield>old)event(r,'barrier',r.p,{value:r.p.shield-old},cyan);
  if(r.rogue&&r.p.shield>old)Boons.shielded(r)
 }
function charge(r,amount){r.p.ult=min(100,r.p.ult+amount*r.p.charge)}
function perish(r,o){
 if(o.dead)return;o.dead=true;
 if(r.fight)schoolKill(r,o);
 if(o.crown){
  const p=r.p,a=angle(p,o);
  r.execution={id:o.id,x:o.x,y:o.y,sx:p.x,sy:p.y,a,facing:o.a,t:0,impact:o.judged?.55:0,span:o.judged?1.48:.67,manual:!!o.judged};
  if(r.fight&&o.judged){
   p.action='execution';p.strike=a;p.attack=p.attackTime=r.execution.span;p.finishKey=.55/p.attackTime;p.pose=null;
   p.pending=null;p.dashing=0;
  }
  if(o.judged&&r.weapon===0){
   const approach=r.fight?-145:105;
   p.x=o.x+cos(a)*approach;p.y=o.y+sin(a)*approach;bound(p)
  }
  p.execute=p.edge=p.holdTime=p.drawReady=p.clash=p.reprise=0;p.inv=max(p.inv,.34);
  event(r,o.judged?'closeIn':'gateFinish',o,{a,r:201,arm:r.weapon,manual:!!o.judged},gold);
  r.hazards=r.hazards.filter(h=>!h.hostile);r.shots=r.shots.filter(h=>!h.hostile);
  // The drones on the last wave lose power with the reactor.
  if(finalStage(r))for(const add of r.enemies)if(add!==o&&add.sluice&&!add.dead&&!add.crown){add.hp=0;perish(r,add)}
 }
 if(o.sluice)r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done);
 const m=r.meta,b=r.b;
 if(r.sets[5]>=9)r.blades=min(24,r.blades+(r.levelState?5:1));
 r.kills++;r.stageKills++;m.kills++;m.bestiary[o.kind]++;
 const ash=o.boss?38:o.elite?12:(r.kills%3===0?1+(o.kind>=3?1:0):0);
 const amt=ash+(o.boss||o.elite||ash>0?r.difficulty:0);r.ash+=amt;m.ash+=amt;
 r.xp+=o.sluice?(o.crown?38:11):o.elite?42:o.kind>=3?5:3.5;charge(r,o.elite?26:1.35);
 event(r,o.elite?'elite':'kill',o,{id:o.id,kind:o.kind,a:o.a,elite:o.elite,crown:!!o.crown,sluice:!!o.sluice,shellMax:o.shellMax,push:o.pushAngle??angle(r.p,o),force:o.force||.4},o.elite?gold:red);
 if(o.elite&&!o.crown&&r.difficulty)danger(r,o,'circle',155,.94,23);
 if(r.rogue)Boons.slain(r,o);
 if(b[14]&&r.kills%7===0)restore(r,b[14]);
 if(r.sets[0]>=3&&o.burn>0)nova(r,o,146,56,red);
 if(b[2]){
  event(r,'boom',o,{r:129},red);
  for(const u of r.enemies)if(u.hp>0&&dist(u,o)<129+u.r){u.burn=3;hit(r,u,b[2],red,false)}
 }
}
function chain(r,o,power){
 if(r.rogue)power*=Boons.arc(r);
 const seen=new Set();let q=o;
 for(let j=0;j<5;j++){
  let target=null,d=j?315:700;
  for(let u of r.enemies)if(!seen.has(u.id)&&!u.bound&&u.hp>0&&!u.spawn&&dist(u,q)<d){d=dist(u,q);target=u}
  if(!target)return;
  event(r,'chain',q,{targetX:target.x,targetY:target.y},violet);seen.add(target.id);
  hit(r,target,power,violet,false,r.b[9]>0,null,q);if(r.rogue)Boons.struck(r,target);q=target
 }
}
function moon(r){return r.sets[3]>=9&&r.p.hp<r.p.max*.35}
function drainMultiplier(r){
 if(!moon(r))return 1;
 return r.mode==='extended'?Extended.resonance.moonDrain:3;
}
function hit(r,o,amount,color=gold,primary=true,canCrit=primary,projectile=null,source=r.p,previous=null){
 if(o.dead||o.bound||o.hp<=0||o.spawn>.23||o.ward>0||r.status!=='play')return;
 const p=r.p,b=r.b;
 const surface=r.fight?contact(o,source,projectile,previous):null;
 const bolt=primary&&r.mode==='extended'&&r.weapon===1&&(projectile?.kind==='bolt'||r.fight?.damageType==='charge');
 const lift=r.rogue?Boons.outgoing(r,o,color,primary,projectile):1;
 const strongBolt=bolt&&(projectile?.combo===3||projectile?.piercer||r.fight.damageType==='charge');
 if(r.fight&&primary){
  amount=intercept(r,o,amount,projectile);
  if(!amount||o.dead)return;
  impactRules(r,o,r.fight.damageType,projectile);
 }
 if(o.shell&&primary&&r.tide.counter>0)shatter(r,o,1,true,surface);
 if(o.shell&&primary&&p.action==='ult'&&p.attack>0)shatter(r,o,3,true,surface);
 if(primary){
  if(b[0])o.burn=3;
  if(b[4]||r.sets[1]>=3){
   o.chill=2;
   if(++o.mark%(r.sets[1]>=3?4:5)===0){
    o.freeze=o.boss?.23:o.lord?.48:1.8;o.frigid=true;
    if(r.sets[1]>=6)nova(r,o,177,r.sets[1]>=9?270:135,cyan)
   }
   if(r.sets[1]>=3)amount*=1.18
  }
  if(o.dead||o.bound||o.ward>0)return;
  const brittle=o.freeze>0&&o.frigid;
  amount+=(b[1]*(o.burn>0?2:1)+b[4]+b[5]*(brittle?8:1)+p.max*b[15]*.01*(r.weapon===0?2:1))*(r.weapon===1?Tune.boltBonusScale:1);
  if(brittle)o.frigid=false;
  amount=Tides.hit(r,o,amount,tideTools);
  if(o.dead||o.bound||o.ward>0||r.status!=='play')return;
 }
 const crit=canCrit&&R(r)<p.crit+(r.rogue?Boons.crit(r):0);
 const blocked=o.kind===3&&o.exposed<=0&&cos(angle(o,p)-o.a)>.62;
 const fractureBoost=o.fracture>0?1.35:1;
 let value=max(1,round(amount*lift*(moon(r)?2:1)*fractureBoost*(r.surge>0?1.27:1)*(crit?p.critMult:1)*(p.power+b[13]*(p.hp<p.max*.5?2:1)+((p.shield&&b[18])?12:0))*.01*(blocked?.46:1)));
 if(o.shell&&o.exposed<=0&&!projectile?.piercer){
  const rear=cos(angle(o,p)-o.a)<-.38;
  value=max(1,round(value*(rear?.85:.22)))
 }
 const throne=o.crown&&r.levelState?.id==='B7';
 if(throne){
  // Burn and chill share one vulnerability. Resolve it after the primary hit applies status.
  const exposed=(o.burn>0||o.chill>0)?Extended.resonance.exposed:1;
  value=Math.max(1,Math.round(value*Extended.boss.damageScale[r.weapon]*exposed));
 }
 if(throne&&!o.rage)value=min(value,o.hp-Math.floor(o.max*Extended.boss.threshold));
 if(!o.training){o.hp-=value;r.peak=max(r.peak||0,value);r.meta.recordHit=max(r.meta.recordHit||0,value)}
 const heavy=primary&&r.weapon===0&&(p.combo===3||p.action!=='attack'||p.rushStrike);
 if(r.mode === 'extended'&&r.fight&&value>0){
  if(r.fight.broken?.frame===r.fight.frame)freeze(r,5);
  else if(crit||heavy){
   freeze(r,4);
   if(bolt)r.fight.lastStop=r.fight.frame;
  }
 }
 const a=angle(p,o);
 if(primary||crit){
  o.force=bolt?(strongBolt||crit?.88:.62):o.shell?.23:heavy?1:crit?.88:primary&&p.pose?.78:r.weapon===1?.38:.56;
  o.recoil=o.hitSpan=.132+.124*o.force;
  o.pushAngle=bolt&&projectile?.vx!=null?atan2(projectile.vy,projectile.vx):a;
  if(!o.shell&&!o.elite&&!o.boss&&!o.training&&!o.seal){
   o.knock=bolt?(strongBolt||crit?168:118):heavy?285:66;
   if(heavy){
    o.stun=max(o.stun,.35);o.wind=o.rush=0;
    if(o.sluice)r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done)
   }
  }
 }
 o.flash=.067;
 event(r,'hit',o,{value,crit,id:o.id,a,heavy:!!heavy,primary,plate:!!o.shell,force:o.force,arm:r.weapon,kind:o.kind,contactHeight:o.sluice?Launcher.fit(o).strike:undefined},color);
 if(surface)Object.assign(r.events.at(-1),{surface,bolt:projectile?.lift!=null,fan:!!projectile?.fan,split:!!projectile?.split,weak:o.open>0,ultimate:r.fight.damageType==='ult'});
 if(o.crown&&!o.rage&&o.hp>0&&o.hp<=o.max*(throne?Extended.boss.threshold:.51)){
  o.rage=true;o.speed*=1.26;
  if(throne){
   r.levelState.phase=2;o.ward=Extended.boss.armFrames/60;
   o.freeze=o.stun=o.wind=o.attack=o.rush=o.knock=o.cover=o.burn=0;o.volley=0;
   r.hazards=r.hazards.filter(h=>!h.hostile);r.shots=r.shots.filter(s=>!s.hostile);
   event(r,'bossPhase',o,{phase:2,id:o.id});
  }
  if(r.fight){o.phase=2;o.cd=max(o.cd,2.15);o.bells=121;play(o,102,18,8)}
  const outer=danger(r,o,'ring',472,throne?Extended.boss.outer:1.12,27,0,0,191);
  const center=danger(r,o,'circle',183,throne?Extended.boss.inner:2.01,29);
  outer.bellPhase=1;center.bellPhase=2;center.lead=.89;
  event(r,'bell',o,{r:354});event(r,'reverberate',o,{id:o.id},gold)
 }
 if(o.hp<=0)perish(r,o);
 if(r.rogue&&r.status==='play')Boons.landed(r,o,value,crit,color,primary,projectile);
 if(primary){
  r.hits++;charge(r,(r.weapon===0?1.29:r.weapon===1?.84:1.07)+(crit?.74:0));
  const drainHits=r.mode==='extended'?Extended.resonance.drainHits:15;
  if(b[12]&&r.hits%drainHits===0)restore(r,b[12]*drainMultiplier(r));
  if(b[8]&&r.hits%3===0)chain(r,o,b[8]);
  const u=r.sets;
  if(u[0]>=6&&r.hits%5===0){nova(r,o,158,142,red);for(let e of r.enemies)if(dist(o,e)<158)e.burn=3}
  if(u[2]>=3&&crit&&r.locks[2]<=0){chain(r,p,64);r.locks[2]=1.2}
  if(u[2]>=9&&crit){
   const a=r.pillar;
   event(r,'thunder',o,{r:117},violet);field(r,o,117,113,violet,.09,true);
   if(a&&r.time-a.time<2.4&&dist(o,a)>28){
    event(r,'chain',a,{targetX:o.x,targetY:o.y},violet);
    const lane={...a,a:angle(a,o),len:dist(o,a),r:42,shape:'line'};
    for(const v of r.enemies)if(contains(lane,v))hit(r,v,84,violet,false)
   }
   r.pillar={x:o.x,y:o.y,time:r.time}
  }
  if(u[3]>=3&&r.hits%10===0)restore(r,(r.mode==='extended'?Extended.resonance.bloodHit:3)*drainMultiplier(r));
  if(u[4]>=6&&p.shield>0&&r.hits%4===0)nova(r,p,212,125,gold)
 }
}
function hurt(r,amount,src,previous=null){
 const p=r.p,b=r.b;
 if(r.status!=='play'||r.levelState&&(r.execution||r.levelState.transition))return;
 if(r.levelState?.id)amount*=Extended.damage[stageOf(r)-1];
 if(p.dashing>0){
  if(!p.evaded){
   if(r.fight)dodge(r,src);
   p.evaded=true;r.parries=(r.parries||0)+1;r.meta.totalParries++;
   if(r.sets[4]>=9)r.dome=2;
   if(!r.practice){p.reprise=1.45;p.marked=src.source||0}
   Tides.perfect(r,event);charge(r,12);event(r,'perfect',p,{a:p.dashAngle,r:99},cyan)
  }
  return
 }
 if(p.inv>0)return;
 const owner=src.source&&r.enemies.find(v=>v.id===src.source);
 const surface=r.fight?contact(p,src.vx!=null?src:owner||src,src.vx!=null?src:null,previous):null;
 const category=owner?.crown?'lord':owner?.shell?'armor':owner?.elite?'elite':
   owner?'mob':src.kind?'shot':'terrain';
 const limit={mob:.10,armor:.15,elite:.18,lord:.20,shot:.10,terrain:.15}[category];
 const raw=round(amount*r.armor*(1+r.difficulty*.19)*(p.poise>0?.66:1));
 const pressure=r.levelState?.id?Extended.pressure[stageOf(r)-1]:1;
 const cap=floor(p.max*min(r.difficulty?.4:.3,limit*pressure*(1+r.difficulty*.30)));
 let value=min(raw,cap);
 if(r.rogue)value=max(1,round(value*Boons.guard(r,owner)));
 const absorbed=min(value,p.shield);p.shield-=absorbed;value-=absorbed;
 if(r.fight){
  protect(r,src,absorbed);
  if(value||absorbed&&!p.shield){
   play(p,value>=p.max*.13||absorbed&&!p.shield?16:15,14,3);
   freeze(r,r.mode === 'extended'?(absorbed&&!p.shield?5:value>=p.max*.13?4:3):2);
  }
 }
 event(r,'damageBreakdown',p,{raw,cap,absorbed,value,broken:!!absorbed&&!p.shield,category,source:src.source||0});
 if(surface)r.events.at(-1).surface=surface;
 p.inv=.63;p.hp-=value;charge(r,5);
 if(value){
  p.flinch=.24;
  p.hurtAngle=owner?angle(owner,p):Number.isFinite(src.vx)?atan2(src.vy,src.vx):Number.isFinite(src.x)&&Number.isFinite(src.y)?angle(src,p):p.a+PI;
  event(r,'hurt',p,{value,a:p.hurtAngle},red)
  if(surface)r.events.at(-1).surface=surface;
 }else event(r,'glass',p,{absorbed},cyan);
 if(b[17]){nova(r,p,173,b[17],gold);shield(r,r.mode==='extended'?Extended.resonance.thornsShield:6)}
 if(r.sets[3]>=6&&r.locks[3]<=0&&p.hp>0&&p.hp<p.max*.35){
  const portion=r.mode==='extended'?Extended.resonance.pact:.25;
  r.locks[3]=45;restore(r,round(p.max*portion));p.inv=1.23;nova(r,p,320,159,'#d99aff');event(r,'bloodPact',p)
 }
 if(r.rogue)Boons.wounded(r,value,absorbed,owner);
 if(p.hp<=0&&!(r.rogue&&Boons.saved(r))){
  if(r.revive){p.hp=round(p.max*.45);p.inv=2.6;r.revive=0;event(r,'revive',p);event(r,'level',p)}else{p.hp=0;finish(r,false)}
 }
}
function nova(r,q,radius,amount,color=gold,stun=0,freeze=0,primary=false){
 event(r,'boom',q,{r:radius},color);
 if(primary||color===violet)Enc.smash(r,v=>dist(v,q)<=radius+v.r,amount);
 for(let o of r.enemies)if(dist(o,q)<=radius+o.r){
  if(stun&&!o.boss)o.stun=max(o.stun,o.lord?stun*.28:stun);
  if(freeze){o.freeze=max(o.freeze,o.boss?.24:o.lord?.52:freeze);o.frigid=true}
  hit(r,o,amount,color,primary,primary,null,r.fight?.damageType==='parry'||r.fight?.damageType==='follow'?r.p:q)
 }
}

export { restore, heal, shield, charge, perish, chain, moon, hit, hurt, nova };
