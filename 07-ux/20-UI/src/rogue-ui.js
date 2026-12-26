import * as Glyphs from './glyphs.js';
import { routeChart } from './rogue-chart.js';
import { RouteKit } from './rogue-kit.js';
import { describeBond, runeBenefit } from './review-rewards.js';
import { Rogue, Book, Rule, nodeOf, LAST, actOf } from '../../../02-gameplay/05-Progression/src/rogue.js';
import { layers, relicOf, aspectsOf, boon as boonOf, BOONS } from '../../../02-gameplay/05-Progression/src/rogue-data.js';
import { archive, sealPoints } from '../../../02-gameplay/05-Progression/src/rogue-meta.js';
import { Stages } from '../../../03-world/08-Level/src/progress.js';

const TIERS=['普通','稀有','史诗','神话'],ROMAN=['','Ⅰ','Ⅱ','Ⅲ'],GUARD=600;
const KINDS=['铆工','猎犬','掌灯者'];
const pct=v=>Math.round(v*100)+'%',G=Rule.growth;
const growth={
 talents:['+'+G.life,'+'+G.power+'%','+'+pct(G.crit),'−'+pct(G.dash),'−'+pct(G.special),'+1','+1','45%'],
 gear:['伤害 +'+G.gearPower+'%','攻速 +'+G.haste+'%','暴击伤害 +'+pct(G.critMult),'生命 +'+G.gearLife,'减伤 '+pct(G.armor),'移速 +'+pct(G.gearSpeed),'终极充能 +'+pct(G.charge),'史诗以上概率 +'+pct(G.luck),'进场护盾 +'+G.guard]
};
const FACE={calm:0,keen:1,shout:2,wary:3,wince:4,sad:5,wow:6,smile:7};

