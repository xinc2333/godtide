// Articulated sluice machines. Frames share the courier's light direction and ink pass.
import {contact,limb,linkage,mounting,plantMachine} from '../../11-Animation/src/stance.js';
import {sample} from '../../11-Animation/src/retarget.js';
import {performer,hammerBook,hammerRest,doorBook,doorRest,houndBook,houndRest,lampBook,lampRest} from '../../11-Animation/src/acts.js';
import {foes} from './costume.js';
export function foundry({seraph,dress,T,joint,part,profile,spike,box,oval,band,tube,merge}){
 const {sin,cos,PI,max,min,abs}=Math;
 let ink,black,copper,brass,cyan,metal,shell,mark,orange,fire,bright,glass,flare;
 const wear=name=>{({ink,hull:black,plate:copper,trim:brass,panel:cyan,bone:metal,shell,mark,lamp:orange,glow:fire,core:bright,glass,flare}=foes[name]);return '@'+name};
 // Eight-sided plates with a distinct leading bevel, merged into the driving joint.
 function plate(g,c,x,y,z,w,h,d,b=1){
  const a=w/2,q=h/2,z0=d/2,r=min(b,a*.7,q*.7,z0*.85);
  const shape=new T.Shape();
  shape.moveTo(-a+r,-q);
  for(const [u,v] of [[a-r,-q],[a,-q+r],[a,q-r],[a-r,q],[-a+r,q],[-a,q-r],[-a,-q+r]])shape.lineTo(u,v);
  shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:d-1.12*r,bevelEnabled:true,bevelSegments:1,bevelThickness:.56*r,bevelSize:.25*r});
  return part(g,c,geometry,x,y,z-z0+.56*r)
 }
 function piston(g,x,y,z,r,axis=0){
  const hub=joint(g,x,y,z);hub.rotation.z=axis;
  band(hub,ink,0,r,r,r*.87,1);band(hub,copper,.31*r,r*.87,r,.36*r,1);
  band(hub,brass,r*.5,r*.71,r*.82,r*.24,1);band(hub,ink,r*.65,r*.49,r*.49,r*.19,1);
  band(hub,mark,r*.76,r*.36,r*.36,r*.14,1);
  return hub
 }
 function vent(g,x,y,z,r,small=false,tint=orange,hot=fire){
  const cap=joint(g,x,y,z);
  band(cap,ink,0,r,r,1.22*r,1);
  for(let i=0;i<10;i++){
   const a=i*PI*.2,strip=joint(cap,sin(a)*r,0,cos(a)*r);
   strip.rotation.y=a;
   box(strip,tint,0,0,0,r*.34,r*1.02,.9);
   box(strip,hot,0,-r*.12,.54,r*.19,r*.75,.46)
  }
  for(const s of [-1,1])band(cap,s===1?brass:copper,s*r*.6,r*(s===1?1.15:1.25),r*1.18,r*.32,1);
  if(!small){band(cap,black,r*.98,r*.52,r*1.2,.55*r,1);piston(cap,0,r*1.23,0,r*.68)}
  return cap
 }
 function emblem(g,y,z,r){
  const badge=joint(g,0,y,z);
  for(let i=-2;i<=2;i++){
   const a=i*.57;spike(badge,mark,[sin(a)*r*.55,cos(a)*r*.55,0],[sin(a)*r*1.43,cos(a)*r*1.43,-.85],r*.21,.36)
  }
  for(const [c,d] of [[ink,.72],[brass,.55],[orange,.41],[bright,.22]]){
   oval(badge,c,0,0,(.72-d)*4,d*r,d*r,1.72)
  }
 }
 // ---- posing ------------------------------------------------------------------------------
 const V=(x,y,z)=>new T.Vector3(x,y,z),basis=new T.Matrix4(),inverse=new T.Matrix4(),turn=new T.Quaternion();
 const perform={hammer:performer(hammerBook),door:performer(doorBook),hound:performer(houndBook),lamp:performer(lampBook)};
 const stand=(rest,change)=>Float32Array.from(Object.keys(rest),name=>rest[name]+(change[name]||0));
 function aim(q,x,dir){const y=dir.clone().negate();return q.setFromRotationMatrix(basis.makeBasis(x,y,V(0,0,0).crossVectors(x,y)))}
 // Bends an arm of two lengths until the wrist sits on a point of the chest frame.
 function bend(arm,fore,to,pole,a,b){
  const d=to.clone().sub(arm.position),l=max(abs(a-b)+.5,min(a+b-.02,d.length()));d.normalize();
  const c=(l*l+a*a-b*b)/(2*l),h=Math.sqrt(max(0,a*a-c*c));
  pole.addScaledVector(d,-pole.dot(d)).normalize();
  const hinge=V(0,0,0).crossVectors(d,pole),elbow=d.clone().multiplyScalar(c).addScaledVector(pole,h),wrist=d.multiplyScalar(l).sub(elbow).divideScalar(b);
  aim(arm.quaternion,hinge,elbow.divideScalar(a));
  fore.quaternion.copy(arm.quaternion).invert().multiply(aim(turn,hinge,wrist))
 }
 // A shaft along local X. Its striking side, local Z, faces down in a chop and sideways in a sweep.
 function shaft(q,yaw,el,face){
  const x=V(cos(el)*sin(yaw),sin(el),cos(el)*cos(yaw)),a=face*PI*.5;
  const z=V(sin(el)*sin(yaw),-cos(el),sin(el)*cos(yaw)).multiplyScalar(cos(a)).add(V(cos(yaw),0,-sin(yaw)).multiplyScalar(sin(a)));
  return q.setFromRotationMatrix(basis.makeBasis(x,V(0,0,0).crossVectors(z,x),z))
 }
 // Place a child of the torso at a point and heading of the root frame.
 function hold(torso,node,x,y,z,q){
  torso.updateMatrix();inverse.copy(torso.matrix).invert();
  node.position.set(x,y,z).applyMatrix4(inverse);
  node.quaternion.copy(torso.quaternion).invert().multiply(q)
 }
 const q0=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ');
 // The blow travels up the body: hips give, the chest turns away, the head follows late.
 function jolted(torso,head,o,k=1){
  const {power,ahead,side}=o.jolt;
  torso.position.x+=side*power*10*k;torso.position.z+=ahead*power*10*k;torso.position.y-=abs(power)*3*k;
  torso.rotation.x+=ahead*power*.52*k;torso.rotation.z-=side*power*.52*k+(o.open>0?.07:0)*k;
  head.rotation.x-=ahead*power*.6*k;head.rotation.z+=side*power*.5*k
 }
 // How far a boot must rise so that neither its toe nor its heel cuts the deck when it tips.
 const tilted=({userData:{toe,heel}},a)=>sin(abs(a))*(a>0?toe:heel);
 function walk(o,torso,legs,p,{hip,spread,up,stagger=0,depth=0,bias=.2}){
  for(const {side:s,upper,lower,shoe} of legs){
   const stride=contact(o,s),raise=p.up[s>0?0:1],toe=.5*stride.up;
   const to=V(s*spread+stride.dx,shoe.userData.plane+up*stride.up+raise*8+tilted(shoe,toe),s*stagger+stride.dz+p.v[s>0?p.at.lf:p.at.rf]);
   linkage(upper,lower,shoe,mounting(torso,s*hip,-2,depth),plantMachine(o,shoe,to),1,s*bias);
   shoe.rotation.set(toe,.13*s,0)
  }
 }
 // The riveter and the gate warden. One boiler body: the riveter carries a tool drum, a stack and
 // one great shoulder plate; the warden wears horns, a tabard, twin stacks and full armour.
 function guard(root,weak,name){
  const skin=wear(name),rig=foes[name].edge,lord=name==='warden';
  const chest=joint(root,0,41.5,0),armor=joint(chest),arms=[],legs=[];
  chest.rotation.order='YXZ';
  band(chest,ink,4,13,12,15,1);
  profile(chest,black,[[4,13,12],[10,17,16],[28,20,16],[34,16,13],[36,10,9]],12);
  for(const y of [8,28,34])band(chest,y===34?brass:copper,y,y===34?16:18,y===34?16:18,2.5,.91);
  profile(armor,cyan,[[9,18,16],[12,19,17],[27,21,18],[30,19,16]],12);
  emblem(armor,16,17.6,9);emblem(chest,15,15,7.2);
  weak.target=joint(chest,0,18,16);
  const helm=vent(chest,0,39,3,8.65);
  weak.top=joint(helm,0,16,0);
  dress(chest,'guardChest'+skin);dress(helm,'guardHelm'+skin);dress(armor,'guardArmor'+skin);
  // Raised cuirass and narrow waist between the shoulder yoke and the hip sockets.
  band(chest,black,0,12.1,13,10,.88);
  for(const s of [-1,1]){
   const flange=joint(chest,11.5*s,.5,1.4);
   flange.rotation.z=.19*s;
   profile(flange,copper,[[-7,3.3,7],[-5,5,9],[2,5,9],[5,3,6]],8);
   box(flange,brass,0,-3,9.2,5.8,1.13,.76);
   box(chest,ink,s*9.3,24,14.4,6.66,7.62,2.36).rotation.z=.36*s;
   tube(armor,brass,[[s*17,26,10],[s*13,29,15],[s*6,29,17],[s*2,27,18]],1.37);
   tube(armor,mark,[[s*17,23,11],[s*13,26,15],[s*6,26,17],[s*2,24,18]],.72);
   for(let j=0;j<3;j++)box(flange,ink,0,-.5+j*1.47,9.17,5,.68,1.4)
  }
  // An open furnace aperture reads even from the top-down game camera.
  box(helm,ink,0,0,8.3,14,7,2.7);
  for(let i=-1;i<=1;i++){
   box(helm,orange,i*4.21,0,9.85,2.95,6,.6);
   box(helm,bright,i*4.21,-.51,10.24,1.32,4.28,.44)
  }
  for(const s of [-1,1]){
   box(chest,brass,s*6.4,18,-16.1,5,21,2.27);
   box(chest,ink,s*6.4,18,-17.41,2.14,16,1);
   for(let i=0;i<3;i++)box(chest,orange,s*6.4,13+i*4.2,-18.1,2.51,2.32,.75)
  }
  const tabard=[];
  if(lord){
   // Horns sweep out and up from the lamp cage: the one outline no other machine has.
   for(const s of [-1,1]){
    spike(helm,metal,[s*7,5,1],[s*19,11,-2],4.2);spike(helm,mark,[s*16,8.5,-1],[s*25,29,-7],3.5);
    spike(helm,mark,[s*5,10,4],[s*9,25,-1],2.2);
    band(helm,ink,8.6,9.6,9.9,2.2,1);
    // Twin stacks with a banked fire at the lip
    const stack=joint(chest,s*11,30,-17);stack.rotation.set(-.24,0,-.13*s);
    band(stack,ink,4,5.4,6,22,1);band(stack,copper,8,4.5,4.9,30,1);
    for(const y of [-2,8,18])band(stack,mark,y,5.8,5.8,2.2,1);
    band(stack,ink,24.5,6.2,5,4,1);band(stack,orange,26.2,4.4,4.4,1.6,1);band(stack,bright,26.9,2.6,2.6,.9,1);
    for(let i=0;i<2;i++)spike(chest,i?copper:mark,[s*(20+i*3),35-i*5,-4],[s*(33+i*4),50-i*11,-9],4.6-i*.8,.7);
   }
   plate(helm,mark,0,12,6.4,3.2,17,2.6,1).rotation.x=-.24;
   // A long tabard of plates hangs from the belt, front and back.
   for(const [z,w,h,a] of [[13.5,13,25,.05],[-13.5,19,29,-.05]]){
    const flap=joint(chest,0,-1,z);tabard.push({flap,z,a});
    plate(flap,ink,0,-h*.5,0,w+2,h+1.6,1.6,2);plate(flap,copper,0,-h*.5,Math.sign(z)*.9,w,h-1,1.4,2.4);
    plate(flap,mark,0,-h*.5,Math.sign(z)*1.9,2.4,h-6,.8,.4);
    for(const s of [-1,1])plate(flap,mark,s*(w*.5-1.4),-h*.5,Math.sign(z)*1.8,.9,h-5,.6,.25);
    plate(flap,orange,0,-h+5,Math.sign(z)*2.2,3.6,3.6,.8,1)
   }
  }else{
   // The riveter works half armoured: one hazard-striped shoulder, a tool drum and a smoke stack.
   const pad=joint(chest,-22.5,29.5,0);pad.rotation.z=.24;
   plate(pad,ink,-1,2.4,0,21,8.4,25,3);plate(pad,rig,-1.4,4.6,0,20,6.6,23.4,2.8);
   plate(pad,black,-9.8,-2.4,0,5.4,13,24,2).rotation.z=-.3;plate(pad,rig,-11.6,-7.4,0,3.4,4.2,22,1.1).rotation.z=-.3;
   for(let i=-1;i<=1;i++)plate(pad,ink,-1.6,8.05,i*6.6,15.5,1.1,2.9,.4).rotation.y=.42;
   for(const z of [-9.6,9.6])for(const x of [-8.6,5.8])band(joint(pad,x,7.7,z),metal,0,1.1,1.3,1.6,1);
   const cap=joint(chest,22.5,28,0);cap.rotation.z=-.3;
   profile(cap,copper,[[-5,11.4,11.4],[0,11.8,11.8],[6,8.6,8.6],[8,3,3]],8);band(cap,rig,-4.4,12,12,2.2,1);
   const drum=joint(chest,2,13,-22);drum.rotation.z=PI*.5;
   band(drum,ink,0,8,8,27,1);band(drum,copper,0,8.7,8.7,19,1);for(const y of [-10.4,0,10.4])band(drum,rig,y,9.1,9.1,2.2,1);
   piston(drum,0,13.4,0,5);
   const stack=joint(chest,11,31,-15);stack.rotation.set(-.16,0,-.1);
   band(stack,ink,6,3.7,4.6,22,1);band(stack,rig,2,4.8,4.8,2.2,1);band(stack,brass,17,5,3.9,4,1);band(stack,ink,19.3,3.7,3.7,1,1)
  }
  for(const s of [-1,1]){
   const chain=limb(root,joint,box,band,s,false,false,foes[name]),shoe=chain.shoe;
   // Thigh and shin plates give the legs the weight of the boiler they carry.
   plate(chain.upper.node,copper,s*2.4,-9,3.4,12.4,13.5,13,2.6);plate(chain.upper.node,black,s*7.6,-8.4,1.5,3.4,10,10,1);
   plate(chain.lower.node,cyan,0,-9.4,6.2,12.4,14,5.4,2.1);plate(chain.lower.node,rig,0,-3.6,9.1,8.2,3.2,1.8,.7);
   plate(shoe,ink,0,-3.54,1,16,6.2,23,2.25);plate(shoe,copper,0,-.68,2,15,5,21,2);
   for(const k of [-1,0,1])plate(shoe,black,0,-6.64,1+k*7.4,15,1.72,6.5,.55);
   plate(shoe,brass,0,1.63,6,13.2,1.67,8.5,1.2).rotation.x=.215;
   plate(shoe,rig,0,-2,10,15,4.61,5,1.45);
   box(shoe,black,0,-4,12.6,12,3.6,.68);
   for(let j=-2;j<=2;j++)box(shoe,metal,j*2.26,-4,13.06,1.21,1.67,.39);
   legs.push(chain);weak.soles.push(chain.shoe);
   const arm=joint(chest,s*21.5,25,0),fore=joint(arm,0,-21,0);
   oval(arm,ink,0,0,0,9.4,8.6,9.4);band(arm,copper,-11,6.6,5.8,14,1);band(arm,black,-7,7.8,7.4,5.4,1);
   piston(arm,s*7.1,-.5,0,6.6,-s*PI*.5);
   const shoulder=joint(armor,s*23,27,0);shoulder.rotation.z=-s*.29;
   profile(shoulder,shell,[[-7,12,12],[-2,12.4,12.4],[5,10.4,10.4],[9,6,6],[10,.2,.2]],10);
   band(shoulder,brass,-5.5,12.7,12.7,2.54,1);
   plate(shoulder,ink,1*s,6,0,15,6,16,2.4);
   plate(shoulder,metal,2*s,7,0,15,6,15.8,2.62);
   plate(shoulder,cyan,s*3,10.2,-.8,7.85,1.36,10.8,.48);
   for(let j=0;j<3;j++)plate(shoulder,mark,3*s,11.04,-4.3+j*3.38,5.35,.61,1.47,.3);
   for(const sign of [-1,1])plate(shoulder,black,sign*7.72,2,9.45,2.5,12.1,1.63).rotation.z=-.41;
   piston(shoulder,s*10.76,-.5,0,4.85,-s*PI*.5);
   for(const k of [-1,0,1])box(shoulder,mark,k*5.3,.5,11.28-1.24*k*k,2.74,8.1,1.87).rotation.z=-.6;
   // Gauntlets flare toward the fist, so the arms read as the working end.
   band(fore,black,-10,8.6,6,21,1);band(fore,rig,-16,9.2,8.8,3.2,1);band(fore,cyan,-9,8.6,7.6,8,1);
   piston(fore,-s*2.4,0,0,6,-s*PI*.5);
   plate(fore,black,0,-23,0,12.6,10.4,13.4,2);
   for(let i=-1;i<=1;i++)box(fore,copper,0,-23+i*3,5.6,11.4,2.3,4);
   arms.push({arm,fore,s})
  }
  // The head strikes across its own length; the shaft runs along local X from butt to head.
  const hammer=joint(chest),head=joint(hammer,49,0,0),block=joint(head);
  weak.hammer=weak.tool=head;weak.gear=[hammer];
  block.rotation.y=PI*.5;if(lord)block.scale.set(1.16,1.1,1.1);
  dress(block,'hammerHead'+skin);
  box(hammer,ink,20,0,0,62,4.8,4.8);
  for(const x of [-11,-4,4,12,20,28,35])plate(hammer,x===-11?mark:copper,x,0,0,x===-11?4:2.45,6.2,6.2,.75);
  plate(block,black,0,0,0,24,22,21,3.3);
  for(const s of [-1,1]){
   plate(block,rig,10.2*s,0,0,4.9,24,23,2.25);
   plate(block,ink,12.82*s,0,0,1.48,18,18,.7);
   plate(block,copper,13.5*s,0,0,1,13,14,.45);
   piston(block,14.14*s,0,0,4.2,-s*PI*.5);
   plate(block,copper,0,s*11,0,18.8,2.78,19,1.2);
   plate(block,black,0,s*12.53,0,13,1.29,15,.53);
   plate(block,mark,0,s*13.24,0,9,.45,2.42,.1);
   plate(block,ink,0,0,s*10.5,16,19,1.4,.55);
   for(let i=-1;i<=1;i++)plate(block,mark,i*4.51,0,s*11.38,2.48,13.9,1.12,.64).rotation.z=-.36
  }
  if(lord)for(const s of [-1,1])for(const y of [-6,6])spike(block,mark,[s*13,y,0],[s*22,y*1.15,0],3.4);
  const corner=V(0,0,0),reach=lord?[14,15,26]:[12.4,13.8,15.8];
  return (o,f,t,fold)=>{
   armor.visible=o.shell>0;
   const breath=sin(2.6*t+(o.id||0)*1.7),sway=abs(f),tired=o.stun>0?1:0,seat=stand(hammerRest,{
    y:sway*1.5+breath*.55-(o.open>0?4:0)-3*tired,rx:.05*o.step+.014*breath+.26*tired,ry:.1*f,rz:.05*f,hy:-.08*f,hx:-.05*o.step,
    gy:breath*.5+1.6*sway,gx:1.6*f,yaw:.05*f,el:.035*breath-.07*sway});
   const p=perform.hammer(o,seat,o.motion?.contact>55?1:0),{v,at}=p;
   chest.position.set(v[at.x],v[at.y]-9*fold,v[at.z]);
   chest.rotation.set(v[at.rx]+.6*fold,v[at.ry],v[at.rz]);
   helm.rotation.set(-.29+v[at.hx]-.5*max(0,v[at.rx]-.12),v[at.hy],0);
   const stuck=o.stuckHammer>0&&o.stuckHammer<24?sin(t*46)*.012:0;
   if(o.motion&&!o.motion.loop&&o.motion.age<o.motion.contact)chest.rotation.z+=sin(t*58)*.009*o.motion.age/o.motion.contact;
   chest.rotation.z+=stuck;jolted(chest,helm,o);
   shaft(q0,v[at.yaw],v[at.el]-.5*fold,v[at.face]);
   hold(chest,hammer,v[at.gx]+o.jolt.side*o.jolt.power*5,v[at.gy]*(1-.45*fold)+3*fold,v[at.gz]+o.jolt.ahead*o.jolt.power*5,q0);
   if(!fold){
    // Stop the head at the deck with both hands still on the shaft.
    let low=0;const e=basis.compose(V(v[at.gx],v[at.gy],v[at.gz]),q0,V(1,1,1)).elements;
    for(const x of [49-reach[0],49+reach[0]])for(const y of [-reach[1],reach[1]])for(const z of [-reach[2],reach[2]])low=min(low,e[1]*x+e[5]*y+e[9]*z+e[13]);
    if(low<0){corner.set(0,-low,0).applyQuaternion(turn.copy(chest.quaternion).invert());hammer.position.add(corner)}
   }
   for(const {arm,fore,s} of arms){
    const palm=V(s>0?v[at.gap]:0,0,0).applyQuaternion(hammer.quaternion).add(hammer.position);
    bend(arm,fore,palm,V(s*.9,-.5,-.75),21,23)
   }
   walk(o,chest,legs,p,{hip:10.5,spread:15.4,up:7.4,stagger:4.1});
   for(const {flap,z,a} of tabard)flap.rotation.x=a-chest.rotation.x*.8-(z>0?1:-1)*.1*abs(f)+.05*sin(3*t+z)
  }
 }
 // The shield bearer: a wedge of armour with no neck, a door on one arm and a pile clamp on the other.
 function bulwark(root,weak){
  const skin=wear('plated'),rig=foes.plated.edge;
  const chest=joint(root,0,39.6,0),armor=joint(chest),arms=[],legs=[];chest.rotation.order='YXZ';
  profile(chest,ink,[[-7,11,11],[-1,13,12],[3,14.5,13]],8);
  profile(chest,black,[[1,14.5,13],[9,19,15.5],[24,26,18],[32,25,16.5],[37,15,11.5]],8);
  band(chest,mark,1.6,15.2,14.8,2.2,.9);band(chest,copper,-3.4,13.6,13,2.6,.95);
  // Keel breastplate, split down the middle by the core
  for(const s of [-1,1]){
   plate(chest,copper,s*10.4,20,14.6,17,21,5,3).rotation.set(-.1,s*.34,s*.1);
   plate(chest,shell,s*11,22.4,17,12,11,2.4,2).rotation.set(-.1,s*.34,s*.1);
   plate(chest,mark,s*11.6,16,17.4,9,1.7,1.2,.4).rotation.set(-.1,s*.34,s*.32);
   plate(chest,ink,s*8.6,7.4,14.4,10,5.6,3,1.2).rotation.set(.2,s*.3,0);
   // Coolant bottles ride high on the back
   const tank=joint(chest,s*11,17,-18.4);tank.rotation.x=-.12;
   band(tank,ink,0,7.4,7.4,27,1);band(tank,copper,0,8,8,19,1);for(const y of [-9,9])band(tank,rig,y,8.5,8.5,2.2,1);
   band(tank,orange,0,8.4,8.4,1.7,1);band(tank,shell,15.4,3.8,6.6,4.6,1);band(tank,ink,18.6,2.7,2.7,2.4,1)
  }
  plate(chest,ink,0,18,-15.6,8,25,6,1.4);
  emblem(chest,18.6,18.6,6.6);
  weak.target=joint(chest,0,18,17);
  // A low helmet sunk between the shoulders: one slit, one crest.
  const helm=joint(chest,0,36.5,5);helm.rotation.order='YXZ';weak.top=joint(helm,0,15,0);
  profile(helm,ink,[[-4,8.6,8.6],[1,9.6,9.6]],8);
  profile(helm,shell,[[0,9.8,10.4],[5,10.4,11],[10,8.6,9.4,0,-.6],[13.5,3.6,4.6,0,-1.6]],8);
  plate(helm,ink,0,4.9,9.4,16.4,5.2,3.6,1.3);box(helm,orange,0,5,11.3,13.4,2.2,.6);box(helm,bright,0,5,11.65,9.6,.9,.4);
  plate(helm,metal,0,8.7,9.2,17.6,3,4.4,1.1).rotation.x=.3;plate(helm,metal,0,.8,9,13.6,3.4,4,1.2).rotation.x=-.24;
  plate(helm,mark,0,12.6,1.2,2.6,8.4,16,1).rotation.x=-.12;
  for(const s of [-1,1])plate(helm,ink,s*9.7,5.4,1.6,2.6,7,8,1);
  for(const s of [-1,1]){
   const chain=limb(root,joint,box,band,s,false,false,foes.plated),shoe=chain.shoe;
   plate(chain.upper.node,shell,s*3,-8.4,2.4,14.4,15,15,3);plate(chain.upper.node,mark,s*10.4,-8.4,2.4,1.2,8,8,.4);
   plate(chain.lower.node,copper,0,-9.6,6,14.6,15.4,7,2.6);plate(chain.lower.node,shell,0,-2.2,8.6,10.6,7.4,4.4,1.8);plate(chain.lower.node,ink,0,-10,9.8,1.8,10,1,.3);
   plate(shoe,ink,0,-3.54,1,19,6.2,25,2.25);plate(shoe,copper,0,-.4,1.4,17.6,5.4,22,2.2);
   for(const k of [-1,0,1])plate(shoe,black,0,-6.64,1+k*7.9,18,1.72,6.6,.55);
   plate(shoe,shell,0,-.6,10.4,18,7.4,6,2.2);plate(shoe,mark,0,-3,13.4,13,1.8,1,.4);
   legs.push(chain);weak.soles.push(shoe);
   const arm=joint(chest,s*24,26,0),fore=joint(arm,0,-20,0);
   oval(arm,ink,0,0,0,9.6,9,9.6);band(arm,black,-11,6.8,6.4,14,1);band(arm,copper,-14,7.6,7.6,3,1);
   band(fore,black,-10,7.6,6.4,19,1);band(fore,copper,-8,8.6,7.8,9,1);piston(fore,-s*2.4,0,0,6.4,-s*PI*.5);band(fore,rig,-14.4,8.4,8.4,2.4,1);
   // Pauldrons in three lames. They go with the armour.
   const cap=joint(armor,s*27,30,0);cap.rotation.z=-s*.3;
   plate(cap,ink,0,1,0,23,9,31,3.4);plate(cap,shell,0,4,0,22,8,29.6,3.4);plate(cap,rig,s*1.4,8.6,0,14,1.8,22,.8);
   plate(cap,copper,s*8.4,-4.8,0,8,9.6,28,2.4).rotation.z=s*.24;plate(cap,black,s*9.4,-11.6,0,6.6,7.6,24,2).rotation.z=s*.3;
   for(let j=-1;j<=1;j++)plate(cap,mark,s*1.6,9.7,j*6.6,9.6,.8,2.4,.3).rotation.y=s*.4;
   for(const z of [-11.8,11.8])band(joint(cap,-s*6.6,8,z),metal,0,1.2,1.5,1.8,1);
   arms.push({arm,fore,s})
  }
  // The door: a hexagonal slab on a cross brace. When it breaks, only the brace is left.
  const gate=joint(chest),door=joint(gate);
  box(gate,ink,0,0,-2.6,5,44,3);box(gate,ink,0,3,-2.8,26,4.6,3);piston(gate,0,3,-5.4,5,0).rotation.x=-PI*.5;
  const slab=(c,w,h,z,d,b)=>{
   const shape=new T.Shape(),cut=w*.3;
   for(const [i,[x,y]] of [[-w/2+cut,-h/2],[w/2-cut,-h/2],[w/2,-h/2+cut*1.5],[w/2,h/2-cut],[w/2-cut*.8,h/2],[-w/2+cut*.8,h/2],[-w/2,h/2-cut],[-w/2,-h/2+cut*1.5]].entries())i?shape.lineTo(x,y):shape.moveTo(x,y);
   shape.closePath();return part(door,c,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:1,bevelThickness:b,bevelSize:-b*.9,bevelOffset:0}),0,0,z)
  };
  slab(ink,41,62,-1.4,2.4,.5);slab(copper,38,58.6,.8,2.4,1.1);
  for(const s of [-1,1]){
   plate(door,shell,s*9.4,6,4.4,13.6,33,2.6,3.2);plate(door,rig,s*17.4,2,4,2.6,38,2.4,.9);
   for(let i=0;i<3;i++)plate(door,mark,s*7.4,-13.4-i*4.4,4.8,12.6-i*2.4,2.3,1.6,.6).rotation.z=s*.5;
   for(const y of [-1,17])band(joint(door,s*13.4,y,5.6),metal,0,1.2,1.2,1.6,1).rotation.x=PI*.5
  }
  plate(door,metal,0,2,5.2,5.4,50,3.6,1.6);plate(door,mark,0,2,7.1,1.8,42,1,.4);
  plate(door,ink,0,19.6,6.8,20,5.4,2.6,1.4);box(door,orange,0,19.6,8.3,15.6,2,.6);box(door,bright,0,19.6,8.6,9,.8,.4);
  spike(door,metal,[0,-24,2],[0,-34,3],7,.4);
  // The clamp: a piston wrist, two jaws and a spike that drives between them.
  const claw=joint(chest),jaws=[];claw.scale.setScalar(1.18);weak.hammer=weak.tool=claw;weak.gear=[gate,claw];
  plate(claw,ink,0,0,2,14,13,13,3);plate(claw,shell,0,6.4,2,11,3,12,1.2);plate(claw,copper,0,0,9.4,11,10,3.4,1.4);
  for(const s of [-1,1]){plate(claw,rig,s*7.4,0,1,2,9,10,.7);
   const jaw=joint(claw,s*6.4,0,9);jaws.push({jaw,s});piston(jaw,0,0,0,4.4,0);
   plate(jaw,copper,s*4,0,6,5.6,9.4,14,2).rotation.y=s*.5;plate(jaw,shell,s*6.4,0,17,5,8.4,14,1.9).rotation.y=-s*.28;
   plate(jaw,mark,s*9,0,17,1.2,4.4,9,.4).rotation.y=-s*.28;spike(jaw,metal,[s*4.6,0,22],[-s*2.4,0,33],4,1.1);
   for(let i=0;i<2;i++)spike(jaw,metal,[s*3.4,0,14+i*5],[-s*1.4,0,15.4+i*5],2.1)}
  band(joint(claw,0,0,12),metal,0,1.9,2.6,9,1).rotation.x=PI*.5;
  return (o,f,t,fold)=>{
   armor.visible=door.visible=o.shell>0;
   const breath=sin(2.3*t+(o.id||0)*1.3),sway=abs(f),tired=o.stun>0?1:0,seat=stand(doorRest,{
    y:sway*1.2+breath*.45-3*tired,rx:.05*o.step+.2*tired,ry:.07*f,rz:.055*f,hy:-.06*f,sh:breath*.5+1.8*sway,sx:1.2*f,sz:-1.4*sway,sy:.05*f,cu:1.4*sway-breath*.4,cz:-3*f,jaw:.06*breath});
   const p=perform.door(o,seat),{v,at}=p;
   weak.tool=o.motion?.id===92?gate:claw;
   chest.position.set(v[at.x],v[at.y]-8*fold,v[at.z]);chest.rotation.set(v[at.rx]+.55*fold,v[at.ry],v[at.rz]);
   helm.rotation.set(-.2+v[at.hx]-.55*max(0,v[at.rx]-.16),v[at.hy],0);
   if(o.motion&&!o.motion.loop&&o.motion.age<o.motion.contact)chest.rotation.z+=sin(t*58)*.008*o.motion.age/o.motion.contact;
   jolted(chest,helm,o,.8);
   const push=o.jolt.power*6;
   euler.set(v[at.sp]+.5*fold,v[at.sy],0);q0.setFromEuler(euler);
   const height=max(v[at.sh]*(1-.4*fold),(o.shell>0?35.6:23)*cos(v[at.sp])+.4);
   hold(chest,gate,v[at.sx]+o.jolt.side*push,height,v[at.sz]+o.jolt.ahead*push,q0);
   euler.set(v[at.cp],v[at.cy],0);q0.setFromEuler(euler);
   hold(chest,claw,v[at.cx],max(v[at.cu]*(1-.5*fold),8+40*max(0,sin(v[at.cp]))),v[at.cz],q0);
   for(const {jaw,s} of jaws)jaw.rotation.y=s*(.06+.62*v[at.jaw]);
   for(const {arm,fore,s} of arms){
    const node=s>0?gate:claw,palm=(s>0?V(0,3,-7):V(0,0,-4)).applyQuaternion(node.quaternion).add(node.position);
    bend(arm,fore,palm,V(s*.95,-.5,-.6),20,21)
   }
   walk(o,chest,legs,p,{hip:11.5,spread:17.4,up:6.6,stagger:1})
  }
 }
 // The hound: a deep chest, a cut-away waist and swept fins. Fore and hind quarters bend apart, so
 // it can gather itself under its own spine and then throw the whole length of it.
 function hound(root,weak){
  const skin=wear('hound');
  const body=joint(root,0,27,0),rear=joint(body,0,1.4,-3),neck=joint(body,0,3.6,17),head=joint(neck,0,.4,7),legs=[];
  body.rotation.order='YXZ';head.scale.setScalar(.9);
  const tail=joint(rear,0,4.4,-18),whip=joint(tail,0,0,-13);
  weak.top=joint(body,0,20,-6);weak.target=joint(body,0,3,12);weak.gear=[tail];
  dress(head,'houndHead'+skin);
  // Rib cage, sloped keel and the armoured withers
  oval(body,ink,0,1,8,10.6,11.4,14);oval(body,black,0,-3.4,8,8.6,8.4,13);
  plate(body,ink,0,-9.6,9,6,6.4,18,2.2).rotation.x=.12;
  oval(body,metal,0,5.4,9,10.4,7.6,12.6);
  plate(body,copper,0,-1.6,19.4,13,10,5,2.4).rotation.x=.24;plate(body,orange,0,-3.4,22,5,1.5,.8,.4).rotation.x=.24;
  for(const s of [-1,1]){
   tube(body,brass,[[s*9.2,8.6,-5],[s*11.6,7,4],[s*11.2,2.6,14],[s*6,-1,20]],1.35);
   for(let i=0;i<3;i++)plate(body,ink,s*(10.9-i*.5),-.4-i*.6,1.6-i*4.4,1.6,8.4-i,2.6,.6).rotation.set(.42,0,-s*.18);
   for(let i=0;i<3;i++)box(body,i%2?fire:orange,s*(11.5-i*.5),.6-i*.6,2-i*4.4,.7,5-i,.9).rotation.set(.42,0,-s*.18)
  }
  // Waist: a bare spine and two rams between the quarters
  oval(rear,ink,0,-.6,-2,6.2,6.4,11);for(let i=0;i<4;i++)plate(rear,i%2?copper:brass,0,3.4-i*.1,2.6-i*4,8.6-i*.5,6.6,3,1.4).rotation.x=-.16;
  for(const s of [-1,1]){tube(rear,brass,[[s*7.6,3.6,6],[s*6.8,1.2,-3],[s*6.4,2,-10]],1.15);tube(rear,orange,[[s*6.4,-2.6,4],[s*6,-3.8,-3],[s*5.6,-1.4,-10]],.7)}
  oval(rear,ink,0,.6,-13,8.6,8.2,8.4);oval(rear,black,0,3,-13,8.2,6.8,8);plate(rear,ink,0,1.4,-21,8.6,8,3,1.6);
  for(let i=0;i<3;i++)box(rear,i===1?fire:orange,0,-.6+i*2,-22.7,5.6-i*.6,.9,.5);
  // Fins shrink from the withers to the tail: the back slopes forward even at rest.
  for(const [g,z,y,h,w,c] of [[body,13,10,11,6.2,mark],[body,6,10.6,14.5,6.8,metal],[body,-1,9.4,13.4,6.4,mark],[rear,-5,5.6,10.4,5.4,metal],[rear,-11,7.4,9,4.8,mark]])spike(g,c,[0,y,z],[0,y+h*.62,z-h*1.06],w,.34);
  // Tail: a chain that carries a blade
  for(let i=0;i<3;i++)plate(tail,i%2?brass:ink,0,0,-2-i*4.2,5.6-i*.7,5.6-i*.7,4.6,1.3);
  for(let i=0;i<3;i++)plate(whip,i%2?ink:brass,0,0,-1-i*3.8,3.7-i*.4,3.7-i*.4,4,1);
  spike(whip,mark,[0,.6,-10],[0,2.4,-27],3.9,.5).scale.x=.36;spike(whip,metal,[0,0,-10],[0,-5.4,-16],2,.5);
  oval(neck,ink,0,-.6,1,6.8,7,8.6);for(const s of [-1,1])tube(neck,brass,[[s*6.6,2,-4],[s*7.4,1,2],[s*6.4,0,7]],1.1);
  // Skull
  plate(head,ink,0,0,4,17,14,17,3);plate(head,copper,0,1,12,14,10,14,2.1);
  plate(head,ink,0,.6,17,15,4.8,7);
  plate(head,brass,0,6,11,16,5,19,2.1).rotation.x=.29;
  plate(head,ink,0,4.1,19.83,12,3,2.8);
  plate(head,fire,0,4.2,21.36,9.6,1.61,.8);
  plate(head,bright,0,4.2,21.88,4.7,.78,.4);
  for(let i=-2;i<=2;i++)spike(head,i%2?brass:metal,[i*2.73,-.53,20.2],[i*2.73,-6.1,21.5],1.33);
  for(let j=-1;j<=1;j++)box(head,brass,j*4.7,8,10,2,1.08,16).rotation.x=.29;
  const jaw=joint(head,0,-3.4,3);weak.tool=joint(head,0,-1,21);
  plate(jaw,ink,0,-2.4,9.4,13.4,3.8,17,1.4);plate(jaw,copper,0,-4,12,10,2.2,13,.9);
  box(jaw,fire,0,-.3,9.6,8.4,.7,12);for(let i=-1;i<=1;i++)spike(jaw,metal,[i*3.8,-.6,16.6],[i*3.8,4,17.6],1.25);
  for(const s of [-1,1]){
   spike(head,metal,[s*8,1,6],[s*11,-6,18],3.11,.67);
   spike(head,bright,[s*10.42,3,12],[s*7,3,18],1.48,.61);
   // Ears lie back along the line of the charge
   spike(head,brass,[s*6,6,4],[s*13.4,15.6,-13],4.4);spike(head,mark,[s*6.4,7,4.4],[s*12,13.6,-7],2.5);
   box(head,ink,s*9,3.72,9,2.5,6,11).rotation.x=.27;
   box(head,orange,s*10.45,3.67,10,.72,2.4,8).rotation.x=.26;
   box(head,orange,s*7.3,3.14,13,2.61,2.25,11).rotation.x=.26;
   box(head,bright,s*8.74,3.14,12,.62,1.26,7).rotation.x=.26;
   for(const end of [1,-1]){
    const chain=limb(root,joint,box,band,s,true,true,foes.hound),paw=chain.shoe,thigh=chain.upper.node;
    chain.upper.length=chain.lower.length=end>0?14.2:15.2;
    // Muscle at the top of the leg, bare piston below it
    if(end>0){oval(thigh,ink,-s*.6,-2.6,0,5.2,8.4,6.4);plate(thigh,copper,s*2.6,-2.6,.4,6,13,10.4,2.4);plate(thigh,mark,s*5.9,-2.4,.4,.9,8,4.6,.4);piston(thigh,s*4.8,3.6,0,3.8,-s*PI*.5)}
    else{oval(thigh,ink,0,-3.4,.4,5.4,9.6,7.4);plate(thigh,copper,s*2.6,-3.6,.4,6,15,12,2.8);plate(thigh,mark,s*5.9,-4.4,.6,.9,9,5,.4);piston(thigh,s*4.8,4,0,4,-s*PI*.5)}
    plate(paw,copper,0,.12,1,9.6,5.2,11,1.65);
    plate(paw,ink,0,-2.17,1,9.6,1.66,9.6,.63);
    for(let i=-1;i<=1;i++)spike(paw,metal,[i*3.17,-.34,4],[i*3.46,-3,12],1.98);
    legs.push({...chain,end});weak.soles.push(paw)
   }
  }
  const mount=(node,x,y,z)=>node===body?mounting(body,x,y,z):V(x,y,z).applyQuaternion(rear.quaternion).add(rear.position).applyQuaternion(body.quaternion).add(body.position);
  return (o,f,t,fold)=>{
   const breath=sin(4.2*t+(o.id||0)*2.1),beat=o.step*sin((o.gait||0)*PI*4),tired=o.stun>0?1:0;
   const seat=stand(houndRest,{y:abs(f)*1.7+breath*.4,z:0,rx:.05*beat,rz:.03*f,nx:-.04*beat+.03*breath+.3*tired,ny:.12*sin(1.1*t+(o.id||0))*(1-o.step),bend:.1*beat,
    jaw:.08*breath+.1*o.step,ty:.4*sin((o.step?9:3.4)*t+(o.id||0)),tx:.1*sin(2.3*t)-.2*o.step});
   const p=perform.hound(o,seat),{v,at}=p,{power,ahead,side}=o.jolt;
   body.position.set(v[at.x]+side*power*9,v[at.y]-12*fold-abs(power)*3,v[at.z]+ahead*power*9);
   body.rotation.set(v[at.rx]+.3*fold+ahead*power*.3,v[at.ry]-side*power*.5,v[at.rz]+1.15*fold-side*power*.6);
   rear.rotation.x=v[at.bend]*1.5;
   neck.rotation.set(v[at.nx]*.5-v[at.rx]*.5,v[at.ny]*.5,0);head.rotation.set(v[at.nx]*.6-v[at.rx]*.4-ahead*power*.6,v[at.ny]*.6,side*power*.5);
   jaw.rotation.x=.5*v[at.jaw];
   tail.rotation.set(v[at.tx]-v[at.bend],v[at.ty]*.6,0);whip.rotation.set(v[at.tx]*.7,v[at.ty]*.9,0);
   if(o.motion&&!o.motion.loop&&o.motion.age<o.motion.contact)body.rotation.z+=sin(t*64)*.014*o.motion.age/o.motion.contact;
   const over=cos(v[at.rz]);
   for(const {side:s,end,upper,lower,shoe} of legs){
    const foot=contact(o,s*end),dz=v[end>0?at.fz:at.hz],dy=v[end>0?at.fy:at.hy],plane=shoe.userData.plane;
    const hip=end>0?mount(body,s*9.4,-1.4,12.6):mount(rear,s*8,.4,-13);
    // Paws hang from the body in a leap and beat at the air when it lies on its back.
    const loose=min(1,dy/6),beatAt=over<0?5*sin(t*19+s*1.4+end):0;
    const toe=over<0?2.4:.5*foot.up+loose*(end>0?-.5:.7);
    const to=V((s*12.4*(over<0?over:1)+foot.dx)*(1-loose)+loose*(s*10*over+v[at.x]),plane+6.8*foot.up+max(0,dy+beatAt)+tilted(shoe,over<0?1.5:toe),end*16+dz+foot.dz*(1-loose)+beatAt*.6*loose);
    linkage(upper,lower,shoe,hip,plantMachine(o,shoe,to),-end,s*.2);
    shoe.rotation.set(toe,.082*s,0)
   }
  }
 }
 // The lantern bearer: a hooded bell of cloth, boots under the hem and a crooked staff that carries
 // the light. Everything it does, it does with the staff.
 function lantern(root,weak){
  const skin=wear('lantern');
  const body=joint(root,0,43,0),hood=joint(body,0,33,.6),robe=joint(body,0,-3,0),legs=[],arms=[];
  body.rotation.order='YXZ';hood.rotation.order='YXZ';
  weak.target=joint(body,0,18,10);weak.top=joint(hood,0,17,-4);
  dress(body,'lanternBody'+skin);dress(hood,'lanternHood'+skin);
  profile(body,black,[[-9,12,10.6],[3,8,8],[13,7,6],[23,11,10],[27,9,8]],8);
  band(body,brass,10,9,8,3);band(body,copper,20,11,11,2);
  // Robe: a flared skirt split at the front, with a stitched hem
  profile(robe,black,[[-26,15.6,14.6],[-14,13,12.2],[-2,10.4,9.6],[5,8.2,7.8]],12);profile(robe,ink,[[-26.4,14.8,13.8],[-23,14.4,13.4]],12);
  band(robe,mark,-24.4,15.4,15.9,1.5,.935);band(robe,copper,-21.6,14.9,15.2,1.1,.935);
  plate(robe,ink,0,-13,12.6,5.4,25,2,.8).rotation.x=-.19;plate(robe,mark,0,-9,13.4,1.1,14,.8,.3).rotation.x=-.19;
  const tails=[];
  for(const s of [-1,1]){
   plate(robe,copper,s*9.4,-10,8.6,6.4,21,1.6,1.4).rotation.set(-.19,s*.72,0);plate(robe,metal,s*9.8,-16,9.6,3.4,4,1.2,.8).rotation.set(-.19,s*.72,0);
   const flap=joint(body,s*7.4,2,-7.4);tails.push(flap);
   profile(flap,cyan,[[-30,5.6,1.6,2.6*s,-7],[-14,5,1.8,1.6*s,-3.4],[0,4,2],[5,3,2]],8);plate(flap,mark,s*2.4,-27,-8,9,1.1,1,.3).rotation.x=.2
  }
  for(const s of [-1,1]){
   const chain=limb(root,joint,box,band,s,true,false,foes.lantern),foot=chain.shoe;legs.push(chain);weak.soles.push(chain.shoe);
   plate(foot,copper,0,0,2,10.4,6,14.6,1.8);plate(foot,ink,0,-2,2,11.4,3,15.6,.9);
   plate(foot,metal,0,.4,8.6,8.4,4,3.4,1.2);band(foot,black,4.6,5.2,5.6,5,1)
  }
  // Shoulder cape in two layers over a high collar
  profile(body,cyan,[[17,15.4,14],[21,14.4,13],[26,10.4,9.6],[30,7.4,7]],12);band(body,mark,17.4,15.3,15.7,1.3,.91);
  profile(body,metal,[[21.6,13,12.4],[25,12,11.4],[29,8.6,8.4],[32,8,8]],12);band(body,brass,21.8,13.1,13.4,1,.95);
  for(const s of [-1,1]){
   plate(body,shell,s*12.4,25.4,.6,10,5.4,14,2.2).rotation.z=-.5*s;plate(body,ink,s*13.2,26.6,.6,6.6,3.8,9,1.4).rotation.z=-.5*s;plate(body,mark,s*13.8,28,.6,4.4,1.6,6,.5).rotation.z=-.5*s;
   spike(hood,metal,[s*7,-1,-1],[s*12,-12,0],5.2);
   box(hood,brass,s*8,1,8,1.8,16,1.8).rotation.z=-s*.35;
   tube(hood,ink,[[s*8,1.4,10.5],[s*4,1.8,12],[0,1.67,12.76]],1.5);
   tube(hood,fire,[[s*7,.87,11.84],[s*4,.54,13.12],[0,.24,13.84]],.95)
  }
  vent(hood,0,0,3,7,true);
  profile(hood,metal,[[0,12,12],[9,10,11],[14,6,9,0,-2],[16,.4,.4,0,-4]],10);
  tube(hood,ink,[[0,3,12],[0,12,8],[0,16,-1],[0,9,-11]],2.1);spike(hood,metal,[0,9,-7],[0,6,-21],5.4,.8);
  // Fuel flask on the back, piped to the collar
  const flask=joint(body,-4,12,-12.5);flask.rotation.set(-.1,0,.2);
  band(flask,ink,0,6.4,6.4,17,1);band(flask,glass,0,6.7,6.7,8.4,1);for(let i=0;i<8;i++){const a=i*PI*.25;box(flask,ink,sin(a)*6.7,0,cos(a)*6.7,1.3,9,1.3)}
  band(flask,brass,5.4,7,7,2,1);band(flask,brass,-5.4,7,7,2,1);band(flask,copper,10.6,2.6,5.4,4.4,1);
  tube(flask,ink,[[0,12,0],[3,17,1],[8,18,4],[11,13,8]],1.3);
  for(const s of [-1,1]){
   const arm=joint(body,s*11,23.6,.6),fore=joint(arm,0,-16,0);
   oval(arm,ink,0,0,0,5.6,5.4,5.6);band(arm,black,-8,5,4,14,1);
   // Wide sleeves close on a plated glove
   band(fore,black,-7,4.4,7,13,1);band(fore,cyan,-11,6.6,7.6,5,1);band(fore,mark,-13.6,7.7,7.7,1.2,1);band(fore,ink,-13.9,6.6,6.6,1,1);
   plate(fore,copper,0,-17.4,0,6,6.4,7,1.6);for(let i=-1;i<=1;i++)box(fore,metal,i*1.8,-19.2,2.8,1.3,3.6,2.4);
   arms.push({arm,fore,s})
  }
  const staff=joint(body),lamp=joint(staff,47,0,17),flash=joint(lamp,0,-13,0);
  weak.lamp=weak.tool=joint(lamp,0,-13,0);weak.gear=[staff];
  tube(staff,brass,[[-44,0,0],[-10,0,0],[24,0,0],[44,0,-1],[56,0,4],[56,0,13],[49,0,18]],1.75);
  band(joint(staff,-43,0,0),metal,0,1.2,2.8,4,1).rotation.z=PI*.5;
  for(const x of [-26,-3,12,30])plate(staff,x===12?mark:ink,x,0,0,x===12?6:2.4,5,5,1.1);
  spike(staff,metal,[46,0,-1],[58,0,-10],2.6,.6);
  // The lamp hangs from the crook by a ring and always finds the vertical.
  tube(lamp,ink,[[0,2,0],[1.6,0,0],[0,-2.4,0],[-1.6,0,0],[0,2,0]],.6);
  band(lamp,copper,-4.4,2.4,6.4,3.6,1);band(lamp,brass,-6.6,7.8,8.2,1.6,1);band(lamp,glass,-13,6.2,6.2,11.4,1);band(lamp,flare,-13,6.5,6.5,6.4,1);
  for(let i=0;i<6;i++)box(lamp,ink,sin(i*PI/3)*7,-13,cos(i*PI/3)*7,1.5,12.4,1.5);
  band(lamp,brass,-19.4,8.2,7.4,1.8,1);band(lamp,copper,-21.4,5.6,3,2.6,1);spike(lamp,brass,[0,-22,0],[0,-28,0],2.6);
  // The charge: a core that swells against the cage and throws points of light between its bars.
  oval(flash,flare,0,0,0,6.9,7.4,6.9);for(let i=0;i<6;i++){const a=(i+.5)*PI/3;spike(flash,bright,[sin(a)*4,0,cos(a)*4],[sin(a)*13,0,cos(a)*13],2.6,1)}spike(flash,bright,[0,4,0],[0,15,0],2.6);
  return (o,f,t,fold)=>{
   const breath=sin(2.8*t+(o.id||0)),tired=o.stun>0?1:0,seat=stand(lampRest,{
    y:abs(f)*1.1+.6*breath-3*tired,rx:.05*o.step+.18*tired,ry:.07*f,rz:-.03*f,hy:-.05*f,hx:.02*breath,gz:3*f,gy:1.4*abs(f)+.4*breath,el:.06*f,roz:-3.4*f,roy:.6*breath,hem:.14*o.step+.05*breath,glow:.06*breath});
   const p=perform.lamp(o,seat),{v,at}=p,{power,ahead,side}=o.jolt,m=o.motion;
   body.position.set(v[at.x],v[at.y]-15*fold,v[at.z]);body.rotation.set(v[at.rx]+.54*fold,v[at.ry],v[at.rz]);
   hood.rotation.set(-.3+v[at.hx]-.5*max(0,v[at.rx]-.1)+.3*fold,v[at.hy],0);jolted(body,hood,o,1.15);
   // A swap winds the staff through two full turns that end where they began.
   const whirl=m&&m.id===89&&m.age<m.contact?4*PI*(m.age/m.contact)**2:0;
   shaft(q0,v[at.yaw]+whirl,v[at.el]-.3*fold,0);
   hold(body,staff,v[at.gx]+side*power*8,max(v[at.gy]*(1-.4*fold),45.5*sin(v[at.el]-.3*fold)),v[at.gz]+ahead*power*8,q0);
   // Undo every turn above it, then let it swing.
   lamp.quaternion.copy(body.quaternion).multiply(staff.quaternion).invert();
   euler.set(.16*sin(3.1*t+(o.id||0))-v[at.hem]*.5-ahead*power*1.4,0,.12*sin(2.3*t)+.2*f-side*power*1.4);lamp.quaternion.multiply(turn.setFromEuler(euler));
   const glow=max(.02,min(1.3,v[at.glow])*(1-fold));flash.scale.setScalar(glow*(1+(glow>.8?.08*sin(t*50):0)));
   for(const {arm,fore,s} of arms){
    const palm=s>0?staff.position.clone():V(v[at.rox],v[at.roy]*(1-.4*fold),v[at.roz]).sub(body.position).applyQuaternion(turn.copy(body.quaternion).invert());
    bend(arm,fore,palm,V(s*.8,-.6,-.7),16,18)
   }
   robe.rotation.set(-body.rotation.x*.75+v[at.hem]*.35,.05*f,-body.rotation.z*.8+.03*f);
   for(const flap of tails)flap.rotation.x=.12+v[at.hem]*.9+.07*sin(3*t+flap.position.x)-body.rotation.x*.5;
   walk(o,body,legs,p,{hip:6,spread:8,up:5.8,stagger:-2.4,bias:.13})
  }
 }

 function make(scene,kind){
  const pivot=joint(scene),root=joint(pivot);
  const weak={soles:[]};
  const key=typeof kind==='string'?kind:
   kind===3?'seraph':kind===1?'hound':kind===2?'lantern':'guard';
  const beast=key==='hound',judge=key==='seraph';
  const apply=judge?seraph(root,weak,dress,joint):
   beast?hound(root,weak):key==='lantern'?lantern(root,weak):key==='plated'?bulwark(root,weak):guard(root,weak,foes[key]?key:'rivet');
  if(!judge)root.traverse(obj=>{if(obj.isMesh&&!obj.userData.preserve)obj.userData.strand=-3});
  merge(root);pivot.visible=false;
  // Measure the bevel, toe and tread once with each boot at its rest origin.
  for(const foot of weak.soles){const {min:low,max:high}=new T.Box3().setFromObject(foot,true);Object.assign(foot.userData,{plane:-low.y,toe:high.z,heel:-low.z})}
  return {pivot,weak,pose(o,t,fit){
   const hit=o.recoil>0?max(0,1-o.recoil/(o.hitSpan||.18)):1,out=o.fall||0,fold=min(1,max(0,(out-.15)*1.6))**2;
   const kick=(o.force||.48)*(.62*cos(hit*6.5)+.6*sin(hit*6.5))*(1-hit)**2;
   const rel=(o.pushAngle??o.a+PI)-o.a,ahead=cos(rel),side=-sin(rel);
   root.rotation.set(0,PI/2-o.a,judge?.29*fold:0,'YXZ');
   root.position.y=(beast?6:3)*sin(PI*out);
   if(o.air)root.position.y+=21*sin(PI*o.air/18);
   const step=o.step??(o.moving?1:0),f=step*cos((o.gait||0)*PI*2),base={...o,owner:o,fit,clock:t,stride:fit.stride/fit.scale};
   const track=o.motion?sample(o.motion,o.motion.loop&&o.moving?o.gait:undefined):null;
   if(root.scale.x!==1)root.scale.setScalar(1);
   apply({...base,step,track,jolt:{power:kick,ahead,side}},f,t,fold)
  }}
 }
 return make
}
