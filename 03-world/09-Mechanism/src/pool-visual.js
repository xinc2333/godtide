import { current } from '../../08-Level/src/progress.js';
import { basinMaterial, rimWash } from '../../07-Environment/src/basin-materials.js';
import { Extended } from '../../../02-gameplay/06-Balance/src/balance.js';
import { bounds, board, blocked, gate, GateX, GateY, GateWidth, Channel, Bridge, Insulation, Posts, Buoys, Locks } from '../../07-Environment/src/pool-geometry.js';

// Once a room is won its machines go down into the deck: 0 standing, 1 flush with the floor.
const wonAt=new WeakMap();
export function lowered(state,time){
 if(!state?.open){if(state)wonAt.delete(state);return 0}
 if(!wonAt.has(state))wonAt.set(state,time-(state.calm?1:0));
 return Math.min(1,Math.max(0,(time-wonAt.get(state))/.4));
}
export function gateContact(context,aspect,state,player,time,flashes,threatened){
 if(!blocked(state,player,player,threatened?52:player.r+1))return;
 const frame=flashes?Math.floor(time*12):0,side=Math.sign(gate(state)-player.x)||1;
 const pulse=flashes?.5+.5*Math.sin(time*11):.5;
 context.save();context.translate(player.x,player.y*aspect);context.scale(side,1);
 context.lineJoin='round';context.lineCap='round';
 context.beginPath();
 for(const sign of [-1,1]){
  context.moveTo(0,4);
  for(let step=1;step<=7;step++){
   const rise=step*16+4*Math.sin(step*7.4+frame),reach=22+15*Math.sin(step*.39)+10*Math.cos(frame*2.8+sign*step*2.5);
   context.lineTo(sign*(reach+7),-rise+6);context.lineTo(sign*(reach-5),-rise);
  }
 }
 context.moveTo(Math.abs(gate(state)-player.x),-39);
 context.lineTo(49,-31-7*pulse);context.lineTo(53,-46);context.lineTo(29,-51);
 for(const [tint,width] of [['#440877ac',12+4*pulse],['#c24aff',7],['#fff3ff',2.8]]){
  context.strokeStyle=tint;context.lineWidth=width;context.stroke();
 }
 context.beginPath();context.ellipse(0,0,48,23,0,.1,Math.PI-.1);
 context.strokeStyle='#7c14be';context.lineWidth=11;context.stroke();
 context.strokeStyle='#f1a6ff';context.lineWidth=5;context.stroke();context.restore();
}

export function clipSafeDeck(context,aspect,edge,warnings,shade=false){
 const width=Insulation+(shade?5:0);
 context.beginPath();
 context.rect(-width,-edge.y*aspect,width*2,edge.y*aspect*2);
 context.rect(-edge.x,-width*aspect,edge.x*2,width*aspect*2);
 context.clip();
 for(const hazard of warnings){
  if(hazard.conductive)continue; // No wet section reaches the deck.
  const padding=15,radius=hazard.r+padding;
  context.save();context.translate(hazard.x,hazard.y*aspect);context.scale(1,aspect);
  context.beginPath();
  if(hazard.shape==='line'){
   context.rotate(hazard.a);context.rect(-padding,-radius,hazard.len+2*padding,radius*2);
  }else{
   context.arc(0,0,radius,0,Math.PI*2);
   if(hazard.inner>padding){
    context.moveTo(hazard.inner-padding,0);context.arc(0,0,hazard.inner-padding,0,Math.PI*2,true);
   }
  }
  context.restore();
  if(shade){context.fillStyle='#10202edf';context.fill('evenodd')}
  context.rect(-edge.x,-edge.y*aspect,edge.x*2,edge.y*aspect*2);
  context.clip('evenodd');
 }
}

// The only electrical trace is the one joining the terminal and the strike
// in LockVisual.deck. Keep the bridge rails quiet except along a real exit.
export function bridgeRails(context,aspect,edge,warnings){
 context.save();clipSafeDeck(context,aspect,edge,warnings,true);
 context.scale(1,aspect);context.lineJoin='round';
 context.beginPath();context.lineCap='butt';
 const rail=Insulation-5,sides=[-1,1];
 for(const across of sides)for(const down of sides){
  context.moveTo(edge.x*across,rail*down);context.lineTo(rail*across,rail*down);
  context.lineTo(rail*across,edge.y*down);
 }
 context.strokeStyle='#082b2d';context.lineWidth=9;context.stroke();
 context.strokeStyle='#39d990';context.lineWidth=5.6;context.stroke();
 context.strokeStyle='#b6f8c2';context.lineWidth=1.65;context.stroke();
 context.restore();
}

