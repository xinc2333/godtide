import { templates } from './catalog.js';
import { Extended, Strike } from '../../../02-gameplay/06-Balance/src/balance.js';
import { wetSection } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { pool } from './pool.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';
import { drawTemplate } from './facets.js';
import { paintOf,striker } from './strikes.js';

const slot=(group,index)=>group+String(index).padStart(2,'0');
const technique={14:'S03',15:'S04',16:'S10',17:'S18',18:'S08',19:'S05',20:'S14',21:'S15',22:'D07',23:'S15',24:'S21',25:'B04',26:'B07',27:'B05',28:'B02',29:'D05',30:'D08',31:'B14',32:'D05',33:'B15',34:'B10',35:'B22',36:'R04',37:'R05',38:'R06',39:'R04',40:'R07',41:'R05',42:'R14',43:'R15',44:'R14',45:'R04',46:'R21',55:'G05',56:'G07',57:'W08',58:'G11',59:'G02',60:'R07',61:'D07',62:'D07',63:'D07',64:'E04',65:'E04',66:'E04',67:'D02',68:'D02',69:'D02',70:'E08',71:'D04',72:'D04',73:'D01',74:'D03',75:'D03',76:'D06',77:'D01',78:'D06'};
const single={barrier:'H09',mend:'H13',hurt:'H12',perfect:'W08',shutter:'G01',jetSpray:'G03',jetHit:'G04',flowCatch:'G05',arcDrop:'G08',rupture:'G11',shrine:'G12',brake:'E04',fault:'E11',executable:'E16',windup:'S01',rushStrike:'S05',split:'B06',beam:'B08'};
const patterns={hammer:'E01',bar:'E01',clamp:'E01',shield:'E01',pounce:'E03',pounce2:'E03',bite:'E03',shade:'E05',lamp:'E05',swap:'E05',wings:'E09',sweep:'E09',cleave:'E09',return:'E09',slam:'E09'};
const hues={S:'#ff6719',B:'#50ecff',R:'#ca85ff',W:'#87ecff',G:'#74f4f5',E:'#ff6125',H:'#ffac4a',D:'#ffad46',X:'#8de9ff'};
const schools=['#ff7629','#85deff','#bc9bff','#ff5376','#ffcf64','#6dffd4'];
const ground=(point)=>[point.x,point.y*.68];
const surface=(point,chest,player)=>[point.x,point.y*.68-(point.lift??player.y*.68-chest[1])];
export function bindings(context,tracks,locate){
 const active=pool(1024),targets=new Map();
 let seen=new WeakSet(),prior=null,run,frame,group,core,hold=false,stopping=false,stepTime;
 function clear(){active.clear();targets.clear();seen=new WeakSet();prior=run=frame=core=stepTime=null;hold=stopping=false}
 function target(id){
  const enemy=run.enemies.find(other=>other.id===id);
  if(!enemy)return targets.get(id);
  let record=targets.get(id);
  if(record?.time!==run.time){record=locate(enemy,run.time);if(record){record.time=run.time;targets.set(id,record)}}
  return record;
 }
 function emit(id,point,angle=0,life=.24,end=null,size=0,follow=false){
  if(!point||!id)return;
  const item=active.take();if(!item)return;
  item.def=templates[id];item.point=point;item.angle=angle;item.age=0;item.life=life;
  item.end=end;item.size=size;item.follow=follow;item.root=frame.root;
  item.hue=id[0]==='A'?schools[Math.floor((Number(id.slice(1))-1)/3)]||'#91efef':hues[id[0]];
  item.progress=0;item.tick=run.time;item.owner=null;item.motion=run.p.motion;
  return item;
 }
 function awaken(index,rank){
  if(!frame||![3,6,9].includes(rank))return;
  const id=slot('A',index*3+rank/3),floor=templates[id].layer==='floor';
  const item=emit(id,floor?ground(run.p):frame.chest,0,.88,frame.tip,rank,true);
  if(item)item.school=index;
 }
 function process(event,batch){
  const player=run.p,clip=player.motion?.id,base=ground(event),point=frame.tip,angle=event.a??player.strike??player.a;
  const direction=Math.atan2(Math.sin(angle)*.68,Math.cos(angle));
  const hit=event.surface&&surface(event.surface,frame.chest,player);
  const normal=hit?Math.atan2(event.surface.ny*.68,event.surface.nx):direction;
  const arm=index=>slot(group,index);
  const place=id=>{
   const anchor=templates[id].anchor;
   if(anchor==='chest')return frame.chest;
   if(anchor==='ground'||anchor==='spirit')return base;
   if(anchor==='blade'||anchor==='ring'||anchor==='muzzle')return point;
   if(anchor==='contact')return hit;
   const actor=target(event.id);
   if(anchor==='wing')return actor?.wings?.[0]||actor?.center;
   return actor?.[anchor]||actor?.center;
  };
  if(single[event.type]){
   const id=single[event.type];
   emit(id,place(id),hit?normal:event.side===-1?Math.PI:event.side===1?0:direction,id==='E16'?.58:.32,
    id==='B08'?[event.x+Math.cos(angle)*event.len,(event.y+Math.sin(angle)*event.len)*.68]:null,event.len||event.r||0,id==='S01');
   return;
  }
  switch(event.type){
   case 'slash':case 'heavy':{
    if(prior?.dash&&run.runes[2]){emit('S08',base,direction);break}
    // Branches such as the backstep can keep their distinct grip, but the
    // third hit still resolves around the same centre and radius.
    if(event.type==='heavy'&&player.combo===3)emit('S08',base,angle,.17,null,event.r);
    emit(player.combo===3?'S04':player.combo===2?'S03':'S02',point,direction,.14,null,0,true);
    if(player.combo===3&&run.runes[0])emit('S06',point,direction,.23);
    break;
   }
   case 'shot':emit(clip===43||clip===51?'B05':slot('B',event.combo||player.combo||1),point,direction,.066);break;
   case 'cast':
    if(event.a!=null)emit(clip===61?'R05':slot('R',player.combo),point,direction,.15,base,0,true);
    else emit('R04',base,direction);
    break;
   case 'drawReady':emit(arm(10),point,direction,.5,null,0,true);break;
   case 'drawCut':{
    const end=group==='R'?base:[event.x+Math.cos(angle)*event.r,(event.y+Math.sin(angle)*event.r)*.68];
    emit(arm(12),point,direction,.26,end,0,group==='R');break;
   }
   case 'clash':emit(arm(13),hit,normal,.23,point);break;
   case 'counter':emit(arm(14),point,direction,.22,base);break;
   case 'reprise':emit(arm(15),point,direction,.22,hit);break;
   case 'shellBreak':emit(arm(16),hit,normal,.38);emit('H07',hit,normal,.31);break;
   case 'crumple':{
    const related=event.surface||batch.find(other=>other.type==='hit'&&other.x===event.x&&other.y===event.y)?.surface;
    if(related)emit('H06',surface(related,frame.chest,player),Math.atan2(related.ny*.68,related.nx));break;
   }
   case 'damageBreakdown':if(event.absorbed)emit(event.broken?'H11':'H10',hit,normal);break;
   case 'hit':{
    const id=!event.primary?'H04':event.crit?'H03':event.plate?'H05':event.heavy?'H02':event.weak?'H08':'H01';
    emit(id,hit,normal,.15);
    if(event.plate)emit('E07',hit,normal,.18);
    if(event.bolt)emit(event.fan?'B18':'B04',hit,normal,.14);
    if(group==='R'&&event.ultimate)emit('R20',hit,normal,.44);
    break;
   }
   case 'skill':
    if(event.arm==null)break;
    if(group==='S'){emit('S17',point,direction,.16,base);emit('S18',base,angle,.48,null,410)}
    if(group==='B')emit('B17',point,direction,.19,null,angle);
    if(group==='R')emit('R17',point,direction,.24,base,0,true);
    break;
   case 'fieldStrike':{
    const id=event.art==='rain'?'B20':event.art==='sink'?'R18':event.art;
    if(templates[id])emit(id,base,direction,.27,null,event.r);break;
   }
   case 'ult':if(group==='S')emit('S20',base,angle,.59,null,287);else if(group==='R')emit('R19',point,direction,.55,base);break;
   case 'kill':case 'elite':
    if(!event.crown)emit(event.elite||event.shellMax?'H15':'H14',event.elite||event.shellMax?target(event.id)?.center:base,event.push,.46);
    break;
   case 'gateFinish':case 'closeIn':{
    const execution=run.execution;
    if(execution)core=target(execution.id)?.center||core;
    if(!core)break;
    if(event.type==='closeIn')emit(arm(21),point,direction,.55,core,0,true);
    else{if(event.manual)emit(arm(22),core,direction,.43);emit('H16',core,direction,.62,frame.chest)}
    break;
   }
   case 'alloy':emit(slot('A',19+event.kind),event.kind===2?frame.chest:base,direction,.43,frame.chest);break;
   case 'tidecall':if(event.targetX!=null)emit('A22',base,direction,.23,[event.targetX,event.targetY*.68]);break;
   case 'technique':{
    const id=event.number>=47&&event.number<=54?slot('X',event.number-46):technique[event.number];
    if(!id)break;
    const from=place(id);
    emit(id,from,direction,.38,id==='D05'||id==='X07'?frame.tip:base,id==='S18'?360:0);
    break;
   }
   case 'enemyMove':{
    const id=patterns[event.pattern],enemy=run.enemies.find(other=>other.id===event.id);
    if(!id||!enemy)break;
    const warning=run.hazards.find(other=>other.source===event.id&&!other.done);
    const item=emit(id,place(id),enemy.a,enemy.wind||.3,warning?ground(warning):base,warning?.len||0);
    if(item){item.owner=enemy;item.hue=paintOf(enemy)?.main||item.hue}
    break;
   }
   case 'slam':{
    const item=emit(event.r>=300?'E12':'E02',base,direction,.33,null,event.r);
    if(item)item.hue=striker(run,event)?.paint?.main||item.hue;break;
   }
   case 'reverberate':for(const wing of target(event.id)?.wings||[])emit('E13',wing,direction,.48);break;
  }
 }
 function update(state,sample,events,dt){
  if(run!==state||stepTime>state.time)clear();
  if(stepTime===state.time)return;
  run=state;stepTime=run.time;frame=sample;group='SBR'[run.weapon];
  const player=run.p,dash=player.dashing>0,clip=player.motion?.id;
  for(let index=active.count-1;index>=0;index--){
   const item=active.items[index];
   if((item.age+=dt)>=item.life||item.owner&&(!item.owner.wind||item.owner.stun||item.owner.dead)||item.follow&&item.def.id[0]!=='A'&&item.motion!==player.motion){
    item.owner=null;active.erase(index);continue;
   }
   if(item.follow){
    item.root=frame.root;
    item.point=item.def.id[0]==='A'?item.def.layer==='floor'?ground(player):frame.chest:frame.tip;
    if(item.def.id[0]==='A')item.end=frame.tip;
   }
   if(item.owner){
    const actor=target(item.owner.id),anchor=item.def.anchor;
    if(anchor!=='ground')item.point=actor?.[anchor]||actor?.wings?.[0]||actor?.center||item.point;
   }
   if(item.def.id==='H16')item.end=frame.chest;
   if(item.def.id==='D05')item.end=frame.tip;
  }
  for(const enemy of run.enemies)if(enemy.crown||enemy.elite||enemy.shellMax)target(enemy.id);
  if(run.execution&&!core){
   const finish=run.execution;
   core=target(finish.id)?.center||locate({...finish,a:finish.facing,kind:0,sluice:true,crown:true,shell:0,shellMax:3,fall:finish.t/finish.span},run.time)?.center;
  }
  const charging=player.holdTime>(run.fight?Extended.chargeSlowTime:.21);
  if(charging){
   const item=emit(group+'09',frame.tip,player.a,.016,null,0,true);
   if(item)item.progress=Math.min(1,run.fight?run.fight.hold/Extended.chargeFullFrames:player.holdTime/Strike.chargeTime);
  }
  if(hold&&!charging&&!player.pending?.kind&&!events.some(event=>event.type==='drawCut'))emit(group+'11',frame.tip,player.a,.17);
  if(player.pending?.kind==='ult'&&group==='S'&&prior?.clip!==clip)emit('S19',frame.tip,player.a,.15,null,0,true);
  hold=charging;
  if(prior){
   const stride=player.stride??player.a;
   const canSplash=run.levelState?.id!=='B4'||wetSection(player);
   if(!dash&&(prior.dash||prior.moving&&!player.moving))stopping=true;
   if(canSplash&&dash&&!prior.dash)emit('W05',prior.floor,player.dashAngle,.3);
   if(canSplash&&dash)emit('W06',ground(player),player.dashAngle,.155,prior.floor);
   for(const [index,foot] of frame.sockets.feet.entries()){
    if(!foot.grounded||dash)continue;
    if(stopping){
     if(context.footContact?.(foot,player,run)??canSplash)emit('W07',ground(foot),stride,.36);
     stopping=false;
    }
    else if(player.moving&&!prior.feet[index].grounded){
     const id=player.slow?'W01':clip===6?'W03':clip===5?'W04':'W02';
     if(context.footContact?.(foot,player,run)??canSplash)emit(id,ground(foot),stride,.39);
    }
   }
  }
  for(const event of events)process(event,events);
  const works=run.works;
  if(works?.side&&works.age>=Lockworks.latch&&works.age<Lockworks.latch+Lockworks.travel)
   emit('G02',[-works.side*Lockworks.front(works),0],works.side>0?Math.PI:0,.016);
  for(const hazard of run.hazards){
   if(hazard.done&&!hazard.crest)continue;
   const floor=ground(hazard);
   if(hazard.cable)emit(hazard.fixed?'G07':'G06',floor,0,.016,null,hazard.r);
   if(hazard.art==='rain'&&hazard.delay<.19)emit('B19',floor,0,.016,null,hazard.delay/.19);
   if(hazard.crest)emit(hazard.delay>0?'G09':'G10',floor,hazard.a,.016,null,hazard.front);
   if(hazard.bellPhase&&!(hazard.delay>hazard.lead))emit(hazard.bellPhase===1?'E14':'E15',floor,hazard.delay,.016,null,hazard.inner||hazard.r);
  }
  for(const shot of run.shots){
   if(seen.has(shot))continue;seen.add(shot);
   if(shot.hostile){
    const actor=target(shot.source),start=shot.rocket?(shot.wing?actor?.wings?.[shot.wing<0?0:1]:actor?.center):actor?.lamp;
    if(start){tracks.bind(shot,start);emit(shot.rocket?'E10':'E06',start,Math.atan2(shot.vy*.68,shot.vx),.15)}
   }else if(shot.guided&&shot.lift!=null)emit('B07',frame.tip,Math.atan2(shot.vy*.68,shot.vx),.15,tracks.project(shot));
  }
  prior={floor:ground(player),feet:frame.sockets.feet,dash,moving:player.moving,clip};
 }
 function draw(layer){
  for(let index=0;index<active.count;index++){
   const item=active.items[index];if(item.def.layer!==layer)continue;
   if(item.def.event==='shot'){
    context.g.save();context.g.translate(...item.point);context.g.scale(.43,.43);context.g.translate(-item.point[0],-item.point[1]);
    drawTemplate(context,item);context.g.restore();continue;
   }
   drawTemplate(context,item);
  }
 }
 return {update,draw,awaken,clear,active,process,get core(){return core},get chest(){return frame?.chest}};
}
