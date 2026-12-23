import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { bounds, board, gate, Bridge, GateWidth, GateY, Buoys, Posts } from '../../../03-world/07-Environment/src/pool-geometry.js';

export function slideMove(from,delta,radius,state,props,dashing){
 const edge=bounds(state),normals=[];
 const width=edge.x-radius,height=edge.y-radius;
 let posX=from.x,posY=from.y,dx=delta.x,dy=delta.y;
 let hit;
 function consider(time,nx,ny){
  if(time< -1e-7||time>1||hit&&time>=hit.time||dx*nx+dy*ny>=-1e-8)return;
  hit={time:Math.max(0,time),x:nx,y:ny};
 }
 function box(left,right,top,bottom){
  if(dx){
   const time=((dx>0?left:right)-posX)/dx;
   const cross=posY+time*dy;
   if(cross>=top&&cross<=bottom)consider(time,-Math.sign(dx),0);
  }
  if(dy){
   const time=((dy>0?top:bottom)-posY)/dy;
   const cross=posX+time*dx;
   if(cross>=left&&cross<=right)consider(time,0,-Math.sign(dy));
  }
 }
 function circle(center,gap){
  const offsetX=posX-center.x,offsetY=posY-center.y;
  const speed2=dx*dx+dy*dy,dot=offsetX*dx+offsetY*dy;
  if(dot>=0)return;
  const offset=offsetX*offsetX+offsetY*offsetY-gap*gap;
  const root=dot*dot-speed2*offset;
  if(root<0)return;
  const time=offset<=0?0:(-dot-Math.sqrt(root))/speed2;
  if(time>1)return;
  const length=Math.hypot(offsetX+time*dx,offsetY+time*dy);
  if(length>1e-8)consider(time,(offsetX+time*dx)/length,(offsetY+time*dy)/length);
 }
 for(let pass=0;pass<3&&dx*dx+dy*dy>1e-10;pass++){
  hit=null;
  if(dx)consider((Math.sign(dx)*width-posX)/dx,-Math.sign(dx),0);
  if(dy)consider((Math.sign(dy)*height-posY)/dy,0,-Math.sign(dy));
  if(state.id==='A5'){
   const wall=gate(state);
   if(wall)box(wall-GateWidth-radius,wall+GateWidth+radius,-GateY-radius,GateY+radius);
  }else if(state.id==='B5'){
   const platform=board(state),rim=Bridge-radius;
   if(platform.down)for(const side of [-1,1]){
    const other=side*platform.sign;
    box(side>0?rim:-Infinity,side>0?Infinity:-rim,other>0?rim:-Infinity,other>0?Infinity:-rim);
   }
  }else if(state.id==='B2'||state.id==='B3'){
   for(const obstacle of state.id==='B2'?Buoys:Posts)circle(obstacle,radius+39);
  }
  if(!dashing)for(const prop of props)if(prop.hp>0)circle(prop,radius+prop.r);
  if(!hit){posX+=dx;posY+=dy;break}
  const inward=dx*hit.x+dy*hit.y;
  const margin=Math.min(.02,hit.time*-inward);
  posX+=dx*hit.time+margin*hit.x;posY+=dy*hit.time+margin*hit.y;
  dx=(dx-inward*hit.x)*(1-hit.time);dy=(dy-inward*hit.y)*(1-hit.time);
  normals.push(hit);
 }
 return {x:posX,y:posY,normals};
}

export function contact(target,source,shot,previous){
 const start=shot?.breech?{x:shot.breech[0],y:shot.breech[1]}:previous||source;
 const dx=(shot||target).x-start.x,dy=(shot||target).y-start.y;
 const sx=start.x-target.x,sy=start.y-target.y;
 const length2=dx*dx+dy*dy,radius=target.r+(shot?.r||0);
 const along=sx*dx+sy*dy,offset=sx*sx+sy*sy-radius*radius;
 const root=along*along-length2*offset;
 const time=offset<=0?0:length2&&root>=0?Math.min(1,Math.max(0,(-along-Math.sqrt(root))/length2)):1;
 const angle=shot?Math.atan2(shot.vy,shot.vx):length2?Math.atan2(dy,dx):source.a??0;
 const rx=sx+time*dx,ry=sy+time*dy,length=Math.hypot(rx,ry);
 const nx=length>1e-6?rx/length:-Math.cos(angle),ny=length>1e-6?ry/length:-Math.sin(angle);
 const lift=target.kind==null?null:Launcher.fit(target).strike*(target.sluice?1:.72);
 return {x:target.x+nx*target.r,y:target.y+ny*target.r,lift,nx,ny,angle,time};
}
