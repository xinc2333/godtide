// A hand socket, barrel tip and camera shared by the simulation and Three.js rig.
// +Z is forward. Ground-plane collision uses world coordinates, lift is in projected pixels.
const Launcher=(()=>{
 // Bridge cast. Scale = world units per mesh unit. The hit disc covers the trunk,
 // never the weapon or the vanes. The stance includes the stance width and boots.
 const cast=[
  //              scale  hit  stance  stride  head   strike shadow  atlas
  /* hammer */   [2.4,    44,   59,    100,   173,   91,    98,   1.48],
  /* hound */    [2.04,   29,   39,    102,    94,   43,    71,    .94],
  /* lantern */  [2.10,   29,   38,     95,   156,   85,    68,   1.33],
  /* armoured */ [2.62,   48,   65,    108,   188,   98,   107,   1.62],
  /* seraph */   [4.22,   67,   99,    160,   300,  143,   154,   2.57],
  /* warden */   [3.02,   48,   68,    122,   226,  112,   124,   1.62]
 ].map(([scale,hit,stance,stride,head,strike,shadow,atlas])=>Object.freeze({scale,hit,stance,stride,head,strike,shadow,atlas}));
 const small=Object.freeze({tile:384,base:260,density:2.06}),large=Object.freeze({tile:768,base:525,density:3.56});
 const cell=o=>o.crown?large:small;
 const fit=o=>cast[o.crown?4:o.warden?5:o.kind===0&&o.shellMax?3:o.kind];
 const grip=[0,72,21],tip=[0,6,57],camera=[0,345,410],K=.68;
 const firingGrip=[0,84,14];
 const h=Math.hypot(...camera);
 const scale=r=>r.room===1?1.52:1.4;
 function position(r,a){
  const gripPoint=r.fight?firingGrip:grip;
  const p=r.p,k=scale(r),extent=(gripPoint[2]+tip[2])*k;
  const dx=extent*Math.cos(a),dy=extent*Math.sin(a);
  const lift=k*(gripPoint[1]+tip[1])*camera[2]/h+dy*(K-camera[1]/h);
  return {x:p.x+dx,y:p.y+dy,lift}
 }
 // Sweep the skipped distance to account for targets or breakables inside the weapon's reach.
 function touches(s,o,previous){
  const rr=(s.r+o.r)**2;
  if((s.x-o.x)**2+(s.y-o.y)**2<rr)return true;
  if(!previous&&!s.breech)return false;
  const x=previous?.x??s.breech[0],y=previous?.y??s.breech[1],dx=s.x-x,dy=s.y-y;
  const t=Math.max(0,Math.min(1,((o.x-x)*dx+(o.y-y)*dy)/(dx*dx+dy*dy||1)));
  return (x+t*dx-o.x)**2+(y+t*dy-o.y)**2<=rr
 }
 return {grip,firingGrip,tip,camera,scale,position,touches,fit,cell}
})();

export { Launcher };
