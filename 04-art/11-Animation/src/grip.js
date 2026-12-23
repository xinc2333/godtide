// Coordinates inside the fist: +Z runs up the handle, +X points to the wrist.
// Separate phalanges leave a cylindrical channel around the grip instead of covering it.
export function glove({T,hand,s,joint,oval,box,tube,ink,light,skin,orange}){
 const cloth=0x222737,piping=0x54596a,knuckle=0x33384a;
 const joints=[];
 oval(hand,ink,3.66,0,-.33,2.49,3.62,4.44);
 oval(hand,cloth,2.97,s*2.07,.02,2.66,2.35,4.3);
 oval(hand,knuckle,3.37,s*3.61,0,1.84,1.08,3.72);
 box(hand,ink,4.32,s*4.05,.02,1.67,.84,6.31);
 box(hand,piping,4.34,s*4.55,1.43,1.16,.27,1.79);
 box(hand,orange,4.35,s*4.73,1.48,.4,.19,1.24);
 tube(hand,piping,[[4.14,-s*2.12,-3.55],[5.21,0,-3.55],[4.43,s*3,-3.43]],.245);
 for(let i=0;i<4;i++){
  const z=2.91-i*1.92,size=i===3?.82:1;
  const root=joint(hand,1.71,s*3.14,z);
  const mid=joint(root,-3.55*size,0,0);
  const end=joint(mid,-2.91*size,0,0);
  oval(root,cloth,-1.54*size,0,0,2.67*size,1.34,1.034);
  oval(root,knuckle,-1.81*size,s*.93,.03,1.47*size,.55,.79);
  box(root,piping,-2.41*size,s*1.32,0,.25,.23,1.1);
  oval(mid,ink,-.62,0,0,1.87*size,1.17,.97);
  oval(mid,skin,-2.24*size,0,0,1.56*size,.94,.86);
  oval(end,skin,-.91*size,0,0,1.79*size,.92,.87);
  oval(end,0xffcfbc,-1.37*size,s*.76,0,.62,.16,.5);
  joints.push({root,mid,end})
 }
 const thumb=joint(hand,3.66,-s*1.77,3.65);
 oval(thumb,ink,-1.62,-s*.3,0,2.94,1.57,1.49);
 const tip=joint(thumb,-3.42,-s*.48,.07);
 oval(tip,skin,-1.21,0,0,1.87,1.17,1.01);
 oval(tip,light,-1.72,0,.87,.83,.66,.19);
 return function close(f,t){
  for(let i=0;i<4;i++){
   const {root,mid,end}=joints[i];
   const k=Math.min(1,Math.max(0,f*1.18-.052*i));
   root.rotation.z=s*(.035+.17*(1-k)+.048*i*k);
   root.rotation.y=(1-k)*(.16-i*.12);
   mid.rotation.z=s*(.17+1.01*k+i*.042+.065*Math.sin(t*4+i)*(1-k));
   end.rotation.z=s*(.22+.85*k)
  }
  thumb.rotation.set(.21*s,.29-.44*f,s*(.79-.52*f));
  tip.rotation.set(.11,.28-.84*f,-.21*s)
 }
}
// Orient the fist from the grip axis and the solved elbow, preserving pronation at full extension.
export function fitArms(T,{arms,body,weapon,w,hit,art,run,step,flinch,side,push,same,dt,t,solve,root,fireNow,track}){
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const axis=(a,b,c)=>body.worldToLocal(weapon.localToWorld(V(a,b,c)));
 const gripPoint=i=>w===1?axis(0,i?-9.46:-9.24,i?15:0):axis(0,0,i?-13.74:.36);
 // Project the handle into the intersection of both reach spheres before solving the arms.
 if(w===0||track&&w===1){
  for(let pass=0;pass<(track?16:6);pass++)for(const i of [0,1]){

   const shoulder=arms[i].upper.position,at=gripPoint(i),reach=at.distanceTo(shoulder);
   if(reach>36.95||reach<16.85){
    const delta=at.clone().sub(shoulder).multiplyScalar((T.MathUtils.clamp(reach,16.85,36.95)-reach)/Math.max(1e-6,reach));
    const shift=root.worldToLocal(body.localToWorld(delta)).sub(root.worldToLocal(body.localToWorld(V(0,0,0))));
    weapon.position.add(shift);weapon.updateMatrixWorld(true)
   }
  }
 }
 let error=0;
 for(let i=0;i<2;i++){
  const s=i?1:-1,arm=arms[i],{upper,lower,hand}=arm;
  const wants=w===0||w===1&&(!i||hit||track);
  const grip=wants?1:0,lag=art?.097:wants?.049:.11;
  arm.lock=w!==0&&same&&i&&!fireNow?T.MathUtils.clamp(arm.lock+Math.sign(grip-arm.lock)*dt/lag,0,1):grip;
  const mix=arm.lock*arm.lock*(3-2*arm.lock);
  let free=w===2?i?V(24-34*push,7+push*16,14+push*12):V(-23+push*16,14+push*20,19+push*10)
               :V(20*s,-10,run?5+Math.cos(step)*s*17:7);
  free.y+=14*flinch;free.x+=side*flinch*8;
  if(track&&w===2){
   const offset=i?57:27,keys=track.frame;
   free.set(upper.position.x+keys[offset]*15,24+keys[offset+1]*21,18+keys[offset+2]*11);
   free.sub(upper.position).clampLength(17,36).add(upper.position);
  }
  const socket=gripPoint(i),aim=free.lerp(socket,mix);
  const z=axis(0,w===1&&!i?1:0,w===1&&!i?0:1).sub(axis(0,0,0)).normalize();
  z.lerp(V(-s*.52,.34,.47).normalize(),1-mix).normalize();
  // The palm sits beyond the wrist. The elbow pole flares a little in anticipation.
  const pole=w===0?V(s*(.64+.34*push),-1.21,-.49):V(s*(1.04+.37*push),-.87,-.53);
  const wrist=shoulder=>shoulder.clone().sub(aim).addScaledVector(pole,10);
  const lateral=v=>v.addScaledVector(z,-v.dot(z)).normalize();
  let radial=lateral(wrist(upper.position));
  for(let k=0;k<3;k++){
   const target=aim.clone().addScaledVector(radial,3.6);
   solve(upper,lower,target,pole.clone(),21,20);
   const elbow=V(0,-21,0).applyQuaternion(upper.quaternion).add(upper.position);
   const next=lateral(elbow.sub(aim));
   if(next.lengthSq()>.5)radial=next
  }
  if(track){
   const offset=i?51:21;
   pole.x+=.34*track.frame[offset];pole.y+=.46*track.frame[offset+1];
  }
  if(w===0||track){
   // Parallel transport about the handle. The elbow-based estimate loses a roll axis
   // whenever the forearm and handle line up during a cut.
   if(same&&arm.radial){
    const old=arm.radial.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(arm.axis,z));
    const roll=Math.atan2(old.clone().cross(radial).dot(z),old.dot(radial));
    const allowed=dt*(hit?13:9);
    const turn=T.MathUtils.clamp(roll*(1-Math.exp(-dt*23)),-allowed,allowed);
    radial=old.applyAxisAngle(z,turn).normalize()
   }
   arm.radial=radial.clone();arm.axis=z.clone();
   solve(upper,lower,aim.clone().addScaledVector(radial,3.6),pole.clone(),21,20)
  }else arm.radial=null;
  const basis=new T.Matrix4().makeBasis(radial,V(0,0,0).crossVectors(z,radial),z);
  const toLower=upper.quaternion.clone().multiply(lower.quaternion).invert();
  hand.quaternion.setFromRotationMatrix(basis).premultiply(toLower);
  if(w===0||track){
   // Pronation is a rotation of the radius and ulna along the forearm, not wrist flexion.
   // Swing/twist decomposition keeps the elbow and palm fixed, even when the forearm is vertical.
   const delta=hand.quaternion.clone();
   if(same&&arm.lastFlex)delta.multiply(arm.lastFlex.clone().invert());
   const n=Math.hypot(delta.w,delta.y);
   if(n>1e-6){
    const twist=new T.Quaternion(0,delta.y/n,0,delta.w/n);
    lower.quaternion.multiply(twist);
    toLower.premultiply(twist.invert());
    hand.quaternion.premultiply(twist)
   }
   arm.lastFlex=hand.quaternion.clone()
  }else arm.lastFlex=null;
  const elbow=V(0,-21,0).applyQuaternion(upper.quaternion).add(upper.position);
  hand.position.copy(aim).sub(elbow).applyQuaternion(toLower);
  arm.close(w===2?.1:mix*.92+.08,t);
  if(mix>.9999)error=Math.max(error,body.worldToLocal(hand.getWorldPosition(V())).distanceTo(socket));
  arm.fold(t,flinch,hit?push:run?.4:0)
 }
 return error
}
