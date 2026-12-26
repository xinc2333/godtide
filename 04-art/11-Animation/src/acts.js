// Attack performances of the sluice machines, posed by hand for the bodies that play them.
// A clip runs in two parts. Before contact, time is a fraction of the wind-up, and the last
// few frames are the blow itself, so it always lands on the frame that deals the damage.
// After contact, time is counted in frames; a negative time counts back from the end.
// Lengths are rig units in the root frame: +Z ahead, +X the left hand side, floor at 0.
const {sin,cos,PI,abs,max,min}=Math;
const clamp=x=>x<0?0:x>1?1:x,soft=x=>{x=clamp(x);return x*x*(3-2*x)};
const curves={soft,out:x=>1-(1-clamp(x))**3,snap:x=>clamp(x)**2.6,line:clamp};
const D=PI/180;

function compile(names,rest,book){
 const at=Object.fromEntries(names.map((name,i)=>[name,i]));
 const pack=change=>{
  if(!change)return null;
  const v=Float32Array.from(names,name=>rest[name]);
  for(const name in change){if(!(name in at))throw Error('Unknown channel '+name);v[at[name]]=change[name]}
  return v
 };
 const acts={};
 for(const id in book){
  const make=({snap=4,wind=[],hit,after=[]})=>({snap,struck:!snap,wind:[[0,null],...wind.map(([t,p,e])=>[t,pack(p),e])],hit:pack(hit),after:after.map(([t,p,e])=>[t,pack(p),e])});
  acts[id]=Array.isArray(book[id])?book[id].map(make):[make(book[id])];
 }
 return {names,at,acts}
}
// One performer per body type. It remembers where each machine stood, so a clip that is cut
// short hands its pose to the next one instead of snapping to it.
export function performer(book){
 const {names,at,acts}=book,size=names.length,memory=new WeakMap(),feet=[at.lf,at.rf].filter(i=>i!=null);
 const out=new Float32Array(size),up=[0,0];
 function between(a,b,k,stand){
  const p=a||stand,q=b||stand;
  for(let i=0;i<size;i++)out[i]=p[i]+(q[i]-p[i])*k;
  return [p,q]
 }
 function play({id,age,span,contact},stand,choice){
  const list=acts[id];if(!list)return false;
  const act=list[min(list.length-1,choice)];
  if(act.struck)contact=0;
  const start=max(1,contact-act.snap);
  let raw,p,q;
  if(!act.struck&&age<start){
   const u=age/start,keys=act.wind;let i=0;while(i<keys.length-1&&u>=keys[i+1][0])i++;
   const a=keys[i],b=keys[i+1];
   if(!b)[p,q]=between(a[1],a[1],0,stand),raw=0;
   else{raw=clamp((u-a[0])/(b[0]-a[0]));[p,q]=between(a[1],b[1],curves[b[2]||'soft'](raw),stand)}
  }else if(age<contact){raw=(age-start)/(contact-start);[p,q]=between(act.wind.at(-1)[1],act.hit,curves.snap(raw),stand)}
  else{
   const f=age-contact,end=max(1,span-contact),keys=act.after,time=k=>k<0?max(1,end+k):min(k,end);
   let from=[0,act.hit],to=null;
   for(const [k,pose,curve] of keys){const s=time(k);if(f<s){to=[s,pose,curve];break}if(s>=from[0])from=[s,pose]}
   to??=[end,null];
   raw=clamp((f-from[0])/max(1,to[0]-from[0]));[p,q]=between(from[1],to[1],curves[to[2]||'soft'](raw),stand)
  }
  // A foot that changes place is lifted, never dragged.
  feet.forEach((i,n)=>{up[n]=4*raw*(1-raw)*min(1,abs(q[i]-p[i])/7)});
  return true
 }
 return (o,stand,choice=0)=>{
  up[0]=up[1]=0;
  const motion=o.motion&&!o.motion.loop?o.motion:null,now=o.clock;
  const broken=motion&&motion.age<motion.contact&&o.stun>0&&motion.contact>12;
  if(!motion||broken||!play(motion,stand,choice))out.set(stand);
  let s=memory.get(o.owner);
  if(!s||now<s.clock-.002||now-s.clock>.4){s={clip:o.motion,from:null,since:now,last:Float32Array.from(out),clock:now};memory.set(o.owner,s)}
  if(o.freeze>0&&!o.fall)out.set(s.last);
  else{
   // A clip that opens on the blow itself takes over at once.
   if(s.clip!==o.motion){s.clip=o.motion;s.from=acts[motion?.id]?.[0].struck?null:s.last.slice();s.since=s.clock}
   if(s.from){
    const k=1-soft((now-s.since)/.1);
    if(k<=0)s.from=null;else for(let i=0;i<size;i++)out[i]+=(s.from[i]-out[i])*k
   }
   s.last.set(out)
  }
  s.clock=now;
  return {v:out,at,up}
 }
}

