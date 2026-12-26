import { Book, Rule, boon, relicOf } from './rogue-data.js';

// Battle notes: what happened in each room of a voyage, kept on this machine until the player exports them.
// They live in their own slot. Losing or breaking them must never touch a save.
export const SLOT='godtide.journal.1';
const KEEP=30,TIERS=['普通','稀有','史诗','神话'];
const tenth=v=>Math.round(v*10)/10,whole=v=>Math.round(v);
// Any change to the numbers of the voyage gives a new mark, so runs from different balances are never mixed.
export const edition=(()=>{let h=2166136261;for(const c of JSON.stringify([Rule,Book.boons,Book.relics,Book.aspects]))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16).padStart(8,'0')})();
const totals=r=>({kills:r.kills,perfect:r.perfectDodges||0,parry:r.parries||0,heals:r.heals});
const label=item=>item.name+'·'+TIERS[item.tier];
function describe(r){
 const g=r.rogue,o=g?.offer;if(!o)return null;
 const list=o.type==='boon'?o.items.map(label):o.type==='relic'?o.items.map(id=>relicOf(id).name):o.type==='rune'?o.items.map(v=>'铸纹'+(v.slot+1)+'·'+v.rank):
  o.type==='temper'?o.items.map(i=>r.cards[i].name):o.type==='camp'?['休整','淬炼','铸纹']:o.type==='event'?(Book.events.find(v=>v.id===o.id)?.options||[]).map(v=>v.name||v.do):
  (g.stall||[]).map(v=>(v.kind==='boon'?label(v.card):v.kind==='relic'?relicOf(v.id).name:v.kind)+' '+v.price);
 return {layer:g.layer,type:o.type,id:o.id,list};
}

export function createJournal({storage,probe=()=>({}),clock=()=>Date.now()}){
 let book=null,dirty=false,asked=0;
 function load(){
  if(book)return book;
  try{const raw=JSON.parse(storage.getItem(SLOT)||'null');if(raw?.version===1&&Array.isArray(raw.runs))book=raw}catch{}
  return book??={version:1,owner:Math.random().toString(36).slice(2,8).padEnd(6,'0'),runs:[]};
 }
 const nameOf=r=>r.rogue.seed+'-'+r.weapon;
 function entry(r){
  const runs=load().runs,id=nameOf(r);
  let item=runs[0]?.id===id?runs[0]:runs.find(v=>v.id===id);
  if(!item){
   const m=r.meta?.rogue;
   item={id,edition,begun:clock(),late:r.time>1,weapon:r.weapon,aspect:Book.aspects[r.rogue.aspect].name,rank:r.rogue.aspectRank,seals:r.rogue.seals.slice(),
    voyage:m?.runs??0,wins:m?.wins??0,talents:(r.heritage||[]).slice(),gear:(r.worn||[]).slice(),env:probe(),real:0,rooms:[],choices:[],last:[],result:null};
   runs.unshift(item);runs.length=Math.min(KEEP,runs.length);dirty=true;
  }
  return item;
 }
 function room(r,item){
  const g=r.rogue,now=item.rooms.at(-1);
  if(now?.at===g.at)return now;
  if(now)leave(r,now);
  const next={at:g.at,layer:g.layer,kind:g.kind,room:g.room,from:r.time,life:[whole(r.p.hp),whole(r.p.max)],low:whole(r.p.hp),fight:null,stay:0,ticks:0,crowd:0,peak:0,busy:0,hits:{},frames:[0,0,0,0],base:totals(r)};
  item.rooms.push(next);dirty=true;return next;
 }
 function leave(r,now){
  if(!now.base)return;
  const end=totals(r);
  now.stay=tenth(r.time-now.from);now.left=whole(r.p.hp);
  now.kills=end.kills-now.base.kills;now.perfect=end.perfect-now.base.perfect;now.parry=end.parry-now.base.parry;now.drank=Math.max(0,now.base.heals-end.heals);
  delete now.base;dirty=true;
 }
 return {
  // One drawn frame. `live` is false while a choice is open.
  frame(r,wall,live){
   if(r.rogue.report)return;
   const item=entry(r);item.real+=Math.min(1,wall);dirty=true;
   if(r.status==='choice')asked||=clock();
   const now=item.rooms.at(-1);
   if(!live||!now||r.rogue.phase!=='fight'||wall<=0||wall>.5)return;
   // frames, seconds, frames slower than 30 a second, longest frame in ms
   now.frames[0]++;now.frames[1]+=wall;if(wall>.034)now.frames[2]++;now.frames[3]=Math.max(now.frames[3],whole(wall*1000));
  },
  // One step of the rules, with the name of whatever hurt the player in it.
  tick(r,events,source=''){
   const item=entry(r),now=room(r,item),g=r.rogue;dirty=true;
   for(const hit of events)if(hit.type==='damageBreakdown'){
    const row=now.hits[source||'未知']??=[0,0,0];row[0]++;row[1]+=whole(hit.value);row[2]+=whole(hit.absorbed);
    if(hit.value>0){item.last.push([tenth(r.time),g.layer,source||'未知',whole(hit.value)]);if(item.last.length>6)item.last.shift()}
   }
   now.low=Math.min(now.low,whole(r.p.hp));
   if(now.fight!=null)return;
   if(g.phase!=='fight'||events.some(v=>v.type==='stageClear')){now.fight=g.kind==='dock'?0:tenth(r.time-now.from);return}
   now.ticks++;now.crowd+=r.enemies.length;now.peak=Math.max(now.peak,r.enemies.length);
   if(r.enemies.some(o=>o.wind>0||o.rush>0||o.attack>0))now.busy++;
  },
  ask:describe,
  answer(r,offer,act,index=null){
   if(!offer)return;
   entry(r).choices.push({...offer,act,took:index==null?null:offer.list[index]??index,wait:asked?tenth((clock()-asked)/1000):null});
   asked=r.status==='choice'?clock():0;dirty=true;
  },
  end(r,cause=null,result=r.status){
   const item=entry(r);if(item.result)return;
   const now=item.rooms.at(-1);if(now)leave(r,now);
   asked=0;
   Object.assign(item,{result,ended:clock(),layer:r.rogue.layer,time:tenth(r.time),real:tenth(item.real),cause:result==='dead'&&cause?{label:cause.label,amount:cause.amount}:null,
    cards:r.cards.map(label),relics:r.rogue.relics.map(id=>relicOf(id).name),runes:r.runes.slice(),sets:r.sets.slice(),peak:whole(r.peak||0),hurt:whole(r.rogue.hurt),ash:r.rogue.report?.ash??0});
   dirty=true;
  },
  store(){if(!dirty||!book)return false;storage.setItem(SLOT,JSON.stringify(book));dirty=false;return true},
  count:()=>load().runs.filter(v=>v.result).length,
  dump(extra={}){
   const {owner,runs}=load();
   return {name:'godtide-'+owner+'-'+new Date(clock()).toISOString().slice(0,10)+'.json',text:JSON.stringify({version:1,owner,made:clock(),edition,...extra,runs},null,1)};
  }
 };
}
