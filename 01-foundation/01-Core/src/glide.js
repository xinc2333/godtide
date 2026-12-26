// Draw between simulation steps. The engine keeps its fixed 60 Hz clock, saves and
// replays; only the picture is moved, and every position is put back afterwards.
const step=1/60,teleport=72*72;

// On a 60 Hz display each frame should own exactly one step. Without this lock the
// clocks drift past each other and a frame now and then gets none, or two.
export function pace(delta){
 return Math.abs(delta-step)<step*.14?step:delta;
}
export function settle(remainder){
 return remainder+(step*.5-remainder)*.12;
}

export function createGlide(){
 const before=new Map(),moved=[];
 const each=(run,visit)=>{
  visit(run.p);
  for(const enemy of run.enemies)visit(enemy);
  for(const shot of run.shots)visit(shot);
 };
 const note=actor=>{
  const last=before.get(actor);
  if(last){last.x=actor.x;last.y=actor.y;last.live=true}
  else before.set(actor,{x:actor.x,y:actor.y,live:true});
 };
 // Remember where everything stood before a step (or while a hit-stop holds it).
 function mark(run){
  for(const last of before.values())last.live=false;
  each(run,note);
  for(const [actor,last] of before)if(!last.live)before.delete(actor);
 }
 // `remainder` is the unspent part of a step. Half a step ahead of plain
 // interpolation keeps the courier as close to the player's hands as possible.
 function draw(run,remainder,paint){
  const ahead=Math.min(1,Math.max(0,remainder/step))-.5;
  if(Math.abs(ahead)>.02)each(run,actor=>{
   const last=before.get(actor);
   if(!last)return;
   const dx=actor.x-last.x,dy=actor.y-last.y,length=dx*dx+dy*dy;
   if(!length||length>teleport)return;
   moved.push(actor,actor.x,actor.y);
   actor.x+=dx*ahead;actor.y+=dy*ahead;
  });
  try{paint()}finally{
   for(let i=0;i<moved.length;i+=3){moved[i].x=moved[i+1];moved[i].y=moved[i+2]}
   moved.length=0;
  }
 }
 return {mark,draw,clear:()=>before.clear()};
}