// ---- hammer bearer: the riveter and the gate warden ----------------------------------------
// g: the right palm. The shaft leaves it at yaw (0 ahead, 90 left) and el (90 straight up);
// the left palm holds it `gap` further along. face turns the head from a chop to a sweep.
export const hammerRest={x:0,y:41.5,z:0,rx:.12,ry:0,rz:0,hx:0,hy:0,lf:0,rf:0,gx:-14,gy:45,gz:19,yaw:80*D,el:-15*D,gap:28,face:0};
const raised={y:43,z:-5,rx:-.24,ry:-.12,hx:.16,gx:-6,gy:86,gz:20,yaw:6*D,el:112*D,gap:15,rf:-7};
const slammed={y:32,z:8,rx:.62,ry:.06,hx:-.34,gx:-6,gy:37,gz:9,yaw:4*D,el:-29*D,gap:21,lf:9,rf:-7};
const drawn={y:37,z:-4,rx:.14,ry:.98,hy:-.7,gx:3,gy:50,gz:22,yaw:128*D,el:14*D,gap:19,face:1,lf:-6,rf:5};
const swept={y:35,z:9,rx:.3,ry:-.16,hy:.1,gx:-6,gy:39,gz:28,yaw:-6*D,el:-9*D,gap:9,face:1,lf:-6,rf:9};
const through={y:36,z:6,rx:.22,ry:-1,rz:-.08,hy:.6,gx:-17,gy:43,gz:20,yaw:-96*D,el:4*D,gap:8,face:1,lf:-6,rf:9};
const flung={y:41,z:-8,rx:-.46,ry:.22,rz:.14,hx:-.3,gx:-13,gy:60,gz:16,yaw:64*D,el:36*D,gap:22,rf:-9};
const slumped={y:31,z:3,rx:.55,ry:-.1,rz:-.06,hx:.36,gx:-12,gy:35,gz:22,yaw:56*D,el:-26*D,gap:22,rf:-9};
const guarded={y:34,z:2,rx:.2,ry:-.1,hx:-.12,gx:-23,gy:47,gz:29,yaw:82*D,el:19*D,gap:33,face:1,lf:7,rf:-6};
const planted={y:44,z:0,rx:-.1,hx:-.16,gx:-3,gy:72,gz:22,yaw:4*D,el:-84*D,gap:11};
const recover=[[3,{...slammed,y:29.5,rx:.7},'out'],[9,slammed],[19,{...slammed,y:31.5,rx:.56,ry:.1}],[24,slammed,'out'],[29,{...slammed,y:34,rx:.4,gy:40,el:-24*D}],[37,{...hammerRest,y:38,gy:47,lf:0,rf:0}]];
export const hammerBook=compile(Object.keys(hammerRest),hammerRest,{
 74:{snap:5,wind:[[.18,{...hammerRest,y:36.5,rx:.3,ry:-.14,gy:41}],[.56,raised,'out'],[1,{...raised,y:44,rx:-.32,z:-6.5,el:122*D}]],hit:slammed,after:recover},
 77:{snap:0,hit:slammed,after:recover},
 75:{snap:5,wind:[[.5,drawn,'out'],[1,{...drawn,ry:1.14,yaw:137*D,y:36}]],hit:swept,after:[[4,through,'out'],[13,{...through,ry:-1.06}]]},
 76:[{snap:3,hit:guarded,after:[[4,{...guarded,y:35},'out'],[-12,guarded]]},
  // The warden pounds the deck with the head of a hammer held upright.
  {snap:5,wind:[[.5,planted,'out'],[1,{...planted,y:45.5,gy:79,rx:-.16}]],hit:{...planted,y:33,rx:.3,gy:62,hx:-.2},after:[[3,{...planted,y:30.5,rx:.38,gy:62},'out'],[18,{...planted,y:33,rx:.28,gy:62}]]}],
 78:{snap:4,hit:flung,after:[[7,{...flung,rx:-.34,rz:-.06},'out'],[20,slumped],[-14,{...slumped,rx:.48,rz:.05}]]},
 92:{snap:4,wind:[[.55,{...drawn,ry:.62,y:35,z:-8,rx:.22},'out'],[1,{...drawn,ry:.74,y:33.5,z:-9.5,rx:.26}]],hit:{...drawn,ry:-.62,y:36,z:15,rx:.34,rz:.1,hy:.5,gx:-8,gy:46,gz:30,yaw:60*D,el:-6*D,lf:14,rf:-8},after:[[3,{...drawn,ry:-.7,y:35,z:17,rx:.38,rz:.12,hy:.6,gx:-9,gy:46,gz:32,yaw:56*D,el:-6*D,lf:14,rf:-8},'out'],[14,{...drawn,ry:-.5,y:36,z:13,rx:.3,hy:.4,gx:-9,gy:46,gz:30,yaw:58*D,el:-8*D,lf:14,rf:-8}]]},
 93:[{snap:4,wind:[[.55,{...drawn,ry:.3,y:35,rx:.3,yaw:104*D,el:22*D,gx:-4},'out'],[1,{...drawn,ry:.36,y:33.5,rx:.36,yaw:108*D,el:26*D,gx:-4}]],hit:{...guarded,y:36,z:10,rx:.5,gz:38,gy:44},after:[[17,{...guarded,y:35,z:12,rx:.56,gz:40,gy:42}]]},
  {snap:6,wind:[[.5,drawn,'out'],[1,{...drawn,ry:1.2,yaw:142*D,el:20*D,y:35}]],hit:{...swept,gz:21},after:[[4,through,'out'],[14,{...through,ry:-1.08}]]}],
 94:{snap:9,wind:[[.4,{...slumped,rx:.42,ry:-.3,rf:-12}],[1,{...slumped,rx:.5,ry:-.36,y:29,rf:-12}]],hit:{...slumped,rx:.44,ry:-.3,y:30,rf:-12}},
 95:{snap:4,hit:{y:36,z:-4,rx:.3,ry:-.3,gy:42,gx:-17},after:[[10,{y:37,z:-3,rx:.26,ry:-.2}]]},
 96:{snap:4,hit:flung,after:[[7,{...flung,rx:-.34,rz:-.06},'out'],[20,slumped],[-14,{...slumped,rx:.48,rz:.05}]]}
});

