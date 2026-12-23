/* The God Core. Its flight starts at the defeated deity and ends above the chest.
   The arc curves into open space even when the two actors share a floor pivot. */
const TideHeart=(()=>{
 const {sin,cos,PI,hypot,floor,max,min}=Math;
 let image;
 const clamp=x=>min(1,max(0,x));
 function smooth(x){x=clamp(x);return x*x*(3-2*x)}
 async function load(report){
  image=new Image();image.src='assets/motion/heart.webp';await image.decode();report()
 }
 function flight(g,o,u,chest,glow,streak,ring,detail){
  const q=smooth((u-.25)/.71),lift=sin(PI*q),damp=sin(PI*u);
  const x=o.x,y=o.y,fx=chest[0],fy=chest[1];
  const low=clamp((206-hypot(x-fx,y-fy))/206),a=low*(x>0?-1:1);
  const px=x+(fx-x)*q+lift*a*159,py=y+(fy-y)*q-189*lift;
  const size=smooth((u-.143)/.238)*(1-smooth((u-.758)/.19))*(89+35*lift);
  const f=floor(u*61)%48;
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
  if(image&&size>.1){
   g.save();g.globalCompositeOperation='source-over';
   g.drawImage(image,f%8*224,floor(f/8)*224,224,224,px-size*.5,py-size*.5,size,size);g.restore();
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
