// The sword owns the two grip sockets. Pose keys are in character space, in centimetres.
// X/Y/Z locate the leading hand. Pitch, yaw and roll describe the cutting plane (YXZ).
const {sin,cos,PI,min,max}=Math;
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cuts={
 sweep:[[-23,26,12,-.57,-2.16,-.87],[-3,17,36,-.03,0,-1.47],[18,10,14,.32,2.1,-1.26]],
 rising:[[21,5,12,.42,2.08,-1.33],[-2,17,35,-.12,0,-1.12],[-22,31,11,-.84,-2.07,-.63]],
 cleave:[[-6,51,9,-1.92,-.26,-.1],[-3,19,37,.12,0,0],[-4,3,33,.52,.19,.12]],
 // The final cut travels behind both shoulders. Carry it at belt height, with
 // the hips turning before the hands and the blade leading the recovery.
 orbit:[[-23,16,7,.08,-3.45,-1.34],[-2,16,37,-.025,.015,-1.55],[22,17,8,-.1,3.45,-1.36]],
 drive:[[-12,12,10,-.32,-.52,-.96],[-3,18,40,-.035,0,-.67],[-1,16,36,.02,.21,-.57]],
 fault:[[-13,48,8,-1.81,-1.2,-.53],[-4,16,36,.19,0,-.17],[8,4,29,.49,.87,.23]],
 wheel:[[-23,7,9,.36,-2.55,-1.3],[-4,14,35,-.11,0,-1.56],[19,22,9,-.47,2.53,-1.29]],
 lunge:[[-18,8,7,.14,-1.04,-.54],[-5,13,39,-.06,0,-.37],[8,15,34,-.16,.52,-.65]],
 shove:[[13,18,14,-.94,1.39,.18],[2,21,34,-.67,1.24,.19],[-9,15,28,-.48,.81,.39]],
 pierce:[[-16,22,11,-.48,-.41,.2],[-3,19,40,-.03,0,.03],[-6,11,34,.21,-.37,-.44]],
 execute:[[14,43,9,-1.35,1.93,.44],[-1,22,36,-.13,0,.66],[-18,6,16,.47,-1.86,1.22]],
 retreat:[[-20,6,16,.33,-1.82,-.7],[1,17,33,-.18,0,-.93],[10,36,13,-1.17,1.39,-.42]],
 hook:[[9,8,26,.22,.93,-1.15],[-1,14,36,.03,0,-1.42],[-21,23,6,-.38,-2.28,-1.28]]
};
const styles={19:'sweep',20:'rising',21:'orbit',23:'drive',24:'fault',25:'lunge',26:'rising',28:'rising',29:'shove',30:'pierce',31:'cleave',32:'execute',33:'rising',34:'retreat',35:'wheel',36:'hook'};
export function bladeMotion(id,age,span,contact){
 const hold=id===22,guard=id===27,style=styles[id];
 if(!hold&&!guard&&!style)return null;
 const touch=contact||span*.34,frames=age-touch,remaining=max(1,span-touch);
 const weight=hold?1:1-ease((frames/remaining-.39)/.61);
 if(hold||guard)return {key:hold?[-26,5,6,.39,-2.46,-1.28]:[-13,14,23,-.81,1.12,.24],
  hip:hold?-.49:-.21,chest:hold?-.61:-.19,lean:hold?.43:.28,drop:hold?14:8,shift:-3,weight};
 const [load,strike,end]=cuts[style],direction=Math.sign(end[4]);
 if(style==='orbit'){
  const roll=min(1,Math.abs(frames)/(frames<0?min(3,touch):3));
  const key=mix(strike,frames<0?load:end,sin(roll*PI/2));
  const lead=ease((frames+4)/6),turn=ease((frames+3)/6);
  const brake=ease((frames-3)/max(1,remaining*.32));
  key[3]-=.53*brake;key[4]-=1.22*brake;key[2]+=10*brake;
  return {key,hip:1.19*(lead-.5),chest:1.51*(turn-.5)-.33*brake,
   lean:.13+.18*lead-.09*brake,drop:8+3*sin(PI*turn)-2*brake,
   shift:-2+5*lead,weight,burst:frames>=-3&&frames<=3};
 }
 const vertical=style==='cleave'||style==='fault',thrust=style==='pierce'||style==='lunge'||style==='drive';
 const turn=direction*(vertical?.32:thrust?.49:style==='wheel'?1.21:1);
 const snap=vertical?2.58:style==='rising'?2.16:1.8;
 const sweep=sin(max(-1,min(1,frames/(frames<0?snap:1.92)))*PI/2);
 const follow=ease((frames-1)/max(1,remaining*.29));
 const carry=frames>0?.07*sin(PI*ease(frames/4)):.0;
 const key=mix(strike,frames<0?load:end,Math.abs(sweep)*(frames<0?1:.94)+.06*follow+carry);
 key[1]-=follow*(vertical?1:4);
 const hip=turn*(ease((frames+3.3)/3.45)-.49);
 const chest=turn*(1.39*ease((frames+2.05)/3.65)-.67-.22*follow);
 const drive=ease((frames+2)/3.7);
 return {key,hip,chest,weight,burst:frames>=-2&&frames<=2,
  lean:vertical?-.19+.86*drive:thrust?.13+.42*drive:.17+.25*drive-.12*follow,
  drop:vertical?1+14*drive:7+4*drive-3*follow,shift:-4+drive*(thrust?13:10)};
}
// Shared timing markers for the rig and the VFX.  Contact remains owned by
// gameplay, while these normalized phases make the load, drive, follow-through
// and recovery legible at 60 fps without changing any damage window.
export function swordPhase(u,contact,heavy=false){
 const c=max(.08,min(.7,contact||.08)),
       pre=ease((u-.015)/max(.12,c*.98)),
       drive=ease((u-.035)/max(.14,c*.98+.06)),
       follow=ease((u-c+.012)/ (heavy?.255:.218)),
       settle=ease((u-c-(heavy?.13:.105))/(heavy?.49:.42));
 return {pre,drive,follow,settle,contact:c};
}
const first=[
 [-14,88,24,-.68,-1.14,-.54],[-4,80,31,-.07,.04,-1.14],[9,74,28,.24,1.18,-1.33]];
