import { toBuffer } from './dsp.js';
import { names, render } from './foley.js';
import { device } from './device.js';
import { presentationAudio } from '../../../04-art/11-Animation/src/feedback.js';
function createSfx(){
 let tailFilter,lowHealth=false,detail,danger=false,bellHazard;
 presentationAudio.threat=(active,hazard)=>{
  if(active!==danger){
   danger=active;
   if(detail){
    detail.gain.setTargetAtTime(active?.53:1,ctx.currentTime,active?.016:.16);
    send.gain.setTargetAtTime(active?.065:.19,ctx.currentTime,.03);
   }
  }
  if(bellHazard===hazard)return;
  bellHazard=hazard;
  if(hazard)play(hazard.bellPhase===1?'bellIn':'bellOut',hazard);
 };
 presentationAudio.step=event=>play('footfall',event);
 presentationAudio.danger=enabled=>{
  if(lowHealth===enabled)return;
  lowHealth=enabled;
  if(!tailFilter)return;
  const frequency=tailFilter.frequency;
  frequency.cancelScheduledValues(ctx.currentTime);
  frequency.setTargetAtTime(enabled?1800:12000,ctx.currentTime,enabled?.04:.06);
 };
 let ctx,master,buffer,bus,send,sfx=.78,started=false;
 const decoded=new Map();
 const last={},limits={crystal:.12,boonProc:.17,mend:.5,flowUp:.2,flowLost:.3,wardenCast:.4,champion:.5,roomEnter:.4},note={start:157,upgrade:784,level:528,pickup:880,win:392,death:98,boss:73,phase:110};
 function sample(name){
  if(!decoded.has(name))decoded.set(name,toBuffer(ctx,render(name)));
  return decoded.get(name);
 }
 // The set is computed one piece at a time after the first gesture; a cue that comes sooner builds its own.
 function prepare(left){
  const name=left.find(item=>!decoded.has(item));
  if(name){sample(name);setTimeout(prepare,24,left)}
 }
 function foley(name,amp,rate,delay=0){
  const v=ctx.createGain(),a=ctx.createBufferSource();
  a.buffer=sample(name);v.gain.value=amp;a.playbackRate.value=rate;
  a.connect(v);v.connect(bus||master);a.start(ctx.currentTime+delay)
 }
 function unlock(){
  // A muted SFX bus must stay completely inert. Core may call unlock from a
  // shared input gesture even when the player disabled effects.
  if(!sfx)return;
  if(!started){
   ctx=device.open();if(!ctx)return;
   started=true;master=ctx.createGain();
   const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.23;
   master.connect(comp);comp.connect(ctx.destination);master.gain.value=sfx*.78;
   // Short filtered echoes preserve transients and give the larger casts room to decay.
   detail=ctx.createGain();detail.gain.value=danger?.53:1;detail.connect(master);
   send=ctx.createGain();send.gain.value=danger?.065:.19;
   const delay=ctx.createDelay(.5),low=ctx.createBiquadFilter(),feedback=ctx.createGain();
   delay.delayTime.value=.181;low.type='lowpass';low.frequency.value=1950;feedback.gain.value=.34;
   tailFilter=ctx.createBiquadFilter();tailFilter.type='lowpass';tailFilter.frequency.value=lowHealth?1800:12000;
   tailFilter.connect(master);
   send.connect(delay);delay.connect(low);low.connect(tailFilter);low.connect(feedback);feedback.connect(delay);
   buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
   const a=buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   setTimeout(prepare,60,names);
  }
  device.open()
 }
 function voice(hz,end,amp,len,kind='sine',delay=0,atk=.003){
  const start=ctx.currentTime+delay,v=ctx.createGain();
  v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(amp,start+atk);
  v.gain.exponentialRampToValueAtTime(.0001,start+len);
  v.connect(bus||master);
  let a,b;
  if(kind==='noise'){
   a=ctx.createBufferSource();a.buffer=buffer;a.loop=true;
   b=ctx.createBiquadFilter();b.type='bandpass';b.Q.value=.71;a.connect(b);b.connect(v)
  }else{
   b=a=ctx.createOscillator();a.type=kind;a.connect(v)
  }
  b.frequency.setValueAtTime(hz,start);b.frequency.exponentialRampToValueAtTime(end,start+len*.75);
  if(kind==='noise')a.start(start,Math.random());else a.start(start);a.stop(start+len+.02)
 }
 const warningSector=evt=>{
  const x=Number(evt?.x)||0;
  return x<-220?'left':x>220?'right':'center';
 };
 const warningType=evt=>{
  const explicit=evt?.motif||evt?.shape||evt?.kind;
  if(explicit)return String(explicit);
  // Older danger events only carried radius. Keep their warning timbre useful
  // without changing the event schema or invalidating old saved runs.
  const radius=Number(evt?.r);
  return radius>=150?'ring':radius>=90?'circle':Number.isFinite(radius)?'line':'generic';
 };
 const warningBucket=(evt)=>warningType(evt)+':'+warningSector(evt);
 function play(k,evt){
  if(!started||!sfx)return;
  if(k==='footfall'&&!evt?.grounded)return;
  if(k==='drawReady'&&evt?.arm!==1)return;
  if(k==='technique'&&evt?.number!==28)return;
  // Both generic warnings and the old bell are emitted on the first tick.
  // Cue these two shapes only when their respective telegraphs become visible.
  if(bellHazard&&evt?.x===bellHazard.x&&evt.y===bellHazard.y&&
   (k==='bell'||k==='warn'&&!evt.source&&(evt.shape==='ring'||evt.shape==='circle')))return;
  const t=ctx.currentTime;
  if(k==='warn'){
   const bucket=warningBucket(evt),sector=warningSector(evt),same=t-(last[bucket]??-1),recent=t-(last.warnAny??-1);
   if(same<.34)return;
   if(recent<.11&&last.warnSector&&last.warnSector!==sector)return;
   last[bucket]=t;last.warnAny=t;last.warnSector=sector;
  }else{
   const key=k==='heartbeat'&&evt?.second?'dub':k==='hit'&&!evt?.plate&&(evt?.crit||evt?.heavy||evt?.ultimate)?'crit':k==='boonProc'?k+evt?.kind:k;
   const gap=limits[k]||(k==='heartbeat'?.89:k==='kill'?.14:k==='shellBreak'||key==='crit'?.098:.061);
   if(t-(last[key]??-1)<gap)return;
   last[key]=t;
  }
  const space=['warn','gateFinish','shellBreak','executable','barrier','awaken','surge','bell','ult','perfect','win','elite','beam',
   'roomEnter','lootDrop','gateOpen','gateChosen','relicGain','champion','bossEnter','wardenEnter','wardenPhase','fortune'].includes(k);
  const destination=k==='footfall'||k==='kill'||k==='spawn'||k==='dash'?tailFilter:
   ['hit','crit','boom','chip','chain','shot','gleam','windup','cast','slash','heavy','charge','boonProc','crystal','mend','flowUp','flowLost','wardenCast'].includes(k)?detail:master;
  bus=destination;
  if(space||evt&&Math.abs(evt.x)>140&&!['warn','spawn'].includes(k)){
   bus=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
   if(bus.pan)bus.pan.value=Math.max(-.64,Math.min(.64,(evt?.x||0)/1170));
   bus.connect(destination);if(space)bus.connect(send)
  }
  const rand=.89+Math.random()*.18;
  const clip={dash:['pull',.18],shot:['catch',.15],shellBreak:['burst',.37],clash:['chime',.49],heavy:['blade',.28],
    reprise:['spark',.23],hurt:['land',.33],drawCut:evt?.arm===1?['catch',.32]:evt?.arm===2?['spark',.25]:['blade',.36],closeIn:[['scrape','ratchet','spark'][evt?.arm??0],.35],gateFinish:[['result','burst','chime'][evt?.arm??0],.56]}[k];
  if(clip)foley(...clip,rand);
  if(k==='hit'&&evt?.primary)foley(evt.plate?'ratchet':evt.arm===1?'catch':evt.arm===2?'spark':'strike',evt.plate?.27:.18,rand);
  if(k==='gateFinish'&&!evt?.arm)foley('chime',.33,.83,.074);
  if(k==='footfall'&&evt?.wet)foley('plate',.097,rand);
  const air=(f,e,a,d,w=0)=>voice(f,e,a,d,'noise',w);
  const punch=(v,d=.31,dt=0)=>{voice(170*rand,39,v,d,'sine',dt);air(500,66,v*.87,d*.79,dt)};
  const bell=(f,v,d=1,dt=0)=>{for(let l of [1,2.007,4.12])voice(f*l,f*l*.997,v/l,d/Math.sqrt(l),'sine',dt)};
  if(k in note){
   let f=note[k];
   punch(.43,.77);bell(f,.205,1.41);
   if(['level','upgrade','win'].includes(k)){bell(f*1.5,.13,1.23,.114);bell(2*f,.12,1.7,.27)}
   if(['boss','phase','death','start'].includes(k)){voice(f,f*.45,.24,1.75,'triangle');air(610,59,.47,1.41)}
   if(k==='death'){voice(91,32,.36,1.02,'sine',.07);bell(147,.134,1.91,.085);bell(97,.12,1.66,.26)}
   return
  }
  switch(k){
   // The route: doors, goods and omens. Low metal for places, high crystal for gains.
   case 'roomEnter':
    if(['dock','shop','camp','event','vault'].includes(evt?.kind)){
     air(420,1180,.2,1.1);bell(293.66,.07,1.5,.12);bell(440,.05,1.7,.3);foley('plate',.12,.8,.05);break;
    }
    foley('result',.34,evt?.act?.72:.84);air(290,1250,.3,.95,.05);bell(evt?.act?73.4:110,.14,1.5,.04);
    if(['elite','warden','boss'].includes(evt?.kind))bell(155.56,.11,1.7,.24);break;
   case 'lootDrop':{
    const wait=t-Math.max(last.relicGain??-9,last.level??-9)<.1?.4:0;
    foley('land',.2,1.18,wait);foley('chime',.13,.94,wait+.06);
    bell(587.33,.1,.9,wait+.1);bell(880,.085,1.15,wait+.22);air(900,4600,.09,.5,wait+.08);break;
   }
   case 'lootTaken':
    foley('catch',.24,1.12);bell(880,.09,.4,.02);bell(1174.66,.1,.75,.1);air(1200,5200,.13,.24);break;
   case 'gateOpen':
    // A resting place already stands open: only the last settling of its doors is heard.
    if(t-(last.roomEnter??-9)<.4){foley('gate',.16,1.15,.25);break}
    foley('gate',.62,.94);air(260,900,.13,1.5,.3);bell(146.83,.07,1.8,1.22);break;
   case 'gateChosen':
    foley('gate',.2,1.7);punch(.34,.42);air(3400,240,.32,.62,.04);bell(293.66,.1,1,.06);bell(440,.075,1.2,.17);break;
   case 'stationOpen':
    if(evt?.kind==='shop'){foley('catch',.2,.92);foley('gem',.3,1);foley('gem',.24,1.26,.11);bell(440,.05,.7,.05)}
    else if(evt?.kind==='camp'){foley('spark',.13,.55);air(700,1900,.12,.7);bell(220,.1,1.2,.04);bell(329.63,.07,1.3,.16)}
    else if(evt?.kind==='vault'){foley('ratchet',.26,.74);foley('result',.24,1.1,.2);foley('scrape',.14,.6,.12);bell(293.66,.08,1.2,.24)}
    else{bell(311.13,.09,1.5);bell(439,.08,1.7,.13);voice(155,164,.09,1.1,'sine',0,.3);air(300,1500,.09,1,.1)}break;
   case 'purchase':foley('gem',.23,.94);foley('gem',.19,1.19,.07);foley('catch',.11,1.3,.13);break;
   case 'crystal':foley('gem',Math.min(.2,.1+(evt?.amount||0)*.003),(.9+Math.random()*.22)*((evt?.amount||0)>20?.84:1));break;
   case 'relicGain':{
    const wait=t-(last.purchase??-9)<.1?.2:0;
    foley('chime',.24,.78,wait);foley('land',.16,.9,wait);
    for(let j=0;j<4;j++)bell([293.66,440,466.16,587.33][j],.12-.012*j,1.35,wait+.02+j*.095);
    air(500,3600,.13,.8,wait);break;
   }
   case 'boonProc':
    switch(evt?.kind){
     case 'ice':air(6900,2500,.12,.17);bell(1864.7*rand,.045,.32);bell(2793,.026,.24,.03);break;
     case 'bolt':foley('spark',.15,1.42*rand);voice(2400,300,.06,.09,'triangle',0,.001);break;
     case 'blood':voice(150*rand,58,.21,.2);air(820,210,.24,.18);break;
     case 'shield':bell(698.46,.075,.42);air(1900,700,.1,.13);foley('catch',.08,.8);break;
     case 'star':bell(1567.98*rand,.045,.44);bell(2349.3*rand,.034,.4,.045);break;
     default:air(1500,240,.31,.27);voice(124*rand,48,.2,.21);air(5200,2600,.1,.1,.03);
    }break;
   case 'flowUp':{
    const f=[293.66,349.23,440,587.33][Math.max(0,Math.min(3,evt?.level||1))];
    air(500,1700+700*(evt?.level||1),.15,.36);voice(f*.5,f,.085,.3,'triangle',0,.09);
    bell(f,.085,.62,.08);if(evt?.level===3){bell(f*1.5,.075,.9,.16);bell(f*2,.06,1.1,.24);foley('chime',.09,.8,.1)}break;
   }
   case 'flowLost':voice(330,142,.13,.42,'triangle',0,.01);air(1700,230,.17,.45);bell(311.13,.05,.5,.03);break;
   case 'champion':foley('horn',.4,1.5);foley('ratchet',.24,.7);bell(155.56,.16,1.3,.05);punch(.36,.6);break;
   case 'bossEnter':
    foley('horn',.62,.75);foley('horn',.3,1.06,.42);punch(.62,1.1);air(420,72,.36,1.5,.05);bell(73.42,.24,1.9,.04);foley('scrape',.26,.5,.3);break;
   case 'wardenEnter':
    foley('horn',.58,.94);foley('gate',.3,.8,.1);punch(.56,.9);bell(110,.19,1.6,.05);bell(116.54,.12,1.5,.3);break;
   case 'wardenPhase':
    foley('burst',.32,.76);foley('horn',.55,1,.12);punch(.6,.8);air(5200,190,.34,.8);bell(155.56,.18,1.4,.1);bell(233.08,.1,1.1,.22);break;
   case 'wardenCast':{
    const p=evt?.pattern||0;
    foley(['ratchet','scrape','links'][p]||'ratchet',[.26,.32,.26][p],[.6,.52,.74][p]);
    voice([54,72,96][p],[138,196,164][p],.17,.62,'triangle',.03,.32);air(230,[900,1500,2100][p],.15,.6,.06);break;
   }
   case 'reroll':foley('links',.2,1.12);air(2600,900,.12,.22,.05);break;
   case 'fortune':foley('pour',.24,.92);bell(293.66,.08,1,.06);bell(440,.07,1.1,.2);bell(622.25,.05,1.2,.36);break;
   case 'mend':foley('pour',.09,1.35);bell(587.33,.05,.5,.02);bell(880,.045,.66,.12);break;
   case 'heartbeat':{
    const second=evt?.second;
    voice(second?89:78,second?51:41,second?.104:.155,second?.14:.21,'sine',0,.018);
    air(189,68,second?.046:.064,.12);break;
   }
   case 'glass':
    if(evt?.absorbed){bell(689,.071,.31);break}
    air(7740,1230,.28,.37);bell(1370,.069,.78);bell(1911,.057,.68,.055);break;
   case 'gleam':bell(1260,.102,.22);bell(1680,.09,.22,.05);break;
   case 'windup':
    air(229,evt.combo===3?1940:1320,.18,evt.rush?.066:evt.combo===3?.141:.09);break;
   case 'executable':bell(554,.12,.4);bell(830,.13,.44,.087);break;
   case 'barrier':bell(932,.072,.36);bell(1397,.06,.46,.052);break;
   case 'damageBreakdown':
    if(evt?.broken){foley('spark',.32,1.38);air(6980,610,.44,.28);for(let j=0;j<4;j++)bell(2128-263*j,.084,.47,.033*j)}
    break;
   case 'closeIn':
    if(evt?.arm===1){
     foley('catch',.34,1.22,.16);air(162,3884,.19,.143,.26);
     voice(274,119,.21,.11,'triangle',.176);foley('pull',.37,1.13,.31);break
    }
    if(evt?.arm===2){
     for(let j=0;j<3;j++)bell([329.63,493.88,659.25][j],.109,.62,.101*j);
     voice(164.8,660,.124,.48,'sine',0,.21);air(192,2178,.16,.35,.11);break
    }
    air(1850,131,.22,.21);voice(64,132,.19,.29,'triangle',0,.12);
    bell(1108,.072,.32,.106);voice(96,49,.25,.15,'sine',.19);
    air(381,4730,.19,.19,.329);voice(110,418,.154,.19,'triangle',.36,.08);break;
   case 'gateFinish':
    if(evt?.arm===1){
     punch(.63,.27);voice(1640,170,.31,.083,'triangle');air(7980,700,.47,.112);
     for(let j=0;j<2;j++){
      const delay=.067+j*.082;
      foley('strike',.28,1.34-j*.24,delay);voice(1024-j*176,106,.23,.157,'triangle',delay);
      punch(.32,.157,delay)
     }
     bell(1568,.084,.77,.19);break
    }
    if(evt?.arm===2){
     voice(1530,82,.33,.39,'sine');punch(.55,.71,.03);
     for(let j=0;j<4;j++)bell([220,329.63,440,659.25][j],.163,1.43,j*.072);
     air(3660,126,.24,.58,.17);foley('spark',.34,.86,.14);break
    }
    air(4870,250,.44,.107);voice([718,1280,448][evt?.arm]||470,119,.36,.18,'triangle');
    punch(.72,.63,.016);voice(96,34,.35,.81,'sine',.031);
    bell(110,.24,1.55,.139);air(1840,264,.29,.65,.217);
    for(let j=0;j<5;j++)bell(610+j*j*48,.052,.37,.22+.053*j);
    break;
   case 'clash':punch(.56,.29);bell(392,.2,.76);bell(1568,.13,.47,.05);air(3300,360,.28,.3);break;
   case 'reprise':air(187,3410,.27,.24);punch(.5,.36,.09);break;
   case 'drawReady':
    // A short dry latch, with no bass or release noise until the contact step.
    presentationAudio.emphasis?.();
    air(4650,2160,.14,.032);
    voice(1290,1670,.118,.081,'triangle',.004);
    voice(2620,2540,.056,.056,'sine',.017);break;
   case 'drawCut':
    if(evt?.arm===1){
     presentationAudio.emphasis?.();
     punch(.38,.19);voice(3020,296,.19,.105,'triangle',0,.001);
     air(8650,1060,.52,.151);voice(568,92,.22,.213,'sine',.008);
     foley('ratchet',.18,1.52,.055);
    }else if(evt?.arm===2){
     voice(440,110,.22,.34);bell(659,.12,.37);air(2510,380,.28,.29);
    }else{voice(1120,168,.33,.34,'triangle');punch(.43,.38,.055);air(2380,318,.38,.4)}
    break;
   case 'shellBreak':air(4250,810,.39,.49);punch(.61,.46);bell(254,.19,.77,.06);bell(1528,.107,.4,.024);foley('ratchet',.3,1.24,.083);break;
   case 'crumple':punch(.38,.38);bell(175,.134,.65);air(3830,135,.4,.41);break;
   case 'counter':punch(.38,.32);voice(340,1250,.11,.18,'triangle');bell(732,.12,.55);break;
   case 'alloy':air(1400,310,.44,.5);bell(413,.094,.75);bell(620,.083,.94,.067);break;
   case 'tidecall':air(370,1451,.18,1.32);bell(493,.088,1.46);bell(739,.083,1.1,.18);break;
   case 'undertow':voice(124,37,.28,.95);air(503,3080,.32,.69);break;
   case 'footfall':{
    const weight=evt.weight||1;
    air(evt.wet?1270:488,132,.078*weight,.123);voice(122,49,.078*weight,.117);
    break;
   }
   case 'awaken':{
    const k=evt.kind,base=[146.83,220,195.998,130.81,174.61,164.81][k];
    punch(.399,.81);air(311,1841,.27,.68);
    for(let i=0;i<(evt.rank===9?7:evt.rank===6?5:3);i++){
     const pitch=base*[1,1.498,2,2.378,2.997,4,5.994][i];
     bell(pitch,.119,1.24,i*.071)
    }
    break
   }
   case 'vow':case 'bind':
    punch(.48,1);air(1130,206,.37,.71);
    for(let j=0;j<5;j++){bell(145+133.7*j,.14-.012*j,.9,j*.085);air(3010,1790,.37,.154,j*.085)}break;
   case 'rupture':case 'shatter':
    punch(.46,.58);air(6700,240,.72,.79);
    for(let j=0;j<5;j++)bell(673+rand*581*j,.13/(1+.56*j),.76,j*.045);break;
   case 'perfect':air(3650,475,.65,.37);bell(1174.66,.135,.94);bell(1760,.092,.8,.08);voice(360,62,.32,.34);break;
   case 'shutter':foley('ratchet',.35,.81);punch(.32,.21,.13);air(325,2190,.29,.69,.17);air(3146,420,.19,.56,.39);break;
   case 'jetHit':case 'jetSpray':air(2204,267,.17,.28);voice(170,78,.15,.23);break;
   case 'flowCatch':bell(622,.125,.69);bell(932,.14,.83,.12);break;
   case 'wingLock':foley('ratchet',.41,.82);voice(206,921,.076,.72,'triangle',0,.11);break;
   case 'wingFire':foley('burst',.47,1.24);air(5243,136,.44,.41);break;
   case 'cleaver':foley('scrape',.45,.73);voice(85,332,.105,.76,'triangle',0,.08);break;
   case 'arcTrack':voice(169,427,.086,.91,'triangle',0,.16);break;
   case 'arcLock':foley('catch',.29,1.15);bell(1396,.091,.31);bell(1396,.079,.24,.114);break;
   case 'arcDrop':air(5503,331,.45,.39);foley('spark',.34,.95);punch(.57,.64,.024);break;
   case 'surge':air(2720,299,.62,1.36);air(230,1400,.63,1.18,.1);voice(135,46,.29,.99,'triangle');break;
   case 'hail':air(4230,761,.64,.5);bell(915*rand,.14,.69);punch(.36,.33);break;
   case 'beam':air(670,6780,.63,.195);voice(2625,143,.112,.374,'triangle');bell(874,.149,.47);punch(.38,.28);break;
   case 'bellIn':
    bell(147,.29,.78);voice(493,147,.15,.49,'triangle',0,.026);break;
   case 'bellOut':
    bell(294,.21,.49);voice(294,988,.17,.38,'triangle',0,.023);bell(588,.13,.39,.094);break;
   case 'bell':bell(112,.5,1.83);bell(224,.26,1.73,.056);break;
   case 'shrine':bell(584,.2,1.12);bell(876,.14,1.35,.16);break;
   case 'dash':air(810,2900,.49,.27);voice(272,59,.2,.27);break;
   case 'heavy':case 'slash':
    air(2650*rand,212,.4,.25);air(465,2300,.13,.093);
    if(k==='heavy')voice(114,45,.19,.27);break;
   case 'shot':{
    if(evt?.ammo!=null){
     const third=evt.combo===3;
     punch(third?.43:.36,.14);
     voice(132*rand,48,third?.28:.2,.112,'sine',.003,.002);
     voice(10400*rand,2350,.56,.028,'noise',0,.0008);
     voice(2720*rand,356,.17,.043,'triangle',0,.001);
     foley('ratchet',.24,1.36*rand,.037);
     voice(1500*rand,504,.079,.033,'triangle',.066,.001);
     air(4890,1710,.18,.029,.066);
    }else{
     punch(.27,.12);air(9280,1830,.39,.047);
     voice(2590*rand,420,.15,.062,'triangle',0,.001);
     voice(evt?.combo===3?219:274,86,.12,.105,'triangle');
     foley('ratchet',.18,1.31*rand,.043);air(4820,1820,.17,.029,.057);
    }
    if(evt?.ammo<=2)bell([2637,2093,1568][evt.ammo],.105,.18,.049);
    break;
   }
   case 'technique':
    foley('ratchet',.32,1.27);air(3720,8350,.23,.065);
    punch(.14,.075,.042);bell(1318,.14,.18,.032);bell(1976,.135,.32,.084);break;
   case 'cast':case 'charge':voice(237,911,.13,.41,'triangle');air(570,3000,.41,.37);bell(728,.052,.59);break;
   case 'skill':
    punch(.69,.61);air(150,2440,.42,.66);bell(294,.088,.86);
    if(evt?.arm===2){voice(101,54,.21,1.8,'triangle');air(134,788,.39,1.61)}break;
   case 'ult':
    punch(.79,.68);voice(67,30,.37,1.48);
    if(evt?.arm===1){
     air(432,4887,.38,.28);
     for(let j=0;j<9;j++){
      const when=.176*j+.04;air(6200,314,.34,.31,when);voice(1290-j*81,214,.086,.26,'sine',when);
      if(j%2===0)punch(.34,.35,when+.108)
     }
    }else if(evt?.arm===2){
     voice(78,491,.17,1.13,'triangle',0,.16);air(180,1678,.56,1.47);punch(.57,1.22,.121);
     for(let j=0;j<4;j++)bell([220,329.63,440,659.25][j],.112,1.76,.071*j)
    }else{
     air(2830,91,.91,.67);punch(.73,.96,.093);
     bell(146.83,.32,1.64,.038);bell(440,.147,1.76,.118);air(3250,288,.47,.74,.11)
    }break;
   case 'crit':case 'hit':{
    // Impact, body and ringing metal arrive in sequence. Empty swings only have air.
    const weight=evt?.force||.5;
    if(evt?.arm===1&&evt.bolt){
     voice(evt.plate?9250:6180,evt.plate?2480:530,.25+.18*weight,.028,'noise',0,.001);
     voice(evt.plate?192:145,evt.plate?69:42,.15+.17*weight,.119,'sine',.002,.002);
     if(evt.plate)bell(1480*rand,.094,.146,.012);
     else air(980,132,.25,.072,.005);
    }
    if(evt?.plate){
     air(3800*rand,1420,.25,.07);bell(461*rand,.122,.24);voice(238,108,.18,.127,'triangle');
    }else{
     air((evt?.arm===1?5880:evt?.arm===2?3820:2940)*rand,663,.23+.13*weight,.078);
     punch(.13+.31*weight,.135+.186*weight,.009);
     voice(297*rand,95,.12,.11,'triangle',.013);
     if(evt?.heavy||evt?.crit||evt?.ultimate){voice(94,38,.26,.38,'sine',.019);air(1252,102,.21,.29,.066);bell(346,.085,.44,.047)}
     if(k==='crit'||evt?.crit)bell(1190,.111,.39,.031)
    }
    break
   }
   case 'hurt':voice(208,48,.31,.38,'triangle');air(540,110,.57,.45);punch(.51);voice(87,39,.34,.49,'sine',.034,.009);break;
   case 'kill':case 'elite':{
    air(910,144,.29,.28);bell(370*rand,.04,.52);if(k==='elite')punch(.46,.54);
    if(evt?.sluice&&!evt.crown){
     // Lands with the furnace blast on screen: a low body, a torn plate, then ash.
     const wait=evt.kind===1?.17:.27,size=evt.shellMax?1.2:evt.kind===1?.74:1;
     punch(.36*size,.46,wait);voice(64*rand,29,.3*size,.62,'sine',wait);
     air(3100,210,.2*size,.33,wait+.012);bell(212*rand,.052*size,.5,wait+.03);
    }
    break;
   }
   case 'warn':{
    const sector=warningSector(evt),type=warningType(evt),index=['circle','ring','line','tide','meteor','magma','ice','generic'].indexOf(type);
    const base=(sector==='left'?250:sector==='right'?390:315)+(index<0?0:index*13);
    voice(base,base*1.42,.064,.29,'triangle');
    bell(base*2.02,.034,.22,.045);
    break
   }
   case 'slam':case 'boom':punch(.52,.58);air(1270,63,.45,.74);break;
   case 'captain':case 'fury':punch(.58,.93);bell(147,.19,1.21);air(525,61,.46,.97);break;
   case 'chip':air(2147,209,.22,.15);bell(372*rand,.066,.39);break;
   // Menu cues stay short, dry and quieter than any combat sound.
   case 'uiMove':voice(1520,1240,.03,.042,'triangle',0,.001);air(5400,2700,.026,.02,0);break;
   case 'uiTick':voice(1930,1710,.022,.026,'triangle',0,.001);break;
   case 'uiPress':foley('catch',.085,1.55);voice(640,430,.062,.07,'triangle',0,.001);break;
   case 'uiBack':voice(505,292,.066,.095,'triangle',0,.001);air(1850,560,.048,.06);break;
   case 'uiConfirm':foley('ratchet',.17,1.24);voice(148,74,.11,.12);bell(587,.062,.34,.012);bell(880,.046,.42,.055);break;
   case 'uiClaim':foley('ratchet',.2,1.08);punch(.17,.2);air(900,4200,.11,.26,.03);break;
   case 'chain':air(4910,730,.33,.24);voice(2100,170,.066,.16,'triangle');break;
  }
 }
 return {play,unlock,volume(v){sfx=Math.max(0,Math.min(1,Number(v)||0));if(master)master.gain.value=sfx*.78}}
}

export { createSfx };
