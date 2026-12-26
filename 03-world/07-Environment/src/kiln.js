/* GODTIDE • the kiln. It builds solid scenes from boxes, drums and prisms, lights them
   with many soft shadowed lights, and hands back one still picture. Nothing here runs per frame.
   Axes: x across the deck, y towards the viewer, h up. The view matches the stage: K = .68. */
export const K=.68,RISE=Math.sqrt(1-K*K);
const {sin,cos,PI,hypot,max,min,ceil,round,sqrt}=Math,TAU=PI*2;
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
export const tint=hex=>[1,3,5].map(i=>linear(parseInt(hex.slice(i,i+2),16)/255));
export const chance=seed=>{let v=seed*2654435761>>>0;return()=>{v=v+0x6d2b79f5>>>0;let n=Math.imul(v^v>>>15,1|v);n=n+Math.imul(n^n>>>7,61|n)^n;return((n^n>>>14)>>>0)/4294967296}};
export const MAT={paint:0,stone:1,deck:2,light:3,louver:4,ice:5,lava:6,rope:7,cloth:8,shade:9,basin:10,obsidian:11,brass:12};

// ---- scene builder -------------------------------------------------------------------
export function scene(){
 const sets={box:[],drum:[],prism:[],ball:[]};let count=0;
 function add(kind,c,X,Y,Z,color,o={}){
  const rgb=typeof color==='string'?tint(color):color;
  sets[kind].push(c[0],c[2],c[1],o.taper??1,X[0],X[1],X[2],o.e??0,Y[0],Y[1],Y[2],o.w??.5,Z[0],Z[1],Z[2],o.k??0,rgb[0],rgb[1],rgb[2],o.s??(count++*.618)%1);
 }
 // yaw turns on the deck, pitch leans towards the viewer, roll leans to the side
 function solid(kind,x,y,h,a,b,t,color,o={}){
  const yaw=o.yaw||0,pitch=o.pitch||0,roll=o.roll||0,cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
  const turn=(u,v,w)=>{const u1=u*cr-v*sr,v1=u*sr+v*cr,v2=v1*cp-w*sp,w2=v1*sp+w*cp;return [u1*cy-w2*sy,v2,u1*sy+w2*cy]};
  const up=turn(0,t/2,0),rise=o.center?0:1;
  add(kind,[x+up[0]*rise,y+up[2]*rise,h+up[1]*rise],turn(a/2,0,0),up,turn(0,0,b/2),color,o);
 }
 function bar(p,q,w,t,color,o={}){
  const d=[q[0]-p[0],q[2]-p[2],q[1]-p[1]],n=hypot(...d)||1,u=d.map(v=>v/n);
  let s=Math.abs(u[1])>.95?[1,0,0]:[-u[2],0,u[0]];const m=hypot(...s);s=s.map(v=>v/m);
  const r=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]],flip=r[1]<0?-1:1;
  add('box',[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],u.map(v=>v*n/2),r.map(v=>v*flip*t/2),s.map(v=>v*w/2),color,o);
 }
 function rod(p,q,r,color,o={}){
  const d=[q[0]-p[0],q[2]-p[2],q[1]-p[1]],n=hypot(...d)||1,u=d.map(v=>v/n);
  const ref=Math.abs(u[1])>.9?[1,0,0]:[0,1,0];
  let s=[u[1]*ref[2]-u[2]*ref[1],u[2]*ref[0]-u[0]*ref[2],u[0]*ref[1]-u[1]*ref[0]];const m=hypot(...s);s=s.map(v=>v/m);
  const w=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]];
  add(o.kind||'drum',[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],s.map(v=>v*r),u.map(v=>v*n/2),w.map(v=>v*r),color,o);
 }
 const S={
  sets,add,bar,rod,
  box:(x,y,h,w,d,t,c,o)=>solid('box',x,y,h,w,d,t,c,o),
  drum:(x,y,h,r,t,c,o)=>solid('drum',x,y,h,r*2,r*2,t,c,o),
  prism:(x,y,h,r,t,c,o)=>solid('prism',x,y,h,r*2,r*2,t,c,o),
  ball:(x,y,h,r,c,o={})=>solid('ball',x,y,h,r*2,r*2*(o.deep??1),r*2*(o.tall??1),c,{...o,center:true}),
  cable(p,q,sag,r,c,o={}){
   const n=o.n||12;let a=p;
   for(let i=1;i<=n;i++){const u=i/n,b=[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u-sag*4*u*(1-u)];rod(a,b,r,c,o);a=b}
  },
  chain(p,q,sag,size,c,o={}){
   const n=max(3,round(hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])/(size*1.5)));let a=p;
   for(let i=1;i<=n;i++){const u=i/n,b=[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u-sag*4*u*(1-u)];const w=i%2?[size*.72,size*.24]:[size*.26,size*.7];bar(a,b,w[0],w[1],c,o);a=b}
  },
  hoop(x,y,h,r,w,c,o={}){
   // a ring built from short bars; tilt 0 lies on the deck, 1 stands up facing the viewer
   const n=o.n||20,lean=(o.tilt||0)*PI/2,from=o.from||0,sweep=o.sweep||TAU;
   for(let i=0;i<n;i++){
    const at=k=>{const a=from+sweep*k/n,u=cos(a)*r,v=sin(a)*r;return [x+u,y+v*cos(lean),h+v*sin(lean)]};
    if(o.gap&&i%o.gap===0)continue;
    bar(at(i),at(i+1.06),w,o.thick||w,c,o);
   }
  }
 };
 return S;
}

