/* The three places of the run, built as solid models for the kiln.
   Deck at h = 0. Play area: ±720 × ±400 upstream, ±610 × ±480 below. Lamps match lamps.json. */
import {scene,chance,MAT} from './kiln.js';
const {sin,cos,PI,hypot,max,min,abs,floor}=Math,TAU=PI*2,sides=[-1,1];
const steel='#5d6c78',dark='#27313b',black='#141a20',pale='#b9c4c9',orange='#e04a16',white='#d8dfe0',rope='#1a2026';
export const VIEW={x:-1220,y:-1056,w:2440,h:1862};

function rail(S,x0,x1,y,h,color=steel,step=74){
 const n=max(1,Math.round(abs(x1-x0)/step));
 for(let i=0;i<=n;i++)S.box(x0+(x1-x0)*i/n,y,h,6,6,44,dark);
 for(const lift of [22,42])S.rod([x0,y,h+lift],[x1,y,h+lift],2.6,color);
}
function crate(S,x,y,h,w,d,t,color,yaw=0){
 S.box(x,y,h,w,d,t+1.5,color,{yaw});
 for(const lift of [0,t-6])S.box(x,y,h+lift,w+4,d+4,6,dark,{yaw});
 for(const s of sides)S.box(x+cos(yaw)*s*w*.32,y+sin(yaw)*s*w*.32,h+2,6,d+5,t-4,dark,{yaw});
}
function barrel(S,x,y,h,r,t,color){S.drum(x,y,h,r,t,color);for(const k of [.04,.34,.66,.94])S.drum(x,y,h+t*k-2,r+1.6,4,dark);S.drum(x+r*.4,y,h+t,3,3,steel)}
function valve(S,x,y,h,r,color=orange){
 S.drum(x,y,h-26,7,30,dark);S.hoop(x,y,h+4,r,5,color,{n:16,w:.9});
 for(let i=0;i<3;i++){const a=i*PI/3+.3;S.bar([x-cos(a)*r,y-sin(a)*r,h+4],[x+cos(a)*r,y+sin(a)*r,h+4],4,4,color)}
 S.drum(x,y,h,5,9,steel);
}
// A flood lamp on a mast. The glowing face sits where the stage draws its light.
function floodlight(S,x,y,top,base,color,face,arm=1){
 S.box(x,y,base,34,34,12,dark);S.box(x,y,base+12,18,18,top-base-30,steel);
 for(let h=base+24;h<top-30;h+=22)S.box(x,y,h,22,22,4,dark);
 S.bar([x,y-8,top-34],[x,y+16,top+4],10,10,dark);
 S.box(x,y+10,top-14,74,26,32,color,{pitch:.34});S.box(x,y+24,top-13,62,3,22,face,{k:MAT.light,e:3.4,pitch:.34});
 for(const s of sides){S.box(x+s*40,y+8,top-18,6,32,40,dark,{pitch:.34});S.cable([x+s*12,y,top-20],[x+s*(58+30*arm),y-20,base+4],-6,2,rope,{n:7})}
}

