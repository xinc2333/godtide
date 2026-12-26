// The three weapons as full illustrations, drawn with the same plates as the glyphs.
import {change,metal,paint} from './glyph-kit.js';
import {arc,circ,each,f,line,ngon,p,ring} from './glyph-parts.js';
const box=(x,y,w,h,t,o)=>p([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],t,o),flat=(x,y,w,h,t,o)=>f([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],t,o);
const bolt=(x,y,r=5)=>[p(ngon(x,y,r,6),'M',{w:3}),f(ngon(x,y,r*.42,6),'K')];
const seam=(d,w=2.2,t='K',o=.55)=>f(line(d,w),t,{o});
// Drawn lying flat with the hilt at the left, then raised.
function sword(){
 const wrap=each(9,k=>f([[40+k*13,-13],[47+k*13,-13],[41+k*13,13],[34+k*13,13]],k%2?'#0c1720':'#4a6071'));
 return [
  p('0 -17 20 -25 34 -17 34 18 22 26 0 17','L'),p('-8 -9 6 -9 6 10 -8 10','O'),...bolt(20,0,5),
  p('32 -14 160 -14 160 14 32 14','D'),wrap,p('150 -20 172 -24 172 24 150 20','O'),
  p('206 -10 238 -20 262 -64 472 -64 490 -53 596 -53 632 -52 616 -4 210 6|424 -46 470 -46 452 -20 406 -20|492 -40 552 -40 540 -20 478 -20','#1b2a36'),
  f('262 -64 472 -64 490 -53 596 -53 632 -52 630 -46 487 -46 469 -57 266 -57','#5d7686'),
  p('224 -36 384 -48 404 -33 388 -18 224 -8','O',{w:4}),...each(5,k=>f(k%2?[[250+k*25,-37-k*1.6],[272+k*25,-39-k*1.6],[261+k*25,-18]]:[[238+k*25,-15],[262+k*25,-17],[250+k*25,-36-k*1.6]],'#14212c')),
  p('206 4 240 -8 588 -8 618 -52 700 -64 662 32 622 66 230 66 206 48','#f4f7f7'),
  f('230 66 622 66 662 32 700 -64 684 -61.6 648 24 612 48 226 48 206 36 206 48','#a9bccb'),
  f('240 -8 588 -8 618 -52 634 -54.4 598 1 244 1','#ffffff'),
  seam('262 20 470 20 486 6 600 6',2.4),seam('520 48 536 30 618 30',2.4),seam('330 48 344 34 410 34',2.4),f('286 27 320 27 316 33 282 33','#8ea6b4'),flat(560,16,30,5,'O'),
  p('560 -64 592 -64 576 0 544 0','O'),f('569 -64 578 -64 562 0 553 0','#ffb48f'),
  p('176 -40 196 -92 222 -78 214 -46 214 -30 176 -30','O'),p('176 34 214 34 216 52 222 88 194 100 176 46','O'),
  p('166 -46 204 -54 214 -40 214 -14 224 0 214 16 214 44 202 58 166 48','L'),f('166 6 224 0 214 16 214 44 202 58 166 48','#9db1bf',{o:.75}),
  flat(172,-8,30,16,'#14212c'),flat(177,-3,20,6,'T'),...bolt(190,-34),...bolt(190,36),
  seam('206 -18 206 30',2)
 ];
}
// Seen from above and behind: u runs down the barrel, v across the limbs.
function crossbow(){
 const side=s=>[
  p([[116,12],[128,52],[104,176],[74,250],[46,256],[54,236],[72,166],[80,52],[82,12]].map(([u,v])=>[u,v*s]),'L'),
  f([[82,12],[80,52],[72,166],[54,236],[46,256],[58,253],[70,232],[86,166],[95,52],[96,12]].map(([u,v])=>[u,v*s]),'#8fa6b5'),
  f([[122,96],[116,126],[82,122],[86,92]].map(([u,v])=>[u,v*s]),'O'),f([[126,58],[124,70],[84,66],[84,54]].map(([u,v])=>[u,v*s]),'K',{o:.75}),
  f(line([[112,140],[100,190],[84,226]].map(([u,v])=>[u,v*s]),3),'K',{o:.5}),
  p([[124,10],[140,14],[140,44],[124,48],[70,44],[66,14]].map(([u,v])=>[u,v*s]),'#22333f'),p([[116,22],[130,24],[130,38],[116,40]].map(([u,v])=>[u,v*s]),'O',{w:4})];
 const wheel=s=>[p(circ(52,250*s,31),'#1b2a36'),p(ring(52,250*s,25,15),'O',{w:3}),...each(3,k=>f(line([[52,250*s],[52+20*Math.cos(k*2.1),250*s+20*Math.sin(k*2.1)]],5),'O')),p(circ(52,250*s,7),'L',{w:3})];
 const cord=s=>[f(line([[34,272*s],[-86,0]],4.6),'K'),f(line([[34,272*s],[-86,0]],1.8),'#b8c9d4')];
 const below=(list,x,y,t)=>change(list,([u,v])=>[u,v]).map(q=>({...q,t,drop:[x,y]}));
 const body=[
  p('-262 -30 -240 -34 -128 -18 -128 18 -240 34 -262 30','#22333f'),p('-276 -34 -252 -38 -252 38 -276 34','O'),f('-240 -24 -150 -11 -150 0 -240 0','L'),f('-240 5 -150 5 -150 11 -240 20','#5d7686'),flat(-216,-6,30,12,'O'),
  p('-134 -27 -26 -27 -26 27 -134 27','#1b2a36'),p('-124 -20 -64 -20 -52 -10 -52 10 -64 20 -124 20','L'),flat(-116,-6,42,12,'K'),flat(-110,-3,30,6,'O'),
  p('-34 -16 222 -16 222 16 -34 16','#22333f'),flat(-30,-5,250,10,'#081118'),flat(40,-15,170,4,'O'),flat(40,11,170,4,'O'),
  p('-30 -34 58 -34 70 -24 70 24 58 34 -30 34','L'),flat(-20,-22,74,44,'#14212c'),...each(4,k=>[flat(-16,-19+k*10,60,6,k%2?'#8ea6b4':'O'),f([[44,-19+k*10],[52,-16+k*10],[44,-13+k*10]],'L')]),
  p('78 -3 208 -3 208 3 78 3','L',{w:4}),p('204 -9 240 0 204 9','T',{w:4}),p('214 -24 234 -20 234 -10 214 -10','L'),p('214 10 234 10 234 20 214 24','L')
 ];
 return {under:below([body[0],body[5],body[9],body[13]],0,16,'#0f1b25'),limbs:[...side(-1),...side(1)],wheels:[...wheel(-1),...wheel(1)],cords:[...cord(-1),...cord(1)],body};
}
function launcher(){
 const turn=(q,a)=>change([q],([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]);
 const claws=each(8,k=>turn([
  p('-26 -132 q -26 -186 30 -226 q 15 -184 34 -142 14 -112 -6 -112','#f4f7f7'),f('30 -226 q 15 -184 34 -142 14 -112 6 -150 q 6 -186 30 -226','#9fb3c2'),f('-16 -138 q -14 -168 6 -188 q -6 -160 -3 -138','#ffffff'),p('-16 -126 6 -138 24 -126 8 -106','O',{w:4}),f(ngon(4,-124,5,6),'K')],k*Math.PI/4+.12));
 const segment=each(8,k=>turn([p(arc(0,0,150,106,-110,-70),'#22333f'),f(arc(0,0,146,140,-108,-72),'#5d7686'),f(arc(0,0,136,126,-107,-73),'O'),f(arc(0,0,118,112,-107,-73),'O'),p('-9 -152 9 -152 7 -104 -7 -104','#0f1b25',{w:3}),flat(-3,-140,6,10,'L')],k*Math.PI/4+.5));
 const rim=[p(ring(0,0,154,102,40),'#0f1b25')];
 const oval=(a,k,t)=>turn(change([p(ring(0,0,78,71,40),t,{w:4})],([x,y])=>[x,y*k]),a);
 return {rim,segment,claws,core:[...oval(.7,.34,'#22333f'),...oval(-.75,.34,'#8ea6b4'),...change([p(circ(0,0,24),'#14212c'),p(circ(0,0,17),'T',{w:3}),f(circ(-5,-6,6),'#fff',{o:.85})],q=>q)]};
}
const at=(map,list)=>change([list],map);
export function weaponShapes(index){
 if(index===0){const a=-24*Math.PI/180,c=Math.cos(a)*.95,s=Math.sin(a)*.95;return at(([x,y])=>[60+x*c-y*s,334+x*s+y*c],sword())}
 if(index===1){
  const map=([u,v])=>[372+u*.72+v*.98,214-u*.58+v*.2],b=crossbow(),lower=b.under.flatMap(q=>change([q],([u,v])=>{const z=map([u,v]);return [z[0]+q.drop[0],z[1]+q.drop[1]]}));
  const grip=[p('292 280 336 250 354 266 348 352 324 372 300 354','#1b2a36'),p('301 344 349 336 347 366 322 382 299 366','O'),f('314 276 328 266 324 338 312 342','#5d7686'),p('350 268 390 236 402 246 368 286 356 292','#22333f',{w:5})];
  return [grip,lower,at(([u,v])=>{const z=map([u,v]);return [z[0],z[1]+12]},b.limbs.filter(q=>!q.flat).map(q=>({...q,t:'#0f1b25'}))),at(map,b.limbs),at(map,b.cords),at(map,b.wheels),at(map,b.body)];
 }
 const b=launcher(),tilt=([x,y])=>[360+x*1.2+y*.1,196+y*.8-x*.1],low=q=>{const z=tilt(q);return [z[0]+3,z[1]+13]};
 return [at(low,b.rim),at(tilt,b.rim),at(tilt,b.segment),at(low,b.claws.filter(q=>!q.flat).map(q=>({...q,t:'#0f1b25'}))),at(tilt,b.claws),at(tilt,b.core)];
}
export const drawWeapon=index=>'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="600" viewBox="0 0 720 400" color="#f4f7f7"><defs>'+metal+'</defs>'+paint([weaponShapes(index)],{rich:true,edge:7,bevel:3.6})+'</svg>';