// ---- shield bearer --------------------------------------------------------------------------
// s: the middle of the door shield, turned by sy and tipped by sp. c: the wrist of the clamp, cy its
// heading, cp its dip; jaw 1 is open.
export const doorRest={x:0,y:39.6,z:0,rx:.16,ry:-.06,rz:0,hx:0,hy:0,lf:4,rf:-3,sx:15,sh:36,sz:29,sy:.12,sp:.05,cx:-29,cu:36,cz:15,cy:.12,cp:.5,jaw:.3};
const loaded={y:34,z:-7,rx:.12,ry:.66,hy:-.5,sx:26,sh:40,sz:10,sy:.62,sp:-.1,cx:-22,cu:42,cz:30,lf:-4,rf:7};
const bashed={y:35,z:14,rx:.36,ry:-.58,hy:.45,sx:9,sh:41,sz:57,sy:-.04,sp:-.2,cx:-33,cu:42,cz:-6,cp:.3,lf:17,rf:-8};
const cocked={y:33,z:-6,rx:.26,ry:-.56,hy:.44,sx:13,sh:38,sz:31,sy:.05,sp:.1,cx:-35,cu:55,cz:-9,cy:.3,cp:-.5,jaw:1.1,lf:7,rf:-9};
const seized={y:33,z:11,rx:.5,ry:.42,hy:-.34,sx:27,sh:40,sz:14,sy:.5,sp:0,cx:-9,cu:43,cz:55,cy:0,cp:.06,jaw:1.1,lf:0,rf:9};
const thrown={y:39,z:-9,rx:-.4,ry:.2,rz:.13,hx:-.26,sx:33,sh:47,sz:13,sy:.8,sp:-.4,cx:-37,cu:58,cz:8,cp:-.6,jaw:.9,rf:-9,lf:2};
const sagging={y:29,z:3,rx:.52,ry:.1,rz:.06,hx:.34,sx:21,sh:33,sz:27,sy:.4,sp:.3,cx:-27,cu:27,cz:20,cp:1.1,jaw:.7,rf:-9,lf:4};
export const doorBook=compile(Object.keys(doorRest),doorRest,{
 92:{snap:4,wind:[[.5,loaded,'out'],[1,{...loaded,y:32.5,z:-9,ry:.8,sx:28,sz:6}]],hit:bashed,after:[[3,{...bashed,z:16.5,sz:61,rx:.42},'out'],[12,{...bashed,z:13}]]},
 93:{snap:4,wind:[[.5,cocked,'out'],[1,{...cocked,y:31.5,z:-8,ry:-.7,jaw:1.25,cz:-12}]],hit:seized,after:[[12,{...seized,z:13}],[15,{...seized,z:14,jaw:0,rx:.58,cz:57},'out'],[20,{...seized,z:10,jaw:0}]]},
 94:{snap:9,wind:[[.35,{...sagging,rx:.4,ry:-.42,y:28,cx:-41,cu:23,cz:7,hy:-.4,jaw:.8,rf:-13}],[1,{...sagging,rx:.46,ry:-.48,y:27,cx:-42,cu:20,cz:7,hy:-.4,jaw:.2,rf:-13}]],hit:{...sagging,rx:.4,ry:-.36,y:28,cx:-41,cu:27,cz:9,hy:-.3,jaw:0,rf:-13}},
 95:{snap:4,hit:{y:33,z:-3,rx:.34,ry:-.34,sx:23,sz:24,sy:.4,cx:-34,cu:42,cz:2},after:[[12,{y:35,rx:.26,ry:-.2,sx:20,sz:26,sy:.3}]]},
 96:{snap:4,hit:thrown,after:[[7,{...thrown,rx:-.3,rz:-.05},'out'],[20,sagging],[-14,{...sagging,rx:.46,rz:-.04}]]},
 // Should a riveter's clip reach this body, it answers with the nearest thing it can do.
 74:{snap:4,wind:[[.5,cocked,'out'],[1,cocked]],hit:{...seized,cu:24,cz:46,cp:.9,jaw:0}},76:{snap:3,hit:{...doorRest,y:33,sz:34,rx:.24},after:[[-10,{...doorRest,y:33,sz:34,rx:.24}]]},
 78:{snap:4,hit:thrown,after:[[20,sagging],[-14,sagging]]}
});

