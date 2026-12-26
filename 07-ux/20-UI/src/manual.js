// The guide as a wall of plates: hands first, then the fight, then the voyage.
import { glyphNode } from './glyphs.js';

export function guide({label,pad,node,execute,chapter}){
 const attack=pad?'A':'左键',special=pad?'B':'右键',move=pad?'左杆':label('move').replaceAll(' ',''),b=text=>({key:text});
 const line=parts=>{const p=node('p');for(const part of [].concat(parts))p.append(part.key?node('kbd',part.key):part);return p};
 const plate=(icon,name,text,cls='')=>{const el=node('article','','gd-plate '+cls);el.append(glyphNode(icon,'gd-icon'),node('b',name),line(text));return el};
 const block=(name,cls,items)=>{const el=node('section','','gd-block '+cls);el.append(node('h3',name),...items);return el};
 const hands=[['weapon-0','普攻','按住蓄力',attack],['hud-special','特技','兼作迎击',special],['hud-dash','闪避','可穿过攻击',label('dash')],['hud-ult','终极','潮能满时',label('ult')],['hud-heal','药剂','回复生命',label('heal')],['ui-map','移动',pad?'右杆瞄准':'鼠标瞄准',move]]
  .map(([icon,name,text,cap])=>{const el=node('article','','gd-hand');el.append(glyphNode(icon,'gd-icon'),node('kbd',cap),node('b',name),node('small',text));return el});
 const keys=node('section','','gd-more');
 keys.append(line([pad?b('方向键'):b('1 2 3'),' 选祝福　',b(label('reroll')),' 刷新　',b(pad?'Start':'Esc'),' 航路图与构筑　',pad?'':b('Tab'),pad?'':' 显隐战斗信息']),line(['红区和白边红弹要躲开。']));
 return [
  [block('操作','gd-hands',hands),keys],
  [block('战斗','',[
   plate('hud-special','迎击',['敌人闪金光时按 ',b(special),'，再按一次追击。']),
   plate('forge-break','破甲',['黄色血条是护甲。按住 ',b(attack),'，越过刻线松手。']),
   plate('hud-dash','完美闪避',['在命中前一刻闪开，随后可追击。']),
   plate('reward-crystal','潮势',['连续命中升到三级，伤害、攻速、暴击变高。受伤掉一级。']),
   plate('room-boss','处决',['首领破甲且生命低于 '+execute+'%，靠近按 ',b(special),'。']),
   plate('weapon-1','速装',['穿星装填进入金区时再按 ',b(attack),'。'])
  ])],
  [block('航程','',[
   plate('room-battle','潮门',['清空房间，拾起光柱，再选一道门。牌子写明下一间和奖励。']),
   plate('reward-boon','祝福',['同一流派 3、6、9 层激活共鸣，两派各 2 层出现双生祝福。']),
   plate('room-camp','营火',['休整、淬炼、铸纹，三选一。']),
   plate('room-shop','潮商',['用潮晶买遗物、祝福和药剂。']),
   plate('room-elite','精英',['带词缀，更凶，也更值钱。']),
   plate('cur-ash','余烬',['倒下也会结算。升级天赋、圣物和武器形态。'])
  ])]
 ][chapter];
}