export const RogueUI=({C,D,S,$,node,button,action,show,sync,home,again,notify,refresh,open,back,feel,usingPad,key,celebrate,tabs,currency})=>{
const still=matchMedia('(prefers-reduced-motion: reduce)');
const make=(cls,...items)=>{const el=node('div','',cls);el.append(...items.filter(Boolean));return el};
const icon=(id,cls='')=>Glyphs.glyphNode(id,'rg-glyph '+cls);
const art=id=>{const el=node('div','','rg-art');el.append(Glyphs.picture(id,'blessing-art-img'));el.dataset.art=id;return el};
const face=id=>{const el=node('div','','rg-face');el.style.setProperty('--fx',FACE[id]%4);el.style.setProperty('--fy',FACE[id]>3?1:0);el.setAttribute('aria-hidden','true');return el};
function strong(tag,text,cls=''){
 const el=node(tag,'',cls);
 for(const part of text.split(/(\d+(?:\.\d+)?%?)/))el.append(/^\d/.test(part)?node('b',part):part);
 return el;
}
const run=()=>S().run;

// ---- One guarded decision at a time: 600 ms lock, first press selects, second press confirms.
let guard=null,selected=-1,kept='';
function lock(id){
 clearTimeout(guard?.timer);
 const layer=$('overlay'),same=guard?.id===id;
 guard={id,ready:same,round:{}};selected=-1;
 layer.dataset.guardState=same?'ready':'locked';layer.dataset.guardKind='choice';layer.dataset.guardMs=String(GUARD);
 if(!same){const mine=guard;guard.timer=setTimeout(()=>{if(guard===mine){mine.ready=true;layer.dataset.guardState='ready'}},GUARD)}
}
function release(){clearTimeout(guard?.timer);guard=null;selected=-1;kept='';for(const name of ['guardState','guardKind','guardMs','offer','school'])delete $('overlay').dataset[name]}
const ready=()=>!!guard?.ready;
const items=()=>[...$('content').querySelectorAll('[data-pick]')];
function select(index){
 selected=index;
 for(const item of items()){
  const on=Number(item.dataset.pick)===index;
  item.classList.toggle('is-selected',on);item.setAttribute('aria-pressed',String(on));
  item.querySelector('.rg-confirm')?.remove();
  if(on){const tag=node('span','再按一次'+(item.dataset.verb||'确认'),'rg-confirm');item.append(tag);item.focus({preventScroll:true})}
 }
 feel?.select?.();
}
function choose(index){
 if(!ready())return;
 const item=items().find(item=>Number(item.dataset.pick)===index);
 if(!item||item.disabled)return;
 if(item.getAttribute('aria-disabled')==='true'){notify(item.dataset.reason||'现在不能选择');return}
 if(selected!==index)return select(index);
 feel?.claim?.();flare(item);
 if(!C.pickOffer(index))notify('现在不能选择');
}
// The chosen plate leaves a flash behind, so a decision never just vanishes.
function flare(item){
 if(still.matches)return;
 const at=item.getBoundingClientRect(),el=node('div','','rk-flare');
 el.style.cssText='left:'+at.left+'px;top:'+at.top+'px;width:'+at.width+'px;height:'+at.height+'px';
 if(item.dataset.school)el.dataset.school=item.dataset.school;
 el.addEventListener('animationend',()=>el.remove());document.body.append(el);
}
// Numbers on a report run up to their value.
function count(el,to,format=String){
 if(still.matches||!(to>0)){el.textContent=format(to);return el}
 const from=performance.now()+260,span=720;el.textContent=format(to);
 const step=now=>{if(!el.isConnected)return;const u=Math.max(0,Math.min(1,(now-from)/span));el.textContent=format(Math.round(to*(1-(1-u)**3)));if(u<1)requestAnimationFrame(step)};
 requestAnimationFrame(step);return el;
}
$('content').addEventListener('pointermove',event=>{
 const card=event.target.closest?.('.rg-card');if(!card||still.matches)return;
 const at=card.getBoundingClientRect();
 card.style.setProperty('--ry',((event.clientX-at.left)/at.width-.5).toFixed(3));card.style.setProperty('--rx',((event.clientY-at.top)/at.height-.5).toFixed(3));
});
function pick(parent,index,cls,...parts){
 const item=button(parent,'',()=>choose(index),'rg-pick '+cls);
 item.dataset.pick=String(index);item.setAttribute('aria-pressed','false');
 item.append(node('kbd',String(index+1),'rg-key'),...parts.filter(Boolean));
 return item;
}
function bond(r,item,change=layers(item)){
 const have=r.sets[item.build],after=have+change,school=D.builds[item.build],row=node('footer','','rg-bond');
 const hit=school.bonds.find(step=>have<step.need&&after>=step.need),next=school.bonds.find(step=>after<step.need);
 const track=make('rg-track',...Array.from({length:9},(_,i)=>node('i','',i<have?'on':i<after?'new':'')));
 for(const step of school.bonds)track.children[step.need-1].classList.add('knot');
 row.append(icon('school-'+item.build),node('span',school.name),track);
 const note=hit?'激活「'+hit.name+'」'+describeBond(item.build,hit):next?'再 '+(next.need-after)+' 层激活「'+next.name+'」':'流派已满';
 return [row,node('small',note,'rg-next'+(hit?' hit':''))];
}
function boonCard(parent,index,r,item,extra){
 const school=item.slot==='duo'?D.builds[item.pair[0]].name+' × '+D.builds[item.pair[1]].name:D.builds[item.build].name;
 const head=make('rg-tags',node('b',item.slot==='duo'?'双生':item.slot==='legend'?'传说':TIERS[item.tier],'rg-tier'),node('span',item.slot==='duo'||item.slot==='legend'?school:Book.slots[item.slot],'rg-slot'));
 const card=pick(parent,index,'rg-card',art('boon-'+item.id),head,node('h3',item.name),strong('p',item.desc),item.extra?node('em',item.extra,'rg-affix'):null,...(extra||bond(r,item)));
 card.dataset.tier=String(item.tier);card.dataset.school=String(item.build);
 card.setAttribute('aria-label',(index+1)+' '+school+' '+item.name+' '+head.textContent+' '+item.desc);
 return card;
}
function relicCard(parent,index,id,extra){
 const item=relicOf(id),card=pick(parent,index,'rg-card rg-relic',art('relic-'+id),make('rg-tags',node('b',Book.relicRanks[item.rank],'rg-tier'),node('span','遗物','rg-slot')),node('h3',item.name),strong('p',item.desc),extra);
 card.dataset.rank=String(item.rank);card.dataset.tier=String([0,1,3,2][item.rank]);
 card.setAttribute('aria-label',(index+1)+' 遗物 '+item.name+' '+item.desc);
 return card;
}
const wealth=r=>make('rg-purse',make('chip',icon('cur-crystal'),node('b',String(r.rogue.crystals)),node('span','潮晶')),make('chip',icon('reward-life'),node('b',Math.ceil(r.p.hp)+'/'+r.p.max),node('span','生命')),make('chip',icon('hud-heal'),node('b','×'+r.heals),node('span','药剂')));
function leaveButton(){const item=action('保存并离开',home,'quiet btn-exit-muted');item.dataset.role='exit'}
const flavour={0:'余火不熄，向前烧去。',1:'水停下来的时候，最锋利。',2:'先听见的人，已经晚了。',3:'它记得你流过的每一滴。',4:'挡住，然后还回去。',5:'潮水之上，还有别的潮汐。'};
const screens={
 boon(r,o){
  const dock=o.source==='dock',school=o.school==null?null:D.builds[o.school];
  title(school?school.name+'的祝福':dock?'启程的祝福':'史诗祝福',school?flavour[o.school]:dock?'三个流派各递来一份力量，先选一条路。':'誓言已被听见。');
  const grid=cards();o.items.forEach((item,index)=>boonCard(grid,index,r,item));
  if(!r.rogue.relics.includes('ink')){
   const again=action('刷新',()=>{if(ready()&&r.rerolls)C.rerollOffer()},'btn-reroll');again.prepend(icon('ui-reroll'));again.append(node('b','×'+r.rerolls),hint('reroll'));again.disabled=!r.rerolls;
  }
  pass('放弃，换 18 潮晶');
 },
 relic(r,o){
  title(o.source==='vault'?'秘藏':o.source==='warden'?'闸卫的遗物':'战利品','带走一件，它会陪你到这一局结束。');
  const grid=cards();o.items.forEach((id,index)=>relicCard(grid,index,id));pass('放弃，换 18 潮晶');
 },
 rune(r,o){
  title('铸纹','强化'+D.weapons[r.weapon].name+'的一条技法。');
  const grid=cards();
  for(const [index,item] of o.items.entries()){
   const id=r.weapon*3+item.slot,rune=D.runes[id];
   const card=pick(grid,index,'rg-card rg-rune',art('rune-'+id),make('rg-tags',node('b',ROMAN[item.rank]+' 阶','rg-tier'),node('span',rune.skill,'rg-slot')),node('h3',rune.name),strong('p',C.formatRune(id,item.rank).desc),node('small',item.rank>1?'由 '+ROMAN[item.rank-1]+' 阶提升 · '+runeBenefit(id,rune,item.rank-1,item.rank):runeBenefit(id,rune,0,1),'rg-next'));
   card.dataset.tier=String(item.rank);
  }
  pass(r.rogue.back?'返回':'放弃，换 18 潮晶');
 },
 temper(r,o){
  title('淬炼','选一项祝福，提升一阶。');
  const grid=cards();
  for(const [index,slot] of o.items.entries()){
   const old=r.cards[slot],next=boonOf(old.id,old.tier+1,old.affix);
   const card=boonCard(grid,index,r,next,[node('small',TIERS[old.tier]+' → '+TIERS[next.tier]+' · 流派 '+r.sets[old.build]+' → '+(r.sets[old.build]+layers(next)-layers(old))+' 层','rg-next hit')]);
   card.dataset.verb='淬炼';
  }
  pass('返回');
 },
 camp(r){
  title('营火','火堆只够做一件事。');
  const p=r.p,grid=cards('rg-three'),heal=Math.round(p.max*Rule.camp.rest);
  const rows=[['room-camp','休整','恢复 '+heal+' 生命（现在 '+Math.ceil(p.hp)+'/'+p.max+'）',p.hp<p.max,'生命已满'],['forge-beam','淬炼','从三项祝福中选一项，提升一阶',Rogue.temperable(r).length>0,'没有可淬炼的祝福'],['reward-rune','铸纹','为'+D.weapons[r.weapon].name+'刻一道铸纹',r.runes.some(rank=>rank<3),'铸纹已全部刻满']];
  rows.forEach(([id,name,text,ok,reason],index)=>{
   const card=pick(grid,index,'rg-deed',icon(id,'big'),node('h3',name),strong('p',text));card.dataset.verb=name;
   if(!ok){card.setAttribute('aria-disabled','true');card.dataset.reason=reason}
  });
  side('wary');pass('先离开');
 },
 shop(r){
  title('潮商','潮落时开张，潮起时收摊。');
  const g=r.rogue,grid=cards('rg-shop'),price=item=>{const tag=make('rg-price',icon('cur-crystal'),node('b',item.sold?'已售':String(item.price)));return tag};
  g.stall.forEach((item,index)=>{
   let card;
   if(item.kind==='relic')card=relicCard(grid,index,item.id,price(item));
   else if(item.kind==='boon')card=boonCard(grid,index,r,item.card,[price(item)]);
   else{
    const [id,name,text]={rune:['reward-rune','铸纹','为'+D.weapons[r.weapon].name+'选一道铸纹'],tonic:['reward-tonic','药剂','随身药剂 +1'],mend:['reward-life','热汤','恢复 30% 生命']}[item.kind];
    card=pick(grid,index,'rg-card rg-plain',make('rg-art',icon(id,'big')),node('h3',name),strong('p',text),price(item));
   }
   card.dataset.verb='购买';card.classList.toggle('sold',item.sold);
   const short=!item.sold&&g.crystals<item.price,full=item.kind==='mend'&&r.p.hp>=r.p.max;
   if(item.sold||short||full){card.setAttribute('aria-disabled','true');card.dataset.reason=item.sold?'已经买下':full?'生命已满':'潮晶不足，还差 '+(item.price-g.crystals)}
   card.classList.toggle('short',short);
  });
  const cost=Rogue.price(r,Rule.price.restock),more=action('补货',()=>{if(ready()&&g.crystals>=cost)C.rerollOffer()},'btn-reroll');
  more.prepend(icon('ui-reroll'));more.append(node('b',cost+' 潮晶'),hint('reroll'));more.disabled=g.crystals<cost;
  side('smile');pass('离开');
 },
 event(r,o){
  const row=Book.events.find(item=>item.id===o.id);
  title(row.name,row.text);
  const box=make('rg-event',art('event-'+row.id)),list=make('rg-options');box.append(list);$('content').append(box);
  Rogue.eventOptions(r).forEach((item,index)=>{
   const card=pick(list,index,'rg-option',node('h3',item.label),strong('p',item.desc));
   if(!item.ready){card.setAttribute('aria-disabled','true');card.dataset.reason='潮晶不足'}
  });
  pass('先离开');
 }
};
function hint(id){const cap=node('kbd',usingPad()?({reroll:'X',back:'B'})[id]:({reroll:'R',back:'Esc'})[id]);cap.dataset.hintAction=id;return cap}
function title(text,sub){$('headline').textContent=text;$('subtitle').textContent=sub}
function cards(cls=''){const grid=node('div','','rg-cards '+cls);$('content').append(grid);return grid}
function side(mood){$('content').prepend(face(mood))}
function pass(label){const item=action(label,()=>{if(ready())C.skipOffer()},'btn-back rg-pass');item.append(hint('back'))}
function offer(r=run()){
 const o=r?.rogue?.offer;if(!o)return;
 const id=[r.rogue.at,r.rogue.serial,o.type,r.rogue.back||''].join('/');
 show('choices');
 const layer=$('overlay');layer.dataset.menu='offer';layer.dataset.offer=o.type;
 if(o.school!=null)layer.dataset.school=String(o.school);else delete layer.dataset.school;
 $('content').className='rg-offer';
 screens[o.type](r,o);
 $('content').prepend(wealth(r));leaveButton();
 lock(id);kept=id;
}
const rewards={
 choose,ready,round:()=>guard?.round,reroll(){if(ready()){const o=run()?.rogue?.offer;if(o?.type==='boon'||o?.type==='shop'){if(!C.rerollOffer())notify(o.type==='shop'?'潮晶不足':'没有刷新次数')}}},
 cancel(){
  if(!ready())return;
  if(selected>=0){const was=selected;select(-1);items()[was]?.focus();return}
  const type=run()?.rogue?.offer?.type;
  if(['shop','camp','event','temper'].includes(type))C.skipOffer();else notify('选一项，或放弃换潮晶');
 },
 leaveHome(){this.cancel()}
};

// ---- What the run has become: heroine, numbers, route, boons and relics.
function statRows(r){
 const p=r.p,g=r.rogue;
 return [['生命',Math.ceil(p.hp)+' / '+p.max],['伤害',Math.round(p.power)+'%'],['暴击',Math.round(p.crit*100)+'%'],['暴伤',Math.round(p.critMult*100)+'%'],['攻速',Math.round(p.haste)+'%'],['移速',Math.round(p.speed)+''],['特技冷却',p.cdMax.toFixed(1)+'s'],['闪避冷却',p.dashMax.toFixed(2)+'s'],['终极充能',Math.round(p.charge*100)+'%']];
}
function build(r,note){
 const box=node('div','','rg-build scroll'),tell=(name,text)=>{note.replaceChildren(node('b',name),strong('span',text))};
 const chip=(id,name,text,cls='',data={})=>{const el=node('button','','rg-chip '+cls);el.type='button';el.append(icon(id));Object.assign(el.dataset,data);el.title=name+'：'+text;el.setAttribute('aria-label',el.title);for(const type of ['focus','pointerenter','click'])el.addEventListener(type,()=>tell(name,text));return el};
 const schools=D.builds.map((school,index)=>({school,index,count:r.sets[index],list:r.cards.filter(item=>item.build===index||item.pair?.includes(index))})).filter(row=>row.count).sort((a,b)=>b.count-a.count);
 for(const row of schools){
  const line=make('rg-school');line.dataset.school=String(row.index);
  const track=make('rg-track',...Array.from({length:9},(_,i)=>node('i','',i<row.count?'on':'')));for(const step of row.school.bonds)track.children[step.need-1].classList.add('knot');
  const active=row.school.bonds.filter(step=>row.count>=step.need);
  line.append(make('rg-school-head',icon('school-'+row.index),node('b',row.school.name),node('span',row.count+' 层'),track,node('small',active.length?active.map(step=>step.name).join(' · '):'下一层级「'+row.school.bonds[0].name+'」需 3 层')));
  line.append(make('rg-chips',...row.list.map(item=>chip('boon-'+item.id,item.name+' · '+(item.slot==='duo'?'双生':item.slot==='legend'?'传说':TIERS[item.tier]),item.desc+(item.extra?' '+item.extra:''),'boon',{tier:item.tier,school:item.build}))));
  box.append(line);
 }
 if(!schools.length)box.append(node('p','还没有祝福。先去打一场。','rg-empty'));
 const gear=make('rg-chips');
 for(const id of r.rogue.relics)gear.append(chip('relic-'+id,relicOf(id).name,relicOf(id).desc,'relic',{rank:relicOf(id).rank}));
 r.runes.forEach((rank,slot)=>{if(rank){const id=r.weapon*3+slot;gear.append(chip('rune-'+id,D.runes[id].name+' '+ROMAN[rank],C.formatRune(id,rank).desc,'rune'))}});
 if(gear.children.length)box.append(make('rg-gear',node('b','遗物与铸纹'),gear));
 return box;
}
function voice(r,win){
 const g=r.rogue,m=archive(S().meta),set=win?g.report.seals?'sealed':'win':m.runs<2?'first':['warden','boss','elite'].includes(g.kind)?g.kind:g.act?'down':'up';
 const list=Book.voices[set];return list[(r.seed+m.runs)%list.length];
}
function heroCard(r,mood='calm',line=''){
 const g=r.rogue,f=Rule.flow,level=g.flow.level,aspect=Book.aspects[g.aspect],card=make('rg-hero');
 const list=node('dl','','rg-stats');for(const [name,value] of statRows(r)){list.append(node('dt',name),node('dd',value))}
 card.append(face(mood),make('rg-name',node('b','Lensi'),node('span','巡潮者')),make('rg-arm',icon('weapon-'+r.weapon,'wide'),node('b',D.weapons[r.weapon].name),node('span',aspect.name+' '+ROMAN[g.aspectRank])));
 if(line)card.append(node('p',line,'rg-voice'));
 else{const bonus=[f.damage[level]>1&&'伤害 +'+pct(f.damage[level]-1),f.pace[level]>1&&'攻速 +'+pct(f.pace[level]-1),f.crit[level]&&'暴击 +'+pct(f.crit[level])].filter(Boolean).join(' · ');
  const trait=make('rg-trait',node('b',Book.trait.name+(level?' '+(level===3?'满潮':ROMAN[level]):'')),node('span',bonus||'命中推高，受伤降级'));trait.title=Book.trait.desc;card.append(trait)}
 card.append(list);
 return card;
}
function sheet(r){
 const box=make('rg-sheet'),note=node('p','','rg-note');note.append(node('span','移到祝福或遗物上查看效果'));
 const chartBox=node('div','','rg-chart-box');chartBox.innerHTML=routeChart(r.rogue);
 box.append(heroCard(r,r.p.hp<r.p.max*.35?'wince':'calm'),make('rg-main',chartBox,build(r,note),note));
 return box;
}
// What the next departure could be about: the nearest upgrades and the nearest milestone.
function goals(){
 const meta=S().meta,m=archive(meta),list=[];
 const go=target=>()=>{home();$('talents').click();if(target)$(target)?.click()};
 const rows=[...D.talents.map((item,i)=>({name:item.name,gain:growth.talents[i],glyph:'talent-'+i,cost:C.getUpgradeCost('talent',i)})),...D.gear.map((item,i)=>({name:item.name,gain:growth.gear[i],glyph:'gear-'+i,cost:C.getUpgradeCost('gear',i),target:'workshop'}))].filter(row=>row.cost).sort((a,b)=>a.cost.ash-b.cost.ash);
 const ready=rows.filter(row=>meta.ash>=row.cost.ash&&meta.core>=(row.cost.core||0));
 for(const row of ready.slice(-1))list.push([row.glyph,'可以升级「'+row.name+'」',row.gain,go(row.target),'now']);
 if(!ready.length&&rows[0])list.push([rows[0].glyph,'再攒 '+(rows[0].cost.ash-meta.ash)+' 余烬','升级「'+rows[0].name+'」 '+rows[0].gain,go(rows[0].target),'']);
 if(forgeable(meta))list.push(['ui-aspects','可以铸造武器形态','神核 '+meta.core,go('aspects'),'now']);
 const mark=Book.marks.find(item=>!m.marks.includes(item.id));
 if(mark)list.push(['mark-'+mark.id,'下一座里程碑「'+mark.name+'」',mark.desc+' · 神核 +'+mark.core,go('annals'),'']);
 const box=make('rk-goals');
 for(const [glyph,name,text,act,cls] of list.slice(0,3)){const el=button(box,'',act,'rk-goal '+cls);el.append(icon(glyph),node('b',name),node('span',text))}
 return box;
}
// Battle notes leave the machine only as a file the player saves by hand.
function exportNotes(){
 const file=C.exportJournal();
 if(!file)return notify('这次没有战报可以导出');
 const link=node('a'),url=URL.createObjectURL(new Blob([file.text],{type:'application/json'}));
 link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
 notify('战报已存到下载文件夹');
}
function voyage(r,win){
 const g=r.rogue,report=g.report;
 show('result',win?'潮退了':'沉入潮底');
 $('overlay').dataset.outcome=win?'win':'loss';$('overlay').dataset.menu='voyage';
 $('subtitle').textContent=win?'深潮王座已经安静下来。':'倒在第 '+g.layer+' 间 · '+Book.acts[g.act].name+(r.fatalCause?' · '+r.fatalCause.label+' −'+r.fatalCause.amount:'');
 const box=make('rg-sheet rg-voyage'),note=node('p','','rg-note');note.append(node('span','移到祝福或遗物上查看效果'));
 const chartBox=node('div','','rg-chart-box');chartBox.innerHTML=routeChart(g,{live:false});
 const clock=value=>Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0');
 const facts=make('rg-facts',...[['用时',Math.floor(r.time),clock],['击破',r.kills],['完美闪避',r.perfectDodges],['反击',r.parries],['最高一击',Math.round(r.peak)],['承受伤害',Math.round(g.hurt)]].map(([name,value,format])=>make('',node('span',name),count(node('b'),value,format))));
 const loot=make('rg-loot',make('chip gain',icon('cur-ash'),count(node('b'),report.ash,value=>'+'+value),node('span','余烬')),make('chip gain',icon('cur-core'),count(node('b'),report.core,value=>'+'+value),node('span','神核')));
 if(report.seals)loot.append(make('chip',icon('ui-seals'),node('b',report.seals+' 点'),node('span','潮印')));
 for(const id of report.marks){const mark=Book.marks.find(item=>item.id===id);loot.append(make('chip mark',icon('mark-'+id),node('b','潮志「'+mark.name+'」'),node('span','神核 +'+mark.core)))}
 box.append(heroCard(r,win?'smile':'sad',voice(r,win)),make('rg-main',facts,chartBox,build(r,note),note,make('rk-spoils',loot,goals())));
 $('content').append(box);
 action('再次启程',again,true);
 const grow=action('养成',()=>{home();$('talents').click()},'result-upgrade');grow.prepend(icon('ui-talents'));
 action('导出战报',exportNotes,'export-notes').title='每间房的用时、受伤来源、选择和帧率，只存在这台电脑里';
 action('返回主页',home,'back');
}

// ---- Between runs: weapon aspects, seals and the logbook.
function aspects(weapon=S().meta.weapon){
 if(typeof weapon!=='number')weapon=S().meta.weapon;
 const meta=S().meta,m=archive(meta);
 show('aspects','武器形态');$('content').append(currency(meta));
 const list=make('rg-aspects scroll');
 D.weapons.forEach((arm,index)=>{
  const row=make('rg-aspect-row'),plate=make('rg-aspect-arm');plate.append(Glyphs.picture('arm-'+index,'arm'),node('b',arm.name),node('span',arm.type));row.append(plate);
  for(const item of aspectsOf(index)){
   const rank=m.ranks[item.id],cost=C.getAspectCost(item.id),worn=m.aspect[index]===item.id,rich=cost&&meta.core>=cost.core&&meta.ash>=cost.ash;
   const box=make('rg-aspect'+(worn?' worn':'')+(rank?'':' locked'));
   const wear=button(box,'',()=>{if(!rank)return notify('先用神核解锁这个形态');if(C.selectAspect(item.id)){refresh(aspects);feel?.claim?.();celebrate(0,'换装',$('content').querySelectorAll('.rg-aspect')[item.id])}},'rg-wear');
   wear.append(icon('aspect-'+item.id),make('',node('b',item.name+(rank?' '+ROMAN[rank]:'')),strong('p',item.values[0]||rank>1?item.desc.replace('#',item.values[Math.max(0,rank-1)]):item.desc.split('。')[0]+'。升阶后普攻伤害提高。')),node('em',worn?'使用中':rank?'使用':'未解锁'));
   wear.setAttribute('aria-pressed',String(worn));
   if(cost){const up=button(box,'',()=>{const done=C.forgeAspect(item.id);if(!done)notify('神核或余烬不足');refresh(aspects);if(done)celebrate(0,rank?ROMAN[rank+1]+' 阶':'已解锁',$('content').querySelectorAll('.rg-aspect')[item.id])},'rg-forge'+(rich?' rich':''));up.append(node('span',rank?'升到 '+ROMAN[rank+1]+' · '+(item.desc.match(/[^，。]*#[^，。]*/)?.[0].replace('#',item.values[rank])||''):'解锁'),make('',icon('cur-core'),node('b',String(cost.core))),cost.ash?make('',icon('cur-ash'),node('b',String(cost.ash))):'')}
   else box.append(node('span','已满阶','rg-forge done'));
   row.append(box);
  }
  list.append(row);
 });
 $('content').append(list);tabs(meta);
}
function sealsPage(){
 const meta=S().meta,m=archive(meta),points=sealPoints(m.seals);
 show('seals','潮印');
 $('content').append(currency(meta),node('p',m.wins?'自愿承受的苦难。每一点让余烬结算提高 12%。当前 '+points+' 点，最高通关 '+m.sealBest+' 点。':'首次通关后开放。潮印让敌人更强，也让余烬更多。','rg-lead'));
 const grid=make('rg-seals scroll');
 Book.seals.forEach((item,index)=>{
  const level=m.seals[index],card=button(grid,'',()=>{if(!m.wins)return notify('首次通关后开放');C.setSeal(index,level>=item.max?0:level+1);refresh(sealsPage)},'rg-seal'+(level?' on':''));
  card.append(icon('seal-'+index),make('',node('b',item.name),strong('p',item.desc)),make('rg-pips',...Array.from({length:item.max},(_,i)=>node('i','',i<level?'on':''))));
  card.setAttribute('aria-label',item.name+' '+item.desc+' '+level+'/'+item.max);card.classList.toggle('locked',!m.wins);
 });
 $('content').append(grid);tabs(meta);
}
function annals(){
 const meta=S().meta,m=archive(meta);
 show('annals','潮志');
 const list=make('rg-annals scroll'),note=node('p','','rg-note');note.append(node('span','移到条目上查看效果'));
 const tell=(el,name,text)=>{for(const type of ['focus','pointerenter'])el.addEventListener(type,()=>note.replaceChildren(node('b',name),strong('span',text)));el.title=name+'：'+text;el.setAttribute('aria-label',el.title);return el};
 const time=m.best?Math.floor(m.best/60)+':'+String(m.best%60).padStart(2,'0'):'—';
 list.append(make('rg-facts',...[['出发',m.runs],['通关',m.wins],['最深',m.deepest+' / '+LAST],['最快',time],['最高潮印',m.sealBest]].map(([name,value])=>make('',node('span',name),node('b',String(value))))));
 const marks=make('rg-marks');
 for(const item of Book.marks){const done=m.marks.includes(item.id),el=make('rg-mark'+(done?' done':''),icon('mark-'+item.id),make('',node('b',item.name),node('p',item.desc)),make('rg-core',icon('cur-core'),node('b',String(item.core))));marks.append(el)}
 list.append(node('h3','里程碑'),marks);
 const seen=m.boons.filter(Boolean).length,boons=make('rg-library');
 for(const [index,school] of D.builds.entries()){
  const row=make('rg-chips');row.dataset.school=String(index);row.append(icon('school-'+index,'lead'));
  for(let id=0;id<48;id++){const item=boonOf(id);if(item.build!==index)continue;const known=m.boons[id],el=node('button','','rg-chip boon'+(known?'':' unknown'));el.type='button';el.dataset.school=String(index);el.append(icon(known?'boon-'+id:'ui-lock'));tell(el,known?item.name+' · '+Book.slots[item.slot]:'未见过的祝福',known?item.desc:'在'+school.name+'的潮门后寻找');row.append(el)}
  boons.append(row);
 }
 const duo=make('rg-chips');duo.append(icon('reward-boon','lead'));
 for(const item of Book.duos){const known=m.boons[item.id],el=node('button','','rg-chip boon duo'+(known?'':' unknown'));el.type='button';el.dataset.tier='3';el.append(icon(known?'boon-'+item.id:'ui-lock'));tell(el,known?item.name+' · 双生':'未见过的双生祝福',known?item.desc:D.builds[item.pair[0]].name+'与'+D.builds[item.pair[1]].name+'各 2 层后出现');duo.append(el)}
 boons.append(duo);
 const relics=make('rg-chips');
 for(const item of Book.relics){const known=m.relics.includes(item.id),el=node('button','','rg-chip relic'+(known?'':' unknown'));el.type='button';el.dataset.rank=String(item.rank);el.append(icon(known?'relic-'+item.id:'ui-lock'));tell(el,known?item.name+' · '+Book.relicRanks[item.rank]:'未见过的遗物',known?item.desc:'在精英、潮商与秘藏中寻找');relics.append(el)}
 list.append(node('h3','祝福 '+seen+' / '+BOONS),boons,node('h3','遗物 '+m.relics.length+' / '+Book.relics.length),relics);
 if(m.history.length){
  const past=make('rg-history');
  for(const row of m.history)past.append(make('rg-past '+row.outcome,icon('weapon-'+row.weapon),node('b',row.outcome==='win'?'通关':'第 '+row.layer+' 间'),node('span',(row.school>=0?D.builds[row.school].name:'未成形')+' · '+row.cards+' 祝福 · '+row.relics+' 遗物'+(row.seals?' · 潮印 '+row.seals:'')),node('em',Math.floor(row.time/60)+':'+String(row.time%60).padStart(2,'0'))));
  list.append(node('h3','最近的航程'),past);
 }
 const kept=C.journalCount();
 if(kept){
  const row=make('rg-notes',node('p','这台电脑记下了 '+kept+' 次航程：每间房的用时、受伤来源、选择和帧率。只有你导出的文件会离开这台电脑。'));
  button(row,'导出战报',exportNotes,'export-notes');list.append(node('h3','战报'),row);
 }
 $('content').append(list,note);tabs(meta);
}
function rig(weapon){
 const saved=S().savedRun;
 if(saved){
  const row=make('rg-rig'),g=saved.rogue,text=g?(g.layer?'第 '+g.layer+' 间 · ':'渡口 · ')+saved.cards.length+' 祝福 · '+g.relics.length+' 遗物':'十四闸挑战';
  row.append(make('rg-rig-item rg-saved',icon('ui-map'),node('span','停泊的航程'),node('b',text)));
  const drop=button(row,'放弃',open(()=>{show('abandon','放弃这次航程？','祝福和遗物会散去，已经走过的房间照常结算余烬。');action('保留',back,true);action('确认放弃',()=>{C.saveAndReturnHome(true);back()},'danger')}),'rg-rig-item rg-drop');drop.id='rig-drop';
  return row;
 }
 const m=archive(S().meta),item=Book.aspects[m.aspect[weapon]],row=make('rg-rig'),points=sealPoints(m.seals);
 const form=button(row,'',open(aspects),'rg-rig-item');form.id='rig-aspect';form.append(icon('aspect-'+item.id),node('span','形态'),node('b',item.name+' '+ROMAN[m.ranks[item.id]]));
 const seal=button(row,'',open(sealsPage),'rg-rig-item');seal.id='rig-seals';seal.append(icon('ui-seals'),node('span','潮印'),node('b',m.wins?points+' 点':'未开放'));
 return row;
}

// ---- Heads-up display for the route.
const top=make('rg-top'),flow=make('rg-flow'),bag=make('rg-bag'),rack=make('rg-rack'),banner=make('rg-title'),tags=make('rg-gates'),veil=node('div','','rg-veil');
for(const el of [top,rack,bag,banner,tags]){el.hidden=true;$('hud').append(el)}
$('vitals').prepend(flow);$('hud').after(veil);
flow.innerHTML='<i></i><i></i><i></i><span></span>';
const kit=RouteKit({C,D,S,$,node,key,usingPad});
let stamp='',relicStamp='',bannerUntil=0,lastCrystals=null;
function hud(r){
 const g=r?.rogue,on=!!g;
 for(const el of [top,bag,rack,tags])el.hidden=!on;flow.hidden=!on;
 $('hud').classList.toggle('is-route',on);
 if(!on){banner.hidden=true;stamp='';kit.hide();return}
 kit.update(r);
 const f=g.flow,level=f.level;
 flow.dataset.level=String(level);
 [...flow.querySelectorAll('i')].forEach((el,i)=>el.style.setProperty('--v',i<level?1:i===level?f.value.toFixed(2):0));
 flow.lastElementChild.textContent=['','潮势 Ⅰ','潮势 Ⅱ','满潮'][level];
 const next=[g.at,g.phase,g.layer].join();
 if(next!==stamp){
  stamp=next;const id=nodeOf(g.map,g.at),row=Stages.find(item=>item.id===g.room);
  top.replaceChildren(icon(id.kind==='dock'?'ui-map':'room-'+id.kind),make('rg-where',node('b',id.kind==='battle'?row.name:Book.rooms[id.kind]?.name||'渡口'),make('rg-steps',...Array.from({length:LAST},(_,i)=>{const el=node('i','',i+1<g.layer?'done':i+1===g.layer?'now':'');if(i===5||i===LAST-1)el.classList.add('gate');return el}))));
 }
 if(lastCrystals!==g.crystals){
  const gained=lastCrystals!=null&&g.crystals>lastCrystals;lastCrystals=g.crystals;
  bag.replaceChildren(make('chip',icon('cur-crystal'),node('b',String(g.crystals))));
  if(gained){bag.firstChild.classList.add('gain')}
 }
 const names=g.relics.join();
 if(names!==relicStamp){relicStamp=names;rack.replaceChildren(...g.relics.slice(-12).map(id=>{const el=icon('relic-'+id);el.dataset.rank=String(relicOf(id).rank);return el}))}
 if(!banner.hidden&&(r.time>bannerUntil||g.phase==='open'&&banner.dataset.kind==='dock'))banner.hidden=true;
 if(g.phase==='open'&&g.gates.length){
  while(tags.children.length<g.gates.length)tags.append(node('div','','rg-gate'));
  while(tags.children.length>g.gates.length)tags.lastChild.remove();
  g.gates.forEach((gate,index)=>{
   const el=tags.children[index],at=C.project(gate.x,gate.y);
   const x=Array.isArray(at)?at[0]:at.x,y=Array.isArray(at)?at[1]:at.y;
   const id=gate.node+'';
   if(el.dataset.gate!==id){
    el.dataset.gate=id;el.dataset.kind=gate.kind;if(gate.school!=null)el.dataset.school=String(gate.school);else delete el.dataset.school;
    const reward=gate.reward==='boon'?D.builds[gate.school].name+'祝福':gate.kind==='warden'?'遗物与神核':gate.reward?Book.rewards[gate.reward].name:Book.rooms[gate.kind].desc.split('，')[0].replace('。','');
    el.replaceChildren(node('b',Book.rooms[gate.kind].name),node('span',reward));
   }
   el.classList.toggle('near',gate.near);el.style.transform='translate('+x.toFixed(1)+'px,'+(y+14).toFixed(1)+'px) translate(-50%,0)';el.style.opacity=gate.age>.5?1:0;
  });
 }else if(tags.children.length)tags.replaceChildren();
}
function announce(r,event){
 const g=r.rogue,row=Stages.find(item=>item.id===g.room),kind=event.kind,act=Book.acts[g.act];
 const fight=['battle','elite'].includes(kind);
 const text=kind==='dock'?['渡口','拾起光柱里的祝福，再选一道潮门']:kind==='battle'?[row.name,row.tip]:kind==='elite'?['精英 · '+row.name,row.tip]:kind==='warden'?['铁潮闸卫','三震要向外躲，裂甲潮走缝隙']:kind==='boss'?['炽翼裁决者','深潮王座']:[Book.rooms[kind].name,Book.rooms[kind].desc];
 banner.replaceChildren(node('small',kind==='dock'?'溯潮':act.sub+' · '+act.name+' · 第 '+g.layer+' 间'),node('b',text[0]),node('span',text[1]));
 banner.classList.remove('is-clean');banner.dataset.kind=kind;banner.classList.toggle('is-calm',!['battle','elite','warden','boss'].includes(kind));banner.hidden=false;banner.style.animation='none';void banner.offsetWidth;banner.style.animation='';
 bannerUntil=r.time+(fight?2.1:kind==='warden'||kind==='boss'?1.9:3.2);
}
// The room answers when the last enemy falls: what it was, how clean it was.
function cleared(r){
 const g=r.rogue,clean=!g.roomHurt,big=g.kind==='warden'||g.kind==='boss';
 banner.replaceChildren(node('b',big?'闸口已破':'肃清'),node('span',clean?'无伤':g.kind==='elite'?'精英已倒下':'拾起光柱'));
 banner.dataset.kind='clear';banner.classList.remove('is-calm');banner.classList.toggle('is-clean',clean);banner.hidden=false;banner.style.animation='none';void banner.offsetWidth;banner.style.animation='';
 bannerUntil=r.time+1.5;
}
function sweep(){veil.classList.remove('run');void veil.offsetWidth;veil.classList.add('run')}
veil.addEventListener('animationend',()=>veil.classList.remove('run'));
C.on('gameplayEvents',({events,run:r})=>{
 if(!r?.rogue||r!==run())return;
 for(const item of events){
  if(item.type==='roomEnter')announce(r,item);
  else if(item.type==='roomClear')cleared(r);
  else if(item.type==='gateChosen')sweep();
  else if(item.type==='fortune')notify(item.text);
  else if(item.type==='relicGain')kit.gain('relic-'+item.relic,relicOf(item.relic).name,relicOf(item.relic).desc,{rank:relicOf(item.relic).rank});
  else if(item.type==='flowUp'&&item.level===3)notify('满潮');
 }
});
C.on('offerChanged',r=>{if(r===run())offer(r)});
const plate=boss=>boss.warden?{name:'铁潮闸卫'+(boss.ward2?.phase===2?' Ⅱ':''),phase:boss.ward2?.phase}:boss.champion?{name:boss.champion.affixes.map(id=>Book.affixes.find(item=>item.id===id).name).join(' · ')+' '+(boss.shellMax&&boss.kind===0?'重甲':KINDS[boss.kind]),phase:1}:null;
const forgeable=meta=>Book.aspects.some(item=>{const cost=C.getAspectCost(item.id);return cost&&meta.core>=cost.core&&meta.ash>=cost.ash});
return {growth,forgeable,offer,release,rewards,sheet,voyage,aspects,seals:sealsPage,annals,rig,hud,plate,active:()=>!!run()?.rogue,relearn:kit.forget,begin(){relicStamp='';stamp='';lastCrystals=null;kit.begin();const r=run();if(r?.rogue)announce(r,{kind:r.rogue.kind})}};
};
