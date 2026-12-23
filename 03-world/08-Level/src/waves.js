import { PI, R, TAU, angle, at, bound, dist, event, floor, max, min, pick, round, sin } from '../../../01-foundation/01-Core/src/primitives.js';
import { distant, spawn } from '../../../02-gameplay/04-EnemyAI/src/enemies.js';
import { BridgeStats } from '../../../02-gameplay/06-Balance/src/balance.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { danger } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { basin } from '../../09-Mechanism/src/basin.js';
import { Enc } from '../../../01-foundation/01-Core/src/systems.js';

import locks from '../data/bridge-waves.json' with {type:'json'};
// Static Water Steps. Each beat starts on a kill condition, never on an unseen survival timer.
// 0 hammer, 1 hound, 2 lantern. A plated hammer is a distinct, breakable variant.
function sluiceWave(r){
 const row=locks[r.wave];if(!row)return;
 const side=R(r)<.5?1:-1;
 row.forEach(([kind,x,y,plate=0],j)=>{
  const q=bound({x:x*side,y});
  if(dist(q,r.p)<214)Object.assign(q,distant(r,angle(r.p,q),315));
  const o=spawn(r,kind,q,plate===2);
  o.sluice=true;o.crown=plate===2;
  o.hp=o.max=round((o.crown?BridgeStats.boss:plate?BridgeStats.plated:BridgeStats.hp[kind])*(1+BridgeStats.difficulty*r.difficulty));
  o.shell=o.shellMax=BridgeStats.armor[plate];o.volley=0;o.r=Launcher.fit(o).hit;
  o.speed=BridgeStats.speed[kind]+r.difficulty*BridgeStats.speedStep;
  o.cd=.66+.18*j;o.spawn=.55+.09*j;o.rage=false;
  if(o.crown)o.sigilTime=999
 });
 r.wave++;r.nextWave=7.4;
 r.objective=r.wave===7?'击破炽翼裁决者':'击退闸卫';
 event(r,'gateWave',r.p,{wave:r.wave,total:locks.length})
}
function sluiceCycle(r,dt){
 r.inactive=r.enemies.length?0:r.inactive+dt;
 if(r.wave<locks.length){
  if(!r.wave?r.elapsed>.76:r.inactive>.58||r.enemies.length<2&&r.nextWave<0)sluiceWave(r)
 }else if(!r.enemies.length)r.duration=r.elapsed;
 // A bell sends a slow, clearly marked crest across the whole court. Dash through it.
 if(r.wave>=2&&r.enemies.length&&(r.disaster-=dt)<=0){
  const side=r.p.x>=0?-1:1;
  const h=danger(r,{x:side*850,y:0},'line',610,1.28,25,side>0?PI:0,1700);
  Object.assign(h,{travel:2.35,span:36,front:0,motif:'tide',life:2.35,crest:true});
  r.disaster=9.8;r.weatherTurn++;event(r,'bell',{x:0,y:0})
 }
 if(r.wave>=3&&r.wave<=6)basin(r,dt)
}
export { sluiceWave, sluiceCycle };
