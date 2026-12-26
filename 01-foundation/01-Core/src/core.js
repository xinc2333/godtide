import { createGlide, pace, settle } from './glide.js';
import {Engine} from './engine.js';
import { progress } from '../../../03-world/08-Level/src/progress.js';
import {Sound} from './sound.js';
import {Features} from './features.js';
import {Vault} from '../../02-Save/src/vault.js';
import {createCommands} from '../../../02-gameplay/03-Combat/src/intent.js';
import {resetLiveInput} from '../../../07-ux/21-Interaction/src/live-input.js';
import {contains} from '../../../02-gameplay/03-Combat/src/projectiles.js';
import {View} from '../../../04-art/12-Rendering/src/view.js';
import {bindInput} from '@gt/input';
import {mountInterface} from '@gt/ui';

import {Bindings} from '../../../07-ux/21-Interaction/src/bindings.js';
import {Strike} from '../../../02-gameplay/06-Balance/src/balance.js';
import {computeScore,extractRunMetrics,SCORE_RULES} from '../../../02-gameplay/05-Progression/src/score.js';
import {createJournal} from '../../../02-gameplay/05-Progression/src/journal.js';
import {ROOM_NOTES} from '../../../05-media/17-Localization/src/hints.js';
import {createCinema} from '@gt/cg';
import {aspectCost,forgeAspect,selectAspect,setSeal} from '../../../02-gameplay/05-Progression/src/rogue-meta.js';

const DEFAULT_SETTINGS=Vault.defaults;
const state={meta:Engine.meta(),settings:{...DEFAULT_SETTINGS},run:null,court:null,savedRun:null,mode:'loading',loaded:false,paused:false,inputBlocked:false};
try{
 const saved=localStorage.getItem(Vault.slot);
 if(saved)Object.assign(state,Vault.unpack(saved))
}catch(error){console.warn('无法读取本地记录',error)}
// Battle notes only watch. A fault in them is reported once and then the game goes on without them.
const journal=createJournal({storage:localStorage,probe:()=>({screen:[innerWidth,innerHeight,devicePixelRatio],quality:state.settings.quality,assist:state.settings.assist,pad:[...navigator.getGamepads?.()||[]].some(Boolean)})});
let deaf=false;
function note(act,...args){
 if(deaf)return null;
 try{return journal[act](...args)}catch(error){deaf=true;console.warn('战报停止记录',error);return null}
}
const keys=new Set(),queue={},mouse={seen:false,down:false};

