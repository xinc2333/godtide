'use strict';
import { Extended, Strike, chargeReleaseRatio } from '../../../02-gameplay/06-Balance/src/balance.js';
import { isPerfectReload } from '../../../02-gameplay/03-Combat/src/sequence.js';
// Optional world-space HUD.
window.GodtideIndicators=({g,K,glow,ring,line,polygon})=>{
 const {sin,cos,PI,min,max}=Math,tau=2*PI,paper='#fff9ee',clamp=x=>min(1,max(0,x));
 const steel='#071924',amber='#ffba31',mint='#83fff1';
 let owner,wasFull=false,wasReady=false,wasCooling=false,chargedAt=-1,refilledAt=-1;
 const redShadow=new WeakMap();
 function trailingHealth(enemy,time){
  const hp=clamp(enemy.hp/enemy.max);
  let record=redShadow.get(enemy);
  if(!record||record.phase!==enemy.phase||hp>record.hp||time<record.at){
   record={phase:enemy.phase,hp,start:hp,at:time};
   redShadow.set(enemy,record);
  }
  const progress=clamp((time-record.at-.1)/.2);
  const display=record.start+(record.hp-record.start)*progress;
  if(hp<record.hp){record.start=display;record.hp=hp;record.at=time}
  return display;
 }
 function pixel(){
  const zoom=g.getTransform?.().a||1;
  return (g.canvas.clientWidth||g.canvas.width)/(g.canvas.width*zoom)||1;
 }
 function chargeArc(player,fill,threshold,full,pulse){
  const heading=Math.atan2(sin(player.a)*K,cos(player.a)),ready=!!player.drawReady;
  const radius=54,span=.88,tip=span*(2*fill-1),tick=span*(2*threshold-1);
  const unit=pixel(),stroke=max(5*unit,ready?11:9),orange='#ff6415',hot='#fff5d1';
  g.save();g.translate(player.x+19*cos(heading),player.y*K-58+51*sin(heading));
  g.rotate(heading);g.lineCap='round';g.lineJoin='round';
  ring(0,0,radius,steel,stroke+4*unit,radius,-span,span);
  ring(0,0,radius,'#425668',stroke,radius,-span,span);
  if(ready)ring(0,0,radius,'#ff6b175e',stroke+8+10*pulse,radius,-span,tip);
  ring(0,0,radius,orange,stroke,radius,-span,tip);
  ring(0,0,radius,hot,stroke*(full?.58:ready?.45:.28),radius,-span,tip);
  g.save();g.rotate(tick);
  polygon([radius-9,0,radius,-5,radius+9,0,radius,5],ready?hot:paper,steel,2.5);g.restore();
  const lead=radius*cos(tip),rise=radius*sin(tip);
  glow(lead,rise,21+12*pulse,orange,.74);
  ring(lead,rise,3,hot,4);
  g.translate(radius+14+4*pulse,0);
  polygon([-5,-14,15,0,-5,14,0,0],orange,steel,4);
  polygon([-3,-10,10,0,-3,10,2,0],ready?'#fff':hot);
  g.restore();
 }
 function reloadArc(x,y,reload,flashes){
  const radius=92,height=56,angle=frames=>PI*(.8-.6*(24-frames)/24);
  const open=typeof isPerfectReload==='function'?isPerfectReload(reload):reload>=7&&reload<=14,tip=angle(reload);
  const pulse=open&&flashes?sin(PI*(15-reload)/9):0;
  const dotX=x+radius*cos(tip),dotY=y+height*sin(tip);
  g.save();g.lineCap='butt';
  const unit=pixel(),stroke=max(3*unit,7),goldWidth=max(stroke,9+4*pulse);
  ring(x,y,radius,steel,goldWidth+4*unit,height,angle(0),angle(24));
  ring(x,y,radius,'#496171',stroke,height,angle(0),angle(24));
  ring(x,y,radius,'#ffcc42',goldWidth,height,angle(7),angle(14));
  if(open){
   ring(x,y,radius,'#fffbd9',5+3*pulse,height,angle(7),angle(14));
   if(flashes)glow(dotX,dotY,24+9*pulse,'#ffda56',.85);
  }
  ring(dotX,dotY,6+pulse,steel,4);
  g.beginPath();g.arc(dotX,dotY,5+2*pulse,0,tau);g.fillStyle='#fff';g.fill();
  g.restore();
 }
 function foot(p,t,r,flashes=true){
  if(r.execution)return;
  const x=p.x,y=p.y*K,bridge=r.levelState?.id==='B4';
  const full=!!p.drawReady&&(!r.fight||r.fight.hold>=Extended.chargeFullFrames);
  if(owner!==p){owner=p;wasReady=wasFull=wasCooling=false;chargedAt=refilledAt=-1}
  if(p.drawReady&&!wasReady||full&&!wasFull)chargedAt=t;
  if(!p.dash&&wasCooling)refilledAt=t;
  wasReady=!!p.drawReady;wasFull=full;wasCooling=p.dash>0;
  const chargeCost=r.fight?0:Strike.chargeCost;
  const charge=p.holdTime>0&&p.ult>=chargeCost&&(!r.practice||r.trial)?clamp(r.fight?r.fight.hold/Extended.chargeFullFrames:p.holdTime/Strike.chargeTime):0;
  const charging=(charge>0||p.drawReady)&&!(r.weapon===1&&r.fight?.reload>0);
  // Keep transient resource cues inside or outside the permanent white foot ring.
  if(!bridge){
   if(p.reprise>0&&!charging)for(const start of [0,PI])ring(x,y,69,mint,4,33,start+t*2,start+t*2+1.1);
   if(!r.practice||r.trial){
    const start=-PI*.5,flash=flashes?clamp(1-(t-refilledAt)*4):0;
    if(p.dash||flash){
     ring(x,y,38,steel,7,16,start+.3,start+tau-.3);
     ring(x,y,38,p.dash?'#47daff':'#ffffff',3.5+flash,16,start+.3,start+.3+(tau-.6)*clamp(1-p.dash/p.dashMax));
    }
    if(p.hp<p.max*.35)ring(x,y,68,'#ffb044',3,37,start,tau*p.hp/p.max+start);
    else if(!charging&&!p.reprise&&p.ult&&p.ult<100)ring(x,y,68,'#9befffaa',2.6,37,start,tau*p.ult/100+start);
   }
  }
  if(r.weapon===1&&r.fight?.reload>0){
   const reload=r.fight.reload;
   return ()=>reloadArc(x,y,reload,flashes);
  }
  if(!charging&&r.weapon===1&&r.fight?.loaded>4&&r.fight.notice?.number===28&&r.fight.notice.until-r.fight.frame>50){
   const fade=clamp((r.fight.loaded-4)/8),radius=103-46*fade;
   g.save();g.globalAlpha*=fade*(flashes?1:.55);
   ring(x,y,radius,mint,4,radius*.5);
   ring(x,y,radius-7,'#ffdb68',3,radius*.5-4);
   g.restore();
  }
  if(charging){
   const threshold=r.fight?chargeReleaseRatio:1;
   const pulse=p.drawReady&&flashes?clamp(1-(t-chargedAt)*4):0;
   return ()=>chargeArc(p,charge,threshold,full,pulse);
  }
 }
 // A segmented contour keeps the silhouette, attack lane and reticle unobstructed.
 function ward(p,t,bridge){
  const amount=clamp(p.shield/Math.round(p.max*.42)),r=82+sin(t*4)*1.7;
  g.save();g.translate(p.x,p.y*K-64);
  const light=g.createRadialGradient(0,0,r*.7,0,0,r+6);
  light.addColorStop(0,'#238dff00');light.addColorStop(1,'#6acbff16');
  g.fillStyle=light;g.beginPath();g.arc(0,0,r,0,tau);g.fill();
  g.globalAlpha*=bridge?.48:.6;
  for(let n=0;n<6;n++){
   const a=n*PI/3+.18*sin(t*2.1),b=a+PI/3-.13;
   ring(0,0,r,'#113b6f99',bridge?2:3,r,a,b);
   ring(0,0,r,'#91ecff',bridge?1.1:1.45,r,a,b);
   if(n===0||n===3){
    g.save();g.rotate(n*PI/3);
    polygon([r-2,-20,r+6,-10,r+6,10,r-2,20,r-5,3],'#2376cb99','#a5faff',1.5);
    line(r+3,-9,r+3,9,'#e9ffff',1.6);g.restore()
   }
  }
  ring(0,0,r+5,'#6feaff',bridge?1.55:2.3,r+5,-PI*.5,tau*amount-PI*.5);
  g.restore()
 }
 function inputLabel(action){
  if(!action)return '';
  const device=document.body.dataset.device,attack=action==='attack';
  if(device==='pad')return attack?'A':'B';
  const binding=window.GodtideCore?.getBindingLabel?.(action);
  if(attack)return device==='keyboard'&&binding&&binding!=='J'?binding:'左键';
  return binding||'E';
 }
 function prepareRing(center,top,major,remaining){
  const radius=(major?68:38)+(major?82:65)*remaining;
  g.save();g.translate(center,top);
  g.setLineDash([12,8]);
  ring(0,0,radius,'#30150ecc',6);
  ring(0,0,radius,'#ed7436ce',3);
  g.restore();
 }
 function counterStar(center,top,radius){
  g.save();g.translate(center,top);g.lineJoin='round';
  const frame=[0,-radius,radius,0,0,radius,-radius,0];
  polygon(frame,null,steel,7);polygon(frame,null,'#ffda45',3.5);
  g.translate(0,-radius);glow(0,0,36,'#ffbe27',.8);
  polygon([0,-24,5,-5,23,0,5,5,0,24,-5,5,-23,0,-5,-5],'#ffffff','#ffca26',2);
  g.restore();
 }
 function impactStar(center,top,age,major,breakHit,frame){
  if(age>=.46)return;
  const {player,flashes}=frame;
  const spread=Math.sqrt(clamp(age/.4)),fade=clamp((.46-age)*4);
  const radius=(major?50:breakHit?37:27)+spread*(breakHit?92:major?68:39);
  g.save();g.translate(center,top);g.globalAlpha*=fade;
  if(breakHit){
   g.beginPath();g.rect(-260,-260,520,520);
   g.ellipse(player.x-center,player.y*K-76-top,57,99,0,0,tau);g.clip('evenodd');
   g.globalAlpha*=flashes?1:.67;g.lineJoin='round';
   ring(0,0,radius+7,'#ffdb67',2.5);
  }else glow(0,0,radius*1.5,'#ffbc4c',flashes?.55:.24);
  ring(0,0,radius,'#ffae29',6);ring(0,0,radius-1,'#fffde4',3);
  const count=breakHit?12:10;
  for(let index=0;index<count;index++){
   g.rotate(tau/count);
   const start=breakHit?radius+4:radius*.8;
   const end=start+8+(index%2?13:breakHit?56:26)*(1-spread);
   polygon([start,-3,end,0,start,3],'#fffbe1','#ffaf38',1.5);
  }
  g.restore();
 }
 function lockTarget(frame,anchor,base,center,top,time,focus,major){
  if(focus.preparing){prepareRing(center,top,major,focus.preparing);return}
  const {action,age,damage,breakHit}=focus,hit=Number.isFinite(age);
  const finisher=major&&focus.execute;
  const key=hit?'':inputLabel(focus.key),tone=finisher?'#ffda52':focus.execute?'#ffb52e':hit?'#ffda65':'#ffe265';
  const view=major&&frame.screen||frame.arena,accent=focus.match||focus.key==='attack'||breakHit;
  const text=(hit?'✦ ':'')+action;
  const font='bold '+(focus.execute?25:accent?22:19)+'px "Segoe UI Symbol","Microsoft YaHei",sans-serif';
  g.save();g.font=font;
  const keyWidth=key?max(29,Math.ceil(g.measureText(key).width)+12):0;
  const half=Math.ceil((g.measureText(text).width+(key?keyWidth+7:0))/2)+12;
  const head=max(view.roof+10,min(view.floor-10,base-(major?23:12)));
  const scale=finisher?min(1.72,max(1.32,1560/innerWidth)):focus.execute?min(1.42,max(1,1280/innerWidth)):1;
  const {left,top:label}=frame.place(anchor,head-31*scale,(half+3)*scale,22*scale,null,major);
  const reach=major?91:38,side=left<anchor?-1:1;
  const bearing=Math.atan2(label-top,left-center);
  const tipX=finisher?center+54*cos(bearing):max(view.left+4,min(view.right-4,center+(Math.abs(left-anchor)>half?side*reach*.7:0)));
  const tipY=finisher?top+54*sin(bearing):max(view.roof+6,min(view.floor-6,max(head+14,top-(major?78:36))));
  const startX=max(left-half+9,min(left+half-9,tipX));
  const startY=label+(tipY>=label?12:-12);
  g.beginPath();g.rect(view.left,view.roof,view.right-view.left,view.floor-view.roof);g.clip();
  if(major&&!hit){
   g.beginPath();g.rect(view.left,view.roof,view.right-view.left,view.floor-view.roof);
   g.ellipse(frame.player.x,frame.player.y*K-74,57,99,0,0,tau);g.clip('evenodd');
  }
  line(startX,startY,tipX,tipY,steel,finisher?8:4.8);line(startX,startY,tipX,tipY,tone,finisher?4:2);
  let number,jump;
  if(hit){
   impactStar(center,top,age,major,breakHit,frame);
   number=damage?'−'+damage:'';
   const offset=tipX<frame.player.x?-1:1;
   if(number&&age<.52)jump=frame.place(tipX+offset*(major?90:54),max(label+46,tipY+30)-12*clamp(age/.41),47,17);
  }else{
   const width=reach+1.7*sin(time*9);
   if(focus.execute){
    g.save();g.translate(center,top);g.lineJoin='round';
    const radius=53+(frame.flashes?4*sin(time*7):0);
    if(finisher)ring(0,0,radius,'#ff8b214a',27);
    ring(0,0,radius,'#190e08',finisher?15:10);ring(0,0,radius,'#ff831c',finisher?10:7);ring(0,0,radius,finisher?'#fffbc4':hotGold,finisher?4:2.6);
    for(let index=0;index<4;index++){
     g.rotate(PI/2);
     polygon([radius-10,0,radius+13,-12,radius+9,0,radius+13,12],hotGold,'#762903',3);
    }
    g.restore();
   }else if(accent)counterStar(center,top,width);
   else for(const sign of [-1,1]){
    const edge=center+sign*width;
    for(const weight of [6,3]){
     const color=weight===6?steel:tone;
     line(edge,tipY+13,edge,tipY,color,weight);line(edge,tipY,edge-sign*13,tipY,color,weight);
    }
   }
  }
  g.restore();
  const labelDraw=()=>{
   g.save();g.textBaseline='middle';g.textAlign='center';
   if(jump){
    g.save();g.globalAlpha*=clamp((.52-age)*5);g.lineJoin='round';
    g.font='bold 25px "Microsoft YaHei",sans-serif';
    g.strokeStyle=steel;g.lineWidth=6;g.strokeText(number,jump.left,jump.top,88);
    g.fillStyle='#fff5b2';g.fillText(number,jump.left,jump.top,88);
    g.restore();
   }
   g.translate(left,label);g.scale(scale,scale);g.font=font;
   const border=[-half,-18,half-8,-18,half,-10,half,18,-half+8,18,-half,10];
   if(finisher){
    g.lineJoin='round';polygon(border,null,'#0a101b',12);polygon(border,null,'#fc7419',8);
   }else if(focus.execute)polygon(border,null,'#ff630ca3',9);
   else if((focus.match||breakHit)&&frame.flashes){
    const light=focus.match?clamp(1-focus.elapsed*7):clamp(1-age*3);
    if(light)polygon(border,null,'#fff8b5',3+6*light);
   }
   polygon(border,finisher?'#05090e':'#071520',tone,accent?3:2);
   if(key){
    g.fillStyle=tone;g.fillRect(-half+6,-13,keyWidth,26);
    g.fillStyle=steel;g.fillText(key,-half+6+keyWidth/2,1,keyWidth-4);
   }
   g.fillStyle=finisher?'#ffffff':hit?'#fff1ad':paper;g.fillText(text,key?(keyWidth+5)/2:0,1);
   g.restore();
  };
  if(focus.execute)frame.executionLabel=labelDraw;
  else frame.labels.push(labelDraw);
 }
 function bossMeter(enemy,left,top,time){
  const width=148,ward=enemy.ward>0;
  const defense=ward?'#58edff':'#ffc749';
  g.save();g.translate(left-width/2,top);
  g.fillStyle='#030b14';g.fillRect(-5,-15,width+10,30);
  g.fillStyle='#48202d';g.fillRect(0,-10,width,10);
  g.fillStyle='#a71939';g.fillRect(0,-10,width*trailingHealth(enemy,time),10);
  g.fillStyle='#ff3555';g.fillRect(0,-10,width*clamp(enemy.hp/enemy.max),10);
  g.fillStyle='#ff9b9d';g.fillRect(0,-10,width*clamp(enemy.hp/enemy.max),2);
  g.fillStyle='#253744';g.fillRect(0,3,width,7);
  g.fillStyle=defense;
  if(ward)g.fillRect(0,3,width*clamp(enemy.ward*60/Extended.boss.armFrames),7);
  else if(enemy.shell>0){
   const step=(width+3)/enemy.shellMax;
   for(let segment=0;segment<enemy.shell;segment++)g.fillRect(step*segment,3,step-3,7);
  }
  g.restore();
 }
 const hotGold='#fff2b5';
 function core(enemy,time,left,top,fit,frame){
  const {player,flashes}=frame;
  const radius=fit.stance+13;
  g.save();g.translate(left,top);
  if(enemy.crown){
   const pulse=flashes?.5+.5*sin(time*7):.45;
   g.beginPath();g.rect(-260,-260,520,520);
   if(enemy.ward>0)g.ellipse(player.x-left,player.y*K-66-top,87,114,0,0,tau);
   else g.ellipse(player.x-left,player.y*K-74-top,57,99,0,0,tau);
   g.clip('evenodd');
   if(!enemy.ward&&enemy.phase===2){
    const heat=22+5*pulse;
    ring(0,0,heat,'#ff231976',16);
    ring(0,0,heat,'#ff691c',7);ring(0,0,heat,'#fff1ba',2.5);
    for(const angle of [0,PI])ring(0,0,heat+10,'#ffab49',3,heat+10,angle-.68,angle+.68);
   }
  }
  if(enemy.ward>0){
   const remaining=clamp(enemy.ward*60/Extended.boss.armFrames);
   const shield=[-187,0,-94,-141,94,-141,187,0,94,141,-94,141];
   const glass=g.createRadialGradient(0,0,20,0,0,187);
   glass.addColorStop(0,'#30c9ff00');glass.addColorStop(.7,'#30c9ff06');glass.addColorStop(1,'#41ddff14');
   g.lineJoin='round';
   polygon(shield,glass,'#052435',8.5);
   polygon(shield,null,'#35dfff',5.5);polygon(shield,null,'#dbffff',1.9);
   g.save();g.scale(.94,.94);g.setLineDash([36,18]);g.lineDashOffset=-remaining*108;
   polygon(shield,null,'#83f5ffbd',2);g.restore();
   for(const side of [-1,1]){
    g.save();g.scale(side,1);
    polygon([172,0,188,-17,199,0,188,17],'#067ea5','#c6ffff',3);
    line(187,-6,187,6,'#fff',4);g.restore();
   }
  }else if(enemy.crown&&!enemy.shell&&enemy.open>0){
   const age=frame.time-(frame.fractures?.get(enemy)??-1),burst=clamp(age/.46);
   const heat=flashes?.68+.24*sin(time*8):.68;
   glow(0,0,76,'#ff671a',heat);
   g.lineJoin='bevel';
   for(let index=0;index<6;index++){
    g.rotate(PI/3);
    const reach=36+10*sin(index*2.3);
    g.beginPath();g.moveTo(0,0);g.lineTo(16,4);g.lineTo(21,-2);g.lineTo(reach,3);
    g.strokeStyle='#ec5409';g.lineWidth=7;g.stroke();g.strokeStyle=hotGold;g.lineWidth=3;g.stroke();
    if(burst<1){
     g.save();g.translate(52+Math.sqrt(burst)*(58+index*9),11*sin(index));g.rotate(burst*4);
     g.globalAlpha*=clamp((1-burst)*3);
     polygon([-8,-14,7,-5,3,20,-6,5],index%2?'#ff921d':'#ffce5c','#592107',3);
     line(-5,-10,-3,5,hotGold,3);g.restore();
    }
   }
  }else if(!enemy.crown&&(enemy.open>0||enemy.shellMax&&!enemy.shell)){
   const pulse=(time*.9)%1,open=enemy.open>0;
   const close=Math.hypot(player.x-left,player.y*K-64-top)<radius+90;
   g.globalAlpha*=close?(open?.44:.36):open?.73:.52;
   for(let shard=0;shard<8;shard++){
    g.rotate(PI/4);
    const offset=radius+sin(time*4+shard*3)*5;
    ring(0,0,offset,amber,open?4:2,offset,.07,.38);
    polygon([offset,-18,offset+9,-8,offset+4,-6,offset+8,5,offset-5,-5,offset,-8,offset-7,-15],open?'#fff09d':amber,'#572d0b',2);
   }
   g.globalAlpha*=1-pulse;ring(0,0,radius+31*pulse,'#ffe696',close?2.5:4);
  }
  g.restore()
 }
 const seats=new Map();
 function marker(o,t,execute,fit,points,frame,focus){
  if(o.spawn>.4)return;
  const lift=max(o.crown?fit.head:fit.head*.7,points?.head||fit.head);
  const x=o.x,y=o.y*K-lift-(o.crown?47:focus&&o.kind===1?31:19);
  if(o.dead||o.type==='kill'||o.type==='elite'){
   if(focus)lockTarget(frame,x,y,x,o.y*K-fit.strike,t,focus,o.crown);
   return
  }
  const has=o.shell>0,major=o.elite||o.shellMax;
  const center=x+(points?.center[0]||0),top=o.y*K+(points?.center[1]??-fit.strike);
  const broken=frame.fractures?.get(o);
  if(broken!=null&&frame.time-broken<.46&&!o.ward&&!focus?.breakHit){
   impactStar(center,top,frame.time-broken,o.crown,true,frame);
  }
  const w=major?80:57;
  let anchor=x,base=y;
  if(o.crown){
   core(o,t,center,top,fit,frame);
   // The fixed plaque already exposes phase, health and ward. Draw the
   // compact in-world meter only in HUD-off mode or in standalone viewers.
   const fixed=document.getElementById('boss');
   if(!fixed||fixed.hidden||document.getElementById('hud')?.hidden){
    const changing=o.phase===2&&o.ward>0;
    const offset=changing?-19:12;
    const spot=frame.place(x,y+offset+(focus?.execute?10:0),80,changing?38:28,o);
    anchor=spot.left;base=spot.top-offset;
    frame.labels.push(()=>bossMeter(o,anchor,base,t));
    if(changing)frame.labels.push(()=>{
     g.save();g.translate(anchor,base-38);
     polygon([-75,-15,67,-15,75,-7,75,15,-67,15,-75,7],'#071b2a','#75f7ff',2);
     g.font='bold 20px "Microsoft YaHei",sans-serif';g.textBaseline='middle';g.textAlign='center';
     g.fillStyle='#ffad66';g.fillText('二阶段',-34,1);
     polygon([2,-9,18,-9,17,2,10,9,3,2],'#92fbff');
     g.fillStyle='#d9ffff';g.fillText('无敌',44,1);g.restore();
    });
   }
  }else{
   const height=major?9:6,health=w*clamp(o.hp/o.max);
   // A nearby hammer can put its floating bar straight across the pilot.
   const half=w/2+7;
   // Move it once, hold it there, and glide both ways. Re-solving the spot on
   // every frame made bars hop whenever a damage number came or went.
   const covered=(left,top)=>frame.occupied.some(box=>box.owner===frame.player&&left+half>box.left&&left-half<box.right&&top+14>box.roof&&top-16<box.floor);
   let seat=seats.get(o.id);
   if(!seat||frame.time<seat.time)seats.set(o.id,seat={dx:0,dy:0,toX:0,toY:0,until:0,time:frame.time});
   if(covered(x,y)){
    if(!seat.toX&&!seat.toY||covered(x+seat.toX,y+seat.toY)){
     const spot=frame.place(x,y,half,16,o);
     seat.toX=spot.left-x;seat.toY=spot.top-y;
    }
    seat.until=frame.time+.45;
   }else if(frame.time>seat.until)seat.toX=seat.toY=0;
   const ease=1-Math.exp(-14*min(.1,frame.time-seat.time));seat.time=frame.time;
   seat.dx+=(seat.toX-seat.dx)*ease;seat.dy+=(seat.toY-seat.dy)*ease;
   anchor=x+seat.dx;base=y+seat.dy;
   if(seat.toX||seat.toY)frame.occupied.push({left:anchor-half-6,right:anchor+half+6,roof:base-21,floor:base+21});
   const plaque=o.warden&&document.getElementById('boss')?.hidden===false;
   if(seats.size>40)for(const [id,old] of seats)if(frame.time-old.time>2||old.time>frame.time)seats.delete(id);
   if(!plaque){
   g.save();g.translate(anchor,base);g.transform(1,0,-.24,1,0,0);
   if(major){g.fillStyle='#d3ecf8';g.fillRect(-w/2-4,-4,w+8,height+8)}
   g.fillStyle='#030b14';g.fillRect(-w/2-3,-3,w+6,height+6);
   g.fillStyle='#3b2631';g.fillRect(-w/2,0,w,height);
   g.fillStyle='#b52542';g.fillRect(-w/2,0,w*trailingHealth(o,t),height);
   g.fillStyle=o.ward>0?mint:o.open>0?'#fff09d':has?'#ffb444':'#ff5537';g.fillRect(-w/2,0,health,height);
   g.fillStyle='#fff6d8b8';g.fillRect(-w/2,0,health,1.6);
   if(o.shellMax)for(let i=0;i<o.shellMax;i++){
    g.fillStyle=i<o.shell?'#ffce61':'#202732';
    g.fillRect(-w/2+i*(w+2)/o.shellMax,-10,(w+2)/o.shellMax-2,6)
   }
   g.restore()
   }
  }
  if(execute&&!focus){
   const w=22+sin(t*10)*4;
   g.save();g.translate(x+(points?.center[0]||0),o.y*K+(points?.center[1]??-fit.strike));
   for(const k of [-1,1]){
    polygon([k*w,0,k*(w+22),-16,k*(w+18),0,k*(w+22),16],'#ffbb35','#301505',2)
   }
   g.restore()
  }
  if(!o.ward&&focus)lockTarget(frame,anchor,base,center,top,t,focus,o.crown);
  else if(!o.crown&&o.wind>0){
   g.save();g.globalAlpha=.7+.3*sin(t*13);
   polygon([anchor-7,base-23,anchor+7,base-23,anchor,base-12],'#ff7451',steel,2);g.restore();
  }
 }
 return {foot,marker,ward}
};
