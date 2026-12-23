import { Tides } from '../../../02-gameplay/05-Progression/src/tides.js';
import {bounds} from './pool-geometry.js';
import {basinSurface} from './basin-materials.js';
const City=({g,K,shadow,glow,streak,line,dot,clamp})=>{
 const {sin,cos,PI,floor:trunc,max,min,abs,pow}=Math,tau=PI*2;
 const sheets={},embers=[],scars=[],wisps=[];
 const seed=n=>{let v=sin(n*145.314+81)*32003.72;return v-trunc(v)};
 const sun='#ffb255',hot='#ff6818',milk='#fff3cf',cold='#77eaff';
 const shades=['#ffc878','#6edcff','#ff7728','#c7efff','#ffa357'];
 function emit(e,t){
  if(!Number.isFinite(e.x)||!Number.isFinite(e.y))return;
  const {type:k,x}=e,y=e.y*K;
  const big=['ult','rupture','gateFinish'].includes(k);
  const small=['heavy','skill','crumple','counter','perfect','alloy','shatter','fury','elite'].includes(k);
  if(big||small||k==='footfall'||k==='glass'){
   const n=big?31:small?15:4;
   for(let j=0;j<n&&embers.length<174;j++){
    const a=seed(x+17*j)*tau,v=(.4+seed(j+77))*(big?225:small?162:55);
    embers.push({x,y,dx:v*cos(a),dy:v*sin(a)*K,z:k==='crumple'?56:4,dz:(42+seed(j+3)*245)*(big?1.36:small?.97:.33),size:(.37+seed(j+22))*(big?6:small?3.2:1.4),ang:a,spin:(seed(j+66)-.5)*20,c:e.color||sun,age:0})
   }
  }
  if(big||k==='heavy'||k==='alloy'||k==='crumple'||k==='counter'){
   scars.push({x,y,v:t,s:big?161:78,c:e.color||sun,dir:e.a||0});if(scars.length>20)scars.shift();
  }
  if(['perfect','tidecall','alloy','mend','counter','undertow','glass'].includes(k)){
   wisps.push({x,y,v:t,c:e.color||cold,k});if(wisps.length>14)wisps.shift()
  }
 }
 function residue(t){
  for(let i=scars.length-1;i>=0;i--){
   const o=scars[i],u=(t-o.v)/3.83;if(u>=1){scars.splice(i,1);continue}
   g.save();g.translate(o.x,o.y);g.scale(1,K);g.rotate(o.dir);g.globalAlpha=.59*(1-u)**2;
   g.drawImage(dot('#120b0c'),-o.s,-o.s,2*o.s,2*o.s);
   for(let j=0;j<10;j++){
    g.rotate(2.38);let x=0,y=0;
    for(let k=1;k<=4;k++){
     const d=(.14+.18*seed(j+o.x))*k*o.s*min(1,u*49),h=(seed(j*4+k)-.5)*.144*o.s;
     line(x,y,d,h,'#0c0c0e',5-k);line(x,y+1,d,h+1,u<.12?o.c:'#937a58',1);x=d;y=h
    }
   }g.restore()
  }
 }
 function floor(r,t,dt,events,X,Y,rich){
  for(const e of events)emit(e,t);
  const state=r.levelState;
  if(state?.id&&state.id!=='B4'){
   const {x:w,y:h}=bounds(state);
   g.save();g.scale(1,K);
   if(state.pool===2){
    basinSurface(g,w,h,t,rich);
   }else if(state.id==='A4'||state.id==='A1'||state.id==='A6'){
    const top=state.id==='A4'?-139:-h;
    g.beginPath();g.rect(-w,top,2*w,h-top);g.clip();
    basinSurface(g,w,h,t,rich,false);
   }
   g.restore()
  }
  residue(t);
  if(rich&&state?.pool!==2){
   // Broken reflections at the foot of the upstream lamps.
   g.save();g.globalCompositeOperation='screen';
   for(let i=0;i<56;i++){
    const side=i%2?1:-1,x=side*(288+seed(i)*543),y=744*seed(i+448)-350;
    const v=sin(t*1.6+x*.018+y*.13)+sin(x*.04-.8*t);
    if(v<.3)continue;
    g.globalAlpha=.085*v;g.drawImage(dot(r.zone===0?sun:cold),x-71+sin(t+i)*14,y,142,4+v*1.3)
   }g.restore()
  }
 }
 function air(r,t,dt,rich){
  const p=r.p;
  g.save();
  for(let i=embers.length-1;i>=0;i--){
   const e=embers[i];e.age+=dt;e.x+=e.dx*dt;e.y+=e.dy*dt;e.dz-=651*dt;e.z+=e.dz*dt;
   if(e.z<0){e.dz*=-.37;e.z=0;e.dx*=.54;e.dy*=.54;e.spin*=.58}
   if(e.age>1.17){embers.splice(i,1);continue}
   const a=1-clamp((e.age-.38)/.79),x=e.x,y=e.y-e.z,s=e.size;
   if(rich&&s>2)shadow(x,e.y,s*1.7);
   g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(e.ang+e.age*e.spin);
   g.beginPath();g.moveTo(s*2.13,0);g.lineTo(-s,-s*.74);g.lineTo(-s*.47,s*.71);g.closePath();g.fillStyle=e.age<.21?e.c:'#362c26';g.fill();line(-s,-s*.74,s*2.13,0,e.c,.9);g.restore()
  }
  for(let i=wisps.length-1;i>=0;i--){
   const o=wisps[i],u=(t-o.v)/.69;if(u>=1){wisps.splice(i,1);continue}
   for(let j=0;j<7;j++){
    const a=j*tau/7+u*4,d=(o.k==='mend'?42:98)*(1-u*.79),x=o.x+d*cos(a),y=o.y+d*K*sin(a)-122*u;
    glow(x,y,9,o.c,.85*sin(u*PI),30);streak(x,y,19,a+.4,o.c,.73*sin(u*PI),1)
   }
  }
  if(Tides.rank(r)){
   const pt=Tides.companion(r),a=r.tide.petPhase,y=pt.y*K-79+sin(3*a)*8;
   const c=[cold,sun,'#a992ff'][r.weapon];shadow(pt.x,pt.y*K,21);
   glow(pt.x,y,31,c,.52,28);g.globalAlpha=1;
   if(rich)for(let i=0;i<14;i++){const phase=a-i*.034;glow(p.x+94*cos(phase),p.y*K+68*K*sin(phase)-79+sin(3*phase)*8,7,c,(1-i/14)*.34)}
  }
  if(r.tide.counter>0)glow(p.x,p.y*K-62,56,cold,.45,114);
  if(rich){
   const s=shades[r.zone];
   for(let i=0;i<26;i++){
    const x=((seed(i+175)*2410+t*(36+seed(i)*26))%2410)-1205,y=sin(i*42.7+t*.48)*132+(i%2?410:-480);
    glow(x,y,5+seed(i)*11,s,.12+.084*sin(i+t*1.38));
   }
  }
  g.restore()
 }
 function clear(){embers.length=wisps.length=scars.length=0}
 return {air,floor,clear}
};

export { City };
