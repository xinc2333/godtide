// The words for what a school's bond and a weapon rune do, with the numbers of the rules in force.
import { Extended, Tune } from '../../../02-gameplay/06-Balance/src/balance.js';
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

// What a blessing or relic is worth in one number: the figure, and what it counts. '#' is the value at its grade.
const BOON_GIST=[
 ['#','每秒燃烧伤害'],['+#','每击火伤'],['#','死亡爆炸伤害'],['#','特技火焰伤害'],
 ['+#','每击冰伤'],['+#','每击附加伤害'],['#','冰环伤害'],['#','全场伤害'],
 ['#','连锁闪电伤害'],['+#%','暴击率'],['#','落雷伤害'],['#','每道闪电伤害'],
 ['+#','每 25 击回血'],['+#%','伤害'],['+#','每 7 杀回血'],['+#%','生命转为伤害'],
 ['+#','每 14 秒护盾'],['#','受伤反击伤害'],['+#','生命上限'],['+#','特技护盾'],
 ['#','每 0.5 秒伤害'],['#','每枚星弹伤害'],['#','每颗流星伤害'],['#','每次星陨伤害'],
 ['#','每处火径伤害'],['+#%','燃烧目标受伤'],['−#%','燃烧敌人的伤害'],['#','余火爆炸伤害'],
 ['#','每道冰棱伤害'],['#','全场伤害'],['+#','每次击杀护盾'],['+#%','冻结目标受伤'],
 ['#','电弧伤害'],['#','每道天雷伤害'],['−0.#','每次暴击减冷却 · 秒'],['#','雷神印伤害'],
 ['#','血环伤害'],['+#','每命中一敌回血'],['#','穿身伤害'],['+#%','半血以下伤害'],
 ['#','盾击伤害'],['#','震开伤害'],['+#','终极护盾'],['#','碎盾爆发伤害'],
 ['#','星坠伤害'],['#','每颗追踪星伤害'],['+#','清空房间潮晶'],['#','引爆伤害'],
 ['#','爆炸伤害'],['+#','每秒最多回血'],['#','冻结攻击者 · 秒'],['×#','对冻结敌人的星轨伤害'],['#','连锁闪电伤害'],['+#%','半血以下星轨伤害']
];
const RELIC_GIST={
 coin:['+12','每间房潮晶'],lens:['+8%','暴击率'],flask:['+1','药剂'],boots:['+10%','移速'],whet:['+60%','第一击伤害'],gourd:['+6%','清空房间回血'],
 rope:['−15%','闪避冷却'],bell:['−15%','特技冷却'],chart:['+1','可选潮门'],tooth:['+3%','每次击杀增伤'],mirror:['+4','完美闪避回血'],anchor:['+45%','站定后一击'],
 quill:['48','每根尖刺伤害'],candle:['+35%','终极充能'],scale:['−20%','有盾时受伤'],coal:['+60%','燃烧伤害'],snow:['+40%','冻结时间'],coil:['+40%','闪电伤害'],
 fang:['+30%','所有恢复量'],orbit:['+40%','星轨伤害'],dice:['+2','刷新次数'],heart:['+60','生命上限'],twin:['18%','追加一击概率'],hour:['40%','濒死时恢复生命'],
 crown:['+25%','对强敌伤害'],lotus:['+30%','九成血以上伤害'],mask:['+40%','伤害'],purse:['×2','潮晶收入'],chain:['×2','连续闪避'],ink:['+1','祝福品阶']
};
export function runeGist(id,rune,current,next){
 const before=current>0&&current<next?String(rune.values[current-1]):'',after=String(rune.values[next-1]),hit=Tune.runeHit[id];
 if(id===5)return {figure:String(hit),label:'每 '+(before&&before!==after?before+'→':'')+after+' 次普攻的伤害'};
 const label={0:'道剑浪 · 每道 '+hit+' 伤',1:'次地震 · 每次 '+hit+' 伤',3:'支 · 每支 '+hit+' 伤',4:'支追踪'}[id]||'伤害';
 return {figure:after,label,from:before!==after?before:''};
}
export const boonGist=(id,value)=>{const [figure,label]=BOON_GIST[id];return {figure:figure.replace('#',value),label}};
export const relicGist=id=>{const [figure,label]=RELIC_GIST[id];return {figure,label}};