// ---- meshes --------------------------------------------------------------------------
function meshes(){
 const quad=(out,p,n)=>{for(const i of [0,1,2,0,2,3])out.push(...p[i],...(Array.isArray(n[0])?n[i]:n))};
 const box=[],drum=[],prism=[],ball=[];
 for(const s of [-1,1]){
  quad(box,[[s,-1,-1],[s,1,-1],[s,1,1],[s,-1,1]],[s,0,0]);quad(box,[[-1,s,-1],[1,s,-1],[1,s,1],[-1,s,1]],[0,s,0]);quad(box,[[-1,-1,s],[1,-1,s],[1,1,s],[-1,1,s]],[0,0,s]);
 }
 for(const [out,n,flat] of [[drum,24,false],[prism,6,true]])for(let i=0;i<n;i++){
  const a=TAU*i/n,b=TAU*(i+1)/n,m=(a+b)/2,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  quad(out,[[ca,-1,sa],[ca,1,sa],[cb,1,sb],[cb,-1,sb]],flat?[cos(m),0,sin(m)]:[[ca,0,sa],[ca,0,sa],[cb,0,sb],[cb,0,sb]]);
  for(const s of [-1,1])out.push(0,s,0,0,s,0,ca,s,sa,0,s,0,cb,s,sb,0,s,0);
 }
 const at=(i,j)=>{const a=TAU*i/20,b=PI*j/12;return [sin(b)*cos(a),cos(b),sin(b)*sin(a)]};
 for(let i=0;i<20;i++)for(let j=0;j<12;j++){const p=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];quad(ball,p,p)}
 return {box,drum,prism,ball};
}

// ---- shaders -------------------------------------------------------------------------
const NOISE=`
uniform sampler3D uNoise;
float hash(vec3 p){return texelFetch(uNoise,ivec3(floor(p))&63,0).r;}
float vn(vec3 p){vec3 i=floor(p),f=p-i;return texture(uNoise,(i+f*f*(3.-2.*f)+.5)/64.).r;}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.9)*.08;}`;
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler3D;\n';
const VERT=pass=>HEAD+`
layout(location=0) in vec3 q;layout(location=1) in vec3 m;layout(location=2) in vec4 iC;layout(location=3) in vec4 iX;layout(location=4) in vec4 iY;layout(location=5) in vec4 iZ;layout(location=6) in vec4 iT;
uniform int uMesh;uniform vec4 uView;uniform vec2 uDeep;uniform mat3 uSun;uniform vec3 uMid;uniform float uSpan;
out vec3 P,N,Q;flat out vec3 H,M,U,V,W;flat out vec4 T,G;
void main(){
 float k=q.y*.5+.5,t=iC.w,s=t<0.?1.:mix(1.,t,k),sx=t<0.?mix(1.,-t,k):s;
 H=vec3(length(iX.xyz),length(iY.xyz),length(iZ.xyz));U=iX.xyz/H.x;V=iY.xyz/H.y;W=iZ.xyz/H.z;
 P=iC.xyz+iX.xyz*q.x*sx+iY.xyz*q.y+iZ.xyz*q.z*s;
 vec3 n=m;
 if(uMesh==3)n=normalize(m/H);
 else if(abs(m.y)<.5){float lean=(m.x*m.x*H.x*(1.-abs(t))+m.z*m.z*H.z*(t<0.?0.:1.-t))/(2.*H.y);n=normalize(vec3(m.x,lean,m.z));}
 N=U*n.x+V*n.y+W*n.z;Q=q;M=m;T=iT;G=vec4(iX.w,iY.w,iZ.w,iC.w);
 ${pass==='shadow'?'vec3 p=uSun*(P-uMid)/uSpan;gl_Position=vec4(p.xy,-p.z,1.);':`gl_Position=vec4((P.x-uView.x)/uView.z,-((P.z*${K}-P.y*${RISE})-uView.y)/uView.w,-(P.y*${K}+P.z*${RISE}-uDeep.x)/uDeep.y,1.);`}
}`;
const GLOW=HEAD+`
in vec3 P,N;uniform sampler2DShadow uMap;uniform vec3 uL,uCol;uniform float uSky,uSoft;uniform mat3 uSun;uniform vec3 uMid;uniform float uSpan;out vec4 o;
void main(){vec3 n=normalize(N);float d=max(dot(n,uL),0.);vec3 p=uSun*(P+(n+uL)*uSoft-uMid)/uSpan;
 d*=texture(uMap,vec3(p.xy*.5+.5,-p.z*.5+.5));o=vec4(uCol*d,uSky*d);}`;
