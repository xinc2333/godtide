// Replay real B7 entries. No changes to actors, hazards, clocks or scores in the route sweep.
const assert=require('node:assert/strict');
const {Engine,pilot,pick,dt,roundTrip}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
function enter(weapon=1,seed=679){
 const run=Engine.start(Engine.meta(),weapon,0,seed,{mode:'extended'});
 for(let n=0;n<9600;n++){
  if(run.status==='choice'){Engine.choose(run,pick(run));continue}
  if(run.status!=='play')break;
  if(run.levelState.id==='B7'&&run.levelState.ticks===1)return run;
  const input=pilot(run);
  input.held=!!input.fire&&!run.p.drawReady;
  input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
  Engine.tick(run,input,dt);
 }
 throw Error('did not reach B7');
}

const {wingPassing}=require('../src/opening.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {hit}=require('../../03-Combat/src/damage.js');
const idle={x:0,y:0,ax:240,ay:30,liveIntent:true};
const warnings=r=>r.hazards.filter(h=>h.hostile&&!h.done);
function advance(r,target){
 while(r.levelState.ticks<target){assert.equal(r.status,'play');Engine.tick(r,idle,dt)}
}
function paths(seed,dash){
 let results=[];
 for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
  const r=structuredClone(seed);
  advance(r,84);
  assert.equal(r.enemies.length,3);
  assert.deepEqual(warnings(r).map(h=>h.wing),[-1,0,1]);
  for(let t=85;t<=160;t++){
   const flight=wingPassing(r);
   Engine.tick(r,{...idle,x,y,dash:dash&&t===85},dt);
   if(flight)assert(!warnings(r).some(h=>h.seal||h.lantern||h.pattern==='pounce'));
  }
  results.push(seed.p.hp+seed.p.shield-r.p.hp-r.p.shield);
 }
 return results;
}
const seeds=[0,1,2].map(w=>enter(w));
for(const seed of seeds){
 const walk=paths(seed,false),dash=paths(seed,true);
 console.log('B7:85-160',seed.weapon,'walk',walk.join(','),'dash',dash.join(','));
 assert(walk.filter(loss=>loss===0).length>=4);
 assert(dash.some(loss=>loss===0));
}
const r=structuredClone(seeds[1]);
advance(r,101);
assert.equal(r.shots.filter(s=>s.hostile&&s.rocket).length,3);
assert(wingPassing(r));
const copy=roundTrip(r);
for(const sample of [r,copy]){
 advance(sample,118);
 assert(sample.p.hp<seeds[1].p.hp); // Waiting in the central lane is still unsafe.
 assert(wingPassing(sample));
 assert(!sample.levelState.mechanism.opening);
 advance(sample,125);
 assert.equal(sample.levelState.mechanism.opening,125);
 assert(!wingPassing(sample));
 assert(sample.shots.some(s=>s.rocket&&s.hostile)); // Receding shots remain visible.
}
function battle(run){
 return [run.levelState,run.p.hp,run.enemies.map(e=>[e.id,e.hp,e.wind,e.pattern,e.volley]),
  warnings(run).map(h=>[h.shape,h.source,h.delay,h.seal]),run.shots.map(s=>[s.x,s.y,s.hostile])];
}
const later=roundTrip(r);
let seal=0;
for(let t=126;t<=245;t++){
 for(const sample of [r,copy,later])Engine.tick(sample,idle,dt);
 assert.deepEqual(battle(copy),battle(r));assert.deepEqual(battle(later),battle(r));
 if(!seal&&warnings(r).some(h=>h.seal))seal=t;
}
assert.equal(seal,197);
// Check the paired hound and seal even when the real build kills the hound early.
const {canWindUp}=require('../src/opening.js');
for(const [crown,kind,offset] of [[true,0,12],[false,2,36],[false,1,72]]){
 const subject={crown,kind,volley:Number(crown)};
 const state={id:'B7',phase:1,mechanism:{opening:125},ticks:124+offset};
 assert(!canWindUp({levelState:state,hazards:[]},subject));
 state.ticks++;
 assert(canWindUp({levelState:state,hazards:[]},subject));
}
const single=structuredClone(seeds[1]);
advance(single,84);
single.hazards.find(h=>h.wing===1).done=true;
advance(single,101);
assert.deepEqual(single.shots.filter(s=>s.rocket).map(s=>s.wing),[-1,0]);
assert(wingPassing(single));
const broken=structuredClone(seeds[1]);
advance(broken,84);
broken.enemies.find(e=>e.crown).stun=.15;
advance(broken,132);
assert(!broken.shots.some(s=>s.rocket));
assert(broken.levelState.mechanism.opening>0);
const change=structuredClone(seeds[1]);
advance(change,84);
hit(change,change.enemies.find(e=>e.crown),1e9,'#fff',false);
assert.equal(change.levelState.phase,2);
assert.deepEqual(warnings(change).map(h=>h.bellPhase),[1,2]);
assert(!change.shots.some(s=>s.hostile));
const legacy=structuredClone(seeds[1]);
delete legacy.levelState.mechanism.opening;
const restored=roundTrip(legacy);
advance(restored,84);
assert.equal(warnings(restored).length,6);
const bad=structuredClone(seeds[1]);
bad.levelState.mechanism.opening=99;
assert.throws(()=>Vault.unpack(Vault.pack({meta:bad.meta,run:bad,settings:Vault.defaults})));
// Follow the late approaches too. A clean wing frame must not just move the pile-up.
for(const [seed,x,y] of [[2866,1,-1],[2380,0,-1]]){
 const run=enter(0,seed);
 let maxVisible=0,pounces=0;
 for(let t=2;t<=300;t++){
  assert.equal(run.status,'play');
  const step=t>=85&&t<=160?{...idle,x,y}:idle;
  const events=Engine.tick(run,step,dt);
  pounces+=events.filter(e=>e.type==='enemyMove'&&e.pattern==='pounce').length;
  const visible=warnings(run).filter(h=>h.delay>0&&(!h.lead||h.delay<=h.lead));
  maxVisible=Math.max(maxVisible,visible.length);
 }
 assert(pounces>0);
 assert.equal(maxVisible,3);
}
console.log('PASS B7 first volley, real flight, interrupts, seal at',seal,'phase change, legacy saves and deterministic restores');
