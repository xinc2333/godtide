import { presentationAudio } from '../../../04-art/11-Animation/src/feedback.js';
import { device } from '../../19-Audio/src/device.js';
import { LEVEL, createScore } from './score.js';

const CALM=['dock','shop','camp','event','vault'];
const LOUD=['closeIn','gateFinish','ult','bossEnter','wardenEnter','wardenPhase','champion'];
function createMusic(){
 let started=false,paused=false,film=false,hidden=false,playing=false,ready=false,id=0,music=.56,duck=0,focus=0;
 let warning=false,bells=false,known=null,seed=0,low=false,elite=false,heat=.35,scene='menu';
 let ctx,score,bed,level,goal=-1,colour=-1;
 presentationAudio.score=(phase,active,ringing)=>{warning=active;bells=ringing};
 presentationAudio.emphasis=()=>{focus=performance.now()+210};
 function open(){
  ctx=device.open();
  if(!ctx||score)return;
  level=ctx.createGain();level.gain.value=music*LEVEL;level.connect(ctx.destination);
  bed=ctx.createGain();bed.gain.value=1;bed.connect(level);
  score=createScore(ctx,bed);score.vary(seed);
 }
 // One envelope for every reason to step back; the deepest one wins.
 function shape(){
  const now=performance.now(),next=(now<duck||bells?.525:now<focus?.63:warning?.86:1)*(film?.12:paused?.29:1);
  if(next!==goal){bed.gain.setTargetAtTime(next,ctx.currentTime,next<goal?.05:.3);goal=next}
  const hertz=paused||film?1100:low?1500:16000;
  if(hertz!==colour){score.tone.frequency.setTargetAtTime(hertz,ctx.currentTime,.12);colour=hertz}
 }
 function tick(){
  if(!score||!music||hidden||ctx.state==='suspended')return;
  // Instruments are computed a few milliseconds at a time; parts join as they are ready.
  if(!ready)ready=score.build(8);
  shape();
  const now=ctx.currentTime;
  if(!playing){
   if(!score.has('deep','minor','glassLow'))return;
   playing=true;score.set(scene,{heat,elite});score.join(now+.06);
  }
  // The victory cadence waits for the finishing film.
  score.set(film&&scene==='win'?score.scene:scene,{heat,elite});score.catchUp(now+.01);score.advance(now+.24);
 }
 function rest(){playing=false;score?.quiet(ctx.currentTime)}
 function movement(run){return run?.sluice?1:0}
 function zone(i,force=false){
  if(!force&&i===id)return;
  id=i;if(!id){scene='menu';known=null;low=elite=false}else if(scene==='menu')scene='upper';
 }
 // Reads the run once a frame and only names the scene; notes are written by the timer.
 function follow(run){
  if(!run||!id){if(!id)scene='menu';return}
  if(run!==known){known=run;seed=(run.rogue?.seed??run.seed)>>>0;score?.vary(seed)}
  const g=run.rogue,s=run.levelState,p=run.p;
  low=run.status==='play'&&!run.practice&&p.hp>0&&p.hp<=p.max*.3;
  elite=!!g&&g.kind==='elite'&&g.phase==='fight';
  heat=Math.min(1,.3+run.enemies.length*.07+(g?g.flow.level*.15:0)+(elite?.1:0));
  if(run.status==='dead'||run.status==='win'){scene=run.status;return}
  if(run.practice){scene='upper';heat=.4;return}
  if(g&&CALM.includes(g.kind)){scene='calm';return}
  if(g?g.kind==='boss':s?.id==='B7'){scene=s.phase===2?'finale':'boss';heat=Math.max(heat,.7);return}
  if(g?g.phase!=='fight':s?.transition>0){scene='rest';return}
  if(g?.kind==='warden'){scene='warden';heat=Math.max(heat,run.enemies.some(o=>o.ward2?.phase===2)?.9:.6);return}
  scene=s?.pool===2?'lower':'upper';
 }
 function unlock(){
  if(!music)return;
  open();
  if(started)return;
  started=true;setInterval(tick,50);
  globalThis.document?.addEventListener?.('visibilitychange',()=>{
   hidden=document.hidden;
   if(!level)return;
   level.gain.setTargetAtTime(hidden?0:music*LEVEL,ctx.currentTime,.06);
   if(hidden)rest();
  });
 }
 function volume(value){
  const silent=!music;music=Math.max(0,Math.min(1,Number(value)||0));
  if(level){level.gain.setTargetAtTime(hidden?0:music*LEVEL,ctx.currentTime,.02);if(!music)rest()}
  if(silent&&music&&device.ctx)unlock();
 }
 function accent(k){
  if(LOUD.includes(k))duck=performance.now()+560;
  else if(['clash','shellBreak','perfect'].includes(k))duck=Math.max(duck,performance.now()+210);
 }
 return {zone,movement,follow,unlock,volume,accent,pause(v){paused=!!v},film(v){film=!!v},
  probe:()=>({scene:score?.scene,want:scene,heat,elite,low,bar:score?.bar,ready,playing,bed:bed?.gain.value,level:level?.gain.value,tone:score?.tone.frequency.value,...score?.log})}
}

export { createMusic };
