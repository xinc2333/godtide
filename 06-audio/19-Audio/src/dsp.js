// Small sample-domain toolkit. Every sound in the game is computed here at start, never loaded.
export const RATE=32000;
const {sin,cos,exp,tanh,abs,sqrt,tan,min,max,PI}=Math,TAU=PI*2;
export const blank=seconds=>new Float32Array(Math.ceil(seconds*RATE));
export function dice(seed){
 let s=seed>>>0;
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
}
// Struck resonances: each partial is a decaying two-pole ring, so dozens stay cheap.
// rows are [hertz, level, seconds to fall 60 dB].
export function ring(out,rows,{at=0,gain=1,strike=.0006}={}){
 const from=at*RATE|0,soft=max(1,strike*RATE|0);
 for(const [hz,level,fall] of rows){
  if(hz>RATE*.46)continue;
  const w=TAU*hz/RATE,r=exp(-6.91/(fall*RATE)),k=2*r*cos(w),q=r*r;
  let a=0,b=-sin(w)*r*level*gain/r;
  const end=min(out.length,from+fall*RATE*1.25|0);
  for(let i=from;i<end;i++){
   const v=k*a-q*b;b=a;a=v;
   const n=i-from;out[i]+=n<soft?v*n/soft:v;
  }
 }
 return out;
}
// Steady partials with block-wise levels: rows are [hertz, level(u) or number, phase].
export function bank(out,rows,{at=0,len=out.length/RATE-at,gain=1}={}){
 const start=at*RATE|0,count=min(out.length-start,len*RATE|0);
 for(const [hz,level,phase=0] of rows){
  if(hz>RATE*.46)continue;
  const w=TAU*hz/RATE,k=2*cos(w),moving=typeof level==='function';
  let a=sin(phase-w),b=sin(phase-2*w),v=moving?level(0):level,step=0;
  for(let i=0;i<count;i++){
   if(moving&&!(i&63)){const next=level(min(1,(i+64)/count));step=(next-v)/64}
   const x=k*a-b;b=a;a=x;
   out[start+i]+=x*v*gain;v+=step;
  }
 }
 return out;
}
// Filtered noise with a moving centre. shape(u) is the level over 0..1.
export function air(out,random,{at=0,len,from,to=from,q=.8,kind='band',gain=1,shape}){
 const start=at*RATE|0,count=min(out.length-start,len*RATE|0),damp=1/q;
 let s1=0,s2=0,g=0,a1=0,a2=0,a3=0,level=0,next=0,step=0;
 for(let i=0;i<count;i++){
  if(!(i&15)){
   const u=i/count;
   g=tan(PI*min(.45,from*(to/from)**u/RATE));a1=1/(1+g*(g+damp));a2=g*a1;a3=g*a2;
   next=shape(u);step=(next-level)/16;
  }
  level+=step;
  const x=random()*2-1,v3=x-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;
  s1=2*v1-s1;s2=2*v2-s2;
  out[start+i]+=(kind==='band'?v1*damp:kind==='low'?v2:x-damp*v1-v2)*level*gain;
 }
 return out;
}
export const fade=(attack,power=2)=>u=>u<attack?u/attack:((1-u)/(1-attack))**power;
// A pitch-swept body for drums and landings.
export function thump(out,{at=0,len,from,to,gain=1,bend=18,hold=1}){
 const start=at*RATE|0,count=min(out.length-start,len*RATE|0);
 let phase=0;
 for(let i=0;i<count;i++){
  const t=i/RATE,u=i/count;
  phase+=TAU*(to+(from-to)*exp(-bend*t))/RATE;
  out[start+i]+=sin(phase)*gain*(1-u)**(1.6*hold)*min(1,i/40);
 }
 return out;
}
export function drive(out,amount){for(let i=0;i<out.length;i++)out[i]=tanh(out[i]*amount);return out}
export function lowpass(out,hertz){
 const a=1-exp(-TAU*hertz/RATE);let y=0;
 for(let i=0;i<out.length;i++)out[i]=y+=a*(out[i]-y);
 return out;
}
// Remove offset, close the tail, and bring to a set loudness without passing the ceiling.
export function finish(out,{rms=0,peak=.82,tail=.012,loop=false}={}){
 let x=0,y=0,mean=0;
 if(loop){for(const v of out)mean+=v;mean/=out.length;for(let i=0;i<out.length;i++)out[i]-=mean}
 else for(let i=0;i<out.length;i++){const v=out[i];y=.9965*(y+v-x);x=v;out[i]=y}
 let top=0,sum=0;
 for(const v of out){top=max(top,abs(v));sum+=v*v}
 if(!top)return out;
 let k=peak/top;
 if(rms){
  k=rms/sqrt(sum/out.length);
  // Loud attacks bend into the ceiling instead of clipping.
  if(k*top>peak){for(let i=0;i<out.length;i++)out[i]=peak*tanh(out[i]*k/peak);k=1}
 }
 const end=loop?0:tail*RATE|0;
 for(let i=0;i<out.length;i++){const left=out.length-1-i;out[i]*=k*(left<end?left/end:1)*(!loop&&i<16?i/16:1)}
 return out;
}
export function toBuffer(ctx,data){
 const buffer=ctx.createBuffer(1,data.length,RATE);
 buffer.getChannelData(0).set(data);
 return buffer;
}
