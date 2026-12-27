// Every picture in the interface comes through here: icons, card pictures and weapon art.
// They are printed artwork in assets/art, named like the game data: boon-3, relic-coin, ui-settings, arm-0.
// GT_ART is written by compile.cjs: the names that exist, and a stamp that changes with the files.
const ART=typeof GT_ART==='undefined'?{stamp:'',icons:[]}:GT_ART;
const source=folder=>id=>'assets/art/'+folder+'/'+id+'.webp'+(ART.stamp&&'?'+ART.stamp);
export const iconSource=source('icons'),cardSource=source('cards');
// A picture asked for once stays loaded, so the next page that shows it has it from the first frame.
const kept=new Map();
function keep(src){
 if(!kept.has(src)){const image=new Image();image.src=src;kept.set(src,image)}
 return kept.get(src);
}
export const glyphImage=id=>keep(iconSource(id));
export const warmIcons=(ids=ART.icons)=>ids.forEach(glyphImage);
export const warmCards=ids=>ids.forEach(id=>keep(cardSource(id)));
// Markup for one icon. Always decorative: the words beside it carry the meaning.
// Decoded in step with the page, so a page that is redrawn never shows an empty frame first.
export function glyph(id,cls=''){
 glyphImage(id);
 return '<img class="glyph '+cls+'" data-glyph="'+id+'" src="'+iconSource(id)+'" alt="" aria-hidden="true" decoding="sync" draggable="false">';
}
export function glyphNode(id,cls=''){
 const holder=document.createElement('span');
 holder.innerHTML=glyph(id,cls);
 return holder.firstElementChild;
}
// A card picture ("boon-3", "event-altar"…) or a weapon ("arm-0"). Until it has arrived its plate shows plain ink.
export function picture(id,cls=''){
 const image=document.createElement('img'),src=id.startsWith('arm-')?iconSource(id):cardSource(id);
 image.className=cls;image.alt='';image.decoding='async';image.draggable=false;
 image.src=keep(src).src;
 if(!image.complete){
  image.classList.add('is-coming');
  image.addEventListener('load',()=>image.classList.remove('is-coming'),{once:true});
 }
 return image;
}
