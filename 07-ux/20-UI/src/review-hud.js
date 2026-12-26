'use strict';
import { progress, current } from '../../../03-world/08-Level/src/progress.js';
import { Extended, Strike, chargeReleaseRatio } from '../../../02-gameplay/06-Balance/src/balance.js';
import { wetSection, blocked, bounds } from '../../../03-world/07-Environment/src/pool-geometry.js';
import { isPerfectReload } from '../../../02-gameplay/03-Combat/src/sequence.js';
import { contains } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { clashTarget } from '../../../02-gameplay/03-Combat/src/weapons.js';
import { glyphNode } from './glyphs.js';
// Compare the time to impact only for attacks which can reach this position.
// An enemy winding up is not evidence that its attack covers the player.
export function threatCue(run,key){
 const p=run.p,state=run.levelState,bridge=state?.id==='B4',boss=state?.id==='B7';
 const hot='red '+(boss?'boss-warn':'hazard');
 const move=label=>[hot,label,key('move')];
 const dodge=(label,walk)=>p.dash>0||p.dashing>0?move(walk):[hot,label,key('dash')];
 let first=null,time=Infinity,wave=null;
 const outer=run.hazards.some(h=>h.hostile&&h.bellPhase===1&&h.delay>0&&!h.done);
 for(const h of run.hazards){
  if(!h.hostile||h.grounded||h.touched||h.lead&&h.delay>h.lead)continue;
  if(h.crest){
   // For advancing waves the solver sets done at launch. Track the leading
   // edge until it has passed, without calling the whole band invulnerable.
   const offset=(p.x-h.x)*Math.cos(h.a)-(h.front||0);
   if(!h.travel||offset<-h.span-p.r*.5||Math.abs(p.y-h.y)>h.r+p.r*.5||
      h.gap&&Math.hypot(h.gap.x-p.x,h.gap.y-p.y)<=88)continue;
   const eta=Math.max(0,h.delay)+Math.max(0,offset-h.span-p.r*.5)*h.travel/h.len;
   if(eta<time){time=eta;first=null;wave=h}
   continue;
  }
  if(h.done||h.delay<=0||h.bellPhase===2&&outer||h.cable&&!h.fixed&&!h.conductive)continue;
  if(!contains(h,p))continue;
  const owner=h.source&&run.enemies.find(o=>o.id===h.source);
  if(h.source&&(!owner||owner.dead||owner.stun||owner.freeze||state?.id&&blocked(state,owner,p)))continue;
  const eta=h.delay+(h.rocket?Math.max(0,Math.hypot(p.x-h.x,p.y-h.y)-53-p.r-11)/(owner?.rage?642:542):0);
  if(eta<time){time=eta;first=h;wave=null}
 }
 if(wave){
  if(state?.id==='A4')return move('退上北侧高台');
  const gap=state?.mechanism?.gap;
  if(!Number.isFinite(gap))return dodge('迎浪闪避','横移找缺口');
  const landing={x:p.x,y:gap,r:p.r};
  const closed=run.hazards.some(h=>h.hostile&&!h.crest&&!h.done&&!h.grounded&&h.delay>0&&
   h.delay<=time+.3&&(!h.lead||h.delay<=h.lead)&&contains(h,landing));
  if(closed)return move('绕红区进带');
  return move('进避浪带');
 }
 if(!first)return null;
 if(first.conductive)return move('上绿桥避雷');
 if(first.bellPhase===1)return move('进入绿圆心');
 if(first.bellPhase===2)return move('离开圆心');
 if(first.shape==='ring')return move('躲开红环');
 if(first.steam)return move('走出喷流');
 if(first.rocket)return move('侧移躲翼炮');
 if(first.sweep)return dodge('侧闪躲扫射','侧移躲扫射');
 if(first.molten)return dodge('侧闪躲熔刃','侧移躲熔刃');
 if(bridge)return dodge(!wetSection(p)?'沿绿桥闪避':'闪出红区','走出红区');
 if(first.shape==='circle')return dodge('闪出红圈','走出红圈');
 return dodge('闪出红区','走出红区');
}
export const GodtideHud=({C,S,D,$,node,artwork,key,specialName,usingPad,hidden,inGame,route})=>{
let previous='';
let lastCue='';
const fluxVal=$('flux').querySelector('.flux-val');
let prevTide,beforeCharge,drainGhost,drainLabel,focusUntil=0;
const panel=$('vitals'),ward=$('barrier'),wardFill=ward.querySelector('i');
const hpTrail=node('em','','bar-trail'),shieldTrail=node('em','','bar-trail');
panel.classList.add('panel');$('hp').before(hpTrail);wardFill.before(shieldTrail);
const banner=node('aside','','death-banner'),cause=node('strong');
banner.hidden=true;banner.setAttribute('role','status');
banner.append(node('b','潮压失能'),cause);$('hud').after(banner);
let lastHp,lastMax,lastShield,panelTimer,shieldTimer,healChip;
function hideBanner(){
 banner.hidden=true;$('hud').classList.remove('is-fallen');
}
C.on('modeChanged',hideBanner);
function vitality(run,settings){
 const {p}=run,cap=Math.round(p.max*.42),critical=!run.practice&&run.status==='play'&&p.hp>0&&p.hp<=p.max*.30;
 const hurt=p.hp<lastHp,broken=lastShield>0&&!p.shield;
 panel.classList.toggle('is-critical',critical);
 panel.classList.toggle('steady',settings.shake===false);
 $('hud').classList.toggle('soft',settings.flashes===false);
 if(hurt||broken){
  clearTimeout(panelTimer);
  panel.classList.toggle('is-hurt',hurt);panel.classList.toggle('is-shield-break',broken);
  panelTimer=setTimeout(()=>panel.classList.remove('is-hurt','is-shield-break'),180);
 }
 const life=p.hp/p.max*100+'%',shield=Math.min(100,p.shield/cap*100)+'%';
 if(lastHp!==p.hp||lastMax!==p.max){
  hpTrail.classList.toggle('draining',hurt);hpTrail.style.width=life;
  $('hp').style.width=life;$('life').textContent=Math.ceil(p.hp)+'/'+p.max;
 }
 if(lastShield!==p.shield||lastMax!==p.max){
  const amount=Math.round(p.shield),extra=amount-cap;
  clearTimeout(shieldTimer);
  if(broken)shieldTimer=setTimeout(()=>ward.hidden=true,565);
  else ward.hidden=!p.shield;
  shieldTrail.classList.toggle('draining',p.shield<lastShield);shieldTrail.style.width=shield;
  ward.classList.toggle('full',cap>0&&p.shield>=cap);
  ward.classList.toggle('overshield',extra>0);
  wardFill.style.width=shield;ward.querySelector('b').textContent=broken?'破盾':'+'+amount;
  ward.setAttribute('aria-label','护盾 '+amount+' / '+cap);
 }
 lastHp=p.hp;lastMax=p.max;lastShield=p.shield;
}
const breakNumbers=new Set([14,21,22,61,62,63,64,67,69,71,72,78]);
let ammoNote,lastChargeStamp='';
const stageCues={
 A1:'踩踏板开闸',A2:'击碎冰瓮破甲',A3:'带黄圈炸敌',A4:'退上北侧高台',A5:'绕紫闸 · 踩绿井',A6:'踩黄阀转喷口',A7:'踩亮两侧闸锁',
 B1:'沿边突进',B2:'躲浮标后 · 自动反弹',B3:'绕柱避牵引',B4:'上绿桥避雷',B5:'红灯回十字桥',B6:'打断侧闩开缺口'
};
function breakCue(notice){
 if(notice.number===28)return '速装 · 连段保留';
 if(notice.number!==0)return '';
 if(notice.label.includes('熔刃'))return '横穿刃背';
 if(notice.label.includes('回咬'))return '闪到头侧';
 if(notice.label.includes('布索'))return '横流可拖网';
 return '';
}
const pauseKey=node('kbd','Esc');
pauseKey.dataset.hintAction='pause';
$('pause').append(pauseKey);
const icons=new Map();
function icon(id){
 if(!icons.has(id))icons.set(id,glyphNode('hud-'+id,'hud-icon-img'));
 return icons.get(id);
}
let dashFill,specialChip;
const cooldownProgress=(remaining,duration)=>remaining>0?Math.max(0,1-remaining/duration)*100:null;
const cooldownTicks=seconds=>seconds>0?Math.max(1,Math.ceil(seconds*10-1e-8)):0;
const fmtCd=seconds=>seconds>0?(cooldownTicks(seconds)/10).toFixed(1)+'s':'';
function showDrain(tide,before){
 const gauge=$('ult').parentElement;
 const spent=before-tide,lossPct=Math.floor(before)-Math.floor(tide);
 drainGhost?.remove();
 drainLabel?.remove();
 if(spent<=0)return;
 const loss=drainLabel=node('output',lossPct?'−'+lossPct+'%':'↓<1%','tide-drain-value');
 $('flux').append(loss);
 const ghost=drainGhost=node('em','','tide-drain-ghost');
 ghost.style.left='min('+tide+'%, 100% - 3px)';
 ghost.style.width=spent+'%';
 gauge.append(ghost);
 setTimeout(()=>{ghost.remove();loss.remove()},450);
}
function tideChange(p){
 const pending=p.pending?.kind==='charge';
 if(p.ult<prevTide){
  if(pending)beforeCharge=prevTide;
  showDrain(p.ult,prevTide);
 }
 if(beforeCharge!=null&&!pending){
  if(p.ult!==prevTide)showDrain(p.ult,beforeCharge);
  beforeCharge=null;
 }
 prevTide=p.ult;
}
function ensureAmmoNote(){
 if(ammoNote)return;
 const dock=document.querySelector('.action-dock');
 if(!dock)return;
 ammoNote=node('small','','ammo-note');
 ammoNote.hidden=true;
 dock.append(ammoNote);
}
function guide(r,clashHot){
 const chargeCost=r.fight?0:D.combat.chargeCost;
 const p=r.p,armed=p.ult>=chargeCost,step=$('beat'),el=$('cue');
 ensureAmmoNote();
 const gate=r.sluice&&r.room===1;
 step.hidden=!gate||$('curtain').dataset.tone!=='stage';
 const {stage,total}=progress(r),row=current(r);
 const stampWave=stage+'/'+total;
 if(gate&&step.dataset.wave!==stampWave){
  step.dataset.wave=stampWave;
  const active=Math.max(0,stage-1);
  step.querySelector('b').textContent='第 '+String(active+1).padStart(2,'0')+'/'+String(total).padStart(2,'0')+' 阶';
  const rail=step.querySelector('span');
  rail.replaceChildren(...Array.from({length:total},(_,index)=>node('i','',index<active?'done':index===active?'now':'pending')));
  if($('curtain').dataset.tone==='stage')rail.children[active].classList.add('stage-pulse');
 }
 const state=r.fight,ready=!!p.drawReady,full=ready&&(!state||state.hold>=Extended.chargeFullFrames);
 const charging=armed&&p.holdTime>0;
 const percent=full?100:charging?(state?state.hold/Extended.chargeFullFrames:p.holdTime/D.combat.chargeTime)*100:0;
 const chargeStage=full?'full':ready?'ready':charging?'charging':'idle';
 const chargeMode=!armed&&p.holdTime>0&&!ready?'short':chargeStage;
 const attackKey=key('attack');
 const attackInput=usingPad()?'A':document.body.dataset.device==='keyboard'&&attackKey&&attackKey!=='J'?attackKey:'';
 const danger=gate&&!clashHot&&!p.execute?threatCue(r,key):null;
 const urgent=clashHot||!!p.execute||!!danger;
 const stamp=[urgent,attackInput,chargeMode,armed,chargeCost,r.weapon,percent,state?.ammo,state?.reload].join();
 if(stamp!==lastChargeStamp){
  lastChargeStamp=stamp;
  const threshold=state?chargeReleaseRatio*100+'%':'100%';
  const flux=$('flux');
  flux.dataset.charge=chargeMode;
  flux.dataset.chargeFree=state?'1':'0';
  flux.style.setProperty('--charge-fill',percent+'%');
  flux.style.setProperty('--charge-threshold',threshold);
  flux.style.setProperty('--tide-cost',chargeCost+'%');
  if(ammoNote){
   ammoNote.hidden=!state||r.weapon!==1||(r.practice&&!r.trial);
   if(!ammoNote.hidden)ammoNote.textContent=!urgent&&isPerfectReload(state.reload)?(attackInput||'左键')+' 速装':state.reload?'装填中':'弩矢 '+state.ammo+'/6';
  }
 }
 const trap=gate&&r.props.some(v=>!v.latch&&v.hp>0&&r.enemies.some(o=>o.shell&&Math.hypot(v.x-o.x,v.y-o.y)<254+o.r));
 const hero=r.enemies.find(o=>o.crown);
 const cable=gate&&r.hazards.find(v=>v.cable&&!v.done),works=gate&&(!row||['A1','B7'].includes(row.id))&&r.works;
 const crossing=works?.side&&!works.claimed&&works.age<3.88;
 const discharge=works?.age>=6.2&&Math.abs(p.y)<194&&Math.abs(Math.abs(p.x)-324)<177&&r.enemies.some(o=>o.spawn<=.23&&!o.dead);
 const shrinking=r.levelState?.phase===2&&r.levelState.phaseTicks>Math.ceil(Extended.boss.inner*60);
 const edge=shrinking&&bounds(r.levelState);
 const atEdge=edge&&(edge.x-Math.abs(p.x)<p.r+36||edge.y-Math.abs(p.y)<p.r+36);
 const notice=state?.notice;
 const activeNotice=notice?.until>state?.frame;
 const technique=activeNotice&&breakCue(notice);
 const broken=row?.id==='B7'&&hero&&!hero.shell&&(hero.open>1.04||
   state?.broken?.id===hero.id&&state.frame-state.broken.frame<72);
 const focused=p.reprise>0||state?.push||broken||r.time<focusUntil||
   r.breakFlash>0||r.parryFlash>0||activeNotice&&breakNumbers.has(notice.number);
 const bridge=row?.id==='B4';
 const breakTarget=row?.id==='B2'&&r.enemies.some(enemy=>enemy.sluice&&!enemy.dead&&!enemy.bound&&
   !(enemy.ward>0)&&enemy.pattern==='lamp'&&enemy.wind>0);
 const cue=clashHot||p.execute||r.rogue&&r.rogue.phase!=='fight'?null:
   r.levelState?.transition&&row?.id==='A7'?['gold','下潜裁决池']:
   danger?danger:
   bridge||breakTarget?null:
   cable&&!cable.fixed?['gold','带黄圈炸敌']:
   crossing?['',works.side===1?'← 向左接流':'向右接流 →']:
   discharge?['',stageCues.A1]:
   gate&&p.hp<=p.max*.35&&r.heals?null:
   row?.id==='B2'?['',stageCues.B2]:
   row?.id==='A6'?(r.levelState.mechanism?.axis||r.levelState.mechanism?.contact?null:['',stageCues.A6,key('move')]):
   row?.id==='A4'||row?.id==='A7'&&r.levelState.mechanism?.lock===3?null:
   focused?null:
   row?.id==='B7'?(atEdge?['red boss-warn','离开红边',key('move')]:null):
   technique?['gold',technique]:
   trap&&r.wave>1?['','击碎冰瓮破甲']:
   row?['',stageCues[row.id]]:
   gate&&r.wave<=1?['',stageCues.A1]:
   gate&&r.wave===2&&p.drawReady?['','松手破甲']:
   gate&&hero&&hero.spawn>0?['','击碎护甲']:null;
 // Keep instructions brief. A live threat always wins over a room reminder.
 const roomHint=cue&&!cue[0]&&row&&cue[1]===stageCues[row.id];
 const show=!!cue&&step.hidden&&(!roomHint||r.levelState?.ticks<=180);
 el.hidden=!show;
 const id=cue?.join()||'';
 if(id!==lastCue){
  lastCue=id;
  if(cue){
   el.className=cue[0];
   const message=el.querySelector('span');
   message.textContent=cue[1];
   if(cue[2])message.prepend(node('kbd',cue[2]));
  }
 }
}
function actionChip(id,name,metric,cls,progress=null,baseCooldown=''){
 const label=key(id),valueText=metric||baseCooldown;
 const current=$('actions').querySelector('[data-action="'+id+'"]');
 if(current&&current.className===cls&&current.firstChild.textContent===label&&current.querySelector('em').textContent===name&&!!current.querySelector('b')===!!valueText){
  const value=current.querySelector('b'),fill=current.querySelector('i');
  if(value&&value.textContent!==valueText)value.textContent=valueText;
  if(fill&&progress!=null)fill.style.width=Math.max(0,Math.min(100,progress))+'%';
  if(id==='dash')dashFill=fill;
  return current;
 }
 const chip=node('span','',cls);
 chip.dataset.action=id;
 const title=node('em',name,'act-name');
 chip.append(node('kbd',label,label?.length>2?'long-key':''));
 chip.append(icon(id),title);
 if(valueText){
  const value=node('b',valueText,cls.includes('cool')||cls.includes('special-hot')?'act-cd':'act-val');
  value.hidden=!metric;
  chip.append(value);
 }
 if(progress!=null){
  const fill=node('i','','act-cd-fill'+(cls.includes('ult-chip')?' ult-fill':''));
  if(id==='dash')dashFill=fill;
  fill.style.width=Math.max(0,Math.min(100,progress))+'%';
  chip.append(fill);
 }
 return chip;
}
function hud(){
 const s=S(),r=s.run||s.court;
 const pauseLabel=usingPad()?'Start':'Esc';
 if(pauseKey.textContent!==pauseLabel){
  pauseKey.textContent=pauseLabel;
  $('pause').title='暂停 · '+pauseLabel;
  $('pause').setAttribute('aria-label',$('pause').title);
 }
 const skip=$('skip');
 skip.hidden=s.cinematic==null;
 if(!skip.hidden){
  const pad=usingPad();
  skip.querySelector('span').textContent=pad?'跳过过场':'点击跳过';
  skip.querySelector('kbd').textContent=pad?'B':'Esc';
  skip.lastElementChild.textContent=pad?'A':'空格';
  skip.title=pad?'按 A、B、Back 或 Start 跳过过场':'点击画面或按空格、Enter、Esc 跳过过场';
  skip.setAttribute('aria-label',skip.title);
 }
 $('toast').hidden=!!r?.execution||s.cinematic!=null||r?.status==='dead';
 if(!inGame()||!r)return;
 $('hud').hidden=hidden()||s.cinematic!=null||s.mode==='finale'||!!r.execution;
 if($('hud').hidden&&r.status!=='dead')return;
 if(lastActor!==r.p){
  delete $('beat').dataset.wave;
  clearTimeout(panelTimer);clearTimeout(shieldTimer);
  panel.classList.remove('is-hurt','is-shield-break');lastHp=lastMax=lastShield=healChip=null;
  $('actions').replaceChildren();hideBanner();
  lastActor=r.p;previous='';lastChargeStamp='';
  prevTide=r.p.ult;beforeCharge=null;drainGhost?.remove();drainLabel?.remove();focusUntil=0;
 }
 if(r.status==='dead'){
  if(banner.hidden){
   vitality(r,s.settings);
   const fatal=r.fatalCause;
   cause.textContent=fatal?'致命伤 · '+fatal.label+'  (−'+fatal.amount+')':'';
   $('hud').classList.add('is-fallen');banner.hidden=false;
  }
  return;
 }
 const p=r.p,voyage=route();voyage?.hud(r);
 const boss=r.enemies.find(o=>o.crown)||r.rogue&&(r.enemies.find(o=>o.warden)||r.enemies.find(o=>o.champion));
 tideChange(p);
 const incoming=clashTarget(r,Strike.parry);
 const clashHot=p.clash>0||!!incoming;
 // Use the target keycap for an actual marked enemy. Preserve the HUD
 // fallback when the current renderer has no matching world-space target.
 const marked=!!(incoming?.o.sluice&&!incoming.o.ward||!clashHot&&p.execute&&r.enemies.some(o=>
   o.id===p.execute&&o.sluice&&!o.dead&&!o.bound&&!o.ward));
 guide(r,clashHot);
 const counter=clashHot?'迎击!':p.execute?'无敌处决!':p.reprise>0?'追击!':r.fight?.push?'格推!':'';
 const specPct=cooldownProgress(p.cd,p.cdMax),dashPct=cooldownProgress(p.dash,p.dashMax);
 const charging=$('flux').dataset.charge!=='idle';
 const toast=!!$('toast').textContent&&!$('toast').hidden;
 const stamp=[marked,usingPad(),$('cue').hidden,$('beat').hidden,ward.hidden,charging,toast,r.weapon,r.room,p.hp,p.max,p.shield,Math.floor(p.ult),cooldownTicks(p.cd),cooldownTicks(p.dash),boss?.hp,boss?.shell,boss?.phase,Math.ceil(boss?.ward*10),r.heals,r.objective,r.status,counter,s.settings.shake,s.settings.flashes].join('|');
 if(stamp===previous){
  if(dashFill)dashFill.style.width=dashPct+'%';
  if(specPct!=null&&!counter)specialChip.style.setProperty('--cd-progress',specPct+'%');
  return;
 }
 previous=stamp;
 vitality(r,s.settings);
 const ultPct=Math.max(0,Math.min(100,Math.floor(p.ult)));
 $('ult').style.width=ultPct+'%';
 $('flux').classList.toggle('ready',ultPct>=100);
 fluxVal.textContent=ultPct+'%';
 const ultKey=$('flux').querySelector('strong');
 ultKey.textContent=key('ult');
 ultKey.setAttribute('aria-label',D.weapons[r.weapon].ult+' · '+key('ult'));
 $('boss').hidden=!boss;
 if(boss){
  const plate=boss.crown?null:voyage.plate(boss),phase=plate?plate.phase:boss.phase;
  $('boss').dataset.phase=phase===2?'2':'1';
  $('boss').classList.toggle('is-champion',!!boss.champion);
  const bossTitle=plate?plate.name:'炽翼裁决者'+(phase===2?' Ⅱ':'');
  const bossTag=boss.ward>0?'无敌 '+(Math.ceil(boss.ward*10)/10).toFixed(1)+'s':boss.shell?'护甲 '+boss.shell+'/'+boss.shellMax:'已破甲';
  const extraNote=boss.bound&&bossTag!==r.objective?r.objective:'';
  const plaque=$('boss').querySelector('span');
  plaque.replaceChildren(node('b',bossTitle,'boss-name'));
  if(bossTag)plaque.append(node('em',bossTag,'boss-badge'));
  if(extraNote)plaque.setAttribute('aria-label',bossTitle+' '+bossTag+' '+extraNote);
  else plaque.removeAttribute('aria-label');
  for(const bar of $('boss').querySelectorAll('.meter>*'))bar.style.width=boss.hp/boss.max*100+'%';
  const defense=$('boss').querySelector('.boss-defense')||node('div','','boss-defense');
  defense.hidden=!boss.ward&&!boss.shellMax;
  defense.dataset.ward=String(boss.ward>0);
  defense.dataset.broken=String(!boss.ward&&!boss.shell&&!!boss.shellMax);
  if(boss.ward>0){
   const fill=node('i');
   fill.style.width=Math.min(100,boss.ward*60/Extended.boss.armFrames*100)+'%';
   defense.replaceChildren(fill);
  }else if(boss.shellMax){
   defense.replaceChildren(...Array.from({length:boss.shellMax},(_,index)=>node('i','',index<boss.shell?'intact':'broken')));
  }
  if(!defense.isConnected)$('boss').append(defense);
 }
 const skill=specialName(r.weapon);
 const specClass=counter?'charged special-hot':p.cd?'cool cooling':'ready';
 const specCd=fmtCd(p.cd);
 dashFill=null;
 const actions=$('actions');
 specialChip=actionChip('special',counter||skill,counter?'':specCd,'special-chip '+specClass,null,specCd);
 specialChip.style.setProperty('--cd-progress',(specPct??100)+'%');
 const chips=[
  actionChip('dash',p.dash?'':'闪避',fmtCd(p.dash),p.dash?'cool':'ready',dashPct),
  specialChip
 ];
 chips.forEach((chip,index)=>{
  const existing=actions.children[index];
  if(existing!==chip)existing?existing.replaceWith(chip):actions.append(chip);
 });
 if(!r.practice){
  const label=key('heal');
  if(!healChip||healChip.dataset.count!==String(r.heals)||healChip.firstChild.textContent!==label){
   healChip?.remove();healChip=actionChip('heal','药剂','× '+r.heals,r.heals?'ready':'cool');
   healChip.dataset.count=r.heals;actions.append(healChip);
  }
  healChip.classList.toggle('heal-urgent',r.status==='play'&&p.hp>0&&p.hp<=p.max*.35&&r.heals>0);
  healChip.hidden=p.hp>p.max*.35||!r.heals;
 }
 // Permanently reserve life, tide and pause. Pick the most actionable
 // remaining signals when shield, advice and cooldowns coincide.
 const healing=healChip&&!healChip.hidden;
 const slots=3-Number(!ward.hidden)-Number(!$('cue').hidden||!$('beat').hidden||toast)-Number(charging);
 specialChip.hidden=marked||slots<1||!(counter||p.cd)||(!counter&&healing&&slots<2);
 if(healing&&(slots<1||!marked&&counter&&slots<2))healChip.hidden=true;
 chips[0].hidden=!p.dash||slots<=Number(!specialChip.hidden)+Number(!!healChip&&!healChip.hidden);

}
let lastActor;
C.on('gameplayEvents',({events,run})=>{
 if(!run||run!==S().run)return;
 for(const e of events){
  if(e.type==='shellBreak'&&run.levelState?.id==='B7'&&run.enemies.some(enemy=>enemy.crown&&enemy.id===e.id))focusUntil=Math.max(focusUntil,run.time+1.2);
  if(e.type==='clash'||e.type==='reprise')focusUntil=Math.max(focusUntil,run.time+.58);
 }
});
return {hud,reset:()=>{previous=''}}
};
