// Isolate the two wave lessons and the crowned target from build and critical bonuses.
const assert=require('node:assert/strict');
const {Engine}=require('./sim.cjs');
const {Extended}=require('../src/balance.js');
const {hit,hurt}=require('../../03-Combat/src/damage.js');
const {Stages}=require('../../../03-world/08-Level/src/progress.js');
const {enterStage}=require('../../../03-world/08-Level/src/extended-cycle.js');

function room(id,weapon){
 const run=Engine.start(Engine.meta(),weapon,0,127,{mode:'extended'});
 enterStage(run,Stages.find(row=>row.id===id));
 return run;
}
function incoming(stage,weapon){
 const run=room(stage,weapon);
 run.p.inv=0; // Ignore spawn protection in this one-hit unit test.
 const before=run.p.hp;
 hurt(run,Extended.terrain.crest,{x:0,y:0});
 const event=run.events.find(e=>e.type==='damageBreakdown');
 assert.equal(event.category,'terrain');
 assert.equal(before-run.p.hp,Math.min(event.raw,event.cap));
 return [event.raw,event.cap,event.value];
}
for(const weapon of [0,1,2]){
 // The first crest is limited to 30% on a fresh character. The later crest has
 // the same base damage. The B6 cap still leaves room for a stronger B7 hit.
 const stages=['A4','B6','B7'].map(stage=>incoming(stage,weapon));
 assert.deepEqual(stages,[[73,67,67],[64,65,64],[80,67,67]]);
 const run=room('B7',weapon);
 const boss=run.enemies.find(e=>e.crown),add=run.enemies.find(e=>e.kind===1);
 assert.equal(boss.hp,34416);
 function strike(target,primary){
  const hp=target.hp;
  target.spawn=0;
  hit(run,target,100,'#fff',primary,false);
  return hp-target.hp;
 }
 const plain=Math.round(run.p.power);
 const tuned=Math.round(plain*Extended.boss.damageScale[weapon]);
 assert.equal(strike(add,false),plain);
 boss.shell=0;
 assert.equal(strike(boss,true),tuned);
 assert.equal(strike(boss,false),tuned);
 hit(run,boss,1e6,'#fff',false);
 assert.equal(boss.hp,Math.floor(boss.max*.51));
 assert.equal(run.levelState.phase,2);
 assert.equal(strike(boss,true),0);
 console.log('weapon',weapon,'crest raw/cap/loss',stages,'add',plain,'boss',tuned);
}
console.log('PASS wave pressure, crown-only primary/secondary scaling, phase lock and ward');

