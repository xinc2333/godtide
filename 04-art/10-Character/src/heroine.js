// Lensi, built from formulas. Each recipe draws in the local space of its joint,
// in rig centimetres, +Z forward. +X is her left side; L meshes mirror the R recipe.
import {forge,section,track,curve,lerp,clamp,ease,bump,unit,mad,ROUND,LOCK,FLAT} from './forge.js';
const {sin,cos,PI,abs,min,max,sqrt,asin}=Math,TAU=2*PI;
const ink=0x14161d,coal=0x1e222c,navy=0x232733,cloth=0x353b49,shirt=0x4d5464,ivory=0xfaf6ea,pearl=0xd9d6cd,steel=0x9fabb6,
      orange=0xff5923,ember=0xe8481a,skin=0xffd6bf,neck=0xbc7864;
const hairTop=0x80503a,hairMid=0x704433,hairLow=0x5e382c,hairDeep=0x3b2421;
const arc=(F,c,r,w,a,b,h=.3,z=0,n=6)=>{
 const poly=[];for(let i=0;i<=n;i++){const t=lerp(a,b,i/n);poly.push([cos(t)*(r+w/2),sin(t)*(r+w/2)])}
 for(let i=n;i>=0;i--){const t=lerp(a,b,i/n);poly.push([cos(t)*(r-w/2),sin(t)*(r-w/2)])}
 F.plate(c,poly,h,.06,{z,back:false})
};
const buckle=(F,w,h,c=steel)=>{F.slab(c,0,0,.18,w,h,.5,.25,.12,{back:false});F.slab(ink,0,0,.36,w*.6,h*.5,.3,.12,.06,{back:false})};
function pouch(F,S,u,y,w,h,d,c,lid=c){
 F.on(S,u,y,()=>{
  F.slab(c,0,-.2,d/2-.2,w,h,d,.5,.35,{back:false});
  F.slab(lid,0,h*.27,d*.56,w*1.05,h*.46,d*1.02,.45,.3,{back:false});
  F.box(orange,0,-h*.06,d*1.02,w*.24,h*.34,.4,.08,{back:false});F.box(steel,0,h*.02,d*1.08,w*.34,.5,.4,.1,{back:false})
 })
}
// --- head ---------------------------------------------------------------
const skull=track([
 // y, half width, front, back, widest z
 [-2.75,.6,8.3,5,6.4],[-2.35,2.05,8.9,2.4,5.8],[-1.6,3.6,9.25,-.4,4.8],[-.6,5.1,9.55,-2.9,3.6],[.6,6.4,9.85,-5,2.5],[2,7.5,10.2,-7,1.6],
 [3.6,8.45,10.5,-8.5,.9],[5.4,9.15,10.65,-9.6,.4],[7.4,9.65,10.8,-10.1,0],[10,10.1,10.5,-10.2,0],[12.4,10.1,10,-10,0],[14.6,9.75,9.4,-9.4,0],
 [16.8,8.5,8.4,-8.3,0],[18.6,6.6,6.7,-6.6,0],[19.8,4,4.2,-4.2,0],[20.3,.2,.2,-.2,0]]);
