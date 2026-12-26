const {buildSync}=require('esbuild'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {Launcher}=require('../../10-Character/src/launcher.js');
const directory=path.resolve(__dirname,'../../12-Rendering/src');
const source=fs.readFileSync(path.join(directory,'actor-renderer.js'),'utf8');
const bundle=buildSync({stdin:{contents:source+
 "\nexport {library,phases,sample} from '../../11-Animation/src/retarget.js';"+
 "\nexport function rig(gun){const scene=new T.Scene(),pose=model(scene,gun),make=foundry({seraph,dress:studio(T,material),T,joint,part,profile,spike,box,oval,band,tube,merge});return {pose,scene,T,make}}",resolveDir:directory},bundle:true,platform:'node',format:'cjs',loader:{'.bin':'base64'},write:false});
const mod={exports:{}};new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require);
const {rig,library,sample,phases}=mod.exports,{T,scene,pose,make}=rig(Launcher),vector=(...args)=>new T.Vector3(...args);
const worst={},measurements={},hashes=new Set();let frames=0,plants=0,hands=0;
const measure=(name,value,frame,minimum=false)=>{
 assert(Number.isFinite(value),name+' '+frame);
 if(!(name in worst)||(minimum?value<measurements[name]:value>measurements[name])){measurements[name]=value;worst[name]=frame}
};
function bottom(foot){
 let low=Infinity;
 foot.traverse(child=>{
  if(!child.geometry)return;
  const matrix=child.matrixWorld.elements,position=child.geometry.attributes.position;
  for(let index=0;index<position.count;index++)low=Math.min(low,matrix[1]*position.getX(index)+matrix[5]*position.getY(index)+matrix[9]*position.getZ(index)+matrix[13]);
 });return low;
}
function mob(id){
 const kind=id<79?0:id<85?1:id<91?2:0;
 return {kind,id,step:1,roll:0,a:0,x:0,y:0,shellMax:id>=97?3:id>=91?1:0,crown:id>=97,sluice:true,moving:[73,79,85,91,97].includes(id)};
}
const actors=new Map();
function auditEnemy(id,frame,motion,enemy){
 const key=enemy.crown?'seraph':enemy.shellMax&&!enemy.kind?'plated':['guard','hound','lantern'][enemy.kind];
 if(!actors.has(key))actors.set(key,make(scene,key));
 const actor=actors.get(key),fit=Launcher.fit(enemy);
 enemy.motion=motion;enemy.gait=enemy.moving?motion.age/motion.span:0;enemy.step=+enemy.moving;enemy.shell=enemy.shellMax;
 enemy.x=enemy.gait*fit.stride;
 actor.pose(enemy,motion.age/60,fit);actor.pivot.updateMatrixWorld(true);
 for(const foot of actor.weak.soles){
  measure('minSoleCm',bottom(foot),frame,true);
  const at=foot.getWorldPosition(vector());assert(at.toArray().every(Number.isFinite));
  const height=at.y-foot.userData.plane;
  const position=at.clone().add(vector(enemy.x/fit.scale,0,enemy.y/fit.scale));
  if(height<.00001&&foot.contact!=null&&motion.age){measure('plantSlideCm',position.distanceTo(foot.contact),frame);plants++}
  foot.contact=height<.00001?(foot.contact??position):null;
  if(!motion.age)foot.contact=null;
 }
}
function auditPlayer(actor,weapon,frame,time,scale){
 pose(actor,weapon,time,scale,actor.slow);
 const gear=pose.gear[weapon],socket=pose.sockets;
 const tip=gear.localToWorld(weapon===1?vector(...Launcher.tip):vector(0,0,weapon===0?95:0));
 const tipWorld=vector(actor.x+tip.x*scale,tip.y*scale,actor.y+tip.z*scale);
 const point=value=>vector(value.x,value.height,value.y);
 measure('socketError',tipWorld.distanceTo(point(socket.tip)),frame);
 if(actor.previousTip)measure('historyError',actor.previousTip.distanceTo(point(socket.previousTip)),frame);
 actor.previousTip=tipWorld;
 measure('tipClearanceCm',tip.y,frame,true);
 for(const [index,arm] of pose.arms.entries()){
  const {upper,lower,hand}=arm,foot=pose.legs[index].foot;
  const shoulder=upper.getWorldPosition(vector()),elbow=lower.getWorldPosition(vector()),wrist=hand.localToWorld(vector(3.6,0,0));
  const bend=elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow))*180/Math.PI;
  const label=frame+'/'+index;
  measure('minBend',bend,label,true);measure('maxBend',bend,label);
  measure('wristCm',Math.abs(elbow.distanceTo(wrist)-20),label);
  if(weapon!==2){
   const anchor=weapon===0?gear.localToWorld(vector(0,0,index?-13.74:.36)):gear.localToWorld(vector(0,index?-9.46:-9.24,index?15:0));
   measure('gripCm',anchor.distanceTo(hand.getWorldPosition(vector())),label);hands++;
  }
  const sole=bottom(foot),ground=foot.getWorldPosition(vector()).add(vector(actor.x/scale,0,actor.y/scale));
  measure('minSoleCm',sole,label,true);
  if(sole<.02){
   assert(socket.feet[index].grounded,label);
   actor.anchors[index]??=ground;
   measure('plantSlideCm',ground.distanceTo(actor.anchors[index]),label);plants++;
  }else actor.anchors[index]=null;
  const leg=pose.legs[index];
  const knee=leg.shin.getWorldPosition(vector()),hip=leg.thigh.getWorldPosition(vector());
  const flex=knee.clone().sub(hip).angleTo(foot.getWorldPosition(vector()).sub(knee))*180/Math.PI;
  measure('maxKnee',flex,label);measure('minKnee',flex,label,true);
 }
}
assert(library.length>=85);
for(const clip of library){
 const {id,count,keys}=clip;
 hashes.add(require('node:crypto').createHash('sha256').update(keys).digest('hex'));
 assert(count>=16&&keys.length===75*count);
 const edges=phases(id,.37);assert.equal(edges.length,6);assert(edges.every((edge,index)=>!index||edge>edges[index-1]));
 const stages=new Set();
 for(let age=0;age<=120;age++){
  const track=sample({id,age,span:120,contact:44});stages.add(track.section);assert(track.frame.every(Number.isFinite));
  if(track.section===2)assert.equal(track.force,1);
 }
 assert.equal(stages.size,5);
 const span=60,enemy=mob(id);
 const modes=id<=18?[0,1,2]:id<=72?[Math.floor((id-19)/18)]:[0];
 for(const weapon of modes){
  const actor={x:0,y:0,a:0,hp:180,max:180,stride:0,strideDistance:0,attackTime:1,anchors:[],combo:(id-19)%18+1};
  actor.moving=id>=3&&id<=8;actor.slow=id===3;
  const heading=id===5?Math.PI:id===6?Math.PI/2:id===7?Math.PI/4:0;
  actor.stride=heading;actor.vx=actor.moving?Math.cos(heading)*282:0;actor.vy=actor.moving?Math.sin(heading)*282:0;
  for(let age=0;age<=span;age++){
   const motion={id,age,span,contact:22,loop:[1,2,3,4,5,6,7,22,40,58,73,79,85,91,97].includes(id)};
   const frame='A'+String(id).padStart(3,'0')+'/'+weapon+'/'+age;
   if(id>=73)auditEnemy(id,frame,motion,enemy);
   else{
    const step=actor.moving?(actor.slow?133:282)/60:0;
    actor.x+=step*Math.cos(heading);actor.y+=step*Math.sin(heading);actor.strideDistance+=step;
    Object.assign(actor,{motion,dashAngle:heading,dashing:id>=11&&id<=14?.14:0,attack:id>18&&!motion.loop?1-age/span:0,action:'attack',strike:0});
    auditPlayer(actor,weapon,frame,age/60,1.52);
   }
   frames++;
  }
 }
}
const {Engine,pilot,pick,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
let dynamicFrames=0;
const activeMobs=new Map();
for(const weapon of [0,1,2]){
 const run=Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
 const actor=run.p;actor.anchors=[];
 for(let index=0;index<6000&&run.status!=='dead'&&run.status!=='win';index++){
  if(run.status==='choice'){Engine.choose(run,pick(run));continue}
  const input=pilot(run);input.held=!!input.fire&&!actor.drawReady;
  input.special=input.special&&(!actor.cd||actor.clash>0||actor.reprise>0);
  const events=Engine.tick(run,input,dt);
  const frame='live/A'+actor.motion.id+'/'+weapon+'/'+index;
  auditPlayer(actor,weapon,frame,run.time,1.52);
  for(const enemy of run.enemies){
   const key=enemy.crown?'seraph':enemy.shellMax&&!enemy.kind?'plated':['guard','hound','lantern'][enemy.kind],fit=Launcher.fit(enemy);
   const ref=weapon+'-'+enemy.id;
   if(!activeMobs.has(ref))activeMobs.set(ref,make(scene,key));
   const machine=activeMobs.get(ref);
   machine.pose(enemy,run.time,fit);machine.pivot.updateMatrixWorld(true);
   for(const foot of machine.weak.soles){
    const sole=bottom(foot),label='live/A'+enemy.motion.id+'/'+weapon+'/'+index+'/'+enemy.id;
    measure('minSoleCm',sole,label,true);
    if(sole<.02){
     const world=foot.getWorldPosition(vector()).add(vector(enemy.x/fit.scale,0,enemy.y/fit.scale));
     foot.contact??=world;measure('plantSlideCm',world.distanceTo(foot.contact),label);plants++;
    }else foot.contact=null;
   }
  }
  if(weapon===1&&events.some(item=>item.type==='shot')){
   const muzzle=Launcher.position(run,actor.strike),tip=pose.sockets.tip;
   measure('muzzleError',Math.hypot(muzzle.x-tip.x,muzzle.y-tip.y),frame);
  }
  dynamicFrames++;
 }
 assert.equal(run.status,'win');
}
assert.equal(hashes.size,library.length);
const result={clips:library.length,distinct:hashes.size,frames,dynamicFrames,plants,hands,measurements,worst};
console.log(result);
assert(measurements.plantSlideCm<.5&&measurements.minSoleCm>=-.05&&measurements.gripCm<.01&&measurements.wristCm<.01);
assert(measurements.minBend>1&&measurements.maxBend<155&&measurements.maxKnee<155&&measurements.minKnee>1);
assert(measurements.socketError<1e-6&&measurements.historyError<1e-6&&measurements.tipClearanceCm>0);
assert(measurements.muzzleError<.01);
fs.mkdirSync('.cache/proof',{recursive:true});fs.writeFileSync('.cache/proof/l4-motion.json',JSON.stringify(result,null,2));
console.log('PASS motion',library.length,'clips');
