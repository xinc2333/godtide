// What the heroine carries into a fight: her face, her five actions, and a coach for the first voyage.
import * as Glyphs from './glyphs.js';
import { describeBond } from './review-rewards.js';
import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';

const FACE={calm:0,keen:1,shout:2,wary:3,wince:4,sad:5,wow:6,smile:7};
const SHOW={hurt:['wince',.62],ult:['shout',1.1],clash:['shout',.7],gateFinish:['shout',1.2],perfect:['keen',.8],flowUp:['keen',.9],roomClear:['smile',2.4],relicGain:['wow',1.8]};
const RANK={wince:3,shout:2,smile:1,wow:2,keen:1};
const STORE='godtide.coach';

export const RouteKit=({C,D,S,$,node,key,usingPad})=>{
const box=(cls,...items)=>{const el=node('div','',cls);el.append(...items);return el};
const face=box('rk-face'),bar=box('rk-skills'),coach=box('rk-coach'),tip=box('rk-tip'),gains=box('rk-gains');
face.setAttribute('aria-hidden','true');
$('vitals').prepend(face);
for(const el of [bar,coach,tip,gains]){el.hidden=true;$('hud').append(el)}

// ---- Five plates. `--v` is how ready each one is; a plate flashes once when it comes back.
const plates={};
for(const id of ['attack','special','dash','ult','heal']){
 const el=box('rk-skill',node('i','','rk-fill'),node('span','','rk-icon'),node('b',''),node('kbd',''));
 el.dataset.skill=id;bar.append(el);
 plates[id]={el,icon:el.children[1],num:el.children[2],cap:el.children[3],v:-1,ready:null,text:null,cls:''};
 el.addEventListener('animationend',event=>{if(event.animationName==='rk-ready')el.classList.remove('flash')});
}
const hand=()=>!usingPad()&&(key('attack')==='J'||document.body.dataset.device!=='keyboard')?'左键':key('attack');
const caps=()=>{
 for(const id in plates){
  const label=id==='attack'?hand():key(id);
  if(plates[id].cap.textContent!==label)plates[id].cap.textContent=label;
 }
};
function set(id,value,text,cls=''){
 const plate=plates[id],v=Math.round(Math.max(0,Math.min(1,value))*100)/100,ready=v>=1;
 if(plate.v!==v){plate.v=v;plate.el.style.setProperty('--v',v)}
 if(plate.text!==text){plate.text=text;plate.num.textContent=text}
 if(plate.ready!==ready){if(ready&&plate.ready===false)plate.el.classList.add('flash');plate.ready=ready;plate.el.classList.toggle('ready',ready)}
 if(plate.cls!==cls){if(plate.cls)plate.el.classList.remove(plate.cls);if(cls)plate.el.classList.add(cls);plate.cls=cls}
}
let arm=-1;
function skills(r){
 const p=r.p,f=r.fight;
 if(arm!==r.weapon){
  arm=r.weapon;
  for(const [id,name] of [['attack','weapon-'+arm],['special','hud-special'],['dash','hud-dash'],['ult','hud-ult'],['heal','hud-heal']])plates[id].icon.innerHTML=Glyphs.glyph(name);
 }
 caps();
 const held=f&&p.holdTime>0?f.hold/Extended.chargeFullFrames:0,reload=arm===1&&f?.reload;
 set('attack',held>0?held:reload?0:1,arm===1&&f?(reload?'装填':f.ammo+'/6'):'',held>0?'charging':reload?'spent':'');
 set('special',p.cd>0?1-p.cd/p.cdMax:1,p.cd>.05?p.cd.toFixed(1):'',$('actions').querySelector('.special-hot')&&!p.cd?'hot':p.clash>0?'hot':'');
 set('dash',p.dash>0?1-p.dash/p.dashMax:1,'');
 set('ult',p.ult/100,p.ult>=100?'':Math.floor(p.ult)+'%');
 set('heal',r.heals?1:0,String(r.heals),r.heals?p.hp<=p.max*.35?'urgent':'':'spent');
}

// ---- What she just gained slides in at the side: relics, and every school bond that wakes up.
let sets=null;
function gain(glyph,title,text,data={}){
 const el=box('rk-gain',node('span','','rk-gain-icon'),node('b',title),node('span',text));
 el.firstChild.innerHTML=Glyphs.glyph(glyph);Object.assign(el.dataset,data);gains.append(el);
 while(gains.children.length>3)gains.firstChild.remove();
 setTimeout(()=>el.remove(),4200);
}
function bonds(r){
 if(sets)r.sets.forEach((count,index)=>{
  if(count<=sets[index])return;
  for(const step of D.builds[index].bonds)if(sets[index]<step.need&&count>=step.need){gain('school-'+index,D.builds[index].name+' '+step.need+' 层 · '+step.name,describeBond(index,step),{school:index});C.Audio.play('upgrade')}
 });
 sets=[...r.sets];
}

// ---- Her face follows the fight.
let mood='',held=0,rank=0;
function look(name){if(mood===name)return;mood=name;const id=FACE[name];face.style.setProperty('--fx',id%4);face.style.setProperty('--fy',id>3?1:0);face.dataset.mood=name}
function react(type,time){
 const row=SHOW[type];if(!row)return;
 const level=RANK[row[0]]||0;if(time<held&&level<rank)return;
 look(row[0]);held=time+row[1];rank=level;
}
function rest(r){
 if(r.time<held)return;
 rank=0;look(r.p.hp<=r.p.max*.35?'wary':r.p.ult>=100||r.rogue.flow.level>1?'keen':'calm');
}

// ---- Coach. The dock teaches the four actions once; later hints appear when they first matter.
let known=new Set();
try{known=new Set(JSON.parse(localStorage.getItem(STORE)||'[]'))}catch{}
const learn=id=>{known.add(id);try{localStorage.setItem(STORE,JSON.stringify([...known]))}catch{}};
const pads=(pad,keys)=>usingPad()?pad:keys;
const LESSONS=[
 ['move','移动',()=>pads('左杆',key('move').replaceAll(' ','')),m=>m.walked>90],
 ['attack','普攻',hand,m=>m.attack],
 ['special','特技',()=>pads('B','右键 / '+key('special')),m=>m.special],
 ['dash','闪避',()=>key('dash'),m=>m.dash]
];
const HINTS=[
 {id:'gate',when:r=>r.rogue.phase==='open'&&r.rogue.gates.length>1,done:r=>r.rogue.phase!=='open',text:()=>['','走进一道潮门','牌子上写着下一间和奖励']},
 {id:'heal',when:r=>r.p.hp<=r.p.max*.35&&r.heals>0,done:r=>r.p.hp>r.p.max*.35||!r.heals,text:()=>[key('heal'),'喝药剂','生命不足时回复']},
 {id:'ult',when:r=>r.p.ult>=100&&r.enemies.some(o=>!o.dead),done:r=>r.p.ult<60,text:()=>[key('ult'),'释放终极','潮能已满']},
 {id:'armour',when:r=>r.time>3&&r.enemies.some(o=>o.shell>0&&!o.dead&&o.spawn<=0),done:r=>!r.enemies.some(o=>o.shell>0&&!o.dead),text:()=>[hand(),'按住蓄力，松手破甲','黄色血条是护甲']},
 {id:'flow',when:r=>r.rogue.flow.level>0,done:()=>false,text:()=>['','潮势上升','连续命中变强，受伤会掉一级']}
];
const seen={walked:0,attack:false,special:false,dash:false,x:null,y:null};
let current=null,until=0,shown='';
function lessons(r){
 const teach=!known.has('dock')&&r.rogue.kind==='dock'&&r.rogue.phase!=='leave'&&r.status==='play';
 coach.hidden=!teach;
 if(!teach)return;
 const p=r.p;
 if(seen.x!=null)seen.walked+=Math.min(12,Math.hypot(p.x-seen.x,p.y-seen.y));
 seen.x=p.x;seen.y=p.y;
 if(p.attack>0||p.swing>0||p.holdTime>0)seen.attack=true;
 if(p.cd>0)seen.special=true;
 if(p.dash>0||p.dashing>0)seen.dash=true;
 const ticks=LESSONS.map(row=>!!row[3](seen)),stamp=ticks.join()+usingPad();
 if(stamp!==shown){
  const before=shown.split(',');shown=stamp;
  if(ticks.some((done,i)=>done&&before[i]==='false'))C.Audio.play('uiTick');
  coach.replaceChildren(...LESSONS.map(([,name,cap],i)=>{const el=box('rk-lesson'+(ticks[i]?' done':'')+(ticks[i]&&before[i]==='false'?' just':''),node('kbd',cap()),node('b',name));return el}));
 }
 if(ticks.every(Boolean)&&!coach.dataset.end){coach.dataset.end='1';setTimeout(()=>{learn('dock');coach.hidden=true;delete coach.dataset.end},900)}
}
function hints(r){
 if(current&&(r.time>until||current.done(r)||r.status!=='play')){current=null;tip.hidden=true}
 if(current||r.status!=='play'||!coach.hidden)return;
 const next=HINTS.find(item=>!known.has(item.id)&&item.when(r));
 if(!next)return;
 current=next;until=r.time+5;learn(next.id);
 const [cap,title,text]=next.text();
 tip.replaceChildren(...[cap&&node('kbd',cap),node('b',title),node('span',text)].filter(Boolean));tip.hidden=false;
 tip.style.animation='none';void tip.offsetWidth;tip.style.animation='';
}
C.on('gameplayEvents',({events,run:r})=>{if(r?.rogue&&r===S().run)for(const item of events)react(item.type,r.time)});
return {
 gain,
 update(r){bar.hidden=gains.hidden=false;skills(r);bonds(r);rest(r);lessons(r);hints(r)},
 hide(){for(const el of [bar,coach,tip,gains])el.hidden=true;current=null},
 begin(){held=0;sets=null;gains.replaceChildren();mood='';shown='';arm=-1;current=null;Object.assign(seen,{walked:0,attack:false,special:false,dash:false,x:null,y:null})},
 forget(){known.clear();try{localStorage.removeItem(STORE)}catch{}}
};
};
