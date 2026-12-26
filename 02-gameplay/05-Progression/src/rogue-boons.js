import { PI, R, TAU, angle, at, cos, cyan, dist, event, gold, max, min, mint, move, red, round, sin, violet } from '../../../01-foundation/01-Core/src/primitives.js';
import { chain, hit, restore, shield } from '../../03-Combat/src/damage.js';
import { danger, field, shoot, target } from '../../03-Combat/src/projectiles.js';
import { play } from '../../03-Combat/src/sequence.js';
import { Book, Rule } from './rogue-data.js';

// How boons, relics, weapon aspects, tide flow and elite traits act inside a fight.
const tint={fire:red,ice:cyan,bolt:violet,blood:'#ff6b8a',shield:gold,star:mint};
const has=(r,id)=>r.rogue.relics.includes(id);
const own=(r,id)=>r.rogue.b[id]||0;
const seal=(r,index)=>r.rogue.seals[index];
const alive=r=>r.enemies.filter(o=>!o.dead&&!o.bound&&o.hp>0&&o.spawn<=.23);
const mighty=o=>!!(o.champion||o.warden||o.crown);
const form=r=>Book.aspects[r.rogue.aspect];
const might=(r,id)=>r.rogue.aspect===id?form(r).values[r.rogue.aspectRank-1]:0;

