import { Strike, Tune } from '../../06-Balance/src/balance.js';
import { computeScore, extractRunMetrics } from './score.js';

import text from '../../../05-media/17-Localization/data/zh-CN.json' with {type:'json'};
import rules from '../data/upgrades.json' with {type:'json'};
const Archive=(()=>{
const data=structuredClone(text);
for(const table of ['cards','gear','runes','builds']){
 data[table].forEach((row,i)=>Object.assign(row,rules[table][i]));
}
data.colors=rules.colors;
for(const key of ['weapons_cd','cards_n','affixes_v','talents_max','runes_values']){
 const [table,field]=key.split('_');
 data[table].forEach((row,i)=>{row[field]=Tune[key][i]});
}
for(const w of data.weapons){
 w.skills=w.skills.map(s=>s.replace(/\{([\w.]+)\}/g,(_,key)=>key.split('.').reduce((v,k)=>v[k],Strike)));
}
for(const build of data.builds)build.bonds.forEach((b,i)=>{b.need=rules.ranks[i]});
data.rune=(id,rank)=>{let v=data.runes[id];return {...v,rank,desc:v.desc.replace('#',v.values[rank-1])}};
function meta(){return {codexCores:0,paidCores:Array(8).fill(0),ash:0,core:0,weapon:0,difficulty:0,unlocked:0,talents:Array(8).fill(0),gear:[1,0,0,1,0,0,1,0,0],equipped:[0,3,6],kills:0,runs:0,wins:0,bestiary:Array(3).fill(0),seen:Array(24).fill(0),affixes:Array(6).fill(0),best:0,bestScore:0,history:[],laurels:[0,0,0],totalParries:0,recordHit:0}}
// Archive only the outcome and highest attained school. Cards and temporary boosts are not carried over.
function log(r,outcome){
 if(!r||r.recorded||r.practice||r.inTick)return;
 const m=r.meta,highest=Math.max(...r.sets);
 const scored=computeScore(extractRunMetrics(r,outcome));
 const previousBest=m.bestScore||0;
 m.difficulty=m.unlocked=0;
 m.bestScore=Math.max(previousBest,scored.total);
 r.finalScore={...scored,previousBest,isNewBest:scored.total>previousBest};
 r.recorded=true;
 const report={outcome,time:Math.floor(r.time),weapon:r.weapon,difficulty:r.difficulty,room:r.room,
  score:scored.total,scoreBreakdown:scored.breakdown,metrics:scored.metrics,isNewBest:r.finalScore.isNewBest,
  kills:r.kills,ash:r.ash,core:r.core,level:r.level,parries:r.parries||0,peak:r.peak||0,
  build:highest?r.sets.indexOf(highest):-1};
 m.history.unshift(report);m.history.length=Math.min(8,m.history.length);
 if(outcome==='win')m.laurels[r.weapon]++;
 return report
}
function cost(m,t,i){
 if(!['gear','talent'].includes(t)||!Number.isInteger(i)||i<0||i>=(t==='gear'?9:8))return null;
 const gear=t==='gear',n=gear?m.gear[i]:m.talents[i];
 if(n>=(gear?3:data.talents[i].max))return null;
 return {ash:gear?Tune.gearCost[n]:Tune.talentCost[n]+(i===6?94:i===7?156:0),core:+(gear&&n===2)}
}
function upgrade(m,t,i){let c=cost(m,t,i);if(!c||m.ash<c.ash||m.core<c.core)return false;m.ash-=c.ash;m.core-=c.core;(t==='gear'?m.gear:m.talents)[i]++;return true}
function equip(m,i){if(!Number.isInteger(i)||!m.gear[i])return false;m.equipped[data.gear[i].slot]=i;return true}
function card(id,tier=0,affix=-1){
 const c=data.cards[id],k=Tune.tiers[tier],value=Math.round(c.n*k);
 const a=data.affixes[affix],v=a?Math.round(a.v*k):0;
 return {...c,id,tier,value,affix,v,desc:c.desc.replace('#',value),extra:a?a.name+' · '+a.desc+' +'+v+(affix===2?'':'%'):''}
}
function grant(r,c){
 const p=r.p;r.cards.push(c);r.meta.seen[c.id]++;r.b[c.id]+=c.value;r.sets[c.build]++;
 if(c.affix>=0)r.meta.affixes[c.affix]++;
 let life=(c.id===18?c.value:0)+(c.affix===2?c.v:0);
 p.max+=life;p.hp+=life;
 if(c.id===9)p.crit+=c.value/100;
 if(c.affix===0)p.power+=c.v;if(c.affix===1)p.crit+=c.v/100;if(c.affix===3)p.speed+=2.82*c.v;
 if(c.affix===4)p.haste+=c.v;if(c.affix===5)p.charge+=c.v/100;
 p.crit=Math.min(.95,p.crit)
}
return {data,meta,cost,upgrade,equip,card,grant,log}
})();

export { Archive };
