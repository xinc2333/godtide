import { Lockworks } from './lockworks.js';
import { poolVisual } from './pool-visual.js';
import { Insulation, bounds, wetSection } from '../../07-Environment/src/pool-geometry.js';
import { basinMaterial, basinSurface, rimWash } from '../../07-Environment/src/basin-materials.js';

// Floor machinery and the broken overhead cable are drawn at their actual collision coordinates.
function LockVisual({g,K,glow,ring,line,polygon,clamp,streak}){
 const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
 const {x,radius:r,half,latch,travel,cooldown,windowEnd}=Lockworks;
 const machinery=poolVisual({g,K,line,polygon,ring,glow});
 function plate(side,works,time,ready){
  const pressed=works.contact===side,receive=works.side===-side&&works.age>=latch+travel&&!works.claimed&&works.age<windowEnd;
  const open=ready&&!pressed,hue=receive?'#7effc2':pressed?'#56fff0':open?'#ffca62':'#668599';
  const lift=pressed?2:17,ink='#06131f';
  g.save();g.translate(x*side,0);g.scale(-side,K);
  for(const depth of [12,0]){
   g.beginPath();g.arc(0,depth,r,0,TAU);g.fillStyle=depth?'#142332':'#455769';g.fill();ring(0,depth,r,ink,4);
  }
  ring(0,0,r-3,'#acbdc7',2,r-3,PI,TAU);ring(0,0,r-14,ink,13);
  for(let bolt=0;bolt<12;bolt++){
   const angle=bolt*PI/6;
   g.fillStyle=ink;g.fillRect((r-7)*cos(angle)-4,(r-7)*sin(angle)-4,8,8);
   g.fillStyle='#b9ccda';g.fillRect((r-7)*cos(angle)-2,(r-7)*sin(angle)-3,4,4);
  }
  for(const end of [-1,1])for(const corner of [-1,1]){
   const left=end*42,top=corner*40;
   line(left,top+7,left,top-lift-4,ink,16);line(left,top+5,left,top-lift,'#c4dce6',8);
   line(left-7,top+4,left+7,top+4,hue,6);
  }
  const face=[-53,-23,-24,-53,24,-53,53,-23,53,23,24,53,-24,53,-53,23];
  polygon(face,'#683b20',ink,5);g.translate(0,-lift);
  polygon(face,open?'#995725':'#244555',ink,8);polygon(face,null,hue,5);
  g.save();g.clip();for(let start=-93;start<100;start+=14)line(start,-54,start+52,54,'#07162574',6);g.restore();
  if(receive){
   polygon([-29,-24,0,-36,29,-24,25,9,16,22,0,35,-16,22,-25,9],ink,hue,5);
   polygon([-18,-16,0,-23,18,-16,14,7,0,21,-14,7],hue);
   glow(0,0,109,hue,.45+.14*sin(time*6));
   for(let index=0;index<7;index++){
    const rise=(time*.9+index*.27)%1,left=sin(index*7)*49;
    glow(left,-rise*117,19,hue,.4*(1-rise),60);
    line(left,-rise*91,left,-rise*91-9,'#bfffebae',3);
   }
  }else for(const start of [-14,12])polygon([start-17,-26,start-4,-26,start+16,0,start-4,26,start-17,26,start+1,0],hue,ink,3);
  g.restore();
 }
 function water(rn,t,quality){
  if(rn.levelState){
   machinery(rn,t,quality);
   if(rn.levelState.calm||!['A1','B7'].includes(rn.levelState.id))return;
  }
  const final=rn.levelState?.id==='B7';
  if(rn.interlude>0||!rn.works&&!final)return;
  const q=rn.works??{age:cooldown,contact:0,side:0};
  const u=-q.side,flow=q.age>latch&&q.age<latch+travel+.25;
  const ready=q.age>=cooldown&&rn.wave>=1&&!rn.execution&&!rn.levelState?.transition&&rn.enemies.some(enemy=>enemy.sluice&&!enemy.dead&&!enemy.bound&&enemy.spawn<=.23&&!(enemy.ward>0));
  g.save();
  if(final&&!rn.works&&rn.hazards.some(item=>item.crest))g.globalAlpha*=.2;
  for(const side of [-1,1]){
   const top=side*half*K;
   line(-x,top,x,top,'#071625',15);line(-x,top-5,x,top-5,'#768b9c',3);
   line(-x,top,x,top,'#1f5567',6);
   g.save();g.scale(flow?u:1,1);g.setLineDash([35,62]);g.lineDashOffset=-t*(flow?259:57);
   line(-x,top,x,top,flow?'#56fff0':'#72adb8',4);g.restore();
   for(const end of [-1,1]){
    const left=end*x;
    line(left,top,left,0,'#071625',17);line(left,top,left,0,'#7c949e',7);
    g.save();g.translate(left,top);g.scale(-end,-side);
    polygon([-14,-9,21,-9,37,-16,37,17,21,10,-14,10],'#44596b','#061321',4);
    line(32,-12,32,12,flow?'#56fff0':'#ffb74f',6);line(-8,-5,20,-5,'#b6d2d7',3);g.restore();
   }
  }
  if(q.side&&!q.claimed&&q.age<windowEnd){
   g.save();g.scale(u,K);
   g.globalAlpha*=flow?.78:.34;
   for(let j=-3;j<=3;j++){
    const a=j*65+(t*88)%64-32;
    polygon([a-8,-17,a,-17,a+14,0,a,17,a-8,17,a+5,0],flow?'#d9fff8':'#80ffd5')
   }
   g.restore()
  }
  for(const side of [-1,1])plate(side,q,t,ready);
  if(flow){
   const tip=min(x+52,Lockworks.front(q));
   const len=min(378,tip+x+5),fade=clamp((latch+travel+.25-q.age)*4);
   g.save();g.scale(u,1);g.translate(tip,0);g.globalAlpha*=fade;
   const wash=g.createLinearGradient(-len,0,0,0);
   wash.addColorStop(0,'#15c9f300');wash.addColorStop(.74,'#00c0e381');wash.addColorStop(1,'#b9ffebd2');
   g.fillStyle=wash;g.beginPath();
   const curl=v=>19*cos(v*2.81)+9*sin(8.8*v+t*13)-6*cos(v*14+t*11);
   for(let j=-20;j<=20;j++)g.lineTo(curl(j/20),j*half*K/20);
   for(let j=0;j<=19;j++)g.lineTo(-len*j/19,half*K*(.96-.14*j/19)+5*sin(j*1.33+4*t));
   for(let j=19;j>=0;j--)g.lineTo(-len*j/19,-half*K*(.96-.14*j/19)+6*sin(j-8*t));
   g.closePath();g.fill();
   glow(-14,0,92,'#3fcaff',.59,146);
   for(let i=0;i<7;i++){
    const h=.4+sin(t*11+i*4.71)*.11,y=(i-3)*19;
    const tail=len*(.21+.58*(.5+.45*cos(i+t*4.3)));
    g.strokeStyle=i%2?'#d9fff674':'#70f9f8a4';g.lineWidth=2.6;g.beginPath();
    g.moveTo(-tail,y+11*sin(t*8+i));g.quadraticCurveTo(-tail*h,y+18*cos(i*3.1),curl(y/70),y);g.stroke()
   }
   for(let j=0;j<(quality?62:26);j++){
    const y=half*K*sin(8.261*j+t*.87);
    const shift=(j*.237+q.age*1.41)%1,d=shift*len*.87;
    const width=9+j*29%74;
    line(-d-width,y,-d,y+(j%5)-2,j%3?'#c3fff59d':'#0bc4eb',1.5+j%3);
    if(j<23){
     const dy=(j/22-.5)*half*2*K,xt=curl(dy/69)+6*sin(5.257*j+t*8);
     polygon([xt-29,dy+6,xt+11,dy,xt+15,dy-10,xt,dy-7],'#d8fff6');
     const y2=dy-(31+j%4*10)*4*shift*(1-shift),drop=xt-54*shift*shift;
     line(drop-3,y2,drop-10,y2+5-9*shift,'#efffff',2.8)
    }
   }
   g.restore()
  }
  g.restore()
 }
 function mark(h,t){
  const r=h.r,lock=h.fixed,u=clamp(1-h.delay/.98),c=lock?'#ff3850':'#ffca62';
  const swell=h.done?clamp(h.life/.36):1;
  g.save();g.translate(h.x,h.y*K);g.scale(1,K);g.globalAlpha*=swell;
  g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=lock?'#ac11275d':'#f770221f';g.fill();
  ring(0,0,r,'#291923',7);
  ring(0,0,r,c,6);
  if(lock){
   const remaining=max(2,r*(1-u));ring(0,0,remaining,'#ff3850',9);ring(0,0,remaining,'#fff2dc',3);
  }else ring(0,0,r-10,'#fff3bd',4,r-10,-PI/2,-PI/2+TAU*clamp(1-(h.delay-.98)/.98));
  for(let index=0;index<4;index++){
   g.save();g.rotate(index*PI*.5+(lock?PI/4:t*1.6));
   ring(0,0,r+8,'#261626',11,r+8,-.25,.25);ring(0,0,r+8,c,6,r+8,-.25,.25);
   polygon([r+18,-14,r-21,0,r+18,14,r+9,0],c,'#35162d',2);g.restore();
  }
  polygon([-1,-38,17,-38,4,-9,25,-9,-14,36,-3,4,-21,4],c,'#321d28',2);
  g.restore()
 }
 function arc(h,t,flashes){
  if(!h.done){
   if(!h.fixed){
    // The crown and red pin stay unobstructed while the target follows.
    const x=h.x+(h.conductive?(h.x>0?-59:59):0),y=h.y*K-147+(flashes===false?0:4*sin(7*t));
    g.save();g.translate(x,y);
    glow(0,0,57,'#ffab35',.53);
    line(0,-56,0,-19,'#101d27',9);line(-2,-56,-2,-19,'#ffc251',3);
    for(const side of [-1,1]){
     const tip=side*(21+(flashes===false?0:6*sin(14*t)));
     line(side*21,4,tip*1.6,14,'#ffda78',3);line(tip*1.6,14,tip,21,'#fffac9',2);
    }
    polygon([0,-23,20,-11,20,8,0,26,-20,8,-20,-11],'#2a1723','#ffb451',2.4);
    polygon([-1,-13,10,-13,2,-3,10,-3,-7,15,-2,3,-11,3],'#ffcb5f');g.restore()
   }
   return
  }
  const x=h.x,y=h.y*K,b=clamp(h.life/.36),u=1-b;
  g.save();g.translate(x,y);g.globalAlpha*=b*(flashes?1:.6);
  glow(0,-41,134,'#f14716',.61,267);
  for(let branch=0;branch<3;branch++){
   let a=0,k=0;
   for(let i=1;i<=19;i++){
    const next=branch*(i%3-1)*10+sin(i*56.9+t*9)*27+cos(i*7.1+branch)*7,ny=-i*55;
    line(a,k,next,ny,'#ff550898',branch?5:16*b);
    line(a,k,next,ny,'#fffacf',branch?1.5:6*b);
    a=next;k=ny
   }
  }
  for(let j=0;j<32;j++){
   const a=j*2.4,l=(65+j%5*35)*u**.55;
   line(l*cos(a),l*sin(a)*K-34*sin(u*PI),(l+25)*cos(a),(l+25)*sin(a)*K-40*sin(u*PI),'#ffbf53',2)
  }
  ring(0,0,22+u*h.r,'#ffe6a0',5*b,(22+u*h.r)*K);
  g.restore()
 }
 // Derive the branches from the impact coordinates in each wet quadrant.
 function chargeTrace(x0,y0,x1,y1,phase,fixed,quality){
  const dx=x1-x0,dy=y1-y0,len=max(1,Math.hypot(dx,dy));
  if(len<6)return;
  const nx=-dy/len,ny=dx/len;
  const steps=min(23,max(5,Math.ceil(len/24)));
  const reach=min(22,len*.1);
  g.beginPath();g.moveTo(x0,y0);
  for(let i=1;i<=steps;i++){
   const u=i/steps,v=reach*sin(u*PI)*(.74*sin(phase+i*13.7)+.55*cos(i*42.4-phase*1.3));
   const x=x0+dx*u+nx*v,y=y0+dy*u+ny*v;
   g.lineTo(x,y);
   if(quality&&i%4===2&&i<steps){
    const side=i%8===2?1:-1;
    g.lineTo(x+dx/steps*.45+nx*side*18,y+dy/steps*.45+ny*side*18);
    g.lineTo(x+dx/steps*.9+nx*side*15,y+dy/steps*.9+ny*side*15);
    g.lineTo(x+dx/steps*.77+nx*side*34,y+dy/steps*.77+ny*side*34);
    g.moveTo(x,y);
   }
  }
  g.lineJoin='round';g.lineCap='round';
  if(quality){g.lineWidth=16;g.strokeStyle='#ae9bff2a';g.stroke()}
  g.lineWidth=fixed?6:4;g.strokeStyle=fixed?'#af80ff':'#70adff';g.stroke();
  g.lineWidth=fixed?2.5:1.6;g.strokeStyle='#e5ffff';g.stroke();
 }
 function deck(run,t,quality=true,flashes=true){
  const edge=bounds(run.levelState),iw=Insulation;
  const arc=run.hazards.find(item=>item.conductive);
  const section=arc?wetSection(arc):0,spent=arc?.done||arc?.delay<=0;
  const waterW=edge.x-iw,waterH=edge.y-iw,flow=flashes?t:0;
  const plate=basinMaterial('bridgePlate',quality),post=basinMaterial('electrode',quality);
  const pad=basinMaterial('pressureHousing',quality);
  g.save();g.scale(1,K);
  // A continuous, world-anchored bed. Preserve the faint reflections already under it.
  g.save();g.globalAlpha*=.36;basinSurface(g,edge.x,edge.y,flow,quality,.3);g.restore();
  for(const sx of [-1,1])for(const sy of [-1,1]){
   const live=section===sx+2*sy;
   const x=waterW-66,y=waterH*.52;
   g.save();g.scale(sx,sy);g.translate(iw,iw);
   g.beginPath();g.rect(0,0,waterW,waterH);g.clip();
   // Faceted shade from the high gates, then streaks of reflected copper.
   polygon([0,0,waterW,0,waterW,waterH*.24,waterW*.63,waterH*.18,0,waterH*.56],'#070d20a8');
   polygon([0,waterH,waterW*.38,waterH*.56,waterW*.72,waterH*.44,waterW*.25,waterH],'#1c696656');
   if(quality){
    const anchor=waterW*(sx>0?.73:.47);
    for(let j=0;j<18;j++){
     const u=anchor+41*sin(j*17+flow*2+sy),v=waterH-11-(j*19%139);
     const span=7+25*(1+sin(j*9+sx));
     polygon([u-span,v,u+span,v-4,u-6,v+3,u-16,v+2],j%5?'#3a91883b':'#b0703b6e');
    }
   }
   g.save();g.globalAlpha*=.53;g.translate(0,waterH);g.scale(1,-1);rimWash(g,waterW,quality);g.restore();
   g.save();g.globalAlpha*=.53;g.translate(waterW,0);g.rotate(PI/2);rimWash(g,waterH,quality);g.restore();
   // Copper bars recessed in the floor, fed from the jamb at the outer side.
   for(const row of [y-15,y+15]){
    line(x,row,waterW,row,'#061524',13);
    line(x,row,waterW,row,live?'#dfab95':'#896953',6);
    line(x,row-1,waterW,row-1,live?'#fff2df':'#cfb088',1.8);
   }
   g.save();g.translate(x,y);g.scale(sx,sy);
   g.globalAlpha*=live?.98:.76;g.drawImage(post,-52,-52,104,104);
   g.restore();
   if(live){
    const fixed=!!arc.fixed,tx=arc.x*sx-iw,ty=arc.y*sy-iw;
    const phase=flashes?Math.floor(flow*9)*.81:3;
    const active=spent?clamp(arc.life/.36):1;
    const strength=spent?active:fixed?.97:.57;
    g.globalAlpha*=strength;
    const wet=g.createLinearGradient(waterW,waterH,0,0);
    wet.addColorStop(0,'#986bff65');wet.addColorStop(.5,'#6764fa36');wet.addColorStop(1,'#9056ea60');
    g.fillStyle=wet;g.fillRect(0,0,waterW,waterH);
    glow(x,y-19*sy,76,'#9b82ff',.68,69);
    chargeTrace(x,y-19*sy,tx,ty,phase,fixed,quality);
    // The lit terminal and its submerged reflection remain visible with flashes disabled.
    const tip=y-19*sy;
    for(const side of [-1,1]){
     ring(x,tip,16,'#e5ffff',3,16,side*PI*.5-.83,side*PI*.5+.83);
     ring(x,y,45,'#c0baff',3,45,side*PI*.5-.83,side*PI*.5+.83);
     if(quality)ring(x,y,63,'#d7e3ffa6',2,63,side*PI*.5-.65,side*PI*.5+.65);
    }
    g.beginPath();g.arc(x,tip,7,0,TAU);g.fillStyle='#ffffff';g.fill();
    if(fixed){
     for(let j=0;j<(quality?4:2);j++){
      const a=j*PI*.5+.44+sin(flow)*.08,d=spent?119+142*(1-active):78;
      chargeTrace(tx,ty,tx+cos(a)*d,ty+sin(a)*d,phase+j,true,quality);
     }
    }
   }
   g.restore();
  }
  // The green lip sits at |x|=Insulation or |y|=Insulation, without widening the bridge.
  for(let axis=0;axis<2;axis++){
   const end=axis?edge.y:edge.x;
   g.save();g.rotate(axis*PI/2);
   for(const s of [-1,1]){
    g.save();g.scale(s,1);g.beginPath();g.rect(iw,-iw-30,end-iw,2*iw+60);g.clip();
    for(const side of [-1,1]){
     const under=g.createLinearGradient(0,side*iw,0,side*(iw+30));
     under.addColorStop(0,'#020917dc');under.addColorStop(1,'#00142200');
     g.fillStyle=under;g.fillRect(iw,side*iw,end-iw,30*side);
    }
    for(let u=iw;u<end;u+=2*iw*2)g.drawImage(plate,u,-iw,4*iw,2*iw);
    for(const side of [-1,1]){
     line(iw,side*(iw-2),end,side*(iw-2),'#06212a',6);
     line(iw,side*(iw-2),end,side*(iw-2),'#376354',2.6);
    }
    g.restore();
   }
   g.restore();
  }
  g.fillStyle='#263746';g.fillRect(-iw,-iw,iw*2,iw*2);
  g.drawImage(pad,-iw,-iw,2*iw,2*iw);
  ring(0,0,34,'#6daaa4',2.3);
  polygon([-15,-14,0,-20,15,-14,13,4,0,18,-13,4],'#1a3941','#86f4d5',3);
  line(-6,-2,-1,4,'#adffdd',3.6);line(-1,4,7,-8,'#adffdd',3.6);
  // Draw inside the nine-unit wall clip, after the overhanging deck shadow.
  if(section&&!spent){
   g.save();g.scale(Math.sign(arc.x),Math.sign(arc.y));g.translate(iw,iw);
   const width=waterW-23,height=waterH-23;
   g.lineWidth=arc.fixed?5:3;
   g.strokeStyle=arc.grounded?'#8fdcdf':arc.fixed?'#ff526a':'#be9bff';
   if(!arc.fixed)g.setLineDash([21,10]);
   g.strokeRect(8,8,width,height);
   if(arc.fixed){
    const fraction=clamp(arc.delay/.98),far=height-2;
    line(12,far,width,far,'#321321',9);
    line(12,far,12+(width-12)*fraction,far,'#ffe5b7',4);
   }
   g.restore();
  }
  g.restore();
 }
 return {water,mark,arc,deck}
}

export { LockVisual };
