const assert=require('node:assert/strict');
const {Engine,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {spawn}=require('../../../02-gameplay/04-EnemyAI/src/enemies.js');
const {projectiles}=require('../../../02-gameplay/03-Combat/src/projectiles.js');
const {pullState}=require('../src/signatures.js');
const results=[];
for(const [name,properties,x,expected] of [
 ['guard',{},235,'pull'],['champion',{crown:true},150,'pull'],
 ['warded',{crown:true,ward:.55},90,'pull'],['boss',{boss:true},130,'fixed'],
 ['seal',{seal:true},135,'fixed'],['centre',{},0,'centred'],
 ['inner edge',{},284.99,'pull'],['edge',{},285,null],['outside',{},286,null]
]){
 const run=Engine.start(Engine.meta(),2,0,679,{mode:'extended'});
 const actor=Object.assign(spawn(run,0,{x,y:0}),properties);
 const well={team:'hero',type:'gravity',x:0,y:0,t:.96};
 run.orders.push(well);
 const state=pullState(well,actor);
 assert.equal(state,expected,name);
 projectiles(run,dt);
 const change=x-actor.x;
 assert(Math.abs(change-(state==='pull'?dt*348:0))<1e-8,name+' '+change);
 assert.equal(pullState({...well,t:0},actor),null);
 results.push({name,state,change});
}
console.log('PASS gravity',results);
