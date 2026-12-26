import {MAT,sprite} from '../../../03-world/07-Environment/src/kiln.js';
/* The God Core. Its flight starts at the defeated deity and ends above the chest.
   The arc curves into open space even when the two actors share a floor pivot. */
const TideHeart=(()=>{
 const {sin,cos,PI,hypot,floor,max,min}=Math;
 let frames=null;
 const clamp=x=>min(1,max(0,x));
 function smooth(x){x=clamp(x);return x*x*(3-2*x)}
 // Twelve turns of a caged crystal, baked while the fight goes on.
 function load(){
  const cage=(S,turn)=>{
   for(const [lift,h] of [[0,-34],[0,34]])S.prism(0,0,lift,17,h,'#6fdcff',{k:MAT.ice,e:.9,taper:.04,yaw:turn});
   for(let k=0;k<2;k++){const n=30,a=turn*(k?1:-1)+k*1.6;for(let i=0;i<n;i++){const at=j=>{const u=j*2*PI/n,r=k?41:49,x=cos(u)*r,y=sin(u)*r;return [x*cos(a),x*sin(a),y]};S.bar(at(i),at(i+1.05),5,5,'#b98a45',{k:MAT.brass})}}
   for(let i=0;i<8;i++){const u=i*PI/4;S.rod([cos(u)*49,2,sin(u)*49],[cos(u)*59,2,sin(u)*59],i%2?2:3.4,'#e3d2a4',{k:MAT.brass})}
  };
  frames=Array.from({length:12},(_,i)=>sprite(S=>cage(S,i*PI/12),{x:-64,y:-64,w:128,h:128},1.75,{keyColor:[2,2.1,2.3]},{floor:0,lights:8}));
 }
 function flight(g,o,u,chest,glow,streak,ring,detail){
  const q=smooth((u-.25)/.71),lift=sin(PI*q),damp=sin(PI*u);
  const x=o.x,y=o.y,fx=chest[0],fy=chest[1];
  const low=clamp((206-hypot(x-fx,y-fy))/206),a=low*(x>0?-1:1);
  const px=x+(fx-x)*q+lift*a*159,py=y+(fy-y)*q-189*lift;
  const size=smooth((u-.143)/.238)*(1-smooth((u-.758)/.19))*(89+35*lift);
  if(u>.246&&u<.961){
   g.save();g.globalCompositeOperation='lighter';
   for(let j=1;j<=(detail?19:7);j++){
    const v=clamp(q-.0131*j),l=sin(PI*v);
    const op=clamp(1-j*.047)*lift;
    const tx=x+(fx-x)*v+l*a*159,ty=y+(fy-y)*v-189*l;
    glow(tx,ty,19,'#86ebff',op*.42,16);
    if(j%2)glow(tx+sin(j+u*42)*13,ty-8*cos(j*3.6+u*22),3,'#f9ffff',op)
   }
   g.restore()
  }
  glow(px,py,103,'#53bfea',.71*damp);glow(px,py,28,'#dffcff',.97*damp);
  if(frames&&size>.1){
   g.save();g.globalCompositeOperation='source-over';
   g.drawImage(frames[floor(u*40)%12].picture,px-size*.5,py-size*.5,size,size);g.restore();
   streak(px,py-2,size*1.38,-.046,'#89e6ff',.72,1.52)
  }
  const burst=sin(PI*clamp((u-.878)/.122));
  if(burst>0){
   glow(fx,fy,139,'#74e7ff',.91*burst);glow(fx,fy,41,'#ffffff',burst);
   streak(fx,fy,258,0,'#bbffff',burst,3.52);
   ring(fx,fy,76*burst,'#d4f2ff',1.7,27*burst)
  }
 }
 return {load,flight}
})();

export { TideHeart };
