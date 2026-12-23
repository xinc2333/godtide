import values from '../data/tuning.json' with {type:'json'};
import extension from '../data/extended-balance.json' with {type:'json'};
export const Extended=Object.freeze(extension);
export const chargeReleaseRatio=Math.ceil(Extended.chargeTime*60)/Extended.chargeFullFrames;
const Tune=Object.freeze(values);
const Strike=Object.freeze(values.combat);
const BridgeStats=Object.freeze(values.bridge);

export { Tune, Strike, BridgeStats };
