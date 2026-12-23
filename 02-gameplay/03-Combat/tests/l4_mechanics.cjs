const assert=require('node:assert/strict'),fs=require('node:fs');
const {Engine,dt,pilot,pick,roundTrip}=require('../../06-Balance/tests/sim.cjs');
const {spawn,monsters}=require('../../04-EnemyAI/src/enemies.js');
const {danger,shoot,projectiles}=require('../src/projectiles.js');
const {hurt,hit,perish}=require('../src/damage.js');
const {shatter}=require('../src/weapons.js');
const {updateInteractions}=require('../src/interactions.js');
const {draw}=require('../../05-Progression/src/run.js');
const front={x:1},back={x:-1},side={y:1},neutral={};
const report=[];
function setup(weapon=0,kind=0,shell=0){
 const run=Engine.start(Engine.meta(),weapon,0,363,{mode:'extended'});
 run.wave=1;run.nextWave=100;run.props=[];run.disaster=100;
 Object.assign(run.p,{x:0,y:0,a:0,inv:0,crit:0});
 const enemy=add(run,105,0,kind,shell);return {run,enemy,player:run.p,state:run.fight};
}
function add(run,x,y,kind=0,shell=0){
 const enemy=spawn(run,kind,{x,y});
 Object.assign(enemy,{shell,shellMax:shell,crown:shell===3,sluice:true,volley:0,spawn:0,cd:99,speed:0,hp:5000,max:5000,r:25});return enemy;
}
function tick(run,input={},count=1){
 const list=[];
 for(let index=0;index<count;index++)list.push(...Engine.tick(run,{ax:330,ay:0,...input},dt));
 return list;
}
function act(run,input={},wait=9){return [...tick(run,input),...tick(run,{},wait)]}
function shot(run,x=70,y=0,enemy=run.enemies[0]){
 shoot(run,{x,y,id:enemy.id},Math.PI,90,9,20,true,'#ff7733','fire');return run.shots.at(-1);
}
function warning(run,enemy,delay=.11){
 const zone=danger(run,run.p,'circle',135,.65,20,0,0,0,enemy.id);zone.gold=true;zone.delay=delay;enemy.wind=delay;enemy.windMax=.65;return zone;
}
function charge(run,dir,steps=30){
 run.p.ult=72;tick(run,{held:true},steps);return act(run,dir,6);
}
function combo(run,stage=2){
 run.p.combo=stage-1;run.p.reset=.8;run.fight.lastHit={id:run.enemies[0].id,x:105,y:0,frame:0};
}
function mark(run,x,y){run.fight.marks.push({x,y,life:120})}
function follow(run,enemy,dir){run.p.reprise=1.3;run.p.marked=enemy.id;return tick(run,{special:true,...dir})}
function execution(run,enemy,dir){run.wave=7;enemy.hp=1200;enemy.shell=0;return tick(run,{special:true,...dir})}
function signal(events,number){return events.some(event=>event.type==='technique'&&event.number===number)}
const seen=(events,type)=>events.some(event=>event.type===type);
function test(number,name,scenario){
 assert.equal(report.length+1,number);
 for(const enabled of [false,true]){
  const result=scenario(enabled);
  assert.equal(!!result,enabled,'M'+number+' '+name+' '+(enabled?'正例':'反例'));
 }
 report.push({number,name,positive:true,negative:true});console.log('PASS M'+String(number).padStart(2,'0'),name);
}
test(1,'三武器普攻',yes=>[0,1,2].every(weapon=>{
 const {run,enemy}=setup(weapon);const output=act(run,{fire:yes,ax:105},15);
 return seen(output,['slash','shot','cast'][weapon])&&enemy.hp<enemy.max;
}));
test(2,'基础蓄力释放',yes=>{
 const {run,enemy}=setup(0,0,1);const list=charge(run,neutral,yes?20:19);
 return seen(list,'drawCut')&&!enemy.shell;
});
test(3,'金窗迎击',yes=>{const {run,enemy}=setup();warning(run,enemy,yes?.21:.31);return seen(tick(run,{special:true}),'clash')&&run.p.reprise>0});
test(4,'消费追击',yes=>{const {run,player}=setup();player.reprise=yes?1:0;return seen(tick(run,{special:true}),'reprise')&&!player.reprise});
test(5,'开核处决',yes=>{const {run,enemy}=setup(0,0,3);run.wave=7;enemy.shell=0;enemy.hp=yes?1500:1501;const list=act(run,{special:true},94);return seen(list,'closeIn')&&seen(list,'gateFinish')&&run.status==='win'});
test(6,'精准闪避',yes=>{const {run,enemy}=setup();warning(run,enemy,yes?.12:.17);const list=tick(run,{dash:true});return seen(list,'perfect')&&seen(list,'undertow')&&run.p.x>0});
test(7,'终极三式',yes=>[0,1,2].every(weapon=>{const {run,player}=setup(weapon);player.ult=yes?100:99;const list=act(run,{ult:true,ax:100},9);return seen(list,'ult')&&(weapon!==1||run.hazards.filter(item=>item.art==='rain').length===9)}));
test(8,'药剂',yes=>{const {run,player}=setup();player.hp-=yes?25:0;return Engine.heal(run)&&player.hp===player.max&&run.heals===1});
test(9,'双闸接流',yes=>{const {run,player}=setup();player.x=324;tick(run);player.x=yes?-324:324;const events=tick(run,{},61);return seen(events,'flowCatch')&&player.shield===16});
test(10,'引雷锁点',yes=>{const {run,player,enemy}=setup();run.wave=3;run.nextWave=4;const list=tick(run,{},64);player.x=500;enemy.x=yes?24:390;const hp=enemy.hp;tick(run,{},58);return seen(list,'arcLock')&&enemy.hp<hp});
test(11,'移动潮浪',yes=>{const {run,player}=setup();run.wave=2;run.disaster=0;tick(run);if(!yes)player.inv=6;const list=tick(run,{},200);return seen(list,'surge')&&player.hp<player.max});
test(12,'祝福入组',yes=>{const {run}=setup();draw(run);return Engine.choose(run,yes?1:4)&&run.cards.length===1&&run.sets[run.cards[0].build]===1});
test(13,'淬炼增幅',yes=>{const {run}=setup();run.anvil=true;run.status='choice';Engine.choose(run,yes?0:4);run.status='play';combo(run,3);act(run,{fire:true});return run.runes[0]===1&&run.shots.some(shot=>shot.kind==='wave')});
test(14,'侧攻绊扫',yes=>{const {run,enemy}=setup();combo(run);return signal(act(run,{fire:true,...yes?side:front}),14)&&enemy.stun>0});
test(15,'柄击封招',yes=>{const {run,enemy}=setup();combo(run,3);return signal(act(run,{fire:true,...yes?back:neutral}),15)&&enemy.blockNext});
test(16,'双断格推权',yes=>{const {run,state}=setup();combo(run,3);add(run,yes?125:510,61);return signal(act(run,{fire:true}),16)&&state.push});
test(17,'蓄力地裂',yes=>{const {run,state}=setup();return signal(charge(run,front,yes?30:29),17)&&state.zones.some(zone=>zone.kind==='fault'&&zone.seen.length)});
test(18,'回旋返弹',yes=>{const {run}=setup();const bolt=shot(run,yes?220:566);return signal(charge(run,side),18)&&!bolt.hostile});
test(19,'贯斩锁向',yes=>{const {run,enemy}=setup(0,0,1);enemy.x=284;act(run,{dash:true},10);return signal(tick(run,{fire:true,...yes?front:side}),19)&&enemy.locked>0});
test(20,'回切断招',yes=>{const {run,enemy}=setup();if(yes)warning(run,enemy);act(run,{dash:true},10);return signal(tick(run,{fire:true}),20)&&enemy.stun>0});
test(21,'挑空震落',yes=>{const {run,enemy}=setup();const other=add(run,213,0);const list=follow(run,enemy,yes?front:neutral);tick(run,{},18);return signal(list,21)&&other.stun>.5});
test(22,'格推撞停',yes=>{const {run,enemy}=setup();const other=add(run,yes?211:517,0);return signal(follow(run,enemy,back),22)&&other.stun>0});
test(23,'碎甲钩拉',yes=>{const {run,enemy}=setup(0,0,1);enemy.x=273;shatter(run,enemy,1);return signal(tick(run,{fire:true,...yes?front:neutral}),23)&&enemy.x<140});
test(24,'穿核返盾',yes=>{const {run,enemy,player}=setup(0,0,3);shot(run,50,yes?18:121);return signal(execution(run,enemy,front),24)&&player.shield>0});
test(25,'双钉成索',yes=>{const {run,state}=setup(1);add(run,246,yes?0:134);return signal(act(run,{fire:true},16),25)&&state.zones.some(zone=>zone.kind==='line')});
test(26,'偏射锁点',yes=>{const {run,enemy}=setup(1);combo(run);const other=add(run,147,158);const list=act(run,{fire:true,...yes?side:neutral},3);return signal(list,26)&&run.shots.some(shot=>shot.track===other.id)});
test(27,'后坐跳射',yes=>{const {run,player}=setup(1);combo(run,3);return signal(tick(run,{fire:true,...yes?back:neutral}),27)&&player.x<-80&&!player.inv});
test(28,'精准装填',yes=>{const {run,state}=setup(1);state.ammo=0;state.reload=yes?12:15;return signal(tick(run,{fire:true}),28)&&state.ammo===6&&!state.reload});
test(29,'钉索回拉',yes=>{const {run,enemy}=setup(1);const list=charge(run,yes?front:neutral);enemy.x=295;tick(run);return signal(list,29)&&enemy.x<150&&!enemy.tether});
test(30,'交叉火线',yes=>{const {run,state}=setup(1);act(run,{dash:true,...yes?side:front},10);return signal(tick(run,{fire:true}),30)&&state.zones.filter(zone=>zone.kind==='cross').length===2});
test(31,'完闪穿芯',yes=>{const {run,enemy}=setup(1);enemy.x=320;warning(run,enemy,yes?.12:.48);act(run,{dash:true},10);return signal(act(run,{fire:true},7),31)&&enemy.silent});
test(32,'追击禁退',yes=>{const {run,enemy}=setup(1);return signal(follow(run,enemy,yes?front:side),32)&&enemy.noEscape});
test(33,'抛索夺弹',yes=>{const {run,enemy,state}=setup(1);shot(run,yes?181:655);return signal(follow(run,enemy,back),33)&&state.stolen===20});
test(34,'回收穿盾',yes=>{const {run,enemy,state}=setup(1,0,1);shatter(run,enemy,1);return signal(tick(run,{fire:true,...yes?back:front}),34)&&state.piercer});
test(35,'贯核返装',yes=>{const {run,enemy,state}=setup(1,0,3);state.ammo=2;add(run,269,yes?20:166);const list=execution(run,enemy,side);return signal(list,35)&&state.ammo===3});
test(36,'叠印拘束',yes=>{const {run,enemy}=setup(2);mark(run,yes?105:442,0);return signal(act(run,{fire:true,ax:105},11),36)&&enemy.stun>0});
test(37,'双印架桥',yes=>{const {run,state}=setup(2);combo(run,3);mark(run,0,0);if(yes)mark(run,430,0);shoot(run,run.p,0,30,5,10,false,'#ffeedd');const bolt=run.shots[0];return signal(tick(run,{fire:true,...front}),37)&&bolt.x>400});
test(38,'双印换位',yes=>{const {run,enemy}=setup(2);add(run,422,0);combo(run,3);mark(run,105,0);mark(run,422,0);return signal(tick(run,{fire:true,...yes?back:neutral}),38)&&enemy.x>400});
test(39,'第三印复燃',yes=>{const {run,enemy}=setup(2);combo(run,3);enemy.brand=yes?45:0;return signal(act(run,{fire:true,ax:105},10),39)&&run.hazards.some(item=>item.secondary)});
test(40,'反掌排斥',yes=>{const {run,enemy}=setup(2);enemy.x=207;return signal(charge(run,yes?back:neutral),40)&&enemy.x<150});
test(41,'拖环移印',yes=>{const {run,state}=setup(2);if(yes)mark(run,-190,0);act(run,{dash:true},10);return signal(tick(run,{fire:true}),41)&&state.marks[0].x>120});
test(42,'逆旋截弹',yes=>{const {run,enemy,state}=setup(2);warning(run,enemy);act(run,{dash:true},10);shot(run,yes?240:620);return signal(tick(run,{fire:true}),42)&&state.satellites>0});
test(43,'压印缩圈',yes=>{const {run,enemy}=setup(2);const list=follow(run,enemy,yes?front:side);enemy.stun=enemy.cd=0;monsters(run,dt);return signal(list,43)&&run.hazards.some(item=>item.hostile&&item.r<130)});
test(44,'扇面消弹',yes=>{const {run,enemy,state}=setup(2);state.stored=+yes;const bolt=shot(run,200);return signal(follow(run,enemy,back),44)&&!bolt.life});
test(45,'封印修复',yes=>{const {run,enemy}=setup(2,0,1);shatter(run,enemy,1);return signal(tick(run,{fire:true,...yes?side:front}),45)&&enemy.sealed});
test(46,'处决收印',yes=>{const {run,enemy,player,state}=setup(2,0,3);if(yes)mark(run,86,2);return signal(execution(run,enemy,back),46)&&!state.marks.length&&player.shield===12});
function schools(yes,first,second,weapon=0){const fields=setup(weapon);fields.run.sets[first]=1;fields.run.sets[second]=+yes;return fields}
test(47,'焦雷回流',yes=>{const {run,enemy,state}=schools(yes,0,2,1);enemy.wind=enemy.windMax=1;state.damageType='charge';hit(run,enemy,15);return enemy.conductor&&signal(run.events,47)});
test(48,'余烬热墙',yes=>{const {run,player,state}=schools(yes,0,4);player.shield=42;hurt(run,12,shot(run,36));const registered=signal(run.events,48);projectiles(run,dt);return registered&&!state.wall&&!run.shots.length});
test(49,'星轨霜锁',yes=>{const {run,enemy}=schools(yes,1,5,1);const list=follow(run,enemy,neutral);return signal(list,49)&&!enemy.starLock&&enemy.x===105});
test(50,'血霜暂存',yes=>{const {run,player}=schools(yes,1,3);player.hp=78;const list=charge(run,neutral);player.x=-366;tick(run);return signal(list,50)&&player.hp===92});
test(51,'断盾延雷',yes=>{const {run,enemy,player}=schools(yes,2,4);const hazard=warning(run,enemy,.45);player.shield=4;hurt(run,19,hazard);return signal(run.events,51)&&hazard.delay>.8});
test(52,'血星拾取',yes=>{const {run,enemy,player}=schools(yes,3,5);player.hp=22;Engine.heal(run);const hp=player.hp;perish(run,enemy);player.x=105;updateInteractions(run,{});return signal(run.events,52)&&player.hp>hp});
test(53,'余烬燃轨',yes=>{const {run,enemy,player}=schools(yes,0,5,2);run.cards=[1,2,3];enemy.x=234;player.ult=100;const list=act(run,{ult:true},9);return signal(list,53)&&run.shots.some(shot=>shot.ignite)});
test(54,'霜盾冰棱',yes=>{const {run,enemy,player,state}=schools(yes,1,4);player.shield=22;warning(run,enemy);const list=tick(run,{dash:true});enemy.rush=.25;enemy.x=32;updateInteractions(run,{});return signal(list,54)&&!enemy.rush&&enemy.exposed>1});
test(55,'横流蓄矢',yes=>{const {run,player,state}=setup();player.x=324;tick(run);if(yes)shot(run,66);tick(run,{},55);player.x=-324;const list=tick(run,{},6);return signal(list,55)&&state.water});
test(56,'特技接地',yes=>{const {run,player}=setup();const cable=danger(run,player,'circle',152,.6,20);Object.assign(cable,{fixed:true,cable:true});const list=act(run,{special:true,ax:yes?0:344},40);return signal(list,56)&&cable.grounded&&player.hp===player.max});
test(57,'穿浪破口',yes=>{const {run,player}=setup();const wave=danger(run,{x:-850,y:0},'line',610,1,25,0,1700);Object.assign(wave,{travel:2.35,span:36,front:80,motif:'tide',life:1.27,delay:0,crest:true});const list=act(run,{dash:true,...yes?back:side},10);return signal(list,57)&&wave.gap&&player.hp===player.max});
test(58,'冰瓮成栅',yes=>{const {run,state}=setup();run.props=[{x:180,y:0,hp:yes?87:30,max:87,type:0,r:47}];const list=charge(run,neutral);const bolt=shot(run,226);projectiles(run,dt);return signal(list,58)&&!bolt.life});
test(59,'横流拖网',yes=>{const {run,player,state}=setup(1);state.loaded=10;player.x=-98;Object.assign(run.works,{age:.57,side:yes?1:0});const list=tick(run,{special:true,...side});return signal(list,59)&&state.zones[0].kind==='net'});
test(60,'移井借浪',yes=>{const {run,state}=setup(2);act(run,{special:true,ax:65},6);const wave=danger(run,{x:0,y:0},'line',610,1,25,0,1700);Object.assign(wave,{travel:2.35,span:36,front:0,motif:'tide',life:2.35,delay:yes?0:1,crest:true});const list=tick(run,{specialHeld:true,ax:260},15);return signal(list,60)&&state.zones.some(zone=>zone.kind==='repel')});
test(61,'嵌锤侧击',yes=>{const {run,enemy}=setup();enemy.cd=0;tick(run,{},52);enemy.a=yes?Math.PI/2:Math.PI;hit(run,enemy,6);return signal(run.events,61)&&enemy.stun>1});
test(62,'横杆撞友',yes=>{const {run,enemy}=setup();enemy.pattern='bar';warning(run,enemy);const other=add(run,yes?240:475,0);return signal(tick(run,{special:true}),62)&&other.stun>.9});
test(63,'绕背架锤',yes=>{const {run,enemy}=setup();hit(run,enemy,4);hit(run,enemy,4);enemy.a=yes?0:Math.PI;return signal(tick(run),63)&&enemy.stun>1});
test(64,'诱扑翻腹',yes=>{const {run,enemy}=setup(0,1);enemy.missed=20;enemy.a=yes?Math.PI/2:Math.PI;hit(run,enemy,8);return signal(run.events,64)&&enemy.motion.id===83});
test(65,'折线迎击',yes=>{const {run,enemy}=setup(0,1);enemy.missed=1;enemy.turnAgain=yes;enemy.a=Math.PI/2;tick(run);const hazard=run.hazards[0];if(hazard)hazard.delay=.15;return signal(tick(run,{special:true}),65)&&!enemy.wind});
test(66,'回咬落空',yes=>{const {run,enemy,player}=setup(0,1);enemy.a=0;hit(run,enemy,6);tick(run);player.x=yes?-305:229;const list=tick(run,{},36);return signal(list,66)&&enemy.locked>0});
test(67,'断芯反噬',yes=>{const {run,enemy}=setup(0,2);enemy.cd=0;tick(run);enemy.x=yes?120:285;hit(run,enemy,7);return signal(run.events,67)&&enemy.hp<enemy.max-60&&!enemy.wind});
test(68,'破罩减射',yes=>{const {run,enemy,player}=setup(1,2);enemy.volley=1;enemy.cd=0;tick(run);player.action=yes?'special':'attack';hit(run,enemy,4);const success=signal(run.events,68);tick(run,{},53);return success&&run.shots.length===1});
test(69,'切断换位',yes=>{const {run,enemy,player}=setup(0,2);enemy.volley=2;enemy.cd=0;const other=add(run,-233,0);player.y=yes?0:155;tick(run);return signal(tick(run),69)&&enemy.stun>0&&other.stun>0});
test(70,'肩盾泄压',yes=>{const {run,enemy}=setup(0,0,1);enemy.a=yes?0:Math.PI;hit(run,enemy,15);return signal(run.events,70)&&enemy.exposed>0});
test(71,'夹锤卡死',yes=>{const {run,enemy}=setup(0,0,1);enemy.pattern=yes?'clamp':'shield';warning(run,enemy);return signal(tick(run,{special:true}),71)&&enemy.jammed&&!enemy.shell});
test(72,'修复打断',yes=>{const {run,enemy}=setup(0,0,1);enemy.shell=0;tick(run);if(yes)hit(run,enemy,2);const stopped=signal(run.events,72);tick(run,{},62);assert.equal(enemy.shell,yes?0:1);return stopped});
test(73,'单侧翼口',yes=>{const {run,enemy}=setup(0,0,3);enemy.cd=0;tick(run);enemy.a=yes?Math.PI/2:Math.PI;hit(run,enemy,5);return signal(run.events,73)&&run.hazards.filter(zone=>zone.rocket&&!zone.done).length===2});
test(74,'横穿刃背',yes=>{const {run,enemy,player}=setup(0,0,3);enemy.pattern='cleave';player.y=50;warning(run,enemy);tick(run,{special:true});player.y=yes?-30:40;return signal(tick(run),74)&&!enemy.shell});
test(75,'交翼破盾',yes=>{const {run,enemy}=setup(0,0,3);enemy.cover=54;enemy.a=yes?0:Math.PI;hit(run,enemy,6);return signal(run.events,75)&&enemy.noGuard&&!enemy.cover});
test(76,'双钟开核',yes=>{const {run,enemy,player}=setup(0,0,3);enemy.hp=2500;hit(run,enemy,5);tick(run,{},70);player.x=yes?-210:0;return signal(tick(run,{},56),76)&&player.reprise>0});
test(77,'错拍断翼',yes=>{const {run,enemy,player}=setup(0,0,3);enemy.cd=0;enemy.rage=true;enemy.x=265;tick(run,{},44);if(yes){player.y=170;tick(run)}hit(run,enemy,12);return signal(run.events,77)&&!run.hazards.some(item=>item.late&&!item.done)});
test(78,'反向开核',yes=>{const {run,enemy}=setup(0,0,3);enemy.pattern='return';warning(run,enemy);return signal(tick(run,{special:true,...yes?back:front}),78)&&enemy.noGuard});
assert(report.length>=65);
const victories=[];
for(const weapon of [0,1,2]){
 const run=Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
 for(let frame=0;frame<6000&&!['dead','win'].includes(run.status);frame++){
  if(run.status==='choice'){Engine.choose(run,pick(run));continue}
  const input=pilot(run);input.held=!!input.fire&&!run.p.drawReady;input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
  Engine.tick(run,input,dt);
  if(frame%45===0&&run.status==='play'){
   const saved=roundTrip(run);assert.deepEqual(saved.fight,run.fight);assert.equal(saved.mode,'extended');
   assert.deepEqual(Engine.tick(saved,input,dt),Engine.tick(structuredClone(run),input,dt));
  }
 }
 assert.equal(run.status,'win');assert.equal(run.wave,7);victories.push({weapon,hp:run.p.hp,time:run.time});
}
fs.mkdirSync('.cache/proof',{recursive:true});fs.writeFileSync('.cache/proof/l4-mechanics.json',JSON.stringify({report,victories},null,2));
console.log('PASS',report.length,'mechanics, positive and negative, 3 extended victories');
