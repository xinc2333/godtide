'use strict';
import { Extended, Tune } from '../../../02-gameplay/06-Balance/src/balance.js';
import { glyphNode,picture } from './glyphs.js';
const classic={drainHits:15,bloodHit:3,pact:.25,thornsShield:6,dashShield:5,regenTime:7,skillRate:1,exposed:1,moonDrain:3};
const rulesFor=run=>run?.mode==='extended'?Extended.resonance:classic;
const pct=value=>Math.round(100*value);
export function describeBond(build,bond,rules=Extended.resonance){
 if(build===3){
  if(bond.need===3)return '每 10 次命中恢复 '+rules.bloodHit+' 点生命。';
  if(bond.need===6)return '生命低于 35% 时恢复 '+pct(rules.pact)+'% 生命，冷却 45 秒。';
  if(bond.need===9)return '生命低于 35% 时，伤害翻倍，命中回血增至 '+rules.moonDrain+' 倍，时间流速降至 70%。';
 }
 if(build===4&&bond.need===3)return '闪避获得 '+rules.dashShield+' 护盾。护盾上限为最大生命的 42%。';
 return bond.desc;
}
const effects=[
 '命中点燃 3 秒 · 每秒 # 伤','每击 +# 火伤 · 燃敌翻倍','击杀引燃 · 爆炸 # 伤','特技引燃 · # 范围伤',
 '每击减速 +# 冰伤 · @ 击冻结','附伤 +# · 冻结首击改为 +@','闪避冻敌 · 冰环 # 伤','每 6 秒冻全场 · # 伤',
 '每 3 击链雷 # 伤','暴击率 +#% · 雷可暴击','特技链雷 # 伤','每 1.6 秒放电 # 伤',
 '每 {drainHits} 击回 # 血','增伤 #% · 半血下增至 @%','每 7 杀回 # 血','每击附加生命上限 #% 的伤害',
 '每 {regenTime} 秒 +# 盾','受击震爆 # 伤 · +{thornsShield} 盾','生命和上限+# · 有盾增伤12%','特技 +# 盾 · 震击 @ 伤',
 '每 0.5 秒近身 # 伤','闪避射 8 弹 · 每弹 # 伤','每 2 秒追击远敌 # 伤','特技星陨 · # 伤 ×3'
];
// These are changes from this card, before global damage bonuses and enemy armor.
export function blessingPreview(c,after,weapon,run,prior=run?.b?.[c.id]||0){
 const rules=rulesFor(run);
 const scale=weapon===1?Tune.boltBonusScale:1;
 const factor=[1,4,5,15].includes(c.id)?scale*(weapon===0&&c.id===15?2:1):1;
 const rounded=n=>Math.round(n*100)/100;
 const value=c.id===19?Math.round((prior+c.value)*rules.skillRate)-Math.round(prior*rules.skillRate):rounded(c.value*factor);
 const secondary=c.id===4?(after>=3?4:5):c.id===13?value*2:c.id===5?rounded(value*8):value*5;
 return {description:effects[c.id].replace(/\{(\w+)\}/g,(_,key)=>rules[key]).replace('@',secondary),value};
}
export function blessingDetail(run,card){
 const p=run.p,id=card.id;
 const life=(id===18?card.value:0)+(card.affix===2?card.v:0);
 if(life){
  const current=Math.ceil(p.hp),cap=p.max+life,shield=Math.round(p.shield);
  return '生命 '+current+'/'+p.max+'→'+(current+life)+'/'+cap+' · 盾 '+shield+'/'+Math.round(p.max*.42)+'→'+shield+'/'+Math.round(cap*.42);
 }
 if(id===9){
  const crit=Math.round(p.crit*100);
  return '暴击率 '+crit+'%→'+Math.min(95,crit+card.value+(card.affix===1?card.v:0))+'%';
 }
 if(run.b[id]>0){
  const after=run.sets[card.build]+1;
  const total=value=>blessingPreview({...card,value},after,run.weapon,run,0).value;
  const unit=({0:'每秒伤害',1:'单击火伤',4:'单击冰伤',5:'单击附伤',12:'每次回血',13:'增伤',14:'每次回血',15:'生命附伤',16:'每次护盾',19:'特技护盾',21:'单弹伤害',23:'单次星陨'})[id]||'单次伤害';
  return unit+' '+total(run.b[id])+'→'+total(run.b[id]+card.value)+([13,15].includes(id)?'%':'');
 }
 const rules=rulesFor(run);
 if(rules.exposed>1&&([0,2,3,4].includes(id)||card.build===1&&run.sets[1]===2)){
  return '首领燃烧或减速时 · 受到伤害 +'+pct(rules.exposed-1)+'%';
 }
 return '';
}
export function runeBenefit(id,rune,current,next){
 const before=rune.values[current-1],after=rune.values[next-1];
 const range=current>0&&current<next?before+'→'+after:after;
 const hit=Tune.runeHit[id];
 if(id===0)return range+' 道 · 每道 '+hit+' 伤';
 if(id===1)return range+' 次 · 每次 '+hit+' 伤';
 if(id===3)return '最多 '+range+' 支 · 每支 '+hit+' 伤';
 if(id===4)return '追踪 '+range+' 支';
 if(id===5)return '每 '+range+' 次普攻 · '+hit+' 伤';
 return range+' 伤';
}

