// Every body motion of the game, written as actions instead of recorded frames.
// A clip is five poses (rest, load, contact, follow-through, rest) or one cycle.
// Coordinates: +Z forward, +X the left hand side, lengths in fractions of a limb.
const {sin,cos,PI,max,min,abs}=Math;
export const stride=75,FRAMES=49;
// Where in a clip the contact pose sits. The rest use .47.
export const landmarks={19:.59,20:.49,21:.39,23:.41,24:.39,25:.56,26:.39,27:.47,28:.32,29:.38,30:.47,31:.61,32:.72,33:.37,34:.7,35:.49,36:.4,74:.51,98:.64};
const HAND=[-.22,-.86,.2],REST={slide:0,hop:-.03,push:0,lean:.06,turn:0,tilt:0,look:0,R:HAND,L:[.22,-.86,.2],stance:.1,step:[0,0]};
const pose=change=>({...REST,...change});
const flip=([x,y,z])=>[-x,y,z],near=([x,y,z],dx=.13,dy=-.1,dz=-.08)=>[x+dx,y+dy,z+dz];
const wave=(t,shift=0)=>sin(2*PI*(t+shift));

// One-shot actions. k is the power, side the direction of travel (+1 moves toward the left).
const swing=(side,rise,k=1,two=true)=>{
 const R=[[-.68*side,-.24-.46*rise,-.12],[-.04,-.24,.86],[.6*side,-.24+.46*rise,.3]];
 const L=R.map(two?p=>near(p):p=>[.35-p[0]*.4,-.45,-.3*p[2]]);
 return [pose({turn:-.92*side*k,lean:.07,hop:-.09*k,push:-.07,R:R[0],L:L[0],stance:.22}),
  pose({turn:.12*side,lean:.24*k,hop:-.15*k,push:.12*k,tilt:.09*side,R:R[1],L:L[1],stance:.38,step:[.18,0]}),
  pose({turn:1.05*side*k,lean:.19*k,hop:-.12*k,push:.09,tilt:.14*side,R:R[2],L:L[2],stance:.3})];
};
const chop=(k=1,two=true,twist=.2)=>{
 const R=[[-.17,.74,-.13],[-.05,-.19,.86],[.02,-.66,.5]];
 const L=two?R.map(p=>near(p,.16,-.06)):[[.5,-.2,.35],[.36,-.6,-.1],[.3,-.72,-.2]];
 return [pose({lean:-.27*k,turn:-twist,hop:.02,push:-.06*k,look:-.1,R:R[0],L:L[0]}),
  pose({lean:.56*k,turn:twist*.4,hop:-.17*k,push:.12*k,R:R[1],L:L[1],stance:.36,step:[.12,0]}),
  pose({lean:.7*k,turn:twist,hop:-.22*k,push:.1*k,look:.12,R:R[2],L:L[2],stance:.4})];
};
const thrust=(k=1,height=0,two=false,side=1)=>{
 const R=[[-.36,-.36,-.46],[-.05,-.12+height,.96],[-.12,-.33,.58]];
 const L=R.map(two?p=>near(p,.15,-.05,.14):p=>[.3,-.5,.3-.7*p[2]]);
 const [r,l]=side>0?[R,L]:[L.map(flip),R.map(flip)];
 return [pose({turn:-.62*side*k,lean:.1,hop:-.11*k,push:-.1*k,R:r[0],L:l[0],stance:.24}),
  pose({turn:.42*side*k,lean:.33*k,hop:-.18*k,push:.27*k,R:r[1],L:l[1],stance:.5,step:[.1,.16]}),
  pose({turn:.17*side,lean:.24*k,hop:-.13*k,push:.17*k,R:r[2],L:l[2],stance:.36})];
};
const whirl=(k,dir)=>[
 pose({turn:-1.25*dir*k,lean:.13,hop:-.16,R:[-.62*dir,-.3,-.25],L:[-.42*dir,-.4,-.05],stance:.3}),
 pose({turn:.08*dir,lean:.21,hop:-.1,tilt:.16*dir,R:[-.32,-.16,.84],L:[.4,-.2,.62],stance:.42,step:[.24,.05]}),
 pose({turn:1.52*dir*k,lean:.1,hop:-.17,tilt:.08*dir,R:[.66*dir,-.22,-.1],L:[.48*dir,-.35,-.22],stance:.3,step:[0,.2]})];
