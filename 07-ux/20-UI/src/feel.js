// Menu sound and controller vibration. Nothing here changes game state.
const kicks={
 hurt:[.75,.9,170],clash:[.55,.8,130],shellBreak:[.5,.95,180],gateFinish:[.8,1,330],ult:[.6,1,290],
 boss:[.45,.8,240],phase:[.55,.95,300],death:[.8,1,420],perfect:[.6,.2,95],reprise:[.35,.55,90],drawCut:[.3,.5,80],
 elite:[.35,.65,140],heavy:[.2,.35,55],drawReady:[.4,0,32],kill:[.12,.32,60]
};
let level=0,until=0;
export function rumble(weak,strong,ms){
 if(document.body.dataset.inputMode!=='gamepad')return;
 const now=performance.now(),power=Math.max(weak,strong);
 if(now<until&&power<level)return;
 const pads=Array.from(navigator.getGamepads?.()||[]).filter(pad=>pad?.vibrationActuator?.playEffect);
 if(!pads.length)return;
 const pad=pads.reduce((best,item)=>item.timestamp>best.timestamp?item:best);
 level=power;until=now+ms;
 pad.vibrationActuator.playEffect('dual-rumble',{duration:ms,weakMagnitude:weak,strongMagnitude:strong}).catch(()=>{});
}
export function connectFeel({C,S,overlay}){
 // The first menu press may arrive before a battle has opened the audio device.
 const say=key=>C.Audio.play(key);
 const locked=()=>overlay.dataset.guardState==='locked'&&!overlay.hidden;
 const tone=button=>button.matches('.btn-back,.rank-close,.btn-exit-muted')?'uiBack':
  button.matches('.primary,.launch')?'uiConfirm':
  button.matches('[role=tab],.progression-tab')?'uiTick':'uiPress'; // turning a page is not pressing a button
 let hovered=null;
 document.addEventListener('pointerover',event=>{
  const target=event.target.closest?.('button:enabled')||null;
  if(target===hovered)return;
  hovered=target;
  if(target&&event.pointerType==='mouse'&&!event.buttons&&!locked())say('uiMove');
 });
 document.addEventListener('click',event=>{
  const button=event.target.closest?.('button:enabled');
  // Reward cards speak for themselves, because number keys bypass the click.
  if(!button||button.matches('.pick,.rg-pick')||locked())return;
  C.Audio.wake();
  say(tone(button));
  rumble(.18,0,24);
 },true);
 document.addEventListener('input',event=>{
  if(event.target.matches?.('input[type=range]'))say('uiTick');
 });
 C.on('gameplayEvents',({events,run})=>{
  if(!run||run!==S().run||!S().settings?.shake)return;
  for(const event of events){
   const kick=kicks[event.type]||(event.type==='hit'&&(event.crit||event.heavy)?kicks.heavy:null);
   if(kick)rumble(...kick);
  }
 });
 return {
  move:()=>say('uiMove'),
  back:()=>say('uiBack'),
  select(){say('uiPress');rumble(.18,0,24)},
  claim(){say('uiClaim');rumble(.35,.45,90)}
 };
}
