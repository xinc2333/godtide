import { PI, R, angle, dist, event, floor, max, min, mint, pick as any, round } from '../../../01-foundation/01-Core/src/primitives.js';
import { BridgeStats, Extended } from '../../06-Balance/src/balance.js';
import { spawn } from '../../04-EnemyAI/src/enemies.js';
import { play } from '../../03-Combat/src/sequence.js';
import { restore, shield } from '../../03-Combat/src/damage.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { Stages } from '../../../03-world/08-Level/src/progress.js';
import { clearField, position } from '../../../03-world/08-Level/src/extended-cycle.js';
import { setupTerrain, terrainTick } from '../../../03-world/09-Mechanism/src/pool-mechanisms.js';
import { bounds } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { Boons } from './rogue-boons.js';
import { BOONS, Book, Rule, boon, layers, relicOf, schoolSets } from './rogue-data.js';
import { GATE, LAST, actOf, chart, nodeOf, threatOf } from './rogue-map.js';
import { archive, sealPoints, settle } from './rogue-meta.js';

// The run: a seeded route of rooms. Fight, take what the gate promised, then choose the next gate.
const LOOT=70,STATION=86,DOOR=58;
const calm=kind=>['dock','shop','camp','event','vault'].includes(kind);
const {has,own,income}=Boons;

