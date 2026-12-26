/* The three falling and rolling bodies of the tide spells, sculpted in code.
   Each entry is a short loop of pictures, 256 × 256 units around the centre. */
import {MAT,sprite,chance} from '../../../03-world/07-Environment/src/kiln.js';
const {sin,cos,PI,min,max}=Math,TAU=PI*2;
export const tiles=[];
const box={x:-64,y:-64,w:128,h:128};
function meteor(S,turn){
 const r=chance(3);S.ball(0,0,0,33,'#2a1a16',{k:MAT.lava,e:1.5,s:.2,yaw:turn,roll:turn*.7});
 for(let i=0;i<22;i++){
  const u=i*2.39996,v=1-2*(i+.5)/22,q=Math.sqrt(1-v*v),a=u+turn,x=cos(a)*q,y=sin(a)*q,s=12+r()*11,reach=27+r()*8;
  S.prism(x*reach,y*reach,v*reach,s,s*(1+r()*.7),i%3?'#2c1d19':'#3d2620',{center:true,k:MAT.lava,e:.8+r()*1.3,s:.1+i*.03,yaw:a,roll:r()*3+turn*.7,pitch:r()*3,taper:.55+r()*.4});
 }
}
function icicle(S,turn){
 const r=chance(9);
 for(let i=0;i<15;i++){
  const a=i*2.39996+turn,q=i?6+r()*20:0,long=(i?44+r()*40:104)*(1-q/60),x=cos(a)*q,y=sin(a)*q,w=i?6+r()*6:12;
  const o={k:MAT.ice,e:.25+r()*.3,yaw:a,roll:-cos(a)*q*.007,pitch:-sin(a)*q*.007};
  S.prism(x,y,38-q*.4,w,-long,'#8fdcf8',{...o,taper:.03});S.prism(x,y,38-q*.4,w,8+r()*14,'#d2f4ff',{...o,taper:.3});
 }
}
// A breaking crest seen from the side it is running to: dark body, lit lip, torn foam.
function breaker(phase){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=chance(21),wob=(i,k=1)=>sin(phase*TAU+i*1.9)*k;
 const tongue=(y,reach,w,lift,fill)=>{const tip=128+reach;g.beginPath();g.moveTo(18,y-w*.3);g.quadraticCurveTo(tip-70,y-w*1.1+lift,tip,y+wob(y,5));g.quadraticCurveTo(tip-34,y+w*.25,tip-58,y+w*.62);g.quadraticCurveTo(80,y+w*.8,18,y+w*.4);g.closePath();g.fillStyle=fill;g.fill()};
 const body=g.createLinearGradient(10,0,240,0);for(const [p,k] of [[0,'#0a4a6600'],[.35,'#0d5c7dcc'],[.72,'#1592b8f2'],[1,'#d8fbff']])body.addColorStop(p,k);
 for(let i=0;i<11;i++)tongue(24+i*20.5,64+r()*38+wob(i,7),30,-8,body);
 for(let i=0;i<22;i++){const y=14+i*10.6,q=66+r()*48+wob(i*1.3,8);tongue(y,q,7+r()*9,-5-r()*8,i%3?'#8fe6f6c8':'#f3ffffeb')}
 g.lineCap='round';
 for(let i=0;i<70;i++){const y=8+r()*240,x=60+r()*130+wob(i,6),l=8+r()*34;g.strokeStyle=i%4?'#c9f6fdb0':'#0a5672c0';g.lineWidth=.8+r()*2.4;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.6,y-4-r()*6,x+l,y+wob(i,3));g.stroke()}
 for(let i=0;i<120;i++){const q=r(),x=168+q*78*r()+wob(i,4),y=6+r()*244,s=.7+r()*2.8*(1-q*.5);g.fillStyle=i%5?'#ffffffd9':'#a8efff';g.beginPath();g.arc(x,y,s,0,TAU);g.fill()}
 g.globalCompositeOperation='destination-in';const m=g.createLinearGradient(0,0,0,256);for(const [p,a] of [[0,0],[.1,1],[.9,1],[1,0]])m.addColorStop(p,'rgba(0,0,0,'+a+')');g.fillStyle=m;g.fillRect(0,0,256,256);
 return c;
}
export function forgeTiles(){
 const mood={keyColor:[1.9,2,2.2],horizon:[.4,.46,.55]};
 tiles[0]=Array.from({length:6},(_,i)=>sprite(S=>meteor(S,i*TAU/6),box,1.5,mood,{floor:0,lights:8}));
 tiles[1]=Array.from({length:4},(_,i)=>sprite(S=>icicle(S,i*TAU/24),{x:-52,y:-46,w:104,h:104},1.8,mood,{floor:0,lights:8}));
 tiles[2]=Array.from({length:6},(_,i)=>{let c;return {get picture(){return c??=breaker(i/6)}}});
}
