import { card, cost, data, equip, event, gold, max, meta, min, upgrade } from './primitives.js';
import { cycle, times } from '../../../03-world/08-Level/src/rooms.js';
import { Tides } from '../../../02-gameplay/05-Progression/src/tides.js';
import { Enc, installSystems, switchTools, tideTools } from './systems.js';
import { controls, vulnerable } from '../../../02-gameplay/03-Combat/src/weapons.js';
import { choose, draw, profile, reroll, start, timers } from '../../../02-gameplay/05-Progression/src/run.js';
import { Archive } from '../../../02-gameplay/05-Progression/src/records.js';
import { monsters } from '../../../02-gameplay/04-EnemyAI/src/enemies.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';
import { projectiles } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { heal, moon } from '../../../02-gameplay/03-Combat/src/damage.js';
import {  practice, rehearse } from '../../../03-world/08-Level/src/practice.js';
import { advance, locomote } from '../../../02-gameplay/03-Combat/src/sequence.js';
import { updateInteractions } from '../../../02-gameplay/03-Combat/src/interactions.js';
import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';
import { Rogue } from '../../../02-gameplay/05-Progression/src/rogue.js';
import { Boons } from '../../../02-gameplay/05-Progression/src/rogue-boons.js';
import { terrainMove } from '../../../03-world/09-Mechanism/src/pool-mechanisms.js';

// GODTIDE • the full run is JSON state, including delayed damage and the random stream.
function tick(r,s,dt){
 if(r.status!=='play')return [];
 const before=r.parries,totalBefore=r.meta.totalParries;
 r.inTick=true;
 const events=step(r,s,dt);
 r.inTick=false;
 if(!events.length)return events;
 r.parries=before;
 for(const item of events){
  switch(item.type){
   case 'clash':case 'reprise':r.parries++;break;
   case 'perfect':r.perfectDodges++;break;
   case 'shellBreak':r.shellBreaks++;break;
   case 'drawCut':r.drawCuts++;break;
   case 'damageBreakdown':r.damageTaken+=Math.round(item.value);break;
  }
 }
 if(r.rogue&&r.status==='play')Boons.digest(r,events);
 r.meta.totalParries=totalBefore+(r.parries-before);
 if(r.status==='win'||r.status==='dead'){if(r.rogue)Rogue.finish(r,r.status);else Archive.log(r,r.status)}
 return events
}
function step(r,s,dt){
 r.events=[];
 if(r.execution){
  const c=r.execution;
  if(r.fight){
   const before=c.t;c.t+=dt;r.time+=dt;
   if(c.manual&&before<c.impact&&c.t>=c.impact)event(r,'gateFinish',c,{a:c.a,r:201,arm:r.weapon,manual:true},gold);
   if(c.manual){r.p.motion.age++;r.p.attack=max(0,c.span-c.t)}
   if(c.t<c.span)return r.events;
  }
  if(c.manual&&c.t<c.impact)event(r,'gateFinish',c,{a:c.a,r:201,arm:r.weapon,manual:true},gold);
  r.execution=null;r.p.attack=r.p.dashing=0;r.p.recovery=0;
  return r.events
 }
 r.time+=dt;r.surge=max(0,(r.surge||0)-dt);
 const paused=r.levelState?.transition;
 cycle(r,dt);if(r.status!=='play'||paused||r.levelState?.transition)return r.events;
 const previous=r.levelState?.id==='A5'?new Map([r.p,...r.enemies].map(actor=>[actor,{x:actor.x,y:actor.y}])):null;
 if(r.fight)s=advance(r,s);
 Tides.tick(r,dt,tideTools);controls(r,s,dt);timers(r,dt);if(r.rogue)Boons.tick(r,dt);
 monsters(r,dt);Enc.moveAround(r,dt);
 if(r.levelState?.id)terrainMove(r,dt,previous);
 Lockworks.tick(r,dt,switchTools);
 if(r.fight&&!r.execution){updateInteractions(r,s);locomote(r)}
 if(!r.execution)projectiles(r,dt);
 if(r.levelState?.id)terrainMove(r,0,previous);
 r.enemies=r.enemies.filter(o=>!o.dead);
 if(r.status==='win'){r.hazards=[];r.shots=[];r.orders=[];r.enemies=[]}
 const id=vulnerable(r)?.id||0;
 if(id&&!r.p.execute)event(r,'executable',r.enemies.find(o=>o.id===id),{id},gold);
 r.p.execute=id;
 if(!r.execution&&r.status==='play'&&!r.rogue&&r.xp>=r.next&&(!r.levelState||r.level<=Extended.experience.length)){
  r.xp-=r.next;r.next=r.levelState?Extended.experience[r.level]??r.next:r.next+43+r.difficulty*5;r.level++;
  r.p.hp=min(r.p.max,r.p.hp+8);event(r,'level',r.p);draw(r)
 }
 return r.events
}
installSystems();
const Engine={rogue:Rogue,meta,cost,equip,upgrade,data,card,start,profile,tick,choose,moon,reroll,heal,practice,rehearse,times:Object.freeze(times)};

export { Engine };
