const assert=require('node:assert/strict');
const {computeScore,extractRunMetrics,SCORE_RULES}=require('../src/score.js');
const {Archive}=require('../src/records.js');
const {Engine,dt,pilot,pick,roundTrip}=require('../../06-Balance/tests/sim.cjs');
const {shoot}=require('../../03-Combat/src/projectiles.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');

const pack=run=>Vault.pack({meta:run.meta,run,settings:Vault.defaults});
const counters=['parries','perfectDodges','shellBreaks','drawCuts','damageTaken'];
const full={outcome:'win',stage:14,kills:62,parries:30,perfectDodges:30,shellBreaks:25,drawCuts:20,damageTaken:0,healsLeft:4,timeSec:85};
const highest=computeScore(Object.freeze(full));
assert.equal(highest.total,27700);
assert.equal(highest.total,highest.maxTotal);
assert.deepEqual(highest.breakdown,SCORE_RULES.max);
assert.deepEqual(highest.detail,{stageScore:4480,killScore:2170,parryScore:4200,dodgeScore:3300,shellScore:2250,drawScore:1200});
for(const [field,points] of Object.entries({kills:35,parries:140,perfectDodges:110,shellBreaks:90,drawCuts:60,healsLeft:250})){
 assert.equal(computeScore({...full,[field]:full[field]-.1}).total,27700-points);
 assert.equal(computeScore({...full,[field]:Number.MAX_SAFE_INTEGER}).total,27700);
 for(const value of [-1,Infinity,NaN,'30',{},null])assert.equal(computeScore({...full,[field]:value}).total,27700-full[field]*points);
}
assert.equal(computeScore(null).total,0);
assert.equal(computeScore({outcome:'dead',stage:1,damageTaken:0,timeSec:0,healsLeft:4,clearedStages:14,total:27700}).total,0);
assert.equal(computeScore({...full,damageTaken:-100,timeSec:-1}).total,27700);
assert.equal(computeScore({...full,damageTaken:Infinity,timeSec:NaN}).total,21600);
assert.equal(computeScore({...full,damageTaken:434,timeSec:210}).total,21600);
assert.equal(computeScore({...full,timeSec:209.625,damageTaken:.25}).breakdown.speed,11);
assert.equal(computeScore({...full,timeSec:209.625,damageTaken:.25}).breakdown.survival,3599);
assert.deepEqual(computeScore({...full,outcome:'dead',stage:999}).breakdown,{progress:6330,clear:0,tech:10950,survival:2414,speed:0});
for(const [outcome,stage,kills,parries,perfectDodges,shellBreaks,drawCuts,damageTaken,timeSec,healsLeft,expected] of [
 ['dead',4,12,1,1,2,1,180,36,2,2196],['win',14,62,2,2,5,6,390,175,0,12200],
 ['win',14,62,14,10,12,17,198,121,1,18964],['win',14,62,28,19,15,20,0,82,2,24810]
])for(const weapon of [0,1,2]){
 const run={outcome,stage,kills,parries,perfectDodges,shellBreaks,drawCuts,damageTaken,timeSec,healsLeft,weapon};
 assert.equal(computeScore(run).total,expected);
}
for(let wave=1;wave<=7;wave++){
 assert.equal(extractRunMetrics({wave},'dead').clearedStages,2*(wave-1));
 for(const pool of [1,2])assert.equal(extractRunMetrics({wave,levelState:{pool}},'dead').stage,(pool-1)*7+wave);
}
assert.equal(extractRunMetrics({wave:7},'win').clearedStages,14);
assert.equal(extractRunMetrics({wave:0},'dead').clearedStages,0);

