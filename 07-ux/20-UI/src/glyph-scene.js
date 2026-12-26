// The 800×400 card pictures, printed like a poster: flat ground, one motif per school, the emblem big with an ink line and one hard shadow.
// On the choice screen only a strip about 330 wide around the middle shows, so everything that matters sits between x 240 and 560.
import {T,arrow,line,moon,paint,random,star,withDetail} from './glyph-kit.js';
import {SCHOOL,rune,sun,weapon} from './glyph-art.js';
import {join,p,shard} from './glyph-parts.js';
import {relic} from './glyph-items.js';
const {sin,cos,abs,PI,min,max}=Math,n=v=>Math.round(v*10)/10;
const INK='#170d18',NIGHT='#21172a',DUSK='#3a2a45',PAPER='#f6ead0',SAND='#d3b994',RED='#e4231b',AMBER='#ffa63f';
// ground, motif, light, shadow: the inks of one print.
const PRINT={
 fire:['#6a1620','#a32718',AMBER,'#2c0a16'],ice:['#1b465c','#2d6f8a','#e4f3f0','#0d2735'],storm:['#2f215c','#493488','#cdbcff','#170f33'],
 blood:['#4a0f22','#a5151c','#e2b88d','#1f0713'],guard:['#96500f','#b56c1a','#ffdf9c','#3f1c0a'],stars:['#0c4046','#17696b',PAPER,'#052226'],
 dusk:[DUSK,NIGHT,PAPER,INK],tide:['#12525c','#1d7a7c','#f3dfb4','#062a30']
};
const poly=(q,c)=>'<path d="M'+q.map(v=>n(v[0])+' '+n(v[1])).join('L')+'Z" fill="'+c+'"/>';
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
const disc=(x,y,r,c)=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'" fill="'+c+'"/>';
const many=(k,draw)=>Array.from({length:k},(_,i)=>draw(i)).join('');
const round=(x,y,R,k,a=0)=>Array.from({length:k},(_,i)=>[x+R*sin(a+i*2*PI/k),y-R*cos(a+i*2*PI/k)]);
const rays=(x,y,k,a,c)=>many(k,i=>poly([[x,y],[x+620*sin(a+i*2*PI/k),y-620*cos(a+i*2*PI/k)],[x+620*sin(a+(i+.5)*2*PI/k),y-620*cos(a+(i+.5)*2*PI/k)]],c));
// Halftone: rows of dots that shrink away from the edge they start at.
const dots=(y,step,rows,c)=>many(rows,j=>many(41,i=>disc(i*20+j%2*10,y+j*step,9*(1-j/rows)+.8,c)));
const tongue=(x,y,w,h,l)=>'M'+n(x-w/2)+' '+y+'Q'+n(x-w*.62)+' '+n(y-h*.45)+' '+n(x+l*.4-w*.08)+' '+n(y-h*.68)+'Q'+n(x+l*.6)+' '+n(y-h*.86)+' '+n(x+l)+' '+n(y-h)+'Q'+n(x+l*.7+w*.24)+' '+n(y-h*.66)+' '+n(x+w*.36)+' '+n(y-h*.42)+'Q'+n(x+w*.62)+' '+n(y-h*.2)+' '+n(x+w/2)+' '+y+'Z';
// One line of curling crests.
const swell=(y,w,h,x)=>{let d='M'+n(x-w)+' 400V'+n(y);for(x-=w;x<800;x+=w)d+='C'+n(x+w*.3)+' '+n(y)+' '+n(x+w*.42)+' '+n(y-h)+' '+n(x+w*.74)+' '+n(y-h)+'C'+n(x+w*.66)+' '+n(y-h*.62)+' '+n(x+w*.72)+' '+n(y-h*.08)+' '+n(x+w)+' '+n(y);return d+'V400Z'};
const peaks=(r,y,h,w,c)=>{const q=[[-20,400]];for(let x=-20,i=0;x<840;x+=w*(.7+r()*.5),i++)q.push([x,i%2?y-h*(.6+r()*.5):y]);return poly([...q,[840,400]],c)};
const drips=(r,c)=>{let d='M0 0V24',x=0;while(x<800){const w=22+r()*20,l=30+r()*r()*120;d+='V'+n(l)+'A'+n(w/2)+' '+n(w/2)+' 0 0 0 '+n(x+w)+' '+n(l)+'V30A9 9 0 0 1 '+n(x+w+18)+' 30';x+=w+18}return path(d+'V0Z',c)};
const spark4=(x,y,R,c)=>poly(star(x,y,R,R*.34,4),c);
const floor=c=>'<path d="M0 334H800V400H0Z" fill="'+c+'"/>';
// What each school prints behind its emblem.
const ground={
 fire:([,b,c],r)=>disc(400,182,160,c)+many(9,i=>path(tongue(i*100+r()*30-15,404,130,120+r()*50+(i<3||i>5?90:0),(r()-.4)*50),b))+many(12,i=>path(tongue(i*72+r()*20,404,84,46+r()*34,(r()-.4)*26),'#d9401a')),
 ice:([,b,c,d],r)=>poly(round(400,186,186,6),b)+peaks(r,330,120,70,'#1f5870')+peaks(r,384,58,54,c),
 storm:([,b,,d],r)=>rays(400,184,9,r(),b)+path('M0 0H800V34'+many(10,i=>'A44 '+n(30+r()*16)+' 0 0 1 '+(720-i*80)+' '+n(24+r()*20))+'Z',d),
 blood:([,b,c],r)=>disc(400,186,160,c)+drips(r,b)+path('M0 400V372C180 336 300 390 430 364S690 344 800 376V400Z',b),
 guard:([,b,,d],r)=>rays(400,186,14,r()*.4,b)+disc(400,186,160,'#6b3110'),
 stars:([a,b,c],r)=>disc(400,186,330,'#0f5057')+disc(400,186,245,a)+disc(400,186,164,b)+many(18,i=>{const e=i*.35+r()*.3;const x=cos(e)*(215+r()*180);return abs(x)<185?'':spark4(400+x,186+sin(e)*(150+r()*60),6+r()*8,c)}),
 dusk:([,b])=>dots(-10,18,9,b)+dots(410,-18,7,b)+disc(400,182,162,RED)
};
// The small shape a school scatters, twice at most.
const crumb={
 fire:(x,y,c)=>poly(round(x,y,15,4),c),ice:(x,y,c)=>poly(star(x,y,18,7,6),c),storm:(x,y,c)=>poly([[x-4,y-22],[x+11,y-22],[x+3,y-5],[x+13,y-5],[x-10,y+24],[x-4,y+4],[x-14,y+4]],c),
 blood:(x,y,c)=>path('M'+x+' '+(y-22)+'C'+(x+4)+' '+(y-8)+' '+(x+14)+' '+(y-2)+' '+(x+14)+' '+(y+8)+'A14 14 0 0 1 '+(x-14)+' '+(y+8)+'C'+(x-14)+' '+(y-2)+' '+(x-4)+' '+(y-8)+' '+x+' '+(y-22)+'Z',c),
 guard:(x,y,c)=>poly(round(x,y,16,4),c),stars:(x,y,c)=>spark4(x,y,22,c)
};
const NAMES=['fire','ice','storm','blood','guard','stars'],PAIRS=[[0,2],[0,3],[1,4],[1,5],[2,4],[3,5]];
// Forged runes show the weapon at work, in the 64 box of the icons.
const forged=[
 ()=>[p(moon(25,34,24,180,.42),'M'),p(moon(38,30,30,180,.38),'A'),T(weapon[0](),-6,3,.9)],
 rune[1],rune[2],
 ()=>[...[-50,50,0].map(a=>T(p(arrow(32,34,32,1,8,20,15),'A'),0,0,1,a)),T(weapon[1](),0,14,.8)],
 ()=>[join(p(line('26 30 c 26 8 36 2 44 8',6,8),'A'),p('52 22 37 14 53 3','A')),p(star(52,33,14,5,4),'L'),T(weapon[1](),-9,16,.72,-16)],
 ()=>[T(sun('A','G'),0,-6,1.12),p(arrow(32,46,32,-4,9,23,17),'L',{s:1}),T(weapon[1]().slice(0,-1),0,20,.66)],
 ()=>[T(sun('M','L',9),-17,-17,.6),T(sun('A','H',9),17,17,.6),T(weapon[2](),0,0,.82)],
 ()=>[T(rune[7](),0,0,1.08),T(weapon[2]('K'),0,0,.6)],
 ()=>[p(moon(28,34,30,-40,.42),'A'),T(weapon[2](),12,-9,.66)]
];
const RANK=['#a894ad','#3f97ab',AMBER,RED];
// Each event: its print, and the colour of the light behind.
const EVENT={wreck:['tide'],altar:['blood'],wager:['dusk',AMBER],wisp:['tide',AMBER],ember:['fire'],swap:['dusk','#8a76cc'],siren:['tide','#9adcec'],monolith:['dusk',RED],spring:['tide'],pawn:['dusk',SAND]};
const reach=q=>{const a=q.flat(9).filter(v=>!v.flat).flatMap(v=>v.c[0]),x=a.map(v=>v[0]),y=a.map(v=>v[1]);return [min(...x),min(...y),max(...x),max(...y)]};
export function drawScene(id,draw){
 const [set,key]=id.split('-'),r=random(id),k=+key;
 const schools=set==='boon'?k>47?PAIRS[k-48]:[(k<24?k:k-24)>>2]:[],[kind,tone]=schools.length?[NAMES[schools[0]]]:set==='event'&&EVENT[key]||['dusk'];
 const accent=schools.length?SCHOOL[schools[0]]:key==='mask'||key==='ink'?SCHOOL[3]:SCHOOL[0],c=PRINT[kind];
 const print=name=>'<path d="M0 0H800V400H0Z" fill="'+PRINT[name][0]+'"/>'+ground[name](PRINT[name],r);
 let back='',front='',foot=0;
 if(set==='relic'){ // a museum piece: the disc behind it tells the rank
  const i=Object.keys(relic).indexOf(key);foot=308;
  back=print('dusk').replace(RED,RANK[i<10?0:i<21?1:i<26?2:3])+floor(NIGHT)+poly([[250,340],[550,340],[566,400],[234,400]],'#a98f6e')+poly([[236,316],[564,316],[564,342],[236,342]],PAPER);
 }else if(kind==='tide'){ // half sunk in the swell, a low moon behind
  back='<path d="M0 0H800V400H0Z" fill="'+c[0]+'"/>'+disc(400,170,150,tone||c[2])+path(swell(300,150,44,60),c[1]);front=path(swell(362,118,34,20),'#0a343a');
 }else if(tone){ // a lit doorway
  foot=322;back='<path d="M0 0H800V400H0Z" fill="'+DUSK+'"/>'+dots(-10,18,9,NIGHT)+path('M240 340V188A160 160 0 0 1 560 188V340Z',tone)+floor(NIGHT);
 }else back=print(kind);
 if(schools.length>1)back='<clipPath id="a"><path d="M0 0H428L372 400H0Z"/></clipPath><clipPath id="b"><path d="M428 0H800V400H372Z"/></clipPath><g clip-path="url(#a)">'+back+'</g><g clip-path="url(#b)">'+print(NAMES[schools[1]])+'</g>';
 schools.concat(schools).slice(0,2).forEach((v,i)=>{if(v===3&&!i)return;const [x,y]=[[[252,54],[548,318]],[[548,54],[252,318]]][schools.length>1?0:k%2][i];back+=crumb[NAMES[v]](x,y,PRINT[NAMES[v]][2])});
 const shapes=withDetail(16,()=>[(set==='rune'&&forged[k]||draw||(()=>p('32 6 58 32 32 58 6 32')))()]).flat(9),[x0,y0,x1,y1]=reach(shapes);
 const z=min(4.9,(foot?232:276)/(y1-y0),304/(x1-x0)),at=(x,y)=>'<g transform="translate('+n(x-(x0+x1)/2*z)+' '+n((foot?foot-y1*z:186-(y0+y1)/2*z)+y)+') scale('+n(z*100)/100+')">';
 const whole=shapes.filter(q=>!q.flat).map(q=>q.c.map(one=>'M'+one.map(v=>n(v[0])+' '+n(v[1])).join('L')+'Z').join('')).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">'+back+
  at(415,15)+'<path d="'+whole+'" fill="'+c[3]+'" stroke="'+c[3]+'" stroke-width="3.5" stroke-linejoin="round"/></g>'+
  at(400,0)+paint(shapes,{accent,edge:5})+'</g>'+front+'</svg>';
}
