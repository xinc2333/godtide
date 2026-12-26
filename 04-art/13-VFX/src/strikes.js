// Strikes of the sluice machines: light gathering on the weapon while it is raised, the smear it
// leaves on the way down, and the mark it makes when it lands. Every machine keeps to its own
// paint; orange stays with the courier. Marks never outline a danger area, the deck already does.
import {foes} from '../../10-Character/src/costume.js';
const {sin,cos,PI,max,min,hypot,atan2,abs}=Math,TAU=PI*2;
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const paints={
 rivet:{main:'#ffbe1c',hot:'#fff1bd',deep:'#8a4b00'},hound:{main:'#ff2b48',hot:'#ffd6d2',deep:'#6d0616'},
 lantern:{main:'#bfe83c',hot:'#fbffdc',deep:'#3d5c0d'},plated:{main:'#9a72ff',hot:'#efe8ff',deep:'#35207f'},
 warden:{main:'#ffd23a',hot:'#fffbe0',deep:'#4a3c00'},judge:{main:'#ff2f52',hot:'#ffe6bf',deep:'#5a0820'}
};
export const breed=o=>o.crown?'judge':o.warden?'warden':o.kind===1?'hound':o.kind===2?'lantern':o.shellMax?'plated':'rivet';
export const paintOf=o=>!o||!o.sluice?null:paints[breed(o)];
// Who drew the danger area that just went off. The gate warden's far strikes carry no owner.
export function striker(run,{x,y}){
 const zone=run.hazards.find(o=>o.done&&o.x===x&&o.y===y);
 return zone&&{afar:!!zone.warden,paint:zone.warden?paints.warden:paintOf(run.enemies.find(o=>o.id===zone.source))}
}
export const hullOf=o=>{const c=foes[breed(o)]||{plate:0x2a4175,hull:0x111a30};return [hex(c.plate),hex(c.hull)]};
// What each clip does on its contact frame.
const deeds={74:'hammer',75:'sweep',76:'hammer',80:'pounce',81:'pounce',82:'bite',89:'swap',92:'bash',93:'rush',98:'volley',99:'cleave',103:'toll',104:'toll',105:'volley',106:'rise'};

