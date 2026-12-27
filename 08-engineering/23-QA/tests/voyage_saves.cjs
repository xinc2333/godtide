// Saves of real voyages for the browser tests: every fight room, each kind of choice, the boss's phases, the last blow and a last breath.
// A seed whose chart holds the wanted room is looked for, and the path to it follows the chart. Nothing is forged that the save check would refuse.
const assert=require('node:assert/strict');
const {Engine,pilot,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {Book,BOONS,boon}=require('../../../02-gameplay/05-Progression/src/rogue-data.js');
const {chart,nodeOf,LAST}=require('../../../02-gameplay/05-Progression/src/rogue-map.js');
const FIGHTS=['A2','A3','A4','A5','A6','A7','B1','B2','B3','B4','B5','B6'];
const MOMENT={B4:74,B5:101,B1:91,A6:87};
const pack=run=>{
 const saved=Vault.pack({run,meta:run.meta,settings:{...Vault.defaults,cinematics:false,shake:false}});
 assert(Vault.open(saved).savedRun);return saved;
};
const begin=(weapon=0,seed=679)=>Engine.start(Engine.meta(),weapon,0,seed,{mode:'extended',rogue:true});
const act=run=>{const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);return input};
// The way to a node, room by room from the dock.
function way(map,goal){
 const path=[goal.id];
 for(let layer=goal.layer-1;layer>=0;layer--)path.unshift(map[layer].find(node=>node.next.includes(path[0])).id);
 return path;
}
// Stands in front of the gate that leads to the wanted room, 35 ticks before it opens.
function before(weapon,want){
 for(let seed=679;seed<1200;seed++){
  const goal=chart(seed).flat().find(want);if(!goal)continue;
  const run=begin(weapon,seed),g=run.rogue,path=way(g.map,goal),from=nodeOf(g.map,path.at(-2));
  Object.assign(g,{path:path.slice(0,-1),at:from.id,layer:from.layer,act:0,kind:from.kind,loot:null,offer:null,station:null,gates:[],phase:'leave',next:goal.id,cleared:from.layer});
  g.act=from.layer<=6?0:from.layer<LAST?1:2;run.levelState.transition=30;
  return run;
 }
 throw Error('no chart has the wanted room');
}
function enter(run){
 for(let i=0;i<40&&run.levelState.transition;i++)Engine.tick(run,{},dt);
 assert.equal(run.levelState.transition,0);return run;
}
const room=(id,weapon=0)=>enter(before(weapon,node=>node.room===id&&node.kind==='battle'));
const kind=(name,weapon=0)=>enter(before(weapon,node=>node.kind===name));
// Walks onto the reward of the dock and stops at the choice.
function choice(type,weapon=0){
 const run=begin(weapon);run.rogue.loot.type=type;run.rogue.loot.age=1;
 Object.assign(run.p,{x:run.rogue.loot.x,y:run.rogue.loot.y});
 for(let i=0;i<60&&run.status!=='choice';i++)Engine.tick(run,{},dt);
 assert.equal(run.rogue.offer?.type,type);return run;
}
function counter(name){
 const run=kind(name);Object.assign(run.p,{x:run.rogue.station.x,y:run.rogue.station.y+50,hp:150});run.rogue.crystals=80;
 for(let i=0;i<60&&run.status!=='choice';i++)Engine.tick(run,{},dt);
 assert.equal(run.rogue.offer?.type,name);return run;
}
function capture(){
 const saves={};
 for(const type of ['boon','relic','rune'])saves[type]=pack(choice(type));
 for(const name of ['shop','camp','event'])saves[name]=pack(counter(name));
 // Every blessing, every relic and all runes at once: the most the pages ever have to show.
 const full=choice('boon');full.cards=Array.from({length:BOONS},(_,id)=>boon(id,1,-1)).filter(item=>!full.rogue.offer.items.some(v=>v.id===item.id));
 full.rogue.relics=Book.relics.map(item=>item.id);full.runes=[3,3,3];saves.heavy=pack(full);
 saves.gate=pack(before(0,node=>node.layer===1));
 for(const id of FIGHTS){
  const run=room(id);run.p.inv=9;
  for(let i=0;i<400&&run.levelState.ticks<(MOMENT[id]||56);i++)Engine.tick(run,act(run),dt);
  assert.equal(run.levelState.id,id);assert.equal(run.status,'play');run.p.inv=0;saves[id]=pack(run);
 }
 for(const name of ['elite','warden']){
  const run=kind(name);run.p.inv=9;for(let i=0;i<80;i++)Engine.tick(run,act(run),dt);
  assert(run.enemies.some(o=>name==='elite'?o.champion:o.warden));run.p.inv=0;saves[name]=pack(run);
 }
 for(const weapon of [0,1,2]){
  const run=kind('boss',weapon),p=run.p;
  // A heroine at the end of a good voyage. The sum of her life is lent for the fight and handed back before each save.
  p.power=560;p.inv=0;const keep=(name)=>{if(saves[name])return;const {hp,max}=p;p.max=260;p.hp=Math.min(210,p.hp);saves[name]=pack(run);p.max=max;p.hp=hp};
  p.max=p.hp=9000;if(!weapon)keep('B7');
  for(let i=0;i<12000&&run.status==='play';i++){
   if(run.execution){keep('finish'+weapon);break}
   for(const event of Engine.tick(run,act(run),dt))if(event.type==='bossPhase')keep('phase');
   const level=run.levelState;
   if(level.phase===2&&level.phaseTicks===312)keep('collapse');
   if(level.phase===2&&level.phaseTicks>352&&run.hazards.some(hazard=>hazard.crest))keep('split');
  }
  assert(saves['finish'+weapon],'no last blow with weapon '+weapon);
 }
 const run=room('A3');run.p.hp=1;run.p.shield=0;run.guard=0;
 for(let i=0;i<4000&&run.status==='play';i++){saves.loss=pack(run);Engine.tick(run,{},dt)}
 assert.equal(run.status,'dead');
 return saves;
}
module.exports={capture,pack,begin,before,enter,room,kind,choice,counter,act};
if(require.main===module){
 const saves=capture();
 if(process.argv.includes('--fixtures'))process.stdout.write(JSON.stringify(saves));
 else console.log('PASS voyage saves',Object.keys(saves).join(' '));
}