// ---- hound ----------------------------------------------------------------------------------
// f and h move the fore and hind paws (z ahead, y up). bend curls the spine, jaw 1 is open.
export const houndRest={x:0,y:27,z:0,rx:.03,ry:0,rz:0,nx:-.12,ny:0,jaw:.12,bend:0,tx:.34,ty:0,fz:0,fy:0,hz:0,hy:0};
const crouched={y:17.5,z:-10,rx:-.13,nx:.02,jaw:.5,bend:.3,tx:1.05,fz:7,hz:3};
const leaping={y:33,z:7,rx:-.1,nx:-.24,jaw:1,bend:-.26,tx:-.08,fz:19,fy:17,hz:-17,hy:9};
const reared={y:26,z:-7,rx:-.16,ry:.3,rz:.08,nx:-.1,ny:-.75,jaw:1,bend:.24,tx:.8,ty:-.5,fz:2};
const biting={y:23,z:11,rx:.16,ry:-.14,nx:.12,ny:.16,jaw:0,bend:-.12,tx:.2,ty:.4,fz:6,hz:-3};
export const houndBook=compile(Object.keys(houndRest),houndRest,{
 80:{snap:3,wind:[[.4,crouched,'out'],[1,{...crouched,y:15.5,z:-13,bend:.4,tx:1.25}]],hit:{...leaping,y:29,fy:9,hy:3},after:[[4,leaping,'out'],[13,{...leaping,y:31,rx:.06,fy:12}],[18,{y:19,z:-3,rx:.24,nx:-.4,jaw:.4,bend:.26,tx:.9,fz:13,hz:-2},'out']]},
 81:{snap:3,wind:[[.4,crouched,'out'],[1,{...crouched,y:15.5,z:-13,bend:.4,tx:1.25}]],hit:{...leaping,y:28,fy:8,hy:3},after:[[4,{...leaping,y:31},'out'],[10,{...leaping,y:29,rx:.06,fy:10}],[14,{y:19,z:-3,rx:.24,nx:-.4,jaw:.4,bend:.26,tx:.9,fz:13,hz:-2},'out']]},
 82:{snap:3,wind:[[.45,reared,'out'],[1,{...reared,z:-9,ny:-.95}]],hit:{...biting,jaw:.5},after:[[2,biting,'out'],[9,{...biting,ny:-.2,nx:.2}],[14,{...biting,ny:.26}]]},
 // Thrown on its back, legs beating at the air.
 83:{snap:4,hit:{y:19,rz:2.1,nx:-.5,jaw:.9,tx:-.3,fy:24,hy:24},after:[[6,{y:13,rz:2.86,nx:-.3,jaw:.7,tx:-.5,fy:27,hy:26,fz:-3,hz:3},'out'],[-9,{y:13,rz:2.8,nx:-.16,jaw:.5,tx:-.4,fy:26,hy:27,fz:3,hz:-3}]]},
 84:{snap:5,wind:[[1,{y:15,rz:.5,nx:.1,jaw:.4,bend:.3}]],hit:{y:20,z:-4,rx:-.1,nx:-.1,jaw:.7,bend:.24,tx:.8}}
});