// ---- act 0 • the sluice bridge at dusk ------------------------------------------------
function sluice(){
 const S=scene(),r=chance(11),feet=[],falls=[],lamps=[],iron='#141b22',plate='#2b353e',lit='#46525c';
 S.box(0,-6,-36,1600,900,36,'#6c747a',{k:MAT.deck});
 for(const s of sides){S.box(s*807,-6,-90,18,922,96,iron);S.box(s*807,-6,6,7,914,3,orange,{w:.4})}
 // Upstream edge: a low curb, one orange main and lamp piers. The sea shows between them.
 S.box(0,-463,-90,1630,18,98,iron);S.rod([-800,-452,13],[800,-452,13],8,orange,{w:.5});
 for(let x=-800;x<=800;x+=160)S.box(x,-453,0,16,24,24,iron);
 for(const x of [-239,239]){S.box(x,-520,-120,132,104,122,plate);S.box(x,-520,2,142,112,7,iron);floodlight(S,x,-520,176,9,orange,'#ffd9a0');lamps.push({x,y:-400,h:230,r:700,c:'#ff9a4c',p:.85})}
 // Pump house on the left half only
 for(const [x,w,h,c] of [[-716,120,64,plate],[-588,112,96,lit],[-466,108,52,plate],[-372,64,30,iron]]){
  S.box(x,-526,-90,w,104,90+h,c);S.box(x,-526,h,w+8,112,7,iron);S.box(x,-473,12,w-34,4,max(8,h-24),black,{k:MAT.louver});
  if(w>100){S.drum(x-14,-530,h+7,26,12,iron);S.drum(x-14,-530,h+19,17,4,orange)}
 }
 S.rod([-780,-586,40],[-330,-586,40],15,iron);S.bar([-588,-526,104],[-466,-526,60],16,12,orange,{w:.5});
 // Harbour crane: a black lattice that leans over the bridge
 for(const s of sides){S.bar([-650+s*70,-690,-90],[-650+s*34,-690,430],26,26,iron);for(let h=0;h<400;h+=80){const k=70-36*(h+90)/520,q=70-36*(h+170)/520;S.bar([-650+s*k,-690,h],[-650-s*q,-690,h+80],9,9,iron)}}
 S.box(-650,-690,420,150,96,64,iron);S.box(-600,-640,440,46,6,28,'#ffbb72',{k:MAT.light,e:1.4});
 S.bar([-820,-690,440],[250,-650,300],26,30,iron);S.bar([-650,-690,560],[250,-650,316],8,8,iron);S.bar([-650,-690,560],[-820,-690,452],8,8,iron);
 for(let i=1;i<10;i++){const u=i/10,x=-650+u*900;S.bar([x,-688+u*38,556-u*240],[x,-688+u*38,420-u*110],6,6,iron)}
 for(const k of [-12,12])S.rod([110+k,-654,320],[110+k,-654,176],2.4,iron);S.box(110,-654,140,62,34,40,orange,{w:.5});S.hoop(110,-654,120,20,9,iron,{tilt:1,n:12,from:-2.6,sweep:4.6});
 // Sluice towers on the right, only their sun side is lit
 for(const [x,y,w,h] of [[800,-800,170,250],[985,-760,150,330],[1150,-720,170,210]]){
  S.box(x,y,-120,w,130,120+h,'#3d444a',{k:MAT.stone,w:.2});for(const k of [-.32,0,.32])S.box(x+k*w,y+68,-120,w*.14,14,90+h,'#262e35',{k:MAT.stone,w:.1});
  S.box(x,y,h,w+22,150,20,iron);S.box(x,y,h+20,w*.5,70,44,plate);S.box(x+w*.2,y+78,h-46,26,4,12,'#ffb469',{k:MAT.light,e:2});feet.push([x,y+64,w*.56]);
 }
 S.cable([-650,-690,556],[985,-760,350],120,4.5,iron,{n:30});S.cable([-650,-690,500],[800,-800,268],70,3.4,iron,{n:26});S.cable([985,-760,350],[1300,-600,300],20,4,iron);
 // Old dam to the left, half sunk in haze
 S.box(-760,-1030,-120,1240,120,240,'#4a545b',{k:MAT.stone,w:.2});S.box(-760,-990,118,1250,60,22,iron);
 for(let i=0;i<5;i++){const x=-1290+i*250;S.box(x,-962,-120,66,40,238,'#363f47',{k:MAT.stone,w:.2});if(i<4){S.box(x+125,-968,-20,120,10,110,black);S.box(x+125,-958,96,40,3,9,'#ffb469',{k:MAT.light,e:1.6});falls.push({x:x+125,top:-966*.68-74,bottom:-950*.68+36,w:92})}}
 // Corner bastions with their own lamps
 for(const s of sides)for(const [y,top,base] of [[-520,137,6],[560,62,-22]]){
  const x=s*878;S.box(x,y,-170,140,130,164+base,'#39434b',{k:MAT.stone,w:.2});S.box(x,y,base-8,152,142,12,iron);
  S.box(x+s*20,y-20,base+4,76,60,y<0?46:22,plate);S.box(x+s*20,y+12,base+8,60,4,y<0?34:12,black,{k:MAT.louver});
  S.box(s*852,y+6,base+4,20,20,top-base-22,iron);S.box(s*852,y+14,top-20,58,24,30,white);S.box(s*852,y+28,top-16,48,3,18,'#ffc987',{k:MAT.light,e:3.2});
  lamps.push({x:s*836,y:y+(y<0?52:70),h:top,r:400,c:'#ff9a45',p:1.5});feet.push([x,y+66,82]);
 }
 // Rams and valves hang on the flanks, dolphins stand in the tide
 for(const s of sides){
  for(const y of [-250,130]){S.box(s*834,y,-60,40,150,56,plate);S.rod([s*838,y-90,2],[s*838,y+90,2],13,'#7d8a92');for(const k of [-88,-10,68])S.rod([s*838,y+k,2],[s*838,y+k+14,2],18,iron);S.box(s*838,y+98,-14,34,22,32,orange,{w:.4})}
  valve(S,s*850,-60,24,24);
  for(const y of [-240,210]){S.drum(s*1110,y,-200,56,196,'#39444c',{k:MAT.stone,w:.2});S.drum(s*1110,y,-6,62,14,iron);S.drum(s*1110,y,8,44,9,orange,{w:.5});S.box(s*1110,y,16,20,20,46,iron);S.box(s*1110,y,62,24,24,12,'#ff8f45',{k:MAT.light,e:2.6});feet.push([s*1110,y,62]);lamps.push({x:s*1110,y:y+20,h:70,r:230,c:'#ff7a2c',p:1.2})}
  S.cable([s*1110,-240,60],[s*1110,210,60],30,3,iron);S.cable([s*816,-250,8],[s*1110,-240,56],26,3,iron);
 }
 // South face: one black fender with slit lamps
 S.box(0,452,-110,1630,16,104,iron);S.box(0,461,-12,1630,5,5,orange,{w:.4});
 for(let i=-9;i<=9;i++)S.box(i*88,463,-110,14,12,92,plate);
 for(const x of [-528,-176,176,528]){S.box(x,466,-34,112,5,10,'#ffb878',{k:MAT.light,e:2.4});lamps.push({x,y:520,h:-30,r:190,c:'#ff8a3c',p:1.3})}
 // Near quay, all silhouette
 S.box(0,1050,-160,2700,170,120,iron,{k:MAT.stone,w:0});S.box(0,966,-44,2700,14,8,orange,{w:.6});
 for(let x=-1190;x<1250;x+=238){S.drum(x,958,-160,15,132,iron);S.drum(x,958,-28,20,9,plate)}
 for(const [x,w,h] of [[-980,150,96],[-820,96,60],[760,120,70],[930,170,120]]){S.box(x,1030,-40,w,90,h,plate,{yaw:.06});S.box(x,1030,h-44,w+8,96,8,iron,{yaw:.06})}
 return {S,view:VIEW,feet,falls,water:-44,mood:{ink:1,lo:[.6,.84,1.2],hi:[1.14,1,.86],key:[.74,.44,-.52],soft:.07,keyColor:[3.5,1.72,.78],sky:[.2,.34,.46],horizon:[.22,.2,.24],ground:[.02,.035,.045],fog:[.36,.16,.09,.55],open:-700,haze:[.26,.4,.46,.8],water:-44,wet:-.4,expo:1.1,lamps}};
}