const shoot=(k=1,up=0,two=true)=>{
 const R=[-.1,-.13+up,.88],L=two?[.09,-.16+up,.78]:[.34,-.68,.02];
 return [pose({turn:-.2,lean:.13,hop:-.06,R,L,look:-up*.3}),
  pose({turn:-.28-.12*k,lean:.08-.21*k,hop:-.08,push:-.09*k,look:-.05-up*.3,R:[R[0]-.03,R[1]+.13*k,.88-.24*k],L:two?[L[0],L[1]+.1*k,.78-.2*k]:L,stance:.24}),
  pose({turn:-.22,lean:.1-.06*k,hop:-.07,push:-.05*k,R:[R[0],R[1]+.04*k,.82],L})];
};
const draw=(k=1,up=0)=>[
 pose({turn:-.28,lean:.08,hop:-.05,R:[.02,-.2+up*.6,.72],L:[.12,-.12+up,.9]}),
 pose({turn:-.72*k,lean:-.04-up*.12,hop:-.1,push:-.05*k,look:-up*.35,R:[-.5,.02+up*.3,.08],L:[.14,-.05+up,.95],stance:.32}),
 pose({turn:-.34,lean:.07,hop:-.07,R:[-.66,.03+up*.2,-.16],L:[.16,-.12+up*.8,.9],stance:.26})];
const toss=(k=1,over=1,side=1)=>{
 const R=[[-.52,.34*over-.2,-.42],[.04,.18*over-.12,.94],[.4,-.52,.46]],L=[[.32,-.2,.6],[.44,-.55,-.05],[.36,-.6,-.34]];
 const [r,l]=side>0?[R,L]:[L.map(flip),R.map(flip)];
 return [pose({turn:-.8*side*k,lean:-.13*k*over,hop:-.08,push:-.08,R:r[0],L:l[0],stance:.2}),
  pose({turn:.52*side*k,lean:.36*k,hop:-.12,push:.16*k,R:r[1],L:l[1],stance:.36,step:[0,.14]}),
  pose({turn:.84*side*k,lean:.44*k,hop:-.14*k,push:.13*k,R:r[2],L:l[2],stance:.32})];
};
const reel=(k=1,side=1)=>[
 pose({turn:.2*side*k,lean:-.2*k,push:-.07*k,look:-.22*k,R:[-.42,-.6,.22],L:[.42,-.6,.22]}),
 pose({turn:.52*side*k,lean:-.5*k,tilt:.24*side*k,hop:-.1*k,push:-.21*k,look:.34*k,R:[-.62,-.3,.42],L:[.6,-.36,.36],stance:.34,step:side>0?[.16*k,0]:[0,.16*k]}),
 pose({turn:.2*side*k,lean:.24*k,tilt:.1*side*k,hop:-.16*k,push:-.13*k,look:.18,R:[-.38,-.72,.3],L:[.36,-.74,.26],stance:.28})];
const guard=(k=1,height=0,turn=-.25)=>[
 pose({turn:turn*.6,lean:.1,hop:-.07*k,R:[-.05,-.32+height,.55],L:[.2,-.36+height,.52]}),
 pose({turn,lean:.2*k,hop:-.19*k,push:-.05,look:.05,R:[.08,-.14+height,.68],L:[.12,-.2+height,.64],stance:.42}),
 pose({turn:turn*.8,lean:.14,hop:-.15*k,push:-.09*k,R:[.03,-.22+height,.58],L:[.17,-.27+height,.55],stance:.36})];
const lift=(k=1,both=true,turn=0)=>[
 pose({turn,lean:.3*k,hop:-.14*k,R:[-.18,-.62,.42],L:both?[.18,-.62,.42]:[.3,-.6,.1],stance:.2}),
 pose({turn:-turn,lean:-.24*k,hop:.02,push:.04,look:-.3*k,R:[-.26,.8*k,.24],L:both?[.26,.8*k,.24]:[.4,-.42,.3],stance:.16}),
 pose({turn:0,lean:-.1*k,hop:-.03,look:-.16*k,R:[-.42,.42*k,.4],L:both?[.42,.42*k,.4]:[.34,-.55,.25]})];
