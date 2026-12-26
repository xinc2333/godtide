// Geometry and paint shared by every drawn picture. A drawing is a list of plates.
// The kit works out which edges face the light (upper left) and writes the SVG.
export const INK='#07111a',ORANGE='#ff5b25',TEAL='#57ead2';
const {sin,cos,PI,hypot,min,max,sqrt,ceil}=Math,rad=PI/180;
const LIGHT=[-.6,-.8];
let steps=11;
// Curves are cut into this many chords: few for icons, more for card pictures.
export function withDetail(count,draw){const old=steps;steps=count;try{return draw()}finally{steps=old}}

// "x y x y" is a polygon; "q" takes a control point and an end, "c" two controls and an end; "|" starts a hole.
function trace(text){
 const out=[],words=text.trim().split(/[\s,]+/);
 let i=0;const point=()=>[+words[i++],+words[i++]];
 while(i<words.length){
  if(words[i]==='q'){i++;const a=out.at(-1),b=point(),c=point();
   for(let k=1;k<=steps;k++){const t=k/steps,u=1-t;out.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]])}
  }else if(words[i]==='c'){i++;const a=out.at(-1),b=point(),c=point(),d=point(),n=steps+2;
   for(let k=1;k<=n;k++){const t=k/n,u=1-t,q=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];out.push([0,1].map(j=>q[0]*a[j]+q[1]*b[j]+q[2]*c[j]+q[3]*d[j]))}
  }else out.push(point());
 }
 return out;
}
const contours=d=>typeof d==='string'?d.split('|').map(trace):typeof d[0][0]==='number'?[d]:d;
// p: an outlined plate, or with g: one of a group that shares a single outline. f: a flat inlay on top of one. s: a fold line x1 y1 x2 y2, or 1 for the middle.
export const p=(d,t='L',o)=>({c:contours(d),t,...o});
export const f=(d,t='M',o)=>({c:contours(d),t,flat:1,...o});

