/* Solid models for the route: tide gates, stalls, fires, chests and the things met on the way.
   Origin is the point on the deck, x across, y towards the viewer, h up. */
import {MAT,sprite,chance} from '../../../03-world/07-Environment/src/kiln.js';
const {sin,cos,PI}=Math,TAU=PI*2,sides=[-1,1];
const steel='#5d6c78',dark='#222b34',black='#12171d',white='#d5dcdd',orange='#e04a16',brass='#a8793a',wood='#5b3d27',plank='#7a5636',stone='#6d787c',ember='#ff5a1c';
const mood={key:[-.36,.46,.81],keyColor:[1.55,1.62,1.7],sky:[.46,.55,.66],horizon:[.34,.4,.48],ground:[.05,.06,.07],expo:1.12,ink:1,lo:[.66,.86,1.16],hi:[1.08,1,.9]};
const glowing=(e=2)=>({k:MAT.light,e}),store=new Map();
const once=(key,make)=>{if(!store.has(key))store.set(key,make());return store.get(key)};

// ---- gates ---------------------------------------------------------------------------
const TIER={
 plain:{post:'#54626e',panel:white,lintel:'#46535e',leaf:'#667582',trim:orange,lamp:'#8fe6f2'},
 calm:{post:'#5a5a52',panel:'#c8b48c',lintel:'#4e4a42',leaf:'#716a5b',trim:brass,lamp:'#ffc37a'},
 elite:{post:'#2c333b',panel:orange,lintel:'#242a31',leaf:'#48515b',trim:orange,lamp:'#ff8a3c'},
 warden:{post:'#23282f',panel:'#8f1f16',lintel:'#1c2026',leaf:'#3d444d',trim:'#c23a1c',lamp:'#ff4a2a'},
 boss:{post:'#1b1e24',panel:'#2f343d',lintel:'#16191e',leaf:'#20242b',trim:ember,lamp:ember}
};
export const tierOf=kind=>kind==='elite'||kind==='warden'||kind==='boss'?kind:kind==='battle'?'plain':'calm';
const GATE={x:-124,y:-222,w:248,h:252};
function frame(S,name){
 const c=TIER[name],k=name==='boss'?{k:MAT.obsidian}:{},heavy=name==='warden'||name==='boss';
 S.box(0,4,0,206,50,9,dark);S.box(0,30,0,150,4,6,c.trim,{w:.9});
 for(const s of sides){
  S.box(s*87,0,6,32,40,186,c.post,k);S.box(s*87,21,18,22,4,68,c.panel,{w:.7});S.box(s*87,21,104,22,4,62,c.panel,{w:.7});
  S.box(s*87,24,22,5,3,60,c.lamp,glowing(2.2));S.box(s*87,24,108,5,3,54,c.lamp,glowing(2.2));
  for(const h of [12,90,170])S.box(s*87,2,h,40,48,9,dark);
  S.box(s*108,2,6,14,34,120,dark);S.rod([s*108,8,20],[s*108,8,170],5,'#aab6bc');S.box(s*108,8,126,20,22,10,c.trim);
 }
 // Side walls and a roof run back into the north wall
 for(const s of sides)S.box(s*96,-66,0,20,92,160,dark);S.box(0,-68,160,212,92,16,c.lintel,k);
 S.box(0,0,188,214,44,34,c.lintel,k);S.box(0,23,193,196,4,6,c.trim,{w:.9});S.box(0,23,212,196,4,5,dark);
 S.box(0,24,186,52,8,40,dark);S.box(0,-2,221,150,30,10,dark);
 for(const s of sides){S.hoop(s*58,14,234,16,7,steel,{tilt:1,n:14});S.rod([s*58,8,234],[s*58,20,234],7,c.trim);for(let i=0;i<8;i++){const a=i*PI/4;S.box(s*58+cos(a)*20,14,234+sin(a)*20,6,8,6,steel,{center:true,roll:a})}}
 if(name==='calm'){S.cable([-84,24,206],[84,24,206],-16,1.6,'#2c241c',{n:12});for(const s of sides){S.rod([s*66,26,196],[s*66,26,176],1.4,black);S.prism(s*66,26,158,8,17,'#ffc27a',glowing(2.4));S.prism(s*66,26,175,10,5,brass,{k:MAT.brass,taper:.4})}}
 if(name==='elite'||name==='warden')for(let i=0;i<7;i++)S.prism((i-3)*30,4,220,name==='warden'?9:7,30+16*(i%2),i%2?c.trim:black,{taper:.06,roll:(3-i)*.07});
 if(name==='warden'){for(const s of sides){let p=[s*90,0,214];for(let i=1;i<7;i++){const q=[s*(90+i*6-i*i*1.9),4,214+i*13];S.rod(p,q,9-i*1.1,'#59453a');p=q}S.chain([s*70,28,190],[s*10,30,196],26,9,steel)}}
 if(name==='boss')for(let i=-4;i<=4;i++){const h=92-Math.abs(i)*15;S.box(i*22,2,216,17,16,h,'#2a2e36',{k:MAT.obsidian,taper:-.12,roll:-i*.1});S.box(i*22-i*h*.03,11,222,2.6,2,h*.55,ember,{...glowing(2),roll:-i*.1})}
 if(heavy)for(const s of sides)for(let i=0;i<4;i++)S.prism(s*106,12,30+i*38,7,24,c.trim,{taper:.05,roll:-s*1.1});
}
// Right leaf; the left one is its mirror image.
function leaf(S,name){
 const c=TIER[name],k=name==='boss'?{k:MAT.obsidian}:{};
 S.box(36,0,8,71,12,178,c.leaf,k);for(const h of [10,62,122,172])S.box(36,7,h,69,6,9,dark);
 for(const x of [5,66])S.box(x,7,10,7,6,172,dark);
 S.bar([12,9,22],[60,9,58],6,4,c.trim,{w:.9});S.bar([12,9,166],[60,9,134],6,4,c.trim,{w:.9});
 for(const h of [16,70,116,168])for(const x of [18,36,54])S.rod([x,8,h],[x,12,h],2.6,'#a7b3ba');
 S.rod([0,6,96],[0,13,96],43,dark,{kind:'prism'});S.rod([0,12,96],[0,16,96],38,c.leaf,{kind:'prism',...k});
 S.box(1.5,8,10,3,8,176,c.lamp,glowing(1.6));
}
export const gateArt=name=>once('gate-'+name,()=>({frame:sprite(S=>frame(S,name),GATE,1.8,{...mood,lamps:[{x:0,y:60,h:60,r:190,c:TIER[name].lamp,p:.9}]},{floor:0}),leaf:sprite(S=>leaf(S,name),GATE,1.8,{...mood,key:[-.45,.5,.74],expo:1.5,lamps:[{x:0,y:70,h:96,r:170,c:TIER[name].lamp,p:.7}]},{floor:0}),lamp:TIER[name].lamp}));

