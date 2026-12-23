// World-space materials. These never read the simulation random stream or the screen.
// Low quality keeps the same dimensions in world coordinates, at half texel density.
const {sin,cos,PI,floor,min,max}=Math, tau=PI*2;
const palette={shadow:'#04111d',steel:'#526e7b',edge:'#adc6c9',white:'#e0f2ef',orange:'#ff842f'};
const {shadow,steel,edge,white,orange}=palette;
function noise(index){
 const n=sin((index+.517)*127.1)*43758.5453;
 return n-floor(n);
}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function path(c,fill,...points){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();c.fillStyle=fill;c.fill();
}
function stripe(c,color,width,...points){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function disc(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function fade(c,x,y,X,Y,stops){
 const grad=c.createLinearGradient(x,y,X,Y);
 for(const [p,color] of stops)grad.addColorStop(p,color);
 return grad
}
function bolt(c,x,y,r){
 disc(c,x,y+1,r+1,shadow);disc(c,x,y,r,steel);
 stripe(c,edge,1.4,x-r*.76,y,x,y-r*.85,x+r*.58,y-r*.5);
 rect(c,x-r*.5,y-.6,r,1.5,shadow);
}

// Fixed floor below the water. The circulation pipes run under the closer ribs.
function grate(c){
 rect(c,0,0,768,512,'#0b202d');
 for(let y=0;y<512;y+=128){
  rect(c,0,y+29,768,62,'#061825');
  rect(c,0,y+40,768,19,'#103242');
  rect(c,0,y+43,768,3,'#194656');
  rect(c,0,y+62,768,22,'#0e2b3a');
  for(let x=38;x<768;x+=192)rect(c,x,y+36,12,52,'#091d2c');
 }
 for(let x=0;x<768;x+=192)for(let y=0;y<512;y+=128){
  c.save();c.translate(x,y);
  const n=x+y*37;
  const a=noise(n+5)>.48;
  // Deep diagonal beams, partially visible between the punched metal slats.
  stripe(c,'#143341',18,0,a?0:128,192,a?128:0);
  stripe(c,'#1e4251',2,0,a?0:128,192,a?128:0);
  const solid=noise(n)<.36;
  if(solid){
   rect(c,0,0,192,128,'#193848');
   path(c,'#173543',2,116,159,2,190,2,190,124,2,124);
   for(let i=0;i<4;i++){
    const u=20+10*i;stripe(c,'#0e2633',4,u,102,u+13,88);
   }
   rect(c,147,23,22,2,'#2e5362');
  }else{
   for(let u=12;u<192;u+=16){
    rect(c,u,0,6,128,'#102735');
    rect(c,u,0,4,128,'#1c3b4a');
    rect(c,u,0,1.8,128,'#2a4c59');
   }
   for(let v=26;v<128;v+=32){
    rect(c,0,v,192,4,'#091f2d');rect(c,0,v,192,1.6,'#224456');
   }
  }
  rect(c,0,0,10,128,'#0b202d');rect(c,0,0,7,128,'#244253');
  rect(c,0,0,192,10,'#0e2737');rect(c,0,0,192,6,'#26495b');
  rect(c,0,1,155,1.6,'#375665');rect(c,1,0,1.8,94,'#345864');
  rect(c,2,2,3,3,'#081f2e');rect(c,16,1,43,3,noise(n+21)<.24?'#906645':'#385364');
  c.restore();
 }
 for(let i=0;i<74;i++)rect(c,noise(41*i)*747,noise(117*i)*510,2+noise(i)*20,1.3,'#98e6f11b');
}

// A distorted periodic network makes a continuous, non-rectilinear light pattern.
// Adjacent copies share both the displaced vertices and the curvature of each link.
function caustics(c){
 const count=8,pitch=512/count;
 function node(i,j){
  const id=(i+16)%count+count*((j+16)%count);
  return [(i+.43*(j&1)+.54*(noise(id+81)-.5))*pitch,(j+.62*(noise(id+281)-.5))*pitch,id];
 }
 c.lineCap='round';
 for(let j=-2;j<=count+1;j++)for(let i=-2;i<=count+1;i++){
  const [x,y,k]=node(i,j);
  for(let side=0;side<2;side++){
   const [u,v]=node(i+1-side,j+side),f=noise(k+side*103+498);
   const a=(x+u)/2+30*(noise(k+79+side*20)-.5);
   const b=(y+v)/2+36*(noise(k+28+side*83)-.5);
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);
   c.globalAlpha=.18+.82*f*f;
   for(const [width,color] of [[13,'#3cbfe426'],[5.5,'#46e9f451'],[1.2+1.7*f,'#82fbffe6']]){
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
   }
   if(f>.64)disc(c,x,y,2.2+f,'#cdfdffbd');
  }
 }
 c.globalAlpha=1;
 for(let i=0;i<76;i++){
  const x=6+noise(i+271)*469,y=5+noise(17*i)*496,w=6+noise(i+7)*24;
  path(c,'#aaefffab',x,y,x+w*.73,y-2,x+w,y,x+w*.48,y+1);
 }
}

function waterline(c){
 rect(c,0,0,512,96,fade(c,0,0,0,96,[[0,'#020811f2'],[.2,'#031321bd'],[.7,'#07334844'],[1,'#082a4000']]));
 for(let j=0;j<44;j++){
  const x=1+noise(j+12)*485,y=9+noise(j+313)**2*60,w=min(510-x,noise(j+172)*93+2);
  path(c,j%4?'#67d8ea3c':'#b5faff77',x,y,x+w*.57,y-1.8,x+w,y+.6,x+w*.34,y+1.5);
 }
 for(let i=0;i<8;i++){
  const x=64*i;
  rect(c,x,0,64,7,shadow);rect(c,x+3,3,55,4,'#496570');
  rect(c,x+7,5,26,2,'#8cc1c2');rect(c,x+3,7,55,3,'#061e2b');
 }
}
function bridge(c){
 // Large forged plates. Two contrasting planes read at half density; the
 // worn brass shoulder stops short of the signal rail drawn by bridgeRails.
 rect(c,0,0,384,192,'#0c141d');
 for(let i=0;i<3;i++){
  const x=i*128;
  c.save();c.translate(x,0);
  path(c,'#28333e',2,22,14,12,126,12,126,162,113,179,2,179);
  path(c,'#365157',4,31,16,19,123,19,123,157,108,171,4,171);
  path(c,'#4a6763',4,31,18,19,123,19,123,51,4,122);
  path(c,'#1e3840',11,171,123,118,123,155,107,171);
  stripe(c,'#839184',3,5,112,5,30,17,19,86,19);
  stripe(c,'#111c2b',4,123,65,123,155,108,172,44,172);
  for(const y of [0,192]){
   c.save();c.translate(0,y);if(y)c.scale(1,-1);
   path(c,'#51312a',14,12,124,12,124,28,93,28,81,35,3,35,3,24);
   path(c,'#996039',14,13,124,13,112,21,36,21,27,28,6,28);
   stripe(c,'#cc995b',2.6,10,23,16,16,82,16);
   rect(c,43,22,52,6,'#221925');bolt(c,112,21,5.2);
   c.restore();
  }
  for(let k=0;k<3;k++){
   const u=33+22*k;
   path(c,'#182a32',u,111,u+17,68,u+30,68,u+15,111);
   stripe(c,'#54716a',2,u,113,u+16,113,u+31,71);
  }
  for(let k=0;k<9;k++){
   const u=11+noise(i*37+k)*79,v=41+noise(60+i*15+k)*106;
   path(c,k%3?'#07151b60':'#b5cb9d55',u,v,u+18,v-8,u+5,v);
  }
  c.restore();
 }
}
function housing(c){
 c.translate(128,128);
 disc(c,0,10,120,'#020b17b8');disc(c,0,1,117,shadow);disc(c,0,0,112,'#445866');
 disc(c,0,-3,106,'#172b3b');
 for(let i=0;i<12;i++){
  c.save();c.rotate(i*tau/12);
  path(c,i%3?'#607785':'#82959b',-25,-108,25,-108,18,-81,-18,-81);
  stripe(c,edge,2,-23,-107,23,-107);bolt(c,0,-95,6.2);
  c.restore()
 }
 disc(c,0,0,79,shadow);disc(c,0,0,72,'#2d4552');disc(c,0,0,66,'#0e2030');
}
function electrode(c){
 c.translate(96,96);
 disc(c,0,12,80,'#030d17bb');
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  path(c,shadow,0,-69,58,-69,78,-47,78,50,56,73,0,73);
  path(c,'#43637c',0,-65,55,-65,72,-45,72,45,52,66,0,66);
  rect(c,48,-50,17,100,'#162d3d');rect(c,51,-49,6,87,'#b66739');
  rect(c,53,-49,2,83,'#ecac72');
  for(const y of [-45,45])bolt(c,39,y,6);
  c.restore()
 }
 disc(c,0,0,53,shadow);disc(c,0,-4,48,'#82969e');disc(c,0,-7,42,'#162b42');
 for(let i=0;i<3;i++){
  const y=5-i*13;
  disc(c,0,y,34,shadow);disc(c,0,y-4,31,'#7b8fad');disc(c,0,y-7,27,'#c3d8e5');
  disc(c,0,y-10,22,'#213448');
 }
 disc(c,0,-31,20,shadow);disc(c,0,-33,15,'#d37b45');disc(c,0,-35,10,white);
}
function foam(c){
 // The last column is the leading face. The rest is whitewater trailing the crest.
 rect(c,0,0,256,1024,fade(c,0,0,256,0,[[0,'#14466400'],[.32,'#0b436866'],[.65,'#0a3040cc'],[.86,'#238ca2ed'],[1,'#82eaf3']]));
 for(let j=-1;j<17;j++){
  const y=j*64,k=(j+16)%16;
  for(let s=0;s<4;s++){
   const reach=41+noise(k*9+s)*94,top=y+s*15;
   const start=247-s*17;
   path(c,['#dafcfb','#76e8f2','#40afc7','#55c3e17a'][s],start,top-43,start-9,top-11,start-reach*.54,top-19,start-reach*.34,top-5,start-reach,top+4,start-reach*.53,top+9,start-24,top+5,start,top+43);
  }
 }
 for(let k=0;k<710;k++){
  const x=252-247*noise(23*k+8)**2.25,y=noise(71*k)*1024,w=1.4+18*noise(51*k)**3;
  path(c,k%4?'#c1f7ff9c':'#e0ffffea',x,y,x-w,y+1,x-3*w,y-2.7,x-.6*w,y-2.2);
 }
 for(let k=0;k<128;k++){
  const y=k*8;
  path(c,white,256,y-14,250,y,225-noise(k)*27,y+4,251,y+6,256,y+20);
 }
}
const definitions={
 submergedGrate:[768,512,grate],causticTile:[512,512,caustics],wetRim:[512,96,waterline],
 bridgePlate:[384,192,bridge],electrode:[192,192,electrode],crestFoam:[256,1024,foam],
 pressureHousing:[256,256,housing]
};
const banks=[new Map(),new Map()];
export function basinMaterial(key,quality=true){
 const bank=banks[quality?1:0];
 if(!bank.has(key)){
  const [w,h,draw]=definitions[key],density=quality?1:.5;
  const tile=document.createElement('canvas');tile.width=w*density;tile.height=h*density;
  const c=tile.getContext('2d');c.scale(density,density);draw(c);
  bank.set(key,tile);
 }
 return bank.get(key)
}
const patterns=new WeakMap();
function cover(c,key,width,height,quality,scaleX,scaleY,dx=0,dy=0){
 const tile=basinMaterial(key,quality),ratio=quality?1:2;
 let tiles=patterns.get(c);if(!tiles){tiles=new Map();patterns.set(c,tiles)}
 if(!tiles.has(tile))tiles.set(tile,c.createPattern(tile,'repeat'));
 c.save();c.translate(dx,dy);c.scale(scaleX*ratio,scaleY*ratio);
 c.fillStyle=tiles.get(tile);
 c.fillRect((-width-dx)/(scaleX*ratio),(-height-dy)/(scaleY*ratio),2*width/(scaleX*ratio),2*height/(scaleY*ratio));
 c.restore();
}
export function basinSurface(c,w,h,t,quality,deep=true){
 c.save();
 if(deep)cover(c,'submergedGrate',w,h,quality,1,1);
 // The pattern follows the world, so camera movement never makes the floor skate.
 c.globalAlpha*=deep?.34:.12;
 cover(c,'causticTile',w,h,quality,1.53,1.06,18*sin(t*.5),t*15%(512*1.06));
 if(quality){
  c.globalAlpha*=.52;
  cover(c,'causticTile',w,h,quality,1.17,.72,t*9%(512*1.17),-12*cos(t*.41));
 }
 c.restore();
}
export function rimWash(c,halfLength,quality){
 const im=basinMaterial('wetRim',quality);
 c.save();c.beginPath();c.rect(-halfLength,0,halfLength*2,96);c.clip();
 for(let x=-halfLength;x<halfLength;x+=512)c.drawImage(im,x,0,512,96);
 c.restore();
}