export const ngon=(x,y,r,n=6,a=-90,ry=r)=>Array.from({length:n},(_,k)=>[x+r*cos((a+k*360/n)*rad),y+ry*sin((a+k*360/n)*rad)]);
export const circ=(x,y,r,ry=r)=>ngon(x,y,r,steps*4,-90+45/steps,ry);
export const ring=(x,y,R,r,n=steps*5,a=-90)=>[ngon(x,y,R,n,a),ngon(x,y,r,n,a)];
export const oval=(x,y,R,Ry,w)=>[circ(x,y,R,Ry),circ(x,y,R-w,Ry-w)];
export function arc(x,y,R,r,a,b){
 const n=max(2,ceil(Math.abs(b-a)/72*steps)),at=(q,k)=>{const e=(a+(b-a)*k/n)*rad;return [x+q*cos(e),y+q*sin(e)]};
 return [...Array.from({length:n+1},(_,k)=>at(R,k)),...Array.from({length:n+1},(_,k)=>at(r,n-k))];
}
export const star=(x,y,R,r,n=4,a=-90)=>Array.from({length:n*2},(_,k)=>{const q=k%2?r:R,e=(a+k*180/n)*rad;return [x+q*cos(e),y+q*sin(e)]});
// A crescent whose horns point along angle a.
export function moon(x,y,R,a=0,bite=.5){
 const n=steps*3,open=62*rad,cx=x+R*bite*cos(a*rad),cy=y+R*bite*sin(a*rad),out=[];
 const h=[a*rad+open,a*rad+2*PI-open];
 for(let k=0;k<=n;k++){const e=h[0]+(h[1]-h[0])*k/n;out.push([x+R*cos(e),y+R*sin(e)])}
 const q=out[0],z=out.at(-1),r=hypot(q[0]-cx,q[1]-cy),a0=Math.atan2(z[1]-cy,z[0]-cx),a1=Math.atan2(q[1]-cy,q[0]-cx);
 let turn=a1-a0;while(turn>0)turn-=2*PI;
 for(let k=1;k<n;k++){const e=a0+turn*k/n;out.push([cx+r*cos(e),cy+r*sin(e)])}
 return out;
}
// A bar of width w along a polyline, square at both ends. w may shrink to w2.
export function line(d,w,w2=w){
 const q=typeof d==='string'?trace(d):d,n=q.length,left=[],right=[];
 for(let i=0;i<n;i++){
  const a=q[max(0,i-1)],b=q[min(n-1,i+1)],me=q[i];
  const u=i?[me[0]-a[0],me[1]-a[1]]:[b[0]-me[0],b[1]-me[1]],v=i<n-1?[b[0]-me[0],b[1]-me[1]]:u;
  const lu=hypot(...u)||1,lv=hypot(...v)||1,nx=-(u[1]/lu+v[1]/lv),ny=u[0]/lu+v[0]/lv,l=nx*nx+ny*ny||1;
  const half=(w+(w2-w)*i/(n-1))/2,k=min(2*half/l,half*1.6/sqrt(l));
  left.push([me[0]+nx*k,me[1]+ny*k]);right.unshift([me[0]-nx*k,me[1]-ny*k]);
 }
 return [...left,...right];
}
// A long hexagonal crystal standing on its base point.
export const shard=(x,y,l,w,a=0,t='L',o)=>{
 const h=w/2,q=[[0,-l],[h,-l+w*.75],[h,-w*.3],[0,0],[-h,-w*.3],[-h,-l+w*.75]],c=cos(a*rad),s=sin(a*rad);
 const at=([u,v])=>[x+u*c-v*s,y+u*s+v*c];
 return p(q.map(at),t,{s:[...at([0,-l]),...at([0,0])],...o});
};
export const arrow=(x1,y1,x2,y2,w=6,h=w*2.4,l=h*.85)=>{
 const d=hypot(x2-x1,y2-y1),u=(x2-x1)/d,v=(y2-y1)/d,at=(a,b)=>[x1+u*a-v*b,y1+v*a+u*b];
 return [at(0,-w/2),at(d-l,-w/2),at(d-l,-h/2),at(d,0),at(d-l,h/2),at(d-l,w/2),at(0,w/2)];
};
export const chev=(x,y,w,h,t)=>[[x,y-h/2],[x+t,y-h/2],[x+t+w,y],[x+t,y+h/2],[x,y+h/2],[x+w,y]];
export const each=(n,draw)=>Array.from({length:n},(_,k)=>draw(k)).flat();
const middle=c=>{const xs=c.map(v=>v[0]),x=(min(...xs)+max(...xs))/2;return [x,0,x,64]};
export const change=(list,map,extra)=>list.flat(9).map(q=>{
 const s=q.s===1?middle(q.c[0]):q.s;
 return {...q,c:q.c.map(c=>c.map(map)),...(s?{s:[...map(s.slice(0,2)),...map(s.slice(2))]}:null),...extra};
});
// Scale and turn about the middle of the 64 box, then move.
export const T=(list,x=0,y=0,k=1,a=0,extra)=>{
 const c=cos(a*rad)*k,s=sin(a*rad)*k;
 return change([list],([u,v])=>[32+x+(u-32)*c-(v-32)*s,32+y+(u-32)*s+(v-32)*c],extra);
};
export const flip=list=>change([list],([u,v])=>[64-u,v]);
let groups=0;
export const join=(...list)=>{const g=++groups;return list.flat(9).map(q=>({...q,g}))};
export const both=(...list)=>[...list.flat(9),...flip(list)];
export const tint=(list,map)=>list.flat(9).map(q=>({...q,t:map[q.t]||q.t}));

