import { setInputMode } from './bindings.js';

function focusable(root){
 return [...root.querySelectorAll('button:enabled,input:enabled,[tabindex="0"]')].filter(item=>!item.closest('[inert],[hidden],:disabled,[aria-disabled="true"]')&&item.getClientRects().length);
}
function focus(item){
 item?.focus({preventScroll:true});
 item?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function move(list,direction){
 const active=document.activeElement;
 const index=list.indexOf(active);
 if(index<0)return focus(list[0]);
 const forward=direction==='right'||direction==='down';
 const vertical=direction==='up'||direction==='down';
 const start=active.getBoundingClientRect();
 let best=null,distance=Infinity;
 for(const item of list){
  if(item===active)continue;
  const rect=item.getBoundingClientRect();
  const deltaX=(rect.left+rect.right-start.left-start.right)/2;
  const deltaY=(rect.top+rect.bottom-start.top-start.bottom)/2;
  const primary=(vertical?deltaY:deltaX)*(forward?1:-1);
  if(primary<2)continue;
  const score=primary+2*Math.abs(vertical?deltaX:deltaY);
  if(score<distance){distance=score;best=item}
 }
 focus(best||list[(index+(forward?1:-1)+list.length)%list.length]);
}
function scrollList(root,direction){
 const scroll=root.querySelector('.scroll');
 if(!scroll||scroll.scrollHeight<=scroll.clientHeight)return false;
 const before=scroll.scrollTop;
 scroll.scrollTop+=direction*Math.max(40,scroll.clientHeight*.65);
 return before!==scroll.scrollTop;
}
export function toggleFullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 else document.documentElement.requestFullscreen?.().catch(()=>{});
}
export function connectMenu({handlers,$,S,read,clearListening,toggleHud,deviceChanged,notify,C,pause,resume,back,start,home,selectWeapon,codex,rewards,feel,turnPage=()=>false}){
 const root=()=>$(read().menu==='cover'?'cover':'overlay');
 const device=setInputMode;
 window.addEventListener('godtide:inputmode',deviceChanged);
 device('keyboard');
 for(const [id,handler] of Object.entries(handlers)){
  const item=$(id);
  if(item)bindButton(item,()=>{if(S().loaded)handler()});
 }
 function escape(){
  const {menu,listening}=read();
  if(S().cinematic!=null)return C.skipCinema();
  if(listening)return clearListening();
  if(menu==='game')return pause();
  if(menu==='pause')return resume();
  if(menu==='choices')return rewards.cancel();
  if(menu==='result')return home();
  if(!['cover','loading'].includes(menu))back();
 }
 function leave(){
  if(!['game','cover','loading'].includes(read().menu)&&S().cinematic==null)feel?.back();
  escape();
 }
 function navigate(direction){
  const before=document.activeElement;
  travel(direction);
  if(document.activeElement!==before&&read().menu!=='codex')feel?.move();
 }
 function travel(direction){
  const {menu,codexTab}=read(),active=document.activeElement;
  const horizontal=direction==='left'||direction==='right';
  const step=direction==='left'||direction==='up'?-1:1;
  if(menu==='cover'&&!root().contains(active))focus($('start'));
  if(horizontal&&active?.matches('input[type=range]')){
   active.stepUp(step);active.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(menu==='codex'&&horizontal)return codex(codexTab+step);
  if(menu==='choices'&&horizontal&&active.matches('.pick,.rg-pick:not(.rg-option)')){
   const cards=focusable(root()).filter(item=>item.matches('.pick,.rg-pick'));
   return focus(cards[(cards.indexOf(active)+step+cards.length)%cards.length]);
  }
  if(!horizontal){
   const scroll=root().querySelector('.scroll');
   if(scroll&&!scroll.querySelector('button:enabled')&&scrollList(root(),step))return;
   if(menu==='choices'&&active.matches('.pick')&&scrollList(root(),step))return;
  }
  move(focusable(root()),direction);
 }
 function confirm(){
  const {menu}=read(),active=document.activeElement;
  const list=focusable(root());
  if(menu==='cover'&&!list.includes(active))return start();
  const target=list.includes(active)?active:list[0];
  if(!target)return;
  target.click();
 }
 const locked=()=>read().menu==='choices'&&!rewards.ready();
 const stop=event=>{event.preventDefault();event.stopImmediatePropagation()};
 const skip=$('skip'),world=$('world');
 // The film sits above the canvas. Accept a click only if it began and
 // ended on this shot. A drag or a released gameplay hold is not a click.
 let filmPress=null,lastClick=null,blockClick=false,changingShot=false;
 function shotChanged(){
  filmPress=null;
  // All button edges from a single gamepad poll belong to the same screen.
  changingShot=true;
  queueMicrotask(()=>changingShot=false);
 }
 C.on('cinematicSuggested',shotChanged);
 C.on('cinematicEnded',shotChanged);
 C.on('modeChanged',({mode})=>{if(mode==='home')lastClick=null});
 function rememberClick(event){
  lastClick={x:event.clientX,y:event.clientY,time:event.timeStamp};
 }
 $('start').addEventListener('click',event=>{
  if(event.detail&&!skip.hidden)rememberClick(event);
 });
 let pressed=null,accepted=null;
 function clearPointers(){pressed=accepted=filmPress=null;blockClick=false}
 window.addEventListener('blur',clearPointers);
 window.addEventListener('godtide:courtBlur',pause);
 document.addEventListener('visibilitychange',clearPointers);
 document.addEventListener('pointercancel',clearPointers,true);
 let previousPointer;
 document.addEventListener('pointermove',event=>{
  if(filmPress&&Math.hypot(event.clientX-filmPress.x,event.clientY-filmPress.y)>6)filmPress=null;
  if(!previousPointer||event.timeStamp-previousPointer.timeStamp>50){
   previousPointer=event;
   if(Math.hypot(event.movementX,event.movementY)>=4)device('mouse');
   return;
  }
  if(Math.hypot(previousPointer.clientX-event.clientX,previousPointer.clientY-event.clientY)>=4){
   previousPointer=event;device('mouse');
  }
 },true);
 document.addEventListener('pointerdown',event=>{
  device('mouse');clearPointers();
  if(event.isPrimary&&event.button===0){
   // Suppress only a rapid second tap at the same spot. Otherwise the
   // next tap could hit Pause, swing a weapon, or dismiss the results.
   if(lastClick&&event.timeStamp-lastClick.time<300&&Math.hypot(event.clientX-lastClick.x,event.clientY-lastClick.y)<=6){
    blockClick=true;rememberClick(event);return stop(event);
   }
   lastClick=null;
   if(!skip.hidden&&(event.target===world||skip.contains(event.target))){
    filmPress={id:event.pointerId,x:event.clientX,y:event.clientY,canvas:event.target===world};
   }
  }
  if(read().menu!=='choices')return;
  if(locked())return stop(event);
  if(event.button===0)pressed={round:rewards.round(),target:event.target.closest('button'),pointer:event.pointerId};
 },true);
 document.addEventListener('pointerup',event=>{
  if(filmPress)filmPress.released=event.button===0&&event.pointerId===filmPress.id&&
   Math.hypot(event.clientX-filmPress.x,event.clientY-filmPress.y)<=6;
  const press=pressed;pressed=null;
  if(read().menu!=='choices')return;
  if(locked())return stop(event);
  const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest('button');
  if(press?.pointer===event.pointerId&&press.round===rewards.round()&&press.target===hit)accepted=press;
 },true);
 document.addEventListener('click',event=>{
  if(event.detail&&blockClick)return stop(event);
  if(event.detail&&!skip.hidden){
   const press=filmPress;filmPress=null;
   if(!press?.released||!(press.canvas?event.target===world:skip.contains(event.target)))return stop(event);
   rememberClick(event);
   if(press.canvas){stop(event);C.skipCinema()}
   return;
  }
  if(read().menu!=='choices')return;
  if(locked())return stop(event);
  if(!event.detail)return;
  const valid=accepted;accepted=null;
  if(valid?.round!==rewards.round()||valid.target!==event.target.closest('button'))stop(event);
 },true);
 window.addEventListener('godtide:gamepad',event=>{
  const detail=event.detail,{menu,listening,weapon,codexTab}=read();
  const control=detail.control;
  if(!detail.pressed||menu==='loading')return;
  if(changingShot){detail.consume=true;return}
  if(!detail.repeat){lastClick=null;device('pad')}
  if(S().cinematic!=null){
   detail.consume=true;
   if(!detail.repeat&&!detail.axis&&['confirm','cancel','back','pause'].includes(control))C.skipCinema();
   return;
  }
  if(menu==='game'&&control!=='pause')return;
  detail.consume=true;
  if(locked())return;
  if(control==='cancel'||control==='back')return leave();
  if(listening)return;
  if(control==='pause'){
   if(menu==='game')pause();
   else if(menu==='pause')resume();
   else if(menu==='cover')start();
   return;
  }
  if(control==='confirm')return confirm();
  if(['up','down','left','right'].includes(control))return navigate(control);
  if(control==='shoulderLeft'||control==='shoulderRight'){
   const step=control==='shoulderLeft'?-1:1;
   if(menu==='cover')return selectWeapon((weapon+step+3)%3);
   if(menu==='codex')return codex(codexTab+step);
   if(turnPage(step))return;
   return scrollList(root(),step);
  }
 });
 window.addEventListener('keydown',event=>{
  const {menu,listening,codexTab}=read();
  if(event.ctrlKey||event.altKey||event.metaKey||menu==='loading')return;
  const code=event.code;
  if(!event.repeat&&!event.isComposing){lastClick=null;device('keyboard')}
  if(!skip.hidden&&['Space','Enter','NumpadEnter','Escape'].includes(code)){
   stop(event);
   if(!event.repeat&&!event.isComposing)C.skipCinema();
   return;
  }
  if(menu==='game'&&!['Escape','F11','Tab','KeyM'].includes(code))return;
  stop(event);
  if(locked()||event.repeat&&!/^Arrow/.test(code))return;
  if(code==='Escape')return leave();
  if(listening){
   if(!C.assignBinding(listening,code))return notify('该键不可用，请换一个键');
   return clearListening();
  }
  if(code==='F11')return toggleFullscreen();
  if(code==='KeyM'&&menu==='game')return pause();
  if(code==='KeyM'&&menu==='pause')return resume();
  if(menu==='game')return toggleHud();
  if(code==='Tab'){
   const list=focusable(root());
   const current=list.indexOf(document.activeElement);
   feel?.move();
   if(current<0)return focus(event.shiftKey?list.at(-1):list[0]);
   return focus(list[(current+(event.shiftKey?-1:1)+list.length)%list.length]);
  }
  if(code==='PageUp'||code==='PageDown')return scrollList(root(),code==='PageUp'?-1:1);
  if(code.startsWith('Arrow'))return navigate(code.slice(5).toLowerCase());
  if(code==='Enter'||code==='Space'||code==='NumpadEnter')return confirm();
  if(menu==='codex'&&(code==='KeyQ'||code==='KeyE'))return codex(codexTab+(code==='KeyQ'?-1:1));
  if((code==='KeyQ'||code==='KeyE')&&turnPage(code==='KeyQ'?-1:1))return;
  if(menu==='choices'&&code==='KeyR')return rewards.reroll();
  if(/^Digit[1-6]$/.test(code)){
   const index=Number(code[5])-1;
   if(menu==='choices')rewards.choose(index);
   else if(menu==='cover'&&index<3)selectWeapon(index);
  }
 },true);
}
export function bindButton(button,handler){
 button.addEventListener('click',handler);
}
