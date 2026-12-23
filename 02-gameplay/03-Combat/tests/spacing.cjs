// First-room body contact and the edge of a real light strike. No renderer required.
const {Engine,dt,roundTrip}=require('../../../02-gameplay/06-Balance/tests/sim.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const rules=require('../../../04-art/10-Character/src/launcher.js').Launcher;
function setUp(kind,plate){
 const r=Engine.start(Engine.meta(),0,0,217);
 r.wave=plate===3?6:kind===2?1:kind===0&&!plate?2:0;
 r.elapsed=1.34;r.inactive=1;r.nextWave=-1;r.props=[];
 Engine.tick(r,{},dt);
 const o=r.enemies.find(v=>v.kind===kind&&v.shellMax===plate);
 assert(o);assert.equal(o.r,rules.fit(o).hit);
 r.enemies=[o];r.hazards=[];r.shots=[];
 Object.assign(o,{x:0,y:0,spawn:0,cd:7,stun:3});
 Object.assign(r.p,{x:-48,y:0,a:0});
 return {o,r}
}
const cases=[];
for(const [kind,plate] of [[0,0],[0,1],[1,0],[2,0],[0,3]]){
 const {o,r}=setUp(kind,plate),fit=rules.fit(o),gap=fit.stance+28;
 for(let i=0;i<21;i++)Engine.tick(r,{},dt);
 assert(Math.abs(o.x-r.p.x-gap)<.01,'body separation');
 const old=roundTrip(r);old.enemies[0].r=plate===3?44:[31,21,24][kind];
 old.enemies[0].shell=0;
 delete old.enemies[0].step;delete old.enemies[0].travel;
 const resumed=roundTrip(old);
 assert.equal(resumed.enemies[0].r,fit.hit);
 assert.equal(rules.fit(resumed.enemies[0]).scale,fit.scale);
 const reach=156+12+fit.hit;
 for(const dx of [-1,1]){
  const {o,r}=setUp(kind,plate);r.p.x=-reach-dx;
  let events=[];
  for(let j=0;j<13;j++)events.push(...Engine.tick(r,{ax:0,ay:0,fire:true,held:true},dt));
  const hit=events.find(e=>e.type==='hit'&&e.id===o.id);
  assert(events.some(e=>e.type==='slash'));
  assert.equal(!!hit,dx<0,'edge mismatch '+JSON.stringify({kind,plate,dx,x:r.p.x}));
  if(hit)assert.equal(hit.contactHeight,fit.strike)
 }
 const {r:dash}=setUp(kind,plate);
 dash.p.x=-85;
 for(let i=0;i<8;i++)Engine.tick(dash,{dash:i===0,x:1},dt);
 assert(dash.p.x>0,'dash must be able to cross');
 cases.push({kind,plate,hitRadius:fit.hit,clearance:gap,lightStrikeInside:reach-1,lightStrikeOutside:reach+1})
}
console.log('PASS: 5 hulls, separation, reach, dash, save restoration and armour break',cases);
fs.writeFileSync('.cache/proof/spacing.json',JSON.stringify(cases,null,2));
