// Things that appear in more than one drawing, each in a 64 box and moved with T().
import {arc,both,chev,circ,each,f,flip,join,line,moon,ngon,oval,p,ring,shard,star,T} from './glyph-kit.js';
export const flame=(t='A',core='H')=>[
 p('34 4 q 37 15 46 23 q 55 32 53 43 q 50 59 32 60 q 13 59 11 43 q 10 33 18 25 q 20 33 25 34 q 22 17 34 4',t,{s:[36,4,34,60]}),
 f('33 28 q 37 35 42 40 q 45 53 32 55 q 20 53 22 41 q 24 39 27 40 q 28 33 33 28',core)];
export const ember=(x,y,s=4,t='A')=>p(ngon(x,y,s,4),t,{w:4.5});
export const drop=(t='A')=>[p('32 5 q 51 29 51 41 q 50 59 32 60 q 14 59 13 41 q 13 29 32 5',t,{s:[34,5,38,60]}),f('22 39 q 21 50 30 53 q 24 47 26 38','#fff',{o:.75})];
export const heart=(t='A')=>p('32 60 5 33 q 1 18 12 9 q 25 3 32 17 q 39 3 52 9 q 63 18 59 33',t,{s:1});
export const shield=(t='L',o)=>p('32 4 56 12 55 34 q 50 50 32 60 q 14 50 9 34 8 12',t,{s:1,...o});
export const bolt=(t='A',o)=>p('39 3 13 36 28 36 21 61 51 26 35 26 46 3',t,{s:[42,3,24,61],...o});
export const skull=(t='L',eye='K')=>[p('11 25 20 8 44 8 53 25 50 39 43 43 43 55 21 55 21 43 14 39',t,{s:[36,8,34,55]}),
 f('18 26 29 30 27 39 18 36',eye),f('46 26 35 30 37 39 46 36',eye),f('32 38 35 44 29 44','K'),f('26 48 28.5 48 28.5 55 26 55','K'),f('35.5 48 38 48 38 55 35.5 55','K')];
export const crown=(t='L',gem='A')=>[p('6 17 20 29 32 8 44 29 58 17 51 49 13 49',t,{s:1}),p('12 47 52 47 50 57 14 57','D'),f('32 24 38 34 32 44 26 34',gem,{b:1})];
export const wave=(t='L')=>p('4 53 q 6 22 30 11 q 50 5 59 22 q 51 17 45 22 q 51 27 48 34 q 41 27 35 32 q 31 42 45 46 60 47 60 57 4 57',t,{s:[30,8,44,60]});
export const crystal=(t='A')=>[shard(18,58,30,13,-20,t),shard(46,58,34,13,19,t),shard(32,60,54,18,0,'L')];
export const core=(t='A')=>[p(ngon(32,32,26,6),'D'),p('32 12 48 24 48 40 32 52 16 40 16 24',t,{s:1}),f('32 12 40 27 32 32 24 27','H',{o:.85}),f('24 27 32 32 32 52 16 40','#fff',{o:.25})];
export const flake=(t='L',w=6)=>join(each(6,k=>T([p(line('32 32 32 3',w),t),p(line('21 7 32 19 43 7',w*.9),t)],0,0,1,k*60)),p(ngon(32,32,w*1.5,6,0),t));
export const eye=(iris='A')=>[p('3 32 q 18 12 32 12 q 46 12 61 32 q 46 52 32 52 q 18 52 3 32','L',{s:[3,34,61,34]}),p(circ(32,32,13),iris,{w:5}),f(circ(32,32,6),'K'),f(ngon(28,27,3.2,4),'#fff')];
export const sword=(edge='L',spine='D',mark='A')=>[p('23 13 31 5 31 43 23 43',spine),p('30 6 42 1 42 43 30 43',edge,{s:[36,0,36,43]}),f('24 15 30 9 30 13 24 19',mark),
 p('16 41 48 41 45 48 19 48','L'),p('28 47 36 47 36 58 28 58','D'),p('27 56 37 56 37 62 27 62',mark)];
export const blade=(t='L',grip='D',mark='A')=>[p('32 1 40 13 38.5 44 25.5 44 24 13',t,{s:[32,0,32,44]}),p('29 46 35 46 35 60 29 60',grip,{w:5}),p('17 41 47 41 43 48 21 48',mark,{w:5}),p('28 57 36 57 32 63',mark,{w:4})];
export const edge=(t='L',o)=>p('32 1 40 13 38 60 32 56 26 60 24 13',t,{s:[32,0,32,60],...o});
export const bow=(mark='A',body='L')=>[p('27 14 37 14 37 42 43 61 21 61 27 42','D',{s:1}),...both(p('28 11 28 22 17 26 9 40 3 40 5 26 15 14',body,{s:[28,24,4,24]}),f('5 33 10.6 34 8 40 3.4 40',mark)),
 p(line('5 39 32 49 59 39',2.2),'L',{w:4.5}),p('32 0 39 12 34.6 12 34.6 47 29.4 47 29.4 12 25 12',mark,{w:5}),f('25.6 53 38.4 53 40 58 24 58','M')];