const press=(k=1,turn=0)=>[
 pose({turn:-turn,lean:-.18*k,hop:.03,look:-.12,R:[-.3,.5,.26],L:[.3,.5,.26]}),
 pose({turn,lean:.64*k,hop:-.33*k,push:.06,look:-.18,R:[-.16,-.68,.6],L:[.16,-.68,.6],stance:.55,step:[.08,.08]}),
 pose({turn:turn*.5,lean:.48*k,hop:-.29*k,look:-.1,R:[-.24,-.76,.5],L:[.24,-.76,.5],stance:.5})];
const kneel=(k=1,work=0)=>[
 pose({lean:.3*k,hop:-.24*k,R:[-.16,-.6,.5],L:[.2,-.66,.42],stance:.3}),
 pose({lean:.52*k,turn:.18*work,hop:-.46*k,look:.2,R:[-.08+.12*work,-.42,.72],L:[.14,-.6,.6],stance:.6,step:[.12,0]}),
 pose({lean:.45*k,turn:-.2*work,hop:-.42*k,look:.14,R:[-.12-.14*work,-.56,.6],L:[.16,-.5,.62],stance:.56,step:[.08,0]})];
const leap=(k=1,fold=1,side=0)=>[
 pose({lean:.36*k,turn:.2*side,hop:-.28*k,R:[-.36,-.56,-.42],L:[.36,-.56,-.42],stance:.4}),
 pose({lean:.18-.12*fold,turn:-.3*side,tilt:.2*side,hop:.2*k,push:.2*k,R:[-.5,.05,.38],L:[.5,.05,.38],stance:.26,step:[.42*fold,.3*fold]}),
 pose({lean:.4*k,hop:-.2*k,push:.12*k,R:[-.42,-.4,.32],L:[.42,-.4,.32],stance:.45})];
const slip=(lean,side,push,k=1)=>[
 pose({lean:lean*.5,turn:.2*side,hop:-.13*k,push:push*.3,slide:.04*side,R:[-.4,-.66,-.14],L:[.4,-.66,-.14],stance:.3}),
 pose({lean,turn:.36*side,tilt:.3*side,hop:-.27*k,push,slide:.13*side,R:[-.46,-.5,-.42],L:[.46,-.5,-.34],stance:.5,step:[.22*k,.05]}),
 pose({lean:lean*.6,turn:.12*side,tilt:.12*side,hop:-.18*k,push:push*.6,slide:.06*side,R:[-.36,-.66,.05],L:[.36,-.66,.05],stance:.36})];
const tumble=(...stages)=>stages.map(([lean,hop,push,reach,look=0])=>pose({lean,hop,push,look,R:[-.3,-.7+reach,.42],L:[.3,-.7+reach,.42],stance:.45,step:[.3,.3]}));

// Cycles. The gait gives the swing of hips and arms. Feet stay planted by the leg solver.
const breathe=(base={},depth=1,rate=1)=>t=>{
 const air=wave(t*rate),slow=wave(t,.2),still=pose(base);
 return {...still,hop:still.hop+.008*air*depth,lean:still.lean+.018*air*depth,turn:still.turn+.02*slow*depth,look:still.look-.012*air,
  R:still.R.map((v,i)=>v+[.012*slow,.018*air,.014*air][i]*depth),L:still.L.map((v,i)=>v+[.012*slow,.018*air,.014*air][i]*depth)};
};
const walk=({lean=.08,arm=.4,bob=.02,twist=.12,lift:up=.14,carry=null,tilt=.03,drop=-.03,side=0})=>t=>{
 const s=wave(t),fold=.18*arm;
 const free=(sign,x)=>[x,-.84+fold+.1*arm*abs(s),.1+sign*arm*s];
 return pose({lean:lean+.02*wave(2*t),turn:twist*s+side,tilt:tilt*cos(2*PI*t),hop:drop+bob*cos(4*PI*t),slide:tilt*.5*s,
  R:carry?carry[0].map((v,i)=>v+[.02*s,.02*wave(2*t),.05*s][i]):free(-1,-.24),L:carry?carry[1].map((v,i)=>v+[.02*s,.02*wave(2*t),-.05*s][i]):free(1,.24),
  stance:.12+.1*arm,step:[max(0,wave(t,.25))*up,max(0,-wave(t,.25))*up]});
};
const ready=[[-.12,-.42,.6],[.14,-.5,.52]],aim=[[-.1,-.12,.9],[.1,-.16,.8]],hold=[[-.24,-.12,.72],[.3,-.3,.52]];

