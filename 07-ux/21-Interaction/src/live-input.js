const windows={attack:7,dash:8,special:8,ult:7,heal:6};

export function createLiveInput(){
 const pending=new Map(),held=new Map();
 let frame=0,epoch=0,release=null;
 const axes={move:null,aim:null};
 const reset=()=>{
  pending.clear();held.clear();release=null;frame=0;epoch++;
  axes.move=axes.aim=null;
 };
 function press(action,aim=null,pointer=null){
  if(!Object.hasOwn(windows,action))return;
  if(!pending.has(action))pending.set(action,[]);
  const entries=pending.get(action);
  if(entries.length<windows[action])entries.push({frame,aim,pointer});
 }
 function next(){
  for(const [action,entries] of pending){
   while(entries.length&&entries[0].frame+windows[action]<=frame)entries.shift();
   if(!entries.length)pending.delete(action);
  }
  return frame++;
 }
 function setHeld(source,action,down,releaseAim){
  const lastAttackUp=!down&&action==='attack'&&held.get(source)===action;
  if(down)held.set(source,action);else held.delete(source);
  for(const current of held.values())if(current===action)return true;
  // Only the last physical source can release a draw. A new down, even
  // before the next simulation step, belongs to the next draw.
  if(lastAttackUp&&!release&&releaseAim)release=releaseAim();
  return false;
 }
 const head=action=>pending.get(action)?.[0];
 const take=action=>pending.get(action)?.shift();
 return {axes,press,head,take,next,reset,setHeld,get epoch(){return epoch},
  get release(){return release},clearRelease(){release=null}};
}

export const liveInput=createLiveInput();
export const resetLiveInput=reason=>{
 if(reason==='cancel')liveInput.dropPointer?.();
 liveInput.reset();
};

export function stickVector(horizontal,vertical,previous,enter,leave){
 const magnitude=Math.hypot(horizontal,vertical);
 if(magnitude<(previous?leave:enter))return null;
 return {x:horizontal/magnitude,y:vertical/magnitude,strength:Math.min(1,Math.max(0,(magnitude-leave)/(1-leave)))};
}

export function menuAxis(horizontal,vertical,previous){
 const side=Math.abs(horizontal),height=Math.abs(vertical);
 if(Math.max(side,height)<(previous?.35:.55))return '';
 const lateral=previous==='right'||previous==='left';
 const useSide=previous&&Math.abs(side-height)<.15?lateral:side>height;
 return useSide?horizontal>0?'right':'left':vertical>0?'down':'up';
}

const cones={mouse:[6,4,3],stick:[12,9,7]};
const limits={mouse:[2,1.5,1],stick:[5,3,2]};
export function assistedAim(run,raw,source,visibleId,blocked,previous){
 const player=run.p,weapon=run.weapon;
 const dx=raw.ax-player.x,dy=raw.ay-player.y,length=Math.hypot(dx,dy);
 if(length<1)return raw;
 const direction=Math.atan2(dy,dx),degrees=Math.PI/180;
 let best=null;
 for(const enemy of run.enemies){
  if(source==='mouse'&&visibleId!==enemy.id)continue;
  if(enemy.dead||enemy.hp<=0||enemy.ward>0||enemy.bound||enemy.spawn>.23)continue;
  const offsetX=enemy.x-player.x,offsetY=enemy.y-player.y;
  const distance=Math.hypot(offsetX,offsetY);
  if(distance>(weapon===0?320:890)||distance<1)continue;
  const angle=Math.atan2(offsetY,offsetX)-direction;
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  if(Math.abs(delta)>cones[source][weapon]*degrees||run.levelState?.id&&blocked(run.levelState,player,enemy))continue;
  const score=Math.abs(delta)-(previous?.id===enemy.id&&previous.until>=run.fight.frame?2*degrees:0);
  if(!best||score<best.score||score===best.score&&(distance<best.distance||distance===best.distance&&enemy.id<best.id))
   best={score,distance,id:enemy.id,delta};
 }
 if(!best){previous.id=null;return raw}
 if(previous.id!==best.id||run.fight.frame>previous.until){
  previous.id=best.id;previous.until=run.fight.frame+2;
 }
 const cap=Math.min(limits[source][weapon]*degrees,weapon===2?8/length:Infinity);
 const adjusted=direction+Math.max(-cap,Math.min(cap,best.delta*.35));
 return {ax:player.x+length*Math.cos(adjusted),ay:player.y+length*Math.sin(adjusted)};
}
