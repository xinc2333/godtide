import { dist, event } from '../../../01-foundation/01-Core/src/primitives.js';
import { spawn } from '../../../02-gameplay/04-EnemyAI/src/enemies.js';
import { BridgeStats, Extended } from '../../../02-gameplay/06-Balance/src/balance.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { constrain } from '../../07-Environment/src/pool-geometry.js';
import { setupTerrain, terrainTick } from '../../09-Mechanism/src/pool-mechanisms.js';
import { current, Stages } from './progress.js';
import { animateEnemy } from '../../../02-gameplay/03-Combat/src/sequence.js';

const anchors=[[[0,-162],[-262,-92],[262,-92],[-318,182],[318,182],[0,214]],[[0,-136],[-241,-179],[241,-179],[0,254],[-256,93],[256,93]]];
export function position(run,offset,radius){
 const state=run.levelState,grid=anchors[state.pool-1];
 state.layoutSeed=(Math.imul(state.layoutSeed,1664525)+1013904223)>>>0;
 const mirror=state.layoutSeed>>>31?1:-1;
 let best,score=-Infinity;
 for(let index=0;index<grid.length;index++){
  const [x,y]=grid[(offset+index)%grid.length];
  const point=constrain(state,{x:x*mirror||0,y,r:radius});
  const gap=Math.min(dist(point,run.p)-214,...run.enemies.map(enemy=>dist(enemy,point)-radius-enemy.r-21),...run.props.filter(prop=>prop.hp).map(prop=>dist(prop,point)-radius-prop.r));
  if(gap>=0)return point;
  if(gap>score){best=point;score=gap}
 }
 if(dist(best,run.p)>=214)return best;
 for(const x of [-459,0,459])for(const y of [-305,0,305]){
  const point=constrain(state,{x,y,r:radius});
  if(dist(point,run.p)>=214&&run.enemies.every(enemy=>dist(enemy,point)>radius+enemy.r+21)&&run.props.every(prop=>!prop.hp||dist(prop,point)>radius+prop.r))return point;
 }
 return best;
}
function sendBatch(run,row){
 const state=run.levelState,group=row.batches[state.batch++];
 for(const [index,code] of [...group].entries()){
  const crown=code==='C',kind=code==='H'?1:code==='L'?2:0,armor=crown?3:code==='P'?1:0;
  const radius=Launcher.fit({crown,kind,shellMax:armor}).hit;
  const origin=position(run,index+(state.batch-1)*3,radius);
  const enemy=spawn(run,kind,origin,crown);
  const base=crown?Extended.boss.life:(armor?BridgeStats.plated:BridgeStats.hp[kind])*Extended.health[row.index-1];
  enemy.hp=enemy.max=Math.round(base*(1+BridgeStats.difficulty*run.difficulty));
  Object.assign(enemy,{sluice:true,crown,shell:armor,shellMax:armor,volley:0,r:radius,speed:BridgeStats.speed[kind]+run.difficulty*BridgeStats.speedStep,cd:.61+.16*index,spawn:.44+.06*index,rage:false});
  animateEnemy(enemy);
  if(crown){state.phase=1;enemy.sigilTime=999;event(run,'bossEnter',enemy,{id:enemy.id})}
 }
 event(run,'batch',run.p,{stage:row.index,batch:state.batch});
}
export function clearField(run){
 run.well=null;run.shots=[];run.hazards=[];run.orders=[];run.props=[];run.pillar=null;
 Object.assign(run.works,{side:0,contact:0,claimed:false,seen:[],intercepted:false});
 Object.assign(run.fight,{marks:[],zones:[],hold:0,pressed:false,held:false,pressUntil:0,well:0,notice:null,lastHit:null,heal:null,broken:null,dodge:null,water:false});
 Object.assign(run.p,{edge:0,pending:null,execute:0,marked:0,clash:0,reprise:0,holdTime:0,drawReady:0,dashing:0,attack:0,vx:0,vy:0,moving:false});
}
export function enterStage(run,row){
 const state=run.levelState;
 Object.assign(state,{id:row.id,pool:row.pool,ticks:0,batch:0,transition:0});
 run.wave=row.wave;run.stageKills=0;run.objective=row.name;
 if(row.wave===1){
  if(row.pool===2){Object.assign(run.p,{x:0,y:284,a:-Math.PI/2});run.elapsed=0}
  event(run,'poolEnter',run.p,{pool:row.pool});
 }
 setupTerrain(run);
 event(run,'gateWave',run.p,{pool:row.pool,wave:row.wave,total:7,stage:row.index,stages:Stages.length,template:row.id});
 sendBatch(run,row);
}
export function extendedCycle(run,dt){
 const state=run.levelState,row=current(run);
 if(!row){if(run.elapsed>.76)enterStage(run,Stages[0]);return false}
 if(state.transition){
  if(!--state.transition)enterStage(run,Stages[row.index]);
  return false;
 }
 if(state.batch<row.batches.length&&run.enemies.length<=(row.clear?0:1))sendBatch(run,row);
 if(!run.enemies.length){
  clearField(run);event(run,'stageClear',run.p,{stage:row.index});
  if(row.index===Stages.length){state.awarded=true;run.duration=run.time;return true}
  state.transition=row.id==='A7'?72:36;
  // Resolve the two crest rewards once, before the transition can be saved.
  if(row.id==='A4'||row.id==='B6'){
   const amount=Math.round((run.p.max-run.p.hp)*Extended.resonance.relief);
   if(amount>0){run.p.hp+=amount;event(run,'mend',run.p,{amount})}
  }
  if(row.id==='A7')event(run,'poolExit',run.p,{pool:1});
  return false;
 }
 state.ticks++;terrainTick(run,dt);return false;
}
