// Face-local centimetres. Draw the lids and irises on the actual continuous jaw surface.
// At glancing angles the silhouette occludes the far eye without any billboard rotation.
import * as T from 'three';
export function expression(){
 const uniforms={state:{value:new T.Vector4(1,0,0,0)},gaze:{value:new T.Vector2()},heat:{value:0},mouth:{value:new T.Vector2()},fringe:{value:new T.Vector2()}};
 const surface=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`varying vec3 p,n;
 void main(){
   p=position*vec3(1.176,1.286,1.05);n=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 p,n;
 uniform vec4 state;
 uniform vec2 gaze;
 uniform float heat;
 uniform vec2 mouth;
 uniform vec2 fringe;
 float aa;
 float smoothEdge(float d){return 1.-smoothstep(-aa,aa,d);}
 float circ(vec2 p,float r){return smoothEdge(length(p)-r);}
 float segment(vec2 p, vec2 a, vec2 b, float w){
   vec2 u=p-a,v=b-a;
   return smoothEdge(length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-w);
 }
 void main(){
   aa=clamp(.47*max(length(dFdx(p)),length(dFdy(p))),.016,.26);
   vec2 q=p.xy;float side=q.x<0.?-1.:1.;
   vec3 N=normalize(n);
   vec3 pale=vec3(.97,.844,.768),rose=vec3(.726,.486,.472);
   float a=abs(q.x);
   float key=dot(N,normalize(vec3(-.59,.49,.66)));
   vec3 col=mix(rose,pale,.22+.78*smoothstep(-.28,.619,key));
   // Project the mobile fringe tips onto the face in local units, independent of camera roll.
   vec2 f=q-fringe;
   float edge=min(9.7+abs(f.x+1.1)*1.2,11.2+abs(f.x+5.9)*.6);
   edge=min(edge,min(11.2+.55*abs(f.x-7.),12.3+.8*abs(f.x-3.6)));
   float shade=smoothstep(edge-1.3,edge+.97,f.y);
   float temple=smoothstep(7.42,10.74,abs(f.x)-.63)*smoothstep(.9,5.43,f.y);
   col=mix(col,vec3(.70,.42,.40),.3*max(shade,temple));
   col-=vec3(.02,.04,.036)*smoothstep(edge-.11,edge+.13,f.y);
   col=mix(col,vec3(.96,.367,.309),.198*exp(-.097*(a-6.76)*(a-6.76)-.27*(q.y-5.32)*(q.y-5.32)));
   col+=vec3(.034,.027,.034)*exp(-.11*(q.y-2.8)*(q.y-2.8)-.028*q.x*q.x);
   col+=vec3(.128,.071,.051)*segment(q,vec2(side*6.86,5.24),vec2(side*7.26,5.33),.059);
   vec3 liner=vec3(.112,.067,.101);
   float effort=state.y,shut=state.z,smile=state.w;
   vec2 e=vec2(a-5.33,q.y-7.64);
   float x=e.x/4.32;
   float arc=max(0.,1.-x*x),t=clamp(x,-1.,1.);
   float k=state.x;
   float base=.41*t+.08*effort-.17*shut+.095*side*smile;
   float high=base+arc*(1.68-.17*smile-.28*effort)*k+.39*t*effort;
   float low=base-1.36*arc*k+.39*t*effort;
   float fit=1.-smoothstep(.95,1.03,abs(x));
   float brow=3.36+.31*arc+.59*t+effort*(.87*t-.42)+.64*shut-.36*smile+.32*side*smile;
   col=mix(col,vec3(.266,.126,.135),fit*smoothEdge(abs(e.y-brow)-(.1+.16*arc)));
   col=mix(col,vec3(.68,.31,.29),.47*fit*smoothEdge(abs(e.y-high-.99)-.085));
   col=mix(col,vec3(.79,.372,.339),.27*fit*smoothEdge(abs(e.y-high-.36)-.69));
   float mask=fit*smoothEdge(max(e.y-high,low-e.y))*smoothstep(.0,.22,k);
   vec3 white=mix(vec3(.67,.555,.578),vec3(1.,.984,.941),smoothstep(.22,.94,high-e.y));
   vec2 v=(vec2(q.x-side*4.89,e.y-.12)-gaze)*.87;
   float iris=length(v*vec2(1.,.87));
   vec3 gold=mix(vec3(.852,.267,.063),vec3(.183,.045,.06),smoothstep(-1.1,.86,v.y));
   gold+=vec3(.183,.293,.036)*smoothEdge(iris-1.49)*smoothstep(.0,.79,-v.y);
   float spoke=sin(31.*atan(v.y,v.x)+3.*iris)*sin(7.*atan(v.y,v.x)-iris);
   gold+=vec3(.147,.109,.052)*spoke*smoothstep(.67,1.24,iris)*smoothstep(-.31,.72,-v.y);
   gold+=vec3(.123,.188,.1)*smoothEdge(abs(iris-1.33)-.06)*smoothstep(0.,.39,-v.y);
   gold=mix(gold,vec3(.173,.063,.079),smoothstep(1.52,1.78,iris));
   gold=mix(gold,liner,circ(v*vec2(1.32,.79),.64));
   gold=mix(gold,vec3(.988,.706,.351),circ(v-vec2(.39,-1.13),.47));
   vec3 eye=mix(white,gold,smoothEdge(iris-1.79));
   eye=mix(eye,vec3(1.,1.,.993),circ(v-vec2(-.99,.50),.296)+circ(v-vec2(.92,-.54),.154));
   // The reflected streak traverses both corneas together as the iris catches the incoming shot.
   float glint=abs(v.y-.21*v.x+1.68-2.2*smile);
   eye+=vec3(.98,.42,.073)*smoothEdge(glint-.082)*heat*smoothstep(.32,.74,smile)*smoothEdge(iris-1.73);
   eye=mix(eye,vec3(.99,.78,.48),circ(v-vec2(-.42,-1.53),.137));
   eye*=1.-.28*(1.-smoothstep(.1,.84,high-e.y));
   col=mix(col,eye,mask);
   float line=fit*smoothEdge(abs(e.y-high-.16)-(.169+.243*arc+.134*t));
   line=max(line,segment(e,vec2(3.02,.87+.2*effort),vec2(4.94,1.22+.36*effort),.111)*k);
   line=max(line,segment(e,vec2(3.15,.81+.22*effort),vec2(4.35,.41+.42*effort),.211)*k);
   line=max(line,.75*fit*smoothstep(-.87,.58,x)*smoothEdge(abs(e.y-low)-.094));
   line=max(line,segment(e,vec2(3.14,low),vec2(3.47,low-.27),.079)*k);
   line=max(line,segment(e,vec2(3.48,1.04+.21*effort),vec2(4.12,1.53+.27*effort),.103)*k);
   line=max(line,segment(e,vec2(2.76,low-.03),vec2(2.95,low-.3),.063)*k);
   line=max(line,segment(e,vec2(1.96,high+.27),vec2(3.31,high+.29),.209)*k);
   col=mix(col,liner,line);
   col=mix(col,vec3(.707,.293,.234),segment(e,vec2(1.82,-1.29),vec2(2.6,-1.13),.07)*k*.46);
   col=mix(col,vec3(.978,.586,.418),segment(q,vec2(-.32,4.48),vec2(.04,4.12),.119));
   col=mix(col,vec3(1.),segment(q,vec2(-.21,4.84),vec2(-.04,5.29),.178));
   float m=q.x/(1.67+.31*smile);
   float lip=q.y-1.34-(.173+.271*smile-.17*effort)*m*m+(.03+.062*smile)*m;
   float width=.050+(.049+.41*shut+.26*mouth.x)*max(0.,1.-m*m);
   col=mix(col,vec3(.435,.188,.19),smoothEdge(abs(lip)-width)*smoothEdge(abs(m)-1.));
   col=mix(col,vec3(1.,.929,.837),smoothEdge(abs(lip-.129)-.094)*smoothEdge(abs(m)-.75)*mouth.x);
   col=mix(col,vec3(.722,.118,.101),mouth.y*segment(q,vec2(-6.24,4.37),vec2(-8.91,5.23),.062));
   col=mix(col,vec3(1.,.934,.87),segment(q,vec2(-.41,1.09),vec2(.21,1.07),.12));
   col=mix(rose,col,smoothstep(3.,6.,p.z));
   float rim=1.-smoothstep(.06,.57,abs(N.z));
   col+=heat*vec3(.51,.121,.019)*clamp(.082-.24*N.x+.91*rim,0.,1.);
   gl_FragColor=vec4(col,1.);
 }`});
 function animate(p,t,effort,flinch,narrow,smile,look,light,near,bangs,hair){
  uniforms.fringe.value.set(14.6*(bangs.y+hair.y)-7.2*(bangs.z+hair.z),-14.6*(bangs.x+hair.x));
  const blink=Math.max(0,1-Math.abs(t%3.84-3.49)*13.2);
  const pain=Math.min(1,Math.max(flinch,blink*(1-effort)*(1-smile),narrow*.93));
  uniforms.state.value.set(Math.max(.024,1-.97*pain),effort,flinch,smile);
  uniforms.gaze.value.set(.62*look,.06+.126*smile-.28*flinch);
  uniforms.mouth.value.set(Math.min(1,flinch+.83*near*effort),p.hp<p.max*.58?.87:0);
  uniforms.heat.value=light
 }
 return {surface,animate}
}
