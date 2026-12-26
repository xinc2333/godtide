import { origin, validated, validateLevel } from './schema.js';
import { check } from '../../../02-gameplay/05-Progression/src/rogue-meta.js';
import { checkRogue } from '../../../02-gameplay/05-Progression/src/rogue-save.js';
import { Engine } from '../../01-Core/src/engine.js';
import { Lockworks } from '../../../03-world/09-Mechanism/src/lockworks.js';
import { Launcher } from '../../../04-art/10-Character/src/launcher.js';
import { Tides } from '../../../02-gameplay/05-Progression/src/tides.js';
import { computeScore, SCORE_RULES } from '../../../02-gameplay/05-Progression/src/score.js';

// GODTIDE • versioned local and portable saves. Card definitions always come from the game.
const Vault=(()=>{
'use strict';
const slot='godtide.sluice.5',backup=slot+'.backup';
const defaults={cinematics:true,filmVol:.79,music:.55,sfx:.79,musicVol:.55,sfxVol:.79,shake:true,assist:true,flashes:true,quality:'high',bindings:origin};
const known=['play','choice'];
const counters=['parries','perfectDodges','shellBreaks','drawCuts','damageTaken'];
const validRunToken=value=>value===null||typeof value==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(value);
function pack(app){
 const run=app.run?(known.includes(app.run.status)?app.run:null):app.savedRun;
  if(run){
   // A recorded or practice run is terminal/non-portable. Refusing it here
   // keeps an accidental second save from replaying a settlement after reload.
   ok(run.recorded==null||run.recorded===false);
   ok(run.practice==null||run.practice===false);
  }
 return JSON.stringify({version:5,savedAt:Date.now(),meta:app.meta,settings:app.settings,run:run?{...run,meta:undefined,inTick:undefined,events:[]}:null})
}
const ok=v=>{if(!v)throw Error('存档数据不完整')};
const num=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e14;
const int=(v,max=1e11)=>num(v)&&Number.isInteger(v)&&v>=0&&v<=max;
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const bool=v=>typeof v==='boolean';
const numbers=(x,fields)=>ok(obj(x)&&fields.split(' ').every(k=>num(x[k])));
const vector=(v,n,guard=int)=>Array.isArray(v)&&v.length===n&&v.every(x=>guard(x));
const color=s=>typeof s==='string'&&/^#[0-9a-fA-F]{6}$/.test(s);
const tag=s=>typeof s==='string'&&s.length<100;
function decodeCard(c){
 ok(c&&int(c.id,23)&&int(c.tier,3)&&(c.affix===-1||int(c.affix,5)));
 return Engine.card(c.id,c.tier,c.affix)
}
function validateScore(report,best){
 if(!('score' in report||'metrics' in report||'scoreBreakdown' in report))return;
 const {score,scoreBreakdown,metrics}=report;
 ok(int(score,best)&&obj(scoreBreakdown)&&obj(metrics)&&bool(report.isNewBest));
 ok(counters.every(field=>int(metrics[field]))&&int(metrics.healsLeft,20)&&int(metrics.kills,SCORE_RULES.kills));
 ok(report.outcome===metrics.outcome&&report.weapon===metrics.weapon&&report.kills===metrics.kills&&report.parries===metrics.parries);
 ok(num(metrics.timeSec)&&Math.floor(metrics.timeSec)===report.time);
 const expected=computeScore(metrics);
 ok(score===expected.total&&Object.entries(expected.metrics).every(([key,value])=>metrics[key]===value));
 ok(Object.entries(expected.breakdown).every(([key,value])=>scoreBreakdown[key]===value));
}
function readRun(r,m){
 ok(obj(r)&&known.includes(r.status)&&r.room===1&&r.zone===1);
 if(r.mode!=null||r.fight!=null||r.levelState!=null){
  const state=r.fight;
  ok(r.mode==='extended'&&obj(state)&&int(state.frame)&&int(state.ammo,6)&&int(state.reload,24)&&int(state.loaded,12)&&int(state.stop,6)&&int(state.serial));
  ok(int(state.hold,60)&&obj(state.links)&&Array.isArray(state.marks)&&state.marks.length<=2&&Array.isArray(state.zones)&&state.zones.length<128);
  for(const mark of state.marks)numbers(mark,'x y life');
  for(const region of state.zones){numbers(region,'x y radius life');numbers(region.end,'x y');ok(Array.isArray(region.seen)&&tag(region.kind))}
  for(const actor of [r.p,...r.enemies])if(actor.motion){
   const clip=actor.motion;ok(int(clip.id,108)&&clip.id>0&&int(clip.age)&&int(clip.span)&&clip.span>0);
  }
 }
 const rogue=!!r.rogue;
 ok(int(r.weapon,2)&&int(r.difficulty,m.unlocked)&&int(r.seed,4294967295)&&tag(r.objective));
 numbers(r,'time kills ash core level xp next rerolls heals uid hits revive luck armor guard elapsed duration wave nextWave disaster interlude stageKills');
 ok(r.time>=0&&r.level>=1&&r.next>0&&int(r.rerolls,30)&&int(r.heals,20));
 numbers(r.p,'hp max shield x y a r cd cdMax dash dashMax ult inv dashing attack combo power speed crit haste critMult charge recovery reset');
 ok(r.p.hp>0&&r.p.max>=r.p.hp&&r.p.haste>0&&r.p.cdMax>0&&r.p.dashMax>0&&int(r.p.combo,3));
 if(r.sluice!=null)ok(bool(r.sluice)&&(!r.sluice||r.room===1&&int(r.wave,7)));
 for(const k of ['reprise','holdTime','clash','marked','drawReady','flinch'])if(r.p[k]!=null)ok(num(r.p[k])&&r.p[k]>=0);
 if(r.works!=null){
  const w=r.works;
  ok(r.sluice&&obj(w)&&[-1,0,1].includes(w.side)&&[-1,0,1].includes(w.contact)&&bool(w.claimed));
  ok(num(w.age)&&w.age>=0&&w.age<=Lockworks.cooldown&&[3,5,7,9].includes(w.next));
  ok(Array.isArray(w.seen)&&w.seen.length<=64&&w.seen.every(id=>int(id)));
  for(const k of ['caught','fired','arcs','deflected'])ok(int(w[k]))
 }else if(r.sluice)r.works=Lockworks.fresh();
 if(r.p.hurtAngle!=null)ok(num(r.p.hurtAngle));
 if(r.p.edge!=null)ok(int(r.p.edge,10)&&(!r.p.edge||r.weapon===0&&r.p.attack>0&&num(r.p.contact)));
 if(r.p.execute!=null)ok(int(r.p.execute));
 if(r.execution){
  const c=r.execution;
  numbers(c,'id x y sx sy a facing t span impact');
  ok(r.sluice&&r.wave===7&&bool(c.manual)&&c.t>=0&&c.t<c.span&&c.span<=1.49&&c.impact>=0&&c.impact<c.span)
 }
 if(r.p.pose!=null)ok(['counter','guard','release'].includes(r.p.pose));
 if(r.p.dashing>0)ok(num(r.p.dashAngle));
 if(r.p.attack>0)ok(num(r.p.attackTime)&&num(r.p.strike));
 for(const k of ['enemies','shots','hazards','orders','cards','choices'])ok(Array.isArray(r[k])&&r[k].length<1200);
 ok(r.enemies.length<=64&&r.cards.length<=256&&r.choices.length===(!rogue&&r.status==='choice'&&!r.anvil?3:0));
 r.blades??=0;r.winter??=0;r.dome??=0;r.meltStep??=0;r.pillar??=null;
 ok(int(r.blades,24)&&num(r.winter)&&num(r.dome)&&num(r.meltStep));
 if(r.pillar)numbers(r.pillar,'x y time');
 const legacy=counters.slice(1).every(field=>!Object.hasOwn(r,field))&&!Object.hasOwn(r,'runToken');
 for(const field of counters){
  if(legacy&&!Object.hasOwn(r,field))r[field]=0;
  ok(int(r[field]));
 }
 r.peak??=0;r.runToken??=null;
 ok(validRunToken(r.runToken)&&!r.inTick&&r.finalScore==null&&int(r.kills,r.rogue?5000:SCORE_RULES.kills));
 ok(int(r.peak)&&!r.practice&&!r.recorded);
 r.worn??=m.equipped.map(i=>[i,m.gear[i]]);r.heritage??=m.talents.slice();
 ok(vector(r.worn,3,v=>vector(v,2))&&r.worn.every(([n,rank],j)=>Engine.data.gear[n]?.slot===j&&rank>=1&&rank<=3));
 ok(vector(r.heritage,8)&&r.heritage.every((n,i)=>n<=Engine.data.talents[i].max));
 r.runes??=[0,0,0];r.anvil??=false;r.volleys??=0;
 ok(vector(r.runes,3,v=>int(v,3))&&(rogue||r.runes.reduce((a,v)=>a+v,0)<=3)&&bool(r.anvil)&&int(r.volleys));
 const ids=new Set();
 for(const e of r.enemies){
  for(const k of ["knock","recoil","pushAngle"])if(e[k]!=null)ok(num(e[k]));
  numbers(e,'id x y a hp max r phase burn chill stun flash spawn wind attack combo mark freeze heat cd speed rush exposed ward');
  ok(int(e.id)&&!ids.has(e.id)&&int(e.kind,2)&&!e.boss&&e.hp>0&&e.hp<=e.max&&e.r>0);
  if(e.sluice!=null)ok(e.sluice===true&&r.sluice&&e.kind<=2&&int(e.shellMax,3)&&int(e.shell,e.shellMax)&&bool(e.crown)&&int(e.volley));
  if(e.sluice){
   e.r=Launcher.fit(e).hit;
   if(e.step!=null)ok(num(e.step)&&e.step>=0&&e.step<=1);
   if(e.travel!=null)ok(num(e.travel))
  }
  ids.add(e.id);
  ok([1,2].includes(e.phase)&&(!e.elite||num(e.sigilTime)&&tag(e.sigil)));
  if(e.castTime===0&&e.bound)e.castName??='';
  if(e.castTime!=null)ok(num(e.castTime)&&tag(e.castName));
 }
 for(const s of r.shots){
  numbers(s,'x y vx vy r amount pierce life');
  if(s.lift!=null){numbers(s,'lift range');ok(s.range>=0&&s.lift<240&&s.lift>=0&&s.kind==='bolt'&&!s.hostile)}
  ok(s.breech==null);
  if(s.passed!=null)ok(Array.isArray(s.passed)&&s.passed.length<=12&&s.passed.every(n=>Number.isInteger(n)&&n>=-12&&n<0));
  ok(s.r>0&&bool(s.hostile)&&Array.isArray(s.ids)&&s.ids.length<80&&s.ids.every(v=>int(v))&&color(s.color))
 }
 for(const h of r.hazards){
  numbers(h,'x y r delay total life a len');
  ok(h.r>0&&bool(h.hostile)&&bool(h.done)&&['line','circle','ring'].includes(h.shape)&&color(h.color));
  if(!h.done||h.persistent)ok(num(h.damage));
  if(h.shape==='ring')ok(num(h.inner)&&h.inner>=0);
  if(h.gold!=null)ok(bool(h.gold));
  if(h.bellPhase!=null)ok(r.sluice&&[1,2].includes(h.bellPhase));
  if(h.cable!=null)ok(h.cable===true&&r.sluice&&h.hostile&&h.shape==='circle'&&bool(h.fixed)&&h.r===152);
  if(h.crest)ok(h.travel>0&&h.hostile);
  if(h.lead!=null)ok(num(h.lead)&&h.lead>0);
  if(h.motif!=null)ok(['tide','enemy','hazard'].includes(h.motif));
  if(h.room!=null)ok(h.room===1);
  if(h.sector!=null)ok(tag(h.sector));
  if(h.travel!=null)ok(h.motif==='tide'&&num(h.travel)&&h.travel>0&&num(h.front)&&num(h.span)&&h.span>0)
 }
 for(const q of r.orders){
  ok(obj(q)&&['gravity','spiral','tempest'].includes(q.type));
  if(q.type==='gravity')numbers(q,'x y t');
  else if(q.type==='spiral'){numbers(q,'id time a n');ok(int(q.n,64))}
  else numbers(q,'time')
 }
 r.props??=[];r.vows??=0;r.smashed??=0;r.prize??=false;
 ok(Array.isArray(r.props)&&r.props.length<12&&int(r.vows,3)&&int(r.smashed)&&bool(r.prize));
 for(const q of r.props){
  numbers(q,'x y r max hp flash type');
  ok(int(q.type,2)&&q.r>0&&q.hp>=0&&q.max>=q.hp)
 }
 if(r.vow){
  numbers(r.vow,'need start left summons next');
  ok(int(r.vow.need,20)&&int(r.vow.start)&&int(r.vow.summons,3)&&r.vow.left>0)
 }
 if(r.prize)ok(r.status==='choice'&&!r.anvil&&r.choices.every(v=>v.id%4===3&&v.tier>=2));
 if(r.well){
  numbers(r.well,'x y type r progress life');
  ok(int(r.well.type,3)&&r.well.r>0)
 }
 if(rogue)checkRogue(r,ok,int,num);
 else{
  r.cards=r.cards.map(decodeCard);r.choices=r.choices.map(decodeCard);
  r.b=Array(24).fill(0);r.sets=Array(6).fill(0);
  for(const c of r.cards){r.b[c.id]+=c.value;r.sets[c.build]++}
 }
 r.locks??=Array(6).fill(0);
 ok(vector(r.locks,6,num)&&vector(r.timers,24,num));
 r.nextWell??=r.elapsed+14;r.weatherTurn??=0;r.inactive??=0;r.altars??=0;r.surge??=0;
 numbers(r,'nextWell weatherTurn inactive altars surge');
 r.tide??=Tides.fresh();Tides.validate(r.tide,ok,num,int);
 if(r.mode==='extended'&&!rogue)validateLevel(r,ok,int);
 for(const k of ['rushWindow','vx','vy','strideDistance','dashAge'])if(r.p[k]!=null)ok(num(r.p[k]));
 for(const e of r.enemies)if(e.stagger!=null)ok(num(e.stagger)&&num(e.poiseMax)&&num(e.open)&&num(e.staggerWait));
 r.meta=m;r.events=[];
 return r
}
function unpack(s){
 ok(typeof s==='string'&&s.length<1500000);
 const x=JSON.parse(s,(k,v)=>{
  if(k==='__proto__'||k==='constructor'||k==='prototype'||typeof v==='number'&&!num(v))throw Error('存档字段错误');
  if(typeof v==='string'&&(/[<>&"']/.test(v)||v.length>512))throw Error('存档内容错误');
  return v
 });
 ok(obj(x)&&x.version===5&&obj(x.meta));
 const m=x.meta;
 if(!Object.hasOwn(m,'bestScore'))m.bestScore=0;
 ok(int(m.bestScore,SCORE_RULES.maxTotal));
 ok(int(m.codexCores,3)&&vector(m.paidCores,8,v=>int(v,1)));
 m.history??=[];m.laurels??=[0,0,0];m.totalParries??=0;m.recordHit??=0;
 ok(Array.isArray(m.history)&&m.history.length<=8);
 for(const t of m.history){
  ok(obj(t)&&['win','dead','quit'].includes(t.outcome)&&int(t.weapon,2)&&int(t.difficulty,2)&&t.room===1);
  ok(['time','kills','ash','core','level','parries','peak'].every(k=>int(t[k])));
  ok((t.build===-1||int(t.build,5)));
  validateScore(t,m.bestScore);
 }
 for(const [k,v] of Object.entries(Engine.meta())){
  if(k==='history')continue;
  if(Array.isArray(v))ok(vector(m[k],v.length));else if(num(v))ok(k==='best'?num(m[k])&&m[k]>=0:int(m[k]))
 }
 ok(m.unlocked<=2&&m.difficulty<=m.unlocked&&m.weapon<=2);
 ok(m.equipped.every((v,i)=>Engine.data.gear[v]?.slot===i&&m.gear[v]>0));
 ok(m.gear.every(v=>v<=3)&&m.talents.every((v,i)=>v<=Engine.data.talents[i].max));
 m.rogue=check(m.rogue,ok,int);
 const savedRun=x.run==null?null:readRun(x.run,m),settings={...defaults};
 m.difficulty=m.unlocked=0;
 if(savedRun)savedRun.difficulty=0;
 for(const [k,v] of Object.entries(defaults))if(typeof x.settings?.[k]===typeof v)settings[k]=x.settings[k];
 if(typeof x.settings?.musicVol!=='number'&&typeof x.settings?.music==='number')settings.musicVol=x.settings.music;
 if(typeof x.settings?.sfxVol!=='number'&&typeof x.settings?.sfx==='number')settings.sfxVol=x.settings.sfx;
 settings.bindings=validated(settings.bindings);
 settings.musicVol=settings.musicVol==null?settings.music:Math.max(0,Math.min(1,settings.musicVol));
 settings.sfxVol=settings.sfxVol==null?settings.sfx:Math.max(0,Math.min(1,settings.sfxVol));
 ok(settings.filmVol>=0&&settings.filmVol<=1&&settings.music>=0&&settings.music<=1&&settings.sfx>=0&&settings.sfx<=1&&settings.musicVol>=0&&settings.musicVol<=1&&settings.sfxVol>=0&&settings.sfxVol<=1&&['low','medium','high'].includes(settings.quality));
 return {meta:m,savedRun,settings}
}
return {slot,backup,defaults,pack,unpack,validRunToken}
})();

export { Vault };
