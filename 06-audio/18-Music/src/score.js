import { dice, toBuffer } from '../../19-Audio/src/dsp.js';
import { RACK, RACK_ORDER, tunnel } from './instruments.js';
import { ENDINGS, FILLS, FORMS, LINES, MAJOR, PHRASES, SCENES } from './scenes.js';

// Default sliders put fights eight to nine decibels under a landed blow.
export const LEVEL=.52;
const HELD=new Set(['deep','minor','major','bowed']);
const CABLES=[['pluckLow',50],['pluckMid',57],['pluckHigh',64],['pluckTop',71]];
// How busy the fight must be before each drum joins.
const NEEDS={kick:0,tick:0,anvil:.2,anvilLow:.2,drumLow:.4,pipe:.42,links:.5,drum:.55,steam:.62,vent:.4};
const WEIGHT={kick:1,tick:.44,anvil:.9,anvilLow:1,pipe:.66,links:.44,drum:.62,drumLow:.66,steam:.36,vent:.4};
// Quiet detail that gives way when many voices are already sounding.
const SPARE=new Set(['tick','links','steam','vent','pipe','swell','rise']);
const KEEP=new Set(['deep','minor','major','bowed','horn','kick','pluckLow','pluckMid','pluckHigh','pluckTop','glassLow','glassHigh']);
const MOST=9;
const METAL=new Set(['tick','anvil','anvilLow','pipe','links','steam','vent']);
const nearest=(rows,midi)=>rows.reduce((best,row)=>Math.abs(row[1]-midi)<Math.abs(best[1]-midi)?row:best)[0];

