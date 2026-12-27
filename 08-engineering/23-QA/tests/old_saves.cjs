// Saves from before 2026-12-27 may hold a run of the fixed fourteen rooms, which is gone. They must open, keep what was earned, and lose only that run.
const assert=require('node:assert/strict');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const saves=require('../data/old-saves.json');
const earned=m=>({ash:m.ash,core:m.core,talents:m.talents,gear:m.gear,equipped:m.equipped,weapon:m.weapon,runs:m.runs,wins:m.wins,codexCores:m.codexCores,rogue:m.rogue});
let dropped=0,kept=0;
for(const [name,text] of Object.entries(saves)){
 const was=JSON.parse(text),now=Vault.open(text);
 assert.deepEqual(earned(now.meta),{...earned(was.meta),rogue:now.meta.rogue},name);
 if(was.meta.rogue)for(const key of ['runs','wins','marks','relics','ranks','seals'])assert.deepEqual(now.meta.rogue[key],was.meta.rogue[key],name+' '+key);
 assert.deepEqual(now.settings.bindings,was.settings.bindings,name);
 assert.equal(now.meta.history.length,0,name);
 const old=!!was.run&&!was.run.rogue;assert.equal(now.retired,old,name);
 if(old){assert.equal(now.savedRun,null);dropped++}
 if(was.run?.rogue){assert.equal(now.savedRun.rogue.at,was.run.rogue.at);assert.equal(now.savedRun.cards.length,was.run.cards.length);kept++}
 // What the game writes next is a plain save again.
 const again=Vault.open(Vault.pack({meta:now.meta,run:now.savedRun,settings:now.settings}));assert.equal(again.retired,false);
}
assert(dropped&&kept);
console.log('PASS old saves',Object.keys(saves).length,'opened,',dropped,'old runs left behind,',kept,'voyages kept');