function head(u,y){
 const [w,f,b,m]=skull(y),a=u*TAU,s=sin(a),c=cos(a),e=c>0?2.5:2.1,x=Math.sign(s)*abs(s)**(2/e)*w;
 let z=c>0?m+(f-m)*c**(2/e):m-(m-b)*(-c)**(2/e);
 if(c>0){
  const q=abs(x);
  z+=.95*bump(x,.62)*bump(y-3.05,.8)+.34*bump(x,.95)*bump(y-4.6,1.5);
  z-=.42*bump(q-4.3,2.1)*bump(y-6.1,1.35);
  z+=.16*bump(q-5.9,1.7)*bump(y-3.4,1.5)+.17*bump(x,1.5)*bump(y-.95,.4)-.13*bump(x,1.3)*bump(y-.2,.45)+.2*bump(x,1.3)*bump(y+1.5,.8)
 }
 return [x,y,z]
}
const crown={y:9.4,z:-.4,rx:12.05,ry:12.5,rz:12.1};
// One lock: over the crown, down past the ear, then a tuck or a flick at the tip.
function fall(az,end,{off=0,flick=0,tuck=0,swirl=0,from=.12,lift=0}={}){
 const arcLen=(PI/2-from)*12.3,drop=crown.y-end,total=arcLen+drop;
 return t=>{
  const s=t*total,q=max(0,s-arcLen)/drop,a=az+swirl*t*t,th=s<arcLen?from+s/12.3:PI/2,tip=ease(clamp((t-.7)/.3));
  const r=sin(th)-tuck*q*q+flick*tip*tip/12;
  return [sin(a)*r*(crown.rx+off),(s<arcLen?crown.y+cos(th)*(crown.ry+off):crown.y-s+arcLen)+lift*tip*tip,crown.z+cos(a)*r*(crown.rz+off)]
 }
}
const outward=(t,p)=>unit([p[0],max(0,p[1]-crown.y)*1.05,p[2]-crown.z]);
const across=x=>1+.44*(x*.5+.5);
function lock(F,path,w,d,c,{m=12,root=.4,taper=.5,sharp=1.7,up=outward}={}){
 F.sweep(path,t=>{const k=min(1,root+1.9*t)*(t<taper?1:max(.012,1-((t-taper)/(1-taper))**sharp));return [w*k,d*(.25+.75*k)]},up,c,{m,ring:LOCK,tag:across})
}
const dice=n=>{const v=sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)};
const D=PI/180;
function hair(F){
 F.kind=1;
 F.sheet((u,v)=>{
  const a=u*TAU,c=cos(a),edge=c>.35?13.6:lerp(.6,13.6,ease(clamp((c+.15)/.5))),t=v*(PI/2+max(0,crown.y-edge)/12),k=min(PI/2,t);
  let y=crown.y+cos(k)*(crown.ry-.75)-(t-k)*12;y=max(y,edge);
  const r=min(1,sin(k))*(y<3?.96:1);return [sin(a)*r*(crown.rx-.75),y,crown.z+cos(a)*r*(crown.rz-.75)]
 },30,12,hairDeep,{closed:true,flip:true,tag:u=>1+.44*u});
 // nape and side curtain, tips turned under
 for(let i=0;i<15;i++){const a=(70+i*15.7)*D,j=dice(i);lock(F,fall(a,-4.7+1.7*j-.7*abs(cos(a)),{off:.1,tuck:.17+.07*j,flick:.4*j,swirl:.12*(j-.5)}),3,1.05,i%2?hairLow:hairDeep,{m:14,taper:.7,sharp:2.2})}
 // outer layer, tips turned out
 for(let i=0;i<12;i++){const a=(64+i*21)*D,j=dice(i+40),k=dice(i+7);lock(F,fall(a,-.9+2.6*j,{off:.95+.3*k,flick:1.5+1.5*k,lift:.6+.8*k,swirl:(a>PI?-1:1)*(.05+.16*j),tuck:.02}),3.35,1.25,[hairTop,hairMid,hairLow][i%3],{m:14,taper:.6,sharp:1.9})}
 // crown volume
 for(let i=0;i<9;i++){const a=(60+i*30)*D,j=dice(i+90);lock(F,fall(a,6.6-2.4*j,{off:1.6+.3*j,flick:.5+.7*j,swirl:.14*(j-.5)}),4.3,1.15,i%2?hairTop:hairMid,{m:12,taper:.52,sharp:1.75})}
 // locks that frame the face, longer in front
 F.mirror(s=>{
  const j=s>0?0:.4;
  lock(F,fall(64*D,-6.1-j,{off:.7,tuck:.15,flick:-.3}),2.75,1.15,hairLow,{m:15,taper:.7,sharp:2.1});
  lock(F,fall(52*D,-3.6+j,{off:1,tuck:.17,flick:.5,swirl:.07}),2.2,1.1,hairMid,{m:15,taper:.66,sharp:2});
  lock(F,fall(41*D,1.1+j,{off:1.3,flick:.9,swirl:.33,tuck:.02}),2.35,1.1,hairTop,{m:13,taper:.55,sharp:1.8});
  lock(F,fall(80*D,-.8-j,{off:1.5,flick:3,lift:1.7,swirl:.1}),2.5,1.15,hairTop,{m:14,taper:.62,sharp:1.9});
  lock(F,fall(101*D,3.4+j*2,{off:1.8,flick:3.4,lift:2,swirl:.1}),2.3,1,hairMid,{m:12,taper:.58,sharp:1.8})
 })
}
const front=(t,p)=>unit([p[0]*.62,max(0,p[1]-10)*.9+.4,p[2]]);
function bang(F){
 F.kind=1;
 const L=(pts,w,d,c,o)=>lock(F,curve(pts),w,d,c,{m:12,up:front,taper:.46,sharp:1.45,root:.5,...o});
 L([[1.1,21.9,1],[-3.4,20.2,7.2],[-6.9,15.6,10.7],[-8,10.6,10.7],[-7.9,5.7,9.3]],2.6,1.05,hairMid);
 L([[.9,22,1],[2.6,20.4,7.4],[6.4,16,10.7],[8.5,11,10.3],[9,6,8.7]],2.6,1.05,hairMid);
 L([[.8,22.1,1],[-1.8,20.6,8],[-4.7,16,11.9],[-5.6,12.2,12.4],[-5.2,9.1,11.8]],2.55,1.15,hairTop);
 L([[1,22.1,1],[2.1,20.7,8],[4.4,16.2,12],[5.8,12.3,12.1],[6.2,9,11.3]],2.5,1.1,hairTop);
 L([[.9,22.2,1],[1.1,20.9,8.3],[1.8,16.4,12.7],[2.6,12.9,13],[3.1,10,12.6]],2.1,1.05,hairMid);
 L([[.8,22.3,1.2],[0,21,8.4],[-1.5,16.4,12.9],[-1.8,12,13.4],[-1,7.9,12.7]],2.65,1.25,hairTop)
}
function curl(F){
 F.kind=1;
 F.sweep([[1.1,21.4,-.6],[-.2,24.6,.1],[-3.4,26.2,1.2],[-7,25,2.2],[-9.1,21.9,2.7]],t=>[(.75+.5*sin(t*PI))*(1-t**2.6)+.03,.42*(1-t*.8)],(t,p)=>unit([p[0]+3,p[1]-19,0]),hairTop,{m:14,ring:LOCK,tag:across});
 F.sweep([[1.6,21.2,-1.2],[2.8,23.2,-1.8],[5,23.7,-2.4],[6.7,22.4,-2.8]],t=>[(.5+.2*sin(t*PI))*(1-t**2)+.03,.3*(1-t*.8)],(t,p)=>unit([p[0]-2,p[1]-19,0]),hairMid,{m:9,ring:LOCK,tag:across})
}
function fly(F){
 F.kind=1;
 F.mirror(s=>{for(let i=0;i<2;i++){
  const j=dice(i+(s>0?3:11)),z=-4.6+i*5.6;
  F.sweep([[10.6,14,z*.8+1],[13,8.5,z],[13.7,3,z-.4],[13.9+j,-1.6,z-.8],[16+j,-4.6-j,z-1.2]],t=>[(.3+1.25*sin(PI*min(1,t*1.05)))*(1-t**3)+.02,.55*(1-t*.7)],(t,p)=>unit([p[0],0,p[2]*.5]),i%2?hairMid:hairLow,{m:10,ring:LOCK,tag:across})
 }})
}
// The straight red L: two bars, square ends, no barb. Beside it the crossed silver pins.
function pins(F){
 const L=(w,o)=>[[-w-o,-w-o],[4.6+o,-w-o],[4.6+o,w+o],[w+o,w+o],[w+o,6.5+o],[-w-o,6.5+o]];
 F.at(-7.5,11.9,12.1,-.38,-.46,.13,()=>{
  F.plate(0x4d1a1c,L(.98,.3),.9,.1,{z:-.12});
  F.plate(0xf5321a,L(.98,0),1,.22,{z:.46,edge:0xff6a45,side:0xc6200c})
 },1.08);
 F.at(7.4,12.1,12,-.16,.55,0,()=>{for(const [a,x] of [[.72,-.5],[.72,.9],[-.62,.2]])F.at(x,0,a>0?.1:.4,0,0,-a,()=>{F.box(0x5a636e,0,0,0,.62,6.1,.4,.1);F.box(0xdce4e5,0,0,.22,.34,5.9,.3,.08)})})
}
// --- torso --------------------------------------------------------------
const trunk=[[1.8,10.5,7.5,7.5,0,2.35],[5.5,10.5,7.8,7.6,0,2.35],[11,11.4,8.7,8.2,0,2.4],[17,12.6,9.5,8.9,0,2.45],[22,13.2,9.7,9.2,0,2.4],[25.6,12.6,9,8.9,-.2,2.2],[28.2,10.6,7.7,8.1,-.4,2],[30.3,8,6.4,7,-.6,2],[32,6.3,5.4,6.2,-.8,2]];
const coat=section(trunk,(p,u,y)=>{
 const f=.13*sin(y*1.25+5*sin(u*TAU))*bump(y-7,4.5)+.1*sin(u*TAU*6+y*.5)*bump(y-24,4);
 p[0]*=1+f*.05;p[2]*=1+f*.06;return p
});
const under=section(trunk.map(([y,w,f,b,z,e])=>[y,w-.7,f-.55,b-.7,z,e]));
const trunkAt=track(trunk),gapAt=track([[1.8,2.5],[10,2.9],[18,3.4],[25,4.3],[29,5.3],[32,5.6]]);
const gap=y=>{const [w,,,,e]=trunkAt(y);return asin(min(1,(gapAt(y)[0]/w))**(e/2))/TAU};
function jacket(F){
 F.kind=-1;
 F.loft(section([[27,4.1,3.6,3.4,.8],[31,3.45,3.3,3.2,.8],[34,3.25,3.2,3.1,.9],[37.6,3.3,3.3,3.2,1]]),16,[27,29.5,32,34,36,37.6],neck);
 F.kind=0;
 // pleated shirt behind the open zip
 F.sheet((s,y)=>under((s-.5)*.34,y),14,[1.8,5,9,13,17,21,25,28,30],shirt);
 for(const u of [-.052,-.026,.026,.052])F.rib(under,[[u*.86,2.4],[u*.95,14],[u*1.1,24.5]],.26,.13,0x596377,{n:8});
 F.rib(under,[[0,2.4],[0,25]],1,.16,0x2d3443,{n:8});
 for(const y of [6,11,16,21])F.on(under,0,y,()=>F.drum([[.38,0],[.38,.3,ink],[0,.36,steel]],8));
 const ys=[1.8,4,6,8,10.5,13,15.2,17.4,19.5,21.5,23.5,25.5,27,28.4,29.6,30.8,32];
 F.sheet((s,y)=>{const g=gap(y);return coat(lerp(g,1-g,s),y)},44,ys,[coal,ivory]);
 F.mirror(()=>{
  const edge=(d,ys)=>ys.map(y=>[gap(y)+d,y]);
  F.rib(coat,edge(.012,[2,8,14,20,25,28.6]),1.35,.34,ink,{n:18});
  for(let y=2.8;y<28.6;y+=.98)F.on(coat,gap(y)+.004,y,()=>F.box(pearl,0,0,.5,.95,.56,.5,.12,{back:false}));
  // yoke seam, piping and side seams
  F.rib(coat,[[gap(17.4)+.02,17.4],[.13,17.4],[.25,17.8],[.34,19.4]],.7,.26,orange,{n:18,round:true});
  F.rib(coat,[[gap(18.4)+.02,18.6],[.13,18.6],[.25,19],[.33,20.4]],.2,.12,0xb9b3a6,{n:16});
  F.panel(coat,[[.222,4],[.285,4],[.275,16.4],[.232,16.4]],.3,coal,{nu:3,nv:5,side:ink,e:.2});F.rib(coat,[[.2,3],[.19,10],[.175,16.8]],.2,.12,0xb9b3a6,{n:8});
  F.rib(coat,[[.108,18.9],[.118,24],[.13,28.2]],.2,.12,pearl,{n:8});
  // chest pocket with lid, snap and orange pull
  F.panel(coat,[[.088,7.2],[.172,7.2],[.172,14.4],[.09,14.4]],.75,pearl,{side:0x8f8a80,e:.4});
  F.panel(coat,[[.084,12.2],[.177,12.2],[.176,15.6],[.086,15.6]],1.15,ivory,{side:0x8f8a80,e:.35,nv:2});
  F.on(coat,.13,13,()=>{F.drum([[.62,0],[.62,.45,steel],[.32,.5,steel],[0,.42,ink]],10);F.box(orange,0,-2.6,-.2,2.6,.75,.5,.1,{back:false})},1.1);
  // drawstring with a steel end
  F.sweep([[5.2,30.2,7.4],[5.9,27.6,9],[6.3,23.6,10.2],[6.5,19.9,10.4]],()=>[.4,.4],[0,0,1],orange,{m:10});
  F.sweep([[6.5,20,10.4],[6.52,18.4,10.35]],()=>[.52,.52],[0,0,1],steel,{m:1,cap:true});
  // hem band and waist adjuster
  F.rib(coat,[[gap(3)+.02,3],[.14,3],[.25,3],[.37,3],[.5,3]],2.7,.42,coal,{n:22});
  F.rib(coat,[[.285,6.6],[.345,6.9],[.4,6.7]],1.15,.4,ink,{n:8});F.on(coat,.35,6.9,()=>buckle(F,1.8,1.7),.4);
  F.panel(coat,[[.2,1.9],[.225,1.9],[.225,4.2],[.2,4.2]],.75,orange,{nu:1,nv:1,e:.12});
  // shoulder tab
  F.rib(coat,[[.215,29.6],[.225,28],[.24,26.2]],2.1,.5,coal,{n:6});F.rib(coat,[[.215,29.4],[.226,27.4]],.8,.72,orange,{n:4});
  // tall collar, orange inside
  const wing=(s,t,o=0)=>{
   const a=lerp(.56,PI,s),k=cos(a),up=ease(t),fr=max(0,k),r=.45*sin(PI*t)-o;
   const base=[sin(a)*(7.7+r),lerp(30.6,27.9,fr*fr),k>0?k*(7.2+r):k*(7.1+r)-.5],top=[sin(a)*(10.9+r)+1.5*fr*fr*fr,lerp(35.2,33.2,fr),k>0?k*(8.6+r):k*(9.6+r)-.6];
   return [lerp(base[0],top[0],up),lerp(base[1],top[1],t),lerp(base[2],top[2],up)]
  };
  F.sheet((s,t)=>wing(s,t),18,5,coal);F.sheet((s,t)=>wing(s,t,.62),18,5,ember,{flip:true});
  F.sweep(t=>mad(wing(t,1),wing(t,1,.62),0).map((v,i)=>(v+wing(t,1,.62)[i])/2),()=>[.36,.42],[0,1,0],ink,{m:18,ring:ROUND});
  F.sweep(t=>wing(0,t,.31),()=>[.42,.4],[1,0,.4],ink,{m:5});
  for(let i=0;i<6;i++){const p=wing(0,(i+.6)/6.2,.3);F.at(p[0]-.1,p[1],p[2]+.35,0,.5,.45,()=>F.box(pearl,0,0,0,.72,.46,.45,.1,{back:false}))}
  F.rib((s,t)=>wing(s,t),[[.1,.2],[.5,.2],[1,.2]],.22,.12,0x4a505e,{n:12});
  // hood folded on the shoulders: dark shell, orange bowl
  const hood=(s,t)=>{
   const a=lerp(.36*PI,PI,s),q=ease(clamp((s-.06)/.75)),drop=lerp(.6,5.6,q*q),w=clamp(t/.46),v=clamp((t-.46)/.54);
   const rim=lerp(11.6,14.9,q),r=t<.46?lerp(9.5,rim,w):lerp(rim,lerp(10.9,12.1,q),v*v)+.6*q*sin(PI*v);
   const y=t<.46?lerp(32.4,31.5-.4*(1-q),w)-1.2*sin(PI*w)*(.4+.6*q):lerp(31.5-.4*(1-q),31-drop,v);
   return [sin(a)*r*(1+.06*q),y,cos(a)*r*.93-.6]
  };
  F.sheet(hood,16,[0,.12,.24,.36,.46],orange,{flip:true});F.sheet(hood,16,[.46,.54,.64,.76,.88,1],coal,{flip:true});
  F.sweep(t=>hood(t,.46),()=>[.5,.5],[0,1,0],ink,{m:18,ring:ROUND});
  F.rib(hood,[[.3,.8],[.6,.82],[.99,.84]],.5,.16,orange,{n:12});
  // shirt collar with an orange snap
  F.at(.5,29.9,7.55,-.5,.38,.1,()=>{F.plate(ivory,[[.1,-1.9],[3.1,-2.7],[4.5,-.2],[3.9,1.8],[.3,2]],.62,.16,{edge:pearl});F.at(2.9,-1.1,.38,0,0,0,()=>F.drum([[.55,0],[.55,.22,ember],[.3,.3,orange],[0,.24,ink]],10))});
  // bow
  F.sweep([[.3,27.3,9.4],[1.8,27.9,10],[3.5,27.4,9.8],[4.4,25.9,9.5]],t=>[.4+.85*sin(PI*min(1,t*.86+.05)),.3],[.1,.2,1],coal,{m:7});
 });
 F.at(0,27.4,9.75,-.2,0,0,()=>F.drum([[1.25,-.3],[1.25,.35,steel],[.98,.5,pearl],[.95,.38,ink],[.72,.38,ink],[.62,.62,orange],[.25,.75,orange],[0,.7,0xffc98a]],14));
 // back: a bold double chevron, orange over black, read from the game camera
 F.mirror(()=>{
  F.rib(coat,[[.506,12.4],[.437,16.1],[.374,19.6]],3.7,.55,orange,{n:10,side:ember});
  F.rib(coat,[[.506,7.2],[.437,10.9],[.374,14.4]],2.5,.55,ink,{n:10});
  F.rib(coat,[[.352,4.4],[.35,12],[.345,20]],.2,.12,0xb9b3a6,{n:8})
 });
 F.on(coat,.5,5.4,()=>{for(let i=0;i<5;i++)F.box(ink,-1.9+i*.95,0,0,[.5,.25,.5,.25,.5][i],1.3,.2,.04,{back:false})},.42)
}
const hips=section([[-10.4,4.6,4.6,5.2,-.2,2.1],[-8.6,8.6,6.6,7.4,-.2,2.3],[-5.4,11.6,7.8,8.5,-.2,2.45],[-1.5,12,8,8.6,-.1,2.45],[3,10.9,7.6,7.8,0,2.35],[7,10,7.2,7.2,0,2.3],[10.6,9.7,7,7,0,2.3]]);
function belt(F){
 F.loft(hips,32,[-10.4,-9.4,-8,-6,-3.5,-1,1.5,3.5,6,8.5,10.6],cloth);
 F.rib(hips,[[0,-9],[0,-4],[0,3]],.7,.16,ink,{n:8});
 F.mirror(()=>{F.rib(hips,[[.25,-7.4],[.25,-2],[.25,3]],.3,.16,ink,{n:6});F.rib(hips,[[.075,2.8],[.12,-.6],[.19,-2.4]],.34,.2,0x565e70,{n:8,round:true})});
 // webbing belt, loops, cobra buckle
 F.rib(hips,[0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[u,4.6]),2.5,.55,ink,{n:36,closed:true});
 F.rib(hips,[0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[u,4.6]),.34,.72,0x4a5b70,{n:36,closed:true});
 for(const u of [.11,.31,.42,.58,.69,.89])F.panel(hips,[[u-.012,2.7],[u+.012,2.7],[u+.012,6.5],[u-.012,6.5]],.95,cloth,{nu:1,nv:2,e:.15,side:ink});
 F.on(hips,0,4.6,()=>{F.slab(steel,0,0,.35,5,3,.8,.5,.2,{back:false});F.slab(ink,0,0,.66,2.6,1.7,.5,.3,.12,{back:false});F.box(orange,0,0,.92,1.1,.7,.3,.06,{back:false});F.mirror(()=>F.box(ink,1.9,0,.72,.3,1.7,.24,.05,{back:false}))},.5);
 // second strap slung low across the hip, with the pouches that hang from it
 F.rib(hips,[[-.02,2.4],[-.12,.9],[-.25,-.6],[-.37,-.4],[-.5,1.2]],1.5,.6,0x18202c,{n:20});F.on(hips,-.1,1.2,()=>buckle(F,2.1,2),.6);
 pouch(F,hips,-.205,-3.2,5,6,2.7,0x232e3e,0x303e52);pouch(F,hips,-.325,-2.6,4.7,5.2,2.4,0x232e3e,0x303e52);
 pouch(F,hips,.44,1.4,5.6,5.4,3,0x1d2736,0x2a3749);
 F.on(hips,.17,1.8,()=>{F.box(orange,0,-4.4,.5,1.35,8.6,.32,.08);F.box(ink,0,-7.4,.72,1.4,1.1,.2,.05);F.box(steel,0,-9,.5,1.7,.9,.55,.12);F.slab(steel,0,.2,.7,2,1.5,.6,.3,.12)})
}
function camera(F){
 F.slab(ink,0,-.3,0,7.4,5.2,3.6,.8,.4);F.slab(ivory,0,1.95,0,7,1.5,3.3,.4,.25);F.slab(coal,-.4,2.95,0,2.8,.9,2.4,.25,.2);
 F.box(orange,2.6,2.9,0,1.2,.6,1.2,.15);F.box(orange,-3.1,.2,1.75,.5,2.6,.3,.08);
 F.drum([[2.35,1.6],[2.35,2.6,coal],[2.05,2.7,steel],[2.05,3.6,ink],[1.75,3.8,pearl],[1.6,3.3,ink],[1.05,3.3,ink],[.95,3.55,0x2a6f80],[0,3.75,0x59b7c4]],16,.5,-.5);
 F.mirror(()=>F.sweep([[3.7,1.6,0],[4.1,4.2,-.6],[2.6,6.6,-2.6]],()=>[.55,.16],[1,0,0],ink,{m:6}))
}
// --- limbs --------------------------------------------------------------
const crease=(k,y0,w)=>(p,u,y)=>{const f=1+k*sin(y*1.75+2.4*sin(u*TAU)+1.1*cos(u*TAU))*bump(y-y0,w);p[0]*=f;p[2]*=f;return p};
const knee=[[1,5.05,5.35,5.1],[.86,4.35,4.6,4.4],[.5,2.6,2.8,2.6],[.1,.4,.4,.4]];
const thighCloth=section([[5.4,3.4,3.8,4,0,2],[2.6,5.7,6.5,6.8,0,2.1],[-3,6.2,6.8,7.3,-.1,2.15],[-10,6,6.7,7,0,2.15],[-18,5.4,6.1,6,0,2.1],[-26,4.65,5.2,4.8,0,2.05],[-30,4.75,5.1,4.8,0,2],...knee.map(([k,w,f,b],i)=>[-33-5.2*Math.sqrt(1-k*k),w,f,b,0,2])],crease(.02,-28,4));
function thigh(F,s){
 F.loft(thighCloth,24,[5.4,4,2,-1,-5,-9,-13,-17,-21,-24.5,-26.5,-28,-29.5,-31,-33,-34.6,-36,-37.3,-38.1],cloth);
 F.rib(thighCloth,[[.25,1],[.25,-12],[.25,-24],[.25,-33]],.95,.26,orange,{n:14,round:true});
 F.rib(thighCloth,[[.02,1],[.01,-14],[0,-27]],.2,.12,0x4a5264,{n:12});
 F.rib(thighCloth,[[-.13,-26.6],[0,-25.6],[.13,-26.6]],.24,.14,ink,{n:10});
 if(s>0){
  F.panel(thighCloth,[[.165,-20.6],[.345,-20.6],[.345,-10.4],[.165,-10.4]],1.25,0x2a303d,{side:ink,e:.45});
  F.panel(thighCloth,[[.158,-13.4],[.352,-13.4],[.352,-9.2],[.158,-9.2]],1.65,0x434b5b,{side:ink,e:.4,nv:2});
  F.on(thighCloth,.25,-13.2,()=>{F.box(orange,0,-.6,.1,1,2.2,.35,.08,{back:false});F.box(ivory,-2.6,-4.6,-.32,.4,2,.2,.04,{back:false});F.box(ivory,-1.9,-4.6,-.32,.4,2,.2,.04,{back:false});F.box(ivory,-1.2,-4.6,-.32,.4,2,.2,.04,{back:false})},1.65)
 }else{
  for(const y of [-10.5,-16.5])F.rib(thighCloth,[0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[u,y]),1.4,.45,ink,{n:28,closed:true});
  F.panel(thighCloth,[[.17,-19],[.33,-19],[.33,-8.4],[.17,-8.4]],1,0x18202c,{side:ink,e:.4});
  F.on(thighCloth,.25,-13.6,()=>{F.slab(coal,0,0,.6,3,8.6,1.8,.6,.35,{back:false});F.box(orange,0,3.1,1.5,2.2,.8,.4,.1,{back:false});F.slab(steel,0,-2.4,1.5,1.6,2.4,.4,.3,.1,{back:false})},1);
  for(const y of [-10.5,-16.5])F.on(thighCloth,.06,y,()=>buckle(F,1.7,1.9),.4)
 }
}
const shinCloth=section([...knee.map(([k,w,f,b])=>[5.2*Math.sqrt(1-k*k),w,f,b,0,2]).reverse(),[-3.4,4.5,4.8,4.75,0,2.05],[-8.6,4.95,4.6,6.3,-.2,2.1],[-12.6,4.95,4.9,6.1,-.2,2.1],[-14.6,4.4,4.6,5,-.2,2]],crease(.03,-10.5,3.4));
const shaft=section([[-12.4,4.8,4.8,5.9,-.2,2.1],[-17,4.6,4.6,5.7,-.2,2.1],[-23,3.95,4.2,4.5,-.1,2.1],[-28,3.65,4,3.95,0,2.1],[-31,3.9,4.2,4.1,0,2.1]]);
function shin(F,s){
 F.loft(shinCloth,22,[5.1,4.4,3.2,1.6,0,-2,-4,-6.5,-8.5,-10,-11.5,-13,-14.6],cloth);
 F.panel(shinCloth,[[-.12,-5.6],[.12,-5.6],[.135,2.4],[-.135,2.4]],.8,ink,{nu:6,nv:5,side:ink,e:.45});
 F.panel(shinCloth,[[-.085,-4.4],[.085,-4.4],[.1,1.4],[-.1,1.4]],1.25,ivory,{nu:4,nv:4,side:steel,e:.4});F.rib(shinCloth,[[-.05,-1.4],[.05,-1.4]],.55,1.42,orange,{n:4});
 F.rib(shinCloth,[.14,.25,.375,.5,.625,.75,.86].map(u=>[u,-1.8]),1.2,.35,ink,{n:18});
 F.rib(shinCloth,[[.25,-3],[.25,-12.4]],.95,.26,orange,{n:6,round:true});
 F.loft(shaft,22,[-31,-28,-25,-22,-19,-16,-13.6,-12.4],0x191c25);
 F.rib(shaft,[0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[u,-12.9]),1.1,.5,0x2d394b,{n:26,closed:true,round:true});
 F.panel(shaft,[[-.08,-27.4],[.08,-27.4],[.105,-15],[-.105,-15]],.6,ivory,{nu:5,nv:5,side:steel,e:.5});
 F.panel(shaft,[[-.022,-25.2],[.022,-25.2],[.03,-17],[-.03,-17]],.82,steel,{nu:2,nv:4,side:ink,e:.25});
 for(const [y,c] of [[-17.4,ink],[-24.2,ink]]){F.rib(shaft,[.1,.25,.375,.5,.625,.75,.9].map(u=>[u,y]),1.35,.5,c,{n:20});F.on(shaft,.21,y,()=>buckle(F,1.8,2),.5)}
 F.rib(shaft,[[.5,-13.6],[.5,-29]],.7,.3,0x343b4a,{n:8})
}
const upper=section([[-5.7,4.95,11.2,11.1,4,2.75],[-4.4,4.95,11,11,3.9,2.65],[-3,4.8,10,10.8,3.7,2.5],[-1.6,4.6,8,10.4,3.4,2.35],[0,4.45,5.9,9.2,2.5,2.2],[2,4.35,5.1,7.4,1.3,2.1],[4.4,4.4,4.9,5.7,.4,2.05],[6.3,4.5,5,5.2,.2,2]]);
const print=section([[-8.6,4.7,10.6,10.9,3.8,2.8],[-8.1,5.05,11.4,11.4,3.9,2.8],[-6.9,5.3,11.75,11.6,3.95,2.8],[-5.3,5.25,11.6,11.5,3.95,2.75],[-4.9,4.9,11.1,11.1,3.95,2.7]]);
function boot(F,s){
 F.loft(print,34,[-8.6,-8.1,-7.1,-6.9,-5.3,-4.9],[ink,ink,ink,ivory,pearl]);
 F.face(Array.from({length:17},(_,i)=>print(-i/17,-8.6)),0x0e131b,[0,-1,0]);
 for(let i=0;i<18;i++){const u=(i+.5)/18;F.on(print,u,-7.75,()=>F.box(coal,0,0,0,1.25,1.5,.55,.12,{back:false}))}
 F.loft(upper,28,[-5.7,-5,-4.2,-3.4,-2.6,-1.6,-.6,.5,2,3.6,5,6.3],0x1d212b);
 F.panel(upper,[[-.15,-5.1],[.15,-5.1],[.1,-2.7],[-.1,-2.7]],.32,0x343b4a,{nu:8,nv:3,side:ink,e:.3});
 F.panel(upper,[[.36,-5.1],[.64,-5.1],[.62,-1.2],[.38,-1.2]],.36,0x343b4a,{nu:6,nv:3,side:ink,e:.3});
 F.panel(upper,[[-.055,-2.3],[.055,-2.3],[.09,4.6],[-.09,4.6]],.3,ink,{nu:3,nv:6,e:.2});
 for(let i=0;i<4;i++){const y=-1.9+i*1.05,w=.052+.008*i;F.rib(upper,[[-w,y],[0,y+.32],[w,y]],.42,.62,ivory,{n:4});F.mirror(()=>F.on(upper,w,y,()=>F.drum([[.34,0],[.34,.4,steel],[0,.44,ink]],6),.2))}
 const loop=y=>[0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[u,y]);
 F.rib(upper,loop(3.2),1.9,.5,orange,{n:28,closed:true});F.on(upper,.25,3.2,()=>{F.slab(ivory,0,0,.3,2.5,2.6,.7,.35,.15,{back:false});F.slab(ink,0,0,.6,1.4,1.4,.4,.2,.1,{back:false})},.45);
 F.rib(upper,loop(5.9),.9,.5,0x2d394b,{n:24,closed:true,round:true});
 F.on(upper,.5,.8,()=>F.box(orange,0,0,.2,1.3,2.4,.5,.1,{back:false}))
}
const cap=section([[-7.2,4.95,5.1,5.1,0,2],[-4,5.05,5.3,5.3,0,2],[-1,4.9,5.2,5.2,0,2],[2,4.2,4.6,4.6,0,2],[3.9,2.9,3.3,3.3,0,2],[4.9,1.1,1.3,1.3,0,2]]);
function sleeve(F,s){
 F.loft(cap,20,[-7.2,-6,-4.4,-2.6,-.8,1,2.4,3.8,4.9],ivory);F.face(Array.from({length:10},(_,i)=>cap(i/10,4.9)),ivory,[0,1,0]);
 F.rib(cap,[0,.125,.25,.375,.5,.625,.75,.875,1].map(u=>[u,-6.7]),.8,.34,orange,{n:24,closed:true,round:true});
 F.rib(cap,[[.25,4.4],[.25,2],[.25,-1.2]],1.8,.42,coal,{n:8});F.on(cap,.25,.6,()=>buckle(F,2,1.5),.42);
 F.panel(cap,[[.17,-5.7],[.33,-5.7],[.33,-1.9],[.17,-1.9]],.5,coal,{nu:4,nv:3,side:ink,e:.2});
 F.on(cap,.25,-3.8,()=>{if(s>0){for(let i=0;i<4;i++)arc(F,orange,1.15,.36,i*PI/2+.25,(i+1)*PI/2-.25,.24,0,3);F.mirror(()=>F.box(ivory,2.1,0,0,.3,1.7,.2,.04,{back:false}))}else for(let i=0;i<3;i++)F.box(i?ivory:orange,0,.95-i*.95,0,i===2?2:3.4,.42,.24,.05,{back:false})},.55)
}
// --- loose cloth --------------------------------------------------------
const slip=(c,a,b,l,tip)=>F=>{F.sweep(t=>[0,-l*t,.12*sin(t*PI)],t=>[lerp(a,b,t),.2],[0,0,1],c,{m:4,ring:FLAT,cap:true});if(tip)F.plate(steel,[[-b,0],[0,-1.7],[b,0]],.42,.1,{y:-l})};
const skirt=(rows,trim)=>F=>{
 const f=track(rows),S=(u,y)=>{const [w,d,z]=f(y),a=(u-.5)*2;return [a*w,y,z-d*(1-a*a)]},ys=rows.map(r=>r[0]);
 F.sheet((u,y)=>S(1-u,y),8,ys,ivory);F.sheet((u,y)=>{const p=S(u,y);p[2]+=.45;return p},8,ys,orange);
 const Q=(u,y)=>S(1-u,y);F.rib(Q,[[.5,ys[0]+.4],[.5,ys.at(-1)-.4]],.2,.12,0xb9b3a6,{n:5});
 if(trim){F.rib(Q,[[.02,ys[0]+.7],[.5,ys[0]+.7],[.98,ys[0]+.7]],1.5,.3,ink,{n:8});F.rib(Q,[[.02,ys[0]+2],[.5,ys[0]+2],[.98,ys[0]+2]],.8,.3,orange,{n:8,round:true})}
 for(const u of [.02,.98])F.rib(Q,[[u,ys[0]],[u,ys.at(-1)]],.4,.25,ink,{n:5,round:true})
};
const face=F=>{
 const ys=[-2.75,-2.55,-2.2,-1.7,-1.1,-.5,0,.45,.8,1.15,1.5,1.95,2.3,2.65,3,3.35,3.75,4.2,4.8,5.4,6,6.7,7.5,8.6,10,11.6,13.2,14.8,16.4,17.8,19,19.9,20.3];
 F.sheet(head,60,ys,skin,{closed:true,us:s=>{const q=s<.5?s*2:s*2-2;return .5*(.36*q+.64*q*q*q)}});
 F.mirror(()=>F.sweep([[8.9,7.6,-.4],[10.3,6.9,-.7],[10.4,4.8,-.4],[8.7,3,.5]],t=>[.5+.95*sin(PI*min(1,t+.12)),.45],[1,0,-.35],skin,{m:7}))
};
export const heroine={
 face:[face],hair:[hair,1],bang:[bang,1],curl:[curl,1],fly:[fly,1],pins:[pins],jacket:[jacket],belt:[belt],camera:[camera],
 tie:[slip(coal,.85,1.05,4.6)],tieEnd:[slip(coal,1.05,1.25,4.9,true)],
 tail:[skirt([[-6.9,4.9,1.1,-1.3],[-3,4.7,1.2,-.7],[1.6,4.2,1.1,0]])],hem:[skirt([[-6,5.2,1.2,-1],[-3,5.1,1.2,-.4],[.4,4.9,1.1,0]],true)],
 thigh:[thigh],shin:[shin],boot:[boot],sleeve:[sleeve]
};