const reverse=[
 [10,73,25,.28,1.25,-1.27],[-4,77,31,.02,-.07,-1.08],[-15,90,24,-.55,-1.21,-.66]];
const heavy=[
 [-11,104,21,-1.37,-.59,-.16],[-5,84,34,-.08,.035,-.04],[-4,65,30,.55,.26,.17]];
const upward=[
 [-12,65,26,.51,-1.17,-.44],[-4,79,32,-.03,.04,-.77],[7,96,24,-1.07,.97,-.45]];
export function swordPose(weapon,o){
 const {p,hit,guard,release,counter,art,contact,u,dash,loc,t,hips,flinch,side}=o;
 const {blend:m,step,rate}=loc;
 const bob=.84*sin(2*step-.84);
 const still=[-5.6,hips+6.55+.49*sin(3*t-.28),29.6,-.34+.014*cos(3*t),-.81,.02];
 const carry=[-6+1.06*cos(step),hips+7.64+bob+rate*2.3,30.3+1.33*sin(step),.17+.163*rate+.037*sin(2*step-.94),-.84-.053*cos(step-.31),-.25+.044*sin(step)];
 const home=mix(still,carry,m);
 let key=home;
 if(dash)key=[-12,hips+17,29,.34,-1.14,-.51];
 if(hit){
  const tracks=counter||art?upward:release||p.combo===3?heavy:p.combo===2?reverse:first;
  const [start,strike,end]=tracks;
  const touch=max(.08,min(.7,contact));
  const progress=u/touch,follow=(u-touch)/(1-touch);
  // Accelerate into the contact, carry the tip past it, and spend longer recovering.
  const anticipation=ease((progress-.07)/.93)*.67+.33*progress*progress;
  const cut=min(1,follow/.421);
  key=progress<=1?mix(start,strike,anticipation):mix(strike,end,1-(1-cut)**2.29);
  if(guard)key=mix([-10,84,25,-.93,1.03,.31],[-12,74,25,-.57,1.18,.22],ease(u/.71));
  const settle=ease((follow-.416)/.584);
  if(settle)key=mix(key,home,settle);
  key[1]+=(hips-64)*.24*(1-settle);
 }
 const [x,y,z,pitch,yaw,roll]=key;
 weapon.position.set(x+2.1*side*flinch,y+flinch*3.6,z+flinch*1.61);
 weapon.rotation.set(pitch-.21*flinch,yaw+side*.24*flinch,roll,'YXZ')
}