// ---- act 1 • the deep basin -----------------------------------------------------------
function basin(){
 const S=scene(),r=chance(23),feet=[],falls=[],lamps=[],blue='#8fdcff';
 S.box(0,0,-60,1240,980,60,'#34485c',{k:MAT.basin});
 // A stepped lip of wet slabs, cracked and sunk at different heights
 const slab=(x,y,w,d,h)=>S.box(x,y,-140,w-5,d-5,140+h,['#222e3d','#1b2533','#2a3646'][floor(r()*3)],{k:MAT.stone,pitch:(r()-.5)*.035,roll:(r()-.5)*.035,w:.25});
 for(const s of sides){
  for(let y=-560;y<560;){const d=150+r()*110;slab(s*660,y+d/2,96,d,14+r()*10);y+=d}
  for(let x=-720;x<720;){const w=190+r()*130;slab(x+w/2,s*528,w,92,s<0?18+r()*14:8+r()*8);x+=w}
 }
 // North wall: black masonry, one great outfall with light behind it and two drowned arches
 const wall='#2a3747',rib='#1c2632';
 S.box(0,-656,-160,2700,110,900,wall,{k:MAT.stone,w:.2});S.box(0,-604,-120,2700,18,132,rib,{k:MAT.stone,w:.2});S.box(0,-598,330,2700,40,18,black);
 for(const x of [-1060,-780,-500,500,780,1060]){S.box(x,-600,-100,64,50,470,rib,{k:MAT.stone,w:.2});for(const h of [60,190])S.box(x,-574,h,74,6,10,black)}
 for(let i=0;i<24;i++){const a=i*PI/12;S.box(cos(a)*128,-596,128+sin(a)*128,38,34,34,i%2?'#46566a':'#38475a',{k:MAT.stone,w:.2,roll:a-PI/2,center:true})}
 S.rod([0,-600,128],[0,-594,128],112,'#53d8ff',{k:MAT.light,e:.62});S.rod([0,-596,128],[0,-592,128],78,'#a8f1ff',{k:MAT.light,e:.8});
 for(let i=-2;i<=2;i++)S.box(i*42,-586,20,9,8,216,black);S.box(0,-586,124,226,8,9,black);falls.push({x:0,top:-590*.68-40*.733,bottom:-556*.68+8,w:132});lamps.push({x:0,y:-470,h:96,r:620,c:'#3fd2ff',p:1.5});
 for(const s of sides){S.box(s*640,-598,-20,170,6,190,black);for(let k=-3;k<=3;k++)S.rod([s*640+k*24,-592,-10],[s*640+k*24,-592,168],4,'#2f3f50');S.box(s*640,-592,170,196,12,16,rib);falls.push({x:s*930,top:-590*.68-150,bottom:-560*.68,w:70})}
 for(const x of [-239,239]){floodlight(S,x,-560,214,24,'#39464e','#c4f2ff');lamps.push({x,y:-430,h:240,r:780,c:'#35b4ff',p:1.9})}
 for(const s of sides){
  S.box(s*852,-600,30,30,30,90,dark);S.box(s*852,-588,84,56,24,34,'#33424b');S.box(s*852,-574,88,46,3,22,blue,{k:MAT.light,e:3.2});lamps.push({x:s*850,y:-540,h:90,r:430,c:'#3f9dff',p:2.2});
  // Drowned columns, broken off at different heights, bound with iron
  for(const [x,y,top,rad] of [[930,-330,210,52],[1010,-30,120,58],[900,250,34,50],[1120,300,170,64],[1140,-300,300,60]]){
   S.drum(s*x,y,-200,rad,200+top,'#35445a',{k:MAT.stone,w:.2});
   for(let h=-20;h<top-14;h+=94)S.drum(s*x,y,h,rad+5,12,'#141c26');
   S.prism(s*x+8,y-4,top-4,rad*.86,18,'#46586e',{k:MAT.stone,w:.2,pitch:.14,roll:.12});S.prism(s*x-14,y+10,top,rad*.44,26,'#3a4b60',{k:MAT.stone,w:.2,pitch:-.2,roll:-.24});
   feet.push([s*x,y,rad+4]);
  }
  S.chain([s*930,-330,176],[s*1010,-30,92],54,17,'#1c2632');S.chain([s*1010,-30,96],[s*900,250,18],40,17,'#1c2632');S.chain([s*930,-300,180],[s*660,-560,250],60,15,'#1c2632');
  S.box(s*852,506,-20,34,34,54,dark);S.box(s*852,512,24,50,24,30,'#33424b');S.box(s*852,526,28,40,3,18,blue,{k:MAT.light,e:3.2});S.box(s*852,506,-160,90,80,140,'#35445a',{k:MAT.stone,w:.2});lamps.push({x:s*850,y:556,h:44,r:380,c:'#3f9dff',p:2});feet.push([s*852,540,48]);
 }
 // Foreground: fallen capitals and a drowned stair
 for(let i=0;i<5;i++)S.box(0,690+i*34,-160,520-i*30,36,120-i*22,'#35445a',{k:MAT.stone,w:.2});
 for(const [x,y,a] of [[-470,720,.5],[420,760,-.7],[-880,800,1],[860,820,.2]]){S.rod([x-cos(a)*110,y-sin(a)*110,-74],[x+cos(a)*110,y+sin(a)*110,-88],46,'#3a4b60',{k:MAT.stone,w:.2});S.rod([x+cos(a)*104,y+sin(a)*104,-88],[x+cos(a)*124,y+sin(a)*124,-90],58,'#2c3a4b',{k:MAT.stone,w:.2});feet.push([x,y+30,120])}
 S.box(0,1060,-200,2700,150,170,'#141c26',{k:MAT.stone,w:0});for(let x=-1150;x<1200;x+=190)S.prism(x,1000,-60,34,60+60*r(),'#1a2430',{k:MAT.stone,w:0,taper:.8});
 return {S,view:VIEW,feet,falls,water:-40,mood:{ink:1,lo:[.5,.88,1.24],hi:[.86,1.05,1.1],key:[-.34,.72,-.6],soft:.1,keyColor:[.9,1.75,2.3],sky:[.1,.22,.36],horizon:[.05,.11,.2],ground:[.01,.025,.05],fog:[.012,.05,.11,.7],open:-690,haze:[.2,.42,.7,.8],water:-40,expo:1.15,wet:.05,lamps}};
}

