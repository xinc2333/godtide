// Runs unchanged production logic without a browser. No mutations of entity positions, damage or timers by the pilot.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {Vault}=require('../../../01-foundation/02-Save/src/vault.js');
const dt=1/60,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),blank={x:0,y:0,ax:0,ay:0};
function roundTrip(r){const j=Vault.pack({meta:r.meta,run:r,settings:Vault.defaults});return Vault.unpack(j).savedRun}
function pilot(r){
 const p=r.p;let enemy=null,score=Infinity;
 for(const e of r.enemies){if(e.bound||e.ward>0||e.spawn>.33||e.hp<=0)continue;const a=dist(p,e)*(e.seal?.6:1);if(a<score){score=a;enemy=e}}
 let dx=0,dy=0;
 if(enemy){
  const a=Math.atan2(enemy.y-p.y,enemy.x-p.x),l=dist(p,enemy),standoff=[78,260,322][r.weapon];
  const k=l>standoff?1:l<standoff*.71?-.65:0;
  dx=k*Math.cos(a)-.6*Math.sin(a);dy=k*Math.sin(a)+.6*Math.cos(a);
 }
 if(r.well&&r.well.life>2&&(!r.vow)&&(r.well.type===3||p.hp<p.max*.69)){
  const l=dist(p,r.well);dx=l<43?0:r.well.x-p.x;dy=l<43?0:r.well.y-p.y
 }else if(!enemy){dx=-p.x;dy=-p.y}
 if(Math.abs(p.x)>663||Math.abs(p.y)>422){dx-=p.x/500;dy-=p.y/370}
 const risk=r.hazards.some(h=>h.hostile&&!h.done&&h.delay<.14&&h.delay>0&&(h.shape==='line'||Math.abs(dist(p,h)-h.r*.6)<h.r*.7))||r.shots.some(o=>o.hostile&&dist(p,o)<61);
 return {x:dx,y:dy,ax:enemy?.x??0,ay:enemy?.y??0,fire:!!enemy,special:!!enemy&&(r.weapon!==0||score<370),dash:risk&&p.dash<dt,ult:!!enemy&&p.ult>=100&&(enemy.elite||enemy.boss||r.enemies.length>3)}
}
function pick(r){
 if(r.anvil)return [2,2,0][r.weapon];
 const scores=r.choices.map(c=>c.tier*2.4+Math.min(3,r.sets[c.build])*1.4+([0,4,8,13,15,18,16,20,21,10].includes(c.id)?2:0));return scores.indexOf(Math.max(...scores))
}
const {Engine:combat}=require('../../../01-foundation/01-Core/src/engine.js');
const benchmark=require.main?.filename===require.resolve('./sluice.cjs');
const Engine=combat;
if(benchmark){
 fs.mkdirSync('.cache/proof',{recursive:true});
 if(!process.argv[2]&&!process.argv[3])process.once('beforeExit',()=>{
  const baseline=fs.readFileSync('08-engineering/23-QA/data/baselines/sluice.json');
  assert.ok(fs.readFileSync('.cache/proof/sluice.json').equals(baseline),'sluice byte mismatch');
  console.log('PASS sluice bytes',baseline.length)
 });
}
module.exports={Engine,pilot,pick,roundTrip,dt};
