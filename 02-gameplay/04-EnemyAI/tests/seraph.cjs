// Exercise the actual seventh wave including save/restore in the middle of its wind-up.
const {Engine,dt,roundTrip}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const assert=require('node:assert/strict');
function step(r,n=1,input={}){
 const list=[];
 for(let i=0;i<n;i++)list.push(...Engine.tick(r,input,dt));
 return list
}
function lastWave(){
 const r=Engine.start(Engine.meta(),0,0,628);step(r,94);
 r.wave=6;r.enemies=[];r.hazards=[];r.props=[];r.shots=[];r.nextWave=-1;r.inactive=1;
 step(r);
 assert.equal(r.wave,7);assert.equal(r.enemies.length,4);
 const boss=r.enemies.find(o=>o.crown);assert.equal(boss.shell,3);
 for(const o of r.enemies)if(!o.crown)o.spawn=9;
 Object.assign(boss,{x:0,y:-221,spawn:0,cd:0,stun:0,wind:0,speed:0});
 Object.assign(r.p,{x:0,y:106,inv:0});
 return [r,boss]
}
for(const interrupt of [false,true]){
 const [r]=lastWave();
 assert.equal(step(r).filter(e=>e.type==='wingLock').length,1);
 const lanes=r.hazards.filter(h=>h.rocket);
 assert.equal(lanes.length,3);
 assert(lanes.every(h=>h.gold));
 const v=roundTrip(r);
 if(interrupt)v.enemies.find(o=>o.crown).stun=2;
 const events=step(v,65);
 assert.equal(events.filter(e=>e.type==='wingFire').length,interrupt?0:1);
 const bolts=v.shots.filter(s=>s.rocket);
 assert.equal(bolts.length,interrupt?0:3);
 bolts.forEach((s,i)=>assert(Math.abs(Math.atan2(s.vy,s.vx)-lanes[i].a)<1e-5));
 const hp=v.p.hp;step(v,35);
 assert.equal(hp-v.p.hp,interrupt?0:21);
}
for(const move of [false,true]){
 const [r,o]=lastWave();r.p.y=0;o.volley=1;
 assert(step(r).some(e=>e.type==='cleaver'));
 assert(r.hazards.some(h=>h.molten&&h.gold));
 const hp=r.p.hp;step(r,59,move?{x:1}:{});
 assert.equal(hp-r.p.hp,move?0:37);
}
{
 const [r,o]=lastWave();o.cd=9;r.p.y=-85;o.hp=Math.floor(o.max*.51);o.shell=0;
 const ev=step(r,18,{fire:true,ax:0,ay:-221});
 assert.equal(ev.filter(e=>e.type==='reverberate').length,1);
 const rings=r.hazards.filter(h=>h.bellPhase);
 assert.deepEqual(rings.map(h=>h.bellPhase),[1,2]);
 assert(rings[0].delay<rings[1].delay);
}
{
 const [r,o]=lastWave();o.cd=9;r.p.y=0;o.hp=435;
 step(r);assert.equal(r.p.execute,0);
 o.shell=0;step(r);assert.equal(r.p.execute,o.id);
 const ev=step(r,1,{special:true});
 assert.equal(ev.filter(e=>e.type==='closeIn').length,1);
 assert.equal(ev.filter(e=>e.type==='kill').length,3);
 assert.equal(r.enemies.length,0);
 const v=roundTrip(r),finish=step(v,9).filter(e=>e.type==='gateFinish');
 assert.equal(finish.length,1);assert(finish[0].manual);
 assert.equal(v.status,'win');assert.equal(v.meta.wins,1);assert.equal(roundTrip(v),null);
 assert.equal(step(v,4).filter(e=>e.type==='gateFinish').length,0);
}
console.log('PASS: three telegraphed missiles, interrupt, sidestep, two-stage blast, armour, drone shutdown and save continuity');
