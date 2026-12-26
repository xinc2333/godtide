// Two costs follow the machine: canvas size and actor density. If real frames stay slow
// for two seconds, first stop drawing beyond 1920 wide, then drop actor density. A step
// that buys nothing is handed back: the limit is a 30 Hz screen or a busy tab, not us.
const densities=['high','medium','low'],slow=1/44;
export function createRelief(){
 let strain=1/60,slowFor=0,frames=0,before=0,settled=false;
 return {
  level:0,
  frame(dt,width){
   if(settled||!(dt>0&&dt<.2))return this.level;
   strain+=(dt-strain)*.06;
   if(strain<=slow){slowFor=frames=before=0;return this.level}
   slowFor+=dt;frames++;
   if(slowFor<=2)return this.level;
   const mean=slowFor/frames;slowFor=frames=0;
   if(before&&mean>before*.93){this.level--;settled=true}
   else if(this.level<3){before=mean;this.level=this.level||width<=1920?Math.max(2,this.level+1):1}
   else settled=true;
   return this.level;
  },
  density(wanted){return densities[Math.min(2,Math.max(0,densities.indexOf(wanted))+Math.max(0,this.level-1))]}
 };
}