export function begin(r,{aspect,seals}={}){
 const m=archive(r.meta),chosen=aspect??m.aspect[r.weapon],points=(seals||m.seals).slice();
 m.runs++;
 r.rogue={version:1,seed:r.seed,map:chart(r.seed),at:0,path:[0],layer:0,act:0,kind:'dock',phase:'fight',next:null,room:'A1',cleared:0,
  aspect:chosen,aspectRank:max(1,m.ranks[chosen]),seals:points,crystals:20,earned:0,relics:[],b:{},offer:null,loot:null,gates:[],station:null,visited:[],
  flow:{level:0,value:0,idle:0},t:{melt:0,boil:0,coil:0,second:0},count:{bash:0,scar:0,bolts:0},queue:[],calls:[],pending:[],still:0,fury:0,hurt:0,roomHurt:0,full:0,bulwark:0,
  spent:{},flags:{},vow:false,twice:false,drag:1,serial:0,stall:null};
 const g=r.rogue,row=Book.aspects[chosen];
 if(chosen===4)r.p.haste+=row.values[g.aspectRank-1];
 enterNode(r,nodeOf(g.map,0));
}
function champions(r,enemy,count){
 const list=Book.affixes.filter(item=>item.id!=='shell'||enemy.kind===0).map(item=>item.id),affixes=[];
 while(affixes.length<count){const id=any(r,list.filter(v=>!affixes.includes(v)));affixes.push(id)}
 enemy.champion={affixes,radius:196,age:0,storm:2.4,ward:3.4,guard:0,split:false};
 enemy.elite=true;enemy.sigil='追猎';enemy.sigilTime=999;
 if(affixes.includes('swift'))enemy.speed*=1.26;
 if(affixes.includes('shell')){enemy.shellMax=min(3,enemy.shellMax+2);enemy.shell=enemy.shellMax}
 event(r,'champion',enemy,{id:enemy.id});
}
function send(r,codes,{lead='',origin}={}){
 const g=r.rogue,s=r.levelState,threat=threatOf(g.layer),index=threat-1;
 const life=Rule.life[g.layer]*(1+Rule.seal.life*g.seals[0])*(g.vow?1.4:1),haste=1+Rule.seal.haste*g.seals[1];
 for(const [i,code] of [...codes].entries()){
  const crown=code==='C',main=lead&&i===0,ward=lead==='warden'&&main,kind=code==='H'?1:code==='L'?2:0,armor=crown||ward?3:code==='P'?1:0;
  const radius=Launcher.fit({crown,kind,shellMax:armor}).hit;
  const at=origin?{x:origin.x+(i?72:-72),y:origin.y}:ward?{x:0,y:-120}:position(r,i+(s.batch-1)*3,radius);
  const o=spawn(r,kind,at,crown||main);
  const base=crown?Extended.boss.life*Rule.boss*(1+Rule.seal.crown*g.seals[7]):ward?Rule.warden.life*(1+Rule.seal.crown*g.seals[7]):(armor?BridgeStats.plated:BridgeStats.hp[kind])*Extended.health[index]*(main?Rule.champion:1);
  o.hp=o.max=round(base*life);
  Object.assign(o,{sluice:true,crown,shell:armor,shellMax:armor,volley:0,r:radius,speed:BridgeStats.speed[kind]*haste,cd:.61+.16*i,spawn:.44+.06*i,rage:false});
  if(crown){s.phase=1;o.sigilTime=999;event(r,'bossEnter',o,{id:o.id})}
  else if(ward){o.warden=true;o.sigilTime=999;o.ward2={phase:1,next:2.6,index:0};event(r,'wardenEnter',o,{id:o.id})}
  else if(main)champions(r,o,1+g.seals[3]+(g.act>0?1:0));
 }
 event(r,'batch',r.p,{stage:g.layer,batch:s.batch});
}
// Fills a wave up to its size. Guns and shields are capped, so a big wave stays a mix that can be read and outrun.
function muster(r,codes,size,threat){
 const most={L:threat>=8?3:2,P:threat>=8?3:threat>=3?2:1};
 while(codes.length<size)codes+=any(r,['G','H','H','L','P'].filter(code=>!most[code]||codes.split(code).length<=most[code]));
 return codes;
}
function squads(r,node){
 const threat=threatOf(node.layer),row=Stages.find(item=>item.id===node.room);
 const sizes=Rule.waves[node.kind]?.[node.layer];
 if(node.kind==='boss')return [{codes:'CLH'}];
 if(node.kind==='warden')return [{codes:'P',lead:'warden'}];
 if(node.kind==='elite')return sizes.map((size,i)=>i?{codes:muster(r,'',size,threat)}:{codes:muster(r,any(r,['G','P','L','H']),size,threat),lead:'elite'});
 // The room's own groups open the first waves, because its mechanism was built around them.
 return sizes.map((size,i)=>({codes:muster(r,row.batches[i]||'',size,threat)}));
}
function enterNode(r,node){
 const g=r.rogue,s=r.levelState,quiet=calm(node.kind);
 let room=node.room;
 if(!quiet&&g.visited.includes(room)&&node.kind!=='warden'&&node.kind!=='boss'){
  const free=Stages.filter(item=>item.id!=='A1'&&item.id!=='B7'&&item.pool===(node.layer<=GATE?1:2)&&!g.visited.includes(item.id));
  if(free.length)room=any(r,free).id;
 }
 if(!quiet)g.visited.push(room);
 clearField(r);r.enemies=[];
 const row=Stages.find(item=>item.id===room),act=actOf(node.layer);
 Object.assign(g,{at:node.id,layer:node.layer,act,kind:node.kind,room,phase:'fight',next:null,loot:null,gates:[],station:null,offer:null,queue:[],calls:[],pending:[],fury:0,roomHurt:0,bulwark:0,drag:1,stall:null,serial:0});
 if(g.path.at(-1)!==node.id)g.path.push(node.id);
 Object.assign(s,{id:room,pool:row.pool,ticks:0,batch:0,transition:0,phase:0,phaseTicks:0,calm:quiet,open:quiet});
 s.layoutSeed=(Math.imul(s.layoutSeed,1664525)+1013904223)>>>0;
 r.wave=row.wave;r.stageKills=0;r.objective=quiet?Book.rooms[node.kind]?.name||'渡口':row.name;r.elapsed=0;
 const p=r.p;Object.assign(p,{x:0,y:quiet?230:row.pool===2?316:286,a:-PI/2,inv:max(p.inv,1)});
 r.tide.counter=0;p.shield=min(round(p.max*.42),p.shield+r.guard);
 if(has(r,'coin'))income(r,12);
 event(r,'roomEnter',p,{kind:node.kind,layer:node.layer,act,room});
 if(quiet){r.props=[];s.mechanism={serial:0,contact:0,axis:0,lock:0,expires:0,gap:0,next:1};settleRoom(r,node)}
 else{
  setupTerrain(r);g.waves=squads(r,node);
  event(r,'gateWave',p,{pool:row.pool,wave:row.wave,total:LAST,stage:node.kind==='boss'?14:node.layer,stages:LAST,template:room});
  s.batch=1;const first=g.waves[0];send(r,first.codes,first);
 }
}
function settleRoom(r,node){
 const g=r.rogue;
 if(node.kind==='dock'){dropLoot(r,'boon',null);return}
 g.station={x:0,y:-58,kind:node.kind,event:null,age:0,near:false,used:false,left:true};
 if(node.kind==='event'){
  const seen=g.flags.events||[],pool=Book.events.filter(item=>!seen.includes(item.id)&&(item.id!=='pawn'||g.relics.length)&&(item.id!=='swap'||r.cards.length>1)&&(item.id!=='ember'||r.cards.length));
  const item=any(r,pool.length?pool:Book.events);g.station.event=item.id;g.flags.events=[...seen,item.id];
 }
 if(node.kind==='shop')stock(r);
 openGates(r);
}
function dropLoot(r,type,school=null,relic=null){
 const g=r.rogue,p=r.p,edge=bounds(r.levelState);
 let x=0,y=-24;
 if(dist({x,y},p)<150){x=p.x>0?-168:168;y=max(-edge.y+230,min(edge.y-130,p.y))}
 g.phase='reward';g.loot={x,y,type,school,relic,age:0,taken:false,serial:++g.serial};
 event(r,'lootDrop',g.loot,{kind:type,school});
}
function openGates(r){
 const g=r.rogue,node=nodeOf(g.map,g.at);
 let list=node.next.map(id=>nodeOf(g.map,id));
 if(has(r,'chart')&&list.length){
  const more=(g.map[node.layer+1]||[]).filter(item=>!list.includes(item));if(more.length)list=[...list,more[0]];
 }
 list.sort((a,b)=>a.col-b.col);
 const gap=list.length>3?212:list.length===2?330:290,wall=DOOR-bounds(r.levelState).y;
 g.gates=list.map((item,i)=>({x:(i-(list.length-1)/2)*gap,y:wall,node:item.id,kind:item.kind,reward:item.reward,school:item.school,age:0,near:false}));
 g.phase='open';r.levelState.open=true;
 event(r,'gateOpen',r.p,{count:list.length});
}
function clearRoom(r){
 const g=r.rogue,node=nodeOf(g.map,g.at);
 clearField(r);g.queue=[];g.cleared++;r.levelState.open=true;
 event(r,'stageClear',r.p,{stage:g.layer});event(r,'roomClear',r.p,{kind:g.kind});
 income(r,Rule.crystal.clear+Math.floor(threatOf(g.layer)/2)+own(r,46));
 if(has(r,'gourd'))restore(r,round(r.p.max*.06));
 if(node.kind==='elite'&&!g.roomHurt)g.flags.clean=true;
 if(node.kind==='warden'){g.flags.warden=true;g.pending=['relic','boon']}
 if(node.kind==='elite')g.pending=['boon']
 g.twice=g.vow&&node.kind==='battle';g.vow=false;
 dropLoot(r,node.reward,node.school);
}
export function cycle(r,dt){
 const g=r.rogue,s=r.levelState,p=r.p;
 r.elapsed+=dt;
 if(s.transition){
  if(--s.transition===0){const node=nodeOf(g.map,g.next);enterNode(r,node)}
  return false;
 }
 if(g.phase==='fight'){
  if(g.calls.length){const call=g.calls.shift();send(r,call.codes,{origin:call})}
  else if(s.batch<g.waves.length&&r.enemies.length<=(r.enemies.some(o=>o.champion)?1:Rule.waves.refill[g.act])){const wave=g.waves[s.batch++];send(r,wave.codes,wave)}
  if(!r.enemies.length){
   if(g.kind==='boss'){g.cleared++;s.awarded=true;r.duration=r.time;clearField(r);event(r,'stageClear',p,{stage:g.layer});return true}
   clearRoom(r);return false;
  }
  s.ticks++;terrainTick(r,dt);return false;
 }
 if(g.loot&&!g.loot.taken){
  g.loot.age+=dt;
  if(g.loot.age>.45&&dist(p,g.loot)<LOOT&&p.dashing<=0)take(r);
 }
 const spot=g.station;
 if(spot){
  spot.age+=dt;
  const near=dist(p,spot)<STATION+(spot.near?18:0);
  if(!near)spot.left=true;
  if(near&&spot.left&&!spot.used&&p.dashing<=0){spot.left=false;visit(r)}
  spot.near=near;
 }
 if(g.phase==='open')for(const gate of g.gates){
  gate.age+=dt;
  const dx=Math.abs(p.x-gate.x),dy=p.y-gate.y;
  gate.near=dx<98&&dy<150;
  if(gate.age>.7&&dx<62&&dy<66){leave(r,gate);break}
 }
 return false;
}
function leave(r,gate){
 const g=r.rogue,p=r.p;
 g.next=gate.node;g.phase='leave';g.gates=g.gates.filter(item=>item===gate);
 r.shots=[];r.hazards=[];g.queue=[];Object.assign(p,{vx:0,vy:0,moving:false,dashing:0,attack:0});
 r.levelState.transition=30;event(r,'gateChosen',gate,{kind:gate.kind,node:gate.node});
}
// Taking the promised reward. Choices stop the game, plain goods are added at once.
function take(r){
 const g=r.rogue,loot=g.loot;
 loot.taken=true;event(r,'lootTaken',loot,{kind:loot.type,school:loot.school});
 give(r,loot.type,loot.school,g.kind);
 if(!g.offer)after(r);
}
function give(r,type,school,source){
 const g=r.rogue,p=r.p;
 if(type==='boon')offerBoon(r,school,source);
 else if(type==='relic')offerRelic(r,source);
 else if(type==='rune')offerRune(r);
 else if(type==='crystal')income(r,Rule.crystal.reward+threatOf(g.layer)*2);
 else if(type==='life'){p.max+=20;p.hp=min(p.max,p.hp+20);event(r,'mend',p,{amount:20},mint)}
 else if(type==='core'){r.core++;r.meta.core++;event(r,'coreGranted',p,{reason:'room'})}
 else if(type==='tonic')r.heals=min(20,r.heals+1);
}
function after(r){
 const g=r.rogue;
 if(g.phase!=='reward')return;
 if(g.pending.length){const type=g.pending.shift();dropLoot(r,type,type==='boon'?floor(R(r)*6):null);return}
 if(g.twice){g.twice=false;const node=nodeOf(g.map,g.at);dropLoot(r,node.reward,node.school);return}
 openGates(r);
}
const open=(r,offer)=>{r.rogue.offer=offer;r.status='choice';r.choices=[]};
const width=r=>3-r.rogue.seals[6];
function tierRoll(r,bonus){
 const u=R(r)-r.luck-bonus-(has(r,'dice')?.09:0)-threatOf(r.rogue.layer)*.007;
 return min(3,(u<.03?3:u<.16?2:u<.5?1:0)+(has(r,'ink')?1:0));
}
function deal(r,school,count,floorTier,bonus){
 const g=r.rogue,held=new Set(r.cards.map(item=>item.id)),list=[];
 const schools=school==null?[0,1,2,3,4,5]:[school];
 const fits=id=>{
  if(held.has(id))return false;
  if(id<24)return schools.includes(id>>2);
  if(id<48){const row=Book.boons[id-24];return schools.includes(row.build)&&(!row.need||r.sets[row.build]>=row.need)}
  const row=Book.duos[id-48];return row.pair.some(v=>schools.includes(v))&&row.pair.every(v=>r.sets[v]>=2);
 };
 let pool=Array.from({length:BOONS},(_,id)=>id).filter(fits);
 const rare=pool.filter(id=>id>=48||id>=24&&Book.boons[id-24].slot==='legend');pool=pool.filter(id=>!rare.includes(id));
 while(list.length<count&&(pool.length||rare.length)){
  let id;
  if(rare.length&&(!pool.length||!list.some(item=>item.id>=48||item.slot==='legend')&&R(r)<.3)){id=any(r,rare);rare.splice(rare.indexOf(id),1)}
  else{
   // The dock deals three different schools so the first choice sets a direction.
   const fresh=school==null?pool.filter(v=>!list.some(item=>item.build===boon(v).build)):pool;
   id=any(r,fresh.length?fresh:pool);pool.splice(pool.indexOf(id),1);
  }
  const tier=max(floorTier,tierRoll(r,bonus));
  list.push(boon(id,tier,tier||R(r)<.25?floor(R(r)*6):-1));
 }
 return list;
}
const dealBoons=(r,school,source,floorTier)=>deal(r,school,width(r),floorTier,source==='elite'?.12:source==='dock'?.05:0);
function offerBoon(r,school,source='',floorTier=0){
 const items=dealBoons(r,school,source,floorTier);
 if(!items.length){income(r,45);return}
 for(const item of items)archive(r.meta).boons[item.id]=max(1,archive(r.meta).boons[item.id]);
 open(r,{type:'boon',items,school:school??null,floor:floorTier,source});
}
function relicPool(r,cursed=false){return Book.relics.filter(item=>!has(r,item.id)&&(cursed?item.rank===3:item.rank<3))}
function drawRelic(r,except=[]){
 const pool=relicPool(r).filter(item=>!except.includes(item.id));if(!pool.length)return null;
 const u=R(r)-(threatOf(r.rogue.layer)*.012),rank=u<.12?2:u<.45?1:0,exact=pool.filter(item=>item.rank===rank);
 return any(r,exact.length?exact:pool).id;
}
function drawRelics(r,source){
 const count=source==='vault'||source==='warden'?3:2,items=[];
 for(let i=0;i<count;i++){
  const cursed=source==='vault'&&i===2&&R(r)<.45?relicPool(r,true):[];
  const id=cursed.length?any(r,cursed).id:drawRelic(r,items);if(id)items.push(id);
 }
 return items;
}
function offerRelic(r,source){
 const items=drawRelics(r,source);
 if(!items.length){income(r,60);return}
 open(r,{type:'relic',items,source});
}
function offerRune(r){
 const items=r.runes.map((rank,slot)=>({slot,rank:rank+1})).filter(item=>item.rank<=3);
 if(!items.length){income(r,60);return}
 open(r,{type:'rune',items});
}
function merge(r,item,sign){
 const p=r.p,g=r.rogue;
 if(item.id<24)r.b[item.id]=max(0,r.b[item.id]+sign*item.value);
 else{g.b[item.id]=max(0,(g.b[item.id]||0)+sign*item.value);if(!g.b[item.id])delete g.b[item.id]}
 const life=(item.id===18?item.value:0)+(item.affix===2?item.v:0);
 if(life){p.max+=sign*life;p.hp=max(1,min(p.max,p.hp+(sign>0?life:0)))}
 if(item.id===9)p.crit+=sign*item.value/100;
 if(item.affix===0)p.power+=sign*item.v;if(item.affix===1)p.crit+=sign*item.v/100;if(item.affix===3)p.speed+=sign*2.82*item.v;
 if(item.affix===4)p.haste+=sign*item.v;if(item.affix===5)p.charge+=sign*item.v/100;
}
export function grant(r,item){
 const m=archive(r.meta);
 merge(r,item,1);r.cards.push(item);r.sets=schoolSets(r.cards);m.boons[item.id]=2;
 if(item.id<24)r.meta.seen[item.id]++;
 event(r,'level',r.p);
}
function drop(r,index){const [item]=r.cards.splice(index,1);merge(r,item,-1);r.sets=schoolSets(r.cards)}
const canTemper=r=>r.cards.map((item,index)=>index).filter(index=>r.cards[index].tier<3&&r.cards[index].slot!=='duo'&&r.cards[index].slot!=='legend');
function temper(r,index){
 const old=r.cards[index];merge(r,old,-1);
 const next=boon(old.id,old.tier+1,old.affix);r.cards[index]=next;merge(r,next,1);r.sets=schoolSets(r.cards);
}
export function gain(r,id){
 const p=r.p,g=r.rogue,m=archive(r.meta);
 if(!relicOf(id)||has(r,id))return false;
 g.relics.push(id);if(!m.relics.includes(id))m.relics.push(id);
 if(id==='lens')p.crit+=.08;if(id==='flask')r.heals=min(20,r.heals+1);if(id==='boots')p.speed*=1.1;if(id==='rope')p.dashMax*=.85;if(id==='bell')p.cdMax*=.85;
 if(id==='candle')p.charge+=.35;if(id==='dice')r.rerolls=min(30,r.rerolls+2);if(id==='heart'){p.max+=60;p.hp=p.max}
 if(id==='chain'){p.max=round(p.max*.75);p.hp=min(p.hp,p.max)}
 event(r,'relicGain',p,{relic:id});return true;
}
function lose(r,index){
 const p=r.p,[id]=r.rogue.relics.splice(index,1);
 if(id==='lens')p.crit-=.08;if(id==='boots')p.speed/=1.1;if(id==='rope')p.dashMax/=.85;if(id==='bell')p.cdMax/=.85;if(id==='candle')p.charge-=.35;
 if(id==='heart'){p.max-=60;p.hp=min(p.hp,p.max)}if(id==='chain')p.max=round(p.max/.75);
 return id;
}
const price=(r,n)=>round(n*(1+Rule.seal.greed*r.rogue.seals[5]));
function stock(r){
 const g=r.rogue,goods=[],first=drawRelic(r),second=drawRelic(r,[first]);
 for(const id of [first,second])if(id)goods.push({kind:'relic',id,price:price(r,Rule.price.relic[relicOf(id).rank]),sold:false});
 const [item]=deal(r,r.sets.some(Boolean)?r.sets.indexOf(max(...r.sets)):floor(R(r)*6),1,1,.1);
 if(item)goods.push({kind:'boon',card:item,price:price(r,Rule.price.boon[item.tier]),sold:false});
 if(r.runes.some(rank=>rank<3))goods.push({kind:'rune',price:price(r,Rule.price.rune),sold:false});
 goods.push({kind:'tonic',price:price(r,Rule.price.tonic),sold:false},{kind:'mend',price:price(r,Rule.price.mend),sold:false});
 g.stall=goods;
}
// The pictures the next choice will show, so that they can be loaded in time. The seed is put back: looking changes nothing.
export function peek(r){
 const g=r.rogue,seed=r.seed,offer=g.offer,loot=g.loot&&!g.loot.taken?g.loot:null,list=[];
 const boons=items=>items.map(item=>'boon-'+item.id),runes=()=>[0,1,2].map(slot=>'rune-'+(r.weapon*3+slot));
 const relics=source=>drawRelics(r,source).map(id=>'relic-'+id);
 if(offer?.type==='boon')list.push(...boons(offer.items));
 else if(offer?.type==='relic')list.push(...offer.items.map(id=>'relic-'+id));
 else if(offer?.type==='temper')list.push(...offer.items.map(slot=>'boon-'+r.cards[slot].id));
 else if(loot?.type==='boon')list.push(...boons(dealBoons(r,loot.school,g.kind,0)));
 else if(loot?.type==='relic')list.push(...relics(g.kind));
 if(offer?.type==='rune'||loot?.type==='rune'||['camp','shop'].includes(g.kind))list.push(...runes());
 if(g.kind==='vault')list.push(...relics('vault'));
 // The fire opens on what is already owned, and both the fire and the shop can open on the weapon's own runes.
 if(g.kind==='camp')list.push('deed-rest','deed-temper','deed-rune',...r.cards.map(item=>'boon-'+item.id));
 if(g.kind==='event'&&g.station?.event)list.push('event-'+g.station.event);
 for(const item of g.stall||[])list.push(item.kind==='relic'?'relic-'+item.id:item.kind==='boon'?'boon-'+item.card.id:item.kind==='rune'?'deed-rune':'goods-'+item.kind);
 r.seed=seed;return list;
}
function visit(r){
 const g=r.rogue,spot=g.station;
 event(r,'stationOpen',spot,{kind:spot.kind});
 if(spot.kind==='vault'){spot.used=true;offerRelic(r,'vault')}
 else if(spot.kind==='shop')open(r,{type:'shop'});
 else if(spot.kind==='camp')open(r,{type:'camp'});
 else open(r,{type:'event',id:spot.event});
}
function close(r){
 const g=r.rogue;
 g.offer=null;r.choices=[];r.status='play';r.p.inv=max(.6,r.p.inv);
 if(g.back){const back=g.back;g.back=null;open(r,{type:back});return}
 after(r);
}
const amount=(word,name)=>+word.slice(name.length);
function affordable(r,text){
 for(const word of text.split(' '))if(word.startsWith('pay')&&r.rogue.crystals<amount(word,'pay'))return false;
 return true;
}
export function eventOptions(r){
 const row=Book.events.find(item=>item.id===r.rogue.offer?.id);
 return row?row.options.map(item=>({...item,ready:affordable(r,item.do)})):[];
}
function perform(r,text){
 const g=r.rogue,p=r.p,note=[];
 g.offer=null;
 const relic=(ranks)=>{const pool=relicPool(r).filter(item=>!ranks||ranks.includes(item.rank)),id=ranks?(pool.length?any(r,pool).id:null):drawRelic(r);if(id){gain(r,id);note.push('获得遗物「'+relicOf(id).name+'」')}else income(r,60)};
 for(const word of text.split(' ').filter(Boolean)){
  if(word.startsWith('hurt')){const n=round(p.max*amount(word,'hurt')/100);p.hp=max(1,p.hp-n);note.push('生命 −'+n)}
  else if(word.startsWith('heal')){const n=round(p.max*amount(word,'heal')/100);restore(r,n);note.push('恢复生命')}
  else if(word.startsWith('maxloss')){const n=round(p.max*amount(word,'maxloss')/100);p.max-=n;p.hp=min(p.hp,p.max);note.push('生命上限 −'+n)}
  else if(word.startsWith('max')){const n=amount(word,'max');p.max+=n;p.hp+=n;note.push('生命上限 +'+n)}
  else if(word.startsWith('pay')){g.crystals-=amount(word,'pay');note.push('潮晶 −'+amount(word,'pay'))}
  else if(word.startsWith('crystal')){income(r,amount(word,'crystal'));note.push('潮晶 +'+amount(word,'crystal'))}
  else if(word==='gamblelife'){if(R(r)<.5)relic();else{const n=round(p.max*.25);p.hp=max(1,p.hp-n);note.push('贝壳是空的，生命 −'+n)}}
  else if(word.startsWith('gamble')){if(R(r)<.5){income(r,amount(word,'gamble'));note.push('赢得 '+amount(word,'gamble')+' 潮晶')}else note.push('贝壳是空的')}
  else if(word.startsWith('reroll')){r.rerolls=min(30,r.rerolls+1);note.push('刷新次数 +1')}
  else if(word.startsWith('temper')){
   for(let i=0;i<amount(word,'temper');i++){const list=canTemper(r);if(!list.length)break;const index=any(r,list);temper(r,index);note.push('「'+r.cards[index].name+'」升为'+['普通','稀有','史诗','神话'][r.cards[index].tier])}
  }
  else if(word.startsWith('sell')){const id=lose(r,0);income(r,amount(word,'sell'));note.push('卖出「'+relicOf(id).name+'」')}
  else if(word==='relic')relic();
  else if(word==='common')relic([0]);
  else if(word==='mask'){gain(r,'mask');note.push('获得遗物「溺者面具」')}
  else if(word==='tonic'){r.heals=min(20,r.heals+1);note.push('药剂 +1')}
  else if(word==='vow'){g.vow=true;note.push('誓约已立')}
  else if(word==='epic')offerBoon(r,null,'event',2);
  else if(word==='rune')offerRune(r);
  else if(word==='swap'){
   const index=floor(R(r)*r.cards.length),name=r.cards[index].name;drop(r,index);note.push('失去「'+name+'」');
   for(const item of deal(r,null,2,0,.08)){grant(r,item);note.push('获得「'+item.name+'」')}
  }
 }
 if(note.length)event(r,'fortune',p,{text:note.join('，')});
 return !!g.offer;
}
export function pick(r,index){
 const g=r.rogue,offer=g?.offer,p=r.p;
 if(!offer||r.status!=='choice'||!Number.isInteger(index)||index<0)return false;
 if(offer.type==='boon'){const item=offer.items[index];if(!item)return false;grant(r,item);close(r);return true}
 if(offer.type==='relic'){if(!gain(r,offer.items[index]))return false;close(r);return true}
 if(offer.type==='rune'){const item=offer.items[index];if(!item)return false;r.runes[item.slot]=item.rank;close(r);return true}
 if(offer.type==='temper'){if(offer.items[index]==null)return false;temper(r,offer.items[index]);close(r);return true}
 if(offer.type==='camp'){
  if(index===0)restore(r,round(p.max*Rule.camp.rest));
  else if(index===1){const list=canTemper(r);if(!list.length)return false;g.station.used=true;while(list.length>3)list.splice(floor(R(r)*list.length),1);open(r,{type:'temper',items:list});return true}
  else if(index===2){if(!r.runes.some(rank=>rank<3))return false;g.station.used=true;offerRune(r);return true}
  else return false;
  g.station.used=true;close(r);return true;
 }
 if(offer.type==='event'){
  const option=eventOptions(r)[index];if(!option?.ready)return false;
  g.station.used=true;if(!perform(r,option.do))close(r);return true;
 }
 if(offer.type==='shop'){
  const item=g.stall[index];if(!item||item.sold||g.crystals<item.price)return false;
  if(item.kind==='mend'&&p.hp>=p.max)return false;
  g.crystals-=item.price;item.sold=true;event(r,'purchase',p,{kind:item.kind});
  if(item.kind==='relic')gain(r,item.id);else if(item.kind==='boon')grant(r,item.card);
  else if(item.kind==='tonic')r.heals=min(20,r.heals+1);else if(item.kind==='mend')restore(r,round(p.max*.3));
  else{g.back='shop';offerRune(r)}
  return true;
 }
 return false;
}
export function reroll(r){
 const g=r.rogue,offer=g?.offer;
 if(!offer||r.status!=='choice')return false;
 if(offer.type==='shop'){const cost=price(r,Rule.price.restock);if(g.crystals<cost)return false;g.crystals-=cost;stock(r);return true}
 if(offer.type!=='boon'||!r.rerolls||has(r,'ink'))return false;
 const keep=offer.source;r.rerolls--;offerBoon(r,offer.school,keep,offer.floor);return true;
}
export function skip(r){
 const g=r.rogue,offer=g?.offer;
 if(!offer||r.status!=='choice')return false;
 if(['boon','relic','rune'].includes(offer.type)&&!g.back)income(r,18);
 if(offer.type==='temper')g.station.used=false;
 close(r);return true;
}
export function finishRun(r,outcome){
 if(!r||r.recorded||r.practice||r.inTick)return;
 r.recorded=true;settle(r,outcome);
}
export const Rogue={begin,cycle,pick,reroll,skip,eventOptions,peek,grant,gain,finish:finishRun,archive,sealPoints,temperable:canTemper,price};
export { Boons, Book, Rule, nodeOf, LAST, GATE, actOf, boon };
