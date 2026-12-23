// Verify that preview effects are expressed in the same units as production.
const assert=require('node:assert/strict');
const {Engine}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {Archive}=require('../../../02-gameplay/05-Progression/src/records.js');
const {blessingPreview,blessingDetail,runeBenefit}=require('../../../07-ux/20-UI/src/review-rewards.js');
const {threatCue}=require('../../../07-ux/20-UI/src/review-hud.js');
const {danger}=require('../../../02-gameplay/03-Combat/src/projectiles.js');
const key=x=>x,scope=weapon=>Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
let variants=0,upgrades=0;
for(let w=0;w<3;w++)for(let id=0;id<24;id++)for(let tier=0;tier<4;tier++){
 const card=Archive.card(id,tier,-1);
 for(const after of [1,2,3,5,6,8,9,10]){
  const {description,value}=blessingPreview(card,after,w);
  const factor=(w===0&&id===15?2:w===1&&[1,4,5,15].includes(id)?.72:1);
  assert.equal(value,Math.round(card.value*factor*100)/100);
  assert(!/undefined|NaN|@|#/.test(description.replace('#',value)));
  assert.equal((description.match(/#/g)||[]).length,1);
  if(id===4)assert(description.includes((after>=3?4:5)+' 击冻结'));
  if(id===5)assert(description.endsWith('+'+Math.round(value*800)/100));
  if(id===19)assert(description.includes('震击 '+value*5));
  variants++;
 }
 const run=scope(w);
 const before=structuredClone(run.p),first=blessingDetail(run,card);
 assert.deepEqual(before,run.p);
 Archive.grant(run,card);
 assert.equal(run.p.hp-before.hp,id===18?card.value:0);
 assert.equal(run.p.shield,before.shield);
 if(id===18)assert(first.includes('→'+run.p.hp+'/'+run.p.max));
 assert(blessingDetail(run,card).includes('→'));
}
for(let id=0;id<9;id++)for(let rank=1;rank<=3;rank++){
 const rune={...Archive.data.rune(id,rank),desc:'The translation has no numeric data.'};
 const text=runeBenefit(id,rune,rank-1,rank);
 assert(!/undefined|NaN|共/.test(text));
 assert(text.includes(String(rune.values[rank-1])));
 if(rank>1)assert(text.includes('→'));
 if([0,1,3,5].includes(id))assert(text.includes(String({0:88,1:135,3:33,5:118}[id])));
 upgrades++;
}
{
 const run=scope(0),card=Archive.card(18,1,2);
 Object.assign(run.p,{max:225,hp:180,shield:12});
 const text=blessingDetail(run,card);
 Archive.grant(run,card);
 assert.equal(text,'生命 180/225→'+run.p.hp+'/'+run.p.max+' · 盾 12/95→12/'+Math.round(run.p.max*.42));
 assert.equal(run.p.shield,12);
}
const run=scope(1),p=run.p,stage=run.levelState;
const cue=()=>threatCue(run,key)?.slice(1)??null;
const reset=(id,x=0,y=0)=>{
 stage.id=id;run.hazards=[];
 Object.assign(p,{x,y,r:22,dash:0,dashing:0});
};
const hazard=(shape,r,delay,x=0,y=0)=>danger(run,{x,y},shape,r,delay,20);
reset('B4',0,162);
const arc=hazard('circle',152,1.5,160,180);
Object.assign(arc,{conductive:true,fixed:true,cable:true});
assert.equal(cue(),null);
p.x=-144;assert.equal(cue(),null);
p.x=200;assert.deepEqual(cue(),['上绿桥避雷','move']);
const lamp=hazard('circle',105,.66,211,160);
assert.deepEqual(cue(),['闪出红区','dash']);
p.dash=.4;assert.deepEqual(cue(),['走出红区','move']);
lamp.hostile=false;assert.equal(cue()[0],'上绿桥避雷');
arc.grounded=true;assert.equal(cue(),null);
Object.assign(lamp,{hostile:true,source:999});assert.equal(cue(),null);
run.enemies=[{id:999,wind:.3}];assert.equal(cue()[1],'move');
run.enemies[0].stun=.4;assert.equal(cue(),null);
reset('B7',245);
const inner=hazard('circle',183,.85),outer=hazard('ring',472,.56);
Object.assign(outer,{bellPhase:1,inner:191});Object.assign(inner,{bellPhase:2,lead:.89});
assert.equal(cue()[0],'进入绿圆心');
p.x=150;assert.equal(cue(),null);
outer.done=true;assert.equal(cue()[0],'离开圆心');
p.x=220;assert.equal(cue(),null);
reset('B7',330,0);
const wave=hazard('line',220,1.28,-610,-175);
Object.assign(wave,{len:1220,travel:2.35,span:36,crest:true,front:0});
stage.mechanism={gap:134};
assert.equal(cue()[0],'进避浪带');
const seal=hazard('circle',90,.71,330,134);assert.equal(cue()[0],'绕红区进带');
p.y=134;assert.equal(cue()[0],'闪出红圈');
seal.done=true;assert.equal(cue(),null);
Object.assign(wave,{done:true,delay:0,front:931});p.y=0;
assert.equal(cue()[0],'进避浪带');
wave.front=1050;assert.equal(cue(),null);
reset('B7');
const molten=hazard('line',81,.96,-270,214);
Object.assign(molten,{molten:true,len:543});assert.equal(cue(),null);
p.y=214;assert.equal(cue()[0],'侧闪躲熔刃');
molten.done=true;assert.equal(cue(),null);
console.log('PASS decisions',variants,'card states,',upgrades,'rune ranks, bridge sectors, interruption, bell pair, seal + wave and molten lane');

const {Extended}=require('../../../02-gameplay/06-Balance/src/balance.js');
const {describeBond}=require('../../../07-ux/20-UI/src/review-rewards.js');
const rules=Extended.resonance;
const {specialMods}=require('../../../02-gameplay/05-Progression/src/run.js');
for(const w of [0,1,2]){
 const r=scope(w);
 for(let id=0;id<24;id++)for(let tier=0;tier<4;tier++)for(const after of [1,2,3,5,6,8,9,10]){
  const c=Archive.card(id,tier,-1);
  const {value,description}=blessingPreview(c,after,w,r);
  assert(!/undefined|NaN|@|#|[{}]/.test(description.replace('#',value)));
  if(id===12)assert(description.includes('每 '+rules.drainHits+' 击回'));
  if(id===16)assert(description.includes('每 '+rules.regenTime+' 秒'));
  if(id===17)assert(description.includes('+'+rules.thornsShield+' 盾'));
  if(id===19)assert.equal(value,Math.round(c.value*rules.skillRate));
 }
}
for(let grade=0;grade<4;grade++){
 const r=scope(0);
 for(let i=0;i<7;i++){
  const c=Archive.card(19,(grade+i)%4,-1);
  const getReward=()=>{
   r.p.shield=0;specialMods(r,r.p);return r.p.shield;
  };
  const old=getReward();
  const preview=blessingPreview(c,i+1,0,r);
  const detail=blessingDetail(r,c);
  Archive.grant(r,c);
  const current=getReward();
  assert.equal(current-old,preview.value);
  assert(preview.description.includes('震击 '+preview.value*5));
  if(i)assert(detail.includes(old+'→'+current));
 }
}
const schools=Archive.data.builds;
assert(describeBond(3,schools[3].bonds[0]).includes(rules.bloodHit+' 点生命'));
assert(describeBond(3,schools[3].bonds[1]).includes(Math.round(rules.pact*100)+'% 生命'));
assert(describeBond(3,schools[3].bonds[2]).includes(rules.moonDrain+' 倍'));
assert(describeBond(4,schools[4].bonds[0]).includes(rules.dashShield+' 护盾'));
console.log('PASS 2304 extended card states, 28 stacked shield deltas vs production, codex blood and ward');
