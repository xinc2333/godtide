import { Book, Rule, BOONS } from './rogue-data.js';
import { SCORE_RULES, computeScore, extractRunMetrics } from './score.js';

// What the heroine keeps between runs: weapon aspects, seals, milestones and a codex.
export const fresh=()=>({runs:0,wins:0,deepest:0,best:0,armWins:[0,0,0],aspect:[0,3,6],ranks:[1,0,0,1,0,0,1,0,0],seals:Array(8).fill(0),sealBest:0,marks:[],boons:Array(BOONS).fill(0),relics:[],history:[],record:null});
export function archive(meta){return meta.rogue??=fresh()}
export function check(raw,ok,int){
 const base=fresh();
 if(raw==null)return base;
 ok(typeof raw==='object'&&!Array.isArray(raw));
 const m={...base,...raw};
 for(const key of ['runs','wins','deepest','best','sealBest'])ok(int(m[key]));
 for(const [key,size,top] of [['armWins',3,1e6],['aspect',3,8],['ranks',9,3],['seals',8,3]])ok(Array.isArray(m[key])&&m[key].length===size&&m[key].every(v=>int(v,top)));
 ok(Array.isArray(m.boons)&&m.boons.length<=BOONS&&m.boons.every(v=>int(v)));
 while(m.boons.length<BOONS)m.boons.push(0);
 for(const weapon of [0,1,2]){
  m.ranks[weapon*3]=Math.max(1,m.ranks[weapon*3]);
  if(Math.floor(m.aspect[weapon]/3)!==weapon||!m.ranks[m.aspect[weapon]])m.aspect[weapon]=weapon*3;
 }
 m.seals=m.seals.map((v,i)=>Math.min(v,Book.seals[i].max));
 ok(Array.isArray(m.marks)&&m.marks.length<=64&&Array.isArray(m.relics)&&m.relics.length<=64&&Array.isArray(m.history)&&m.history.length<=10);
 m.marks=m.marks.filter(id=>Book.marks.some(item=>item.id===id));
 m.relics=m.relics.filter(id=>Book.relics.some(item=>item.id===id));
 for(const row of m.history)ok(row&&['win','dead','quit'].includes(row.outcome)&&['time','weapon','aspect','layer','kills','seals','cards','relics','school'].every(key=>int(row[key]+1)));
 // The best voyage by score, for the board on this computer. Saves from before there was one simply have none.
 const best=m.record;
 ok(best===null||best&&typeof best==='object'&&int(best.score)&&best.score<=SCORE_RULES.maxTotal&&int(best.weapon,2)&&int(best.aspect,8)&&int(best.seals,SCORE_RULES.sealPoints)&&int(best.layer,SCORE_RULES.rooms)&&int(best.time)&&typeof best.won==='boolean');
 return m;
}
export const sealPoints=seals=>seals.reduce((sum,v)=>sum+v,0);
export function aspectCost(meta,id){
 const rank=archive(meta).ranks[id],row=Book.aspects[id];
 if(!row||rank>=3)return null;
 return {core:rank?rank*2:row.cost,ash:rank?90*rank:0};
}
export function forgeAspect(meta,id){
 const cost=aspectCost(meta,id);
 if(!cost||meta.core<cost.core||meta.ash<cost.ash)return false;
 meta.core-=cost.core;meta.ash-=cost.ash;archive(meta).ranks[id]++;
 return true;
}
export function selectAspect(meta,id){
 const m=archive(meta),row=Book.aspects[id];
 if(!row||!m.ranks[id])return false;
 m.aspect[row.weapon]=id;return true;
}
// Seals open after the first cleared run.
export function setSeal(meta,id,value){
 const m=archive(meta),row=Book.seals[id];
 if(!m.wins||!row||!Number.isInteger(value)||value<0||value>row.max)return false;
 m.seals[id]=value;return true;
}
export function settle(run,outcome){
 const g=run.rogue,meta=run.meta,m=archive(meta),won=outcome==='win',points=sealPoints(g.seals);
 m.deepest=Math.max(m.deepest,g.layer);
 if(won){m.wins++;m.armWins[run.weapon]++;m.sealBest=Math.max(m.sealBest,points);m.best=m.best?Math.min(m.best,Math.round(run.time)):Math.round(run.time)}
 const base=g.cleared*Rule.ash.room+(g.flags.warden?Rule.ash.warden:0)+(won?Rule.ash.boss:0),bonus=Math.round(base*(1+Rule.ash.seal*points));
 run.ash+=bonus;meta.ash+=bonus;
 const duos=run.cards.filter(item=>item.slot==='duo').length;
 const earned={warden:g.flags.warden,win:won,arms:m.armWins.every(Boolean),school:run.sets.some(v=>v>=9),duo:duos>=2,relics:g.relics.length>=10,flow:g.flags.flow,clean:g.flags.clean,rich:g.flags.rich,
  seal5:won&&points>=5,codex:m.boons.filter(Boolean).length>=40,runs:m.runs>=20};
 const marks=Book.marks.filter(item=>earned[item.id]&&!m.marks.includes(item.id));
 for(const item of marks){m.marks.push(item.id);meta.core+=item.core;run.core+=item.core}
 const top=Math.max(...run.sets);
 const {total:score,breakdown,metrics}=computeScore(extractRunMetrics(run,outcome)),last=m.record;
 const report={outcome,score,time:Math.floor(run.time),weapon:run.weapon,aspect:g.aspect,layer:g.layer,kills:run.kills,seals:points,cards:run.cards.length,relics:g.relics.length,school:top?run.sets.indexOf(top):-1};
 if(score>(last?.score??0))m.record={score,weapon:run.weapon,aspect:g.aspect,seals:points,layer:g.layer,time:Math.floor(run.time),won};
 m.history.unshift(report);m.history.length=Math.min(8,m.history.length);
 g.report={...report,ash:run.ash,core:run.core,bonus,marks:marks.map(item=>item.id),crystals:g.earned,breakdown,metrics,before:last?.score??0};
 return report;
}
