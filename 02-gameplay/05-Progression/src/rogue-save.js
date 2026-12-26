import { BOONS, Book, boon, relicOf, schoolSets } from './rogue-data.js';
import { LAST, actOf, chart, nodeOf } from './rogue-map.js';

// A saved route is rebuilt from its seed. Everything a player could gain is counted again.
export function checkRogue(r,ok,int,num){
 const g=r.rogue,s=r.levelState,bool=v=>typeof v==='boolean';
 ok(g&&g.version===1&&r.mode==='extended'&&r.sluice===true&&s?.version===1);
 ok(int(g.seed,4294967295)&&Array.isArray(g.map)&&g.map.length===LAST+1&&JSON.stringify(g.map)===JSON.stringify(chart(g.seed)));
 const node=nodeOf(g.map,g.at);
 ok(node&&g.layer===node.layer&&g.kind===node.kind&&g.act===actOf(node.layer)&&['fight','reward','open','leave'].includes(g.phase));
 ok(Array.isArray(g.path)&&g.path.length===g.layer+1&&g.path.every((id,i)=>nodeOf(g.map,id)?.layer===i)&&g.path.at(-1)===g.at);
 ok(g.next===null||nodeOf(g.map,g.next)?.layer===g.layer+1);
 ok(int(g.aspect,8)&&Math.floor(g.aspect/3)===r.weapon&&int(g.aspectRank,3)&&g.aspectRank>0);
 ok(Array.isArray(g.seals)&&g.seals.length===8&&g.seals.every((v,i)=>int(v,Book.seals[i].max)));
 for(const key of ['crystals','earned','cleared','fury','serial'])ok(int(g[key],1e7));
 for(const key of ['still','hurt','roomHurt','full','drag','bulwark'])ok(num(g[key])&&g[key]>=0);
 ok(Array.isArray(g.relics)&&g.relics.length<=Book.relics.length&&new Set(g.relics).size===g.relics.length&&g.relics.every(relicOf));
 ok(int(g.flow.level,3)&&num(g.flow.value)&&g.flow.value>=0&&g.flow.value<=1&&num(g.flow.idle));
 ok(Object.values(g.t).every(num)&&Object.values(g.count).every(v=>int(v)));
 ok(Array.isArray(g.queue)&&g.queue.length<=64&&g.queue.every(q=>['t','x','y','r','n'].every(k=>num(q[k]))&&['fire','ice','bolt','blood','shield','star'].includes(q.kind)));
 ok(Array.isArray(g.pending)&&g.pending.length<=4&&g.pending.every(v=>['relic','boon'].includes(v)));
 ok(Array.isArray(g.calls)&&g.calls.length<8&&Array.isArray(g.visited)&&g.visited.length<=LAST);
 const card=c=>{ok(c&&int(c.id,BOONS-1)&&int(c.tier,3)&&(c.affix===-1||int(c.affix,5)));return boon(c.id,c.tier,c.affix)};
 r.cards=r.cards.map(card);ok(new Set(r.cards.map(c=>c.id)).size===r.cards.length);
 r.b=Array(24).fill(0);g.b={};
 for(const c of r.cards)if(c.id<24)r.b[c.id]+=c.value;else g.b[c.id]=c.value;
 r.sets=schoolSets(r.cards);
 ok(int(s.layoutSeed,4294967295)&&int(s.ticks)&&int(s.batch,9)&&int(s.transition,60)&&[1,2].includes(s.pool)&&bool(s.calm)&&bool(s.open)&&/^[AB][1-7]$/.test(s.id));
 if(g.phase==='fight'&&!s.calm)ok(Array.isArray(g.waves)&&g.waves.length<=6&&g.waves.every(w=>/^[GHLPC]{1,8}$/.test(w.codes)&&['','elite','warden',undefined].includes(w.lead)));
 for(const gate of g.gates)ok(nodeOf(g.map,gate.node)?.layer===g.layer+1&&num(gate.x)&&num(gate.y)&&num(gate.age));
 for(const spot of [g.loot,g.station])if(spot)ok(num(spot.x)&&num(spot.y)&&num(spot.age));
 for(const o of r.enemies){
  if(o.champion)ok(Array.isArray(o.champion.affixes)&&o.champion.affixes.length<=4&&o.champion.affixes.every(id=>Book.affixes.some(item=>item.id===id))&&['age','storm','ward','guard','radius'].every(k=>num(o.champion[k])));
  if(o.ward2)ok(int(o.ward2.phase,2)&&num(o.ward2.next)&&int(o.ward2.index));
 }
 const goods=g.stall;
 if(goods)for(const item of goods){ok(['relic','boon','rune','tonic','mend'].includes(item.kind)&&int(item.price,999)&&bool(item.sold));if(item.kind==='relic')ok(relicOf(item.id));if(item.kind==='boon')item.card=card(item.card)}
 const offer=g.offer;
 ok(r.status!=='choice'||offer);
 if(r.status==='play')g.offer=null;
 else if(offer.type==='boon'){ok(offer.items.length>0&&offer.items.length<=3);offer.items=offer.items.map(card)}
 else if(offer.type==='relic')ok(offer.items.length>0&&offer.items.every(relicOf));
 else if(offer.type==='rune')ok(offer.items.length>0&&offer.items.every(v=>int(v.slot,2)&&int(v.rank,3)&&v.rank===r.runes[v.slot]+1));
 else if(offer.type==='temper')ok(offer.items.length>0&&offer.items.every(v=>int(v,r.cards.length-1)));
 else if(offer.type==='event')ok(Book.events.some(item=>item.id===offer.id));
 else ok(offer.type==='shop'&&goods||offer.type==='camp');
}
