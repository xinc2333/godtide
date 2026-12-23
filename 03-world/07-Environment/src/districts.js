import levels from '../data/districts.json' with {type:'json'};
import lamps from '../../../04-art/12-Rendering/data/lamps.json' with {type:'json'};
import voice from '../../../05-media/17-Localization/data/objectives.json' with {type:'json'};
const Districts=levels.map((v,i)=>({...v,lamps:lamps[i],voice:voice[i]}));

export { Districts };
