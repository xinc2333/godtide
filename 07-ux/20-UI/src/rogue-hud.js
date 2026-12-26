// The parts of the fight display that decide what may speak, and when.
// One message at a time, always in the same place. The first that wants to speak wins.
const LINES=[
 ['danger',hud=>hud.querySelector('#cue.red:not([hidden])')],
 ['title',hud=>hud.querySelector('.rg-title:not([hidden])')],
 ['tip',hud=>hud.querySelector('.rk-tip:not([hidden])')],
 ['gain',hud=>hud.querySelector('.rk-gains:not([hidden]) > .rk-gain')],
 ['cue',hud=>hud.querySelector('#cue:not([hidden])')],
 ['coach',hud=>hud.querySelector('.rk-coach:not([hidden])')]
];
// Where the fight cluster sits, as shares of the screen: it steps back while she stands behind it.
const SEAT=[0,.37,.83];

export const RouteHud=({C,$,node,make,icon,last})=>{
 const hud=$('hud');let crystals=null,until=0,line='',under=null,purse=null;
 return {
  // Room number, room name, and one tick for every room of the voyage.
  top(g,name){
   const steps=make('rg-steps',...Array.from({length:last},(_,i)=>{const el=node('i','',i+1<g.layer?'done':i+1===g.layer?'now':'');if(i===5||i===last-1)el.classList.add('gate');return el}));
   return [make('lk-room',node('b',String(g.layer)),node('span','/ '+last)),make('rg-where',node('b',name),steps)];
  },
  update(r,bag){
   const g=r.rogue;
   // Crystals speak up only when they change, or where they can be spent.
   if(crystals!=null&&crystals!==g.crystals)until=r.time+3;
   crystals=g.crystals;
   const open=g.kind==='shop'||r.time<until;
   if(purse!==open){purse=open;bag.classList.toggle('lk-quiet',!open)}
   const next=LINES.find(([,find])=>find(hud))?.[0]||'';
   if(next!==line){line=next;hud.dataset.line=next}
   const at=C.project(r.p.x,r.p.y),x=(Array.isArray(at)?at[0]:at.x)/innerWidth,y=(Array.isArray(at)?at[1]:at.y)/innerHeight,[from,to,roof]=SEAT;
   const behind=x>from&&x<to&&y>roof;
   if(behind!==under){under=behind;hud.classList.toggle('lk-under',behind)}
  },
  reset(){crystals=null;until=0;purse=under=null;line='';delete hud.dataset.line}
 };
};

// A page title. In a narrow column it may break in one place only: after 的, or in the middle of four characters and more.
export function titled(el,text){
 const word=String(text??''),after=word.indexOf('的')+1,cut=after>1&&after<word.length?after:word.length>3?Math.floor(word.length/2):0;
 el.replaceChildren(...(cut?[word.slice(0,cut),document.createElement('wbr'),word.slice(cut)]:[word]));
}
