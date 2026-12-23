// Reproducible A/B. The policies differ only in buttons. All aim and movement use the same pilot.
const fs=require('fs'),assert=require('node:assert/strict');
const {Engine,pilot,pick,dt,roundTrip}=require('./sim.cjs');
const n=Number(process.argv[2]||12),out=[];
for(let w=0;w<3;w++)for(let i=0;i<n;i++)for(const policy of ['hold','active','timed','learning']){
 const r=Engine.start(Engine.meta(),w,0,671+243*i);
 const ev={};let lost=0,first=0,a={},rand=0x7c50+243*i;
 const next=()=>((rand=(Math.imul(1664525,rand)+1013904223)>>>0)/4294967296);
 for(let j=0;j<60*160&&!['win','dead'].includes(r.status);j++){
  if(r.status==='choice'){if(!first)first=r.time;Engine.choose(r,pick(r))}
  if(j%(policy==='learning'?24:12)===0){
   a=pilot(r);
   if(policy==='hold')Object.assign(a,{fire:true,dash:false,special:false,ult:false});
   a.fire=!!a.fire;a.held=policy==='hold'||a.fire;
   if(policy==='learning'){
    const p=r.p;
    if(p.hp<=p.max*.36&&r.heals)Engine.heal(r);
    a.special=!!(p.cd<=dt&&a.special||p.clash>0&&next()<.5||p.reprise>0&&next()<.65);
    a.dash=!a.special&&a.dash&&next()<.55;
    if(p.drawReady&&next()<.5)a.held=a.fire=false
   }
   if(policy==='timed'){
    const p=r.p,mark=r.enemies.some(e=>e.shell>0&&Math.hypot(e.x-p.x,e.y-p.y)<360);
    a.special=!!(p.clash>0||p.reprise>0||a.special&&mark&&p.cd<=dt);
    if(p.clash>0)a.dash=false;
    if(p.drawReady&&mark&&!a.special&&!a.dash)a.held=a.fire=false
   }else if(policy==='active')a.special=a.special&&r.p.cd<=dt
  }
  const events=Engine.tick(r,a,dt);
  a.dash=a.special=a.ult=false;
  for(const e of events){ev[e.type]=(ev[e.type]||0)+1;if(e.type==='damageBreakdown')lost+=e.value}
  if(j%600===0&&r.status==='play')assert.equal(roundTrip(r).seed,r.seed);
 }
 out.push({w,policy,seed:671+i*243,win:r.status==='win',potion:2-r.heals,hp:r.p.hp,loss:lost,kills:r.kills,lv:r.level,first:+first.toFixed(1),time:+r.time.toFixed(1),clash:ev.clash||0,draw:ev.drawCut||0,broken:ev.shellBreak||0,dodge:ev.perfect||0});
}
for(let w=0;w<3;w++)for(const policy of ['hold','active','timed','learning']){
 const a=out.filter(q=>q.w===w&&q.policy===policy),avg=k=>+(a.reduce((s,x)=>s+x[k],0)/n).toFixed(1);
 console.log(w,policy,a.filter(x=>x.win).length+'/'+n,...['hp','loss','kills','lv','first','time','clash','draw','broken','dodge','potion'].map(k=>k+'='+avg(k)))
}
fs.writeFileSync('.cache/proof/'+(process.argv[3]||'sluice')+'.json',JSON.stringify(out,null,2));
