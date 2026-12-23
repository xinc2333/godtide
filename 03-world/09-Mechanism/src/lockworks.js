// The two shutters share a charge. Geometry is also used by the world renderer.
import { feedback } from '../../../02-gameplay/03-Combat/src/sequence.js';
import { contact } from '../../../02-gameplay/03-Combat/src/contact.js';
import { conducts } from './pool-mechanisms.js';
const Lockworks=(()=>{
 const x=324,radius=73,half=101,travel=.78,latch=.18,cooldown=6.2,windowEnd=3.88;
 const {abs,hypot,max,min,atan2,PI}=Math;
 const fresh=()=>({side:0,contact:0,age:cooldown,claimed:false,seen:[],next:3,fired:0,caught:0,deflected:0,arcs:0});
 const front=q=>-x+2*x*(q.age-latch)/travel;
 const pad=p=>hypot(abs(p.x)-x,p.y)<=radius?Math.sign(p.x):0;
 function strike(r,o,a,shock,{shatter,hit}){
  const source={x:o.x-Math.cos(a)*(o.r+1),y:o.y-Math.sin(a)*(o.r+1)};
  if(o.shell)shatter(r,o,1,true,r.fight?contact(o,source):null);
  if(!o.shell){
   o.wind=o.attack=o.rush=0;o.stun=max(o.stun,shock?.86:.47);
   r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done)
  }
  o.recoil=o.hitSpan=shock?.28:.21;o.pushAngle=a;o.force=shock?1.05:.83;
  o.knock=o.crown?55:shock?372:498;
  hit(r,o,shock?147:88,shock?'#ffa157':'#78ffdf',false,false,null,source)
 }
 function eligible(o){return o.sluice&&!o.dead&&!o.bound&&o.spawn<=.23&&!(o.ward>0)}
 function tick(r,dt,tools){
  if(r.levelState?.id&&!['A1','B7'].includes(r.levelState.id))return;
  if(!r.sluice||r.room!==1||r.execution||r.status!=='play'||r.interlude>0)return;
  const {event,shield,danger}=tools,q=r.works??=fresh(),p=r.p;
  const side=pad(p),step=side&&q.contact!==side;
  q.contact=side;q.age=min(cooldown,q.age+dt);
  // Step off before re-arming. Waiting on the plate cannot farm the reward.
  if(step&&q.age>=cooldown&&r.wave>=1&&r.enemies.some(eligible)){
   q.side=side;q.age=0;q.claimed=false;q.seen=[];q.fired++;
   if(r.fight)q.intercepted=false;
   event(r,'shutter',{x:x*side,y:0},{side},'#63fbeb')
  }
  if(q.side&&q.age>=latch&&q.age<latch+travel+.085){
   const direction=-q.side,u=front(q);
   // Swept leading edge also intercepts shots crossing in the opposite direction.
   const crosses=o=>abs(o.y)<=half+o.r&&abs(o.x*direction-u)<=31+o.r;
   for(const o of r.enemies){
    if(!eligible(o)||q.seen.includes(o.id)||!crosses(o))continue;
    q.seen.push(o.id);strike(r,o,direction===1?0:PI,false,tools);
    event(r,'jetHit',o,{side:direction},'#70ffff');
    if(r.execution)return
   }
   r.shots=r.shots.filter(s=>{
    if(!s.hostile||!crosses(s))return true;
    if(r.fight)q.intercepted=true;
    q.deflected++;event(r,'jetSpray',s,{side:direction},'#78fffe');return false
   })
  }
  if(!q.claimed&&q.side&&q.age>=latch+travel&&q.age<windowEnd&&side===-q.side){
   q.claimed=true;q.caught++;p.dash=0;shield(r,16);
   if(r.fight&&q.intercepted){r.fight.water=true;feedback(r,55,'接流 · 水矢')}
   event(r,'flowCatch',p,{side},'#8effbf')
  }
  // The damaged overhead cable tracks once per odd wave. Its last second is stationary.
  if(!r.levelState?.id&&r.wave===q.next&&r.nextWave<6.19&&r.enemies.some(eligible)&&r.disaster>2.35&&
     !r.hazards.some(h=>h.crest||h.bellPhase||h.cable)){
   const h=danger(r,p,'circle',152,1.96,24);
   h.cable=true;h.fixed=false;h.life=.36;
   q.next+=2;event(r,'arcTrack',p,{},'#ff9949')
  }
  if(r.wave>q.next)q.next+=2
 }
 function lock(r,h,{event}){
  if(h.fixed)return;
  h.x=r.p.x;h.y=r.p.y;
  if(h.delay<=.98){
   h.fixed=true;event(r,'arcLock',h,{r:h.r},'#ff552e')
  }
 }
 function detonate(r,h,tools){
  let count=0;
  for(const o of r.enemies){
   if(!eligible(o)||(h.conductive?!conducts(h,o):hypot(o.x-h.x,o.y-h.y)>h.r+o.r*.47))continue;
   if(h.conductive)tools.event(r,'chain',h,{targetX:o.x,targetY:o.y},'#ffcc74');
   count++;strike(r,o,atan2(o.y-h.y,o.x-h.x),true,tools);
   if(r.execution)break
  }
  if(count)r.works.arcs++;
  tools.event(r,'arcDrop',h,{count,r:h.r},'#ff9947')
 }
 return {fresh,front,tick,lock,detonate,x,radius,half,travel,latch,cooldown,windowEnd}
})();

export { Lockworks };