// ---- lantern bearer -------------------------------------------------------------------------
// g: the left palm on the staff, which leaves it at yaw and el. r: the free right hand.
export const lampRest={x:0,y:43.8,z:0,rx:.1,ry:.06,rz:0,hx:0,hy:0,lf:0,rf:0,gx:20,gy:47,gz:16,yaw:8*D,el:84*D,rox:-12,roy:42,roz:15,glow:.2,hem:0};
const called={y:46,z:-3,rx:-.12,ry:-.22,hx:-.34,gx:14,gy:71,gz:14,yaw:0,el:98*D,rox:-27,roy:62,roz:9,glow:1,hem:.2,rf:-6};
const cast={y:39,z:8,rx:.3,ry:-.3,hx:-.1,gx:7,gy:52,gz:29,yaw:-6*D,el:17*D,rox:-25,roy:44,roz:-13,glow:1.25,hem:-.35,lf:7,rf:-6};
const veiled={y:37,z:-3,rx:.34,ry:-.4,hx:.12,hy:.3,gx:7,gy:50,gz:18,yaw:30*D,el:74*D,rox:-5,roy:49,roz:20,glow:.1,hem:.25};
const spun={y:45,z:0,rx:-.05,ry:.3,hx:-.2,gx:15,gy:58,gz:16,yaw:0,el:92*D,rox:-20,roy:60,roz:12,glow:.9,hem:.4};
const stricken={y:41,z:-7,rx:-.38,ry:-.26,rz:.14,hx:-.32,gx:27,gy:52,gz:9,yaw:70*D,el:62*D,rox:-28,roy:58,roz:12,glow:0,hem:-.3,rf:-8};
const kneeling={y:31,z:3,rx:.5,ry:.1,rz:-.05,hx:.3,gx:20,gy:38,gz:21,yaw:12*D,el:78*D,rox:-15,roy:28,roz:22,glow:.05,hem:0,rf:-8};
const settle=[[4,{...cast,z:3,rx:.02,gy:56,gz:24,el:44*D,glow:.7,hem:.3},'out'],[11,{...cast,z:4,rx:.14,el:34*D,glow:.4}]];
export const lampBook=compile(Object.keys(lampRest),lampRest,{
 86:{snap:4,wind:[[.5,called,'out'],[1,{...called,y:47.5,gy:74,glow:1.5,rx:-.17,el:106*D}]],hit:cast,after:settle},
 87:{snap:0,hit:cast,after:settle},
 88:{snap:4,wind:[[.4,veiled,'out'],[1,{...veiled,y:35.5,rx:.4,glow:1.2}]],hit:cast,after:settle},
 89:{snap:3,wind:[[.3,spun,'out'],[1,{...spun,y:47.5,yaw:4*PI,glow:1.5}]],hit:{...spun,y:38,rx:.2,gy:46,yaw:4*PI,glow:1.6},after:[[8,{...lampRest,y:40,glow:.6}]]},
 90:{snap:4,hit:stricken,after:[[7,{...stricken,rx:-.28,rz:-.04},'out'],[20,kneeling],[-14,{...kneeling,rx:.44}]]}
});

