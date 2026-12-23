'use strict';
const CUT_INFO=Object.freeze({
  0:{region:'沉钟水闸',subject:'楞思娘',type:'区域登场 · 断桥迎敌',seconds:10},
  1:{region:'断桥',subject:'楞思娘',type:'战后尾声',seconds:35.05},
  2:{region:'静水阶',subject:'炽翼裁决者 · 巨剑',type:'破甲终结',seconds:1.866667},
  3:{region:'静水阶',subject:'炽翼裁决者 · 连弩',type:'贯心终结',seconds:1.866667},
  4:{region:'静水阶',subject:'炽翼裁决者 · 法环',type:'坠星终结',seconds:1.866667},
  5:{region:'沉钟水闸',subject:'水闸',type:'区域前奏 · 影厅开场',seconds:9.933333}
});
const formatDuration=seconds=>(Math.round(Math.max(0,Number(seconds)||0)*10)/10).toFixed(1).padStart(4,'0')+'s';
const category=shot=>shot.kind==='sluice_execution'?'处决':'过场';
const seekStep=duration=>duration>0&&duration<3?0.5:2;
const cutIndexText=(index,total)=>String(index+1).padStart(2,'0')+' / '+String(total).padStart(2,'0');
const ICON_PLAY='<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5 3.6L16.5 10L5 16.4Z"/></svg>';
const ICON_PAUSE='<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="4.5" y="3.5" width="4" height="13" rx="1"/><rect x="11.5" y="3.5" width="4" height="13" rx="1"/></svg>';
const ICON_VOL='<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5H7L11.5 4V16L7 12.5H3.5Z" fill="currentColor" stroke="none"/><path d="M14 7.2C15.3 8.4 15.3 11.6 14 12.8"/><path d="M16.2 5C18.4 7.5 18.4 12.5 16.2 15"/></svg>';
const ICON_MUTE='<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5H7L11.5 4V16L7 12.5H3.5Z" fill="currentColor" stroke="none"/><path d="M14 7.5L18 12.5M18 7.5L14 12.5"/></svg>';
const ICON_FS='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5V3.5H7.5M12.5 3.5H16.5V7.5M16.5 12.5V16.5H12.5M7.5 16.5H3.5V12.5"/></svg>';
export const GodtideTheatre=({C,S,$,show,back,node,button,action,inTheatre})=>{
let session=null;
let inlineTimer=null;
window.addEventListener('keydown',event=>{
 if(!session||event.ctrlKey||event.altKey||event.metaKey)return;
 if(event.code==='ArrowUp'||event.code==='ArrowDown'){
  event.preventDefault();event.stopImmediatePropagation();
  session.adjustVolume(event.code==='ArrowUp'?5:-5);
 }else if(event.code==='ArrowLeft'||event.code==='ArrowRight'){
  if(!document.activeElement.closest('.playlist'))session.focusSeek();
 }else if(!event.repeat){
  if(event.code==='KeyM')session.mute();
  if(event.code==='KeyF')session.fullscreen();
 }
},true);
window.addEventListener('godtide:gamepad',({detail})=>{
 if(detail.pressed&&detail.axis&&(detail.control==='left'||detail.control==='right'))session?.focusSeek();
});
function cinema(){
 show('cinema','过场影厅','1–6 / LB·RB 切段　空格 / A 播停　←→ 跳转　M 静音　F 全屏');
 const frame=node('div','','screen'),video=node('video'),controls=node('div','','theater-controls');
 const stage=node('div','','theater-stage'),badge=node('span','','theater-play-mark');
 badge.setAttribute('aria-hidden','true');badge.innerHTML=ICON_PLAY;
 stage.append(video,badge);
 const playBtn=node('button','','theater-ctrl-btn theater-play-btn');
 playBtn.type='button';playBtn.setAttribute('aria-label','播放或暂停');playBtn.innerHTML=ICON_PAUSE;
 const seekWrap=node('div','','theater-seek');
 seekWrap.setAttribute('role','slider');seekWrap.setAttribute('tabindex','0');seekWrap.setAttribute('aria-label','播放进度');
 seekWrap.setAttribute('aria-valuemin','0');seekWrap.setAttribute('aria-valuemax','100');seekWrap.setAttribute('aria-valuenow','0');
 const seekTrack=node('div','','theater-seek-track');
 const seekFill=node('div','','theater-seek-fill');
 const seekThumb=node('span','','theater-seek-thumb');
 seekTrack.append(seekFill,seekThumb);
 seekWrap.append(seekTrack);
 const timeReadout=node('span','','theater-time'),timeEl=node('b');
 timeReadout.append(timeEl);
 const muteBtn=node('button','','theater-ctrl-btn theater-mute-btn');
 const speaker=node('span'),volume=node('output','','volume-state'),slider=node('input','','theater-volume');
 slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.id='theater-volume';
 slider.setAttribute('aria-label','影片音量');slider.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown');
 slider.title='拖动或按 ↑ / ↓ 调节音量';
 volume.htmlFor.add(slider.id);
 muteBtn.type='button';muteBtn.setAttribute('aria-keyshortcuts','M');
 muteBtn.append(speaker);
 const fsBtn=node('button','','theater-ctrl-btn theater-fs-btn');
 fsBtn.type='button';fsBtn.setAttribute('aria-label','切换全屏');fsBtn.setAttribute('aria-keyshortcuts','F');fsBtn.innerHTML=ICON_FS;
 const cutStep=direction=>{
  const step=button(controls,'',()=>session.step(direction),'theater-ctrl-btn');
  step.setAttribute('aria-label',direction<0?'上一段':'下一段');
  step.dataset.key=direction<0?'LB':'RB';
  step.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5v14l11-7zM16 5h3v14h-3z"/></svg>';
  if(direction<0)step.firstChild.style.scale='-1 1';
  return step;
 };
 playBtn.dataset.key='空格';muteBtn.dataset.key='M';fsBtn.dataset.key='F';
 controls.append(cutStep(-1),playBtn,cutStep(1),seekWrap,timeReadout,muteBtn,slider,volume,fsBtn);
 const panel=node('aside','','playlist-panel');
 const head=node('div','','playlist-head');
 const headTitle=node('strong','影片目录');
 const counter=node('b','01 / 06','playlist-counter');
 head.append(headTitle,counter);
 const cuts=node('div','','playlist scroll');
 panel.append(head,cuts);
 video.playsInline=true;video.controls=false;video.preload='auto';
 video.volume=Math.max(0,Math.min(1,Number(S().settings.filmVol??.79)||0));video.muted=!video.volume;
 frame.append(stage);$('content').append(frame,panel);
 const order=[0,1,2,3,4,5];
 let now=0,autoAdvance=true,currentExpectedSec=0,dragging=false;
 const infoFor=shot=>CUT_INFO[shot.index]||{region:'未登记区域',subject:shot.title,type:shot.kind||'影厅片段',seconds:0};
 const describe=(shot,info)=>info.region+' · '+info.subject+' · '+info.type;
 const duration=()=>Number.isFinite(video.duration)&&video.duration>0?video.duration:currentExpectedSec;
 const describeFull=(shot,info)=>describe(shot,info)+' · '+formatDuration(info.seconds);
 const inlineToast=node('span','','theater-toast-inline');
 inlineToast.setAttribute('role','status');
 const flashInline=text=>{
  inlineToast.textContent=text;
  clearTimeout(inlineTimer);
  inlineTimer=setTimeout(()=>inlineToast.textContent='',1500);
 };
 stage.append(inlineToast);
 const syncPlayUi=()=>{
  const paused=video.paused||video.ended;
  playBtn.innerHTML=paused?ICON_PLAY:ICON_PAUSE;
  playBtn.setAttribute('aria-label',paused?'播放':'暂停');
  stage.dataset.paused=String(paused);
  const item=cuts.children[now];
  item.dataset.paused=String(paused);
  item.querySelector('.cut-state').setAttribute('aria-label',video.ended?'已结束':paused?'已暂停':'播放中');
 };
 let audibleVolume=video.volume||.65;
 const syncMuteUi=()=>{
  const muted=video.muted||video.volume<=0;
  if(!muted)audibleVolume=video.volume;
  slider.value=String(Math.round(video.volume*100));
  const value=slider.value+'%';
  speaker.innerHTML=muted?ICON_MUTE:ICON_VOL;
  volume.value=muted?'静音':value;
  slider.style.setProperty('--volume',value);
  slider.dataset.muted=String(muted);
  slider.setAttribute('aria-valuetext',muted?'静音，音量 '+value:value);
  muteBtn.setAttribute('aria-pressed',String(muted));
  muteBtn.setAttribute('aria-label',muted?'取消静音':'静音，当前音量 '+value);
 };
 const setVolume=percent=>{
  video.volume=Math.max(0,Math.min(100,percent))/100;
  video.muted=video.volume===0;
  syncMuteUi();
 };
 const syncTimeUi=()=>{
  const dur=duration();
  const cur=Math.min(dur||0,Math.max(0,video.currentTime||0));
  const pct=dur>0?Math.max(0,Math.min(100,(cur/dur)*100)):0;
  seekFill.style.width=pct.toFixed(2)+'%';
  seekThumb.style.left=pct.toFixed(2)+'%';
  seekWrap.setAttribute('aria-valuenow',String(Math.round(pct)));
  timeEl.textContent=formatDuration(cur)+' / '+formatDuration(dur);
  seekWrap.setAttribute('aria-valuetext',timeEl.textContent);
 };
 const togglePlay=()=>{
  if(video.paused||video.ended)video.play().catch(()=>flashInline('请点击播放'));
  else video.pause();
  syncPlayUi();
 };
 const seekAtClientX=clientX=>{
  const rect=seekTrack.getBoundingClientRect();
  if(rect.width<=0)return;
  const ratio=Math.max(0,Math.min(1,(clientX-rect.left)/rect.width));
  const dur=duration();
  if(dur>0)video.currentTime=ratio*dur;
  syncTimeUi();
 };
 playBtn.addEventListener('click',togglePlay);
 video.addEventListener('click',togglePlay);
 slider.addEventListener('input',()=>setVolume(slider.valueAsNumber));
 muteBtn.addEventListener('click',()=>{
  if(video.muted||video.volume<=0){
   if(video.volume<=0)video.volume=audibleVolume;
   video.muted=false;
  }else video.muted=true;
  syncMuteUi();
 });
 fsBtn.addEventListener('click',()=>{
  if(frame.matches(':fullscreen'))document.exitFullscreen().catch(()=>{});
  else frame.requestFullscreen?.().catch(()=>flashInline('当前无法全屏'));
 });
 seekWrap.addEventListener('pointerdown',e=>{
  dragging=true;
  seekWrap.setPointerCapture?.(e.pointerId);
  seekAtClientX(e.clientX);
 });
 seekWrap.addEventListener('pointermove',e=>{if(dragging)seekAtClientX(e.clientX)});
 const stopDrag=e=>{if(!dragging)return;dragging=false;seekWrap.releasePointerCapture?.(e.pointerId)};
 seekWrap.addEventListener('pointerup',stopDrag);
 seekWrap.addEventListener('pointercancel',stopDrag);
 const seek=direction=>{
  const dur=duration();
  if(!dur)return;
  video.currentTime=Math.max(0,Math.min(dur,video.currentTime+direction*seekStep(dur)));
  syncTimeUi();
 };
 const syncDuration=()=>{
  const dur=duration();
  cuts.children[now].querySelector('time').textContent=formatDuration(dur);
  syncTimeUi();
 };
 video.addEventListener('play',syncPlayUi);
 video.addEventListener('pause',syncPlayUi);
 video.addEventListener('ended',syncPlayUi);
 video.addEventListener('timeupdate',syncTimeUi);
 video.addEventListener('volumechange',syncMuteUi);
 video.addEventListener('loadedmetadata',syncDuration);
 video.addEventListener('durationchange',syncDuration);
 const centerCut=index=>{
  const item=cuts.children[index];
  if(!item)return;
  const maxScroll=Math.max(0,cuts.scrollHeight-cuts.clientHeight);
  const centered=item.offsetTop-(cuts.clientHeight-item.offsetHeight)/2;
  cuts.scrollTop=Math.max(0,Math.min(maxScroll,centered));
 };
 function play(index,focusCut=false){
  const focused=focusCut||cuts.contains(document.activeElement);
  now=index;
  const shot=C.Media.CINEMATICS[order[index]];
  const info=infoFor(shot);
  currentExpectedSec=info.seconds||0;
  Array.from(cuts.children).forEach((item,position)=>{
   const active=position===index;
   item.setAttribute('aria-pressed',String(active));
   if(active)item.setAttribute('aria-current','true');
   else{
    item.removeAttribute('aria-current');
    item.querySelector('.cut-state').removeAttribute('aria-label');
    delete item.dataset.paused;
   }
  });
  counter.textContent=cutIndexText(index,order.length);
  if(focused&&!frame.matches(':fullscreen'))cuts.children[index].focus({preventScroll:true});
  centerCut(index);
  requestAnimationFrame(()=>centerCut(now));
  video.src=shot.url;
  syncDuration();
  syncPlayUi();
  video.play().then(syncPlayUi).catch(error=>{syncPlayUi();if(error.name==='NotAllowedError'&&inTheatre())flashInline('请点击播放')})
 }
 order.forEach((k,i)=>{
   const shot=C.Media.CINEMATICS[k],info=infoFor(shot),b=button(cuts,'',()=>i===now?togglePlay():play(i));
   const label=String(i+1).padStart(2,'0')+'　'+shot.title;
   b.dataset.cutIndex=String(k);b.dataset.kind=shot.kind||info.type;b.title=describeFull(shot,info);
   b.setAttribute('aria-label',label+'　'+describeFull(shot,info));
   const desc=node('span',info.region+' · '+info.type,'cut-desc');
   desc.hidden=true;
   desc.id='cut-description-'+i;
   b.setAttribute('aria-describedby',desc.id);
   const thumb=node('span','','cut-thumb');
   const image=node('img');image.alt='';image.src='assets/ink/cut-thumb-'+k+'.jpg';
   const equalizer=node('span','','cut-state');
   equalizer.setAttribute('role','img');
   equalizer.append(node('em'),node('em'),node('em'));
   thumb.append(image,node('i',String(i+1).padStart(2,'0')),equalizer);
   const line=node('span','','cut-line');
   line.append(node('span',category(shot),'cut-kind'),node('span',shot.title,'cut-title'),node('time',formatDuration(info.seconds),'cut-dur'));
   b.append(thumb,line,desc)
 });
  video.onended=()=>{syncPlayUi();if(autoAdvance&&now<order.length-1&&inTheatre())play(now+1)};
 video.onerror=()=>{if(inTheatre()&&video.hasAttribute('src'))flashInline('片段无法播放')};
 const footer=$('buttons');
 footer.className='theatre-footer theater-bar';
 const modeGroup=node('div','','theatre-mode-group');
 modeGroup.setAttribute('role','group');
 modeGroup.setAttribute('aria-label','播放模式');
 let btnAuto,btnSingle;
 const syncMode=()=>{
  btnAuto.setAttribute('aria-pressed',String(autoAdvance));
  btnSingle.setAttribute('aria-pressed',String(!autoAdvance));
 };
 btnAuto=button(modeGroup,'连播',()=>{autoAdvance=true;syncMode()},'mode-seg');
 btnSingle=button(modeGroup,'单播',()=>{autoAdvance=false;syncMode()},'mode-seg');
 btnAuto.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12V6h16l-4-4M20 12v6H4l4 4"/></svg>');
 btnSingle.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l12-8Z"/></svg>');
 controls.append(modeGroup);
 footer.append(controls);
 frame.addEventListener('fullscreenchange',()=>{
  if(frame.matches(':fullscreen'))frame.append(controls);
  else if(inTheatre())footer.prepend(controls);
 });
 const exitBtn=action('返回',back,false);
 exitBtn.classList.add('btn-back','theatre-exit');
 exitBtn.prepend(node('kbd','ESC / B'));
 syncMode();
 syncMuteUi();
 session={
  seek,togglePlay,
  adjustVolume:step=>setVolume(slider.valueAsNumber+step),
  mute:()=>muteBtn.click(),fullscreen:()=>fsBtn.click(),
  focusSeek:()=>seekWrap.focus({preventScroll:true}),
  select(index){play(index,true)},
  step(direction){this.select((now+direction+order.length)%order.length)},
  close(){
   if(frame.matches(':fullscreen'))document.exitFullscreen();
   else back();
  },
  dispose(){
   clearTimeout(inlineTimer);
   video.onended=video.onerror=null;
   video.pause();video.removeAttribute('src');video.load();
  }
 };
 play(0);
}
return {cinema,current:()=>session,dispose(){session?.dispose();session=null}};
};
