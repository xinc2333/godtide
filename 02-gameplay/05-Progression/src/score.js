// How a voyage is scored. The board server counts again with the same numbers (11-online-server/scores.py).
export const SCORE_RULES=Object.freeze({
 version:2,rooms:12,room:400,kills:180,kill:15,clear:6000,
 parries:150,parry:20,perfectDodges:30,dodge:80,shellBreaks:50,shell:30,drawCuts:200,draw:6,
 survival:4000,damage:4,healsLeft:4,heal:250,deadline:1100,speedWindow:800,second:5,seal:5,sealPoints:15,seals:Object.freeze([3,2,3,1,2,2,1,1]),
 max:Object.freeze({progress:7500,clear:6000,tech:8100,survival:5000,speed:4000,seals:22950}),maxTotal:53550
});

const rules=SCORE_RULES;
const nonnegative=(value,fallback=0)=>Number.isFinite(value)?Math.max(0,value):fallback;
const count=value=>Math.floor(nonnegative(value));
function normalize(summary){
 const outcome=summary.outcome==='win'?'win':'dead',layer=outcome==='win'?rules.rooms:Math.min(rules.rooms,count(summary.layer));
 return {
  weapon:count(summary.weapon),aspect:count(summary.aspect),outcome,layer,passed:outcome==='win'?rules.rooms:Math.max(0,layer-1),
  seals:rules.seals.map((top,index)=>Math.min(top,count(summary.seals?.[index]))),
  kills:count(summary.kills),parries:count(summary.parries),perfectDodges:count(summary.perfectDodges),
  shellBreaks:count(summary.shellBreaks),drawCuts:count(summary.drawCuts),healsLeft:count(summary.healsLeft),
  damageTaken:nonnegative(summary.damageTaken,rules.survival/rules.damage),timeSec:nonnegative(summary.timeSec,rules.deadline)
 };
}

export function extractRunMetrics(run,outcome=run.status){
 return normalize({...run,outcome,layer:run.rogue.layer,aspect:run.rogue.aspect,seals:run.rogue.seals,healsLeft:run.heals,timeSec:run.time});
}

export function computeScore(summary){
 const metrics=normalize(summary??{}),won=metrics.outcome==='win',capped=(field,points)=>Math.min(metrics[field],rules[field])*points;
 const survival=Math.max(0,rules.survival-metrics.damageTaken*rules.damage);
 const seconds=Math.min(rules.speedWindow,Math.max(0,rules.deadline-metrics.timeSec));
 const breakdown={
  progress:metrics.passed*rules.room+capped('kills',rules.kill),clear:won?rules.clear:0,
  tech:capped('parries',rules.parry)+capped('perfectDodges',rules.dodge)+capped('shellBreaks',rules.shell)+capped('drawCuts',rules.draw),
  survival:Math.round(survival*(metrics.passed/rules.rooms))+(won?capped('healsLeft',rules.heal):0),
  speed:won?Math.round(seconds*rules.second):0
 };
 const base=Object.values(breakdown).reduce((sum,points)=>sum+points,0),points=metrics.seals.reduce((sum,value)=>sum+value,0);
 breakdown.seals=Math.floor((base*rules.seal*points+50)/100);
 return {total:base+breakdown.seals,base,sealPoints:points,maxTotal:rules.maxTotal,breakdown,metrics};
}