const PAINT=HEAD+NOISE+`
in vec3 P,N,Q;flat in vec3 H,M,U,V,W;flat in vec4 T,G;
uniform sampler2D uIrr;uniform vec4 uLamp[24],uLampC[24];uniform int uLamps,uMesh;uniform vec3 uKey,uKeyC,uSkyC,uGround;
uniform vec4 uFog,uHaze;uniform float uWater,uExpo,uOpen,uWet,uSeed,uInk;uniform vec3 uLo,uHi;out vec4 o;
const vec3 EYE=vec3(0.,${K},${RISE});
float seg(float v,float s){return abs(fract(v/s+.5)-.5)*s;}
float deckH(vec2 p,out float seam){
 vec2 cell=vec2(264.,214.);float row=floor(p.y/cell.y);p.x+=mod(row,2.)*132.;vec2 e=(fract(p/cell)-.5)*cell,b=cell*.5-abs(e);seam=min(b.x,b.y);
 float h=-2.6*smoothstep(3.4,1.,seam),rv=length(abs(e)-(cell*.5-15.));
 return h+1.3*smoothstep(4.6,2.8,rv);}
float slabH(vec2 p,out float seam,out float id){
 float row=floor(p.y/163.),w=mix(196.,270.,hash(vec3(row,5.,4.)));p.x+=hash(vec3(row,5.,1.))*200.;vec2 c=vec2(floor(p.x/w),row);id=hash(vec3(c,9.));
 vec2 q=vec2(fract(p.x/w)*w,fract(p.y/163.)*163.),z=vec2(w,163.);if(id>.55){float cut=id>.8?.5:.36;if(q.x<w*cut)z.x=w*cut;else{q.x-=w*cut;z.x=w*(1.-cut);id=fract(id*7.3);}}
 vec2 b=min(q,z-q);b+=(vn(vec3(p*.04,2.))-.5)*5.;seam=min(b.x,b.y);
 return -4.*smoothstep(4.5,.8,seam)+2.2*fbm(vec3(p*.045,1.))+id*1.2;}
vec3 air(vec3 r){vec3 c=mix(uGround,uSkyC,smoothstep(-.1,.7,r.y));return c+uKeyC*.5*pow(max(dot(r,uKey),0.),24.)+uSkyC*.8*smoothstep(.28,.02,abs(r.y-.32));}
void main(){
 int kind=int(G.z+.5);float seed=T.w,ripple=(vn(vec3(P.xz*.05,seed))-.5)*7.;
 if(P.y<uWater+ripple&&kind!=9)discard;
 vec4 I=texelFetch(uIrr,ivec2(gl_FragCoord.xy),0);
 vec3 n=normalize(N),nd=n,a=T.rgb;float ao=clamp(I.a,0.,1.3),wear=G.y,gloss=.2,shine=24.,edge;
 if(kind==9){o=vec4(0.,0.,0.,clamp(1.-I.a,0.,1.)*G.y);return;}
 if(kind==3){vec3 c=a*G.x*(.75+.25*max(dot(n,EYE),0.));c=1.-exp(-c*uExpo);o=vec4(pow(c,vec3(1./2.2)),1.);return;}
 vec3 e=(1.-abs(Q))*H;
 if(uMesh==0){e+=abs(M)*1e3;edge=min(e.x,min(e.y,e.z));}
 else if(uMesh==3)edge=99.;else edge=abs(M.y)>.5?H.x*(1.-length(Q.xz)):H.y*(1.-abs(Q.y));
 float big=min(H.x,min(H.y,H.z)),bev=clamp(big*.22,.35,2.6);
 if(uMesh!=3){vec3 g;
  if(uMesh==0){vec3 k=smoothstep(bev,0.,e)*sign(Q);g=U*k.x+V*k.y+W*k.z;}
  else{float k=smoothstep(bev,0.,edge);g=abs(M.y)>.5?(U*Q.x+W*Q.z)*k:V*sign(Q.y)*k;}
  nd=normalize(n+g*.8);}
 vec3 s=P+seed*311.;float cloud=fbm(s*.013),fine=fbm(s*.085),side=1.-smoothstep(.35,.7,abs(n.y));
 float streak=vn(vec3((abs(n.x)>abs(n.z)?s.z:s.x)*.11,s.y*.012,seed*9.));
 vec3 glowing=vec3(0.);float calm=uInk*.62,wetness=0.;vec3 plain=a;
 if(kind==0||kind==4||kind==12){
  a*=mix(.62,1.18,cloud)*mix(.86,1.1,fine);
  a*=mix(1.,mix(.52,1.05,smoothstep(.2,.75,streak)),side*.8);
  float rust=smoothstep(.56,.74,fbm(s*.031+4.))*wear;a=mix(a,vec3(.12,.042,.018)*(.6+fine),rust*.72);
  float chip=smoothstep(bev*1.9+1.,.2,edge+(fine-.42)*bev*5.);
  a=mix(a,kind==12?vec3(.62,.44,.2):vec3(.26,.3,.33),chip*min(1.,wear*1.25));
  gloss=.3+.3*chip;if(kind==12){gloss=.8;shine=34.;}
  if(kind==4){float w=clamp(H.y*.22,5.,9.),l=fract((abs(M.y)>.5?Q.x*H.x:Q.y*H.y)/w),in_=smoothstep(3.,5.,edge);a*=mix(1.,mix(.12,1.15,smoothstep(.35,.6,l)),in_);nd=normalize(nd+V*.5*(l-.3)*in_);}
 }else if(kind==1){
  a*=mix(.55,1.22,cloud)*mix(.78,1.14,fine);
  a*=1.-.35*smoothstep(.7,.82,vn(s*.21));
  a*=1.-.55*side*smoothstep(1.6,.3,seg(P.y,46.));
  a*=mix(1.,mix(.4,1.08,smoothstep(.15,.7,streak)),side*.9);
  float damp=smoothstep(70.,0.,P.y-uWater)*side;a=mix(a,a*vec3(.3,.42,.4),damp);
  float moss=smoothstep(.55,.72,fbm(s*.022+2.))*wear;a=mix(a,vec3(.018,.05,.042)*(.6+fine),moss*.75);
  a=mix(a,a*1.7,smoothstep(bev*1.6,.3,edge+(fine-.5)*6.)*.55);gloss=.12+.4*damp;
 }else if(kind==2&&n.y>.9){
  float seam,x,y;vec2 p=P.xz+uSeed;float h=deckH(p,seam),hx=deckH(p+vec2(.9,0.),x),hz=deckH(p+vec2(0.,.9),y);
  nd=normalize(n-vec3(hx-h,0.,hz-h)*.8);
  float row=floor(p.y/214.);vec2 c=vec2(floor((p.x+mod(row,2.)*132.)/264.),row);float tone=floor(hash(vec3(c,8.))*3.)/2.;
  a*=mix(.8,1.12,tone)*mix(.84,1.12,cloud)*mix(.94,1.05,fine);
  a*=1.-.86*smoothstep(3.4,1.4,seam);a*=1.+.35*smoothstep(6.4,4.6,seam)*smoothstep(3.4,4.4,seam);
  a*=1.-.2*smoothstep(46.,0.,seam)*fbm(vec3(p*.03,4.));
  wetness=smoothstep(.6,.7,fbm(vec3(p*.0052,11.))+uWet);a*=mix(1.,.45,wetness);nd=normalize(mix(nd,n,wetness*.8));gloss=mix(.1,1.1,wetness);shine=mix(20.,120.,wetness);
 }else if(kind==10&&n.y>.9){
  float seam,id,x,y,z;vec2 p=P.xz;float h=slabH(p,seam,id),hx=slabH(p+vec2(1.,0.),x,z),hz=slabH(p+vec2(0.,1.),y,z);
  nd=normalize(n-vec3(hx-h,0.,hz-h)*.6);
  a*=mix(.72,1.2,floor(id*3.)/2.)*mix(.8,1.12,cloud)*mix(.92,1.06,fine);a*=1.-.8*smoothstep(5.,2.,seam);a*=1.-.24*smoothstep(46.,2.,seam);
  wetness=.42+.58*smoothstep(.46,.56,fbm(vec3(p*.006,3.))+uWet);a*=mix(1.,.6,wetness);nd=normalize(mix(nd,n,wetness*.6));gloss=mix(.2,1.,wetness);shine=70.;
 }else if(kind==11){
  a*=mix(mix(.7,1.25,cloud)*mix(.85,1.1,fine),1.,calm);a+=smoothstep(.02,0.,abs(fbm(s*.012)-.5))*wear*.03;if(n.y>.9&&H.x>500.)wetness=.7;
  a=mix(a,vec3(.16,.17,.2),smoothstep(bev*1.4,.2,edge)*.8);gloss=1.1;shine=70.;
 }else if(kind==5){
  float f=pow(1.-max(dot(n,EYE),0.),2.),inner=fbm(s*.05+n*2.);
  a=mix(a*.55,vec3(.75,.93,1.),f*.6+smoothstep(.55,.7,inner)*.3);glowing=a*(.12+.35*f+.25*(Q.y*.5+.5))+a*G.x;gloss=2.2;shine=60.;a=mix(a,vec3(.9,.98,1.),smoothstep(bev*2.,0.,edge)*.8);
 }else if(kind==6){
  float crack=min(abs(vn(s*.055)-.5),abs(vn(s*.055+17.3)-.5)*1.2)*1.7;a*=.6+.8*fine;nd=normalize(n+(vec3(vn(s*.09),vn(s*.09+9.),vn(s*.09+21.))-.5)*1.3);
  glowing=mix(vec3(2.6,.36,.03),vec3(4.,1.9,.4),smoothstep(.09,0.,crack))*smoothstep(.2,.02,crack)*G.x;
 }else if(kind==7){float w=sin((Q.y*H.y*.9+atan(Q.z,Q.x)*1.6)*1.4);a*=.7+.4*w*w;a*=mix(.7,1.1,fine);gloss=.08;}
 else if(kind==8){float w=fbm(s*.05);nd=normalize(n+(vec3(vn(s*.06),0.,vn(s*.06+5.))-.5)*.7);a*=mix(.6,1.15,w);a*=mix(1.,.7,smoothstep(.75,.9,vn(s*.5)));gloss=.06;}
 else a*=mix(.62,1.18,cloud)*mix(.86,1.1,fine);
 bool ground=wetness>0.||kind==2&&n.y>.9||kind==10&&n.y>.9;
 if(!ground&&kind!=11&&kind!=5&&kind!=6)a=mix(a,plain*clamp(dot(a,vec3(.33))/max(dot(plain,vec3(.33)),.001),.55,1.2),calm);
 float key=max(dot(nd,uKey),0.),flat_=max(dot(n,uKey),0.);
 vec3 light=I.rgb*mix(1.,clamp((key+.25)/(flat_+.25),.35,2.1),.85);
 if(!ground){float m=dot(light,vec3(.33))*3.,q=(floor(m)+smoothstep(.32,.68,fract(m))+.12)/(m+.12);light*=mix(1.,q,.6*uInk);}
 vec3 spec=uKeyC*pow(max(dot(normalize(uKey+EYE),nd),0.),shine)*gloss*clamp(dot(I.rgb,vec3(.4)),0.,1.);
 vec3 R=reflect(-EYE,nd);float fres=.04+.5*pow(1.-max(dot(nd,EYE),0.),4.);
 if(gloss>.45)spec+=air(R)*fres*gloss*ao;
 for(int i=0;i<uLamps;i++){
  vec3 d=uLamp[i].xyz-P;float r=length(d),fall=clamp(1.-r/uLamp[i].w,0.,1.);d/=r;if(fall<=0.)continue;
  float cone=uLampC[i].w>0.?smoothstep(uLampC[i].w,mix(uLampC[i].w,1.,.4),d.y):1.;
  vec3 c=uLampC[i].rgb*fall*fall*cone;light+=c*(max(dot(nd,d),0.)*.88+.12)*(.25+.75*ao);
  spec+=c*pow(max(dot(R,d),0.),shine*1.4)*gloss*(ground?.7:2.2);
  if(wetness>0.){vec2 m=vec2(P.x-uLamp[i].x,P.z*${K}-(uLamp[i].z*${K}+uLamp[i].y*${RISE}));m.x+=(vn(vec3(P.xz*.035,float(i)))-.5)*34.;
   float wide=16.+uLamp[i].w*.03,tall=60.+uLamp[i].w*.22,v=exp(-m.x*m.x/(2.*wide*wide))*smoothstep(tall,0.,abs(m.y));
   spec+=uLampC[i].rgb*v*v*(.25+.75*smoothstep(.4,.52,vn(vec3(P.x*.011,P.z*.075,float(i)))))*wetness*.9;}}
 light+=uGround*(.35+.65*ao)*(.6-.4*n.y);
 vec3 c=a*light+spec*mix(vec3(1.),a*3.,kind==12?.8:0.)+glowing;
 c*=mix(vec3(1.),uHaze.rgb,uHaze.a*smoothstep(0.,uWater-1.,P.y));
 c=mix(c,uFog.rgb,uFog.a*smoothstep(uOpen,uOpen-760.,P.z));
  if(uInk>0.&&!ground&&kind!=5&&kind!=6){float thin=smoothstep(2.6,1.1,edge)*step(3.,min(H.x,min(H.y,H.z)));if(uMesh!=0)thin=max(uMesh==3?0.:thin,smoothstep(.3,.16,dot(n,EYE))*step(4.,min(H.x,H.z)));c*=1.-.9*uInk*thin;}
 c=1.-exp(-c*uExpo);c*=mix(uLo,uHi,smoothstep(.015,.42,dot(c,vec3(.25,.6,.15))));c=pow(max(c,0.),vec3(1./2.2));c+=(hash(vec3(gl_FragCoord.xy,1.))-.5)*.022;
 o=vec4(max(c,0.),1.);}`;
