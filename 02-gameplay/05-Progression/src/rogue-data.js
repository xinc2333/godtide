import table from '../data/rogue.json' with {type:'json'};
import balance from '../data/rogue-balance.json' with {type:'json'};
import { Tune } from '../../06-Balance/src/balance.js';
import { card, data } from '../../../01-foundation/01-Core/src/primitives.js';

export const Book=table,Rule=balance;
export const BOONS=24+table.boons.length+table.duos.length;
export const relicOf=id=>table.relics.find(item=>item.id===id);
export const aspectsOf=weapon=>table.aspects.filter(item=>item.weapon===weapon);
// One shape for every boon. The first 24 keep the numbers of the original cards.
export function boon(id,tier=0,affix=-1){
 if(id<24){
  const base=card(id,tier,affix);
  const text=id===12?base.desc.replace('15','25'):id===16?base.desc.replace('7 秒','14 秒'):id===17?base.desc.replace('6 护盾','1 护盾'):id===19?base.desc.replace('# 护盾',base.value+' 护盾'):base.desc;
  return {...base,desc:text,slot:table.oldSlots[id]};
 }
 const duo=id>=48,row=duo?table.duos[id-48]:table.boons[id-24],fixed=duo||row.slot==='legend';
 if(fixed){tier=3;affix=-1}
 const scale=Tune.tiers[tier],value=fixed?row.n:Math.max(1,Math.round(row.n*scale));
 const trait=data.affixes[affix],v=trait?Math.round(trait.v*scale):0;
 return {id,build:duo?row.pair[0]:row.build,pair:row.pair||null,slot:duo?'duo':row.slot,name:row.name,desc:row.desc.replace('#',value),n:row.n,tier,value,affix,v,
  extra:trait?trait.name+' · '+trait.desc+' +'+v+(affix===2?'':'%'):''};
}
// Epic and mythic boons count for more layers of their school.
export const layers=item=>item.slot==='duo'?1:item.slot==='legend'?2:item.tier>=3?3:item.tier===2?2:1;
export function schoolSets(cards){
 const sets=[0,0,0,0,0,0];
 for(const item of cards){sets[item.build]+=layers(item);if(item.pair)sets[item.pair[1]]+=1}
 return sets;
}
// A private stream for the route, so fighting never changes the map.
export function stream(seed){
 let state=seed>>>0;
 return ()=>{
  state=(state+0x6d2b79f5)>>>0;
  let value=Math.imul(state^state>>>15,state|1);
  value^=value+Math.imul(value^value>>>7,value|61);
  return ((value^value>>>14)>>>0)/4294967296;
 };
}
