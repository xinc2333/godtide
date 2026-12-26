import { Lockworks } from '../../09-Mechanism/src/lockworks.js';
import { PI, R, angle, at, bound, data, event, floor, max, min, pick, round, sin } from '../../../01-foundation/01-Core/src/primitives.js';
import { Districts } from '../../07-Environment/src/districts.js';
import { Enc } from '../../../01-foundation/01-Core/src/systems.js';
import { Archive } from '../../../02-gameplay/05-Progression/src/records.js';
import { sluiceCycle } from './waves.js';
import { extendedCycle } from './extended-cycle.js';
import { Rogue } from '../../../02-gameplay/05-Progression/src/rogue.js';
import { Tides } from '../../../02-gameplay/05-Progression/src/tides.js';
import locks from '../data/bridge-waves.json' with {type:'json'};
import duration from '../data/times.json' with {type:'json'};
const times=duration;
function enter(r){
 const p=r.p;
 r.winter=0;r.dome=0;r.meltStep=0;r.pillar=null;r.blades??=0;
 r.zone=1;r.elapsed=0;r.duration=times[r.room-1]||0;r.wave=0;r.nextWave=1.94;r.disaster=9;
 r.enemies=[];r.shots=[];r.hazards=[];r.orders=[];r.interlude=0;r.objective=data.rooms[r.room-1].desc;
 r.stageKills=0;r.batch=0;r.well=null;r.nextWell=14;r.weatherTurn=0;r.inactive=0;
 r.objective=Districts[r.room].voice;r.altars??=0;Enc.layout(r);
 r.sluice=r.room===1;r.works=r.sluice?Lockworks.fresh():null;
 r.execution=null;p.edge=p.execute=0;p.holdTime=p.reprise=p.clash=p.drawReady=p.marked=0;
 p.rushWindow=0;p.vx=p.vy=p.attack=p.recovery=p.reset=p.poise=0;r.tide.counter=0;p.x=0;p.y=128;p.a=-PI/2;p.inv=2.3;p.moving=false;p.dashing=0;p.shield=min(round(p.max*.42),p.shield+r.guard);
}
function finish(r,won){
 if(r.status!=='play')return;
 r.status=won?'win':'dead';let m=r.meta;
 if(won){r.core++;m.core++;event(r,'coreGranted',r.p,{reason:'boss'});m.wins++;if(!r.rogue)m.best=m.best?min(m.best,r.time):r.time;m.unlocked=max(m.unlocked,min(2,r.difficulty+1))}
 if(r.rogue)Rogue.finish(r,r.status);else Archive.log(r,r.status);
 event(r,won?'win':'death',r.p)
}
function cycle(r,dt){
 if(r.rogue){
  if(!Rogue.cycle(r,dt))return;
  r.shots=[];r.hazards=[];r.orders=[];finish(r,true);return
 }
 r.elapsed+=dt;r.nextWave-=dt;
 Enc.contract(r,dt);
 if(r.status!=='play')return;
 if(r.levelState&&(r.levelState.id||!r.wave)){
  if(!extendedCycle(r,dt))return;
 }else{
  sluiceCycle(r,dt);
  if(r.wave<locks.length||r.enemies.length)return;
 }
 Tides.clearRoom(r,event);
 r.shots=[];r.hazards=[];r.orders=[];
 finish(r,true)
}
export { times, enter, finish, cycle };
