import { R, TAU, abs, angle, at, bound, cl, cos, cyan, dist, event, gold, hypot, max, mint, pick, round, sin } from '../../../01-foundation/01-Core/src/primitives.js';
import { Lockworks } from './lockworks.js';
import { Enc } from '../../../01-foundation/01-Core/src/systems.js';
import { charge, nova, restore, shield } from '../../../02-gameplay/03-Combat/src/damage.js';

function basin(r,dt){
 const p=r.p;
 if(!r.levelState?.id&&!r.well&&r.elapsed>=r.nextWell&&r.duration-r.elapsed>11){
  const type=r.room%3===2&&r.elapsed<23?3:p.hp<p.max*.45?0:pick(r,[0,1,2]);
  const q=bound(at(p,TAU*R(r),335));
  r.well={x:cl(q.x,561),y:cl(q.y,358),type,r:82,progress:0,life:13};
  for(const v of r.props)if(v.hp>0&&dist(v,r.well)<138){
   const a=angle(v,r.well);
   r.well.x=cl(v.x+163*cos(a),604);r.well.y=cl(v.y+163*sin(a),422)
  }
  if(r.sluice&&hypot(abs(r.well.x)-Lockworks.x,r.well.y)<162){
   r.well.x=Math.sign(r.well.x)*150
  }
  r.nextWell=r.elapsed+29
 }
 const w=r.well;
 if(w){
  w.life-=dt;w.progress=Math.min(1,max(0,w.progress+dt*(dist(p,w)<w.r?1:-.38)));
  if(w.progress>=1){
   r.altars++;
   if(w.type===3){Enc.challenge(r,w);r.well=null;return}
   if(w.type===0){restore(r,round(.22*p.max));shield(r,12)}
   if(w.type===1){charge(r,100);p.cd=0}
   if(w.type===2){r.surge=15;nova(r,w,321,210,cyan,1)}
   event(r,'shrine',w,{r:149},[mint,gold,cyan][w.type]);
   r.well=null
  }else if(w.life<=0)r.well=null
 }
}

export { basin };