const listeners=new Map();
function on(name,callback){
 if(!listeners.has(name))listeners.set(name,new Set());
 const group=listeners.get(name);group.add(callback);return ()=>group.delete(callback)
}
function emit(name,payload){for(const callback of listeners.get(name)||[])callback(payload)}
const canvasEl=()=>document.getElementById('world');
const CHOICE_SETTLE=.78;
const DEATH_SETTLE=1.05;
let choiceDelay=0;
let deathDelay=0,lastFatal=null,heartbeat=0;
let lastTime=0,elapsed=0,checkpoint=0,fire=false,slow=0;
const glide=createGlide();
function resetClock(){lastTime=performance.now();elapsed=0;glide.clear()}
function clearInput(reason){
 const run=state.run||state.court;
 if(reason==='cancel'&&run?.mode==='extended'&&run.weapon===1&&run.fight){
  // A physical hold cannot survive suspension. A committed attack (pending)
  // already owns its contact frame and is part of the saved simulation.
  run.p.holdTime=run.p.drawReady=run.fight.hold=0;
  run.p.slow=run.fight.held=false;
 }
 resetLiveInput(reason);keys.clear();mouse.seen=fire=false;
 for(const action in queue)queue[action]=0
}
const buffer=action=>queue[action]=.18;
const cinema=Features.cg?createCinema({state,clearInput,resetClock,isExternal:()=>false,on,emit}):null;
const CINEMATICS=cinema?.cuts||[];
const canPlay=()=>!state.inputBlocked&&!state.paused&&!cinema?.current;
const isLivePlay=()=>canPlay()&&state.run?.status==='play';
const isLiveCourt=()=>canPlay()&&!!state.court;
const {sampleControls,sendControls,releaseAim}=createCommands({keys,mouse,queue,state,buffer,isLivePlay,isLiveCourt,isFiring:()=>fire,useHealPotion});
function getState(){return {...state,settings:{...state.settings},hasSave:!!state.savedRun,cinematic:cinema?.current?.cut.index??null,renderer:View.renderer(),features:Features}}
function syncModeEvent(){
 const prev=state.mode,status=choiceDelay>0||deathDelay>0?'play':state.run?.status;
 state.mode=state.court?'court':!status?'home':['dead','win'].includes(status)?'end':status;
 if(prev!==state.mode){
  clearInput();resetClock();Sound.pause(state.mode==='choice'||state.paused||!!cinema?.current);
  emit('modeChanged',{prev,mode:state.mode})
 }
 emit('stateChanged',getState())
}
function save(){
 try{localStorage.setItem(Vault.slot,Vault.pack(state))}
 catch(error){console.warn('无法写入本地记录',error)}
 note('store');
}
function enter(active,cut){
 deathDelay=heartbeat=0;lastFatal=null;
 state.paused=false;clearInput('cancel');resetClock();slow=0;choiceDelay=0;checkpoint=active.time;
 Sound.unlock();Sound.zone(Sound.movement(active));Sound.play('start');
 canvasEl().hidden=false;View.clear();
 if(cut&&state.settings.cinematics)emit('cinematicSuggested',cut);
 else if(active.levelState&&!active.execution&&(active.rogue?active.rogue.kind==='boss':progress(active).stage===14))warmCut(CINEMATICS[1]);
 if(!cinema?.current)View.render(active,0,state.settings);
 syncModeEvent();save();return true
}
function startRun(weapon=state.meta.weapon,difficulty=0,{skipIntro=false,runToken=null,route=false}={}){
 if(!state.loaded||state.run||state.court||!Number.isInteger(weapon)||!Engine.data.weapons[weapon]||!Vault.validRunToken(runToken))return false;
 state.meta.difficulty=state.meta.unlocked=0;
 state.savedRun=null;state.run=Engine.start(state.meta,weapon,0,Date.now(),{mode:'extended',rogue:route});
 state.run.runToken=runToken;
 return enter(state.run,skipIntro?null:CINEMATICS[0])
}
function getRunToken(){return (state.run||state.savedRun)?.runToken??null}
function setRunToken(token,run=state.run){
 if(!run||run!==state.run||!Vault.validRunToken(token))return false;
 run.runToken=token;save();return true
}
function lastScoreReport(){
 const latest=state.meta.history[0];
 return latest?.metrics?latest:null
}
function resumeSavedRun(){
 if(!state.savedRun||state.run||state.court)return false;
 state.run=state.savedRun;state.savedRun=null;
 return enter(state.run,state.run.execution?.manual===false?CINEMATICS[1]:null)
}
function visitCourt({weapon=state.meta.weapon,preset=-1,lesson=false}={}){
 if(!state.loaded||state.run||!Engine.data.weapons[weapon])return false;
 state.court=Engine.practice(state.meta,weapon,true,null,preset,lesson,{mode:'extended',route:true});enter(state.court);
 if(!lesson&&preset>=0){
  const build=preset%6,rank=state.court.sets[build],school=Engine.data.builds[build];
  View.awaken(build,rank);Sound.play('awaken',{kind:build,rank});
  emit('resonanceAwakened',{build,rank,school,bond:school.bonds[rank/3-1]})
 }
 return true
}
function selectCourtWeapon(weapon){return !!state.court&&visitCourt({weapon,preset:state.court.preset,lesson:!!state.court.lesson})}
function setTrialSchoolPreset(preset){return !!state.court&&Number.isInteger(preset)&&preset>=-1&&preset<12&&visitCourt({weapon:state.court.weapon,preset})}
function toggleLesson(){return !!state.court&&visitCourt({weapon:state.court.weapon,lesson:!state.court.lesson})}
function setPaused(value=true){
 if(choiceDelay>0||!state.run||state.run.status!=='play'||cinema?.current)return false;
 state.paused=!!value;clearInput('cancel');resetClock();Sound.pause(state.paused);save();syncModeEvent();return true
}
function setInputBlocked(value){state.inputBlocked=!!value;clearInput(value?undefined:'cancel');resetClock()}
function saveAndReturnHome(abandon=false){
 choiceDelay=deathDelay=heartbeat=0;lastFatal=null;
 cinema?.stop('leave');
 if(abandon){
  const left=state.run||state.savedRun;
  // Giving up a voyage settles like a defeat: what was earned is kept.
  if(left?.rogue&&!left.rogue.report){left.meta=state.meta;left.status='dead';Engine.rogue.finish(left,'dead');note('end',left,null,'quit')}
  state.savedRun=null;
 }
 else if(state.run&&['play','choice'].includes(state.run.status))state.savedRun=state.run;
 state.run=state.court=null;state.paused=false;setInputBlocked(false);canvasEl().hidden=true;
 Sound.zone(0);save();syncModeEvent()
}
  function offer(){
    const r=state.run;
    emit('offer',{anvil:r.anvil,choices:r.anvil?r.runes.map((n,i)=>Engine.data.rune(r.weapon*3+i,n+1)):r.choices,rerolls:r.rerolls});
  }
  function chooseOption(index) {
    const r = state.run;
    if (!r || r.status !== 'choice' || choiceDelay > 0) return false;
    choiceDelay = 0;
    const isAnvil = !!r.anvil;
    const chosenCard = !isAnvil ? r.choices[index] : null;
    const build = chosenCard?.build;
    const first=chosenCard&&!r.meta.seen[chosenCard.id];
    const cursor=r.events.length;
    if (!Engine.choose(r, index)) return false;
    if(first)emit('codexUnlocked',{card:chosenCard});
    for(const e of r.events.slice(cursor))if(e.type==='coreGranted')emit(e.type,e);
    if (!isAnvil && build !== undefined) {
      const rank = r.sets[build];
      emit('resonanceProgress',{build,rank});
      if (rank === 3 || rank === 6 || rank === 9) {
        View.awaken(build, rank);
        if(canPlay())slow=.6;
        Sound.play('awaken', { kind: build, rank });
        emit('resonanceAwakened', { build, rank, school: Engine.data.builds[build], bond: Engine.data.builds[build].bonds[rank/3-1] });
      } else {
        Sound.play('upgrade');
      }
    } else {
      Sound.play('upgrade');
    }
    if(!isAnvil&&!r.levelState&&r.cards.length<=3&&r.runes.reduce((sum,rank)=>sum+rank,0)<r.cards.length){
      r.anvil=true;r.status='choice';
    }
    if(r.anvil)offer();
    clearInput();
    save();
    lastTime = performance.now();
    syncModeEvent();
    return true;
  }

  // The route shares one door for every decision: boons, relics, shops, camps and events.
  function decide(act,cue='upgrade',deed='pick',index=null){
    const run=state.run;
    if(!run?.rogue||run.status!=='choice'||choiceDelay>0)return false;
    const ranks=run.sets.slice(),before=run.events.length,offer=note('ask',run);
    if(!act(run))return false;
    note('answer',run,offer,deed,index);
    const fresh=run.events.slice(before);
    for(const event of fresh){Sound.play(event.type,event);if(event.type==='coreGranted')emit(event.type,event)}
    if(cue&&!fresh.some(event=>['level','relicGain','purchase','fortune'].includes(event.type)))Sound.play(cue);
    if(fresh.length){View.capture(run,state.settings,fresh);emit('gameplayEvents',{run,events:fresh})}
    run.sets.forEach((count,build)=>{
      const rank=[9,6,3].find(need=>count>=need&&ranks[build]<need);
      if(!rank)return;
      View.awaken(build,rank);Sound.play('awaken',{kind:build,rank});if(canPlay())slow=.6;
      emit('resonanceAwakened',{build,rank,school:Engine.data.builds[build],bond:Engine.data.builds[build].bonds[rank/3-1]});
    });
    clearInput();save();lastTime=performance.now();syncModeEvent();
    if(run.status==='choice')emit('offerChanged',run);
    return true;
  }
  const pickOffer=index=>decide(run=>Engine.rogue.pick(run,index),'upgrade','pick',index);
  const rerollOffer=()=>decide(run=>Engine.rogue.reroll(run),'reroll','reroll');
  const skipOffer=()=>decide(run=>Engine.rogue.skip(run),'','skip');
  function grow(act){
    if(state.run||!act(state.meta))return false;
    Sound.play('upgrade');save();syncModeEvent();return true;
  }

  function rerollChoices() {
    if (choiceDelay > 0 || !state.run || !Engine.reroll(state.run)) return false;
    offer();
    save();
    syncModeEvent();
    return true;
  }

  function useHealPotion() {
    if (!isLivePlay()) return false;
    const before=state.run.p.hp;
    if (!Engine.heal(state.run)) return false;
    View.heal(state.run.events.at(-1),state.run.p.hp-before);
    Sound.play('pickup');
    save();
    syncModeEvent();
    return true;
  }

  function getUpgradeCost(kind, index) {
    return Engine.cost(state.meta, kind, index);
  }

  function upgradeMeta(kind, index) {
    if (!Engine.upgrade(state.meta, kind, index)) return false;
    Sound.play('upgrade');
    save();
    syncModeEvent();
    return true;
  }

  function equipGear(gearIndex) {
    if (!Engine.equip(state.meta, gearIndex)) return false;
    save();
    syncModeEvent();
    return true;
  }

  function setPreferredWeapon(weaponIndex) {
    const w = Number(weaponIndex);
    if (!Number.isInteger(w) || !Engine.data.weapons[w]) return false;
    state.meta.weapon = w;
    save();
    syncModeEvent();
    return true;
  }

  function getTalentRefundPreview() {
    let ash = 0;
    let core = 0;
    let totalLevels = 0;
    const activeBonuses = [];
    for (let i = 0; i < Engine.data.talents.length; i++) {
      const rank = state.meta.talents[i] || 0;
      if (rank <= 0) continue;
      totalLevels += rank;
      activeBonuses.push({
        index: i,
        name: Engine.data.talents[i].name,
        desc: Engine.data.talents[i].desc,
        rank,
      });
      core += state.meta.paidCores[i];
      for (let k = 0; k < rank; k++) {
        const probeMeta = { talents: Array(Engine.data.talents.length).fill(k), gear: state.meta.gear };
        const c = Engine.cost(probeMeta, 'talent', i);
        if (c) {
          ash += c.ash;
          core += c.core;
        }
      }
    }
    return { ash, core, totalLevels, activeBonuses };
  }

  function resetTalents() {
    const preview = getTalentRefundPreview();
    if (preview.totalLevels <= 0) return { ok: false, refundedAsh: 0, refundedCore: 0 };
    state.meta.ash += preview.ash;
    state.meta.core += preview.core;
    state.meta.talents = Array(Engine.data.talents.length).fill(0);

    state.meta.paidCores.fill(0);
    save();
    syncModeEvent();
    return { ok: true, refundedAsh: preview.ash, refundedCore: preview.core };
  }

  function updateSettings(partial = {}) {
    if (!partial || typeof partial !== 'object') return false;
    for (const [k, v] of Object.entries(partial)) {
      if((k==='cinematics'&&!Features.cg)||(k==='music'&&!Features.music)||(k==='sfx'&&!Features.sfx)||(k==='bindings'&&!Features.input))continue;
      if (k === 'bindings') {
        state.settings.bindings = Bindings.validated(v);
      } else if (k in DEFAULT_SETTINGS && typeof v === typeof DEFAULT_SETTINGS[k]) {
        if (k === 'quality' && !['low', 'medium', 'high'].includes(v)) continue;
        if (['music','sfx','musicVol','sfxVol','filmVol'].includes(k) && (!Number.isFinite(v) || v < 0 || v > 1)) continue;
        state.settings[k] = v;
        if(k==='music'&&!Object.hasOwn(partial,'musicVol'))state.settings.musicVol=v;
        if(k==='sfx'&&!Object.hasOwn(partial,'sfxVol'))state.settings.sfxVol=v;
      }
    }
    save();
    Sound.volume(state.settings.musicVol??state.settings.music, state.settings.sfxVol??state.settings.sfx, state.settings.filmVol??state.settings.sfx);
    syncModeEvent();
    return true;
  }

  function assignBinding(actionId, keyCode) {
    const ok = Bindings.assign(state.settings, actionId, keyCode);
    if (!ok) return false;
    save();
    syncModeEvent();
    return true;
  }

  function resetBindings() {
    state.settings.bindings = { ...Bindings.origin };
    save();
    syncModeEvent();
    return true;
  }
