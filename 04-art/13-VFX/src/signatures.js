/* Weapon-specific realtime lighting and geometry. World Y is projected at the floor; vertical
   heights stay in screen space. All visual cues read the clocks used by the simulation. */
// Mirrors projectiles.gravity, including its strict centre-distance test.
// Crown and damage immunity are independent of displacement immunity.
export function pullState(well,enemy){
 const distance=Math.hypot(well.x-enemy.x,well.y-enemy.y);
 if(enemy.dead||well.t<=0||distance>=285)return null;
 if(enemy.boss||enemy.seal)return 'fixed';
 return distance===0?'centred':'pull';
}
const Signatures=({g,glow,ring,line,polygon,corona,streak,clamp,K})=>{
 const {sin,cos,PI,min,max,abs,floor,atan2,hypot,pow}=Math,TAU=PI*2;
 const amber='#ff9136',ivory='#fff8ca',cyan='#5ae9ff',blue='#5f93ff',purple='#bd7eff';
 const noise=i=>{let x=sin(i*13.236+31.754)*77571.232;return x-floor(x)};
 function radiance(r,p,c,opacity=1){
  for(let i=0;i<2;i++){
   const k=i?1:.94;
   ring(0,0,r*k,c,1.4,r*k,p+i*PI*.62,p+i*PI*.62+PI*1.2)
  }
  for(let j=0;j<12;j++){
   const a=TAU*j/12+p*.65,cc=cos(a),s=sin(a),d=j%3?1.04:1.13;
   line(r*.952*cc,r*.952*s,r*d*cc,r*d*s,c,j%3?1.2:2.8)
  }
 }
 function vortex(v,t,detail,enemies=[],danger=false){
  const alpha=clamp(v.t*4)*(danger?.67:1),spin=t*2;
  g.save();g.translate(v.x,v.y*K);g.scale(1,K);g.globalAlpha=alpha;
  const skin=g.createRadialGradient(0,0,0,0,0,174);
  for(const [d,c] of [[0,'#100e23'],[.27,'#270c44ee'],[.31,'#9a67c9c9'],[.54,'#653b9c80'],[1,'#26102a00']])skin.addColorStop(d,c);
  g.fillStyle=skin;g.fillRect(-174,-174,348,348);
  // Open arcs reserve continuous outlines and filled tracks for incoming fire.
  const count=detail&&!danger?6:4;
  for(let j=0;j<count;j++){
   const a=TAU*j/count-spin,d=(v.t*1.8+j*.29)%1;
   const radius=50+98*d*d;
   g.globalAlpha=alpha*(1-.62*d);
   ring(0,0,radius,j%2?purple:ivory,3,radius,a,a+.8);
   ring(0,0,55,purple,5,55,a,a+.63);
  }
  g.globalAlpha=alpha;
  if(v.fieldId)for(let j=0;j<8;j++){
   const a=j*PI/4;
   ring(0,0,192,'#d9abff',3,192,a-.17,a+.17);
  }
  for(const enemy of enemies){
   const state=pullState(v,enemy);
   if(!state)continue;
   const x=enemy.x-v.x,y=enemy.y-v.y,d=hypot(x,y),radius=enemy.r+16;
   g.save();g.translate(x,y);
   if(state==='fixed'){
    for(const side of [-1,1]){
     const edge=side*radius;
     line(edge,-18,edge,18,'#27142f',12);line(edge,-18,edge,18,amber,6);
     line(edge-10,-14,edge+10,14,ivory,4);
    }
   }else if(state==='centred'||d<radius+20){
    for(const side of [0,PI])ring(0,0,radius,'#fee2a3',4,radius,side-.42,side+.42);
   }else{
    g.rotate(atan2(-y,-x));
    const length=d-radius;
    line(radius,0,d,0,'#211530',7);line(radius,0,d,0,purple,3);
    const offset=radius+(length-16)*(1-v.t*2.1%1);
    polygon([offset,-10,offset+16,0,offset,10,offset+5,0],ivory,'#321948',2);
   }
   g.restore();
  }
  g.restore()
 }
 function launch(x,y,dx,dy,u,detail){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(1-u*2.31);
  const a=atan2(y-dy,x-dx),d=hypot(x-dx,y-dy);
  g.translate(dx,dy);g.rotate(a);
  const gradient=g.createLinearGradient(0,0,d||1,0);
  gradient.addColorStop(0,'#ff620008');gradient.addColorStop(.66,'#ff883ce0');gradient.addColorStop(1,ivory);
  polygon([0,-2,d,-24,d+41,0,d,22],gradient);
  for(let j=0;j<(detail?25:7);j++){
   let q=(noise(j+.2)+u)%1,l=(noise(j*1.632)-.5)*120;
   line(d*q-46,l,d*q,l,j%2?amber:ivory,1.6)
  }
  g.restore()
 }
 function cleave(o,u,t,detail){
  const {x,y,sx,sy,a}=o,r=287;
  launch(x,y,sx,sy*K,u,detail);
  const a1=clamp(1-u),charge=1-(1-clamp(u*3.51))**2;
  g.save();g.translate(x,y);
  const n=detail?11:7;
  for(let i=0;i<n;i++){
   const b=TAU*i/n+a+u*.3,d=r*(.55+.449*charge);
   const px=cos(b)*d,py=sin(b)*d*K;
   const life=clamp(1-u*1.15),k=life*charge;
   if(k<=0)continue;
   g.save();g.translate(px,py);g.rotate(.16*cos(b));
   const h=(101+noise(i)*163)*k;
   glow(0,-h*.6,45,amber,.91,h*1.2);
   polygon([-9,0,-6,-h*.83,0,-h,5,-h*.78,8,-11,0,11],'#ffbb5ac4','#ffe49d',1);
   polygon([-4,-2,0,-h,3,-9],ivory);
   line(-26,-h*.26,26,-h*.26,ivory,1.7);glow(0,0,33,ivory,.82);g.restore()
  }
  g.globalCompositeOperation='lighter';
  g.globalAlpha=clamp(a1*1.4);
  g.save();g.scale(1,K);
  radiance(r*charge,u*2,'#ffb347');
  for(let i=0;i<4;i++){
   let d=r*(charge-.18+i*.037),q=i*1.611+3.32*u;
   if(d>0)ring(0,0,d,i%2?ivory:amber,1+6*a1,d,q,q+1.374)
  }
  g.restore();
  const m=clamp(1-u*1.75);
  g.globalAlpha=m;
  streak(0,-31,r*2.03,a*.081,amber,1,12);
  glow(0,-167,68*m,amber,.97,525*m);glow(0,-120,13*m,ivory,.95,435*m);
  g.restore()
 }
 function eclipse(o,u,t,detail){
  const {x,y}=o;
  const grow=1-pow(1-clamp(u*2.7),2.65),fade=clamp((1-u)*1.83);
  g.save();g.translate(x+(o.origin[0]-x)*(1-grow),o.origin[1]+(y-249-o.origin[1])*grow);g.globalAlpha=fade;
  const n=detail?42:21;
  g.globalCompositeOperation='lighter';
  glow(0,0,342*grow,purple,.43);glow(0,0,232*grow,'#ffc071',.51);
  for(let j=0;j<n;j++){
   const a=TAU*j/n-u*.91,d=grow*(228+431*noise(j*4))*fade;
   g.save();g.rotate(a);
   const w=j%3?7:23;
   polygon([18,-w,d,0,24,w],j%2?'#d38efe44':'#ffdb7842');
   if(j%4===0)glow(d*.41,0,d*.46,ivory,.5,3);
   g.restore()
  }
  const r=73*grow;
  g.globalCompositeOperation='source-over';g.fillStyle='#080317';
  g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  ring(0,0,r,ivory,4);ring(0,0,r*1.17,purple,1.77);
  corona(0,0,r*1.36,'#fff4ce',u*1.915,1,36);
  streak(0,0,514*grow,-.06,purple,.87,4.4);
  glow(cos(u*8)*r,sin(u*8)*r,74,ivory,.88);
  g.restore();
 }
 function draw(o,u,t,detail){
  if(o.arm===0)cleave(o,u,t,detail);
  if(o.arm===2)eclipse(o,u,t,detail);
 }
 return {draw,vortex}
};

export { Signatures };
