// Speed readout for `?fps`. Reports what this browser really shows, in a corner
// nothing else uses, and costs nothing unless it is asked for.
export function mountMeter(){
 if(!new URLSearchParams(location.search).has('fps'))return;
 const box=document.createElement('output');
 box.style.cssText='position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:99;padding:3px 9px;font:600 13px/1.3 ui-monospace,Consolas,monospace;color:#d9f6ff;background:#06121cd9;pointer-events:none;white-space:pre';
 document.body.append(box);
 const frames=[];let last=performance.now(),shown=0;
 (function tick(now){
  frames.push(now-last);last=now;
  if(frames.length>240)frames.shift();
  if(now-shown>500&&frames.length>20){
   shown=now;
   const sorted=[...frames].sort((a,b)=>a-b),mean=frames.reduce((a,b)=>a+b,0)/frames.length;
   const world=document.getElementById('world');
   box.textContent=`${Math.round(1000/mean)} FPS  slowest 1%: ${sorted[Math.floor(sorted.length*.99)].toFixed(0)} ms  ${world?.width}x${world?.height}`;
  }
  requestAnimationFrame(tick);
 })(last);
}
