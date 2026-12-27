// Verify that preview effects are expressed in the same units as production.
const assert=require('node:assert/strict');
const {Engine}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const {Archive}=require('../../../02-gameplay/05-Progression/src/records.js');
const {describeBond,runeGist,boonGist,relicGist}=require('../../../07-ux/20-UI/src/bonds.js');
const scope=weapon=>Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
let upgrades=0;
for(let id=0;id<9;id++)for(let rank=1;rank<=3;rank++){
 const rune={...Archive.data.rune(id,rank),desc:'The translation has no numeric data.'};
 const gist=runeGist(id,rune,rank-1,rank),text=[gist.from,gist.figure,gist.label].join(' ');
 assert(!/undefined|NaN|共/.test(text));
 assert(text.includes(String(rune.values[rank-1])));
 if(rank>1&&rune.values[rank-1]!==rune.values[rank-2])assert(text.includes(String(rune.values[rank-2])));
 if([0,1,3,5].includes(id))assert(text.includes(String({0:88,1:135,3:33,5:118}[id])));
 upgrades++;
}
console.log('PASS decisions',upgrades,'rune ranks');
// The big number on a card is the number in its own sentence, at every grade.
const {Book,BOONS,boon}=require('../../../02-gameplay/05-Progression/src/rogue-data.js');
const said=(gist,desc)=>{const [n]=gist.figure.match(/[\d.]+/);assert(gist.label&&!/undefined|NaN|#/.test(gist.figure+gist.label));return new RegExp('(?<![\\d.])'+n.replace('.','\\.')+'(?![\\d.])').test(desc)};
const words=new Set([51]);// 冰星环 says 翻倍
for(let id=0;id<BOONS;id++)for(let tier=0;tier<4;tier++){const item=boon(id,tier);assert(words.has(id)||said(boonGist(id,item.value),item.desc),item.name+' '+item.desc)}
for(const item of Book.relics)assert(said(relicGist(item.id),item.desc)||['chart','purse','chain'].includes(item.id),item.name);
console.log('PASS',BOONS,'blessings and',Book.relics.length,'relics show their own number');

const {Extended}=require('../../../02-gameplay/06-Balance/src/balance.js');
const rules=Extended.resonance;
const {specialMods}=require('../../../02-gameplay/05-Progression/src/run.js');
for(let grade=0;grade<4;grade++){
 const r=scope(0);
 for(let i=0;i<7;i++){
  const c=Archive.card(19,(grade+i)%4,-1);
  const getReward=()=>{
   r.p.shield=0;specialMods(r,r.p);return r.p.shield;
  };
  Archive.grant(r,c);
  const current=getReward();
  assert.equal(current,Math.round(r.b[19]*rules.skillRate));
 }
}
const schools=Archive.data.builds;
assert(describeBond(3,schools[3].bonds[0]).includes(rules.bloodHit+' 点生命'));
assert(describeBond(3,schools[3].bonds[1]).includes(Math.round(rules.pact*100)+'% 生命'));
assert(describeBond(3,schools[3].bonds[2]).includes(rules.moonDrain+' 倍'));
assert(describeBond(4,schools[4].bonds[0]).includes(rules.dashShield+' 护盾'));
console.log('PASS 28 stacked shields, codex blood and ward');
