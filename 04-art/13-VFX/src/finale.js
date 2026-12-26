import {foes} from '../../10-Character/src/costume.js';
function LastStrike({g,K,line,polygon,ring,glow,clamp}){
 const {sin,cos,PI,max,min,abs}=Math,tau=PI*2;
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const colors=['#ff7337','#6cd9ff','#c493ff'];
 const wrecks=[],titled=new Set();
 let alive=new Map();
 // Shards carry the hull, the trim and the paint of the machine they came from.
 const scrap=o=>{const c=foes[o.crown||o.warden?'warden':o.kind===1?'hound':o.kind===2?'lantern':o.shellMax?'plated':'rivet'];return scraps.get(c)||(scraps.set(c,[c.plate,c.hull,c.bone,c.mark].map(n=>'#'+n.toString(16).padStart(6,'0'))),scraps.get(c))},scraps=new Map();
 function clear(){wrecks.length=0;titled.clear();alive.clear()}
 function cast(run,events,dt){
  if(!run.sluice)return {};
  for(const o of run.enemies)if(o.warden)titled.add(o.id);
  for(const o of wrecks)o.age+=dt;
  for(let i=wrecks.length-1;i>=0;i--)if(wrecks[i].age>=wrecks[i].span)wrecks.splice(i,1);
  for(const e of events)if((e.type==='kill'||e.type==='elite')&&e.sluice&&!e.crown){
   // It falls out of the pose it was cut down in, not out of a fresh stance.
   const body=alive.get(e.id),motion=body?.motion&&!body.motion.loop?{...body.motion}:null;
   wrecks.push({...e,warden:titled.has(e.id),age:0,span:e.kind===1?.37:.49,motion,stun:body?.stun||0,gait:body?.gait||0,step:body?.moving?1:0})
  }
  alive=new Map(run.enemies.map(o=>[o.id,o]));
  const extras=[];
  if(run.fight&&run.execution){
   const finish=run.execution,progress=finish.t/finish.span;
   extras.push({id:finish.id,kind:0,x:finish.x,y:finish.y,a:finish.facing,sluice:true,crown:true,dead:true,shell:0,shellMax:3,
    pushAngle:finish.a,fall:progress,opacity:1-ease((progress-.6)/.4),motion:{id:108,age:progress*60,span:60,contact:22}});
  }
  function corpse(o,q,distance){
   const power=o.force||1,h=1-(1-q)**3;
   const drift=h*distance*power;
   const c={id:o.id,kind:o.kind,warden:o.warden,shellMax:o.shellMax,a:o.a,sluice:true,crown:!!o.crown,dead:true,shell:0,
    motion:o.motion,stun:o.stun,gait:o.gait,step:o.step*(1-ease(q*3)),
    x:o.x+cos(o.push)*drift,y:o.y+sin(o.push)*drift,fall:q,flash:.083-q*.37,
    pushAngle:o.push,recoil:max(0,.25-q*.56),hitSpan:.25,force:power,opacity:1-ease((q-.59)/.41)};
   if(q<1)extras.push(c)
  }
  for(const o of wrecks)corpse(o,o.age/o.span,o.shellMax?61:o.kind===1?92:78);
  const all=extras.length?[...run.enemies,...extras]:run.enemies;
  return {extras,all}
 }
 function shadows(extras,ink){
  for(const o of extras||[]){
   if(!ink.has(o))continue;
   const h=o.fall,x=o.x,y=o.y*K;
   g.save();g.globalAlpha=o.opacity*.57;
   g.beginPath();g.ellipse(x,y,o.crown?76:46,o.crown?23:13,0,0,tau);g.fillStyle='#060d18';g.fill();
   if(h>0&&h<.64)ring(x,y,27+h*98,'#9dedfd',1.7-h*2,(27+h*98)*K*.52);
   g.restore()
  }
 }
 function pieces(o,t){
  const v=o.fall;if(!(v>0))return;
  g.save();
  const height=o.crown?82:46,force=o.crown?1.62:.83,[plate,hull,trim,paint]=scrap(o);
  for(let i=0;i<(o.crown?25:12);i++){
   const a=o.pushAngle+sin(i*2.399)*(i%4?1.08:2.61),d=force*(55+(i*31)%98)*(1-(1-v)**2);
   const h=max(0,height*(1-v)+(42+(i*17)%71)*4*v*(1-v)-v*v*41);
   const x=o.x+d*cos(a),y=(o.y+d*sin(a))*K-h;
   const w=(3.4+i%7*1.25)*force;
   g.save();g.translate(x,y);g.rotate(i+v*(i%2?7:-9));g.globalAlpha=1-ease((v-.56)/.44);
   polygon([-w,-w*.5,w,-w*.38,w*.8,w*.52,-w*.7,w*.61],i%5===4?paint:i%3?plate:hull,'#0b0d14',1.8);
   line(-w,-w*.5,w,-w*.38,i%4===1?'#ff3b4c':trim,2);
   g.restore()
  }
  g.restore()
 }
 return {clear,cast,shadows,pieces}
}

export { LastStrike };