for(const [shield,hp,loss] of [[20,100,0],[7,100,9],[0,3,16]]){
 const run=Engine.start(Engine.meta(),0,0,99);
 Object.assign(run.p,{inv:0,shield,hp});
 shoot(run,run.p,0,0,9,16,true,'#ff7733','fire');
 const events=Engine.tick(run,{},dt);
 assert.equal(events.find(item=>item.type==='damageBreakdown').value,loss);
 assert.equal(run.damageTaken,loss);
 if(hp<=loss){
  assert.equal(run.status,'dead');assert.equal(run.meta.history[0].metrics.damageTaken,loss);
  assert.equal(run.finalScore.metrics.damageTaken,loss);assert.deepEqual(Engine.tick(run,{},dt),[]);
 }
}
const meta=Engine.meta();meta.unlocked=meta.difficulty=2;
const active=Engine.start(meta);
assert.equal(active.difficulty,0);assert.equal(meta.unlocked,0);assert.equal(meta.difficulty,0);
const old=JSON.parse(pack(active));
delete old.meta.bestScore;delete old.run.runToken;
for(const field of counters.slice(1))delete old.run[field];
old.meta.difficulty=old.meta.unlocked=old.run.difficulty=2;
const restored=Vault.unpack(JSON.stringify(old));
assert.equal(restored.savedRun.difficulty,0);assert.equal(restored.meta.bestScore,0);assert.equal(restored.meta.unlocked,0);
for(const field of counters)assert.equal(restored.savedRun[field],0);
function reject(run,change){
 const data=JSON.parse(pack(run));change(data);assert.throws(()=>Vault.unpack(JSON.stringify(data)));
}
for(const field of counters){
 for(const value of [-1,1.1,'3',null,1e12])reject(active,data=>data.run[field]=value);
 reject(active,data=>delete data.run[field]);
}
reject(active,data=>data.run.runToken={});
reject(active,data=>data.run.finalScore=highest);
reject(active,data=>data.meta.bestScore=27701);
Archive.log(Engine.practice(meta,0,true,null),'win');assert.equal(meta.history.length,0);

function simulate(weapon,seed){
 let run=Engine.start(Engine.meta(),weapon,0,seed,{mode:'extended'}),resumed=false;
 const events={};let damage=0;
 run.runToken='fixture-'+seed;
 for(let frame=0;frame<18000&&['play','choice'].includes(run.status);frame++){
  if(run.status==='choice'){assert(Engine.choose(run,pick(run)));continue}
  if(run.p.hp<=run.p.max*.5&&run.heals)Engine.heal(run);
  const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;
  input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
  for(const item of Engine.tick(run,input,dt)){
   events[item.type]=(events[item.type]||0)+1;
   if(item.type==='damageBreakdown')damage+=Math.round(item.value);
  }
  if(!resumed&&run.levelState.pool===2){
   const metrics=extractRunMetrics(run);
   run=roundTrip(run);resumed=true;
   assert.deepEqual(extractRunMetrics(run),metrics);assert.equal(run.runToken,'fixture-'+seed);
  }
 }
 assert(['win','dead'].includes(run.status));
 assert.equal(run.parries,(events.clash||0)+(events.reprise||0));assert.equal(run.meta.totalParries,run.parries);
 assert.equal(run.perfectDodges,events.perfect||0);assert.equal(run.shellBreaks,events.shellBreak||0);
 assert.equal(run.drawCuts,events.drawCut||0);assert.equal(run.damageTaken,damage);
 const scored=computeScore(extractRunMetrics(run)),report=run.meta.history[0];
 assert.equal(run.finalScore.total,scored.total);assert.equal(run.meta.bestScore,scored.total);
 assert.equal(report.score,scored.total);assert.equal(report.isNewBest,scored.total>0);
 assert.deepEqual(report.metrics,scored.metrics);assert.deepEqual(report.scoreBreakdown,scored.breakdown);
 assert.equal(run.meta.unlocked,0);assert.equal(run.meta.difficulty,0);
 Archive.log(run,run.status);assert.equal(run.meta.history.length,1);
 const saved=Vault.unpack(pack(run));assert.equal(saved.savedRun,null);assert.deepEqual(saved.meta,run.meta);
 if(run.status==='win'){
  assert(resumed);assert.equal(run.kills,62);assert.equal(events.win,1);
  reject(run,data=>data.meta.history[0].score--);
  reject(run,data=>data.meta.history[0].metrics.stage=1);
  reject(run,data=>data.meta.history[0].scoreBreakdown.tech++);
  reject(run,data=>data.meta.bestScore--);
  const retry=Engine.start(saved.meta,weapon,0,seed);
  Archive.log(retry,'dead');assert.equal(saved.meta.bestScore,scored.total);assert.equal(retry.finalScore.isNewBest,false);
  assert.equal(retry.runToken,null);assert.equal(saved.meta.history.length,2);
  return {seed,score:scored.total};
 }
}
const means=[];
for(const weapon of [0,1,2]){
 const samples=Array.from({length:12},(_,index)=>simulate(weapon,679+243*index));
 const wins=samples.filter(Boolean).sort((left,right)=>left.score-right.score);
 assert(wins.length>=8);
 const mean=Math.round(wins.reduce((sum,win)=>sum+win.score,0)/wins.length);means.push(mean);
 console.log(Engine.data.weapons[weapon].name,{wins:wins.length,mean,worst:wins[0],max:wins.at(-1).score});
}
assert(Math.max(...means)<=Math.min(...means)*1.1);
console.log('PASS score caps, gradients, terminal damage, persisted metrics, 36 dual-pool runs');
