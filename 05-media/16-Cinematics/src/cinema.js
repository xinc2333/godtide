import { Sound } from '../../../01-foundation/01-Core/src/sound.js';
import masters from '../data/cuts.json' with {type:'json'};

const stageStyle=
`#world{cursor:pointer}
#cinema-stage{position:fixed;inset:0;z-index:99;background:#030506;pointer-events:none;overflow:hidden}
#cinema-stage video{display:block;width:100%;height:100%;object-fit:contain;transform:translateZ(0);will-change:opacity;opacity:0;transition:opacity .25s}
#cinema-stage.started:not(.ending) video{opacity:1}
#cinema-stage::after{content:'';position:absolute;inset:0;border-block:max(18px,6.4vh) solid rgba(1,3,5,.68);
 background:radial-gradient(ellipse farthest-corner,transparent 24%,rgba(0,0,0,.035) 72%,rgba(0,0,0,.3))}
#cinema-stage span{position:absolute;left:5.5%;top:calc(max(18px,6.4vh) + max(10px,2.5vh));font:600 max(14px,2.7vh) system-ui,sans-serif;
 color:rgba(255,247,226,.88);text-shadow:0 0 .4em rgba(0,0,0,.72);animation:cinema-title 2.2s ease-in-out both paused}
#cinema-stage.playing span{animation-play-state:running}
@keyframes cinema-title{0%,100%{opacity:0}11%,78%{opacity:1}}`;

function createCinema({state,clearInput,resetClock,isExternal,on,emit}){
 let movie=null;
 const CINEMATICS=Object.freeze(masters.map(row=>Object.freeze({...row})));
 function stopMovie(reason){
  if(!movie)return;
  const {video,stage,cut}=movie;
  movie=null;
  document.removeEventListener('visibilitychange',syncPlayback);
  video.onended=video.onerror=video.onwaiting=video.onpause=video.onplaying=null;
  video.pause();video.removeAttribute('src');video.load();stage.remove();
  clearInput(reason==='skipped'?undefined:'cancel');resetClock();Sound.film(false);
  const transition=state.run&&reason!=='leave'?'tide':null;
  emit('cinematicEnded',{index:cut.index,reason,transition});
 }
 function syncPlayback(){
  const {video}=movie;
  if(document.hidden||state.paused){video.pause();return}
  if(!video.paused||video.ended)return;
  video.play().catch(error=>{
   if(movie?.video!==video||error.name==='AbortError')return;
   if(error.name!=='NotAllowedError'||video.muted)return stopMovie('error');
   video.muted=true;syncPlayback();
  });
 }
 function playMovie(cut){
  if(!state.settings.cinematics||isExternal()||!cut||!state.run||movie)return;
  const stage=document.createElement('div'),style=document.createElement('style');
  const video=document.createElement('video'),title=document.createElement('span');
  stage.id='cinema-stage';style.textContent=stageStyle;title.textContent=cut.title;
  video.volume=Math.max(0,Math.min(1,Number(state.settings.filmVol??.79)||0));
  video.muted=!video.volume;video.playsInline=true;video.disablePictureInPicture=true;
  stage.append(style,video,title);document.body.append(stage);
  movie={video,stage,cut,stall:0,time:0};clearInput();Sound.film(true);
  video.onerror=()=>stopMovie('error');
  video.onended=()=>stopMovie('ended');
  video.onwaiting=video.onpause=()=>stage.classList.remove('playing');
  video.onplaying=()=>stage.classList.add('started','playing');
  document.addEventListener('visibilitychange',syncPlayback);
  video.src=cut.url;syncPlayback();
 }
 on('cinematicSuggested',playMovie);
 function movieFrame(dt){
  if(!state.run||!state.settings.cinematics)return stopMovie('cancel');
  const {video,stage}=movie;
  if(state.paused||document.hidden||video.paused)syncPlayback();
  if(state.paused||document.hidden)return;
  const time=video.currentTime;
  movie.stall=time===movie.time?movie.stall+dt:0;
  if(movie.stall>12)return stopMovie('timeout');
  if(video.duration-time<=.25&&video.duration-movie.time>.25)stage.classList.add('ending');
  movie.time=time;
 }
 return {get current(){return movie},cuts:CINEMATICS,frame:movieFrame,stop:stopMovie};
}

export { createCinema };
