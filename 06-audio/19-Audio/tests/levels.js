// Runs inside Chrome: renders the game's own audio code offline and measures it.
import { device } from '../src/device.js';
import { createSfx } from '../src/audio.js';
import { LEVEL, createScore } from '../../18-Music/src/score.js';
const RATE=48000;

function biquad(x,b0,b1,b2,a1,a2){
 const y=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0;
 for(let i=0;i<x.length;i++){const v=b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}
 return y;
}
// ITU-R BS.1770 K-weighting at 48 kHz.
const weigh=x=>biquad(biquad(x,1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585),1,-2,1,-1.99004745483398,.99007225036621);
function loudness(channels){
 const hop=RATE/10,size=hop*4,power=[];
 const list=channels.map(weigh),count=list[0].length;
 for(let at=0;at+size<=count;at+=hop){
  let sum=0;for(const x of list)for(let i=at;i<at+size;i++)sum+=x[i]*x[i];
  power.push(sum/size);
 }
 let crack=0;
 for(let at=0;at+hop<=count;at+=hop/4){let sum=0;for(const x of list)for(let i=at;i<at+hop;i++)sum+=x[i]*x[i];crack=Math.max(crack,sum/hop)}
 const db=p=>-.691+10*Math.log10(p||1e-12),mean=a=>a.reduce((s,v)=>s+v,0)/(a.length||1);
 const loud=power.filter(p=>db(p)>-70),gate=db(mean(loud))-10,kept=loud.filter(p=>db(p)>gate);
 return {integrated:db(mean(kept)),momentary:db(Math.max(...power,1e-12)),crack:db(crack),quietest:db(Math.min(...power.slice(20,-5),1)),blocks:power.map(p=>+db(p).toFixed(1))};
}
function fft(re,im){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]]}}
 for(let len=2;len<=n;len<<=1){
  const w=-2*Math.PI/len,wr=Math.cos(w),wi=Math.sin(w);
  for(let i=0;i<n;i+=len){let r=1,m=0;for(let k=0;k<len/2;k++){
   const a=i+k,b=a+len/2,tr=re[b]*r-im[b]*m,ti=re[b]*m+im[b]*r;
   re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;const q=r*wr-m*wi;m=r*wi+m*wr;r=q}}
 }
}
function spectrum(x){
 const n=4096,sum=new Float64Array(n/2),hop=Math.max(n,(x.length-n)/220|0);
 for(let at=0;at+n<=x.length;at+=hop){
  const re=new Float64Array(n),im=new Float64Array(n);
  for(let i=0;i<n;i++)re[i]=x[at+i]*(.5-.5*Math.cos(2*Math.PI*i/n));
  fft(re,im);for(let i=1;i<n/2;i++)sum[i]+=re[i]*re[i]+im[i]*im[i];
 }
 let total=0,mass=0,log=0;const bands=[120,300,700,1500,3000,6000,24000].map(top=>({top,v:0}));
 for(let i=1;i<n/2;i++){const hz=i*RATE/n;total+=sum[i];mass+=sum[i]*hz;log+=sum[i]*Math.log2(hz);bands.find(b=>hz<=b.top).v+=sum[i]}
 return {centroid:Math.round(mass/total),middle:Math.round(2**(log/total)),bands:bands.map(b=>Math.round(100*b.v/total))};
}
function measure(buffer,joins=[]){
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
 let peak=0,sum=0,bad=0,jump=0,where=0;
 for(const x of channels)for(let i=0;i<x.length;i++){
  const v=x[i];if(!Number.isFinite(v)){bad++;continue}
  peak=Math.max(peak,Math.abs(v));sum+=v;
  // Second difference: a click is a corner, not merely a steep wave.
  if(i>1){const d=Math.abs(v-2*x[i-1]+x[i-2]);if(d>jump){jump=d;where=i/RATE}}
 }
 const seams=joins.map(([at])=>{
  let most=0;const x=channels[0],from=Math.max(2,(at-.03)*RATE|0),to=Math.min(x.length,(at+.01)*RATE|0);
  for(let i=from;i<to;i++)most=Math.max(most,Math.abs(x[i]-2*x[i-1]+x[i-2]));
  return most;
 });
 return {peak:20*Math.log10(peak||1e-9),bad,dc:sum/channels[0].length/channels.length,jump,where,seams,...loudness(channels),...spectrum(channels[0])};
}
function wav(buffer,from=0,seconds=buffer.duration){
 const n=Math.min(buffer.length-from*RATE,seconds*RATE)|0,c=buffer.numberOfChannels,bytes=new DataView(new ArrayBuffer(44+n*c*2));
 const text=(at,s)=>{for(let i=0;i<s.length;i++)bytes.setUint8(at+i,s.charCodeAt(i))};
 text(0,'RIFF');bytes.setUint32(4,36+n*c*2,true);text(8,'WAVEfmt ');bytes.setUint32(16,16,true);bytes.setUint16(20,1,true);bytes.setUint16(22,c,true);
 bytes.setUint32(24,RATE,true);bytes.setUint32(28,RATE*c*2,true);bytes.setUint16(32,c*2,true);bytes.setUint16(34,16,true);text(36,'data');bytes.setUint32(40,n*c*2,true);
 for(let i=0;i<n;i++)for(let k=0;k<c;k++)bytes.setInt16(44+(i*c+k)*2,Math.max(-1,Math.min(1,buffer.getChannelData(k)[from*RATE+i]))*32767,true);
 return bytes.buffer;
}
const save=(name,buffer,from,seconds)=>fetch('/save/'+name,{method:'POST',body:wav(buffer,from,seconds)});

