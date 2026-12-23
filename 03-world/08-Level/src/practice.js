import { start, timers } from '../../../02-gameplay/05-Progression/src/run.js';
import { PI, R, TAU, angle, at, card, cl, grant, max, meta, min } from '../../../01-foundation/01-Core/src/primitives.js';
import { monsters, spawn } from '../../../02-gameplay/04-EnemyAI/src/enemies.js';
import { drills, tideTools } from '../../../01-foundation/01-Core/src/systems.js';
import { Tides } from '../../../02-gameplay/05-Progression/src/tides.js';
import { controls } from '../../../02-gameplay/03-Combat/src/weapons.js';
import { projectiles } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { advance, locomote } from '../../../02-gameplay/03-Combat/src/sequence.js';
import { updateInteractions } from '../../../02-gameplay/03-Combat/src/interactions.js';
// A separate sandbox for weapon practice. It borrows the real player stats, input and damage path.
function practice(m,w,trial,from,preset=-1,lesson=false,options){
 const r=start(JSON.parse(JSON.stringify(m)),w,0,7328,options);
 delete r.levelState;
 r.sluice=false;r.works=null;r.room=0;r.zone=0;r.props=[];r.practice=true;r.trial=trial;r.elapsed=8;r.time=0;r.events=[];
 const p=r.p;p.hp=p.max;p.inv=0;p.ult=100;p.a=from?.a??(trial?-PI/2:1.14);
 p.x=from?.x??0;p.y=from?.y??(trial?153:36);
 r.practiceTime=0;r.practiceTotal=r.practicePeak=0;
 if(trial){
  for(let i=0;i<3;i++){
   const o=spawn(r,[1,0,2][i],{x:(i-1)*169,y:i===1?-61:-121});
   o.training=true;o.spawn=.37;o.speed=0;o.hp=o.max=1000;o.a=PI/2;
   o.cx=o.x;o.cy=o.y
  }
  drills.setup(r,preset,lesson)
 }
 return r
}
function rehearse(r,s,dt){
 if(!r.practice)return [];
 r.events=[];r.time+=dt;r.elapsed+=dt;
 const p=r.p;
 if(r.lesson)drills.step(r,s,dt);
 if(r.fight)s=advance(r,s);
 if(r.trial)Tides.tick(r,dt,tideTools);
 if(r.warmup&&(s.fire||s.special||s.ult||s.dash))r.warmup=false;
 controls(r,s,dt);
 if(r.fight){updateInteractions(r,s);locomote(r)}
 if(!r.trial)projectiles(r,dt);
 // Keep the player between the columns and the stair.
 p.y=max(-286,min(409,p.y));
 p.x=cl(p.x,p.y<-157?max(345,690+2.48*(p.y+157)):p.y>336?660:731);
 if(r.trial){
  if(!r.warmup&&!r.lesson)timers(r,dt);
  monsters(r,dt);
  for(let o of r.enemies){
   o.a=angle(o,p);
   o.x+=(o.cx-o.x)*.16;o.y+=(o.cy-o.y)*.16
  }
  projectiles(r,dt);if(r.lesson)drills.grade(r);
  if(r.practiceTotal>0)r.practiceTime+=dt;
  for(const e of r.events)if(e.type==='hit'){
   r.practiceTotal+=e.value;r.practicePeak=max(r.practicePeak,e.value)
  }
 }
 return r.events
}
export {practice,rehearse};
