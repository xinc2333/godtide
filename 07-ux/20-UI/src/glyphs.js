// Every picture in the interface is drawn from code. This file is the shared socket:
// the interface and the stage ask for a glyph, a card picture or a weapon by name.
import {paint} from './glyph-kit.js';
import {aspect,boon,forge,hud,rune,school,SCHOOL,weapon} from './glyph-art.js';
import {affix,cur,event,gear,mark,relic,reward,room,seals,talent,ui} from './glyph-items.js';
import {drawScene} from './glyph-scene.js';
import {drawWeapon} from './glyph-weapons.js';
const sets={school,boon,rune,relic,affix,room,reward,event,seal:seals,aspect,mark,talent,gear,weapon,hud,forge,ui,cur};
const PAIRS=[[0,2],[0,3],[1,4],[1,5],[2,4],[3,5]];
const AFFIX={swift:'#7fe9ff',shell:'#ff8a4a',burst:'#ff7a3c',storm:'#b795ff',leech:'#ff5d7d',frost:'#9adfff',split:'#5ff0c0',ward:'#ffd66b'};
const TALENT=['#ff5f56','#ff853b','#ffca39','#4fe6d6','#5cc0ff','#b98cff','#45dd8e','#ffb43b'];
export function find(id){
 const cut=id.indexOf('-'),set=sets[id.slice(0,cut)],key=id.slice(cut+1);
 return set&&Object.hasOwn(set,key)?set[key]:null;
}
export const schoolsOf=id=>id<24?[id>>2]:id<48?[(id-24)>>2]:PAIRS[id-48]||[0];
export function accent(id){
 const [set,key]=id.split('-');
 if(set==='school')return SCHOOL[key];
 if(set==='boon')return SCHOOL[schoolsOf(+key)[0]];
 if(set==='affix')return AFFIX[key];
 if(set==='talent')return TALENT[key];
 if(id==='relic-mask'||id==='relic-ink')return '#ff4660';
 return '#ff5b25';
}
export const has=id=>!!find(id);
const markup=new Map();
function body(id){
 if(!markup.has(id)){
  const draw=find(id);
  markup.set(id,draw?paint([draw()],{accent:accent(id)}):'<path d="M32 6 58 32 32 58 6 32ZM32 18 18 32 32 46 46 32Z" fill="currentColor" fill-rule="evenodd"/>');
 }
 return markup.get(id);
}
// SVG markup for one glyph, 64×64 viewBox. Decorative unless a title is given.
export function glyph(id,{cls='',title=''}={}){
 return '<svg class="glyph '+cls+'" data-glyph="'+id+'" viewBox="0 0 64 64" aria-hidden="'+!title+'">'+(title?'<title>'+title+'</title>':'')+body(id)+'</svg>';
}
// The same glyph as a DOM node.
export function glyphNode(id,cls='',title=''){
 const holder=document.createElement('span');
 holder.innerHTML=glyph(id,{cls,title});
 return holder.firstElementChild;
}
const source=svg=>'data:image/svg+xml,'+encodeURIComponent(svg);
const images=new Map();
// The same glyph as an image for a 2D canvas. Draw it only once image.complete is true.
export function glyphImage(id,size=96,color='#f2f7fb'){
 const key=id+'/'+size+'/'+color;
 if(!images.has(key)){
  const image=new Image(size,size);
  image.src=source(glyph(id).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" color="'+color+'" '));
  images.set(key,image);
 }
 return images.get(key);
}
const pictures=new Map();
const once=(key,draw)=>{if(!pictures.has(key))pictures.set(key,draw());return pictures.get(key)};
// An 800×400 card picture for boon-, rune-, relic- and event- ids, as SVG markup.
export const scene=id=>once(id,()=>drawScene(id,find(id)));
// A 720×400 illustration of weapon 0, 1 or 2 on a clear ground, as SVG markup.
export const weaponArt=index=>once('arm-'+index,()=>drawWeapon(index));
// Either of those as an address for an <img>.
export const sceneSource=id=>once('src-'+id,()=>source(scene(id)));
export const weaponSource=index=>once('src-arm-'+index,()=>source(weaponArt(index)));
// A card picture ("boon-3", "relic-coin"…) or weapon ("arm-0") as a decorative <img>.
export function picture(id,cls=''){
 const image=document.createElement('img');
 image.className=cls;image.alt='';image.decoding='async';
 image.src=id.startsWith('arm-')?weaponSource(+id.slice(4)):sceneSource(id);
 return image;
}