export const halo=(mark='A',t='L',gem='T')=>[each(8,k=>T(p('27 15 35 0 40 14 34 20',t,{s:[34,0,32,20],w:6}),0,0,1,k*45)),p(ring(32,32,20,12),'D'),f(ring(32,32,17.4,15.6),mark),p(circ(32,32,5),gem,{w:5})];
export const bottle=(juice='A',glass='L')=>[p('24 9 40 9 40 21 51 34 51 55 46 60 18 60 13 55 13 34 24 21',glass,{s:[34,9,34,60]}),f('17 40 47 40 47 54 44 57 20 57 17 54',juice,{b:1.4}),p('22 3 42 3 42 11 22 11','D')];
export const boot=(sole='A')=>[p('21 5 41 5 41 31 58 42 58 52 14 52 17 33','L',{s:[35,5,30,60]}),p('13 50 59 50 57 59 13 59',sole),f('21 11 41 11 41 17 20.4 17','D'),f('37 32 42 33 38 40 34 37','D')];
export const plate=(t='L')=>[p('10 8 23 5 32 13 41 5 54 8 60 24 50 31 50 47 32 60 14 47 14 31 4 24',t,{s:1}),f('23 5 32 13 41 5 38 19 26 19','D')];
export const chalice=(t='L',wine='A')=>[p('11 7 53 7 50 27 q 45 39 36 41 36 50 48 54 48 60 16 60 16 54 28 50 28 41 q 19 39 14 27',t,{s:1}),f('15.5 11 48.5 11 47.4 19 16.6 19',wine,{b:1})];
export const planet=(t='A')=>[p(circ(32,32,15),t,{s:[24,18,46,44]}),f(arc(32,32,11.5,9,190,290),'#fff',{o:.6})];
export const orbit=(R=28,r=10,a=-22,t='L')=>T(p(oval(32,32,R,r,3.2),t,{w:5}),0,0,1,a);
export const bell=(t='L',clap='A')=>[p(circ(32,56,5.4),clap),p('28 4 36 4 36 11 q 49 15 49 34 q 49 42 56 48 56 53 8 53 8 48 q 15 42 15 34 q 15 15 28 11',t,{s:[36,4,38,53]}),f('10.6 45 53.4 45 56 48.4 56 49 8 49 8 48.4','D')];
export const seal=(...art)=>[p(ngon(32,32,30,8,-67.5),'D'),f([ngon(32,32,25.5,8,-67.5),ngon(32,32,23.6,8,-67.5)],'A'),T(art,0,0,.64)];
export const medal=(...art)=>[p('10 36 24 40 19 62 13 56 5 59','A'),p('54 36 40 40 45 62 51 56 59 59','A'),p(ngon(32,28,27,6),'L',{s:1}),p(ngon(32,28,20.5,6),'D',{w:3}),T(art,0,-4,.5)];
export const coin=(mark,t='G')=>[p(circ(32,32,27),t,{s:[14,50,50,14]}),f(ring(32,32,22,19.5),'K',{o:.45}),mark];
export {arc,both,chev,circ,each,f,flip,join,line,moon,ngon,oval,p,ring,shard,star,T};
export function cog(x,y,R,r,n=8){return Array.from({length:n},(_,k)=>[[-.32,r],[-.2,R],[.2,R],[.32,r]].map(([u,q])=>{const e=(k+u)*Math.PI*2/n-Math.PI/2;return [x+q*Math.cos(e),y+q*Math.sin(e)]})).flat()}
// A turning arrow from angle a to b, clockwise.
export function spin(x,y,R,r,a,b,head=26){
 const at=(q,e)=>[x+q*Math.cos(e*Math.PI/180),y+q*Math.sin(e*Math.PI/180)],band=arc(x,y,R,r,a,b),n=band.length/2,w=(R-r)*.75;
 return [...band.slice(0,n),at(R+w,b),at((R+r)/2,b+head),at(r-w,b),...band.slice(n)];
}
export const wing=(t='L')=>p('30 11 18 9 1 1 5 15 2 16 9 25 6 27 15 35 13 38 22 44 30 44',t,{s:[2,6,30,40]});
export const anvil=(t='L')=>[p('4 30 14 30 14 26 58 26 58 32 46 40 42 40 42 48 50 52 50 60 14 60 14 52 22 48 22 40 14 40',t,{s:[40,26,30,60]}),f('14 26 58 26 58 29 14 29','M')];
export const book=(t='A')=>[p('4 10 26 8 32 13 38 8 60 10 60 52 38 51 32 56 26 51 4 52','L',{s:1}),f('30.6 14 33.4 14 33.4 54 30.6 54','K'),f('10 19 25 18 25 22 10 23','D'),f('10 29 25 28 25 32 10 33','D'),f('10 39 20 38 20 42 10 43','D'),f('42 9 52 9.5 52 33 47 28 42 33',t)];
export const urn=(t='A')=>[p('18 15 7 15 7 32 16 36 18 30 13 28 13 21 18 21','M'),p('46 15 57 15 57 32 48 36 46 30 51 28 51 21 46 21','M'),p('21 4 43 4 41 14 52 27 45 50 42 60 22 60 19 50 12 27 23 14','L',{s:1}),f('13 28 51 28 48.6 38 15.4 38',t),f('26 33 32 29.4 38 33 32 36.8','H')];
export const plus=(x,y,s,t='L')=>f([[x-s/3,y-s],[x+s/3,y-s],[x+s/3,y-s/3],[x+s,y-s/3],[x+s,y+s/3],[x+s/3,y+s/3],[x+s/3,y+s],[x-s/3,y+s],[x-s/3,y+s/3],[x-s,y+s/3],[x-s,y-s/3],[x-s/3,y-s/3]],t);
