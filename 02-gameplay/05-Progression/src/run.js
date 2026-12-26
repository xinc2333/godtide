import { PI, R, TAU, angle, at, card, cyan, data, dist, event, floor, gold, grant, max, meta, min, mint, pick, red, zero } from '../../../01-foundation/01-Core/src/primitives.js';
import { Tune, Extended } from '../../06-Balance/src/balance.js';
import { firstPool } from '../../../03-world/08-Level/src/progress.js';
import { Tides } from './tides.js';
import { enter } from '../../../03-world/08-Level/src/rooms.js';
import { field, shoot, target } from '../../03-Combat/src/projectiles.js';
import { chain, hit, nova, shield } from '../../03-Combat/src/damage.js';

import { Rogue } from './rogue.js';
import { Rule } from './rogue-data.js';
import { Boons } from './rogue-boons.js';
import { extend } from '../../03-Combat/src/sequence.js';

const origin={base:Tune.player.life,life:Tune.player.lifeGrowth,gearLife:Tune.player.lifeGrowth,special:.15,dash:.1,power:15,gearPower:12,gearSpeed:.15,crit:.09,haste:21,critMult:.75,charge:.3,luck:.12,armor:.09,guard:54};
function start(m=meta(),weapon=m.weapon,difficulty=0,seed=Date.now(),options){
 const g=i=>m.equipped.includes(i)?m.gear[i]:0,t=m.talents,k=options?.rogue||options?.route?Rule.growth:origin,life=k.base+t[0]*k.life+g(3)*k.gearLife;
 m.weapon=weapon;m.difficulty=difficulty;m.runs++;
 if(!difficulty)m.unlocked=0;
 const r={meta:m,tide:Tides.fresh(),weapon,difficulty,seed:seed>>>0,room:1,time:0,kills:0,ash:0,core:0,level:1,xp:0,next:40,rerolls:Tune.player.rerolls+t[5],heals:Tune.player.heals+t[6],
  perfectDodges:0,shellBreaks:0,drawCuts:0,damageTaken:0,runToken:null,
  status:'play',worn:m.equipped.map(n=>[n,m.gear[n]]),heritage:t.slice(),parries:0,peak:0,runes:zero(3),anvil:false,volleys:0,choices:[],cards:[],events:[],uid:1,b:zero(24),timers:zero(24),sets:zero(6),locks:zero(6),hits:0,revive:t[7],luck:g(7)*k.luck,armor:1-k.armor*g(4),guard:g(8)*k.guard,
  p:{x:0,y:0,a:-PI/2,r:17,hp:life,max:life,shield:0,cd:0,cdMax:data.weapons[weapon].cd*(1-k.special*t[4]),
  dash:0,dashMax:Tune.player.dashCooldown*(1-k.dash*t[3]),ult:0,inv:0,dashing:0,moving:false,attack:0,combo:0,action:'attack',
  power:100+k.power*t[1]+k.gearPower*g(0),speed:Tune.player.speed*(1+k.gearSpeed*g(5)),crit:Tune.player.crit+k.crit*t[2],haste:100+k.haste*g(1),critMult:Tune.player.critMult+g(2)*k.critMult,charge:1+g(6)*k.charge,recovery:0,reset:0}};
 enter(r);
 if(options?.mode==='extended'){
  extend(r);r.levelState=firstPool(r.seed);r.props=[];r.next=Extended.experience[0];
  if(options.rogue)Rogue.begin(r,options);
 }
 return r
}
function profile(m,w=m.weapon){
 return start({...m},w,0,0)
}
function draw(r){
 r.status='choice';r.choices=[];
 let ids=data.cards.map((_,i)=>i);
 if(r.prize)ids=ids.filter(j=>j%4===3);
 for(let i=0;i<3;i++){
  const pool=ids.filter(j=>i===0&&r.cards.length?r.cards.some(c=>c.build===(j>>2)):i===2&&r.level%3===0?j%4===3:true);
  const id=pick(r,pool.length?pool:ids),u=R(r)-r.luck-r.zone*.013;
  ids=ids.filter(v=>v!==id);
  let tier=r.prize?(u<.22?3:2):max(u<.018?3:u<.15?2:u<.51?1:0,id%4===3?1:0);
  if(!r.prize&&i===2){const guarantee=Tides.rules.schoolGuarantee;
   if(!r.choices.some(c=>c.tier>=2)&&tier<2&&r.tide.dry>=guarantee-1)tier=2;
   r.tide.dry=tier>=2||r.choices.some(c=>c.tier>=2)?0:r.tide.dry+1}
  r.choices.push(card(id,tier,tier||R(r)<.25?floor(R(r)*6):-1))
 }
}
function choose(r,i){
 if(r.status!=='choice'||!Number.isInteger(i)||i<0||i>2)return false;
 if(r.anvil){
  if(r.runes[i]>=3)return false;
  r.runes[i]++;r.anvil=false;
 }else{
  if(!r.choices[i])return false;
  const c=r.choices[i],m=r.meta,first=!m.seen[c.id];
  grant(r,c);
  if(first){
   const count=m.seen.filter(Boolean).length;
   if([8,16,24].includes(count)&&m.codexCores<count/8){
    m.codexCores=count/8;m.core++;r.core++;
    event(r,'coreGranted',r.p,{reason:'codex',count})
   }
  }
  if(r.levelState&&r.cards.length<=3){r.choices=[];r.prize=false;r.anvil=true;return true}
 }
 r.choices=[];r.prize=false;r.status='play';r.p.inv=max(.85,r.p.inv);return true
}
function reroll(r){if(r.status!=='choice'||r.anvil||!r.rerolls)return false;r.rerolls--;draw(r);return true}
function timers(r,dt){
 const b=r.b,t=r.timers,p=r.p;
 r.dome=max(0,r.dome-dt);
 if(r.sets[0]>=9&&p.moving&&(p.strideDistance||0)-r.meltStep>=73){
  r.meltStep=p.strideDistance;
  field(r,p,83,76,red,.31,true);event(r,'molten',p,{r:72},red)
 }
 if(r.sets[1]>=9&&r.enemies.length&&(r.winter-=dt)<=0){
  r.winter=12;
  for(const o of r.enemies)if(!o.bound&&!o.ward){o.freeze=1.5;o.frigid=true}
  event(r,'winter',p,{r:473},cyan)
 }
 for(let i=0;i<6;i++)r.locks[i]=max(0,r.locks[i]-dt);
 if(r.sets[5]>=3&&r.enemies.length&&r.locks[5]<=0){
  let v=target(r);if(v)for(let i=-1;i<=1;i++){
   shoot(r,p,angle(p,v)+.32*i,492,9,46,false,mint,'star',1);
   r.shots.at(-1).track=v.id
  }
  r.locks[5]=3
 }
 if(r.sets[5]>=6&&r.enemies.length&&r.locks[0]<=0){
  let u=target(r,true);
  if(u){for(let j=0;j<4;j++)field(r,u,188,34,mint,.15+.27*j);
   r.orders.push({team:'hero',type:'gravity',x:u.x,y:u.y,t:1.33})}
  r.locks[0]=7
 }
 const timed=(i,d,act)=>{if(b[i]&&(t[i]-=dt)<=0&&r.enemies.length){t[i]=d;act(b[i])}};
 timed(7,6,n=>{for(const o of r.enemies){o.freeze=o.boss?.31:o.lord?.58:1.92;o.frigid=true;hit(r,o,n,cyan,false)}event(r,'skill',p,{r:350},cyan)});
 timed(11,1.6,n=>chain(r,p,n));
 timed(16,r.mode==='extended'?Extended.resonance.regenTime:7,n=>shield(r,n));
 timed(20,.5,n=>{for(const o of r.enemies)if(dist(o,p)<151+o.r)hit(r,o,n,mint,false)});
 timed(22,2,n=>{const u=target(r,true);if(u)field(r,u,123,n,mint,.28)})
}
function specialMods(r,q){
 if(r.rogue)Boons.special(r,q);
 let b=r.b,p=r.p;
 if(r.blades===24&&r.sets[5]>=9){
  const enemies=r.enemies.filter(e=>!e.dead&&!e.bound&&e.spawn<=.23);
  if(enemies.length){
   for(let i=0;i<24;i++){
    const v=enemies[i%enemies.length],atBlade=at(p,r.time*2+i*TAU/24,113);
    shoot(r,atBlade,angle(atBlade,v),942,13,126,false,mint,'star',2);
    Object.assign(r.shots.at(-1),{track:v.id,secondary:true,guided:true})
   }
   r.blades=0;event(r,'starfall',p,{r:232},mint)
  }
 }
 if(b[3]){
  nova(r,p,236,b[3],red);
  for(let o of r.enemies)if(dist(o,p)<=236+o.r)o.burn=3
 }
 if(b[10])chain(r,p,b[10]);
 if(r.sets[2]>=6)for(let j=0;j<3;j++)r.orders.push({team:'hero',type:'tempest',time:.23+.24*j});
 if(b[19]){
  // Round the stacked total once. The shockwave and barrier use the same amount.
  const ward=r.mode==='extended'?Math.round(b[19]*Extended.resonance.skillRate):b[19];
  shield(r,ward);nova(r,p,200,ward*5,gold)
 }
 if(b[23])for(let k=0;k<3;k++)field(r,q,146,b[23],mint,.17+k*.28)
}

export { start, profile, draw, choose, reroll, timers, specialMods };