export function blast(r,q,radius,n,kind,mark=true){
 event(r,'boonProc',q,{kind,r:radius},tint[kind]);
 for(const o of r.enemies)if(!o.dead&&dist(o,q)<=radius+o.r){
  if(kind==='fire')o.burn=3;
  if(kind==='ice')o.chill=2;
  if(!mark)o.unmarked=true;
  hit(r,o,n,tint[kind],false);
  delete o.unmarked;
 }
}
const later=(r,t,q,radius,n,kind,extra)=>{if(r.rogue.queue.length<48)r.rogue.queue.push({t,x:q.x,y:q.y,r:radius,n,kind,...extra})};
function strike(r,from,o,n){
 event(r,'chain',from,{targetX:o.x,targetY:o.y},violet);hit(r,o,n*arc(r),violet,false,r.b[9]>0,null,from);struck(r,o);
}
function flow(r,amount){
 const f=r.rogue.flow;
 if(!alive(r).length&&amount>0&&r.rogue.phase!=='fight')return;
 f.idle=0;f.value+=amount;
 while(f.value>=1&&f.level<3){f.value-=1;f.level++;event(r,'flowUp',r.p,{level:f.level},cyan)}
 f.value=min(1,f.value);
}
export function outgoing(r,o,color,primary,projectile){
 const g=r.rogue,p=r.p,f=Rule.flow;
 let k=f.damage[g.flow.level];
 if(has(r,'mask'))k*=1.4;
 if(has(r,'lotus')&&p.hp>=p.max*.9)k*=1.3;
 if(has(r,'crown')&&mighty(o))k*=1.25;
 if(has(r,'tooth'))k*=1+.03*min(8,g.fury);
 if(has(r,'snow')&&o.freeze>0)k*=1.15;
 if(own(r,31)&&o.freeze>0)k*=1+own(r,31)/100;
 if(g.t.melt>0&&o.burn>0)k*=1+own(r,25)/100;
 if(own(r,39)&&p.hp<p.max*.5)k*=1+own(r,39)/100;
 if(!primary&&color===mint){
  if(has(r,'orbit'))k*=1.4;
  if(own(r,51)&&o.freeze>0)k*=2;
  if(own(r,53)&&p.hp<p.max*.5)k*=1.6;
 }
 if(primary){
  const type=r.fight?.damageType,basic=!type&&p.action==='attack';
  if(has(r,'whet')&&o.hp>=o.max)k*=1.6;
  if(has(r,'anchor')&&g.still>=.6){k*=1.45;g.still=0}
  if(basic)k*=(1+(might(r,0)+might(r,3)+might(r,6))/100)*(g.aspect===1?.92:g.aspect===5?.9:1);
  if(might(r,1)&&(r.tide.counter>0||type==='parry'||type==='follow'))k*=1+might(r,1)/100;
  if(might(r,5)&&type==='charge')k*=1+might(r,5)/100;
 }
 if(o.champion?.guard>0)k*=.25;
 return k;
}
export const crit=r=>Rule.flow.crit[r.rogue.flow.level]+(own(r,39)&&r.p.hp<r.p.max*.5?.25:0);
export function landed(r,o,value,isCrit,color,primary,projectile){
 const g=r.rogue,p=r.p,c=g.count;
 if(projectile?.chill)o.chill=2;
 if(!primary&&color===mint){
  if(own(r,51))o.chill=2;
  if(own(r,47)&&!o.unmarked&&!o.dead){
   o.stars=(o.stars||0)+1;
   if(o.stars>=5){o.stars=0;blast(r,o,132,own(r,47),'star',false)}
  }
 }
 if(!primary)return;
 flow(r,Rule.flow.hit);
 if(isCrit&&own(r,34))p.cd=max(0,p.cd-own(r,34)*.1);
 if(own(r,27)&&o.burn>0){
  o.embers=(o.embers||0)+1;
  if(o.embers>=6){o.embers=0;blast(r,o,150,own(r,27),'fire')}
 }
 if(own(r,40)&&++c.bash%5===0&&!o.dead)hit(r,o,own(r,40)+2*round(p.shield),gold,false);
 if(own(r,44)&&++c.scar%6===0)later(r,.26,o,112,own(r,44),'star');
 if(has(r,'twin')&&!o.dead&&R(r)<.18)hit(r,o,max(1,value*.6/(p.power*.01)),color===mint?gold:color,false);
}
// Lightning is shared by the thunder cards, the storm relic and two bonds.
export const arc=r=>has(r,'coil')?1.4:1;
export function struck(r,o){
 const g=r.rogue;
 if(own(r,48)&&o.burn>0&&!(o.plasma>r.time)){o.plasma=r.time+.4;blast(r,o,122,own(r,48),'fire')}
 if(own(r,35)&&++g.count.bolts%8===0)blast(r,o,192,own(r,35),'bolt');
}
export function burn(r){
 const g=r.rogue;
 if(own(r,49)&&g.t.boil<=0&&r.p.hp<r.p.max){g.t.boil=1;restore(r,own(r,49))}
 return (has(r,'coal')?1.6:1)*(r.b[0]?1:1.8);
}
export const mending=r=>(has(r,'fang')?1.3:1)*(1-Rule.seal.dry*seal(r,4));
export function guard(r,owner){
 let k=Rule.harm[r.rogue.layer]*Rule.arm[r.weapon]*(1+Rule.seal.harm*seal(r,2));
 if(has(r,'mask'))k*=1.3;
 if(has(r,'scale')&&r.p.shield>0)k*=.8;
 if(owner?.burn>0&&own(r,26))k*=1-min(60,own(r,26))/100;
 if(r.rogue.aspect===8&&r.orders.some(q=>q.fieldId))k*=.85;
 return k;
}
export function wounded(r,value,absorbed,owner){
 const g=r.rogue,p=r.p,f=g.flow;
 if(value>0){
  g.hurt+=value;g.roomHurt+=value;
  if(f.level||f.value>.2)event(r,'flowLost',p,{level:max(0,f.level-1)},red);
  f.level=max(0,f.level-1);f.value=f.level?.45:0;
  if(has(r,'purse'))g.crystals=Math.floor(g.crystals*.9);
  if(has(r,'quill'))for(let k=0;k<8;k++)shoot(r,p,k*TAU/8,620,9,48,false,gold,'bolt',2);
 }
 if(owner&&!owner.dead){
  if(own(r,50)&&(p.shield>0||absorbed)&&!owner.crown){owner.freeze=max(owner.freeze,mighty(owner)?.5:1.2);owner.frigid=true}
  if(owner.champion?.affixes.includes('leech')&&value>0){owner.hp=min(owner.max,owner.hp+owner.max*.07);event(r,'boonProc',owner,{kind:'blood',r:70},tint.blood)}
 }
 if(absorbed&&!p.shield&&own(r,43)&&g.bulwark<2){g.bulwark++;blast(r,p,240,own(r,43),'shield');shield(r,20)}
}
export function saved(r){
 const g=r.rogue;
 if(!has(r,'hour')||g.spent.hour)return false;
 g.spent.hour=true;r.p.hp=round(r.p.max*.4);r.p.inv=2.4;event(r,'revive',r.p);event(r,'level',r.p);return true;
}
export function shielded(r){
 const g=r.rogue;
 if(!own(r,52)||g.t.coil>0)return;
 g.t.coil=1.6;chain(r,r.p,own(r,52));
}
export function pace(r){
 const g=r.rogue;
 return Rule.flow.pace[g.flow.level]*(g.drag||1);
}
export function income(r,amount,at=r.p){
 const g=r.rogue,n=round(amount*(has(r,'purse')&&amount>0?2:1));
 g.crystals=max(0,g.crystals+n);if(n>0){g.earned+=n;event(r,'crystal',at,{amount:n},cyan)}
 if(g.crystals>=250)g.flags.rich=true;
}
export function slain(r,o){
 const g=r.rogue,c=Rule.crystal;
 g.fury++;flow(r,Rule.flow.kill*(mighty(o)?4:1));
 income(r,o.crown?0:o.warden?c.warden:o.champion?c.champion:c.kill+(r.kills%2),o);
 if(own(r,30)&&(o.chill>0||o.freeze>0))shield(r,own(r,30));
 if(own(r,31)&&o.freeze>0)for(const u of alive(r))if(u!==o&&dist(u,o)<210&&!mighty(u)){u.freeze=max(u.freeze,1.3);u.frigid=true}
 if(r.rogue.aspect===4&&r.fight){r.fight.ammo=6;r.fight.reload=0}
 if(o.champion?.affixes.includes('burst')){const h=danger(r,o,'circle',156,.95,24);h.champion='burst'}
}
export function dash(r,heading){
 const g=r.rogue,p=r.p;
 g.still=0;g.passed=[];
 if(has(r,'chain')){
  if(g.t.second>0)g.t.second=0;
  else{g.t.second=p.dashMax;p.dash=.2}
 }
 if(own(r,24))for(const [i,d] of [34,96,158].entries())later(r,.1+.1*i,at(p,heading,d),78,own(r,24),'fire');
 if(own(r,41)){
  event(r,'boonProc',p,{kind:'shield',r:150},gold);
  for(const o of alive(r))if(dist(o,p)<150+o.r){if(!mighty(o)&&!o.shell){o.knock=250;o.pushAngle=angle(p,o)}hit(r,o,own(r,41),gold,false)}
  shield(r,3);
 }
}
export function land(r){
 if(own(r,32))for(const o of alive(r).filter(o=>dist(o,r.p)<430).sort((a,b)=>dist(a,r.p)-dist(b,r.p)).slice(0,3))strike(r,r.p,o,own(r,32));
}
export function special(r,q){
 const p=r.p,a=angle(p,q);
 if(own(r,28))for(let j=-2;j<=2;j++){shoot(r,p,a+j*.17,840,9,own(r,28),false,cyan,'star',2);r.shots.at(-1).chill=true}
 if(own(r,36)){
  p.hp=max(1,p.hp-round(p.max*.05));
  blast(r,r.weapon===0?at(p,a,150):q,190,own(r,36),'blood');
 }
}
export function ultimate(r){
 const g=r.rogue,p=r.p,list=alive(r);
 if(own(r,25)){g.t.melt=4;for(const o of list)o.burn=max(o.burn,4)}
 if(own(r,29)){event(r,'winter',p,{r:473},cyan);for(const o of list){o.freeze=max(o.freeze,o.crown?.31:mighty(o)?.7:1.8);o.frigid=true;hit(r,o,own(r,29),cyan,false)}}
 if(own(r,33))for(let j=0;j<10;j++)later(r,.25+.19*j,p,92,own(r,33),'bolt',{seek:1});
 if(own(r,37)&&list.length)restore(r,own(r,37)*min(8,list.length));
 if(own(r,42)){shield(r,own(r,42));p.inv=max(p.inv,1.2)}
 if(own(r,45))for(let j=0;j<12;j++)later(r,.3+.13*j,p,84,own(r,45),'star',{seek:1});
}
// Third slash of the greatsword and third seal of the ring carry the aspect.
export function swing(r,a){
 if(might(r,2)&&r.p.combo===3)for(const d of [92,176])later(r,.08+d/900,at(r.p,a,d),104,might(r,2),'fire');
}
export function cast(r){
 if(might(r,7)&&r.p.combo===3){const n=might(r,7);field(r,r.p,158,n,violet,.2,true)}
}
export const well=r=>1+might(r,8)/100;
export function digest(r,events){
 for(const item of events.slice()){
  if(item.type==='perfect'){flow(r,Rule.flow.perfect);if(has(r,'mirror'))restore(r,4)}
  else if(item.type==='clash')flow(r,Rule.flow.parry);
  else if(item.type==='crumple')flow(r,Rule.flow.break);
 }
}
function champion(r,o,dt){
 const c=o.champion,p=r.p;
 c.age+=dt;c.guard=max(0,c.guard-dt);
 if(o.spawn>0)return;
 for(const id of c.affixes){
  if(id==='storm'&&(c.storm-=dt)<=0){
   c.storm=3.3;const h=danger(r,{x:p.x+(p.vx||0)*.3,y:p.y+(p.vy||0)*.3},'circle',108,1.12,17);h.champion='storm';event(r,'arcTrack',p,{},violet);
  }
  if(id==='ward'&&(c.ward-=dt)<=0){c.ward=7;c.guard=1.9;event(r,'shield',o,{r:90},gold)}
  if(id==='split'&&!c.split&&o.hp<o.max*.5){c.split=true;r.rogue.calls.push({codes:'HH',x:o.x,y:o.y})}
  if(id==='swift')o.cd=max(0,o.cd-dt*.35);
 }
}
function warden(r,o,dt){
 const w=o.ward2,p=r.p,rage=w.phase===2;
 if(o.spawn>0||o.stun>0||o.freeze>0)return;
 if(!rage&&o.hp<=o.max*.5){
  w.phase=2;w.next=1.6;o.speed*=1.22;r.rogue.calls.push({codes:'HH',x:0,y:-160});event(r,'wardenPhase',o,{id:o.id},red);
  r.hazards=r.hazards.filter(h=>!h.hostile||h.done);
 }
 if((w.next-=dt)>0||o.wind>0||o.rush>0)return;
 const k=w.index++%3,harm=n=>n;
 w.next=(rage?Rule.warden.rage:Rule.warden.interval)*(1-Rule.seal.haste*seal(r,7));
 o.cd=max(o.cd,k===0?2.1:1.7);
 if(k===0){
  play(o,74,96,58);
  for(const [i,[inner,outer]] of [[0,158],[158,306],[306,452]].entries()){
   const h=danger(r,o,i?'ring':'circle',outer,1+.44*i,harm(25),0,0,inner);h.lead=1;h.warden=true;
  }
 }else if(k===1){
  play(o,93,86,60);const a=angle(o,p),n=rage?3:2;
  for(let j=-n;j<=n;j++){const h=danger(r,o,'line',38,1.05+.06*Math.abs(j),harm(22),a+j*.3,980);h.warden=true}
 }else{
  play(o,76,90,58);const n=rage?7:5,spin=R(r)*TAU;
  for(let j=0;j<n;j++){
   const q=j?at(p,spin+j*TAU/(n-1),198):{x:p.x,y:p.y},h=danger(r,q,'circle',96,.98+.16*j,harm(21));h.warden=true;
  }
 }
 event(r,'wardenCast',o,{pattern:k,id:o.id},red);
}
export function tick(r,dt){
 const g=r.rogue,p=r.p,f=g.flow;
 for(const key of ['melt','boil','coil'])g.t[key]=max(0,g.t[key]-dt);
 if(g.t.second>0&&(g.t.second-=dt)<=0)g.t.second=0;
 g.still=p.moving||p.dashing>0?0:min(2,g.still+dt);
 if(p.dashing>0&&own(r,38))for(const o of alive(r))if(!g.passed.includes(o.id)&&dist(o,p)<o.r+42){
  g.passed.push(o.id);hit(r,o,own(r,38),tint.blood,false);restore(r,1);
 }
 if(g.phase==='fight'){
  f.idle+=dt;
  if(f.level===3){g.full+=dt;if(g.full>=60)g.flags.flow=true}
  if(f.idle>Rule.flow.hold){
   f.value-=Rule.flow.decay*dt*(1+f.level);
   if(f.value<=0){if(f.level){f.level--;f.value=.9}else f.value=0}
  }
 }
 const due=g.queue.filter(q=>(q.t-=dt)<=0);
 if(due.length){
  g.queue=g.queue.filter(q=>q.t>0);
  for(const q of due){
   if(q.seek){
    const list=alive(r);if(!list.length)continue;
    const o=list[Math.floor(R(r)*list.length)];q.x=o.x;q.y=o.y;
    if(q.kind==='bolt'){event(r,'thunder',o,{r:q.r},violet);struck(r,o)}
   }
   blast(r,q,q.r,q.n,q.kind);
  }
 }
 g.drag=1;
 for(const o of r.enemies){
  if(o.dead)continue;
  if(has(r,'snow')&&o.freeze>0)o.freeze+=dt*.28;
  if(o.champion){champion(r,o,dt);if(o.champion.affixes.includes('frost')&&dist(o,p)<o.champion.radius)g.drag=.7}
  if(o.ward2)warden(r,o,dt);
 }
}
export const Boons={blast,outgoing,crit,landed,arc,struck,burn,mending,guard,wounded,saved,shielded,pace,income,slain,dash,land,special,ultimate,swing,cast,well,digest,tick,has,own,seal,flow};
