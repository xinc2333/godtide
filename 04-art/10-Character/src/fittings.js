// Fine fittings bolted over the plain hulls of the four sluice machines: panel joints,
// rivets, louvres, pipes and stencils. They stay inside the outline of each hull.
import {section} from './forge.js';
import {foes} from './costume.js';
const {PI,sin,cos}=Math;
let ink,hull0,plate,trim,panel,bone,shell,mark,lamp,glow,core,glass,flare;
export const suit=name=>{({ink,hull:hull0,plate,trim,panel,bone,shell,mark,lamp,glow,core,glass,flare}=foes[name])};
const rivet=(F,S,u,y,r=.62,c=bone)=>F.on(S,u,y,()=>F.drum([[r,-.2],[r,.35,ink],[r*.7,.62,c],[0,.72,c]],7));
const seam=(F,S,path,w=.42,n)=>F.rib(S,path,w,.16,ink,{n:n||path.length*4});
const louvre=(F,x,y,z,w,h,n,rx=0,ry=0,rz=0,c=plate)=>F.at(x,y,z,rx,ry,rz,()=>{F.slab(ink,0,0,0,w,h,.9,.5,.2,{back:false});const p=(h-.8)/n;for(let i=0;i<n;i++)F.at(0,-h/2+.4+p*(i+.5),.6,-.45,0,0,()=>F.box(c,0,0,0,w-1.3,p*.72,.5,.12,{back:false}))});
const hull=section([[4,13.1,12.1,12.1,0,2],[10,17.1,16.1,16.1,0,2],[28,20.1,16.1,16.1,0,2],[34,16.1,13.1,13.1,0,2]]);
function guardChest(F){
 F.mirror(s=>{
  // cheek plates either side of the seal, with a cut corner and a stencil
  F.panel(hull,[[.115,9.6],[.205,10.4],[.21,25.4],[.135,25.4]],1,plate,{side:ink,e:.7});
  F.panel(hull,[[.13,11.6],[.19,12.2],[.193,17.6],[.14,17.6]],1.7,shell,{side:ink,e:.45});
  for(const [u,y] of [[.128,10.8],[.194,11.4],[.2,24.2],[.146,24.2]])rivet(F,hull,u,y,.6);
  if(s>0)F.on(hull,.166,20.6,()=>{for(let i=0;i<4;i++)F.box(i===1?mark:bone,-2.4+i*1.5,0,0,[.9,.5,.9,.5][i],2.4,.24,.05,{back:false})},1);
  else F.on(hull,.166,20.6,()=>{for(let i=0;i<3;i++)F.at(-2+i*2,0,0,0,0,-.5,()=>F.box(mark,0,0,0,.9,2.9,.24,.05,{back:false}))},1);
  seam(F,hull,[[.25,6],[.25,16],[.25,27]]);
  // flank louvres and the feed pipe that climbs to the shoulder
  F.on(hull,.295,17,()=>louvre(F,0,0,.4,7,9.6,4,0,0,0,trim));
  F.sweep([[11.5,6.6,-13.6],[14.6,15,-14.8],[15.8,25,-13],[13.4,32.4,-9.6]],()=>[1.35,1.35],[0,0,-1],trim,{m:9});
  for(const [x,y,z,r] of [[14.2,13.4,-14.6,.3],[15.8,22.6,-13.6,-.1]])F.at(x,y,z,0,0,r,()=>F.box(ink,0,0,0,3.8,1.6,3.8,.5));
 });
 for(let i=0;i<14;i++){const u=(i+.5)/14;if(Math.abs(u-.5)<.42)rivet(F,hull,u,30.6,.7,trim)}
 // belly shutter under the furnace seal
 louvre(F,0,6,14.6,12.4,5.4,3,-.42);
 F.at(0,2.2,14.4,-.3,0,0,()=>{for(let i=0;i<5;i++)F.at(-4.8+i*2.4,0,0,0,0,-.55,()=>F.box(i%2?ink:mark,0,0,0,1.25,2.1,.5,.12,{back:false}))})
}
function guardHelm(F){
 // visor hood, cheek bolts and a lifting eye
 F.at(0,4.9,8.6,.5,0,0,()=>{F.slab(trim,0,0,0,15.4,3.4,2.2,1.1,.5);F.box(ink,0,-.2,1.15,10.6,.5,.3,.08,{back:false})});
 F.at(0,-4.3,8.9,-.25,0,0,()=>F.slab(plate,0,0,0,13.4,2.2,2,.7,.4));
 F.mirror(()=>F.at(7.4,0,8.6,0,.5,0,()=>{F.slab(trim,0,0,0,1.9,8,2.4,.5,.35);F.drum([[.6,0],[.6,1.5,ink],[0,1.6,bone]],7)}))
}
function guardArmor(F){
 const S=section([[9,18.1,16.1,16.1,0,2],[12,19.1,17.1,17.1,0,2],[27,21.1,18.1,18.1,0,2],[30,19.1,16.1,16.1,0,2]]);
 F.mirror(()=>{
  F.panel(S,[[.1,11],[.2,12],[.215,24.6],[.15,24.6]],1.1,panel,{side:ink,e:.7});
  F.panel(S,[[.285,11.6],[.44,11.6],[.43,25.6],[.295,25.6]],1,panel,{side:ink,e:.7});
  for(const [u,y] of [[.115,12.4],[.19,13],[.2,23.4],[.158,23.4],[.3,13],[.42,13],[.415,24.2],[.31,24.2]])rivet(F,S,u,y,.68,1?bone:0);
  F.on(S,.165,17.6,()=>{F.slab(ink,0,0,.2,4.6,5.2,.8,.8,.2,{back:false});F.slab(mark,0,0,.6,2.8,3.4,.6,.6,.2,{back:false})},1);
  seam(F,S,[[.25,10],[.25,18],[.25,28]],.6)
 })
}
function hammerHead(F){
 for(const s of [0,PI])F.at(0,0,0,0,s,0,()=>{
  for(const x of [-6.4,6.4])for(const y of [-8,8])F.drum([[1,10.9],[1,11.6,ink],[.75,12,bone],[0,12.1,bone]],7,x,y,0);
  // striking face: a stepped ring with a scored cross
  F.at(12.2,0,0,0,PI/2,0,()=>{F.drum([[8.4,.6],[8.4,1.5,trim],[7.2,2,trim],[6.4,1.3,ink]],8);for(let i=0;i<4;i++)F.at(0,0,1.2,0,0,i*PI/2+PI/4,()=>F.box(ink,8.4,0,0,3,1.1,1,.2,{back:false}))})
 });
 for(const s of [1,-1])F.at(0,s*12.6,0,s>0?-PI/2:PI/2,0,0,()=>{F.mirror(()=>{F.slab(trim,7.6,0,.2,2,12.4,1,.5,.3,{back:false});F.drum([[.6,.4],[.6,1,ink],[0,1.1,bone]],7,7.6,4.6,0);F.drum([[.6,.4],[.6,1,ink],[0,1.1,bone]],7,7.6,-4.6,0)})})
}
function houndBody(F){
 F.mirror(s=>{
  // flank guard between the wheels, with a cut-out vent
  F.at(12.6,4.4,-.4,0,PI/2,0,()=>{
   F.at(0,0,0,-.18,0,0,()=>{F.slab(ink,0,0,-.4,13.6,8.4,1.6,2.2,.3,{back:false});F.slab(plate,0,.2,.5,12.2,7,1.5,1.9,.5,{back:false,edge:trim});
    for(let i=0;i<4;i++)F.at(-3.6+i*2.4,-.4,1.2,0,0,-.35,()=>F.box(i===3?mark:ink,0,0,0,1.05,3.6,.4,.1,{back:false}));
    for(const x of [-4.9,4.9])F.drum([[.6,1],[.6,1.5,ink],[0,1.7,bone]],7,x,2.3,0)})
  });
  // ankle hoses and a rail along the keel
  F.sweep([[9.4,-4.6,-14],[10.6,-6.4,-4],[10.4,-6.2,6],[9,-4.4,15]],()=>[.85,.85],[0,1,0],trim,{m:9});for(const z of [-6,3])F.box(ink,10.6,-6.2,z,2.6,2.6,1.6,.4);
  F.at(9.4,10.4,-4,0,0,-.5,()=>{F.box(ink,0,0,0,1.8,1,22,.3);for(let i=0;i<4;i++)F.box(i%2?glow:lamp,0,.62,-8+i*5.4,.8,.4,2.6,.1)})
 });
 F.at(0,1.4,-26,0,PI,0,()=>louvre(F,0,0,0,9.6,7,3))
}
function houndHead(F){
 F.mirror(()=>{
  F.at(3.9,7.9,16.4,-1.24,0,0,()=>{F.slab(ink,0,0,0,3,5.4,.8,.6,.2,{back:false});for(let i=0;i<3;i++)F.box(mark,0,-1.6+i*1.6,.4,1.8,.6,.3,.08,{back:false})});
  F.at(8.1,-3.4,13.4,-.05,1.35,0,()=>{F.slab(plate,0,0,0,9,3.6,1,.9,.3,{back:false,edge:trim});F.drum([[.7,.3],[.7,.9,ink],[0,1.1,bone]],7,2.7,0,0);F.drum([[.7,.3],[.7,.9,ink],[0,1.1,bone]],7,-2.7,0,0)});
  F.sweep([[4.2,10.4,2],[4.6,10.8,8],[3.2,8.8,17]],t=>[.9-.4*t,.7],[0,1,0],bone,{m:5,ring:[[1,-1],[.5,1],[-.5,1],[-1,-1]]})
 });
 F.at(0,9.6,7,-1.28,0,0,()=>F.slab(plate,0,0,0,4.6,8,1,1.2,.3,{edge:bone,back:false}))
}
const trunk=section([[-9,17.1,11.1,11.1,0,2],[3,8.2,8.2,8.2,0,2],[13,7.2,6.2,6.2,0,2],[23,11.2,10.2,10.2,0,2]]);
function lanternBody(F){
 // belt of spare cells, stitched tabard edges, throat clasp
 F.at(0,9.8,0,0,0,0,()=>{for(let i=0;i<5;i++)F.at(sin((i-2)*.5)*8.7,0,cos((i-2)*.5)*7.8,0,(i-2)*.5,0,()=>{F.slab(ink,0,0,.2,2.9,4.4,1.6,.4,.25,{back:false});F.box(i===2?flare:glass,0,-.2,1.05,1.2,2.4,.4,.1,{back:false});F.box(trim,0,1.9,.9,2.5,.7,.9,.15,{back:false})})});
 F.mirror(()=>{
  F.at(7,4,9.25,0,0,.37,()=>{F.box(mark,3.1,0,-.1,.5,17.4,.35,.08,{back:false});for(let i=0;i<5;i++)F.box(plate,2.1,-7+i*3.5,-.15,.35,1.7,.3,.06,{back:false});F.at(-.4,-6.6,.7,0,0,0,()=>F.plate(mark,[[-2,-1.6],[2,-1.6],[0,1.8]],.4,.1,{back:false}))});
  F.sweep([[7.4,18.6,7],[4,16.6,9.4],[0,15.8,9.8]],()=>[.55,.45],[0,0,1],bone,{m:6});
  for(const y of [-6,-2.4])F.on(trunk,.36,y,()=>F.slab(plate,0,0,.2,5,2.4,.9,.6,.25,{back:false}))
 });
 F.at(0,15.6,10,0,0,0,()=>F.drum([[2,-.6],[2,.5,ink],[1.5,.9,trim],[1.2,.6,ink],[1,.9,lamp],[0,1,core]],10))
}
const veil=section([[0,12.1,12.1,12.1,0,2],[9,10.1,11.1,11.1,0,2],[14,6.1,9.1,9.1,-2,2]]);
function lanternHood(F){
 F.mirror(()=>{
  F.rib(veil,[[.15,.6],[.16,6],[.12,12.6]],.5,.2,trim,{n:9});F.rib(veil,[[.3,.6],[.32,6],[.36,12.4]],.5,.2,trim,{n:9});
  F.rib(veil,[[.05,.9],[.15,.9],[.25,.9],[.35,.9],[.47,.9]],1.5,.45,plate,{n:14});
  for(const u of [.1,.2,.3,.4])rivet(F,veil,u,.9,.55);
  F.panel(veil,[[.2,3],[.27,3],[.27,7.4],[.205,7.4]],.5,bone,{side:ink,e:.3});F.on(veil,.236,5.2,()=>{for(let i=0;i<3;i++)F.box(i?ink:mark,0,1.2-i*1.2,0,2.6,.5,.2,.05,{back:false})},.5)
 });
 F.rib(veil,[[.5,1],[.5,7],[.5,13]],1.3,.5,ink,{n:8})
}
const F3=draw=>[draw,-3];
export const fittings={guardChest:F3(guardChest),guardHelm:F3(guardHelm),guardArmor:F3(guardArmor),hammerHead:F3(hammerHead),houndBody:F3(houndBody),houndHead:F3(houndHead),lanternBody:F3(lanternBody),lanternHood:F3(lanternHood)};