// Seamless surfaces for moving things: the lattice wraps, so the tile repeats without a join.
const CLOTH=HEAD+`
uniform vec4 uTile;uniform vec4 uTint,uTint2;uniform vec4 uSea[5];uniform vec4 uWave;out vec4 o;
float h2(vec2 i,float p,float s){i=mod(i,p);uvec2 q=uvec2(ivec2(i)+ivec2(int(s)*57,int(s)*131))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n)/4294967295.;}
float v2(vec2 p,float w,float s){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i,w,s),h2(i+vec2(1,0),w,s),f.x),mix(h2(i+vec2(0,1),w,s),h2(i+1.,w,s),f.x),f.y);}
float fb(vec2 u,float w,float s){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*v2(u*w,w,s);w*=2.;a*=.5;s+=3.;}return r;}
float r2(vec2 u,vec2 f,float s){vec2 p=u*f,i=floor(p),t=p-i;t=t*t*(3.-2.*t);return mix(mix(h2(mod(i,f),4096.,s),h2(mod(i+vec2(1,0),f),4096.,s),t.x),mix(h2(mod(i+vec2(0,1),f),4096.,s),h2(mod(i+1.,f),4096.,s),t.x),t.y);}
float ct,st;
float loop(vec2 u,float w,float s){return .5+(fb(u,w,s)-.5)*ct+(fb(u,w,s+60.)-.5)*st;}
// Long crests that climb to the right, a dark trough before each, torn cream foam along the lip.
vec4 sea(vec2 u,float s){
 ct=cos(6.2832*uWave.w);st=sin(6.2832*uWave.w);u.y=1.-u.y;
 vec2 w=vec2(loop(u,3.,s+1.),loop(u,3.,s+9.))-.5;vec2 q=u+w*.12;
 float force=smoothstep(.36,.62,loop(u,3.,s+23.)),ph=q.y*uWave.x+q.x*uWave.y+w.x*1.5+w.y*.8,aa;
 float claw=1.-abs(2.*r2(q,vec2(13.,9.),s+31.)-1.);claw*=claw;float small_=1.-abs(2.*r2(q,vec2(34.,23.),s+37.)-1.);
 ph+=(claw*.17+small_*.05)*force;aa=fwidth(ph)*.9;
 float f=fract(ph),b=1.-f,n=r2(q,vec2(6.,15.),s+41.),net=1.-abs(2.*r2(q+w*.05,vec2(21.,17.),s+43.)-1.);
 vec3 c=uSea[0].rgb;
 c=mix(c,uSea[1].rgb,smoothstep(-aa,aa,f-.13-.1*n));
 c=mix(c,uSea[2].rgb,smoothstep(-aa,aa,f-.46-.26*(n-.5)+.1*force));
 c=mix(c,uSea[3].rgb,smoothstep(-aa,aa,f-.8-.2*(n-.5)+.14*force-.06));
 float rib=smoothstep(.8,.95,sin((ph+w.y*.5)*6.2832*5.+n*4.))*smoothstep(.3,.5,f)*smoothstep(.95,.8,f);c=mix(c,uSea[3].rgb,rib*.42);
 float body=(.015+uWave.z*force*(.05+.13*n+.07*claw)),lace=body*2.3;
 float foam=smoothstep(-aa,aa,body-b)+smoothstep(-aa,aa,lace-b)*smoothstep(.62,.7,net)*force;
 float fleck=smoothstep(.9,.95,1.-abs(2.*r2(q+w*.1,vec2(9.,13.),s+51.)-1.))*smoothstep(.55,.75,loop(u,5.,s+57.))*.55*uWave.z;
 c=mix(c,uSea[4].rgb*.82+uSea[3].rgb*.18,clamp(fleck,0.,1.)*.6);
 c=mix(c,mix(uSea[4].rgb,uSea[3].rgb,.42*smoothstep(body*.3,body*1.2,b)),clamp(foam,0.,1.)*uSea[4].a);
 c=mix(c,uSea[4].rgb,smoothstep(2.4*aa,0.,f)*smoothstep(-aa,aa,body)*uSea[4].a); // soften the lip where it hangs over the next trough
 return vec4(c,1.);}
void main(){
 vec2 u=gl_FragCoord.xy/uTile.zw;float s=uTile.y;int m=int(uTile.x);
 if(m==3){o=sea(u,s);return;}
 if(m==0){vec2 w=vec2(fb(u,4.,s+1.),fb(u,4.,s+2.));float a=0.,k=1.;
  for(int i=0;i<3;i++){float f=6.*exp2(float(i)),n=v2((u+w*.16)*f+float(i)*.37,f,s+float(i)*5.);a+=k*pow(1.-abs(2.*n-1.),9.-2.*float(i));k*=.55;}
  float body=smoothstep(.3,.75,fb(u,3.,s+9.)),f=clamp(a*mix(.35,1.,body),0.,1.),d=f*uTint.a,b=body*uTint2.a;
  o=vec4(uTint2.rgb*b*(1.-d)+uTint.rgb*d,d+b*(1.-d));
 }else if(m==1){float n=v2(vec2(u.x*34.,u.y*3.),102.,s)*.55+v2(vec2(u.x*70.,u.y*5.),350.,s+3.)*.45;float f=smoothstep(.42,.8,n);vec4 c=mix(uTint2,uTint,f);o=vec4(c.rgb*c.a,c.a);
 }else{float n=fb(u,8.,s),g=smoothstep(.36,.6,n+(h2(floor(u*uTile.zw),4096.,s)-.5)*.22);o=vec4(uTint.rgb*g,g)*uTint.a;}
}`;

