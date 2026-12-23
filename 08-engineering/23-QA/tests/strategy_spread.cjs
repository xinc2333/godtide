// Extra release check. l4_report.cjs still enforces the original nine tests.
// Strategy includes card, rune, spacing, movement and targeting preferences.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const input=process.argv[2]||path.resolve(__dirname,'../../../.cache/review-evidence/stage4/boss_calibration_data.json');
const {config,rows,summary,batch}=JSON.parse(fs.readFileSync(input,'utf8'));
assert.equal(rows.length,4500);
assert(Object.values(summary.tests).every(Boolean));
const first=rows.filter(row=>row.model==='first_encounter');
assert.equal(new Set(first.map(row=>row.seed)).size,2160);
const rates=config.strategies.map((name,s)=>{
 const group=first.filter(row=>row.strategy===s);
 assert.equal(group.length,720);
 for(const weapon of [0,1,2])assert.equal(group.filter(row=>row.weapon===weapon).length,240);
 const reached=group.filter(row=>row.boss!=null);
 const wins=reached.filter(row=>row.status==='win');
 const recorded=summary.models.first_encounter.byStrategy[s];
 assert.deepEqual([group.length,reached.length,wins.length],[recorded.N,recorded.B,recorded.W]);
 console.log(name,wins.length,'/',reached.length);
 return wins.length/reached.length;
});
const spread=Math.max(...rates)-Math.min(...rates);
console.log('batch',batch,'strategy spread',100*spread,'percentage points');
assert(spread<=.15,'first encounter strategy spread exceeds 15 percentage points');
console.log('PASS stratified strategy cohorts');
