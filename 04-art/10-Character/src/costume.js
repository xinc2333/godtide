// Constructed garments follow the spine, shoulder, belt and thigh joints independently.
export function tailor({T,joint,part,profile,box,tube,oval,band,ink,navy,orange,light,skin,pelvis,body}){
 const steel=0x9ca9b3,stitch=0x516070;
 const ribbons=[],tails=[];
 band(pelvis,ink,-3,14,15,12,.67);
 profile(body,ink,[[0,11,7],[10,12,8],[18,15,9],[26,16,9],[30,10,7],[32,6,6]],24);
 profile(body,light,[[5,12.9,8.46],[12,13.24,9.65],[22,15.38,10.91],[27,14.42,10.12],[29,10.13,8.18],[30.1,7.9,6.77]],28);
 band(body,skin,33.71,5.2,5.71,10.4,.98).userData.strand=-1;
 band(body,ink,5.35,14.2,14.53,3.46,.69);
 for(const s of [-1,1]){
  // Raised black collar and vermilion lining leave a V at the front.
  const pts=[[s*11,23,9.61],[s*13.36,31.22,6.31],[s*12,33.92,-3.58],[s*6.88,34.41,-8.02],[0,34,-8.08]];
  tube(body,ink,pts,2.43);
  tube(body,orange,pts.map(([x,y,z])=>[x*.89,y+.71,z+.98]),1.83);
  oval(body,0xc9d6dd,s*9.92,26,10.23,.72,.62,.61);
  tube(body,light,[[s*10,25,10.82],[s*11,22,12.2],[s*11.8,16,12.42]],.39);
  const bib=joint(body,s*3.4,29.31,8.05);bib.rotation.set(-.28,.1*s,s*.22);
  oval(bib,0x8f9baa,0,0,0,4.33,3.41,1.82);
  oval(bib,light,0,.29,.17,4.24,3.27,1.89);
  box(bib,orange,s*1.42,.3,2.03,1.87,.41,.19);
  box(bib,orange,s*1.42,.3,2.03,.41,1.89,.19);
  // Grosgrain bow and opposing vent zippers
  oval(body,ink,2.51*s,25.35,11.16,2.93,1.56,.74).rotation.z=.28*s;
  const tie=joint(body,.49*s,25.32,11.83),end=joint(tie,0,-4.18,.14);
  box(tie,ink,0,-2.11,0,1.67,4.45,.63);
  box(end,ink,0,-2.36,0,1.58,4.88,.54);
  box(end,0x6a7484,0,-4.24,.29,1.64,.49,.17);
  ribbons.push({s,tie,end});
  const tail=joint(body,s*11.16,12.2,-6.39);
  const hem=joint(tail,0,-6.14,-1.36);
  profile(tail,navy,[[-6.7,4.89,1.96,0,-1.33],[-3.05,5.14,2.08,0,-.7],[2.36,4.62,2.71]]);
  profile(hem,navy,[[-6.53,5.17,1.7,0,-1],[-4.12,5.03,2.18,0,-.4],[.8,4.91,2.29]]);
  band(hem,orange,-6.47,5.19,5.28,.98,.34).position.z=-1;
  band(hem,ink,-7.46,5.3,5.31,1.21,.33).position.z=-1;
  tails.push({s,tail,hem});
  for(let i=0;i<11;i++)box(body,steel,s*(6.1+i*.23),7+i*1.66,9.79+.37*Math.sin(i*.36),.81,1.11,.91);
  const patch=joint(body,s*10.72,14.64,8.27);patch.rotation.y=s*.46;
  box(patch,navy,0,0,0,8.68,11,2.9);
  box(patch,0xdbe2eb,0,.43,1.14,8.16,10.38,1.42);
  box(patch,steel,0,3.98,2.23,8.51,3.74,.72);
  box(patch,ink,0,2.35,2.68,2.04,3.12,.76);
  box(patch,orange,0,.32,3.08,1.14,4.22,.62);
  for(const x of [-1,1])box(body,stitch,8*s+2.8*x,15,-10.7,1.04,15,.71);
  for(const y of [-1,1]){
   box(body,orange,7.5*s,17+5.5*y,-11.67,1.54,4.54,.55);
   box(body,orange,5.71*s,17+7*y,-11.72,4.6,1.5,.54)
  }
 }
 box(body,ink,0,26,11.83,2.72,2.77,1);
 box(body,steel,0,26.1,12.54,1.64,1.64,1).rotation.z=.78;
 band(pelvis,navy,1.83,14.71,14.89,4,.72);
 box(pelvis,steel,0,1.84,10.55,9.48,4.67,1.1);
 box(pelvis,ink,1.44,1.85,11.2,1.47,3.48,.72);
 tube(pelvis,ink,[[-14,.39,4],[-13,-4.9,10],[-11,-5.1,11.4],[-8,.66,10.32]],.92);
 for(let i=0;i<8;i++)oval(pelvis,orange,-14+i*.72,-.63-4.84*Math.sin(.422*i),6+i*.76,.51,.64,.71);
 // Aperture emblem and two short shoulder straps follow the same curve as the jacket.
 box(body,ink,0,16.52,-9.93,17.63,17.64,1.47);
 part(body,light,new T.TorusGeometry(5.91,.65,6,30),0,17,-11.14);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  box(body,i===2?orange:light,3.71*Math.sin(a),17+3.71*Math.cos(a),-11.28,4.81,1.86,.33).rotation.z=.5-a
 }
 const bag=joint(pelvis,13,-3,10.89);
 tube(bag,steel,[[0,2,0],[0,6,-2],[-4,6,-5]],.47);
 box(bag,orange,0,-1,0,9.77,7.56,4.72);box(bag,light,0,2.13,0,9.43,1.63,4.73);
 oval(bag,ink,.87,-1,2.63,3.09,3.11,1.16);oval(bag,steel,.87,-1,3.42,2.29,2.25,.75);
 oval(bag,navy,.87,-1,4.16,1.67,1.63,.56);
 return {bag,ribbons,tails}
}
export function blade({T,part,joint,box,band,profile,oval,sword,ink,orange,light}){
 const grip=joint(sword);grip.rotation.x=Math.PI/2;
 band(grip,ink,-4,1.84,1.97,32,1);
 for(let i=0;i<11;i++)band(grip,i===0||i===10?orange:0x3f4e5e,-18.5+i*2.31,2,2,.29,1);
 // Industrial black / white / orange palette. Geometry and all socket coordinates
 // remain unchanged so trajectory, grip and pose contracts keep their anchors.
 const steel=0xd9e6f1,spine=0x202a38;
 profile(grip,orange,[[-25,.1,.1],[-21,3.56,3.56],[-18.5,2.17,2.17]],4);
 // Diamond section with a distinct ricasso, bevel, secondary facets, glowing fuller and steel tip.
 profile(grip,spine,[[6,2,2],[11,3.61,8.5],[18,2.98,6.85],[72,2,5.57],[83,1.91,4.31],[95,.03,.03]],4);
 for(const s of [-1,1]){
  profile(grip,s>0?light:orange,[[12,.12,.12,0,s*8.26],[17,1.36,.96,0,s*6.86],[75,1.23,.93,0,s*5.16],[83,.92,1.13,0,s*4.17],[95,.07,.07]],4);
  profile(grip,steel,[[17,.12,.13,2.97*s,0],[20,.21,.42,2.95*s,0],[72,.14,.53,2.04*s,0],[87,.07,.1,1.21*s,0]],4);
  box(grip,light,0,10,s*6.41,5,3.37,9.54).rotation.x=.59*s;
  box(grip,ink,s*2.72,11,0,2.36,9.55,9.55).rotation.x=.785;
  box(grip,orange,s*4.03,11,0,.89,6.46,6.46).rotation.x=.785;
  box(grip,light,s*4.54,11,0,.7,3.49,3.49).rotation.x=.785
 }
 const ribbon=joint(sword,0,0,-21);
 profile(ribbon,orange,[[-14,.09,.05,-2,-8],[-12,1.31,.46,-3,-8],[-6,1.17,.66,-2,-6],[0,.9,.89]],8);
 return ribbon
}
