const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{buildSync}=require('esbuild');
const {Engine,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {Launcher}=require('../../10-Character/src/launcher.js');
const {bladeContact}=require('../../../02-gameplay/03-Combat/src/weapons.js');
const {spawn}=require('../../../02-gameplay/04-EnemyAI/src/enemies.js');
const {bladeMotion}=require('../src/greatsword.js');
const dir=path.resolve(__dirname,'../../12-Rendering/src');
const source=fs.readFileSync(path.join(dir,'actor-renderer.js'),'utf8');
const bundle=buildSync({stdin:{contents:source+'\nexport function rig(gun){return model(new T.Scene(),gun)}',resolveDir:dir},bundle:true,platform:'node',format:'cjs',loader:{'.bin':'base64'},write:false});
const mod={exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require);
const pose=mod.exports.rig(Launcher),delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const metrics={minSweep:Infinity,peakPitch:0,thrustOffset:0,hitTargets:0};
for(let octant=0;octant<8;octant++){
 const angle=octant*Math.PI/4;
 const run=Engine.start(Engine.meta(),0,0,679,{mode:'extended'}),p=run.p;
 Object.assign(p,{x:0,y:0,a:angle,strike:angle,combo:3,action:'attack',attackTime:23*dt});
 const scale=Launcher.scale(run);
 const stroke=(id,contact,span)=>{
  const motion=p.motion={id,age:0,contact,span},samples=[];
  for(let age=0;age<=span;age++){
   motion.age=age;p.attack=(span-age)*dt;run.time+=dt;pose(p,0,run.time,scale,false);
   const {tip,blade:{base}}=pose.sockets;
   const yaw=delta(Math.atan2(tip.y-p.y,tip.x-p.x)-angle);
   samples.push({yaw,pitch:Math.atan2(tip.height-base.height,Math.hypot(tip.x-base.x,tip.y-base.y))});
  }
  return samples;
 };
 stroke(20,5,17);
 const keys=stroke(21,7,23);
 const active=keys.slice(4,11);
 const sweep=active.slice(1).reduce((sum,v,i)=>sum+delta(active[i].yaw-v.yaw),0);
 metrics.minSweep=Math.min(metrics.minSweep,Math.abs(sweep)*180/Math.PI);
 metrics.peakPitch=Math.max(metrics.peakPitch,...active.map(s=>Math.abs(s.pitch)*180/Math.PI));
 assert(Math.abs(sweep)>=Math.PI*1.95,'The blade must pass behind the pilot on the third strike: '+JSON.stringify(active));
 assert(active.every(s=>Math.abs(s.pitch)<.24),'Contact is a level sweep');
 assert(Math.abs(keys[7].yaw)<.12,'Contact key faces the aim');
 const charge=stroke(23,6,24);
 metrics.thrustOffset=Math.max(metrics.thrustOffset,...charge.slice(5,10).map(s=>Math.abs(s.yaw)*180/Math.PI));
 assert(metrics.thrustOffset<30,'A neutral charged strike follows the forward lane');
 assert(Math.abs(bladeMotion(35,8,24,6).key[4])>2,'Keep the sideways return spin');
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  const o=spawn(run,0,{x:158*Math.cos(a),y:158*Math.sin(a)});
  o.spawn=0;
 }
 const hp=run.enemies.map(e=>e.hp);
 run.events=[];bladeContact(run,p,angle);
 assert.equal(run.events.find(e=>e.type==='heavy')?.r,186);
 run.enemies.forEach((enemy,i)=>{assert(enemy.hp<hp[i]);metrics.hitTargets++});
}
assert.equal(metrics.hitTargets,64);
console.log('PASS sword',JSON.stringify(metrics));
