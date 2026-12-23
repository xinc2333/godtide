import { bounds } from '../../../03-world/07-Environment/src/pool-geometry.js';

// First volley only. The seal and the attackers share the same room clock.
// Zero means the player has not yet cleared the fan. Old saves have no marker.
// Earliest contacts after clearance: blade +68, lamp +92, pounce +110, seal +133.
// Movement, interrupts, death or phase changes can still prevent any of these.
const wake={blade:12,lamp:36,hound:72,seal:72};
export const sealWindup=1.02;
const sealSteps=Math.ceil(sealWindup*60);
// Nominal launch is tick 37 + 64. An early interrupt earns the rest of this window.
const earliestHandoff=101;
export function wingPassing(run){
 const {p,levelState}=run,edge=bounds(levelState);
 return run.shots.some(shot=>{
  if(!shot.rocket||!shot.hostile||shot.life<=0)return false;
  if(Math.abs(shot.x)>edge.x+shot.r||Math.abs(shot.y)>edge.y+shot.r)return false;
  // Fixed lanes. Wait until even the back edge has passed the player's feet.
  const travel=(shot.x-p.x)*shot.vx+(shot.y-p.y)*shot.vy;
  return travel<(shot.r+p.r)*Math.hypot(shot.vx,shot.vy);
 });
}
export function openingSchedule(run){
 const {phase,ticks,mechanism}=run.levelState;
 if(phase!==1||mechanism.opening==null)return 84;
 if(!mechanism.opening){
  const boss=run.enemies.find(e=>e.crown&&!e.dead);
  // If the player prevents the entire wind-up, allies still join the fight.
  if(ticks<earliestHandoff||(boss?.pattern==='wings'&&boss.wind>0)||
     run.hazards.some(h=>h.rocket&&!h.done&&h.hostile)||wingPassing(run))return Infinity;
  mechanism.opening=ticks;
 }
 return mechanism.opening+wake.seal;
}
export function canWindUp(run,enemy){
 const state=run.levelState;
 if(state?.id!=='B7'||state.phase!==1||state.mechanism?.opening==null)return true;
 const start=state.mechanism.opening;
 // Reserve space for the first seal until it lands. Do not remove existing tells.
 // A delayed aftershock becomes visible only when its own lead time begins.
 if(start&&state.ticks<start+wake.seal+sealSteps){
  let visible=0;
  for(const h of run.hazards){
   if(!h.hostile||h.done||h.delay<=0||(h.lead&&h.delay>h.lead))continue;
   if(++visible>=3)return false;
  }
 }
 const scheduledVolley=enemy.crown?1:0;
 if(enemy.volley!==scheduledVolley)return true;
 const delay=enemy.crown?wake.blade:enemy.kind===1?wake.hound:wake.lamp;
 return start>0&&state.ticks-start>=delay;
}
