/* Optional free practice. Never receives a reference to the player's actual save.
   The timing lesson is evaluated by the same hazard and dodge code as a live run. */
const Lessons=({danger,card,grant,event,say,at})=>{
 const times=[1.64,1.38,1.2,1.07,.94,.81];
 const recipes=[
  [0,1,0,2,3,1],[4,5,4,6,7,5],[8,9,8,10,11,9],
  [12,13,13,14,15,15],[16,17,18,18,19,16],[20,21,22,21,23,20]
 ];
 recipes.push(...recipes.map(a=>[...a,...a.slice(0,3)]));
 function setup(r,preset=-1,lesson=false){
  r.preset=recipes[preset]?preset:-1;
  if(lesson){
   r.lesson={index:0,wait:1.23,marks:[],cue:'ready',delay:0,end:false};
   r.p.shield=0;r.p.ult=0;r.enemies=[];r.p.x=0;r.p.y=72;
   return
  }
  if(r.preset>=0)for(let i of recipes[r.preset])grant(r,card(i,1));
  if(preset===11)r.blades=24;
  if(preset===9)r.p.hp=Math.floor(r.p.max*.3);
  r.warmup=true
 }
 function step(r,input,dt){
  const l=r.lesson;if(!l)return;
  input.ult=input.special=input.fire=false;
  if(l.end||l.pending)return;
  if((l.wait-=dt)>0)return;
  const i=l.index,delay=times[i],p=r.p;
  l.pending=true;l.before=r.parries;l.life=p.hp;l.cue=i%3===0?'circle':'line';l.delay=delay;
  if(i%3===0)danger(r,p,'circle',216,delay,18);
  else{
   const dir=i===1?0:i===2?-Math.PI/4:i===4?Math.PI/2:Math.PI/4;
   danger(r,at(p,dir,-735),'line',i<3?168:126,delay,18,dir,1470)
  }
 }
 function grade(r){
  const l=r.lesson;if(!l?.pending)return;
  const h=r.hazards.find(h=>h.hostile);
  if(!h||!h.done)return;
  const result=l.before<r.parries?2:r.p.hp<l.life?0:1;
  l.marks.push(result);l.index++;l.wait=1.19;l.pending=false;
  l.cue=['hit','evaded','perfect'][result];

  if(l.index===times.length){
   l.end=true;l.cue='finished';event(r,'upgrade',r.p)
  }
 }
 return {setup,step,grade}
};

export { Lessons };