// ---- renderer ------------------------------------------------------------------------
let gl,canvas,kit,soft=false,failed=false;
function compile(vs,fs){
 const p=gl.createProgram();p.parts=[];
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);p.parts.push(s)}
 gl.linkProgram(p);return p;
}
function grain(){
 const n=64,data=new Uint8Array(n**3),r=chance(5);for(let i=0;i<data.length;i++)data[i]=r()*256;
 const map=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,map);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,n,n,n,0,gl.RED,gl.UNSIGNED_BYTE,data);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);gl.activeTexture(gl.TEXTURE0);return map;
}
// Resolves once the driver has built the shaders, without holding up the page.
export async function warm(){
 if(!open())return false;
 const ext=gl.getExtension('KHR_parallel_shader_compile'),all=[kit.shadow,kit.glow,kit.paint,kit.tile];
 for(let i=0;ext&&i<900&&gl&&!all.every(p=>gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR));i++)await new Promise(done=>setTimeout(done,8));
 return true;
}
function finish(p){
 if(p.at)return p;
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('kiln: '+[gl.getProgramInfoLog(p),...p.parts.map(s=>gl.getShaderInfoLog(s))].join(' '));
 const names={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){const n=gl.getActiveUniform(p,i).name;names[n.replace('[0]','')]=gl.getUniformLocation(p,n)}
 p.at=names;return p;
}
function open(){
 if(gl&&!gl.isContextLost())return true;
 if(failed)return false;
 canvas=document.createElement('canvas');canvas.width=canvas.height=16;
 gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl){failed=true;return false}
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 soft=/swiftshader|software|basic render|llvmpipe/i.test(String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)));
 gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
 kit={shadow:compile(VERT('shadow'),HEAD+'void main(){}'),glow:compile(VERT('view'),GLOW),paint:compile(VERT('view'),PAINT),
  noise:grain(),tile:compile('#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}',CLOTH),mesh:{},map:null,size:0};
 const list=meshes();
 for(const key in list){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list[key]),gl.STATIC_DRAW);kit.mesh[key]={buffer:b,count:list[key].length/6}}
 return true;
}
export const isSoft=()=>open()&&soft;
// Frees the graphics memory. The next picture opens it again.
export function rest(){if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();gl=null;kit=null}}
function shadowMap(size){
 if(kit.map&&kit.size===size)return;
 if(kit.map){gl.deleteTexture(kit.map);gl.deleteFramebuffer(kit.frame)}
 kit.size=size;kit.map=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,kit.map);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 kit.frame=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,kit.frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,kit.map,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
}
function targets(w,h,samples){
 if(kit.w===w&&kit.h===h)return;
 if(kit.multi){gl.deleteFramebuffer(kit.multi);gl.deleteFramebuffer(kit.flat);gl.deleteRenderbuffer(kit.color);gl.deleteRenderbuffer(kit.depth);gl.deleteTexture(kit.irr)}
 kit.w=w;kit.h=h;kit.multi=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,kit.multi);
 const store=(format,point)=>{const b=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,b);if(samples>1)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,w,h);else gl.renderbufferStorage(gl.RENDERBUFFER,format,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,point,gl.RENDERBUFFER,b);return b};
 kit.color=store(gl.RGBA16F,gl.COLOR_ATTACHMENT0);kit.depth=store(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT);
 kit.irr=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,kit.irr);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 kit.flat=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,kit.flat);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,kit.irr,0);
}
const unit=v=>{const n=hypot(...v);return v.map(a=>a/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function basis(L){const u=unit(cross(Math.abs(L[1])>.99?[1,0,0]:[0,1,0],L)),v=cross(L,u);return new Float32Array([u[0],v[0],L[0],u[1],v[1],L[1],u[2],v[2],L[2]])}
function lights(look,count){
 const key=max(3,round(count*.34)),sky=count-key,out=[],K0=unit(look.key),frame=basis(K0);
 for(let i=0;i<key;i++){
  const r=look.soft*sqrt((i+.5)/key),a=i*2.39996,x=r*cos(a),y=r*sin(a);
  out.push({L:unit([0,1,2].map(j=>K0[j]+frame[j*3]*x+frame[j*3+1]*y)),col:look.keyColor.map(v=>v/key),sky:0});
 }
 for(let i=0;i<sky;i++){
  const y=(i+.5)/sky*.94+.06,r=sqrt(1-y*y),a=i*2.39996+.7;
  out.push({L:[r*cos(a),y,r*sin(a)],col:look.sky.map((v,j)=>(v*y+look.horizon[j]*(1-y))*2/sky),sky:2/sky});
 }
 return out;
}
const MOOD={key:[-.5,.78,-.12],soft:.12,keyColor:[1.5,1.6,1.7],sky:[.5,.6,.7],horizon:[.3,.36,.42],ground:[.05,.07,.08],fog:[.1,.16,.18,0],haze:[1,1,1,0],expo:1.35,water:-1e4,open:-520,wet:-.05,lamps:[],ink:0,lo:[1,1,1],hi:[1,1,1]};
/* Renders a scene. `view` is {x,y,w,h} in stage units (y already flattened by K, h lifts it).
   Returns a generator: run it to the end at once, or a step at a time while the player reads. */
export function* expose(S,view,density,mood={},opt={}){
 const out=document.createElement('canvas');out.width=ceil(view.w*density);out.height=ceil(view.h*density);out.view=view;
 // A lost graphics context takes every buffer with it. Start over with a fresh one, never keep half a picture.
 for(let round=0;round<3&&open();round++)if(yield* bake(out,S,view,density,mood,opt))break;
 return out;
}
function* bake(out,S,view,density,mood,opt){
 const mine=gl,token={},alive=()=>gl===mine&&!gl.isContextLost();
 const look={...MOOD,...mood},ctx=out.getContext('2d'),count=opt.lights||(soft?9:26),samples=soft?1:4;
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(const key in S.sets){const d=S.sets[key];for(let i=0;i<d.length;i+=20)for(let j=0;j<3;j++){if(d[i+15]===9)continue;const e=Math.abs(d[i+4+j])+Math.abs(d[i+8+j])+Math.abs(d[i+12+j]);lo[j]=min(lo[j],d[i+j]-e);hi[j]=max(hi[j],d[i+j]+e)}}
 const mid=lo.map((v,j)=>(v+hi[j])/2),span=hypot(...lo.map((v,j)=>hi[j]-v))/2+4,size=opt.map||(span>400?2048:1024);
 const buffers=[];
 for(const key in S.sets){
  const d=S.sets[key];if(!d.length)continue;
  const vao=gl.createVertexArray(),b=gl.createBuffer(),m=kit.mesh[key];gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);
  for(let i=0;i<5;i++){gl.enableVertexAttribArray(i+2);gl.vertexAttribPointer(i+2,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(i+2,1)}
  buffers.push({vao,b,count:m.count,many:d.length/20,id:['box','drum','prism','ball'].indexOf(key)});
 }
 gl.bindVertexArray(null);
 for(const p of [kit.shadow,kit.glow,kit.paint])finish(p);
 const draw=p=>{for(const b of buffers){gl.uniform1i(p.at.uMesh,b.id);gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,b.count,b.many)}gl.bindVertexArray(null)};
 const list=lights(look,count),limit=opt.tile||1600,tw=min(out.width,limit),th=min(out.height,limit),K0=unit(look.key);
 const depth=[mid[1]*K+mid[2]*RISE,span*1.5+40];
 for(let ty=0;ty<out.height;ty+=th)for(let tx=0;tx<out.width;tx+=tw){
  const lens=[view.x+(tx+tw/2)/density,view.y+(ty+th/2)/density,tw/2/density,th/2/density];
  const aim=p=>{gl.uniform4f(p.at.uView,...lens);gl.uniform2f(p.at.uDeep,...depth)};
  // Other pictures may be drawn between two steps and share the same light buffer.
  // Whoever finds a foreign mark in it collects the light of this tile again, the third time without a pause.
  for(let n=0,again=0;n<list.length||kit.owner!==token;){
   if(kit.owner!==token){kit.owner=token;n=0;again++}
   const light=list[n],first=!n++;
   const sun=basis(light.L);shadowMap(size);targets(tw,th,samples);
   gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,kit.frame);gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);
   let p=kit.shadow;gl.useProgram(p);gl.uniformMatrix3fv(p.at.uSun,false,sun);gl.uniform3f(p.at.uMid,...mid);gl.uniform1f(p.at.uSpan,span);draw(p);
   gl.bindFramebuffer(gl.FRAMEBUFFER,kit.multi);gl.viewport(0,0,tw,th);p=kit.glow;gl.useProgram(p);aim(p);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,kit.map);gl.uniform1i(p.at.uMap,0);
   gl.uniformMatrix3fv(p.at.uSun,false,sun);gl.uniform3f(p.at.uMid,...mid);gl.uniform1f(p.at.uSpan,span);gl.uniform1f(p.at.uSoft,span/size*1.7);
   gl.uniform3f(p.at.uL,...light.L);gl.uniform3f(p.at.uCol,...light.col);gl.uniform1f(p.at.uSky,light.sky);
   if(first){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.colorMask(false,false,false,false);draw(p);gl.colorMask(true,true,true,true)}
   gl.depthFunc(gl.EQUAL);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);draw(p);
   gl.depthMask(true);gl.disable(gl.BLEND);
   if(again<4)yield out;
   if(!alive())return false;
  }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,kit.multi);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,kit.flat);gl.blitFramebuffer(0,0,tw,th,0,0,tw,th,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  if(canvas.width<tw||canvas.height<th){canvas.width=max(canvas.width,tw);canvas.height=max(canvas.height,th)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,tw,th);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const p=kit.paint,at=p.at;gl.useProgram(p);aim(p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,kit.irr);gl.uniform1i(at.uIrr,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,kit.noise);gl.uniform1i(at.uNoise,1);gl.activeTexture(gl.TEXTURE0);
  const lamps=look.lamps.slice(0,24);gl.uniform1i(at.uLamps,lamps.length);
  if(lamps.length){gl.uniform4fv(at.uLamp,lamps.flatMap(l=>[l.x,l.h,l.y,l.r]));gl.uniform4fv(at.uLampC,lamps.flatMap(l=>[...tint(l.c).map(v=>v*(l.p??1)),l.cone||0]))}
  gl.uniform3f(at.uKey,...K0);gl.uniform3f(at.uKeyC,...look.keyColor);gl.uniform3f(at.uSkyC,...look.sky);gl.uniform3f(at.uGround,...look.ground);
  gl.uniform4f(at.uFog,...look.fog);gl.uniform4f(at.uHaze,...look.haze);gl.uniform1f(at.uWater,look.water);gl.uniform1f(at.uExpo,look.expo);gl.uniform1f(at.uOpen,look.open);gl.uniform1f(at.uWet,look.wet);gl.uniform1f(at.uSeed,look.seed||0);gl.uniform1f(at.uInk,look.ink);gl.uniform3f(at.uLo,...look.lo);gl.uniform3f(at.uHi,...look.hi);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);draw(p);gl.disable(gl.BLEND);
  if(!alive())return false;
  ctx.clearRect(tx,ty,tw,th);ctx.drawImage(canvas,0,canvas.height-th,tw,th,tx,ty,tw,th);
  yield out;if(!alive())return false;
 }
 for(const b of buffers){gl.deleteBuffer(b.b);gl.deleteVertexArray(b.vao)}
 return true;
}
export function finishNow(work){let step;do step=work.next();while(!step.done);return step.value}
/* One object on its own, with its contact shadow. The picture carries its own frame:
   draw it with drawImage(p, x+p.view.x, y+p.view.y, p.view.w, p.view.h). */