// ---- act 2 • the seat of judgment -----------------------------------------------------
function throne(){
 const S=scene(),r=chance(37),feet=[],falls=[],lamps=[],coal='#1d2026',ember='#ff3d16',gold='#ffb04a';
 S.box(0,0,-60,1240,980,60,'#191c21',{k:MAT.obsidian,w:0});
 // Ceremonial floor: plates split by burning seams, two rings around the seat of the duel
 for(let i=-4;i<=4;i++)if(i)S.box(i*136,0,0,2.4,972,.5,'#05070a',{k:MAT.light,e:1});for(let j=-3;j<=3;j++)if(j)S.box(0,j*138,0,1232,2.4,.5,'#05070a',{k:MAT.light,e:1});
 for(const [rad,w,e] of [[448,10,.5],[430,2.5,.8],[262,5,.5]])S.hoop(0,0,.8,rad,w,'#c07a2c',{n:64,thick:1,k:MAT.light,e,gap:8});
 for(let i=0;i<8;i++){const a=i*PI/4+PI/8,c=cos(a),s=sin(a);S.bar([c*276,s*276,.9],[c*436,s*436,.9],5,1,'#c07a2c',{k:MAT.light,e:.45})}
 // Two steps and a ring of black blades that lean in towards the arena
 const ringSlab=(rx,ry,w,h,n)=>{for(let i=0;i<n;i++){const a=TAU*i/n,b=TAU*(i+1)/n,p=k=>[cos(k)*rx,sin(k)*ry,h];S.bar(p(a),p(b+.012),w,60,['#16191f','#1d2128','#121419'][i%3],{k:MAT.obsidian,w:0})}};
 for(const s of sides){S.box(s*668,0,-60,112,968,72,coal,{k:MAT.obsidian});S.box(0,s*536,-60,1450,104,72.5,coal,{k:MAT.obsidian});S.box(s*706,0,10,5,1160,4,gold,{k:MAT.light,e:1.1});S.box(0,s*580,10,1412,5,4,gold,{k:MAT.light,e:1.1})}
 ringSlab(850,690,120,-44,40);ringSlab(980,810,90,-84,44);
 for(let i=0;i<34;i++){
  const a=TAU*i/34+.09,c=cos(a),s=sin(a);if(s<-.78)continue;
  const x=c*842,y=s*684,tall=(s>0?46:110)+60*(i%3===0)+30*r(),lean=.18;
  S.box(x,y,-20,58,26,tall,'#2c3038',{k:MAT.obsidian,taper:-.32,yaw:a+PI/2,pitch:s*lean});S.box(x-c*15,y-s*15,-6,5,3,tall*.72,ember,{k:MAT.light,e:1.9,yaw:a+PI/2,pitch:s*lean});
  if(i%2===0)lamps.push({x:x-c*70,y:y-s*70,h:30,r:250,c:'#ff5a1c',p:.95});
 }
 // The throne: a dais, one tall blade and wings that fall away to both sides
 for(let i=0;i<4;i++)S.box(0,-650-i*34,-60,820-i*120,110,96+i*26,coal,{k:MAT.obsidian});
 for(const s of sides)for(let i=0;i<7;i++){
  const x=s*(92+i*64),h=400-i*46+(i%2)*26;S.box(x,-770-i*8,30,54,40,h,i%2?'#363b44':'#2a2e36',{k:MAT.obsidian,taper:-.12,roll:-s*(.05+i*.055)});
  S.box(x+s*(h*.012),-748-i*8,60,4,4,h*.62,ember,{k:MAT.light,e:1.7,roll:-s*(.05+i*.055)});
 }
 S.box(0,-770,30,120,54,520,'#30353d',{k:MAT.obsidian,taper:-.2});S.box(0,-741,90,13,4,330,'#ff7a2c',{k:MAT.light,e:3});
 S.hoop(0,-738,322,118,12,'#3b414b',{tilt:1,n:36,k:MAT.obsidian});S.hoop(0,-732,322,96,4,ember,{tilt:1,n:36,k:MAT.light,e:2.4,gap:6});
 S.box(0,-706,40,150,60,54,'#343a43',{k:MAT.obsidian});for(const s of sides)S.box(s*88,-700,40,26,72,92,'#3b414b',{k:MAT.obsidian,taper:.8});
 lamps.unshift({x:0,y:-520,h:330,r:900,c:'#ff4a1c',p:.9},{x:0,y:-690,h:250,r:300,c:'#ff5a24',p:2});
 for(const s of sides){
  for(const x of [239,852]){const top=x===239?176:137;S.box(s*x,x===239?-560:-540,10,30,30,top-20,coal,{k:MAT.obsidian,taper:.6});S.prism(s*x,x===239?-556:-536,top-22,20,34,'#ffb27a',{k:MAT.light,e:2.8,taper:.3});lamps.unshift({x:s*x,y:x===239?-430:-450,h:top+50,r:600,c:'#ff7a35',p:1.1})}
  S.box(s*852,540,-60,46,46,110,coal,{k:MAT.obsidian,taper:.6});S.prism(s*852,544,46,18,30,'#ffb27a',{k:MAT.light,e:2.6,taper:.3});
  S.chain([s*560,-800,260],[s*860,-560,150],60,20,'#3a4049');S.chain([s*860,-560,150],[s*1240,-420,200],80,20,'#3a4049');
  for(const [x,y,h] of [[1080,-520,190],[1150,-120,120],[1090,330,90]]){S.prism(s*x,y,-160,46,160+h,'#1a1d23',{k:MAT.obsidian,w:0,taper:.5,roll:s*.1});feet.push([s*x,y,48])}
 }
 for(let i=0;i<9;i++){const x=-1080+i*270;S.prism(x,930+60*r(),-180,60,130+70*r(),'#1f2329',{k:MAT.obsidian,taper:.45,roll:(r()-.5)*.4});feet.push([x,960,62])}
 return {S,view:VIEW,feet,falls,water:-104,mood:{ink:1,lo:[.84,.9,1.16],hi:[1.04,1,.98],key:[.16,.42,-.9],soft:.08,keyColor:[1.3,1.34,1.62],sky:[.2,.24,.36],horizon:[.2,.09,.1],ground:[.03,.02,.03],fog:[.16,.02,.015,.5],open:-860,haze:[.4,.3,.36,.8],water:-104,expo:1.15,lamps}};
}
export const builders=[sluice,basin,throne];
