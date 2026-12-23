import { GodtideHud } from './review-hud.js';
import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';
import { describeBond, GodtideRewards } from './review-rewards.js';
import { createLeaderboard,localBoard } from './leaderboard.js';
import { bindButton,connectMenu,toggleFullscreen } from '@gt/menu';
import labels from '../../../05-media/17-Localization/data/host.json' with {type:'json'};
import { progress } from '../../../03-world/08-Level/src/progress.js';
import { hintFor } from '../../21-Interaction/src/bindings.js';
export function mountInterface(){
const C=window.GodtideCore,D=C.SSOT,S=C.getState,$=id=>document.getElementById(id);
window.GodtideOptions={...(window.GodtideOptions||{}),filmVolume:S().settings?.filmVol??S().settings?.sfxVol??S().settings?.sfx??.79};
let listening='',returnToGear=false,starting=false;
const competition=createLeaderboard(),account=competition.state;
const points=value=>Number(value||0).toLocaleString('en-US');
const stack=[];
const usingPad=()=>document.body.dataset.inputMode==='gamepad';
const hudKey=id=>usingPad()?hintFor(id,'gamepad'):key(id);
const specialName=index=>D.weapons[index].special;
const key=id=>C.Features.input?C.getBindingLabel(id):'';
let menu='loading',weapon=0,timer,hideHud=false,outsidePointer=null;
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
function refreshHints(){
 if(!C.Features.input)return;
 const mode=document.body.dataset.inputMode||'kbm',settings=S().settings;
 const label=action=>hintFor(action,mode,settings);
 const pad=usingPad();
 const root=menu==='cover'?$('cover'):$('overlay');
 const annotate=(element,action,name)=>{
  if(!element)return;
  const hint=label(action);
  element.dataset.hintAction=action;
  element.dataset.hintKey=hint;
  element.title=name+' · '+hint;
  element.setAttribute('aria-label',element.title);
 };
 const capFor=(element,action)=>{
  let cap=element.querySelector('kbd');
  if(!cap){
   cap=node('kbd','','input-hint');
   cap.setAttribute('aria-hidden','true');
   element.append(cap);
  }
  cap.dataset.hintAction=action;
  cap.textContent=label(action);
  return cap;
 };
 if(menu==='cover'){
  const launch=$('start');
  annotate(launch,'start',launch.firstChild?.textContent||labels.start);
  const launchKey=capFor(launch,'start');
  launchKey.hidden=!pad;
  launchKey.style.marginInlineStart='.65em';
  launchKey.style.fontSize='.62em';
  for(const item of $('arms').children){
   const index=Number(item.dataset.weapon);
   const selected=item.getAttribute('aria-pressed')==='true';
   const hint=pad?(selected?'A':index===(weapon+1)%3?'RB':'LB'):String(index+1);
   item.dataset.hintKey=hint;
   item.title=D.weapons[index].name+' · '+WEAPON_ROLES[index]+' · '+hint;
   item.setAttribute('aria-label',item.title);
   const cap=capFor(item,pad?(selected?'confirm':index===(weapon+1)%3?'next':'prev'):'pick'+(index+1));
   cap.hidden=item.disabled||!pad;
   cap.style.position='absolute';cap.style.inset='.45em .55em auto auto';
  }
 }
 if(menu==='choices'){
  const confirm=$('reward-confirm');
  if(confirm){
   confirm.querySelector('kbd').dataset.hintAction='confirm';
   confirm.title='再按 '+label('confirm')+' 或再次点击此卡确认';
  }
  const refresh=root.querySelector('.btn-reroll kbd'),exit=root.querySelector('.btn-exit-muted kbd');
  if(refresh)refresh.dataset.hintAction='reroll';
  if(exit){
   exit.dataset.hintAction='back';
   exit.parentElement.title=label('confirm')+' 暂离，'+label('back')+' 取消';
  }
  root.querySelectorAll('.pick-keycap,.tier em').forEach((cap,index)=>cap.dataset.hintAction='pick'+(index+1));
 }
 for(const cap of root.querySelectorAll('[data-hint-action]:not(button)')){
  const action=cap.dataset.hintAction;
  const value=cap.closest('#reward-confirm')&&!pad?'Enter / A':label(action);
  if(!value)continue;
  if(cap.textContent!==value)cap.textContent=value;
  cap.dataset.hintKey=label(action);
  cap.setAttribute('aria-label',label(action));
 }
 const tabHint=root.querySelector('.codex-tab-hint');
 if(tabHint)tabHint.textContent=(pad?'LB / RB':'Q / E')+' 切换分类 · '+label('back')+' 返回';
 if(menu==='manual'){
  const attack=pad?'A':'左键 / '+key('attack'),special=pad?'B':'右键 / '+key('special');
  $('subtitle').textContent=pad?'左杆移动，右杆瞄准，松开右杆保持朝向':'鼠标指定方向，可在设置中开关辅助瞄准';
  const rows=[
   (pad?'左杆 / 十字键':key('move'))+'　移动　　　'+label('dash')+'　闪避　　　'+label('heal')+'　用药',
   attack+'　普攻　　　'+special+'　特技　　　'+label('ult')+'　终极',
   '按住 '+attack+' 蓄力，越过刻线就能松手破甲。蓄满可打出强化招式。',
   '金光时按 '+special+' 迎击，再按一次追击。完美闪避后也可追击。',
   '穿星每次重击都要松手。装填进入金区，再按 '+attack+' 速装。',
   '靠近击碎潮瓮可获得 12 点护盾，并冻结附近敌人、破甲。',
   '通过泄洪潮峰和分洪闸脊时，恢复已损生命的 '+Math.round(100*Extended.resonance.relief)+'%。',
   '炽翼裁决者破甲且生命不超过 '+Math.round(D.combat.execute*100)+'% 时，靠近按 '+special+' 处决。',
   '巨剑在闪避结束后 0.2 秒内接普攻，可打出冲刺斩。',
   '避开红区和白边红弹。首领连敲两次钟，先入绿心，再离开圆心。',
   (pad?'方向键 / 左杆':'1 / 2 / 3')+'　选择祝福或锻纹　　　'+label('reroll')+'　刷新',
   pad?'Start　暂停　　　A / B　跳过过场':'Esc　暂停　　Tab　显隐战斗信息　　点击画面或按空格、Enter、Esc 跳过过场'
  ];
  const list=root.querySelector('.info');
  rows.forEach((text,index)=>{
   const row=list.children[index];
   if(row)row.textContent=text;
   else list.append(node('div',text));
  });
 }
 if(menu==='remap')$('subtitle').textContent='选择一个动作，再按新键。已占用的键会互换。'+label('back')+' 取消。';
 if(!['game','cover','loading'].includes(menu)){
  for(const item of root.querySelectorAll('.btn-back,.rank-close')){
   if(menu==='pause'&&S().run)continue;
   const caption=item.matches('.rank-close')?'关闭排行榜':item.firstChild?.textContent||'返回';
   annotate(item,'back',caption);
   if(menu!=='result'&&item.matches('.btn-back')){
    const cap=capFor(item,'back');
    cap.style.marginInlineStart='.45em';
    cap.style.fontSize='.84em';
   }
  }
 }
}
function button(parent,text,fn,cls=''){
 const b=node('button',text,cls);
 if(C.Features.input)bindButton(b,fn);else b.disabled=true;parent.append(b);return b
}
const WEAPON_ROLES=['近战横扫','远程穿透','聚怪牵引'];
const talentsInfo=[
 ['#ff685d','生命'],['#ff853b','伤害'],['#ffca39','暴击'],['#5df4e4','闪避冷却'],
 ['#68c9ff','特技冷却'],['#c194ff','刷新'],['#5bf7a0','药剂'],['#ffe383','濒死回血']
];
function artwork(path,cls=''){
 const image=node('img','',cls);
 image.alt='';image.decoding='async';image.src='assets/'+path+'.png';
 return image;
}
const uiIcon=id=>artwork('icons/ui-'+id,'ui-icon');
const talentIcon=index=>artwork('icons/talent-'+index,'ui-icon talent-icon');
const schoolIcon=index=>artwork('ink/sigil'+index,'school-icon');
const curtain=$('curtain'),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function pulseCurtain(tone){
 if(reducedMotion.matches)return;
 if(curtain.dataset.tone===tone){
  for(const animation of curtain.getAnimations({subtree:true}))animation.currentTime=0;
 }
 curtain.dataset.tone=tone;
}
function clearCurtain(event){
 const tone=curtain.dataset.tone;
 if(tone&&event.animationName===(tone==='stage'?'stage-fade':'tide-fade'))delete curtain.dataset.tone;
}
curtain.addEventListener('animationend',clearCurtain);
curtain.addEventListener('animationcancel',clearCurtain);
let codexTab=0;
const controls=()=>[...document.querySelectorAll('#cover:not([hidden]) button,#overlay:not([hidden]) :is(button,input,[role=slider])')];
function remember(){
 const active=document.activeElement;
 const scroll=$('content').querySelector('.scroll');
 return {menu,index:controls().indexOf(active),id:active.id,offset:scroll?.scrollTop||0};
}
function restore(position){
 const scroll=$('content').querySelector('.scroll');
 if(scroll)scroll.scrollTop=position.offset;
 const list=controls(),index=Math.max(0,position.index);
 const next=(position.id&&$(position.id))||list[index];
 const available=next&&!next.disabled?next:[...list.slice(index),...list.slice(0,index)].find(item=>!item.disabled);
 available?.focus({preventScroll:true});
 available?.scrollIntoView({block:'nearest'});
}
function open(panel){
 return ()=>{stack.push(remember());panel()};
}
function refresh(panel){
 const position=remember();
 panel();restore(position);
}
function back(){
 if(account.required&&account.mode!=='online')return;
 if(menu==='nickname'&&account.mode==='nickname')return;
 listening='';
 const last=stack.pop();
 if(!last)return S().run||S().court?pauseMenu():cover();
 const routes={cover,talents,pause:pauseMenu,settings,manual,gear,leaderboard,result:sync};
 routes[last.menu]();restore(last);
}
function notify(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',1850)}
function show(name,title='',sub=''){
 outsidePointer=null;
 if(menu==='leaderboard')rankResize.disconnect();
 if(name==='cover'||name==='game')stack.length=0;
 if(name==='choices'||name==='result')delete curtain.dataset.tone;
 delete $('overlay').dataset.outcome;
 $('overlay').dataset.menu=name;
 menu=name;
 $('overlay').hidden=['cover','game'].includes(name);
 $('cover').hidden=name!=='cover';
 $('hud').hidden=name!=='game'||hideHud;
 $('headline').textContent=title;$('subtitle').textContent=sub;
 $('buttons').className='';$('content').className='';
 $('buttons').replaceChildren();$('content').replaceChildren();
 $('toast').textContent='';
 document.activeElement?.blur();
 resetHud();
 queueMicrotask(()=>{
  if(menu===name)refreshHints();
  if(menu!==name||document.activeElement!==document.body||$('overlay').hidden)return;
  const first=$('overlay').querySelector('.primary:not(:disabled),.pick:not(:disabled),[role="tab"][aria-selected="true"]:not(:disabled)');
  (first||controls().find(item=>!item.disabled))?.focus({preventScroll:true});
 })
}
const action=(label,fn,variant=false)=>{
 const cls=variant===true||variant==='primary'?'primary':variant==='back'?'btn-back':variant==='danger'?'btn-danger':typeof variant==='string'?variant:'';
 return button($('buttons'),label,fn,cls);
};
function shortcut(id,label,panel,icon=uiIcon(id)){
 const link=action(label,open(panel),'shortcut');
 link.id=id;
 link.prepend(icon);
 return link;
}
function extras(){
 const links=node('span','','shortcuts');
 links.setAttribute('role','navigation');
 links.append(shortcut('training','试刀场',training),shortcut('codex','战绩与图鉴',codex));
 $('buttons').append(links);
}
function arm(i){
 return artwork('ink/arm-cg-'+i,'arm')
}
function selectWeapon(index){
 if(starting||S().savedRun||!C.setPreferredWeapon(index))return;
 weapon=index;
 for(const item of $('arms').children)item.setAttribute('aria-pressed',String(Number(item.dataset.weapon)===index));
 $('cover').dataset.activeWeapon=String(weapon);
 refreshHints();
}
function cover(){
 show('cover');
 const s=S();weapon=s.savedRun?.weapon??s.meta.weapon;
 $('arms').replaceChildren();
 D.weapons.forEach((w,i)=>{
  const b=button($('arms'),'',()=>selectWeapon(i));
  b.disabled=s.hasSave;
  b.dataset.weapon=String(i);
  const role=WEAPON_ROLES[i]||w.type;
  b.title=w.name+' · '+w.type+' · '+role;b.setAttribute('aria-label',(i+1)+' '+w.name+' · '+w.type+' · '+role);
  b.setAttribute('aria-pressed',String(weapon===i));
  const caption=node('span',w.name,'arm-role');
  caption.append(node('small',role));
  b.append(arm(i),caption)
 });
 $('cover').dataset.activeWeapon=String(weapon);
 $('start').textContent=s.hasSave?labels.resume:labels.start;
 $('start').disabled=account.mode==='loading';
 rankCard();
}
function rivalry(player,local){
 const goal=node('span','','chase');
 const rival=player.next_rival;
 if(player.rank===1)goal.append(local?'已达最高目标':'全服榜首 · 守擂中');
 else if(local&&!player.rank)goal.append('冲 ',node('b',points(rival.best_score)),' 分首登榜单');
 else if(!rival)goal.append('打完首局冲击全服榜');
 else{
  const rank='#'+(rival.rank??player.rank-1);
  const target=local?rival.nickname:rank+' '+rival.nickname;
  if(rival.gap)goal.append('距 '+target+' 仅差 ',node('b',points(rival.gap)),' 分');
  else goal.append('与 '+target+' 同分，再得 ',node('b','1'),' 分超越');
 }
 return goal;
}
function rankCard(){
 const card=$('rankCard'),mode=account.mode;
 const badge=card.querySelector('.rank-badge'),local=mode==='local';
 const player=local?localBoard(S().meta).self:account.user;
 const label=local?'本地榜':mode==='online'?'全服榜':'排行榜';
 card.dataset.mode=mode;
 card.disabled=mode==='loading';
 card.querySelector('.rank-link span').textContent=label;
 badge.hidden=!player?.rank;
 badge.dataset.rank=player?.rank||'';
 badge.textContent=badge.hidden?'':'#'+player.rank;
 const hint=mode==='guest'?'网易 OpenID 登录':player?.rank?'我的排名 '+badge.textContent:'';
 card.setAttribute('aria-label',hint?label+' · '+hint:label);
}
function login(){
 show('login','登录网易账号','记录最高分，冲击全服榜');
 const primary=button($('content'),'使用网易 OpenID 登录',competition.login,'primary');
 primary.id='openid';
 const backup=action('备用 LENS OIDC 登录',async()=>{
  backup.disabled=true;
  backup.textContent='等待授权…';
  try{
   await competition.oidc(()=>backup.isConnected);
   if(backup.isConnected)accountReady();
  }catch(error){
   if(backup.isConnected){
    backup.disabled=false;backup.textContent='备用 LENS OIDC 登录';
    $('subtitle').textContent=error.message;
   }
  }
 },'quiet');
 backup.id='oidc';
 action('返回',back,'back');
}
function nickname(){
 const create=account.mode==='nickname';
 show('nickname',create?'创建竞技昵称':'修改竞技昵称','这个名字将出现在全服排行榜');
 const input=node('input'),line=node('div','','nickname-line');
 input.type='text';input.id='nickname';input.maxLength=12;input.autocomplete='off';
 input.placeholder='输入 2–12 字昵称';input.value=account.user.nickname||'';
 input.setAttribute('aria-label','竞技昵称');input.setAttribute('aria-describedby','nicknameHint');
 const count=node('b','','nickname-count'),hint=node('p');
 hint.id='nicknameHint';hint.setAttribute('role','status');
 line.append(input,count);
 const randomize=create&&button(line,'随机',()=>{
  const pick=words=>words[Math.floor(Math.random()*words.length)];
  const prefix=pick(['断闸','静水','凛潮','熔铁','黑砂','霜刃','逐浪','赤锈']);
  const suffix=pick(['行者','猎手','破阵','先锋','铁卫','游骑','斥候','重锤'].filter(word=>prefix+word!==input.value));
  input.value=prefix+suffix;
  validate();
  input.focus();
 },'quiet');
 if(randomize)randomize.setAttribute('aria-label','随机生成竞技昵称');
 $('content').append(line,hint);
 const confirm=action(create?'确认建号，开始冲榜':'保存昵称',async()=>{
  input.disabled=confirm.disabled=true;
  if(randomize)randomize.disabled=true;
  try{
   await competition.rename(input.value.trim());
   if(input.isConnected)create?accountReady():back();
   else if(menu==='cover')rankCard();
  }catch(error){
   if(!input.isConnected)return;
   if(account.mode==='guest')return login();
   input.disabled=confirm.disabled=false;
   if(randomize)randomize.disabled=false;
   hint.textContent=error.status===409?'该昵称已被占用，换一个吧':'保存失败，请重试';
   input.setAttribute('aria-invalid','true');
   input.focus();
  }
 },true);
 confirm.id='saveNickname';
 if(!create)action('返回',back,'back');
 function validate(){
  const name=input.value.trim(),valid=/^[一-鿿㐀-䶿A-Za-z0-9_·-]{2,12}$/.test(name);
  count.textContent=name.length+' / 12';
  input.setAttribute('aria-invalid',String(!!name&&!valid));
  hint.textContent='2–12 字，可用汉字、字母、数字和符号（_ - ·）';
  confirm.disabled=!valid;
 }
 input.addEventListener('input',validate);
 validate();input.focus();
}
function accountReady(){
 if(account.required&&account.mode!=='online')return;
 if(S().run)C.saveAndReturnHome();
 cover();
 if(account.mode==='nickname')open(nickname)();
}
function gated(){
 if(account.required&&account.mode!=='online')return true;
 if(account.mode==='loading'||starting)return true;
 if(account.mode==='guest'){open(login)();return true}
 if(account.mode==='nickname'){open(nickname)();return true}
 return false;
}
function openBoard(){if(!gated())open(leaderboard)()}
function rankWeapon(index,compact=false){
 const name=D.weapons[index]?.name||'—';
 const equipment=node('span',compact?'':name,'rank-arm');
 if(compact)equipment.title=name;
 if(D.weapons[index])equipment.prepend(arm(index));
 return equipment;
}
function updateRankScroll(list){
 const remaining=list.scrollHeight-list.clientHeight;
 list.classList.toggle('scrollable',remaining>1);
 list.classList.toggle('has-more',remaining-list.scrollTop>1);
 if(remaining<=1)return;
 list.style.setProperty('--thumb-height',100*list.clientHeight/list.scrollHeight+'%');
 list.style.setProperty('--thumb-position',100*list.scrollTop/remaining+'%');
}
const rankResize=new ResizeObserver(entries=>entries.forEach(entry=>updateRankScroll(entry.target)));
function leaderboard(){
 const local=account.mode==='local';
 show('leaderboard',local?'本地挑战榜':'全服排行榜');
 const toolbar=node('span','','rank-toolbar'),player=local?localBoard(S().meta).self:account.user;
 $('subtitle').append(toolbar);
 if(!local){
  const profile=node('span','','rank-account');
  toolbar.append(profile);
  profile.append(node('strong',player.nickname));
  button(profile,'改昵称',open(nickname),'quiet').id='rename';
 }else if(account.enabled){
  button(toolbar,'重新连接',async()=>{
   await competition.connect();
   if(account.mode!=='local')accountReady();else notify('暂时无法连接全服榜');
  },'quiet');
 }
 const close=button(toolbar,'×',back,'rank-close');
 close.setAttribute('aria-label','关闭排行榜');
 close.title='关闭排行榜 · Esc';
 const personal=node('section','','personal-best'),info=node('div','','rank-info');
 button(personal,'去冲榜',()=>{
  if(S().run)again();else{cover();start()}
 },'primary');
 personal.prepend(info);
 const columns=node('div','','rank-columns rank-head');
 for(const label of ['排名',local?'本地目标':'昵称','武器','战绩','最高分'])columns.append(node('span',label));
 const list=node('div','','rank-list scroll');
 list.setAttribute('aria-label',local?'本地目标':'全服前 50 名');
 list.addEventListener('scroll',()=>updateRankScroll(list));
 rankResize.observe(list);
 $('content').append(personal,list);
 if(!local){
  const logout=button($('subtitle'),'退出登录',async()=>{
   logout.disabled=true;
   try{await competition.logout();accountReady()}
   catch{logout.disabled=false;notify('退出失败，请重试')}
  },'quiet');
  logout.id='logout';
 }
 $('buttons').append(node('small',local?'按个人最高分与本地目标比较':'全服前 50 名 · 按个人最高分排名'));
 action('返回',back,'back');
 function render(board){
  const self=board?.self||player;
  const best=node('div','','rank-record');
  const score=node('b',points(self.best_score));
  score.title='个人最高分';
  best.append(node('span','我的排名'),node('b',self.rank?'#'+self.rank:'未上榜'),node('span','·'),score);
  best.dataset.rank=self.rank||'';
  const choice=self.weapon??self.best_weapon;
  if(D.weapons[choice])best.append(rankWeapon(choice,true));
  info.replaceChildren(best,rivalry(self,local));
  list.replaceChildren();
  const podium=board?.entries.length>3&&board.entries.slice(0,3).every((entry,index)=>entry.rank===index+1);
  list.classList.toggle('has-podium',podium);
  if(!board?.entries.length){
   list.append(node('p',board?'还没有人上榜，来拿下首位！':'正在读取全服榜…','rank-empty'));
   updateRankScroll(list);
   return;
  }
  const firstRow=board.entries[podium?3:0];
  for(const entry of board.entries){
   if(entry===firstRow)list.append(columns);
   const row=node('div','','rank-row');
   row.dataset.rank=String(entry.rank);
   const name=node('span',entry.nickname,'rank-name');
   if(entry.is_self){row.classList.add('is-self');name.append(node('small','我'))}
   const score=node('b',points(entry.best_score),'rank-points');
   const rival=self.next_rival;
   if(rival&&entry.rank===(rival.rank??self.rank-1)){
    row.dataset.chase=rival.gap?'差 '+points(rival.gap)+' 分':'同分 · 再得 1 分';
    score.append(node('small',(rival.gap?'追赶目标 · ':'')+row.dataset.chase,'chase-target'));
   }
   const equipment=rankWeapon(entry.weapon);
   const result=entry.target?'目标分':entry.cleared?'通关 · '+Math.round(entry.time_sec)+'s':entry.stage?'阶段 '+entry.stage+'/14':'—';
   row.append(node('b',String(entry.rank),'rank-number'),name,equipment,node('span',result),score);
   list.append(row);
  }
  const own=list.querySelector('.is-self');
  if(own){
   const firstPage=own.offsetTop+own.offsetHeight<=list.clientHeight;
   list.scrollTop=firstPage?0:own.offsetTop-(list.clientHeight-columns.offsetHeight-own.offsetHeight)/2;
  }
  updateRankScroll(list);
 }
 render(local?localBoard(S().meta):account.board);
 if(!local)competition.refresh().then(()=>{
  if(list.isConnected)render(account.board);
 }).catch(()=>{
  if(!list.isConnected)return;
  if(!account.board)list.replaceChildren(node('p','榜单暂不可用，请稍后重试','rank-empty'));
  else notify('连接中断，显示上次更新的榜单');
 });
}
async function start(skipIntro=false){
 if(menu!=='cover'||gated())return;
 C.Audio.unlock();document.activeElement?.blur();
 let runToken=null;
 if(account.mode==='online'&&!S().hasSave){
  starting=true;
  $('cover').inert=true;
  $('start').textContent='准备中';
  runToken=await competition.start(weapon);
  starting=false;
  $('cover').inert=false;
  $('start').textContent=labels.start;
  if(menu!=='cover'||gated())return;
 }
 if(S().hasSave)C.resumeSavedRun();else C.startRun(weapon,0,{skipIntro,runToken});
 if(menu==='game'&&S().mode==='play')pulseCurtain(skipIntro?'ember':'tide');
 if(account.mode==='online'&&!C.getRunToken())notify('本局仅记录本地成绩');
}
function home(){
 pulseCurtain('ember');
 C.saveAndReturnHome()
}
function again(){
 const active=S().run;
 C.saveAndReturnHome(true);
 selectWeapon(active.weapon);
 start(true)
}
function buildSummary(run,win){
 const strip=node('section','','result-build');
 const weapon=D.weapons[run.weapon];
 const title=node('h3','本局构筑');
 title.append(node('small',run.cards.length+' 份祝福'));
 const equipment=node('div','','result-arm');
 equipment.append(arm(run.weapon),node('b',weapon.type+' · '+weapon.name));
 const schools=node('div','',win?'result-tags result-schools':'result-tags');
 if(!win)schools.append(node('strong','共鸣'));
 D.builds.forEach((school,index)=>{
  const count=run.sets[index];
  const layers=win?count:school.bonds.findLast(bond=>count>=bond.need)?.need;
  if(!layers)return;
  const tag=node('span',school.name+(win?'×'+layers:' '+layers+' 层'));
  tag.prepend(schoolIcon(index));
  tag.dataset.school=String(index);
  schools.append(tag);
 });
 if(!schools.querySelector('[data-school]'))schools.append(node('small',win?'暂无祝福':'尚未激活'));
 const runes=node('div','','result-tags');
 runes.append(node('strong','锻纹'));
 run.runes.forEach((rank,index)=>{
  if(rank)runes.append(node('span',C.formatRune(run.weapon*3+index,rank).name+' '+rank+' 阶','result-rune'));
 });
 if(runes.children.length===1)runes.append(node('small','尚未铭刻'));
 strip.append(title,equipment,schools,runes);
 return strip;
}
function lootSummary(run){
 const card=node('section','','result-loot');
 const rewards=node('div','','earnings');
 for(const [label,amount] of [['余烬',run.ash],['神核',run.core]]){
  const item=node('span',label);
  item.append(node('b',' +'+amount));
  rewards.append(item);
 }
 card.append(node('h3','局外战利品'),rewards);
 return card;
}
function canAfford(meta,cost){
 return !!cost&&meta.ash>=cost.ash&&meta.core>=cost.core;
}
function scorePanel(run){
 const {finalScore}=run,submission=competition.submit(run);
 const section=node('section','','score-panel');
 section.setAttribute('aria-live','polite');
 function render(result,pending=false){
  const local=!result&&!pending;
  const player=local?localBoard(S().meta).self:account.user;
  const banner=node('div','','score-banner'),score=node('div','','total-score');
  score.append(node('span','本局竞技总分'),node('b',points(result?.score??finalScore.total)));
  const recap=node('div','','score-recap'),badges=node('div','','score-badges');
  const newBest=result?.is_new_best??finalScore.isNewBest;
  if(pending)badges.append(node('strong','正在更新排名…'));
  else{
   if(newBest)badges.append(node('strong','★ 个人新高 NEW BEST!','new-best'));
   const rise=result?.rank_delta>0&&result.prev_rank;
   const rank=player.rank?'#'+player.rank:'未上榜';
   const placement=node('strong',rise?'▲ 排名 #'+result.prev_rank+' → '+rank:(local?'本地榜 ':'全服排名 ')+rank,rise?'rank-change rise':'rank-change');
   if(player.rank&&player.rank<=3)placement.dataset.rank=player.rank;
   badges.append(placement);
  }
  const target=pending?'正在核算本局得分':local&&account.enabled?'本局仅记录本地成绩':'';
  recap.append(badges,target?node('strong',target,'chase'):rivalry(player,local));
  if(!pending&&!newBest)recap.append(node('span','最高分 '+points(player.best_score)));
  banner.append(score,recap);
  const breakdown=result?.breakdown||finalScore.breakdown;
  const strip=node('div','','stats');
  let topGap=0,topCell;
  for(const [key,label] of Object.entries({progress:'推进',clear:'通关',tech:'动作技术',survival:'生存',speed:'速通'})){
   const value=breakdown[key],limit=C.SCORE_RULES.max[key],cell=node('div',label);
   if(limit-value>topGap){topGap=limit-value;topCell=cell}
   cell.dataset.score=key;
   if(value===limit)cell.append(node('em','满分','max-score'));
   const measure=node('span');
   measure.append(node('b',points(value)),node('small',' / '+points(limit)));
   cell.append(measure);
   cell.style.setProperty('--fill',100*value/limit+'%');
   cell.title=label+' · '+measure.textContent;
   strip.append(cell);
  }
  if(topCell){
   topCell.dataset.topGap='true';
   topCell.insertBefore(node('em','可提 +'+points(topGap)),topCell.firstElementChild);
  }
  section.dataset.source=pending?'pending':local?'local':'online';
  section.replaceChildren(banner,strip);
 }
 render(null,!!submission);
 submission?.then(result=>{
  if(section.isConnected)render(result);
  else if(menu==='cover')rankCard();
  else if(menu==='leaderboard'&&result&&S().run===run)refresh(leaderboard);
 });
 return section;
}
function summary(r,win){
 const {stage,total,targets}=progress(r);
 show('result',win?labels.ready:labels.failed);
 $('subtitle').append(node('strong','阶段 '+stage+' / '+total),
  node('span','击破 '+r.kills+' / '+targets),node('span',r.time.toFixed(1)+'s'));
 $('overlay').dataset.outcome=win?'win':'loss';
 const meta=S().meta;
 if(win){
  const medal=node('strong','','result-medal');
  medal.append(uiIcon('victory'));
  medal.setAttribute('aria-label','通关 × '+meta.wins);
  medal.dataset.wins=String(meta.wins);
  $('headline').append(medal);
 }
 const cards=node('div','','result-cards');
 cards.append(buildSummary(r,win),lootSummary(r));
 $('content').append(scorePanel(r));
 if(!win&&r.fatalCause){
  const fatal=node('div','','fatal-cause');
  fatal.append(node('b','致命伤'),node('strong',r.fatalCause.label),node('em','−'+r.fatalCause.amount));
  $('content').append(fatal);
 }
 $('content').append(cards);
 action('立即冲榜再战',again,true);
 action(account.mode==='local'?'本地榜':'全服排行榜',openBoard,'result-board');
 const available=kind=>(item,index)=>canAfford(meta,C.getUpgradeCost(kind,index));
 const canUpgrade=D.talents.some(available('talent'))||D.gear.some(available('gear'));
 const upgrade=action('前往养成',()=>{home();$('talents').focus({preventScroll:true});handlers.talents()},'result-upgrade');
 upgrade.dataset.available=String(canUpgrade);
 upgrade.title='余烬 '+meta.ash+' · 神核 '+meta.core;
 if(canUpgrade)upgrade.append(node('small','可升级'));
 action('返回主页',home,'back')
}
function sync(){
 const s=S(),r=s.run;
 if(r&&s.mode==='end'&&s.cinematic==null)return summary(r,r.status==='win');
 if(s.mode==='choice')return choices(r);
 if(s.paused)return pauseMenu();
 if(r||s.court){show('game');hud();return}
 if(s.loaded&&C.Features.input)accountReady()
}
function training(){
 if(gated())return;
 returnToGear=menu==='gear';
 C.Audio.unlock();C.visitCourt({weapon});
}
function exitTraining(){
 C.saveAndReturnHome();
 stack.push({menu:'cover',id:'talents',index:5,offset:0});
 if(returnToGear){stack.push({menu:'talents',id:'workshop',index:0,offset:0});gear()}
 else talents();
 $('training')?.focus();
}
const pausePaths={
 codex:'M7 3h18v3h6v5c0 5-3 8-9 9l-4 3v3h6v4H8v-4h6v-3l-4-3c-6-1-9-4-9-9V6h6ZM7 9H4v2q0 4 4 5L7 12Zm18 0v3l-1 4q4-1 4-5V9ZM16 6l-1.6 3.2-3.6.5 2.6 2.5-.6 3.6 3.2-1.7 3.2 1.7-.6-3.6 2.6-2.5-3.6-.5Z',
 manual:'M2 4h8l5 2v23l-5-2H2Zm15 2 5-2h8v23h-8l-5 2ZM5 10v2h7v-2Zm0 5v2h7v-2Zm15-5v2h7v-2Zm0 5v2h7v-2Z',
 restart:'M29 2v12H17l4.7-4.7A9 9 0 1 0 25 18h5A14 14 0 1 1 25.3 5.7Z'
};
function pauseIcon(id){
 const icon=$('settings').querySelector('.settings-cog').cloneNode(true);
 if(id){
  icon.classList.replace('settings-cog','pause-icon');
  icon.querySelector('path').setAttribute('d',pausePaths[id]);
 }
 return icon;
}
function pauseMenu(){
 const {run,court}=S();
 const stage=run&&progress(run);
 const info=run&&(run.sluice||run.levelState)?
  stage.poolName+' '+stage.stage+'/'+stage.total+' · 击破 '+run.kills+'/'+stage.targets:'进度已暂存';
 show('pause',run?labels.pause:'试刀场',run?info:'切换武器与流派');
 if(court){
  const presets=node('div','','presets scroll');
  $('content').append(presets);
  D.weapons.forEach((item,index)=>{
   const option=button(presets,item.name,()=>{C.selectCourtWeapon(index);resume()},'option');
   option.dataset.weapon=String(index);
   option.prepend(arm(index));
   option.setAttribute('aria-pressed',String(court.weapon===index));
  });
  D.builds.forEach((build,index)=>{
   const option=button(presets,build.name+' 9 层',()=>{C.setTrialSchoolPreset(index+6);resume()},'option');
   option.setAttribute('aria-pressed',String(court.preset===index+6));
  })
 }
 const resumeBtn=action('继续 ',resume,true);
 resumeBtn.append(node('span','(ESC)','resume-keyboard'),node('span','(B)','resume-pad'));
 shortcut('pause-settings',labels.settings,settings,pauseIcon());
 shortcut('codex','战绩与图鉴',codex,pauseIcon('codex'));
 if(court)shortcut('manual',labels.guide,manual,pauseIcon('manual'));
 if(run){
  const restart=action('立即重开',()=>again(),'restart-run');
  restart.prepend(pauseIcon('restart'));
 }
 const leave=action(run?'保存并返回':'返回养成',run?home:exitTraining,'back');
 if(run){
  const icon=node('span','','ui-icon return-icon');
  icon.setAttribute('aria-hidden','true');
  leave.prepend(icon);
 }
}
function pause(){
 if(S().cinematic!=null){C.skipCinema();return}
 if(S().mode==='finale')return;
 if(S().run)C.setPaused(true);
 else if(S().court){C.setInputBlocked(true);pauseMenu()}
}
function resume(){C.setInputBlocked(false);if(S().paused)C.setPaused(false);sync()}
function remap(){
 notify('');
 show('remap',labels.controls,'选择一个动作，再按新键。已占用的键会互换。Esc 取消。');
 const actions={up:'上移',down:'下移',left:'左移',right:'右移',dash:'闪避',attack:'普攻 / 蓄力',special:'特技 / 迎击',heal:'药剂',ult:'终极技'};
 const grid=node('div','','binds scroll');$('content').append(grid);
 for(const id of Object.keys(actions)){
  const b=button(grid,actions[id],()=>{listening=id;refresh(remap)},'option');
  b.dataset.bind=id;
  b.append(node('strong',listening===id?'请按键':key(id)))
 }
 function use(bindings){listening='';C.updateSettings({bindings});refresh(remap)}
 action('鼠标 + 键盘',()=>use({...D.defaultBindings}),true);
 action('纯键盘',()=>use({...D.defaultBindings,dash:'KeyL',heal:'KeyI',ult:'KeyU',special:'KeyK'}));
 action('旧版',()=>use({...D.defaultBindings,heal:'KeyE',special:'KeyK'}));
 action('返回',back,'back');
}
function manual(){
 show('manual',labels.guide,'武器会自动瞄准附近目标，也可用鼠标指定方向');
 const el=node('div','','info scroll');$('content').append(el);
 action(labels.controls,open(remap),true).prepend(uiIcon('controls'));
 action('返回',back,'back');
}
function codex(tabIndex){
 if(typeof tabIndex==='number')codexTab=(tabIndex+2)%2;else codexTab=0;
 const s=S(),m=s.meta||{},history=m.history||[];
 show('codex','战绩与图鉴','武器机制、六大流派共鸣与历史战绩');
 const content=$('content');
 const tabBar=node('div','','codex-tabs');
 tabBar.setAttribute('role','tablist');
 const tabList=node('div','','codex-tab-list');
 const tabDefs=['武器与六大流派','历史战绩'];
 tabDefs.forEach((label,idx)=>{
  const tb=button(tabList,label,()=>codex(idx),'codex-tab');
  tb.setAttribute('role','tab');
  tb.setAttribute('aria-selected',String(codexTab===idx));
  tb.dataset.tabIndex=String(idx);
 });
 tabBar.append(tabList,node('span','Q / E 或 LB / RB 切换分类 · Esc / B 返回','codex-tab-hint'));
 content.append(tabBar);
 const scrollBox=node('div','','codex-scroll scroll');
 scrollBox.dataset.tab=String(codexTab);
 content.append(scrollBox);
 if(codexTab===0){
  const weapons=node('section','','codex-block codex-weapons codex-weapons-compact');
  D.weapons.forEach((w,i)=>{
   const card=node('article','', 'codex-card codex-weapon-card');
   const head=node('div','','codex-weapon-head');
   head.append(node('b',w.name+' · '+w.type),node('span',WEAPON_ROLES[i]||w.type,'weapon-role-tag'));
   const skill=specialName(i);
   card.append(head,node('p',w.desc),node('small','特技 '+skill+' · 终极 '+w.ult));
   weapons.append(card);
  });
  scrollBox.append(weapons);
  const schools=node('section','','codex-block codex-schools');
  D.builds.forEach((b,i)=>{
   const card=node('article','', 'codex-card codex-school-card');
   card.dataset.school=String(i);
   const head=node('div','','codex-school-head');
   const icon=schoolIcon(i);
   icon.classList.add('codex-sigil');
   const headCopy=node('div','','codex-school-title');
   const schoolHint=i<=1&&Extended.resonance.exposed>1?
    '首领燃烧或减速时受到的伤害 +'+Math.round(100*(Extended.resonance.exposed-1))+'%，两者不叠加':b.desc||'三、六、九层解锁共鸣';
   headCopy.append(node('b',b.name),node('span',schoolHint,'codex-school-desc'));
   head.append(icon,headCopy);
   card.append(head);
   const bonds=node('div','','codex-bonds');
   for(const bond of b.bonds||[]){
    const row=node('div','','codex-bond');
    const copy=node('div','','bond-copy');
    copy.append(node('span',describeBond(i,bond)));
    row.append(node('span',bond.need+'层','bond-need'),copy);
    bonds.append(row);
   }
   card.append(bonds);
   schools.append(card);
  });
  scrollBox.append(schools);
 }else{
  const records=node('section','','codex-block codex-history');
  const wins=m.wins??history.filter(h=>h.outcome==='win').length;
  const summaryBar=node('div','','history-summary');
  summaryBar.append(
   node('span','总出征 '+(m.runs??history.length)+' 次','history-pill'),
   node('span','通关 '+wins+' 次','history-pill win'),
   node('span','神核 '+m.core,'history-pill')
  );
  records.append(summaryBar);
  if(!history.length)records.append(node('p','尚无挑战记录。完成或战死后，结果会保存在这里。','history-empty'));
  else history.slice(0,8).forEach((entry,i)=>{
   const wName=D.weapons[entry.weapon]?.name||'未知武器',school=entry.build>=0?D.builds[entry.build]?.name||'未知流派':'未成形';
   const row=node('div','','history-row '+(entry.outcome==='win'?'is-win':'is-dead'));
   row.append(
    node('span',String(i+1).padStart(2,'0'),'h-idx'),
    node('strong',entry.outcome==='win'?'破晓胜利':'挑战陨落','h-outcome'),
    node('span',wName+' · '+school,'h-build'),
    node('span','第 '+entry.room+' 房','h-room'),
    node('span',entry.time+' 秒 · 击破 '+entry.kills,'h-stat')
   );
   records.append(row);
  });
  scrollBox.append(records);
 }
 action('返回',back,'back');
}
const lastVolume={musicVol:.55,sfxVol:.79,filmVol:.79};
function settings(){
 const s=S().settings;
 show('settings',labels.settings);
 const layout=node('div','','settings-layout scroll');
 $('content').append(layout);
 const visualGroup=node('section','','settings-group');
 visualGroup.append(node('h3','画面与操作辅助'));
 const toggleGrid=node('div','','settings-grid');
 visualGroup.append(toggleGrid);
 const addToggle=(name,value,on,fn,binary=true)=>{
  const b=button(toggleGrid,'',()=>{fn();refresh(settings)},'option settings-toggle');
  if(binary)b.setAttribute('aria-pressed',String(on));
  const labelWrap=node('span',name,'toggle-name');
  const pill=node('strong',value,'toggle-pill');
  pill.dataset.on=String(on);
  b.append(labelWrap,pill);
 };
 for(const [k,n] of Object.entries({cinematics:'过场动画',assist:'辅助瞄准',shake:'战斗震屏',flashes:'强光特效'}))
  if(k!=='cinematics'||C.Features.cg)addToggle(n,s[k]?'开':'关',!!s[k],()=>C.updateSettings({[k]:!s[k]}));
 const q=['low','medium','high'],i=q.indexOf(s.quality);
 addToggle('渲染画质','◀ '+['低','中','高'][i]+' ▶',i>0,()=>C.updateSettings({quality:q[(i+1)%3]}),false);
 const fullscreen=button(toggleGrid,'全屏',toggleFullscreen,'option settings-toggle');
 fullscreen.id='settings-fullscreen';
 fullscreen.append(node('strong','','toggle-pill'));
 layout.append(visualGroup);
 syncFullscreen();
 const audioGroup=node('section','','settings-group');
 audioGroup.append(node('h3','声音'));
 const audioList=node('div','','settings-audio');
 audioGroup.append(audioList);
 const audioRow=(id,label,enabled,mirrorKey)=>{
  const row=node('div','','audio-row');
  const value=s[id]??s[mirrorKey]??lastVolume[id];
  if(value>0)lastVolume[id]=value;
  if(enabled){
   const tb=button(row,'',()=>{
    input.value=input.valueAsNumber>0?'0':String(Math.round(lastVolume[id]*100));
    input.dispatchEvent(new Event('input'));
   },'audio-toggle');
   const st=node('strong',value>0?'开':'关','toggle-pill');
   st.dataset.on=String(value>0);
   tb.append(node('span',label),st);
   tb.setAttribute('aria-label',label+'开关');
   tb.setAttribute('aria-pressed',st.dataset.on);
  }else{
   const tag=node('div','','audio-static');
   tag.append(node('span',label));
   row.append(tag);
  }
  const wrap=node('label','','slider-option');
  const input=document.createElement('input');
  input.type='range';input.min='0';input.max='100';input.step='1';input.value=String(Math.round(value*100));input.dataset.setting=id;input.setAttribute('aria-label',label);
  const output=node('b',String(Math.round(value*100))+'%');
  input.addEventListener('input',()=>{
   const next=Math.max(0,Math.min(1,Number(input.value)/100));
   output.textContent=Math.round(next*100)+'%';
   input.style.setProperty('--volume',output.textContent);
   const toggle=row.querySelector('.toggle-pill');
   if(toggle){
    toggle.textContent=next>0?'开':'关';toggle.dataset.on=String(next>0);
    toggle.parentElement.setAttribute('aria-pressed',toggle.dataset.on);
   }
   if(next>0)lastVolume[id]=next;
   const patch={[id]:next};
   if(mirrorKey)patch[mirrorKey]=next;
   C.updateSettings(patch);
   if(id==='filmVol')window.GodtideOptions={...(window.GodtideOptions||{}),filmVolume:next};
  });
  input.style.setProperty('--volume',output.textContent);
  wrap.append(input,output);
  row.append(wrap);
  audioList.append(row);
 };
 audioRow('musicVol','音乐音量',C.Features.music,'music');
 audioRow('sfxVol','音效音量',C.Features.sfx,'sfx');
 if(C.Features.cg)audioRow('filmVol','过场音量',true);
 layout.append(audioGroup);
 const bindings=action(labels.controls,open(remap),'primary shortcut');
 bindings.prepend(uiIcon('controls'));
 shortcut('manual',labels.guide,manual);
 if(S().hasSave&&!S().run&&!S().court)button(layout,'放弃挂起的挑战',open(()=>{
  show('abandon','放弃本局？','保留已获取的余烬和神核，本局构筑和进度将清除。');
  action('保留进度',back,true);action('确认放弃',()=>{C.saveAndReturnHome(true);cover()},'danger')
 }),'btn-danger');
 action('返回',back,'back');
}
function syncFullscreen(){
 const fullscreen=$('settings-fullscreen');
 if(!fullscreen)return;
 const on=!!document.fullscreenElement;
 fullscreen.setAttribute('aria-pressed',String(on));
 fullscreen.lastChild.dataset.on=String(on);
 fullscreen.lastChild.textContent=on?'开':'关';
}
function metaCurrencyBar(m){
 const bar=node('div','','currency-bar');
 for(const [key,label] of [['ash','余烬'],['core','神核']]){
  const chip=node('span','','currency-chip '+key);
  chip.append(node('em',label),node('b',String(m[key])));
  bar.append(chip);
 }
 if(S().hasSave)bar.append(node('span','下局生效','currency-note'));
 return bar;
}
function metaPips(level,max){
 const rail=node('div','','meta-pips');
 rail.setAttribute('aria-hidden','true');
 for(let j=0;j<max;j++)rail.append(node('i','',j<level?'filled':''));
 return rail;
}
function progressionTabs(meta){
 const onGear=menu==='gear';
 const tabs=node('span','','progression-tabs');
 tabs.setAttribute('role','tablist');
 tabs.setAttribute('aria-label','养成');
 const talentTab=button(tabs,'天赋',back,'progression-tab');
 const workshop=button(tabs,'圣物工坊',open(gear),'progression-tab'+(onGear?'':' primary'));
 workshop.id='workshop';
 for(const tab of [talentTab,workshop]){
  tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls','content');
  const selected=(tab===workshop)===onGear;
  tab.setAttribute('aria-selected',String(selected));
  tab.disabled=selected;
 }
 workshop.dataset.available=String(!onGear&&meta.core>0&&D.gear.some((item,index)=>{
  const cost=C.getUpgradeCost('gear',index);
  return cost?.core>0&&canAfford(meta,cost);
 }));
 $('buttons').append(tabs);
 extras();
 const footer=$('subtitle');
 const refund=C.getTalentRefundPreview();
 if(!onGear&&refund.totalLevels)button(footer,'重置天赋',open(()=>{
  show('reset','重置天赋？','返还 '+refund.ash+' 余烬、'+refund.core+' 神核');
  action('取消',back,true);action('确认重置',()=>{C.resetTalents();back()},'danger')
 }),'btn-danger');
 button(footer,'返回',back,'btn-back');
}
function talents(){
 const m=S().meta;
 show('talents',labels.talents);
 $('content').append(metaCurrencyBar(m));
 const grid=node('div','','meta-grid scroll');
 $('content').append(grid);
 D.talents.forEach((t,i)=>{
  const c=C.getUpgradeCost('talent',i),lv=m.talents[i];
  const affordable=canAfford(m,c);
  const state=!c?'maxed':affordable?'affordable':'short';
  const b=button(grid,'',()=>{C.upgradeMeta('talent',i);refresh(talents)},'option meta-card');
  b.classList.toggle('is-unaffordable',!!c&&!affordable);
  b.dataset.state=state;
  const icon=node('span','','meta-icon');
  const [color,label]=talentsInfo[i];
  b.style.setProperty('--talent',color);
  icon.append(talentIcon(i));
  const body=node('div','','meta-body');
  const top=node('div','','meta-head');
  top.append(node('b',t.name),node('span',lv+' / '+t.max,'meta-lvl'),metaPips(lv,t.max));
  const cost=node('strong',c?c.ash+' 余烬':'已满','meta-cost');
  const details=node('div','','meta-details');
  const value=t.desc.match(/[+−]?\d+%?/)[0];
  if(i===7)details.append('濒死回 ',node('b',value),' 血');
  else details.append(node('b',value),' '+label);
  body.append(top,details);
  b.append(icon,body,cost);
  b.setAttribute('aria-label',t.name+' '+lv+'/'+t.max+' '+t.desc+' '+cost.textContent+(state==='short'?' 余烬不足':''));
  b.disabled=!affordable
 });
 progressionTabs(m);
}
function gear(){
 const m=S().meta;
 show('gear','圣物工坊');
 $('content').append(metaCurrencyBar(m));
 const grid=node('div','','meta-grid scroll');
 $('content').append(grid);
 D.gear.forEach((t,i)=>{
  const c=C.getUpgradeCost('gear',i),lv=m.gear[i],equipped=m.equipped.includes(i),equip=lv&&!equipped;
  const affordable=canAfford(m,c);
  const state=equip?'equip':!c?'maxed':affordable?'affordable':'short';
  const b=button(grid,'',()=>{if(equip)C.equipGear(i);else C.upgradeMeta('gear',i);refresh(gear)},'option meta-card');
  b.dataset.state=state;
  const icon=node('span','','meta-icon');
  const slot=t.slot??Math.floor(i/3)%3;
  icon.append(artwork('icons/gear-'+slot,'ui-icon gear-icon'));
  const body=node('div','','meta-body');
  const top=node('div','','meta-head');
  top.append(node('b',(equipped?'◆ ':'')+t.name),node('span',lv+' / 3'+(equipped?' · 已装备':''),'meta-lvl'));
  body.append(top,node('span',t.desc,'meta-desc'),metaPips(lv,3));
  const cost=node('div','','meta-cost');
  if(equip)cost.append(node('strong','装备'),node('small','点击穿戴'));
  else if(!c)cost.append(node('strong','已满级'),node('small',equipped?'穿戴中':'满阶圣物'));
  else{
   const need=c.ash+' 余烬'+(c.core?' + '+c.core+' 神核':'');
   cost.append(node('strong',need),node('small',affordable?'可锻造':'待积攒'));
  }
  b.append(icon,body,cost);
  b.disabled=!equip&&!affordable
 });
 progressionTabs(m);
}
const {hud,reset:resetHud}=GodtideHud({C,S,D,$,node,artwork,key:hudKey,specialName,usingPad,hidden:()=>hideHud,inGame:()=>menu==='game'});
const rewards=GodtideRewards({C,D,$,node,artwork,schoolIcon,button,action,arm,show,sync,home,specialName,selectedWeapon:()=>weapon});
const {choices}=rewards;
const handlers={
 start,rankCard:openBoard,
 settings:open(settings),talents:open(talents),pause,skip:()=>C.skipCinema()
};
if(C.Features.input){
 const overlay=$('overlay');
 overlay.addEventListener('pointerdown',event=>{
  outsidePointer=event.target===overlay&&event.button===0&&event.isPrimary&&overlay.dataset.guardState!=='locked'?
   {id:event.pointerId,x:event.clientX,y:event.clientY,travel:0,menu,round:rewards.round(),released:false}:null;
  if(outsidePointer!==null&&menu==='nickname'&&account.mode==='nickname')event.preventDefault();
 });
 function trackOutside(event){
  const press=outsidePointer;
  if(!press)return;
  press.travel+=Math.hypot(event.clientX-press.x,event.clientY-press.y);
  press.x=event.clientX;press.y=event.clientY;
  if(event.pointerId!==press.id||press.travel>6||document.elementFromPoint(press.x,press.y)!==overlay)outsidePointer=null;
  else if(event.type==='pointerup')press.released=true;
 }
 const cancelOutside=()=>{outsidePointer=null};
 overlay.addEventListener('pointermove',trackOutside);
 overlay.addEventListener('pointerup',trackOutside);
 overlay.addEventListener('pointercancel',cancelOutside);
 window.addEventListener('blur',cancelOutside);
 document.addEventListener('visibilitychange',cancelOutside);
 overlay.addEventListener('click',event=>{
  const pointer=outsidePointer;
  outsidePointer=null;
  if(!pointer?.released||pointer.menu!==menu||pointer.round!==rewards.round()||event.target!==overlay||
     event.pointerId!==pointer.id||document.elementFromPoint(event.clientX,event.clientY)!==overlay)return;
  if(menu==='login'||account.required&&account.mode!=='online')return;
  if(menu==='choices')return rewards.leaveHome();
  if(menu==='pause')return resume();
  if(menu==='result')return home();
  back();
 });
}
if(C.Features.input)window.addEventListener('keydown',event=>{
 if(event.target!==$('nickname'))return;
 if(!event.isComposing&&['Escape','Tab','F11'].includes(event.code))return;
 event.stopImmediatePropagation();
 if(!event.isComposing&&event.key==='Enter'){
  event.preventDefault();
  if(!event.repeat)$('saveNickname').click();
 }
},true);
if(C.Features.input)connectMenu({
 handlers,$,S,C,read:()=>({menu,listening,weapon,codexTab}),
 clearListening:()=>{listening='';refresh(remap)},
 toggleHud:()=>{hideHud=!hideHud;resetHud();hud()},deviceChanged:()=>{refreshHints();resetHud();hud()},
 notify,pause,resume,back,start,home,selectWeapon,codex,rewards
});
if(C.Features.input)document.addEventListener('fullscreenchange',syncFullscreen);
if(C.Features.input)window.addEventListener('godtide:gamepad',({detail})=>{
 if(menu==='choices'&&detail.pressed&&detail.control==='actionY')rewards.reroll();
});
C.on('gameplayEvents',({events,run})=>{
 const state=S();
 if(!run||run!==state.run)return;
 const pool=events.find(event=>event.type==='poolEnter');
 if(pool?.pool===2)pulseCurtain('tide');
 else if(!pool&&menu==='game'&&state.mode==='play'&&run.status==='play'&&!state.paused&&state.cinematic==null&&
         events.some(event=>event.type==='gateWave'&&event.stage>1))pulseCurtain('stage');
});
C.on('modeChanged',sync);
C.on('stateChanged',s=>{if(s.paused&&menu==='game')pauseMenu()});
C.on('cinematicSuggested',()=>{if(S().mode==='end')show('game');hud()});
C.on('cinematicEnded',({transition})=>{
 if(transition)pulseCurtain(transition);
 if(S().mode==='end')sync();
 hud();
});
C.on('tick',hud);
C.on('coreGranted',e=>notify(({boss:'首领击破',codex:'典籍收录',vow:'誓约达成'})[e.reason]+'　神核 +1'));
C.on('resonanceAwakened',e=>notify('★ '+e.school.name+' '+e.bond.need+' 层共鸣'));
C.on('saveConflict',()=>notify(labels.storage));
async function boot(){
 if(account.required){
  $('cover').hidden=true;
  await competition.connect();
  if(account.mode!=='online'){
   if(account.mode==='unavailable'){
    show('login','连接失败','需要验证网易账号才能进入游戏');
    action('重新连接',()=>location.reload(),true);
   }
   return;
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
 }else if(C.Features.input&&account.enabled)competition.connect().then(()=>{
  if(menu==='cover')accountReady();
 });
C.boot({controls:C.Features.input,onProgress:(_,n)=>{$('start').textContent='载入 '+n+'%'}})
 .then(()=>{
  if(!C.Features.input){
   for(const el of document.querySelectorAll('main,section,button'))el.inert=true;
   C.startRun(0,0);
   sync()
  }})
 .catch(e=>{$('start').textContent=labels.error;console.error(e)});
}
boot();


}
