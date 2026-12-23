// Unit tests for the dual-pool rules. The L4 pilots still start from a fresh run.
const assert=require('node:assert/strict');
const {Engine,dt,pilot,pick,roundTrip}=require('./sim.cjs');
const {spawn}=require('../../04-EnemyAI/src/enemies.js');
const {hit,hurt}=require('../../03-Combat/src/damage.js');
const {controls}=require('../../03-Combat/src/weapons.js');
const {timers,specialMods}=require('../../05-Progression/src/run.js');
const {Stages}=require('../../../03-world/08-Level/src/progress.js');
const {enterStage,extendedCycle}=require('../../../03-world/08-Level/src/extended-cycle.js');
const {Extended,Tune}=require('../src/balance.js');

function fresh(extended,weapon=0) {
 const r=Engine.start(Engine.meta(),weapon,0,128,extended?{mode:'extended'}:undefined);
 Object.assign(r.p,{inv:0,power:100,crit:0});
 return r;
}
function stage(id,weapon=0){
 const r=fresh(true,weapon);
 enterStage(r,Stages.find(s=>s.id===id));
 return r;
}
function strike(r,target,primary=true) {
 const hp=target.hp;
 hit(r,target,100,'#fff',primary,false);
 return hp-target.hp;
}
// Same hit can apply the status. Two active statuses confer a single bonus.
// Weakness belongs only to the B7 boss and respects phase protection.
for(const weapon of [0,1,2]){
 const r=stage('B7',weapon);
 const boss=r.enemies.find(e=>e.crown),add=r.enemies.find(e=>e.kind===1);
 const plain=Math.round(100*Extended.boss.damageScale[weapon]);
 const weak=Math.round(100*Extended.boss.damageScale[weapon]*Extended.resonance.exposed);
 Object.assign(boss,{spawn:0,shell:0});
 assert.equal(strike(r,boss),plain);
 const slow=stage('B7',weapon),target=slow.enemies.find(e=>e.crown);
 Object.assign(target,{spawn:0,shell:0});
 slow.b[4]=3;
 const iceBonus=3*(weapon===1?Tune.boltBonusScale:1);
 const base=Math.round(100+iceBonus);
 assert.equal(strike(slow,target),Math.round(base*Extended.boss.damageScale[weapon]*Extended.resonance.exposed));
 r.b[0]=11;
 assert.equal(strike(r,boss),weak);
 assert.equal(strike(r,boss,false),weak);
 r.b[0]=0;boss.chill=1;
 assert.equal(strike(r,boss,false),weak);
 boss.burn=0;
 assert.equal(strike(r,boss,false),weak);
 boss.chill=0;
 assert.equal(strike(r,boss,false),plain);
 Object.assign(add,{spawn:0,burn:1,chill:1});
 assert.equal(strike(r,add,false),100);
 boss.ward=1;boss.burn=1;
 assert.equal(strike(r,boss,false),0);
}
// Clearing the wave starts a transition. Subsequent ticks must not heal again.
for(const id of ['A3','A4','A5','A7','B5','B6']){
 for(const missing of [0,1,50,101]){
  const r=stage(id);
  r.levelState.batch=Stages.find(s=>s.id===id).batches.length;
  r.enemies=[];
  r.p.hp-=missing;
  const expected=['A4','B6'].includes(id)?Math.round(missing*Extended.resonance.relief):0;
  const before=r.p.hp;
  extendedCycle(r,dt);
  assert.equal(r.p.hp,before+expected);
  assert.equal(r.events.filter(e=>e.type==='mend').length,Number(expected>0));
  for(let i=0;i<10;i++)extendedCycle(r,dt);
  assert.equal(r.p.hp,before+expected);
 }
}
for(const extended of [false,true]){
 const rule=extended?Extended.resonance:{
  regenTime:7,skillRate:1,dashShield:5,thornsShield:6,
  pact:.25,drainHits:15,bloodHit:3,moonDrain:3
 };
 // A non-critical target under controlled conditions.
 function targetRun(){
  const r=fresh(extended);
  const o=spawn(r,0,{x:r.p.x+95,y:r.p.y});
  Object.assign(o,{spawn:0,hp:5000,max:5000});
  r.p.hp=50;
  return r;
 }
 for(const stacks of [2,3,8,9]){
  const r=targetRun();
  r.sets[3]=stacks;
  r.hits=9;
  strike(r,r.enemies[0]);
  assert.equal(r.p.hp,50+(stacks>=3?rule.bloodHit*(stacks===9?rule.moonDrain:1):0));
 }
 for(const stacks of [0,9]){
  const r=targetRun();
  r.sets[3]=stacks;r.b[12]=4;r.hits=rule.drainHits-2;
  strike(r,r.enemies[0]);assert.equal(r.p.hp,50);
  strike(r,r.enemies[0]);
  assert.equal(r.p.hp,50+4*(stacks===9?rule.moonDrain:1));
 }
 for(const stacks of [5,6]){
  const r=fresh(extended);r.sets[3]=stacks;r.p.hp=50;
  hurt(r,1,{x:0,y:0});
  const n=stacks===6?Math.round(r.p.max*rule.pact):0;
  assert.equal(r.p.hp,49+n);
  assert.equal(r.locks[3],stacks===6?45:0);
  r.p.inv=0;hurt(r,1,{x:0,y:0});assert.equal(r.p.hp,48+n);
 }
 {
  const r=fresh(extended);r.sets[3]=6;r.p.max=200;r.p.hp=71;
  hurt(r,1,{x:0,y:0});assert.equal(r.p.hp,70);assert.equal(r.locks[3],0);
  r.p.inv=0;hurt(r,1,{x:0,y:0});assert.equal(r.p.hp,69+Math.round(r.p.max*rule.pact));
 }
 {
  const r=fresh(extended);r.b[17]=100;
  hurt(r,1,{x:0,y:0});
  assert.equal(r.p.shield,rule.thornsShield);
  r.p.shield=0;r.sets[4]=3;
  controls(r,{x:1,y:0,ax:200,ay:0,dash:true},dt);
  assert.equal(r.p.shield,rule.dashShield);
 }
 {
  const r=targetRun();r.b[16]=7;
  timers(r,dt);assert.equal(r.p.shield,7);assert.equal(r.timers[16],rule.regenTime);
  timers(r,dt);assert.equal(r.p.shield,7);
 }
 for(const total of [12,17,24,29,35,52]){
  const r=targetRun();r.b[19]=total;
  const o=r.enemies[0],hp=o.hp;
  specialMods(r,r.p);
  const gain=Math.round(total*rule.skillRate);
  assert.equal(r.p.shield,gain);assert.equal(hp-o.hp,5*gain);
  r.p.shield=Math.round(.42*r.p.max)-1;
  specialMods(r,r.p);assert.equal(r.p.shield,Math.round(.42*r.p.max));
  assert.equal(hp-o.hp,10*gain);
 }
}
// Replay real full runs. Reload each crest reward during its transition.
for(const weapon of [0,1,2]){
 const r=Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
 const visited=[];
 for(let tick=0;tick<9600&&r.status!=='win';tick++){
  if(r.status==='choice'){assert(Engine.choose(r,pick(r)));continue}
  assert.equal(r.status,'play');
  const input=pilot(r);
  input.held=!!input.fire&&!r.p.drawReady;
  input.special=input.special&&(!r.p.cd||r.p.clash>0||r.p.reprise>0);
  const before=r.p.hp,events=Engine.tick(r,input,dt);
  if(!events.some(e=>e.type==='stageClear')||!['A4','B6'].includes(r.levelState.id))continue;
  visited.push(r.levelState.id);
  const amount=Math.round((r.p.max-before)*Extended.resonance.relief);
  assert.equal(r.p.hp,before+amount);
  assert.equal(events.find(e=>e.type==='mend')?.amount||0,amount);
  const saved=roundTrip(r);
  for(let step=1;step<r.levelState.transition;step++){
   assert.deepEqual(Engine.tick(saved,{},dt),[]);
   assert.equal(saved.p.hp,r.p.hp);
  }
 }
 assert.deepEqual(visited,['A4','B6']);
 assert.equal(r.status,'win');
}
console.log('PASS crest recovery once, status weakness, life drain, pact, shields, skill rounding and classic controls');

