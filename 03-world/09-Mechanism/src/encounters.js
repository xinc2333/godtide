import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { contact } from '../../../02-gameplay/03-Combat/src/contact.js';
import { divert } from './pool-mechanisms.js';

const Encounters=function Encounters(tools){
'use strict';
const {R,at,dist,angle,say,bound,spawn,distant,shoot,danger,charge,shield,nova,chain,event,draw,shatter}=tools;
const {cos,sin,floor,min,max,abs,PI,round}=Math,TAU=PI*2;
const cold='#80ddff',red='#ff6536',mint='#70ffd1',gold='#ffce78';
const colors=[cold],radii=[254];
function layout(r){
 r.props=[];r.vow=null;r.prize=false;r.vows??=0;r.smashed??=0;
 const type=0;
 // Local RNG is isolated so extra scenery won't change a saved card draw.
 let seed=(r.seed^Math.imul(23493,r.room))>>>0;
 const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 roll();
 const grid=[[-421,-234],[421,245]];
 const f=roll()>.5?-1:1;
 for(const [x,y] of grid){
  const health=87;
  r.props.push({x:x*f+round(roll()*41-20),y:y+round(roll()*47-23),r:47,hp:health,max:health,flash:0,type})
 }
}
function crush(r,q,n){
 if(!q||q.hp<=0)return;
 q.hp=max(0,q.hp-n);q.flash=.119;
 if(q.hp>0){event(r,'chip',q,{r:43},colors[q.type]);return}
 if(q.latch){divert(r,q);return}
 const j=q.type,rad=radii[j];r.smashed++;
 event(r,'rupture',q,{kind:j,r:rad},colors[j]);
 if(j===0){
  if(r.sluice)for(const o of r.enemies)if(o.shell&&dist(o,q)<=rad+o.r)shatter(r,o,1,true,r.fight?contact(o,q):null);
  nova(r,q,rad,112,cold,0,1.93);
  if(dist(r.p,q)<rad+52)shield(r,12)
 }
}
function smash(r,where,n){
 for(const prop of r.props)if(prop.hp>0&&where(prop))crush(r,prop,n)
}
function impact(r,s,dt){
 if(!s.hostile&&!['bolt','wave'].includes(s.kind))return false;
 const q=r.props.find(v=>v.hp>0&&Launcher.touches(s,v));
 if(!q)return false;
 if(!s.hostile){
  const idx=-r.props.indexOf(q)-1;
  if(s.passed?.includes(idx))return false;
  (s.passed??=[]).push(idx);
  crush(r,q,round(2.3*s.amount));return false
 }
 crush(r,q,35);return true
}
function moveAround(r,dt){
 if(!r.props.length)return;
 const p=r.p;
 for(const q of r.props){
  if(q.hp<=0)continue;
  q.flash=max(0,q.flash-dt);
  let d=dist(q,p),limit=p.r+q.r;
  if(d<limit){
   if(p.dashing>0){crush(r,q,999);continue}
   const a=angle(q,p);p.x=q.x+cos(a)*limit;p.y=q.y+sin(a)*limit;bound(p)
  }
  for(const u of r.enemies){
   if(u.dead||u.spawn>0||u.boss||u.seal)continue;
   const l=dist(q,u),rad=u.r+q.r;
   if(l>=rad)continue;
   if(u.rush>0){crush(r,q,999);break}
   const a=angle(q,u);
   let k=sin(angle(q,p)-a),slip=abs(k)<.002?(u.id%2?1:-1):Math.sign(k);
   const turn=a+(u.moving?slip*dt*1.58:0);
   u.x=q.x+cos(turn)*rad;u.y=q.y+sin(turn)*rad;bound(u)
  }
 }
}
function challenge(r,w){
 const n=5+r.zone*2;
 r.vow={need:n,start:r.kills,left:18,summons:0,next:.1};
 event(r,'vow',w,{r:162},gold)
}
function contract(r,dt){
 const v=r.vow;if(!v)return;
 v.left-=dt;
 if(r.kills-v.start>=v.need){
  r.vow=null;r.vows++;r.prize=true;
  if(r.vows===1){r.core++;r.meta.core++;event(r,'coreGranted',r.p,{reason:'vow'})}
  r.p.inv=max(r.p.inv,1);
  event(r,'level',r.p);draw(r);return
 }
 if(v.left<=0){
  r.vow=null;event(r,'vowFailed',r.p);return
 }
 if((v.next-=dt)<=0&&v.summons<3&&r.enemies.length<16){
  v.next=4.55;
  const a=R(r)*TAU;
  for(let j=0;j<3+r.zone;j++){
   const k=[0,1,2][j%3];
   spawn(r,k,distant(r,a+j*1.57,355+R(r)*186),j===0&&v.summons===1)
  }
  v.summons++
 }
}
return {layout,crush,smash,impact,moveAround,challenge,contract}
};

export { Encounters };
