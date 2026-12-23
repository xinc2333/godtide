const assert=require('node:assert/strict');
const {capture,pack}=require('../../../08-engineering/23-QA/tests/l4_victory.cjs');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {Engine,dt,pilot,pick,roundTrip}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {hit,hurt}=require('../../../02-gameplay/03-Combat/src/damage.js');
const {contains,shoot,projectiles}=require('../../../02-gameplay/03-Combat/src/projectiles.js');
const {Lockworks}=require('../../09-Mechanism/src/lockworks.js');
const {terrainTick,terrainMove,terrainShot,conducts}=require('../../09-Mechanism/src/pool-mechanisms.js');
const {constrain,gate,board,bounds,Buoys,Valves,Locks,Bridge,blocked,speedFactor}=require('../../07-Environment/src/pool-geometry.js');
const {switchTools,Enc}=require('../../../01-foundation/01-Core/src/systems.js');
const {Stages,Targets,progress}=require('../src/progress.js');
const fixtures=capture();
const load=name=>Vault.unpack(fixtures[name]).savedRun;
const point=(x,y)=>({x,y,r:17});
assert.equal(Stages.length,14);assert.equal(new Set(Stages.map(row=>row.id)).size,14);
assert.equal(Stages.slice(0,7).reduce((sum,row)=>sum+row.count,0),29);assert.equal(Targets,62);
const legacy=roundTrip(Engine.start(Engine.meta(),0,0,671));
assert.deepEqual(progress(legacy),{stage:0,pool:undefined,poolName:'静水阶',total:7,targets:31});
for(const name of Object.keys(fixtures)){
 const run=load(name),restored=roundTrip(run);
 assert.deepEqual(run,restored);
 for(let frame=0;frame<101;frame++){
  if(run.status==='choice')for(const state of [run,restored])assert(Engine.choose(state,pick(state)));
  const input=pilot(run);
  assert.deepEqual(Engine.tick(run,input,dt),Engine.tick(restored,input,dt),name+' '+frame);
 }
 assert.deepEqual(JSON.parse(pack(run)).run,JSON.parse(pack(restored)).run);
}
for(const [name,change] of [
 ['A7',run=>run.levelState.pool=2],['exit',run=>run.levelState.transition=73],['B1',run=>run.wave=7],['B4',run=>run.levelState.awarded=true],
 ['B7',run=>run.levelState.phase=2],['phase',run=>run.enemies.find(enemy=>enemy.crown).rage=false],['anvil',run=>run.runes[2]++],
 ['A1',run=>delete run.levelState],['B2',run=>run.levelState.mechanism.lock=4],['B3',run=>run.enemies[0].id=999],
 ['A6',run=>run.hazards[0].source=999],['A5',run=>run.levelState.batch=0],['finish0',run=>run.execution.id=1]
]){
 const data=JSON.parse(fixtures[name]);change(data.run);assert.throws(()=>Vault.unpack(JSON.stringify(data)),name);
}
const exit=load('exit'),saved=structuredClone(exit.p);
for(let tick=1;tick<72;tick++){
 assert.equal(Engine.heal(exit),false);hurt(exit,100,point(0,0));
 assert.deepEqual(Engine.tick(exit,{fire:true,dash:true},dt),[]);
 assert.deepEqual(exit.p,saved);assert.equal(exit.kills,29);assert.equal(exit.meta.wins,0);
}
const entry=Engine.tick(exit,{},dt);assert.equal(entry.filter(event=>event.type==='poolEnter').length,1);
assert.equal(exit.levelState.id,'B1');assert.equal(exit.p.y,284);assert.equal(exit.p.hp,saved.hp);assert.equal(exit.p.shield,saved.shield);
assert.equal(exit.p.cd,saved.cd);assert.equal(exit.p.ult,saved.ult);assert.equal(exit.tide.awarded,0);
const first=load('A1');
first.works=Lockworks.fresh();Object.assign(first.p,point(324,0));first.p.shield=0;
Lockworks.tick(first,dt,switchTools);assert.equal(first.works.fired,1);
first.works.age=1;first.p.x=-324;
for(let frame=0;frame<3;frame++)Lockworks.tick(first,dt,switchTools);
assert.equal(first.works.caught,1);assert.equal(first.p.shield,16);
const ice=load('A2'),jar=ice.props.find(prop=>prop.hp>0),enemy=ice.enemies[0];
Object.assign(enemy,{x:jar.x+80,y:jar.y,spawn:0,shell:1});
const fire={...jar,hostile:true,kind:'fire',r:10};assert(Enc.impact(ice,fire,dt));
Enc.crush(ice,jar,999);assert(enemy.freeze>0&&!enemy.shell);assert(!Enc.impact(ice,fire,dt));
const thunder=load('A3'),arc=thunder.hazards.find(item=>item.cable);
assert(arc);arc.delay=.9;Lockworks.lock(thunder,arc,switchTools);const locked=arc.x;
thunder.p.x+=280;Lockworks.lock(thunder,arc,switchTools);assert.equal(arc.x,locked);
const crest=load('A4').hazards.find(item=>item.crest);crest.front=720;
assert(contains(crest,point(0,0)));assert(!contains(crest,point(0,-289)));assert(!contains(crest,point(145,0)));
const barrier=load('A5'),wall=gate(barrier.levelState);
assert(wall);const from=point(wall-121,0),to=point(wall+121,0);
assert(blocked(barrier.levelState,from,to));assert(!blocked(barrier.levelState,point(-600,291),point(600,291)));
assert(constrain(barrier.levelState,{...to},from).x<wall);
shoot(barrier,from,0,602,9,17,true,'#ff8822','fire');const shot=barrier.shots.at(-1);
Object.assign(shot,{x:to.x,y:to.y});assert(terrainShot(barrier,shot,from));assert.equal(shot.life,0);
barrier.levelState.ticks=120;assert(!blocked(barrier.levelState,from,to));
const valve=load('A6'),device=valve.levelState.mechanism;
Object.assign(valve.p,Valves[0]);device.contact=0;device.axis=0;
terrainTick(valve,dt);const steam=valve.hazards.filter(item=>item.steam);assert.equal(steam.length,1);
assert(contains(steam[0],point(362,0)));assert(!contains(steam[0],point(0,321)));assert.equal(steam[0].delay,1.34);
const target=valve.enemies[0];Object.assign(target,{x:310,y:0,spawn:0,rush:.25});steam[0].delay=0;projectiles(valve,dt);assert(!target.rush&&target.stun>0);
const locks=load('A7');locks.levelState.mechanism.lock=0;locks.levelState.mechanism.contact=0;
for(const pad of Locks){Object.assign(locks.p,pad);terrainTick(locks,dt)}
assert.equal(locks.levelState.mechanism.lock,3);assert(locks.enemies.filter(item=>item.shellMax).every(item=>item.sealed&&item.exposed>0));
const current=load('B1').levelState;assert.equal(speedFactor(current,point(0,0),-Math.PI/2),.72);
assert.equal(speedFactor(current,point(0,0),Math.PI/2),1);assert.equal(speedFactor(current,point(277,0),-Math.PI/2),1);
const port=load('B2'),buoy=Buoys[2];
const bolt={x:buoy.x-44,y:buoy.y,vx:345,vy:0,amount:12,r:11,hostile:true};
assert(!terrainShot(port,bolt,point(buoy.x-57,buoy.y)));assert.equal(bolt.vx,-345);assert(!bolt.hostile&&bolt.reflected);terrainShot(port,bolt);assert.equal(bolt.vx,-345);
const well=load('B3');Object.assign(well.p,{x:0,y:320,dashing:0});terrainMove(well,dt);assert(well.p.y<320);
Object.assign(well.p,{x:342,y:176});terrainMove(well,dt);assert.equal(well.p.x,342);
const charge=point(114,148);assert(conducts(charge,point(461,300)));assert(!conducts(charge,point(-156,148)));assert(!conducts(charge,point(0,148)));
for(const id of ['A5','B4']){
 const shrine=load(id);assert(shrine.well);shrine.p.hp=80;shrine.p.ult=0;Object.assign(shrine.p,{x:shrine.well.x,y:shrine.well.y});
 for(let frame=0;frame<64;frame++)terrainTick(shrine,dt);
 assert(!shrine.well);assert(id==='A5'?shrine.p.hp>80:shrine.p.ult===100);
}
const platforms=load('B5').levelState;platforms.ticks=89;assert(!board(platforms).down);
assert.equal(constrain(platforms,point(306,235)).y,235);platforms.ticks++;assert(board(platforms).down);
assert(constrain(platforms,point(306,235)).y<Bridge);assert.equal(constrain(platforms,point(-306,235)).y,235);
assert(blocked(platforms,point(0,272),point(315,272)));assert(!blocked(platforms,point(0,0),point(385,0)));
const fork=load('B6');const latch=fork.props.find(prop=>prop.hp>0);
assert(latch);Enc.crush(fork,latch,999);assert(!fork.hazards.some(item=>item.crest));
fork.levelState.ticks++;terrainTick(fork,dt);const fronts=fork.hazards.filter(item=>item.crest);
assert.equal(fronts.length,2);assert.equal(fronts[0].serial,fronts[1].serial);assert.equal(fork.levelState.mechanism.gap,latch.y);
for(const front of fronts){front.front=610;assert(!contains(front,point(0,latch.y)))}
const court=load('B7'),boss=court.enemies.find(enemy=>enemy.crown);
assert.equal(bounds(court.levelState).x,610);hit(court,boss,1e9,'#ffaa55',false);assert.equal(boss.phase,2);assert(boss.ward>0&&boss.hp>0);
const life=boss.hp;hit(court,boss,1e9,'#ffaa55',false);assert.equal(boss.hp,life);
assert.deepEqual(bounds(load('collapse').levelState),{x:480,y:390});
assert.equal(court.events.filter(item=>item.type==='bossPhase').length,1);
const original=roundTrip(court);assert.deepEqual(original.levelState,court.levelState);
for(const weapon of [0,1,2])for(let index=0;index<12;index++){
 const run=Engine.start(Engine.meta(),weapon,0,10299+weapon*17+index,{mode:'extended'});
 let count=0;
 for(let frame=0;frame<18000&&['play','choice'].includes(run.status);frame++){
  if(run.status==='choice'){Engine.choose(run,pick(run));continue}
  if(run.p.hp<=run.p.max*.5&&run.heals)Engine.heal(run);
  const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;
  input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
  for(const item of Engine.tick(run,input,dt)){
   if(item.type==='gateWave')assert.equal(item.stage,++count);
   if(item.type==='poolExit')assert.equal(run.kills,29);
   if(item.type==='bossEnter')assert.equal(run.kills,59);
  }
 }
 assert.equal(count,14);assert(['win','dead'].includes(run.status));assert.equal(run.meta.wins,Number(run.status==='win'));
 assert.equal(run.meta.history.length,1);
}
console.log('PASS two pools 29 + 33, 14 physical templates, 36 seeded runs, '+Object.keys(fixtures).length+' replay checkpoints, 13 malformed saves rejected');
