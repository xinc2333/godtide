// Light on the cast, one mood per act. Directions are in view space: +X right, +Y up.
// sun drives the two-tone shading, key and fill are the coloured edges of the body.
const mood=(sun,lit,dim,keyDir,key,fillDir,fill)=>({sun,lit,dim,keyDir,key,fillDir,fill});
export const moods={
 // dusk: low orange sun from the upper right, teal sea on the left
 dusk:mood([.46,.71,.53],[1.07,.98,.87],[.44,.57,.66],[.72,.69],[1.15,.5,.16],[-.94,.34],[.12,.62,.68]),
 // night: cyan lamps over deep blue water
 night:mood([-.5,.71,.5],[.9,1.02,1.09],[.38,.48,.76],[-.66,.75],[.26,.94,1.1],[.95,.3],[.16,.34,1]),
 // throne: gold lamps, blood-red sun at the back
 throne:mood([-.46,.74,.49],[1.07,.99,.86],[.55,.44,.6],[-.68,.73],[1.12,.74,.28],[.93,.37],[1.12,.12,.16]),
 // calm: one warm lantern overhead
 calm:mood([-.32,.8,.51],[1.08,.99,.86],[.57,.52,.57],[-.55,.83],[1.05,.68,.34],[.95,.3],[.3,.42,.6])
};
const names=['dusk','night','throne'];
export function moodOf(run){
 if(!run)return null;
 if(run.practice||run.levelState?.calm)return 'calm';
 if(run.rogue)return names[run.rogue.act]||'dusk';
 const id=run.levelState?.id||'A';
 return id==='B7'?'throne':id[0]==='B'?'night':'dusk'
}
