'use strict';
import { setInputMode } from './bindings.js';
import { liveInput, menuAxis, stickVector } from './live-input.js';

const buttons={0:'confirm',1:'cancel',2:'actionX',3:'actionY',4:'shoulderLeft',5:'shoulderRight',8:'back',9:'pause',12:'up',13:'down',14:'left',15:'right'};
const actions={confirm:'attack',cancel:'special',actionX:'heal',actionY:'ult',shoulderLeft:'dash',up:'up',down:'down',left:'left',right:'right'};
const buffered=new Set(['attack','dash','special','ult','heal']);
const changed=(vector,previous)=>vector&&(!previous||Math.hypot(vector.x-previous.x,vector.y-previous.y)>.08||Math.abs(vector.strength-previous.strength)>.12);

export const bindInput=({canvas,getState,isLivePlay,isLiveCourt,setPaused,save,clearInput,unlock,useHealPotion,buffer,hold,aim,primary,resolve,releaseAim})=>{
 const bag=new AbortController(),pressed=new Set();
 const listen=(target,name,handler,capture=false)=>target.addEventListener(name,handler,{signal:bag.signal,capture});
 let suspended=false,activePad=null,awaitNeutral=false,epoch=liveInput.epoch;
 let left=null,right=null,direction='',repeatAt=0,waitLeft=false,waitRight=false;
 let pointerButtons=0,lastPointer=null,canvasPress=null;
 const state=()=>getState()||{};
 const inBattle=()=>{
  if(suspended||!isLivePlay()&&!isLiveCourt())return false;
  const current=state(),run=current.run||current.court;
  return current.loaded&&!current.inputBlocked&&!run?.execution&&!run?.levelState?.transition;
 };
 function update(source,action,down,tap=true){
  if(!action)return;
  if(!down){
   const any=liveInput.setHeld(source,action,false,tap&&inBattle()?releaseAim:null);
   hold(action,any);
   if(action==='attack')primary(any);
   return;
  }
  if(!inBattle())return;
  const current=state(),run=current.run||current.court;
  if(action==='heal'&&(!isLivePlay()||!run.heals||run.p.hp>=run.p.max))return;
  unlock();
  liveInput.setHeld(source,action,true);
  hold(action,true);
  if(action==='attack')primary(true);
  if(!tap||!buffered.has(action))return;
  if(run?.mode==='extended'&&run.fight){
   const snapshot=source.startsWith('pointer:')&&action!=='dash'?lastPointer:null;
   liveInput.press(action,null,snapshot);
  }
  else if(action==='heal')useHealPotion();
  else buffer(action);
 }
 function emit(control,down,extra={}){
  const detail={control,pressed:down,battle:inBattle(),...extra};
  window.dispatchEvent(new CustomEvent('godtide:gamepad',{detail}));
  return detail.consume===true;
 }
 function clearPad(){
  for(const control of pressed){
   emit(control,false,{disconnected:true});
   update('pad:'+control,actions[control],false,false);
  }
  pressed.clear();left=right=null;direction='';repeatAt=0;waitLeft=waitRight=false;
  liveInput.axes.move=liveInput.axes.aim=null;
 }
 function pollInput(){
  if(suspended||document.hidden)return;
  resumePointer();
  const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);
  const pad=pads.find(item=>item.index!==activePad&&item.buttons.some(button=>button.pressed))||
   pads.find(item=>item.index===activePad)||pads[0];
  if(activePad!==null&&pad?.index!==activePad){
   clearPad();clearInput('cancel');activePad=null;awaitNeutral=true;
   if(document.body.dataset.device==='pad')setInputMode('keyboard');
  }
  if(!pad)return;
  activePad=pad.index;
  const horizontal=pad.axes[0]||0,vertical=pad.axes[1]||0;
  const aimX=pad.axes[2]||0,aimY=pad.axes[3]||0;
  if(awaitNeutral){
   if(pad.buttons.some(button=>button.pressed)||pad.axes.some(value=>Math.abs(value)>.35))return;
   awaitNeutral=false;
  }
  if(epoch!==liveInput.epoch){
   epoch=liveInput.epoch;direction='';repeatAt=0;
   waitLeft=!!left;waitRight=!!right;
  }
  const wasInBattle=inBattle();
  const newLeft=stickVector(horizontal,vertical,left,.20,.15);
  const newRight=stickVector(aimX,aimY,right,.24,.18);
  const moved=changed(newLeft,left),aimed=changed(newRight,right);
  if(moved||aimed)setInputMode('pad');
  if(!newLeft)waitLeft=false;
  if(!newRight)waitRight=false;
  if(!wasInBattle){
   waitLeft=!!newLeft;waitRight=!!newRight;
  }
  if(wasInBattle){
   liveInput.axes.move=waitLeft?null:newLeft;
   if(!waitRight&&(aimed||newRight&&liveInput.axes.aim)){
    liveInput.axes.aim={...newRight,y:newRight.y/.68};
    aim();
   }
  }
  left=newLeft;right=newRight;
  let navigated=false;
  for(const [index,control] of Object.entries(buttons)){
   const down=!!pad.buttons[index]?.pressed;
   if(down===pressed.has(control))continue;
   if(down){pressed.add(control);setInputMode('pad')}
   else pressed.delete(control);
   const consumed=emit(control,down);
   if(!down||wasInBattle&&!consumed)update('pad:'+control,actions[control],down);
   if(down&&Number(index)>=12)navigated=true;
  }
  const next=wasInBattle?'':menuAxis(horizontal,vertical,direction);
  const now=performance.now();
  if(next!==direction){
   if(direction)emit(direction,false,{axis:true});
   direction=next;
   if(next&&!navigated)emit(next,true,{axis:true});
   repeatAt=now+260;
  }else if(direction&&now>=repeatAt&&!navigated){
   emit(direction,true,{axis:true,repeat:true});
   repeatAt=now+120;
  }
 }
 function focusLost(){
  suspended=true;awaitNeutral=true;pointerButtons=0;lastPointer=canvasPress=null;
  clearPad();clearInput('cancel');
  if(isLivePlay())setPaused(true);
  else if(isLiveCourt())window.dispatchEvent(new Event('godtide:courtBlur'));
 }
 listen(window,'blur',focusLost);
 listen(window,'focus',()=>{suspended=false});
 listen(document,'visibilitychange',()=>{if(document.hidden)focusLost();else suspended=false});
 listen(window,'pagehide',()=>{if(state().loaded)save()});
 listen(canvas,'contextmenu',event=>event.preventDefault());

 function resumePointer(){
  if(!canvasPress||!(pointerButtons&1)||canvasPress.epoch===liveInput.epoch||!inBattle())return;
  const current=state(),run=current.run||current.court;
  if(canvasPress.run!==run||!run?.fight){canvasPress=null;pointerButtons=0;return}
  canvasPress.epoch=liveInput.epoch;
  setInputMode('mouse');liveInput.axes.aim=null;lastPointer=canvasPress.point;
  aim(lastPointer.x,lastPointer.y);
  update('pointer:1','attack',true,false);
  return true;
 }
 function pointer(event){
  if(suspended||canvasPress&&event.pointerId!==canvasPress.id)return;
  if(event.type==='pointerup'?!canvasPress:event.defaultPrevented)return;
  const point={x:event.clientX,y:event.clientY},before=pointerButtons;
  const down=event.type==='pointerdown';
  const buttons=event.buttons??(down?1<<event.button:0);
  if(!down&&!canvasPress&&buttons)return;
  const active=inBattle();
  if(down){
   const current=state();
   canvasPress={id:event.pointerId,run:current.run||current.court,point,epoch:active?liveInput.epoch:null};
   if(event.isPrimary&&event.isTrusted)canvas.setPointerCapture?.(event.pointerId);
  }
  pointerButtons=buttons;
  if(!buttons)canvasPress=null;
  if(canvasPress){
   canvasPress.point=point;
   if(!active)canvasPress.epoch=null;
  }
  if(!active)return;
  if(before&1)resumePointer();
  const moved=lastPointer&&Math.hypot(point.x-lastPointer.x,point.y-lastPointer.y)>=4;
  if(down||moved||before!==pointerButtons){
   setInputMode('mouse');liveInput.axes.aim=null;lastPointer=point;
  }
  if(!lastPointer)lastPointer=point;
  if(!liveInput.axes.aim)aim(point.x,point.y);
  for(const [mask,action] of [[1,'attack'],[2,'special'],[4,'dash']]){
   if(!((before^pointerButtons)&mask))continue;
   if(isLiveCourt()&&!state().court.trial&&mask!==1)continue;
   update('pointer:'+mask,action,!!(pointerButtons&mask));
  }
  if(down)event.preventDefault();
 }
 listen(canvas,'pointermove',pointer);
 listen(canvas,'pointerdown',pointer);
 listen(canvas,'pointerup',pointer);
 listen(window,'pointerup',pointer,true);
 function cancelPointer(event){
  if(!canvasPress||event.pointerId!==canvasPress.id)return;
  pointerButtons=0;canvasPress=null;clearInput('cancel');
 }
 listen(canvas,'pointercancel',cancelPointer);
 listen(window,'pointercancel',cancelPointer,true);
 listen(window,'keyup',event=>update(event.code,resolve(event.code),false));
 listen(window,'keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey||event.repeat||event.defaultPrevented||event.isComposing)return;
  if(![document.body,canvas,window].includes(event.target)||!inBattle())return;
  const action=resolve(event.code);
  if(!action)return;
  setInputMode('keyboard');
  if(action==='attack'||(action==='special'||action==='ult')&&['KeyU','KeyK'].includes(event.code)){
   liveInput.axes.aim=null;aim();
  }
  update(event.code,action,true);event.preventDefault();
 });
 liveInput.resumePointer=resumePointer;
 liveInput.dropPointer=()=>{pointerButtons=0;canvasPress=lastPointer=null};
 const timer=setInterval(pollInput,8);
 pollInput();
 return ()=>{clearInterval(timer);delete liveInput.resumePointer;delete liveInput.dropPointer;clearPad();bag.abort()};
};

