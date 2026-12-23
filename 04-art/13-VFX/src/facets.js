const {cos,sin,PI,atan2,hypot,min,max}=Math,tau=PI*2;
const white='#fff7dd',steel='#0c2131',orange='#ff6c19',blue='#77edff',purple='#c087ff',gold='#ffd676';
export function drawTemplate({g,line,polygon,ring,K},item){
 const {def,point,end,root,angle,size,hue}=item,id=def.id;
 const ratio=min(1,item.age/item.life),fade=1-ratio,front=1-fade*fade,phase=item.progress||front;
 const horizontal=end?end[0]-point[0]:0,vertical=end?end[1]-point[1]:0;
 const dx=root[0]-point[0],dy=root[1]-point[1];
 const reach=22+front*54;
 g.save();g.translate(point[0],point[1]);g.globalAlpha*=min(1,fade*1.7);
 g.lineJoin='bevel';g.lineCap='butt';
 const spin=(rotation,paint)=>{g.save();g.rotate(rotation);paint();g.restore()};
 const repeat=(count,rotation,paint)=>{g.save();g.rotate(rotation);for(let index=0;index<count;index++){paint(index);g.rotate(tau/count)}g.restore()};
 const ray=(length,width,color=hue,start=0)=>{
  polygon([start,0,start+length*.24,-width,start+length,0,start+length*.38,width*.6],color);
 };
 const shard=(distance,length,width,color=hue)=>{
  polygon([distance,0,distance+length*.36,-width,distance+length,-width*.46,distance+length*.8,width*.36,distance+length*.18,width],color,steel,1.2);
  line(distance,0,distance+length*.36,-width,white,1.7);
 };
 const arc=(radius,begin,range,color=hue,width=2)=>ring(0,0,radius,color,width,radius,begin,begin+range);
 const fan=(count,length,spread,color=hue)=>{
  for(let index=0;index<count;index++)spin((index/(count-1)-.5)*spread,()=>ray(length*(.65+.35*cos(index*8)),2.9*fade,index%3?color:white));
 };
 const spark=(length,width,color=hue)=>{ray(length,width,color);ray(length*.81,width*.43,white)};
 const rod=(ex,ey,width=3,color=hue)=>{line(0,0,ex,ey,steel,width+3);line(0,0,ex,ey,color,width);line(0,0,ex,ey,white,1.1)};
 const beam=(width=4,color=hue)=>rod(horizontal,vertical,width,color);
 const gear=(count,radius,roll=phase,color=hue)=>repeat(count,roll,()=>{
  arc(radius,-.22,.38,color,3);line(radius-6,0,radius+5,0,white,1.7);
 });
 const bolt=(ex,ey,color=hue)=>{
  let px=0,py=0;
  for(let index=1;index<=7;index++){
   const amount=index/7,offset=index===7?0:sin(index*4+phase*9)*.088;
   const nextX=ex*amount-ey*offset,nextY=ey*amount+ex*offset;
   line(px,py,nextX,nextY,color,4);line(px,py,nextX,nextY,white,1.3);px=nextX;py=nextY;
  }
 };
 const crescent=(radius,roll,color=hue)=>spin(roll,()=>{
  g.beginPath();g.moveTo(-radius*.64,-radius*.63);g.quadraticCurveTo(radius*1.76,-radius*.54,radius*.17,radius);
  g.quadraticCurveTo(radius*.93,-radius*.29,-radius*.64,-radius*.63);g.fillStyle=color;g.fill();
 });
 const splash=(count,width,height)=>{
  for(let index=0;index<count;index++){
   const flow=(index/(count-1)-.5)*width*front;
   const peak=height*(.62+.38*cos(index*9))*4*ratio*fade;
   const side=flow*.52;
   line(flow,-peak,side,-peak*.57,'#98efff',2.1*fade);
   polygon([flow-2,-peak,flow+1,-peak-7*fade,flow+3,-peak,flow,-peak+3],white);
  }
 };
 const ringlet=(radius,color=hue)=>{ring(0,0,radius,steel,4,radius*K);ring(0,0,radius,color,2,radius*K)};
 const launch=(count)=>{beam(3,purple);repeat(count,phase,()=>{arc(26,-.2,.82,gold,3);ray(15,4,white,19)})};
 const wedges=(count,radius,roll,color=hue)=>repeat(count,roll,()=>shard(radius,14,5,color));
 if(def.anchor==='contact'){
  line(0,0,cos(angle)*14,sin(angle)*14,white,1.8);
 }
 switch(id){
  case 'S01':rod(dx*fade,dy*fade,3);ring(0,0,4+phase*7,white,2);break;
  case 'S02':rod(dx,dy,2.8);spin(angle,()=>spark(43,4));break;
  case 'S03':rod(dx,dy);spin(atan2(dy,dx),()=>{line(0,0,49,9,gold,2);line(0,0,49,-9,white,2)});break;
  case 'S04':rod(dx,dy,4);spin(atan2(-dy,-dx)+PI/2,()=>fan(4,49,.72));break;
  case 'S05':spin(angle,()=>{spark(93,7);ray(-111,3,white)});break;
  case 'S06':spin(angle,()=>{crescent(52,0);arc(48,-.7,1.6,white,3)});break;
  case 'S07':ringlet(reach);repeat(7,0,()=>shard(8+phase*29,37,6));break;
  case 'S08':
   g.scale(1,K);
   if(size)repeat(4,angle-phase*.87,()=>{
    arc(size,0,1.39,'#ef8a35',4*fade);arc(size,.92,.47,white,2.6*fade);
    arc(size-7,.5,.65,gold,1.6*fade);
   });
   else{crescent(reach*1.6,phase*4);crescent(reach,phase*4+PI,white)}
   break;
  case 'S09':for(let index=0;index<5;index++){
   const start=index/5;line(dx*start,dy*start,dx*(start+.16),dy*(start+.16),index<phase*5?orange:steel,4);
  }break;
  case 'S10':repeat(4,PI/4,()=>shard(6+23*fade,21,6));break;
  case 'S11':line(dx*phase,dy*phase,dx,dy,gold,3);spin(atan2(dy,dx),()=>fan(4,46,.9));break;
  case 'S12':spin(atan2(vertical,horizontal),()=>{spark(hypot(horizontal,vertical),10);shard(24,54,7,white)});break;
  case 'S13':repeat(4,angle+.68,()=>spark(93,9));gear(4,reach*.83);break;
  case 'S14':crescent(62,angle-phase*5,blue);rod(dx,dy,5,white);break;
  case 'S15':beam(6);spin(atan2(vertical,horizontal),()=>spark(97,6));break;
  case 'S16':spin(angle,()=>{for(const side of [-1,1])spin(side*1.23,()=>shard(phase*58,31,11))});break;
  case 'S17':beam(6);spin(atan2(vertical,horizontal),()=>ray(hypot(horizontal,vertical),10,white));break;
  case 'S18':g.scale(1,K);g.rotate(angle);for(let offset=0;offset<size;offset+=42){
   const length=min(42,size-offset);line(offset,0,offset+length,0,steel,10);line(offset,0,offset+length,0,orange,4);
   line(offset,0,offset+length*.7,22*cos(offset)*fade,gold,2);
  }break;
  case 'S19':repeat(6,phase,()=>ray(-25,3,gold,34+48*fade));break;
  case 'S20':g.scale(1,K);repeat(9,angle,()=>{ray(158,7,orange,size*front-158);shard(size*front,17,7,white)});break;
  case 'S21':beam(6);gear(3,36,ratio*3);break;
  case 'S22':spin(angle,()=>{for(const side of [-1,1]){line(-116,side*reach,116,-side*reach,orange,4);shard(phase*71,38,16)}});break;
  case 'B01':spin(angle,()=>{spark(79,12,blue);fan(5,51,.88,blue)});break;
  case 'B02':spin(angle,()=>{spark(76,10,blue);for(const side of [-1,1])line(0,0,-reach,side*17,blue,3)});break;
  case 'B03':spin(angle,()=>{spark(96,13,gold);for(let offset=0;offset<4;offset++)ring(15+19*offset,0,5,offset%2?white:gold,2.4,8+offset*2)});break;
  case 'B04':spin(angle,()=>{spark(48,4);ray(-39,5,white);ring(0,0,8,hue,2,15)});break;
  case 'B05':spin(angle,()=>{spark(86,5);arc(34,-.4,1.68);line(0,0,-42,37,blue,4)});break;
  case 'B06':spin(angle,()=>{for(const side of [-1,1])spin(.43*side,()=>spark(62,5))});break;
  case 'B07':spin(angle,()=>{line(0,0,18,-8,blue,3);line(18,-8,62,3,white,2);ray(26,5,blue,35)});break;
  case 'B08':beam(9);spin(atan2(vertical,horizontal),()=>{for(let offset=24;offset<hypot(horizontal,vertical);offset+=100)ring(offset,0,7,white,2,19)});break;
  case 'B09':spin(angle,()=>{for(const side of [-1,1])line(0,0,-56,side*(21-18*phase),blue,3)});break;
  case 'B10':gear(6,18,ratio*5);ring(0,0,24,white,1.4);break;
  case 'B11':spin(angle,()=>{for(const side of [-1,1])spin(side*2.6,()=>fan(4,reach,.3))});break;
  case 'B12':beam(7);spin(atan2(vertical,horizontal),()=>{const length=hypot(horizontal,vertical);ray(length,8,'#68edff90');ray(70,6,white,length-70)});break;
  case 'B13':spin(angle,()=>{bolt(69,49);bolt(69,-49);ring(0,0,reach*.6,white,3)});break;
  case 'B14':beam(3);repeat(3,phase*3,()=>arc(44,0,1.43,white,3));break;
  case 'B15':beam(3);g.translate(horizontal,vertical);gear(4,32*fade+7);break;
  case 'B16':spin(angle,()=>{fan(9,119,1.2);shard(phase*63,27,7,blue)});break;
  case 'B17':g.scale(1,K);g.rotate(size);for(let index=-5;index<=5;index++)spin(index*.108,()=>ray(26+front*101,index===0?4:1.5,index%2?white:blue));break;
  case 'B18':repeat(3,angle,()=>{ray(35,4,white);arc(26,-.2,.91)});break;
  case 'B19':ringlet(10+size*49);line(0,0,12,-43,blue,2);break;
  case 'B20':spin(-1.29,()=>{spark(363*fade,10);ray(164*fade,2,white,44)});ringlet(reach);break;
  case 'B21':beam(3);spin(atan2(vertical,horizontal),()=>{ring(0,0,9,blue,2,24);ring(31,0,6,white,2,16)});break;
  case 'B22':spin(angle,()=>{fan(11,154,1.04);spark(192,7)});break;
  case 'R01':beam(2);ring(0,0,15+16*fade,purple,3);gear(3,33,phase);break;
  case 'R02':beam(3);repeat(2,phase,()=>{arc(31,-1,2,purple,4);arc(25,0,2,gold,2)});break;
  case 'R03':launch(5);wedges(5,33,phase,gold);break;
  case 'R04':g.scale(1,K);gear(6,14+fade*57);repeat(3,-phase,()=>ray(-33,5,gold,31+fade*57));break;
  case 'R05':beam(3);crescent(43,phase*5,gold);break;
  case 'R06':g.scale(1,K);repeat(2,ratio*4,()=>{ring(27,0,reach*.61,purple,3);ray(34,5,gold)});break;
  case 'R07':g.scale(1,K);repeat(5,phase*3,()=>crescent(36+fade*126,0));break;
  case 'R08':g.scale(1,K);crescent(54,phase);gear(3,62,-phase,gold);break;
  case 'R09':for(let layer=0;layer<3;layer++)arc(15+layer*8,phase*4+layer*2,2+phase,layer===1?gold:purple,3);break;
  case 'R10':ring(0,0,25,gold,3);wedges(4,29,-phase);gear(5,19);break;
  case 'R11':repeat(3,-phase,()=>arc(26+phase*31,0,1.4,gold,4));break;
  case 'R12':beam(4);g.translate(horizontal,vertical);ringlet(reach);spin(-PI/2,()=>spark(179*fade,16));break;
  case 'R13':repeat(5,angle+phase,()=>{arc(42,-.2,1);ray(33,5,gold,37)});break;
  case 'R14':repeat(3,-phase*3,()=>{crescent(47,0);ray(21,5,white,29)});break;
  case 'R15':beam(2);g.translate(horizontal,vertical);wedges(6,37*fade,phase);break;
  case 'R16':repeat(6,angle-phase,()=>{shard(52*fade,18,9);arc(31*fade+6,0,.54,gold)});break;
  case 'R17':launch(3);g.translate(horizontal,vertical);g.scale(1,K);gear(8,116*fade+32,-phase*2);break;
  case 'R18':g.scale(1,K);repeat(4,phase,()=>{arc(size*(.4+.6*fade),0,1.42,purple,4);ray(32,6,gold,reach)});break;
  case 'R19':repeat(6,phase*2,()=>spark(35+phase*54,4));line(0,0,horizontal,vertical-249,gold,2);break;
  case 'R20':spin(-PI/2,()=>spark(295*fade,9));wedges(4,32*front,angle,gold);break;
  case 'R21':beam(3);repeat(4,phase,()=>arc(40,0,1.14,gold,3));break;
  case 'R22':ring(0,0,reach,white,2);repeat(5,phase*3,()=>crescent(72*fade,0,gold));break;
  case 'H01':spin(angle,()=>{ray(39,3);ray(-29,2,white);spin(1.37,()=>spark(37,3))});break;
  case 'H02':spin(angle,()=>{fan(5,88,1.26);arc(reach,.3,1.1,white,3)});break;
  case 'H03':repeat(4,angle+.58,()=>{spark(63,5);line(23,0,38,12,orange,1.4)});break;
  case 'H04':arc(8+phase*14,angle,4.3,hue,2);break;
  case 'H05':spin(angle,()=>{shard(6,17,6);fan(5,43,1.6)});break;
  case 'H06':repeat(3,angle,()=>{shard(34*phase,27,7);arc(31,0,.83,white,3)});break;
  case 'H07':wedges(7,9+phase*64,angle,orange);break;
  case 'H08':gear(4,10+27*fade,angle,orange);spark(15,3,white);break;
  case 'H09':repeat(6,phase,()=>{arc(reach*.83,-.4,.77,blue,4);shard(reach*.9,8,4,blue)});break;
  case 'H10':spin(angle,()=>{arc(33,-1.1,2.2,blue,5);arc(24,-.62,1.24,white,2)});break;
  case 'H11':wedges(5,reach,angle,blue);repeat(5,angle,()=>arc(reach*.83,0,.62,white));break;
  case 'H12':spin(angle,()=>{ray(-85,7,'#ff4029');fan(3,54,1.3,orange)});break;
  case 'H13':repeat(5,phase*2,()=>{ray(-23,3,'#71ffba',27+fade*45);arc(15+fade*43,0,.76,white)});break;
  case 'H14':ringlet(reach,blue);splash(7,91,31);break;
  case 'H15':repeat(6,phase,()=>{shard(reach,22,5,steel);ray(35,3,gold,reach+12)});break;
  case 'H16':rod(horizontal*phase,vertical*phase,2,blue);gear(4,41*fade+7,phase,white);break;
  case 'A01':repeat(5,phase,()=>crescent(19+phase*41,.4));break;
  case 'A02':repeat(5,phase,()=>{ring(reach*.71,0,22,orange,3,14);ray(42,5,gold,37)});break;
  case 'A03':repeat(6,phase*2,()=>{arc(44,0,.8);ray(-26,4,white,51+fade*58)});beam(4,orange);break;
  case 'A04':repeat(6,phase,()=>{spark(reach,3);line(24,0,41,13,white,2);line(24,0,41,-13,white,2)});break;
  case 'A05':wedges(8,reach,phase,blue);repeat(4,-phase,()=>ray(84,4,white,16));break;
  case 'A06':g.scale(1,K);repeat(8,phase,()=>{shard(22+front*94,47,12,blue);arc(reach*2,-.12,.46,white,2)});break;
  case 'A07':repeat(3,phase,()=>bolt(51,37));break;
  case 'A08':repeat(3,phase*4,()=>{arc(67,0,1.75,purple,3);bolt(65,0);shard(61,12,7,gold)});break;
  case 'A09':for(let index=-1;index<=1;index++)bolt(index*83,-192+(index===0?-71:0));ringlet(reach*1.7,purple);break;
  case 'A10':repeat(5,phase*3,()=>{crescent(19+fade*54,0);ray(-19,4,white,41*fade+21)});break;
  case 'A11':ring(0,0,39+sin(ratio*14)*9,hue,5);repeat(4,0,()=>shard(27,16,7,hue));break;
  case 'A12':repeat(2,ratio*PI,()=>{crescent(78*fade+28,.45);arc(57,0,2,white,2)});break;
  case 'A13':repeat(5,-phase,()=>shard(42,13+36*front,10,gold));break;
  case 'A14':repeat(6,phase,()=>{polygon([34,-17,46,-11,58,4,49,22,33,16],steel,gold,2);ray(41,5,gold,50)});break;
  case 'A15':ringlet(reach*1.66,gold);arc(reach*1.66,PI,PI,gold,4);arc(reach*1.42,PI,PI,white);break;
  case 'A16':repeat(3,phase*2,()=>{ring(0,0,71,hue,2,23);shard(65,15,6,white)});break;
  case 'A17':for(let level=0;level<5;level++)ring(0,-level*23+phase*57,17+level*17,level%2?white:hue,2,8+level*5);break;
  case 'A18':repeat(8,phase*2,()=>{arc(reach,0,.43);shard(reach+phase*48,31,5,white)});break;
  case 'A19':ringlet(reach,white);for(let offset=-1;offset<=1;offset++)spin(-PI/2+offset*.21,()=>ray(124*fade,12,'#d0fcffff'));break;
  case 'A20':bolt(horizontal,vertical,purple);gear(5,reach*.6,phase,purple);break;
  case 'A21':repeat(4,phase,()=>{arc(48,-.5,1.24,gold,5);shard(38,9,5,'#ff3957')});break;
  case 'A22':spin(atan2(vertical,horizontal),()=>{spark(34,5);arc(21,1.73,3,white)});break;
  case 'W01':ringlet(9+phase*23);arc(21*front+1,PI,.9,white);break;
  case 'W02':ringlet(reach*.82);splash(11,104,51);break;
  case 'W03':splash(6,119,22);spin(angle,()=>ray(-reach,5,blue));break;
  case 'W04':splash(7,64,49);spin(angle,()=>fan(5,reach,1.27));break;
  case 'W05':g.scale(1,K);g.rotate(angle);for(const side of [-1,1])spin(PI+.44*side,()=>ray(81,7,white));break;
  case 'W06':for(const side of [-1,1]){const right=sin(angle)*side*17,back=-cos(angle)*side*17*K;line(right,back,horizontal+right,vertical+back,blue,3*fade)}break;
  case 'W07':splash(13,132,58);ringlet(reach,white);break;
  case 'W08':g.scale(1,K);repeat(2,angle,()=>{arc(reach*1.56,-.96,1.92,white,4);crescent(reach,.41)});break;
  case 'G01':g.scale(1,K);gear(10,70-16*phase,0);break;
  case 'G02':for(let side=-1;side<=1;side+=2)line(0,0,-cos(angle)*24,side*66,white,2);break;
  case 'G03':spin(angle+PI,()=>fan(9,76,1.13));splash(7,62,52);break;
  case 'G04':spin(angle,()=>{spark(93,13);fan(6,137,1.2)});break;
  case 'G05':g.scale(1,K);repeat(3,phase*4,()=>crescent(27+fade*73,0,'#99ffcc'));break;
  case 'G06':g.scale(1,K);gear(4,size,PI/4,gold);break;
  case 'G07':g.scale(1,K);repeat(4,0,()=>{ray(-16,4,orange,size);arc(max(1,size-10),-.24,.48,white)});break;
  case 'G08':g.scale(1,K);repeat(6,0,()=>bolt(41+phase*85,18,orange));break;
  case 'G09':g.scale(1,K);g.rotate(angle);for(let lane=-4;lane<=4;lane++)line(0,lane*115,82,lane*115,orange,4);break;
  case 'G10':g.scale(1,K);g.rotate(angle);line(size-36,-610,size-36,610,blue,2);break;
  case 'G11':repeat(9,angle,()=>shard(reach*1.2,41,8,blue));ringlet(23+phase*103,white);break;
  case 'G12':ringlet(reach*1.5,gold);for(let side=-1;side<=1;side++)line(side*36,0,side*36,-132*front,gold,3);break;
  case 'E01':gear(4,28+fade*14,phase,orange);arc(19,-PI/2,tau*phase,white,3);break;
  case 'E02':g.scale(1,K);repeat(7,angle,()=>{ray(reach*1.5,4,orange);shard(reach*1.5,14,6,steel)});break;
  case 'E03':g.scale(1,K);g.rotate(angle);for(let offset=0;offset<size-20;offset+=72){line(offset,-14,offset+20,0,orange,3);line(offset,14,offset+20,0,orange,3)}break;
  case 'E04':spin(angle,()=>{for(let side=-1;side<=1;side++)line(0,side*11,-91,side*18,orange,3*fade)});break;
  case 'E05':beam(2,orange);ring(0,0,21*fade+4,gold,3);break;
  case 'E06':spin(angle,()=>{fan(5,55,.94);spark(43,6)});break;
  case 'E07':spin(angle,()=>{arc(22,-1.1,2.2,gold,4);fan(7,52,2)});break;
  case 'E08':spin(angle,()=>{for(const side of [-1,1])spin(1.57*side,()=>fan(6,96,.65))});break;
  case 'E09':gear(3,35,-phase*3);ring(0,0,15+fade*17,gold,2);break;
  case 'E10':spin(angle,()=>{spark(73,9);arc(31,1.9,2.5,white,3)});break;
  case 'E11':g.scale(1,K);g.rotate(angle);for(let offset=0;offset<size;offset+=52)shard(offset,39,7,orange);break;
  case 'E12':ringlet(max(1,size*phase),orange);g.scale(1,K);gear(12,max(3,size*phase-9),0,gold);break;
  case 'E13':repeat(5,phase,()=>{spark(72,5);shard(reach,22,7,orange)});break;
  case 'E14':g.scale(1,K);gear(12,size,angle,gold);break;
  case 'E15':
   g.scale(1,K);
   repeat(6,0,()=>{
    const x=size+13;
    polygon([x,-17,x+24,0,x,17,x+6,0],white,steel,4);
    arc(size,-.31,.62,white,3);
   });
   break;
  case 'E16':gear(6,61,phase*2,gold);repeat(3,-phase,()=>shard(33+24*front,16,6,gold));break;
  case 'X01':bolt(8,-113,orange);arc(36,phase,5.3,purple,4);break;
  case 'X02':repeat(6,phase,()=>{arc(64,-.46,.91,orange,6);shard(58,18,6,gold)});break;
  case 'X03':g.scale(1,K);repeat(3,phase,()=>{ring(0,0,79,blue,3,31);shard(72,18,6,purple)});break;
  case 'X04':ringlet(59,blue);repeat(4,angle,()=>shard(24*fade,25,6,'#ff5081'));break;
  case 'X05':bolt(-57,-66,blue);bolt(54,-61,gold);gear(3,43,phase);break;
  case 'X06':repeat(5,phase,()=>ray(41,7,'#ff6388'));ringlet(65,'#8affda');break;
  case 'X07':beam(5,orange);bolt(horizontal,vertical,gold);break;
  case 'X08':repeat(5,PI/2,()=>shard(22+phase*19,48,10,blue));ringlet(reach,blue);break;
  case 'D01':repeat(3,phase,()=>{bolt(78,0,orange);shard(reach,26,9,steel)});break;
  case 'D02':repeat(5,phase,()=>{arc(45+phase*17,0,.62,blue,4);shard(reach,21,6,blue)});break;
  case 'D03':repeat(2,phase,()=>{crescent(reach,0,orange);shard(phase*83,42,12,steel)});break;
  case 'D04':repeat(4,angle,()=>{shard(22+phase*51,16,8,steel);bolt(23,13,gold)});break;
  case 'D05':bolt(horizontal,vertical,blue);gear(6,34,phase*2,blue);repeat(3,phase,()=>shard(31,15,5,steel));break;
  case 'D06':wedges(4,31+phase*31,phase,gold);ring(0,0,54,white,2);spark(47,6);break;
  case 'D07':spin(angle,()=>{arc(reach,-1.4,2.8,orange,4);shard(phase*51,31,8,steel);spark(54,6)});break;
  case 'D08':repeat(4,PI/4,()=>{ray(71,5,blue);line(22,0,43,9,white,1)});break;
  default:throw Error('Missing VFX geometry '+id);
 }
 g.restore();
}
