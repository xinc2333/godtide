// Rules of the voyage that a whole-run simulation would not notice when they break.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {Engine}=require('../../../01-foundation/01-Core/src/engine.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {Book,Rule,relicOf,boon,BOONS}=require('../src/rogue-data.js');
const {nodeOf}=require('../src/rogue-map.js');
const Meta=require('../src/rogue-meta.js');
const Rogue=Engine.rogue,launch=(meta=Engine.meta(),weapon=0,seed=77)=>Engine.start(meta,weapon,0,seed,{mode:'extended',rogue:true});
const step=(run,n=1,input={x:0,y:0,ax:0,ay:-100})=>{for(let i=0;i<n;i++)Engine.tick(run,input,1/60)};
const visit=(run,kind)=>{
 const g=run.rogue,node=g.map.flat().find(item=>item.kind===kind&&item.layer>g.layer);
 g.path=[0];for(let layer=1;layer<node.layer;layer++)g.path.push(g.map[layer][0].id);
 g.offer=null;run.status='play';g.next=node.id;g.phase='leave';run.levelState.transition=1;step(run,2);assert.equal(g.kind,kind);
};
const open=run=>{const {x,y}=run.rogue.station;Object.assign(run.p,{x,y:y+40,vx:0,vy:0,dashing:0});for(let i=0;i<30&&run.status==='play';i++)step(run);assert.equal(run.status,'choice')};
const keep=(meta,run)=>Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults}));

// Every named thing must be read by the rules, not only by the screens.
const src=path.join(__dirname,'../src'),others=['../../03-Combat/src','../src'].flatMap(dir=>fs.readdirSync(path.join(__dirname,dir)).map(name=>path.join(__dirname,dir,name)));
const code=[...new Set(others)].filter(file=>file.endsWith('.js')).map(file=>fs.readFileSync(file,'utf8')).join('\n');
for(const item of Book.relics)assert(code.includes("'"+item.id+"'"),'relic without a rule: '+item.id);
for(const item of Book.affixes)assert(code.includes("'"+item.id+"'"),'affix without a rule: '+item.id);
for(let id=24;id<BOONS;id++)assert(new RegExp('\\b(own|might|has|lit)\\([a-z.]+,'+id+'\\b').test(code),'boon without a rule: '+id+' '+boon(id).name);
for(const item of Book.boons.concat(Book.duos))assert(!boon(item.id).desc.includes('#'),'open number in '+item.name);
for(const list of [Book.relics,Book.events,Book.marks])assert.equal(new Set(list.map(item=>item.id)).size,list.length);

