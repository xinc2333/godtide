const assert=require('node:assert/strict');
const {Engine,dt}=require('../../06-Balance/tests/sim.cjs');
const {spawn}=require('../../04-EnemyAI/src/enemies.js');
const {danger,projectiles}=require('../src/projectiles.js');
const {controls}=require('../src/weapons.js');
const {Strike}=require('../../06-Balance/src/balance.js');
const {commandStep}=require('../src/command-step.js');
const {isPerfectReload}=require('../src/sequence.js');
const {slideMove}=require('../src/contact.js');
const {constrain}=require('../../../03-world/07-Environment/src/pool-geometry.js');
const {createLiveInput}=require('../../../07-ux/21-Interaction/src/live-input.js');
const aim={ax:345,ay:0};

function setup(weapon=0){
 const run=Engine.start(Engine.meta(),weapon,0,363,{mode:'extended'});
 run.wave=1;run.nextWave=100;run.props=[];run.disaster=100;
 Object.assign(run.p,{x:0,y:0,a:0,inv:0,crit:0,haste:100,ult:0});
 const enemy=spawn(run,0,{x:140,y:0});
 Object.assign(enemy,{spawn:0,speed:0,cd:99,hp:50000,max:50000,r:25});
 const input=createLiveInput();
 const command=(held=false)=>commandStep(run,{},0,0,aim,held,false,input,()=>Engine.heal(run));
 const tick=(held=false)=>Engine.tick(run,command(held),dt);
 return {run,enemy,input,command,tick};
}
const original=Engine.start(Engine.meta(),1,0,363);
assert.equal(original.fight,undefined);
assert.equal(commandStep(original,{attack:.18},0,0,aim,false,false,createLiveInput()).liveIntent,undefined);
{
 const {run,enemy}=setup(1);
 Object.assign(enemy,{x:180,kind:1,r:17});
 run.p.power=100;
 controls(run,{...aim,fire:true},dt);
 for(let frame=0;frame<4;frame++)projectiles(run,dt);
 const fullDamage=enemy.max-enemy.hp;
 assert.equal(fullDamage,Strike.bolt);
 let worstDeviation=0;
 for(const [pool,halfWidth,halfHeight] of [[1,720,400],[2,610,480]]){
  for(const signX of [-1,1])for(const signY of [-1,1]){
   const {run,enemy}=setup(1);
   Object.assign(run.levelState,{id:pool===1?'A1':'B1',pool});
   Object.assign(run.p,{x:-signX*halfWidth,y:-signY*halfHeight,power:100});
   Object.assign(enemy,{x:signX*halfWidth,y:signY*halfHeight,kind:1,r:17});
   const target={ax:enemy.x,ay:enemy.y};
   controls(run,{...target,fire:true},dt);
   const [shot]=run.shots;
   const {x:startX,y:startY,vx,vy}=shot;
   assert(Math.abs(Math.hypot(vx,vy)-2100)<1e-9);
   assert(!shot.track&&!shot.guided);
   projectiles(run,dt);
   for(let frame=1;frame<=60;frame++){
    projectiles(run,dt);
    assert(run.shots.includes(shot));
    assert.equal(shot.vx,vx);assert.equal(shot.vy,vy);
    worstDeviation=Math.max(worstDeviation,Math.hypot(shot.x-startX-frame*vx*dt,shot.y-startY-frame*vy*dt));
   }
   assert.deepEqual(shot.ids,[enemy.id]);
   assert.equal(enemy.max-enemy.hp,fullDamage);
   Object.assign(run.p,{drawReady:1,ult:50});
   run.fight.hold=30;run.fight.direction='front';
   controls(run,target,dt);
   assert(enemy.tether);
   for(let frame=0;frame<6;frame++)controls(run,target,dt);
   assert.equal(run.events.find(event=>event.type==='drawCut').r,1950);
   assert.equal(enemy.max-enemy.hp,fullDamage+Strike.chargeDamage[1]);
  }
 }
 assert(worstDeviation<1e-8);
 console.log('PASS 2100 px/s straight bolts, 8 full diagonals, damage',fullDamage,'charge 1950, max deviation',worstDeviation);
}
{
 for(const variant of ['normal','third','piercer','critical','miss']){
  const {run,enemy}=setup(1);
  Object.assign(enemy,{kind:1,r:17,x:480});
  if(variant==='third')Object.assign(run.p,{combo:2,reset:.5});
  if(variant==='piercer')run.fight.piercer=true;
  if(variant==='critical')run.p.crit=1;
  controls(run,{...aim,fire:true},dt);
  projectiles(run,dt);
  const [shot]=run.shots;
  const radius=shot.r+enemy.r;
  enemy.x=shot.x+shot.vx*dt/2;enemy.y=radius+(variant==='miss'?.001:0);
  assert(Math.hypot(shot.x-enemy.x,shot.y-enemy.y)>radius);
  run.p.y=180;
  projectiles(run,dt);
  assert(Math.hypot(shot.x-enemy.x,shot.y-enemy.y)>radius);
  if(variant==='miss'){assert.equal(enemy.hp,enemy.max);continue}
  const strong=variant!=='normal';
  assert.deepEqual(shot.ids,[enemy.id]);assert(enemy.hp<enemy.max);
  assert.equal(enemy.pushAngle,0);assert.equal(enemy.knock,strong?168:118);
  assert.equal(enemy.force,strong?.88:.62);
  assert.equal(run.fight.stop,strong?4:2);
 }
 const {run,enemy}=setup(1);
 enemy.x=520;run.fight.direction='front';
 Object.assign(run.p,{reprise:1,marked:enemy.id});
 controls(run,{...aim,special:true},dt);
 projectiles(run,dt);
 const [pin]=run.shots;
 assert(pin.pin&&pin.guided);
 assert(Math.abs(Math.hypot(pin.vx,pin.vy)-1850)<1e-9);
 console.log('PASS r=17 swept tangent, 0.001 px miss, impact direction, knockback, hitstop and guided speed');
}
for(const [action,steps] of Object.entries({attack:7,dash:8,special:8,ult:7,heal:6})){
 for(let delay=0;delay<=steps;delay++){
  const {run,input,command}=setup();
  run.p.hp-=10;run.p.ult=100;
  input.press(action);
  for(let index=0;index<delay;index++){
   run.p.dashing=.08;
   const blocked=command();
   assert(!blocked.fire&&!blocked.dash&&!blocked.special&&!blocked.ult&&run.heals===2);
  }
  run.p.dashing=0;
  const result=command();
  const fired=action==='heal'?run.heals===1:result[action==='attack'?'fire':action];
  assert.equal(!!fired,delay<steps,action+' at '+delay);
  const after=command();
  assert(!after.fire&&!after.dash&&!after.special&&!after.ult);
 }
}
console.log('PASS buffers attack 7 dash 8 special 8 ult 7 heal 6');
{
 const {input,command,run}=setup();
 const windows=[['attack',7],['special',8],['ult',7],['dash',8],['heal',6]];
 let seed=672,accepted=0,expired=0;
 const random=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 for(let index=0;index<10000;index++){
  const [action,steps]=windows[random()%windows.length];
  const wait=random()%(steps+2);
  run.p.hp=run.p.max-30;run.heals=2;run.p.ult=100;
  input.press(action);
  run.p.dashing=.1;
  for(let step=0;step<wait;step++)command();
  run.p.dashing=0;
  const field=action==='attack'?'fire':action==='heal'?'healed':action;
  assert.equal(!!command()[field],wait<steps);
  assert(!command()[field]);
  if(wait<steps)accepted++;
  else expired++;
 }
 console.log('PASS 10000 tap samples',accepted,'executed once,',expired,'expired');
}
{
 const {run,input,command}=setup(1);
 run.p.recovery=2*dt;
 input.press('attack',{ax:0,ay:-120});
 assert(!command().fire);
 run.p.recovery=dt;
 const shot=command();
 assert(shot.fire&&shot.ax===0&&shot.ay===-120);
}
{
 const {run,input,tick}=setup(1);
 run.p.hp-=40;
 input.press('dash');input.press('heal');
 tick();
 assert.equal(run.heals,2);
 for(let frame=0;frame<12;frame++)tick();
 assert.equal(run.heals,2);
}
for(const delay of [0,.128,.285,.285001]){
 const {run,enemy,input,tick}=setup();
 const zone=danger(run,run.p,'circle',135,.65,20,0,0,0,enemy.id);
 Object.assign(zone,{gold:true,delay});
 run.p.ult=100;run.p.cd=3;
 for(const action of ['ult','dash','special'])input.press(action);
 const events=tick();
 const parry=delay>0&&delay<=.285;
 assert(events.some(event=>event.type===(parry?'clash':'dash')),'priority '+delay);
 assert(!events.some(event=>event.type===(parry?'dash':'clash')));
 assert(!tick().some(event=>event.type==='dash'));
}
for(const [stage,contact] of [[1,4],[2,5],[3,7]]){
 for(const cancel of [contact-1,contact,contact+1]){
  const {run,input,tick}=setup();
  run.p.combo=stage-1;run.p.reset=.5;
  input.press('attack');tick();
  assert.equal(run.p.edge,contact);
  const events=[];
  for(let frame=1;frame<=cancel+12;frame++){
   if(frame===cancel)input.press('dash');
   const batch=tick();
   if(frame===cancel)assert(batch.some(event=>event.type==='dash'));
   events.push(...batch);
  }
  assert.equal(events.filter(event=>['slash','heavy'].includes(event.type)).length,Number(cancel>contact));
 }
}
console.log('PASS counter priority, cancel C-1 / C / C+1 at 4,5,7');
for(let remaining=1;remaining<=24;remaining++){
 const {run,input,tick}=setup(1);
 Object.assign(run.fight,{ammo:0,reload:remaining,held:true});
 input.press('attack');
 const events=tick(true);
 const perfect=remaining>=7&&remaining<=14;
 assert.equal(isPerfectReload(remaining),perfect);
 assert.equal(events.some(event=>event.number===28),perfect,'reload '+remaining);
 if(perfect){
  assert.equal(run.fight.ammo,6);
  assert.equal(run.fight.reload,0);
  assert(!events.some(event=>event.type==='shot'));
 }
 for(let count=0;count<8;count++)assert(!tick(true).some(event=>event.number===28),'auto reload '+remaining);
}
{
 const {run,input,tick}=setup(1);
 run.enemies[0].y=360;
 const shots=[];
 for(let frame=0;frame<70;frame++){
  if(frame%3===0&&run.fight.reload<=6)input.press('attack');
  const events=tick();
  if(events.some(event=>event.type==='shot'))shots.push(frame);
  assert(!events.some(event=>event.number===28));
  if(frame>=45&&frame<69)assert.equal(run.fight.reload,69-frame);
 }
 assert.deepEqual(shots,[0,9,18,27,36,45,69]);
 assert.equal(run.fight.ammo,5);
 console.log('PASS reload 1..24, shots',shots.join('/'));
}
{
 const {run,command}=setup();
 run.p.holdTime=18*dt;
 assert(command(true).fire);
 run.p.holdTime=19*dt;
 assert(!command(true).fire);
}
for(const weapon of [0,1,2]){
 const {run,enemy,input,tick}=setup(weapon);
 enemy.x=-130;
 input.press('attack');
 for(let frame=1;frame<=31;frame++){
  const events=tick(true);
  assert.equal(run.p.ult,0);
  assert.equal(run.p.slow,frame>=7);
  assert.equal(!!run.p.drawReady,frame>=20);
  assert.equal(run.fight.hold,Math.min(frame,30));
  if(frame>=20)assert(!events.some(event=>['windup','shot','cast'].includes(event.type)));
 }
 tick();assert.equal(run.p.pending.kind,'charge');
 assert.equal(run.p.ult,0);
 for(let frame=0;frame<7;frame++)tick();
 assert.equal(run.drawCuts,1);
}
for(const tide of [17,18,50]){
 const run=Engine.start(Engine.meta(),1,0,363);
 run.p.ult=tide;
 for(let frame=0;frame<40;frame++)controls(run,{...aim,held:true},dt);
 assert.equal(!!run.p.drawReady,tide>=18);
 controls(run,aim,dt);
 assert.equal(run.events.some(event=>event.type==='drawCut'),tide>=18);
 assert.equal(run.p.ult,tide>=18?tide-18:tide);
}
console.log('PASS zero tide slow 7, ready 20, full 30, one release, classic cost 18');
for(const action of [null,'special','ult','dash']){
 const {run,input,tick}=setup(1);
 run.p.ult=100;
 for(let frame=0;frame<30;frame++)tick(true);
 input.press('dash');
 assert(tick(true).some(event=>event.type==='dash'));
 const heldTime=run.p.holdTime;
 for(let frame=1;frame<=9;frame++){
  tick();
  assert(run.p.dashing>0);
  assert.equal(run.p.drawReady,1);
  assert.equal(run.p.holdTime,heldTime);
  assert.equal(run.fight.hold,30);
  assert(!run.p.pending);
 }
 if(action==='dash')run.p.dash=0;
 if(action)input.press(action);
 const events=tick();
 if(action==='dash')assert(events.some(event=>event.type==='dash'));
 else assert.equal(run.p.pending.kind,action==='special'?'skill':action||'charge');
 assert.equal(run.p.drawReady,0);
 assert.equal(run.fight.hold,0);
 if(!action)assert.equal(run.p.ult,100);
 for(let frame=0;frame<12;frame++)tick();
 assert.equal(run.drawCuts,action?0:1);
}
console.log('PASS release during dodge, first free step, dash/special/ult cancellation');
// Deliver up/down between two simulation steps. The old release must keep
// its own target, even if the next press points in the opposite direction.
for(const mode of ['fast','dash','heal','special','cancel','partial','reload']){
 const {run,input,tick}=setup(1),p=run.p;
 const down=()=>{input.setHeld('mouse','attack',true);input.press('attack')};
 const up=()=>input.setHeld('mouse','attack',false,()=>({ax:-340,ay:0}));
 down();
 for(let n=0;n<(mode==='partial'?19:31);n++)tick(true);
 if(mode==='dash'||mode==='special'){
  input.press('dash');tick(true);assert(p.dashing>0);
 }
 if(mode==='heal'){p.hp=1;run.heals=1;input.press('heal')}
 if(mode==='reload')Object.assign(run.fight,{ammo:0,reload:12});
 up();down();
 let batch=tick(true);
 if(mode==='partial'){
  assert(!p.drawReady&&!p.pending&&!input.release);
  tick(true);assert.equal(run.fight.hold,1);continue;
 }
 if(mode==='reload')assert.equal(batch.filter(e=>e.number===28).length,1);
 if(mode==='heal'){
  assert(p.hp>1&&!p.pending&&input.release);
  tick(true);
 }
 if(mode==='dash'||mode==='special'){
  for(let n=0;n<12&&p.dashing>dt;n++){
   assert(!p.pending&&input.release);tick(true);
  }
  if(mode==='special')input.press('special');
  tick(true);
 }
 assert(!input.release);
 if(mode==='special')assert.equal(p.pending.kind,'skill');
 else{
  assert.equal(p.pending.kind,'charge');assert.equal(p.pending.ticks,6);
  assert.equal(p.pending.q.x,-340);assert(Math.cos(p.pending.a)<-.99);
 }
 if(mode==='cancel')input.press('dash');
 for(let step=1;step<=21;step++){
  const hits=tick(true).filter(e=>e.type==='drawCut');
  assert.equal(hits.length,Number(step===6&&!['special','cancel'].includes(mode)),mode+' step '+step);
 }
 if(!['special','cancel'].includes(mode))assert.equal(run.fight.hold,21);
}
console.log('PASS piercer quick redraw, release aim, dodge, heal, reload, cancel and early up');
{
 const {input,tick}=setup(1);
 const ready=[],release=[];
 input.setHeld('mouse','attack',true);input.press('attack');
 for(let n=1;n<=100;n++){
  if([21,42,63,84].includes(n)){
   input.setHeld('mouse','attack',false,()=>aim);
   input.setHeld('mouse','attack',true);input.press('attack');
  }
  for(const e of tick(true)){
   if(e.type==='drawReady'&&e.arm===1)ready.push(n);
   if(e.type==='drawCut')release.push(n);
  }
 }
 assert.deepEqual(ready,[20,41,62,83]);
 assert.deepEqual(release,[27,48,69,90]);
 console.log('PASS four successive draws with one latch and one contact each');
}
let worst=1;
for(const sign of [-1,1]){
 const state={id:'A5',pool:1,ticks:sign<0?0:150};
 for(const degrees of [0,15,30,45,75,90]){
  const angle=degrees*Math.PI/180;
  const from={x:sign*(189-18-28-.02),y:-110};
  const delta={x:sign*20*Math.cos(angle),y:20*Math.sin(angle)};
  const end=slideMove(from,delta,28,state,[],false);
  const actor={x:end.x,y:end.y,r:28};
  constrain(state,actor,from);
  assert(actor.x*sign<=143.001);
  if(delta.y>0)worst=Math.min(worst,(actor.y-from.y)/delta.y);
 }
 const top={x:189*sign,y:-242};
 const end=slideMove(top,{x:0,y:23},28,state,[],false);
 const actor=constrain(state,{x:end.x,y:end.y,r:28},top);
 assert.equal(actor.x,top.x);assert(actor.y<=-241);
}
assert(worst>=.98);
for(const [id,center] of [['B2',{x:226,y:116}],['B3',{x:171,y:88}]]){
 const point=slideMove({x:center.x-68,y:center.y},{x:20,y:10},28,{id,pool:2,ticks:0,phaseTicks:0},[],false);
 assert(Math.hypot(point.x-center.x,point.y-center.y)>=67);
 assert(point.y>center.y+9);
}
assert.equal(slideMove({x:180,y:-152},{x:50,y:0},28,{id:'A6',pool:1},[],false).x,230);
console.log('PASS A5 tangential retention',100*worst+'%, gate top, B2/B3, A6');
{
 for(const ticks of [89,90,185,186]){
  const state={id:'B5',pool:2,phaseTicks:0,ticks};
  const end=slideMove({x:78,y:163},{x:25,y:10},28,state,[],false);
  assert.equal(end.y,173);
  assert(ticks>=90&&ticks<186?end.x<=84:end.x===103);
 }
 const state={id:'B7',pool:2,phaseTicks:0,ticks:2};
 let point={x:582,y:-200};
 for(let frame=0;frame<120;frame++){
  point=slideMove(point,{x:2,y:3},28,state,[],false);
  assert(point.x<=582);
 }
 assert.equal(point.y,160);
 const free=slideMove(point,{x:-3,y:0},28,state,[],false);
 assert.equal(free.x,579);
 const prop={r:47,x:150,y:0,hp:1};
 const walk=slideMove({x:70,y:0},{x:15,y:0},28,state,[prop],false);
 const dash=slideMove({x:70,y:0},{x:15,y:0},28,state,[prop],true);
 assert(walk.x<=75&&dash.x===85);
 console.log('PASS B5 collapse, 120 wall steps, reverse, breakable prop');
}

