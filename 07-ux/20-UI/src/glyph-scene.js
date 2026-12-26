// The 800×400 card pictures: a dark sluice hall, the school's element at work, and the emblem lit in the middle.
import {metal,paint,random,withDetail} from './glyph-kit.js';
import {SCHOOL} from './glyph-art.js';
import {relic} from './glyph-items.js';
import {weaponShapes} from './glyph-weapons.js';
const {sin,cos,PI,min,max,hypot}=Math,n=v=>Math.round(v*10)/10;
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const poly=(q,fill,o='',extra='')=>'<path d="M'+q.map(v=>n(v[0])+' '+n(v[1])).join('L')+'Z" fill="'+fill+'"'+(o?' opacity="'+o+'"':'')+extra+'/>';
const rect=(x,y,w,h,fill,o='')=>'<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" fill="'+fill+'"'+(o?' opacity="'+o+'"':'')+'/>';
const stroke=(d,c,w,o=1,extra='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" opacity="'+o+'"'+extra+'/>';
const way=q=>'M'+q.map(v=>n(v[0])+' '+n(v[1])).join('L');
const many=(k,draw)=>Array.from({length:k},(_,i)=>draw(i)).join('');
const FLOOR=316;

// Three halls. Each is flat shapes in two depths, with the edge that faces the light picked out.
const halls=[
 (c,r)=>{ // a wall of sluice gates, water falling from the open ones
  let s='';const off=r()*60-30;
  for(let i=-1;i<6;i++){
   const x=i*158+off,open=r()>.4;
   s+=rect(x+34,96,92,220,c.void)+(open?many(7,k=>rect(x+38+k*12.4,96+r()*30,3+r()*5,214,c.pale,.1+r()*.16)):rect(x+38,112+r()*40,84,170,c.far)+many(4,k=>rect(x+38,136+k*42,84,5,c.near)));
   s+=poly([[x-6,40],[x+34,40],[x+34,316],[x-14,316]],c.near)+rect(x+29,40,4,276,c.rim,.5)+rect(x-2,150,30,8,c.void,.6)+rect(x-4,230,34,8,c.void,.6);
  }
  return rect(0,0,800,96,c.far)+s+rect(0,60,800,38,c.near)+rect(0,94,800,4,c.rim,.45)+many(20,i=>rect(14+i*42,74,7,7,c.void,.8))+rect(0,18,800,10,c.void,.5);
 },
 (c,r)=>{ // pipes and valves
  let s=many(9,i=>rect(i*96+r()*30,0,26+r()*20,316,i%2?c.far:c.void,.8));
  for(const [x,w] of [[60+r()*40,64],[650+r()*40,78]]){
   s+=rect(x,0,w,316,c.near)+rect(x+w*.12,0,w*.12,316,c.rim,.3)+rect(x+w*.78,0,w*.22,316,c.void,.6);
   s+=[70,190,270].map(y=>rect(x-9,y,w+18,16,c.far)+rect(x-9,y,w+18,3,c.rim,.55)+many(4,k=>rect(x-3+k*(w/3.4),y+6,5,5,c.void))).join('');
  }
  s+=rect(0,86,800,40,c.near)+rect(0,92,800,6,c.rim,.32)+rect(0,116,800,10,c.void,.5)+many(6,i=>rect(80+i*140+r()*24,78,16,56,c.far));
  return s;
 },
 (c,r)=>{ // a gantry with lamps
  let s=many(7,i=>poly([[i*130-20,316],[i*130+4,60],[i*130+26,60],[i*130+34,316]],c.far));
  const y=54+r()*16;
  s+=rect(0,y,800,12,c.near)+rect(0,y+58,800,12,c.near)+rect(0,y+69,800,2.5,c.rim,.5);
  s+=many(12,i=>stroke(way([[i*72-10,y+64],[i*72+26,y+6],[i*72+62,y+64]]),c.near,8));
  for(const x of [120+r()*40,640+r()*40])s+=rect(x-2,y+70,4,34,c.near)+poly([[x-20,y+104],[x+20,y+104],[x+13,y+92],[x-13,y+92]],c.near)+rect(x-16,y+104,32,4,c.pale,.9)+poly([[x-16,y+108],[x+16,y+108],[x+92,316],[x-92,316]],c.pale,.07);
  return s+rect(0,246,800,8,c.near)+many(17,i=>rect(i*50+6,212,5,104,c.near))+rect(0,208,800,6,c.near)+rect(0,207,800,2,c.rim,.4);
 }
];
const tongue=(x,y,w,h,lean)=>'M'+n(x-w/2)+' '+y+'Q'+n(x-w*.62)+' '+n(y-h*.45)+' '+n(x+lean*.4-w*.08)+' '+n(y-h*.68)+'Q'+n(x+lean*.6)+' '+n(y-h*.86)+' '+n(x+lean)+' '+n(y-h)+'Q'+n(x+lean*.7+w*.24)+' '+n(y-h*.66)+' '+n(x+w*.36)+' '+n(y-h*.42)+'Q'+n(x+w*.62)+' '+n(y-h*.2)+' '+n(x+w/2)+' '+y+'Z';
export function jag(r,a,b,rough=.2){
 let q=[a,b];
 for(let k=0;k<4;k++)q=q.flatMap((v,i)=>{const z=q[i+1];if(!z)return [v];const l=hypot(z[0]-v[0],z[1]-v[1])*rough*(r()*2-1);return [v,[(v[0]+z[0])/2-(z[1]-v[1])/hypot(z[0]-v[0],z[1]-v[1])*l,(v[1]+z[1])/2+(z[0]-v[0])/hypot(z[0]-v[0],z[1]-v[1])*l]]});
 return q;
}
const lightning=(r,a,b,c,w=4,branch=2)=>{
 const q=jag(r,a,b),d=way(q);
 let s=stroke(d,c,w*5,.16)+stroke(d,c,w*2.2,.5)+stroke(d,'#fff',w*.8,.95);
 for(let k=0;k<branch;k++){const v=q[3+(r()*(q.length-6)|0)],e=[v[0]+(r()-.5)*150,v[1]+40+r()*70],t=way(jag(r,v,e,.26));s+=stroke(t,c,w*1.6,.4)+stroke(t,'#fff',w*.4,.8)}
 return s;
};
const spike=(x,y,l,w,a,c,dark,o=1)=>{
 const u=sin(a),v=-cos(a),at=(k,h)=>[x+u*l*k-v*w*h,y+v*l*k+u*w*h];
 return poly([at(0,-.4),at(.8,-.5),at(1,0),at(.8,.5),at(0,.4)],dark,o)+poly([at(0,.05),at(.8,.02),at(1,0),at(.8,.5),at(0,.4)],c,o)+poly([at(.1,.3),at(.8,.42),at(.8,.5),at(.1,.38)],'#fff',o*.6);
};
const embers=(r,c,k=26)=>many(k,()=>{const y=20+r()*300,x=r()*800,z=(x>270&&x<530?1.2:1.8)+r()*r()*(x>270&&x<530?1.6:7);return poly([[x,y-z*1.5],[x+z,y],[x,y+z*1.5],[x-z,y]],r()>.4?c:'#fff',.35+r()*.6)});
// back is drawn behind the emblem, front over the floor.
const fx=[
 {back:(c,r)=>[[.5,mix(c.deep,'#a02410',.7),1.25],[.7,'#e04a14',1],[.85,c.main,.72]].map(([o,t,k],row)=>'<g fill="'+t+'" opacity="'+o+'">'+many(9,i=>'<path d="'+tongue(i*98+r()*40-10,FLOOR+12,120*k,(110+r()*130+(i<2||i>6?70:0))*k,(r()-.3)*60)+'"/>')+'</g>').join(''),
  front:(c,r)=>[176,226,274,526,580,634].map((x,i)=>'<path d="'+tongue(x,FLOOR+22,52,50+r()*52,(r()-.5)*24)+'" fill="'+(i%2?c.main:mix(c.main,'#ffd36b',.55))+'"/>').join('')+embers(r,c.main,34)},
 {back:(c,r)=>many(15,i=>{const side=i%2?1:-1,x=400+side*(130+i*17+r()*40);return spike(x,FLOOR+20+r()*10,110+r()*150,34+r()*28,side*(.12+r()*.55),mix(c.main,'#ffffff',.25+r()*.2),mix(c.main,'#0b3550',.55+r()*.2),.92)}),
  front:(c,r)=>many(9,i=>spike([10,66,122,214,262,540,596,690,752][i],FLOOR+(i>2&&i<7?26:72),(i>2&&i<7?70:54)+r()*50,24+r()*14,[-.5,-.3,-.1,-.42,-.2,.22,.44,.1,.4][i],mix(c.main,'#ffffff',.5),mix(c.main,'#0b3550',.4)))+many(26,()=>rect(r()*800,r()*300,2+r()*3,2+r()*3,'#fff',.3+r()*.5))},
 {back:(c,r)=>[96,704].map(x=>rect(x-34,120,68,200,c.near)+many(8,i=>poly([[x-46-i*2,134+i*23],[x+46+i*2,134+i*23],[x+42+i*2,146+i*23],[x-42-i*2,146+i*23]],mix(c.near,c.main,.22))+rect(x-46-i*2,134+i*23,92+i*4,2.5,c.main,.7))+'<ellipse cx="'+x+'" cy="112" rx="58" ry="20" fill="'+mix(c.near,'#8ea6b4',.45)+'"/><ellipse cx="'+x+'" cy="106" rx="50" ry="11" fill="'+c.pale+'" opacity=".5"/>').join('')+lightning(r,[110,104],[330,150],c.main,4)+lightning(r,[690,104],[470,140],c.main,4)+lightning(r,[120,110],[690,100],c.main,3,3)+lightning(r,[400,-10],[380,90],c.main,5,3),
  front:(c,r)=>lightning(r,[60,FLOOR+30],[330,FLOOR+44],c.main,2,1)+lightning(r,[470,FLOOR+46],[750,FLOOR+26],c.main,2,1)+embers(r,c.main,12)},
 {back:(c,r)=>'<circle cx="400" cy="170" r="164" fill="'+mix(c.main,'#30040e',.62)+'"/><circle cx="400" cy="170" r="164" fill="none" stroke="'+c.main+'" stroke-width="3" opacity=".6"/>'+many(10,i=>{
   const side=i%2?1:-1,y=20+i*32+r()*20,a=[400-side*420,y],b=[400-side*(210+r()*50),y+(r()-.5)*120],e=[400-side*110,170+(y-170)*.4],w=10+r()*16,d='M'+a.map(n).join(' ')+'Q'+b.map(n).join(' ')+' '+e.map(n).join(' ');
   return stroke(d,'#2a0610',w+9)+stroke(d,mix(c.main,'#40060f',.45),w)+stroke(d,mix(c.main,'#ffffff',.3),w*.22,.8,' transform="translate(0 '+n(-w*.22)+')"')}),
  front:(c,r)=>'<ellipse cx="400" cy="'+(FLOOR+20)+'" rx="230" ry="19" fill="'+mix(c.main,'#2a0309',.5)+'" opacity=".72"/>'+hoop(400,FLOOR+20,230,19,c.main,2,.7)+hoop(400,FLOOR+20,150,11,c.pale,1.4,.4)+many(9,()=>{const x=30+r()*740,h=30+r()*90;return rect(x,0,3+r()*3,h,c.main,.85)+'<ellipse cx="'+n(x+2.5)+'" cy="'+n(h+4)+'" rx="6" ry="9" fill="'+c.main+'"/>'})+embers(r,c.main,10)},
 {back:(c,r)=>many(12,i=>{const a=i*PI/6+.1;return poly([[400,176],[400+cos(a)*520,176+sin(a)*520],[400+cos(a+.16)*520,176+sin(a+.16)*520]],c.main,.13)})+many(3,k=>many(18,i=>{const a=i*PI/9+k*.17,R=172+k*52,x=400+cos(a)*R*1.16,y=180+sin(a)*R*.94,z=27;return poly(Array.from({length:6},(_,j)=>[x+cos(j*PI/3)*z,y+sin(j*PI/3)*z]),mix(c.near,c.main,.34-k*.09),.9,' stroke="'+c.main+'" stroke-width="2" stroke-opacity="'+(.75-k*.2)+'"')})),
  front:(c,r)=>[[84,300],[716,300]].map(([x,y],i)=>[62,88].map((z,k)=>poly(Array.from({length:6},(_,j)=>[x+cos(j*PI/3)*z,y+sin(j*PI/3)*z]),k?'none':mix(c.near,c.main,.3),k?.5:.92,' stroke="'+c.main+'" stroke-width="'+(4-k*2)+'"')).join('')).join('')+embers(r,c.main,16)},
 {back:(c,r)=>many(60,()=>rect(r()*800,r()*290,1.5+r()*2.5,1.5+r()*2.5,'#fff',.25+r()*.7))+'<circle cx="720" cy="40" r="120" fill="'+mix(c.near,c.main,.3)+'"/><circle cx="694" cy="22" r="120" fill="'+c.void+'" opacity=".55"/>'+[[250,74,-16],[318,108,-16],[392,146,-16]].map(([a,b,t],i)=>'<g transform="rotate('+t+' 400 178)"><ellipse cx="400" cy="178" rx="'+a+'" ry="'+b+'" fill="none" stroke="'+c.main+'" stroke-width="'+(4-i)+'" opacity="'+(.85-i*.2)+'"/>'+many(2,k=>{const e=r()*6.28;return star4(400+cos(e)*a,178+sin(e)*b,15-i*3,k?c.pale:c.main)})+'</g>').join('')+stroke(way([[70,60],[140,120],[110,200],[210,250]]),c.pale,1.6,.5)+[[70,60],[140,120],[110,200],[210,250]].map(v=>star4(v[0],v[1],9,c.pale)).join(''),
  front:(c,r)=>'<g transform="rotate(-16 400 178)"><path d="M150 178A250 74 0 0 0 650 178" fill="none" stroke="'+c.main+'" stroke-width="15" opacity=".22"/><path d="M150 178A250 74 0 0 0 650 178" fill="none" stroke="'+c.pale+'" stroke-width="4"/></g>'+many(6,i=>star4(i%2?560+r()*220:20+r()*220,30+r()*260,5+r()*7,'#fff'))}
];
function star4(x,y,R,c){return poly(Array.from({length:8},(_,k)=>{const q=k%2?R*.3:R,a=k*PI/4;return [x+q*sin(a),y-q*cos(a)]}),c)}
// Swell with sharp crests, for the scenes on open water.
const swell=(r,y,h,k)=>{let d='M-60 '+(FLOOR+40)+'V'+n(y),x=-60;while(x<860){const w=k*(.8+r()*.5),z=h*(.6+r()*.7);d+='Q'+n(x+w*.42)+' '+n(y-z*.1)+' '+n(x+w*.62)+' '+n(y-z)+'Q'+n(x+w*.6)+' '+n(y-z*.35)+' '+n(x+w)+' '+n(y);x+=w}return d+'V'+(FLOOR+40)+'Z'};
const tide={back:(c,r)=>[[.8,'#0d3a48',.12,190,120],[.9,'#0f4a58',.3,150,78],[1,'#0c5663',.5,120,44]].map(([o,t,k,w,up])=>{const y=FLOOR+6-up*.55,h=up*.9+22,seed=r(),again=()=>{let i=0;const q=[seed,.3,.7,.5,.9,.15,.6];return ()=>q[i++%7]};const d=swell(again(),y,h,w);return '<path d="'+d+'" fill="'+mix(t,c.main,k*.5)+'" opacity="'+o+'"/><path d="'+d+'" fill="none" stroke="'+c.pale+'" stroke-width="2.4" opacity="'+(.3+k*.6)+'"/>'}).join(''),
 front:(c,r)=>'<path d="'+swell(r,FLOOR+40,26,96)+'" fill="'+mix('#0b4552',c.main,.3)+'" transform="translate(0 6)"/><path d="'+swell(r,FLOOR+62,18,130)+'" fill="none" stroke="'+c.pale+'" stroke-width="2" opacity=".5"/>'+embers(r,c.main,14)};
const calm={back:(c,r)=>poly([[330,0],[470,0],[620,FLOOR],[180,FLOOR]],c.pale,.1)+poly([[366,0],[434,0],[520,FLOOR],[280,FLOOR]],c.pale,.12),
 front:(c,r)=>embers(r,c.main,12)};
const ripples=(c,r,k=22)=>many(k,i=>{const y=FLOOR+8+i*(78/k),x=r()*720,w=40+r()*r()*260;return rect(x,y,w,1.4+i*.09,r()>.3?c.main:c.pale,.12+r()*.34)});
const hoop=(x,y,rx,ry,c,w,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" opacity="'+o+'"/>';
const glowHoop=(x,y,rx,ry,c,w)=>hoop(x,y,rx,ry,c,w*4,.16)+hoop(x,y,rx,ry,c,w*1.7,.55)+hoop(x,y,rx,ry,'#fff2e2',w*.55,.95);
const beam=(a,b,c,w)=>stroke(way([a,b]),c,w*4.4,.18)+stroke(way([a,b]),c,w*1.9,.7)+stroke(way([a,b]),'#fff',w*.7);
// A thin crescent of cut water, seen at a slant.
const crescent=(x,y,R,c,o)=>{
 const a=80*PI/180,d=R*.55,q=hypot(R*cos(a)+d,R*sin(a)),b=Math.atan2(R*sin(a),R*cos(a)+d);
 return poly([...Array.from({length:21},(_,k)=>{const e=-a+k*a/10;return [x+cos(e)*R*.66,y+sin(e)*R]}),...Array.from({length:21},(_,k)=>{const e=b-k*b/10;return [x+(cos(e)*q-d)*.66,y+sin(e)*q]})],c,o);
};
const swirl=(x,y,R,c,turns,w,phase,sy=.7)=>stroke(way(Array.from({length:40},(_,k)=>{const t=k/39,a=phase+t*turns*PI*2,q=R*(1-t*.86);return [x+cos(a)*q,y+sin(a)*q*sy]})),c,w,.75,' stroke-linecap="round"');
// Forged runes show the weapon at work: which weapon, how it lies, what is behind and in front of it.
const HOT='#ff7a35';
const forged=[
 [0,'translate(96 -4) scale(.78)',c=>crescent(350,176,116,'#8c2b0b',.95)+crescent(470,170,134,'#dd4a1c',.95)+crescent(604,162,150,HOT)+crescent(616,162,138,'#ffe0bf',.8),(c,r)=>embers(r,HOT,26)],
 [0,'translate(400 160) scale(.55) rotate(119) translate(-336 -184)',c=>poly([[60,330],[170,292],[330,318],[250,392],[80,392]],c.near)+poly([[740,330],[620,284],[470,318],[560,392],[720,392]],c.near)+poly([[170,292],[330,318],[320,326],[168,302]],c.rim,.7)+poly([[620,284],[470,318],[480,326],[622,295]],c.rim,.7),(c,r)=>[[[400,350],[90,372]],[[400,350],[720,366]],[[400,350],[270,398]],[[400,350],[560,398]]].map(([a,b])=>{const d=way(jag(r,a,b,.12));return stroke(d,HOT,16,.25)+stroke(d,HOT,6,.95)+stroke(d,'#fff0d8',2)}).join('')+embers(r,HOT,24)],
 [0,'translate(120 34) scale(.76)',c=>glowHoop(400,236,330,92,HOT,8)+hoop(400,236,284,74,'#74d8ff',3,.5),(c,r)=>stroke('M76 252A330 92 0 0 0 724 252',HOT,26,.2)+stroke('M76 252A330 92 0 0 0 724 252',HOT,9,.95)+stroke('M90 262A322 86 0 0 0 710 262','#fff0d8',2.6,.95)+embers(r,HOT,18)],
 [1,'translate(16 40) scale(.62)',c=>'',(c,r)=>beam([384,122],[520,150],HOT,5)+poly([[520,64],[596,150],[520,250],[452,150]],'#bfe6f7')+poly([[520,64],[596,150],[520,150]],'#ffffff',.7)+poly([[520,150],[596,150],[520,250]],'#5fa3c4')+poly([[520,150],[452,150],[520,250]],'#8cc7e2')+beam([584,142],[800,40],HOT,4)+beam([590,150],[800,152],HOT,4)+beam([582,164],[800,272],HOT,4)+embers(r,HOT,16)],
 [1,'translate(-4 74) scale(.64)',c=>'',(c,r)=>glowHoop(664,120,58,62,HOT,5)+hoop(664,120,30,32,HOT,4)+star4(664,120,24,'#fff')+['M372 146Q470 10 612 96','M388 164Q500 110 600 122','M396 186Q520 240 618 150'].map(d=>stroke(d,HOT,14,.2)+stroke(d,HOT,5,.95)+stroke(d,'#fff0d8',1.6)).join('')+[[612,96,.6],[600,122,.15],[618,150,-.7]].map(([x,y,a])=>poly([[x+18*cos(a),y+18*sin(a)],[x-8*cos(a)-9*sin(a),y-8*sin(a)+9*cos(a)],[x-8*cos(a)+9*sin(a),y-8*sin(a)-9*cos(a)]],'#fff')).join('')+embers(r,HOT,12)],
 [1,'translate(-30 78) scale(.7)',c=>many(4,i=>poly([[520+i*66,30+i*6],[552+i*66,18+i*6],[552+i*66,214-i*8],[520+i*66,226-i*8]],c.near)+poly([[552+i*66,18+i*6],[560+i*66,22+i*6],[560+i*66,212-i*8],[552+i*66,214-i*8]],c.rim,.9)),(c,r)=>beam([396,142],[800,46],HOT,9)+many(4,i=>glowHoop(538+i*66,109-i*15.8,9,24,HOT,3))+embers(r,HOT,20)],
 [2,'translate(140 -14) scale(.72)',c=>glowHoop(400,322,300,58,HOT,7)+glowHoop(400,322,196,36,HOT,6)+poly([[330,330],[470,330],[520,40],[280,40]],HOT,.14),(c,r)=>glowHoop(400,322,96,16,'#ffc15a',5)+embers(r,HOT,26)],
 [2,'translate(140 32) scale(.72)',c=>many(6,i=>swirl(400,180,330,i%2?'#57ead2':'#1d7f86',.62,i%2?9:20,i*PI/3)),(c,r)=>'<circle cx="400" cy="176" r="46" fill="#04080d"/>'+hoop(400,176,48,48,'#57ead2',5)+hoop(400,176,60,60,'#fff',1.6,.6)+many(16,i=>{const a=i*PI/8+r()*.3,R=170+r()*130;return poly([[400+cos(a)*R,180+sin(a)*R*.7],[400+cos(a+.05)*(R+22),180+sin(a+.05)*(R+22)*.7],[400+cos(a+.09)*R,180+sin(a+.09)*R*.7]],'#c8fff4',.8)})],
 [2,'translate(300 6) scale(.64)',c=>'<g transform="translate(560 0) scale(-1 1)">'+crescent(300,172,142,'#a83a10',.95)+crescent(270,172,134,HOT)+crescent(262,172,122,'#ffe0bf',.8)+'</g>',(c,r)=>glowHoop(238,326,190,34,HOT,6)+glowHoop(238,326,110,18,'#ffc15a',4)+embers(r,HOT,20)]
];
const RANK=['#9db9c8','#57bfff','#ffbe45','#ff4660'];
const EVENT={wreck:['#4fcfe0',0,tide],altar:['#ff4f70',2,fx[3]],wager:['#ffbe45',1,calm],wisp:['#ffb054',0,tide],ember:['#ff7b38',2,fx[0]],swap:['#b79bff',1,calm],siren:['#74d8ff',0,tide],monolith:['#ff8a4a',2,calm],spring:['#4fe6cf',0,tide],pawn:['#e0b060',1,calm]};
const reach=q=>{const a=q.flat(9).filter(v=>!v.flat).flatMap(v=>v.c[0]),x=a.map(v=>v[0]),y=a.map(v=>v[1]);return [min(...x),min(...y),max(...x),max(...y)]};
export function drawScene(id,draw){
 const [set,key]=id.split('-'),r=random(id);
 let main='#9db9c8',hall=0,play=calm,second=null,forge=null,shapes=draw?withDetail(11,()=>[draw()]):[];
 if(set==='boon'){
  const k=+key,pair=[[0,2],[0,3],[1,4],[1,5],[2,4],[3,5]][k-48],s=pair?pair[0]:k<24?k>>2:(k-24)>>2;
  main=SCHOOL[s];hall=[2,0,1,2,1,0][s];play=fx[s];if(pair)second=[SCHOOL[pair[1]],fx[pair[1]]];if(k%2)hall=(hall+1)%3;
 }else if(set==='rune'){forge=forged[+key];main='#ff7a35';hall=+key%3;play=null}
 else if(set==='relic'){const i=Object.keys(relic).indexOf(key);main=RANK[i<10?0:i<21?1:i<26?2:3];hall=i%3}
 else if(set==='event'){const e=EVENT[key];if(e)[main,hall,play]=e}
 const c={main,deep:mix(main,'#050d14',.82),near:mix('#0c1a24',main,.05),far:mix('#122a37',main,.06),void:'#050d14',rim:mix('#5d8799',main,.42),pale:mix(main,'#ffffff',.6)};
 const defs='<defs>'+metal+
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+mix('#07121a',main,.03)+'"/><stop offset=".8" stop-color="'+mix('#12394a',main,.16)+'"/><stop offset="1" stop-color="#07111a"/></linearGradient>'+
  '<radialGradient id="glow"><stop offset="0" stop-color="'+c.pale+'" stop-opacity=".75"/><stop offset=".3" stop-color="'+main+'" stop-opacity=".45"/><stop offset="1" stop-color="'+main+'" stop-opacity="0"/></radialGradient>'+
  '<linearGradient id="deck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+mix('#0b1a24',main,.24)+'"/><stop offset="1" stop-color="#040a10"/></linearGradient>'+
  '<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>'+
  '<radialGradient id="edge" cx=".5" cy=".46" r=".72"><stop offset=".5" stop-color="#03080d" stop-opacity="0"/><stop offset="1" stop-color="#03080d" stop-opacity=".85"/></radialGradient>'+
  '<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter><mask id="wet"><rect width="800" height="400" fill="url(#fade)"/></mask></defs>';
 let art,light;
 if(forge){
  const solid=paint([weaponShapes(forge[0])],{rich:true,edge:8,bevel:3.6});
  art='<g transform="'+forge[1]+'">'+solid+'</g>';light='';
 }else{
  const [x0,y0,x1,y1]=reach(shapes),k=min(4.75,292/(y1-y0),330/(x1-x0)),dx=400-(x0+x1)/2*k,dy=FLOOR+8-y1*k-(set==='boon'?6:0);
  const place='translate('+n(dx)+' '+n(dy)+') scale('+n(k*10)/10+')',flat=shapes.flat(9).filter(q=>!q.flat).map(q=>way(q.c[0])+'Z').join('');
  light='<g transform="'+place+'" filter="url(#soft)" opacity=".85"><path d="'+flat+'" fill="'+main+'" stroke="'+main+'" stroke-width="5"/></g><g transform="'+place+' translate(-.55 -.7)"><path d="'+flat+'" fill="none" stroke="'+c.pale+'" stroke-width="3.6" stroke-linejoin="miter" stroke-miterlimit="2.4" opacity=".7"/></g>';
  art='<g transform="'+place+'">'+paint(shapes,{accent:main===RANK[0]||set==='event'||set==='relic'?(key==='mask'||key==='ink'?'#ff4660':'#ff5b25'):main,rich:true,edge:3.2,bevel:1.25})+'</g>';
 }
 const half=(p2,part)=>p2?'<g clip-path="inset(0 0 0 400px)">'+[p2[1][part](Object.assign({},c,{main:p2[0],pale:mix(p2[0],'#ffffff',.6)}),r)].flat().join('')+'</g>':'';
 const own=part=>play?(second?'<g clip-path="inset(0 400px 0 0)">':'')+[play[part](c,r)].flat().join('')+(second?'</g>'+half(second,part):''):'';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400" color="'+mix('#f6f9f8',main,.13)+'">'+defs+
  '<rect width="800" height="400" fill="url(#sky)"/>'+halls[hall](c,r)+'<ellipse cx="400" cy="180" rx="400" ry="230" fill="url(#glow)" opacity=".6"/>'+own('back')+(forge?forge[2](c):'')+
  '<rect y="'+FLOOR+'" width="800" height="'+(400-FLOOR)+'" fill="url(#deck)"/>'+ripples(c,r)+'<ellipse cx="400" cy="'+(FLOOR+20)+'" rx="260" ry="34" fill="url(#glow)" opacity=".7"/>'+
  '<g mask="url(#wet)"><g transform="translate(0 '+(FLOOR*2+18)+') scale(1 -1)">'+(forge?'':art)+'</g></g>'+light+art+(forge?forge[3](c,r):own('front'))+
  '<rect width="800" height="400" fill="url(#edge)"/></svg>';
}
