// Continuous sleeve from the upper arm to the wrist. The cross sections follow
// the two IK bones with a round elbow transition and fold toward the inside of the bend.
import * as T from 'three';
const shader=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{heat:{value:0}},
 vertexShader:`varying vec3 n;varying vec2 v;
 void main(){v=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n;varying vec2 v;uniform float heat;
 void main(){
  vec3 N=normalize(n);
  float d=dot(N,normalize(vec3(-.46,.71,.53)));
  float side=acos(clamp(v.x,-1.,1.))*.159155,h=v.y;
  vec3 c=vec3(.125,.14,.18);
  if(h<.25)c=vec3(.98,.965,.918);
  if(abs(h-.262)<.026)c=vec3(1.,.35,.137);
  if(abs(h-.56)<.022||abs(h-.625)<.022)c=vec3(.98,.965,.918);
  if(abs(h-.8)<.022)c=vec3(1.,.35,.137);
  if(h>.87)c=vec3(.071,.078,.115)+.026*smoothstep(.42,.63,fract(34.*side));
  if(abs(side-.27)<.007&&h>.31&&h<.68)c*=.55;
  if(abs(side-.25)<.004&&h>.31&&h<.68)c+=.055;
  if(side<.097&&h>.33&&h<.478){
   c=vec3(.066,.073,.102);
   if(side<.066&&h>.367&&h<.434)c=vec3(1.,.35,.137);
   if(side<.012&&h>.413)c=vec3(.12,.135,.15);
  }
  float rim=1.-smoothstep(.01,.37,abs(N.z));
  vec3 outColor=c*mix(vec3(.68,.67,.75),vec3(1.02,1.,.96),smoothstep(.085,.154,d));
  outColor+=vec3(.055,.063,.071)*smoothstep(.81,.92,d);
  outColor+=vec3(.111,.17,.24)*rim*smoothstep(-.4,.34,N.y+N.x);
  outColor+=vec3(.65,.164,.036)*heat*(rim*.65+.39*max(0.,-N.x));
  gl_FragColor=vec4(outColor,1.);
 }`
});
const V=(...v)=>new T.Vector3(...v);
export function sleeve(body,arm,s,heat){
 const {upper,lower,hand}=arm;
 const radii=[4.4,5.2,5.75,5.95,6,6,5.95,5.9,5.9,5.85,5.8,5.8,5.9,6.05,6.1,6.15,6.1,6,5.95,5.9,5.45,5.35,5.3,4.9];
 const rows=radii.length,n=24,index=[],coords=[];
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(rows*n*3),3);
 const sn=[],cs=[];
 for(let i=0;i<n;i++){sn.push(Math.sin(2*Math.PI*i/n));cs.push(Math.cos(2*Math.PI*i/n))}
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const u=j*n+i,v=j*n+(i+1)%n;
  coords.push(cs[i],j/(rows-1));
  if(j)index.push(u-n,u,v,v,v-n,u-n)
 }
 geo.setIndex(index);geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
 shader.uniforms.heat=heat;
 const coat=new T.Mesh(geo,shader);
 coat.frustumCulled=false;body.add(coat);
 let flutter=0,last=0;
 arm.fold=(t,flinch,dynamic)=>{
  const start=upper.position,elbow=lower.position.clone().applyQuaternion(upper.quaternion).add(start);
  const end=V(3.73,0,0).applyQuaternion(hand.quaternion).add(hand.position)
    .applyQuaternion(lower.quaternion).applyQuaternion(upper.quaternion).add(elbow);
  const a=elbow.clone().sub(start).normalize(),b=end.clone().sub(elbow).normalize();
  const theta=Math.acos(T.MathUtils.clamp(a.dot(b),-.9999,.9999));
  const axis=a.clone().cross(b).normalize();
  const tangent=V(s,.02,-.035).addScaledVector(a,-s*a.x-.02*a.y+.035*a.z).normalize();
  if(last===0||t<last||t-last>.25)flutter=dynamic;
  else flutter+=(dynamic+.5*flinch-flutter)*(1-Math.exp(-18*(t-last)));
  last=t;
  for(let j=0;j<rows;j++){
   const q=j/(rows-1),blend=T.MathUtils.smoothstep(q,.27,.75);
   const mat=new T.Quaternion().setFromAxisAngle(axis,theta*blend);
   const dir=a.clone().applyQuaternion(mat);
   const cross=tangent.clone().applyQuaternion(mat);
   const up=dir.clone().cross(cross).normalize();
   const center=start.clone().lerp(elbow,q*2).lerp(elbow.clone().lerp(end,q*2-1),blend);
   const bend=Math.sin(blend*Math.PI);
   const crease=bend*(.7+.43*theta);
   if(j===0)center.addScaledVector(a,-2.2);
   for(let i=0;i<n;i++){
    const radial=cross.clone().multiplyScalar(cs[i]).addScaledVector(up,sn[i]);
    const inside=radial.dot(b)-radial.dot(a);
    const tuck=1.54*Math.max(0,inside)*crease;
    const fold=Math.sin(j*2.14+cs[i]*2.35+sn[i]*.83+flutter)*(.14+.64*crease);
    const r=radii[j]*.84+fold-tuck+.32*flutter*bend;
    const p=radial.multiplyScalar(r).add(center);
    pos.setXYZ(j*n+i,p.x,p.y,p.z)
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
}
