const Ground=(()=>{
'use strict';
const {min,max,sin,cos,abs,PI}=Math,clamp=x=>max(0,min(x,1));
let wakes=[],lastStep=-1;
function ripple(g,p,region,t,dt,K){
 if(!(region===1||region===0)||!dt)return;
 if((p.moving||p.dashing>0)&&t-lastStep>(p.dashing>0?.042:.21)){
  const a=p.stride??p.a,s=wakes.length%2===0?9:-9;
  wakes.push({x:p.x+sin(a)*s,y:(p.y-cos(a)*s)*K,v:t,dash:p.dashing>0});lastStep=t
 }
 g.save();g.lineWidth=1.15;
 for(let i=wakes.length-1;i>=0;i--){
  const o=wakes[i],f=(t-o.v)/.61;
  if(f>=1){wakes.splice(i,1);continue}
  const r=7+f*(o.dash?58:36);
  g.globalAlpha=(1-f)**1.7*(o.dash?.62:.33);
  g.strokeStyle='#caf0ff';
  g.beginPath();g.ellipse(o.x,o.y,r,r*.46,0,.23,PI*.95);g.stroke();
  g.strokeStyle='#081821';g.beginPath();g.ellipse(o.x,o.y,r+1.55,r*.46+1.5,0,.09,PI*1.49);g.stroke()
 }
 g.restore()
}
function reset(){wakes.length=0;lastStep=-1}
return {ripple,reset}
})();

export { Ground };
