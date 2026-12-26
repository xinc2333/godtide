import { glyph } from './glyphs.js';
import { stream } from '../../../02-gameplay/05-Progression/src/rogue-data.js';
import { GATE, LAST } from '../../../02-gameplay/05-Progression/src/rogue-map.js';

// The route as a sounding chart: depth contours, channels and stamped rooms.
const X=62,STEP=80,Y=52,W=X*2+STEP*LAST;
let ROW=68,H=Y*2+ROW*2;
const place=node=>({x:X+node.layer*STEP,y:Y+node.col*ROW+(node.layer%2?5:-5)*(node.col%1?1:.6)});
const tones=['#FF995C','#86DCFF','#BDB4FF','#FF96AF','#FFBD3E','#60F3DA'];
const nested=(id,x,y,size,color)=>'<g color="'+color+'">'+glyph(id).replace('<svg ','<svg x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'" ')+'</g>';
function contours(seed){
 const random=stream(seed^0x2f6e2b1);let out='';
 for(let line=0;line<9;line++){
  const base=8+line*(H-16)/8,phase=random()*6,sway=5+random()*9;
  let path='M0 '+base.toFixed(1);
  for(let x=40;x<=W;x+=40)path+=' L'+x+' '+(base+Math.sin(x*.011+phase)*sway+Math.sin(x*.037+phase*2)*3).toFixed(1);
  out+='<path d="'+path+'" class="'+(line%3?'':'deep')+'"/>';
 }
 for(let i=0;i<26;i++)out+='<text x="'+(random()*W).toFixed(0)+'" y="'+(10+random()*(H-14)).toFixed(0)+'">'+(12+Math.floor(random()*88))+'</text>';
 return out;
}
export function routeChart(g,{live=true,row=68}={}){
 ROW=row;H=Y*2+ROW*2;
 const reach=live?g.map[g.layer].find(node=>node.id===g.at).next:[],done=new Set(g.path);
 let edges='',nodes='';
 for(const row of g.map)for(const node of row){
  const from=place(node);
  for(const id of node.next){
   const next=g.map[node.layer+1].find(item=>item.id===id),to=place(next);
   const walked=done.has(node.id)&&done.has(id),open=node.id===g.at&&reach.includes(id);
   edges+='<path'+(walked?' pathLength="1"':'')+' style="--n:'+node.layer+'" class="'+(walked?'walked':open?'open':node.layer<g.layer?'lost':'')+'" d="M'+from.x+' '+from.y+' C'+(from.x+30)+' '+from.y+' '+(to.x-30)+' '+to.y+' '+to.x+' '+to.y+'"/>';
  }
  const state=node.id===g.at&&live?'here':done.has(node.id)?'done':reach.includes(node.id)?'open':node.layer<=g.layer?'lost':'';
  const big=node.kind==='warden'||node.kind==='boss',r=big?23:17,cut=big?8:6;
  const color=node.kind==='elite'||big?'#FF7A4B':node.kind==='shop'?'#FFBD3E':node.kind==='camp'?'#FFB184':'#E8F3F5';
  nodes+='<g class="stop '+state+(big||node.kind==='elite'?' peril':'')+'" data-node="'+node.id+'"><path class="plate" d="M'+(from.x-r+cut)+' '+(from.y-r)+'H'+(from.x+r)+'V'+(from.y+r-cut)+'L'+(from.x+r-cut)+' '+(from.y+r)+'H'+(from.x-r)+'V'+(from.y-r+cut)+'Z"/>'
   +nested(node.kind==='dock'?'ui-map':'room-'+node.kind,from.x,from.y,big?34:25,color);
  if(node.reward&&node.kind==='battle')nodes+='<circle cx="'+(from.x+r-1)+'" cy="'+(from.y+r-1)+'" r="9.5" class="seal"/>'+nested(node.reward==='boon'?'school-'+node.school:'reward-'+node.reward,from.x+r-1,from.y+r-1,14,node.reward==='boon'?tones[node.school]:'#F7F8F4');
  nodes+='</g>';
 }
 const split=X+(GATE+.5)*STEP,last=X+(LAST-.5)*STEP;
 const label=(x,text)=>'<text class="act" x="'+x+'" y="'+(H-7)+'">'+text+'</text>';
 return '<svg class="rg-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="航路图，当前第 '+g.layer+' 间，共 '+LAST+' 间"><g class="depth">'+contours(g.seed)+'</g><path class="act-line" d="M'+split+' 6V'+(H-6)+'M'+last+' 6V'+(H-6)+'"/>'
  +label(14,'上游 · 泄洪闸')+label(split+10,'下游 · 深潮池')+'<g class="ways">'+edges+'</g>'+nodes+'</svg>';
}
