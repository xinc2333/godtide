const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {buildSync}=require('esbuild');
const {Launcher}=require('../../10-Character/src/launcher.js');
const {Engine,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {spawn}=require('../../../02-gameplay/04-EnemyAI/src/enemies.js');
const {danger,shoot}=require('../../../02-gameplay/03-Combat/src/projectiles.js');
const {hit,hurt,shield,restore,perish}=require('../../../02-gameplay/03-Combat/src/damage.js');
const {contact}=require('../../../02-gameplay/03-Combat/src/contact.js');
const {catalog}=require('../src/catalog.js'),{bindings}=require('../src/bindings.js'),{WeaponTrails}=require('../src/trails.js');
const {budgets}=require('../src/pool.js'),{createImpacts}=require('../src/impact.js');
const {socketFrame,targetFrame}=require('../../12-Rendering/src/socket-frame.js');
const {trackCamera}=require('../../14-Camera/src/camera.js');
const {Districts}=require('../../../03-world/07-Environment/src/districts.js');
const directory=path.resolve(__dirname,'../../12-Rendering/src');
const source=fs.readFileSync(path.join(directory,'actor-renderer.js'),'utf8');
const bundle=buildSync({stdin:{contents:source+"\nexport function rig(gun){const scene=new T.Scene();return {pose:model(scene,gun),scene,T,make:foundry({seraph,dress:studio(T,material),T,joint,part,profile,spike,box,oval,band,tube,merge})}}",resolveDir:directory},bundle:true,platform:'node',format:'cjs',loader:{'.bin':'base64'},write:false});
const mod={exports:{}};new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require);
const {pose,scene,T,make}=mod.exports.rig(Launcher),camera=new T.OrthographicCamera(-175,175,221,-129,1,1100);
camera.position.set(...Launcher.camera);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const machines=new Map();
function locate(enemy,time){
 const key=enemy.crown?'seraph':enemy.shellMax&&!enemy.kind?'plated':['guard','hound','lantern'][enemy.kind];
 if(!machines.has(key))machines.set(key,make(scene,key));
 const machine=machines.get(key),fit=Launcher.fit(enemy);
 machine.pose(enemy,time,fit);machine.pivot.updateMatrixWorld(true);
 return targetFrame(machine,enemy,fit.scale*(enemy.sluice?1:.72));
}
const coverage={},measurements={},tolerances={blade:1,launch:2,contact:3,ground:0},worst={},counts={};
assert(catalog.length>=140);assert.equal(new Set(catalog.map(item=>item.id)).size,catalog.length);
assert.equal(new Set(catalog.map(item=>item.geometry)).size,catalog.length);
const screens=[[1920,1080,1],[1536,864,1.25],[1280,720,1.5],[2560,1440,1],[2048,1152,1.25],[1707,960,1.5],[1366,768,1],[1093,614,1.25],[911,512,1.5]];
let testing=true,origin,firstLine,sampleName,drawCount=0;
const check=(...args)=>{if(testing)for(const value of args)if(typeof value==='number')assert(Number.isFinite(value),sampleName+' '+value)};
const stack=[];
const g={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},rotate:check,scale:check,translate(x,y){check(x,y);origin??=[x,y]},beginPath(){},moveTo:check,lineTo:check,quadraticCurveTo:check,fill(){drawCount++},stroke(){drawCount++},drawImage(){drawCount++}};
let tipLines=[];
const noop=()=>{};
const context={g,K:.68,burst:noop,glow:noop,ring(...args){check(...args);drawCount++},line(x,y,ex,ey,color,width){
 check(x,y,ex,ey,width);drawCount++;
 if(testing){firstLine??=[x,y,ex,ey];if(color==='#fff8d7')tipLines.push([x,y,ex,ey])}
},polygon(points){check(...points);drawCount++},gold:'#ffcf73',white:'#fff5d0',rng:(low,high)=>(low+high)*.5,settings:{quality:'high'},quality:true,clamp:value=>Math.max(0,Math.min(1,value))};
const tracks=WeaponTrails(context),bindingsLayer=bindings(context,tracks,locate),particles=createImpacts(context);
const {drawTemplate}=require('../src/facets.js');
function record(name,error,label){
 assert(Number.isFinite(error)&&error<=tolerances[name],name+' '+error+' '+label);
 counts[name]=(counts[name]||0)+1;
 if(measurements[name]==null||measurements[name]<error){measurements[name]=error;worst[name]=label}
}
function measure(name,actual,expected,run,label){
 for(const [width,height,dpr] of screens){
  const ratio=Math.min(dpr,2560/width,1689.6/height),W=Math.round(width*ratio),H=Math.round(height*ratio);
  const {camX,camY,z}=trackCamera({run,p:run.p,dt,opt:{shake:true},W,H,K:.68,focus:.7,hurt:.1,pressure:.8,shake:4,environment:Districts[run.room],fallen:[],finale:0,t:run.time,pushX:6,pushY:-4,X:0,Y:0,z:1,duel:.2});
  const project=point=>[(W/2+(point[0]-camX)*z)*width*dpr/W,(H/2+(point[1]-camY)*z)*height*dpr/H];
  const left=project(actual),right=project(expected);
  record(name,Math.hypot(left[0]-right[0],left[1]-right[1]),label+' '+width+'x'+height+'@'+dpr);
 }
}
function meshTip(weapon){
 const mesh=pose.gear[weapon].children.find(child=>child.isMesh)||pose.gear[weapon].children[0].children.find(child=>child.isMesh);
 const position=mesh.geometry.attributes.position;
 const transform=new T.Matrix4();
 for(let node=mesh;node!==pose.gear[weapon];node=node.parent){node.updateMatrix();transform.premultiply(node.matrix)}
 const point=new T.Vector3(),sum=new T.Vector3();let max=-Infinity,count=0;
 for(let index=0;index<position.count;index++){
  point.fromBufferAttribute(position,index).applyMatrix4(transform);
  if(weapon===2){if(index<32*6*6){sum.add(point);count++}continue}
  if(point.z>max){max=point.z;count=0;sum.set(0,0,0)}
  if(point.z===max){sum.add(point);count++}
 }
 if(weapon===2){
  const box=new T.Box3();
  for(let index=0;index<32*6*6;index++)box.expandByPoint(point.fromBufferAttribute(position,index));
  return box.getCenter(new T.Vector3());
 }
 assert.equal(max,weapon===1?57:95);
 return sum.multiplyScalar(1/count);
}
const tips=[0,1,2].map(meshTip);
function truth(player,weapon,scale){
 const projection=tips[weapon].clone().applyMatrix4(pose.gear[weapon].matrixWorld).project(camera);
 return [player.x+projection.x*175*scale,player.y*.68+(175*(1-projection.y)-221)*scale];
}
function draw(item){
 origin=null;firstLine=null;
 const before=drawCount;
 drawTemplate(context,item);
 assert(drawCount>before,item.def.id);assert.equal(stack.length,0);
 coverage[item.def.id]??={sample:sampleName,tick:item.tick};
}
// Plain numbers on purpose. With shared vectors in a nested callback, Node 24 now and then
// returned the second foot for both legs (4 of 30 runs), while the rig itself was right.
function lowestPoint(foot){
 const position=foot.children[0].geometry.attributes.position.array,m=foot.matrixWorld.elements,low=[0,Infinity,0];
 for(let i=0;i<position.length;i+=3){
  const x=position[i],y=position[i+1],z=position[i+2],height=m[1]*x+m[5]*y+m[9]*z+m[13];
  if(height<low[1]){low[0]=m[0]*x+m[4]*y+m[8]*z+m[12];low[1]=height;low[2]=m[2]*x+m[6]*y+m[10]*z+m[14]}
 }
 return low;
}
function step(run,events,advance=dt){
 const {p:player,weapon}=run,scale=Launcher.scale(run);
 pose(player,weapon,run.time,scale,!!run.practice&&!run.trial);
 const sample=socketFrame(player,weapon,pose.sockets);
 tracks.update(run,player,[0],advance,events,false,sample.points,sample);
 bindingsLayer.update(run,sample,events,advance);
 const pool=bindingsLayer.active;
 assert.equal(pool.dropped,0);
 for(let index=0;index<pool.count;index++){
  const item=pool.items[index];draw(item);
  if(item.tick!==run.time)continue;
  const {id,anchor}=item.def;
  if(anchor==='muzzle'||anchor==='ring')measure('launch',origin,truth(player,weapon,scale),run,sampleName+' '+id);
  if(anchor==='sole'){
   const values=[];
   for(const {foot} of pose.legs){const low=lowestPoint(foot);values.push({y:(player.y+low[2]*scale)*.68,x:player.x+low[0]*scale,height:low[1]})}
   const side=values.findIndex(foot=>Math.abs(foot.x-origin[0])<1e-8&&foot.height<.025);
   assert(side!==-1,'No support '+sampleName);
   record('ground',Math.abs(values[side].y-origin[1]),sampleName+' '+id+' foot '+side);
  }
  if(['G01','G08','S18','G11','R04','R18','B20','E02'].includes(id)){
   const ground=events.find(event=>event.x===origin[0]&&event.y*.68===origin[1]);
   if(ground)record('ground',Math.abs(ground.y*.68-origin[1]),sampleName+' '+id);
  }
 }
 return sample;
}
for(const room of [0,1])for(let weapon=0;weapon<3;weapon++)for(let heading=0;heading<8;heading++){
 const run=room?Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'}):Engine.practice(Engine.meta(),weapon,true,null,-1,false,{mode:'extended'});
 const player=run.p,scale=Launcher.scale(run);
 tracks.reset();
 for(let variant=0;variant<18;variant++){
  const id=19+weapon*18+variant;
  const motion=player.motion={id,age:0,span:64,contact:22};
  Object.assign(player,{action:'attack',attackTime:1,a:heading*Math.PI/4,strike:heading*Math.PI/4,combo:variant%3+1});
  let previous;
  for(let age=0;age<=64;age++){
   sampleName='room'+room+' A'+id+' '+heading*45+'deg step'+age;
   motion.age=age;player.attack=1-age/64;run.time+=dt;
   pose(player,weapon,run.time,scale,false);
   const sample=socketFrame(player,weapon,pose.sockets),expected=truth(player,weapon,scale);
   const shot={x:player.x+55,y:player.y-21,range:0,lift:41};run.shots=weapon===1?[shot]:[];
   tracks.update(run,player,[0],dt,[],false,sample.points,sample);
   if(!weapon){
    tipLines=[];tracks.draw(false);tracks.draw(true);
    if(variant!==3&&age>=8&&age<=44&&previous&&Math.hypot(previous[0]-expected[0],previous[1]-expected[1])>.02){
     const segment=tipLines.find(line=>Math.hypot(line[2]-expected[0],line[3]-expected[1])<1);
     assert(segment,sampleName+' missing edge');
     const best=tipLines.reduce((distance,line)=>Math.min(distance,Math.hypot(line[2]-expected[0],line[3]-expected[1])),Infinity);
     const exact=tipLines.find(line=>Math.hypot(line[2]-expected[0],line[3]-expected[1])===best);
     measure('blade',exact.slice(2),expected,run,sampleName);
    }
   }else measure('launch',weapon===1?tracks.project(shot):sample.tip,expected,run,sampleName);
   previous=expected;
  }
 }
}
let current,enemy;
function setup(label,weapon=0,kind=0,shell=0){
 sampleName=label;
 tracks.reset();bindingsLayer.clear();
 current=Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
 current.props=[];current.wave=1;current.nextWave=99;current.disaster=99;
 Object.assign(current.p,{x:0,y:0,a:0,ult:100,crit:0,inv:0});
 enemy=add(105,0,kind,shell);step(current,[],0);return current;
}
function add(x,y,kind=0,shell=0){
 const actor=spawn(current,kind,{x,y});
 Object.assign(actor,{shell,shellMax:shell,crown:shell===3,sluice:true,volley:0,spawn:0,cd:99,speed:0,hp:5000,max:5000});
 actor.r=Launcher.fit(actor).hit;
 return actor;
}
function tick(count=1,input={}){
 for(let index=0;index<count;index++){
  const events=Engine.tick(current,{ax:320,ay:0,...input},dt);
  step(current,events);
 }
}
function flush(){current.time+=dt;step(current,current.events);current.events=[]}
function warning(){
 const hazard=danger(current,current.p,'circle',135,.65,20,0,0,0,enemy.id);
 hazard.gold=true;hazard.delay=.11;enemy.wind=.11;enemy.windMax=.65;
}
for(let weapon=0;weapon<3;weapon++){
 for(let combo=1;combo<=3;combo++){
  const run=setup('basic '+weapon+'/'+combo,weapon);run.p.combo=combo-1;run.p.reset=.8;
  if(weapon===0)run.runes[0]=1;
  if(weapon===1){run.runes=[1,0,1];run.volleys=5;add(236,65)}
  if(weapon===2)run.runes[0]=1;
  tick(1,{fire:true,ax:105});tick(28);
 }
 setup('charge '+weapon,weapon,0,1);tick(60,{held:true});tick(1,{x:1});tick(9);
 setup('cancel '+weapon,weapon);tick(19,{held:true});tick();
 setup('perfect '+weapon,weapon);enemy.x=320;warning();tick(1,{dash:true});tick(10);tick(1,{fire:true,ax:320});tick(15);
 setup('clash '+weapon,weapon,0,1);warning();tick(1,{special:true});tick(1,{special:true});tick(6);
 setup('skill '+weapon,weapon);current.runes[1]=1;tick(1,{special:true,ax:110});tick(152);
 setup('ultimate '+weapon,weapon);tick(1,{ult:true,ax:115});tick(113);
 setup('execute '+weapon,weapon,0,3);current.wave=7;enemy.hp=1200;enemy.shell=0;tick(1,{special:true});tick(43);
}
setup('rush');current.runes[2]=1;tick(1,{dash:true});tick(10);tick(1,{x:1,fire:true});tick(6);
setup('cross',1);tick(1,{dash:true,y:1});tick(10);tick(1,{fire:true});tick(5);
setup('drag',2);current.runes[2]=1;current.fight.marks.push({x:0,y:0,life:110});tick(1,{dash:true});tick(10);tick(1,{fire:true});tick(25);
for(const [name,input] of [['walk',{x:1,held:true}],['run',{x:1}],['side',{y:1}],['back',{x:-1}]]){
 setup(name);enemy.x=155;tick(55,input);tick(16);
}
setup('shutter');current.p.x=-324;shoot(current,{x:121,y:24,id:enemy.id},Math.PI,44,9,11,true,'#ff7733','fire');tick();current.p.x=324;tick(65);
setup('cable');current.wave=3;current.nextWave=4;tick(125);
setup('wave');current.wave=2;current.disaster=0;tick(90);
setup('altar');current.wave=3;current.well={x:0,y:0,life:7,progress:.99,type:1,r:82};tick();
setup('ice');current.props=[{x:113,y:2,r:47,hp:87,max:87,type:0}];tick(1,{fire:true});tick(8);
for(const [name,kind,shell,volley] of [['hammer',0,0,0],['hound',1,0,0],['lamp',2,0,0],['wings',0,3,0],['smash',0,3,2],['cleave',0,3,1]]){
 setup(name,0,kind,shell);enemy.volley=volley;enemy.cd=0;tick(89);
}
setup('bell',0,0,3);enemy.hp=2500;hit(current,enemy,5);flush();tick(70);current.p.x=-215;tick(56);
setup('executable',0,0,3);enemy.hp=1100;enemy.shell=0;current.wave=7;tick();
setup('break wing',1,0,3);enemy.cd=0;tick();enemy.a=Math.PI/2;hit(current,enemy,15);flush();
setup('break lamp',1,2);enemy.volley=1;enemy.cd=0;tick();current.p.action='special';hit(current,enemy,7);flush();
setup('break guard',0,0,3);enemy.cover=40;enemy.a=0;hit(current,enemy,4);flush();
setup('break repair',0,0,1);enemy.shell=0;tick();hit(current,enemy,6);flush();
setup('bar');enemy.pattern='bar';warning();add(225,0);tick(1,{special:true});
setup('vent',0,0,1);enemy.a=0;hit(current,enemy,15);flush();
setup('critical');current.p.crit=1;hit(current,enemy,120);flush();current.p.crit=0;hit(current,enemy,6);flush();hit(current,enemy,6,undefined,false);flush();perish(current,enemy);flush();
setup('elite',0,0,1);perish(current,enemy);flush();
setup('mend');current.p.hp-=50;restore(current,25);flush();
setup('resonance');
for(let school=0;school<6;school++)for(const rank of [3,6,9]){
 bindingsLayer.awaken(school,rank);tick(2);
}
current.cards=[1,2,3];current.tide.petTime=0;tick();
current.sets.fill(2);current.p.hp-=46;current.p.dash=.38;enemy.burn=enemy.chill=2;hit(current,enemy,3);flush();
setup('fire lightning',1);current.sets.fill(1);enemy.wind=enemy.windMax=1;current.fight.damageType='charge';current.p.hp-=38;hit(current,enemy,24);flush();
setup('wall');current.sets.fill(1);shield(current,39);hurt(current,12,{kind:'fire',x:30,y:0,r:8,vx:-90,vy:0});flush();
setup('shield lightning');warning();current.sets.fill(1);shield(current,4);hurt(current,17,current.hazards[0]);flush();
setup('star lock',1);current.sets.fill(1);current.p.reprise=1;current.p.marked=enemy.id;tick(1,{special:true});
setup('blood star');current.sets.fill(1);current.p.hp-=30;Engine.heal(current);perish(current,enemy);flush();
setup('burn rail',2);current.sets.fill(1);current.cards=[1,2,3];tick(1,{ult:true});tick(11);
setup('ice spike');current.sets.fill(1);current.p.shield=16;warning();tick(1,{dash:true});
console.log('COVERAGE',Object.keys(coverage).length,'missing',catalog.filter(item=>!coverage[item.id]).map(item=>item.id));
assert.equal(Object.keys(coverage).length,catalog.length);
for(let facing=0;facing<16;facing++)for(const kind of [0,1,2]){
 const run=setup('sweep '+kind+' angle '+facing*22.5,1,kind),angle=facing*Math.PI/8;
 const forward=[Math.cos(angle),Math.sin(angle)],side=[-forward[1],forward[0]],offset=enemy.r*.63;
 const distance=enemy.r+8,travel=Math.sqrt(distance*distance-offset*offset);
 const previous={x:enemy.x-78*forward[0]+side[0]*offset,y:enemy.y-78*forward[1]+side[1]*offset};
 const projectile={x:enemy.x+side[0]*offset,y:enemy.y+side[1]*offset,r:8,vx:forward[0]*800,vy:forward[1]*800,lift:44};
 const nx=(-forward[0]*travel+side[0]*offset)/distance,ny=(-forward[1]*travel+side[1]*offset)/distance;
 const expected=[enemy.x+nx*enemy.r,(enemy.y+ny*enemy.r)*.68-Launcher.fit(enemy).strike];
 hit(run,enemy,36,undefined,true,false,projectile,run.p,previous);flush();
 const pool=bindingsLayer.active,item=pool.items.slice(0,pool.count).find(record=>record.def.id==='B04');
 assert(item);draw(item);
 measure('contact',origin,expected,run,sampleName);
 const length=Math.hypot(nx,ny*.68),actualLength=Math.hypot(firstLine[2],firstLine[3]);
 const error=32*Math.hypot(nx/length-firstLine[2]/actualLength,ny*.68/length-firstLine[3]/actualLength);
 record('contact',error,sampleName+' normal 32px');
 const inside=contact(enemy,run.p,{...projectile,breech:[previous.x,previous.y]});
 assert(Math.hypot(inside.x-expected[0],inside.y*.68-inside.lift-expected[1])<1e-7);
}
for(const [metric,limit] of Object.entries(tolerances)){
 assert(counts[metric]>0);assert.throws(()=>record(metric,limit+.01,'corrupt '+metric));
}
assert.throws(()=>record('contact',64,'inverted normal'));
const profile={};
testing=false;
for(const quality of Object.keys(budgets)){
 const limit=budgets[quality];context.settings.quality=quality;context.quality=quality!=='low';
 particles.clear();tracks.reset();bindingsLayer.clear();
 const run=setup('overload '+quality,1),samples=[];
 const sample=socketFrame(run.p,run.weapon,pose.sockets);
 const batch=Array.from({length:11},(_,index)=>({type:'boltStart',a:index*.108-.54}));
 for(let index=0;index<6;index++)batch.push({type:'hit',id:enemy.id,x:enemy.x,y:enemy.y,bolt:true,primary:true,surface:contact(enemy,run.p)});
 for(let frame=0;frame<500;frame++){
  run.time+=dt;
  const before=performance.now();
  tracks.update(run,run.p,[0],dt,batch,false,sample.points,sample,quality);
  bindingsLayer.update(run,sample,batch,dt);
  particles.burst(210,120,145,'#ff6730');
  bindingsLayer.draw('floor');tracks.draw();bindingsLayer.draw('air');particles.particlePass(dt);
  const spent=performance.now()-before;
  if(frame>=80)samples.push(spent);
  assert(particles.sparks.count<=limit.sparks&&tracks.links.count<=limit.links&&tracks.paths.count<=limit.trails);
 }
 assert.equal(bindingsLayer.active.dropped,0);assert.equal(particles.sparks.peak,limit.sparks);
 samples.sort((left,right)=>left-right);
 profile[quality]={frames:samples.length,particles:particles.sparks.peak,links:tracks.links.peak,critical:bindingsLayer.active.peak,p95:samples[Math.floor(samples.length*.95)],p99:samples[Math.floor(samples.length*.99)],max:samples.at(-1)};
 assert(profile[quality].p95<2.5,JSON.stringify(profile[quality]));
 for(let restart=0;restart<10;restart++){
  particles.clear();tracks.reset();bindingsLayer.clear();
  assert.equal(particles.sparks.count+tracks.paths.count+tracks.links.count+bindingsLayer.active.count,0);
 }
}
const output='.cache/proof/l4-vfx';fs.mkdirSync(output,{recursive:true});
const result={templates:catalog.length,measurements,counts,worst,profile,screens,seed:679,backend:'Three.js pose and Canvas command recorder'};
fs.writeFileSync(output+'/binding.json',JSON.stringify(result,null,2));fs.writeFileSync(output+'/coverage.json',JSON.stringify(coverage,null,2));
console.log(result);console.log('PASS L4 VFX binding',catalog.length);
