export const SCORE_RULES=Object.freeze({
 stages:14,stage:320,kills:62,kill:35,clear:3000,
 parries:30,parry:140,perfectDodges:30,dodge:110,shellBreaks:25,shell:90,drawCuts:20,draw:60,
 survival:2600,damage:6,healsLeft:4,heal:250,deadline:210,speedWindow:125,second:28,
 max:Object.freeze({progress:6650,clear:3000,tech:10950,survival:3600,speed:3500}),maxTotal:27700
});

const rules=SCORE_RULES;
const nonnegative=(value,fallback=0)=>Number.isFinite(value)?Math.max(0,value):fallback;
const count=value=>Math.floor(nonnegative(value));
function normalize(summary){
 const outcome=summary.outcome==='win'?'win':summary.outcome==='quit'?'quit':'dead';
 const stage=outcome==='win'?rules.stages:Math.min(rules.stages,Math.max(1,count(summary.stage)));
 return {
  weapon:count(summary.weapon),outcome,stage,clearedStages:outcome==='win'?rules.stages:stage-1,
  kills:count(summary.kills),parries:count(summary.parries),perfectDodges:count(summary.perfectDodges),
  shellBreaks:count(summary.shellBreaks),drawCuts:count(summary.drawCuts),healsLeft:count(summary.healsLeft),
  damageTaken:nonnegative(summary.damageTaken,Math.ceil(rules.survival/rules.damage)),timeSec:nonnegative(summary.timeSec,rules.deadline)
 };
}

export function extractRunMetrics(run,outcome=run.status){
 const wave=Math.max(1,count(run.wave));
 const stage=run.levelState?(run.levelState.pool-1)*7+wave:(wave-1)*2+1;
 return normalize({...run,outcome,stage,healsLeft:run.heals,timeSec:run.time});
}

export function computeScore(summary){
 const metrics=normalize(summary??{}),won=metrics.outcome==='win';
 const stageScore=metrics.clearedStages*rules.stage;
 const killScore=Math.min(metrics.kills,rules.kills)*rules.kill;
 const parryScore=Math.min(metrics.parries,rules.parries)*rules.parry;
 const dodgeScore=Math.min(metrics.perfectDodges,rules.perfectDodges)*rules.dodge;
 const shellScore=Math.min(metrics.shellBreaks,rules.shellBreaks)*rules.shell;
 const drawScore=Math.min(metrics.drawCuts,rules.drawCuts)*rules.draw;
 const survival=Math.max(0,rules.survival-metrics.damageTaken*rules.damage);
 const seconds=Math.min(rules.speedWindow,Math.max(0,rules.deadline-metrics.timeSec));
 const breakdown={
  progress:stageScore+killScore,clear:won?rules.clear:0,
  tech:parryScore+dodgeScore+shellScore+drawScore,
  survival:Math.round(survival*(metrics.clearedStages/rules.stages))+(won?Math.min(metrics.healsLeft,rules.healsLeft)*rules.heal:0),
  speed:won?Math.round(seconds*rules.second):0
 };
 const total=Object.values(breakdown).reduce((sum,points)=>sum+points,0);
 return {total,maxTotal:rules.maxTotal,breakdown,detail:{stageScore,killScore,parryScore,dodgeScore,shellScore,drawScore},metrics};
}
