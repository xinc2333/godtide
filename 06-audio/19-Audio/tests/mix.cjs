// Keep cue tests on the same event stream as the 60 Hz client.
const assert=require('node:assert/strict');
const {Engine,pilot,pick,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {createMusic}=require('../../18-Music/src/music.js');
const {createSfx}=require('../src/audio.js');
const {presentThreats}=require('../../../04-art/11-Animation/src/feedback.js');
const calls=[];
let seconds=0,tick;
global.performance={now:()=>seconds*1000};
global.setInterval=(fn,ms)=>{assert.equal(ms,50);assert(!tick);tick=fn};
const later=[];
global.setTimeout=(fn,ms,...args)=>{later.push([fn,args]);return later.length};
const param=()=>({value:0,setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v},cancelScheduledValues(){},linearRampToValueAtTime(v){this.end=v},exponentialRampToValueAtTime(v){this.end=v}});
let sources=0;
function node(){
 const node={connect(){},disconnect(){},start(t){if(this.buffer)sources++;calls.push([t,this.frequency.value,this.frequency.end,this.buffer?.length])},stop(){}};
 for(const prop of ['frequency','gain','Q','pan','playbackRate','delayTime','threshold','knee','ratio','attack','release'])node[prop]=param();
 return node;
}
let contexts=0;
global.window={AudioContext:class{
 constructor(){contexts++}
 get currentTime(){return seconds}
 get sampleRate(){return 24000}
 createBuffer(c,n,rate){return {length:n,duration:n/rate,getChannelData:()=>new Float32Array(n)}}
 createOscillator=node;createGain=node;createBufferSource=node;createDelay=node;createBiquadFilter=node;
 createDynamicsCompressor=node;createStereoPanner=node;createConvolver=node;
}};
let look;
global.document={hidden:false,addEventListener:(kind,fn)=>{if(kind==='visibilitychange')look=fn}};
const music=createMusic(),sfx=createSfx();
music.zone(1);music.unlock();sfx.unlock();
assert.equal(contexts,1,'effects and music share one device');
function play(events){
 for(const event of events){music.accent(event.type);sfx.play(event.type,event)}
}
function step(run,input){
 seconds+=dt;
 const events=Engine.tick(run,input,dt);
 presentThreats(run);play(events);
 return events;
}
for(let n=0;n<72;n++){seconds+=.05;tick()}
const bed=()=>music.probe().bed,base=bed();
assert(music.probe().notes>20,'the score is writing notes');
while(later.length){const [fn,args]=later.shift();fn(...args)}
const launch={};
for(const [arm,cancel] of [[0,false],[2,false],[1,false],[1,true]]){
 seconds+=1;
 const run=Engine.start(Engine.meta(),arm,0,679,{mode:'extended'});
 const ready=[],release=[];
 for(let i=1;i<=50;i++){
  const start=calls.length;
  step(run,{liveIntent:true,held:i<=30,fire:i===1,ax:300,ay:0,dash:cancel&&i===32});
  const cues=calls.slice(start);
  if(cues.some(([,a,b])=>a===1290&&b===1670))ready.push(i);
  if(cues.some(([,a,b])=>a===3020&&b===296))release.push(i);
  if(i%3===0)tick();
 }
 assert.deepEqual(ready,arm===1?[20]:[]);
 assert.deepEqual(release,arm===1&&!cancel?[37]:[]);
 launch[arm+(cancel?'-cancel':'')]={ready,release};
}
seconds+=2;presentThreats(null);
for(let i=0;i<48;i++){seconds+=.05;tick()}
sfx.play('drawReady',{arm:1});
for(let i=0;i<4;i++){seconds+=.05;tick()}
const focus=bed(),drop=20*Math.log10(focus/base);
assert(drop< -3&&drop> -5,drop);
music.pause(true);for(let i=0;i<48;i++){seconds+=.05;tick()}
assert(bed()<base*.30);
music.pause(false);for(let i=0;i<48;i++){seconds+=.05;tick()}
assert(Math.abs(bed()-base)<.002);
music.volume(0);assert.equal(music.probe().level,0);
const muted=music.probe().notes;for(let i=0;i<40;i++){seconds+=.05;tick()}
assert.equal(music.probe().notes,muted,'muted music writes nothing');
music.volume(.56);tick();assert(music.probe().playing);
// A stalled page must not replay what it missed.
{
 for(let i=0;i<60;i++){seconds+=.05;tick()}
 const before=music.probe().notes;seconds+=9;tick();
 assert(music.probe().notes-before<14,'burst after a stall '+(music.probe().notes-before));
}
{
 // A hidden tab goes silent and writes nothing; it returns at the top of a bar.
 document.hidden=true;look();const before=music.probe().notes;
 for(let i=0;i<40;i++){seconds+=.05;tick()}
 assert.equal(music.probe().level,0);assert.equal(music.probe().notes,before);
 document.hidden=false;look();for(let i=0;i<4;i++){seconds+=.05;tick()}
 assert(music.probe().level>0&&music.probe().playing);
 const hurt=Engine.start(Engine.meta(),1,0,679,{mode:'extended'});hurt.p.hp=hurt.p.max*.2;
 music.follow(hurt);seconds+=.05;tick();assert.equal(music.probe().tone,1500,'low health closes the filter');
 hurt.p.hp=hurt.p.max;music.follow(hurt);seconds+=.05;tick();assert.equal(music.probe().tone,16000);
}
{
 // Every generated piece is finite, inside full scale, and ends or loops without a step.
 const {RACK}=require('../../18-Music/src/instruments.js'),{names,render}=require('../src/foley.js');
 const loops=['deep','minor','major','bowed'];
 for(const [name,data] of [...Object.entries(RACK).map(([name,[make,note]])=>[name,make(note)]),...names.map(name=>[name,render(name)])]){
  const n=data.length;let peak=0;for(const v of data){assert(Number.isFinite(v),name);peak=Math.max(peak,Math.abs(v))}
  assert(peak>.3&&peak<.95,name+' '+peak);
  if(loops.includes(name))assert(Math.abs(data[0]-2*data[n-1]+data[n-2])<.002,name+' seam');
  else assert(Math.abs(data[0])<.05&&Math.abs(data[n-1])<.001,name+' edges');
 }
}
{
 // Plucked strings must sit on their notes: read the pitch from the phase drift of the fundamental.
 const {RACK,hertz}=require('../../18-Music/src/instruments.js');
 const phase=(data,hz,at)=>{let re=0,im=0;const n=3200;for(let i=0;i<n;i++){const t=(at+i)/32000,w=.5-.5*Math.cos(2*Math.PI*i/n);re+=data[at+i]*w*Math.cos(2*Math.PI*hz*t);im-=data[at+i]*w*Math.sin(2*Math.PI*hz*t)}return Math.atan2(im,re)};
 for(const name of ['pluckLow','pluckMid','pluckHigh','pluckTop','glassLow','glassHigh','bow','pulse']){
  const [make,note]=RACK[name],data=make(note),hz=hertz(note),gap=1600,from=name==='bow'||name==='pulse'?800:3200;
  let turn=phase(data,hz,from+gap)-phase(data,hz,from);turn-=2*Math.PI*Math.round(turn/2/Math.PI);
  const cents=1200*Math.log2(1+turn/2/Math.PI/(gap/32000)/hz);
  assert(Math.abs(cents)<9,name+' is '+cents.toFixed(1)+' cents off');
 }
}
const bells=[],heard=new Set();
const run=Engine.start(Engine.meta(),1,0,679,{mode:'extended'});
for(let i=0;i<10000&&['choice','play'].includes(run.status);i++){
 if(run.status==='choice'){Engine.choose(run,pick(run));continue}
 const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;
 input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
 const start=calls.length,events=step(run,input);
 music.follow(run);if(i%3===0)tick();
 heard.add(music.probe().scene);
 const callsNow=calls.slice(start);
 const cue=callsNow.find(([,a,b])=>a===493&&b===147||a===294&&b===988);
 if(cue){
  const visible=run.hazards.find(h=>h.bellPhase&&!h.done&&(!h.lead||h.delay<=h.lead));
  assert.equal(visible.bellPhase,cue[1]===493?1:2);
  bells.push({step:run.levelState.ticks,phaseStep:run.levelState.phaseTicks,cue:cue.slice(1,3)});
  assert(!callsNow.some(([,hz,end])=>hz===112||hz===315&&end===315*1.42),'duplicate generic warning');
 }
 if(events.some(event=>event.type==='bossPhase'))assert(cue);
}
assert.equal(run.status,'win');
music.follow(run);for(let i=0;i<60;i++){seconds+=.05;tick()}
heard.add(music.probe().scene);
for(const scene of ['upper','lower','rest','boss','finale','win'])assert(heard.has(scene),scene+' never played: '+[...heard]);
music.zone(0);music.follow(null);for(let i=0;i<60;i++){seconds+=.05;tick()}
assert.equal(music.probe().scene,'menu');
assert.equal(bells.length,2);
assert(bells[1].step-bells[0].step>=66);
sfx.volume(0);
const start=calls.length;
sfx.play('drawReady',{arm:1});sfx.play('drawCut',{arm:1});
assert.equal(calls.length,start);
presentThreats(null);
console.log('PASS mixer',JSON.stringify({launch,bells,dropDb:drop,scenes:[...heard],notes:music.probe().notes}));
