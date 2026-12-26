// The cast is generated once per page from recipes: heroine, judge, arsenal and fittings.
import * as T from 'three';
import {contact,link,plantMachine} from '../../11-Animation/src/stance.js';
import {performer,judgeBook,judgeRest} from '../../11-Animation/src/acts.js';
import {expression} from '../../11-Animation/src/expression.js';
import {forge} from './forge.js';
import {heroine} from './heroine.js';
import {judge} from './judge.js';
import {arsenal} from './arsenal.js';
import {fittings,suit} from './fittings.js';
import {repaint} from './costume.js';
const recipes={...heroine,...judge,...arsenal,...fittings};
const bank=new Map();
// 'guardHelm@plated' is the recipe 'guardHelm' in the colours of the plated guard. 'thighL' is the recipe 'thigh' drawn through a mirror; asymmetric kit reads the side.
function shape(key){
 let g=bank.get(key);if(g)return g;
 const [part,skin]=key.split('@'),side=/[LR]\d?$/.test(part),left=side&&part.includes('L'),name=side?part.replace(/[LR](\d?)$/,'$1'):part;
 if(skin==='plated'||skin==='warden'){g=repaint(shape(part+'@rivet'),skin);bank.set(key,g);return g}
 if(skin)suit(skin);
 const [draw,kind=0]=recipes[name]||[];
 if(!draw)throw Error('Unknown mesh '+key);
 const F=forge(kind);
 if(left)F.at(0,0,0,0,0,0,()=>draw(F,-1),-1,1,1);else draw(F,1);
 g=F.mesh();bank.set(key,g);return g
}
export function studio(T,material){
 return (g,key,mat=material)=>{const m=new T.Mesh(shape(key),mat);m.name=key;m.userData.preserve=true;g.add(m);return m}
}
export function courier({joint,body,pelvis,dress}){
 const face=joint(body,0,37.5,2.1),hair=joint(face),fringe=joint(hair),tips=joint(hair),wisp=joint(hair),fly=joint(hair);
 face.scale.setScalar(.95);
 const {surface,animate}=expression();
 dress(face,'face',surface);dress(tips,'hair');dress(fringe,'bang');dress(fringe,'pins');dress(wisp,'curl');dress(fly,'fly');
 dress(body,'jacket');dress(pelvis,'belt');
 const bag=joint(pelvis,12.6,1,5);dress(bag,'camera');
 const ribbons=[],tails=[];
 for(const s of [-1,1]){
  const tie=joint(body,s*1.05,26.9,9.95),end=joint(tie,0,-4.5,0);
  dress(tie,'tie');dress(end,'tieEnd');ribbons.push({s,tie,end});
  const tail=joint(body,7.2*s,5.2,-6.3),hem=joint(tail,0,-6.7,-1.3);
  dress(tail,'tail');dress(hem,'hem');tails.push({s,tail,hem})
 }
 return {face,hair,fringe,tips,wisp,fly,animate,bag,ribbons,tails}
}
// ---- the judge's arms ----
const V=(x,y,z)=>new T.Vector3(x,y,z),down=V(0,-1,0),matrix=new T.Matrix4(),axes=new T.Matrix4(),turn=new T.Quaternion();
const palm=[0,-19,4],upperArm=Math.hypot(4,18,3),foreArm=Math.hypot(...palm);
// Turns the drawn bone, which leans a little, onto the straight one the solver works with.
const straight=(...bone)=>new T.Quaternion().setFromUnitVectors(V(...bone).normalize(),down),wristRest=straight(...palm);
const bone=(q,side,dir)=>{const y=dir.clone().negate(),x=side.clone().addScaledVector(dir,-side.dot(dir)).normalize();return q.setFromRotationMatrix(axes.makeBasis(x,y,V(0,0,0).crossVectors(x,y)))};
// Two rigid bones to a palm in the chest frame. The knuckles turn along the hilt they hold.
function reach(arm,fist,to,pole,s,rest,hilt){
 const d=to.sub(arm.position),l=Math.max(6,Math.min(upperArm+foreArm-.05,d.length()));d.normalize();
 const c=(l*l+upperArm**2-foreArm**2)/(2*l),h=Math.sqrt(Math.max(0,upperArm**2-c*c));
 pole.addScaledVector(d,-pole.dot(d)).normalize();
 const elbow=d.clone().multiplyScalar(c).addScaledVector(pole,h),wrist=d.clone().multiplyScalar(l).sub(elbow).normalize();
 bone(arm.quaternion,V(1,.6*s,0),elbow.clone().normalize()).multiply(rest);
 bone(turn,hilt||V(1,.3*s,.1),wrist).multiply(wristRest);
 fist.quaternion.copy(arm.quaternion).invert().multiply(turn)
}
export function seraph(root,weak,dress,joint){
 const frame=joint(root,0,43,0),heart=joint(frame,0,22,0),sides=[],perform=performer(judgeBook);
 frame.rotation.order=heart.rotation.order='YXZ';
 dress(frame,'frame');dress(heart,'heart');
 weak.target=joint(heart,0,3,12.42);weak.top=joint(heart,0,27,0);
 weak.wings=[];
 for(const s of [-1,1]){
  const suffix=s<0?'L':'R',shield=joint(heart),arm=joint(heart,19*s,8,0),cap=joint(heart,19*s,8,0),fist=joint(arm,4*s,-18,3);
  const leg=joint(frame,s*8,1,0),shaft=joint(leg),foot=joint(root);
  for(const [a,k] of [[shield,'shield'],[arm,'arm'],[cap,'pauldron'],[fist,'fist'],[shaft,'leg'],[foot,'foot']])dress(a,k+suffix);
  const blades=Array.from({length:3},(_,j)=>{
   const h=joint(heart,13*s,7-j*.48,-6);dress(h,'fan'+suffix+j);return h
  });
  const fan=blades[1].children[0].geometry.attributes.position;
  let end=0;
  for(let vertex=1;vertex<fan.count;vertex++)if(fan.getY(vertex)>fan.getY(end))end=vertex;
  weak.wings.push(joint(blades[1],fan.getX(end),fan.getY(end),fan.getZ(end)));
  const blade=joint(fist,...palm);if(s<0){dress(blade,'cleaver');weak.tool=joint(blade,3,58,0)}
  sides.push({s,shield,arm,cap,fist,blades,blade,leg,shaft,foot,rest:straight(4*s,-18,3)});weak.soles.push(foot)
 }
 return (o,f,t,fall)=>{
  const breath=Math.sin(2.1*t),tired=o.stun>0?1:0,sway=Math.abs(f),{power,ahead,side}=o.jolt;
  const {v,at,up}=perform(o,Float32Array.from(Object.keys(judgeRest),name=>judgeRest[name]+({
   y:.6*breath+1.4*sway-5*tired,rx:.02*breath+.05*o.step+.3*tired,ry:.07*f,rz:.05*f,gy:.5*breath,gz:-2.4*f,oz:2.4*f,wing:.05*breath+(o.rage?.3:0)-.25*tired}[name]||0)));
  frame.position.set(v[at.x]+side*power*5,v[at.y]-23*fall-Math.abs(power)*2,v[at.z]+ahead*power*5);
  frame.rotation.y=.34*v[at.ry];
  heart.rotation.set(v[at.rx]+.37*ahead*power+.78*fall,.66*v[at.ry],v[at.rz]-.24*side*power+(o.open>0?.07:0));
  frame.updateMatrix();heart.updateMatrix();
  // From the deck he stands on into the frame of his chest.
  const inside=matrix.copy(frame.matrix).multiply(heart.matrix).invert(),level=new T.Quaternion().setFromRotationMatrix(inside);
  const open=o.shell>0?1-o.shell/3:1,wing=v[at.wing],cross=v[at.cross];
  const el=v[at.el],yaw=v[at.yaw],turned=v[at.face]*Math.PI*.5,c=Math.cos(el),n=Math.sin(el);
  const along=V(c*Math.sin(yaw),n,c*Math.cos(yaw));
  const cut=V(n*Math.sin(yaw),-c,n*Math.cos(yaw)).multiplyScalar(Math.cos(turned)).add(V(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(Math.sin(turned)));
  // The whole blade stays above the deck, whatever the body under it does.
  const grip=V(v[at.gx],Math.max(v[at.gy]-23*fall,62.6*Math.max(0,-n)+6.8*Math.max(0,-cut.y)+.6),v[at.gz]);
  const free=V(v[at.ox],v[at.oy]-23*fall,v[at.oz]).lerp(grip.clone().addScaledVector(along,-8.2),v[at.two]);
  const thumb=along.clone().applyQuaternion(level);
  for(const {s,shield,arm,cap,fist,blades,blade,leg,shaft,foot,rest} of sides){
   shield.position.set(s*open*3.16-(o.cover?s*6:0),open*2.37,0);shield.rotation.z=s*open*.38;
   const level01=v[s<0?at.ar:at.al];
   blades.forEach((b,j)=>{
    const spread=.53+j*.444+wing*(j*.21-.056)+.032*Math.sin(4*t+s+j)+.49*fall;
    b.rotation.set(-.51+.28*wing-.62*fall+1.42*level01+2.86*cross,s*(.19+.13*j)*(1-cross),-s*spread*(1-cross)*(1-.35*level01)+s*cross*(.1+.2*j));
    // Folded, the fans slide forward on their rails and close like a gate in front of him.
    b.position.set(s*(13+5*cross),7-j*.48+7*cross,-6+(21+2.2*j+(s<0?1.1:0))*cross);
    b.scale.set(1.12,1.09+.13*Math.max(0,wing),1)
   });
   // Drive the upper piston to a level boot, including the full crouch before a slam.
   const stride=contact(o,s),lift=v[at.fl]+up[s>0?0:1]*5;
   foot.position.set(s*14.05+stride.dx,foot.userData.plane+stride.up*5.94+lift,stride.dz+v[s>0?at.lf:at.rf]);
   plantMachine(o,foot,foot.position);
   foot.rotation.y=.135*s;
   const d=foot.position.clone().sub(frame.position).applyQuaternion(frame.quaternion.clone().invert()).sub(leg.position);
   link(leg,shaft,d);shaft.scale.y/=17;
   const sword=s<0,hold=sword?1:v[at.two];
   reach(arm,fist,(sword?grip:free).clone().applyMatrix4(inside),V(s*.9,-.5,-.75),s,rest,hold>.5?thumb.clone().multiplyScalar(-s):null);
   cap.quaternion.identity().slerp(arm.quaternion,.42);
   if(sword)blade.quaternion.copy(arm.quaternion).multiply(fist.quaternion).invert().multiply(level).multiply(turn.setFromRotationMatrix(axes.makeBasis(cut,along,V(0,0,0).crossVectors(cut,along))))
  }
 }
}
