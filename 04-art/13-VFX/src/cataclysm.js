import { Tiles } from './tiles.js';

/* A stage effect shares the position and clock of its simulation object.
   Draw ground distortion before characters. Only particles extend above the cast. */
'use strict';
const Cataclysm=({g,glow,line,ring,polygon,streak,clamp,K})=>{
const {cos,sin,PI,max,min,abs,floor}=Math;
const gold='#ffb451',white='#fff9de',cool='#60dfff',frost='#dcfdff';
const rand=n=>{let a=Math.sin(n*132.75+37.31)*43713.114;return a-floor(a)};
const textures=[];
const pin=img=>typeof createImageBitmap==='function'?createImageBitmap(img).catch(()=>img):Promise.resolve(img);
async function load(report){
 await Promise.all(Tiles.map(async({name},idx)=>{
  const a=new Image();a.src='assets/motion/'+name;await a.decode();textures[idx]=await pin(a);report()
 }));
}
function tile(which,time,x,y,w,h=w){
 const atlas=Tiles[which],image=textures[which];
 if(!image)return;
 const frame=(floor(time*24)%24+24)%24;
 const [left,top,width,height]=atlas.info[frame],sx=w/256,sy=h/256;
 g.drawImage(image,frame%6*atlas.w+2,floor(frame/6)*atlas.h+2,width,height,
  x+(left-128)*sx,y+(top-128)*sy,width*sx,height*sy)
}
function crest(h,t,detail){
 const r=h.r,d=h.front,b=h.span,l=h.len;
 // Coordinates in lane space. The lit leading and trailing edges bound the damaging band.
 g.save();g.translate(h.x,h.y*K);g.scale(1,K);g.rotate(h.a);
 if(h.delay>0){
  const u=clamp(1-h.delay/h.lead),v=u*u;
  const mist=g.createLinearGradient(0,-r,0,r);
  mist.addColorStop(0,'#87faff00');mist.addColorStop(.17,'#87faff52');mist.addColorStop(.5,'#166daa29');mist.addColorStop(.83,'#87faff52');mist.addColorStop(1,'#87faff00');
  g.fillStyle=mist;g.fillRect(0,-r,l,r*2);
  for(let j=0;j<32;j++){
   const x=((j*.619+u*.6)%1)*l,y=r*sin(j*73.31+t*1.7);
   line(x,y,x+26+v*61,y+sin(j)*3,'#d9fffda3',1.2);
  }
  if(v>.024)glow(12,0,209,cool,.79*v,r*1.64);
  g.restore();return
 }
 const seed=h.x*.017+h.y*.009;
 g.translate(d,0);
 // The leading band follows the collision clock. Tapered tongues of spray dissolve the wake.
 const current=t*8.8+seed;
 g.save();g.globalCompositeOperation='screen';
 glow(-61,0,172,'#1aafd9',.72,r*1.43);
 glow(2,0,76,'#66e9ff',.74,r*1.21);
 g.restore();
 const water=g.createLinearGradient(-204,0,b,0);
 for(const [pos,col] of [[0,'#06212e00'],[.34,'#07516854'],[.67,'#083963e3'],[.88,'#098cb9f0'],[1,'#a5f9ff']])water.addColorStop(pos,col);
 g.fillStyle=water;
 g.beginPath();
 const pieces=13,step=2*r/pieces;
 g.moveTo(b-16,-r);
 for(let j=1;j<=pieces;j++){
  const wave=sin(current+j*.73);
  g.lineTo(b-9+wave*6+sin(j*12.3+seed)*3,-r+step*j)
 }
 g.quadraticCurveTo(-35,r+7,-127,r-9);
 for(let j=pieces;j>=0;j--){
  const v=rand(seed+j*1.7)*128;
  g.lineTo(-133-v+sin(current+j*1.2)*21,(-r+step*j)*.93)
 }
 g.quadraticCurveTo(-85,-r+13,b-16,-r);g.closePath();g.fill();
 // A thin hot edge separates the damaging crest from harmless trails of blue mist.
 g.beginPath();g.moveTo(b,-r);
 for(let j=1;j<=pieces;j++)g.lineTo(b-2+3*sin(j*1.74+current),-r+step*j);
 g.strokeStyle='#ff6a40';g.lineWidth=3.6;g.stroke();
 g.strokeStyle='#ffeed8';g.lineWidth=1.4;g.stroke();
 tile(2,t+seed,4,9,r*3.64,r*3.2);
 const n=detail?27:11;
 for(let j=0;j<n;j++){
  const y=-r+(j+.5)*2*r/n;
  const f=sin(15.1*t+j*3.2+seed),a=1+26*f;
  if(j%3===0)glow(a,y,23,frost,.75,12);
  if(detail){
   const u=(t*2.69+rand(j+seed))%1,sp=rand(j*1.77+seed);
   const xx=b-19-(193+113*sp)*u,yy=y+sin(current+j)*11*u;
   g.save();g.globalAlpha=.93*(1-u)**1.16;
   const len=21+81*sp;
   g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx-len*.7,yy+f*12,xx-len,yy+5*sin(j));
   g.strokeStyle=j%3?'#b9faffad':'#096c98cc';g.lineWidth=j%3?1+sp*3:11;g.stroke();
   if(j%2===0)glow(xx,yy,7+sp*6,frost,.63);
   g.restore();
   const kick=(t*4.18+rand(j*.331+seed))%1,delta=sin(PI*kick);
   const xt=a+delta*(19+22*sp),yt=y+delta*9*f;
   if(j%2===0)glow(xt,yt,3+5*sp,frost,.73*delta);
   else line(xt-5,yt,xt,yt-2,'#e2ffffcc',.1+2.46*delta)
  }
 }
 g.restore()
}
function mineral(x,y,u,ice,t,detail){
 // Parabolic descent ends on the marked floor tile exactly as the damage resolves.
 const q=1-u,altitude=q*623*(.76+.24*u);
 const a=x+(ice?-.12:.35)*altitude,b=y-altitude-8;
 const col=ice?cool:'#ff5612';
 g.save();g.globalAlpha=clamp(u*5);
 glow(x,y,92,col,.13+.42*u,51);
 glow(a,b,72,col,.81,90);
 g.translate(a,b);g.rotate(ice?-.12:.34);
 const tail=g.createLinearGradient(0,-226,0,10);
 tail.addColorStop(0,col+'00');tail.addColorStop(.43,col+'75');tail.addColorStop(1,ice?frost:'#ffcb5c');
 g.save();
 g.globalCompositeOperation='lighter';
 for(let j=-2;j<=2;j++){
  const u=sin(t*14+j*21+x)*.41+.51;
  g.globalAlpha=.49+.16*u;
  g.fillStyle=tail;g.beginPath();
  g.moveTo(j*13-11,-7);
  g.quadraticCurveTo(j*8+sin(6*u)*13,-102,j*9,-107-116*u);
  g.quadraticCurveTo(j*9+cos(4*u)*19,-71,j*13+11,-16);g.fill()
 }
 g.restore();
 tile(ice?1:0,t*1.13+x*.117,0,ice?-29:-5,ice?143:99);
 glow(0,6,58,col,.38,22);
 if(detail)for(let j=0;j<11;j++){
  const d=(t*4+j*.091)%1,c=cos(j*1.672+x)*38,s=7+rand(j)*18;
  line(c,-d*142,c*.91,-d*142-s,j%2?col:white,2.3*(1-d))
 }
 g.restore()
}
function sky(h,t,detail){
 if(h.shape!=='circle'||!['ice','meteor'].includes(h.motif)||h.delay<=0)return;
 const delay=min(.66,h.total*.84,(h.lead||1)*.88);
 if(h.delay<delay)mineral(h.x,h.y*K,1-h.delay/delay,h.motif==='ice',t,detail)
}
function fracture(x,y,a,len,u,detail){
 g.save();g.translate(x,y);g.scale(1,K);g.rotate(a);
 const cut=1-u,steps=detail?24:14;
 g.globalAlpha*=clamp(1.4*cut);
 let px=0,py=0;
 for(let j=1;j<=steps;j++){
  const q=len*j/steps,v=(rand(j+a)-.5)*51;
  line(px,py,q,v,'#0e0705c2',11+cut*8);
  line(px,py,q,v,'#ff4414',4+cut*7);
  line(px,py,q,v,'#fff2ab',1.3+cut*3.1);
  if(j%2){
   let dx=q+22+rand(j-a)*65,dy=v+(v<0?-1:1)*(19+rand(3*j+a)*53);
   line(q,v,dx,dy,'#ff9237',2.6);
   if(detail)glow(q,v,97,'#ff6b18',cut*.88,66)
  }
  px=q;py=v
 }
 g.restore()
}
function detonate(x,y,r,u,ice,detail){
 const col=ice?cool:'#ff7215',cap=detail?17:8;
 const force=sin(PI*u),q=1-u;
 glow(x,y,r*1.67,col,.46*q,r*.82);
 if(u<.62){
  glow(x,y-73,r*.62,col,clamp(1-u*1.63),232);
  glow(x,y-55,32,white,clamp(1-u*1.6),199)
 }
 for(let j=0;j<cap;j++){
  const a=j*2.399+rand(x),d=(.53+rand(y+j)*.92)*r*(1-q*q);
  let px=x+cos(a)*d,py=y+sin(a)*d*K-(33+rand(x+j)*113)*force;
  const v=4+rand(y-j)*10;
  g.save();g.translate(px,py);g.rotate(a+u*4);
  polygon([0,v*.76,-v*.78,-v*.31,-v*.28,-v*1.44,v*.71,-v*.31],ice?'#507bac':'#562508',col,1.4);
  polygon([0,v*.76,-v*.28,-v*1.44,v*.71,-v*.31],ice?'#aff4ff':'#f47c12');
  if(j%3===0)glow(0,0,v*2.2,col,.69);
  g.restore()
 }
}
return {crest,sky,fracture,detonate,load,tile}
};

export { Cataclysm };