export const GodtideRewards=({C,D,$,node,artwork,schoolIcon,button,action,arm,show,sync,home,specialName,selectedWeapon,feel})=>{
const GUARD_MS=600;
const rewardKeys={reroll:'R / X',confirm:'Enter / A',back:'Esc / B'};
const rewardPadKeys={reroll:'X',confirm:'A',back:'B'};
let guard=null;
function syncRewardKeys(){
 const pad=document.body.dataset.inputMode==='gamepad';
 const map=pad?rewardPadKeys:rewardKeys;
 for(const cap of $('overlay').querySelectorAll('kbd[data-hint-action]')){
  const label=map[cap.dataset.hintAction];
  if(!label)continue;
  cap.textContent=label;
  cap.setAttribute('aria-label',label);
 }
}
function refreshOnPad({detail}){
 if(detail.control==='actionX'&&detail.pressed&&!detail.repeat)reroll();
}
function closeGuard(){
 clearTimeout(guard?.timer);
 window.removeEventListener('godtide:inputmode',syncRewardKeys);
 window.removeEventListener('godtide:gamepad',refreshOnPad);
 guard=null;
 delete $('overlay').dataset.guardState;
 delete $('overlay').dataset.guardMs;
 delete $('overlay').dataset.guardKind;
}
function openGuard(kind){
 closeGuard();
 const layer=$('overlay');
 layer.dataset.guardState='locked';
 layer.dataset.guardKind=kind;
 layer.dataset.guardMs=String(GUARD_MS);
 const round=guard={kind,deadline:performance.now()+GUARD_MS,ready:false,busy:false};
 if(C.Features.input){
  window.addEventListener('godtide:inputmode',syncRewardKeys);
  if(kind==='choice')window.addEventListener('godtide:gamepad',refreshOnPad);
  queueMicrotask(syncRewardKeys);
 }
 function unlock(){
  if(round!==guard)return;
  const remaining=round.deadline-performance.now();
  if(remaining>0){round.timer=setTimeout(unlock,Math.ceil(remaining));return}
  round.ready=true;
  layer.dataset.guardState='ready';
  updateConfirm();
 }
 round.timer=setTimeout(unlock,GUARD_MS);
}
function ready(){return !!guard?.ready&&!guard.busy&&performance.now()>=guard.deadline}

const FORGE_TRIGGERS={combo:'普攻强化',break:'特技强化',dash:'闪避强化',beam:'连击强化'};
const affixNames=['攻击','暴击','生命','移速','攻速','终极充能'];
function affixLabel(card){
 return affixNames[card.affix]+' +'+card.v+(card.affix===2?'':'%');
}
function hint(tag,label,actionName,cls=''){
 const key=node(tag,label,cls);
 key.dataset.hintAction=actionName;
 return key;
}
const bonds=[
 [['爆燃56伤','击杀燃敌爆56伤'],['5击炎爆','每 5 击爆 142 伤'],['普攻熔铁浪','普攻熔铁浪']],
 [['4击冻结','4击冻结 · 主伤+18%'],['冰爆135伤','冻结爆 135 伤'],['12秒冻全场','12秒冻全场 · 冰爆翻倍']],
 [['暴击落雷','暴击落雷64伤 · 冷却1.2秒'],['特技3轮雷','特技 3 轮雷'],['暴击落雷网','暴击落雷网']],
 [null,null,['低血伤害×2','低于35%伤害×2']],
 [null,['有盾4击圣光','有盾每 4 击圣光'],['完闪反弹2秒','完闪反弹 2 秒']],
 [['发3星弹','每 3 秒发 3 星弹'],['7秒引力井','每 7 秒引力井'],['24刃追击','集24刃特技追击']]
];
function resonanceText(index,rank,rules){
 if(index===3&&rank===0)return ['10击回血','每 10 击回 '+rules.bloodHit+' 血'];
 if(index===3&&rank===1)return ['低血回血','低于35%回'+pct(rules.pact)+'%血'];
 if(index===4&&rank===0)return ['闪避加盾','闪避 +'+rules.dashShield+' 盾'];
 return bonds[index][rank];
}
function cardEffect(description,value,lowered=false){
 const copy=node('p','','card-effect');
 for(const token of description.split(/([+×]?(?:#|\d+(?:\.\d+)?)%?)/)){
  if(token.includes('#'))copy.append(node('b',token.replace('#',value),lowered?'effect-value lowered':'effect-value'));
  else copy.append(/\d/.test(token)?node('b',token,'effect-value'):token);
 }
 return copy;
}
function blessingArt(id){
 return picture('boon-'+id,'blessing-art-img');
}
function runeArt(id){
 return picture('rune-'+id,'blessing-art-img');
}
const runeEffects=[
 '普攻末击 · 穿透剑浪','特技破堤 · 延迟地震','闪避落点 · 旋斩',
 '弩矢首次命中 · 分裂追击','特技扇射 · 弩矢追踪','连续普攻 · 贯穿光束',
 '普攻焚印 · 再次引爆','引力井消散 · 爆炸击晕','闪避留印 · 延时引爆'
];
let lastOffer=null;
let lastDiff=null;
let selectedIndex=null;
function clearFooter(){
 $('buttons')?.classList.remove('reward-footer');
 selectedIndex=null;
}
function leaveHome(){
 if(!ready())return;
 lastOffer=null;
 lastDiff=null;
 closeGuard();
 clearFooter();
 home();
}
function resolveWeaponIndex(r){
 return Number.isInteger(r?.weapon)?r.weapon:selectedWeapon();
}
function offerKey(r){
 return [r?.room||0,r?.level||0,r?.cards?.length||0,r?.prize?1:0,resolveWeaponIndex(r)].join('|');
}
function snapshotOffer(list,run){
 return list.map(card=>({id:card.id,tier:card.tier,value:blessingPreview(card,1,resolveWeaponIndex(run),run).value,extra:card.extra?affixLabel(card):''}));
}
const statLabels={9:'暴击',12:'回血',13:'增伤',14:'回血',15:'附伤',16:'盾',18:'生命',19:'盾'};
function refreshBadge(card,prev){
 if(!prev)return {text:'新',kind:'new'};
 const lost=prev.extra&&!card.extra?prev.extra:'';
 const lowered=card.value<prev.value;
 const change=card.tier<prev.tier?'降品':card.tier>prev.tier?'升品':'';
 if(change||card.value!==prev.value){
  const unit=[9,13,15].includes(card.id)?'%':'';
  const stat=statLabels[card.id]||'伤';
  const delta=card.value!==prev.value?stat+prev.value+'→'+card.value+unit:'';
  return {text:[change,delta].filter(Boolean).join(' · '),kind:lowered||card.tier<prev.tier?'down':'up',lowered,lost};
 }
 if(lost)return {text:'本次无词条',kind:'down',lost};
 return {text:card.extra!==prev.extra?'换词条':'未变',kind:'same'};
}
function resolveRefreshBadges(r){
 const key=offerKey(r);
 const rerolls=Number(r?.rerolls)||0;
 if(lastOffer&&lastOffer.key===key&&rerolls<lastOffer.rerolls){
  const prevCards=lastOffer.cards;
  const cards=snapshotOffer(r.choices,r);
  const badges=cards.map(card=>refreshBadge(card,prevCards.find(item=>item.id===card.id)));
  lastDiff={key,rerolls,badges};
  lastOffer={key,rerolls,cards};
  return badges;
 }
 if(!lastOffer||lastOffer.key!==key||rerolls>lastOffer.rerolls){
  lastDiff=null;
  lastOffer={key,rerolls,cards:snapshotOffer(r.choices,r)};
  return null;
 }
 return lastDiff&&lastDiff.key===key&&lastDiff.rerolls===rerolls?lastDiff.badges:null;
}
function buildResonanceBlock(index,cur,run){
 const rules=rulesFor(run);
 const school=D.builds[index],after=cur+1;
 const next=school.bonds.findIndex(bond=>after<=bond.need);
 const rank=next<0?school.bonds.length-1:next;
 const target=school.bonds[rank];
 const goal=target.need,trigger=after===goal;
 const wrap=node('div','','resonance resonance-progress');
 const summary=node('div','','resonance-summary');
 const layers=node('strong',(trigger?'★ ':'')+school.name+' ');
 summary.append(layers);
 wrap.append(schoolIcon(index),summary);
 if(next<0){
  layers.append(node('b',goal+'/'+goal+' 已满'));
 }else{
  const [preview,effect]=resonanceText(index,rank,rules);
  layers.append(node('b',cur+'→'+after+'/'+goal));
  if(trigger){
   wrap.classList.add('is-trigger');
   summary.append(node('strong','激活 · '+effect));
  }else summary.append(node('span','· '+goal+'层'+preview,'resonance-preview'));
 }
 // One mark per layer. The mark this card adds is the bright one.
 const pips=node('span','','resonance-pips');
 pips.setAttribute('aria-hidden','true');
 for(let layer=1;layer<=goal;layer++)pips.append(node('i','',layer===after?'gain':layer<after?'held':''));
 if(next>=0)wrap.append(pips);
 const detail=next<0?'共鸣已满':(trigger?'激活 '+goal+' 层':'共鸣目标 '+goal+' 层')+' · '+describeBond(index,target,rules);
 return {wrap,after,goal,detail};
}
function renderForgeCard(grid,r,i){
 const weaponIdx=resolveWeaponIndex(r);
 const curRank=Math.max(0,Number(r.runes?.[i])||0);
 const nextRank=Math.min(3,curRank+1);
 const runeId=weaponIdx*3+i;
 const k=C.formatRune(runeId,nextRank);
 const trigger=runeId===5?'beam':['combo','break','dash'][i];
 const role=FORGE_TRIGGERS[trigger];
 const badgeText=trigger==='dash'?role:(trigger==='break'?specialName(weaponIdx):k.skill)+' · '+role;
 const card=button(grid,'',()=>choose(i,true),'pick forge-card');
 card.dataset.choiceIndex=String(i);
 card.dataset.trigger=trigger;
 card.dataset.choiceName=k.name;
 card.dataset.selected='false';
 card.setAttribute('aria-pressed','false');
 const comparison=node('small','','forge-rank-meta');
 const rankLabel=!curRank?nextRank+' 阶解锁':curRank<nextRank?curRank+'→'+nextRank+'阶':'满阶';
 comparison.append(rankLabel+' · ',node('b',runeBenefit(runeId,k,curRank,nextRank)));
 card.setAttribute('aria-label',k.name+'　'+badgeText+'　'+comparison.textContent+'　'+k.desc);
 const head=node('div','','forge-head');
 const badge=node('span','','forge-trigger-badge');
 badge.append(glyphNode('forge-'+trigger,'forge-icon-img'),node('span',role));
 const keycap=hint('span',String(i+1),'pick'+(i+1),'pick-keycap');
 head.append(badge);
 card.append(keycap,node('span','','pick-select-state'));
 const title=node('div','','forge-title');
 title.append(node('h3',k.name));
 if(curRank<3)title.append(node('span',curRank?'▲ 升至 '+nextRank+' 阶':'新解锁',curRank?'forge-upgrade':'forge-unlock'));
 const artWrap=node('div','','forge-art-wrap');
 artWrap.append(runeArt(runeId));
 card.append(head,artWrap,title,cardEffect(runeEffects[runeId]),comparison);
 card.disabled=curRank>=3;
 return card;
}
function renderBlessingCard(grid,r,i,badge){
 const c=r.choices[i],b=D.builds[c.build];
 const cur=Math.max(0,Number(r.sets?.[c.build])||0);
 const {wrap:resBlock,after,goal,detail}=buildResonanceBlock(c.build,cur,r);
 const el=button(grid,'',()=>choose(i,true),'pick');
 el.dataset.choiceIndex=String(i);
 el.dataset.tier=String(c.tier);
 el.dataset.school=String(c.build);
 el.dataset.currentLayers=String(cur);
 el.dataset.afterLayers=String(after);
 el.dataset.nextResonance=String(goal);
 el.dataset.choiceName=c.name;
 el.dataset.selected='false';
 el.setAttribute('aria-pressed','false');
 const {description,value}=blessingPreview(c,after,resolveWeaponIndex(r),r);
 const detailText=blessingDetail(r,c);
 el.dataset.preview=detailText;
 const tier=c.tier===3?'传说':D.tiers[c.tier];
 const ariaParts=[tier,c.name,description.replace('#',value),c.extra,b.name+' '+cur+' 层 → '+after+' 层',detail];
 if(detailText)ariaParts.push(detailText);
 if(badge)ariaParts.push(badge.text);
 if(badge?.lost)ariaParts.push('上次有 '+badge.lost);
 el.setAttribute('aria-label',ariaParts.join('　'));
 const head=node('div','','tier');
 head.append(hint('em',String(i+1),'pick'+(i+1)),node('strong',tier+['','',' ✦',' ★'][c.tier]));
 const well=node('div','','sigil');
 well.append(blessingArt(c.id));
 if(badge)head.append(node('span',badge.text,'pick-refresh-tag '+badge.kind));
 head.append(node('span','','pick-select-state'));
 const main=node('div','','blessing-main');
 const title=node('div','','blessing-title');
 title.append(node('h3',c.name));
 if(c.extra){
  const extra=node('small',affixLabel(c),'affix');
  extra.dataset.affix=String(c.affix);
  title.append(extra);
 }else if(badge?.lost){
  title.append(node('small','上次有 '+badge.lost.replace('终极充能','充能').replace(' +','+'),'lost-affix'));
 }
 main.append(title,cardEffect(description,value,badge?.lowered));
 el.append(head,well,main,resBlock);
 return el;
}
function selectionCards(){return [...$('content').querySelectorAll('.pick[data-choice-index]')]}
function showLeave(active){
 const refresh=$('buttons').querySelector('.btn-reroll');
 const exit=$('buttons').querySelector('.btn-exit-muted');
 if(refresh)refresh.hidden=active;
 exit.hidden=!active;
 if(active)exit.focus({preventScroll:true});
}
function updateSelection(i){
 selectedIndex=i;
 showLeave(false);
 const grid=$('content').querySelector('.choices');
 grid.dataset.hasSelection=String(i!==null);
 for(const card of selectionCards()){
  const active=Number(card.dataset.choiceIndex)===i;
  card.dataset.selected=String(active);
  card.setAttribute('aria-pressed',String(active));
  card.classList.toggle('is-selected',active);
  const state=card.querySelector('.pick-select-state');
  if(!card.dataset.description)card.dataset.description=card.getAttribute('aria-label');
  card.setAttribute('aria-label',(active?'再次按下确认 · ':'')+card.dataset.description);
  if(active){
   // The selected card itself is the confirmation button. Retain the
   // element and focus across input changes and the second press.
   card.id='reward-confirm';
   card.querySelector('h3').textContent='确认 · '+card.dataset.choiceName;
   state.replaceChildren(hint('kbd',rewardKeys.confirm,'confirm'));
  }else{
   card.removeAttribute('id');
   card.querySelector('h3').textContent=card.dataset.choiceName;
   state.textContent=card.disabled?'已满阶':'';
  }
 }
 updateConfirm();
}
function updateConfirm(){
 const subtitle=$('subtitle');
 const selected=selectedIndex===null?null:selectionCards()[selectedIndex];
 const refreshed=$('buttons').querySelector('.reroll-count.refreshed');
 subtitle.textContent=selected?selected.dataset.preview||'再按所选卡确认':refreshed?'已获祝福不变':'先选 1 张卡片';
 if(selected?.dataset.preview)subtitle.textContent=subtitle.textContent.replace(' · ','\n');
 syncRewardKeys();
}
function choose(index,activate=false){
 if(!ready()||!Number.isInteger(index))return false;
 const card=selectionCards()[index];
 if(!card||card.disabled)return false;
 if(!activate||index!==selectedIndex){
  updateSelection(index);
  feel?.select();
  card.focus({preventScroll:true});
  card.scrollIntoView({block:'nearest'});
  return true;
 }
 guard.busy=true;
 if(!C.chooseOption(index)){
  guard.busy=false;
  return false;
 }
 feel?.claim();
 lastOffer=lastDiff=null;
 closeGuard();
 clearFooter();
 if(C.getState().mode==='choice')sync();
 return true;
}
function cancel(){
 if(!ready())return;
 if(selectedIndex!==null){
  selectionCards()[selectedIndex].focus();
  updateSelection(null);
 }else if(!$('buttons').querySelector('.btn-exit-muted').hidden){
  showLeave(false);
  selectionCards().find(card=>!card.disabled)?.focus();
 }else showLeave(true);
}
function choices(r){
 show('choices',r.anvil?'淬炼锻纹':r.prize?'誓约回响':'潮汐祝福');
 const grid=node('div','','reward-grid choices scroll');
 $('content').append(grid);
 const badges=r.anvil?null:resolveRefreshBadges(r);
 for(let i=0;i<3;i++){
  if(r.anvil)renderForgeCard(grid,r,i);
  else if(r.choices?.[i])renderBlessingCard(grid,r,i,badges?.[i]||null);
 }
 const footer=$('buttons');
 footer.classList.add('reward-footer');
 if(!r.anvil&&r.rerolls){
  const remaining=node('span','重抽 · 余 ','reroll-count');
  remaining.append(node('b',String(r.rerolls)));
  if(badges){
   remaining.classList.add('refreshed');
   grid.tabIndex=-1;
   grid.focus({preventScroll:true});
  }
  const refresh=action('',reroll,'btn-reroll');
  refresh.append(hint('kbd',rewardKeys.reroll,'reroll'),remaining);
  refresh.disabled=!r.rerolls;
  refresh.title=r.rerolls?'消耗 1 次刷新，重抽这三张。已拿到的祝福不变。':'刷新已用尽';
  remaining.setAttribute('role','status');
 }
 const eb=action('暂离',leaveHome);
 eb.prepend(hint('kbd',rewardKeys.back,'back'));
 eb.classList.add('btn-exit-muted');
 eb.title='按 Enter / A 保存回主界面，再按 Esc / B 返回选卡';
 eb.hidden=true;
 openGuard(r.anvil?'anvil':'choice');
 updateSelection(null);
}
function reroll(){
 if(!ready()||guard.kind!=='choice'||!C.getState().run?.rerolls)return false;
 guard.busy=true;
 if(!C.rerollChoices()){
  guard.busy=false;
  return false;
 }
 sync();
 return true;
}
return {choices,choose,reroll,cancel,leaveHome,ready,round:()=>guard};
};
