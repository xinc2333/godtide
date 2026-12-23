import { View } from '../../../04-art/12-Rendering/src/view.js';
import { Tides } from '../../05-Progression/src/tides.js';
import { commandStep } from './command-step.js';
import { assistedAim, liveInput } from '../../../07-ux/21-Interaction/src/live-input.js';
import { blocked } from '../../../03-world/07-Environment/src/pool-geometry.js';

function createCommands({keys,mouse,queue,isLivePlay,isLiveCourt,state,buffer,isFiring,useHealPotion}){
  let owner,previous={};
  function liveAim(run,x,y,point=null){
    const player=run.p,stick=liveInput.axes.aim;
    const pointer=point||(mouse.seen&&!stick?mouse:null);
    let raw,visible=null;
    if(pointer){
      raw=typeof View.aimBase==='function'?View.aimBase(pointer.x,pointer.y):View.aim(pointer.x,pointer.y,run,false);
      if(state.settings.assist){
        if(typeof View.aimHit==='function')visible=View.aimHit(pointer.x,pointer.y,run);
        else{
          const target=View.aim(pointer.x,pointer.y,run,true);
          visible=run.enemies.find(enemy=>enemy.x===target.ax&&enemy.y===target.ay)?.id;
        }
      }
    }else{
      const heading=stick?Math.atan2(stick.y,stick.x):x||y?Math.atan2(y,x):player.a;
      const range=195+(stick&&run.weapon===2?455*stick.strength:0);
      raw={ax:player.x+Math.cos(heading)*range,ay:player.y+Math.sin(heading)*range};
    }
    return state.settings.assist?assistedAim(run,raw,pointer?'mouse':'stick',visible,blocked,previous):raw;
  }
  function movement(){
    const x=Number(keys.has('right'))-Number(keys.has('left'));
    const y=Number(keys.has('down'))-Number(keys.has('up'));
    return x||y?{x,y}:liveInput.axes.move||{x:0,y:0};
  }
  // Snapshot the world point on up, before a second press can move the reticle.
  function releaseAim(){
    const run=state.run||state.court;
    if(run?.mode!=='extended'||run.weapon!==1||!run.fight||!run.p.holdTime)return null;
    const {x,y}=movement();
    return liveAim(run,x,y);
  }
  // Controls sampler
  function sampleControls(activeRun) {
    if(activeRun.execution||activeRun.levelState?.transition){for(const key in queue)queue[key]=0;liveInput.reset();return {}}
    if(activeRun.mode==='extended'&&activeRun.fight){
      if(owner!==activeRun){owner=activeRun;previous={}}
      const {x:horizontal,y:vertical}=movement();
      const target=liveAim(activeRun,horizontal,vertical);
      for(const action of ['attack','special']){
        const entry=liveInput.head(action);
        if(entry?.pointer&&!entry.aim)entry.aim=liveAim(activeRun,horizontal,vertical,entry.pointer);
      }
      return commandStep(activeRun,queue,horizontal,vertical,target,isFiring()||keys.has('attack'),keys.has('special'),liveInput,useHealPotion);
    }
    const x = (+keys.has('right')) - (+keys.has('left'));
    const y = (+keys.has('down')) - (+keys.has('up'));
    const aim = mouse.seen
      ? View.aim(mouse.x, mouse.y, activeRun, state.settings.assist)
      : Tides.intent(activeRun,x,y,state.settings.assist);
    return commandStep(activeRun,queue,x,y,aim,isFiring()||keys.has('attack'),keys.has('special'));
  }

  function sendControls(input = {}) {
    if (!isLivePlay() && !isLiveCourt()) return false;
    const run=state.run||state.court;
    if(run.execution||run.levelState?.transition)return false;
    if(run.mode==='extended'&&run.fight){
      for(const action of ['dash','special','ult','attack','heal']){
        const marker='api:'+action;
        if(input[action]){
          if(!keys.has(marker))liveInput.press(action);
          keys.add(marker);
        }else keys.delete(marker);
      }
      liveInput.axes.aim=liveInput.axes.move=null;
    }
    const bow=run.mode==='extended'&&run.fight&&run.weapon===1;
    for (const action of ['left','right','up','down','attack','special']) {
      if(bow&&action==='attack')continue;
      if (input[action]) keys.add(action); else keys.delete(action);
    }
    for (const action of ['dash','special','ult','attack']) if (input[action]) buffer(action);
    mouse.seen = Number.isFinite(input.screenX) && Number.isFinite(input.screenY);
    if (mouse.seen) {mouse.x=input.screenX;mouse.y=input.screenY;}
    if(bow){
      if(liveInput.setHeld('api:attack','attack',!!input.attack,releaseAim))keys.add('attack');
      else keys.delete('attack');
    }
    return true;
  }
return {sampleControls,sendControls,releaseAim};
}

export { createCommands };
