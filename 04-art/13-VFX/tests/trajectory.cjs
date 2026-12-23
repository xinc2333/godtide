const fs=require('fs'),assert=require('assert/strict');
const {Movement}=require('../../../04-art/11-Animation/src/motion.js');
const {WeaponTrails}=require('../../../04-art/13-VFX/src/trails.js');
let total=0,anchors=0,launch=0,clips=0;
for(const [id,a] of Movement.entries()){
 const w=Number(a.name[7]),clip=Number(a.name[9]);assert.equal(a.info.length,a.sockets.length);clips++;
 const trail=WeaponTrails({K:.68,burst(){}});
 for(let j=0;j<a.sockets.length;j++){
  const p={x:247,y:180,attack:.2,dashing:0,strike:0},bolt={hostile:false,kind:'bolt',life:2.83,x:1,y:2};
  const q=trail.update({weapon:w,shots:[bolt]},p,[id,j,j,0],1/60,[{type:'shot'}],false);
  const s=a.sockets[j];assert.equal(s.length,12);assert(s.every(Number.isFinite));
  for(let k=0;k<12;k++){assert(Math.abs(q[k]-s[k]-(k%2?p.y*.68:p.x))<1e-6);anchors++}
  if(clip===2&&w===1){assert.deepEqual(trail.project(bolt),q.slice(2,4));launch++}
  total++
 }
}
assert.equal(total,3328);const out={clips,frames:total,projectedPoints:anchors/2,launchChecks:launch};console.log(out);fs.writeFileSync('.cache/proof/anchors.json',JSON.stringify(out,null,2))
