import stream from '../data/motion.bin';
import {bladeMotion} from './greatsword.js';
import * as T from 'three';
const {max,min,sin,cos,PI}=Math;
const limit=(value,range=1)=>max(-range,min(range,value));
const clamp=value=>min(1,max(0,value));
const ease=value=>{const t=clamp(value);return t*t*(3-2*t)};
const stride=75;
const raw=Uint8Array.from(atob(stream),char=>char.charCodeAt(0));
const header=new DataView(raw.buffer);
export const library=[];
for(let offset=0;offset<raw.byteLength;){
 const count=header.getUint16(offset,true),duration=header.getUint16(offset+2,true)/1000;
 library.push({id:library.length+1,count,duration,keys:new Int16Array(raw.buffer,offset+4,stride*count)});
 offset+=4+stride*count*2;
}
export function phases(id,contact){
 const touch=contact>0?max(.085,min(.86,contact)):id<19?.43:id>=73?.62:.34;
 const load=touch*.46,hold=touch+(1-touch)*.068,follow=touch+(1-touch)*.47;
 return [0,load,touch,hold,follow,1];
}
const landmarks={19:.59,20:.49,21:.39,23:.41,24:.39,25:.56,26:.39,27:.47,28:.32,29:.38,30:.47,31:.61,32:.72,33:.37,34:.7,35:.49,36:.4,74:.51,98:.64};
export function sample(motion,gait){
 const {id,age,span,contact,loop}=motion,clip=library[id-1];
 const time=loop?(gait??(age/span)%1):clamp(age/span);
 const edges=phases(id,contact/span);
 let section=0;
 while(section<4&&time>=edges[section+1])section++;
 const progress=clamp((time-edges[section])/(edges[section+1]-edges[section]));
 const peak=landmarks[id]??.47;
 const keys=[0,.52*peak,peak,peak,peak+.51*(1-peak),1];
 const enemy=id>=73&&!loop&&contact>0;
 const snapFrames=id===80||id===81||id===82?2:id>=98?4:3;
 const snap=enemy?clamp(1-(contact-age)/snapFrames):0;
 const travel=section===1?(enemy?.29*progress*progress+.71*snap*snap:progress*progress):section===3?1-(1-progress)**2:ease(progress);
 const source=loop?time:keys[section]+travel*(keys[section+1]-keys[section]);
 const position=source*(clip.count-1),first=min(clip.count-2,Math.floor(position)),fraction=position-first;
 const frame=new Float32Array(stride);
 for(let offset=0;offset<stride;offset++){
  const index=first*stride+offset;
  frame[offset]=((1-fraction)*clip.keys[index]+fraction*clip.keys[index+stride])*.0001;
 }
 const force=section===0?ease(progress)*.47:section===1?.47+.53*travel:section===2?1:section===3?1-.27*travel:.73*(1-travel);
 return {frame,id,section,source,force,loop,time,blade:bladeMotion(id,age,span,contact),phase:section===0?-1:section===1?travel-1:section===2?0:section===3?travel:1,settle:section===4?travel:0};
}
export function spine(pose,pelvis,body,face,loc,aim,dash,bankSide){
 if(dash){
  const pulse=loc.dashPulse;
  pelvis.position.set(0,66-2.6*pulse,3.2);pelvis.rotation.set(.018,0,0,'YXZ');
  body.rotation.set(.23+.08*pulse,-.19,pose?.id===13?.19:.08,'YXZ');
  face.rotation.set(-.18-body.rotation.x,.19,-body.rotation.z,'YXZ');return;
 }
 const {frame:keys,id,loop,force}=pose;
 const {blend:move}=loc;
 if(move||id<=10||loop||id>=37&&id<=39){
  const pulse=sin(PI*pose.time),start=id===8?pulse:0,brake=id===9?pulse:0,bank=id===10?pulse*bankSide:0;
  const twist=loc.yaw*1.24*move+.12*start-.14*brake+.19*bank;
  const rest=72.25+.22*sin(2*PI*pose.time);
  pelvis.position.set(loc.sway*move+bank*2.2,
   rest+(loc.height-rest)*move-1.55*start-1.85*brake-1.5*Math.abs(bank),1.6*start-1.8*brake);
  pelvis.rotation.set(.012*move,twist,loc.roll*.82*move,'YXZ');
  body.rotation.set(loc.pitch+.019*start-.012*brake,
   aim*.64-twist*1.66,bank*.14-loc.roll*1.26*move,'YXZ');
  face.rotation.set(-.18-body.rotation.x,aim*.36+.66*twist,-.67*body.rotation.z,'YXZ');
 }else{
  const lean=limit(keys[9]*.48+keys[6]*.22,.46);
  const turn=limit(keys[10]*.32+keys[7]*.15,.58);
  const leanSide=limit(keys[11]*.36,.27);
  pelvis.position.set(limit(keys[0]*33,4.4),69+limit(keys[1]*24,11)-4*force,limit(keys[2]*17,4));
  pelvis.rotation.set(limit(keys[3]*.13,.1),limit(keys[4]*.28,.31),limit(keys[5]*.33,.14),'YXZ');
  body.rotation.set(.07+lean,turn-pelvis.rotation.y*.44,leanSide,'YXZ');
  face.rotation.set(-.28-lean*.88+limit(keys[12]*.12,.12),-.76*turn+limit(keys[13]*.12,.19),-.5*leanSide+limit(keys[14]*.13,.16),'YXZ');
 }
 if(loop&&id>=19)pelvis.position.y-=1.5*(1-move);
 if(pose.blade){
  const {hip,chest,lean,drop,shift,weight}=pose.blade;
  const blend=(from,to)=>from+(to-from)*weight;
  if(!loop)pelvis.position.y+=(68-drop-pelvis.position.y)*weight*(1-move);
  pelvis.position.z=blend(pelvis.position.z,shift);
  pelvis.rotation.y=blend(pelvis.rotation.y,hip);
  body.rotation.set(blend(body.rotation.x,loop?.12:lean+(.12-lean)*move),blend(body.rotation.y,chest),blend(body.rotation.z,-hip*.3),'YXZ');
  face.rotation.set(-.21-.7*body.rotation.x,-.77*(body.rotation.y+pelvis.rotation.y),-.61*body.rotation.z,'YXZ');
 }else if(id===40){
  body.rotation.set(.115,-.27,.06,'YXZ');face.rotation.set(-.295,.27,-.06,'YXZ');
 }else if(id>=55&&id<=72&&id!==58){
  pelvis.rotation.y+=.36*pose.phase*(1-pose.settle);
  body.rotation.y+=.53*pose.phase*(1-pose.settle);body.rotation.x+=.23*force*(1-move);
  face.rotation.y=-.7*(body.rotation.y+pelvis.rotation.y);
 }
}
export function poseGear(pose,weapon,index,hips,gun){
 const {frame:keys,id,force,phase,settle,loop}=pose;
 const across=keys[27],height=keys[28],reach=keys[29];
 const combat=id>=19&&!loop;
 if(index===0){
  const home=[-7+limit(across*8,9),13+limit(height*12,12),26+reach*3,limit(-.24-.47*height,.49),-.86+.25*across,-.29+keys[24]*.18];
  const blade=pose.blade;
  const [x,y,z,pitch,yaw,roll]=blade?home.map((value,index)=>value+blade.weight*(blade.key[index]-value)):home;
  weapon.position.set(x,hips+y,z);
  weapon.rotation.set(pitch,yaw,roll,'YXZ');
 }else if(index===1){
  const ready=id===40||id===41||id===42?1:combat?force:0;
  weapon.position.set(...gun.firingGrip);
  weapon.position.x+=(-6+across*6)*(1-ready);
  weapon.position.y+=(hips-69+height*8)*(1-ready);
  weapon.position.z+=(reach*4+5)*(1-ready);
  weapon.rotation.set((-.19-.48*height)*(1-ready),(keys[10]*.31-.2)*(1-ready),.29*keys[11]*(1-ready),'YXZ');
  if(id===40){weapon.position.set(-4,hips+23,19);weapon.rotation.set(-.06,0,-.09,'YXZ')}
 }else{
  const travel=loop?0:force;
  weapon.position.set(-30+across*9+travel*17,hips+34+height*16+travel*10,29+14*reach+travel*16);
  const sweep=travel*phase;
  const arc=travel*sin(PI*(phase+1)*.5);
  weapon.position.x+=sweep*25;weapon.position.y+=11*travel*(1-phase)-4*arc;
  weapon.position.z+=4*arc;
  weapon.rotation.set(.53+keys[25]*.34,keys[10]*.69+sweep*1.31,keys[24]*.46+pose.source*PI*2,'YXZ');
 }
}
export function sockets(pose,actor,scale,weapon,index,gun,same){
 const coord=vector=>({x:actor.x+vector.x*scale,y:actor.y+vector.z*scale,height:vector.y*scale});
 const world=(...args)=>coord(weapon.localToWorld(new T.Vector3(...args)));
 const tip=index===1?world(...gun.tip):world(0,0,index===0?95:0);
 const feet=pose.legs.map(({foot})=>{
  const vertices=foot.children[0].geometry.attributes.position,matrix=foot.matrixWorld.elements;
  let height=Infinity,support=0;
  for(let vertex=0;vertex<vertices.count;vertex++){
   const value=matrix[1]*vertices.getX(vertex)+matrix[5]*vertices.getY(vertex)+matrix[9]*vertices.getZ(vertex)+matrix[13];
   if(value<height){height=value;support=vertex}
  }
  const sole=coord(new T.Vector3().fromBufferAttribute(vertices,support).applyMatrix4(foot.matrixWorld));
  sole.grounded=height<.025;if(sole.grounded)sole.height=0;
  return sole;
 });
 const hands=pose.arms.map(arm=>coord(arm.hand.getWorldPosition(new T.Vector3())));
 const grip=index===0?world(0,0,.36):index===1?world(0,-9.24,0):hands[0];
 const normal=actor.hurtAngle??actor.a+PI;
 const previousTip=same&&pose.sockets?.tip||tip;
 const blade=index===0?{base:world(0,0,12),tip,previousTip,rotation:weapon.getWorldQuaternion(new T.Quaternion())}:null;
 return {id:actor.motion?.id,grip,hands,tip,previousTip,feet,leftFoot:feet[0],rightFoot:feet[1],blade,
  muzzle:index===1?tip:null,ringCenter:index===2?tip:null,ringEmitter:index===2?world(0,0,10):null,
  hit:coord(pose.body.localToWorld(new T.Vector3(0,20,0))),normal:{x:-cos(normal),y:-sin(normal),height:0}};
}
