import { R, angle, at, bound, card, dist, event, grant, say } from './primitives.js';
import { distant, spawn } from '../../../02-gameplay/04-EnemyAI/src/enemies.js';
import { danger, field, shoot, target } from '../../../02-gameplay/03-Combat/src/projectiles.js';
import { chain, charge, hit, nova, shield } from '../../../02-gameplay/03-Combat/src/damage.js';
import { Lessons } from '../../../03-world/08-Level/src/lessons.js';
import { shatter } from '../../../02-gameplay/03-Combat/src/weapons.js';
import { Encounters } from '../../../03-world/09-Mechanism/src/encounters.js';
import { draw } from '../../../02-gameplay/05-Progression/src/run.js';

let tideTools,drills,switchTools,Enc;
function installSystems(){
tideTools={shoot,event,angle,target,shield,chain,field};
drills=Lessons({danger,card,grant,event,say,at});
switchTools={event,danger,hit,shield,shatter,charge};
Enc=Encounters({R,at,dist,angle,say,bound,spawn,distant,shoot,danger,charge,shield,nova,chain,event,draw,shatter});
}

export { tideTools, drills, switchTools, Enc, installSystems };
