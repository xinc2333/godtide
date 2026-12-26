// Trails must follow the given blade exactly, and a launched bolt must start at the muzzle.
const assert=require('assert/strict');
const {WeaponTrails}=require('../src/trails.js');
const {library,stride}=require('../../11-Animation/src/clips.js');
let points=0,launch=0;
for(const weapon of [0,1,2])for(let turn=0;turn<64;turn++){
 const trail=WeaponTrails({K:.68,burst(){}}),angle=turn*Math.PI/32;
 const p={x:247,y:180,attack:.2,dashing:0,strike:angle,a:angle},bolt={hostile:false,kind:'bolt',life:2.83,lift:32,range:0,x:1,y:2};
 const at=(reach,lift)=>[p.x+Math.cos(angle)*reach,p.y*.68+Math.sin(angle)*reach*.68-lift];
 const coords=[...at(12,40),...at(75,52),...at(-6,38),...at(4,2),...at(-4,2),...at(9,41)];
 const out=trail.update({weapon,shots:[bolt]},p,[0],1/60,[{type:'shot'}],false,coords);
 assert.deepEqual([...out],coords);points+=coords.length/2;
 if(weapon===1){assert.deepEqual(trail.project(bolt),coords.slice(2,4));launch++}
}
// Generated motion: finite, bounded, seamless cycles, no jump larger than a real joint could make.
const loops=new Set([1,2,3,4,5,6,7,22,40,58,73,79,85,91,97]);let fastest=0;
assert.equal(library.length,108);
for(const {id,count,keys} of library){
 assert(keys.every(value=>Math.abs(value)<=32000));
 for(let frame=1;frame<count;frame++)for(let c=0;c<stride;c++)fastest=Math.max(fastest,Math.abs(keys[frame*stride+c]-keys[(frame-1)*stride+c]));
 for(let c=0;c<stride;c++)assert(Math.abs(keys[c]-keys[(count-1)*stride+c])<=1,(loops.has(id)?'cycle seam ':'clip does not return to rest ')+id+'/'+c);
}
assert(fastest<4500,'motion jumps by '+fastest);
console.log('PASS trails',points,'points',launch,'launches, motion step',(fastest/1e4).toFixed(3));
