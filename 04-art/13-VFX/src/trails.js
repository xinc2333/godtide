import { budgets,pool } from './pool.js';
import { sampleBlade } from '../../12-Rendering/src/socket-frame.js';

export function WeaponTrails({g,K,line,glow,burst}){
 const paths=pool(768),links=pool(64);
 let serial=0,swing=0;
 let launches=new WeakMap(),last=null,tip=null,blade=null;
 function reset(){paths.clear();links.clear();last=tip=blade=null;launches=new WeakMap()}
 function age(collection,dt){
  for(let index=collection.count-1;index>=0;index--){
   const item=collection.items[index];
   if((item.age+=dt)>=item.life)collection.erase(index);
  }
 }
 function update(run,player,pose,dt,events,smooth,points,frame,quality='high'){
  const weapon=run.weapon,dash=player.dashing>0,coords=points;
  const profile=budgets[quality]||budgets.high;
  paths.cap(profile.trails);links.cap(profile.links);
  age(paths,dt);age(links,dt);
  const clip=player.motion?.id??pose[0];
  const stroke=player.motion,cut=stroke?stroke.age>=stroke.contact*.32&&stroke.age<=stroke.contact+(stroke.span-stroke.contact)*.56:true;
  const cutting=!!last&&dt>0&&!weapon&&player.attack>0&&!dash&&cut;
  const changed=!last||last.weapon!==weapon||last.clip!==clip||last.motion!==player.motion||Math.hypot(last.x-player.x,last.y-player.y)>115;
  if(changed)last=null;
  if(changed||!cutting)swing++;
  const old=last?.coords||coords;
  blade={from:[coords[0],coords[1]],to:[coords[2],coords[3]],oldFrom:[old[0],old[1]],oldTo:[old[2],old[3]]};
  tip=blade.to;
  if(cutting&&last&&Math.hypot(coords[2]-old[2],coords[3]-old[3])>.02){
   const turn=last.frame?.sockets.blade?.rotation.angleTo(frame.sockets.blade.rotation)||0;
   const count=Math.min(32,Math.max(4,Math.ceil(turn*17)));
   let previous=old;
   for(let index=1;index<=count;index++){
    const section=paths.take();if(!section)break;
    section.old=previous;
    section.coords=index===count||!frame?coords:sampleBlade(last.frame,frame,index/count,section.sample??=new Float64Array(4));
    section.behind=frame?.behind;section.combo=player.combo;
    section.recovering=stroke?.id===21&&stroke.age>stroke.contact+3;
    section.serial=++serial;section.swing=swing;
    section.age=0;section.life=player.combo===3?.225:.165;
    previous=section.coords;
   }
   const sweepX=coords[2]-old[2],sweepY=coords[3]-old[3];
   if(Math.hypot(sweepX,sweepY)>14)burst(coords[2],coords[3],player.combo===3?5:3,'#ff9a3c',player.combo===3?330:240,Math.atan2(sweepY/K,sweepX),.42,true);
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
   }else if(shot.kind==='wave'&&events.some(event=>event.type==='heavy')){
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
 // One closed crescent per swing. It keeps the blade's outer arc and thins to a
 // point with age, so there are no seams between samples and nothing to read as a
 // hit area: the whole shape is gone a few frames after the edge has passed.
 const order=[],hot=[
  // Only the rim is solid: the body behind the cut has to stay visible while it reacts.
  [.6,'#c81f0a',.1],[.4,'#ff4a0c',.2],[.25,'#ff8a1f',.5],[.125,'#ffd079',.9],[.055,'#fffaf0',1]
 ];
 function reach(section,index,count){
  const life=1-section.age/section.life,lead=Math.min(1,(index+1)/count*1.7);
  return Math.max(0,life)**.82*lead*(section.recovering?.3:1);
 }
 function crescent(run,widths,depth){
  g.beginPath();g.moveTo(run[0].old[2],run[0].old[3]);
  for(const {coords} of run)g.lineTo(coords[2],coords[3]);
  for(let i=run.length-1;i>=0;i--){
   const q=run[i].coords,w=widths[i]*depth;
   g.lineTo(q[2]+(q[0]-q[2])*w,q[3]+(q[1]-q[3])*w);
  }
  // Close on the first sample's own start, or a notch opens where the arc passes behind her.
  const q=run[0].old,w=widths[0]*depth;g.lineTo(q[2]+(q[0]-q[2])*w,q[3]+(q[1]-q[3])*w);
 }
 function swings(behind,underFire){
  order.length=0;
  for(let index=0;index<paths.count;index++)order.push(paths.items[index]);
  if(!order.length)return;
  order.sort((left,right)=>left.serial-right.serial);
  const quiet=underFire?.42:1,full=paths.count>40;
  for(let from=0,to;from<order.length;from=to){
   for(to=from+1;to<order.length&&order[to].swing===order[from].swing;)to++;
   const swing=order.slice(from,to),widths=swing.map((section,i)=>reach(section,i,swing.length));
   const newest=swing[swing.length-1],heavy=newest.combo===3;
   const live=Math.max(0,1-newest.age/newest.life)**.5*quiet;
   for(let i=0;i<swing.length;){
    if(!!swing[i].behind!==behind){i++;continue}
    let end=i+1;while(end<swing.length&&!!swing[end].behind===behind)end++;
    const run=swing.slice(i,end),part=widths.slice(i,end);
    for(const [depth,color,alpha] of hot){
     g.globalCompositeOperation=depth>.3?'source-over':'lighter';
     g.globalAlpha=live*alpha*(depth>.5&&!heavy?.7:1);
     crescent(run,part,depth*(heavy?1.12:1));g.fillStyle=color;g.fill();
    }
    // Torn inner streaks give the arc direction without filling the floor.
    g.globalCompositeOperation='lighter';
    for(let streak=0;streak<(heavy?4:3);streak++){
     const depth=.24+streak*.17,start=Math.floor(run.length*(.08+streak*.13)),stop=Math.floor(run.length*(.96-streak*.09));
     if(stop-start<2)continue;
     g.beginPath();
     for(let k=start;k<stop;k++){
      const q=run[k].coords,w=Math.min(.9,depth*(.35+.65*part[k]));
      const x=q[2]+(q[0]-q[2])*w,y=q[3]+(q[1]-q[3])*w;
      k===start?g.moveTo(x,y):g.lineTo(x,y);
     }
     g.globalAlpha=live*(.5-streak*.09);g.strokeStyle=streak%2?'#fff0cf':'#ff9a3c';g.lineWidth=streak%2?1.3:2.4;g.stroke();
    }
    g.globalCompositeOperation='source-over';
    // The leading edge ends on the solved blade tip, never on an estimate of it.
    if(end===swing.length&&newest.age<.02){
     g.globalAlpha=live;line(newest.old[2],newest.old[3],newest.coords[2],newest.coords[3],'#fff8d7',heavy?4.4:3.4);
    }
    i=end;
   }
   if(!behind&&newest.age<.05){
    const q=newest.coords,flash=(1-newest.age/.05)*quiet;
    glow(q[2],q[3],heavy?84:62,'#ff8a2b',.62*flash);glow(q[2],q[3],heavy?24:17,'#fff6e0',.95*flash);
   }
  }
 }
 function draw(behind=false,underFire=false){
  g.save();g.lineCap='butt';
  swings(behind,underFire);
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
