// The cover breathes: petals cross the sun, spray lifts off the crests, and the picture leans with the pointer.
export function livingCover(cover){
 const mural=cover.querySelector('.mural'),still=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=document.createElement('canvas');canvas.className='cover-air';mural.append(canvas);
 const g=canvas.getContext('2d'),rand=(a,b)=>a+Math.random()*(b-a);
 let w=0,h=0,last=0,px=0,py=0,tx=0,ty=0,frame=0;
 const petals=Array.from({length:18},()=>({x:Math.random(),y:Math.random(),d:rand(.45,1.3),a:rand(0,6.3),s:rand(.6,1.6),f:rand(.7,1.9),near:false}));
 petals.forEach((p,i)=>{p.near=i<4});
 const drops=Array.from({length:46},()=>({x:0,y:2,vx:0,vy:0,r:1,t:0}));
 const embers=Array.from({length:22},()=>({x:Math.random(),y:Math.random(),d:rand(.4,1),p:rand(0,6.3)}));
 const crests=[[.31,.84],[.43,.76],[.985,.62],[.93,.45],[.2,.93]];
 function size(){
  const scale=Math.min(1.5,devicePixelRatio||1);w=innerWidth;h=innerHeight;
  canvas.width=w*scale;canvas.height=h*scale;g.setTransform(scale,0,0,scale,0,0);
 }
 function petal(p,time){
  const k=p.near?2.5:1,x=p.x*w,y=p.y*h,l=(p.near?17:9)*p.d*k*h/900,turn=Math.sin(time*p.f+p.a);
  g.save();g.translate(x,y);g.rotate(-.5+turn*.7);g.scale(1,.3+.7*Math.abs(Math.cos(time*p.f*.7+p.a)));
  g.globalAlpha=p.near?.42:.92;g.fillStyle=turn>0?'#e8301c':'#a81a14';
  g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(-l*.2,-l*.62,l,-l*.12);g.quadraticCurveTo(l*.1,l*.5,-l,0);g.fill();
  g.fillStyle='#ff7a3a';g.globalAlpha*=.55;g.beginPath();g.moveTo(-l*.8,0);g.quadraticCurveTo(0,-l*.36,l*.9,-l*.1);g.quadraticCurveTo(0,-l*.06,-l*.8,0);g.fill();g.restore();
 }
 function draw(now){
  frame=0;if(cover.hidden||document.hidden)return;
  const dt=Math.min(.05,(now-last)/1000||.016),time=now/1000;last=now;
  px+=(tx-px)*Math.min(1,dt*4);py+=(ty-py)*Math.min(1,dt*4);
  mural.style.setProperty('--px',px.toFixed(4));mural.style.setProperty('--py',py.toFixed(4));
  g.clearRect(0,0,w,h);
  g.fillStyle='#ffcf7a';
  for(const e of embers){e.y-=dt*.03*e.d;e.x+=dt*.012*Math.sin(time*.8+e.p);if(e.y<-.02){e.y=1.02;e.x=Math.random()}g.globalAlpha=(.25+.35*Math.sin(time*2.2+e.p)**2)*e.d;g.fillRect(e.x*w,e.y*h,2.2*e.d*h/900,2.2*e.d*h/900)}
  g.fillStyle='#fff3d1';
  for(const d of drops){
   d.t-=dt;
   if(d.t<=0){const [cx,cy]=crests[Math.random()*crests.length|0];d.x=(cx+rand(-.03,.03))*w;d.y=cy*h;d.vx=rand(20,120)*h/900;d.vy=-rand(30,170)*h/900;d.r=rand(.8,3)*h/900;d.t=d.life=rand(.7,1.9)}
   d.vy+=150*dt*h/900;d.x+=d.vx*dt;d.y+=d.vy*dt;g.globalAlpha=Math.min(1,d.t/d.life*1.6)*.75;g.beginPath();g.arc(d.x,d.y,d.r,0,7);g.fill();
  }
  for(const p of petals){
   p.x-=dt*(p.near?.085:.045)*p.s;p.y+=dt*(.028+.02*Math.sin(time*p.f+p.a))*p.s;
   if(p.x<-.06||p.y>1.08){p.x=rand(.5,1.12);p.y=rand(-.12,.3)}
   petal(p,time);
  }
  frame=requestAnimationFrame(draw);
 }
 const wake=()=>{if(!frame&&!still.matches&&!cover.hidden){last=performance.now();frame=requestAnimationFrame(draw)}};
 addEventListener('resize',size);
 addEventListener('pointermove',event=>{tx=event.clientX/innerWidth-.5;ty=event.clientY/innerHeight-.5});
 document.addEventListener('visibilitychange',wake);
 new MutationObserver(wake).observe(cover,{attributes:true,attributeFilter:['hidden']});
 size();wake();
}
