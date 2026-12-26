const assert=require('node:assert/strict');
const config=require('./l4-experiment.json');
const {Engine}=require('../../../01-foundation/01-Core/src/engine.js');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const {commandStep}=require('../../03-Combat/src/command-step.js');
const {bounds,gate,board,Bridge}=require('../../../03-world/07-Environment/src/pool-geometry.js');
const {contains}=require('../../03-Combat/src/projectiles.js');
const {dist,angle}=require('../../../01-foundation/01-Core/src/primitives.js');
const {current}=require('../../../03-world/08-Level/src/progress.js');

function player(spec){
 const {weapon,model,strategy,inputSeed}=spec,profile=config.models[model];
 const veteran=model==='veteran',novice=model==='novice';
 let seed=inputSeed;
 function random(){
  seed=(seed+0x6d2b79f5)>>>0;
  let value=Math.imul(seed^seed>>>15,seed|1);
  value^=value+Math.imul(value^value>>>7,value|61);
  return ((value^value>>>14)>>>0)/4294967296;
 }
 const wanted=[[0,2,5],[3,4],[1,0,2,5]][strategy];
 const runes=[[1,2,1],[2,1,2],[0,0,0]][strategy];
 function select(run,choices){
  if(run.anvil){assert(Engine.choose(run,runes[weapon]));return}
  const options=()=>run.choices.map(card=>[card.id,card.tier,card.affix]);
  const entry={offers:options()};
  if(!run.choices.some(card=>wanted.includes(card.build))&&run.rerolls){assert(Engine.reroll(run));entry.redraw=options()}
  const scores=run.choices.map(card=>{
   const school=card.build,pair=[1,0,5,4,3,2][school];
   const link=strategy===2&&run.sets[pair]>=2&&run.sets[school]<2;
   return card.tier*1.7+Number(wanted.includes(school))*3+Math.min(3,run.sets[school])*(strategy===0?2:1.1)+Number(link)*4+random();
  });
  entry.index=scores.indexOf(Math.max(...scores));choices.push(entry);assert(Engine.choose(run,entry.index));
 }
 const observed=new WeakMap(),pending=[];
 let keys={},queue={},interact=false,stage='',next=0;
 const direction=value=>Math.abs(value)<.34?0:Math.sign(value);
 function observe(run){
  const actor=run.p,state=run.levelState,id=state.id;
  if(stage!==id){stage=id;interact=random()<profile.interact}
  let nearest=null,best=Infinity;
  for(const enemy of run.enemies){
   const score=dist(actor,enemy)*(strategy===0&&!novice&&(enemy.kind===2||enemy.crown&&!enemy.shell)?.76:1);
   if(score<best){nearest=enemy;best=score}
  }
  if(!nearest)return {};
  const gap=dist(actor,nearest),heading=angle(actor,nearest);
  const reach=[101,233,269][weapon]+(strategy===1?17:0);
  const forward=gap>reach?1:gap<.66*reach?-.75:0;
  const flank=(novice?.32:veteran?.83:.56)*(actor.x>320||actor.y>310?-1:1);
  let dx=forward*Math.cos(heading)-flank*Math.sin(heading),dy=forward*Math.sin(heading)+flank*Math.cos(heading);
  const steer=(point,stop=0)=>{
   const length=dist(actor,point);dx=length<=stop?0:(point.x-actor.x)/length;dy=length<=stop?0:(point.y-actor.y)/length;
  };
  if(interact&&run.well&&(run.well.type?actor.ult<72:actor.hp<actor.max*.77))steer(run.well,44);
  else if(interact&&id==='A7'&&state.mechanism.lock!==3)steer(state.mechanism.lock===1?{x:318,y:171}:{x:-318,y:-171});
  else if(id==='A5'&&gate(state)&&(actor.x-gate(state))*(nearest.x-gate(state))<0&&Math.abs(actor.y)<248)dy=actor.y<0?-1:1;
  else if(id==='B5'&&board(state).down&&actor.x*nearest.x<0&&Math.abs(actor.y)>Bridge-30)steer({x:0,y:0});
  else if(interact&&id==='B1'&&Math.abs(actor.x)<160)dx=actor.x<0?-1:1;
  else if(interact&&id==='B2'&&strategy===2)steer({x:actor.x<0?-248:248,y:224},62);
  else if(interact&&['A1','B7'].includes(id)&&run.works&&!run.works.claimed&&(!run.works.side||run.works.age<3.5))steer({x:(run.works.side?-run.works.side:actor.x<0?-1:1)*324,y:0},35);
  if(id){
   const edge=bounds(state);
   if(Math.abs(actor.x)>edge.x-84)dx=-Math.sign(actor.x);
   if(Math.abs(actor.y)>edge.y-84)dy=-Math.sign(actor.y);
  }
  let dash=false,parry=false;
  for(const hazard of run.hazards){
   if(!hazard.hostile||hazard.done&&!hazard.travel)continue;
   if(!observed.has(hazard))observed.set(hazard,random()>=profile.miss&&random()<profile.response);
   if(!observed.get(hazard))continue;
   if(hazard.travel){
    const delta=(actor.x-hazard.x)*Math.cos(hazard.a)-hazard.front;
    if(hazard.done&&delta>0&&delta<210&&Math.abs(actor.y-hazard.y)<hazard.r){dash=true;dx=-Math.cos(hazard.a);break}
    continue;
   }
   if(!contains(hazard,actor)||hazard.cable&&!hazard.fixed)continue;
   const progress=Math.floor(5*(1-hazard.delay/hazard.total));
   if(progress<(veteran?3:novice?1:2))continue;
   parry=hazard.gold&&!!actor.clash&&(!novice||weapon===0);
   if(!parry){
    dash=true;
    if(hazard.shape==='line'){dx=-Math.sin(hazard.a);dy=Math.cos(hazard.a)}
    else if(hazard.shape==='ring')steer(hazard);
    else if(hazard.conductive)steer({x:0,y:0});
    else{const away=angle(hazard,actor);dx=Math.cos(away);dy=Math.sin(away)}
   }
   break;
  }
  for(const shot of run.shots)if(shot.hostile&&dist(actor,shot)<157&&!observed.has(shot)){
   observed.set(shot,true);if(!parry&&random()<profile.response)dash=true;
  }
  const charge=actor.drawReady&&!novice&&(nearest.shell||actor.ult<55||weapon===1);
  const aim=heading+(2*random()-1)*Math.PI*profile.error/180;
  const execute=actor.execute||actor.reprise||parry;
  const skill=actor.cd<=0&&(weapon!==0||gap<349)&&(strategy!==2||gap<320||nearest.crown||nearest.shell);
  return {x:direction(dx),y:direction(dy),ax:actor.x+gap*Math.cos(aim),ay:actor.y+gap*Math.sin(aim),held:!charge&&(!novice||!actor.drawReady||random()<.73),special:!!(skill||execute),dash:dash&&!execute,ult:actor.ult>=100&&(nearest.crown||run.enemies.length>=2),heal:actor.hp<=profile.potion*actor.max&&run.heals>0};
 }
 function reset(){keys={};queue={};pending.length=0;next=0}
 function sample(run,frame){
  if(run.levelState.transition||run.execution){reset();return {}}
  if(frame>=next){
   const [low,high]=profile.delay;
   pending.push({time:frame+low+Math.floor(random()*(high-low+1)),input:observe(run)});next=frame+profile.observe;
  }
  while(pending.length&&pending[0].time<=frame){
   keys=pending.shift().input;
   for(const action of ['special','dash','ult'])if(keys[action])queue[action]=.18;
   if(keys.heal)Engine.heal(run);
  }
  return commandStep(run,queue,keys.x||0,keys.y||0,{ax:keys.ax??run.p.x,ay:keys.ay??run.p.y},!!keys.held,!!keys.special);
 }
 return {select,sample,reset};
}
function simulate(spec,inspect){
 const meta=Engine.meta();
 if(spec.growth!=null){
  meta.unlocked=2;meta.core=20;meta.ash=20000;
  const talents=[meta.talents,[2,2,1,1,1,1,0,0],Engine.data.talents.map(item=>item.max)][spec.growth];
  talents.forEach((rank,index)=>{for(let step=0;step<rank;step++)assert(Engine.upgrade(meta,'talent',index))});
  for(const base of [0,3,6]){
   const index=base+(spec.growth?spec.strategy:0);
   while(meta.gear[index]<spec.growth+1)assert(Engine.upgrade(meta,'gear',index));
   assert(Engine.equip(meta,index));
  }
 }
 const run=Engine.start(meta,spec.weapon,spec.difficulty||0,spec.seed,{mode:'extended'}),pilot=player(spec);
 if(spec.growth!=null)Vault.unpack(Vault.pack({meta,run,settings:Vault.defaults}));
 const result={...spec,layoutSeed:run.levelState.layoutSeed,stages:[],choices:[],events:{},loss:0,absorbed:0};
 const stats=()=>({hp:run.p.hp,max:run.p.max,shield:run.p.shield,heals:run.heals,ult:Math.round(run.p.ult)});
 let step=0,stage;
 for(;step<config.maxSteps&&['play','choice'].includes(run.status);step++){
  while(run.status==='choice'){
   if(inspect)inspect(run,step,null);
   pilot.select(run,result.choices);pilot.reset();
  }
  const input=pilot.sample(run,step),before=stats();
  const events=Engine.tick(run,input,1/60);
  for(const item of events){
   result.events[item.type]=(result.events[item.type]||0)+1;
   if(item.type==='gateWave'){
    stage={id:item.template,step,...before,loss:0,absorbed:0,kills:0};result.stages.push(stage);
   }
   if(item.type==='bossEnter'){result.boss=step;result.entry=before}
   if(item.type==='bossPhase'){result.phase=step;result.second=stats()}
   if(item.type==='closeIn')result.manual=true;
   if(item.type==='damageBreakdown'){
    result.loss+=item.value;result.absorbed+=item.absorbed;
    stage.loss+=item.value;stage.absorbed+=item.absorbed;stage.source=item.category;
   }
   if(item.type==='kill'||item.type==='elite')stage.kills++;
   if(item.type==='stageClear')stage.clear=step;
  }
  if(inspect)inspect(run,step,input);
 }
 assert.ok(['win','dead'].includes(run.status),'timeout '+spec.runId+' '+current(run)?.id);
 assert.equal(meta.history.length,1);assert.equal(meta.wins,Number(run.status==='win'));
 if(run.status==='win'){
  assert.equal(run.kills,62);assert.equal(result.events.bossEnter,1);assert.equal(result.events.bossPhase,1);
  assert.equal(result.events.win,1);assert.equal(result.events.gateFinish,1);assert.equal(run.tide.awarded,1);
 }
 return {...result,steps:step,status:run.status,final:stats(),seedEnd:run.seed,kills:run.kills,cards:run.cards.map(card=>card.id),sets:run.sets,runes:run.runes,ash:run.ash,core:run.core,parries:run.parries};
}
module.exports={simulate,config,player};