const area=c=>c.reduce((sum,a,i)=>{const b=c[(i+1)%c.length];return sum+a[0]*b[1]-b[0]*a[1]},0)/2;
const n1=v=>Math.round(v*10)/10;
const write=c=>'M'+c.map(q=>n1(q[0])+' '+n1(q[1])).join('L')+'Z';
// The part of a polygon on the shaded side of a fold.
function beyond(c,[x1,y1,x2,y2]){
 let a=y2-y1,b=x1-x2;if(a*LIGHT[0]+b*LIGHT[1]>0){a=-a;b=-b}
 const side=q=>(q[0]-x1)*a+(q[1]-y1)*b,out=[];
 c.forEach((q,i)=>{
  const z=c[(i+1)%c.length],u=side(q),v=side(z);
  if(u>=0)out.push(q);
  if(u*v<0){const t=u/(u-v);out.push([q[0]+(z[0]-q[0])*t,q[1]+(z[1]-q[1])*t])}
 });
 return out;
}
function band(c,x,y,a,b){ // the strip of a polygon between two parallel diagonals
 const u=[1,-.8];
 const lit=beyond(c,[x+a,y,x+a+u[0],y+u[1]]);
 return lit.length>2?clipKeep(lit,[x+b,y,x+b+u[0],y+u[1]]):[];
}
function clipKeep(c,l){
 let a=l[3]-l[1],b=l[0]-l[2];if(a*LIGHT[0]+b*LIGHT[1]<0){a=-a;b=-b}
 const side=q=>(q[0]-l[0])*a+(q[1]-l[1])*b,out=[];
 c.forEach((q,i)=>{const z=c[(i+1)%c.length],u=side(q),v=side(z);if(u>=0)out.push(q);if(u*v<0){const t=u/(u-v);out.push([q[0]+(z[0]-q[0])*t,q[1]+(z[1]-q[1])*t])}});
 return out;
}
function inset(c,w){
 const n=c.length,normal=c.map((q,i)=>{const z=c[(i+1)%n],l=hypot(z[0]-q[0],z[1]-q[1])||1;return [(z[1]-q[1])/l,(q[0]-z[0])/l]});
 const inner=c.map((q,i)=>{
  const a=normal[(i+n-1)%n],b=normal[i],x=a[0]+b[0],y=a[1]+b[1],l=x*x+y*y,k=l<.35?w/.6:min(2*w/l,w*1.9/sqrt(l));
  return [q[0]-x*k,q[1]-y*k];
 });
 inner.normal=normal;
 return inner;
}
function edges(c,w){
 const n=c.length,inner=inset(c,w),{normal}=inner;
 let lit='',dark='';
 c.forEach((q,i)=>{
  const facing=normal[i][0]*LIGHT[0]+normal[i][1]*LIGHT[1],j=(i+1)%n;
  if(Math.abs(facing)<.3)return;
  const d=write([q,c[j],inner[j],inner[i]]);
  if(facing>0)lit+=d;else dark+=d;
 });
 return [lit,dark];
}
// Small icons are flat paper cut-outs: a warm ink line, one hard shadow on the side away from the light, no bevel.
// The colours that must answer to the ground are variables, so a cream, dark or orange card can set them.
const FLAT={L:'var(--i-paper,#fff1d6)',M:'#d3b994',D:'#54405f',K:'var(--i-ink,#170d18)',O:'var(--i-hot,#ff5b25)',H:'#fffaf0',T:'#35c4b1',G:'#ffb638',R:'#e4251b',I:'#9adcec',V:'#a78bff',E:'#b5350d',S:'#8b7597'};
// Card pictures and weapon art keep the lit metal.
const TONES={L:'currentColor',M:'#8ea6b4',D:'#33495a',K:'#0c1a25',O:ORANGE,H:'#fff3dc',T:TEAL,G:'#ffc15a',R:'#ff4660',I:'#9fe6ff',V:'#b99bff',E:'#c33d10',S:'#5d7686'};
// The colours older drawings wrote out by hand, in the flat palette.
const WARM={'#f4f7f7':FLAT.L,'#ffffff':FLAT.H,'#fff':FLAT.H,'#1b2a36':'#2b1d33','#22333f':'#3a2943','#14212c':'#170d18','#0f1b25':'#170d18',
 '#a9bccb':'#cbb5ac','#9db1bf':'#cbb5ac','#8fa6b5':'#cbb5ac','#9fb3c2':'#cbb5ac','#8ea6b4':'#b9a49c','#b8c9d4':'#d9cabd','#5d7686':'#5f4a69','#4a6071':'#54405f','#0c1720':'#170d18','#081118':'#170d18'};
