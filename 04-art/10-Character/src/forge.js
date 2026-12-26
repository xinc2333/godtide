// Shape tools for the cast. Every mesh is a formula: lofts, swept locks, chamfered
// plates and panels laid over a parametric surface. There are no vertex tables.
import * as T from 'three';
const {sin,cos,PI,abs,min,max,hypot,sign,sqrt}=Math,TAU=2*PI;
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=t=>t*t*(3-2*t);
export const bump=(x,w)=>Math.exp(-x*x/(w*w));
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const unit=a=>{const l=hypot(...a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,1,0]};
// Rows are [t, ...values]. The curve meets every row and never overshoots between them.
export function track(rows){
 if(rows[0][0]>rows.at(-1)[0])rows=rows.slice().reverse();
 const n=rows.length,w=rows[0].length,out=new Array(w-1);
 const slope=rows.map((r,i)=>r.map((v,k)=>{
  if(!k||!i||i===n-1)return 0;
  const a=(v-rows[i-1][k])/(r[0]-rows[i-1][0]),b=(rows[i+1][k]-v)/(rows[i+1][0]-r[0]);
  return a*b>0?2*a*b/(a+b):0
 }));
 for(const [i,j] of [[0,1],[n-1,n-2]])for(let k=1;k<w;k++)slope[i][k]=(rows[j][k]-rows[i][k])/(rows[j][0]-rows[i][0]);
 return t=>{
  let i=1;while(i<n-1&&t>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],h=b[0]-a[0],u=clamp((t-a[0])/h),v=1-u;
  const p=(1+2*u)*v*v,q=u*v*v*h,r=u*u*(3-2*u),s=-u*u*v*h;
  for(let k=1;k<w;k++)out[k-1]=p*a[k]+q*slope[i-1][k]+r*b[k]+s*slope[i][k];
  return out
 }
}
// Smooth path through control points of any dimension, t in 0..1.
export function curve(pts){
 const n=pts.length-1;
 return t=>{
  const f=clamp(t)*n,i=min(n-1,Math.floor(f)),u=f-i,b=pts[i],c=pts[i+1],a=pts[i-1]||b,d=pts[i+2]||c;
  return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u))
 }
}
const power=(x,e)=>sign(x)*abs(x)**(2/e);
// Garment section: rows of [y, half width, front, back, centre z, squareness]. u counts turns from +Z to +X.
export function section(rows,warp){
 const at=track(rows);
 return (u,y,lift=0)=>{
  const [w,f,b,z=0,e=2]=at(y),a=u*TAU,c=cos(a),p=[power(sin(a),e)*(w+lift),y,z+power(c,e)*((c>0?f:b)+lift)];
  return warp?warp(p,u,y):p
 }
}
export function forge(kind=0){
 const P=[],N=[],C=[],K=[],I=[];let M=null,turned=false;
 const F={kind};
 function put(p,n,c){
  let [x,y,z]=p,[a,b,d]=n;
  if(M){
   const m=M;[x,y,z]=[m[0]*x+m[1]*y+m[2]*z+m[9],m[3]*x+m[4]*y+m[5]*z+m[10],m[6]*x+m[7]*y+m[8]*z+m[11]];
   [a,b,d]=unit([m[0]*a+m[1]*b+m[2]*d,m[3]*a+m[4]*b+m[5]*d,m[6]*a+m[7]*b+m[8]*d])
  }
  P.push(x,y,z);N.push(a,b,d);C.push(c>>16,(c>>8)&255,c&255);K.push(F.kind);return K.length-1
 }
 const tri=(a,b,c)=>turned?I.push(a,c,b):I.push(a,b,c);
 function face(pts,c,n=unit(cross(diff(pts[1],pts[0]),diff(pts[2],pts[0])))){
  const k=pts.map(p=>put(p,n,c));for(let i=2;i<k.length;i++)tri(k[0],k[i-1],k[i])
 }
 function frame(x,y,z,o,draw){
  const old=M,was=turned;
  if(old){
   const m=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)m.push(old[3*r]*x[c]+old[3*r+1]*y[c]+old[3*r+2]*z[c]);
   for(let r=0;r<3;r++)m.push(old[3*r]*o[0]+old[3*r+1]*o[1]+old[3*r+2]*o[2]+old[9+r]);M=m
  }else M=[...x,...y,...z,...o];
  const m=M,det=m[0]*(m[4]*m[8]-m[5]*m[7])-m[1]*(m[3]*m[8]-m[5]*m[6])+m[2]*(m[3]*m[7]-m[4]*m[6]);
  turned=det<0;draw();M=old;turned=was
 }
 Object.assign(F,{
  // Euler XYZ like three.js; scale may mirror.
  at(x,y,z,rx,ry,rz,draw,sx=1,sy=sx,sz=abs(sx)){
   const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
   frame([c*e*sx,-c*f*sy,d*sz],[(a*f+b*e*d)*sx,(a*e-b*f*d)*sy,-b*c*sz],[(b*f-a*e*d)*sx,(b*e+a*f*d)*sy,a*c*sz],[x,y,z],draw)
  },
  mirror(draw){draw(1);frame([-1,0,0],[0,1,0],[0,0,1],[0,0,0],()=>draw(-1))},
  // Local frame on a surface: +Z is the outward normal, +Y runs up the cloth.
  on(S,u,v,draw,lift=0,roll=0){
   const n=normal(S,u,v),p=mad(S(u,v),n,lift),d=diff(S(u,v+.01),S(u,v-.01));
   let y=unit(mad(d,n,-(d[0]*n[0]+d[1]*n[1]+d[2]*n[2]))),x=cross(y,n);
   if(roll){const c=cos(roll),s=sin(roll);[x,y]=[x.map((q,i)=>q*c+y[i]*s),y.map((q,i)=>q*c-x[i]*s)]}
   frame([x[0],y[0],n[0]],[x[1],y[1],n[1]],[x[2],y[2],n[2]],p,draw)
  },
  face,
  // Smooth grid. vs may list the exact rows, colours change crisply between them.
  sheet(f,nu,vs,c,{closed=false,flip=false,us,tag}={}){
   if(!Array.isArray(vs)){const n=vs;vs=Array.from({length:n+1},(_,j)=>j/n)}
   const w=closed?nu:nu+1,h=vs.length,g=[];
   for(const v of vs)for(let i=0;i<w;i++)g.push(f(us?us(i/nu):i/nu,v));
   const nrm=g.map((p,k)=>{
    const j=k/w|0,i=k%w,l=closed?(i+w-1)%w:max(0,i-1),r=closed?(i+1)%w:min(w-1,i+1);
    let u=diff(g[j*w+r],g[j*w+l]),v=diff(g[min(h-1,j+1)*w+i],g[max(0,j-1)*w+i]);
    if(hypot(...u)<1e-4)u=diff(g[(j?j-1:1)*w+r],g[(j?j-1:1)*w+l]);
    const n=unit(cross(u,v));return flip?n.map(q=>-q):n
   });
   const paint=typeof c==='function'?c:Array.isArray(c)?(u,v,p,j)=>col(j):()=>c;
   const col=j=>Array.isArray(c)?c[min(c.length-1,j-1)]:0,kind=F.kind;
   const row=(j,q)=>Array.from({length:w},(_,i)=>{const k=j*w+i;if(tag)F.kind=tag(i/nu,vs[j]);return put(g[k],nrm[k],paint(i/nu,vs[j],g[k],q))});
   let last=row(0,1);
   for(let j=1;j<h;j++){
    const top=row(j,j);
    for(let i=0;i<nu;i++){
     const a=last[i],b=last[(i+1)%w],d=top[i],e=top[(i+1)%w];
     if(flip){tri(a,d,b);tri(b,d,e)}else{tri(a,b,d);tri(b,e,d)}
    }
    last=j<h-1&&col(j+1)!==col(j)?row(j,j+1):top
   }
   F.kind=kind
  },
  loft(S,n,ys,c,opt){F.sheet(S,n,ys,c,{closed:true,...opt})},
  // Raised quad on a surface with a bevelled border. Corners run bottom-left, bottom-right, top-right, top-left.
  panel(S,q,h,c,{nu=5,nv=4,e=.28,side=c,base=-.12}={}){
   const uv=(s,t)=>[0,1].map(k=>lerp(lerp(q[0][k],q[1][k],s),lerp(q[3][k],q[2][k],s),t));
   const pt=(s,t,l)=>{const [u,v]=uv(s,t);return mad(S(u,v),normal(S,u,v),l)};
   const du=min(.45,e/max(.1,hypot(...diff(pt(1,.5,0),pt(0,.5,0))))),dv=min(.45,e/max(.1,hypot(...diff(pt(.5,1,0),pt(.5,0,0)))));
   const k=[];
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=lerp(du,1-du,i/nu),t=lerp(dv,1-dv,j/nv),[u,v]=uv(s,t),n=normal(S,u,v);k.push(put(mad(S(u,v),n,h),n,c))}
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;tri(k[a],k[a+1],k[a+nu+1]);tri(k[a+1],k[a+nu+2],k[a+nu+1])}
   const loop=[];
   for(let i=0;i<nu;i++)loop.push([i/nu,0]);for(let j=0;j<nv;j++)loop.push([1,j/nv]);
   for(let i=nu;i>0;i--)loop.push([i/nu,1]);for(let j=nv;j>0;j--)loop.push([0,j/nv]);
   const inset=([s,t])=>pt(lerp(du,1-du,s),lerp(dv,1-dv,t),h);
   loop.forEach((a,i)=>{const b=loop[(i+1)%loop.length];face([pt(...a,base),pt(...b,base),inset(b),inset(a)],side)})
  },
  // Strap, seam or piping along a path of [u,v] on a surface.
  rib(S,path,w,h,c,{n=path.length*4,round=false,closed=false,side=c}={}){
   const f=curve(path),g=[];
   for(let i=0;i<=n;i++){
    const t=i/n,[u,v]=f(t),a=S(...f(max(0,t-.01))),b=S(...f(min(1,t+.01))),m=normal(S,u,v);
    g.push([S(u,v),m,unit(cross(m,unit(diff(b,a))))])
   }
   if(closed)g[n]=g[0];
   const half=w/2,row=([p,m,x],lift,k,q,color)=>put(mad(mad(p,m,lift),x,k*half),q,color);
   const strip=(a,b)=>{for(let i=0;i<n;i++){tri(a[i],a[i+1],b[i]);tri(a[i+1],b[i+1],b[i])}};
   if(round){
    const l=g.map(r=>row(r,-.05,1,r[2],c)),m=g.map(r=>row(r,h,0,r[1],c)),r=g.map(r=>row(r,-.05,-1,r[2].map(q=>-q),c));
    strip(r,m);strip(m,l)
   }else{
    const at=(lift,k,q,color)=>g.map(r=>row(r,lift,k,q(r),color)),up=r=>r[1],out=r=>r[2],back=r=>r[2].map(q=>-q);
    strip(at(h,-.92,up,c),at(h,.92,up,c));strip(at(h,.92,out,side),at(-.05,1,out,side));strip(at(-.05,-1,back,side),at(h,-.92,back,side));
    if(!closed)for(const [r,s] of [[g[0],-1],[g[n],1]]){const e=[mad(mad(r[0],r[1],-.05),r[2],-half*s),mad(mad(r[0],r[1],h),r[2],-half*.92*s),mad(mad(r[0],r[1],h),r[2],half*.92*s),mad(mad(r[0],r[1],-.05),r[2],half*s)];face(e,side)}
   }
  },
  // Polygon in XY extruded along Z with a chamfer. Points run counter-clockwise.
  plate(c,poly,d,b=.15,{x=0,y=0,z=0,back=true,edge=c,side=c}={}){
   const n=poly.length,inner=poly.map((p,i)=>{
    const a=poly[(i+n-1)%n],q=poly[(i+1)%n],u=unit([p[0]-a[0],p[1]-a[1],0]),v=unit([q[0]-p[0],q[1]-p[1],0]);
    const m=[-u[1]-v[1],u[0]+v[0]],k=b/max(.35,1+u[0]*v[0]+u[1]*v[1]);return [p[0]+m[0]*k,p[1]+m[1]*k]
   });
   const at=(p,q)=>[p[0]+x,p[1]+y,z+q],h=d/2,caps=n===4||n===3?null:T.ShapeUtils.triangulateShape(inner.map(p=>new T.Vector2(...p)),[]);
   const cap=(q,s)=>{
    if(!caps)return face((s>0?inner:inner.slice().reverse()).map(p=>at(p,q)),c,[0,0,s]);
    const k=inner.map(p=>put(at(p,q),[0,0,s],c));for(const [i,j,l] of caps)s>0?tri(k[i],k[j],k[l]):tri(k[i],k[l],k[j])
   };
   cap(h,1);if(back)cap(-h,-1);
   for(let i=0;i<n;i++){
    const j=(i+1)%n;
    face([at(poly[i],h-b),at(poly[j],h-b),at(inner[j],h),at(inner[i],h)],edge);
    face([at(poly[i],back?b-h:-h),at(poly[j],back?b-h:-h),at(poly[j],h-b),at(poly[i],h-b)],side);
    if(back)face([at(inner[i],-h),at(inner[j],-h),at(poly[j],b-h),at(poly[i],b-h)],edge)
   }
  },
  box(c,x,y,z,w,h,d,b=min(w,h,d)*.18,opt){const a=w/2,q=h/2;F.plate(c,[[-a,-q],[a,-q],[a,q],[-a,q]],d,b,{x,y,z,...opt})},
  // Octagonal slab: the house shape for armour and buckles.
  slab(c,x,y,z,w,h,d,k=min(w,h)*.22,b=min(d*.3,.4),opt){
   const a=w/2,q=h/2;F.plate(c,[[k-a,-q],[a-k,-q],[a,k-q],[a,q-k],[a-k,q],[k-a,q],[-a,q-k],[-a,k-q]],d,b,{x,y,z,...opt})
  },
  // Rings of points joined by flat facets, for armour whose outline changes along its length.
  prism(rings,c,{caps=true,flat=true}={}){
   const n=rings[0].length,mid=r=>r.reduce((a,p)=>mad(a,p,1/n),[0,0,0]),axis=diff(mid(rings.at(-1)),mid(rings[0])),r0=rings[0];
   let turn=0;for(let i=0;i<n;i++){const q=cross(diff(r0[i],mid(r0)),diff(r0[(i+1)%n],mid(r0)));turn+=q[0]*axis[0]+q[1]*axis[1]+q[2]*axis[2]}
   if(turn<0)rings=rings.map(r=>r.slice().reverse());
   const col=typeof c==='function'?c:()=>c;
   for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,q=[rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]];
    face(q,col(i,j),unit(cross(diff(q[2],q[0]),diff(q[3],q[1]))))
   }
   if(caps){face(rings[0].slice().reverse(),col(-1,0),unit(cross(diff(rings[0][2],rings[0][0]),diff(rings[0][1],rings[0][0]))));const e=rings.at(-1);face(e,col(-1,rings.length),unit(cross(diff(e[1],e[0]),diff(e[2],e[0]))))}
  },
  // Turned part facing +Z. Rows are [radius, z, colour of the band that ends here].
  drum(rows,n=16,x=0,y=0,z=0){
   for(let j=1;j<rows.length;j++){
    const [r0,z0]=rows[j-1],[r1,z1,c]=rows[j],l=hypot(r1-r0,z1-z0)||1,nr=(z1-z0)/l,nz=(r0-r1)/l,k=[];
    for(let i=0;i<=n;i++){const a=i*TAU/n,s=cos(a),t=sin(a);k.push(put([x+s*r0,y+t*r0,z+z0],[s*nr,t*nr,nz],c),put([x+s*r1,y+t*r1,z+z1],[s*nr,t*nr,nz],c))}
    for(let i=0;i<n;i++){const a=2*i;if(r0>1e-6)tri(k[a],k[a+2],k[a+1]);if(r1>1e-6)tri(k[a+1],k[a+2],k[a+3])}
   }
  },
  // Tapered member along a path. size(t) gives half width and half thickness, up(t,p) the thickness direction.
  sweep(path,size,up,c,{m=10,ring=ROUND,cap=false,tag}={}){
   const f=typeof path==='function'?path:curve(path);
   const rows=Array.from({length:m+1},(_,j)=>{
    const t=j/m,p=f(t),d=unit(diff(f(min(1,t+.02)),f(max(0,t-.02)))),w=typeof up==='function'?up(t,p):up;
    const side=unit(cross(d,w)),n=cross(side,d),[a,b]=size(t);
    return {p,side,n,a,b}
   });
   const k=ring.length;
   F.sheet((u,v)=>{const r=rows[round(v*m)],q=ring[round(u*k)%k];return mad(mad(r.p,r.side,q[0]*r.a),r.n,q[1]*r.b)},k,m,c,{closed:true,flip:true,tag:tag&&(u=>tag(ring[round(u*k)%k][0]))});
   if(cap)for(const [r,s] of [[rows[0],1],[rows[m],-1]]){const e=ring.map(q=>mad(mad(r.p,r.side,q[0]*r.a),r.n,q[1]*r.b));face(s>0?e:e.reverse(),typeof c==='number'?c:c(0,s>0?0:1,r.p))}
  },
  mesh(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));
   g.setAttribute('color',new T.BufferAttribute(new Uint8Array(C),3,true));g.setAttribute('strand',new T.BufferAttribute(new Float32Array(K),1));
   g.setIndex(new T.BufferAttribute(new Uint16Array(I),1));g.computeBoundingSphere();return g
  }
 });
 return F
}
const {round}=Math;
export const ROUND=Array.from({length:8},(_,i)=>[cos(i*PI/4),sin(i*PI/4)]);
// Hair section: a full outer bow with a soft ridge and a nearly flat inside.
export const LOCK=[[1,-.12],[.72,.55],[.3,.94],[-.12,1.04],[-.52,.78],[-.86,.34],[-1,-.12],[0,-.34]];
export const FLAT=[[1,-1],[1,1],[-1,1],[-1,-1]];
export function normal(S,u,v){
 const p=S(u,v);return unit(cross(diff(S(u+.002,v),p),diff(S(u,v+.01),p)))
}