function studio(build,view,density,mood,opt){
 const S=scene();build(S);
 if(opt.floor!==0)S.box(view.x+view.w/2,(view.y+view.h*.62)/K,-1,view.w*3,view.h*3/K,1,'#000000',{k:9,w:opt.floor??.72});
 return expose(S,view,density,mood,{lights:open()&&soft?8:18,...opt});
}
export const cast=(build,view,density=2,mood={},opt={})=>finishNow(studio(build,view,density,mood,opt));
// The same, but baked in a spare moment. Reading `.picture` early finishes it at once.
export function sprite(build,view,density=2,mood={},opt={}){
 let picture=null;
 const job=later((function*(){return yield* studio(build,view,density,mood,opt)})(),done=>{picture=done});
 return {view,get picture(){if(!picture)settle(job);return picture}};
}
// mode 0: foam net, 1: falling water, 2: grit mask. Colours are [r,g,b,a] in 0..1.
// mode 3 is a wave tile: `sea` = {colors:[trough,deep,body,light,foam], wave:[rows,lean,foam], phase 0..1}.
export function surface(mode,size,c1,c2=[0,0,0,0],seed=1,sea){
 const out=document.createElement('canvas');out.width=out.height=size;
 if(!open())return out;
 const p=finish(kit.tile);
 if(canvas.width<size||canvas.height<size){canvas.width=max(canvas.width,size);canvas.height=max(canvas.height,size)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,size,size);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);
 gl.uniform4f(p.at.uTile,mode,seed,size,size);gl.uniform4f(p.at.uTint,...c1);gl.uniform4f(p.at.uTint2,...c2);if(sea){gl.uniform4fv(p.at.uSea,sea.colors.flat());gl.uniform4f(p.at.uWave,...sea.wave,sea.phase)}gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 out.getContext('2d').drawImage(canvas,0,canvas.height-size,size,size,0,0,size,size);return out;
}
/* Pictures that can wait. A slow clock works through them one light at a time while the
   player is busy elsewhere; anything asked for early is finished on the spot. */
const waiting=[];let clock=0;
function tend(){
 clock=0;
 const job=waiting[0];if(!job){rest();return}
 const step=job.work.next();if(step.done){job.done(step.value);job.ready=true;waiting.shift()}
 clock=setTimeout(tend,waiting.length?14:5000);
}
export function later(work,done){const job={work,done,ready:false};waiting.push(job);clearTimeout(clock);clock=setTimeout(tend,60);return job}
export function settle(job){if(job.ready)return;const i=waiting.indexOf(job);if(i>=0)waiting.splice(i,1);job.done(finishNow(job.work));job.ready=true}