function damageSource(run,event,enemies,hazards,shots){
 const source=event.source||0;
 const owner=source&&enemies.find(enemy=>enemy.id===source);
 const shot=source&&shots.find(item=>item.hostile&&item.source===source&&item.life<=0&&Math.hypot(item.x-event.x,item.y-event.y)<item.r+run.p.r);
 const hazard=!shot&&hazards.find(item=>item.hostile&&item.source===source&&item.done&&!item.rocket&&!item.grounded&&
   (item.travel?item.touched:item.persistent||item.delay>=-1/60)&&contains(item,run.p));
 if(hazard?.warden||owner?.warden)return '铁潮闸卫 · '+(hazard?.warden?{line:'裂甲潮',ring:'三震余波',circle:'落闸'}[hazard.shape]:'重锤');
 if(hazard?.champion)return hazard.champion==='burst'?'精英殉爆':'雷缚落雷';
 const boss='炽翼裁决者';
 if(owner?.crown||event.category==='lord'){
  const attack=shot?.rocket?'翼炮':hazard?.molten?'熔刃':hazard?.sweep?'扫射':hazard?.shape==='circle'?'重击':
   ({wings:'翼炮',sweep:'扫射',cleave:'熔刃',return:'熔刃',slam:'重击'})[owner?.pattern];
  return attack?boss+' · '+attack:boss;
 }
 if(owner)return owner.kind===0&&owner.shellMax?'重甲盾卫':['重锤机兵','裂潮猎犬','提灯炮手','重甲盾卫'][owner.kind]||'闸卫';
 if(hazard?.bellPhase)return boss+' · 钟震';
 if(hazard?.crest)return run.levelState?.id==='B7'?boss+' · 洪峰':'防洪巨浪';
 if(hazard?.conductive)return '高压电水';
 if(hazard?.cable)return '落雷电缆';
 if(hazard?.steam)return '高压蒸汽';
 if(hazard?.seal)return '电磁闸门';
 if(hazard?.shape==='ring'&&run.levelState?.id==='B7')return boss+' · 余震';
 if(source||event.category==='shot')return '敌方弹幕';
 return run.levelState?.id==='B5'?'塌陷格栅':'场地冲击';
}
function frame(now){
 const wallDt=Math.max(0,(now-lastTime)/1000),delta=Math.min(.1,wallDt);lastTime=now;
 if(state.run?.rogue&&canPlay())note('frame',state.run,wallDt,state.run.status==='play');
 if(cinema?.current)cinema.frame(delta);
 else if(canPlay()&&state.run?.status==='dead'&&deathDelay>0){
  const run=state.run,rate=.28+.32*Math.max(0,1-deathDelay/(DEATH_SETTLE-.4));
  deathDelay=Math.max(0,deathDelay-wallDt);
  View.render(run,delta*rate,state.settings,[]);
  emit('tick',run);
  if(!deathDelay){save();syncModeEvent()}
 }
 else if(canPlay()&&state.run?.status==='choice'&&choiceDelay>0){
  const run=state.run,settleDt=choiceDelay>.56?delta*.65:delta;
  choiceDelay=Math.max(0,choiceDelay-delta);
  View.render(run,settleDt,state.settings,[]);
  emit('tick',run);
  if(choiceDelay===0){save();syncModeEvent()}
 }else if(isLivePlay()||isLiveCourt()){
  const run=state.run||state.court,events=[];
  const filmEnabled=cinema&&state.settings.cinematics;
  slow=Math.max(0,slow-delta);
  const rate=slow>0?.5:Engine.moon(run)?.7:1,even=pace(delta);
  elapsed+=even*rate;
  if(rate===1&&even!==delta&&!run.fight?.stop)elapsed=settle(elapsed-1/60)+1/60;
  while(elapsed>=1/60&&run.status==='play'){
   if(run.fight?.stop>0){run.fight.stop--;elapsed-=1/60;glide.mark(run);continue}
   glide.mark(run);
   const tick=run.practice?Engine.rehearse:Engine.tick;
   const {enemies,hazards,shots}=run;
   const batch=tick(run,sampleControls(run),1/60);events.push(...batch);elapsed-=1/60;
   if(!run.practice){
    const hit=batch.find(event=>event.type==='damageBreakdown'&&event.value>0)||batch.find(event=>event.type==='hurt');
    if(hit){
     const {stage,poolName}=progress(run);
     lastFatal={label:damageSource(run,hit,enemies,hazards,shots),amount:Math.round(hit.value),stage,poolName};
    }
    if(run.rogue)note('tick',run,batch,hit?lastFatal.label:'');
   }
   if(run.rogue){
    if(batch.some(item=>item.type==='roomEnter')){glide.clear();View.clear();save()}
    else if(batch.some(item=>item.type==='gateOpen'||item.type==='lootTaken'))save();
   }else if(run.levelState&&batch.some(item=>item.type==='stageClear'||item.type==='poolEnter')){clearInput();save()}
   View.capture(run,state.settings,batch);
   if(run.fight?.stop||batch.some(event=>event.type==='gateFinish'))break
  }
  if(run.rogue?.report)note('end',run,lastFatal);
  if(run===state.run&&run.status==='dead'&&!deathDelay){
   deathDelay=DEATH_SETTLE;run.fatalCause=lastFatal;clearInput();save();
  }
  for(const event of events){Sound.play(event.type,event);if(event.type==='coreGranted')emit(event.type,event)}
  if(!run.practice&&run.status==='play'&&!run.execution&&run.p.hp>0&&run.p.hp<=.3*run.p.max){
   const previous=heartbeat;
   heartbeat-=wallDt;
   if(heartbeat<=0){Sound.play('heartbeat');View.heartbeat();heartbeat=1.1}
   else if(previous>.87&&heartbeat<=.87)Sound.play('heartbeat',{second:true});
  }else heartbeat=0;
  if(events.length)emit('gameplayEvents',{run,events});
  if(filmEnabled&&!deathDelay){
   if(events.some(event=>event.type==='gateFinish'))emit('cinematicSuggested',CINEMATICS[1]);
   else if(events.some(event=>event.type==='gateWave'&&event.stage===14))warmCut(CINEMATICS[1]);
  }
  if(!cinema?.current)glide.draw(run,run.status==='play'&&!run.execution?elapsed:1/120,()=>View.render(run,delta,state.settings,events));
  if(run===state.run&&run.status==='choice'&&choiceDelay===0){
   choiceDelay=!run.rogue?CHOICE_SETTLE:run.rogue.station?.22:.5;clearInput();save();
  }else if(run.status!=='play'&&!deathDelay){save();syncModeEvent()}
  else if(!run.practice&&run.time-checkpoint>5){checkpoint=run.time;save()}
  emit('tick',run)
 }
 Sound.follow(state.run||state.court);
 requestAnimationFrame(frame)
}
// The name of the graphics chip tells a slow machine from a slow game.
function graphics(){
 try{
  const gl=document.createElement('canvas').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info');
  const name=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER);gl.getExtension('WEBGL_lose_context')?.loseContext();return String(name);
 }catch{return ''}
}
function warmOpening(){warmCut(CINEMATICS[0])}
function warmCut(cut){
 if(!cut||!state.settings.cinematics)return;
 const video=document.createElement('video');
 video.hidden=true;video.muted=true;video.preload='metadata';
 const release=()=>{
  video.onloadedmetadata=video.onerror=null;
  video.removeAttribute('src');video.load();off();offHome();
 };
 const off=on('cinematicSuggested',release);
 const offHome=on('modeChanged',({mode})=>{if(mode==='home')release()});
 video.onloadedmetadata=video.onerror=release;
 video.src=cut.url;
}
async function boot({onProgress}={}){
 await View.load(progress=>onProgress?.('load',Math.round(progress*100)));
 Sound.volume(state.settings.musicVol,state.settings.sfxVol);state.loaded=true;
 if(Features.input)bindInput({canvas:canvasEl(),getState,isLivePlay,isLiveCourt,setPaused,save,clearInput,useHealPotion,releaseAim,
   unlock:()=>Sound.unlock(),buffer,resolve:code=>Bindings.resolve(state.settings,code),
   hold:(action,down)=>down?keys.add(action):keys.delete(action),primary:down=>{fire=!!down},
   aim:(x,y)=>{mouse.seen=Number.isFinite(x)&&Number.isFinite(y);if(mouse.seen){mouse.x=x;mouse.y=y}}});
 syncModeEvent();requestAnimationFrame(frame);warmOpening()
}
window.GodtideCore={Features,Audio:Sound,Media:{CINEMATICS},SSOT:{...Engine.data,combat:Strike,roomNotes:ROOM_NOTES,defaultBindings:Bindings.origin},
 computeScore,extractRunMetrics,SCORE_RULES,setRunToken,getRunToken,lastScoreReport,
 on,boot,getState,startRun,resumeSavedRun,saveAndReturnHome,setInputBlocked,setPaused,sendControls,visitCourt,selectCourtWeapon,setTrialSchoolPreset,toggleLesson,
 getUpgradeCost,upgradeMeta,equipGear,setPreferredWeapon,resetTalents,getTalentRefundPreview,assignBinding,resetBindings,updateSettings,
 getBindingLabel:id=>Bindings.label(state.settings,id),chooseOption,rerollChoices,useHealPotion,formatRune:Engine.data.rune,
 pickOffer,rerollOffer,skipOffer,forgeAspect:id=>grow(meta=>forgeAspect(meta,id)),selectAspect:id=>grow(meta=>selectAspect(meta,id)),setSeal:(id,value)=>grow(meta=>setSeal(meta,id,value)),
 getAspectCost:id=>aspectCost(state.meta,id),journalCount:()=>note('count')||0,exportJournal:()=>note('dump',{gpu:graphics()}),project:(x,y)=>View.project(x,y),
 skipCinema(){if(!cinema?.current)return false;cinema.stop('skipped');return true}};
window.Godtide={snapshot(){
 const run=state.run||state.court;
 return {mode:state.mode,renderer:View.renderer(),wave:run?.wave,time:run?.time,hp:run?.p.hp,kills:run?.kills,weapon:run?.weapon,enemies:run?.enemies.length,attack:run?.p.attack,x:run?.p.x,shots:run?.shots.length,ballistics:run?View.ballistics(run):null,sockets:run?View.sockets():null,...run&&!run.practice?{...progress(run),ruleset:run.mode||'classic',phase:run.levelState?.phase,transition:run.levelState?.transition}:{} }
}};

if(Features.ui)mountInterface();else boot().then(()=>visitCourt());
