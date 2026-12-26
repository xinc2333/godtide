import { air, bank, blank, dice, drive, fade, finish, lowpass, ring, thump } from './dsp.js';

// Short contact sounds built from struck metal, filtered noise and pitch-swept bodies.
const steel=(base,level,fall,rows=[1,1.63,2.41,3.27,4.6,6.13])=>rows.map((n,i)=>[base*n,level/(1+i*.42),fall/(1+i*.28)]);
const click=(out,r,at,hz,gain,fall=.03)=>{
 ring(out,steel(hz,gain,fall,[1,1.47,2.19,3.3]),{at,strike:.0002});
 air(out,r,{at,len:.012,from:hz*1.9,q:.6,gain:gain*1.5,shape:fade(.05,3)});
};
const recipes={
 land(o,r){
  thump(o,{at:.012,len:.2,from:140,to:62,gain:.62});thump(o,{at:.014,len:.13,from:460,to:330,gain:.42});
  air(o,r,{at:.014,len:.15,from:1500,to:420,q:.55,gain:1.15,shape:fade(.05,1.5)});
  ring(o,steel(410,.2,.2),{at:.02});
  air(o,r,{at:.12,len:.13,from:2300,to:1200,q:.6,gain:.75,shape:fade(.2,1.4)});
 },
 catch(o,r){
  click(o,r,.013,1830,.5,.06);click(o,r,.047,2370,.8,.085);
  air(o,r,{at:.045,len:.1,from:7600,to:3900,q:.6,gain:.6,shape:fade(.04,2.4)});
  thump(o,{at:.046,len:.07,from:520,to:210,gain:.36});
  click(o,r,.115,2790,.27,.05);
 },
 ratchet(o,r){
  for(const [i,at] of [.012,.049,.083,.112,.143,.18].entries())click(o,r,at,1420+i*96+r()*120,.62+.09*(i%3),.052);
  air(o,r,{at:.01,len:.2,from:2500,to:3300,q:1.6,gain:.28,shape:u=>.5+.5*Math.sin(u*38)});
 },
 burst(o,r){
  air(o,r,{len:.36,from:5200,to:1150,q:.7,gain:1,shape:u=>(u<.12?u/.12:1)*(1-u)**.9});
  thump(o,{at:.02,len:.22,from:230,to:58,gain:.34});
  for(let i=0;i<7;i++)click(o,r,.05+i*.038+r()*.02,1500+r()*1700,.35,.03);
 },
 chime(o,r){
  ring(o,[[1108,.24,1.1],[1909,.5,1.15],[2744,.5,.98],[3569,.7,.92],[4710,.5,.74],[6340,.44,.56],[7730,.36,.42]],{at:.008});
  ring(o,[[1914,.3,1.1],[3579,.42,.86]],{at:.012});
  air(o,r,{at:.006,len:.05,from:6800,to:3600,q:.5,gain:.9,shape:fade(.02,3)});
 },
 blade(o,r){
  air(o,r,{len:.42,from:1100,to:4300,q:1.1,gain:.82,shape:u=>u<.62?.25+.75*(u/.62)**3:((1-u)/.38)**1.4});
  ring(o,[[2620,.4,.16],[3910,.34,.15],[5480,.26,.12],[7020,.13,.09]],{at:.235});
  air(o,r,{at:.235,len:.1,from:5600,to:2100,q:.6,gain:.5,shape:fade(.03,2)});
 },
 strike(o,r){
  air(o,r,{len:.15,from:6900,to:1700,q:.5,gain:1.1,shape:fade(.02,1.5)});
  ring(o,steel(940,.5,.16),{at:.003});thump(o,{len:.16,from:300,to:92,gain:.4});
  for(let i=0;i<5;i++)click(o,r,.12+i*.026+r()*.012,1900+r()*2600,.28,.035);
  air(o,r,{at:.2,len:.12,from:3000,to:2200,q:.7,gain:.66,shape:fade(.25,1.4)});
 },
 plate(o,r){
  thump(o,{at:.075,len:.15,from:470,to:290,gain:.55,bend:26});
  ring(o,[[312,.33,.2],[477,.42,.18],[806,.16,.13],[1290,.09,.1]],{at:.076});
  air(o,r,{len:.27,from:640,to:2100,q:.8,gain:.5,shape:u=>Math.sin(Math.PI*u)**1.4});
  for(let i=0;i<6;i++)thump(o,{at:.1+i*.026,len:.02,from:700+r()*900,to:1500+r()*900,gain:.14,bend:60});
 },
 scrape(o,r){
  let p=0,s=0;
  for(let i=0;i<o.length;i++){
   const u=i/o.length;p+=(330+90*u+190*(s=s*.96+(r()-.5)*.6))/32000;
   o[i]=(2*(p%1)-1)*(1-u)**.7*.3;
  }
  lowpass(o,3600);air(o,r,{len:.12,from:540,to:2700,q:1.2,gain:1,shape:fade(.03,1.1)});
  ring(o,steel(590,.16,.1),{});
 },
 pull(o,r){
  air(o,r,{len:.3,from:3900,to:1250,q:.65,gain:1,shape:u=>(u<.03?u/.03:1)*(.45+.55*(1-u)**2)*(1-u)**.6});
  air(o,r,{at:.13,len:.16,from:620,to:1900,q:1.3,gain:.5,shape:u=>Math.sin(Math.PI*u)});
  ring(o,steel(830,.12,.13),{at:.004});
 },
 spark(o,r){
  let hold=0,gate=0;
  for(let i=0;i<o.length;i++){
   if(--hold<=0){hold=30+r()*190;gate=r()<.62?.35+r()*.65:.04}
   o[i]=(((i*117/32000)%1)*2-1)*gate*(r()*.7+.3)*(1-i/o.length)**.5*.4;
  }
  lowpass(o,3600);for(let i=o.length-1;i>0;i--)o[i]=(o[i]-o[i-1]*.93)*2.1;
  for(let i=0;i<11;i++)ring(o,[[1100+r()*1300,.32,.022],[2100+r()*2400,.16,.016]],{at:.008+i*.022+r()*.01,strike:.0002});
  air(o,r,{len:.25,from:1650,q:1.2,gain:.6,shape:u=>(1-u)*(.55+.45*Math.sin(u*90))});
 },
 result(o,r){
  thump(o,{len:.56,from:190,to:66,gain:.72,bend:11,hold:.7});thump(o,{at:.15,len:.42,from:150,to:88,gain:.34});
  ring(o,[[147,.52,1.1],[196,.4,.95],[221,.4,.9],[392,.2,.7],[617,.15,.52],[1048,.1,.4],[2210,.05,.24]],{at:.006});
  air(o,r,{len:.55,from:2100,to:260,q:.55,gain:.62,shape:fade(.02,1.1)});
 },
 // Larger pieces for the route: a sluice door, a fall of water, a ship horn, a crystal pair.
 gate(o,r){
  thump(o,{at:.02,len:.3,from:96,to:38,gain:.9});click(o,r,.02,690,.5,.12);
  let p=0,s=0;
  const drag=new Float32Array(o.length);
  for(let i=0;i<o.length;i++){
   const t=i/32000;if(t<.12||t>1.3)continue;
   const u=(t-.12)/1.18;s=s*.985+(r()-.5)*.35;p+=(58+34*Math.sin(u*2.6)+22*s)/32000;
   drag[i]=(2*(p%1)-1)*Math.max(0,Math.sin(Math.PI*u))**.7*(.75+.25*Math.sin(t*61));
  }
  lowpass(lowpass(drag,1700),3200);
  for(let i=0;i<o.length;i++)o[i]+=drag[i]*1.05;
  for(let i=0;i<9;i++)click(o,r,.2+i*.115+r()*.02,1180+r()*620,.3,.09);
  air(o,r,{at:.25,len:1.2,from:420,to:1300,q:.7,gain:.36,shape:u=>Math.sin(Math.PI*u)**1.5});
  thump(o,{at:1.24,len:.32,from:120,to:41,gain:1});ring(o,steel(233,.3,.36),{at:1.24});
 },
 pour(o,r){
  air(o,r,{len:.86,from:760,to:1700,q:.7,gain:.7,shape:u=>Math.sin(Math.PI*u**.6)**1.3});
  for(let i=0;i<22;i++){const hz=420+r()*1100;thump(o,{at:.03+r()*.7,len:.03+r()*.03,from:hz,to:hz*1.7,gain:.16+r()*.16,bend:34})}
 },
 horn(o,r){
  const open=(k,scale)=>u=>{const lift=Math.min(1,u*6.8)*(1-u)**.55;return scale*lift/k**(1.9-lift*.95)},rows=[];
  for(let k=1;k<=12;k++)rows.push([73.42*k,open(k,1)],[73.88*k,open(k,.8),k]);
  bank(o,rows);drive(o,.55);air(o,r,{len:1.4,from:640,to:380,q:.8,gain:.1,shape:u=>Math.sin(Math.PI*u)});
 },
 links(o,r){
  for(let i=0;i<10;i++)click(o,r,.006+i*.042+r()*.018,1250+r()*1900,.55-.03*i,.05);
  air(o,r,{len:.42,from:1700,to:900,q:1.2,gain:.24,shape:fade(.1,1.2)});
 },
 gem(o,r){
  ring(o,[[2349.3,.7,.2],[4710,.3,.11],[7060,.13,.06]],{});ring(o,[[3136,.62,.26],[6290,.24,.12]],{at:.055});
  air(o,r,{len:.014,from:8200,q:.6,gain:.35,shape:fade(.05,3)});
 }
};
const lengths={land:.281,catch:.199,ratchet:.251,burst:.378,chime:.534,blade:.442,strike:.337,plate:.295,scrape:.126,pull:.316,spark:.282,result:.624,gate:1.62,pour:.9,horn:1.5,links:.46,gem:.32};
const loud={gate:.16,pour:.15,horn:.2,gem:.17};
export const names=Object.keys(lengths);
export function render(name){
 const out=blank(lengths[name]);
 recipes[name](out,dice(names.indexOf(name)*7919+0x51ed));
 return finish(out,{rms:loud[name]||.21});
}
