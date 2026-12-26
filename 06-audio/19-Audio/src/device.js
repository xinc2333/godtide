// One audio device for effects and music, opened by the first player gesture.
export const device={
 ctx:null,
 open(){
  if(!device.ctx){
   const Context=globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext;
   if(!Context)return null;
   device.ctx=new Context();
  }
  if(device.ctx.state==='suspended')device.ctx.resume().catch(()=>{});
  return device.ctx;
 }
};
