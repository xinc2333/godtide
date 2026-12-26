import { Features } from './features.js';

import { createMusic } from '@gt/music';
import { createSfx } from '@gt/sfx';
const Sound=(()=>{
 const music=Features.music?createMusic():null;
 const effects=Features.sfx?createSfx():null;
 return {
  zone:(id,force)=>music?.zone(id,force),
  movement:(run,boss)=>music?.movement(run,boss)??0,
  unlock(){music?.unlock();effects?.unlock()},
  wake:()=>effects?.unlock(),
  follow:run=>music?.follow(run),
  probe:()=>music?.probe(),
  film:value=>music?.film(value),
  pause:value=>music?.pause(value),
  play(key,event){music?.accent(key);effects?.play(key,event)},
  volume(m,s){music?.volume(m);effects?.volume(s)}
 }
})();

export { Sound };