// ---- stations ------------------------------------------------------------------------
const STAND={x:-176,y:-214,w:352,h:290};
const crate=(S,x,y,h,w,t,c,yaw=0)=>{S.box(x,y,h,w,w*.8,t,c,{yaw});for(const l of [0,t-5])S.box(x,y,h+l,w+3,w*.8+3,5.5,dark,{yaw})};
const lantern=(S,x,y,h,c='#ffc27a',r=8)=>{S.rod([x,y,h+26],[x,y,h+r*2],1.3,black);S.prism(x,y,h+r*2-2,r+2,6,brass,{k:MAT.brass,taper:.3});S.prism(x,y,h,r,r*2-2,c,glowing(2.6));S.prism(x,y,h-4,r+1,4,brass,{k:MAT.brass})};
const models={
 shop(S){
  S.box(0,6,0,236,104,20,wood,{w:.8});for(const s of sides){S.prism(s*122,6,0,46,24,wood,{taper:1.12});S.box(s*150,6,16,14,20,22,plank)}
  for(let i=-5;i<=5;i++)S.box(i*21,8,20,19.4,98,4,i%2?plank:'#6b492d',{w:.8});
  S.box(0,38,24,150,24,32,wood,{w:.7});for(let i=-3;i<=3;i++)S.box(i*21,51,27,3,3,27,brass,{k:MAT.brass});S.box(0,38,56,162,34,5,plank);
  for(const x of [-92,92])for(const y of [-34,46])S.rod([x,y,22],[x,y,y<0?150:122],4,'#3b2a1d');
  for(let i=0;i<9;i++)S.box(-88+i*22,8,132,22.4,110,4,i%2?'#d8d6cc':'#d2441a',{k:MAT.cloth,pitch:.32});
  for(let i=0;i<9;i++)S.box(-88+i*22,61,108,22,3,13,i%2?'#cfccc0':'#b93a16',{k:MAT.cloth});
  for(const x of [-74,-26,26,74])lantern(S,x,58,78,'#ffbf73',x%4?7:8);
  crate(S,-120,-14,24,38,34,'#6a6f58',.2);crate(S,-122,-16,58,28,24,orange,-.3);crate(S,122,-10,24,40,30,steel,-.15);
  for(const [x,c] of [[-52,'#4fd6c8'],[-36,'#d3453a'],[-20,'#8e7bd6']]){S.drum(x,38,61,5,11,c,{k:MAT.ice,e:.4});S.drum(x,38,72,2.6,5,brass,{k:MAT.brass})}
  S.rod([26,38,61],[26,38,86],1.8,brass,{k:MAT.brass});S.rod([10,38,84],[42,38,84],1.5,brass,{k:MAT.brass});for(const s of sides)S.drum(26+s*15,38,70,7,2,brass,{k:MAT.brass});
  S.box(56,38,61,26,18,3,'#d9cfae',{k:MAT.cloth,yaw:.2});S.drum(114,34,24,14,30,wood);S.cable([-150,6,30],[-92,-34,150],14,1.6,'#2a231b');S.cable([150,6,30],[92,-34,150],14,1.6,'#2a231b');
 },
 camp(S){
  for(let i=0;i<10;i++){const a=i*TAU/10;S.prism(cos(a)*50,sin(a)*44,0,12,11+i%3*3,stone,{k:MAT.stone,yaw:a,taper:.8})}
  for(let i=0;i<3;i++){const a=i*TAU/3+.5;S.rod([cos(a)*36,sin(a)*32,2],[cos(a)*17,sin(a)*15,26],3.4,dark)}
  S.drum(0,0,22,20,16,dark,{taper:1.55});S.hoop(0,0,39,31,4,steel,{n:20});S.drum(0,0,34,28,4,'#ff6a22',glowing(1.3));
  for(let i=0;i<7;i++){const a=i*.9;S.rod([cos(a)*22,sin(a)*20,39],[-cos(a)*8,-sin(a)*8,52+i%3*4],4.6,'#2b1b12',{w:.9})}
  for(const s of sides){S.box(s*106,14,18,24,78,7,plank,{yaw:s*-.25});for(const y of [-14,42])S.box(s*(106+(y>0?-6:6)),y,0,18,8,19,wood,{yaw:s*-.25})}
  S.box(-98,8,25,34,22,9,'#a33b1d',{k:MAT.cloth,yaw:.3});
  for(let i=-3;i<=3;i++){S.box(i*30,-78,0,30.5,4,112-Math.abs(i)*9,i%2?'#5b5f58':'#6b6f66',{k:MAT.cloth,pitch:.42})}S.rod([-104,-46,84],[104,-46,84],3,wood);for(const s of sides)S.rod([s*104,-46,0],[s*104,-46,98],3.4,wood);
  S.rod([118,-30,0],[104,-40,86],3,white);S.rod([128,-34,0],[110,-42,80],3,'#8a969d');crate(S,-128,-40,0,36,32,steel,.3);S.drum(134,30,0,11,24,'#3f4c55');S.drum(134,30,24,8,4,brass,{k:MAT.brass});
 },
 chest(S,open){
  S.box(0,0,0,176,104,8,dark);S.box(0,0,7,150,84,46,'#38424b',{w:.7});for(const x of [-60,0,60]){S.box(x,0,7,15,89,47,brass,{k:MAT.brass})}
  for(const s of sides){S.box(s*78,0,12,8,30,30,dark);S.hoop(s*84,0,30,11,3.4,steel,{tilt:0,n:10})}S.box(0,44,9,146,4,6,orange,{w:.8});
  for(const s of sides)for(const h of [14,42])S.rod([s*32,42,h],[s*32,46,h],3,white);
  if(!open){S.box(0,0,53,154,88,26,'#434f59',{taper:.82,w:.7});for(const x of [-52,0,52])S.box(x,0,53,15,92,28,brass,{k:MAT.brass,taper:.82});S.rod([0,42,50],[0,52,50],18,dark,{kind:'prism'});S.rod([0,50,50],[0,55,50],12,'#ffcf7a',{...glowing(1.6),kind:'prism'});S.box(0,54,45,4,4,12,dark)}
  else{S.box(0,-42,52,154,20,74,'#434f59',{pitch:-.2,w:.7});for(const x of [-52,0,52])S.box(x,-40,52,15,24,75,brass,{k:MAT.brass,pitch:-.2});S.box(0,-2,46,136,66,6,'#ffd987',glowing(2.2));for(let i=0;i<9;i++)S.prism(-52+i*13,-8+(i%3)*14,50,8,18+i%4*7,i%2?'#5fe6ff':'#ffd27a',{k:MAT.ice,e:1,taper:.2,roll:(i-4)*.07})}
 },
 // things met on the way
 wreck(S){
  for(let i=-3;i<=3;i++){S.box(i*38,-14+Math.abs(i)*5,0,36,14,84-Math.abs(i)*12,i%2?'#6b3b26':'#59432f',{pitch:-.22,roll:i*.03,w:1});S.box(i*38,2,0,7,30,68-Math.abs(i)*10,dark,{pitch:-.2})}
  S.box(6,16,0,62,20,46,black);S.box(6,27,6,46,2,32,'#4ff0dc',glowing(1.5));S.rod([-40,-10,60],[-88,20,168],6,wood);S.box(-66,8,112,70,3,34,'#b9b3a0',{k:MAT.cloth,roll:.5});S.chain([60,4,60],[118,36,2],12,9,steel);crate(S,-104,34,0,34,28,orange,.5);crate(S,98,44,0,28,24,plank,-.4);S.cable([-88,20,166],[40,-14,80],26,1.6,'#2a231b');
 },
 altar(S){
  S.box(0,0,0,170,92,12,stone,{k:MAT.stone});S.box(0,0,12,136,70,30,stone,{k:MAT.stone,taper:.9});S.box(0,0,42,150,78,10,stone,{k:MAT.stone});S.box(0,0,50,112,44,4,'#b3122a',glowing(.9));for(const [x,y,w,d] of [[0,30,128,9],[0,-30,128,9],[-62,0,9,68],[62,0,9,68]])S.box(x,y,50,w,d,7,stone,{k:MAT.stone});
  for(const s of sides){S.box(s*86,-28,0,22,22,128,stone,{k:MAT.stone,taper:.5});S.prism(s*86,-28,126,8,16,'#ff4a5c',{...glowing(2),taper:.1});for(let i=0;i<3;i++){S.drum(s*(56-i*16),38,8,4,12+i*5,white);S.prism(s*(56-i*16),38,20+i*5,2,6,'#ffb060',{...glowing(3),taper:.1})}}
  S.box(-20,37,20,5,3,22,'#7d0f1e',glowing(.6));S.box(18,37,14,4,3,28,'#7d0f1e',glowing(.6));
 },
 wager(S){
  S.drum(0,0,0,84,7,'#8b7b5e',{k:MAT.stone});S.drum(0,0,6,66,8,plank);S.drum(0,0,13,62,3,'#2e4a42',{k:MAT.cloth});
  for(const s of sides){for(let i=0;i<7;i++){const a=(i-3)*.34;S.rod([s*28,16,18],[s*28+sin(a)*24,-6+Math.abs(a)*6,22+cos(a)*10],7.5,i%2?'#e9dcc4':'#cfa98c',{taper:1.3})}S.ball(s*28,8,20,15,'#ead9bf',{tall:.7})}
  for(let i=0;i<9;i++)S.drum(-10+(i%3)*10,30+(i%2)*6,16+i%3*3,6,3,'#ffcf6a',{k:MAT.brass});lantern(S,0,-34,62,'#ffc27a',10);S.rod([0,-34,86],[0,-60,120],2.6,wood);S.rod([0,-60,0],[0,-60,122],4,wood);for(const s of sides)S.drum(s*96,18,0,18,24,wood);
 },
 wisp(S){
  for(let i=0;i<9;i++){const a=i*TAU/9;S.prism(cos(a)*62,sin(a)*50,0,13,8+i%3*7,stone,{k:MAT.stone,yaw:a})}
  S.drum(0,0,0,50,3,'#1f6f78',glowing(.35));for(let i=0;i<5;i++)S.rod([-30+i*15,-16+i%2*10,2],[-34+i*17,-20+i%2*10,40+i%3*16],1.8,'#5d7a4c');
  S.rod([0,0,70],[0,0,96],1.5,black);S.prism(0,0,56,20,7,brass,{k:MAT.brass,taper:.7});S.prism(0,0,62,15,34,'#9ff6e4',glowing(2.6));for(let i=0;i<6;i++){const a=i*PI/3;S.rod([cos(a)*17,sin(a)*17,60],[cos(a)*17,sin(a)*17,98],1.6,brass)}S.prism(0,0,96,22,12,brass,{k:MAT.brass,taper:.15});S.hoop(0,0,116,8,2.4,brass,{tilt:1,n:12});
 },
 ember(S){
  S.box(-34,-14,0,104,74,56,'#4c4038',{k:MAT.stone});S.box(-34,-14,56,112,82,10,'#3a322c',{k:MAT.stone});S.box(-34,-22,66,70,54,70,'#4c4038',{k:MAT.stone,taper:.42});S.box(-34,24,10,56,4,34,black);S.box(-34,25,12,46,4,16,'#ff6a22',glowing(1.8));
  S.prism(64,26,0,18,26,wood);S.box(64,26,26,54,20,10,steel);S.box(64,26,36,64,24,12,'#76838c',{w:.9});S.prism(102,26,38,10,10,steel,{roll:-1.2,taper:.1});S.bar([44,30,50],[92,24,52],6,5,orange,{e:0});S.rod([24,44,2],[36,40,46],3,wood);S.box(38,40,44,22,14,14,dark);S.drum(120,-20,0,18,30,dark);S.drum(120,-20,29,15,1,'#2c6f7c',glowing(.5));
 },
 swap(S){
  S.prism(0,0,0,44,10,stone,{k:MAT.stone});S.prism(0,0,9,15,46,stone,{k:MAT.stone,taper:.8});S.box(0,-2,54,88,40,8,brass,{k:MAT.brass,pitch:.5});
  S.box(0,2,60,78,3,64,'#cbbf9d',{k:MAT.cloth,pitch:-.42});for(const h of [60,122])S.rod([-46,2-(h-60)*.42,h],[46,2-(h-60)*.42,h],5,wood);for(let i=0;i<5;i++)S.box(-4+(i%2)*6,-1-i*4,72+i*9,50-i*5,2,2.4,i<3?'#7a5e44':'#ff8a4a',i<3?{}:glowing(1));
  for(const s of sides){S.drum(s*66,18,0,11,10,brass,{k:MAT.brass});S.drum(s*66,18,10,5,26,white);S.prism(s*66,18,36,2.6,9,'#ffb060',{...glowing(3),taper:.1})}
 },
 siren(S){
  S.prism(0,0,0,56,10,stone,{k:MAT.stone});S.box(0,0,10,70,30,14,brass,{k:MAT.brass,taper:.8});S.add('drum',[0,0,98],[44,0,0],[0,0,3],[0,68,0],'#143b46',{k:MAT.obsidian});S.add('drum',[0,2.4,98],[37,0,0],[0,0,2],[0,60,0],'#2f8f9c',glowing(.55));
  for(let i=0;i<28;i++){const a=i*TAU/28,b=(i+1.1)*TAU/28;S.bar([cos(a)*46,2,98+sin(a)*70],[cos(b)*46,2,98+sin(b)*70],10,9,brass,{k:MAT.brass})}
  for(const s of sides)for(let i=0;i<5;i++)S.rod([s*(40+i*5),2,44-i*4],[s*(62+i*7),6,56+i*17],4-i*.5,'#4f8f86');S.ball(0,5,172,9,'#bff4ef',{k:MAT.light,e:1.6});for(const s of sides)S.prism(s*16,4,164,6,30,brass,{k:MAT.brass,taper:.06,roll:-s*.5});
 },
 monolith(S){
  S.prism(0,0,0,70,8,stone,{k:MAT.stone});S.prism(0,0,8,50,8,'#4d555a',{k:MAT.stone});S.box(0,0,14,72,34,168,'#343a42',{k:MAT.obsidian,taper:.72});
  for(let i=0;i<6;i++){const w=[34,20,28,12,30,18][i];S.box((i%2?5:-3),17-i*.8,46+i*18,w,2,4,ember,glowing(1.8))}S.box(0,16,30,46,2,3,ember,glowing(1.4));for(const [x,y,h] of [[-74,20,30],[78,-10,44],[58,34,18]])S.prism(x,y,0,15,h,'#3b4149',{k:MAT.obsidian,taper:.4,roll:x*.002});
 },
 spring(S){
  for(let i=0;i<14;i++){const a=i*TAU/14;S.box(cos(a)*70,sin(a)*54,0,34,22,18+i%3*3,stone,{k:MAT.stone,yaw:a+PI/2})}S.drum(0,0,0,62,9,'#37d0c4',glowing(.7));S.prism(0,-34,0,26,58,stone,{k:MAT.stone,taper:.7});S.prism(4,-34,56,17,34,stone,{k:MAT.stone,taper:.5});S.box(0,-12,46,16,12,8,dark);S.box(0,-4,10,9,5,38,'#c6fff6',glowing(1));for(const [x,y] of [[-60,24],[66,16],[40,44]])for(let i=0;i<4;i++)S.rod([x+i*4,y,12],[x+i*7-10,y+4,34+i%2*10],1.8,'#4e8a58');
 },
 pawn(S){
  S.box(0,8,0,150,74,5,'#7b2a1c',{k:MAT.cloth});S.prism(0,-14,4,30,92,'#2d3238',{k:MAT.cloth,taper:.5});S.prism(0,-14,90,19,30,'#23272c',{k:MAT.cloth,taper:.45});S.box(0,-1,94,13,4,9,black);for(const s of sides){S.ball(s*3.4,2,99,1.7,'#ffd27a',glowing(3));S.rod([s*20,-10,78],[s*34,14,44],7,'#2d3238',{k:MAT.cloth})}
  S.box(0,30,4,96,34,12,wood);S.box(0,14,15,96,5,36,wood,{pitch:-.25});for(let i=0;i<5;i++)S.prism(-36+i*18,30,16,6,8+i%3*5,['#5fe6ff','#ffcf6a','#ff6d7f','#9d7bff','#5ff0a0'][i],{k:MAT.ice,e:.9,taper:.5});crate(S,-74,-20,0,34,40,plank,.2);lantern(S,64,-6,54,'#ffc27a',8);S.rod([64,-6,0],[64,-6,84],3,wood);
 }
};
const lampOf={shop:[{x:-50,y:80,h:80,r:190,c:'#ffb060',p:1.6},{x:50,y:80,h:80,r:190,c:'#ffb060',p:1.6}],camp:[{x:0,y:20,h:66,r:230,c:'#ff8a3a',p:2.6}],altar:[{x:0,y:30,h:80,r:130,c:'#ff4456',p:1}],wisp:[{x:0,y:30,h:80,r:190,c:'#7df0dc',p:1.8}],ember:[{x:-34,y:70,h:30,r:150,c:'#ff7a30',p:1.8}],siren:[{x:0,y:60,h:90,r:150,c:'#58d8e4',p:.9}],monolith:[{x:0,y:60,h:80,r:170,c:ember,p:1.1}],spring:[{x:0,y:20,h:34,r:170,c:'#54e8da',p:1.3}],wreck:[{x:6,y:60,h:24,r:140,c:'#4ff0dc',p:1.3}],pawn:[{x:50,y:40,h:64,r:160,c:'#ffb060',p:1.5}],wager:[{x:0,y:6,h:74,r:150,c:'#ffb868',p:1.6}],swap:[{x:0,y:50,h:60,r:130,c:'#ffb060',p:1}],open:[{x:0,y:20,h:84,r:170,c:'#ffd27a',p:2}]};
export const standArt=(kind,open=false)=>once('stand-'+kind+open,()=>sprite(S=>models[kind==='vault'?'chest':kind](S,open),STAND,1.6,{...mood,lamps:lampOf[kind==='vault'?open?'open':'':kind]||[]},{floor:.5}));
