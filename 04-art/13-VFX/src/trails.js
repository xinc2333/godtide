import { Movement } from '../../11-Animation/src/motion.js';
import { budgets,pool } from './pool.js';
import { sampleBlade } from '../../12-Rendering/src/socket-frame.js';

export function WeaponTrails({g,K,line,glow,burst}){
 const paths=pool(768),links=pool(64);
 let launches=new WeakMap(),last=null,tip=null,blade=null;
 function reset(){paths.clear();links.clear();last=tip=blade=null;launches=new WeakMap()}
 function anchor(player,pose,smooth){
  const [clip,id,next,fraction]=pose,table=Movement[clip].sockets;
  return table[id].map((value,index)=>value+(smooth?(table[next][index]-value)*fraction:0)+(index%2?player.y*K:player.x));
 }
 function age(collection,dt){
  for(let index=collection.count-1;index>=0;index--){
   const item=collection.items[index];
   if((item.age+=dt)>=item.life)collection.erase(index);
  }
 }
 function update(run,player,pose,dt,events,smooth,points,frame,quality='high'){
  const weapon=run.weapon,dash=player.dashing>0,coords=points||anchor(player,pose,smooth);
  const profile=budgets[quality]||budgets.high;
  paths.cap(profile.trails);links.cap(profile.links);
  age(paths,dt);age(links,dt);
  const clip=player.motion?.id??pose[0];
  const changed=!last||last.weapon!==weapon||last.clip!==clip||last.motion!==player.motion||Math.hypot(last.x-player.x,last.y-player.y)>115;
  if(changed)last=null;
  const old=last?.coords||coords;
  blade={from:[coords[0],coords[1]],to:[coords[2],coords[3]],oldFrom:[old[0],old[1]],oldTo:[old[2],old[3]]};
  tip=blade.to;
  const stroke=player.motion,cut=stroke?stroke.age>=stroke.contact*.32&&stroke.age<=stroke.contact+(stroke.span-stroke.contact)*.56:true;
  if(last&&dt>0&&!weapon&&player.attack>0&&!dash&&cut&&Math.hypot(coords[2]-old[2],coords[3]-old[3])>.02){
   const turn=last.frame?.sockets.blade?.rotation.angleTo(frame.sockets.blade.rotation)||0;
   const count=Math.min(32,Math.max(4,Math.ceil(turn*17)));
   let previous=old;
   for(let index=1;index<=count;index++){
    const section=paths.take();if(!section)break;
    section.old=previous;
    section.coords=index===count||!frame?coords:sampleBlade(last.frame,frame,index/count,section.sample??=new Float64Array(4));
    section.behind=frame?.behind;section.combo=player.combo;
    section.recovering=stroke?.id===21&&stroke.age>stroke.contact+3;
    section.age=0;section.life=player.combo===3?.164:.112;
    previous=section.coords;
   }
  }
  last={coords,x:player.x,y:player.y,clip,weapon,motion:player.motion,frame};
  let flashed=false;
  for(const event of events){
   if(event.type==='boltStart'){
    const ray=links.take();
    if(ray){
     ray.tip=tip;ray.angle=event.a;ray.age=0;ray.life=.078;
     ray.flare=!flashed;ray.heading=player.strike??event.a;ray.charged=player.combo===3;flashed=true;
    }
   }
   if(event.type==='slash'||event.type==='cast'||event.type==='heavy'){
    burst(tip[0],tip[1],6,['#ff671c','#a0faff','#d698ff'][weapon],154,event.a??player.a,.48);
   }
  }
  for(const shot of run.shots){
   if(launches.has(shot))continue;
   if(shot.origin){
    launches.set(shot,{x:shot.origin.x,y:shot.origin.y*K-shot.origin.lift,life:shot.life,span:.09});continue;
   }
   if(shot.hostile||shot.secondary)continue;
   if(shot.lift!=null&&shot.range===0){
    launches.set(shot,{tip,dx:tip[0]-shot.x,dy:tip[1]-(shot.y*K-shot.lift)});
   }else if(!points&&shot.kind==='bolt'||shot.kind==='wave'&&events.some(event=>event.type==='heavy')){
    launches.set(shot,{x:tip[0],y:tip[1],life:shot.life,span:.09});
   }
  }
  return coords;
 }
 function bind(shot,point){launches.set(shot,{x:point[0],y:point[1],life:shot.life,span:.14})}
 function project(shot){
  const origin=launches.get(shot);
  if(shot.lift!=null){
   if(shot.range===0&&origin?.tip)return origin.tip.slice();
   const progress=Math.min(1,(shot.range??0)/45),ease=1-progress*progress*(3-2*progress);
   return [shot.x+(origin?.dx||0)*ease,shot.y*K-shot.lift+(origin?.dy||0)*ease];
  }
  const height=shot.hostile?12:21;
  if(!origin)return [shot.x,shot.y*K-height];
  const progress=Math.min(1,(origin.life-shot.life)/origin.span),amount=1-(1-progress)**2;
  return [origin.x+(shot.x-origin.x)*amount,origin.y+(shot.y*K-height-origin.y)*amount];
 }
 function draw(behind=false,underFire=false){
  g.save();g.lineCap='butt';
  for(let index=0;index<paths.count;index++){
   const section=paths.items[index];if(!!section.behind!==behind)continue;
   const {coords,old,combo}=section,fade=(1-section.age/section.life)**1.45*(section.recovering?.16:1);
   const edge=(fraction,color,width)=>{
    line(old[0]+(old[2]-old[0])*fraction,old[1]+(old[3]-old[1])*fraction,
      coords[0]+(coords[2]-coords[0])*fraction,coords[1]+(coords[3]-coords[1])*fraction,color,width);
   };
   g.globalAlpha=fade*(underFire?.22:.48);g.fillStyle='#fe480b';g.beginPath();g.moveTo(old[0],old[1]);
   g.lineTo(old[2],old[3]);g.lineTo(coords[2],coords[3]);g.lineTo(coords[0],coords[1]);g.fill();
   g.globalAlpha=fade*(underFire?.36:.56);edge(.78,'#ff5e0b',combo===3?26:19);
   g.globalAlpha=fade;edge(.935,'#ff640e',combo===3?19:13);edge(.89,'#ffc258',4);
   edge(.965,'#ffba43',6);
   if(combo===2)edge(.62,'#ffeabc',3);
   if(combo===3){edge(.4,'#ff661a',4);edge(.56,'#fff7df',2)}
   line(old[2],old[3],coords[2],coords[3],'#fff8d7',4.2);
  }
  if(!behind)for(let index=0;index<links.count;index++){
   const ray=links.items[index],amount=ray.age/ray.life,fade=(1-amount)**1.5;
   const reach=29+21*amount,plasma=ray.charged?'#ffb62b':'#22eaff';
   g.globalAlpha=fade;
   const [left,top]=ray.tip;
   line(left,top,left+reach*Math.cos(ray.angle),top+reach*Math.sin(ray.angle)*K,plasma,1.5);
   if(!ray.flare)continue;
   g.save();g.translate(left,top);g.rotate(Math.atan2(Math.sin(ray.heading)*K,Math.cos(ray.heading)));
   glow(9,0,24,plasma,.74,10);
   g.beginPath();g.moveTo(0,0);g.lineTo(8,-4*fade);g.lineTo(reach+7,0);g.lineTo(8,4*fade);
   g.fillStyle=plasma;g.fill();
   line(0,0,reach,0,'#ffffff',2.5*fade);
   const vent=8+12*amount,spread=6+10*amount;
   g.beginPath();g.moveTo(vent,-spread);g.quadraticCurveTo(vent+8,0,vent,spread);
   g.quadraticCurveTo(vent-8,0,vent,-spread);g.strokeStyle='#fff7db';g.lineWidth=1.4;g.stroke();
   for(const side of [-1,1]){
    line(3,side*2,-3,side*spread*1.55,plasma,1.7*fade);
    line(11,side*4,23+amount*9,side*spread*1.35,'#fff5ca',1.2*fade);
   }
   g.restore();
  }
  g.restore();
 }
 return {update,project,draw,reset,bind,muzzle:()=>tip,segment:()=>blade,paths,links};
}
