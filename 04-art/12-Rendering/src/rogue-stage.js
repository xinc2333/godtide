/* The route made visible: tide gates, rewards, stations, champions, the tide of the run.
   Everything is read from run.rogue and enemy.champion; nothing here changes the run. */
import {glyphImage} from '../../../07-ux/20-UI/src/glyphs.js';
import {gateArt,standArt,tierOf} from './rogue-models.js';
import book from '../../../02-gameplay/05-Progression/data/rogue.json' with {type:'json'};
const {sin,cos,PI,min,max,abs,floor,hypot,atan2}=Math,TAU=PI*2,sides=[-1,1],RISE=.7332;
export const schoolTint=['#ff7a3c','#7fe0ff','#b795ff','#ff5d7d','#ffd66b','#8fb0ff'];
const rewardTint={boon:'#56f0dc',relic:'#ffd27a',rune:'#ff8a3c',crystal:'#5fe6ff',life:'#ff6d7f',core:'#c08bff',tonic:'#5ff0a0'};
const roomTint={battle:'#8fe6f2',elite:'#ff8a3c',warden:'#ff4a2a',boss:'#ff5a1c',shop:'#ffc37a',camp:'#ff9a4a',event:'#c9a4ff',vault:'#ffd27a'};
const affixTint=Object.fromEntries(book.affixes.map(item=>[item.id,item.color]));
const hue=item=>item.type==='boon'||item.reward==='boon'?schoolTint[item.school]||rewardTint.boon:rewardTint[item.type||item.reward]||roomTint[item.kind]||'#8fe6f2';
const face=item=>(item.type||item.reward)==='boon'&&item.school!=null?'school-'+item.school:item.type||item.reward?'reward-'+(item.type||item.reward):null;
const seed=n=>{const v=sin(n*127.1+31.7)*43758.5453;return v-floor(v)};
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),out=v=>1-(1-clamp(v))**3,back=v=>{v=clamp(v);return 1+2.2*(v-1)**3+1.2*(v-1)**2};

