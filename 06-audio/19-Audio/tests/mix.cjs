// Keep cue tests on the same event stream as the 60 Hz client.
const assert=require('node:assert/strict');
const {Engine,pilot,pick,dt}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {createMusic}=require('../../18-Music/src/music.js');
const {createSfx}=require('../src/audio.js');
const {presentThreats}=require('../../../04-art/11-Animation/src/feedback.js');
const calls=[],tracks=[];
let seconds=0,tick;
global.performance={now:()=>seconds*1000};
global.setInterval=(fn,ms)=>{assert.equal(ms,50);assert(!tick);tick=fn};
global.Audio=class {
 constructor(src){this.src=src;this.paused=true;this.plays=0;tracks.push(this)}
 get currentTime(){return seconds}
 play(){this.paused=false;this.plays++;return Promise.resolve()}
 pause(){this.paused=true}
};
const param=()=>({value:0,setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v},cancelScheduledValues(){},exponentialRampToValueAtTime(v){this.end=v}});
function node(){
 const node={connect(){},start(t){calls.push([t,this.frequency.value,this.frequency.end,this.buffer?.length])},stop(){}};
 for(const prop of ['frequency','gain','Q','pan','playbackRate','delayTime','threshold','knee','ratio','attack','release'])node[prop]=param();
 return node;
}
global.window={AudioContext:class{
 get currentTime(){return seconds}
 get sampleRate(){return 24000}
 createBuffer(c,n){return {length:n,getChannelData:()=>new Float32Array(n)}}
 createOscillator=node;createGain=node;createBufferSource=node;createDelay=node;createBiquadFilter=node;
 createDynamicsCompressor=node;createStereoPanner=node;
}};
const music=createMusic(),sfx=createSfx();
music.zone(1);music.unlock();sfx.unlock();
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
const track=tracks[0],base=track.volume;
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
const focus=track.volume,drop=20*Math.log10(focus/base);
assert(drop< -3&&drop> -5,drop);
music.pause(true);for(let i=0;i<48;i++){seconds+=.05;tick()}
assert(track.volume<base*.30);
music.pause(false);for(let i=0;i<48;i++){seconds+=.05;tick()}
assert(Math.abs(track.volume-base)<.002);
assert.equal(track.plays,1);
music.volume(0);assert.equal(track.volume,0);
music.volume(.56);tick();
const bells=[];
const run=Engine.start(Engine.meta(),1,0,679,{mode:'extended'});
for(let i=0;i<10000&&['choice','play'].includes(run.status);i++){
 if(run.status==='choice'){Engine.choose(run,pick(run));continue}
 const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;
 input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
 const start=calls.length,events=step(run,input);
 if(i%3===0)tick();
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
assert.equal(bells.length,2);
assert(bells[1].step-bells[0].step>=66);
sfx.volume(0);
const start=calls.length;
sfx.play('drawReady',{arm:1});sfx.play('drawCut',{arm:1});
assert.equal(calls.length,start);
presentThreats(null);
console.log('PASS mixer',JSON.stringify({launch,bells,dropDb:drop,plays:track.plays}));
