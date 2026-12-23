// Articulated sluice machines. Frames share the courier's light direction and ink pass.
import {contact,limb,linkage,mounting,plantMachine} from '../../11-Animation/src/stance.js';
import {sample} from '../../11-Animation/src/retarget.js';
export function foundry({seraph,dress,T,joint,part,profile,spike,box,oval,band,tube,merge}){
 const {sin,cos,PI,max,min,abs}=Math;
 const ink=0x0b111c,black=0x202d3c,copper=0x3c5264,brass=0x8198a8,pale=0xff7636,cyan=0x253d4e,metal=0xb0c7d2,
       orange=0xff481b,fire=0xff7a23,bright=0xffeaaa,red=0xa32f37;
 // Eight-sided plates with a distinct leading bevel, merged into the driving joint.
 function plate(g,c,x,y,z,w,h,d,b=1){
  const a=w/2,q=h/2,z0=d/2,r=min(b,a*.7,q*.7,z0*.85);
  const shape=new T.Shape();
  shape.moveTo(-a+r,-q);
  for(const [u,v] of [[a-r,-q],[a,-q+r],[a,q-r],[a-r,q],[-a+r,q],[-a,q-r],[-a,-q+r]])shape.lineTo(u,v);
  shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:d-1.12*r,bevelEnabled:true,bevelSegments:1,bevelThickness:.56*r,bevelSize:.25*r});
  return part(g,c,geometry,x,y,z-z0+.56*r)
 }
 function piston(g,x,y,z,r,axis=0){
  const hub=joint(g,x,y,z);hub.rotation.z=axis;
  band(hub,ink,0,r,r,r*.87,1);band(hub,copper,.31*r,r*.87,r,.36*r,1);
  band(hub,brass,r*.5,r*.71,r*.82,r*.24,1);band(hub,ink,r*.65,r*.49,r*.49,r*.19,1);
  band(hub,orange,r*.76,r*.36,r*.36,r*.14,1);
  return hub
 }
 function vent(g,x,y,z,r,small=false){
  const cap=joint(g,x,y,z);
  band(cap,ink,0,r,r,1.22*r,1);
  for(let i=0;i<10;i++){
   const a=i*PI*.2,strip=joint(cap,sin(a)*r,0,cos(a)*r);
   strip.rotation.y=a;
   box(strip,orange,0,0,0,r*.34,r*1.02,.9);
   box(strip,fire,0,-r*.12,.54,r*.19,r*.75,.46)
  }
  for(const s of [-1,1])band(cap,s===1?brass:copper,s*r*.6,r*(s===1?1.15:1.25),r*1.18,r*.32,1);
  if(!small){band(cap,black,r*.98,r*.52,r*1.2,.55*r,1);piston(cap,0,r*1.23,0,r*.68)}
  return cap
 }
 function emblem(g,y,z,r){
  const badge=joint(g,0,y,z);
  for(let i=-2;i<=2;i++){
   const a=i*.57;spike(badge,pale,[sin(a)*r*.55,cos(a)*r*.55,0],[sin(a)*r*1.43,cos(a)*r*1.43,-.85],r*.21,.36)
  }
  for(const [c,d] of [[ink,.72],[brass,.55],[orange,.41],[fire,.25]]){
   oval(badge,c,0,0,(.72-d)*4,d*r,d*r,1.72)
  }
 }
 function guard(root,weak){
  const chest=joint(root,0,40,0),armor=joint(chest),arms=[],legs=[];
  band(chest,ink,4,13,12,15,1);
  profile(chest,black,[[4,13,12],[10,17,16],[28,20,16],[34,16,13],[36,10,9]],12);
  for(const y of [8,28,34])band(chest,y===34?brass:copper,y,y===34?16:18,y===34?16:18,2.5,.91);
  profile(armor,cyan,[[9,18,16],[12,19,17],[27,21,18],[30,19,16]],12);
  emblem(armor,16,17.6,9);emblem(chest,15,15,7.2);
  weak.target=joint(chest,0,18,16);
  const helm=vent(chest,0,39,3,8.65);
  helm.rotation.x=-.29;
  weak.top=joint(helm,0,16,0);
  // Raised cuirass and narrow waist between the shoulder yoke and the hip sockets.
  band(chest,black,0,12.1,13,10,.88);
  for(const s of [-1,1]){
   const flange=joint(chest,11.5*s,.5,1.4);
   flange.rotation.z=.19*s;
   profile(flange,copper,[[-7,3.3,7],[-5,5,9],[2,5,9],[5,3,6]],8);
   box(flange,brass,0,-3,9.2,5.8,1.13,.76);
   box(chest,ink,s*9.3,24,14.4,6.66,7.62,2.36).rotation.z=.36*s;
   tube(armor,brass,[[s*17,26,10],[s*13,29,15],[s*6,29,17],[s*2,27,18]],1.37);
   tube(armor,orange,[[s*17,23,11],[s*13,26,15],[s*6,26,17],[s*2,24,18]],.72);
   for(let j=0;j<3;j++)box(flange,ink,0,-.5+j*1.47,9.17,5,.68,1.4)
  }
  // An open furnace aperture reads even from the top-down game camera.
  box(helm,ink,0,0,8.3,14,7,2.7);
  for(let i=-1;i<=1;i++){
   box(helm,orange,i*4.21,0,9.85,2.95,6,.6);
   box(helm,bright,i*4.21,-.51,10.24,1.32,4.28,.44)
  }
  for(const s of [-1,1]){
   box(chest,brass,s*6.4,18,-16.1,5,21,2.27);
   box(chest,ink,s*6.4,18,-17.41,2.14,16,1);
   for(let i=0;i<3;i++)box(chest,orange,s*6.4,13+i*4.2,-18.1,2.51,2.32,.75)
  }
  for(const s of [-1,1]){
   const chain=limb(root,joint,box,band,s),shoe=chain.shoe;
   plate(shoe,ink,0,-3.54,1,16,6.2,23,2.25);plate(shoe,copper,0,-.68,2,15,5,21,2);
   for(const k of [-1,0,1])plate(shoe,black,0,-6.64,1+k*7.4,15,1.72,6.5,.55);
   plate(shoe,brass,0,1.63,6,13.2,1.67,8.5,1.2).rotation.x=.215;
   plate(shoe,brass,0,-2,10,15,4.61,5,1.45);
   box(shoe,black,0,-4,12.6,12,3.6,.68);
   for(let j=-2;j<=2;j++)box(shoe,metal,j*2.26,-4,13.06,1.21,1.67,.39);
   legs.push(chain);weak.soles.push(chain.shoe);
   const arm=joint(chest,s*21.5,25,0),fore=joint(arm,0,-20,0);
   oval(arm,ink,0,0,0,10,9,10);band(arm,copper,-11,7,6,13,1);
   piston(arm,s*7.3,-.5,0,7.6,-s*PI*.5);
   const shoulder=joint(armor,s*23,27,0);shoulder.rotation.z=-s*.29;
   profile(shoulder,0x60798d,[[-7,12,12],[-2,12.4,12.4],[5,10.4,10.4],[9,6,6],[10,.2,.2]],10);
   band(shoulder,brass,-5.5,12.7,12.7,2.54,1);
   plate(shoulder,ink,1*s,6,0,15,6,16,2.4);
   plate(shoulder,metal,2*s,7,0,15,6,15.8,2.62);
   plate(shoulder,cyan,s*3,10.2,-.8,7.85,1.36,10.8,.48);
   for(let j=0;j<3;j++)plate(shoulder,orange,3*s,11.04,-4.3+j*3.38,5.35,.61,1.47,.3);
   for(const sign of [-1,1])plate(shoulder,black,sign*7.72,2,9.45,2.5,12.1,1.63).rotation.z=-.41;
   piston(shoulder,s*10.76,-.5,0,4.85,-s*PI*.5);
   for(const k of [-1,0,1])box(shoulder,orange,k*5.3,.5,11.28-1.24*k*k,2.74,8.1,1.87).rotation.z=-.6;
   band(fore,black,-8,6,8,20,1);band(fore,brass,-12,8.4,8.4,3.1,1);
   band(fore,cyan,-7,8.2,8.2,6.2,1);piston(fore,-s*3,0,0,6.1,-s*PI*.5);
   box(fore,black,0,-20,0,12,10,13);
   for(let i=-1;i<=1;i++)box(fore,copper,0,-20+i*2.87,5,11,2.19,4);
   arms.push({arm,fore,s})
  }
  // Lock both palms to a common shaft. The head sits beyond the outside hand.
  const hammer=joint(chest),head=joint(hammer,58,0,0);
  weak.hammer=head;
  const hand=({arm,fore})=>new T.Vector3(0,-20,0).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(arm.quaternion).add(arm.position);
  box(hammer,ink,24,0,0,71,5.12,5.12);
  for(const x of [-9,7,13,19,25,31,44])plate(hammer,x===-9?orange:copper,x,0,0,2.45,6.4,6.4,.75);
  plate(head,black,0,0,0,22,22,21,3.3);
  for(const s of [-1,1]){
   plate(head,brass,10.2*s,0,0,4.9,24,23,2.25);
   plate(head,ink,12.82*s,0,0,1.48,18,18,.7);
   plate(head,copper,13.5*s,0,0,1,13,14,.45);
   piston(head,14.14*s,0,0,4.2,-s*PI*.5);
   plate(head,copper,0,s*11,0,18.8,2.78,19,1.2);
   plate(head,black,0,s*12.53,0,13,1.29,15,.53);
   plate(head,orange,0,s*13.24,0,9,.45,2.42,.1);
   plate(head,ink,0,0,s*10.5,16,19,1.4,.55);
   for(let i=-1;i<=1;i++)plate(head,orange,i*4.51,0,s*11.38,2.48,13.9,1.12,.64).rotation.z=-.36
  }
  return (o,u,v,f,t,impact,fold)=>{
   armor.visible=o.shell>0;hammer.visible=true;
   const breath=sin(3.7*t+(o.id||0))*.48;
   chest.position.y=40+abs(f)*1.36-2.4*u-5.6*v-(o.open>0?5:0)+breath;
   chest.rotation.set(.089-.28*u+.36*v+(o.stun?.36:0),-.32*u+.19*v+.086*f,.036*f);
   chest.rotation.z+=o.roll;
   if(o.track){
    const keys=o.track.frame;
    chest.position.y+=max(-5,min(3,keys[1]*8));
    chest.rotation.x+=.15*keys[9];chest.rotation.y+=.29*keys[10];
   }
   helm.rotation.x=-.29+.12*u-.14*v-.08*impact;
   helm.rotation.y=.25*u-.14*v-.06*f;
   chest.position.y-=10*fold;
   chest.rotation.x+=.57*fold-.36*impact;
   chest.rotation.y+=.26*impact;
   head.rotation.x=.1+.27*impact-.32*u+.28*v;
   for(const {arm,fore,s} of arms){
    arm.rotation.x=-.36-1.83*u+.22*v+.072*f-.34*impact+.49*fold+s*.083;
    fore.rotation.x=-1.01+.19*u+.12*v;
    arm.rotation.z=-s*.106;
    if(o.track){
     const keys=o.track.frame,offset=s<0?27:57;
     arm.rotation.x-=keys[offset+1]*.42;arm.rotation.z+=keys[offset]*.21;
     fore.rotation.x+=keys[offset+2]*.31;
    }
   }
   hammer.position.copy(hand(arms[0]));
   hammer.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),hand(arms[1]).sub(hammer.position).normalize());
   if(!fold&&(v>0||o.open>0||o.stun||impact||o.track)){
    // Stop the head at the deck, with both hands still attached. Solve the
    // legs afterwards so the extra compression never moves a planted sole.
    chest.updateMatrix();hammer.updateMatrix();head.updateMatrix();
    const transform=chest.matrix.clone().multiply(hammer.matrix).multiply(head.matrix).elements;
    let bottom=0;
    for(const part of head.children){
     if(!part.geometry)continue;
     const v=part.geometry.attributes.position.array;
     for(let i=0;i<v.length;i+=3)
      bottom=min(bottom,transform[1]*v[i]+transform[5]*v[i+1]+transform[9]*v[i+2]+transform[13])
    }
    chest.position.y-=bottom
   }
   for(const {side:s,upper,lower,shoe} of legs){
    const stride=contact(o,s),spread=s*14.2;
    const hip=mounting(chest,s*10.5,-2,0);
    const to=new T.Vector3(spread+stride.dx,shoe.userData.plane+6.65*stride.up,s*4.1+stride.dz);
    linkage(upper,lower,shoe,hip,plantMachine(o,shoe,to),1,s*.22);
    shoe.rotation.y=.13*s
   }
  }
 }
 function hound(root,weak){
  const body=joint(root,0,22,0),head=joint(body,0,0,19),legs=[],tail=joint(body,0,2,-21);
  weak.top=joint(body,0,25,-12);weak.target=joint(head,0,1,5);
  // A sloped keel and layered flank guards keep the belly clear of the deck.
  profile(body,black,[[-8,6,18],[-2,10,24],[4,11,24],[11,5,15]],10);
  for(const s of [-1,1]){
   tube(body,brass,[[s*11,1,-17],[s*12,7,-6],[s*13.5,9,9],[s*8,11,16]],1.65);
   tube(body,orange,[[s*11,1,-10],[s*12.1,4,-2],[s*13.5,5,10]],.78);
   spike(head,metal,[s*8,1,6],[s*11,-6,18],3.11,.67);
   spike(head,bright,[s*10.42,3,12],[s*7,3,18],1.48,.61)
  }
  oval(body,ink,0,0,0,11.5,10,27);oval(body,metal,0,3,9,14,10,15);
  for(let i=0;i<5;i++){
   const z=14-i*7;
   box(body,i%2?copper:cyan,0,4,z,21,12,6.22).rotation.x=-.17;
   spike(body,i%2?brass:orange,[0,11,z],[0,24-i*.94,z-12],5.64,.44)
  }
  for(let i=0;i<6;i++)box(tail,i%2?brass:ink,0,sin(i*.55)*6,-i*4.52,4.4-i*.31,4.81-i*.3,6.8).rotation.x=.64*cos(i*.55);
  spike(tail,orange,[0,3,-21],[0,-5,-34],3.2);
  plate(head,ink,0,0,4,17,14,17,3);plate(head,copper,0,1,12,14,10,14,2.1);
  plate(head,ink,0,-1,17,15,6.7,7);
  plate(head,brass,0,6,11,16,5,19,2.1).rotation.x=.29;
  plate(head,ink,0,4.1,19.83,12,3,2.8);
  plate(head,fire,0,4.2,21.36,9.6,1.61,.8);
  plate(head,bright,0,4.2,21.88,4.7,.78,.4);
  box(head,ink,0,-5,12,14,4.1,16).rotation.x=-.31;
  for(let i=-2;i<=2;i++){
   box(head,fire,i*2.62,-1,20.6,1.35,4,.71);
   spike(head,i%2?brass:pale,[i*2.73,-.53,20.2],[i*2.73,-6.1,21.5],1.33)
  }
  for(let j=-1;j<=1;j++)box(head,brass,j*4.7,8,10,2,1.08,16).rotation.x=.29;
  for(const s of [-1,1]){
   spike(head,brass,[s*6,6,3],[s*13,23,-5],4.86);
   spike(head,orange,[s*6,7,4],[s*11,18,0],2.62);
   box(head,ink,s*9,3.72,9,2.5,6,11).rotation.x=.27;
   box(head,orange,s*10.45,3.67,10,.72,2.4,8).rotation.x=.26;
   box(head,orange,s*7.3,3.14,13,2.61,2.25,11).rotation.x=.26;
   box(head,bright,s*8.74,3.14,12,.62,1.26,7).rotation.x=.26;
   for(const end of [-1,1]){
    const chain=limb(root,joint,box,band,s,true,true),paw=chain.shoe;
    piston(body,s*13.8,-1,end*13,8.3,-s*PI*.5);
    plate(paw,copper,0,.12,1,9.6,5.2,11,1.65);
    plate(paw,ink,0,-2.17,1,9.6,1.66,9.6,.63);
    for(let i=-1;i<=1;i++)spike(paw,metal,[i*3.17,-.34,4],[i*3.46,-3,11],1.98);
    legs.push({...chain,end});weak.soles.push(paw)
   }
  }
  return (o,u,v,f,t,impact,fold)=>{
   body.position.y=25+abs(f)*1.85-u*4.81+(o.rush>0?2:0);
   body.rotation.x=.1+.162*u-.26*v+(o.stun?.24:0)+.36*fold-.35*impact;body.position.y-=11*fold;body.rotation.z=o.roll;
   head.rotation.x=-.22-.16*u-.35*v-.45*impact+.54*fold;head.rotation.z=.07*sin(t*3+o.id);
   tail.rotation.y=.44*sin(t*6+o.id)+.27;tail.rotation.x=.31+u*.66;
   if(o.track){
    const {frame:keys,id,force}=o.track;
    body.rotation.y=keys[10]*.19;
    body.rotation.z+=id===83?1.18*force:.16*keys[11];
    head.rotation.y=(id===82?1.17*force:0)+keys[13]*.2;
    tail.rotation.y+=.31*keys[27];
   }
   for(const {side:s,end,upper,lower,shoe} of legs){
    const foot=contact(o,s*end),reach=o.rush>0?11*v:0;
    const hip=mounting(body,s*11,-1,end*13);
    const to=new T.Vector3(s*12+foot.dx,shoe.userData.plane+6.3*foot.up,end*(15+(u*2.3+reach)*(o.track?foot.up:1))+foot.dz);
    linkage(upper,lower,shoe,hip,plantMachine(o,shoe,to),-end,s*.24);
    shoe.rotation.y=.082*s
   }
  }
 }
 function lantern(root,weak){
  const body=joint(root,0,37,0),hood=joint(body,0,34,0),arm=joint(body,10,22,0),lamp=joint(arm,0,-7,25);
  const legs=[];
  weak.target=joint(body,0,20,10);weak.top=joint(hood,0,17,-4);
  weak.lamp=joint(lamp,0,-11,9.13);
  profile(body,black,[[-9,17,11],[3,8,8],[13,7,6],[23,11,10],[27,9,8]],8);
  band(body,brass,10,9,8,3);band(body,copper,20,11,11,2);
  for(const s of [-1,1]){
   const chain=limb(root,joint,box,band,s,true),foot=chain.shoe;legs.push(chain);weak.soles.push(chain.shoe);
   box(foot,copper,0,0,2,10,6,14);box(foot,ink,0,-2,2,11,3,15);
   box(foot,metal,0,-.5,9.3,7.4,1.72,1.29);
   const flap=joint(body,s*8,3,-3.2);chain.flap=flap;
   profile(flap,black,[[-20,3.2,2,4*s,-7.5],[-11,6.8,3,3*s,-6],[1,6.1,4],[7,4.7,3.2]],7);
   tube(flap,brass,[[s*8,-14,-5.2],[s*9,-8,-4.7],[s*5,2,0]],.79);
   box(flap,orange,3.52*s,-15,-8.6,7.46,1.06,2).rotation.z=s*.16;
   box(body,0xe5d5af,s*7,4,8,7.6,19,2).rotation.z=s*.37;
   box(body,copper,s*7,7,9,1.5,16,1.8).rotation.z=s*.37;
   band(body,black,19,8,9,7);
   spike(hood,metal,[s*7,-1,-1],[s*12,-12,0],5.2);
   box(hood,brass,s*8,1,8,1.8,16,1.8).rotation.z=-s*.35
  }
  for(const s of [-1,1]){
   plate(body,brass,11.2*s,22,1.7,9.7,10.4,13,2.64).rotation.z=-.46*s;
   plate(body,ink,11.2*s,22,8,7.1,5.4,1.2,.54).rotation.z=-.46*s;
   box(body,orange,11.2*s,22,8.8,4.77,1.2,.68).rotation.z=-.46*s;
   tube(hood,ink,[[s*8,1.4,10.5],[s*4,1.8,12],[0,1.67,12.76]],1.5);
   tube(hood,fire,[[s*7,.87,11.84],[s*4,.54,13.12],[0,.24,13.84]],.75)
  }
  band(body,cyan,26,14,10,7);vent(hood,0,0,3,7,true);
  profile(hood,0xd2c4a2,[[0,12,12],[9,10,11],[14,6,9,0,-2],[16,.4,.4,0,-4]],10);
  tube(hood,ink,[[0,3,12],[0,12,8],[0,16,-1],[0,9,-11]],2.1);
  vent(body,-7,20,-11,8);tube(body,ink,[[-7,13,-12],[-23,0,-12],[-23,3,0],[-16,10,7]],2.72);
  tube(body,copper,[[-11,22,0],[-17,9,5],[-10,10,15]],4.1);
  box(body,black,-10,10,20,8,9,31).rotation.x=.26;
  for(const i of [0,1,2])box(body,brass,-10,9-i*1.92,21+i*7,10,11,2.73).rotation.x=.26;
  tube(arm,metal,[[0,0,0],[9,-8,7],[7,0,17],[0,1,24]],3.52);
  tube(lamp,brass,[[0,0,0],[1,9,0],[0,11,0],[-1,9,0],[0,0,0]],.95);
  vent(lamp,0,-10,0,8.5);band(lamp,orange,-10,8.98,8.98,10,1);
  band(lamp,fire,-11,9.13,9.13,6.21,1);
  for(let i=0;i<6;i++)box(lamp,ink,sin(i*PI/3)*9.5,-10,cos(i*PI/3)*9.5,1.74,11,1.74);
  spike(lamp,brass,[0,-15,0],[0,-24,0],4.26);
  return (o,u,v,f,t,impact,fold)=>{
   body.position.y=43+abs(f)*1.54+.55*sin(3.4*t+o.id)-v*3;
   body.rotation.set(.09-u*.15+.29*v+(o.stun?.4:0),.085*f-.23*u+.18*v,o.roll-.039*f);
   body.rotation.x+=.54*fold-.33*impact;body.position.y-=15*fold;
   hood.rotation.x=-.34-u*.37+.53*fold-.43*impact;arm.rotation.x=-1.21*u+.31*v+.07*f-.74*impact+.43*fold;
   if(o.track){
    const keys=o.track.frame;
    body.rotation.y+=keys[10]*.31;body.position.y+=max(-4,min(3,keys[1]*11));
    arm.rotation.z=.57*keys[57];arm.rotation.x-=.52*keys[58];hood.rotation.x+=keys[12]*.17;
   }
   lamp.rotation.x=-arm.rotation.x+.26*sin(4*t)-body.rotation.x;
   for(const {side:s,upper,lower,shoe,flap} of legs){
    const foot=contact(o,s);
    const hip=mounting(body,s*6,-1,0);
    const to=new T.Vector3(s*8+foot.dx*.8,shoe.userData.plane+5.7*foot.up,foot.dz-s*3);
    linkage(upper,lower,shoe,hip,plantMachine(o,shoe,to),1,s*.13);
    shoe.rotation.y=.11*s;flap.rotation.x=.19-.16*s*f+.19*u+.33*v
   }
  }
 }

 function make(scene,kind){
  const pivot=joint(scene),root=joint(pivot);
  const weak={soles:[]};
  const key=typeof kind==='string'?kind:
   kind===3?'seraph':kind===1?'hound':kind===2?'lantern':'guard';
  const apply=key==='seraph'?seraph(root,weak,dress,joint,box,band,tube):
   key==='hound'?hound(root,weak):key==='lantern'?lantern(root,weak):guard(root,weak);
  if(key!=='seraph')root.traverse(obj=>{if(obj.isMesh)obj.userData.strand=-3});
  merge(root);pivot.visible=false;
  // Measure the bevel, toe and tread once with each boot at its rest origin.
  for(const foot of weak.soles)foot.userData.plane=-new T.Box3().setFromObject(foot,true).min.y;
  return {pivot,weak,pose(o,t,fit){
   const w=o.wind>0?1-o.wind/o.windMax:0,f=(o.step??(o.moving?1:0))*cos((o.gait||0)*PI*2);
   const v=o.attack>0?min(1,o.attack/((o.kind===0)?.48:.33)):0;
   const hit=o.recoil>0?max(0,1-o.recoil/(o.hitSpan||.18)):1;
   const drop=max(0,(w-.865)/.135),tilt=min(1,w*1.93)*(1-drop*drop);
   const out=o.fall||0,fold=min(1,max(0,(out-.15)*1.6))**2;
   const kick=(o.force||.48)*(.62*cos(hit*6.5)+.6*sin(hit*6.5))*(1-hit)**2;
   const rel=(o.pushAngle??o.a+PI)-o.a;
   const forward=cos(rel),side=-sin(rel);
   // Weight stays on the grounded foot. Upper parts rotate first, then the base yields.
   const torque=kick*((kind===1||key==='hound')?.39:(kind===3||key==='seraph')?.15:.29);
   const roll=(o.open>0?.07:0)-side*torque;
   root.rotation.set(0,PI/2-o.a,((kind===1||key==='hound')?.78:.29)*fold,'YXZ');
   root.position.y=((kind===1||key==='hound')?6:3)*sin(PI*out);
   const track=o.motion?sample(o.motion,o.motion.loop&&o.moving?o.gait:undefined):null;
   const drive=track&&!track.loop?track.force:0;
   const lift=track?drive*max(0,-track.phase):tilt*tilt*(3-2*tilt);
   const follow=track?drive*(1-max(0,-track.phase)):max(v,drop*drop);
   if(o.air)root.position.y+=21*sin(PI*o.air/18);
   apply({...o,track,roll,owner:o,fit,clock:t,stride:fit.stride/fit.scale},lift,follow,f,t,-kick*forward,fold)
  }}
 }
 return make
}
