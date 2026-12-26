// Measure the actual articulated cast. Source units are local to each rig. All
// reported lengths use the same world unit, before camera projection or UI.
const {buildSync}=require('esbuild'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync('04-art/12-Rendering/src/actor-renderer.js','utf8');
const glue=`
export function actors(){
 const scene=new T.Scene(),spawn=foundry({seraph,dress:studio(T,material),T,joint,part,profile,spike,box,oval,band,tube,merge});
 return {T,hero:model(scene,{}),cast:[1,2,0,'plated',3].map(i=>spawn(scene,i))}
}`;
const b=buildSync({stdin:{contents:source+glue,resolveDir:path.resolve('04-art/12-Rendering/src')},bundle:true,loader:{'.bin':'base64'},write:false,format:'cjs',platform:'node'});
const m={exports:{}};new Function('module','exports','require',b.outputFiles[0].text)(m,m.exports,require);
const Launcher=require('../../../04-art/10-Character/src/launcher.js').Launcher;
const {T,hero,cast}=m.exports.actors();
const V=(...v)=>new T.Vector3(...v),r=n=>+n.toFixed(4),c=410/Math.hypot(410,345),s=c*345/410;
const write=process.argv.includes('--bake'),meshes=[],result=[];
function dump(o,scale,id){
 if(!write)return;
 const geom=o.geometry,{position:p,color}=geom.attributes,a=[],rgb=[],v=V();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).multiplyScalar(scale);
  a.push(r(v.x),r(-v.z),r(v.y));
  if(color)rgb.push(...[color.getX(i),color.getY(i),color.getZ(i)].map(n=>Math.round(n*255)));
  else if(p.usage===T.DynamicDrawUsage){
   const h=geom.attributes.uv.getY(i);
   rgb.push(...(h<.24?[227,237,240]:Math.abs(h-.256)<.024||Math.abs(h-.79)<.025?[238,69,24]:Math.abs(h-.74)<.024?[235,235,239]:h>.87?[20,21,34]:[41,47,63]))
  }else throw Error('Missing vertex colours '+o.name)
 }
 meshes.push({id,label:o.name||'Detail',positions:a,rgb,tris:geom.index?Array.from(geom.index.array):null})
}
function bounds(node,scale,id){
 let max=-Infinity,low=Infinity,l=Infinity,h=-Infinity,w=0;
 node.updateMatrixWorld(true);
 node.traverseVisible(o=>{
  if(!o.geometry)return;
  if(id!=null)dump(o,scale,id);
  const mat=o.matrixWorld.elements,pos=o.geometry.attributes.position.array;
  for(let j=0;j<pos.length;j+=3){
   const x=pos[j],y=pos[j+1],z=pos[j+2];
   const a=mat[0]*x+mat[4]*y+mat[8]*z+mat[12],b=mat[1]*x+mat[5]*y+mat[9]*z+mat[13],d=mat[2]*x+mat[6]*y+mat[10]*z+mat[14];
   max=Math.max(max,b);low=Math.min(low,b);w=Math.max(w,Math.abs(a));l=Math.min(l,c*b-s*d);h=Math.max(h,c*b-s*d)
  }
 });
 return {height:r(max*scale),lowest:r(low*scale),w,h,l}
}
const a=Math.PI/2,k=Launcher.scale({room:1});
hero({a,x:0,y:0,hp:225,max:225},0,0,k,false);
const actor=bounds(hero.root,k,0);
result.push({name:'Courier',height:actor.height,ratio:1,sole:actor.lowest});
cast.forEach(({pivot,weak,pose},i)=>{
 const plate=[0,0,0,1,3][i];
 const who={id:i+1,kind:[1,2,0,0,0][i],sluice:true,crown:i===4,shell:plate,shellMax:plate,a,windMax:1};
 const fit=Launcher.fit(who);
 pivot.visible=true;
 pose(who,0,fit);
 const idle=bounds(pivot,fit.scale,i+1);
 // Height is the body's own: a staff, a tail or a raised hammer does not make a machine taller.
 const gear=weak.gear||[];for(const node of gear)node.visible=false;
 const body=bounds(pivot,fit.scale);for(const node of gear)node.visible=true;
 const height=who.crown?r(bounds(pivot.getObjectByName('heart'),fit.scale).height):body.height;
 let floor=Infinity,contact=0,penetration=0,minInset=Infinity,lowest=Infinity,samples=0,worst=null;
 const {tile,base,density}=Launcher.cell(who);
 function sample(data,t){
  const o={...who,...data};
  pose(o,t,fit);
  const q=bounds(pivot,fit.scale);
  samples++;
  if(!o.fall){
   if(q.lowest<-.01&&q.lowest<lowest&&process.argv.includes("--inspect"))console.log(i, q.lowest, data);
   const soles=weak.soles.map(obj=>bounds(obj,fit.scale).lowest);
   floor=Math.min(floor,...soles);lowest=Math.min(lowest,q.lowest);
   if(!o.moving||o.kind!==1)contact=Math.max(contact,Math.min(...soles));
   penetration=Math.max(penetration,-Math.min(...soles))
  }
  const gap=Math.min(base-density*q.h,tile-base+density*q.l,tile*.5-density*q.w);
  if(gap<minInset){minInset=gap;worst=data}
 }
 for(let d=0;d<16;d++){
  const angle=d*Math.PI/8;
  for(let j=0;j<=12;j++){
   const u=j/12;
   sample({a:angle,moving:true,step:1,gait:u,travel:angle+(i===1?1.23:0)},u);
   sample({a:angle,wind:1-u,attack:j===12?.51:0,strikeType:5},u);
   if(i===4)sample({a:angle,wind:1-u,attack:j===12?.51:0,strikeType:4,rage:true,shell:0},u);
   sample({a:angle,attack:.51*u,recoil:.21*u,force:1,pushAngle:angle-1.42,hitSpan:.21,open:.8,stun:.16,shell:0},u);
   if(i<4)sample({a:angle,fall:u,shell:0},u)
  }
 }
 if(minInset<5)console.log('tile margin',i,minInset,worst);
 result.push({name:['Hound','Lantern','Hammer','Plated hammer','Seraph'][i],height,ratio:r(height/actor.height),fullHeight:idle.height,
   radius:fit.hit,stance:fit.stance,samples,minInset:r(minInset),lowest,sole:floor,penetration,contact})
});
console.table(result);
fs.writeFileSync('.cache/proof/scale.json',JSON.stringify(result,null,2));
if(write){
 fs.mkdirSync('generated',{recursive:true});
 fs.writeFileSync('.cache/generated/lineup.json',JSON.stringify({meshes,result,face:hero.face.matrixWorld.toArray(),k}));
}
if(!process.argv.includes('--inspect')){
 const bands=[[.46,.53],[.95,1.03],[1.08,1.16],[1.17,1.24],[1.82,1.96]];
 for(const [i,q] of result.slice(1).entries()){
  assert(q.ratio>=bands[i][0]&&q.ratio<=bands[i][1],q.name);
  assert(q.minInset>=5&&q.penetration<.01&&q.contact<.01&&q.lowest>=-.01,q.name);
 }
}