function paintFlat(list,accent,edge){
 if(accent===ORANGE)accent=FLAT.O;
 const deep='color-mix(in srgb,'+accent+' 62%,#2a1020)',ink='var(--i-ink,#170d18)';
 const tone=t=>t==='A'?accent:t==='B'?deep:FLAT[t]||WARM[t]||t;
 const all=list.flat(9),turned=q=>q.c.map((one,i)=>(area(one)>0)===!i?one:[...one].reverse());
 let out='<g stroke="'+ink+'" stroke-width="'+edge+'" stroke-linejoin="round" paint-order="stroke">',group=0;
 for(const q of all){
  const c=turned(q),d=c.map(write).join('');
  if(q.g&&q.g!==group)out+='<path d="'+all.filter(z=>z.g===q.g).map(z=>turned(z).map(write).join('')).join('')+'" fill="'+ink+'"/>';
  group=q.g;
  const part=q.s?c.map(one=>beyond(one,q.s===1?middle(c[0]):q.s)).filter(one=>one.length>2):[];
  out+=(q.o?'<g opacity="'+q.o+'">':'')+'<path d="'+d+'" fill="'+tone(q.t)+'"'+(q.flat||q.g?' stroke="none"':q.w?' stroke-width="'+n1(q.w*.7)+'"':'')+'/>'
   +(part.length?'<path d="'+part.map(write).join('')+'" fill="#4a1030" fill-opacity="'+(q.k||.26)+'" stroke="none"/>':'')+(q.o?'</g>':'');
 }
 return out+'</g>';
}
export function paint(list,{accent=ORANGE,edge=7,rich=false,ink=INK,bevel=1.5}={}){
 if(!rich)return paintFlat(list,accent,edge===7?4.8:edge*.7);
 const deep='color-mix(in srgb,'+accent+' 58%,#0a1520)';
 const tone=t=>t==='A'?accent:t==='B'?deep:TONES[t]||t;
 let out='<g stroke="'+ink+'" stroke-width="'+edge+'" stroke-linejoin="miter" stroke-miterlimit="2.4" paint-order="stroke">',cover='';
 const all=list.flat(9),turned=q=>q.c.map((one,i)=>(area(one)>0)===!i?one:[...one].reverse());let group=0;
 for(const q of all){
  const c=turned(q),d=c.map(write).join(''),big=Math.abs(area(c[0]));
  if(q.g&&q.g!==group)out+='<path d="'+all.filter(z=>z.g===q.g).map(z=>turned(z).map(write).join('')).join('')+'" fill="'+ink+'"/>';
  group=q.g;
  const fade=q.o?' opacity="'+q.o+'"':'';
  if(fade)out+='<g'+fade+'>';
  out+='<path d="'+d+'" fill="'+tone(q.t)+'"'+(q.flat||q.g?' stroke="none"':q.w?' stroke-width="'+q.w+'"':'')+'/>';
  cover='';
  if(rich&&!q.flat&&big>60*bevel)cover+='<path d="'+d+'" fill="url(#metal)"/>';
  if(q.s){
   const part=c.map(one=>beyond(one,q.s===1?middle(c[0]):q.s)).filter(one=>one.length>2);
   if(part.length)cover+='<path d="'+part.map(write).join('')+'" fill="'+ink+'" fill-opacity="'+(q.k||.3)+'"/>';
  }
  if(!q.flat||q.b){
   const w=q.b||min(bevel,max(.45,sqrt(big)*.062));
   const [lit,dark]=c.map(one=>edges(one,w)).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],['','']);
   if(lit)cover+='<path d="'+lit+'" fill="#fff" fill-opacity=".62"/>';
   if(dark)cover+='<path d="'+dark+'" fill="'+ink+'" fill-opacity=".36"/>';
   if(rich&&big>150*bevel*bevel&&c.length===1){
    const xs=c[0].map(v=>v[0]),ys=c[0].map(v=>v[1]),x=min(...xs),y=(min(...ys)+max(...ys))/2,span=max(...xs)-x;
    const strip=[band(c[0],x,y,span*.34,span*.46),band(c[0],x,y,span*.5,span*.53)].filter(one=>one.length>2);
    if(q.c[0].length<13&&big>420*bevel*bevel){const d=write(inset(c[0],bevel*2.6));cover+='<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width="'+n1(bevel*.42)+'" stroke-opacity=".34"/>'}
    if(strip.length)cover+='<path d="'+strip.map(write).join('')+'" fill="#fff" fill-opacity=".2"/>';
   }
  }
  if(cover)out+='<g stroke="none">'+cover+'</g>';
  if(fade)out+='</g>';
 }
 return out+'</g>';
}
// The gradient a rich drawing refers to. Pictures are separate images, so the name is safe.
export const metal='<linearGradient id="metal" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#04101a" stop-opacity=".5"/></linearGradient>';
export function random(seed){
 let a=2166136261;for(const ch of String(seed))a=Math.imul(a^ch.charCodeAt(0),16777619);
 return ()=>{a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)/4294967296};
}
