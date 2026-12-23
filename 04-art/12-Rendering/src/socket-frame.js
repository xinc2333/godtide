import { Launcher } from '../../10-Character/src/launcher.js';
import { Quaternion,Vector3 } from 'three';

const camera=Launcher.camera,length=Math.hypot(...camera),depth=camera[1]/length,up=camera[2]/length;
export const projectNode=(point,actor)=>[point.x,actor.y*.68+(point.y-actor.y)*depth-point.height*up];
export function socketFrame(player,weapon,sockets){
 const tip=projectNode(sockets.blade?.tip||sockets.muzzle||sockets.ringCenter,player);
 const root=projectNode(sockets.blade?.base||sockets.grip,player);
 const chest=projectNode(sockets.hit,player);
 const edge=sockets.ringEmitter?projectNode(sockets.ringEmitter,player):tip;
 const {leftFoot,rightFoot}=sockets;
 const points=[...root,...tip,...edge,...chest,leftFoot.x,leftFoot.y*.68,rightFoot.x,rightFoot.y*.68];
 const behind=(sockets.tip.y-sockets.hit.y)*up+(sockets.tip.height-sockets.hit.height)*depth<0;
 return {points,tip,root,chest,edge,behind,sockets,weapon,scale:sockets.blade?Math.hypot(sockets.tip.x-sockets.blade.base.x,sockets.tip.y-sockets.blade.base.y,sockets.tip.height-sockets.blade.base.height)/83:0};
}
const orientation=new Quaternion(),axis=new Vector3();
export function sampleBlade(before,after,amount,out){
 orientation.slerpQuaternions(before.sockets.blade.rotation,after.sockets.blade.rotation,amount);
 axis.set(0,0,83*after.scale).applyQuaternion(orientation);
 out[0]=before.root[0]+(after.root[0]-before.root[0])*amount;
 out[1]=before.root[1]+(after.root[1]-before.root[1])*amount;
 out[2]=out[0]+axis.x;out[3]=out[1]+axis.z*depth-axis.y*up;
 return out;
}
export function targetFrame(actor,enemy,scale){
 const {weak,pivot}=actor;
 const read=node=>{
  if(!node)return null;
  const matrix=node.matrixWorld.elements;
  const point={x:enemy.x+(matrix[12]-pivot.position.x)*scale,y:enemy.y+(matrix[14]-pivot.position.z)*scale,height:(matrix[13]-pivot.position.y)*scale};
  return projectNode(point,enemy);
 };
 return {center:read(weak.target),hammer:read(weak.hammer),lamp:read(weak.lamp),wings:weak.wings?.map(read)};
}
