// Feet in cast-local space (+Z forward). Gearbox speed is tied to actual travel.
// The stance leg moves backwards at travel speed. The lifted leg returns on a
// cubic arc. Walk direction can be independent of aim for the lantern carrier.
import * as T from 'three';
const {sin,cos,PI,max,min}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z),down=V(0,-1,0);
export function contact(o,side,offset=0){
 const step=o.step??(o.moving?1:0),hold=o.kind===1?.43:.59;
 const phase=((o.gait||0)+(side<0?.5:0)+offset)%1;
 const u=max(0,(phase-hold)/(1-hold)),returning=u*u*(3-2*u);
 const along=hold*.5-min(phase,hold)+hold*returning;
 const angle=(o.travel??o.a)-o.a;
 const travel=step*along*o.stride;
 const keys=o.track?.frame;
 const arc=keys?1+.27*keys[side<0?43:73]:1;
 const lift=o.kind===1?1.28:o.crown?1.12:o.kind===2?.92:1.18;
 const pitch=sin(u*PI);
 return {up:step*pitch*pitch*arc*lift*(1+.22*cos(u*PI)),dx:-travel*sin(angle),dz:travel*cos(angle)}
}
export function plantMachine(o,foot,to){
 if(!o.track||o.fall||o.air){foot.userData.anchor=null;return to}
 const record=foot.userData,scale=o.fit.scale;
 const origin=V(o.x/scale,0,o.y/scale),basis=foot.parent.quaternion;
 let anchor=record.anchor;
 if(record.owner!==o.owner){record.owner=o.owner;record.anchor=anchor=null;record.returnAt=0}
 if(to.y>record.plane+.016){record.anchor=null;to.y=max(to.y,record.plane+.1);return to}
 if(anchor){
  const local=anchor.clone().sub(origin).applyQuaternion(basis.clone().invert());
  if(local.distanceTo(to)<o.stride*.4)return to.copy(local);
  record.returnAt=o.clock+.095;record.anchor=null;
 }
 if(record.returnAt>o.clock){to.y+=max(.15,3.8*sin(PI*(record.returnAt-o.clock)/.095));return to}
 to.y=record.plane;
 record.anchor=to.clone().applyQuaternion(basis).add(origin);
 return to;
}
// A piston can extend when a foot reaches the end of its stroke. Never stretch
// the flange, the boot or the ankle pin. The knee bends toward its normal pole.
export function link(shaft,bar,to){
 const length=max(.001,to.length());
 shaft.quaternion.setFromUnitVectors(down,to.multiplyScalar(1/length));
 bar.scale.y=length;
}
export function linkage(upper,lower,shoe,hip,to,bend,bias=0){
 const d=to.clone().sub(hip),len=max(.001,d.length());
 const pole=V(bias,0,bend);
 pole.addScaledVector(d,-pole.dot(d)/(len*len)).normalize();
 const h=Math.sqrt(max(1,upper.length**2-.25*len*len));
 const middle=hip.clone().addScaledVector(d,.5).addScaledVector(pole,h);
 upper.node.position.copy(hip);lower.node.position.copy(middle);
 link(upper.node,upper.bar,middle.clone().sub(hip));
 link(lower.node,lower.bar,to.clone().sub(middle));
 shoe.position.copy(to)
}
export function mounting(body,x,y,z){
 return V(x,y,z).applyQuaternion(body.quaternion).add(body.position)
}
export function limb(parent,joint,box,band,side,light=false,quad=false,tone={}){
 const size=quad?3.55:light?4.21:7.2,{plate:steel=0x546378,ink:black=0x151c29,hull:gun=0x2c384a,mark:stripe=0xe6a512}=tone;
 const build=(lower)=>{
  const node=joint(parent),bar=joint(node);
  // Unit-height parts telescope between the two rigid pivot blocks.
  band(bar,black,-.50,size*.73,size*.75,1.04,1);
  band(bar,steel,-.62,size*.79,size*.81,.34,1);
  band(bar,gun,-.24,size*.96,size*.86,.55,1);
  if(lower){
   box(bar,gun,0,-.55,.11*size,size*1.86,.65,size*1.88);
   box(bar,steel,0,-.56,size*1.06,size*1.44,.64,.18*size);
   box(bar,black,0,-.48,size*1.2,size*.79,.44,.2*size);
   box(bar,stripe,0,-.48,size*1.32,size*.32,.29,.12*size);
   for(const sign of [-1,1]){
    const hub=joint(node,sign*size*.69,0,0);hub.rotation.z=-sign*Math.PI*.5;
    band(hub,black,0,size*.87,size*.87,size*.57,1);
    band(hub,steel,size*.31,size*.63,size*.66,.25*size,1);
    band(hub,gun,size*.45,size*.37,size*.48,.19*size,1)
   }
  }
  return {node,bar,length:quad?11.9:light?20.8:16.85}
 };
 const upper=build(false),lower=build(true),shoe=joint(parent);
 return {upper,lower,shoe,side}
}
