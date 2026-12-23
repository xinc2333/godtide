// Sample the actual Three.js rig without a renderer or a browser. Nothing here ships in engine_core.
const {buildSync}=require('esbuild'),fs=require('node:fs'),path=require('node:path');
const cwd=path.resolve(__dirname,'../../..'),out=path.join(cwd,'.cache/generated');
const source=fs.readFileSync(path.join(cwd,'04-art/12-Rendering/src/actor-renderer.js'),'utf8').replace('root,face,gear,body,arms,legs})','root,face,gear,body,arms,legs,pelvis,fringe,tips,wisp,hair,bag,fly,ribbons,tails,ribbon})');
const b=buildSync({stdin:{contents:source+'\nexport function studioRig(){return {T,pose:model(new T.Scene(),{})}}',resolveDir:path.join(cwd,'04-art/12-Rendering/src')},bundle:true,loader:{'.bin':'base64'},write:false,format:'cjs',platform:'node'});
const m={exports:{}};new Function('module','exports','require',b.outputFiles[0].text)(m,m.exports,require);
const {pose,T}=m.exports.studioRig(),V=(...c)=>new T.Vector3(...c),Q=()=>new T.Quaternion();
const a=Math.PI/2,actor={x:0,y:0,a,hp:225,max:225,stride:a,strideDistance:0},stages=[],names=new Map();
const round=x=>Math.round(x*10000)/10000,frameData=[],metrics={hands:0,gripCm:0,wristCm:0,minSoleCm:1e4,plantSlideCm:0,plants:0,tipClearanceCm:1e4,fastestWrist:0,fastestPalm:0,elbowStep:0,minBend:180,maxBend:0};
const prev=[{},{}],watch=[];
function sample(i,moving,walk,angle,heading,move,attack,combo,u,contact,flinch=0,dash=false){
 const scale=walk?1.4:1.52,dt=1/60,dur=[.275,.288,.382][combo-1]||.27;
 const dx=move*Math.cos(heading),dy=move*Math.sin(heading);
 Object.assign(actor,{a:angle,stride:heading,moving,vx:dx*60,vy:dy*60,x:actor.x+dx,y:actor.y+dy,strideDistance:actor.strideDistance+move,attackTime:dur,attack:attack?dur-u:0,contact,combo,action:'attack',strike:angle,dashing:dash?.08:0,dashAngle:heading,flinch,hurtAngle:angle+2.42});
 pose(actor,0,i*dt,scale,walk);
 const blade=pose.gear[0],tip=blade.localToWorld(V(0,0,95));
 metrics.tipClearanceCm=Math.min(metrics.tipClearanceCm,tip.y);
 for(let k=0;k<2;k++){
  const {upper,lower,hand}=pose.arms[k],{foot}=pose.legs[k];
  const wrist=hand.localToWorld(V(3.6,0,0)),elbow=lower.getWorldPosition(V()),shoulder=upper.getWorldPosition(V());
  const h=hand.getWorldPosition(V()),socket=blade.localToWorld(V(0,0,k?-13.74:.36));
  const q=hand.quaternion.clone(),dev=Math.abs(wrist.distanceTo(elbow)-20);
  const bend=elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow))*180/Math.PI;
  metrics.hands++;
  metrics.wristCm=Math.max(metrics.wristCm,dev);
  metrics.gripCm=Math.max(metrics.gripCm,h.distanceTo(socket));
  metrics.minBend=Math.min(metrics.minBend,bend);
  metrics.maxBend=Math.max(metrics.maxBend,bend);
  const shoe=foot.children[0].geometry.attributes.position,pt=foot.getWorldPosition(V()),mat=foot.matrixWorld.elements;
  let y=Infinity;
  for(let j=0;j<shoe.count;j++)y=Math.min(y,mat[1]*shoe.getX(j)+mat[5]*shoe.getY(j)+mat[9]*shoe.getZ(j)+mat[13]);
  metrics.minSoleCm=Math.min(metrics.minSoleCm,y);
  const world=pt.add(V(actor.x/scale,0,actor.y/scale)),flat=y<.02&&Math.abs(mat[9])<.002;
  const v=prev[k].q?q.angleTo(prev[k].q)*180/Math.PI:0;
  if(v>55||dev>.2||tip.y<0||bend>155||y<-.05)watch.push([i,k,v,dev,bend,tip.y,y].map(round));
  metrics.fastestWrist=Math.max(v,metrics.fastestWrist);
  if(moving&&flat&&prev[k].flat&&((i>=41&&i<=71)||(i>=86&&i<=201))){
   metrics.plants++;
   metrics.plantSlideCm=Math.max(metrics.plantSlideCm,world.distanceTo(prev[k].world))
  }
  const palm=hand.getWorldQuaternion(Q());
  if(prev[k].palm){
   const global=palm.angleTo(prev[k].palm)*180/Math.PI;
   const jump=elbow.distanceTo(prev[k].elbow);
   metrics.fastestPalm=Math.max(metrics.fastestPalm,global);
   metrics.elbowStep=Math.max(metrics.elbowStep,jump);
   if(global>64||jump>25)watch.push(['world',i,k,round(global),round(jump)])
  }
  prev[k]={world,q,flat,palm,elbow};
 }
 if(process.argv.includes('--bake'))exportFrame(i)
}
const objects=[],sleeves=[];
function exportFrame(i){
 if(i===0){
  for(const key of ['root','pelvis','body','face','fringe','tips','wisp','hair','bag','fly','ribbon'])names.set(pose[key],key);
  names.set(pose.gear[0],'greatsword');
  for(let j=0;j<2;j++){
   const suffix=j?'.L':'.R';
   for(const [group,keys] of [[pose.arms[j],['upper','lower','hand']],[pose.legs[j],['thigh','shin','foot']],[pose.ribbons[j],['tie','end']],[pose.tails[j],['tail','hem']]]){
    for(const key of keys)names.set(group[key],key+suffix)
   }
   for(const [k,node] of pose.arms[j].hand.children.filter(q=>q.isGroup).entries()){
    let f=node;
    for(let level=0;f;level++,f=f.children.find(q=>q.isGroup))
     names.set(f,['index','middle','ring','little','thumb'][k]+'.'+level+suffix)
   }
  }
  function traverse(node,parent){
   if(!node.visible)return;
   if(node.isGroup){
    if(!names.has(node))names.set(node,parent+'.'+stages.length);
    const name=names.get(node);
    stages.push({name,parent});objects.push(node);
    for(const child of node.children)traverse(child,name)
   }else if(node.isMesh){
    const geom=node.geometry,skin=geom.attributes.position.usage===T.DynamicDrawUsage;
    const item={parent,name:node.name||parent+' body '+frameData.length};
    if(!node.name){
     item.p=Array.from(geom.attributes.position.array,round);
     item.tris=geom.index?Array.from(geom.index.array):null;
     if(skin){
      item.name='coat.'+(sleeves.length?'L':'R');sleeves.push({item,node});
      item.colors=Array.from({length:geom.attributes.position.count},(_,j)=>{
       const h=geom.attributes.uv.getY(j);
       return h<.24?'e3edf0':Math.abs(h-.256)<.024||Math.abs(h-.79)<.025?'ee4518':Math.abs(h-.74)<.024?'ebebef':h>.87?'141522':'292f3f'
      });item.frames=[]
     }else item.c=Array.from(geom.attributes.color.array,x=>Math.round(x*255))
    }
    frameData.push(item)
   }
  }
  traverse(pose.root,null)
 }
 for(const [j,node] of objects.entries()){
  const stage=stages[j];stage.frames??=[];
  stage.frames.push([...node.getWorldPosition(V()).toArray(),...node.getWorldQuaternion(Q()).toArray()].map(x=>+x.toFixed(7)))
 }
 for(const {item,node} of sleeves)item.frames.push(Array.from(node.geometry.attributes.position.array,round));
 if(i===239){
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'kinematics.json'),JSON.stringify({stages,meshes:frameData}));
  console.log('Baked',stages.length,'joints,',frameData.length,'meshes,',sleeves.length,'deforming sleeves')
 }
}
for(let i=0;i<240;i++){
 const move=i>=30&&i<206,walk=i<73,d=walk?133/60:282/60;
 const k=i>=147&&i<199?i<164?0:i<181?1:2:-1;
 const u=k>=0?(i-[147,164,181][k])/60:0;
 sample(i,move,walk,a,a,move?d*(k>=0?.73:1):0,k>=0,k+1,u,k>=0?[4,5,7][k]/60:0,i>=209?Math.max(0,.24-(i-209)/60):0)
}
if(!process.argv.includes('--bake'))for(let i=240;i<480;i++){
 const h=Math.floor((i-240)/40)*Math.PI/3,j=(i-240)%40;
 sample(i,true,false,a,h,4.7,j<12,(i-240)%120<40?1:(i-240)%120<80?2:3,j/60,4/60,0,j>34)
}
console.log(metrics,watch.slice(0,8),'issues',watch.length);
const assert=require('node:assert/strict');
if(!process.argv.includes('--bake')){
 assert(metrics.hands===960 && metrics.plants>=45);
 assert(metrics.gripCm<.001&&metrics.wristCm<.05);
 assert(metrics.plantSlideCm<.2 && metrics.minSoleCm>-.01 && metrics.tipClearanceCm>2);
 assert(metrics.fastestWrist<58 && metrics.fastestPalm<66 && metrics.elbowStep<25);
}

fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'motion-samples.json'),JSON.stringify(watch));
fs.mkdirSync(path.join(cwd,'.cache/proof'),{recursive:true});
if(!process.argv.includes('--bake'))fs.writeFileSync(path.join(cwd,'.cache/proof/stride.json'),JSON.stringify(metrics,null,2));
