// Battle notes: they must agree with the rules, survive a reload and never disturb a save.
const assert=require('node:assert/strict');
const {Engine}=require('../../../01-foundation/01-Core/src/engine.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {player}=require('../../06-Balance/tests/l4_profiles.cjs');
const {createJournal,SLOT}=require('../src/journal.js');
const Rogue=Engine.rogue;
const shelf=()=>{const data=new Map();return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};

function voyage(storage,weapon,seed,{reload=true,model='veteran'}={}){
 const meta=Engine.meta();let now=1e12,notes=createJournal({storage,clock:()=>now,probe:()=>({test:true})});
 let run=Engine.start(meta,weapon,0,seed,{mode:'extended',rogue:true});
 const pilot=player({weapon,model,strategy:seed%3,inputSeed:seed*31+weapon}),truth={rooms:[],hits:0,lost:0,choices:0,real:0};
 for(let step=0;step<90000&&['play','choice'].includes(run.status);step++){
  now+=1000/60;truth.real+=1/60;notes.frame(run,1/60,run.status==='play');
  if(run.status==='choice'){
   const offer=notes.ask(run);let index=-1;
   for(let i=0;i<4&&index<0;i++)if(Rogue.pick(run,i))index=i;
   if(index<0)assert(Rogue.skip(run));
   notes.answer(run,offer,index<0?'skip':'pick',index<0?null:index);truth.choices++;pilot.reset();continue;
  }
  const g=run.rogue,p=run.p,at=g.at;let input;
  if(truth.rooms.at(-1)!==at)truth.rooms.push(at);
  if(g.phase==='fight'||run.levelState.transition||run.execution)input=pilot.sample(run,step);
  else{
   const goal=g.phase==='reward'&&g.loot&&!g.loot.taken?g.loot:g.gates[0]||p,dx=goal.x-p.x,dy=goal.y-p.y;
   input={x:Math.abs(dx)>14?Math.sign(dx):0,y:Math.abs(dy)>14?Math.sign(dy):0,ax:p.x,ay:p.y-100};
  }
  const events=Engine.tick(run,input,1/60);
  for(const e of events)if(e.type==='damageBreakdown'){truth.hits++;truth.lost+=Math.round(e.value)}
  notes.tick(run,events,events.some(e=>e.type==='damageBreakdown')?'试探':'');
  // The page closes and opens again: both slots were written together, so the notes go on from the same step.
  if(reload&&step%1500===1499&&run.status==='play'&&!run.execution){
   notes.store();run=Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults})).savedRun;run.meta=meta;
   notes=createJournal({storage,clock:()=>now});
  }
 }
 notes.end(run,{label:'试探',amount:9});notes.end(run,null,'quit');notes.store();
 return {run,truth,notes};
}

for(const [weapon,seed] of [[0,5],[1,18],[2,44]]){
 const storage=shelf(),{run,truth,notes}=voyage(storage,weapon,seed),book=JSON.parse(storage.data.get(SLOT));
 assert.equal(book.runs.length,1,'a reload must not split a voyage');
 const [item]=book.runs,sum=(list,pick)=>list.reduce((n,v)=>n+pick(v),0),hits=item.rooms.flatMap(v=>Object.values(v.hits));
 assert.equal(item.result,run.status);assert.equal(item.layer,run.rogue.layer);
 assert.deepEqual([...new Set(item.rooms.map(v=>v.at))],[...new Set(truth.rooms.concat(run.rogue.at))]);
 assert.equal(sum(hits,v=>v[0]),truth.hits);assert.equal(sum(hits,v=>v[1]),truth.lost);
 assert.equal(sum(item.rooms,v=>v.kills),run.kills);assert.equal(item.choices.length,truth.choices);
 assert(Math.abs(item.real-truth.real)<.2&&item.real>=item.time);
 assert(Math.abs(sum(item.rooms,v=>v.stay)-item.time)<item.rooms.length*.1+.1);
 assert(item.rooms.every(v=>!v.base&&v.stay>=(v.fight||0)-.1&&v.low<=v.life[0]&&(v.kind!=='battle'||v.fight===null||v.fight>1&&v.peak>0)));
 assert(item.choices.every(v=>v.type&&v.list.length&&v.wait>=0&&(v.act==='skip'||v.took!=null)),JSON.stringify(item.choices));
 assert(item.last.length<=6&&(item.result!=='dead'||item.cause.label==='试探'));
 const file=notes.dump({gpu:'x'});assert(/^godtide-[a-z0-9]{6}-\d{4}-\d\d-\d\d\.json$/.test(file.name));assert.equal(JSON.parse(file.text).runs[0].id,item.id);
 assert(file.text.length<60000,'notes of one voyage are too long: '+file.text.length);
}
{ // Notes watch only: the same voyage without them ends the same way.
 const plain=voyage({getItem:()=>null,setItem(){}},0,5,{reload:false}).run,noted=voyage(shelf(),0,5,{reload:false}).run;
 assert.deepEqual([plain.time,plain.kills,plain.p.hp],[noted.time,noted.kills,noted.p.hp]);
}
{ // Damaged notes are replaced, old voyages make room for new ones.
 const storage=shelf();storage.data.set(SLOT,'{"version":1,"runs":7');
 for(let i=0;i<34;i++){
  const notes=createJournal({storage}),run=Engine.start(Engine.meta(),0,0,900+i,{mode:'extended',rogue:true});
  notes.tick(run,Engine.tick(run,{x:0,y:0,ax:0,ay:-9},1/60));notes.end(run,null,'quit');assert(notes.store());assert.equal(notes.store(),false);
 }
 const book=JSON.parse(storage.data.get(SLOT));assert.equal(book.runs.length,30);assert.equal(book.runs[0].id,'933-0');assert.equal(book.runs[0].result,'quit');
}
console.log('PASS battle notes');
