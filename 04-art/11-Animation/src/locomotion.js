// Rig centimetres. Travel is measured in world units and converted exactly once.
// 0 = contact, then compression, passing, extension and recovery on the swing leg.
import * as T from 'three';
const {sin,cos,PI,abs,min,max}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const angle=x=>Math.atan2(sin(x),cos(x));
const V=(...p)=>new T.Vector3(...p);
function sole(foot){
 // Actual sole support at 1/4 degree intervals, including the bevels of the toe cap.
 const pos=foot.children[0].geometry.attributes.position;
 const points=[];
 for(let i=0;i<pos.count;i++)points.push([pos.getY(i),pos.getZ(i)]);
 const rows=new Float32Array(321);
 for(let i=0;i<rows.length;i++){
  const a=(i-100)*PI/720,c=cos(a),s=sin(a);let low=-Infinity;
  for(const [y,z] of points)low=max(low,z*s-y*c);
  rows[i]=low
 }
 return pitch=>{
  const u=min(rows.length-1.001,max(0,pitch*720/PI+100)),j=Math.floor(u);
  return mix(rows[j],rows[j+1],u-j)
 }
}
export function locomotion(legs,solve){
 let weight=0,rate=0,oldDist=0,cycle=0,orient=0,wasActive=false;
 const shoes=legs.map(({foot})=>({bottom:sole(foot),point:V(),rotation:new T.Quaternion()}));
 function timing(p,same,dt,scale,walk,dash){
  const dist=p.strideDistance||0,delta=dist-oldDist,active=!!p.moving&&!dash;
  const stride=walk?104:156,run=walk?0:1;
  if(!same||delta<0){
   weight=+active;oldDist=dist;cycle=dist/stride;rate=run;wasActive=false;
   for(const f of shoes)f.anchor=f.depart=null
  }else{
   weight=approach(weight,+active,dt/(dash?.048:active?.105:.143));
   rate=approach(rate,run,dt*6);
   cycle+=min(delta/stride,.28);oldDist=dist
  }
  const blend=ease(weight),phase=cycle%1,step=phase*tau;
  // Lift the pelvis as the stance leg passes vertical. The running up pose has a short flight.
  const split=mix(.589,.407,rate);
  const spring=cos(2*(step-PI*split));
  const height=mix(72.12+.38*spring,71.7+.8*spring,rate);
  const pitch=.052+blend*(.018+.032*rate+.009*sin(2*step));
  const sway=sin(step+.15)*(2.35-.92*rate);
  const yaw=cos(step-.25)*(.127+.066*rate);
  const roll=-sin(step-.21)*(.045+.018*rate);
  const dashPulse=dash?sin(PI*clamp(p.motion?p.motion.age/p.motion.span:1-p.dashing/.158)):0;
  return {phase,step,blend,rate,height,pitch,sway,yaw,roll,split,dashPulse,stride:stride/scale,active,walk,scale}
 }
 function feet(rig,pose){
  const {p,scale,root,pelvis,dash,hit,w,shift,push,sign,settle,same,seconds,track}=pose;
  const {phase,rate,blend,stride,active,split,dashPulse}=rig;
  const inv=pelvis.quaternion.clone().invert(),travel=Math.atan2(p.vy||0,p.vx||0);
  const heading=(p.vx||p.vy)?travel:p.stride??p.a;
  const delta=angle(heading-(PI/2-root.rotation.y));
  const forward=cos(delta),across=-sin(delta);
  const half=split*.5;
  // For strafing, lead with the hip nearest the direction of travel. Do not reverse knees.
  const targetYaw=Math.atan2(across*(forward<0?-1:1),abs(forward)+.09);
  if(!same)orient=targetYaw;
  else orient+=angle(targetYaw-orient)*(1-Math.exp(-14*seconds));
  const ground=V(p.x/scale,0,p.y/scale),rootInv=root.quaternion.clone().invert();
  const last=wasActive;
  let height=pelvis.position.y;
  for(let i=0;i<2;i++){
   const s=i?1:-1,f=shoes[i],q=(phase+.5*i)%1;
   const swing=clamp((q-split)/(1-split));
   // A single Hermite recovery curve has the same backward tangent at both contacts.
   const z=stride*(half-q+ease(swing));
   const air=sin(PI*swing);
   const lift=(5.7+rate*7.7)*air*air*(1+.34*cos(PI*swing));
   const heel=1-ease(q/.064),pushOff=ease((q-split+.105)/.105);
   const toe=(.31+rate*.12)*pushOff*(1-ease((swing-.11)/.62));
   const drift=sin(PI*swing)*1.94;
   const lateral=s*(6.22+drift+2.1*abs(across))+z*across*.88;
   const gait=V(lateral,0,z*forward+s*7.6*across*across);
   const stance=!track&&hit&&w===0?shift:0;
   const turn=s*.104+(stance&&!i?.25*push*sign:0);
   let rot=dash?(i?-.17:.32+.18*dashPulse):stance&&!i?.219*push*(1-settle):0;
   let yaw=dash?s*.084:mix(turn,.46*orient+s*.062,blend);
   const hip=legs[i].thigh.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position);
   if(dash){
    f.anchor=f.depart=null;
    f.point.set(8.6*s,f.bottom(rot)+1.3+(i?2.2:3.4)*dashPulse,i?30+8*dashPulse:-32-10.5*dashPulse);
   }else{
    const offset=i?72:42,keys=track?.frame;
    const planted=!active||q<split;
    const rollLift=active?.72*heel+1.3*pushOff:0;
    const swingHeight=planted?rollLift:max(.16,min(16,lift*(1+.13*(keys?.[offset+1]??0))+1.3*(1-ease(swing/.18))+.72*ease((swing-.83)/.17)));
    const rollPitch=-.174*heel+toe-.174*ease((swing-.61)/.39)+.2*sin(tau*swing)*air;
    if(active)rot=max(-.41,min(.87,rollPitch*(.63+.37*abs(forward))*(forward<0?-1:1)+air*(keys?.[offset-3]??0)*.08));
    const goal=active?gait:V(s*(11.3+2.34*abs(stance)),0,s*11.2+stance*(i?8:-3.8));
    goal.y=f.bottom(rot)+swingHeight;
    let anchor=planted&&same&&f.anchor;
    if(anchor){
     const local=anchor.clone().sub(ground).applyQuaternion(rootInv);
     const stretched=!active&&Math.hypot(local.x-s*8.6,local.z)>15.2;
     const crossed=local.x*s<-.6-12*across*across;
     if(local.distanceTo(goal)>(active&&!last?11:21)||crossed||stretched||abs(angle(f.heading-root.rotation.y))>1.15){
      anchor=null;f.release=0;f.depart=local.clone();
      f.depart.y=0;f.depart.clampLength(0,29);f.depart.y=f.bottom(0);
     }else{goal.copy(local);goal.y=f.bottom(rot)+swingHeight;yaw=f.heading-root.rotation.y}
    }
    if(planted&&!anchor&&same&&f.depart){
     f.release+=max(0,seconds)*(active?15:9);
     if(f.release<1){goal.lerp(f.depart,1-ease(f.release));goal.y+=Math.max(.12,6.8*sin(PI*f.release))}
     else f.depart=null;
    }
    if(!planted||!same)f.depart=null;
    if(planted&&!anchor&&!f.depart){anchor=goal.clone().applyQuaternion(root.quaternion).add(ground);f.heading=yaw+root.rotation.y}
    f.anchor=anchor||null;f.point.copy(goal);
   }
   f.floor=f.bottom(rot);
   f.point.y=max(f.point.y,f.floor);
   f.rotation.setFromEuler(new T.Euler(rot,yaw,0,'YXZ'));
   f.pole=V(s*.086+sin(yaw),0,cos(yaw));
   if(track){
    f.pole.x+=.19*track.frame[i?66:36];f.pole.z=Math.max(.4,f.pole.z);
   }
   const dx=f.point.x-hip.x,dz=f.point.z-hip.z;
   const reach=Math.sqrt(max(1,64.56**2-dx*dx-dz*dz));
   if(active||f.depart)f.point.y=max(f.point.y,hip.y-reach-.24);
   const cap=f.point.y+reach-(hip.y-pelvis.position.y);
   height=min(height,cap)
  }
  pelvis.position.y=height;
  for(const [i,{thigh,shin,foot}] of legs.entries()){
   const f=shoes[i];
   if(!f.anchor)f.point.y=max(f.floor+.16,min(f.point.y,height-18));
   const ankle=f.point.clone().sub(pelvis.position).applyQuaternion(inv);
   solve(thigh,shin,ankle,f.pole.applyQuaternion(inv),33,32);
   foot.quaternion.copy(shin.quaternion).invert().multiply(thigh.quaternion.clone().invert()).multiply(inv).multiply(f.rotation)
  }
  wasActive=active
 }
 return {timing,feet}
}
function approach(a,b,d){return a<b?Math.min(b,a+d):Math.max(b,a-d)}
