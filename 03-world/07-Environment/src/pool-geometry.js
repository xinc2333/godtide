import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';

export const Buoys=[{x:-226,y:116},{x:226,y:116},{x:0,y:-163}];
export const Posts=[{x:-171,y:-88},{x:171,y:88}];
export const Valves=[{x:-230,y:152},{x:230,y:-152}];
export const Locks=[{x:-318,y:-171},{x:318,y:171}];
export const GateX=189, GateY=213, GateWidth=18, Bridge=112, Insulation=69, Channel=161;
export function bounds(state){
 if(state.pool===1)return {x:720,y:400};
 const boss=Extended.boss;
 const fraction=Math.min(1,Math.max(0,(state.phaseTicks-Math.ceil(60*boss.inner)-boss.shrinkWarning)/boss.shrinkFrames));
 return {x:610-130*fraction,y:480-90*fraction};
}
export function board(state){
 if(state.open)return {down:false,sign:1,age:0};
 const age=state.ticks%186;
 return {down:age>=90,sign:Math.floor(state.ticks/186)%2?-1:1,age};
}
export function wetSection(point){
 return Math.abs(point.x)<=Insulation||Math.abs(point.y)<=Insulation?0:Math.sign(point.x)+2*Math.sign(point.y);
}
export function gate(state){
 if(state.open)return 0;
 const age=state.ticks%150;
 return age>=117?0:GateX*(Math.floor(state.ticks/150)%2?1:-1);
}
function segmentBox(from,to,x,y,halfWidth,halfHeight){
 const dx=to.x-from.x,dy=to.y-from.y;
 if(Math.abs((to.x+from.x)/2-x)>halfWidth+Math.abs(dx)/2||Math.abs((to.y+from.y)/2-y)>halfHeight+Math.abs(dy)/2)return false;
 return Math.abs((from.x-x)*dy-(from.y-y)*dx)<=halfHeight*Math.abs(dx)+halfWidth*Math.abs(dy);
}
export function blocked(state,from,to,radius=0){
 if(state.id==='A5'){
  const wall=gate(state);
  return !!wall&&segmentBox(from,to,wall,0,GateWidth+radius,GateY+radius);
 }
 if(state.id==='B5'){
  const platform=board(state);
  if(platform.down)for(const sign of [-1,1])if(segmentBox(from,to,(Bridge+500)*sign,(Bridge+500)*platform.sign*sign,500+radius,500+radius))return true;
 }
 return false;
}
export function constrain(state,actor,from=actor){
 const edge=bounds(state),radius=actor.r;
 actor.x=Math.max(-edge.x+radius,Math.min(edge.x-radius,actor.x));
 actor.y=Math.max(-edge.y+radius,Math.min(edge.y-radius,actor.y));
 if(state.id==='A5'&&blocked(state,from,actor,radius-.01)){
  const wall=gate(state);
  actor.x=wall+(from.x<wall?-1:1)*(GateWidth+radius);
 }
 if(state.id==='B5'){
  const platform=board(state),rim=Bridge-radius;
  if(platform.down&&Math.sign(actor.x*actor.y)===platform.sign&&Math.min(Math.abs(actor.x),Math.abs(actor.y))>rim){
   if(Math.abs(actor.x)<Math.abs(actor.y))actor.x=Math.sign(actor.x)*rim;
   else actor.y=Math.sign(actor.y)*rim;
  }
 }
 if(!state.open&&(state.id==='B3'||state.id==='B2'))for(const post of state.id==='B3'?Posts:Buoys){
  const gap=radius+39,dx=actor.x-post.x,dy=actor.y-post.y,length=Math.hypot(dx,dy);
  if(length>=gap)continue;
  actor.x=post.x+(length?dx/length:1)*gap;actor.y=post.y+(length?dy/length:0)*gap;
 }
 return actor;
}
export function speedFactor(state,actor,heading){
 return state?.id==='B1'&&!state.open&&Math.abs(actor.x)<Channel&&Math.sin(heading)<-.1?Extended.terrain.current:1;
}