// A renderer may deliver zero, one or two logic steps per paint. The loop
// below advances input only on playable 60 Hz steps, matching core.js.
{
 let triples=0,readyChecks=0;
 for(const hz of [30,60,120])for(const hold of [19,20,29,30])for(const stopped of [0,2,4,5]){
  for(let group=0;group<10;group++){
   const {run,input,tick}=setup(1);
   const angle=(group+1)*.29;
   const q={ax:350*Math.cos(angle),ay:350*Math.sin(angle)};
   const down=()=>{input.setHeld('mouse','attack',true);input.press('attack')};
   down();
   let carry=0,draws=0,ups=0,age=0,steps=0,pause=0;
   for(let paint=0;paint<500&&steps<3*(hold+1)+9;paint++){
    carry+=60;
    while(carry>=hz){
     carry-=hz;
     if(pause){pause--;continue}
     const events=tick(true);
     steps++;age++;
     draws+=events.filter(e=>e.type==='drawCut').length;
     if(age===hold&&ups<3){
      assert.equal(!!run.p.drawReady,hold>=20);
      assert.equal(run.fight.hold,hold);readyChecks++;
      input.setHeld('mouse','attack',false,()=>q);
      down();ups++;age=-1;pause=stopped;
     }else if(age===0&&hold>=20){
      assert.equal(run.p.pending?.kind,'charge');
      assert.equal(run.p.pending.ticks,6);
      assert(Math.hypot(run.p.pending.q.x-q.ax,run.p.pending.q.y-q.ay)<1e-5);
     }
    }
   }
   assert.equal(draws,hold===19?0:3,[hz,hold,stopped,group]);
   triples++;
  }
 }
 console.log('PASS simulated 30/60/120 Hz command delivery, release 19/20/29/30 stop 0/2/4/5',triples,'triples',readyChecks,'releases');
}
function compareLiveCommands(planPath){
 const {simulate}=require('../../06-Balance/tests/l4_profiles.cjs');
 const {rows}=JSON.parse(require('node:fs').readFileSync(planPath,'utf8'));
 const originalTick=Engine.tick,live=createLiveInput();
 const counts=Array.from({length:3},()=>({reached:0,won:0}));
 let held=false;
 Engine.tick=(run,input,step)=>{
  if(run.levelState.transition||run.execution){
   live.reset();held=false;
   return originalTick(run,input,step);
  }
  for(const action of ['dash','special','ult'])if(input[action])live.press(action);
  if(input.held&&!held||input.fire&&!input.held)live.press('attack');
  held=input.held;
  const target={ax:input.ax,ay:input.ay};
  const command=commandStep(run,{},input.x,input.y,target,input.held,input.specialHeld,live,()=>Engine.heal(run));
  const events=originalTick(run,command,step);
  if(run.status!=='play'){live.reset();held=false}
  return events;
 };
 try{
  for(const spec of rows){
   if(spec.model!=='first_encounter')continue;
   live.reset();held=false;
   const result=simulate(spec);
   if(result.boss!=null)counts[spec.weapon].reached++;
   if(result.status==='win')counts[spec.weapon].won++;
  }
 }finally{Engine.tick=originalTick}
 const reached=counts.reduce((sum,item)=>sum+item.reached,0);
 const won=counts.reduce((sum,item)=>sum+item.won,0);
 assert(reached>=300&&won/reached>=.47&&won/reached<=.53,JSON.stringify(counts));
 console.log('PASS first_encounter sampled commands, live input adapter',won,reached,counts);
}
if(process.argv[2]==='--pilot')compareLiveCommands(process.argv[3]);
