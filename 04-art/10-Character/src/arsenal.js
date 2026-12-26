// The three weapons. Grip, muzzle and blade tip stay on the coordinates that the rig,
// the trails and the hit tests share: sword tip 95, muzzle (0, 6, 57), ring centre at 0.
import {lerp,track,ROUND} from './forge.js';
const {sin,cos,PI,abs}=Math,TAU=2*PI;
const ink=0x111720,pit=0x090d14,spine=0x202a38,plain=0x35445a,steel=0x9fb2c2,light=0xf1f4f5,pearl=0xc6d0d8,orange=0xf24518,ember=0xb93312,hot=0xffe08a,teal=0x30e2cb;
const bolt=(F,x,y,z,r=.5)=>F.drum([[r,0],[r,.2,ink],[r*.7,.3,steel],[0,.16,plain]],7,x,y,z);
const faces=(F,draw)=>{for(const s of [0,PI])F.at(0,0,0,0,s,0,()=>draw(s?-1:1))};
// Hexagonal hoop about Z. paint(segment, side) colours each facet.
function hoop(F,r,w,d,n,paint){
 const sec=[[w/2,-d/4],[w/2,d/4],[0,d/2],[-w/2,d/4],[-w/2,-d/4],[0,-d/2]],p=(i,[a,z])=>{const t=i*TAU/n;return [cos(t)*(r+a),sin(t)*(r+a),z]};
 for(let i=0;i<n;i++)for(let k=0;k<6;k++){const a=sec[k],b=sec[(k+1)%6];F.face([p(i,a),p(i+1,a),p(i+1,b),p(i,b)],paint(i,k))}
}
// Drawn in the handle's space: +Y runs to the tip, Z is the width, X the thickness.
function sword(F){
 const at=track([[8,3.1,5.4],[11,3.6,8.5],[18,3.05,7],[40,2.75,6.5],[72,2.05,5.6],[84,1.75,4.2],[95,.03,.03]]);
 const ys=[8,11,18,40,72,84,95],bevel=y=>y>90?.5:y<12?.7:.62;
 F.prism(ys.map(y=>{const [t,w]=at(y),b=bevel(y);return [[0,y,w],[t,y,w*b],[t,y,-w*b],[0,y,-w],[-t,y,-w*b],[-t,y,w*b]]}),i=>[light,spine,orange,orange,spine,light][i]);
 for(const s of [1,-1])F.at(0,0,0,0,s*PI/2,0,()=>{
  // local Z is now the face normal, local X runs across the blade
  const z=y=>at(y)[0],e=-s;
  F.sweep([[0,20,z(20)-.1],[0,46,z(46)-.1],[0,80,z(80)-.12]],t=>[lerp(1.75,.7,t),.32],[0,0,1],pit,{m:6,ring:[[1,0],[.8,1],[-.8,1],[-1,0]]});
  for(const [a,b,c] of [[21.5,33,light],[34.6,46,light],[47.6,58,light],[59.6,68,light],[69.6,77,orange]])F.sweep([[0,a,z(a)+.2],[0,b,z(b)+.2]],()=>[lerp(.62,.26,(a-20)/58),.26],[0,0,1],c,{m:1,ring:[[1,0],[.7,1],[-.7,1],[-1,0]],cap:true});
  // plate joints and the vent row along the orange edge
  for(const y of [34,59])F.at(0,y,z(y)-.02,0,0,.22,()=>F.box(pit,0,0,0,at(y)[1]*1.18,.42,.34,.06,{back:false}));
  for(let i=0;i<4;i++){const y=22+i*2.6;F.at(e*3.2,y,z(y)-.02,0,0,.5*e,()=>F.box(ember,0,0,0,1.5,.8,.4,.1,{back:false}))}
  // ricasso housing with the diamond seal
  F.plate(ink,[[-5.8,6.6],[5.8,6.6],[7.1,10.6],[4.4,18.4],[-4.4,18.4],[-7.1,10.6]],1.1,.3,{z:3.3,edge:plain,back:false});
  F.plate(spine,[[-3.4,16.2],[3.4,16.2],[2.2,20.2],[-2.2,20.2]],.9,.25,{z:3.45,edge:steel,back:false});
  F.at(0,11,3.7,0,0,PI/4,()=>{F.box(ink,0,0,0,8.4,8.4,1,.35,{back:false});F.box(orange,0,0,.55,6.4,6.4,.9,.35,{back:false});F.box(light,0,0,.95,3.5,3.5,.9,.4,{back:false})});
  bolt(F,-5.2,9.6,3.8);bolt(F,5.2,9.6,3.8)
 });
 // swept guard prongs
 for(const s of [-1,1]){
  F.prism([[[-2.3,7.4,s*3.6],[2.3,7.4,s*3.6],[2.3,12.6,s*4.4],[-2.3,12.6,s*4.4]],[[-2,5.6,s*7.4],[2,5.6,s*7.4],[2,10.4,s*8.6],[-2,10.4,s*8.6]],[[-1.1,1.9,s*10.6],[1.1,1.9,s*10.6],[1.1,4.8,s*11.9],[-1.1,4.8,s*11.9]]],(i,j)=>j===1?plain:light);
  F.at(0,5.6,s*9.9,s*.62,0,0,()=>F.box(orange,0,0,0,3.4,1,1.7,.25))
 }
 // wrapped handle and faceted pommel
 F.sweep([[0,-20,0],[0,7,0]],()=>[1.7,1.8],[0,0,1],ink,{m:1});
 for(let i=0;i<11;i++){const y=-18.2+i*2.2;F.sweep([[0,y,0],[0,y+1.5,0]],t=>[1.98-.14*abs(t*2-1),2.08-.14*abs(t*2-1)],[0,0,1],i===0||i===10?orange:i%2?0x3f4e5e:0x2c3846,{m:2})}
 F.prism([[-25,.3],[-23.4,2.3],[-21,3.3],[-19.6,2.5],[-18.6,1.9]].map(([y,r])=>Array.from({length:6},(_,i)=>[cos(i*PI/3)*r,y,sin(i*PI/3)*r])),(i,j)=>j===2?orange:j===4?steel:ember)
}
function bow(F){
 // side profiles are drawn in (z, y) and extruded across x
 const side=(c,poly,w,b,o)=>F.at(0,0,0,0,-PI/2,0,()=>F.plate(c,poly,w,b,o));
 side(ink,[[-6,-1.6],[2,-4],[30,-4],[39,-2.6],[42,.4],[42,3.6],[-5,3.6],[-7,1.6]],6,.7,{edge:plain});
 side(light,[[-4.4,2.9],[41,2.9],[42.6,4],[41,5.6],[-3,5.6],[-5.4,4.4]],7,.55,{edge:pearl});
 for(const x of [-1,1])F.at(x*3.05,0,0,0,x*PI/2,0,()=>{
  const k=-x;F.plate(spine,(k>0?p=>p:p=>p.map(([a,b])=>[-a,b]).reverse())([[4,-2.6],[27,-2.6],[29,-.6],[27,1.6],[6,1.6],[3,0]]),.8,.25,{edge:steel,back:false});
  for(let i=0;i<4;i++)F.at(k*(10+i*3.4),-.5,.45,0,0,-.5*k,()=>F.box(i===3?orange:pit,0,0,0,.95,2.9,.3,.08,{back:false}));bolt(F,k*26,-.5,.4);bolt(F,k*5.4,.6,.4)
 });
 // luminous rail under clamps
 F.box(teal,0,6.1,23,2,1.4,46,.3);F.mirror(()=>F.box(ink,1.7,5.9,21,.7,1,38,.2));
 for(const z of [23,31,39]){F.box(ink,0,6.2,z,4.6,1.9,1.5,.35);F.box(orange,0,7.1,z,1.5,.35,.9,.08)}
 // muzzle: sleeve, vents, white collar and the bore whose front face is the tip
 F.drum([[3.3,38],[4.1,39.4,ink],[4.1,46.8,ink],[3.5,47.4,pit],[3.5,48.4,pit],[4.4,49,orange],[4.4,50.2,orange],[3.7,50.6,pit],[3.7,51.4,pit],[4.9,52,light],[4.9,54.6,light],[4.1,55.6,pearl],[3.7,55.6,ink],[3.2,54.9,ink],[2.6,55.6,teal],[2.6,57,teal],[1.5,57,teal],[1.4,56.8,light],[0,56.8,light]],12,0,6,0);
 for(let i=0;i<3;i++)F.at(0,6,43,0,0,(i-1)*1.05,()=>F.box(pit,0,4.05,0,1.1,.4,5,.12));
 F.mirror(()=>{
  F.prism([[[2.6,3.4,41],[4.4,3.8,41],[4.4,7.4,41],[3.4,7.8,41]],[[3.2,3.8,53],[5,4.4,52],[5,7,52],[4.2,7.2,53]]],orange);
  // limbs: white shell on a black bed, orange hinge, recurved tip and cam wheel
  F.at(0,0,0,PI/2,0,0,()=>{
   F.plate(ink,[[2.6,25],[13,28],[22,23.6],[26,26.4],[23,33.6],[14,37.4],[2.6,34.4]],4.6,.7,{z:-.8,edge:plain});
   F.plate(light,[[3,28.6],[13.4,31],[20.6,27.4],[21.4,30.6],[14,34.8],[3,32.4]],1.6,.45,{z:-3.6,edge:pearl});
   F.plate(orange,[[19.4,23.6],[23.6,21],[27.4,24.8],[26,30],[22,30.6]],6.4,.8,{z:-1,edge:0xff7140});
   F.drum([[1.7,-4.6],[1.7,-4.2,ink],[0,-4.2,ink]],10,23.4,26,0)
  });
  F.sweep([[24,.6,26],[28.6,.4,20],[31,.2,12.4],[32.4,0,5]],t=>[1.9-1.05*t,1.5-.7*t],[0,1,0],ink,{m:7,ring:ROUND,cap:true});
  F.sweep([[24.6,1.9,25],[28.9,1.5,19.4],[31.1,1,12.6]],t=>[.5-.2*t,.3],[0,1,0],steel,{m:4});
  F.at(31.6,0,6.6,-PI/2,0,0,()=>{for(const s of [1,-1])F.at(0,0,0,s<0?PI:0,0,0,()=>F.drum([[2.5,0],[2.5,.8,ink],[1.9,1.1,orange],[1.1,1.1,orange],[.9,1.4,steel],[0,1.4,ink]],10))});
  F.sweep([[31,0,5.6],[0,0,1.6]],()=>[.34,.34],[0,1,0],light,{m:1,ring:[[1,0],[0,1],[-1,0],[0,-1]]})
 });
 F.box(orange,0,.2,2.2,2,1.6,1.6,.35);
 // ring sight: the reticle of the coat, laid flat over the breech
 F.at(0,7.7,11,-PI/2,0,0,()=>{hoop(F,7.4,1.9,1.7,24,(i,k)=>i%6===0?light:k===1||k===2?orange:ember);for(let i=0;i<4;i++)F.at(0,0,0,0,0,i*PI/2,()=>F.box(ink,5.2,0,0,3,.8,.9,.2));F.drum([[1,-.4],[1,.4,ink],[.6,.7,teal],[0,.7,teal]],8)});
 F.box(ink,0,5.8,18,3,2.6,2,.4);F.box(ink,0,5.8,4,3,2.6,2,.4);
 // pistol grip, trigger bow and fore grip
 F.prism([[-15.2,1.75,2],[-13.6,1.6,1.9],[-6,1.6,1.7],[-1,1.9,2.4]].map(([y,w,d])=>[[w*.5,y,d],[w,y,d*.4],[w,y,-d*.5],[w*.5,y,-d],[-w*.5,y,-d],[-w,y,-d*.5],[-w,y,d*.4],[-w*.5,y,d]]),ink);
 for(let i=0;i<4;i++)F.box(plain,0,-12.4+i*2.1,0,3.5,.8,3.5,.25);F.box(orange,0,-15,0,4.6,1.1,4.6,.3);F.box(orange,0,-4.4,3.4,1.1,2.4,1,.2);
 F.sweep([[0,-3.6,7],[0,-6.8,6.2],[0,-7.4,3.4],[0,-6.2,1.6]],()=>[.7,.34],(t,p)=>[0,p[1]+4,p[2]-4],ink,{m:6});
 F.sweep([[0,-9.46,7.4],[0,-9.46,22.6]],()=>[1.65,1.55],[0,1,0],ink,{m:1,cap:true});for(let i=0;i<5;i++)F.sweep([[0,-9.46,9.6+i*2.5],[0,-9.46,10.9+i*2.5]],()=>[1.85,1.75],[0,1,0],i===4?orange:plain,{m:1,cap:true});
 for(const z of [8.5,21.5])side(spine,[[z-1.4,-10],[z+1.4,-10],[z+1.8,-3.4],[z-1.8,-3.4]],3,.35,{edge:plain})
}
function orb(F){
 // 48 flat segments; the first hoop is centred on the socket that the effects read
 hoop(F,12.6,3.6,4.6,48,(i,k)=>{const q=i%12;return q<8?(k===1||k===2?light:pearl):q===8||q===11?orange:ink});
 // caged core
 F.sheet((u,v)=>{const a=u*TAU,t=(v-.5)*PI;return [cos(a)*cos(t)*8.4,sin(a)*cos(t)*8.4,sin(t)*8.4]},14,8,teal,{closed:true});
 for(let i=0;i<6;i++)F.at(0,0,0,0,0,i*PI/3,()=>F.sweep(t=>{const a=lerp(-1.35,1.35,t);return [cos(a)*8.9,0,sin(a)*8.9]},()=>[.55,.4],(t,p)=>[p[0],0,p[2]],ink,{m:8,ring:[[1,-1],[.7,1],[-.7,1],[-1,-1]]}));
 for(const s of [0,PI])F.at(0,0,0,s,0,0,()=>F.drum([[3.6,7.8],[3.4,9.4,ink],[2.7,9.9,orange],[2.1,9.9,ink],[1.7,9.5,teal],[0,9.8,light]],12));
 // eight flares, white blades with an orange root; the points stay at radius 25
 for(let i=0;i<8;i++)F.at(0,0,0,0,0,i*PI/4,()=>{
  F.prism([[[16.8,-2.7,0],[16.8,0,1.5],[16.8,2.7,0],[16.8,0,-1.5]],[[19,-2.1,0],[19,.2,1.3],[19,2.2,0],[19,.2,-1.3]],[[25,1.1,0],[25,1.15,.05],[25,1.2,0],[25,1.15,-.05]]],(q,j)=>j===1?ink:q<2?light:pearl);
  F.box(i%2?ink:orange,15.2,0,0,2.4,3.6,3.6,.6)
 });
 // gyro rings with graduations
 for(let i=0;i<3;i++){const r=14.6+i*2.9;F.at(0,0,0,i+.3,.4*i,.3,()=>{hoop(F,r,1.7,2.5,36,(q,k)=>i===1?(k%3===2?ember:orange):q%9===0?orange:k===1||k===2?plain:ink);for(let q=0;q<4;q++)F.at(0,0,0,0,0,q*PI/2+.4,()=>F.box(i===1?ink:steel,r,0,0,2.3,1.6,3,.35))})}
}
const tassel=F=>{for(const [x,l,c] of [[.7,14.5,orange],[-.6,11,ember]])F.sweep([[0,0,0],[x*1.4-1,-5,-4.6],[x*1.8-2.4,-l*.75,-7.6],[x-2,-l,-8.2]],t=>[(.9+.45*sin(t*PI))*(1-t**4)+.05,.22],[.2,0,1],c,{m:9,ring:[[1,0],[0,1],[-1,0],[0,-1]]})};
export const arsenal={sword:[sword],bow:[bow],orb:[orb],tassel:[tassel]};