// ---- the judge ------------------------------------------------------------------------------
// g: the sword palm, the blade leaves it at yaw and el, face 0 cuts down and 1 cuts to his left.
// o: the free palm, two 1 closes it on the hilt. wing opens the fans, ar and al level the right and
// left fan at the target, cross folds both in front of him. fl lifts both boots together.
export const judgeRest={x:0,y:43,z:0,rx:.1,ry:-.14,rz:0,lf:6,rf:-5,fl:0,gx:-35,gy:44,gz:12,yaw:-16*D,el:-24*D,face:0,ox:33,oy:45,oz:10,two:0,wing:.3,ar:0,al:0,cross:0};
const lofted={y:45,z:-6,rx:-.24,ry:-.1,gx:-5,gy:98,gz:9,yaw:0,el:116*D,two:1,wing:.85,lf:9,rf:-12};
const cloven={y:34,z:11,rx:.54,ry:.05,gx:-4,gy:40,gz:39,yaw:0,el:-31*D,two:1,wing:1.25,lf:20,rf:-15};
const dragged={y:36,z:-6,rx:.28,ry:-.86,gx:-35,gy:44,gz:-13,yaw:-158*D,el:-14*D,face:1,ox:16,oy:52,oz:27,wing:.6,lf:16,rf:-14};
const risen={y:42,z:9,rx:.04,ry:.52,gx:-8,gy:60,gz:36,yaw:-6*D,el:20*D,face:.7,ox:36,oy:52,oz:-8,wing:1.15,lf:18,rf:-14};
const impaled={y:33,z:3,rx:.42,ry:0,gx:-1,gy:64,gz:30,yaw:0,el:-87*D,two:1,wing:1.35,lf:15,rf:-14};
const judgeLeaping={y:60,fl:17,z:-3,rx:-.14,ry:0,gx:-1,gy:107,gz:17,yaw:0,el:-86*D,two:1,wing:1.05,lf:7,rf:-9};
const levelled={y:38,z:-3,rx:.32,ry:0,gx:-38,gy:44,gz:-12,yaw:-146*D,el:-14*D,ox:38,oy:47,oz:-11,wing:.5,ar:1,al:1,lf:13,rf:-11};
const rightAim={y:38,rx:.24,ry:.48,gx:-34,gy:44,gz:20,yaw:-58*D,el:-18*D,ox:35,oy:52,oz:-12,wing:.6,ar:1.05,al:.05,lf:4,rf:10};
const leftAim={y:38,rx:.24,ry:-.5,gx:-35,gy:44,gz:-10,yaw:-132*D,el:-18*D,ox:25,oy:51,oz:26,wing:.6,ar:.05,al:1.05,lf:12,rf:-9};
const crowned={y:46,z:-3,rx:-.32,ry:0,gx:-44,gy:80,gz:4,yaw:-62*D,el:48*D,ox:43,oy:81,oz:4,wing:1.7,lf:8,rf:-9};
const hurled={y:44,z:-11,rx:-.42,ry:.24,rz:.1,gx:-42,gy:66,gz:-4,yaw:-74*D,el:30*D,ox:40,oy:74,oz:2,wing:1.5,lf:3,rf:-17};
const judgeKneeling={y:31,z:3,rx:.5,ry:-.12,rz:-.04,gx:-17,gy:64,gz:27,yaw:0,el:-86*D,ox:27,oy:35,oz:18,wing:.02,lf:17,rf:-14};
export const judgeBook=compile(Object.keys(judgeRest),judgeRest,{
 98:{snap:4,wind:[[.42,levelled,'out'],[1,{...levelled,y:36,z:-5,rx:.4,ar:1.1,al:1.1}]],hit:{...levelled,y:41,z:-9,rx:-.1,ar:.62,al:.62,wing:.85},after:[[5,{...levelled,y:40,z:-11,rx:-.18,ar:.5,al:.5,wing:1},'out'],[14,{...levelled,y:40,z:-7,rx:.02,ar:.4,al:.4,wing:.8}]]},
 99:{snap:5,wind:[[.2,{y:38,rx:.26,gy:39,gz:18,wing:.15}],[.58,lofted,'out'],[1,{...lofted,y:46.5,z:-8,rx:-.32,el:126*D,wing:1}]],hit:cloven,after:[[3,{...cloven,y:32,rx:.6,wing:1.4},'out'],[13,{...cloven,y:33.5}]]},
 100:{snap:5,wind:[[.26,{y:36,rx:.34,gx:-4,gy:56,gz:31,yaw:0,el:-52*D,two:1,wing:.1,lf:9,rf:-9}],[.62,{...judgeLeaping,y:42,fl:0,gy:88,rx:-.1,wing:.7},'out'],[1,judgeLeaping,'out']],hit:impaled},
 // Opens on the plunge, then the wings close over him while the blade stays in the deck.
 101:{snap:0,hit:impaled,after:[[3,{...impaled,y:31,rx:.5,wing:1.5},'out'],[10,{...impaled,y:31.5,rx:.34,wing:.4,cross:1},'out'],[-12,{...impaled,y:32,rx:.32,wing:.4,cross:1}]]},
 102:{snap:4,wind:[[1,{...impaled,el:-60*D,gy:58,wing:.1}]],hit:crowned,after:[[-3,{...crowned,y:47,rx:-.38,wing:1.85},'out']]},
 103:{snap:5,wind:[[.55,{y:45,rx:-.18,gx:-15,gy:100,gz:10,yaw:0,el:86*D,ox:34,oy:58,oz:20,wing:1.1,lf:8,rf:-10},'out'],[1,{y:46,rx:-.24,gx:-15,gy:102,gz:8,yaw:0,el:96*D,ox:34,oy:60,oz:20,wing:1.3,lf:8,rf:-10}]],hit:{...impaled,two:0,gx:-12,ox:32,oy:46,oz:16}},
 104:{snap:5,wind:[[.5,{...impaled,two:0,gx:-12,gy:64,ox:10,oy:52,oz:30,rx:.4,wing:.1,cross:.5},'out'],[1,{...impaled,two:0,gx:-12,gy:64,ox:8,oy:52,oz:29,y:32,rx:.46,wing:0,cross:.6}]],hit:crowned},
 105:{snap:5,wind:[[.3,rightAim,'out'],[.5,{...rightAim,ry:.56,ar:1.12}],[.56,{...rightAim,ry:.34,rx:.06,ar:.6,wing:.8},'out'],[.84,leftAim,'out'],[1,{...leftAim,ry:-.58,al:1.12}]],hit:{...leftAim,ry:-.34,rx:.04,al:.6,wing:.85},after:[[9,{...leftAim,ry:-.28,rx:.02,al:.45,wing:.7},'out']]},
 106:{snap:5,wind:[[.5,dragged,'out'],[1,{...dragged,y:34.5,z:-8,ry:-1,yaw:-168*D}]],hit:risen,after:[[5,{...risen,y:45,rx:-.22,ry:.76,gx:7,gy:92,gz:22,yaw:18*D,el:102*D,wing:1.5},'out'],[13,{...risen,y:44,rx:-.14,ry:.66,gx:6,gy:88,gz:23,yaw:18*D,el:96*D,wing:1.2}]]},
 107:{snap:4,hit:hurled,after:[[7,{...hurled,rx:-.34,z:-13},'out'],[20,judgeKneeling],[-14,{...judgeKneeling,y:32,rx:.44,wing:.12}]]},
 108:{snap:4,wind:[[.5,judgeKneeling,'out'],[1,{...judgeKneeling,y:30,rx:.56}]],hit:{...hurled,rx:-.5,wing:1.8},after:[[9,{...hurled,rx:-.42,wing:1.6},'out'],[99,{...judgeKneeling,rx:.4,wing:-.2}]]}
});