// A step sequencer. advance(until) writes every note before that time, so the same code
// runs live with a short look-ahead and offline for the level tests.
export function createScore(ctx,output){
 const rack={},held=[],ends=new Float64Array(16),log={notes:0,live:0,peak:0,struck:0,bars:[],joins:[]};
 const node=(kind,settings={},to)=>{
  const unit=ctx['create'+kind]();
  for(const [key,value] of Object.entries(settings))if(unit[key]?.setValueAtTime)unit[key].value=value;else unit[key]=value;
  if(to)unit.connect(to);return unit;
 };
 const glue=node('DynamicsCompressor',{threshold:-15,knee:12,ratio:2.6,attack:.012,release:.18},output);
 const tone=node('BiquadFilter',{type:'lowpass',frequency:16000,Q:.4},glue);
 const hall=node('Convolver',{buffer:tunnel(ctx)},tone);
 const strip=(level,pan,send)=>{
  const side=pan&&ctx.createStereoPanner?node('StereoPanner',{pan},tone):tone,gain=node('Gain',{gain:level},side);
  if(send)gain.connect(node('Gain',{gain:send},hall));
  return gain;
 };
 const drums=strip(1,0,.09),metal=strip(1,.24,.2),lead=strip(1,-.16,.34),low=strip(1,0,0),pad=strip(1,0,.26);
 const echo=node('Delay',{delayTime:.4}),again=node('Gain',{gain:.3},echo);
 echo.connect(again);echo.connect(node('Gain',{gain:.5},hall));lead.connect(again);
 let random=dice(1),pickKit=0,pickRoad=0,pickBass=0,pickBow=0,form=FORMS[0],lines={},entries=0;
 let scene='menu',want='menu',tempo=96,span=60/96/4,time=0,step=0,bar=0,first=true,elite=false,heat=.4,aim=.4;

 function build(limit=Infinity){
  const clock=globalThis.performance,start=clock.now();
  for(const name of RACK_ORDER){
   if(rack[name])continue;
   rack[name]=toBuffer(ctx,RACK[name][0](RACK[name][1]));
   if(clock.now()-start>limit)return false;
  }
  return true;
 }
 const loose=(amount=.12)=>1-amount+random()*amount*2;
 function sound(name,at,level,bus,{midi,rate=1,len=0,attack=.004,release=.12,spare=false}={}){
  const buffer=rack[name];
  if(!buffer||level<.004)return;
  let slot=-1,busy=0;
  for(let i=0;i<16;i++)if(ends[i]<=at)slot=i;else busy++;
  if(slot<0||(spare||SPARE.has(name)?busy>MOST-3:busy>=MOST&&!KEEP.has(name)))return;
  const source=ctx.createBufferSource(),gain=ctx.createGain(),speed=midi===undefined?rate:2**((midi-RACK[name][1])/12);
  source.buffer=buffer;source.playbackRate.value=speed;
  ends[slot]=at+(len?Math.max(attack,len)+release+.02:buffer.duration/speed);
  if(len){
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+attack);
   gain.gain.setValueAtTime(level,at+Math.max(attack,len));gain.gain.linearRampToValueAtTime(0,at+Math.max(attack,len)+release);
  }else gain.gain.value=level;
  source.connect(gain);gain.connect(bus);
  if(HELD.has(name)){source.loop=true;source.start(at,random()*3.9);held.push([gain,at+len,source])}
  else source.start(at);
  if(len)source.stop(at+Math.max(attack,len)+release+.02);
  log.notes++;log.live+=2;log.peak=Math.max(log.peak,log.live);
  source.onended=()=>{gain.disconnect?.();log.live-=2};
 }
 function vary(seed){
  random=dice(seed);random();
  const any=list=>list[random()*list.length|0];
  form=any(FORMS);for(const key of Object.keys(LINES))lines[key]=any(LINES[key]);
  pickKit=random()*6|0;pickRoad=random()*6|0;pickBass=random()*6|0;pickBow=random()*6|0;
 }
 const of=(list,index)=>list[index%list.length];
 function duck(at){
  for(const [bus,depth] of [[low,.42],[pad,.5]]){
   bus.gain.setTargetAtTime(depth,at,.006);bus.gain.setTargetAtTime(1,at+.055,.1);
  }
 }
 function cable(at,midi,level,spare=false){
  const lull=SCENES[scene].lull;
  sound(nearest(CABLES,midi),at,level*loose(.1),lead,{midi,len:lull?1.1:span*5,attack:.001,release:lull?.5:.3,spare});
 }
 // One phrase note in the voice this scene gives its lead.
 function sing(at,tone,level,part){
  const s=SCENES[scene],octave=s.dark?50:62,midi=octave+tone;
  if(part==='glass'){sound(tone>6?'glassHigh':'glassLow',at,level*.7*loose(.08),lead,{midi:62+tone});return}
  cable(at,midi,level);
  if(s.dark)sound('bow',at,level*.3,lead,{midi,spare:true});
  if(heat>.74&&!s.lull)cable(at+.012,midi+12,level*.42,true);
 }
 function release(at,fall){
  for(const [gain,end,source] of held)if(end>at){gain.gain.cancelScheduledValues(at);gain.gain.setTargetAtTime(0,at,fall);source.stop(at+fall*6)}
  held.length=0;
 }
 function change(at){
  const previous=SCENES[scene];
  // Held layers let go together; the next scene enters over their release.
  release(at,.32);
  log.joins.push([at,scene,want]);if(log.joins.length>32)log.joins.shift();
  ends.fill(0);scene=want;step=0;first=true;entries++;
  const s=SCENES[scene];
  if(s.bpm)tempo=s.bpm;
  span=15/tempo;bar=s.kits?[0,8,4,16][entries%4]:0;
  echo.delayTime.setTargetAtTime(span*3,at,.02);
  if(!s.lull&&previous.lull)sound('plate',at,.34,metal,{len:1.6,release:.8});
 }
 function write(at){
  const s=SCENES[scene],p=s.parts,m=s.gain,ending=s.once&&bar<ENDINGS[s.once].bars?ENDINGS[s.once]:null;
  const i=bar&7,section=s.lull?'lull':form[bar>>3&3],full=s.kits&&section!=='lull',length=span*16;
  const root=of(s.road,pickRoad)[i],major=MAJOR.has(root)||s.bright&&root===0&&i>2;
  const swing=step&1?span*.06:0,when=at+swing;
  if(step%4===0)heat+=(aim-heat)*(aim>heat?.6:.22);
  if(step===0){
   log.bars.push([scene,bar,log.notes]);if(log.bars.length>96)log.bars.shift();
   if((p.deep||s.kits&&section==='lull')&&i%4===0)sound('deep',at,(p.deep||.5)*m*.8,pad,{rate:1,len:length*4,attack:first?.5:.9,release:1.1});
   if(p.bowed&&i%4===0)sound('bowed',at,p.bowed*m*(section==='lull'?1.3:1),pad,{midi:38,len:length*4,attack:.6,release:.9});
   const follows=i&&of(s.road,pickRoad)[i-1]===root;
   if(p.pad&&(s.lull||section!=='pulse')&&!follows){
    let bars=1;while(i+bars<8&&of(s.road,pickRoad)[i+bars]===root)bars++;
    sound(major?'major':'minor',at,p.pad*m*(section==='lull'?s.kits?2:1.15:1),pad,{midi:50+root,len:length*bars,attack:s.lull?.7:.18,release:s.lull?1.2:.35});
   }
   if(p.swell&&(i===3||i===7&&random()<.6||first&&s.lull))sound('swell',at,p.swell*m,pad,{rate:.92+random()*.2});
   if(full&&i===0&&!first)sound('plate',at,.3*m,metal,{rate:.94+random()*.1,len:1.6,release:.8});
   if(s.kits&&i===7&&!ending)sound('rise',at,.2*m,metal,{rate:2/length});
   if(p.horn&&!ending&&(section!=='pulse'||scene==='warden')&&(i&1)===0)sound(scene==='finale'&&i>3?'hornHigh':'horn',at,p.horn*m,pad,{midi:(scene==='finale'&&i>3?50:38)+root,len:length*1.4,attack:.02,release:.4});
   if(p.far&&i%2===1)sound('pipe',at+span*(random()*12|0),p.far*m,metal,{rate:.5+random()*.12});
   first=false;
  }
  if(ending){
   const now=bar*16+step;
   for(const [n,tone,v=1] of ending.lead)if(n===now){sing(when,tone,p.lead*1.7*v*m);if(s.once==='win')sound('glassHigh',when,.22*v*m,lead,{midi:74+tone,len:.5,release:.5,spare:true})}
   for(const [n,tone,len] of ending.horn)if(n===now)sound('horn',at,.42*m,pad,{midi:38+tone,len:len*span,attack:.03,release:.7});
   for(const [n,name,v] of ending.hits)if(n===now)sound(name,at,v*.6*m,name==='plate'?metal:drums,s.once==='dead'&&name==='plate'?{rate:.5}:{});
   return;
  }
  if(s.kits){
   const rows=of(s.kits,pickKit+(section==='lift'?1:0)),fill=i===7&&step>7?of(FILLS,pickKit+(bar>>3)):null,rows2=fill||rows;
   for(const name in rows2){
    const hit=rows2[name][step];
    if(!hit||!fill&&NEEDS[name]>heat+(section==='lift'?.12:0))continue;
    if(section==='lull'&&!fill&&(name!=='kick'||step)&&(name!=='tick'||step%4!==2))continue;
    const own=name==='kick'?p.kick:p.drums*(.78+.3*heat);
    sound(name,when+(METAL.has(name)?random()*.006:0),hit*own*WEIGHT[name]*m*loose(name==='kick'?.05:.14),METAL.has(name)?metal:drums,{rate:.985+random()*.03});
    if(name==='kick')duck(when);
    log.struck=when;
   }
   if(fill&&rows.kick[step]){sound('kick',when,rows.kick[step]*p.kick*m,drums);duck(when)}
   if(elite&&section!=='lull'){
    if((step===0||step===6)&&(i&1)===0)sound('growl',when,.34*m,low,{midi:38+root,rate:1});
    if(step===3||step===11)sound('vent',when,.13*m,metal);
    if(step%2===1&&heat>.5)sound('links',when,.075*m*loose(.3),metal,{rate:1.1});
   }
   if(p.growl&&section!=='lull'&&(step===0&&(i&1)===1||step===10&&(i&3)===3))sound('growl',when,p.growl*m*.8,low,{midi:38+root});
   const [rhythm,steps]=of(s.bass,pickBass);
   if(section==='lull'?step===0||step===10:rhythm[step]){
    const jump=section==='lull'?0:steps[step],midi=38+root+(jump===1?1:jump),v=section==='lull'?.8:rhythm[step];
    sound(midi>42?'pulseHigh':'pulse',when,v*p.bass*m*loose(.08)*(jump===12?.7:1),low,{midi});
   }
   if(p.bow&&section!=='lull'&&heat>(section==='pulse'?.6:.34)){
    const n=of(s.bows,pickBow+(section==='lift'?1:0))[step];
    if(n>=0){const midi=50+root+[0,7,12,major?16:15][n];sound(midi>54?'bowHigh':'bow',when,p.bow*m*(step%4===0?1:.72)*loose(.12),lead,{midi})}
   }
  }
  const line=lines[section],pair=line[i>>1],now=(i&1)*16+step;
  if(pair==='slow'){
   // The call at half speed over four bars.
   const slow=(i&3)*16+step;
   if(p.glass||s.kits)for(const [n,tone] of PHRASES.call)if(n*2===slow){
    sing(when,tone,(p.glass||.9)*m,'glass');
    if(p.lead&&(n===0||n===16||s.warm||s.kits))sing(when+.03,tone,p.lead*.7*m);
   }
  }else if(pair&&!(i>1&&line[(i>>1)-1]==='slow')){
   const press=(scene==='boss'||scene==='finale')&&section!=='lull'&&(i>>1)===1;
   for(const [n,tone,v=.9] of PHRASES[press?(scene==='finale'?'press':'climb'):pair])if(n===now)sing(when,tone,p.lead*v*m*(section==='pulse'?.8:1));
  }
  if(s.warm&&step%2===0&&random()<.3){
   const n=[0,7,12,major?16:15,19][random()*5|0];
   sound('glassHigh',when,.12*m*loose(.3),lead,{midi:62+root+n,spare:true});
  }
 }
 function advance(until){
  while(time<until){
   const urgent=want==='dead'||want==='win'?4:8;
   if(want!==scene&&step%urgent===0)change(time);
   write(time);
   time+=span;if(++step===16){step=0;bar++}
  }
 }
 // Late timers never replay what was missed: the grid moves on silently.
 function catchUp(now){
  if(time>=now)return;
  if(!time)time=now;
  while(time<now){time+=span;if(++step===16){step=0;bar++}}
 }
 return {build,vary,advance,catchUp,quiet:at=>release(at,.1),tone,log,
  set(next,options={}){want=next;if(options.heat!==undefined)aim=options.heat;elite=!!options.elite},
  has:(...need)=>need.every(name=>rack[name]),
  // Return after silence: same place in the form, from the top of a bar.
  join(at){if(!time){this.start(at);return}time=at;step=0;first=true},
  start(at,now=want){want=scene=now;const s=SCENES[scene];if(s.bpm)tempo=s.bpm;span=15/tempo;echo.delayTime.value=span*3;time=at;step=bar=0;first=true;heat=aim},
  get scene(){return scene},get bar(){return bar},get span(){return span}};
}
