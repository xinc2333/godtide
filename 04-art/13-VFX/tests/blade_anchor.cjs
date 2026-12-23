// Verify that the trail segment and impact socket share the same projected
// blade tip. This is a wiring test, not a renderer approximation.
(async()=>{
 const {WeaponTrails}=await import('../src/trails.js');
 const noop=()=>{};
 const trails=WeaponTrails({g:{},K:.68,line:noop,glow:noop,burst:noop});
 const run={weapon:0,shots:[]},p={attack:0,dashing:0,x:0,y:0,a:0,strike:0};
 const q0=[12,24,44,84,0,0,0,0],q1=[16,28,52,92,0,0,0,0];
 trails.update(run,p,[0,0,0,0],1/60,[],false,q0);
 const socket=trails.update(run,{...p,x:3,y:2},[0,0,0,0],1/60,[],false,q1);
 const blade=trails.segment();
 const tipError=Math.hypot(blade.to[0]-socket[2],blade.to[1]-socket[3]);
 const previousError=Math.hypot(blade.oldTo[0]-q0[2],blade.oldTo[1]-q0[3]);
 if(tipError>1e-9||previousError>1e-9)throw Error(`blade anchor drift ${tipError}/${previousError}`);
 console.log(JSON.stringify({tipErrorPx:tipError,previousTipErrorPx:previousError,current:blade.to,previous:blade.oldTo},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
