import { presentationAudio } from '../../../04-art/11-Animation/src/feedback.js';

function createMusic(){
 let started=false,paused=false,id=0,music=.56,duck=0;
 let phase=0,warning=false,bells=false,focus=0;
 let ctx,drums,beat=-1;
 const pending=new Set(),tracks=[];
 presentationAudio.score=(next,active,ringing)=>{
  if(next===phase&&active===warning&&ringing===bells)return;
  phase=next;warning=active;bells=ringing;
  if(!phase)beat=-1;
  mixDrums();
 };
 presentationAudio.emphasis=()=>{focus=performance.now()+210};
 function mixDrums(){
  if(!drums)return;
  const level=id===1&&phase&&!paused&&!bells?music*(warning?.28:1):0;
  drums.gain.setTargetAtTime(level,ctx.currentTime,.018);
 }
 // Fit 64 drum cycles to the 96 s battle loop. Follow the media position, including
 // wraps, so a suspended page never queues missed beats. No extra media loop.
 function rhythm(track){
  const position=track.currentTime/1.5,bar=Math.floor(position);
  if(beat===bar)return;
  beat=bar;
  if(paused||bells||position-bar>.08||!music||!phase||track.paused)return;
  if(!ctx){
   const Context=window.AudioContext||window.webkitAudioContext;
   if(!Context)return;
   ctx=new Context();drums=ctx.createGain();drums.connect(ctx.destination);mixDrums();
  }
  if(ctx.state==='suspended'){ctx.resume().catch(()=>{});return}
  const strike=(offset,hz,level)=>{
   const t=ctx.currentTime+offset,skin=ctx.createOscillator(),envelope=ctx.createGain();
   skin.frequency.setValueAtTime(hz,t);skin.frequency.exponentialRampToValueAtTime(hz*.47,t+.105);
   envelope.gain.setValueAtTime(.0001,t);envelope.gain.exponentialRampToValueAtTime(level,t+.008);
   envelope.gain.exponentialRampToValueAtTime(.0001,t+.29);
   skin.connect(envelope);envelope.connect(drums);skin.start(t);skin.stop(t+.31);
  };
  strike(0,147,.109);
  if(phase===2)strike(.1875,196,.075);
 }
 function resume(i){
  const a=tracks[i];if(!a||!a.paused||pending.has(a)||!music)return;
  pending.add(a);a.play().catch(()=>{}).finally(()=>pending.delete(a))
 }
 function movement(run){return run?.sluice?1:0}
 function zone(i,force=false){if(!force&&i===id)return;id=i;mixDrums();if(!started||!music)return;
  if(i>=0){
   if(!tracks[i]){
    const a=tracks[i]=new Audio('assets/audio/zone'+i+'.mp3');a.loop=true;a.volume=0
   }
   resume(i)
  }
 }
 function unlock(){
  if(!started){
   started=true;
   setInterval(()=>tracks.forEach((a,i)=>{
    // One envelope per track. Repeated cues extend it without stacking attenuation.
    const now=performance.now(),ducking=now<duck||bells;
    const target=i===id?music*(paused?.23:ducking?.42:now<focus?.5:warning?.59:.8):0;
    const speed=target<a.volume&&target>0?.55:.135;
    a.volume=Math.max(0,Math.min(1,a.volume+(target-a.volume)*speed));
    if(i===1&&i===id&&phase)rhythm(a);
    if(!target&&a.volume<.002&&!a.paused)a.pause()
    if(target&&a.paused)resume(i)
   }),50);zone(id,true)
  }
 }
 function volume(value){
  const silent=!music;music=Math.max(0,Math.min(1,Number(value)||0));
  if(!music)for(const track of tracks)if(track)track.volume=0;
  mixDrums();
  if(silent&&music&&started)zone(id,true);
 }
 function accent(k){
  if(['closeIn','gateFinish','ult'].includes(k))duck=performance.now()+560;
  else if(['clash','shellBreak','perfect'].includes(k))duck=Math.max(duck,performance.now()+210);
 }
 return {zone,movement,unlock,volume,accent,pause(v){paused=v;mixDrums()}}
}

export { createMusic };
