// The Blender export is bundled for offline file:// builds. Decode once per page.
import stream from '../assets/bridge.bin';
import {contact,link,plantMachine} from '../../11-Animation/src/stance.js';
import * as T3 from 'three';
import {expression} from '../../11-Animation/src/expression.js';
let meshBank;
// Remap the authored swatches once as the mesh is unpacked. Exposed steel and
// recessed paint need separate values even on an unlit facet above deep water.
const hull=new Map([
 [0x101523,0x101923],[0x141e2a,0x243646],[0x1f2533,0x36485a],[0x2a3242,0x4e6373],
 [0x333a4b,0x586e80],[0x394050,0x708797],[0x465368,0x849dad],[0x595e71,0xacbfcb],
 [0xff3012,0xff481b],[0xff8623,0xff9b49],[0xffea7a,0xffe4a6]
]);
const vanes=new Map([...hull,
 [0x141e2a,0x234256],[0x1f2533,0x425e72],[0x394050,0x89b8cc],[0x595e71,0xc2e7ee]
]);
const jacket=new Map([[0x303343,0x243142],[0x93a1ad,0x899fb1],[0xebeee9,0xf2f5ef],[0xfe401c,0xff5923]]);
export function studio(T,material){
 if(!meshBank){
  meshBank=new Map();
  const bytes=Uint8Array.from(atob(stream),c=>c.charCodeAt(0)),b=new DataView(bytes.buffer);
  if(b.getUint32(0)!==0x42524731)throw Error('Invalid bridge mesh');
  let k=4;
  while(k<bytes.length){
   const name=String.fromCharCode(...bytes.subarray(k,k+16)).split('\0')[0];
   const n=b.getUint32(k+16,true),indices=b.getUint32(k+20,true),type=b.getUint32(k+24,true);k+=28;
   // In particular, 'pins' keeps the original straight red L and its own palette.
   const colors=type===3?(name.startsWith('fan')?vanes:hull):name==='jacket'?jacket:null;
   const vertices=new Float32Array(n*3),normals=new Float32Array(n*3),color=new Uint8Array(n*3),kind=new Float32Array(n);
   for(let v=0;v<n;v++,k+=12){
    for(let j=0;j<3;j++){
     vertices[3*v+j]=b.getInt16(k+2*j,true)/256;
     normals[3*v+j]=b.getInt8(k+6+j)/127;
    }
    const raw=(bytes[k+9]<<16)|(bytes[k+10]<<8)|bytes[k+11],rgb=colors?.get(raw)??raw;
    color[3*v]=rgb>>16;color[3*v+1]=(rgb>>8)&255;color[3*v+2]=rgb&255;
    kind[v]=type===2?1:type===3?-2:name==='jacket'&&vertices[3*v+1]>30&&Math.abs(vertices[3*v])<4&&vertices[3*v+2]<4?-1:0
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(vertices,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));
   g.setAttribute('color',new T.BufferAttribute(color,3,true));g.setAttribute('strand',new T.BufferAttribute(kind,1));
   g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,k,indices),1));k+=indices*2;
   g.computeBoundingSphere();meshBank.set(name,g)
  }
 }
 return (g,key,mat=material)=>{
  const shape=meshBank.get(key);if(!shape)throw Error(key);
  const m=new T.Mesh(shape,mat);m.name=key;m.userData.preserve=true;g.add(m);return m
 }
}
export function courier({joint,body,pelvis,dress,profile,box,ink,orange}){
 const face=joint(body,0,36.92,2.1),hair=joint(face),fringe=joint(hair),tips=joint(hair),wisp=joint(hair),fly=joint(hair);
 const {surface,animate}=expression();
 dress(face,'face',surface);dress(tips,'hair');dress(fringe,'bang');dress(fringe,'pins');dress(wisp,'curl');
 dress(body,'jacket');dress(pelvis,'belt');
 const bag=joint(pelvis,14,1,5);dress(bag,'camera');
 const ribbons=[],tails=[];
 for(const s of [-1,1]){
  const tie=joint(body,s*1.38,24.43,10.24),end=joint(tie,0,-4.55,0);
  box(tie,ink,0,-2.28,0,1.52,4.7,.31);
  box(end,ink,0,-2.67,.1,1.47,5.41,.36);box(end,orange,0,-4.76,.33,1.46,.64,.21);
  ribbons.push({s,tie,end});
  const tail=joint(body,8.7*s,10.1,-6.4),hem=joint(tail,0,-6.7,-1.53);
  profile(tail,ink,[[-7,4.44,1.32,0,-1.57],[0,4.68,1.6,0,0]],12);
  profile(hem,ink,[[-5.9,3.44,.46,0,-.9],[0,4.39,1.24]],12);
  box(hem,orange,0,-4.7,-1.41,6.03,.82,.32);
  tails.push({s,tail,hem});
  for(let i=0;i<5;i++){
   const strand=profile(fly,i%2?0x553834:0x48302c,[[-3.9+1.47*Math.cos(i*3.62),.025,.037,s*(12.32+.75*Math.sin(i*2.41)+.49*i),-6+i*2.79],[.79,.82,.64,s*(12.71+.11*i),-4+i*2.48],[6,1,.81,12.51*s,-4+i*2],[14,.151,.13,10*s,-4+i*1.86]],7);
   strand.userData.strand=1
  }
 }
 return {face,hair,fringe,tips,wisp,fly,animate,bag,ribbons,tails}
}
export function seraph(root,weak,dress,joint,box,band,tube){
 const frame=joint(root,0,43,0),heart=joint(frame,0,22,0),sides=[];
 const blue=0x516e85,navy=0x182635,iron=0x96adbd,red=0xff511d,ivory=0xffe7af;
 dress(frame,'frame');dress(heart,'heart');
 weak.target=joint(heart,0,3,12.42);weak.top=joint(heart,0,27,0);
 weak.wings=[];
 // The armour moves away from this light well as each plate breaks.
 band(frame,navy,8,9,8,6,1);
 for(let i=0;i<3;i++)band(frame,i===1?red:blue,6.5+i*2,8.6,8.6,.68,1);
 for(const s of [-1,1]){
  const suffix=s<0?'L':'R',shield=joint(heart),arm=joint(heart,19*s,8,0),fist=joint(arm,4*s,-18,3);
  const leg=joint(frame,s*8,1,0),shaft=joint(leg),foot=joint(root);
  tube(frame,iron,[[s*9,3,4],[s*11,7,7],[s*7,12,7]],.54);
  const caliper=joint(foot,5.7*s,-2,0);
  caliper.rotation.z=-s*Math.PI*.5;
  band(caliper,navy,0,4,4,2.2,1);band(caliper,iron,1.12,3.2,3.2,.82,1);
  band(caliper,navy,1.76,2.78,2.78,.64,1);band(caliper,red,2.14,1.21,1.21,.27,1);
  box(foot,blue,s*2,-7.4,7.4,4.3,9,.72).rotation.z=.18*s;
  box(foot,red,s*2,-7.4,7.85,1.05,5.84,.45).rotation.z=.18*s;
  for(let j=0;j<3;j++){
   box(foot,navy,s*1.4,-14.51+j*1.31,12.54,5.6,.8,.5);
   box(shield,iron,s*(11+.94*j),1+j*1.45,10.2,4.2,.74,.75).rotation.z=.48*s
  }
  tube(heart,red,[[s*2.5,6,12.1],[s*4.8,8,11.1],[s*7.8,7.3,9.8]],.54);
  tube(heart,ivory,[[s*2.5,6,12.5],[s*4.8,8,11.51],[s*6,7.5,11.15]],.18);
  for(const [a,k] of [[shield,'shield'],[arm,'arm'],[fist,'fist'],[shaft,'leg'],[foot,'foot']])dress(a,k+suffix);
  const blades=Array.from({length:3},(_,j)=>{
   const h=joint(heart,13*s,7-j*.48,-6);dress(h,'fan'+suffix+j);return h
  });
  const fan=blades[1].children[0].geometry.attributes.position;
  let end=0;
  for(let vertex=1;vertex<fan.count;vertex++)if(fan.getY(vertex)>fan.getY(end))end=vertex;
  weak.wings.push(joint(blades[1],fan.getX(end),fan.getY(end),fan.getZ(end)));
  const blade=joint(fist,0,-19,4);if(s<0){
   dress(blade,'cleaver');
   // Fluted cap joins the two faces into a wedge, preserving the brass edge.
   const wedge=(vertices,color)=>{
    const geo=new T3.BufferGeometry();
    geo.setAttribute('position',new T3.Float32BufferAttribute(vertices,3));
    geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4,3,2,1,3,1,0]);
    geo.computeVertexNormals();
    const m=new T3.Mesh(geo);m.userData.pigment=color;blade.add(m)
   };
   wedge([-4.23,49,-2.83,5.18,49,-2.83,5.18,49,2.83,-4.23,49,2.83,6.1,62,.31],navy);
   wedge([1.43,53,-3.14,6.71,53,-3.14,6.71,53,3.14,1.43,53,3.14,6.1,62.4,.31],red);
   for(const z of [-1,1]){
    // Expose a dark cutting spine between the two emissive channels.
    box(blade,navy,1.22,29,z*3.57,2.42,38,.65).rotation.z=.052;
    for(let j=0;j<4;j++)box(blade,iron,-1.96,15+j*4.7,3.64*z,2.78,1.37,.54).rotation.z=-.53;
    box(blade,ivory,3.72,29.2,z*3.7,.66,36,.43).rotation.z=.058;
    box(blade,blue,-2.38,42.2,z*2.61,2.33,13,1.28).rotation.z=.074
   }
  }
  sides.push({s,shield,arm,fist,blades,blade,leg,shaft,foot});weak.soles.push(foot)
 }
 return (o,wind,release,step,t,kick,fall)=>{
  const aim=o.strikeType===4,open=o.shell>0?1-o.shell/3:1;
  const wing=Math.min(1,.26+(aim?.65:.26)*wind+(o.rage?.27:0)+release*.37);
  frame.position.y=43+Math.sin(t*3.7)*.62+Math.abs(step)*1.49-4.8*wind-3.3*release-23*fall;
  heart.rotation.set(.10+.16*wind+(aim?.05:.32)*release+.37*kick+.78*fall,aim?0:-wind*.72+release*.78,.057*step-.19*kick+o.roll);
  if(o.track){
   const keys=o.track.frame;
   frame.position.y+=Math.max(-6,Math.min(4,keys[1]*11));
   heart.rotation.x+=keys[9]*.21;heart.rotation.y+=keys[10]*.26;
  }
  for(const {s,shield,arm,fist,blades,blade,leg,shaft,foot} of sides){
   shield.position.set(s*open*3.16,open*2.37,.37*wind);shield.rotation.z=s*open*.38;
   blades.forEach((b,j)=>{
    const openAngle=.53+j*.444+wing*(j*.21-.056);
    b.rotation.set(-.51+.28*wing-.62*fall,s*(.19+.13*j),-s*(openAngle+.032*Math.sin(4*t+s+j)+.49*fall));
    b.scale.set(1.12,1.09+.13*wing,1)
   });
   // Drive the upper piston to a level boot, including the full crouch before a slam.
   const stride=contact(o,s);
   foot.position.set(s*14.05+stride.dx,foot.userData.plane+stride.up*5.94,stride.dz+s*4.92);
   plantMachine(o,foot,foot.position);
   foot.rotation.y=.135*s;
   const d=foot.position.clone().sub(frame.position).sub(leg.position);
   link(leg,shaft,d);shaft.scale.y/=17;
   arm.rotation.set(-.28-step*s*.19-(s<0&&!aim?wind*1.93:.27*wind)+.35*release,.19*s,s*(.32+wind*.17));
   fist.rotation.x=-.56-(aim?.22:.84)*release;
   if(o.track){
    const keys=o.track.frame,offset=s<0?27:57;
    arm.rotation.x-=.54*keys[offset+1];arm.rotation.z+=.37*keys[offset];
    fist.rotation.x+=.33*keys[offset+2];
    if(o.cover)shield.position.x-=s*6;
   }
   blade.rotation.set(1.21+wind*.42-(aim?.16:.84)*release,0,.69+wind*.22-(aim?.21:1.31)*release,'ZXY')
  }
 }
}
