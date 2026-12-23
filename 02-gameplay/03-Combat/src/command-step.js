import { clashTarget, vulnerable } from './weapons.js';
import { isPerfectReload } from './sequence.js';
import { Extended, Strike } from '../../06-Balance/src/balance.js';

function liveCommand(run,input,x,y,aim,held,specialHeld,useHealPotion){
 const player=run.p,state=run.fight,dt=1/60;
 if(run.execution||run.levelState?.transition){input.reset();return {}}
 held=input.resumePointer?.()||held;
 const release=run.weapon===1&&input.release;
 if(release){
  held=false;
  if(!player.drawReady)input.clearRelease();
 }
 const frame=input.next();
 const command={liveIntent:true,x,y,...aim,held,specialHeld,fire:false,dash:false,special:false,ult:false};
 const attack=input.head('attack');
 const fresh=attack?.frame===frame;
 const reload=state.reload;
 const perfect=fresh&&isPerfectReload(reload);
 if(reload>6&&!perfect&&attack)input.take('attack');
 if(player.dashing>dt){
  if(perfect)input.take('attack');
  return command;
 }
 const special=input.head('special'),dash=input.head('dash');
 const counter=special&&clashTarget(run,Strike.parry);
 const follow=(player.reprise>dt||state.push)&&run.enemies.some(enemy=>!enemy.dead&&!enemy.bound&&enemy.spawn<=.23&&Math.hypot(enemy.x-player.x,enemy.y-player.y)<600);
 let action;
 if(counter){
  action='special';
  if(dash&&player.dash<=dt)input.take('dash');
 }else if(dash&&player.dash<=dt)action='dash';
 else if(special&&(vulnerable(run)||follow))action='special';
 else if(input.head('ult')&&player.ult>=100)action='ult';
 else if(special&&player.cd<=dt)action='special';
 if(action){
  if(release)input.clearRelease();
  const chosen=input.take(action);
  if(chosen.aim)Object.assign(command,chosen.aim);
  if(perfect)input.take('attack');
  command[action]=true;
  return command;
 }
 if(input.head('heal')){
  input.take('heal');
  if(!run.practice&&run.heals&&player.hp<player.max&&useHealPotion?.()){
   command.healed=true;
   if(perfect)input.take('attack');
   return command;
  }
 }
 // Dodge and healing may defer the release. A committed action above
 // cancels it. Only consume the saved point on a playable step.
 if(release&&player.drawReady){
  input.clearRelease();
  Object.assign(command,release);
 }
 if(perfect){
  input.take('attack');command.fire=true;command.reloadTap=true;
  return command;
 }
 if(reload>1||player.pending||player.recovery>dt||player.edge>0||player.drawReady)return command;
 const chargeCost=run.fight?0:Strike.chargeCost;
 if(held&&player.holdTime+dt>=Extended.chargeTime&&player.ult>=chargeCost)return command;
 const tap=input.take('attack');
 command.fire=!!tap||held;
 command.attackTap=!!tap;
 if(tap?.aim)Object.assign(command,tap.aim);
 return command;
}

export function commandStep(run,queue,x,y,aim,held,specialHeld,input,useHealPotion){
 if(input&&run.mode==='extended'&&run.fight)return liveCommand(run,input,x,y,aim,held,specialHeld,useHealPotion);
 const player=run.p,dt=1/60;
 if(run.execution||run.levelState?.transition){for(const key in queue)queue[key]=0;return {}}
 const dash=queue.dash>0&&player.dash<=dt;
 const available=!dash&&player.dashing<=dt;
 const ult=available&&queue.ult>0&&player.ult>=100;
 const special=!!(available&&!ult&&queue.special>0&&(player.cd<=dt||player.clash>0||player.reprise>0||player.execute>0||run.fight?.push));
 const attack=available&&!ult&&!special&&player.recovery<=dt&&(held||queue.attack>0);
 for(const key in queue)queue[key]=Math.max(0,queue[key]-dt);
 if(dash)queue.dash=0;
 if(ult)queue.ult=0;
 if(special)queue.special=0;
 if(attack)queue.attack=0;
 return {x,y,...aim,fire:attack,held,special,specialHeld,dash,ult};
}
