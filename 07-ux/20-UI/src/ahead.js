// Loads the pictures of the next choice while the player is still on the way to it.
import { peek } from '../../../02-gameplay/05-Progression/src/rogue.js';
import { warmCards, warmIcons } from './glyphs.js';
export function lookAhead({C,S}){
 C.on('gameplayEvents',({events,run})=>{
  if(run?.rogue&&run===S().run&&events.some(event=>event.type==='roomEnter'||event.type==='lootDrop'))warmCards(peek(run));
 });
 // The small icons follow once the cover is up. A voyage that waits in the save may open on a choice.
 return ()=>{
  const later=window.requestIdleCallback||(run=>setTimeout(run,400));
  later(()=>{const saved=S().savedRun;if(saved?.rogue)warmCards(peek(saved));warmIcons()});
 };
}
