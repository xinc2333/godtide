import { speedFactor, wetSection } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { Boons } from './rogue-boons.js';
const Tides=(()=>{
 const {hypot,min,max,exp,cos,sin,atan2,round}=Math;
 const rules=Object.freeze({
  counter:{name:'回潮',seconds:1.65,bonus:[.65,.52,.58],refund:.65},
  stagger:{name:'失衡',window:1.55,bonus:.23,lock:4.2},
  bonds:[{name:'蒸裂',schools:[0,1],period:2.8,radius:152,damage:58},
   {name:'奔雷',schools:[2,5],period:3.6,damage:51},
   {name:'血铸',schools:[3,4],period:5.2,shield:9}],
  familiar:{name:'巡潮灵',threshold:3,period:4.3,damage:42,perRank:8},
  roomBonus:6,
  schoolGuarantee:4
 });
 const fresh=()=>({counter:0,link:[0,0,0],linksUsed:0,counters:0,breaks:0,petTime:1.5,petPhase:0,dry:0,banked:0,awarded:0});
 function validate(t,ok,num,int){
  ok(t&&Array.isArray(t.link)&&t.link.length===3&&t.link.every(q=>num(q)&&q>=0&&q<6));
  for(const key of ['counter','petTime','petPhase'])ok(num(t[key])&&t[key]>=0&&t[key]<8);
  for(const key of ['counters','breaks','linksUsed','dry','banked','awarded'])ok(int(t[key]));
 }
 const bonds=r=>rules.bonds.map(q=>q.schools.every(i=>r.sets[i]>=2));
 function rank(r){return Math.min(4,Math.floor(r.cards.length/rules.familiar.threshold))}
 function stats(r){return {...r.tide,link:r.tide.link.slice(),connected:bonds(r),companionRank:rank(r)}}
 function intent(r,x,y,assist){
  const p=r.p,d=hypot(x,y),a=d?atan2(y,x):p.a;
  let best=Infinity,mark;
  if(assist)for(const o of r.enemies){
   if(o.bound||o.dead||o.spawn>.24||o.ward>0)continue;
   const dx=o.x-p.x,dy=o.y-p.y,l=hypot(dx,dy),front=cos(a-atan2(dy,dx));
   const score=l*(1+(d?.91:.18)*(1-front));
   if(l<(r.weapon===0?320:890)&&score<best){mark=o;best=score}
  }
  return mark?{ax:mark.x,ay:mark.y}:{ax:p.x+cos(a)*195,ay:p.y+sin(a)*195}
 }
 // Full movement on the first tick, damped direction changes, no automatic step after releasing.
 function travel(r,s,dt,d,heading,move,event){
  const p=r.p;
  if(!d){p.vx=p.vy=0;p.moving=false;return}
  const speed=(r.practice&&!r.trial||p.slow?133:p.speed)*(p.attack>0&&r.weapon===0?.73:1);
  const multiplier=speedFactor(r.levelState,p,heading)*(r.rogue?Boons.pace(r):1);
  const vx=cos(heading)*speed*multiplier,vy=sin(heading)*speed*multiplier;
  const f=!p.vx&&!p.vy?1:1-exp(-dt*((p.vx*vx+p.vy*vy)<0?83:43));
  p.vx=(1-f)*(p.vx||0)+f*vx;p.vy=(1-f)*(p.vy||0)+f*vy;
  const x=p.x,y=p.y;move(p,atan2(p.vy,p.vx),hypot(p.vx,p.vy)*dt);
  const step=hypot(p.x-x,p.y-y);p.moving=step>.01;
  p.strideDistance=(p.strideDistance||0)+step;
  const half=r.practice&&!r.trial?52:78;
  if(Math.floor(p.strideDistance/half)!==Math.floor((p.strideDistance-step)/half))event(r,'footfall',p,{wet:r.levelState?.id==='B4'?!!wetSection(p):r.zone<=1,a:p.stride});
 }
 function dash(p,dt,move){
  const a=p.dashAge||0,b=Math.min(.158,a+dt);
  const distance=t=>{const u=t/.158;return 175*(1.4*u-.4*u*u)};
  move(p,p.dashAngle,distance(b)-distance(a));p.dashAge=b;p.vx=p.vy=0
 }
 function tick(r,dt,tools){
  const {shoot,event,angle,target}=tools,t=r.tide;
  t.counter=max(0,t.counter-dt);t.link=t.link.map(v=>max(0,v-dt));
  for(const o of r.enemies){
   if(!o.poiseMax)continue;
   o.open=max(0,o.open-dt);o.staggerWait=max(0,o.staggerWait-dt);
   o.stagger=max(0,o.stagger-dt*o.poiseMax*.057)
  }
  const tier=rank(r);if(!tier)return;
  t.petPhase=(t.petPhase+dt*1.74)%(2*Math.PI);t.petTime=max(0,t.petTime-dt);
  if(t.petTime>0||r.warmup||r.interlude>0)return;
  const q=target(r);if(!q||q.spawn>.23||q.ward>0)return;
  const pos=companion(r),k=rules.familiar;
  shoot(r,pos,angle(pos,q),595,10,k.damage+tier*k.perRank,false,['#a4eeff','#ffb36c','#c2b5ff'][r.weapon],'star');
  Object.assign(r.shots.at(-1),{track:q.id,secondary:true,guided:true});
  t.petTime=k.period;event(r,'tidecall',pos,{targetX:q.x,targetY:q.y});
 }
 function companion(r){const a=r.tide.petPhase;return {x:r.p.x+cos(a)*94,y:r.p.y+sin(a)*68}}
 function perfect(r,event){r.tide.counter=rules.counter.seconds;r.p.cd=max(0,r.p.cd-rules.counter.refund);event(r,'undertow',r.p)}
 function hit(r,o,amount,tools){
  const {event,shield,chain,field}=tools,t=r.tide;
  if(t.counter>0){amount*=1+rules.counter.bonus[r.weapon];t.counter=0;t.counters++;event(r,'counter',o,{r:131},'#98f7ff')}
  if(!o.shell&&!o.boss&&!o.seal&&!o.training){
   if(!o.poiseMax){o.poiseMax=o.lord?640:o.elite?265:114;o.stagger=o.staggerWait=o.open=0}
   if(o.open>0)amount*=1+rules.stagger.bonus;
   else if(o.staggerWait<=0){
    o.stagger+=min(205,amount)*(r.weapon===0?1.31:.95);
    if(o.stagger>=o.poiseMax){
     o.stagger=0;o.staggerWait=rules.stagger.lock;o.open=rules.stagger.window;
     o.stun=max(o.stun,o.lord?.33:.69);o.wind=o.attack=o.rush=0;o.exposed=max(o.exposed,o.open);
     r.hazards=r.hazards.filter(h=>h.source!==o.id||h.done);t.breaks++;event(r,'crumple',o,{r:88},'#ffdd99');
    }
   }
  }
  for(let i=0;i<3;i++){
   const rule=rules.bonds[i];if(t.link[i]>0||!rule.schools.every(j=>r.sets[j]>=2))continue;
   if(i===0&&!(o.burn>0&&o.chill>0)||i===1&&r.p.dash<=0||i===2&&r.p.hp>=r.p.max)continue;
   t.link[i]=rule.period;t.linksUsed++;event(r,'alloy',o,{kind:i},['#ffcb99','#b38dff','#ff768e'][i]);
   if(i===0)field(r,o,rule.radius,rule.damage,'#ffbe8c',.085,true,.15);
   if(i===1)chain(r,o,rule.damage);
   if(i===2)shield(r,rule.shield)
  }
  return amount
 }
 function clearRoom(r,event){
  if(r.tide.awarded>=r.room||r.practice)return;
  const base=rules.roomBonus;
  const n=base+2*r.difficulty;
  r.ash+=n;r.meta.ash+=n;r.tide.banked+=n;r.tide.awarded=r.room;
  event(r,'tidecall',r.p,{reward:n})
 }
 return {rules,fresh,stats,validate,intent,travel,dash,tick,perfect,hit,companion,rank,clearRoom}
})();

export { Tides };
