import { Stages, current } from '../../../03-world/08-Level/src/progress.js';
import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';

export function validateLevel(run,ok,int){
 const state=run.levelState;
 ok(state?.version===1&&[1,2].includes(state.pool)&&run.sluice===true&&!run.vow&&!run.prize);
 ok(int(state.layoutSeed,4294967295)&&int(state.ticks)&&int(state.phaseTicks,state.ticks));
 ok(state.awarded===false&&!run.tide.awarded&&!run.tide.banked);
 const row=current(run),anvil=run.anvil;
 ok(!anvil||run.status==='choice'&&run.cards.length>0&&run.cards.length<=3);
 ok(run.level===run.cards.length+1+Number(run.status==='choice'&&!anvil)&&run.level<=10);
 ok(run.runes.reduce((sum,value)=>sum+value,0)===Math.min(3,run.cards.length)-Number(anvil));
 ok(run.next===Extended.experience[Math.min(run.level-1,8)]);
 ok(new Set(run.choices.map(card=>card.id)).size===run.choices.length);
 if(!row){
  ok(state.id===null&&state.pool===1&&!run.wave&&state.batch===0&&!state.ticks&&!state.transition&&!state.phase&&!state.mechanism);
  ok(!run.enemies.length&&!run.kills&&!run.execution&&!run.props.length&&!run.well&&run.level===1);
  return;
 }
 ok(row.id===state.id&&row.wave===run.wave&&row.pool===state.pool&&int(state.batch,row.batches.length)&&state.batch>0);
 const prior=Stages.slice(0,row.index-1).reduce((sum,item)=>sum+item.count,0);
 const sent=row.batches.slice(0,state.batch).join('');
 ok(int(run.stageKills,sent.length)&&run.stageKills+run.enemies.length===sent.length&&run.kills===prior+run.stageKills);
 ok(run.uid===run.kills+run.enemies.length+1);
 ok(int(state.transition,row.id==='A7'?72:36));
 if(state.transition)ok(!run.enemies.length&&!run.execution&&!run.shots.length&&!run.hazards.length&&!run.orders.length&&run.stageKills===row.count&&row.id!=='B7'&&run.status==='play');
 const device=state.mechanism;
 ok(device&&int(device.serial)&&int(device.contact,2)&&int(device.axis,1)&&int(device.lock,3)&&int(device.expires)&&int(device.next));
 if(device.opening!=null)ok(row.id==='B7'&&int(device.opening,state.ticks));
 ok((row.id==='A7'||device.lock===0&&device.expires===0)&&(row.id==='A6'||device.axis===0));
 ok((row.id==='B6'?[-195,0,195]:row.id==='B7'?[-134,0,134]:[0]).includes(device.gap));
 ok(run.props.length===(!state.transition&&['A2','B6'].includes(row.id)?2:0));
 for(const prop of run.props)ok(prop.latch===(row.id==='B6'));
 if(run.well)ok((row.id==='A5'&&run.well.type===0||row.id==='B4'&&run.well.type===1)&&run.well.life>0&&run.well.life<=13&&run.well.progress>=0&&run.well.progress<1);
 for(const enemy of run.enemies){
  const code=sent[enemy.id-prior-1];
  ok(enemy.sluice&&code&&enemy.crown===(code==='C')&&enemy.shellMax===(enemy.crown?3:code==='P'?1:0));
  ok(enemy.kind===(code==='L'?2:code==='H'?1:0));
  ok(enemy.phase===(enemy.crown?state.phase:1)&&enemy.rage===(enemy.phase===2));
  if(enemy.crown)ok((enemy.hp<=enemy.max*Extended.boss.threshold)===enemy.rage);
 }
 if(row.id==='B7'){
  ok([1,2].includes(state.phase)&&run.enemies.filter(enemy=>enemy.crown).length===Number(run.kills<62));
  if(run.execution)ok(state.phase===2&&run.execution.id===prior+1&&run.kills===62);
 }else ok(!run.execution&&state.phase===0);
 if(state.phase!==2)ok(!state.phaseTicks);
 if(run.p.execute)ok(state.phase===2&&run.enemies.some(enemy=>enemy.crown&&enemy.id===run.p.execute));
 for(const shot of run.shots){
  if(shot.reflected)ok(row.id==='B2'&&shot.secondary&&!shot.hostile);
  ok(shot.ids.every(id=>id>prior&&id<run.uid));
 }
 for(const hazard of run.hazards){
  if(hazard.cable)ok(row.id==='A3'&&!hazard.conductive||row.id==='B4'&&hazard.conductive);
  if(hazard.steam)ok(row.id==='A6');
  if(hazard.crest)ok(['A4','B6','B7'].includes(row.id));
  if(hazard.bellPhase)ok(state.phase===2);
  if(hazard.serial!=null)ok(int(hazard.serial,device.serial));
  if(hazard.hostile&&hazard.source){
   ok(int(hazard.source,run.uid-1)&&hazard.source>prior);
   if(!hazard.done)ok(run.enemies.some(enemy=>enemy.id===hazard.source));
  }
 }
}

 const groups=[
  ['up','向上移动','KeyW'],['left','向左移动','KeyA'],['down','向下移动','KeyS'],['right','向右移动','KeyD'],
  ['dash','闪避','Space'],['heal','药剂','KeyF'],['ult','终极','KeyQ'],
  ['attack','普攻 · 同鼠标左键','KeyJ'],['special','特技与迎击','KeyE']
 ];
 const origin=Object.freeze(Object.fromEntries(groups.map(([k,_,c])=>[k,c])));
 const labels={Space:'空格',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'左 Shift',ShiftRight:'右 Shift'};
 const available=c=>typeof c==='string'&&(/^(Key[A-Z]|Digit[4-9]|Digit0)$/.test(c)&&!['KeyR'].includes(c)||Object.hasOwn(labels,c));
 const readable=c=>labels[c]||c.replace(/^Key|^Digit/,'');
 function validated(raw){
  const list=groups.map(([k])=>raw?.[k]);
  if(!list.every(available)||new Set(list).size!==groups.length)return origin;
  return Object.fromEntries(groups.map(([k])=>[k,raw[k]]))
 }

export { groups, origin, labels, available, readable, validated };
