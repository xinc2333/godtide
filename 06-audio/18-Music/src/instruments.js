import { RATE, air, bank, blank, dice, drive, fade, finish, lowpass, ring, thump } from '../../19-Audio/src/dsp.js';

const {sin,exp,floor,min,max,PI}=Math,TAU=PI*2;
export const hertz=midi=>440*2**((midi-69)/12);
// Plucked steel cable: a damped delay loop tuned by an allpass, two strings a hair apart.
function cable(out,r,hz,{fall,bright,gain=1,pick=.17}){
 const soft=.34,total=RATE/hz-soft,size=floor(total-.12),part=total-size,all=(1-part)/(1+part),line=new Float32Array(size);
 // The line starts as a pulled string: sine partials, so the note opens without a step.
 for(let k=1;k<=min(30,size/2.4);k++){
  const level=sin(PI*k*pick)/k**bright*(.85+r()*.3);
  for(let i=0;i<size;i++)line[i]+=level*sin(TAU*k*i/size);
 }
 for(let i=0;i<size;i++)line[i]+=(r()-.5)*.34*min(1,i/12);
 const keep=exp(-6.91/(fall*hz));
 let at=0,last=0,x1=0,y1=0;
 for(let i=0;i<out.length;i++){
  const v=line[at],mix=keep*((1-soft)*v+soft*last);last=v;
  y1=all*(mix-y1)+x1;x1=mix;
  line[at]=y1;at=at+1===size?0:at+1;
  out[i]+=v*gain*min(1,i/20);
 }
}
function pluck(midi,seconds,fall){
 const o=blank(seconds),r=dice(midi*131),hz=hertz(midi);
 cable(o,r,hz*.9992,{fall,bright:.72});cable(o,r,hz*1.0011,{fall:fall*.8,bright:.9,gain:.7,pick:.29});
 // The body is a steel box: two short plate modes under every note.
 ring(o,[[hz*2.76,.05,.35],[418,.05,.28],[1153,.028,.2]],{strike:.001});
 air(o,r,{len:.018,from:4200,to:2300,q:.6,gain:.3,shape:fade(.08,2)});
 return finish(drive(o,1.2),{peak:.8,tail:.2});
}
function glass(midi,seconds){
 const o=blank(seconds),hz=hertz(midi);let p=0,m=0;
 for(let i=0;i<o.length;i++){
  const t=i/RATE;p+=TAU*hz/RATE;m+=TAU*hz*3.507/RATE;
  o[i]=sin(p+sin(m)*(midi>70?1.3:2)*exp(-t*7))*exp(-t*2.1)*min(1,t*350)+.24*sin(p*2.004)*exp(-t*3.6);
 }
 return finish(o,{peak:.8,tail:.3});
}
function pulse(midi,seconds,bite,sub){
 const o=blank(seconds),hz=hertz(midi),rows=[];
 for(let k=1;k*hz<bite&&k<26;k++)rows.push([hz*k*(1+.0002*k*k),u=>exp(-u*seconds*(3.2+k*1.1))/k**.62,k*.4]);
 rows.push([hz/2,u=>sub*(1-u)**1.4,0]);
 bank(o,rows);
 for(let i=0;i<90;i++)o[i]*=i/90;
 return finish(drive(o,1.6),{peak:.82,tail:.05});
}
function growl(midi,seconds){
 const o=blank(seconds),hz=hertz(midi);let p=0,m=0,g=0;
 for(let i=0;i<o.length;i++){
  const u=i/o.length,t=i/RATE;p+=TAU*hz/RATE;m+=TAU*hz*1.5/RATE;g+=TAU*(5.2+u*3)/RATE;
  const open=min(1,t*14)*(1-u)**1.1;
  o[i]=(sin(p+(2.4*open+.7*sin(g))*sin(m))+.5*sin(p*.5))*open;
 }
 lowpass(drive(o,2.6),2100);
 return finish(o,{peak:.8,tail:.08});
}
function kick(){
 const o=blank(.4);
 thump(o,{len:.32,from:190,to:52,bend:24,hold:1.2});
 air(o,dice(5),{len:.014,from:2900,q:.5,gain:.7,shape:fade(.05,3)});ring(o,[[231,.24,.12],[540,.16,.07],[1310,.07,.04]]);
 return finish(drive(o,1.5),{peak:.9});
}
function anvil(shift){
 const o=blank(.44),r=dice(17+shift*100|0);
 ring(o,[[411,.42,.22],[633,.5,.32],[1021,.46,.38],[1597,.4,.34],[2310,.26,.3],[3190,.2,.22],[4530,.12,.16]].map(([h,l,f])=>[h*shift,l,f]));
 air(o,r,{len:.17,from:2700,to:1500,q:.5,gain:.95,shape:fade(.01,2.2)});thump(o,{len:.1,from:290,to:150,gain:.5});
 return finish(drive(o,1.3),{peak:.86,tail:.06});
}
function pipe(){
 const o=blank(.52);
 ring(o,[[196,.5,.4],[540,.55,.5],[1058,.4,.42],[1748,.28,.3],[2611,.16,.2]]);
 air(o,dice(31),{len:.02,from:3600,q:.6,gain:.35,shape:fade(.05,2)});
 return finish(o,{peak:.82,tail:.1});
}
function tick(){
 const o=blank(.1);
 ring(o,[[3260,.3,.05],[5170,.4,.06],[7340,.36,.05],[9480,.26,.035]],{strike:.0002});
 air(o,dice(41),{len:.05,from:9000,q:.5,kind:'high',gain:.4,shape:fade(.02,3)});
 return finish(o,{peak:.7});
}
function links(){
 const o=blank(.26),r=dice(53);
 for(let i=0;i<8;i++)ring(o,[[2100+r()*2900,.4*(1-i*.08),.05],[4700+r()*3300,.3*(1-i*.08),.035]],{at:.004+i*.024+r()*.012,strike:.0002});
 return finish(o,{peak:.7});
}
function steam(seconds,seed){
 const o=blank(seconds);
 air(o,dice(seed),{len:seconds,from:6400,to:4300,q:.6,kind:'high',gain:1,shape:fade(.03,2.2)});
 air(o,dice(seed+1),{len:seconds,from:3100,to:2300,q:1,gain:.35,shape:fade(.06,2.6)});
 return finish(o,{peak:.7});
}
function drum(from,to,seed){
 const o=blank(.5);
 thump(o,{len:.48,from,to,bend:13,hold:1.1});thump(o,{len:.3,from:from*1.59,to:to*1.59,bend:16,gain:.38});
 air(o,dice(seed),{len:.09,from:1500,to:420,q:.6,gain:.9,shape:fade(.03,2)});ring(o,[[to*4.3,.18,.3],[to*6.9,.11,.22]]);
 return finish(drive(o,1.35),{peak:.86,tail:.08});
}
function plate(){
 const o=blank(3.4),r=dice(71),rows=[];
 for(let i=0;i<34;i++){const hz=118*1.128**i*(.97+r()*.06);rows.push([hz,(.5+r()*.5)/(1+i*.06),3.8/(1+i*.09)])}
 ring(o,rows,{strike:.004});air(o,r,{len:1.2,from:5200,to:1700,q:.5,gain:.7,shape:fade(.01,3)});
 return finish(o,{peak:.82,tail:.5});
}
function swell(){
 const o=blank(5.6),r=dice(83);
 air(o,r,{len:5.6,from:260,to:760,q:.75,gain:1,shape:u=>sin(PI*u**.8)**2});
 air(o,r,{at:.8,len:4.4,from:1500,to:2700,q:.6,gain:.4,shape:u=>sin(PI*u**1.25)**3*(.72+.28*sin(u*31))});
 return finish(o,{peak:.7,tail:.2});
}
function rise(){
 const o=blank(2),r=dice(97);
 air(o,r,{len:2,from:420,to:5200,q:1.1,gain:.9,shape:u=>u**2.6});
 bank(o,[1,1.063,2.01,3.17,4.24].map((n,i)=>[156*n,u=>u**3*.34/(1+i*.4),i]));
 return finish(o,{peak:.76,tail:.03});
}
// A bowed plate: 4 s loop, every partial on a quarter-hertz grid so the seam is silent.
function loop(rows){
 const o=blank(4),grid=hz=>Math.round(hz*4)/4;
 bank(o,rows.map(([hz,level,sway=0,turn=1],i)=>[grid(hz),sway?u=>level*(1+sway*sin(TAU*(turn*u+i*.37))):level,i*1.9]));
 return finish(o,{rms:.17,peak:.8,loop:true});
}
function bowed(midi){
 const hz=hertz(midi),rows=[];
 for(let k=1;k<=15;k++){const level=1/k**1.12*(k%4===0?.45:1);rows.push([hz*k,level,.35,1+k%3],[hz*k*1.0043,level*.62,.3,2])}
 rows.push([hz*2.76,.16,.8,1],[hz*5.4,.1,.85,2],[hz*8.93,.05,.9,3]);
 return loop(rows);
}
function chord(root,steps,dark){
 const rows=[];
 for(const [n,step] of steps.entries())for(let k=1;k<=7;k++){
  const hz=hertz(root+step)*k,level=(n===0?1:.74)/k**dark;
  rows.push([hz,level,.28,1+(n+k)%3],[hz+.75+n*.25,level*.8,.28,2]);
 }
 return loop(rows);
}
function deep(){
 return loop([[36.75,.5,.2,1],[73.5,.75,.25,2],[73.75,.4,.2,1],[110.25,.34,.5,3],[147,.26,.6,1],[220.25,.14,.7,2],[293.75,.07,.8,1]]);
}
function bow(midi,seconds,attack){
 const o=blank(seconds),hz=hertz(midi),rows=[];
 for(let k=1;k*hz<4200;k++){
  const level=1/k**.95,at=u=>level*min(1,u*seconds/attack)*(1-u)**(1.1+k*.13);
  rows.push([hz*k,at,k],[hz*k*1.0052,u=>.7*at(u),k*2.3]);
 }
 bank(o,rows);air(o,dice(midi),{len:seconds*.6,from:hz*9,q:.8,gain:.3,shape:fade(.06,2)});
 return finish(drive(o,.8),{peak:.8,tail:.04});
}
function horn(midi,seconds){
 const o=blank(seconds),hz=hertz(midi),rows=[];
 for(let k=1;k<=13;k++){
  const open=u=>{const lift=min(1,u*seconds*4.2)*(1-u)**.6;return lift/k**(2-lift*1.02)};
  rows.push([hz*k,open,k],[hz*k*1.0046,u=>.8*open(u),k*1.7]);
 }
 bank(o,rows);
 return finish(drive(o,.6),{peak:.8,tail:.12});
}
// name: [maker, base note]. The order is the order of need: menu first, boss last.
export const RACK={
 deep:[deep,38],minor:[()=>chord(50,[0,7,15],1.55),50],glassLow:[()=>glass(62,2.6),62],glassHigh:[()=>glass(74,2.2),74],swell:[swell,0],
 pluckLow:[()=>pluck(50,2.2,3.4),50],pluckMid:[()=>pluck(57,2,2.9),57],pluckHigh:[()=>pluck(64,1.8,2.4),64],pluckTop:[()=>pluck(71,1.5,1.9),71],major:[()=>chord(50,[0,7,16],1.55),50],
 kick:[kick,0],pulse:[()=>pulse(38,.42,1500,.34),38],anvil:[()=>anvil(1),0],tick:[tick,0],pipe:[pipe,0],plate:[plate,0],
 pulseHigh:[()=>pulse(44,.4,1700,.28),44],drum:[()=>drum(168,92,61),0],drumLow:[()=>drum(132,66,67),0],links:[links,0],steam:[()=>steam(.09,101),0],vent:[()=>steam(.42,107),0],
 rise:[rise,0],bow:[()=>bow(50,.3,.012),50],bowHigh:[()=>bow(57,.26,.01),57],bowed:[()=>bowed(38),38],anvilLow:[()=>anvil(.74),0],
 horn:[()=>horn(38,2.6),38],hornHigh:[()=>horn(50,2),50],growl:[()=>growl(38,.62),38]
};
export const RACK_ORDER=Object.keys(RACK);
// Tunnel impulse: early slaps from a long concrete channel, then a darkening tail.
export function tunnel(ctx){
 const rate=ctx.sampleRate,count=rate*1.9|0,buffer=ctx.createBuffer(2,count,rate);
 for(let side=0;side<2;side++){
  const data=buffer.getChannelData(side),r=dice(211+side*977);let y=0;
  for(let i=0;i<count;i++){
   const t=i/rate;y+=(r()*2-1-y)*(.09+.5*exp(-t*4.2));
   data[i]=y*exp(-t*3.3)*min(1,t*90);
  }
  for(const [n,at] of [.013,.029,.047,.071,.098].entries()){const i=(at+side*.0037)*rate|0;if(i<count)data[i]+=.5*(n%2?-1:1)/(1+n*.6)}
 }
 return buffer;
}
