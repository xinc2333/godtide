const assert=require('node:assert/strict');
const {Engine}=require('../../../01-foundation/01-Core/src/engine.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {pilot,pick,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const fixtures={};
for(const [weapon,seed] of [[0,671],[1,671],[2,671],[2,1]]){
 const run=Engine.start(Engine.meta(),weapon,0,seed);
 const waves=[];
 const snapshot=()=>Vault.pack({meta:run.meta,run,settings:Vault.defaults});
 let input;
 for(let frame=0;frame<9600&&['play','choice'].includes(run.status);frame++){
  if(run.status==='choice'){
   fixtures.choice??=snapshot();
   assert.ok(Engine.choose(run,pick(run)))
  }
  if(frame%12===0){input=pilot(run);input.held=input.fire;input.special=input.special&&run.p.cd<=dt}
  const events=Engine.tick(run,input,dt);
  input.dash=input.special=input.ult=false;
  for(const event of events)if(event.type==='gateWave')waves.push(event.wave);
  if(run.wave===7&&run.enemies.some(enemy=>enemy.crown))fixtures.boss??=snapshot();
  if(run.wave===7&&run.enemies.some(enemy=>enemy.crown&&enemy.wind>0))fixtures.warning??=snapshot();
  if(weapon===2&&run.wave===1)fixtures.ring??=snapshot();
  if(run.execution){fixtures.finish??=snapshot();fixtures[run.execution.manual?'finish'+weapon:'regular']??=snapshot()}
 }
 assert.deepEqual(waves,[1,2,3,4,5,6,7]);assert.equal(run.status,'win');
 assert.ok(run.ash>0&&run.core>=1);assert.equal(run.meta.core,run.core);assert.equal(run.meta.ash,run.ash);
 assert.equal(run.meta.wins,1);assert.equal(run.meta.history.length,1);
 assert.deepEqual(Engine.tick(run,{},dt),[]);assert.equal(Vault.unpack(snapshot()).savedRun,null)
}
assert.ok(fixtures.finish0&&fixtures.finish1&&fixtures.finish2&&fixtures.regular&&fixtures.boss&&fixtures.choice);
const idle=Engine.start(Engine.meta(),0,0,671);
for(let frame=0;frame<3600&&idle.status==='play';frame++){
 fixtures.loss=Vault.pack({meta:idle.meta,run:idle,settings:Vault.defaults});
 Engine.tick(idle,{},dt);
}
assert.equal(idle.status,'dead');
assert.ok(Vault.unpack(fixtures.loss).savedRun);
if(process.argv.includes('--fixtures'))process.stdout.write(JSON.stringify(fixtures));
else console.log('PASS seven waves and single victory for all weapons');
