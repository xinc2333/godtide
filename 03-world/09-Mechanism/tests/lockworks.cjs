const {Engine,dt,roundTrip}=require('../../../02-gameplay/06-Balance/tests/sim.cjs');
const a=require('node:assert/strict');
const advance=(r,n,keys={})=>Array.from({length:n},()=>Engine.tick(r,keys,dt)).flat();
const init=()=>{
 const r=Engine.start(Engine.meta(),0,0,628);advance(r,94);
 const u=r.enemies[0];r.enemies=[u];r.props=[];
 Object.assign(u,{x:16,y:17,kind:0,spawn:0,wind:0,cd:999,speed:0,hp:1250,max:1250,shell:1,shellMax:1});
 r.p.x=-245;r.p.y=0;r.nextWave=15;r.p.inv=0;return r
};
for(const side of [-1,1]){
 const r=init();r.p.x=245*side;
 const on=advance(r,4,{x:side});
 a.equal(on.filter(e=>e.type==='shutter').length,1);
 a.equal(r.works.side,side);
 const before=r.enemies[0].hp;
 // The moving front only sweeps an actor once, including across a reload.
 advance(r,13);const u=roundTrip(r);
 const shots=[0,234].map(y=>({x:0,y,life:5,vx:0,vy:0,pierce:0,r:8,amount:16,kind:'fire',hostile:true,ids:[],color:'#ee3107'}));
 u.shots=shots;const ev=advance(u,19);a.equal(u.shots.length,1);a.equal(u.shots[0].y,234);
 a.equal(ev.filter(e=>e.type==='jetHit').length,1);
 a.equal(u.enemies[0].shell,0);a.equal(u.enemies[0].hp,before-Math.round(88*u.p.power*.01));
 const v=roundTrip(u);a.equal(advance(v,42).filter(e=>e.type==='jetHit').length,0);
 v.p.x=-side*321;v.p.dash=.7;
 a.equal(advance(v,4).filter(e=>e.type==='flowCatch').length,1);a.equal(v.p.dash,0);a.equal(v.p.shield,16);
 a.equal(advance(v,368).filter(e=>e.type==='shutter'||e.type==='flowCatch').length,0);
 v.p.x=0;advance(v,1);v.p.x=-side*321;
 a.equal(advance(v,1)[0].type,'shutter');
}
for(const dodge of [false,true]){
 const r=init();r.wave=3;r.nextWave=6.11;r.p.x=0;r.p.y=59;
 a.equal(advance(r,1).filter(e=>e.type==='arcTrack').length,1);
 const lock=advance(r,60,{x:1});a.equal(lock.filter(e=>e.type==='arcLock').length,1);
 const h=r.hazards.find(h=>h.cable);a(h.fixed);a(h.x>140);const life=r.p.hp;
 r.enemies[0].x=h.x-71;r.enemies[0].y=h.y;
 const v=roundTrip(r);const hits=advance(v,62,dodge?{y:1}:{});
 a.equal(hits.filter(e=>e.type==='arcDrop'&&e.count===1).length,1);
 a.equal(v.enemies[0].shell,0);a.equal(v.p.hp,life-(dodge?0:24));
 a.equal(v.works.arcs,1);a.equal(v.works.next,5)
}
const partial=init();delete partial.works;a.equal(roundTrip(partial).works.fired,0);
const bad=init();bad.works.side=88;a.throws(()=>roundTrip(bad));
a.equal(Engine.practice(Engine.meta(),0,true).works,null);
console.log('PASS: both jets, charge, single contact, projectile interception, shield, lock/release, friendly fire, restoration and isolation');
