const {sin,cos,min,max}=Math;
const clamp=(x,l=0,h=1)=>min(h,max(l,x));
function trackCamera({run,p,dt,opt,W,H,K,focus,hurt,pressure,shake,environment,fallen,finale,t,pushX,pushY,X,Y,z,duel}) {
 let camX,camY;
 const giant=run.sluice&&run.enemies.find(o=>o.crown);
 duel+=((giant?1:0)-duel)*(1-Math.exp(-dt*(giant?6.4:3.4)));
 const zoomBase=run.room===1?802+164*duel:802;
 const dz=1520+min(132,run.enemies.length*4);
 z=max(W/2160,H/1190,min(W/1200,H/zoomBase,W/dz*(1+focus*.083)));
 const [mapW,mapH,anchor]=environment.size;
 let wide=clamp(1-run.elapsed/2.9);
 wide=wide*wide*(3-2*wide);
 const ending=run.status==='dead'||run.status==='win';
 const ease=1-(run.status==='win'?clamp(finale/2.62):clamp(1-hurt/.7));
 const finishZoom=ending?(run.status==='dead'?.13*(1-ease):.155*ease*ease*(3-2*ease)):0;
 z=(z*(1-wide)+max(W/(mapW-16),H/(mapH-16))*wide)*(1+finishZoom);
 if(opt.shake&&!run.practice)z*=1+.038*pressure**2;
 const followX=clamp(1-W/z/2480,.23,.73);
 let dx=p.x*followX+cos(p.a)*22,dy=p.y*K*.35-69+sin(p.a)*12;
 if(ending){
  let o=fallen.find(o=>o.boss),u=finale>0?clamp(finale/2.62):0;
  dx=p.x*(1-u)+(o?.x||0)*u;dy=(p.y*(1-u)+(o?.y||0)*u)*K-91
 }
 dx*=1-wide;dy=dy*(1-wide)+mapH*(.5-anchor)*wide;
 if(!ending){dx+=(p.vx||0)*.115+(p.dashing>0?cos(p.dashAngle)*61:0);dy+=((p.vy||0)*.115+(p.dashing>0?sin(p.dashAngle)*61:0))*K}
 if(giant){
  // Keep the wing tips under the status band and the hero's feet clear of the hotbar.
  const h=H/z,w=W/z,roof=giant.y*K-516,heel=p.y*K+48;
  const hi=roof+h*.377,lo=heel-h*.388;
  const sight=dy*.74+(giant.y*K-178)*.26;
  const span=giant.x-p.x;
  const focusX=dx*.81+giant.x*.19;
  const left=max(p.x+90,giant.x+259)-w*.49,right=min(p.x-90,giant.x-259)+w*.49;
  dx+=duel*((left>right?p.x+span*.37:clamp(focusX,left,right))-dx);
  dy+=duel*((lo>hi?lo:clamp(sight,lo,hi))-dy)
 }
 let follow=wide>.97?1:1-Math.exp(-(p.dashing>0?13.4:7.4)*dt);

 if(run.practice){dx=p.x*.074+(p.vx||0)*.023;dy=-16+p.y*.052}
 if(run.levelState?.id==='A7'&&run.levelState.transition){
  const phase=1-run.levelState.transition/72;
  dx*=1-phase;dy+=326*phase*phase;
 }
 X+=(dx-X)*follow;Y+=(dy-Y)*(giant&&dy<Y?max(follow,1-Math.exp(-11.8*dt)):follow);
 const limit=(v,h,w)=>clamp(v,-max(0,h-w/2),max(0,h-w/2));
 if(!run.practice){
  X=limit(X,mapW/2-7,W/z);
  Y=clamp(Y,-anchor*mapH-(environment.headroom||0)*duel+H/z/2+7,(1-anchor)*mapH-H/z/2-7);
 }
 if(run.practice){
  z=min(W/1848,H/1038);
  X=limit(X,mapW/2-7,W/z);Y=limit(Y,mapH/2-26,H/z);
 }
 // Squared, bounded trauma lets a heavy hit read through a volley without accumulating drift.
 const trauma=clamp(max(pressure,shake*.117));
 let j=opt.shake?6.2*trauma*trauma:0;
 camX=X+j*(.64*sin(88*t)+.32*cos(149*t));camY=Y+j*(.57*cos(71*t)+.27*sin(115*t));
 if(opt.shake){camX+=pushX;camY+=pushY}
 return {X,Y,z,duel,camX,camY};
}
function screenToWorld(x,y,{camX,camY,z,W,H,K}){return {ax:camX+((x/innerWidth-.5)*W)/z,ay:(camY+((y/innerHeight-.5)*H)/z)/K}}
function worldToScreen(x,y,{camX,camY,z,W,H,K}){return {x:(.5+(x-camX)*z/(W||1))*innerWidth,y:(.5+(y*K-camY)*z/(H||1))*innerHeight}}

export { trackCamera, screenToWorld, worldToScreen };
