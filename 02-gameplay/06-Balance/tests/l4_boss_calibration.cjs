const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {simulate,config}=require('./l4_profiles.cjs');
const option=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const cohort=option('--cohort','holdout'),batch=Number(option('--batch',config.batch));
const output='.cache/review-evidence/stage4';
const digest=value=>createHash('sha256').update(value).digest('hex');
function plan(){
 const rows=[];
 const growth=cohort==='growth';
 assert(growth||config.cohorts[cohort]);assert(Number.isInteger(batch)&&batch>0&&batch<1000);
 for(const [index,model] of Object.keys(config.models).entries()){
  if(growth&&index!==1)continue;
  for(let weapon=0;weapon<3;weapon++)for(let strategy=0;strategy<3;strategy++){
   const count=growth?36:config.cohorts[cohort][index];
   for(let trial=0;trial<count;trial++){
    const seed=(growth?3000000:cohort==='holdout'?2000000:cohort==='verification'?1500000:1000000)+(batch-1)*3000000+weapon*100000+strategy*10000+trial;
    const runId=[cohort,batch,model,weapon,strategy,trial].join('-');
    const inputSeed=parseInt(digest(runId).slice(0,8),16);
    rows.push({runId,model,weapon,strategy,seed,inputSeed,...growth?{difficulty:Math.floor(trial/12),growth:Math.floor(trial%12/4)}:{}});
   }
  }
 }
 assert.equal(new Set(rows.map(row=>row.runId)).size,rows.length);
 assert.equal(new Set(rows.map(row=>row.inputSeed)).size,rows.length);
 return rows;
}
function summary(rows){
 const percent=(value,total)=>+(100*value/total).toFixed(1);
 for(const model of Object.keys(config.models)){
  const group=rows.filter(row=>row.model===model);
  if(!group.length)continue;
  function report(set){
   const boss=set.filter(row=>row.boss!=null),wins=set.filter(row=>row.status==='win');
   const phase=set.filter(row=>row.phase!=null);
   const mean=(subset,fn)=>Math.round(subset.reduce((sum,row)=>sum+fn(row),0)/subset.length);
   return [set.length,boss.length,phase.length,wins.length,percent(wins.length,boss.length),mean(boss,row=>row.entry.hp),mean(boss,row=>row.entry.heals*100),mean(boss,row=>(row.steps-row.boss)/60),mean(boss,row=>row.stages.at(-1).loss),mean(boss,row=>row.loss)];
  }
  console.log(model,'N/B/P/W, W%, hp, heals*100, boss sec, boss loss, total loss',report(group).join(' '));
  for(const weapon of [0,1,2])console.log(' ',weapon,report(group.filter(row=>row.weapon===weapon)).join(' '));
  console.log('reached',Array.from({length:14},(_,index)=>group.filter(row=>row.stages[index]).length).join(' '));
 }
}
async function main(){
 const rows=plan(),replay=option('--replay',null);
 if(replay){const spec=rows.find(row=>row.runId===replay);assert(spec);console.log(simulate(spec));return}
 const rules=require('../data/extended-balance.json');
 const key=digest(JSON.stringify({config,rules,profile:fs.readFileSync(path.join(__dirname,'l4_profiles.cjs'),'utf8')})).slice(0,16);
 const dir=path.join('.cache/proof/l4-balance',key,cohort+'-'+batch);
 fs.mkdirSync(dir,{recursive:true});
 const folder=fs.mkdtempSync(path.join(dir,'run-'));
 const write=(name,value)=>fs.writeFileSync(path.join(folder,name),value);
 write('seed-plan.json',JSON.stringify({config,rules,rows}));
 console.log(folder,rows.length);
 const workers=Math.min(12,require('node:os').availableParallelism());
 const results=(await Promise.all(Array.from({length:workers},(_,index)=>new Promise((resolve,reject)=>{
  const worker=new Worker(__filename,{workerData:rows.filter((row,number)=>number%workers===index)});
  worker.on('message',resolve);worker.on('error',reject);worker.on('exit',code=>{if(code)reject(Error('worker exit '+code))});
 })))).flat().sort((left,right)=>left.runId.localeCompare(right.runId,'en'));
 assert.equal(results.length,rows.length);
 write('runs.jsonl',results.map(row=>JSON.stringify(row)).join('\n')+'\n');
 summary(results);
 if(cohort==='holdout')require('./l4_report.cjs').publish({config,rules,key,batch,rows:results},output,write);
}
if(!isMainThread)parentPort.postMessage(workerData.map(spec=>simulate(spec)));
else main().catch(error=>{console.error(error);process.exitCode=1});