export function poolVisual({g,K,line,polygon,ring,glow}){
 const {sin,cos,PI,hypot,atan2,min,max}=Math,tau=2*PI;
 const signs=[-1,1],ink='#071521',steel='#526e80',edge='#a1bbca',aqua='#56fff0',gold='#ffca62',white='#edfbff',danger='#ff3850';
 const boss=Extended.boss,shrink=Math.ceil(boss.inner*60);
 const outer=bounds({phaseTicks:0}),inner=bounds({phaseTicks:shrink+boss.shrinkWarning+boss.shrinkFrames});
 function box(left,top,width,height,fill,border,weight=2){
  if(fill){g.fillStyle=fill;g.fillRect(left,top,width,height)}
  if(border){g.strokeStyle=border;g.lineWidth=weight;g.strokeRect(left,top,width,height)}
 }
 function disc(left,top,radius,fill,border,weight=2){
  g.beginPath();g.arc(left,top,radius,0,tau);g.fillStyle=fill;g.fill();
  if(border){g.strokeStyle=border;g.lineWidth=weight;g.stroke()}
 }
 function block(left,top,width,height,depth,fill,front='#172b3a',highlight=edge){
  box(left,top+depth,width,height,front,ink,3);
  box(left,top,width,height,fill,ink,3);
  line(left+2,top+2,left+width-2,top+2,highlight,2.4);
  line(left+2,top+height,left+width-2,top+height,'#0b1c27',2);
 }
 function flange(radius,depth,light){
  disc(4,depth+5,radius+3,'#00081182');disc(0,depth,radius,'#0e2635',ink,4);
  ring(0,depth,radius-3,'#375869',3,radius-3,.2,2.9);
  disc(0,0,radius,steel,ink,4);ring(0,0,radius-3,edge,2,radius-3,3.1,5.25);
  disc(0,0,radius-12,ink,light,3);
  for(let bolt=0;bolt<8;bolt++){
   const angle=bolt*PI/4,offset=(radius-6)*cos(angle),height=(radius-6)*sin(angle);
   box(offset-3,height-2,6,6,ink);box(offset-2,height-3,4,4,edge);
  }
 }
 function stripes(start,end,top,depth,color,step=32){
  box(start,top,end-start,depth,ink);
  g.beginPath();
  for(let left=start;left+step<end;left+=step){
   g.moveTo(left,top+depth);g.lineTo(left+step*.35,top);
   g.lineTo(left+step*.85,top);g.lineTo(left+step*.5,top+depth);g.closePath();
  }
  g.fillStyle=color;g.fill();
 }
 function grid(width,height,pitch,color){
  g.save();g.beginPath();g.rect(0,0,width,height);g.clip();g.beginPath();
  for(let left=-height;left<width;left+=pitch){
   g.moveTo(left,0);g.lineTo(left+height,height);g.moveTo(left,height);g.lineTo(left+height,0);
  }
  g.strokeStyle=color;g.lineWidth=2;g.stroke();g.restore();
 }
 function pipe(length,active,time){
  block(0,-13,length,26,5,'#334e60');
  box(0,-7,length,14,ink);line(0,0,length,0,active?'#24afa5':'#996439',5);
  for(let left=78;left<length-42;left+=91){
   for(const sign of signs)box(left,sign*10-4,11,8,steel,ink);
  }
  if(!active)return;
  g.save();g.setLineDash([65,88]);g.lineDashOffset=-time*245;
  line(0,0,length,0,aqua,7);line(0,0,length,0,white,2.4);g.restore();
  for(let left=64+time*135%117;left<length-64;left+=117){
   polygon([left-15,-19,left+13,0,left-15,19,left-6,0],gold,ink,3);
  }
 }
 function rim(length,color,alarm,quiet){
  box(-length,-10,length*2,21,'#060b11');line(-length,-9,length,-9,'#ffffff24',1.6);
  if(quiet){line(-length,1,length,1,'#1c242b',7);line(-length,1,length,1,'#a8793a',3);return}
  if(alarm){stripes(-length+3,length-3,-5,11,color,46);return}
  g.setLineDash([148,16,8,16]);g.lineDashOffset=length%188;line(-length,2,length,2,color,4.4);g.setLineDash([]);
 }
 function floodDoor(length,depth,alarm,pulse){
  const count=Math.ceil(length/72),span=2*length/count;
  box(-length,0,2*length,depth,'#081420');
  for(let part=0;part<count;part++){
   const start=-length+part*span;
   block(start+2,5,span-5,depth-13,5,'#242a33','#080b10','#7a6a58');
   box(start+13,14,span-27,depth-34,'#10141a',ink);
   for(const side of signs){
    const x=start+span*.5+side*(span*.5-11);
    box(x-3,9,6,depth-22,'#091724');
    box(x-2,11,2,depth-26,'#7997aa');
    box(x-4,depth-22,8,7,'#213644','#8facb9',1);
   }
   if(depth>68)stripes(start+19,start+span-18,depth-32,8,alarm?'#fa7144':'#b9753d',24);
   polygon([start+15,15,start+32,15,start+span-15,depth-23,start+span-33,depth-23],'#2f3640');
   box(start+span*.5-20,5,40,8,ink);
   box(start+span*.5-14,6,28,5,alarm?danger:'#cd8b44');
   if(alarm)glow(start+span*.5,6,47,danger,.27+.4*pulse,33);
  }
 }
 // The room keeps its own frame colour, pulled towards the light of its act.
 const blend={};
 function frame(color,act){
  return blend[color+act]??='#'+[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*(act===2?.3:.55)+parseInt(['#ff8a4a','#5fc8f0','#ffab48'][act].slice(i,i+2),16)*(act===2?.7:.45)).toString(16).padStart(2,'0')).join('');
 }
 function perimeter(state,width,height,color,time,quality){
  const final=state.id==='B7',alarm=final&&state.phase===2&&state.phaseTicks>shrink&&width>inner.x;
  const pulse=.5+.5*sin(8*time),lamp=alarm?danger:color;
  for(const axis of [0,1])for(const side of signs){
   const length=axis?height:width,extent=axis?width:height,limit=axis?inner.x:inner.y;
   g.save();g.rotate(axis*PI/2);g.scale(1,side);g.translate(0,extent);
   if(state.pool===2&&!final){
    g.save();g.scale(1,-1);rimWash(g,length,quality);g.restore();
   }
   if(final){
    floodDoor(length,49+(axis?outer.x:outer.y)-extent,alarm,pulse);
    if(alarm){
     const track=limit-extent,span=axis?inner.y:inner.x;
     line(-span,track,span,track,ink,9);g.setLineDash([27,14]);
     line(-span,track,span,track,danger,5);g.setLineDash([]);
     for(let left=-span+55;left<span;left+=137){
      const top=track+min(33,(extent-limit)*.62);
      polygon([left-13,top+6,left,top-8,left+13,top+6,left,top],danger,ink,2);
     }
    }
   }
   rim(length,lamp,alarm,state.calm);
   g.restore();
  }
  for(const side of signs)for(const end of signs){
   const left=side*(width-28),top=end*height;
   block(left-29,top-13,58,25,6,'#203446');box(left-21,top-7,42,10,lamp);
   glow(left,top,85,lamp,.43+pulse*.16,94);
  }
 }
 function cryo(run,time){
  for(const prop of run.props){
   if(prop.hp<=0)continue;
   let charged=false;
   for(const enemy of run.enemies){
    if(enemy.dead||!enemy.shell||hypot(enemy.x-prop.x,enemy.y-prop.y)>254+enemy.r)continue;
    charged=true;g.save();g.setLineDash([13,9]);g.lineDashOffset=-time*67;
    line(prop.x,prop.y,enemy.x,enemy.y,'#beffff',4);g.restore();
    ring(enemy.x,enemy.y,enemy.r,'#a9faff',3);
   }
   g.save();g.translate(prop.x,prop.y);
   if(charged){
    const wave=time%1;
    disc(0,0,254,'#39b0fb1c','#8defff',3.5);
    g.save();g.globalAlpha*=1-wave;ring(0,0,prop.r+(254-prop.r)*wave,'#dbffff',4);g.restore();
   }
   for(let shard=0;shard<9;shard++){
    const angle=shard*2.4,reach=prop.r+shard%4*9;
    const left=cos(angle)*reach,top=sin(angle)*reach;
    polygon([left-12,top+6,left+12,top-24,left+16,top+5,left+3,top+13],'#75cee1a3','#bdf8ff');
    polygon([left+12,top-24,left+16,top+5,left+4,top+9],'#daffffba');
   }
   flange(prop.r,9,'#94ecff');g.restore();
  }
 }
 function arrester(left,top,live,preview,time){
  const hue=live?'#b468ff':preview?'#ff7756':'#58788e';
  g.save();g.translate(left,top);flange(32,9,hue);
  block(-15,-83,30,81,6,'#293740');
  for(let tier=0;tier<4;tier++){
   const level=-18-tier*16;
   polygon([-23,level,-14,level-12,14,level-12,23,level,18,level+5,-18,level+5],'#65788c',ink,2.5);
   polygon([-23,level,-14,level-12,11,level-12,5,level],'#d5e3ee');
   line(-18,level+2,18,level+2,hue,3);
  }
  block(-24,-92,48,16,8,'#4a6679');
  box(-15,-91,30,10,live||preview?danger:'#8b693e',ink);
  if(live||preview){
   glow(0,-88,56,live?'#b468ff':danger,.6+.25*sin(time*11));
   line(-10,-87,10,-87,white,3);
   for(const side of signs){
    const tip=side*(22+6*sin(13*time));
    polygon([side*5,-93,tip,-111,tip*.6,-110,tip*1.5,-128,tip,-115,tip*1.4,-115],white,hue,2);
   }
  }
  g.restore();
 }
 function busbars(width,height,time){
  for(const side of signs)for(const end of signs){
   const left=side*(width-71),top=end*(height-65),reach=hypot(left,top);
   g.save();g.rotate(atan2(top,left));g.translate(84,0);
   const length=reach-84;
   block(0,-21,length,42,6,'#374c5a','#0d1b27','#758c9e');box(0,-14,length,28,ink);
   for(const offset of [-8,0,8])line(0,offset,length,offset,offset?'#96623b':'#e69642',4);
   for(let along=42;along<length;along+=89)block(along,-21,12,42,2,steel);
   g.restore();
   stripes(left-57,left+57,top+21,16,gold,25);arrester(left,top,false,false,time);
  }
  flange(93,8,'#ad783b');
  polygon([-18,-52,17,-52,0,-11,35,-11,-22,53,-9,12,-42,12],'#d69c52');
 }
 function terrace(width,height,tide){
  const border=tide?tide.y-tide.r:-139,span=width-12,depth=height+border-12;
  g.save();g.translate(0,border);
  box(-span,0,2*span,height-border-12,'#02335442');
  box(-span,-depth,2*span,depth,'#2c3843');
  const stride=span/6;
  for(let column=-6;column<6;column++)for(let row=0;row<3;row++){
   const left=column*stride,top=(row-3)*depth/3;
   block(left+1,top+1,stride-3,depth/3-4,3,(column+row)%2?'#3d4b56':'#37444f','#141c24','#8a9ba4');
   line(left+9,top+11,left+16,top+11,'#1d2831',4);
  }
  box(-span,-48,2*span,39,'#273e4f',ink);
  g.save();g.translate(-span,-48);grid(2*span,39,20,'#5d7e8f');g.restore();
  box(-span,8,2*span,81,'#030d19a3');
  block(-span,0,2*span,58,10,'#1e3648');
  for(let column=-6;column<6;column++){
   const left=column*stride;
   block(left+3,5,stride-6,42,6,'#3e5666','#0a1b26','#617986');
   box(left+17,13,stride-33,27,'#16293a');
   for(const sign of signs)line(left+stride/2+sign*21,16,left+stride/2+sign*11,37,'#6b8893',5);
   box(left+5,47,stride-10,5,'#ffb453');
   line(left+8,-17,left+8,3,ink,8);line(left+7,-17,left+7,1,'#84a4b1',3);
  }
  for(const [start,stop] of [[-span,-stride*3-75],[-stride*3+75,stride*3-75],[stride*3+75,span]]){
   block(start,-19,stop-start,14,5,'#169a87',ink,'#92fff4');
   line(start,0,stop,0,'#74fff2',6);
  }
  for(const side of signs){
   g.save();g.translate(side*stride*3,0);
   box(-80,-23,160,141,'#031023ad');
   for(let step=0;step<6;step++){
    const half=64+step*3,top=-18+step*20;
    block(-half,top,half*2,13,7,'#688693');
    line(-half+7,top+9,half-7,top+9,'#92b3ba',2);
   }
   for(const end of signs){
    line(end*66,-30,end*87,96,ink,15);line(end*66,-30,end*87,96,'#49b39f',8);
    line(end*65,-30,end*86,96,'#adffef',3);
   }
   for(const top of [4,44,84])polygon([-26,top,0,top-20,26,top,0,top-8],'#74fff2',ink,2);
   g.restore();
  }
  g.restore();
 }
 function fence(state,time){
  const live=gate(state),next=live?0:gate({open:state.open,ticks:state.ticks+150-state.ticks%150});
  for(const side of signs){
   const left=side*GateX,on=left===live,preview=left===next;
   g.save();g.translate(left,0);
   box(-GateWidth,-GateY,2*GateWidth,2*GateY,on?'#442350':'#0c16238c',on?danger:'#697983',on?4:2);
   if(on){
    for(const end of signs)for(let along=-GateY;along<GateY-16;along+=31){
     line(end*(GateWidth-2),along,end*8,along+14,'#ff3850',5);
    }
    glow(0,0,73,'#b468ff',.48,GateY*1.4);
    for(const end of signs){
     g.beginPath();g.moveTo(0,-GateY);
     for(let along=-GateY+13;along<GateY;along+=13)g.lineTo(end*5+sin(along*3+time*18*end)*10,along);
     g.lineTo(0,GateY);g.strokeStyle='#b468ff';g.lineWidth=9;g.stroke();
     g.strokeStyle='#fff4ff';g.lineWidth=3;g.stroke();
    }
   }else if(preview){
    g.setLineDash([18,13]);g.lineDashOffset=-time*69;
    line(0,-GateY,0,GateY,'#b468ff',8);line(0,-GateY,0,GateY,white,2);g.setLineDash([]);
   }
   for(const end of signs)arrester(0,end*GateY,on,preview,time);
   g.restore();
  }
 }
 function vents(width,height,device,steam){
  const radius=steam?.r??94;
  for(const active of [false,true]){
   const horizontal=active?device.axis:!device.axis,length=(horizontal?width:height)-13;
   const heat=active&&steam,accent=heat?steam.done?'#fff3c4':'#ffaa3b':'#446172';
   g.save();if(!horizontal)g.rotate(PI/2);
   box(-length,-radius,length*2,radius*2,'#081421','#1d3546',3);
   for(const side of signs){
    const top=side*radius;
    block(-length,top-7,2*length,14,6,'#43596b');
    line(-length,top-side*17,length,top-side*17,accent,3);
    for(let along=-length+12;along<length;along+=81)box(along-4,top-4,8,8,edge,ink);
   }
   g.beginPath();
   for(let along=-length+8;along<length;along+=19){g.moveTo(along,15-radius);g.lineTo(along,radius-15)}
   g.strokeStyle='#334755';g.lineWidth=7;g.stroke();
   for(let along=43;along<length*2;along+=103){
    const left=along-(horizontal?width:height);
    block(left-26,-52,52,104,6,'#293b48','#0a1723','#637b8a');
    for(let slot=-39;slot<=39;slot+=13){
     box(left-18,slot-4,36,9,ink);line(left-14,slot,left+14,slot,accent,4);
    }
   }
   g.restore();
  }
 }
 function interlock(device,ticks,time){
  const linking=device.lock===1||device.lock===2;
  const origin=Locks[device.lock===2?1:0],target=Locks[device.lock===2?0:1];
  const length=hypot(target.x-origin.x,target.y-origin.y);
  g.save();g.translate(origin.x,origin.y);g.rotate(atan2(target.y-origin.y,target.x-origin.x));
  pipe(length,linking,time);g.restore();
  for(const [index,point] of Locks.entries()){
   const active=!!(device.lock&(1<<index)),calling=linking&&!active,hue=active?aqua:gold;
   g.save();g.translate(point.x,point.y);
   if(calling){
    const phase=time*1.7%1;
    g.save();g.globalAlpha*=1-phase;ring(0,0,76+phase*38,gold,6);g.restore();
    glow(0,0,155,gold,.46+.19*sin(time*10));
   }
   flange(72,13,hue);
   for(const side of signs){
    const left=side*(active?54:44);
    block(left-10,-25,20,50,6,active?'#32766f':'#936034');
    box(left-6,-19,12,38,hue);
   }
   g.scale(1,1/K);
   const offset=active?-13:0;
   g.beginPath();g.moveTo(-16,0);g.lineTo(-16,-22+offset);g.arc(0,-22+offset,16,PI,tau);g.lineTo(16,-7+offset);
   g.strokeStyle=ink;g.lineWidth=15;g.stroke();g.strokeStyle=hue;g.lineWidth=8;g.stroke();
   block(-27,-12,54,35,6,hue,active?'#156d6a':'#995322',white);
   if(active){line(-12,5,-3,14,ink,6);line(-4,14,14,-4,ink,6)}
   else{disc(0,1,6,ink);box(-3,1,6,14,ink)}
   g.scale(1,K);
   if(linking&&active){
    const remaining=max(0,min(1,(device.expires-ticks)/254));
    ring(0,0,82,ink,13);ring(0,0,82,remaining<.24?danger:aqua,8,82,-PI/2,-PI/2+tau*remaining);
   }
   g.restore();
  }
 }
 function spillway(height,time,still){
  if(still)time*=.2;
  const length=2*height,span=2*Channel;
  box(-Channel,-height,span,length,'#083d64');
  for(const side of signs){
   g.save();g.scale(side,1);g.translate(Channel,0);
   box(-33,-height,33,length,'#031926ab');
   block(0,-height,56,length,7,'#344c5d');
   for(let top=-height;top<height;top+=96){
    block(12,top+1,42,86,9,'#33475a');
    box(6,top+7,6,56,'#162d43');box(22,top+9,8,8,ink);
    box(54,top+12,7,46,'#55bfba');
   }
   line(0,-height,0,height,'#86dff5',3);line(43,-height,43,height,'#a9bbbe',3);
   g.restore();
  }
  g.save();g.beginPath();g.rect(-Channel,-height,span,length);g.clip();
  for(let layer=0;layer<2;layer++){
   g.beginPath();
   for(let index=0;index<42;index++){
    const left=(Channel-9)*sin(index*5.8+layer),top=(time*(212+78*layer)+index*97)%(length+128)-height-128;
    g.moveTo(left,top);g.quadraticCurveTo(left+9,top+42,left,top+44+index%6*17);
   }
   g.strokeStyle=layer?'#adebff8c':'#2485b389';g.lineWidth=layer?2:12;g.stroke();
  }
  for(let index=0;index<7;index++){
   const top=(time*123+index*161)%1127-544;
   for(const side of signs){
    const wall=side*(Channel-3);
    polygon([wall,top-64,wall*.85,top-16,wall*.87,top-40,wall*.63,top+12,wall*.72,top-2,wall*.64,top+33,wall*.94,top-2,wall,top+29],'#c9f9ffac');
   }
   if(!still)polygon([-65,top-38,0,top,65,top-38,65,top-15,0,top+24,-65,top-15],'#7edfffad','#d9ffff',2.5);
  }
  g.restore();
 }
 function turbine(ticks,sunk){
  const age=ticks%145,live=!sunk&&age<106,turn=Math.floor(ticks/145)*(106*.061+39*.009)+min(age,106)*.061+max(0,age-106)*.009;
  const hue=live?'#95edff':'#517789';
  g.save();g.rotate(-turn*.34);
  for(let arm=0;arm<7;arm++){
   g.rotate(tau/7);g.beginPath();g.moveTo(92,-16);g.bezierCurveTo(75,-185,290,-208,417,0);
   g.strokeStyle=live?'#4aaaef31':'#5999c32d';g.lineWidth=24;g.stroke();
   if(live){
    g.strokeStyle='#7ad7ff8a';g.lineWidth=3;g.stroke();
    g.setLineDash([17,24,68,63]);g.lineDashOffset=turn*72;g.strokeStyle='#cefbff';g.lineWidth=4;g.stroke();g.setLineDash([]);
    polygon([222,-157,183,-134,228,-128,213,-139],white,'#185d79',2);
   }
  }
  g.restore();
  flange(128,12,hue);disc(0,0,108,'#030e19','#32475a',6);
  ring(0,0,98,'#0d334c',12,98,PI,tau);
  g.save();g.rotate(-turn);
  for(let blade=0;blade<9;blade++){
   g.rotate(tau/9);
   polygon([12,-13,51,-31,89,-18,93,5,54,-5,14,9],'#44657a',ink,3);
   polygon([12,-13,51,-31,89,-18,59,-18,20,1],live?'#91c8dc':'#6e8e9c');
  }
  g.restore();disc(0,0,26,'#294b64','#95abbb',4);disc(0,0,12,ink,hue,4);
  for(let brace=0;brace<12;brace++){
   const angle=brace*PI/6,left=120*cos(angle),top=120*sin(angle);
   line(left,top,left,top-19,ink,8);line(left,top,left,top-19,edge,3);
   ring(0,-19,120,ink,9,120,angle,angle+.4);ring(0,-19,120,'#9daeb7',4,120,angle,angle+.4);
  }
  for(const post of Posts){
   g.save();g.translate(post.x,post.y);
   if(live){
    const angle=atan2(post.y,post.x),range=hypot(post.x,post.y),half=Math.asin(39/range);
    g.save();g.rotate(angle);g.translate(-range,0);
    const wake=g.createLinearGradient(range,0,420,0);
    wake.addColorStop(0,'#20ef9e64');wake.addColorStop(1,'#20ef9e09');
    g.beginPath();g.arc(0,0,420,-half,half);g.arc(0,0,range,half,-half,true);g.closePath();g.fillStyle=wake;g.fill();
    for(const side of signs)line(range*cos(half),side*39,420*cos(half),side*420*sin(half),'#72ffde9e',3);
    ring(0,0,range+93,aqua,5,range+93,-half,half);
    ring(0,0,range+111,'#74ffd3a4',3,range+111,-half,half);g.restore();
   }
   flange(39,10,'#af9250');
   if(sunk>=1){disc(0,0,22,'#1a2833','#61788a',3);g.restore();continue}
   if(sunk){g.beginPath();g.rect(-60,-110,120,118);g.clip();g.translate(0,sunk*84)}
   block(-23,-60,46,61,11,'#253c49');box(-17,-56,10,52,'#61788a');
   stripes(-23,23,-40,20,gold,16);
   block(-31,-75,62,17,8,'#758d99');
   box(-15,-76,30,12,live?aqua:'#6b95ab',ink);
   if(live)glow(0,-73,43,aqua,.57,61);g.restore();
  }
 }
 function sinkingBoards(state,width,height,time){
  const platform=board(state),span=width-Bridge,depth=height-Bridge;
  for(const side of signs)for(const end of signs){
   const live=!state.open&&side*end===platform.sign,down=live&&platform.down;
   const left=side<0?-width:Bridge,top=end<0?-height:Bridge;
   g.save();g.translate(left,top);
   box(0,0,span,depth,down?'#020e20':'#243b4a',ink,6);
   if(down){
    const water=g.createLinearGradient(0,0,0,depth);
    water.addColorStop(0,'#010816');water.addColorStop(.68,'#0c3956');water.addColorStop(1,'#091c32');
    box(6,6,span-12,depth-12,water);
    for(const sign of signs){
     g.save();if(sign>0){g.translate(span,depth);g.rotate(PI)}
     polygon([22,10,98,10,203,138,161,166,133,127,136,144],'#2e4d62',ink,4);
     polygon([24,10,39,10,167,145,161,166],'#72919e');
     line(70,16,159,116,'#132434',11);line(99,56,139,99,'#597482',4);
     for(let bubble=0;bubble<10;bubble++){
      const offset=sin(bubble*7.94)*67,phase=(time*1.2+bubble*.27)%1;
      ring(160+offset,145+cos(bubble*5.12)*24,8+24*phase,'#99e7ff97',3,6+phase*7,0,4.1);
     }
     g.restore();
    }
    box(6,6,span-12,depth-12,null,'#b52748',5);
   }else{
    g.save();if(live)g.translate(sin(time*32)*2,sin(time*27)*2);
    block(9,8,span-18,depth-24,10,live?'#4d3542':'#344f60');
    g.save();g.translate(20,22);grid(span-40,depth-49,26,live?'#865059':'#597484');g.restore();
    for(let column=1;column<4;column++){
     const offset=span*column/4;line(offset,20,offset,depth-23,ink,10);line(offset-2,20,offset-2,depth-23,steel,4);
    }
    if(live){
     stripes(12,span-12,11,19,gold,41);stripes(12,span-12,depth-33,19,danger,41);
     box(6,6,span-12,depth-12,null,danger,6);
     g.save();g.translate(span/2,depth/2);const radius=depth*.28;
     disc(0,0,radius,'#180e1ec7',ink,15);ring(0,0,radius,danger,10,radius,-PI/2,tau*(1-platform.age/90)-PI/2);
     for(const sign of signs){line(-33,sign*33,33,-sign*33,ink,24);line(-33,sign*33,33,-sign*33,danger,15)}
     g.restore();
    }
    g.restore();
   }
   for(const start of [9,span-62])for(const level of [13,depth-50]){
    block(start,level,53,29,7,'#5d7786');box(start+13,level-3,26,34,live?'#802b39':'#233643',ink);
    box(start+18,level,16,10,live?danger:'#b3c7cf');
   }
   g.restore();
  }
  for(const axis of [0,1]){
   const length=axis?height:width;
   g.save();g.rotate(axis*PI/2);box(-length,-Bridge,2*length,2*Bridge,'#1f2f3b');
   for(const side of signs){
    g.save();g.scale(side,1);
    for(let left=Bridge;left<length;left+=108){
     const size=min(107,length-left);
     block(left,-Bridge+11,size,Bridge*2-28,8,'#33495a','#0c1822','#6f8b9b');
     line(left+5,0,left+size-5,0,'#273d4c',4);
    }
    for(const end of signs){
     line(Bridge,end*(Bridge-6),length,end*(Bridge-6),ink,15);
     line(Bridge,end*(Bridge-6),length,end*(Bridge-6),'#74ffcc',5);
    }
    g.restore();
   }
   g.restore();
  }
  block(-Bridge+5,-Bridge+5,2*Bridge-10,2*Bridge-19,9,'#364d5e');
  g.save();g.translate(-Bridge+14,-Bridge+14);grid(2*Bridge-28,2*Bridge-30,32,'#304957');g.restore();
 }
 const released=new WeakMap();
 function sideLatch(prop,time,ticks){
  const broken=prop.hp<=0,health=max(0,prop.hp/prop.max),facing=-Math.sign(prop.x);
  if(broken&&!released.has(prop))released.set(prop,ticks);
  const age=broken?(ticks-released.get(prop))/60:0;
  g.save();g.translate(prop.x,prop.y);g.scale(facing,1);
  flange(prop.r,9,broken?'#607687':gold);
  block(-55,-31,110,59,12,'#324955');
  for(const side of signs){
   block(-47,side*27-8,95,15,5,'#597483');
   for(const end of signs)box(end*38-4,side*27-4,8,8,edge,ink);
  }
  block(-51,-16,102,31,6,'#395670');box(-49,-12,98,9,'#c9e5ed');
  const slide=broken?min(1,age*5)*21:0;
  for(const side of signs){
   g.save();g.scale(side,1);g.translate(slide,0);
   polygon([4,-36,28,-36,43,-16,43,17,26,36,4,36,4,16,15,12,15,-12,4,-16],broken?'#46535b':'#db6a21',ink,4);
   polygon([4,-36,28,-36,43,-16,23,-16,14,-26,4,-26],broken?'#748487':gold);
   line(8,22,24,22,broken?'#202e37':gold,6);g.restore();
  }
  if(broken){
   polygon([-23,-13,-9,-19,-15,2,-8,19,-25,11],'#233243',ink,2);
   polygon([10,-12,21,-14,17,18,8,10,14,2],'#697887',ink,2);
   if(age<2){
    g.save();g.globalAlpha*=1-age*.5;
    for(let index=0;index<6;index++){
     const rise=(age+index*.19)%1;
     disc(14*sin(index+age*2),-rise*116,8+rise*13,'#afc4d34d');
    }
    ring(0,0,prop.r+age*38,aqua,3);g.restore();
   }
  }else{
   box(-9,-29,18,58,prop.flash>0?white:gold,ink,3);
   polygon([-4,-28,6,-15,-2,-9,7,2,-4,-3,0,-14],ink);
   if(health<1)polygon([-10,-7,7,6,1,13,9,28,-6,13,0,6],ink);
   if(health<.5)line(-23,20,4,5,ink,5);
   const aim=37+3*sin(time*7);
   for(const side of signs)for(const end of signs)line(aim*side,0,(aim-13)*side,end*15,white,3);
   box(-37,-61,74,14,ink,steel);box(-33,-57,66*health,6,health<.35?danger:gold);
   glow(0,0,70,gold,.22+prop.flash*3,53);
  }
  g.restore();
 }
 function diversion(run,width,time){
  const {ticks,mechanism:device}=run.levelState;
  for(const prop of run.props){
   if(!prop.latch||!prop.hp)continue;
   g.save();g.translate(prop.x,prop.y);g.scale(-Math.sign(prop.x),1);
   const reach=width+Math.abs(prop.x)-27;
   line(0,0,reach,0,'#0b1c30b8',16);line(0,-6,reach,-6,steel,2);
   g.setLineDash([41,76]);g.lineDashOffset=-time*126;line(0,0,reach,0,'#ffb656ba',4);
   g.restore();
  }
  g.save();g.translate(0,device.gap);
  box(-width,-89,2*width,178,'#0fce8c32');
  for(const side of signs){
   const top=side*89;
   line(-width,top,width,top,ink,10);line(-width,top,width,top,'#74fff2',4);
   for(const end of signs){
    block(end*(width-29)-16,top-13,32,24,7,'#1c5e61');box(end*(width-29)-9,top-9,18,13,aqua);
   }
   for(let left=-width+93;left<width-33;left+=137){
    const level=top-side*19;
    polygon([left-14,level,left,level+side*12,left+14,level,left,level+side*24],'#74fff2');
   }
  }
  g.restore();
  for(const prop of run.props)if(prop.latch)sideLatch(prop,time,ticks);
 }
 function floor(run,time,quality=true){
  const row=current(run);if(!row)return;
  const state=run.levelState,{id,ticks,mechanism:device}=state;
  const {x:width,y:height}=bounds(state);
  g.save();g.scale(1,K);g.lineJoin='round';
  if(row.pool===2){
   // Keep the water's value range. Flood lighting comes from the actual jambs.
   for(const side of signs)glow(side*(width-71),-height+26,190,'#20bccf',.15,273);
   if(id==='B7'&&!run.hazards.some(item=>item.crest)){
    ring(0,0,425,'#07090d',21);ring(0,0,436,'#8a6a3a',2);
    for(let index=0;index<32;index++){
     const turn=index*tau/32;
     ring(0,0,425,index%4?'#2a2f39':'#d6a045',12,425,turn+.04,turn+.15);
    }
   }
  }
  if(state.calm){perimeter(state,width,height,'#ffb067',time,quality);g.restore();return}
  const sunk=lowered(state,time);
  if(id==='A2')cryo(run,time);
  if(id==='A3')busbars(width,height,time);
  if(id==='A4')terrace(width,height,run.hazards.find(item=>item.crest));
  if(id==='A5')fence(state,time);
  if(id==='A6')vents(width,height,device,run.hazards.find(item=>item.steam));
  if(id==='A7')interlock(device,ticks,time);
  if(id==='B1')spillway(height,time,state.open);
  if(id==='B2')for(const buoy of Buoys){
   g.drawImage(basinMaterial('pressureHousing',quality),buoy.x-54,buoy.y-54,108,108);
   ring(buoy.x,buoy.y,39,'#6e93ab',2);
  }
  if(id==='B3')turbine(ticks,sunk);
  if(id==='B5')sinkingBoards(state,width,height,time);
  if(id==='B6'&&!state.open)diversion(run,width,time);
  perimeter(state,width,height,frame(row.color,id==='B7'?2:row.pool-1),time,quality);g.restore();
 }
 return floor;
}
