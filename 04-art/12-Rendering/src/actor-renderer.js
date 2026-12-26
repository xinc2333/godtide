// Articulated courier. +Z faces the target. Distances are model centimetres.
// Geometry is merged by joint. The illustration sheets never supply motion frames.
import * as T from 'three';
import { beginDisplay,whiteFlash,recoilPose,rimPalette,stageLight } from '../../11-Animation/src/feedback.js';
import {locomotion} from '../../11-Animation/src/locomotion.js';
import {poseGear, sample, sockets, spine} from '../../11-Animation/src/retarget.js';
import {swordPose,swordPhase} from '../../11-Animation/src/greatsword.js';
import {studio,courier,seraph} from '../../10-Character/src/bridge.js';
import {glove,fitArms} from '../../11-Animation/src/grip.js';
import {sleeve} from '../../11-Animation/src/textiles.js';
import {foundry} from '../../10-Character/src/wardens.js';
import {socketFrame,targetFrame} from './socket-frame.js';
import {moods} from './actor-light.js';
const {sin,cos,PI,abs,min,max,floor}=Math,TAU=2*PI;
const vec=(...p)=>new T.Vector3(...p),up=vec(0,1,0);
const ink=0x111720,light=0xf1f4f5,skin=0xffd4bc,orange=0xf24518;
const material=new T.ShaderMaterial({
 vertexColors:true,side:T.DoubleSide,uniforms:{channel:{value:vec(.18,.9,.8)},heat:{value:0},neckTurn:{value:0},
  atlas:{value:new T.Vector2(768,768)},texels:{value:1},heroEdge:{value:vec(.3,.28,.21)},bossEdge:{value:vec(.44,.6,.7)},guardEdge:{value:vec(.21,.3,.35)},
  sun:{value:vec(-.51,.71,.51)},litTint:{value:vec(1,1,1)},dimTint:{value:vec(.49,.565,.678)}},
 vertexShader:`attribute float strand;varying vec3 tint,n,p;varying float lockType;
 void main(){tint=color;n=normalMatrix*normal;p=position;lockType=strand;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 tint,n,p;varying float lockType;uniform vec3 channel;uniform float heat;uniform float neckTurn;
 uniform vec2 atlas;uniform float texels;uniform vec3 heroEdge,bossEdge,guardEdge,sun,litTint,dimTint;
 void main(){
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  float k=dot(N,sun),row=atlas.x-gl_FragCoord.y/texels;
  bool large=row<atlas.y,boss=large&&gl_FragCoord.x>=768.*texels,crew=large&&!boss;
  // The courier keeps her own colours in any light: her shaded side stays bright and warm.
  vec3 warmth=crew?mix(vec3(1.),litTint,.5):litTint,dim=crew?mix(vec3(.7,.68,.76),dimTint,.34):dimTint;
  float high=max(tint.r,max(tint.g,tint.b)),low=min(tint.r,min(tint.g,tint.b));
  bool lampGlass=high>.955&&high-low>.3;
  float line=smoothstep(.08,.145,k),rim=1.-smoothstep(.04,.39,abs(N.z));
  vec3 cold=tint*dim+vec3(.013,.024,.045);
  vec3 lit=mix(cold,tint*warmth,line);
  if(lockType< -2.5){
    // Cast steel: a cooler underside, a broad top plane and a narrow bevel reflection.
    float face=smoothstep(.11,.19,k),gleam=smoothstep(.74,.82,k);
    lit=tint*mix(dim,warmth*vec3(.93,.95,.97),face);
    lit+=vec3(.07,.092,.128)*gleam+vec3(.116,.124,.14)*smoothstep(.927,.963,k);
    if(lampGlass||high>.98)lit=tint*1.03;
  }else if(lockType< -1.5){
    float brushed=.965+.035*sin(p.y*2.3+sin(p.x*.7)*.6);
    float plane=smoothstep(-.3,.3,k)*.36+smoothstep(.28,.62,k)*.64;
    lit=tint*mix(dim*vec3(.82,.84,.92),warmth*vec3(1.,1.,1.06),plane)*brushed;
    lit+=vec3(.13,.145,.16)*smoothstep(.66,.9,k)+vec3(.24,.22,.19)*smoothstep(.915,.965,k);
    lit+=vec3(.02,.05,.1)*smoothstep(.2,.85,N.x)*smoothstep(-.5,.3,N.y);
    if(lampGlass||high>.98)lit=tint*1.06;
  }else if(lockType<-.5){
    // The occluded half of the neck follows the chin as the head turns.
    float edge=31.42+.39*abs(p.x-3.4*neckTurn)-.22*p.x;
    float shadow=smoothstep(edge-.21,edge+.18,p.y);
    lit=mix(vec3(.958,.739,.648),vec3(.692,.422,.411),.17+.78*shadow);
    lit*=.86+.16*smoothstep(-.63,.64,k);
  }else if(lockType>.5){
    // The fraction of the lock type runs across each lock, so partings, strand lines
    // and the light band follow the hair instead of the axes of the head.
    float a=clamp((lockType-1.)/.44,0.,1.),cut=smoothstep(-.12,.13,k+.1*sin(a*9.4));
    lit=tint*mix(vec3(.6,.5,.58),vec3(1.1,1.02,.95),cut);
    float ends=1.-smoothstep(-1.8,9.6+1.8*sin(a*12.6),p.y);
    lit=mix(lit,mix(vec3(.74,.21,.06),vec3(1.,.45,.12),cut),ends*ends*.4+ends*.56);
    float wave=p.y-16.9+1.5*abs(fract(a*2.5)-.5)+.5*sin(p.x*.5+p.z*.4);
    float band=smoothstep(-1.3,-1.1,wave)*(1.-smoothstep(.55,.8,wave))*smoothstep(.12,.4,k);
    lit+=vec3(.42,.27,.16)*band*(.6+.4*step(.35,fract(a*5.)));
    float groove=abs(fract(a*4.+.12*sin(p.y*.35))-.5);
    lit*=1.-.2*(1.-smoothstep(.03,.05+fwidth(a)*4.,groove))*smoothstep(-3.,6.,p.y);
    lit*=1.-.3*smoothstep(.36,.5,abs(a-.5))*(1.-ends);
    lit+=vec3(.12,.07,.04)*smoothstep(.5,.9,k);
    lit+=vec3(.2,.08,.03)*rim*max(0.,.21-N.x)*cut;
    if(lockType>1.5)lit=mix(tint*.87,tint*1.08,max(.0,k));
  }else{
    lit+=vec3(.044,.052,.076)*smoothstep(.83,.88,k);
    if(tint.r>.96&&tint.b>.66&&tint.g<.88)lit=mix(tint*vec3(.91,.75,.75),tint,smoothstep(-.4,.14,k));
    if(tint.r>.9&&tint.g<.59)lit=mix(lit,tint,.87);
    if(tint.g>.84&&tint.r<.23)lit=channel;
    if(tint.r>.96&&tint.g>.8&&tint.b<.62)lit=tint;
  }
  float bevel=1.-smoothstep(.10,.39+min(.08,fwidth(N.z)),abs(N.z));
  float facingLight=smoothstep(-.22,.52,N.y+.68*sign(sun.x)*N.x);
  vec3 edgeTint=large?(boss?bossEdge:heroEdge):guardEdge;
  lit+=edgeTint*bevel*facingLight*(lockType>.5&&lockType<1.5?.16:boss?1.12:.88);
  lit+=vec3(.69,.167,.023)*heat*(max(.0,-N.x)*.64+rim*.69);
  gl_FragColor=vec4(lit,1.);
 }`
});
function joint(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function part(parent,c,geometry,x,y,z){
 const m=new T.Mesh(geometry);m.position.set(x,y,z);m.userData.pigment=c;parent.add(m);return m
}
const DUMMY_GEO=new T.BufferGeometry();
let cachedGeos=null,geoCursor=0,recordingGeos=null;
const box=(g,c,x,y,z,w,h,d)=>part(g,c,cachedGeos?DUMMY_GEO:new T.BoxGeometry(w,h,d),x,y,z);
function oval(g,c,x,y,z,w,h,d){
 const a=part(g,c,cachedGeos?DUMMY_GEO:new T.SphereGeometry(1,16,10),x,y,z);a.scale.set(w,h,d);return a
}
function tube(g,c,points,r){
 if(cachedGeos)return part(g,c,DUMMY_GEO,0,0,0);
 return part(g,c,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),points.length*3,r,6,false),0,0,0)
}
function band(g,c,y,top,bottom,h,z=.88){
 const a=part(g,c,cachedGeos?DUMMY_GEO:new T.CylinderGeometry(top,bottom,h,12),0,y,0);a.scale.z=z;return a
}
function spike(g,c,p,q,r,depth=1){
 if(cachedGeos)return part(g,c,DUMMY_GEO,0,0,0);
 const a=vec(...p),b=vec(...q),mid=a.clone().lerp(b,.5);
 const m=part(g,c,new T.ConeGeometry(r,a.distanceTo(b),6),...mid.toArray());
 m.scale.z=depth;m.quaternion.setFromUnitVectors(up,b.sub(a).normalize());return m
}
function merge(g){
 if(cachedGeos){
  let count=0;
  for(const m of g.children.slice()){
   if(m.isGroup){merge(m);continue}
   if(m.userData.preserve)continue;
   g.remove(m);count++
  }
  if(count){
   const geo=cachedGeos[geoCursor++];
   if(geo)g.add(new T.Mesh(geo,material))
  }
  return
 }
 const pos=[],norm=[],color=[],strand=[];
 for(const m of g.children.slice()){
  if(m.isGroup){merge(m);continue}
  if(m.userData.preserve)continue;
  m.updateMatrix();
  const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geom.applyMatrix4(m.matrix);
  const {position,normal}=geom.attributes,c=m.userData.pigment;
  for(let i=0;i<position.count;i++){
   strand.push(m.userData.strand||0);
   pos.push(position.getX(i),position.getY(i),position.getZ(i));
   norm.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   color.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
  }
  g.remove(m);m.geometry.dispose();geom.dispose()
 }
 if(pos.length){
  const mesh=new T.BufferGeometry();
  for(const [k,v] of Object.entries({position:pos,normal:norm,color}))mesh.setAttribute(k,new T.Float32BufferAttribute(v,3));
  mesh.setAttribute('strand',new T.Float32BufferAttribute(strand,1));
  mesh.computeBoundingBox();
  if(recordingGeos)recordingGeos.push(mesh);
  g.add(new T.Mesh(mesh,material))
 }
}
// Tapered shells for a clean jaw, cuffs, hair locks and bevels. Each row is y, rx, rz, x, z.
function profile(g,c,rows,n=16){
 if(cachedGeos)return part(g,c,DUMMY_GEO,0,0,0);
 const vertices=[],index=[];
 for(const [y,rx,rz,x=0,z=0] of rows){
  const b=vertices.length/3;
  for(let j=0;j<n;j++){
   const a=TAU*j/n;vertices.push(x+rx*sin(a),y,z+rz*cos(a));
   if(b){const u=b+j,v=b+(j+1)%n;index.push(u-n,v-n,u,v-n,v,u)}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setIndex(index);geo.computeVertexNormals();return part(g,c,geo,0,0,0)
}
function weapons(root,dress){
 const sword=joint(root),bow=joint(root),orb=joint(root),grip=joint(sword),ribbon=joint(sword,0,0,-21);
 // The handle recipe runs along +Y; the rig carries the blade along +Z.
 grip.rotation.x=PI/2;dress(grip,'sword');dress(bow,'bow');dress(orb,'orb');dress(ribbon,'tassel');
 return {gear:[sword,bow,orb],ribbon}
}
function model(scene,gun){
 const root=joint(scene),pelvis=joint(root,0,52,0),body=joint(pelvis,0,3,0);
 const dress=studio(T,material),legs=[],arms=[];
 const {face,hair,fringe,tips,wisp,fly,animate,bag,ribbons,tails}=courier({joint,body,pelvis,dress});
 for(const s of [-1,1]){
  const thigh=joint(pelvis,s*7,0,0),shin=joint(thigh,0,-33,0),foot=joint(shin,0,-32,0);
  const suffix=s<0?'L':'R';
  dress(thigh,'thigh'+suffix);dress(shin,'shin'+suffix);dress(foot,'boot'+suffix);
  legs.push({thigh,shin,foot});
  const upper=joint(body,s*13.7,24.2,0),lower=joint(upper,0,-21,0),hand=joint(lower,0,-20,0);
  dress(upper,'sleeve'+suffix);
  const close=glove({T,hand,s,joint,oval,box,tube,ink,light,skin,orange});
  arms.push({upper,lower,hand,close,lock:0})
 }
 const {gear,ribbon}=weapons(root,dress);merge(root);
 for(const [i,arm] of arms.entries())sleeve(body,arm,i?1:-1,material.uniforms.heat);
 // Rotate the upper and lower bones in the parent's frame to meet a planted foot or grip.
 const down=vec(0,-1,0);
 function solve(upper,lower,target,pole,a,b){
  const d=target.sub(upper.position),l=min(a+b-.001,max(1.01,d.length()));d.normalize();
  const c=(l*l+a*a-b*b)/(2*l);
  const elbow=pole.addScaledVector(d,-pole.dot(d)).normalize().multiplyScalar(Math.sqrt(max(0,a*a-c*c))).addScaledVector(d,c);
  upper.quaternion.setFromUnitVectors(down,elbow.clone().normalize());
  lower.quaternion.copy(upper.quaternion).invert().multiply(new T.Quaternion().setFromUnitVectors(down,d.multiplyScalar(l).sub(elbow).normalize()))
 }
 // Carry the departing pose into the next action in local space. The grip is resolved
 // before arm IK so a transition cannot pull a hand away from the weapon.
 let owner,branch='',began=0,previousTime=0,previousU=0;
 let lag=0,velocity=0,bend=0,bendSpeed=0;
 const joints=[root,pelvis,body,face,hair,bag,ribbon,...gear,fringe,tips,wisp,fly];
 const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 const residuals=joints.map(node=>({node,position:vec(),rotation:new T.Quaternion(),prev:vec(),velocity:vec()}));
 const travel=locomotion(legs,solve);
 function pose(p,w,t,scale,walk){
  const dash=p.dashing>0,hit=!dash&&p.attack>0,run=p.moving&&!dash;
  const u=hit?1-p.attack/p.attackTime:0;
  const fireNow=w===1&&p.boltReleasedAt===t;
  const heading=p.vx||p.vy?Math.atan2(p.vy,p.vx):p.stride??p.a;
  const drift=Math.atan2(sin(heading-p.a),cos(heading-p.a));
  const steer=run&&!dash&&!hit&&!fireNow&&!p.drawReady?1.18*sin(drift):0;
  const faceAngle=fireNow?p.strike:dash?p.dashAngle:hit?p.strike:p.a+steer;
  const guard=hit&&p.pose==='guard',release=hit&&p.pose==='release',counter=hit&&p.pose==='counter';
  const injury=1-min(1,(p.flinch||0)/.24);
  const flinch=min(1,injury*6)*Math.pow(1-injury,.88)*(1.2+.18*cos(injury*8));
  const angle=(p.hurtAngle??faceAngle+PI)-faceAngle,side=-sin(angle),back=cos(angle);
  const attack=hit&&p.action==='attack',art=hit&&p.action==='execution';
  const id=[w,p.motion?.id??(dash?'dash':hit?(p.pose||p.action)+p.combo:run?'run':'rest')].join();
  const same=owner===(p.owner||p)&&t>=previousTime&&t-previousTime<.28;
  const seconds=t-previousTime,loc=travel.timing(p,same,seconds,scale,walk||p.slow,dash);
  const track=p.motion?sample(p.motion,p.motion.id>=3&&p.motion.id<=7?loc.phase:undefined):null;
  const {step,blend:move}=loc;
  const change=same&&(branch!==id||hit&&u<previousU-.03);
  if(change||!same){
   began=change?t:t-1;
   for(const [i,m] of residuals.entries()){
    m.position.copy(m.node.position);m.rotation.copy(m.node.quaternion);
    m.speed=m.velocity.clone().clampLength(0,163);

   }
  }
  const clock=t-began,fade=len=>same&&len>0?1-smooth(clock/len):0;
  const continuePose=(node,duration)=>{
   const m=residuals.find(q=>q.node===node);
   const k=fade(duration);
   if(k){
    node.position.lerp(m.position,k).addScaledVector(m.speed,k*clock*(1-clock/duration));
    node.quaternion.slerp(m.rotation,k)
   }
   if(seconds>.001&&same)m.velocity.copy(node.position).sub(m.prev).divideScalar(seconds);
   else if(!same)m.velocity.set(0,0,0);
   m.prev.copy(node.position)
  };
  const sign=p.combo===2?-1:1,heavy=p.combo===3||!attack;
  const contact=track&&p.motion.contact?p.motion.contact/p.motion.span:art?p.finishKey:attack&&p.contact?p.contact/(p.attackTime||.28):guard?0:.08;
  const bladePhase=hit&&w===0?swordPhase(u,contact,heavy):null;
  const gather=hit?smooth(u/max(.05,contact*.65)):0;
  const radius=min(.212,contact||.1);
  const swing=u<=contact?.5*smooth((u-contact+radius)/radius):.5+.5*smooth((u-contact)/(heavy?.236:.214));
  const settle=hit?smooth((u-.56)/.44):0;
  const push=hit?sin(PI*smooth(min(1,u+.16*gather))):0;
  const brace=hit?sin(PI*smooth(u/max(.03,contact))):0;
  // Hips lead the shoulder turn. The previous swing scalar rotated the whole
  // torso around its centre and made the blade look wrist-driven. These phase
  // markers keep a short load, a decisive drive and a readable follow-through.
  const turnScale=counter?1.08:release?1.12:heavy?1.18:1;
  const cutYaw=bladePhase?sign*turnScale*(.16*bladePhase.pre+.72*bladePhase.follow-.34*bladePhase.settle):0;
  const yaw=guard?1.2-.2*push:hit&&w===0?cutYaw:0;
  const elapsed=t-(p.boltReleasedAt??-1);
  const recoiling=w===1&&!dash&&elapsed>=0&&elapsed<.15;
  const kick=recoiling?(p.boltImpulse||1)*smooth(elapsed*60)*(1-smooth((elapsed-.017)/.084)-.085*sin(PI*smooth((elapsed-.09)/.06))):0;
  const legacyBlade=!track&&w===0;
  const blend=legacyBlade&&hit?min(.083,contact*p.attackTime*.75):
   track?.blade?.burst||recoiling?0:hit?min(.067,contact*p.attackTime*.48):dash?.035:track?.id>=8&&track.id<=10?.043:.105;
  const desired=PI/2-faceAngle;
  const turn=desired-root.rotation.y;
  const eased=same&&!hit&&!dash&&!change?root.rotation.y+Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-seconds*22)):desired;
  root.rotation.set(0,eased,0,'YXZ');
  const shift=hit?(gather-settle):0;
  const ride=move*(1-.22*push);
  const hips=72.25+.22*sin(t*3);
  if(track||dash)spine(track,pelvis,body,face,loc,steer,dash,Math.sign(turn)||1);
  else{
  pelvis.position.set(loc.sway*ride+(hit?sign*(2.64*shift-1.15*brace):0),
    hips+(loc.height-hips)*move-(hit&&w!==1?(5.2*push+(heavy?6:3.3)*brace)*(1-move):0),hit?shift*2.94-brace*2.55:0);
  pelvis.rotation.y=(hit&&w===0?-yaw*.135+.085*sign*push:-.094)*(1-.58*move)+loc.yaw*ride;
  pelvis.rotation.z=loc.roll*ride;
  body.rotation.set(loc.pitch+(hit&&w!==1?(.17*push-.105*brace)*(1-move):0),
   (hit&&w===0?-yaw*.28:.166)-loc.yaw*ride*1.51,
   (hit?-.107*sign*push:0)-loc.roll*ride*1.27,'YXZ');
  pelvis.position.y-=4*flinch;
  body.rotation.x+=back*flinch*.41;body.rotation.z-=side*flinch*.37;
  body.rotation.y+=side*flinch*.19;pelvis.rotation.x=.012*move+.13*flinch*back;
  if(guard){pelvis.position.y-=3;body.rotation.y=-.34;body.rotation.x=.28}
  if(counter)body.rotation.z=-.29*push;
  if(hit&&w===2){body.rotation.y=-.35+.71*push;body.rotation.x+=.14*push*(1-move)}
  if(bladePhase){
   // The pelvis begins the turn before the shoulders. A small forward lean at
   // the drive and a controlled release on follow-through keep the elbows open
   // around the load-bearing line rather than collapsing into the chest.
   const hipLead=sign*turnScale*(.17*bladePhase.pre+.24*bladePhase.follow-.17*bladePhase.settle);
   const shoulderLag=sign*turnScale*(.05*bladePhase.pre+.19*bladePhase.follow-.13*bladePhase.settle);
   pelvis.rotation.y+=hipLead;
   body.rotation.y+=shoulderLag;
   body.rotation.x+=(-.095*bladePhase.drive+.075*bladePhase.follow)*(1-move);
  }
  face.rotation.set(-.25-body.rotation.x,-body.rotation.y*.64-pelvis.rotation.y*.75,.014*sin(t*2.6)-.12*sign*brace);
  if(art&&contact>0){
   const pre=smooth(u/contact),thrust=smooth((u-contact+.075)/.15);
   body.rotation.x+=.22*(1-pre)-.07*thrust;
   face.rotation.x+=.34*(1-pre)-.19*pre+.085*thrust;
   face.rotation.z-=.12*pre;
  }
  face.rotation.x+=.15*flinch;face.rotation.z-=.18*side*flinch;
  }
  const near=hit?Math.exp(-Math.abs(u-contact)*(art?8:12)):0;
  const heat=max(flinch*.51,(w===0?.78:.38)*near,art?.43*smooth(u*3):0);
  material.uniforms.heat.value=heat;
  const narrow=art?1-smooth((u-.016)/.066):0;
  const resolve=art?smooth((u-.047)/.076)*(1-smooth((u-.168)/.11)):0;
  const effort=art?.32+.68*smooth((u-.138)/.15)*(1-settle):hit?.65+.35*near:dash?.84:run?.25:0;
  const eyes=art?-.72+.92*smooth((u-.028)/.078):sin(face.rotation.y)+.15*sin(2.33*t);
  if(art){face.rotation.y+=.156-.31*resolve;face.rotation.x-=.146*resolve}
  if(hit&&!art)face.rotation.y+=sign*.135*near;
  if(flinch>.001){body.rotation.y+=.068*side*flinch;face.rotation.x+=.16*flinch*back}
  const drag=hit?sin(PI*min(1,max(0,u-contact+.04)*1.5)):0;
  // Damped secondary joints settle on simulation time, including pauses and hit-stop.
  const torque=sign*drag+.76*side*flinch+(dash?.54:run?.25*cos(step):0);
  const surge=(run?.45:dash?.92:0)+.54*drag+.35*flinch+.22*resolve;
  if(!same){lag=torque;bend=surge;velocity=bendSpeed=0}
  for(let left=seconds;same&&left>0;left-=1/120){
   const h=min(left,1/120);
   velocity+=((torque-lag)*575-velocity*27)*h;lag+=h*velocity;
   bendSpeed+=((surge-bend)*360-bendSpeed*22)*h;bend+=h*bendSpeed
  }
  const breeze=.5+.5*sin(t*1.7)*sin(t*.63+1);
  for(const {s,tie,end} of ribbons){
   tie.rotation.set(-.15-.28*bend,.15*lag,s*.28+.25*lag);
   end.rotation.set(.055-.18*bend,.26*lag,.16*lag+.05*sin(t*3+s))
  }
  for(const {s,tail,hem} of tails){
   tail.rotation.set(.06+.36*bend+.05*breeze,-.29*s,.05*s+.13*lag);
   hem.rotation.set(.16+.74*bend+(.06+.07*breeze)*sin(3.8*t+s),.32*lag,.19*lag+.08*s)
  }
  hair.rotation.z=.022*sin(4.1*t)+(dash?.11:run?.064*cos(step):drag*sign*.19);
  hair.rotation.x=.03*sin(t*5)+(dash?.17:run?.09+.08*sin(step*2):drag*.22);
  fringe.rotation.set(-.033*drag+.022*sin(4*t),.035*sign*drag,-.069*flinch);
  tips.rotation.set(.16*drag+(run?.11:dash?.16:.0),-.29*sign*drag,.05*sin(5*t)*(.6+.8*breeze));
  const flare=art?.46+.55*resolve:0;
  tips.rotation.x+=.12*flare-.13*flinch;
  tips.rotation.y-=.11*flare+.09*flinch*side+.14*lag;
  wisp.rotation.z=.146*sin(t*5.2)+.38*drag+.19*flare;
  fly.rotation.set(.34*bend+.13*flare+.05*sin(4.5*t),-.19*flare-.46*lag+.092*side*flinch,
    (.04+.05*breeze)*sin(5*t+.55)-.17*flinch+.086*flare);
  continuePose(fly,blend+.113);
  continuePose(fringe,blend+.023);continuePose(tips,blend+.074);continuePose(wisp,blend+.055);
  bag.rotation.x=(run?.16:.046)*sin(run?step:t*3)+.27*bend;bag.rotation.z=-.3+.105*lag;
  const lockFacing=!legacyBlade&&(fireNow||dash||hit);
  continuePose(root,lockFacing?0:blend);
  // Commit the hips into a reversal over several steps, including a dash cancelled into an attack.
  if(same&&pose.facing&&!lockFacing){
   const turn=pose.facing.angleTo(root.quaternion),limit=seconds*(hit?22:15);
   if(turn>limit)root.quaternion.slerp(pose.facing,1-limit/turn)
  }
  pose.facing=root.quaternion.clone();
  continuePose(pelvis,blend);
  continuePose(body,blend);continuePose(face,blend);continuePose(hair,blend+.031);continuePose(bag,blend+.046);
  if(recoiling){
   const brace=1-smooth(elapsed/.13);
   pelvis.position.z+=(4.6-pelvis.position.z)*brace;
   pelvis.position.x*=1-.78*brace;
   body.rotation.x+=(.109+.009*move+.008*sin(2*step)*move-body.rotation.x)*brace;
   body.rotation.y+=(-pelvis.rotation.y-.06+.055*cos(step)*move-body.rotation.y)*brace;
   body.rotation.z*=1-.78*brace;
   body.rotation.x-=.045*kick;body.rotation.y+=.15*kick;
   face.rotation.x+=(-.18-body.rotation.x-face.rotation.x)*brace;face.rotation.y-=.1*kick;
  }
  material.uniforms.neckTurn.value=face.rotation.y;
  animate(p,t,effort,flinch,narrow,art?.93*resolve:p.reprise>0?.39:0,eyes,heat,near,fringe.rotation,hair.rotation);
  travel.feet(loc,{p,scale,root,pelvis,dash,hit,w,shift,push,sign,settle,same,seconds,track});
  const weapon=gear[w];gear.forEach((v,i)=>v.visible=i===w);
  if(track){
   poseGear(track,weapon,w,pelvis.position.y,gun);
   if(!w){ribbon.rotation.x=.32*sin(7*t)+drag*1.1;ribbon.rotation.z=sign*drag*.73;continuePose(ribbon,.091)}
  }else if(w===0){
   swordPose(weapon,{p,hit,guard,release,counter,art,contact,u,dash,loc,t,hips:pelvis.position.y,flinch,side});
   ribbon.rotation.x=.32*sin(7*t)+drag*1.1;
   ribbon.rotation.z=sign*drag*.73;
   continuePose(ribbon,.091)
  }else if(w===1){
   const recoil=art?max(0,u-contact):u,kick=hit?sin(PI*min(1,recoil*1.67))*(1-recoil):0;
   if(hit){
    weapon.position.set(...gun.grip);weapon.position.z-=8*kick;
    weapon.rotation.set(-.16*kick,0,.044*kick,'YXZ');
    if(art&&u<contact)weapon.rotation.x=.32*brace
   }else{
    weapon.position.set(-9,pelvis.position.y+8,18);
    weapon.rotation.set(run?.28:.44,-.36,-.34)
   }
  }else{
   weapon.position.set(-33+push*23,pelvis.position.y+30+4*sin(t*5)+25*push,17+push*23);weapon.rotation.set(.43+push,t*3+3*push,.4*t);
   if(art){weapon.position.set(4,58+6*push,48+11*push);weapon.rotation.set(0,-1.03,t*4)}
  }
  if(flinch&&w===1&&!fireNow){
   weapon.position.y+=6.1*flinch;
   weapon.position.x+=side*6.5*flinch;
   weapon.rotation.x-=.26*flinch
  }
  continuePose(weapon,recoiling?0:blend);
  if(recoiling){
   const ready=1-smooth((elapsed-.092)/.058);
   weapon.position.lerp(vec(...(track?gun.firingGrip:gun.grip)),ready);
   weapon.quaternion.slerp(new T.Quaternion(),ready);
   weapon.position.z-=11*kick;
   weapon.rotation.x-=.28*kick;weapon.rotation.z+=.1*kick;
  }
  if(w===0){
   // Limit the first-frame acceleration of a new guard or reversal, including cancelled swings.
   if(same&&pose.lastBlade&&branch.startsWith('0,')&&!track?.blade?.burst){
    const {rotation,position}=pose.lastBlade;
    const sweep=rotation.angleTo(weapon.quaternion);
    const speed=(track?.blade?82:hit?35:22)*seconds;
    if(sweep>speed)weapon.quaternion.slerp(rotation,1-speed/sweep);
    const reach=position.distanceTo(weapon.position);
    const maxReach=seconds*(track?.blade?1280:499);
    if(reach>maxReach)weapon.position.lerp(position,1-maxReach/reach)
   }
  }
  if(!w&&weapon.rotation.x>0){
   const safePitch=Math.asin(min(1,max(0,weapon.position.y-10)/95));
   weapon.rotation.x=min(safePitch,weapon.rotation.x);
  }
  owner=p.owner||p;branch=id;previousTime=t;previousU=u;
  root.updateMatrixWorld(true);
  pose.gripError=fitArms(T,{arms,body,weapon,w,hit,art,run,step,flinch,side,push,same,dt:seconds,t,solve,root,fireNow,track});
  if(w===0)pose.lastBlade={rotation:weapon.quaternion.clone(),position:weapon.position.clone()};
  root.updateMatrixWorld(true);
  pose.sockets=sockets(pose,p,scale,weapon,w,gun,same);
  return [weapon.localToWorld(vec(0,0,0)),weapon.localToWorld(w===1?vec(...gun.tip):vec(0,0,w===2?0:95)),weapon.localToWorld(vec(13,0,3)),bag.getWorldPosition(vec()),...legs.map(x=>x.foot.getWorldPosition(vec()))]
 }
 return Object.assign(pose,{root,face,gear,body,arms,legs})
}
export function create(gun){
 for(const [kind,{color,strength}] of Object.entries(rimPalette)){
  const tint=new T.Color(color).convertLinearToSRGB();
  material.uniforms[kind+'Edge'].value.set(tint.r,tint.g,tint.b).multiplyScalar(strength);
 }
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true});
 const width=768,size=350,pivot=221;
 renderer.setSize(width,width,false);renderer.setClearColor(0,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-size/2,size/2,pivot,pivot-size,1,1100);
 camera.position.set(...gun.camera);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const pose=model(scene,gun);
 const target=new T.WebGLRenderTarget(width,width,{depthTexture:new T.DepthTexture(width,width),samples:4});
 // Layout units stay 768 / 384 per cell. `texels` is how many texels one unit gets,
 // so sockets, tests and hit logic never see the density of the drawing surface.
 let texels=1,tier=2,spanUnits=width,heightUnits=width;
 const lampCount=24,lamps=Array.from({length:lampCount},()=>new T.Vector4()),lampTints=Array.from({length:lampCount},()=>vec());
 let emitters=[];
 const post=new T.Scene(),postCamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
 // Per cell: x = heat of a hit, y = assembly (1 to 0 while arriving) or -breakup (0 to -1).
 const marks=new Float32Array(256);
 const inkPass=new T.ShaderMaterial({uniforms:{dims:{value:new T.Vector2(width,width)},layoutInfo:{value:new T.Vector4()},marks:{value:marks},keyDir:{value:new T.Vector2()},fillDir:{value:new T.Vector2()},keyLight:{value:vec()},fillLight:{value:vec()},rgb:{value:target.texture},depthMap:{value:target.depthTexture},rim:{value:new T.Vector3(1,.74,.34)},soft:{value:0},relief:{value:1},lamps:{value:lamps},lampTints:{value:lampTints}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`#define look(map,uv) textureLod(map,uv,0.)
 uniform sampler2D rgb,depthMap;
 uniform vec3 rim;
 uniform vec2 dims;
 uniform vec4 layoutInfo;
 uniform vec4 marks[64];
 uniform vec2 keyDir,fillDir;
 uniform vec3 keyLight,fillLight;
 uniform float soft,relief;
 uniform vec4 lamps[${lampCount}];
 uniform vec3 lampTints[${lampCount}];
 varying vec2 st;
 // Lamps are the only saturated colours at full strength.
 float ember(vec3 c){float h=max(c.r,max(c.g,c.b));return smoothstep(.93,.985,h)*smoothstep(.3,.45,h-min(c.r,min(c.g,c.b)));}
 // Irregular cells: centre of the nearest plate and the distance to its edge.
 vec3 shard(vec2 p,float size,float seed){
  vec2 cell=floor(p/size),best=vec2(0.);float a=1e9,b=1e9;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 id=cell+vec2(float(x),float(y)),c=(id+.5+.42*sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)))+seed*2.1))*size;
   float d=distance(p,c);
   if(d<a){b=a;a=d;best=c;}else if(d<b)b=d;
  }
  return vec3(best,b-a);
 }
 void main(){
  vec2 pixel=vec2(st.x,1.-st.y)*dims;
  bool ordinary=pixel.y>=layoutInfo.x;
  bool hero=pixel.x<768.&&pixel.y<768.;
  float tile=ordinary?384.:768.;
  vec2 origin=vec2(0.,ordinary?layoutInfo.x:0.);
  vec2 cell=floor((pixel-origin)/tile);
  vec2 start=origin+cell*tile;
  vec2 lo=(vec2(start.x,dims.y-start.y-tile)+.5)/dims;
  vec2 hi=lo+(tile-1.)/dims;
  float slot=ordinary?1.+layoutInfo.y+cell.y*layoutInfo.z+cell.x:cell.y*layoutInfo.w+cell.x;
  vec4 mark=slot>=0.&&slot<64.?marks[int(slot)]:vec4(0.);
  vec2 at=st;float seam=0.;
  if(mark.y!=0.){
   // The body as an exploded drawing: irregular plates slide together on arrival,
   // glowing along the welds, and spring apart when the machine dies.
   vec2 spot=pixel-start,hub=vec2(tile*.5,tile*.46);float cut=tile*.082,q=abs(mark.y),spread=mark.y>0.?1.+.62*q*q:1.+.95*q*(1.7-q);
   if(mark.y<0.)spot.y-=q*q*tile*.09;
   vec3 near=shard(hub+(spot-hub)/spread,cut,slot);
   vec2 from=near.xy+(hub+(spot-hub)/spread-near.xy)*spread;
   vec3 own=shard(from,cut,slot);
   float dice=fract(sin(dot(near.xy,vec2(12.99,78.23)))*4375.85),due=1.;
   if(mark.y>0.){due=(1.-mark.y)*1.75-clamp((tile*.68-near.y)/(tile*.56),0.,1.)*.5-dice*.24;seam=(1.-smoothstep(0.,.6,due))*.55+(1.-smoothstep(.5,2.6,own.z/tile*384.))*(1.-smoothstep(.55,1.,1.-mark.y));}
   if(due<=0.||distance(own.xy,near.xy)>.5){gl_FragColor=vec4(0.);return;}
   at=vec2(start.x+from.x,dims.y-start.y-from.y)/dims;
   at=clamp(at,lo,hi);
  }
  vec4 center=look(rgb,at),color=center;
  if(soft>0.){
   vec2 delta=vec2(1.35)/dims;
   vec4 across=look(rgb,clamp(at+vec2(delta.x,0.),lo,hi))+look(rgb,clamp(at-vec2(delta.x,0.),lo,hi));
   across+=look(rgb,clamp(at+vec2(0.,delta.y),lo,hi))+look(rgb,clamp(at-vec2(0.,delta.y),lo,hi));
   color=mix(center,center*.66+across*.085,soft);
  }
  float big=hero?1.:ordinary?.86:1.9,shade=0.,form=1.;
  if(center.a>.5){
   float depth=look(depthMap,at).r;
   float nearest=depth;
   vec2 radius=vec2(hero?1.7:ordinary?1.45:2.1)/dims;
   for(int index=0;index<4;index++){
    nearest=min(nearest,look(depthMap,clamp(at+vec2(radius.x,0.),lo,hi)).r);
    radius=vec2(-radius.y*dims.y/dims.x,radius.x*dims.x/dims.y);
   }
   float difference=depth-nearest;
   float spread=clamp(fwidth(difference)*.5,.0013,.0038);
   float line=smoothstep(.0068-spread,.0068+spread,difference);
   bool pin=hero&&center.r>.62&&center.g<.23&&center.b<.29;
   if(relief>0.&&!pin){
    // Opposite depth taps cancel on any flat plane. What is left is curvature:
    // positive in a seam or under a plate, negative along a worn metal edge.
    float cavity=0.,edge=0.;vec2 slope=vec2(0.);
    for(int ring=0;ring<2;ring++){
     float reach=(ring==0?2.4:7.5)*big,unit=1099./(reach*.4557);
     for(int k=0;k<4;k++){
      float a=float(k)*.7854+(ring==0?0.:.39);
      vec2 way=vec2(cos(a),sin(a)),o=way*reach/dims;
      float near=look(depthMap,clamp(at+o,lo,hi)).r,far=look(depthMap,clamp(at-o,lo,hi)).r;
      if(near>.9999)near=depth;
      if(far>.9999)far=depth;
      float bend=(depth*2.-near-far)*unit;
      cavity+=smoothstep(.12,1.5,bend)*(1.-smoothstep(5.,13.,bend))*(ring==0?.42:.58);
      if(ring==0){edge+=smoothstep(.34,1.3,-bend)*(1.-smoothstep(3.4,8.,-bend));slope+=way*clamp((near-far)*unit*.5,-2.4,2.4)*.5;}
     }
    }
    vec3 normal=normalize(vec3(slope,1.));
    form=.5+.5*dot(normal,normalize(vec3(-.4,.62,.68)));
    float lit=max(color.r,max(color.g,color.b)),fire=hero?0.:ember(center.rgb);
    bool flesh=hero&&color.r>.72&&color.g>.48&&color.b>.4&&color.r>color.b*1.12;
    shade=min(1.,cavity*.36)*(flesh?.34:hero?.62:.95)*(1.-fire);
    color.rgb*=mix(vec3(1.),flesh?vec3(.78,.55,.53):vec3(.27,.31,.46),shade*relief);
    // Bevels catch the north lamps. Paint, cloth and skin stay matte.
    float sky=smoothstep(-.35,.7,normal.y+.42*sign(keyDir.x)*normal.x);
    if(!hero)color.rgb+=mix(vec3(.34,.38,.42),keyLight*.55,.5)*min(1.,edge*.6)*(.22+.78*sky)*(1.-fire)*relief*(.45+.55*lit);
    else color.rgb+=vec3(.1,.1,.11)*min(1.,edge*.5)*sky*(flesh?.25:1.)*relief;
    // Warm deck light under every overhang, strongest near the feet.
    float ground=clamp((pixel.y-start.y)/tile-(hero?.36:.3),0.,.34)*2.9;
    color.rgb+=(vec3(.06,.05,.045)+fillLight*.07)*max(-normal.y,0.)*ground*relief;
    color.rgb*=1.-(hero?.1:.3)*ground*(1.-fire)*relief;
    // The key lamp and the water light of the act cut every silhouette out of the
    // deck from opposite sides. The courier gets the strongest pair.
    float turn=pow(1.-normal.z,1.35);
    float warm=turn*max(0.,dot(normal.xy,keyDir)),cold=turn*max(0.,dot(normal.xy,fillDir));
    color.rgb+=((hero?mix(keyLight,rim,.4)*1.12:keyLight*.42)*warm+fillLight*cold*(hero?.78:.4))*(flesh?.5:1.)*(1.-.6*shade)*relief;
    if(hero){
     // Dark cloth keeps its folds: lift the shadows by facing, never the paint.
     color.rgb+=vec3(.062,.078,.108)*form*form*(1.-smoothstep(.1,.55,lit))*relief;
     if(!flesh)color.rgb*=1.+.1*form*relief;
    }
    if(!hero){
     vec3 heat=vec3(0.);vec2 r=vec2(4.4*big)/dims;
     for(int k=0;k<6;k++){float a=float(k)*1.0472;vec3 c=look(rgb,clamp(at+vec2(cos(a),sin(a))*r,lo,hi)).rgb;heat+=c*ember(c);}
     color.rgb+=heat*.075*(1.-fire);
    }
    if(slot>=0.&&slot<float(${lampCount})){
     vec4 lamp=lamps[int(slot)];
     if(lamp.w>.004){
      float wrap=max(0.,dot(normal,lamp.xyz)*.82+.18),shine=pow(max(0.,dot(normal,normalize(lamp.xyz+vec3(0.,0.,1.)))),hero?9.:22.);
      float graze=pow(1.-normal.z,1.4)*max(0.,dot(normal.xy,lamp.xy));
      // Signal orange gets brighter under any light but never drifts to yellow.
      float paint=flesh?0.:smoothstep(.28,.55,color.r-color.b)*smoothstep(.1,.28,color.r-color.g);
      vec3 base=color.rgb,bright=base+lampTints[int(slot)]*lamp.w*(wrap*wrap*(base*1.15+.07)+shine*(hero?.12:.4)+graze*.75)*(1.-.7*shade);
      float top=min(1.04,max(bright.r,max(bright.g,bright.b)));
      color.rgb=mix(bright,base*top/max(.05,base.r)+vec3(.03),paint*.9);
     }
    }
   }
   color.rgb=mix(color.rgb,vec3(.048,.042,.078)*color.a,line*(hero?.86:.92));
   if(mark.x>0.&&!pin){
    // A struck machine flashes white for two frames, her own body glows red. Seams and ink all stay.
    float value=dot(color.rgb,vec3(.3,.56,.14)),body=smoothstep(.02,.72,value*(.45+.55*form));
    vec3 cool=vec3(.62,.03,.09),hot=vec3(1.,.42,.36);
    vec3 forge=!hero?mix(color.rgb*.42+vec3(.66,.61,.54),vec3(1.,.97,.9),body):color.rgb*(.62+.3*body)+mix(cool,hot,body)*(.3+.5*body)+(hero?vec3(.5,.2,.2):vec3(.3))*pow(1.-clamp(form*1.02,0.,1.),2.)*1.4*(1.-shade);
    color.rgb=mix(color.rgb,forge,mark.x*(1.-line*.85)*(1.-.4*shade));
   }
   if(mark.y>0.)color.rgb=mix(color.rgb,vec3(1.,.22,.25),min(1.,seam)*.8*(1.-line*.6));
   else if(mark.y<0.){
    // Crimson light dies first, then the shell chars.
    float q=-mark.y,dying=hero?0.:ember(center.rgb);
    color.rgb=mix(color.rgb,vec3(.16,.02,.05),dying*smoothstep(.1,.6,q+.12*sin(q*70.)))*(1.-.5*q);
   }
  }
  if(color.a<.999){
   vec2 reach=vec2(ordinary?2.1:hero?2.7:3.2)/dims;
   vec2 diag=reach*.70710678;
   float edge=0.;
   for(int index=0;index<4;index++){
    edge+=look(rgb,clamp(at+vec2(reach.x,0.),lo,hi)).a;
    edge+=look(rgb,clamp(at+diag,lo,hi)).a;
    reach=vec2(-reach.y*dims.y/dims.x,reach.x*dims.x/dims.y);
    diag=vec2(-diag.y*dims.y/dims.x,diag.x*dims.x/dims.y);
   }
   float alpha=smoothstep(0.,.37,edge*.125)*(1.-color.a)*.95;
   vec3 border=hero?mix(vec3(.04,.07,.12),rim,.14):vec3(.018,.041,.063);
   color+=vec4(border*alpha,alpha);
  }
  gl_FragColor=vec4(min(color.rgb,vec3(color.a)),color.a);
 }`});
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),inkPass));
 const rawMake=foundry({seraph,dress:studio(T,material),T,joint,part,profile,spike,box,oval,band,tube,merge});
 const geomCache=new Map();
 function make(scene,key){
  if(key==='seraph'){
   const actor=rawMake(scene,key),blade=actor.pivot.getObjectByName('cleaver');
   if(blade)actor.weak.cleaver=joint(blade,2,36,0);
   return actor;
  }
  const cached=geomCache.get(key);
  if(cached){
   cachedGeos=cached;geoCursor=0;
   try{return rawMake(scene,key)}finally{cachedGeos=null;geoCursor=0}
  }
  const list=[];recordingGeos=list;
  try{const actor=rawMake(scene,key);geomCache.set(key,list);return actor}finally{recordingGeos=null}
 }
 const cast=new Map(),mobs=new Map();
 for(const warmKey of ['guard','plated','warden','hound','lantern','seraph']){
  cast.set(warmKey,[make(scene,warmKey)])
 }
 const used=new Map(),scratchOff=vec(),scratchLoc=vec(),scratchProj=vec();
 // Enemy cells share one render target. The player occupies tile 0 at (0, 0).
 // Large cells use independent 2x2 (768px) slots and ordinary cells spill into
 // as many 384px rows as the device limit permits. This keeps every live actor
 // in the three-cel surface when waves exceed the old two-row limit.
 const maxTexture=Math.max(width,Number(gl.getParameter(gl.MAX_TEXTURE_SIZE))||width);
 const extended=camera.clone();
 const inverse=camera.quaternion.clone().invert();
 let sampled=null,lastRender=null,canvasDirty=true,lamplight='';
 const unitKey=o=>{
  if(o.crown)return 'seraph';
  if(o.kind===0)return o.warden?'warden':o.shellMax?'plated':'guard';
  return ['guard','hound','lantern'][o.kind]||null
 };
 const visualScale=o=>o.sluice?1:.72;
 const unitFit=(o,key)=>{
  return gun.fit(o)||{scale:2.4,hit:o.r||24,stance:(o.r||24)*1.7,stride:110,head:164,strike:92,shadow:86,atlas:1.52}
 };
 const unitCell=o=>gun.cell(o);
 function solveFrame(p,w,t,scale,walk){
  // A 144 Hz display often paints the same 60 Hz simulation sample several times.
  // Reuse the solved transforms, including the elbow poles and planted feet, during hit-stop.
  if(!sampled||sampled.owner!==p||sampled.t!==t||sampled.w!==w||sampled.scale!==scale||sampled.walk!==walk||
      sampled.attack!==p.attack||sampled.angle!==p.a||sampled.stride!==p.strideDistance||sampled.flinch!==p.flinch)
   sampled={owner:p,t,w,scale,walk,attack:p.attack,angle:p.a,stride:p.strideDistance,flinch:p.flinch,nodes:pose(p,w,t,scale,walk),frame:socketFrame(p,w,pose.sockets)};
  return sampled.frame;
 }
 // Every bright effect on the deck is also a light. Emitters use projected world
 // coordinates; the strongest few are blended into one direction per actor.
 const lampWay=vec();
 function shine(slot,x,y,core=0){
  const lamp=lamps[slot];if(!lamp)return;
  let total=0;const tint=lampTints[slot].set(0,0,0);lampWay.set(0,0,0);
  for(const e of emitters){
   const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy),reach=e.radius*2.3+70;
   if(d>=reach)continue;
   const fall=(1-d/reach)**2*e.power;
   total+=fall;tint.x+=e.r*fall;tint.y+=e.g*fall;tint.z+=e.b*fall;
   lampWay.x+=dx/(d+34)*fall;lampWay.y-=dy/(d+34)*fall;
  }
  if(slot&&core){total+=core;tint.x+=core;tint.y+=.36*core;tint.z+=.1*core;lampWay.y-=.35*core}
  if(total<.01)return;
  tint.multiplyScalar(1/total);lampWay.multiplyScalar(1/total);lampWay.z=.42;lampWay.normalize();
  lamp.set(lampWay.x,lampWay.y,lampWay.z,min(.92,total*.85));
 }
 const probes=new Map();
 function probeTarget(enemy,time){
  const key=unitKey(enemy);
  if(!key)return null;
  if(!probes.has(key))probes.set(key,make(scene,key));
  const actor=probes.get(key),fit=gun.fit(enemy);
  actor.pose(enemy,time,fit);recoilPose(actor,enemy);actor.pivot.updateMatrixWorld(true);
  return targetFrame(actor,enemy,fit.scale*visualScale(enemy));
 }
 function render(p,w,t,scale,hue,rank,enemies,walk=false){
  if(gl.isContextLost())return null;
  solveFrame(p,w,t,scale,walk);
  const q=[];
  for(const world of sampled.nodes){scratchProj.copy(world).project(camera);q.push(p.x+scratchProj.x*size*.5*scale,p.y*.68+(size*(1-scratchProj.y)*.5-pivot)*scale)}
  const soles=sampled.nodes.slice(4).map(v=>[v.x*scale,v.z*scale*.68]);
  const eLen=enemies?enemies.length:0;
  const feedbackVersion=beginDisplay();
  if(!canvasDirty&&lastRender&&lastRender.feedbackVersion===feedbackVersion&&lastRender.t===t&&lastRender.owner===p&&lastRender.w===w&&lastRender.scale===scale&&
      lastRender.walk===walk&&lastRender.rank===rank&&lastRender.drawReady===!!p.drawReady&&
      lastRender.attack===p.attack&&lastRender.angle===p.a&&lastRender.stride===p.strideDistance&&lastRender.flinch===p.flinch&&
      lastRender.h0===hue[0]&&lastRender.h1===hue[1]&&lastRender.h2===hue[2]&&lastRender.eLen===eLen){
   let sameEnemies=true;
  for(let i=0;i<eLen;i++)if(enemies[i]!==lastRender.enemies[i]||enemies[i].fall!=null){sameEnemies=false;break}
   if(sameEnemies)return {canvas,q,sockets:pose.sockets,gripError:pose.gripError,soles,x:-size*.5*scale,y:-pivot*scale,size:size*scale,tile:width*texels,mobs}
  }
  inkPass.uniforms.rim.value.fromArray(hue);
  material.uniforms.channel.value.fromArray(p.drawReady?[.69,1,.92]:rank>=3?hue:[.18,.9,.8]);
  const live=enemies?.filter(o=>unitKey(o))||[];
  const largeCount=live.reduce((n,o)=>n+(o.crown?1:0),0);
  const normalCount=live.length-largeCount;
  // Large cells stay in an independent strip to the right of tile 0. Ordinary
  // cells start on the first row below the occupied large strip, allowing the
  // layout to use the full texture width on devices with a 4096px cap while
  // keeping every canvas dimension within MAX_TEXTURE_SIZE.
  const largeCols=largeCount?max(1,min(largeCount,floor((maxTexture-width)/768))):0;
  const largeRows=largeCount?Math.ceil(largeCount/largeCols):0;
  const ordinaryStartY=max(width,largeRows*768);
  const ordinaryCapacity=max(1,floor(maxTexture/384));
  const ordinaryCols=normalCount?min(ordinaryCapacity,max(largeCols?4:3,Math.ceil(Math.sqrt(normalCount*1.6)))):0;
  inkPass.uniforms.layoutInfo.value.set(ordinaryStartY,largeCount,ordinaryCols,largeCols);
  if(lamplight!==stageLight.mood){
   lamplight=stageLight.mood;const m=moods[lamplight],u=material.uniforms,v=inkPass.uniforms;
   u.sun.value.set(...m.sun).normalize();u.litTint.value.set(...m.lit);u.dimTint.value.set(...m.dim);
   v.keyDir.value.set(...m.keyDir);v.fillDir.value.set(...m.fillDir);v.keyLight.value.set(...m.key);v.fillLight.value.set(...m.fill)
  }
  marks.fill(0);marks[0]=whiteFlash(0);
  for(const lamp of lamps)lamp.w=0;
  if(tier)shine(0,p.x,p.y*.68-62*scale);
  const normalRows=normalCount?Math.ceil(normalCount/ordinaryCols):0;
  const rowsHeight=max(width,largeRows*768,ordinaryStartY+normalRows*384);
  const span=max(spanUnits,width,ordinaryCols*384,width+largeCols*768);
  const height=max(heightUnits,rowsHeight);
  material.uniforms.atlas.value.set(height,ordinaryStartY);
  if(span>width||height>width){
   extended.left=camera.left;
   extended.right=size*(span/width-.5);
   extended.top=camera.top;
   extended.bottom=pivot-size*(height/width);
   extended.updateProjectionMatrix();extended.updateMatrixWorld()
  }else{
   extended.copy(camera);extended.updateProjectionMatrix();extended.updateMatrixWorld()
  }
  // Twelve sharp enemies must not cost more than six: the crowd shares the budget.
  const crowded=normalCount>(texels>1.6?6:4);
  const wanted=min(maxTexture/span,maxTexture/height,[1,1.5,crowded?1.5:2][tier]);
  if(spanUnits!==span||heightUnits!==height||texels!==wanted){
   spanUnits=span;heightUnits=height;texels=wanted;material.uniforms.texels.value=texels;
   inkPass.uniforms.soft.value=texels>1.2?0:1;
   renderer.setSize(Math.round(span*texels),Math.round(height*texels),false);target.setSize(canvas.width,canvas.height);
   inkPass.uniforms.dims.value.set(span,height)
  }
  for(const items of cast.values())for(const a of items)a.pivot.visible=false;
  mobs.clear();
  let largeSlot=0,normalSlot=0;
  if(enemies){
   used.clear();
   for(const o of live){
    const key=unitKey(o);if(!key)continue;
    const largeCell=o.crown;
    let group=cast.get(key);
    if(!group){group=[];cast.set(key,group)}
    const idx=used.get(key)||0;used.set(key,idx+1);
    const actor=group[idx]??(group[idx]=make(scene,key));
    const fit=unitFit(o,key),{tile,base,density}=unitCell(o);
     const sx=largeCell
       ? width+(largeSlot%largeCols)*768
       : (normalSlot%ordinaryCols)*384;
    const sy=largeCell
      ? Math.floor(largeSlot++/largeCols)*768
       : ordinaryStartY+Math.floor(normalSlot++/ordinaryCols)*384;
    scratchOff.set((sx+tile/2)*size/width-size/2,pivot-(sy+base)*size/width,0).applyQuaternion(camera.quaternion);
    actor.pivot.visible=true;
    actor.pivot.position.copy(scratchOff);
    actor.pivot.scale.setScalar(density*size/width);
    const visual=o.sluice?o:{...o,shell:o.shell??1,shellMax:o.shellMax??1};
    const slot=largeCell?largeSlot:largeCount+normalSlot;
    if(slot<64){
     marks[slot*4]=o.crown?(o.ward>0?0:.42*whiteFlash(o.id)):whiteFlash(o.id);
     marks[slot*4+1]=o.fall>0?-min(1,o.fall):o.spawn>.22?min(1,(o.spawn-.22)/(o.boss?1.66:o.lord?.94:.49)):0;
    }
    if(tier)shine(slot,o.x,o.y*.68-fit.head*.42,largeCell?o.ward>0?.08:.3+.1*sin(t*2.6):0);
    actor.pose(visual,t,fit);recoilPose(actor,o);
    actor.pivot.updateMatrixWorld(true);
    const scale=visualScale(o),k=fit.scale/density*scale,invScale=fit.scale/actor.pivot.scale.x;
    scratchLoc.setFromMatrixPosition(actor.weak.target.matrixWorld).sub(actor.pivot.position).applyQuaternion(inverse).multiplyScalar(invScale);
    const cx=scratchLoc.x*scale,cy=-scratchLoc.y*scale;
    scratchLoc.setFromMatrixPosition(actor.weak.top.matrixWorld).sub(actor.pivot.position).applyQuaternion(inverse).multiplyScalar(invScale);
    const weak=actor.weak.target.getWorldPosition(vec()).sub(actor.pivot.position).multiplyScalar(invScale*scale);
    const normal=o.pushAngle??o.a+PI;
    const hit={x:o.x+weak.x,y:o.y+weak.z,height:weak.y};
    let landings;
    for(const foot of actor.weak.soles){
     const data=foot.userData;
     if(data.anchor&&!data.supported&&data.lastOwner===o&&o.moving&&!o.rush&&!o.dead&&!o.air){
      (landings??=[]).push({x:data.anchor.x*fit.scale,y:data.anchor.z*fit.scale});
     }
     data.supported=!!data.anchor;data.lastOwner=o;
    }
    const soles=actor.weak.soles.map(foot=>{
     scratchLoc.setFromMatrixPosition(foot.matrixWorld).sub(actor.pivot.position).multiplyScalar(invScale*scale);return [scratchLoc.x,scratchLoc.z*.68]
    });
    scratchLoc.setFromMatrixPosition(actor.weak.top.matrixWorld).sub(actor.pivot.position).applyQuaternion(inverse).multiplyScalar(invScale);
    const record={soles,sx:sx*texels,sy:sy*texels,k:k/texels,tile:tile*texels,base:base*texels,landings,center:[cx,cy],head:scratchLoc.y*scale,hit,normal:{x:-cos(normal),y:-sin(normal),height:0}};
    const project=node=>{
     scratchLoc.setFromMatrixPosition(node.matrixWorld).sub(actor.pivot.position).applyQuaternion(inverse).multiplyScalar(invScale*scale);
     return [o.x+scratchLoc.x,o.y*.68-scratchLoc.y];
    };
    if(actor.weak.tool)record.tool=project(actor.weak.tool);
    if(o.crown){
     record.wings=actor.weak.wings.map(project);
     record.cleaver=actor.weak.cleaver&&project(actor.weak.cleaver);
    }
    mobs.set(o,record);
   }
  }
  const activeOrdCols=normalSlot?min(ordinaryCols,normalSlot):0;
  const activeLargeCols=largeSlot?min(largeCols,largeSlot):0;
  const activeNormalRows=normalSlot?Math.ceil(normalSlot/ordinaryCols):0;
  const activeLargeRows=largeSlot?Math.ceil(largeSlot/largeCols):0;
   const activeSpan=enemies?max(width,width+activeLargeCols*768,activeOrdCols*384):width;
   const activeHeight=enemies?max(width,activeLargeRows*768,ordinaryStartY+activeNormalRows*384):width;
  const useScissor=activeSpan<span||activeHeight<height;
  const scissorY=height-activeHeight; // WebGL scissor origin is the bottom edge.
  target.scissorTest=false;
  renderer.setRenderTarget(target);renderer.setScissorTest(false);renderer.clear();
  target.scissorTest=useScissor;
  if(useScissor)target.scissor.set(0,scissorY*texels,activeSpan*texels,activeHeight*texels);
  renderer.setScissorTest(useScissor);
  if(useScissor)renderer.setScissor(0,scissorY*texels,activeSpan*texels,activeHeight*texels);
  renderer.render(scene,extended);
  target.scissorTest=false;
  renderer.setRenderTarget(null);renderer.setScissorTest(false);renderer.clear();
  renderer.setScissorTest(useScissor);
  if(useScissor)renderer.setScissor(0,scissorY*texels,activeSpan*texels,activeHeight*texels);
  renderer.render(post,postCamera);
  if(useScissor)renderer.setScissorTest(false);
  canvasDirty=false;
  lastRender={feedbackVersion,owner:p,t,w,scale,walk,rank,drawReady:!!p.drawReady,attack:p.attack,angle:p.a,stride:p.strideDistance,flinch:p.flinch,
   h0:hue[0],h1:hue[1],h2:hue[2],eLen,enemies:eLen?enemies.slice():[]};
  return {canvas,q,sockets:pose.sockets,gripError:pose.gripError,soles,x:-size*.5*scale,y:-pivot*scale,size:size*scale,tile:width*texels,mobs}
 }
 return {render,solveFrame,target:probeTarget,
  detail(level){const next=level==='low'?0:level==='medium'?1:2;if(next!==tier){tier=next;const samples=tier?4:0;if(target.samples!==samples){target.dispose();target.samples=samples}inkPass.uniforms.relief.value=tier?1:0;canvasDirty=true}},
  light(list){emitters=list}}
}
