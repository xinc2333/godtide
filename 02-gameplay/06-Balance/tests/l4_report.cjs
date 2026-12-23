const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Stages}=require('../../../03-world/08-Level/src/progress.js');
const directory='.cache/review-evidence/stage4';
const percent=value=>(value*100).toFixed(2)+'%';
function wilson(success,total){
 if(!total)return null;
 const rate=success/total,z=1.96,weight=1+z*z/total;
 const mid=(rate+z*z/(2*total))/weight,half=z*Math.sqrt(rate*(1-rate)/total+z*z/(4*total*total))/weight;
 return [mid-half,mid+half];
}
function ratio(wins,total){
 return {wins,total,rate:total?wins/total:null,interval:wilson(wins,total)};
}
function quantile(series,fraction){
 if(!series.length)return null;
 return series.sort((left,right)=>left-right)[Math.ceil(series.length*fraction)-1];
}
function group(rows){
 const N=rows.length,boss=rows.filter(row=>row.boss!=null),B=boss.length;
 const P=boss.filter(row=>row.phase!=null).length,W=boss.filter(row=>row.status==='win').length;
 const curve=Stages.map((stage,index)=>{
  const entered=rows.filter(row=>row.stages[index]);
  const cleared=entered.filter(row=>row.stages[index].clear!=null);
  const times=entered.map(row=>((row.stages[index].clear??row.steps)-row.stages[index].step)/60);
  const median=key=>quantile(entered.map(row=>row.stages[index][key]),.5);
  return {id:stage.id,name:stage.name,entered:entered.length,cleared:cleared.length,risk:ratio(entered.length-cleared.length,entered.length),reach:ratio(cleared.length,N),median:quantile(times,.5),p90:quantile(times,.9),hp:median('hp'),shield:median('shield'),loss:median('loss'),absorbed:median('absorbed'),heals:median('heals')};
 });
 const sorted=[...rows].sort((left,right)=>left.loss===right.loss?left.runId.localeCompare(right.runId,'en'):right.loss-left.loss);
 const earliest=rows.filter(row=>row.status==='dead').sort((left,right)=>left.steps-right.steps)[0];
 return {N,B,P,W,entry:ratio(B,N),phase:ratio(P,B),second:ratio(W,P),boss:ratio(W,B),full:ratio(W,N),curve,
  entryHp:quantile(boss.map(row=>row.entry.hp/row.entry.max),.5),empty:ratio(boss.filter(row=>!row.entry.heals).length,B),manual:ratio(boss.filter(row=>row.manual).length,W),
  worst:{loss:sorted[0]?.loss,runId:sorted[0]?.runId,earliest:earliest?.runId,earliestStep:earliest?.steps,longest:[...rows].sort((left,right)=>right.steps-left.steps)[0]?.runId}};
}
function compute({rows,config}){
 assert.equal(new Set(rows.map(row=>row.runId)).size,rows.length);
 const models={};
 for(const [index,name] of Object.keys(config.models).entries()){
  const all=rows.filter(row=>row.model===name);
  const byWeapon=[],byStrategy=[],cells=[];
  for(const weapon of [0,1,2]){
   byWeapon.push(group(all.filter(row=>row.weapon===weapon)));
   byStrategy.push(group(all.filter(row=>row.strategy===weapon)));
   for(const strategy of [0,1,2]){
    const cell=group(all.filter(row=>row.weapon===weapon&&row.strategy===strategy));
    assert.equal(cell.N,config.cohorts.holdout[index]);cells.push({weapon,strategy,...cell});
   }
  }
  const overall=group(all);
  assert(overall.W<=overall.P&&overall.P<=overall.B&&overall.B<=overall.N);
  for(const row of all){
   assert.equal(row.boss!=null,row.stages.length===14);assert(['dead','win'].includes(row.status));
   assert.equal(row.events.bossEnter||0,Number(row.boss!=null));assert.equal(row.events.bossPhase||0,Number(row.phase!=null));
   assert.equal(row.events.win||0,Number(row.status==='win'));assert.equal(row.events.death||0,Number(row.status==='dead'));
   assert.equal(row.stages.map(stage=>stage.id).join(),Stages.slice(0,row.stages.length).map(stage=>stage.id).join());
   if(row.boss!=null){assert.equal(row.cards.length,9);assert.equal(row.runes.reduce((sum,value)=>sum+value,0),3)}
  }
  models[name]={...overall,byWeapon,byStrategy,cells};
 }
 const first=models.first_encounter;
 const samples=rows.filter(row=>row.model==='first_encounter');
 assert.equal(new Set(samples.map(row=>row.seed)).size,first.N);
 const pair={};
 const control=new Map(samples.map(row=>[row.seed,row]));
 for(const model of ['novice','veteran']){
  const diff=[];
  for(const row of rows.filter(row=>row.model===model&&row.boss!=null)){
   const other=control.get(row.seed);assert(other&&other.inputSeed!==row.inputSeed);
   if(other.boss!=null)diff.push(Number(row.status==='win')-Number(other.status==='win'));
  }
  const mean=diff.reduce((sum,value)=>sum+value,0)/diff.length;
  const width=1.96*Math.sqrt(diff.reduce((sum,value)=>sum+(value-mean)**2,0)/((diff.length-1)*diff.length));
  pair[model]={n:diff.length,mean,interval:[mean-width,mean+width]};
 }
 const rates=first.byWeapon.map(entry=>entry.boss.rate),risk=first.curve.slice(0,13).map(stage=>stage.risk.rate);
 const averages=[[0,3],[3,7],[7,10],[10,13]].map(([start,end])=>risk.slice(start,end).reduce((sum,value)=>sum+value,0)/(end-start));
 const tests={
  size:first.B>=config.minBoss&&first.byWeapon.every(row=>row.B>=config.minWeapon)&&first.cells.every(row=>row.B>=config.minCell),
  boss:47*first.B<=100*first.W&&100*first.W<=53*first.B,
  weapon:rates.every(value=>value>=.42&&value<=.58)&&Math.max(...rates)-Math.min(...rates)<=.1,
  veteran:models.veteran.B>=150&&models.veteran.boss.rate>=.85&&models.veteran.boss.rate-first.boss.rate>=.08,
  novice:models.novice.B>=150&&first.boss.rate-models.novice.boss.rate>=.08,
  risk:risk.every((value,index)=>value<=config.risk[index]/100&&(!index||value-risk[index-1]<=.025)),
  groups:averages.every((value,index)=>!index||value>=averages[index-1]),
  reach:first.entry.rate>=.78&&first.entry.rate<=.92,
  resources:first.entryHp>=.55&&first.entryHp<=.9
 };
 return {models,pair,averages,tests,equalCellMean:first.cells.reduce((sum,cell)=>sum+cell.boss.rate,0)/9};
}
function format(data){
 const {summary,config,batch,rules,key}=data,{models,tests}=summary,first=models.first_encounter;
 const rows=['# 静水阶双池首领校准报告','','退潮难度，新档，首次进入 B7 后的条件胜率为 **'+first.W+' / '+first.B+'（'+percent(first.boss.rate)+'）**。全流程胜率为 '+percent(first.full.rate)+'。这是基于延迟输入的模拟结果。缺少真人首玩轨迹，不能推断 Steam 玩家实测通过率。','',
 '## 口径与复现','',
 '在项目根目录运行 \x60node 02-gameplay/06-Balance/tests/l4_boss_calibration.cjs --cohort holdout --batch '+batch+'\x60 可按原种子复测。追加 \x60--replay <runId>\x60 可重放单局。运行 \x60node 02-gameplay/06-Balance/tests/l4_report.cjs\x60 可从逐局台账复算。','',
 '规则摘要 '+key+'。开发集起点 1000000，开发复核集 1500000，正式留出批次 '+batch+' 起点 '+(2000000+3000000*(batch-1))+'。每种武器增加 100000，每种策略增加 10000，每局递增 1。每组初见 240 局，新手与老手分别取同组前 '+config.cohorts.holdout[0]+' 和 '+config.cohorts.holdout[2]+' 个场景，输入种子独立。重跑不重复计数。','',
 '每局从 A1 开始，固定 60 步每秒，最多 36000 步。通过正式输入优先级、0.18 秒缓冲、治疗和选卡接口操作。场地、战斗和操作随机流分离。每次新预告只抽一次识别及反制机会，按五档可见预告进度决策。额外延迟、观察频率、均匀瞄准误差和漏读率如下。','',
 '|模型|观察间隔（帧）|额外延迟（帧）|误差|漏读|主动反制|药剂阈值|机关倾向|','|---|---:|---:|---:|---:|---:|---:|---:|'];
 for(const [name,model] of Object.entries(config.models))rows.push('|'+[name,model.observe,model.delay.join('–'),'±'+model.error+'°',...[model.miss,model.response,model.potion,model.interact].map(percent)].join('|')+'|');
 rows.push('','首领生命 '+rules.boss.life+'，换相锁定 '+percent(rules.boss.threshold)+'，护核 '+rules.boss.armFrames+' 帧。三种武器对首领的伤害系数依次为 '+rules.boss.damageScale.join('、')+'。首次评估前固定模型与参数。完整配置和逐局输入种子随 JSON 归档。','',
 '## 分层结果','','N 为开局，B 为进王，P 为换相，W 为胜利。置信区间采用 Wilson 95%。等权九格胜率为 '+percent(summary.equalCellMean)+'。点估计按未舍入人数判定。'+(first.boss.interval[0]<.47||first.boss.interval[1]>.53?'置信区间越过目标边界，存在抽样不确定性。':'置信区间完全落在目标区间内。'),'',
 '|分层|N|B|P|W|B/N|P/B|W/P|W/B|W/B 区间|W/N|','|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|');
 function line(name,item){rows.push('|'+[name,item.N,item.B,item.P,item.W,...[item.entry,item.phase,item.second,item.boss].map(value=>value.rate==null?'—':percent(value.rate)),item.boss.interval?.map(percent).join('–')||'—',percent(item.full.rate)].join('|')+'|')}
 for(const [key,value] of Object.entries(models))line(key,value);
 first.byWeapon.forEach((item,index)=>line(config.weapons[index],item));
 first.byStrategy.forEach((item,index)=>line(config.strategies[index],item));
 first.cells.forEach(item=>line(config.weapons[item.weapon]+' · '+config.strategies[item.strategy],item));
 rows.push('','进王时生命中位数 '+percent(first.entryHp)+'，药剂已用尽 '+percent(first.empty.rate)+'，胜利中主动处决 '+percent(first.manual.rate)+'。');
 for(const [model,value] of Object.entries(summary.pair))rows.push('',model+' 与初见模型共同进王 '+value.n+' 对，配对胜率差 '+percent(value.mean)+'，配对差正态近似 95% 区间 '+value.interval.map(percent).join('–')+'。');
 rows.push('','## 初见曲线','','|阶段|进入|清场|条件死亡|累计到达下一段|耗时中位秒|P90 秒|入场生命中位|失血中位|药剂中位|','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
 for(const stage of first.curve)rows.push('|'+[stage.id+' '+stage.name,stage.entered,stage.cleared,percent(stage.risk.rate),percent(stage.reach.rate),stage.median.toFixed(1),stage.p90.toFixed(1),stage.hp,stage.loss,stage.heals].join('|')+'|');
 rows.push('','四组条件死亡均值依次为 '+summary.averages.map(percent).join('、')+'。各模型、策略、武器与交叉分层完整曲线见 JSON。','',
 '## 最差样本与验收','','初见累计失血最大样本 '+first.worst.runId+' 共 '+first.worst.loss+' 点。最早死亡 '+first.worst.earliest+' 位于第 '+first.worst.earliestStep+' 步。最长局为 '+first.worst.longest+'。','',
 ...Object.entries(tests).map(([name,ok])=>'- '+name+' '+(ok?'通过':'未通过')),'');
 return rows.join('\n');
}
function verify(summary){for(const [name,ok] of Object.entries(summary.tests))assert(ok,'failed '+name)}
function publish(data,output,write){
 data.summary=compute(data);
 const report=format(data);
 write('summary.json',JSON.stringify(data.summary));write('balance-report.md',report);
 fs.mkdirSync(output,{recursive:true});
 fs.writeFileSync(path.join(output,'boss_calibration_data.json'),JSON.stringify(data));
 fs.writeFileSync(path.join(output,'boss_calibration_report.md'),report);
 console.log(data.summary.tests);verify(data.summary);console.log('PASS holdout',data.key,data.summary.models.first_encounter.boss);
}
if(require.main===module){
 const data=JSON.parse(fs.readFileSync(path.join(directory,'boss_calibration_data.json'),'utf8'));
 assert.deepEqual(JSON.parse(JSON.stringify(compute(data))),data.summary);assert.equal(format(data),fs.readFileSync(path.join(directory,'boss_calibration_report.md'),'utf8'));
 verify(data.summary);console.log('PASS reproducible report',data.key);
}
module.exports={publish};
