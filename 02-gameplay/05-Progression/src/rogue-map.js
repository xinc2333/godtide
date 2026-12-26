import { Rule, stream } from './rogue-data.js';

// Twelve rooms after the dock. Every row offers at least one way to grow and one risk.
const plan=[['dock'],['battle','battle','battle'],['battle','battle','event'],['battle','elite','event'],['shop','battle','vault'],['camp','elite'],['warden'],
 ['battle','battle','event'],['battle','elite','vault'],['shop','battle','elite'],['battle','event','elite'],['camp','shop'],['boss']];
const upper=['A2','A3','A4','A5','A6','A7'],lower=['B1','B2','B3','B4','B5','B6'];
export const LAST=plan.length-1,GATE=6;
export const actOf=layer=>layer<=GATE?0:layer<LAST?1:2;
const shuffle=(list,random)=>{
 const next=list.slice();
 for(let i=next.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[next[i],next[j]]=[next[j],next[i]]}
 return next;
};
function reward(random){
 const roll=random();
 return roll<.6?'boon':roll<.7?'rune':roll<.8?'crystal':roll<.89?'life':roll<.95?'tonic':'core';
}
export function chart(seed){
 const random=stream(seed^0x5bd1e995),rows=[];
 let previous='';
 for(const [layer,kinds] of plan.entries()){
  const pool=shuffle(actOf(layer)===0?upper:lower,random),schools=shuffle([0,1,2,3,4,5],random);
  const order=shuffle(kinds,random);
  rows.push(order.map((kind,index)=>{
   const node={layer,col:kinds.length===1?1:kinds.length===2?index+.5:index,kind,reward:null,school:null,room:null,event:null};
   if(kind==='battle'){
    node.reward=layer===1?'boon':reward(random);
    // Two empty rewards in a row would feel like a dead branch.
    if(node.reward!=='boon'&&previous===node.reward)node.reward='boon';
    previous=node.reward;
   }
   if(kind==='elite'||kind==='vault')node.reward='relic';
   if(kind==='warden')node.reward='core';
   if(kind==='dock')node.reward='boon';
   if(node.reward==='boon'&&kind!=='dock')node.school=schools[index];
   node.room=kind==='boss'?'B7':kind==='warden'?'A1':kind==='battle'||kind==='elite'?pool[index]:layer<=GATE?'A1':'B6';
   node.id=layer*10+index;
   return node;
  }));
 }
 for(const [layer,row] of rows.entries()){
  const next=rows[layer+1];
  for(const node of row)node.next=next?next.filter(item=>Math.abs(item.col-node.col)<=(next.length===row.length?1:1.5)).map(item=>item.id):[];
 }
 return rows;
}
export const nodeOf=(map,id)=>map[Math.floor(id/10)]?.[id%10]||null;
export const threatOf=layer=>Rule.threat[layer];
