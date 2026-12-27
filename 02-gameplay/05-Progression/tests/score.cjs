// The score of a voyage: caps, rounding, seals, and what a settled voyage keeps. The server's copy is compared in 11-online-server/tests.
const assert=require('node:assert/strict');
const {computeScore,extractRunMetrics,SCORE_RULES:rules}=require('../src/score.js');
const {check,settle,archive}=require('../src/rogue-meta.js');
const {Book}=require('../src/rogue-data.js');
const {Engine,dt}=require('../../06-Balance/tests/sim.cjs');
const {shoot}=require('../../03-Combat/src/projectiles.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');

const none=Array(8).fill(0);
const full={outcome:'win',weapon:1,aspect:3,layer:12,seals:[...rules.seals],kills:180,parries:150,perfectDodges:30,shellBreaks:50,drawCuts:200,damageTaken:0,healsLeft:4,timeSec:300};
assert.deepEqual([...rules.seals],Book.seals.map(seal=>seal.max));
assert.equal(rules.sealPoints,rules.seals.reduce((sum,value)=>sum+value,0));
const highest=computeScore(Object.freeze(full));
assert.equal(highest.total,rules.maxTotal);assert.equal(highest.total,highest.maxTotal);assert.deepEqual(highest.breakdown,rules.max);
const plain={...full,seals:none};
assert.equal(computeScore(plain).total,30600);
for(const [field,points] of Object.entries({kills:15,parries:20,perfectDodges:80,shellBreaks:30,drawCuts:6,healsLeft:250})){
 assert.equal(computeScore({...plain,[field]:plain[field]-.1}).total,30600-points);
 assert.equal(computeScore({...plain,[field]:Number.MAX_SAFE_INTEGER}).total,30600);
 for(const value of [-1,Infinity,NaN,'30',{},null])assert.equal(computeScore({...plain,[field]:value}).total,30600-plain[field]*points);
}
assert.equal(computeScore(null).total,0);
assert.equal(computeScore({...plain,damageTaken:-100,timeSec:-1}).total,30600);
assert.equal(computeScore({...plain,damageTaken:Infinity,timeSec:NaN}).total,30600-8000);
assert.equal(computeScore({...plain,damageTaken:1000,timeSec:1100}).total,30600-8000);
assert.deepEqual(computeScore({...plain,timeSec:1099.625,damageTaken:.25,healsLeft:0}).breakdown,{progress:7500,clear:6000,tech:8100,survival:3999,speed:2,seals:0});
assert.deepEqual(computeScore({...plain,outcome:'dead',layer:99}).breakdown,{progress:7100,clear:0,tech:8100,survival:3667,speed:0,seals:0});
for(const layer of [0,1])assert.equal(computeScore({outcome:'dead',layer,damageTaken:0,timeSec:0,healsLeft:4,total:9999}).total,0);
// A seal point is worth the same share whatever the voyage brought, and more points always score higher.
let last=0;
for(let points=0;points<=15;points++){
 let left=points;const seals=rules.seals.map(top=>{const value=Math.min(top,left);left-=value;return value});
 const {total,base,breakdown}=computeScore({...plain,parries:61,seals});
 assert.equal(breakdown.seals,Math.floor((base*5*points+50)/100));assert.equal(total,base+breakdown.seals);assert(total>last);last=total;
}

// Settling: once, into the report, the logbook and the best voyage; a lower one leaves the best alone.
const voyage=(meta,seed)=>Engine.start(meta,0,0,seed,{mode:'extended',rogue:true});
const pack=run=>Vault.pack({meta:run.meta,run,settings:Vault.defaults});
const run=voyage(Engine.meta(),99);run.runToken='fixture-99';
const again=Vault.unpack(pack(run)).savedRun;
assert.equal(again.runToken,'fixture-99');assert.deepEqual(extractRunMetrics(again),extractRunMetrics(run));
Object.assign(run,{kills:90,parries:40,damageTaken:123,time:200.4});run.rogue.layer=7;run.rogue.seals=[1,0,0,0,0,0,0,0];
run.status='dead';Engine.rogue.finish(run,'dead');Engine.rogue.finish(run,'dead');
const {report}=run.rogue,scored=computeScore(extractRunMetrics(run,'dead')),book=archive(run.meta);
assert.equal(report.score,scored.total);assert.deepEqual(report.breakdown,scored.breakdown);assert.deepEqual(report.metrics,scored.metrics);assert.equal(report.before,0);
assert.equal(book.history.length,1);assert.equal(book.history[0].score,scored.total);
assert.deepEqual(book.record,{score:scored.total,weapon:0,aspect:run.rogue.aspect,seals:1,layer:7,time:200,won:false});
const lower=voyage(run.meta,100);lower.rogue.layer=2;lower.status='dead';Engine.rogue.finish(lower,'dead');
assert.equal(archive(lower.meta).record.score,scored.total);assert.equal(lower.rogue.report.before,scored.total);assert.equal(archive(lower.meta).history.length,2);
assert.deepEqual(Vault.unpack(pack(lower)).meta,lower.meta);

// The record in a save is checked like everything else; saves from before it simply have none.
const ok=value=>assert(value),int=(value,top=1e11)=>Number.isInteger(value)&&value>=0&&value<=top;
const kept=JSON.parse(JSON.stringify(book));delete kept.record;assert.equal(check(kept,ok,int).record,null);
for(const change of [{score:-1},{score:rules.maxTotal+1},{weapon:3},{aspect:9},{seals:16},{layer:13},{time:1.5},{won:1}])assert.throws(()=>check({...book,record:{...book.record,...change}},ok,int));

// What a shield soaks up is not damage taken.
for(const [shield,hp,loss] of [[20,100,0],[7,100,9],[0,3,16]]){
 const fight=Engine.start(Engine.meta(),0,0,99);
 Object.assign(fight.p,{inv:0,shield,hp});
 shoot(fight,fight.p,0,0,9,16,true,'#ff7733','fire');
 assert.equal(Engine.tick(fight,{},dt).find(item=>item.type==='damageBreakdown').value,loss);
 assert.equal(fight.damageTaken,loss);
}
console.log('PASS score caps, rounding, seals, settled record, shield damage');
