/* The machines that stand on the deck: ice cisterns and the four kinds of well.
   Origin is the foot of the object. Each picture is cast once, on first use. */
import {cast,MAT} from '../../07-Environment/src/kiln.js';
const {sin,cos,PI}=Math,sides=[-1,1];
const steel='#5d6c78',dark='#222b34',white='#d5dcdd',orange='#e04a16',brass='#a8793a';
const mood={key:[-.55,.72,.3],keyColor:[1.7,1.8,1.9],sky:[.5,.6,.72],horizon:[.36,.42,.5],ground:[.07,.09,.1],expo:1.3};
function base(S,r,h=16){
 S.prism(0,0,0,r+6,7,dark);S.prism(0,0,5,r,h,steel,{taper:.93});
 for(let i=0;i<6;i++){const a=i*PI/3+PI/6,x=cos(a)*(r*.88),y=sin(a)*(r*.88);S.box(x,y,3,15,11,h-1,i%2?white:dark,{yaw:a+PI/2});S.drum(x,y,h+1,3,4,orange)}
}
const models={
 cistern(S,color){
  base(S,44);S.drum(6,-2,20,27,54,color,{k:MAT.ice,e:.12});
  for(const h of [18,42,68])S.drum(6,-2,h,31,7,dark);
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4;S.box(6+cos(a)*30,-2+sin(a)*30,18,7,7,60,white,{yaw:a});S.drum(6+cos(a)*31,-2+sin(a)*31,75,3,5,orange)}
  for(let i=0;i<9;i++){const a=i*2.4,q=i%3*8;S.prism(6+cos(a)*q,-2+sin(a)*q,70,8-i%3*1.6,36-i%3*9,color,{k:MAT.ice,e:.35,taper:.1,roll:cos(a)*q*.03,pitch:sin(a)*q*.03})}
  S.box(-36,8,16,26,30,34,steel);S.box(-36,24,20,18,3,20,dark,{k:MAT.louver});S.prism(-36,25,30,5,3,color,{k:MAT.light,e:2});
  S.rod([-36,4,48],[-36,4,72],8,steel);S.rod([-38,4,71],[-18,0,71],8,steel);for(const h of [50,64])S.drum(-36,4,h,10,5,dark);
 },
 heal(S){
  base(S,34,12);S.prism(0,0,16,17,16,dark,{taper:.7});S.prism(0,0,30,12,8,brass,{k:MAT.brass});
  S.hoop(0,0,74,31,5,brass,{tilt:.94,n:28,k:MAT.brass});for(let i=0;i<4;i++){const a=i*PI/2;S.box(cos(a)*31,0,74+sin(a)*31-4,10,8,8,white)}
  S.prism(0,0,46,12,30,'#7dffc4',{k:MAT.ice,e:.7,taper:1});S.prism(0,0,76,12,24,'#7dffc4',{k:MAT.ice,e:.7,taper:.04});S.prism(0,0,46,12,-20,'#7dffc4',{k:MAT.ice,e:.7,taper:.04});
 },
 power(S){
  base(S,44);S.drum(4,-4,20,25,50,'#ffb52e',{k:MAT.ice,e:.42});
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4;S.box(4+cos(a)*29,-4+sin(a)*29,18,8,8,58,white,{yaw:a})}
  S.prism(4,-4,70,33,10,orange);S.prism(4,-4,78,25,4,dark);S.box(0,-2,82.5,5,15,2,'#ffd24a',{k:MAT.light,e:2,yaw:.5});S.box(8,-7,82.5,5,15,2,'#ffd24a',{k:MAT.light,e:2,yaw:.5});S.box(4,-4,82.5,16,4,2,'#ffd24a',{k:MAT.light,e:2,yaw:.2});
  S.rod([-48,14,30],[-24,14,30],13,steel);for(let i=0;i<5;i++)S.rod([-46+i*5,14,30],[-43.5+i*5,14,30],14.5,dark);S.rod([-52,14,30],[-48,14,30],17,orange);
  S.rod([-38,-6,20],[-38,-6,62],6,steel);S.rod([-40,-6,62],[-18,-6,66],6,steel);
 },
 guard(S){
  base(S,46,14);S.drum(0,0,18,38,18,steel,{taper:.9});S.drum(0,0,35,34,10,dark);S.drum(0,0,44,30,16,steel,{taper:.8});S.drum(0,0,59,25,5,white);S.drum(0,0,62.5,20,3,'#38d8f2',{k:MAT.light,e:1.5});
  for(let i=0;i<8;i++){const a=i*PI/4;S.box(cos(a)*11,sin(a)*11,65,16,3.4,3,dark,{yaw:a})}S.drum(0,0,65,6,5,white);
  for(let i=0;i<10;i++){const a=i*PI/5+.2;S.box(cos(a)*34.5,sin(a)*34.5,36,10,4,7,'#38d8f2',{k:MAT.light,e:1.8,yaw:a+PI/2})}
  for(const s of sides){S.drum(s*40,-18,16,9,58,steel);S.drum(s*40,-18,72,11,8,white);S.box(s*30,-10,56,24,12,9,white,{yaw:s*.4,roll:-s*.5})}
 },
 oath(S){
  S.prism(0,0,0,52,10,dark);S.prism(0,0,9,45,8,'#3a3334',{k:MAT.stone});S.prism(0,0,16,36,5,brass,{k:MAT.brass});
  S.box(0,-4,20,54,10,76,'#8f1f1a',{k:MAT.cloth});for(const s of sides){S.box(s*31,-4,18,11,16,84,brass,{k:MAT.brass});S.prism(s*31,-4,101,7,18,white,{taper:.05})}
  S.box(0,-4,95,74,14,8,dark);S.hoop(0,3,66,21,5,brass,{tilt:1,n:24,k:MAT.brass});S.rod([0,1,66],[0,5,66],10,'#ffe3a0',{k:MAT.light,e:2});
  for(let i=0;i<8;i++){const a=i*PI/4;S.bar([cos(a)*11,4,66+sin(a)*11],[cos(a)*20,4,66+sin(a)*20],3,3,brass,{k:MAT.brass})}
  for(let k=0;k<3;k++)S.box(0,2,28+k*6,34-k*5,1.5,2,brass,{k:MAT.brass});
 }
};
const FRAME={x:-72,y:-98,w:144,h:142},store={};
// name: cistern | heal | power | guard | oath
export function propArt(name,color='#7fdcf5'){
 return store[name+color]??=cast(S=>models[name](S,color),FRAME,2,{...mood,lamps:name==='power'?[{x:4,y:50,h:40,r:110,c:'#ffa62e',p:.8}]:name==='oath'?[{x:0,y:40,h:66,r:90,c:'#ffd27a',p:1}]:[]},{floor:0});
}