const actions=[
 // 1-18 the heroine without a weapon stroke
 breathe({},1,1),breathe({lean:.14,hop:-.09,turn:-.16,R:ready[0],L:ready[1],stance:.24},1.3,2),walk({arm:.32}),
 walk({lean:.32,arm:.8,bob:.035,twist:.24,lift:.42,drop:-.07}),walk({lean:-.08,arm:.36,lift:.2}),walk({lean:.13,arm:.34,twist:.2,side:.34,lift:.26}),walk({lean:.24,arm:.66,bob:.03,twist:.2,side:.16,lift:.34}),
 slip(.42,0,.14,.7),slip(-.24,0,-.14,.8),slip(.16,1,.05,.7),slip(.52,.2,.26),slip(-.3,-.2,-.24),slip(.24,1,.1,1.05),
 tumble([.9,-.44,.12,.2,.4],[1.5,-.62,.24,.32,.6],[.7,-.4,.2,.1,.2]),reel(.62,1),reel(1.15,-1),
 tumble([-1.2,-.74,-.12,.1],[.5,-.46,.02,.16,.2],[.32,-.2,.02,.04]),lift(.62,false,-.14),
 // 19-36 greatsword
 swing(1,.12),swing(-1,.6),whirl(1,1),breathe({lean:.26,turn:-.72,hop:-.16,R:[-.62,-.5,-.2],L:[-.36,-.56,-.04],stance:.36},.7,2),thrust(.9,.04,true),chop(1.1,true,.36),
 thrust(1.2,-.05,true),swing(1,.72,1.05),guard(1,.12,-.36),swing(-1,.84,.94),thrust(.8,-.1,true,-1),thrust(1.1,.02),
 chop(1.25),whirl(1.12,-1),swing(1,-.42,1.1),swing(-1,-.24,.82),whirl(1.24,1),swing(-1,.06,1.12,false),
 // 37-54 launcher
 shoot(.7),shoot(.86,.03),shoot(1.3,.08),breathe({turn:-.3,lean:.14,hop:-.09,R:aim[0],L:aim[1],stance:.28},.6,2),draw(1,.1),draw(1.1,.42),
 shoot(1,-.06,false),shoot(1.16,.12),guard(.9,.02,-.4),shoot(.92,.2,false),toss(.8,.8),draw(1.12,-.04),draw(1.06,.64),
 kneel(.42,.7),leap(.5,.8,.3),kneel(.34,1.2),toss(.9,1.3,-1),guard(.7,-.16,.24),
 // 55-72 ring
 toss(.72,.3),toss(.8,.34,-1),toss(1.06,.86),breathe({turn:.22,lean:.1,hop:-.08,R:hold[0],L:hold[1],stance:.26},1.2,2),lift(.94,false,.3),lift(1.1),
 slip(.62,-.3,.3,1.1),toss(1.15,1.34),guard(1,.16,.3),toss(.7,.1),lift(1.22,true,.42),swing(-1,.2,.8,false),
 whirl(.94,-1),thrust(1,.12,false,-1),toss(.94,-.3,-1),press(.62,.2),guard(.82,-.06,.5),kneel(.5,.6),
 // 73-78 dock guard
 walk({lean:.14,arm:.26,twist:.12,lift:.2,carry:[[-.4,-.52,.36],[.4,-.52,.36]]}),press(1.06),swing(1,.18,.9,false),guard(1.12,.1,.2),chop(1.16,true,.1),reel(1.05,1),
 // 79-84 hound
 walk({lean:.42,arm:.72,bob:.06,twist:.2,lift:.5,drop:-.08}),leap(1.1,.9),leap(.86,.7,1),thrust(1.2,-.2),reel(1.24,-1),slip(.5,-.6,-.2,1.1),
 // 85-90 lantern bearer
 breathe({lean:.08,R:[-.2,.05,.62],L:[.25,-.8,.2]},1.6,1),lift(.6,false,.12),shoot(.5,.56,false),breathe({lean:.12,hop:-.06,R:[-.05,-.2,.7],L:[.2,-.3,.6]},1.1,1),draw(.7,.3),reel(.7,1),
 // 91-96 shield bearer
 walk({lean:.12,arm:.2,twist:.08,lift:.18,tilt:.05,carry:[[-.25,-.45,.5],[.12,-.24,.7]]}),thrust(1.3,-.08,false,-1),thrust(1,.06),kneel(1,1),guard(1.2,-.02,.42),reel(1.3,-1),
 // 97-108 seraph
 walk({lean:.05,arm:.3,bob:.014,twist:.1,lift:.16,tilt:.02}),draw(1.2,.7),chop(1.32,false,.42),press(1.2,.2),guard(1.1,.24,-.1),lift(1.06),
 whirl(1.3,-1),chop(1.4,true,-.3),swing(1,-.3,1.3),leap(.7,1.2,-.6),kneel(1.3,.3),
 tumble([-.3,-.12,-.06,.3,.3],[-1.05,-.6,-.2,.5,.5],[-1.52,-.88,-.34,.2,.2])
];

