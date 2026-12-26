import stages from '../data/extended-stages.json' with {type:'json'};
import classic from '../data/bridge-waves.json' with {type:'json'};
import balance from '../../../02-gameplay/05-Progression/data/rogue-balance.json' with {type:'json'};

const Threat=balance.threat;

export const Stages=stages.map((row,index)=>({...row,index:index+1,pool:index<7?1:2,wave:index%7+1,count:row.batches.join('').length}));
export const Targets=Stages.reduce((sum,row)=>sum+row.count,0);
export const stageOf=run=>run.rogue?Threat[run.rogue.layer]:run.levelState?(run.levelState.pool-1)*7+run.wave:run.wave;
export const current=run=>run.rogue?Stages.find(row=>row.id===run.levelState.id):run.levelState?.id?Stages[stageOf(run)-1]:null;
export const finalStage=run=>run.rogue?run.rogue.kind==='boss':run.sluice&&run.wave===7&&(!run.levelState?.id||run.levelState.pool===2);
export function progress(run){
 const pool=run.levelState?.pool;
 if(run.rogue)return {stage:run.rogue.layer,pool,poolName:['泄洪闸','深潮池','裁决王座'][run.rogue.act],total:Threat.length-1,targets:run.kills};
 return {stage:stageOf(run),pool,poolName:pool===2?'下游深潮裁决池':pool?'上游泄洪闸池':'静水阶',total:pool?Stages.length:classic.length,targets:pool?Targets:classic.flat().length};
}
export function firstPool(seed){
 return {version:1,pool:1,id:null,layoutSeed:(seed^0x9147762b)>>>0,batch:0,ticks:0,transition:0,phase:0,phaseTicks:0,awarded:false,mechanism:null};
}
