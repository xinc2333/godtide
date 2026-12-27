// Plays whole routes without a screen. Usage: node rogue_run.cjs [runs per weapon] [model] [first seed] [--growth N]
const assert=require('node:assert/strict');
const {Engine}=require('../../../01-foundation/01-Core/src/engine.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {player}=require('../../06-Balance/tests/l4_profiles.cjs');
const {chart,LAST,nodeOf}=require('../src/rogue-map.js');
const args=process.argv.slice(2),growth=args.includes('--growth')?+args[args.indexOf('--growth')+1]:0;
const [count=2,model='first_encounter',first=1]=args.filter((v,i)=>!v.startsWith('--')&&args[i-1]!=='--growth');
const Rogue=Engine.rogue;
let ahead=0;
for(let seed=1;seed<400;seed++){
 const map=chart(seed*7919);
 assert.equal(map.length,LAST+1);
 for(const row of map.slice(0,-1))for(const node of row){
  assert(node.next.length>=1);if(map[node.layer+1].length>1)assert(node.next.length>=2,'one way out at '+node.id);
 }
 for(const row of map.slice(1))for(const node of row)assert(map[node.layer-1].some(prior=>prior.next.includes(node.id)));
}
function decide(run,random){
 const g=run.rogue,offer=g.offer;assert(offer,'choice without an offer');
 if(offer.type==='boon'){
  const score=item=>item.tier*1.5+Math.min(4,run.sets[item.build])*1.1+(item.slot==='legend'||item.slot==='duo'?4:0)+random();
  const list=offer.items.map(score);assert(Rogue.pick(run,list.indexOf(Math.max(...list))));
 }else if(offer.type==='shop'){
  const index=g.stall.findIndex(item=>!item.sold&&item.price<=g.crystals&&(item.kind!=='mend'||run.p.hp<run.p.max*.6));
  if(index<0||random()<.1)assert(Rogue.skip(run));else assert(Rogue.pick(run,index));
 }else if(offer.type==='camp'){
  if(run.p.hp<run.p.max*.62||!Rogue.temperable(run).length)assert(Rogue.pick(run,0));else assert(Rogue.pick(run,1));
 }else if(offer.type==='event'){
  const options=Rogue.eventOptions(run),ready=options.map((item,i)=>item.ready?i:-1).filter(i=>i>=0);
  assert(Rogue.pick(run,ready[Math.floor(random()*ready.length)]),offer.id);
 }else assert(Rogue.pick(run,Math.floor(random()*offer.items.length)),offer.type);
}
function sound(run){
 const p=run.p,g=run.rogue;
 for(const key of ['hp','max','x','y','cd','dash','power','speed','crit','haste','ult','shield'])assert(Number.isFinite(p[key]),key);
 assert(p.hp<=p.max+1e-6&&p.max>0&&g.crystals>=0&&run.enemies.every(o=>Number.isFinite(o.hp)&&Number.isFinite(o.x)));
 assert(g.queue.length<=64&&run.hazards.length<400&&run.shots.length<600);
}
function play(weapon,seed){
 const meta=Engine.meta();
 if(growth){meta.ash=30000;meta.core=30;for(let i=0;i<8;i++)for(let k=0;k<(growth>1?9:2);k++)Engine.upgrade(meta,'talent',i)}
 let run=Engine.start(meta,weapon,0,seed,{mode:'extended',rogue:true});
 const pilot=player({weapon,model,strategy:seed%3,inputSeed:seed*31+weapon});
 let state=seed*977+weapon+1;const random=()=>((state=(Math.imul(state,1103515245)+12345)&0x7fffffff)/0x7fffffff);
 const rooms=[];let step=0,room=null,saves=0;
 for(;step<90000&&['play','choice'].includes(run.status);step++){
  if(run.status==='choice'){
   if(step%3===0){const kept=run;try{Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults}))}catch(error){console.log('BAD SAVE',weapon,seed,JSON.stringify({hp:kept.p.hp,max:kept.p.max,p:kept.p,offer:kept.rogue.offer?.type,heals:kept.heals,rerolls:kept.rerolls,runes:kept.runes}).slice(0,1200));throw error}run=Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults})).savedRun;run.meta=meta;saves++}
   decide(run,random);pilot.reset();continue;
  }
  const g=run.rogue,p=run.p;
  let input;
  if(g.phase==='fight'||run.levelState.transition||run.execution)input=pilot.sample(run,step);
  else{
   let goal=null;
   if(g.phase==='reward'&&g.loot&&!g.loot.taken)goal=g.loot;
   else if(g.station&&!g.station.used&&!g.station.seen&&g.phase==='open'){goal=g.station;if(Math.hypot(p.x-goal.x,p.y-goal.y)<80&&g.kind==='shop')g.station.seen=true}
   else if(g.gates.length){
    const want=gate=>gate.kind==='elite'?(p.hp>p.max*.6?3:-2):gate.kind==='shop'?(g.crystals>90?3:0):gate.kind==='camp'?(p.hp<p.max*.6?4:1):gate.reward==='boon'?2:1;
    goal=g.gates.slice().sort((a,b)=>want(b)-want(a))[0];
   }
   const dx=goal?goal.x-p.x:0,dy=goal?goal.y-p.y:0;
   input={x:Math.abs(dx)>14?Math.sign(dx):0,y:Math.abs(dy)>14?Math.sign(dy):0,ax:p.x,ay:p.y-100};
  }
  // Looking ahead for the pictures of the next choice must name every card that then comes, and must not touch the run.
  const waiting=run.rogue.loot&&!run.rogue.loot.taken&&run.status==='play'?JSON.stringify(run):'',seen=waiting?Rogue.peek(run):[];
  if(waiting)assert.equal(JSON.stringify(run),waiting,'looking ahead changed the run');
  const events=Engine.tick(run,input,1/60);sound(run);
  if(waiting&&run.status==='choice'&&['boon','relic','rune'].includes(run.rogue.offer.type)){
   const type=run.rogue.offer.type,shown=run.rogue.offer.items.map(item=>type==='boon'?'boon-'+item.id:type==='relic'?'relic-'+item:'rune-'+(run.weapon*3+item.slot));
   for(const id of shown)assert(seen.includes(id),'picture not loaded ahead: '+id+' for '+type);
   ahead++;
  }
  for(const item of events){
   if(item.type==='roomEnter'){room={layer:item.layer,kind:item.kind,room:item.room,start:step,hp:Math.round(run.p.hp),max:run.p.max,loss:0};rooms.push(room)}
   if(item.type==='damageBreakdown')room.loss+=item.value;
   if(item.type==='roomClear'||item.type==='win')room.clear=((step-room.start)/60).toFixed(1);
  }
  if(step%977===0&&run.status==='play'&&!run.execution){
   const before=JSON.stringify({...run,meta:0,events:0});try{Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults}))}catch(error){console.log('BAD SAVE',weapon,seed,JSON.stringify({p:run.p,f:run.fight,e:run.enemies}).slice(0,2600));throw error}run=Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults})).savedRun;run.meta=meta;saves++;
   assert.equal(run.p.hp,JSON.parse(before).p.hp);
  }
 }
 assert(['win','dead'].includes(run.status),'stuck: weapon '+weapon+' seed '+seed+' '+JSON.stringify(rooms.at(-1))+' '+run.rogue.phase);
 assert(run.rogue.report&&meta.rogue.history.length===1&&meta.rogue.runs===1);
 return {weapon,seed,status:run.status,layer:run.rogue.layer,time:run.time,cards:run.cards.length,relics:run.rogue.relics.length,crystals:run.rogue.earned,sets:run.sets.join(''),peak:run.peak,runes:run.runes.join(''),rooms,saves,report:run.rogue.report};
}
const rows=[];
for(let weapon=0;weapon<3;weapon++)for(let i=0;i<+count;i++)rows.push(play(weapon,+first+i*13));
for(const row of rows)if(args.includes('--rooms'))console.log(row.weapon,row.seed,row.status,row.rooms.map(q=>q.layer+q.kind[0]+q.kind[1]+' '+(q.clear||'-')+'s '+q.hp+'/'+q.max+' -'+Math.round(q.loss)).join(' | '));
for(const weapon of [0,1,2]){
 const list=rows.filter(row=>row.weapon===weapon),mean=key=>(list.reduce((sum,row)=>sum+row[key],0)/list.length).toFixed(1);
 console.log('weapon',weapon,'wins',list.filter(row=>row.status==='win').length+'/'+list.length,'layer',mean('layer'),'sec',mean('time'),'boons',mean('cards'),'relics',mean('relics'),'crystals',mean('crystals'),'peak',mean('peak'),'died at',list.filter(row=>row.status==='dead').map(row=>row.layer).sort((a,b)=>a-b).join(','));
}
if(args.includes('--layers')){
 const table={};
 for(const row of rows)for(const q of row.rooms){const key=String(q.layer).padStart(2,'0')+q.kind;(table[key]??=[]).push(q)}
 for(const key of Object.keys(table).sort()){const list=table[key],done=list.filter(q=>q.clear);console.log(key.padEnd(10),'n',list.length,'sec',(done.reduce((s,q)=>s+ +q.clear,0)/(done.length||1)).toFixed(1),'loss%',(100*list.reduce((s,q)=>s+q.loss/q.max,0)/list.length).toFixed(0),'hp%',(100*list.reduce((s,q)=>s+q.hp/q.max,0)/list.length).toFixed(0))}
}
assert(ahead>rows.length*3,'too few choices were looked at ahead: '+ahead);
console.log('PASS rogue route, saves '+rows.reduce((sum,row)=>sum+row.saves,0)+', choices seen ahead '+ahead);