// moves: [[second, scene, options]]; the first row starts the score.
export async function music({moves,seconds=64,seed=7,volume=.55,name,excerpt}){
 const ctx=new OfflineAudioContext(2,seconds*RATE,RATE),out=ctx.createGain();out.gain.value=volume*LEVEL;out.connect(ctx.destination);
 const spans=[],make=ctx.createBufferSource.bind(ctx);
 ctx.createBufferSource=()=>{
  const unit=make(),start=unit.start.bind(unit),stop=unit.stop.bind(unit);let row;
  unit.start=(t,o)=>{row=[t,unit.loop?1e9:t+unit.buffer.duration/unit.playbackRate.value];spans.push(row);start(t,o||0)};
  unit.stop=t=>{row[1]=Math.min(row[1],t);stop(t)};
  return unit;
 };
 const score=createScore(ctx,out),built=performance.now();score.build();const build=performance.now()-built;
 score.vary(seed);
 const [[,first,options]]=moves;score.set(first,options);score.start(.05);
 const clock=performance.now();
 for(let t=0;t<seconds;t+=.05){for(const row of moves)if(row!==moves[0]&&row[0]<=t&&!row.used){row.used=1;row.struck=score.log.struck;score.set(row[1],row[2])}score.advance(t+.24)}
 const write=performance.now()-clock,bars=score.log.bars.map(([s,b,n],i,a)=>[s,b,(a[i+1]?.[2]??score.log.notes)-n]);
 const buffer=await ctx.startRendering();
 const edges=spans.flatMap(([a,b])=>[[a,1],[b,-1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let live=0,most=0;
 for(const [,d] of edges){live+=d;most=Math.max(most,live)}
 if(name)await save(name,buffer,...(excerpt||[]));
 const mean=spans.reduce((s,[a,b])=>s+Math.min(b,seconds)-a,0)/seconds;
 return {build,write,bars,voices:most,mean,joins:score.log.joins,...measure(buffer,score.log.joins)};
}
export async function effect({type,event={},volume=.79,name,seconds=3}){
 const ctx=new OfflineAudioContext(2,seconds*RATE,RATE);
 Object.defineProperty(ctx,'state',{value:'running'});device.ctx=ctx;
 const effects=createSfx();effects.volume(volume);effects.unlock();effects.play(type,event);
 const buffer=await ctx.startRendering();device.ctx=null;
 if(name)await save(name,buffer);
 return measure(buffer);
}
export async function file({url,volume}){
 const ctx=new OfflineAudioContext(2,64*RATE,RATE),source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());gain.gain.value=volume;source.connect(gain);gain.connect(ctx.destination);source.start();
 return measure(await ctx.startRendering());
}
window.levels={music,effect,file};
