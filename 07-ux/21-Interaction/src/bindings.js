import { available, groups, origin, readable, validated } from '../../../01-foundation/02-Save/src/schema.js';

const Bindings=(()=>{
 'use strict';
 function action(s,code){
  for(const [k] of groups)if(s.bindings[k]===code)return k;
  return ''
 }
 function resolve(s,code){
  // Aliases never take priority over an explicit binding.
  return action(s,code)||({KeyK:'special',KeyH:'heal',ShiftLeft:'dash',ShiftRight:'dash'})[code]||''
 }
 function assign(s,id,code){
  if(!available(code)||!Object.hasOwn(origin,id))return false;
  const prev=action(s,code),next={...s.bindings};
  if(prev)next[prev]=next[id];
  next[id]=code;s.bindings=next;
  return true
 }
 function label(s,id){
  if(id==='move')return groups.slice(0,4).map(([k])=>readable(s.bindings[k])).join(' ');
  return readable(s.bindings[id])
 }
 return {groups,origin,validated,action,resolve,assign,label}
})();

export { Bindings };

const padHints={attack:'A',special:'B',heal:'X',ult:'Y',dash:'LB',move:'LS',aim:'RS',pause:'Start',confirm:'A',back:'B',reroll:'Y',prev:'LB',next:'RB',skip:'B',start:'Start',pick1:'←',pick2:'A',pick3:'→'};
const keyboardHints={pause:'Esc',confirm:'Enter',back:'Esc',reroll:'R',prev:'1',next:'3',skip:'Esc',start:'Enter',pick1:'1',pick2:'2',pick3:'3',aim:'鼠标'};
export function hintFor(action,mode,settings){
 if(mode==='gamepad')return padHints[action]||'';
 return keyboardHints[action]||(action==='move'||Object.hasOwn(origin,action)?Bindings.label(settings,action):'');
}

export function setInputMode(device){
 const mode=device==='pad'?'gamepad':'kbm',data=document.body.dataset;
 if(data.inputMode===mode&&data.device===device)return;
 data.inputMode=mode;data.device=device;
 window.dispatchEvent(new CustomEvent('godtide:inputmode',{detail:{mode,device}}));
}