{ // Waves: every fight on every map has a size, keeps to it, and never holds more guns or shields than a player can read.
 const {chart}=require('../src/rogue-map.js'),{Stages}=require('../../../03-world/08-Level/src/progress.js'),count=(codes,code)=>codes.split(code).length-1;
 for(let seed=1;seed<300;seed++)for(const node of chart(seed*7919).flat())if(['battle','elite'].includes(node.kind))assert(Rule.waves[node.kind][node.layer]?.length>=3,'no waves for '+node.kind+' '+node.layer);
 for(const kind of ['battle','elite'])for(let seed=1;seed<60;seed++){
  const run=launch(undefined,seed%3,seed*31);visit(run,kind);
  const g=run.rogue,sizes=Rule.waves[kind][g.layer],most=Rule.threat[g.layer]>=8?3:2;
  assert.deepEqual(g.waves.map(wave=>wave.codes.length),sizes);assert.equal(run.enemies.length,sizes[0]);
  for(const wave of g.waves)assert(count(wave.codes,'L')<=most&&count(wave.codes,'P')<=most,wave.codes);
  if(kind==='battle')Stages.find(row=>row.id===g.room).batches.forEach((codes,i)=>assert(g.waves[i].codes.startsWith(codes)));
  else assert.equal(run.enemies.filter(enemy=>enemy.champion).length,1);
  assert(keep(run.meta,run));
 }
}
{ // Shop: no purchase without crystals, one sale per item, restocking costs.
 const meta=Engine.meta(),run=launch(meta);visit(run,'shop');open(run);
 const g=run.rogue,index=g.stall.findIndex(item=>item.kind==='relic'),item=g.stall[index];
 g.crystals=item.price-1;assert.equal(Rogue.pick(run,index),false);assert(!g.relics.length);
 g.crystals=item.price+5;assert(Rogue.pick(run,index));assert.deepEqual([g.crystals,g.relics],[5,[item.id]]);
 assert.equal(Rogue.pick(run,index),false);assert.equal(Rogue.reroll(run),false);
 assert(keep(meta,run));assert(Rogue.skip(run));assert.equal(run.status,'play');
}
{ // Camp: one deed only. Temper leads back when refused.
 const run=launch();visit(run,'camp');Rogue.grant(run,boon(0,0,-1));open(run);
 assert(Rogue.pick(run,1));assert.equal(run.rogue.offer.type,'temper');assert(Rogue.skip(run));
 assert.equal(run.rogue.station.used,false);
 if(run.status==='play'){run.p.y+=200;step(run,3);open(run)}
 run.p.hp=10;assert(Rogue.pick(run,0));assert.equal(Math.round(run.p.hp),10+Math.round(run.p.max*Rule.camp.rest));assert(run.rogue.station.used);
}
{ // Every event option can be taken when it says it is ready, and leaves a sound run.
 for(const event of Book.events)for(let index=0;index<event.options.length;index++){
  const meta=Engine.meta(),run=launch(meta,index%3,900+index);visit(run,'event');
  for(const id of [0,5,10])Rogue.grant(run,boon(id,0,-1));Rogue.gain(run,'coin');run.rogue.crystals=200;run.rogue.station.event=event.id;open(run);
  assert.equal(run.rogue.offer.id,event.id);assert(Rogue.eventOptions(run)[index].ready,event.id+index);assert(Rogue.pick(run,index),event.id+index);
  for(let n=0;n<4&&run.status==='choice';n++)assert(Rogue.skip(run));
  assert(run.p.hp>0&&run.p.hp<=run.p.max&&run.rogue.crystals>=0,event.id);step(run,5);keep(meta,run);
 }
}
{ // Relics that change numbers give them back when they are sold.
 const run=launch(),p=run.p,before=['crit','speed','dashMax','cdMax','charge','max'].map(key=>+p[key].toFixed(6));
 for(const id of ['lens','boots','rope','bell','candle','heart']){assert(Rogue.gain(run,id));assert.equal(Rogue.gain(run,id),false)}
 assert(['crit','speed','max'].every((key,i)=>p[key]>[before[0],before[1],before[5]][i]));
}
{ // Forging: price is charged once, ranks stop at three, a form belongs to its weapon.
 const meta=Engine.meta();meta.core=50;meta.ash=5000;Meta.archive(meta);
 assert.equal(Meta.selectAspect(meta,1),false);const price=Meta.aspectCost(meta,1);assert(Meta.forgeAspect(meta,1));assert.equal(meta.core,50-price.core);
 assert(Meta.selectAspect(meta,1));assert.equal(launch(meta).rogue.aspect,1);assert.equal(launch(meta,1).rogue.aspect,3);
 while(Meta.aspectCost(meta,1))assert(Meta.forgeAspect(meta,1));assert.equal(meta.rogue.ranks[1],3);assert.equal(Meta.forgeAspect(meta,1),false);
 assert.equal(Meta.setSeal(meta,0,1),false,'seals stay shut before the first win');meta.rogue.wins=1;assert(Meta.setSeal(meta,0,1));assert.equal(Meta.setSeal(meta,0,9),false);
}
{ // Settlement: once per run, seals pay, the fixed-mode board stays untouched.
 const pay=seals=>{const meta=Engine.meta(),run=launch(meta);run.rogue.seals=seals;run.rogue.cleared=9;run.rogue.layer=9;run.status='dead';Rogue.finish(run,'dead');const ash=meta.ash;Rogue.finish(run,'dead');assert.equal(meta.ash,ash);
  assert.equal(meta.history.length,0);assert(!meta.bestScore);assert.equal(meta.rogue.history.length,1);return ash};
 assert(pay([3,2,0,0,0,0,0,0])>pay(Array(8).fill(0)));
}
{ // Saves: an edited voyage is refused.
 const meta=Engine.meta(),run=launch(meta);Rogue.gain(run,'coin');keep(meta,run);
 const spoil=(change,name)=>{const copy=JSON.parse(Vault.pack({meta,run,settings:Vault.defaults}));change(copy.run.rogue,copy.run);assert.throws(()=>Vault.unpack(JSON.stringify(copy)),undefined,name)};
 spoil(g=>{g.map[1][0].kind='vault'},'map');spoil(g=>{g.relics.push('coin')},'double relic');spoil(g=>{g.relics.push('crownjewel')},'unknown relic');
 spoil(g=>{g.seals[0]=9},'seal');spoil(g=>{g.path=[0,10]},'path');spoil(g=>{g.aspect=4},'aspect of another weapon');spoil(g=>{g.crystals=-4},'crystals');
}
{ // The same seed always gives the same route and first offers.
 const deal=()=>{const run=launch(Engine.meta(),0,4242);const {x,y}=run.rogue.loot;Object.assign(run.p,{x,y});step(run,60);return JSON.stringify([run.rogue.map,run.rogue.offer])};
 assert.equal(deal(),deal());assert(JSON.parse(deal())[1]?.items.length===3);
}
assert(nodeOf(launch().rogue.map,0).kind==='dock'&&relicOf('coin'));
console.log('PASS voyage rules: '+Book.relics.length+' relics, '+BOONS+' boons, '+Book.events.length+' events, forging, settlement and saves');