export function createStrikes({g,K,glow,flame,ring,polygon,line,burst,clamp,shake}){
 let tracks=new Map(),marks=[],later=[],clock=0,calm=1,rich=true;
 const noise=n=>{const x=sin(n*127.1)*43758.5453;return x-Math.floor(x)};
 function clear(){tracks.clear();marks.length=later.length=0}
 function mark(type,span,x,y,a,s,paint,extra){if(marks.length<40)marks.push({type,span,x,y,a,s,paint,age:0,seed:x*.13+y*.31,...extra})}
 function strike(o,deed,tool,fit,player,wings){
  const paint=paintOf(o),a=o.a,s=fit.scale/2.4,ux=cos(a),uy=sin(a),near=clamp(1.25-hypot(o.x-player.x,o.y-player.y)/760);
  const at=d=>[o.x+ux*d*s,(o.y+uy*d*s)*K];
  if(deed==='cleave'){
   const [x,y]=at(218);mark('crater',.7,x,y,a,s*.62,paint,{hull:hullOf(o)});mark('burst',.18,x,y-10*s,a,s*.9,paint);
   burst(x,y-8,24,paint.hot,520,-PI*.5,1.1);shake(8*near)
  }else if(deed==='plunge'||deed==='toll'){
   const [x,y]=at(74),k=deed==='plunge'?1.42:.8;mark('crater',.8,x,y,a,s*k,paint,{hull:hullOf(o)});mark('burst',.2,x,y-16*s,a,s*k*.8,paint);
   burst(x,y-8,deed==='plunge'?34:16,paint.hot,560,-PI*.5,1.4);shake((deed==='plunge'?10:6)*near)
  }else if(deed==='rise'){
   const [x,y]=at(96);mark('wedge',.3,x,y,a,s*.5,paint);if(tool)burst(tool[0],tool[1],20,paint.hot,520,atan2(uy*K,ux)-.35,.6,true);shake(6*near)
  }else if(deed==='volley'){
   for(const [x,y] of wings||[]){mark('muzzle',.24,x,y,atan2(uy*K,ux),s*.62,paint);burst(x,y,9,paint.main,380,atan2(uy*K,ux),.7,true)}shake(4*near)
  }else if(deed==='hammer'){
   const [x,y]=at(o.warden?116:128),k=o.warden?1.5:1;
   mark('crater',.62,x,y,a,s*k,paint,{hull:hullOf(o)});mark('burst',.16,x,y-14*s,a,s*k*1.1,paint);
   burst(x,y-8,o.warden?22:13,paint.main,o.warden?420:330,-PI*.5,1.15);shake((o.warden?8:4.6)*near)
  }else if(deed==='sweep'){
   mark('gust',.24,o.x,o.y*K,a,s*(o.warden?1.18:1),paint,{lift:46*s});shake(2.4*near);
   if(tool)burst(tool[0],tool[1],9,paint.main,360,atan2(uy*K,ux),.7,true)
  }else if(deed==='bash'){
   mark('wedge',.24,o.x,o.y*K,a,s,paint);const p=tool||at(110);mark('burst',.15,p[0],p[1],a,s*.95,paint);
   burst(p[0],p[1],12,paint.hot,430,atan2(uy*K,ux),.5,true);shake(3.6*near)
  }else if(deed==='rush'||deed==='pounce'){
   const beast=deed==='pounce',time=beast?max(.16,o.rush||.3):.27;
   mark('kick',.42,o.x-ux*30*s,(o.y-uy*30*s)*K,a+PI,s,paint);
   later.push({t:time,o,run(spot){
    const x=o.x+ux*(beast?30:20)*s,y=(o.y+uy*(beast?30:20)*s)*K;
    if(beast){mark('claws',.5,x,y,a,s,paint);mark('kick',.34,x,y,a,s*.8,paint);shake(1.6*near)}
    else if(spot){mark('burst',.16,spot[0],spot[1],a,s*.8,paint);burst(spot[0],spot[1],12,paint.hot,380);shake(2.6*near)}
   }})
  }else if(deed==='bite'&&tool)mark('jaws',.2,tool[0]+ux*22*s,tool[1]+uy*22*s*K,atan2(uy*K,ux),s,paint);
  else if(deed==='lamp'&&tool){mark('muzzle',.2,tool[0],tool[1],atan2(uy*K,ux),s,paint);burst(tool[0],tool[1],10,paint.main,330,atan2(uy*K,ux),.8,true)}
  else if(deed==='swap')mark('muzzle',.3,o.x,o.y*K-fit.strike,0,s*1.5,paint);
 }
 // Reads the pose that is on screen, once per displayed frame.
 function update(run,locate,fitOf,dt,settings){
  clock+=dt;calm=settings.flashes===false?.45:1;rich=settings.quality!=='low';
  const seen=new Set();
  for(const o of run.enemies){
   const paint=paintOf(o);if(!paint||o.dead||o.spawn>.22)continue;
   seen.add(o.id);
   const m=o.motion,spot=locate(o),tool=spot?.tool,wings=spot?.wings,fit=fitOf(o);
   let st=tracks.get(o.id);if(!st)tracks.set(o.id,st={m,age:m?.age||0,trail:[],heat:0});
   for(const q of st.trail)q.age+=dt;while(st.trail.length&&st.trail[0].age>.13)st.trail.shift();
   const free=!(o.stun>0||o.freeze>0),opens=m&&!m.loop?m.id===77?'hammer':m.id===87?'lamp':m.id===101?'plunge':'':'';
   if(m&&free){
    if(m!==st.m){if(opens)strike(o,opens,tool,fit,run.p)}
    else if(!m.loop&&st.age<m.contact&&m.age>=m.contact&&deeds[m.id]&&(m.id!==76||m.contact>20))strike(o,o.warden&&m.id===93&&m.contact>55?'sweep':deeds[m.id],tool,fit,run.p,m.id===105?wings?.slice(1):wings);
    // The first of the two sweeping beams leaves the other wing.
    if(m===st.m&&m.id===105&&st.age<41&&m.age>=41)strike(o,'volley',tool,fit,run.p,wings?.slice(0,1))
   }
   const left=m&&!m.loop?opens?-m.age:m.contact-m.age:99,swung=m&&(deeds[m.id]||opens||m.id===100)&&deeds[m.id]!=='volley'&&(m.id!==76||m.contact>20);
   if(tool&&free&&swung&&(left<=6&&left>=-4||o.rush>0)&&dt>0)st.trail.push({x:tool[0],y:tool[1],age:0});
   st.heat=m&&!m.loop&&free&&!opens&&m.contact>20&&m.age<m.contact&&(deeds[m.id]&&deeds[m.id]!=='volley'||m.id===86||m.id===88||m.id===100)?m.age/m.contact:0;
   st.tool=tool;st.paint=paint;st.s=fit.scale/2.4;st.wide=(o.crown?17:o.kind===1?13:o.kind===2?11:o.shellMax&&!o.warden?20:25)*st.s;
   st.wall=m?.id===92;st.beast=o.kind===1||o.rush>0;st.m=m;st.age=m?.age||0
  }
  for(const id of tracks.keys())if(!seen.has(id))tracks.delete(id);
  for(let i=marks.length-1;i>=0;i--)if((marks[i].age+=dt)>=marks[i].span)marks.splice(i,1);
  for(let i=later.length-1;i>=0;i--)if((later[i].t-=dt)<=0){const {o,run:act}=later.splice(i,1)[0];if(!o.dead&&!(o.stun>0))act(locate(o)?.tool)}
 }
 // A ribbon through the last positions of the weapon, widest where it is now.
 function smear({trail,paint,wide,wall}){
  if(trail.length<2)return;
  const path=[];
  for(let i=0;i<trail.length-1;i++){
   const a=trail[max(0,i-1)],b=trail[i],c=trail[i+1],d=trail[min(trail.length-1,i+2)];
   for(let j=0;j<4;j++){const t=j/4,t2=t*t,t3=t2*t;
    const f=(p,q,r,w)=>.5*(2*q+(r-p)*t+(2*p-5*q+4*r-w)*t2+(3*q-p-3*r+w)*t3);
    path.push([f(a.x,b.x,c.x,d.x),f(a.y,b.y,c.y,d.y),1-(b.age+(c.age-b.age)*t)/.13])}
  }
  const end=trail.at(-1);path.push([end.x,end.y,1-end.age/.13]);
  const ribbon=(width,color,alpha,op)=>{
   const L=[],n=path.length;
   for(let i=0;i<n;i++){
    const p=path[max(0,i-1)],q=path[min(n-1,i+1)],dx=q[0]-p[0],dy=q[1]-p[1],l=hypot(dx,dy)||1,w=width*(i/(n-1))**.7*clamp(path[i][2]*1.4);
    L.push(path[i][0]-dy/l*w,path[i][1]+dx/l*w)
   }
   const back=[];for(let i=n-1;i>=0;i--)back.push(2*path[i][0]-L[i*2],2*path[i][1]-L[i*2+1]);
   g.globalCompositeOperation=op;g.globalAlpha=alpha*calm*clamp(path[n-1][2]*1.6);polygon([...L,...back],color)
  };
  if(wall){ribbon(wide*1.7,paint.deep,.36,'source-over');ribbon(wide*1.45,paint.main,.34,'lighter');return}
  ribbon(wide,paint.deep,.42,'source-over');ribbon(wide*.72,paint.main,.55,'lighter');ribbon(wide*.26,paint.hot,.95,'lighter')
 }
 function charge({heat,tool,paint,s}){
  const [x,y]=tool,u=heat,late=clamp((u-.84)/.16);
  g.globalCompositeOperation='lighter';
  glow(x,y,(20+30*u)*s,paint.main,(.16+.44*u)*calm);
  for(let i=0;i<(rich?6:3);i++){
   // Motes fall into the weapon, faster as the blow comes closer.
   const phase=(clock*(1.6+1.6*u)+i*.37)%1,a=i*2.4+clock*.6,far=(62-54*phase)*s*(.8+.2*u);
   g.globalAlpha=phase*(.3+.6*u)*calm;line(x+cos(a)*far,y+sin(a)*far*.86,x+cos(a)*(far+9*s+7*u),y+sin(a)*(far+9*s+7*u)*.86,i%3?paint.main:paint.hot,1.7)
  }
  if(late){
   const r=(16+34*sin(PI*min(1,late*1.02)))*s;g.globalAlpha=calm*sin(PI*min(1,late));
   polygon([x-r*1.5,y,x-3,y-3,x,y-r,x+3,y-3,x+r*1.5,y,x+3,y+3,x,y+r,x-3,y+3],paint.hot)
  }
 }
 const floor={
  crater({s,seed,paint,a},u,k){
   g.scale(1,K);const open=1-(1-min(1,u*7))**2,fade=min(1,k*1.7);
   for(let i=0;i<9;i++){
    const turn=a+i*TAU/9+(noise(seed+i)-.5)*.5,far=(44+58*noise(seed+i*3.1))*s*open;let px=cos(turn)*9*s,py=sin(turn)*9*s;const path=[px,py];
    for(let j=1;j<4;j++){const d=far*j/3,b=turn+(noise(seed+i*7+j)-.5)*.42;path.push(cos(b)*d,sin(b)*d)}
    const draw=(w,c,alpha)=>{g.globalAlpha=alpha;g.strokeStyle=c;g.beginPath();g.moveTo(path[0],path[1]);for(let j=2;j<path.length;j+=2)g.lineTo(path[j],path[j+1]);g.lineWidth=w;g.stroke()};
    g.lineJoin='miter';draw(6.5*s*fade,'#04060a',.8*fade);draw(2.2*s*k,k>.6?paint.hot:paint.main,k*k*calm)
   }
   const r=(24+104*(1-k**3))*s;g.globalCompositeOperation='lighter';g.globalAlpha=k*k*calm;ring(0,0,r,paint.main,1+11*k*k);ring(0,0,r*.97,paint.hot,2.4*k)
  },
  gust({s,a,paint},u,k){
   g.scale(1,K);g.rotate(a);g.globalCompositeOperation='lighter';
   // The hammer comes round from the bearer's left, so the wind does too.
   const lead=1.15-2.7*(1-(1-min(1,u*2.4))**2),tail=1.15-2.7*clamp(u*1.5-.32);
   for(const [r,w,c,q] of [[176,30,paint.main,.3],[182,11,paint.main,.7],[186,3.4,paint.hot,1]]){g.globalAlpha=q*k*calm;ring(0,0,r*s,c,w*s*(.4+.6*k),r*s,min(lead,tail),max(lead,tail))}
  },
  wedge({s,a,paint},u,k){
   g.scale(1,K);g.rotate(a);g.globalCompositeOperation='lighter';g.lineJoin='miter';
   for(let i=0;i<3;i++){
    const t=clamp(u*1.5-i*.16);if(!t||t>=1)continue;
    const d=(66+128*(1-(1-t)**2))*s/1.09,w=(34+16*t)*s,thin=(1-t)**.8;
    g.globalAlpha=.85*thin*calm;polygon([d-30*s,-w,d,0,d-30*s,w,d-30*s-17*s*thin,w,d-19*s*thin,0,d-30*s-17*s*thin,-w],i?paint.main:paint.hot)
   }
  },
  claws({s,a,paint},u,k){
   g.scale(1,K);g.rotate(a);
   for(let i=-1;i<=1;i++){const l=(54-9*abs(i))*s*min(1,u*8),y=i*15*s;
    g.globalAlpha=.8*min(1,k*1.8);polygon([-l,y-1,-l*.2,y-4.4*s,10*s,y,-l*.2,y+4.4*s],'#05060a');g.globalAlpha=k*k*calm;polygon([-l*.9,y,-l*.2,y-1.7*s,8*s,y,-l*.2,y+1.7*s],paint.main)}
  },
  kick({s,a},u,k){
   for(let i=0;i<5;i++){const turn=a+(i-2)*.36,d=(12+52*(1-k*k))*s*(.7+.3*noise(i*3.3));
    g.globalAlpha=.5*k;flame(cos(turn)*d,sin(turn)*d*K-(6+16*u)*s,(13+17*u)*s,i%2?'#39424d':'#59636d',.62,undefined,'source-over')}
  }
 };
 const air={
  crater({s,seed,hull},u,k){
   if(rich)for(let i=0;i<8;i++){const turn=i*TAU/8+seed,d=(26+56*(1-k*k))*s;
    g.globalAlpha=.46*k**1.3*min(1,u*9);flame(cos(turn)*d,sin(turn)*d*K-(8+34*u)*s,(15+24*u)*s,i%2?'#2c333c':'#4a545e',.72,undefined,'source-over')}
   for(let i=0;i<9;i++){
    const turn=noise(seed+i)*TAU,v=(70+120*noise(seed+i*5))*s,t=u*.62,x=cos(turn)*v*t*1.5,y=sin(turn)*v*t*K*1.5-(210+150*noise(i+seed))*s*t+620*t*t*s,w=(3+4.6*noise(i*9+seed))*s;
    if(y>sin(turn)*v*t*K*1.5+6)continue;
    g.save();g.translate(x,y);g.rotate(i+t*(i%2?17:-13));g.globalAlpha=min(1,k*2.4);polygon([-w,-w*.5,w*.8,-w*.7,w,w*.4,-w*.5,w*.8],hull[i%2],'#07090d',1.4);g.restore()
   }
  },
  burst({s,a,paint},u,k){
   g.globalCompositeOperation='lighter';const r=(34+44*(1-k*k))*s;
   flame(0,0,72*s*k+14,paint.main,.7*k*calm);flame(0,0,30*s*k+6,paint.hot,k*calm);g.rotate(a*.3+.3);
   for(let i=0;i<8;i++){g.rotate(TAU/8);const l=r*(i%2?.72:1.35);g.globalAlpha=k*calm;polygon([r*.2,-3.6*s*k,l,0,r*.2,3.6*s*k],i%2?paint.main:paint.hot)}
  },
  jaws({s,a,paint},u,k){
   g.rotate(a);g.globalCompositeOperation='lighter';const shut=min(1,u*3.2),gap=27*s*(1-shut*shut);
   for(const side of [-1,1]){
    g.globalAlpha=min(1,k*1.8)*calm;
    polygon([-24*s,side*(gap+4*s),6*s,side*(gap+15*s),36*s,side*(gap+3*s),8*s,side*(gap+8*s)],paint.main);
    for(let i=0;i<4;i++){const x=(-15+i*13)*s;polygon([x-4.4*s,side*(gap+7*s),x+1.5*s,side*(gap-6*s),x+4.6*s,side*(gap+7*s)],paint.hot)}
   }
   if(shut===1)flame(8*s,0,46*s*k,paint.main,.6*k*calm)
  },
  muzzle({s,a,paint},u,k){
   g.globalCompositeOperation='lighter';flame(0,0,(30+44*k)*s,paint.main,.85*k*calm);flame(0,0,19*s*k+4,paint.hot,k*calm);
   ring(0,0,(12+46*u)*s,paint.hot,3.4*k*s);g.rotate(a);
   for(let i=-2;i<=2;i++){g.save();g.rotate(i*.44);const l=(76-15*abs(i))*s*(.55+.45*k);g.globalAlpha=k*calm;polygon([6,-3.4*s*k,l,0,6,3.4*s*k],i%2?paint.main:paint.hot);g.restore()}
  }
 };
 function draw(layer){
  const set=layer==='floor'?floor:air;
  g.save();g.lineCap='butt';
  for(const m of marks){const paint=set[m.type];if(!paint)continue;const u=m.age/m.span;g.save();g.translate(m.x,m.y);paint(m,u,1-u);g.restore()}
  // A charge trails its light behind the body, a swing passes in front of it.
  for(const st of tracks.values()){
   g.save();if(st.beast===(layer==='floor'))smear(st);if(layer!=='floor'&&st.heat>.02&&st.tool)charge(st);g.restore()
  }
  g.restore()
 }
 return {update,draw,clear,marks,tracks}
}
