const assert=require('node:assert/strict');
const {Engine,pilot,pick,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {Stages}=require('../../../03-world/08-Level/src/progress.js');
const pack=run=>Vault.pack({run,meta:run.meta,settings:{...Vault.defaults,cinematics:false,shake:false}});
function capture(){
 const fixtures={};
 for(const weapon of [0,1,2]){
  const run=Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
  const waves=[],rewards=[],events={};
  const take=key=>{if(!fixtures[key]){const saved=pack(run);assert(Vault.unpack(saved).savedRun);fixtures[key]=saved}};
  for(let frame=0;frame<9600&&['play','choice'].includes(run.status);frame++){
   if(run.status==='choice'){
    take(run.anvil?'anvil':'choice');rewards.push(run.anvil?'R':'C');
    assert(Engine.choose(run,pick(run)));continue;
   }
   const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;
   input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
   const batch=Engine.tick(run,input,dt),level=run.levelState;
   for(const item of batch){
    events[item.type]=(events[item.type]||0)+1;
    if(item.type==='gateWave')waves.push(item.template);
    if(item.type==='poolExit')take('exit');
    if(item.type==='bossPhase')take('phase');
   }
   if(run.status!=='play')continue;
   if(level.id&&level.ticks===(level.id==='B4'?74:level.id==='B5'?101:level.id==='B1'?91:level.id==='A6'?87:56)&&!level.transition)take(level.id);
   if(level.id==='A7'&&level.transition===36)take('drop');
   if(level.phase===2&&level.phaseTicks===312)take('collapse');
   if(level.phase===2&&level.phaseTicks>352&&run.enemies.some(enemy=>enemy.crown&&enemy.wind>0)&&run.hazards.some(hazard=>hazard.crest))take('split');
   if(run.execution)take('finish'+weapon);
  }
  assert.deepEqual(waves,Stages.map(row=>row.id));assert.equal(rewards.join(''),'CRCRCRCCCCCC');
  assert.equal(events.bossPhase,1);assert.equal(events.poolExit,1);assert.equal(events.poolEnter,2);assert.equal(events.bossEnter,1);
  assert.equal(events.win,1);assert.equal(run.kills,62);assert.equal(run.tide.awarded,1);assert.equal(run.meta.runs,1);
  assert.equal(run.meta.wins,1);assert.equal(run.meta.history.length,1);assert.equal(run.meta.core-run.meta.codexCores,1);
  assert.deepEqual(Engine.tick(run,{},dt),[]);assert.equal(Vault.unpack(pack(run)).savedRun,null);
 }
 for(const row of Stages)assert(fixtures[row.id],row.id);
 return fixtures;
}
module.exports={capture,pack};
if(require.main===module){
 const fixtures=capture();
 if(process.argv.includes('--fixtures'))process.stdout.write(JSON.stringify(fixtures));
 else console.log('PASS 3 dual-pool wins, 62 kills, 9 blessings + 3 runes, one award',Object.keys(fixtures));
}