export function createRogueStage({g,K,glow,flame,ring,line,polygon,shadow,lift}){
 const fx=[],soft=()=>low?.5:1;let low=false,flowLevel=0,flowValue=0,seen=null;
 const hex=(x,y,r,fill,edge,w=2,flat=1)=>{const p=[];for(let i=0;i<6;i++){const a=i*PI/3+PI/6;p.push(x+cos(a)*r*flat,y+sin(a)*r)}polygon(p,fill,edge,w)};
 function emblem(id,x,y,size,color,alpha=1){
  const im=id&&glyphImage(id,144,color);if(!im||!im.complete||!im.naturalWidth)return false;
  const a=g.globalAlpha;g.globalAlpha=a*alpha;g.drawImage(im,x-size/2,y-size/2,size,size);g.globalAlpha=a;return true;
 }
 const picture=(art,x,y)=>{const v=art.view;g.drawImage(art.picture,x+v.x,y+v.y,v.w,v.h)};

 // ---- gates ------------------------------------------------------------------------
 const openness=new WeakMap();
 function swing(gate,dt,chosen){
  const want=chosen?1:gate.near&&!gate.locked?.82:0,now=openness.get(gate)??0,next=now+(want-now)*(1-Math.exp(-dt*(want>now?9:6)));
  openness.set(gate,next);return next;
 }
 function gateFloor(gate,t){
  const y=gate.y*K,color=hue(gate),up=out((gate.age-.1)/.7),wide=openness.get(gate)??0;
  g.save();g.globalAlpha=up;g.drawImage(shade(),gate.x-150,y-24,300,96);g.globalAlpha=1;
  glow(gate.x,y+34,150,color,(.26+.34*wide)*up,58);
  g.translate(gate.x,y);g.globalCompositeOperation='lighter';
  const light=pool(color);g.globalAlpha=(.2+.62*wide)*up;g.drawImage(light,-116-34*wide,2,232+68*wide,120+34*wide);
  g.restore();
 }
 function gate(item,t,dt,chosen,size=1){
  const x=item.x,y=item.y*K,tier=tierOf(item.kind),art=gateArt(tier),color=hue(item),grim=tier==='elite'||tier==='warden'||tier==='boss';
  const rise=back(item.age/.7),deep=(1-rise)*232,wide=swing(item,dt,chosen),dim=item.locked?.55:1,beat=.5+.5*sin(t*(grim?4.4:2.2)+x);
  if(item.age<=0)return;
  g.save();
  if(rise<1){g.beginPath();g.rect(x-170,y-340,340,352);g.clip()}
  g.translate(x,y+deep);g.scale(size,size);
  // The tide stands behind the leaves
  g.save();g.beginPath();g.rect(-71,-RISE*186,142,RISE*186-2);g.clip();
  g.fillStyle=curtain(color);g.fillRect(-72,-140,144,142);
  g.globalCompositeOperation='lighter';
  for(let i=0;i<13;i++){const u=(t*(.6+seed(i)*.7)+seed(i+9))%1,w=-68+136*seed(i+40);g.globalAlpha=(.2+.5*wide)*sin(u*PI);line(w,-140+u*140,w,-140+u*140+22+20*seed(i),i%3?color:'#ffffff',1+2.6*seed(i+3))}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  const slide=62*wide,leafArt=art.leaf.picture,v=art.leaf.view,badge=face(item)||(item.kind&&'room-'+item.kind),h=-RISE*96+3;
  for(const s of sides){
   g.save();g.translate(s*slide,0);g.scale(s,1);g.beginPath();g.rect(0,-150,74,152);g.clip();g.drawImage(leafArt,v.x,v.y,v.w,v.h);g.restore();
   g.save();g.beginPath();g.rect(s>0?slide:-72-slide,-150,72,152);g.clip();g.globalAlpha=(1-wide*.75)*dim;
   hex(s*slide,h,36,'#0a1016e8',color,2.6);emblem(badge,s*slide,h,54,color);g.restore();
  }
  if(wide>.05){g.globalCompositeOperation='lighter';glow(0,-26,96,color,.6*wide,70);g.globalAlpha=wide;emblem(badge,0,h-3*sin(t*2.4),58+6*wide,color);g.globalAlpha=1;glow(0,h,70,color,.5*wide,86)}
  g.restore();
  picture(art.frame,0,0);
  // Room emblem on the lintel, lamps, and what a dangerous gate adds to them
  const top=-RISE*206+2;hex(0,top,20,'#0b1117f2',roomTint[item.kind]||color,2);emblem('room-'+item.kind,0,top,29,roomTint[item.kind]||'#ffffff');
  for(const s of sides){glow(s*87,-78,17,art.lamp,(.3+.2*beat+.3*wide)*dim,62);if(item.near)glow(s*87,-78,34,color,.3,96)}
  if(grim){
   glow(0,top-10,tier==='elite'?84:122,roomTint[item.kind],.2+.16*beat,54);
   g.globalCompositeOperation='lighter';
   for(let i=0;i<(tier==='elite'?7:13);i++){const u=(t*.55+seed(i+x)*3)%1,ex=-100+200*seed(i*3+1)+9*sin(t*2+i);g.globalAlpha=sin(u*PI)*.9;g.fillStyle=i%3?roomTint[item.kind]:'#ffe0b0';g.fillRect(ex,-20-190*u,2.4,3.4)}
   g.globalCompositeOperation='source-over';g.globalAlpha=1;
  }
  if(item.secret)glow(0,h,60,'#c9a4ff',.25+.2*beat,80);
  if(item.locked){g.globalAlpha=.95;for(const s of sides){line(-92*s,-140,92*s,-14,'#0b1015',15);line(-92*s,-140,92*s,-14,'#76838c',8)}hex(0,h,20,'#1a2129','#9aa7af',3);g.fillStyle='#ff5a3c';g.fillRect(-4,h-7,8,14)}
  g.restore();
  // Spray thrown up while the steel breaks through the deck
  if(item.age<1.05){const k=1-item.age/1.05;g.save();g.globalCompositeOperation='lighter';for(let i=0;i<20;i++){const u=(item.age*1.5+seed(i+x)*.5)%1,d=(seed(i*7+2)-.5)*230;g.globalAlpha=k*(1-u);line(x+d,y+6-96*u*(1-u*.6)*(.4+seed(i)),x+d*1.05,y+10-86*u*(.4+seed(i)),i%3?'#a7eef6':'#ffffff',1.4+3*seed(i+5)*k)}g.restore();flame(x,y+4,170,'#8fe6f2',.5*k,34)}
 }

 // ---- rewards ----------------------------------------------------------------------
 function lootFloor(loot,t){
  const color=hue(loot),x=loot.x,y=loot.y*K,k=out((loot.age-.18)/.4);if(k<=0)return;
  g.save();g.globalAlpha=k;glow(x,y,104,color,.42,62);
  ring(x,y,70,'#050a0fb0',6,70*K);ring(x,y,70,color,2.4,70*K);
  g.save();g.translate(x,y);g.scale(1,K);g.rotate(t*.5);for(let i=0;i<6;i++){g.rotate(TAU/6);ring(0,0,61,'#eafcff',2,61,-.14,.14);polygon([70,-5,79,0,70,5],color)}g.restore();
  const u=t*.7%1;g.globalAlpha=k*.5*(1-u);ring(x,y,20+50*u,color,2.4,(20+50*u)*K);g.restore();
 }
 function lootBody(loot,t){
  const color=hue(loot),x=loot.x,y=loot.y*K,fall=clamp(loot.age/.26),drop=(1-fall*fall)*430,h=y-64-5*sin(t*2.6)-drop;
  g.save();g.globalCompositeOperation='lighter';
  const beam=column(color);g.globalAlpha=.62*fall;g.drawImage(beam,x-34,y-330,68,336);g.globalAlpha=.7*fall;g.drawImage(beam,x-9,y-390,18,396);
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  if(loot.age>.26)shadow(x,y,34);
  glow(x,h,66,color,.55);
  // A plate that turns: the rim shows its thickness when it is edge on
  const turn=cos(t*1.35),flat=max(.2,abs(turn)),edge=(1-flat)*7*(turn>0?1:-1);
  hex(x+edge,h,35,'#10171e',color,3,flat);hex(x,h,34,'#0b1218f5',color,3,flat);hex(x,h,28.5,null,'#ffffff42',1.2,flat);
  g.save();g.translate(x,h);g.scale(flat,1);emblem(face(loot),0,0,46,color)||hex(0,0,13,color,null);g.restore();
  g.globalCompositeOperation='lighter';
  for(let i=0;i<9;i++){const u=(t*.42+seed(i))%1,a=i*2.4+t*.8;g.globalAlpha=sin(u*PI)*.9;g.fillStyle=i%3?color:'#fff';g.fillRect(x+cos(a)*(34-14*u),y-8-104*u,2.4,2.4+3*(1-u))}
  g.restore();
 }

 // ---- stations ---------------------------------------------------------------------
 const kindOf=spot=>spot.kind==='event'?spot.event||'monolith':spot.kind;
 const mood={shop:'#ffb45e',camp:'#ff8a3a',vault:'#ffd27a',wreck:'#4ff0dc',altar:'#ff4456',wager:'#ffc27a',wisp:'#7df0dc',ember:'#ff7a30',swap:'#ffb060',siren:'#58d8e4',monolith:'#ff6a2a',spring:'#54e8da',pawn:'#ffb060'};
 function standFloor(spot,t){
  const color=mood[kindOf(spot)]||'#ffb45e',x=spot.x,y=spot.y*K,k=out(spot.age/.5),live=!spot.used,near=spot.near&&live;
  g.save();g.globalAlpha=k;glow(x,y+16,230,color,(live?.32:.14)+.03*sin(t*3),130);
  if(live){
   g.translate(x,y);g.scale(1,K);g.rotate(near?t*.4:PI/4);
   for(let i=0;i<4;i++){g.rotate(PI/2);ring(0,0,86,'#05090db8',near?9:7,86,-.34,.34);ring(0,0,86,near?'#ffffff':color,near?4:2.4,86,-.32,.32)}
   g.globalAlpha=k*(near?.5:.22);ring(0,0,86,color,1.4);
  }
  g.restore();
 }
 function fire(x,y,s,t){
  g.save();g.globalCompositeOperation='lighter';
  for(let layer=0;layer<3;layer++){
   const n=[7,5,4][layer],color=['#ff4a14b8','#ff9a2eb8','#fff0b8c8'][layer];
   for(let i=0;i<n;i++){
    const o=(i-(n-1)/2)/n,u=(t*(1.25+layer*.3)+seed(i+layer*7))%1,h=s*(1.25-layer*.3)*(.55+.45*sin(t*9+i*2.1+layer)**2)*(1-abs(o)*.9),w=s*(.23-layer*.05),bx=x+o*s*.86,sway=sin(t*6.2+i*1.7)*s*.1;
    g.globalAlpha=.62;g.beginPath();g.moveTo(bx-w,y);g.bezierCurveTo(bx-w*1.2,y-h*.42,bx+sway*.4,y-h*.55,bx+sway,y-h);g.bezierCurveTo(bx+w*.5+sway*.3,y-h*.55,bx+w*1.2,y-h*.36,bx+w,y);g.fillStyle=color;g.fill();
    if(!layer){g.globalAlpha=(1-u);g.fillStyle='#ffb45e';g.fillRect(x+o*s*1.4+sin(t*3+i)*7,y-s*(.6+1.9*u),2.2,2.2)}
   }
  }
  g.restore();glow(x,y-s*.34,s*1.5,'#ff8a2e',.55+.08*sin(t*13));glow(x,y,s*4.4,'#ff7a2a',.2+.03*sin(t*9.4),s*2.4);
 }
 function stand(spot,t){
  const kind=kindOf(spot),art=standArt(kind,kind==='vault'&&spot.used),x=spot.x,y=spot.y*K,color=mood[kind]||'#ffb45e',beat=.5+.5*sin(t*2.6);
  g.save();g.globalAlpha=out(spot.age/.4+.2);picture(art,x,y);
  if(kind==='camp')fire(x,y-30,spot.used?20:34,t);
  else if(kind==='shop'){for(const [lx,s] of [[-74,1],[-26,.8],[26,.8],[74,1]])glow(x+lx+sin(t*1.4+lx)*1.4,y+58*K-88*RISE,34*s,'#ffb45e',.62+.1*sin(t*7+lx))}
  else if(kind==='vault'){if(spot.used){glow(x,y-52,120,color,.6+.12*beat,96);for(let i=0;i<12;i++){const u=(t*.5+seed(i))%1;g.globalAlpha=sin(u*PI);g.fillStyle=i%2?'#ffe9b8':'#5fe6ff';g.fillRect(x-60+120*seed(i+4),y-40-110*u,2.6,2.6)}}else glow(x,y+52*K-50*RISE,30,color,.4+.4*beat)}
  else{
   const at={wreck:[6,-8,64],altar:[0,-36,74],wager:[0,-78,50],wisp:[0,-58,74],ember:[-34,2,56],swap:[0,-66,50],siren:[0,-72,72],monolith:[0,-66,78],spring:[0,-16,82],pawn:[64,-48,44]}[kind]||[0,-50,60];
   if(!spot.used)glow(x+at[0],y+at[1],at[2],color,.34+.22*beat,at[2]*1.15);
   if(kind==='wisp'&&!spot.used)for(let i=0;i<5;i++){const a=t*.9+i*TAU/5;glow(x+cos(a)*54,y-52+sin(a*1.3)*22,9,color,.9)}
   if(kind==='ember')fire(x-34,y+26*K-12,9,t);
   if(kind==='spring'||kind==='wisp'){const u=t*.6%1;g.globalAlpha=.6*(1-u);ring(x,y,14+44*u,'#d6fff8',1.8,(14+44*u)*K)}
   if(kind==='altar'&&!spot.used){g.globalCompositeOperation='lighter';for(let i=0;i<8;i++){const u=(t*.35+seed(i))%1;g.globalAlpha=sin(u*PI)*.8;g.fillStyle='#ff6474';g.beginPath();g.arc(x-46+92*seed(i+3),y-40-60*u,1.4+1.6*seed(i),0,TAU);g.fill()}}
   if(kind==='monolith'&&!spot.used){g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const u=(t*.4+i/3)%1;g.globalAlpha=.4*(1-u);ring(x,y,60+70*u,color,2.4,(60+70*u)*K)}}
  }
  g.restore();
 }

 // ---- champions --------------------------------------------------------------------
 // Small signs on a plate above the head. Each one has its own outline, not only its own colour.
 const signs={
  swift:s=>{for(const d of [-5,3])polygon([d-4,-6,d+1,-6,d+6,0,d+1,6,d-4,6,d+1,0],s)},
  shell:s=>{polygon([-7,-6,0,-8,7,-6,6,3,0,8,-6,3],null,s,2.6);line(0,-6,0,6,s,2)},
  burst:s=>{const p=[];for(let i=0;i<16;i++){const a=i*TAU/16,r=i%2?3.4:8.6;p.push(cos(a)*r,sin(a)*r)}polygon(p,s)},
  storm:s=>polygon([1,-9,-6,1,-1,1,-3,9,6,-2,1,-2,4,-9],s),
  leech:s=>{g.beginPath();g.moveTo(0,-9);g.bezierCurveTo(7,-1,7,2,6,4);g.arc(0,3.6,6,0,PI);g.bezierCurveTo(-7,2,-7,-1,0,-9);g.fillStyle=s;g.fill()},
  frost:s=>{for(let i=0;i<3;i++){const a=i*PI/3;line(-cos(a)*8.6,-sin(a)*8.6,cos(a)*8.6,sin(a)*8.6,s,2.3)}ring(0,0,4,s,1.6)},
  split:s=>{for(const d of sides)polygon([d*2,0,d*8,-7,d*8,7],s);line(0,-8,0,8,s,2)},
  ward:s=>{hex(0,0,8.6,null,s,2.4);hex(0,0,3.4,s,null)}
 };
 function championFloor(o,t){
  const list=o.champion.affixes,x=o.x,y=o.y*K,r=o.r+30,first=affixTint[list[0]],k=clamp(1-o.spawn*2);
  if(k<=0||o.dead)return;
  g.save();g.globalAlpha=k;glow(x,y,r*1.7,first,.3+.06*sin(t*3),r*1.1);
  if(list.includes('frost')){
   const R=o.champion.radius||196,c=affixTint.frost;g.save();g.globalAlpha*=.16;g.beginPath();g.ellipse(x,y,R,R*K,0,0,TAU);g.fillStyle=c;g.fill();g.restore();
   ring(x,y,R,'#06131cc8',6,R*K);ring(x,y,R,c,2.8,R*K);
   g.save();g.translate(x,y);g.scale(1,K);g.rotate(-t*.14);for(let i=0;i<18;i++){g.rotate(TAU/18);polygon([R,-3.4,R-(i%3?13:24),0,R,3.4],i%3?c:'#eefaff')}g.restore();
  }
  g.translate(x,y);g.scale(1,K);
  ring(0,0,r,'#05090ecc',8);
  const n=list.length;for(let i=0;i<n;i++){const a=t*.8+i*TAU/n,c=affixTint[list[i]];ring(0,0,r,c,4.2,r,a+.1,a+TAU/n-.1);const q=a+TAU/n/2;polygon([cos(q)*(r+15),sin(q)*(r+15),cos(q-.12)*(r+1),sin(q-.12)*(r+1),cos(q+.12)*(r+1),sin(q+.12)*(r+1)],c)}
  if(list.includes('burst')){const u=t*1.5%1;g.globalAlpha=k*(1-u);ring(0,0,r*(.4+.6*u),affixTint.burst,5);g.globalAlpha=k*.8;for(let i=0;i<5;i++){const a=i*TAU/5+.4;let px=cos(a)*12,py=sin(a)*12;for(let j=1;j<4;j++){const q=a+(seed(i*5+j)-.5)*.7,d=12+j*(r-16)/3.2;line(px,py,cos(q)*d,sin(q)*d,'#ff7a3c',3.4-j*.7);px=cos(q)*d;py=sin(q)*d}}}
  if(list.includes('leech')){g.globalAlpha=k*.85;for(let i=0;i<4;i++){const a=i*PI/2-t*1.1;g.beginPath();g.moveTo(cos(a)*(r+44),sin(a)*(r+44));g.quadraticCurveTo(cos(a+.7)*(r+16),sin(a+.7)*(r+16),cos(a+1.15)*(r-12),sin(a+1.15)*(r-12));g.strokeStyle=affixTint.leech;g.lineWidth=3.4;g.setLineDash([12,8]);g.lineDashOffset=-t*60;g.stroke();g.setLineDash([])}}
  if(list.includes('split')){g.globalAlpha=k*.8;for(const s of sides){const q=(r+22)*s*(1+.05*sin(t*3));ring(q,0,17,affixTint.split,3);ring(q,0,8,affixTint.split,2);line(q-s*17,0,s*r,0,affixTint.split,2)}}
  g.restore();
 }
 function championAir(o,t){
  const list=o.champion.affixes,x=o.x,y=o.y*K,k=clamp(1-o.spawn*2),top=y-lift(o);if(k<=0||o.dead)return;
  g.save();g.globalAlpha=k;
  if(list.includes('swift')){g.globalCompositeOperation='lighter';const a=o.moving?atan2((o.vy||sin(o.a))*K,o.vx||cos(o.a)):o.a;for(let i=0;i<6;i++){const u=(t*3+seed(i))%1,h=-18-(top-y)*-.72*seed(i+3),n=(i-2.5)*7;g.globalAlpha=k*.7*sin(u*PI);const sx=x-cos(a)*(26+54*u)-sin(a)*n,sy=y+h-sin(a)*(26+54*u)*.6;line(sx,sy,sx-cos(a)*30,sy-sin(a)*18,affixTint.swift,2.2)}g.globalAlpha=k;g.globalCompositeOperation='source-over'}
  if(list.includes('storm'))for(let i=0;i<3;i++){const n=floor(t*9)+i*13;if(seed(n)<.35)continue;const a=seed(n+1)*TAU,r=o.r+16;let px=x+cos(a)*r,py=y+sin(a)*r*K-12;for(let j=1;j<5;j++){const qx=x+cos(a+j*.22)*r*(1-j*.12)+(seed(n+j)-.5)*16,qy=y+sin(a)*r*K-12-j*(y-top)*.19;line(px,py,qx,qy,'#7a4dff90',6);line(px,py,qx,qy,'#efe4ff',2);px=qx;py=qy}}
  if(list.includes('shell'))for(let i=0;i<4;i++){const a=t*.9+i*PI/2,front=sin(a)>0;g.globalAlpha=k*(front?.95:.4);const px=x+cos(a)*(o.r+20),py=(y+top)/2+sin(a)*10;polygon([px-9*abs(sin(a))-2,py-12,px+9*abs(sin(a))+2,py-12,px+8*abs(sin(a))+2,py+6,px,py+14,px-8*abs(sin(a))-2,py+6],'#5d6c7ce0',affixTint.shell,2)}
  g.globalAlpha=k;
  if(o.champion.guard>0){
   const h=(y-top)*.62,cy=y-h*.78,w=max(56,o.r*1.7),fade=clamp(o.champion.guard*3);g.globalAlpha=k*fade;glow(x,cy,w*1.4,affixTint.ward,.5);
   hex(x,cy,h+16,'#ffd66b24','#fff2c4',3.4,w/(h+16)*1.1);g.globalAlpha=k*fade*.5;for(let i=0;i<5;i++){const u=(t*.8+i/5)%1;line(x-w*.8,cy+h-2*h*u,x+w*.8,cy+h-2*h*u,'#ffe9a6',1.6)}g.globalAlpha=k;
  }
  // Affix plates in a row over the bar
  const gap=27,left=x-(list.length-1)*gap/2,py=top-46;
  list.forEach((id,i)=>{const px=left+i*gap;hex(px,py,14.5,'#0a1016f0',affixTint[id],2.4);g.save();g.translate(px,py);g.scale(.92,.92);signs[id]?.(affixTint[id]);g.restore()});
  g.restore();
 }
 function wardenFloor(o,t){
  const x=o.x,y=o.y*K,k=clamp(1-o.spawn*1.6),angry=o.ward2?.phase===2,c=angry?'#ff3a24':'#ff6a2a',r=o.r+54;if(k<=0||o.dead)return;
  g.save();g.globalAlpha=k;glow(x,y,r*2.1,c,.36+.08*sin(t*(angry?7:3)),r*1.35);g.translate(x,y);g.scale(1,K);
  g.beginPath();g.arc(0,0,r+10,0,TAU);g.fillStyle='#0a06067a';g.fill();
  ring(0,0,r+10,'#08050abf',11);ring(0,0,r+10,c,3);
  g.save();g.rotate(t*.22);for(let i=0;i<8;i++){g.rotate(PI/4);ring(0,0,r-4,'#ffb27a',6,r-4,-.24,.24);polygon([r+34,0,r+12,-9,r+17,0,r+12,9],c,'#180806',1.4)}g.restore();
  g.save();g.rotate(-t*.34);for(let i=0;i<4;i++){g.rotate(PI/2);line(r*.42,0,r-14,0,c,3);line(r*.42,-7,r*.42,7,c,3)}g.restore();
  g.restore();
 }
 function wardenAir(o,t){
  const x=o.x,y=o.y*K,k=clamp(1-o.spawn*1.6),angry=o.ward2?.phase===2,h=lift(o);if(k<=0||o.dead)return;
  g.save();g.globalCompositeOperation='lighter';const n=angry?22:13;
  for(let i=0;i<n;i++){const u=(t*(.32+.4*seed(i))+seed(i+5))%1,a=i*2.4+t*.3,d=o.r+34*(1-u);g.globalAlpha=k*sin(u*PI)*.9;g.fillStyle=i%4?'#ff7a2e':'#ffe0ae';g.fillRect(x+cos(a)*d,y+sin(a)*d*K-u*h*1.15,2.8,3.8)}
  g.globalAlpha=k*.3;for(const s of sides){const b=column(angry?'#ff3a24':'#ff7a2e');g.drawImage(b,x+s*(o.r+26)-13,y-h*1.15,26,h*1.17)}
  g.restore();
 }

 // ---- the tide of the run ----------------------------------------------------------
 function flow(run,t,dt){
  const f=run.rogue.flow||{level:0,value:0},want=f.level||0;
  flowLevel+=(want-flowLevel)*(1-Math.exp(-dt*7));flowValue+=((f.value||0)-flowValue)*(1-Math.exp(-dt*8));
  if(flowLevel<.04||run.p.hp<=0)return;
  const x=run.p.x,y=run.p.y*K,teal='#56f0dc',strong=clamp(flowLevel/3);
  g.save();glow(x,y,70+22*flowLevel,teal,.12+.05*flowLevel,(70+22*flowLevel)*.6);g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let i=0;i<Math.ceil(flowLevel-.04);i++){
   const live=clamp(flowLevel-i),r=62+i*15,dir=i%2?-1:1,spin=t*(1.5+i*.45)*dir+i*2.1,n=22,len=1.5+.5*strong+(i===Math.floor(flowLevel)-1?flowValue*.8:0);
   for(let j=0;j<n;j++){
    const u=j/n,a=spin+len*u*dir,b=spin+len*(u+1/n)*dir,w=sin(u*PI)**.8*(2.4+i*1.4)*live,z=3*sin(a*3+t*4);
    g.globalAlpha=live*sin(u*PI)*.85;g.strokeStyle=i===2?'#e9fffb':teal;g.lineWidth=w;g.beginPath();g.moveTo(x+cos(a)*r,y+sin(a)*r*K+z);g.lineTo(x+cos(b)*r,y+sin(b)*r*K+3*sin(b*3+t*4));g.stroke();
   }
  }
  if(flowLevel>2.4)for(let i=0;i<8;i++){const u=(t*.8+seed(i))%1,a=i*2.4;g.globalAlpha=.7*sin(u*PI);g.fillStyle='#c9fff6';g.fillRect(x+cos(a)*(58+20*seed(i)),y+sin(a)*44*K-54*u,2,3)}
  g.restore();
 }

 // ---- moments ----------------------------------------------------------------------
 const span={gateOpen:.9,gateChosen:.7,lootDrop:.75,lootTaken:.8,stationOpen:.7,roomClear:1.5,flowUp:.7,flowLost:.55,champion:1.1,wardenEnter:1.8,wardenPhase:1.4,crystal:.95,relicGain:1.2,boonProc:.5,thunder:.42,revive:1.2,purchase:.6};
 const procTint={fire:'#ff7a3c',ice:'#7fe0ff',bolt:'#b795ff',blood:'#ff5d7d',shield:'#ffd66b',star:'#a8c4ff'};
 function events(run,list){
  if(!run.rogue)return;
  if(seen!==run){seen=run;fx.length=0;flowLevel=run.rogue.flow?.level||0}
  for(const e of list){
   if(e.type==='roomEnter')fx.length=0;
   if(!span[e.type]||!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;
   if(fx.length>46)fx.shift();
   fx.push({type:e.type,x:e.x,y:e.y,age:e.type==='lootDrop'?-.24:0,r:e.r||0,kind:e.kind,school:e.school,amount:e.amount||0,color:e.color,relic:e.relic,level:e.level||0,n:fx.length*17+floor(e.x)});
  }
 }
 function procFloor(o,u){
  const c=procTint[o.kind]||'#fff',r=o.r||90,k=1-u,open=out(u*1.7),x=o.x,y=o.y*K;
  g.save();g.translate(x,y);g.scale(1,K);g.globalAlpha=min(1,k*2.2);glow(0,0,r*1.25,c,.75*k,r*1.25);
  if(o.kind==='fire'){for(let i=0;i<16;i++){const a=i*TAU/16+o.n,q=r*open*(.82+.18*seed(i+o.n)),w=.16*k;polygon([cos(a-w)*q*.62,sin(a-w)*q*.62,cos(a)*q,sin(a)*q,cos(a+w)*q*.62,sin(a+w)*q*.62],i%3?c:'#ffe2a6')}ring(0,0,r*open,c,7*k)}
  else if(o.kind==='ice'){for(let i=0;i<12;i++){const a=i*TAU/12+o.n,q=r*open;polygon([cos(a)*q,sin(a)*q,cos(a-.08)*q*.55,sin(a-.08)*q*.55,cos(a)*q*.34,sin(a)*q*.34,cos(a+.08)*q*.55,sin(a+.08)*q*.55],i%2?'#d9f6ffd0':c)}ring(0,0,r*open,'#dff8ff',3*k)}
  else if(o.kind==='bolt'){for(let i=0;i<7;i++){const a=i*TAU/7+o.n;let px=0,py=0;for(let j=1;j<5;j++){const q=r*open*j/4,b=a+(seed(i*9+j+floor(u*9))-.5)*.5,nx=cos(b)*q,ny=sin(b)*q;line(px,py,nx,ny,c,6*k);line(px,py,nx,ny,'#fff',2*k);px=nx;py=ny}}}
  else if(o.kind==='blood'){for(let i=0;i<3;i++){const a=i*TAU/3+o.n+u*3;ring(0,0,r*(.5+.5*open),c,15*k,r*(.5+.5*open),a,a+1.3);ring(0,0,r*(.5+.5*open)-3,'#ffd9df',3*k,r*(.5+.5*open)-3,a+.2,a+1.1)}}
  else if(o.kind==='shield'){for(const q of [1,.8]){const p=[];for(let i=0;i<6;i++)p.push(cos(i*PI/3)*r*open*q,sin(i*PI/3)*r*open*q);polygon(p,null,q<1?'#fff4cf':c,(q<1?2:8)*k)}}
  else{for(let i=0;i<4;i++){g.save();g.rotate(i*PI/2+PI/4);polygon([0,-7*k,r*open*1.1,0,0,7*k],i%2?c:'#ffffff');g.restore()}ring(0,0,r*open,c,4*k)}
  g.restore();
 }
 function momentsFloor(run,t){
  for(const o of fx){
   const life=span[o.type],u=o.age/life;if(u<0)continue;const k=1-u,x=o.x,y=o.y*K;
   g.save();
   if(o.type==='roomClear'){const r=60+980*out(u*1.05);g.globalAlpha=.8*k*k;glow(x,y,r*.5,'#56f0dc',.18*k,r*.34);ring(x,y,r,'#56f0dc',20*k+1,r*K);ring(x,y,r-9,'#eafffb',4*k+.6,(r-9)*K);ring(x,y,r*.74,'#56f0dc80',7*k,r*.74*K)}
   else if(o.type==='gateOpen'){for(const gate of run.rogue.gates||[]){const r=70+90*out(u*1.4);g.globalAlpha=.6*k;ring(gate.x,gate.y*K+4,r,'#bff3f8',5*k,r*.36)}}
   else if(o.type==='lootDrop'){const c=hue({type:o.kind,school:o.school}),r=24+118*out(u*1.4);g.globalAlpha=k;ring(x,y,r,c,11*k,r*K);ring(x,y,r-5,'#fff',3*k,(r-5)*K);flame(x,y,120,c,.8*k,74)}
   else if(o.type==='wardenEnter'||o.type==='wardenPhase'){for(let i=0;i<3;i++){const q=clamp(u*1.5-i*.16);if(q<=0)continue;const r=50+330*out(q);g.globalAlpha=(1-q)*.95;ring(x,y,r,i%2?'#ffb27a':'#ff4a24',(20-i*5)*(1-q)+1,r*K)}}
   else if(o.type==='champion'){const r=36+130*out(u*1.4);g.globalAlpha=k;ring(x,y,r,'#ff8a3c',9*k,r*K);ring(x,y,r*.7,'#ffe0b0',3*k,r*.7*K)}
   else if(o.type==='flowUp'||o.type==='flowLost'){const up=o.type==='flowUp',r=up?40+90*out(u*1.5):120-70*out(u),c=up?'#56f0dc':'#ff5d7d';g.globalAlpha=k*.9;ring(run.p.x,run.p.y*K,r,c,(up?6+2*o.level:4)*k,r*K)}
   else if(o.type==='stationOpen'||o.type==='relicGain'||o.type==='revive'){const r=86*out(u*1.5),c=o.type==='revive'?'#7effc2':'#ffd27a';g.globalAlpha=k;ring(x,y,r,c,7*k,r*K);ring(x,y,r*.8,'#fff8e0',2*k,r*.8*K)}
   else if(o.type==='boonProc')procFloor(o,u);
   g.restore();
  }
 }
 function momentsAir(run,t){
  const p=run.p,px=p.x,py=p.y*K-62;
  for(const o of fx){
   const life=span[o.type],u=o.age/life;if(u<0)continue;const k=1-u,x=o.x,y=o.y*K;
   g.save();g.globalCompositeOperation='lighter';
   if(o.type==='crystal'||o.type==='lootTaken'){
    // Shards leap from the source and stream into her
    const loot=o.type==='lootTaken',c=loot?hue({type:o.kind,school:o.school}):'#5fe6ff',n=loot?16:clamp(4+floor(o.amount/4),4,14);
    if(loot)flame(x,y-60,110*(.4+out(u*2)),c,.9*k*k,110);
    for(let i=0;i<n;i++){const s=seed(i+o.n),q=clamp(u*1.35-s*.3);if(q<=0||q>=1)continue;const a=i*2.4,out_=1-(1-q)**2,sx=x+cos(a)*46*sin(q*PI),sy=y-40+sin(a)*26*sin(q*PI)-44*sin(q*PI),e=q*q*(3-2*q),qx=sx+(px-x)*e*out_,qy=sy+(py-y+40)*e*out_,w=(loot?5:6)*(1-q*.4);g.globalAlpha=1;polygon([qx,qy-w*1.5,qx+w*.75,qy,qx,qy+w*1.5,qx-w*.75,qy],i%3?c:'#ffffff');if(i%2===0)glow(qx,qy,13,c,.7)}
    if(u>.6)glow(px,py,60,c,.6*sin((u-.6)/.4*PI));
   }else if(o.type==='gateChosen'){const c=roomTint[o.kind]||'#8fe6f2',b=column(c);g.globalAlpha=k;g.drawImage(b,x-120*k,y-420,240*k,430);flame(x,y-70,230*out(u*2),'#ffffff',.55*k,190)}
   else if(o.type==='gateOpen')for(const gate of run.rogue.gates||[])flame(gate.x,gate.y*K-10,150,'#8fe6f2',.35*k,60);
   else if(o.type==='relicGain'||o.type==='revive'){const c=o.type==='revive'?'#7effc2':'#ffd27a';g.globalAlpha=k;g.drawImage(column(c),px-50*k,py-300,100*k,370);if(o.relic){g.globalCompositeOperation='source-over';const h=py-104-30*out(u*2);g.globalAlpha=min(1,k*2.4);hex(px,h,30,'#0b1218f0',c,3);emblem('relic-'+o.relic,px,h,42,c)}}
   else if(o.type==='flowUp'){g.globalAlpha=k;for(let i=0;i<10;i++){const a=i*TAU/10+o.n,d=50+30*u;line(px+cos(a)*d,p.y*K+sin(a)*d*K-70*u,px+cos(a)*d,p.y*K+sin(a)*d*K-70*u-22*k,'#8ffbe8',2.4*k)}}
   else if(o.type==='flowLost'){g.globalAlpha=k*.8;for(let i=0;i<8;i++){const a=i*TAU/8,d=54+22*u;g.fillStyle='#ff8a9e';g.fillRect(px+cos(a)*d,p.y*K+sin(a)*d*K-30+64*u*u,3,3)}}
   else if(o.type==='wardenEnter'||o.type==='wardenPhase'){const b=column('#ff5a2a');for(let i=0;i<5;i++){const d=(i-2)*74;g.globalAlpha=k*k*.75;g.drawImage(b,x+d-17,y-430+abs(i-2)*50,34,440-abs(i-2)*50)}flame(x,y-70,220,'#ff6a2a',.6*k*k,170)}
   else if(o.type==='champion'){g.globalAlpha=k*.8;g.drawImage(column('#ff8a3c'),x-26*k,y-330,52*k,336)}
   else if(o.type==='stationOpen'||o.type==='purchase')for(let i=0;i<10;i++){const a=i*2.4,q=out(u);g.globalAlpha=k;g.fillStyle=i%2?'#ffd27a':'#fff4d6';g.fillRect(x+cos(a)*80*q,y-40+sin(a)*40*q-60*q,3,3)}
   else if(o.type==='boonProc'&&o.kind==='star'&&u<.4){const q=u/.4;line(x+60*(1-q),y-260*(1-q),x+90*(1-q),y-260*(1-q)-90,'#cfe0ff',5*(1-q)+1);glow(x+60*(1-q),y-260*(1-q),26,'#cfe0ff',.9)}
   g.restore();
  }
 }

 // ---- shared light pictures ---------------------------------------------------------
 const cache=new Map(),keep=(key,w,h,draw)=>{if(!cache.has(key)){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));cache.set(key,c)}return cache.get(key)};
 const column=c=>keep('column'+c,64,256,q=>{const a=q.createLinearGradient(0,0,0,256);a.addColorStop(0,c+'00');a.addColorStop(.55,c+'55');a.addColorStop(.95,c+'e0');a.addColorStop(1,c+'60');q.fillStyle=a;q.fillRect(0,0,64,256);q.globalCompositeOperation='destination-in';const b=q.createLinearGradient(0,0,64,0);b.addColorStop(0,'#0000');b.addColorStop(.5,'#000f');b.addColorStop(1,'#0000');q.fillStyle=b;q.fillRect(0,0,64,256)});
 const pool=c=>keep('pool'+c,256,128,q=>{q.beginPath();q.moveTo(74,0);q.lineTo(182,0);q.lineTo(250,128);q.lineTo(6,128);q.closePath();const a=q.createLinearGradient(0,0,0,128);a.addColorStop(0,c+'d0');a.addColorStop(.4,c+'58');a.addColorStop(1,c+'00');q.fillStyle=a;q.filter='blur(5px)';q.fill()});
 const shade=()=>keep('shade',256,80,q=>{q.scale(1,80/256);const a=q.createRadialGradient(128,128,0,128,128,128);a.addColorStop(0,'#02060ad0');a.addColorStop(.6,'#02060a70');a.addColorStop(1,'#02060a00');q.fillStyle=a;q.fillRect(0,0,256,256)});
 const curtains=new Map(),curtain=c=>{if(!curtains.has(c)){const a=g.createLinearGradient(0,-140,0,0);a.addColorStop(0,'#0f3a44');a.addColorStop(.45,'#1f8796');a.addColorStop(.86,c);a.addColorStop(1,'#f4ffff');curtains.set(c,a)}return curtains.get(c)};

 return {
  events,
  // Under the fighters
  floor(run,t,dt,flashes){
   low=flashes===false;const s=run.rogue;if(!s)return;
   for(let i=fx.length-1;i>=0;i--)if((fx[i].age+=dt)>=span[fx[i].type])fx.splice(i,1);
   for(const item of s.gates||[])gateFloor(item,t);
   if(s.station)standFloor(s.station,t);
   if(s.loot&&!s.loot.taken)lootFloor(s.loot,t);
   for(const o of run.enemies){if(o.warden)wardenFloor(o,t);if(o.champion)championFloor(o,t)}
   flow(run,t,dt);momentsFloor(run,t);
  },
  // Upright things, to be sorted among the fighters by y
  bodies(run,t,dt){
   const s=run.rogue,list=[];if(!s)return list;
   for(const item of s.gates||[])list.push({y:item.y,x:item.x,wide:104,paint:()=>gate(item,t,dt,s.phase==='leave',s.gates.length>3?.92:1)});
   if(s.station)list.push({y:s.station.y,x:s.station.x,wide:130,paint:()=>stand(s.station,t)});
   if(s.loot&&!s.loot.taken)list.push({y:s.loot.y,x:s.loot.x,wide:0,paint:()=>lootBody(s.loot,t)});
   return list;
  },
  // Above the fighters
  air(run,t){
   if(!run.rogue)return;
   for(const o of run.enemies){if(o.warden)wardenAir(o,t);if(o.champion)championAir(o,t)}
   momentsAir(run,t);
  },
  clear(){fx.length=0;seen=null;flowLevel=0}
 };
}
// Warm the pictures the next minutes need, in idle time.
export function prepareRogue(){for(const name of ['plain','calm','elite','warden','boss'])gateArt(name);for(const kind of ['shop','camp','vault'])standArt(kind)}