// Lay a pose out in the channel order used by the rigs: hips, spine, chest, head,
// then upper arm, forearm, hand, thigh, shin and foot for the right and the left side.
function channels(p){
 const out=new Float32Array(stride),{lean,turn,tilt}=p;
 out.set([p.slide,p.hop,p.push,lean*.52,turn*.48,tilt*.5,lean*.74,turn*.72,tilt*.7,lean,turn,tilt,lean*.55+p.look,turn*.42,tilt*.5]);
 for(const side of [-1,1]){
  const [x,y,z]=side<0?p.R:p.L,base=side<0?15:45,reach=y+.86;
  const raise=-1.32*reach-.3*z,open=.62*turn+side*.5*(1-min(1,abs(x)))-x*.9;
  out.set([raise*.8,open*.5,side*reach*.5],base);
  out.set([raise,open*.8,side*reach*.35,.5*x+side*.2,.52*y-.24,.42*z-.16],base+3);
  out.set([raise+lean*.3,open,side*reach*.3,x,y,z],base+6);
  const lifted=p.step[side<0?0:1],knee=side*(.04+p.stance*.45);
  out.set([-lifted*1.6,0,0],base+15);
  out.set([lifted*1.2,0,0,knee,-.94+lifted*.4,.1+lifted],base+18);
  out.set([lifted*.6,0,0,knee*.8,min(-.02,-1-p.hop*.6+lifted),lifted*.4],base+24);
 }
 return out;
}
// Passes through every pose without stopping at it. Slopes follow the neighbours in time.
function through(times,poses,t){
 let i=0;while(i<times.length-2&&t>times[i+1])i++;
 const span=times[i+1]-times[i],u=(t-times[i])/span,u2=u*u,u3=u2*u,last=times.length-1;
 const slope=(j,c)=>j===0||j===last?0:(poses[j+1][c]-poses[j-1][c])/(times[j+1]-times[j-1])*.72;
 return Float32Array.from({length:stride},(_,c)=>(2*u3-3*u2+1)*poses[i][c]+(u3-2*u2+u)*span*slope(i,c)+(3*u2-2*u3)*poses[i+1][c]+(u3-u2)*span*slope(i+1,c));
}
export const library=actions.map((action,index)=>{
 const id=index+1,keys=new Int16Array(stride*FRAMES),peak=landmarks[id]??.47;
 const times=[0,.52*peak,peak,peak+.51*(1-peak),1],poses=typeof action==='function'?null:[pose({}),...action,pose({})].map(channels);
 for(let frame=0;frame<FRAMES;frame++){
  const t=frame/(FRAMES-1),row=poses?through(times,poses,t):channels(action(t));
  for(let c=0;c<stride;c++)keys[frame*stride+c]=Math.round(max(-3.2,min(3.2,row[c]))*1e4);
 }
 return {id,count:FRAMES,keys};
});
