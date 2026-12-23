import { Archive } from '../../../02-gameplay/05-Progression/src/records.js';

const {meta,upgrade,equip,cost,card,data,grant}=Archive;
const {cos,sin,atan2,hypot,abs,floor,min,max,round,PI}=Math,TAU=PI*2;
const gold='#ffcf73',cyan='#8df2ff',violet='#c3a1ff',red='#ff8429',mint='#7cffd7';
const zero=n=>Array(n).fill(0),R=r=>((r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0)/4294967296);
const pick=(r,a)=>a[floor(R(r)*a.length)],dist=(p,o)=>hypot(p.x-o.x,p.y-o.y),angle=(p,o)=>atan2(o.y-p.y,o.x-p.x);
const at=(o,a,l)=>({x:o.x+l*cos(a),y:o.y+l*sin(a)}),cl=(x,k)=>max(-k,min(k,x));
function bound(o){o.x=cl(o.x,760);o.y=cl(o.y,520);return o}
function move(o,a,l){o.x+=cos(a)*l;o.y+=sin(a)*l;bound(o)}
function event(r,type,o,props={},color=gold){r.events.push({type,x:o.x,y:o.y,color,...props})}
function say(r,text,o=r.p,c=gold){
 if(o.boss){o.castName=text;o.castTime=1.56;event(r,'chant',o,{kind:o.kind},c)}
}

export { meta, upgrade, equip, cost, card, data, grant, cos, sin, atan2, hypot, abs, floor, min, max, round, PI, TAU, gold, cyan, violet, red, mint, zero, R, pick, dist, angle, at, cl, bound, move, event, say };
