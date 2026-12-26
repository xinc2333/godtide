import {moodOf} from '../../12-Rendering/src/actor-light.js';
const impacts=new Map();
export const presentationAudio={};
export const rimPalette={};
// The light the cast stands in, chosen from the room on simulation steps.
export const stageLight={mood:'dusk'};
// Called on simulation steps, even when several are consumed by one display
// frame. The second bell is created with the first but has a later visual lead.
export function presentThreats(run){
 const mood=moodOf(run);if(mood&&mood!==stageLight.mood){stageLight.mood=mood;version++}
 const live=run?.status==='play'&&!run.execution;
 const visible=h=>h.hostile&&!h.done&&(!h.lead||h.delay<=h.lead);
 const danger=!!(live&&(run.hazards.some(visible)||run.shots.some(s=>s.hostile)));
 const phase=live&&run.levelState?.id==='B7'?run.levelState.phase:0;
 const bell=phase===2?run.hazards.find(h=>h.bellPhase&&visible(h)):null;
 presentationAudio.score?.(phase,danger,!!bell);
 presentationAudio.threat?.(danger,bell);
 return danger;
}
const flare=3.6/60;
let clock=0,version=0,enabled=true,finisher=-1;

export function resetImpacts(){
 impacts.clear();clock=0;finisher=-1;version++;
}
export function registerImpact(event,run){
 const player=event.type==='hurt'||event.type==='damageBreakdown'&&event.broken;
 const finish=event.type==='gateFinish',broken=event.type==='shellBreak';
 if(!player&&!finish&&!broken&&!(event.type==='hit'&&event.value>0))return;
 const id=player?0:finish?run.execution?.id:event.id;
 if(id==null)return;
 const power=finish?.16:broken||event.broken?.13:event.heavy||event.ultimate?.13:event.crit?.115:.078;
 const prior=impacts.get(id);
 if(prior?.start===clock&&prior.power>=power)return;
 const normal=event.surface;
 impacts.set(id,{start:clock,power,angle:normal?Math.atan2(-normal.ny,-normal.nx):event.a||0});
 if(finish)finisher=clock;
 version++;
}
export function beginDisplay(flashes=enabled){
 if(enabled!==flashes){enabled=flashes;version++}
 return version;
}
export function endDisplay(delta){
 if(!delta)return;
 clock+=delta;
 for(const [id,impact] of impacts){
  const age=clock-impact.start;
  if(age>=.32)impacts.delete(id);
  if(age-delta<flare&&Math.floor(age*60+1e-6)!==Math.floor((age-delta)*60+1e-6))version++;
 }
}
// A hit heats the plates: full for a frame and a half, then gone within two more.
export function whiteFlash(id){
 const impact=impacts.get(id);
 if(!enabled||!impact)return 0;
 const age=clock-impact.start;
 return age<1.5/60?1:Math.max(0,1-(age-1.5/60)/(flare-1.5/60))
}
export function finishGlint(){
 return enabled&&finisher>=0?Math.max(0,1-Math.max(0,clock-finisher-.1)/.01):0;
}
export function recoilPose(actor,enemy){
 const torso=actor.weak.target?.parent;
 if(!torso||torso===actor.pivot)return;
 torso.scale.setScalar(1);
 const impact=impacts.get(enemy.id);
 if(!impact||!enabled||enemy.dead||!actor.weak.target)return;
 const age=clock-impact.start,phase=(age-.05)/.13;
 const intensity=phase<0?1:Math.cos(Math.min(1,phase)*Math.PI*1.25)*Math.max(0,1-phase)**2;
 const strength=impact.power*intensity;
 if(!strength)return;
 const angle=impact.angle-enemy.a;
 const front=Math.cos(angle)**2;
 torso.scale.set(1+strength*(1.6*front-1),1+strength*.34,1+strength*(.6-1.6*front));
 torso.rotation.x+=strength*Math.cos(angle)*1.62;
 if(enemy.kind!==1)torso.rotation.z-=strength*Math.sin(angle)*1.62;
}
